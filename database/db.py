from dotenv import load_dotenv
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool
import os 
from contextlib import contextmanager

load_dotenv()

pool = ConnectionPool(
  conninfo = os.getenv("DATABASE_URL") or "",
  min_size = 1,
  max_size = 5,
  open = False,
  max_lifetime = 1800,
  check = ConnectionPool.check_connection,
  kwargs = {"row_factory":dict_row, "connect_timeout": 5},
)

def init_pool():
  db_url = os.getenv("DATABASE_URL")
  if not db_url:
    raise RuntimeError("DATABASE_URL is not set")
  return pool.open(wait=True)

def close_pool():
  return pool.close()

@contextmanager
def get_conn():
  with pool.connection() as conn:
    yield conn


def init_db():
  with get_conn() as conn:
    conn.execute("""CREATE TABLE IF NOT EXISTS users (
                     id SERIAL PRIMARY KEY,
                     username TEXT NOT NULL UNIQUE,
                     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                     )""")
    conn.execute("""CREATE TABLE IF NOT EXISTS exercises(
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, 
    exercise_name TEXT NOT NULL,
    reps INTEGER NOT NULL,
    sets INTEGER NOT NULL,
    time DOUBLE PRECISION NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())""")
    conn.execute("CREATE INDEX IF NOT EXISTS idx_exercises_user_date ON exercises( user_id,created_at)")
    conn.execute("""ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;""")
    conn.execute("""CREATE TABLE IF NOT EXISTS sessions(
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);""")

