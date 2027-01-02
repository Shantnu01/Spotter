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
    conn.execute("""CREATE TABLE IF NOT EXISTS fitness_profiles(
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    goals TEXT[] NOT NULL DEFAULT '{}',
    days_per_week INTEGER NOT NULL DEFAULT 3,
    minutes_per_session INTEGER NOT NULL DEFAULT 30,
    equipment TEXT[] NOT NULL DEFAULT '{}',
    restrictions TEXT[] NOT NULL DEFAULT '{}',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );""")

    conn.execute("""CREATE TABLE IF NOT EXISTS exercise_catalog(
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    muscle_groups TEXT[] NOT NULL DEFAULT '{}',
    equipment_required TEXT[] NOT NULL DEFAULT '{}',
    contraindications TEXT[] NOT NULL DEFAULT '{}',
    difficulty TEXT NOT NULL DEFAULT 'beginner'
    );""")

    conn.execute("""CREATE TABLE IF NOT EXISTS daily_recommendations (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rec_date DATE NOT NULL DEFAULT CURRENT_DATE,
    daily_mix TEXT[] NOT NULL DEFAULT '{}',
    suggestions TEXT[] NOT NULL DEFAULT '{}',
    excluded_names TEXT[] NOT NULL DEFAULT '{}',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, rec_date)
);""")
    conn.execute("""CREATE TABLE IF NOT EXISTS enrollments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_name TEXT NOT NULL,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL DEFAULT 'active'
);""")
    conn.execute("""CREATE TABLE IF NOT EXISTS scheduled_workouts (
    id SERIAL PRIMARY KEY,
    enrollment_id INTEGER NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scheduled_date DATE NOT NULL,
    day_number INTEGER NOT NULL,
    exercise_name TEXT NOT NULL,
    target_sets INTEGER NOT NULL,
    target_reps INTEGER NOT NULL,
    completed BOOLEAN NOT NULL DEFAULT FALSE
);""")
    conn.execute("""CREATE INDEX IF NOT EXISTS idx_scheduled_user_date
ON scheduled_workouts(user_id, scheduled_date);""")
    conn.execute("""CREATE TABLE IF NOT EXISTS user_exercise_eligibility (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    exercise_name TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('safe', 'warning', 'restricted')),
    reason TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, exercise_name)
);""")
    conn.execute("""ALTER  TABLE enrollments ADD COLUMN IF NOT EXISTS approval_key TEXT UNIQUE;""")
    



