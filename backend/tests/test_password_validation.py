import os
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

os.environ.setdefault("DATABASE_URL", "sqlite:///./password_validation_test.sqlite")
os.environ.setdefault("JWT_SECRET", "password-validation-test-secret")

import pytest
from pydantic import ValidationError

from app.schemas import LoginRequest, OperatorCreate, SignupRequest


@pytest.mark.parametrize("model,payload", [
    (SignupRequest, {"name": "Test", "email": "test@example.com"}),
    (OperatorCreate, {"name": "Test", "email": "test@example.com"}),
])
def test_account_creation_accepts_password_at_bcrypt_byte_limit(model, payload):
    model.model_validate({**payload, "password": "é" * 36})


@pytest.mark.parametrize("model,payload", [
    (SignupRequest, {"name": "Test", "email": "test@example.com"}),
    (OperatorCreate, {"name": "Test", "email": "test@example.com"}),
    (LoginRequest, {"email": "test@example.com"}),
])
def test_password_over_bcrypt_byte_limit_is_rejected(model, payload):
    with pytest.raises(ValidationError, match="72 UTF-8 bytes"):
        model.model_validate({**payload, "password": "é" * 37})


def test_login_password_has_reasonable_character_length_limit():
    with pytest.raises(ValidationError):
        LoginRequest.model_validate({
            "email": "test@example.com",
            "password": "x" * 100_000,
        })
