import os
from urllib.parse import urlsplit

from dotenv import load_dotenv

load_dotenv()


class Settings:
    def __init__(self):
        # Set APP_ENV=production on Render to enable strict startup checks.
        self.APP_ENV = os.getenv("APP_ENV", "development").strip().lower()

        # PostgreSQL connection string from Supabase.
        # Prefer the Supabase Session pooler URI for Render deployments.
        self.DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./dev.db")

        # Secret used to sign JWTs. Production must use a unique random value.
        self.JWT_SECRET = os.getenv(
            "JWT_SECRET",
            "dev-secret-change-me-before-deploying-to-production-please",
        )
        self.JWT_ALGORITHM = "HS256"
        self.JWT_EXPIRES_MINUTES = int(os.getenv("JWT_EXPIRES_MINUTES", "10080"))

        # Comma-separated list of allowed frontend origins.
        self.FRONTEND_ORIGINS = os.getenv("FRONTEND_ORIGINS", "*")
        # Full public site URL, including a GitHub Pages repository subpath.
        # Keep this separate from FRONTEND_ORIGINS, which must contain origins only.
        self.FRONTEND_BASE_URL = os.getenv("FRONTEND_BASE_URL", "").strip()

        # Server-only credentials for signing short-lived URLs to private learning files.
        self.SUPABASE_URL = os.getenv("SUPABASE_URL", "https://fcmjcwiqsgffkuuobamd.supabase.co").strip()
        self.SUPABASE_SECRET_KEY = (os.getenv("SUPABASE_SECRET_KEY") or os.getenv("SUPABASE_SERVICE_ROLE_KEY") or "").strip()

        # Shared Redis/Valkey store for distributed public-endpoint rate limits.
        self.RATE_LIMIT_REDIS_URL = os.getenv("RATE_LIMIT_REDIS_URL", "").strip()

        # Stripe (used once payments are wired up)
        self.STRIPE_SECRET_KEY = os.getenv("STRIPE_SECRET_KEY", "")
        self.STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET", "")
        # Active recurring Stripe Price dedicated to Education membership.
        self.EDUCATION_STRIPE_PRICE_ID = os.getenv("EDUCATION_STRIPE_PRICE_ID", "").strip()

        # Gmail SMTP sender credentials; never expose these in frontend code.
        self.GMAIL_ADDRESS = os.getenv("GMAIL_ADDRESS", "")
        self.GMAIL_APP_PASSWORD = os.getenv("GMAIL_APP_PASSWORD", "")
        # Destination for contact enquiries and encrypted health-submission copies.
        self.CUSTOMER_SUBMISSIONS_EMAIL = os.getenv("CUSTOMER_SUBMISSIONS_EMAIL", "").strip()

    def validate(self) -> None:
        """Fail fast rather than silently running an unsafe production setup."""
        if self.APP_ENV != "production":
            return

        problems = []
        if self.DATABASE_URL.startswith("sqlite"):
            problems.append("DATABASE_URL must point to the production PostgreSQL database")
        if len(self.JWT_SECRET) < 32 or self.JWT_SECRET.startswith("dev-secret"):
            problems.append("JWT_SECRET must be a unique random value of at least 32 characters")
        configured_origins = [
            origin.strip()
            for origin in self.FRONTEND_ORIGINS.split(",")
            if origin.strip()
        ]
        if not configured_origins or "*" in configured_origins:
            problems.append("FRONTEND_ORIGINS must list exact trusted frontend origins and must not contain '*'")
        if self.FRONTEND_BASE_URL:
            parsed_base = urlsplit(self.FRONTEND_BASE_URL)
            if parsed_base.scheme != "https" or not parsed_base.netloc or parsed_base.query or parsed_base.fragment:
                problems.append("FRONTEND_BASE_URL must be an HTTPS URL without a query or fragment")
            else:
                base_origin = f"{parsed_base.scheme}://{parsed_base.netloc}"
                allowed_origins = [origin.strip().rstrip("/") for origin in self.FRONTEND_ORIGINS.split(",")]
                if base_origin not in allowed_origins:
                    problems.append("FRONTEND_BASE_URL must use an origin listed in FRONTEND_ORIGINS")

        if problems:
            raise RuntimeError("Invalid production configuration: " + "; ".join(problems))


settings = Settings()
settings.validate()
