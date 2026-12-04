import os
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

os.environ.setdefault("DATABASE_URL", "sqlite:///./report_safety_test.sqlite")
os.environ.setdefault("JWT_SECRET", "test-secret")

from app.routers.reports import (
    DISCLAIMER,
    _build_recommendations,
    _build_summary,
    _risk_level,
)
from app.schemas import ReportRequest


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
