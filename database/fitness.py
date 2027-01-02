from .db import get_conn
from schemas.fitness import FitnessProfileUpdate

def upsert_profile(user_id: int, data: FitnessProfileUpdate) -> dict:
    """Create or update a user's fitness profile in PostgreSQL."""

    with get_conn() as conn:
        return conn.execute(
            """
            INSERT INTO fitness_profiles
                (user_id, goals, days_per_week, minutes_per_session, equipment, restrictions)
            VALUES (%s, %s, %s, %s, %s, %s)
            ON CONFLICT (user_id) DO UPDATE SET
                goals = EXCLUDED.goals,
                days_per_week = EXCLUDED.days_per_week,
                minutes_per_session = EXCLUDED.minutes_per_session,
                equipment = EXCLUDED.equipment,
                restrictions = EXCLUDED.restrictions,
                updated_at = NOW()
            RETURNING *
            """,
            (
                user_id,
                data.goals,
                data.days_per_week,
                data.minutes_per_session,
                data.equipment,
                data.restrictions,
            ),
        ).fetchone()

def get_profile(user_id: int) -> dict | None:
    """Fetch a user's fitness profile by user ID, or None if not created yet."""

    with get_conn() as conn:
        return conn.execute(
            "SELECT * FROM fitness_profiles WHERE user_id = %s",
            (user_id,),
        ).fetchone()


SEED_EXERCISES = [
    ("Squats", ["quads", "glutes"], [], ["knee_pain"], "beginner"),
    ("Reverse lunges", ["quads", "glutes"], [], ["knee_pain"], "beginner"),
    ("Romanian deadlifts", ["hamstrings", "glutes"], ["dumbbells"], ["lower_back_injury"], "intermediate"),
    ("Glute bridges", ["glutes"], [], [], "beginner"),
    ("Calf raises", ["calves"], [], ["ankle_injury"], "beginner"),
    ("Push-ups", ["chest", "triceps"], [], ["wrist_pain", "shoulder_injury"], "beginner"),
    ("Dumbbell rows", ["back", "biceps"], ["dumbbells"], ["lower_back_injury"], "beginner"),
    ("Shoulder press", ["shoulders", "triceps"], ["dumbbells"], ["shoulder_injury"], "intermediate"),
    ("Bicep curls", ["biceps"], ["dumbbells"], ["elbow_pain"], "beginner"),
    ("Tricep extensions", ["triceps"], ["dumbbells"], ["elbow_pain"], "beginner"),
    ("Plank", ["core"], [], ["wrist_pain", "lower_back_injury"], "beginner"),
    ("Crunches", ["core"], [], ["neck_pain", "lower_back_injury"], "beginner"),
]


def seed_exercise_catalog() -> None:
    """Insert the default exercise catalog rows if they do not already exist."""

    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.executemany(
                """
                INSERT INTO exercise_catalog
                    (name, muscle_groups, equipment_required, contraindications, difficulty)
                VALUES (%s, %s, %s, %s, %s)
                ON CONFLICT (name) DO NOTHING
                """,
                SEED_EXERCISES,
            )

def list_catalog()->list[dict]:
    """Return all exercises in the catalog ordered by ID."""

    with get_conn() as conn:
      return  conn.execute("""SELECT * FROM exercise_catalog ORDER BY id;""").fetchall()


def save_user_eligibility(user_id: int, rows: list[tuple[str, str, str]]) -> None:
    """Replace a user's precomputed eligibility rows in one transaction."""
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "DELETE FROM user_exercise_eligibility WHERE user_id = %s",
                (user_id,),
            )
            if rows:
                cur.executemany(
                    """
                    INSERT INTO user_exercise_eligibility
                        (user_id, exercise_name, status, reason, updated_at)
                    VALUES (%s, %s, %s, %s, NOW())
                    """,
                    [(user_id, name, status, reason) for name, status, reason in rows],
                )


def get_user_eligibility(user_id: int) -> list[dict]:
    """Return precomputed eligibility statuses for a user."""
    with get_conn() as conn:
        return conn.execute(
            """
            SELECT exercise_name, status, reason, updated_at
            FROM user_exercise_eligibility
            WHERE user_id = %s
            ORDER BY exercise_name
            """,
            (user_id,),
        ).fetchall()
        