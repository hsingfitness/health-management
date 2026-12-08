import asyncio
import base64
import json
import smtplib
import uuid
from datetime import datetime
from email.message import EmailMessage
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, status
from pydantic import BaseModel
from starlette.concurrency import run_in_threadpool

from ..config import settings
from ..database import SessionLocal
from ..deps import get_current_user_optional, require_role
from ..models import User
from ..schemas import ReportOut, ReportRequest
from ..security import decode_access_token
from ..rate_limit import enforce_rate_limit, rate_limit_dependency
from ..intake_capacity import (
    CapacitySettingsUpdate,
    get_capacity_snapshot,
    release_daily_capacity,
    reserve_daily_capacity,
    update_capacity_settings,
)

router = APIRouter(prefix="/reports", tags=["reports"])

CONSENT_VERSION = "health-review-2026-12-06-v1"
PENDING_ACK_TIMEOUT_SECONDS = 120

DISCLAIMER = (
    "This is general wellness information, not a medical assessment or diagnosis. "
    "This tool cannot rule out illness or an emergency. If symptoms are severe, sudden, "
    "or life-threatening, contact your local emergency service."
)
URGENT_TERMS = (
    "chest pain", "shortness of breath", "trouble breathing", "difficulty breathing",
    "faint", "fainted", "severe pain", "stroke", "suicidal", "blood",
)
MODERATE_TERMS = (
    "fever", "dizzy", "dizziness", "vomit", "vomiting", "diarrhea",
    "migraine", "persistent", "worse", "worsening", "pain",
)

# In-memory relay only. There is deliberately no database queue or disk spool.
_active_receiver: WebSocket | None = None
_pending_submissions: dict[str, asyncio.Future] = {}
_pending_submission_receivers: dict[str, WebSocket] = {}
_receiver_lock = asyncio.Lock()


def _is_active_super_admin_token(token: str) -> bool:
    """Validate the token and current database role for privileged socket access."""
    user_id = decode_access_token(token or "")
    if not user_id:
        return False
    with SessionLocal() as db:
        user = db.query(User).filter(User.id == user_id).first()
        return bool(user and user.role == "super_admin")


def _resolve_pending_submission_ack(submission_id: Any, receipt: Any, receiver: WebSocket) -> bool:
    """Resolve only the owning receiver's explicit confirmation that the encrypted file was saved."""
    if not isinstance(submission_id, str) or receipt != "saved":
        return False
    if _pending_submission_receivers.get(submission_id) is not receiver:
        return False
    future = _pending_submissions.get(submission_id)
    if future is None or future.done():
        return False
    future.set_result(True)
    return True


def _fail_pending_submissions_for_receiver(receiver: WebSocket) -> None:
    """Fail in-flight deliveries immediately when their receiving browser disconnects."""
    for submission_id, owner in list(_pending_submission_receivers.items()):
        if owner is not receiver:
            continue
        future = _pending_submissions.get(submission_id)
        if future is not None and not future.done():
            future.set_exception(ConnectionError("The local receiver disconnected before saving the encrypted file."))


def _contains_any(text: str, terms: tuple[str, ...]) -> bool:
    normalized = text.lower()
    return any(term in normalized for term in terms)


def _risk_level(symptom_details: str) -> str:
    if _contains_any(symptom_details, URGENT_TERMS):
        return "Potential warning terms detected"
    if _contains_any(symptom_details, MODERATE_TERMS):
        return "Symptoms warrant review"
    return "Not assessed"


def _missing_meals(payload: ReportRequest) -> list[str]:
    return [
        label for label, value in (
            ("breakfast", payload.breakfast),
            ("lunch", payload.lunch),
            ("dinner", payload.dinner),
        ) if not value.strip()
    ]


