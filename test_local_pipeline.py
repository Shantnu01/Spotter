import sqlite3
import cv2
import numpy as np

from database.db import init_db
from database.history import DB_PATH
from database.user import create_user, get_user
from schemas.workout import WorkoutPlanRequest
from src.detectors import get_detector
from src.pose_processor import PoseProcessor
from src.session import create_session
from src.workouts import apply_metrics, end_workout, start_workout


def run_exercise_pipeline(
    exercise_name: str, session_token: str, user_id: int, frames: list
) -> None:
    workout = start_workout(
        session_token,
        user_id,
        WorkoutPlanRequest(exercise=exercise_name, sets=2, reps_per_set=5),
    )
    workout_id = workout["workout_id"]
    pose_processor = PoseProcessor()
    detector = get_detector(exercise_name)

    try:
        for timestamp_ms, frame in frames:
            if frame is None:
                continue

            landmarks = pose_processor.process_frame(frame, timestamp_ms)
            if landmarks is None:
                print(f"[{exercise_name}] t={timestamp_ms}ms -> no landmarks, skipped")
                continue

            detection = detector.process(landmarks)
            progress = apply_metrics(session_token, workout_id, detection["reps"])
            print(
                f"[{exercise_name}] t={timestamp_ms}ms -> detection={detection}, progress={progress}"
            )
    finally:
        pose_processor.close()
        end_workout(session_token, workout_id)


def run_local_test() -> None:
    init_db()
    username = "__local_pose_test_user__"
    user = get_user(username) or create_user(username)
    user_id = user[0]
    session_token = create_session(user_id)

    image_frame = cv2.imread("image.png")
    blank_frame = np.zeros((480, 640, 3), dtype=np.uint8)
    frames = [
        (0, image_frame),
        (33, blank_frame),
        (66, image_frame),
        (100, blank_frame),
    ]

    exercises = [
        "Squats",
        "Push-ups",
        "Biceps Curls (Dumbbell)",
        "Shoulder Press",
        "Lunges",
        "Pull-ups",
        "Vertical Jumps",
    ]

    try:
        for exercise_name in exercises:
            run_exercise_pipeline(exercise_name, session_token, user_id, frames)
    finally:
        conn = sqlite3.connect(DB_PATH, timeout=5.0)
        try:
            conn.execute("DELETE FROM exercises WHERE user_id = ?", (user_id,))
            conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
            conn.commit()
        finally:
            conn.close()


if __name__ == "__main__":
    run_local_test()
