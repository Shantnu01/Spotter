import secrets
import time
import hashlib
from database.db import get_conn

SESSION_TTL_SECONDS = 3600

def _hash_token(token:str)->str:
    return hashlib.sha256(token.encode()).hexdigest()




def create_session(user_id: int) -> str:
     
    token = secrets.token_urlsafe(32)
    with get_conn() as conn:
        conn.execute("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (%s, %s, NOW() + INTERVAL '3600 seconds')", (_hash_token(token), user_id))
        return token


def get_session_user(token: str) -> int | None:
   with get_conn() as conn:
      row = conn.execute("SELECT user_id FROM sessions WHERE token_hash = %s AND expires_at > NOW()", (_hash_token(token),)).fetchone()
      return row["user_id"] if row else None

def delete_session(token:str)->None:
    with get_conn() as conn :
        conn.execute("""DELETE FROM sessions WHERE token_hash =%s;""",(_hash_token(token),))
        return None
       