def _build_information_coverage(payload: ReportRequest) -> list[str]:
    """Describe which sections were entered without interpreting blank fields."""
    sections = [
        ("Main concern", [("description", payload.symptom_details)]),
        ("Basic information", [
            ("age", payload.age),
            ("height", payload.height_cm),
            ("weight", payload.weight_kg),
        ]),
        ("Medical background", [
            ("health conditions", payload.medical_history),
            ("previous treatment", payload.surgery_history),
            ("allergies or sensitivities", payload.allergies),
            ("medicines or supplements", payload.medications),
        ]),
        ("Daily habits", [
            ("breakfast", payload.breakfast),
            ("lunch", payload.lunch),
            ("dinner", payload.dinner),
            ("sleep", payload.sleep),
            ("physical activity", payload.exercise),
            ("stress and routine", payload.stress),
        ]),
        ("Measurements", [("measurements", payload.measurements)]),
        ("Health goals", [("goals", payload.health_goals)]),
    ]
    coverage = []
    for section, fields in sections:
        entered = [
            label for label, value in fields
            if value is not None and (not isinstance(value, str) or value.strip())
        ]
        if entered:
            coverage.append(f"{section}: entered {', '.join(entered)}.")
        else:
            coverage.append(f"{section}: no information entered in this submission.")
    return coverage


def _build_summary(payload: ReportRequest, risk_level: str, tier: str) -> str:
    missing = _missing_meals(payload)
    meal_note = f" Your log is missing {', '.join(missing)}, so nutrition suggestions are limited." if missing else ""
    sleep_note = (
        " Your sleep note is included as a lifestyle factor to review."
        if payload.sleep.strip()
        else " Adding sleep duration and sleep quality next time will make the review more useful."
    )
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
        recommendations.extend([
            "Review whether symptoms appeared after any specific meal, caffeine intake, stress, exercise, or missed sleep.",
            "Plan a consistent wake time and a calming pre-sleep routine for the next few nights.",
        ])
    return recommendations[:8]


async def _deliver_to_local_receiver(submission_id: str, payload: ReportRequest, tier: str) -> None:
    async with _receiver_lock:
        receiver = _active_receiver
        if receiver is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="The local Health Management receiver is offline. Please try again when the operator dashboard is connected.",
            )
        future = asyncio.get_running_loop().create_future()
        _pending_submissions[submission_id] = future
        _pending_submission_receivers[submission_id] = receiver
    try:
        await receiver.send_json({
            "type": "health_submission",
            "submission_id": submission_id,
            "received_at": datetime.utcnow().isoformat() + "Z",
            "tier": tier,
            "data": {
                **payload.model_dump(exclude={"consent", "consent_version"}),
                "consent_record": {
                    "accepted": True,
                    "notice_version": payload.consent_version,
                    "recorded_at": datetime.utcnow().isoformat() + "Z",
                },
            },
        })
        await asyncio.wait_for(future, timeout=PENDING_ACK_TIMEOUT_SECONDS)
    except asyncio.TimeoutError:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="The local receiver did not confirm that the encrypted file was saved before the temporary relay expired. No health-history record was created.",
        )
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The local receiver disconnected before confirming the submission.",
        )
    finally:
        _pending_submissions.pop(submission_id, None)
        _pending_submission_receivers.pop(submission_id, None)


