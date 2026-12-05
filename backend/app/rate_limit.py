"""Shared Redis-backed rate limiting with a bounded per-process fallback."""
import hashlib
import hmac
import math
import threading
import time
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

# Redis provides cross-instance limits. If it is not configured, this bounded
# fallback still protects each API process; it is deliberately not advertised
# as equivalent to a shared limiter.
_LOCAL_MAX_ENTRIES = 10_000
_LOCAL_SWEEP_INTERVAL = 256
_local_counters: dict[str, tuple[int, float]] = {}
_local_calls = 0
_local_lock = threading.Lock()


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


def _enforce_local_rate_limit(key: str, limit: int, window_seconds: int) -> None:
    """Enforce a bounded fixed-window limit within this API process."""
    global _local_calls
    now = time.monotonic()
    with _local_lock:
        _local_calls += 1
        current = _local_counters.get(key)
        if current is None:
            # Reclaim expired entries before admitting a new client key. Never
            # evict an active counter: doing so would let source-IP rotation
            # erase another client's quota.
            if len(_local_counters) >= _LOCAL_MAX_ENTRIES:
                expired = [item_key for item_key, value in _local_counters.items() if value[1] <= now]
                for item_key in expired:
                    _local_counters.pop(item_key, None)
            if len(_local_counters) >= _LOCAL_MAX_ENTRIES:
                capacity_retry_after = max(
                    math.ceil(min(value[1] for value in _local_counters.values()) - now),
                    1,
                )
                count = None
                expires_at = now
            else:
                count = 1
                expires_at = now + window_seconds
                _local_counters[key] = (count, expires_at)
        elif current[1] <= now:
            count = 1
            expires_at = now + window_seconds
            _local_counters[key] = (count, expires_at)
        else:
            count = current[0] + 1
            expires_at = current[1]
            _local_counters[key] = (count, expires_at)

        if _local_calls % _LOCAL_SWEEP_INTERVAL == 0:
            expired = [item_key for item_key, value in _local_counters.items() if value[1] <= now]
            for item_key in expired:
                _local_counters.pop(item_key, None)

        retry_after = max(math.ceil(expires_at - now), 1)

    if count is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Local request protection is at capacity. Please try again shortly.",
            headers={"Retry-After": str(capacity_retry_after)},
        )
    if count > limit:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Please wait before trying again.",
            headers={"Retry-After": str(retry_after)},
        )


def enforce_rate_limit(scope: str, client_ip: str, limit: int, window_seconds: int) -> None:
    """Use shared Redis limits when configured; otherwise use a local fallback."""
    key = _rate_limit_key(scope, client_ip)
    if not settings.RATE_LIMIT_REDIS_URL:
        _enforce_local_rate_limit(key, limit, window_seconds)
        return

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
