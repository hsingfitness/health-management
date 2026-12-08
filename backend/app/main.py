from fastapi import Depends, FastAPI, HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .deps import require_role
from .models import User
from .database import Base, SessionLocal, engine, run_column_migrations, run_data_backfills
from .routers import admin, auth, categories, contact, digital, education, payments, products, reports, suppliers, supplier_catalogue, purchase_orders
from .seed import reorganize_into_health_goals, seed_categories, seed_products

# Creates tables if they don't exist yet. Fine for this project's current size;
# swap for Alembic migrations later if the schema grows.
Base.metadata.create_all(bind=engine)

# Adds any columns that were added to a model after the table already
# existed in a deployed database (create_all() above only creates whole
# missing tables, never alters existing ones).
run_column_migrations()
run_data_backfills()

with SessionLocal() as _db:
    seed_categories(_db)
    seed_products(_db)
    reorganize_into_health_goals(_db)

app = FastAPI(title="Health Management API")

# The largest supported JSON payload is the 1 MB supplier CSV import, with
# headroom for JSON overhead. File uploads use signed Storage URLs instead.
MAX_JSON_REQUEST_BYTES = 2 * 1024 * 1024

@app.middleware("http")
async def limit_json_request_size(request, call_next):
    if (
        request.method in {"POST", "PUT", "PATCH"}
        and request.headers.get("content-type", "").split(";", 1)[0].strip().lower() == "application/json"
    ):
        raw_length = request.headers.get("content-length")
        if raw_length is None:
            return JSONResponse(
                status_code=411,
                content={"detail": "A Content-Length header is required for JSON requests."},
            )
        try:
            content_length = int(raw_length)
        except (TypeError, ValueError):
            return JSONResponse(status_code=400, content={"detail": "Invalid Content-Length header."})
        if content_length < 0:
            return JSONResponse(status_code=400, content={"detail": "Invalid Content-Length header."})
        if content_length > MAX_JSON_REQUEST_BYTES:
            return JSONResponse(status_code=413, content={"detail": "JSON request body is too large."})
    return await call_next(request)

origins = (
    ["*"]
    if settings.FRONTEND_ORIGINS.strip() == "*"
    else [o.strip() for o in settings.FRONTEND_ORIGINS.split(",") if o.strip()]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    # Authentication uses explicit Bearer tokens, not cross-site cookies.
    # Keeping credentials disabled makes wildcard CORS safe for local/dev defaults.
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def add_security_headers(request, call_next):
    """Apply baseline browser security and prevent API data from being cached."""
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")

    if request.url.path == "/api" or request.url.path.startswith("/api/"):
        # Includes account, order, and one-off health-assessment responses.
        response.headers["Cache-Control"] = "no-store"

    # GitHub Pages and Render terminate public TLS at their managed edges.
    # Render may forward an internal HTTP request to the ASGI process even when
    # the visitor used HTTPS, so production responses must still advertise HSTS.
    if settings.APP_ENV == "production" or request.url.scheme == "https":
        response.headers.setdefault("Strict-Transport-Security", "max-age=31536000")

    return response

app.include_router(auth.router, prefix="/api")
app.include_router(payments.router, prefix="/api")
app.include_router(education.router, prefix="/api")
app.include_router(digital.router, prefix="/api")
app.include_router(reports.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(categories.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(suppliers.router, prefix="/api")
app.include_router(supplier_catalogue.router, prefix="/api")
app.include_router(purchase_orders.router, prefix="/api")
app.include_router(contact.router, prefix="/api")


@app.api_route("/", methods=["GET", "HEAD"])
def health_check():
    return {"status": "ok"}


@app.get("/api/health")
def database_health_check():
    """Render health check: verify both the API process and database connection."""
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError:
        raise HTTPException(status_code=503, detail="Database unavailable")
    return {"status": "ok", "database": "connected"}


@app.get("/api/status")
def integration_status(_admin: User = Depends(require_role("super_admin"))):
    """
    Reports which optional integrations have credentials configured,
    without ever exposing the actual secret values. Useful for diagnosing
    'it should be set but the server says it isn't' issues.
    """
    return {
        "app_environment": settings.APP_ENV,
        "database": bool(settings.DATABASE_URL and not settings.DATABASE_URL.startswith("sqlite")),
        "stripe_configured": bool(settings.STRIPE_SECRET_KEY),
        "stripe_webhook_configured": bool(settings.STRIPE_WEBHOOK_SECRET),
        "private_digital_storage_configured": bool(settings.SUPABASE_URL and settings.SUPABASE_SECRET_KEY),
        "gmail_configured": bool(settings.GMAIL_ADDRESS and settings.GMAIL_APP_PASSWORD),
        "rate_limit_configured": bool(settings.RATE_LIMIT_REDIS_URL),
    }
