from pathlib import Path

import cv2
import mediapipe as mp

# OpenCV frame → RGB image → MediaPipe → landmarks for the first detected person
MODEL_PATH = (
    Path(__file__).resolve().parent.parent
    / "models"
    / "pose_landmarker_full.task"
)


class PoseProcessor:
    def __init__(self):
        options = mp.tasks.vision.PoseLandmarkerOptions(
            base_options=mp.tasks.BaseOptions(model_asset_path=str(MODEL_PATH)),
            running_mode=mp.tasks.vision.RunningMode.VIDEO,
            num_poses=1,
        )
        # uses the model and customize it acc to options
        self.landmarker = mp.tasks.vision.PoseLandmarker.create_from_options(
            options
        )

    def process_frame(self, frame, timestamp_ms: int):
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        # return the image in the format the models accepts
        image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb_frame)
        # finds the coordiantes of the body parts
        result = self.landmarker.detect_for_video(image, timestamp_ms)

        if not result.pose_landmarks:
            return None

        return result.pose_landmarks[0]

    def close(self):
        self.landmarker.close()