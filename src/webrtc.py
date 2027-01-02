from aiortc import RTCConfiguration, RTCPeerConnection, RTCSessionDescription, MediaStreamTrack, VideoStreamTrack
from aiortc.mediastreams import MediaStreamError
import asyncio
from av import VideoFrame
from collections.abc import Callable 
from numpy import ndarray
from threading import Lock
import time
import cv2
from .detectors import get_detector
from .pose_processor import PoseProcessor
from .workouts import apply_metrics, set_pose_not_detected
from .coach.runner import enqueue_coach_event 


async def receive_video(track)->None:
  first_frame=True

  try:
    while True:

# -> track is the incoming webcam video feed.
# -> recv() asks for the next frame from that feed.
# -> frame holds the image once it’s received..
     
      frame = await track.recv()
      if first_frame:
        print(f"Received camera frame:{frame.width}x{frame.height}")
        first_frame = False


  except MediaStreamError:
    return 



class WorkoutVideoTrack(VideoStreamTrack):
    def __init__(
        self,
        source: MediaStreamTrack,
        process_frame: Callable[[ndarray], ndarray],
    ) -> None:
        super().__init__()

        # The incoming browser webcam track received by the server.
        self.source = source

        # Your synchronous function that detects poses, updates reps,
        # and returns an image with the workout overlay drawn on it.
        self.process_frame = process_frame

    async def recv(self) -> VideoFrame:
        # Wait for the next frame from the browser's webcam track.
        frame = await self.source.recv()

        # Convert the video frame into a BGR NumPy image for processing.
        image = frame.to_ndarray(format="bgr24")

        # Run process_frame(image) on a worker thread. This coroutine
        # waits for the result while the event loop can run other tasks.
        annotated_image = await asyncio.to_thread(self.process_frame, image)

        # Wrap the annotated image in a video frame that aiortc can send.
        output = VideoFrame.from_ndarray(annotated_image, format="bgr24")

        # PTS is the presentation timestamp in ticks. Copy it to keep
        # the annotated frame at the same point in the video timeline.
        output.pts = frame.pts

        # The time base tells us how many seconds each tick represents.
        # The frame's presentation time in seconds is PTS × time_base.
        output.time_base = frame.time_base

        return output

_active_peers: dict[str, dict] = {}


async def close_workout_peer(workout_id: str) -> None:
  entry = _active_peers.pop(workout_id, None)
  if entry is not None:
    await entry["cleanup"]()


async def accept_offer(
    sdp: str,session_token:str,workout_id:str,exercise:str="Squats"
) -> dict[str, str]:
  peer = RTCPeerConnection(RTCConfiguration(iceServers=[]))
  pose_processor = PoseProcessor()
  detector = get_detector(exercise)
  start_time = time.monotonic()
  last_ts = -1
  frame_lock = Lock()
  pose_closed = False

  def _close_pose() -> None:
    nonlocal pose_closed
    with frame_lock:
      if not pose_closed:
        pose_processor.close()
        pose_closed = True

  async def cleanup() -> None:
    _active_peers.pop(workout_id, None)
    await peer.close()
    await asyncio.to_thread(_close_pose)

  _active_peers[workout_id] = {"peer": peer, "cleanup": cleanup}

  def process_frame(image):
    nonlocal last_ts
    with frame_lock:
      if pose_closed:
        return image

      ts = int((time.monotonic() - start_time)*1000)
      if ts<=last_ts:
        ts=last_ts+1
      last_ts=ts

      landmark = pose_processor.process_frame(image , ts)

      if landmark is None:
        set_pose_not_detected(session_token, workout_id)
        cv2.putText(image,"No pose dectected",(20,40), cv2.FONT_HERSHEY_SIMPLEX, 1,(0,0,255),2)
        return image

      metrics = detector.process(landmark)
      form = {
        "pose_detected": True,
        **{k: v for k, v in metrics.items() if k != "reps"},
      }
      apply_metrics(session_token, workout_id, metrics["reps"], form=form)

      enqueue_coach_event(
    workout_id=workout_id,
    event_type="frame_metrics",
    exercise=exercise,
    metrics=form,
)
      h,w,_=image.shape
      for lm in landmark:
        if lm.visibility >0.5:
          cv2.circle(image,(int(lm.x * w),int(lm.y * h)),4,(0,255,0),-1)

      cv2.putText(image,f"Reps : {metrics['reps']}",(20,40), cv2.FONT_HERSHEY_SIMPLEX, 1,(0,0,255),2)
      return image


  video_attached = False

  def _attach_video_track(track) -> None:
    nonlocal video_attached
    if not video_attached:
      video_attached = True
      peer.addTrack(WorkoutVideoTrack(track, process_frame))
      @track.on("ended")
      def on_ended():
        asyncio.create_task(cleanup())

#call on event when there is incoming media track
  @peer.on("track")
  async def on_track(track):
    if track.kind == "video":
      _attach_video_track(track)

  @peer.on("connectionstatechange")
  async def on_connection_state_change():
    if peer.connectionState in ("failed", "closed"):
      await cleanup()

  try:
    await peer.setRemoteDescription(
      RTCSessionDescription(sdp=sdp,type="offer") #browser offer
    )
    for transceiver in peer.getTransceivers():
      if transceiver.kind == "video" and transceiver.receiver.track is not None:
        transceiver.direction = "sendrecv"
        _attach_video_track(transceiver.receiver.track)
    answer = await peer.createAnswer()
    await peer.setLocalDescription(answer)
  except Exception:
    await cleanup()
    raise

  sdp_answer = peer.localDescription.sdp
  # Drop IPv6 candidates when using loopback/LAN without TURN so browsers don't stall on unroutable IPv6
  filtered_lines = []
  for line in sdp_answer.splitlines():
    if line.startswith("a=candidate:") and ":" in line.split()[4]:
      continue
    filtered_lines.append(line)

  return {
    "sdp": "\r\n".join(filtered_lines) + "\r\n",
    "type": peer.localDescription.type
  }