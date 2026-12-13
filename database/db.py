
from pathlib import Path
import sqlite3


def init_db():

  #.parent marks the first parent dir here database
  db_path=Path(__file__).resolve().parent.parent/"data.db"

  connection=sqlite3.connect(db_path)
  try:
    connection.execute("""
     CREATE TABLE IF NOT EXISTS users(
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     username TEXT NOT NULL UNIQUE,
     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)
    """)
    connection.commit() #saves the changes
  finally:
    connection.close()


