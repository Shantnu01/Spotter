from .db import get_conn
import hashlib
import secrets
import hmac

def get_user(username: str):
    with get_conn() as conn:
        cursor = conn.execute(
            "SELECT id, username, password_hash, created_at FROM users WHERE username = %s",
            (username,)
        )
        return cursor.fetchone()
    
    
   


def create_user(username: str, password: str | None = None):
    with get_conn() as conn:
        cursor = conn.execute(
            "INSERT INTO users (username,password_hash) VALUES (%s , %s ) RETURNING id,username,created_at",
            (username,password)
        )
        return cursor.fetchone()
       

def hash_password(password:str)->str:
    salt=secrets.token_bytes(16)
    digest=hashlib.scrypt(password.encode(),salt=salt,n=2**14,r=8,p=1)
    return f"{salt.hex()}:{digest.hex()}"

def verify_password(password:str,stored:str | None)->bool:
    if not stored or ":" not in stored:
        return False
    salt_hex,digest_hex=stored.split(":",1)
    salt=bytes.fromhex(salt_hex)
    expected = bytes.fromhex(digest_hex)
    actual=hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    return hmac.compare_digest(actual, expected)

