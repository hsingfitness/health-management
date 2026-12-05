"""Shared Redis-backed rate limiting for public API entry points."""
import hashlib
import hmac
from functools import lru_cache

from fastapi import HTTPException, Request, status
from redis import Redis
from redis.exceptions import RedisError

from .config import settings

_WINDOW_COUNTER_LUA = """
local current = redis.call('INCR', KEYS[1])
if current == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return current
"""


@lru_cache(maxsize=1)
def _redis_client() -> Redis:
    return Redis.from_url(
        settings.RATE_LIMIT_REDIS_URL,
        decode_responses=True,
        socket_connect_timeout=2,
        socket_timeout=2,
        health_check_interval=30,
    )


def _rate_limit_key(scope: str, client_ip: str) -> str:
    digest = hmac.new(
        settings.JWT_SECRET.encode("utf-8"),
        (client_ip or "unknown").encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return f"hm:rate-limit:v1:{scope}:{digest}"


def enforce_rate_limit(scope: str, client_ip: str, limit: int, window_seconds: int) -> None:
    """Apply a shared fixed-window limit; fail closed if configured Redis is down."""
    if not settings.RATE_LIMIT_REDIS_URL:
        return

    key = _rate_limit_key(scope, client_ip)
    try:
        client = _redis_client()
        count = int(client.eval(_WINDOW_COUNTER_LUA, 1, key, window_seconds))
        if count > limit:
            ttl = client.ttl(key)
            retry_after = max(int(ttl), 1) if ttl is not None and int(ttl) > 0 else window_seconds
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please wait before trying again.",
                headers={"Retry-After": str(retry_after)},
            )
    except HTTPException:
        raise
    except (RedisError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Request protection is temporarily unavailable. Please try again shortly.",
            headers={"Retry-After": "30"},
        )


def rate_limit_dependency(scope: str, limit: int, window_seconds: int):
    """Build a FastAPI dependency using the connection address, not raw XFF."""
    def dependency(request: Request) -> None:
        client_ip = request.client.host if request.client else "unknown"
        enforce_rate_limit(scope, client_ip, limit, window_seconds)

    return dependency
