import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    # Set APP_ENV=production on Render to enable strict startup checks.
    APP_ENV: str = os.getenv("APP_ENV", "development").strip().lower()

    # PostgreSQL connection string from Supabase.
    # Prefer the Supabase Session pooler URI for Render deployments.
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./dev.db")

    # Secret used to sign JWTs. Production must use a unique random value.
    JWT_SECRET: str = os.getenv("JWT_SECRET", "dev-secret-change-me-before-deploying-to-production-please")
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRES_MINUTES: int = int(os.getenv("JWT_EXPIRES_MINUTES", "10080"))

    # Comma-separated list of allowed frontend origins.
    FRONTEND_ORIGINS: str = os.getenv("FRONTEND_ORIGINS", "*")

    # Stripe (used once payments are wired up)
    STRIPE_SECRET_KEY: str = os.getenv("STRIPE_SECRET_KEY", "")
    STRIPE_WEBHOOK_SECRET: str = os.getenv("STRIPE_WEBHOOK_SECRET", "")

    # Gmail SMTP (used to forward contact-form submissions to your inbox)
    GMAIL_ADDRESS: str = os.getenv("GMAIL_ADDRESS", "")
    GMAIL_APP_PASSWORD: str = os.getenv("GMAIL_APP_PASSWORD", "")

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
