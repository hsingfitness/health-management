from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.intake_capacity import (
    IntakeCapacitySettings,
    IntakeDailyCount,
    get_capacity_snapshot,
    reserve_daily_capacity,
    update_capacity_settings,
)


def make_session():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine, tables=[
        IntakeCapacitySettings.__table__,
        IntakeDailyCount.__table__,
    ])
    return sessionmaker(bind=engine)()


def test_capacity_defaults_and_counts_successful_reservations():
    db = make_session()
    try:
        snapshot = get_capacity_snapshot(db)
        assert snapshot["daily_limit"] == 10
        assert snapshot["accepted_today"] == 0
        assert snapshot["remaining"] == 10
        for _ in range(10):
            reserve_daily_capacity(db)
        snapshot = get_capacity_snapshot(db)
        assert snapshot["accepted_today"] == 10
        assert snapshot["remaining"] == 0
        assert snapshot["available"] is False
    finally:
        db.close()


def test_capacity_rejects_when_full_or_paused():
    db = make_session()
    try:
        update_capacity_settings(db, daily_limit=1, accepting=True)
        reserve_daily_capacity(db)
        try:
            reserve_daily_capacity(db)
            assert False, "Expected full capacity to reject the request"
        except HTTPException as exc:
            assert exc.status_code == 409

        update_capacity_settings(db, daily_limit=5, accepting=False)
        try:
            reserve_daily_capacity(db)
            assert False, "Expected paused intake to reject the request"
        except HTTPException as exc:
            assert exc.status_code == 503
    finally:
        db.close()
