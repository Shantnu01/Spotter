from datetime import date

from .db import get_conn


def get_active_enrollments(user_id: int) -> list[dict]:
    with get_conn() as conn:
        return conn.execute(
            """
            SELECT id, plan_name, start_date
            FROM enrollments
            WHERE user_id = %s AND status = 'active'
            ORDER BY id ASC
            """,
            (user_id,),
        ).fetchall()


def create_enrollment_with_schedule(
    user_id: int,
    plan_name: str,
    start_date: date,
    sessions: list[dict],
    approval_key: str,
) -> int:
    with get_conn() as conn:
        with conn.transaction():
            row = conn.execute(
                """
                INSERT INTO enrollments (user_id, plan_name, start_date, status, approval_key)
                VALUES (%s, %s, %s, 'active', %s)
                ON CONFLICT (approval_key) DO NOTHING
                RETURNING id
                """,
                (user_id, plan_name, start_date, approval_key),
            ).fetchone()

            if row is None:
                existing = conn.execute(
                    "SELECT id FROM enrollments WHERE approval_key = %s AND user_id = %s",
                    (approval_key, user_id),
                ).fetchone()
                if existing is None:
                    raise ValueError("approval_key already belongs to another user")
                return existing["id"]

            enrollment_id = row["id"]

            with conn.cursor() as cur:
                cur.executemany(
                    """
                    INSERT INTO scheduled_workouts
                        (enrollment_id, user_id, scheduled_date, day_number,
                         exercise_name, target_sets, target_reps)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    """,
                    [
                        (
                            enrollment_id,
                            user_id,
                            s["scheduled_date"],
                            s["day_number"],
                            s["exercise_name"],
                            s["target_sets"],
                            s["target_reps"],
                        )
                        for s in sessions
                    ],
                )
            return enrollment_id
