import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "data.db"


def record_completed_sets(
    user_id: int,
    exercise_name: str,
    reps: int,
    sets: int,
    elapsed_seconds: float,
) -> None:
    connection = sqlite3.connect(DB_PATH, timeout=5.0)
    try:
        connection.execute(
            """
            INSERT INTO exercises (user_id, exercise_name, reps, sets, time)
            VALUES (?, ?, ?, ?, ?)
            """,
            (user_id, exercise_name, reps, sets, elapsed_seconds),
        )
        connection.commit()
    finally:
        connection.close()


def get_daily_history(user_id: int) -> list[dict]:
    connection = sqlite3.connect(DB_PATH, timeout=5.0)
    connection.row_factory = sqlite3.Row
    try:
        rows = connection.execute(
            """
            SELECT
                exercise_name AS exercise,
                DATE(created_at) AS date,
                SUM(reps) AS reps,
                SUM(sets) AS sets,
                SUM(time) AS time_seconds
            FROM exercises
            WHERE user_id = ?
            GROUP BY exercise_name, DATE(created_at)
            ORDER BY date DESC, exercise_name ASC
            """,
            (user_id,),
        ).fetchall()
        return [
            {
                "exercise": row["exercise"],
                "date": row["date"],
                "reps": row["reps"],
                "sets": row["sets"],
                "time_seconds": row["time_seconds"],
            }
            for row in rows
        ]
    finally:
        connection.close()



        
         