@router.websocket("/local-receiver")
async def local_receiver(websocket: WebSocket):
    global _active_receiver
    origin = websocket.headers.get("origin", "")
    allowed_origins = [item.strip() for item in settings.FRONTEND_ORIGINS.split(",") if item.strip()]
    if "*" not in allowed_origins and origin not in allowed_origins:
        await websocket.close(code=1008)
        return

    try:
        client_ip = websocket.client.host if websocket.client else "unknown"
        await run_in_threadpool(enforce_rate_limit, "receiver-auth", client_ip, 10, 900)
    except HTTPException:
        await websocket.close(code=1013)
        return

    await websocket.accept(subprotocol="health-intake")
    try:
        auth_message = await asyncio.wait_for(websocket.receive_json(), timeout=10)
        token = auth_message.get("token") if isinstance(auth_message, dict) else None
        if not await run_in_threadpool(_is_active_super_admin_token, token or ""):
            await websocket.close(code=1008)
            return

        async with _receiver_lock:
            previous = _active_receiver
            _active_receiver = websocket
        if previous is not None and previous is not websocket:
            try:
                await previous.close(code=1012)
            except Exception:
                pass

        await websocket.send_json({"type": "receiver_connected"})
        while True:
            try:
                message = await asyncio.wait_for(websocket.receive_json(), timeout=30)
            except asyncio.TimeoutError:
                # Revalidate idle connections too: an expired token or revoked
                # admin role must not keep a privileged receiver alive forever.
                if not await run_in_threadpool(_is_active_super_admin_token, token):
                    await websocket.close(code=1008)
                    return
                continue

            # Re-check every inbound message so demotion/deletion/expiry takes
            # effect without waiting for the socket to be reconnected.
            if not await run_in_threadpool(_is_active_super_admin_token, token):
                await websocket.close(code=1008)
                return

            if not isinstance(message, dict):
                continue
            if message.get("type") == "ack":
                submission_id = message.get("submission_id")
                if _resolve_pending_submission_ack(
                    submission_id,
                    message.get("receipt"),
                    websocket,
                ):
                    await websocket.send_json({
                        "type": "ack_received",
                        "submission_id": submission_id,
                    })
    except (WebSocketDisconnect, asyncio.TimeoutError):
        pass
    finally:
        async with _receiver_lock:
            if _active_receiver is websocket:
                _active_receiver = None
            _fail_pending_submissions_for_receiver(websocket)


@router.get("/intake-version")
def intake_version():
    return {"version": 3, "delivery": "ephemeral-local-relay"}

 
@router.get("/capacity")
def intake_capacity_status():
    """Public availability summary; contains aggregate counts only, never customer data."""
    with SessionLocal() as db:
        return get_capacity_snapshot(db)


@router.put("/capacity/settings")
def save_intake_capacity_settings(
    payload: CapacitySettingsUpdate,
    _admin: User = Depends(require_role("super_admin")),
):
    """Only the super admin can change daily intake capacity."""
    with SessionLocal() as db:
        return update_capacity_settings(db, payload.daily_limit, payload.accepting)


class EncryptedSubmissionEmail(BaseModel):
    submission_id: uuid.UUID
    encrypted_file: dict[str, Any]


@router.get("/intake-email-status")
def intake_email_status(_admin: User = Depends(require_role("super_admin"))):
    """Report email configuration without exposing SMTP credentials."""
    return {
        "configured": bool(
            settings.GMAIL_ADDRESS
            and settings.GMAIL_APP_PASSWORD
            and settings.CUSTOMER_SUBMISSIONS_EMAIL
        ),
        "recipient": settings.CUSTOMER_SUBMISSIONS_EMAIL or None,
    }


