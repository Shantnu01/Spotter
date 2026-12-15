import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "data.db"


def get_user(username: str):
    connection = sqlite3.connect(DB_PATH, timeout=5.0)
    connection.row_factory = sqlite3.Row
    try:
        cursor = connection.execute(
            "SELECT id, username, created_at FROM users WHERE username = ?",
            (username,),
        )
        return cursor.fetchone()
    finally:
        connection.close()


def create_user(username: str):
    connection = sqlite3.connect(DB_PATH, timeout=5.0)
    connection.row_factory = sqlite3.Row
    try:
        cursor = connection.execute(
            "INSERT INTO users (username) VALUES (?)",
            (username,),
        )
        user = connection.execute(
            "SELECT id, username, created_at FROM users WHERE id = ?",
            (cursor.lastrowid,),
        ).fetchone()
        connection.commit()
        return user
    finally:
        connection.close()