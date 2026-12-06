"""Operational daily intake capacity controls.

Only the date and aggregate accepted count are stored here. No customer identity,
questionnaire content, symptoms, or other health information is persisted.
"""
from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import Boolean, Column, DateTime, Integer, String, text
from sqlalchemy.orm import Session

from .database import Base

SYDNEY_TZ = ZoneInfo("Australia/Sydney")


class IntakeCapacitySettings(Base):
    __tablename__ = "intake_capacity_settings"

    id = Column(Integer, primary_key=True)
    daily_limit = Column(Integer, nullable=False, server_default="10")
    accepting = Column(Boolean, nullable=False, server_default=text("TRUE"))
    updated_at = Column(DateTime, nullable=False, server_default=text("CURRENT_TIMESTAMP"), default=datetime.utcnow, onupdate=datetime.utcnow)


class IntakeDailyCount(Base):
    __tablename__ = "intake_daily_counts"

    day = Column(String(10), primary_key=True)
    accepted_count = Column(Integer, nullable=False, server_default="0")


class CapacitySettingsUpdate(BaseModel):
    daily_limit: int = Field(ge=0, le=500)
    accepting: bool = True


def sydney_day() -> str:
    return datetime.now(SYDNEY_TZ).date().isoformat()


def _ensure_settings(db: Session, lock: bool = False) -> IntakeCapacitySettings:
    # PostgreSQL and SQLite both support ON CONFLICT; this also makes the
    # singleton safe when the first request arrives at the same time.
    db.execute(text(
        "INSERT INTO intake_capacity_settings (id, daily_limit, accepting) "
        "VALUES (1, 10, TRUE) ON CONFLICT (id) DO NOTHING"
    ))
    query = db.query(IntakeCapacitySettings).filter(IntakeCapacitySettings.id == 1)
    if lock:
        query = query.with_for_update()
    return query.one()


def get_capacity_snapshot(db: Session) -> dict:
    settings_row = _ensure_settings(db)
    day = sydney_day()
    db.execute(text(
        "INSERT INTO intake_daily_counts (day, accepted_count) "
        "VALUES (:day, 0) ON CONFLICT (day) DO NOTHING"
    ), {"day": day})
    counter = db.query(IntakeDailyCount).filter(IntakeDailyCount.day == day).one()
    db.commit()
    remaining = max(0, settings_row.daily_limit - counter.accepted_count)
    available = bool(settings_row.accepting and remaining > 0)
    return {
        "date": day,
        "timezone": "Australia/Sydney",
        "daily_limit": settings_row.daily_limit,
        "accepted_today": counter.accepted_count,
        "remaining": remaining if settings_row.accepting else 0,
        "accepting": bool(settings_row.accepting),
        "available": available,
    }


def reserve_daily_capacity(db: Session) -> str:
    settings_row = _ensure_settings(db, lock=True)
    day = sydney_day()
    db.execute(text(
        "INSERT INTO intake_daily_counts (day, accepted_count) "
        "VALUES (:day, 0) ON CONFLICT (day) DO NOTHING"
    ), {"day": day})
    counter = (
        db.query(IntakeDailyCount)
        .filter(IntakeDailyCount.day == day)
        .with_for_update()
        .one()
    )
    if not settings_row.accepting:
        db.rollback()
        raise HTTPException(status_code=503, detail="New submissions are temporarily paused. Please try again later.")
    if counter.accepted_count >= settings_row.daily_limit:
        db.rollback()
        raise HTTPException(status_code=409, detail="Today's customer capacity has been reached. Please try again tomorrow.")
    counter.accepted_count += 1
    db.commit()
    return day


def release_daily_capacity(day: str) -> None:
    # A failed receiver hand-off must not consume a customer place.
    from .database import SessionLocal

    with SessionLocal() as db:
        _ensure_settings(db, lock=True)
        counter = (
            db.query(IntakeDailyCount)
            .filter(IntakeDailyCount.day == day)
            .with_for_update()
            .first()
        )
        if counter and counter.accepted_count > 0:
            counter.accepted_count -= 1
            db.commit()


def update_capacity_settings(db: Session, daily_limit: int, accepting: bool) -> dict:
    settings_row = _ensure_settings(db, lock=True)
    settings_row.daily_limit = daily_limit
    settings_row.accepting = accepting
    settings_row.updated_at = datetime.utcnow()
    db.commit()
    return get_capacity_snapshot(db)