@router.post("/email-encrypted")
def email_encrypted_submission(
    payload: EncryptedSubmissionEmail,
    _admin: User = Depends(require_role("super_admin")),
    _rate_limit: None = Depends(rate_limit_dependency("health-email", 10, 3600)),
):
    """Email only a browser-encrypted attachment; plaintext health data is never accepted here."""
    encrypted = payload.encrypted_file
    expected_fields = {"format", "version", "cipher", "kdf", "iterations", "salt", "iv", "ciphertext"}
    if (
        set(encrypted.keys()) != expected_fields
        or encrypted.get("format") != "HM-ENCRYPTED-HEALTH-SUBMISSION"
        or encrypted.get("version") != 1
        or encrypted.get("cipher") != "AES-256-GCM"
        or encrypted.get("kdf") != "PBKDF2-SHA256"
        or encrypted.get("iterations") != 310000
        or not all(isinstance(encrypted.get(key), str) for key in ("salt", "iv", "ciphertext"))
    ):
        raise HTTPException(status_code=422, detail="Only the supported encrypted health-file format can be emailed.")
    try:
        salt = base64.b64decode(encrypted["salt"], validate=True)
        iv = base64.b64decode(encrypted["iv"], validate=True)
        ciphertext = base64.b64decode(encrypted["ciphertext"], validate=True)
    except (ValueError, TypeError):
        raise HTTPException(status_code=422, detail="The encrypted attachment is malformed.")
    if len(salt) != 16 or len(iv) != 12 or len(ciphertext) < 16:
        raise HTTPException(status_code=422, detail="The encrypted attachment is malformed.")

    if not (
        settings.GMAIL_ADDRESS
        and settings.GMAIL_APP_PASSWORD
        and settings.CUSTOMER_SUBMISSIONS_EMAIL
    ):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Encrypted email forwarding is not configured. The local encrypted download remains available.",
        )

    attachment = json.dumps(encrypted, separators=(",", ":")).encode("utf-8")
    if len(attachment) > 3_000_000:
        raise HTTPException(status_code=413, detail="The encrypted attachment is too large to email.")

    message = EmailMessage()
    submission_id = str(payload.submission_id)
    message["Subject"] = "[Health Management] Encrypted submission " + submission_id
    message["From"] = settings.GMAIL_ADDRESS
    message["To"] = settings.CUSTOMER_SUBMISSIONS_EMAIL
    message.set_content(
        "A browser-encrypted health submission is attached. "
        "The attachment uses AES-256-GCM encryption. The passphrase is not included "
        "in this email and must be kept separately. Use the offline Health Management "
        "decryptor to open the file. This email contains no plaintext health answers."
    )
    message.add_attachment(
        attachment,
        maintype="application",
        subtype="json",
        filename="health-submission-" + submission_id + ".encrypted.json",
    )

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=20) as server:
            server.login(settings.GMAIL_ADDRESS, settings.GMAIL_APP_PASSWORD)
            server.send_message(message)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The encrypted email could not be sent. You can still download the encrypted file locally and retry.",
        )

    return {"sent": True}


@router.post("/generate", response_model=ReportOut, status_code=status.HTTP_200_OK)
async def generate_report(
    payload: ReportRequest,
    current_user: User | None = Depends(get_current_user_optional),
    _rate_limit: None = Depends(rate_limit_dependency("assessment", 10, 3600)),
):
    """Relay a one-off health submission to the operator's connected local browser; never persist it."""
    if not payload.consent or payload.consent_version != CONSENT_VERSION:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please review the current privacy notice and provide explicit consent before submitting.",
        )
    tier = "customized" if (current_user and current_user.plan in ("member", "vip")) else "free"
    # Reserve a place atomically before handing off the submission. The
    # aggregate counter stores no customer or health information.
    with SessionLocal() as capacity_db:
        capacity_day = reserve_daily_capacity(capacity_db)

    submission_id = str(uuid.uuid4())
    try:
        await _deliver_to_local_receiver(submission_id, payload, tier)
    except BaseException:
        # Receiver offline, timeout, or cancellation: return the reserved place.
        release_daily_capacity(capacity_day)
        raise

    risk_level = _risk_level(payload.symptom_details)
    output = {
        "summary": _build_summary(payload, risk_level, tier),
        "risk_level": risk_level,
        "recommendations": _build_recommendations(payload, risk_level, tier),
        "information_coverage": _build_information_coverage(payload),
        "disclaimer": DISCLAIMER,
        "tier": tier,
    }
    return ReportOut(id=submission_id, created_at=datetime.utcnow(), **output)


@router.get("", response_model=list[ReportOut])
def list_my_reports():
    raise HTTPException(
        status_code=status.HTTP_410_GONE,
        detail="Health report history is not stored or available on this website.",
    )
