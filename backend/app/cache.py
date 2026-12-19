import json
import redis

from app.config import settings

redis_client = redis.from_url(
  settings.REDIS_URL,
  decode_responses=True,
  socket_connect_timeout=1,
)


def cache_get(key: str):
  try:
    raw = redis_client.get(key)
    return json.loads(raw) if raw else None
  except Exception:
    return None


def cache_set(key: str, value, ttl_seconds: int=60) -> None:
  try:
    redis_client.set(key, json.dumps(value, default=str), ex=ttl_seconds)
  except Exception:
    pass


def cache_delete(*keys: str) -> None:
  try:
    if keys:
      redis_client.delete(*keys)
  except Exception:
    pass

def cache_delete_prefix(prefix: str) -> None:
  try:
    keys = list(redis_client.scan_iter(f"{prefix}"))
    if keys:
      redis_client.delete(*keys)
  except Exception:
    pass