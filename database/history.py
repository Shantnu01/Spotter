from .db import get_conn



def record_completed_sets(
    user_id: int,
    exercise_name: str,
    reps: int,
    sets: int,
    elapsed_seconds: float,
) -> None:
        with get_conn() as conn:   
         conn.execute(
            """
            INSERT INTO exercises (user_id, exercise_name, reps, sets, time)
            VALUES (%s,%s,%s,%s,%s) 
            """,
            (user_id, exercise_name, reps, sets, elapsed_seconds)
        )
         
       



def get_daily_history(user_id: int, days: int | None = None) -> list[dict]:
    with get_conn() as conn:
        if days is None:
            rows = conn.execute(
                """
                SELECT
                    exercise_name AS exercise,
                    (created_at AT TIME ZONE 'UTC')::date::text AS date,
                    SUM(reps) AS reps,
                    SUM(sets) AS sets,
                    SUM(time) AS time_seconds
                FROM exercises
                WHERE user_id = %s
                GROUP BY exercise_name,(created_at AT TIME ZONE 'UTC')::date ORDER BY date DESC, exercise_name ASC""",
                (user_id,),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT
                    exercise_name AS exercise,
                    (created_at AT TIME ZONE 'UTC')::date::text AS date,
                    SUM(reps) AS reps,
                    SUM(sets) AS sets,
                    SUM(time) AS time_seconds
                FROM exercises
                WHERE user_id = %s
                  AND created_at >= NOW() - (%s * INTERVAL '1 day')
                GROUP BY exercise_name,(created_at AT TIME ZONE 'UTC')::date ORDER BY date DESC, exercise_name ASC""",
                (user_id, days),
            ).fetchall()
        return rows
  



        
         
