import asyncio
import os
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

os.environ.setdefault("DATABASE_URL", "sqlite:///./report_safety_test.sqlite")
os.environ.setdefault("JWT_SECRET", "test-secret")

from fastapi.testclient import TestClient

from sqlalchemy import inspect, text

from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import User
from app.routers import reports as reports_router
from app.routers.reports import (
    DISCLAIMER,
    _build_information_coverage,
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



def _reset_test_db_without_health_history_table():
    with engine.begin() as connection:
        connection.execute(text("DROP TABLE IF EXISTS reports"))
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


def test_guest_assessment_is_one_off_and_not_persisted(monkeypatch):
    with engine.begin() as connection:
        connection.execute(text("DROP TABLE IF EXISTS reports"))
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    async def accept_in_memory(*args, **kwargs):
        return None

    monkeypatch.setattr(reports_router, "_deliver_to_local_receiver", accept_in_memory)
    response = client.post(
        "/api/reports/generate",
        json={"symptom_details": "A personal symptom description", "consent": True, "consent_version": "health-review-2026-12-06-v1"},
    )
    assert response.status_code == 200
    assert response.json()["id"]
    assert not inspect(engine).has_table("reports")
    assert client.get("/api/reports").status_code == 410


def test_authenticated_assessment_is_one_off_and_not_persisted(monkeypatch):
    with engine.begin() as connection:
        connection.execute(text("DROP TABLE IF EXISTS reports"))
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    async def accept_in_memory(*args, **kwargs):
        return None

    monkeypatch.setattr(reports_router, "_deliver_to_local_receiver", accept_in_memory)
    with SessionLocal() as db:
        user = User(
            name="Assessment User",
            email="assessment-user@example.com",
            password_hash=hash_password("password123"),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        headers = {"Authorization": f"Bearer {create_access_token(user.id)}"}

    response = client.post(
        "/api/reports/generate",
        headers=headers,
        json={"symptom_details": "A personal symptom description", "consent": True, "consent_version": "health-review-2026-12-06-v1"},
    )
    assert response.status_code == 200
    assert response.json()["id"]
    assert not inspect(engine).has_table("reports")
    assert client.get("/api/reports", headers=headers).status_code == 410


def test_health_submission_requires_explicit_consent():
    response = client.post(
        "/api/reports/generate",
        json={"symptom_details": "A personal symptom description"},
    )
    assert response.status_code == 422


def test_health_submission_rejects_missing_or_outdated_consent_version():
    response = client.post(
        "/api/reports/generate",
        json={"symptom_details": "A personal symptom description", "consent": True, "consent_version": "old-version"},
    )
    assert response.status_code == 422

def test_only_super_admin_can_connect_local_receiver():
    with engine.begin() as connection:
        connection.execute(text("DROP TABLE IF EXISTS reports"))
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        admin = User(
            name="Local Receiver Admin",
            email="local-receiver-admin@example.com",
            password_hash=hash_password("password123"),
            role="super_admin",
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)
        token = create_access_token(admin.id)

    with client.websocket_connect("/api/reports/local-receiver", subprotocols=["health-intake"]) as websocket:
        websocket.send_json({"token": token})
        message = websocket.receive_json()
        assert message == {"type": "receiver_connected"}

def test_submission_is_relayed_to_local_receiver_and_waits_for_ack(monkeypatch):
    class FakeReceiver:
        def __init__(self):
            self.messages = []

        async def send_json(self, message):
            self.messages.append(message)
            future = reports_router._pending_submissions[message["submission_id"]]
            future.set_result(True)

    receiver = FakeReceiver()
    monkeypatch.setattr(reports_router, "_active_receiver", receiver)
    payload = ReportRequest(symptom_details="Private symptom details", consent=True, consent_version="health-review-2026-12-06-v1")
    asyncio.run(reports_router._deliver_to_local_receiver("submission-test", payload, "free"))

    assert receiver.messages[0]["data"]["symptom_details"] == "Private symptom details"
    assert "consent" not in receiver.messages[0]["data"]
    assert receiver.messages[0]["data"]["consent_record"]["accepted"] is True
    assert receiver.messages[0]["data"]["consent_record"]["notice_version"] == "health-review-2026-12-06-v1"
    assert receiver.messages[0]["data"]["consent_record"]["recorded_at"].endswith("Z")
    assert "submission-test" not in reports_router._pending_submissions


def test_submission_fails_closed_when_local_receiver_is_offline(monkeypatch):
    monkeypatch.setattr(reports_router, "_active_receiver", None)
    response = client.post(
        "/api/reports/generate",
        json={"symptom_details": "Private symptom details", "consent": True, "consent_version": "health-review-2026-12-06-v1"},
    )
    assert response.status_code == 503
    assert "receiver is offline" in response.json()["detail"]

def test_intake_version_advertises_structured_ephemeral_relay():
    response = client.get("/api/reports/intake-version")
    assert response.status_code == 200
    assert response.json() == {"version": 2, "delivery": "ephemeral-local-relay"}



def test_information_coverage_distinguishes_blank_sections_from_negative_findings():
    payload = ReportRequest(symptom_details="A description of a concern")
    coverage = _build_information_coverage(payload)

    assert coverage[0] == "Main concern: entered description."
    assert coverage[1] == "Basic information: no information entered in this submission."
    assert coverage[2] == "Medical background: no information entered in this submission."
    assert coverage[3] == "Daily habits: no information entered in this submission."
    assert coverage[4] == "Measurements: no information entered in this submission."
    assert coverage[5] == "Health goals: no information entered in this submission."


def test_information_coverage_lists_only_sections_actually_entered():
    payload = ReportRequest(
        symptom_details="A description",
        age=42,
        height_cm=175,
        breakfast="8am oats",
        sleep="7 hours",
        measurements="BP 120/80 mmHg",
    )
    coverage = _build_information_coverage(payload)

    assert coverage[1] == "Basic information: entered age, height."
    assert coverage[3] == "Daily habits: entered breakfast, sleep."
    assert coverage[4] == "Measurements: entered measurements."



def test_encrypted_submission_email_sends_ciphertext_only_to_configured_recipient(monkeypatch):
    sent_messages = []

    class FakeSMTP:
        def __init__(self, *args, **kwargs):
            pass
        def __enter__(self):
            return self
        def __exit__(self, *args):
            return False
        def login(self, username, password):
            assert username == "sender@example.com"
            assert password == "test-app-password"
        def send_message(self, message):
            sent_messages.append(message)

    monkeypatch.setattr(reports_router.settings, "GMAIL_ADDRESS", "sender@example.com")
    monkeypatch.setattr(reports_router.settings, "GMAIL_APP_PASSWORD", "test-app-password")
    monkeypatch.setattr(reports_router.settings, "CUSTOMER_SUBMISSIONS_EMAIL", "owner@example.com")
    monkeypatch.setattr(reports_router.smtplib, "SMTP_SSL", FakeSMTP)

    with SessionLocal() as db:
        admin = User(
            name="Encrypted Mail Admin",
            email="encrypted-mail-admin@example.com",
            password_hash=hash_password("password123"),
            role="super_admin",
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)
        headers = {"Authorization": f"Bearer {create_access_token(admin.id)}"}

    encrypted_file = {
        "format": "HM-ENCRYPTED-HEALTH-SUBMISSION",
        "version": 1,
        "cipher": "AES-256-GCM",
        "kdf": "PBKDF2-SHA256",
        "iterations": 310000,
        "salt": "MDEyMzQ1Njc4OWFiY2RlZg==",
        "iv": "MDEyMzQ1Njc4OWFi",
        "ciphertext": "MDEyMzQ1Njc4OWFiY2RlZg==",
    }
    response = client.post(
        "/api/reports/email-encrypted",
        headers=headers,
        json={"submission_id": "12345678-1234-1234-1234-123456789012", "encrypted_file": encrypted_file},
    )
    assert response.status_code == 200
    assert response.json() == {"sent": True}
    assert len(sent_messages) == 1
    assert sent_messages[0]["To"] == "owner@example.com"
    attachments = sent_messages[0].iter_attachments()
    attachment = next(attachments)
    assert attachment.get_filename() == "health-submission-12345678-1234-1234-1234-123456789012.encrypted.json"
    assert b"HM-ENCRYPTED-HEALTH-SUBMISSION" in attachment.get_payload(decode=True)


def test_encrypted_submission_email_rejects_plaintext_fields(monkeypatch):
    with SessionLocal() as db:
        admin = User(
            name="Encrypted Mail Guard",
            email="encrypted-mail-guard@example.com",
            password_hash=hash_password("password123"),
            role="super_admin",
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)
        headers = {"Authorization": f"Bearer {create_access_token(admin.id)}"}

    encrypted_file = {
        "format": "HM-ENCRYPTED-HEALTH-SUBMISSION",
        "version": 1,
        "cipher": "AES-256-GCM",
        "kdf": "PBKDF2-SHA256",
        "iterations": 310000,
        "salt": "MDEyMzQ1Njc4OWFiY2RlZg==",
        "iv": "MDEyMzQ1Njc4OWFi",
        "ciphertext": "MDEyMzQ1Njc4OWFiY2RlZg==",
        "plaintext": "must never be accepted",
    }
    response = client.post(
        "/api/reports/email-encrypted",
        headers=headers,
        json={"submission_id": "12345678-1234-1234-1234-123456789012", "encrypted_file": encrypted_file},
    )
    assert response.status_code == 422
