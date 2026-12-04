import os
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

        # Stripe (used once payments are wired up)
        self.STRIPE_SECRET_KEY = os.getenv("STRIPE_SECRET_KEY", "")
        self.STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET", "")

        # Gmail SMTP (used to forward contact-form submissions to your inbox)
        self.GMAIL_ADDRESS = os.getenv("GMAIL_ADDRESS", "")
        self.GMAIL_APP_PASSWORD = os.getenv("GMAIL_APP_PASSWORD", "")

    def validate(self) -> None:
        """Fail fast rather than silently running an unsafe production setup."""
        if self.APP_ENV != "production":
            return

        problems = []
        if self.DATABASE_URL.startswith("sqlite"):
            problems.append("DATABASE_URL must point to the production PostgreSQL database")
        if len(self.JWT_SECRET) < 32 or self.JWT_SECRET.startswith("dev-secret"):
            problems.append("JWT_SECRET must be a unique random value of at least 32 characters")
        if not self.FRONTEND_ORIGINS.strip() or self.FRONTEND_ORIGINS.strip() == "*":
            problems.append("FRONTEND_ORIGINS must list the exact trusted frontend origin(s), not '*'")

        if problems:
            raise RuntimeError("Invalid production configuration: " + "; ".join(problems))


settings = Settings()
settings.validate()
