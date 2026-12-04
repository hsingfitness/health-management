import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user_optional
from ..models import Report, User
from ..schemas import ReportOut, ReportRequest

router = APIRouter(prefix="/reports", tags=["reports"])

DISCLAIMER = (
    "This is general wellness information, not a medical assessment or diagnosis. "
    "This tool cannot rule out illness or an emergency. If symptoms are severe, sudden, "
    "or life-threatening, contact your local emergency service."
)

URGENT_TERMS = (
    "chest pain",
    "shortness of breath",
    "trouble breathing",
    "difficulty breathing",
    "faint",
    "fainted",
    "severe pain",
    "stroke",
    "suicidal",
    "blood",
)

MODERATE_TERMS = (
    "fever",
    "dizzy",
    "dizziness",
    "vomit",
    "vomiting",
    "diarrhea",
    "migraine",
    "persistent",
    "worse",
    "worsening",
    "pain",
)


def _contains_any(text: str, terms: tuple[str, ...]) -> bool:
    normalized = text.lower()
    return any(term in normalized for term in terms)


def _risk_level(symptom_details: str) -> str:
    # Keyword matching is not clinical triage. A lack of matched English
    # terms must never be presented as evidence that symptoms are low risk.
    if _contains_any(symptom_details, URGENT_TERMS):
        return "Potential warning terms detected"
    if _contains_any(symptom_details, MODERATE_TERMS):
        return "Symptoms warrant review"
    return "Not assessed"


def _missing_meals(payload: ReportRequest) -> list[str]:
    return [
        label
        for label, value in (
            ("breakfast", payload.breakfast),
            ("lunch", payload.lunch),
            ("dinner", payload.dinner),
        )
        if not value.strip()
    ]


def _build_summary(payload: ReportRequest, risk_level: str, tier: str) -> str:
    meal_note = ""
    missing = _missing_meals(payload)
    if missing:
        meal_note = f" Your log is missing {', '.join(missing)}, so nutrition suggestions are limited."

    sleep_note = ""
    if payload.sleep.strip():
        sleep_note = " Your sleep note is included as a lifestyle factor to review."
    else:
        sleep_note = " Adding sleep duration and sleep quality next time will make the review more useful."

    if risk_level == "Not assessed":
        assessment_note = (
            "This tool could not assess your medical risk. No keyword match does not mean that "
            "your symptoms are harmless or that a health problem has been ruled out."
        )
    elif risk_level == "Potential warning terms detected":
        assessment_note = (
            "Some words in your description matched a safety prompt. This is not a diagnosis; "
            "please seek prompt professional assessment, and contact emergency services for severe "
            "or sudden symptoms."
        )
    else:
        assessment_note = (
            "Some words in your description matched a review prompt. This is not a diagnosis "
            "or a measure of medical severity."
        )

    tier_note = (
        " The review uses simple text rules and the information you entered; it does not use "
        "a validated clinical model, an AI model, or an external report service."
    )
    if tier == "customized":
        tier_note += " Meal and sleep entries are included as lifestyle context, not as clinical evidence."

    return f"{assessment_note}{tier_note}{meal_note}{sleep_note}"


def _build_recommendations(payload: ReportRequest, risk_level: str, tier: str) -> list[str]:
    recommendations = [
        "Stay hydrated and choose balanced meals with protein, fiber-rich carbohydrates, and colorful fruits or vegetables.",
        "Prioritize rest and keep a simple log of symptoms, meals, sleep, and any triggers you notice.",
        "Seek professional medical advice if symptoms are concerning, severe, unusual, or not improving.",
    ]

    if _missing_meals(payload):
        recommendations.append("Fill in all meals next time so the wellness review can better reflect your day.")
    if not payload.sleep.strip():
        recommendations.append("Record sleep duration and sleep quality, since poor sleep can affect energy, appetite, and recovery.")
    if risk_level == "Potential warning terms detected":
        recommendations.insert(0, "Some warning-related words were detected. Seek prompt professional assessment; contact emergency services if symptoms are severe, sudden, or life-threatening.")
    elif risk_level == "Symptoms warrant review":
        recommendations.append("Arrange a medical review if symptoms persist, worsen, are unusual, or interfere with normal activities.")
    else:
        recommendations.insert(0, "This tool has not assessed your medical risk. Do not use this result to decide that symptoms are safe to ignore.")

    if tier == "customized":
        recommendations.extend(
            [
                "Review whether symptoms appeared after any specific meal, caffeine intake, stress, exercise, or missed sleep.",
                "Plan a consistent wake time and a calming pre-sleep routine for the next few nights.",
            ]
        )

    return recommendations[:8]


@router.post("/generate", response_model=ReportOut, status_code=status.HTTP_201_CREATED)
def generate_report(
    payload: ReportRequest,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
):
    # Tier is decided server-side from the authenticated user's paid plan —
    # never trust a client-supplied flag for this.
    tier = "customized" if (current_user and current_user.plan in ("member", "vip")) else "free"
    risk_level = _risk_level(payload.symptom_details)
    output = {
        "summary": _build_summary(payload, risk_level, tier),
        "risk_level": risk_level,
        "recommendations": _build_recommendations(payload, risk_level, tier),
        "disclaimer": DISCLAIMER,
        "tier": tier,
    }

    # Guest submissions are processed in memory only. Persisting symptom,
    # nutrition, and sleep details without an account would retain sensitive
    # health information without providing a report-history benefit.
    if current_user is not None:
        report = Report(
            user_id=str(current_user.id),
            input=payload.model_dump(),
            output=output,
        )
        db.add(report)
        db.commit()
        db.refresh(report)
        report_id = str(report.id)
        created_at = report.created_at
    else:
        report_id = str(uuid.uuid4())
        created_at = datetime.utcnow()

    return ReportOut(id=report_id, created_at=created_at, **output)


@router.get("", response_model=list[ReportOut])
def list_my_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_optional),
):
    if current_user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    reports = (
        db.query(Report)
        .filter(Report.user_id == str(current_user.id))
        .order_by(Report.created_at.desc())
        .all()
    )
    return [
        ReportOut(
            id=str(r.id),
            created_at=r.created_at,
            **r.output,
        )
        for r in reports
    ]
