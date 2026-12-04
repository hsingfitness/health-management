import os
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

os.environ.setdefault("DATABASE_URL", "sqlite:///./report_safety_test.sqlite")
os.environ.setdefault("JWT_SECRET", "test-secret")

from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import Report, User
from app.routers.reports import (
    DISCLAIMER,
    _build_recommendations,
    _build_summary,
    _risk_level,
)
from app.schemas import ReportRequest
from app.security import create_access_token, hash_password

client = TestClient(app)


def test_unmatched_or_non_english_symptoms_are_never_labelled_low_risk():
    assert _risk_level("I have an unusual symptom that is difficult to describe.") == "Not assessed"
    assert _risk_level("我有一种很难描述的不舒服。") == "Not assessed"


def test_warning_terms_are_described_as_prompts_not_a_diagnosis():
    assert _risk_level("I have chest pain.") == "Potential warning terms detected"
    assert _risk_level("I have a persistent headache.") == "Symptoms warrant review"


def test_not_assessed_report_explains_the_limit_and_does_not_reassure():
    payload = ReportRequest(symptom_details="Unusual symptoms")
    summary = _build_summary(payload, "Not assessed", "free")
    recommendations = _build_recommendations(payload, "Not assessed", "free")

    assert "could not assess your medical risk" in summary
    assert "does not mean" in summary
    assert any("has not assessed your medical risk" in item for item in recommendations)
    assert "cannot rule out illness or an emergency" in DISCLAIMER



def test_guest_assessment_is_not_persisted():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    response = client.post(
        "/api/reports/generate",
        json={"symptom_details": "A personal symptom description"},
    )
    assert response.status_code == 201
    assert response.json()["id"]
    with SessionLocal() as db:
        assert db.query(Report).count() == 0


def test_authenticated_assessment_is_saved_to_the_owners_history():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        user = User(
            name="Report Owner",
            email="report-owner@example.com",
            password_hash=hash_password("password123"),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        headers = {"Authorization": f"Bearer {create_access_token(user.id)}"}
        user_id = str(user.id)

    response = client.post(
        "/api/reports/generate",
        headers=headers,
        json={"symptom_details": "A personal symptom description"},
    )
    assert response.status_code == 201
    with SessionLocal() as db:
        report = db.query(Report).one()
        assert report.user_id == user_id
        assert report.input["symptom_details"] == "A personal symptom description"
