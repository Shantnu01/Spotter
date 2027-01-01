from datetime import date

from .db import get_conn


def get_daily_recommendation(user_id: int, rec_date: date) -> dict | None:
    """Fetch saved daily recommendation state for a user and date."""

    with get_conn() as conn:
        return conn.execute(
            """
            SELECT user_id, rec_date, daily_mix, suggestions, excluded_names, updated_at
            FROM daily_recommendations
            WHERE user_id = %s AND rec_date = %s
            """,
            (user_id, rec_date),
        ).fetchone()


def save_daily_recommendation(
    user_id: int,
    rec_date: date,
    daily_mix: list[str],
    suggestions: list[str | None],
    excluded_names: list[str],
) -> dict:
    """Insert or update a user's daily recommendation slots."""

    with get_conn() as conn:
        return conn.execute(
            """
            INSERT INTO daily_recommendations
                (user_id, rec_date, daily_mix, suggestions, excluded_names)
            VALUES (%s, %s, %s, %s, %s)
            ON CONFLICT (user_id, rec_date) DO UPDATE SET
                daily_mix = EXCLUDED.daily_mix,
                suggestions = EXCLUDED.suggestions,
                excluded_names = EXCLUDED.excluded_names,
                updated_at = NOW()
            RETURNING user_id, rec_date, daily_mix, suggestions, excluded_names, updated_at
            """,
            (user_id, rec_date, daily_mix, suggestions, excluded_names),
        ).fetchone()


def get_todays_scheduled_workouts(user_id: int, today: date) -> list[dict]:
    """Return all exercises scheduled for today across all active enrollments."""

    with get_conn() as conn:
        return conn.execute(
            """
            SELECT
                sw.id AS scheduled_id,
                sw.enrollment_id,
                e.plan_name,
                sw.day_number,
                sw.exercise_name AS exercise,
                sw.target_sets AS sets,
                sw.target_reps AS reps,
                sw.completed
            FROM scheduled_workouts sw
            JOIN enrollments e ON e.id = sw.enrollment_id
            WHERE sw.user_id = %s
              AND e.user_id = %s
              AND e.status = 'active'
              AND sw.scheduled_date = %s
            ORDER BY sw.enrollment_id ASC, sw.id ASC
            """,
            (user_id, user_id, today),
        ).fetchall()