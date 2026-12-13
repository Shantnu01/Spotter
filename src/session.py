import secrets
import time

SESSION_TTL_SECONDS = 3600
_sessions: dict[str, tuple[int, float]] = {}


def create_session(user_id: int) -> str:
    now = time.monotonic()
    expired = [tok for tok, (_, exp) in _sessions.items() if exp <= now]
    for tok in expired:
        _sessions.pop(tok, None)

    token = secrets.token_urlsafe(32)
    _sessions[token] = (user_id, now + SESSION_TTL_SECONDS)
    return token


def get_session_user(token: str) -> int | None:
    entry = _sessions.get(token)
    if entry is None:
        return None
    user_id, expires_at = entry
    if time.monotonic() >= expires_at:
        _sessions.pop(token, None)
        return None
    return user_id
