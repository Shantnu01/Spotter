
from pathlib import Path
import sqlite3


def init_db():

  #.parent marks the first parent dir here database
  db_path=Path(__file__).resolve().parent.parent/"data.db"

  connection=sqlite3.connect(db_path, timeout=5.0)
  try:
    connection.execute("PRAGMA journal_mode=WAL;")
    connection.execute("""
     CREATE TABLE IF NOT EXISTS users(
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     username TEXT NOT NULL UNIQUE,
     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)
    """)
    connection.execute("""
      CREATE TABLE IF NOT EXISTS exercises(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id),
        exercise_name TEXT NOT NULL,
        reps INTEGER NOT NULL,
        sets INTEGER NOT NULL,
        time REAL NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    """)
    connection.execute("""
      CREATE INDEX IF NOT EXISTS idx_exercises_user_date
      ON exercises(user_id, created_at)
    """)
    connection.commit() #saves the changes
  finally:
    connection.close()


