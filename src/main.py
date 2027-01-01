
import asyncio
from datetime import datetime, timezone
import os
from fastapi import Depends, FastAPI, HTTPException, Request, Response, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
from database.db import init_pool , close_pool,init_db
from database.user import get_user, create_user, hash_password, verify_password
from .session import get_session_user, create_session, delete_session
from .exercises import get_exercises
from .workouts import start_workout, end_workout, get_active_workout, get_workout_snapshot
from error.ActiveWorkout import ActiveWorkoutExistsError
from database.history import get_daily_history
from database.fitness import get_profile, list_catalog, seed_exercise_catalog, upsert_profile
from schemas.fitness import FitnessProfileUpdate
from schemas.recommendations import RecommendationActionRequest
from schemas.session import SessionRequest, AuthRequest
from schemas.webrtc import WebRTCOfferRequest
from schemas.workout import WorkoutPlanRequest
from .eligibility import filter_eligible_exercises
from .recommendations import (
    get_recommendations,
    get_todays_workout_view,
    replace_suggestion,
)
from .webrtc import accept_offer, close_workout_peer
from .coach.runner import pop_feedback
import logging


logging.basicConfig(
   level = logging.INFO,
   format = "%(asctime)s %(levelname)s [%(name)s] %(message)s"
)
logger = logging.getLogger(__name__)




@asynccontextmanager
async def lifespan(app:FastAPI):
  init_pool()
  init_db()
  seed_exercise_catalog()
  logger.info("DB is ready!")
  yield
  close_pool()
  logger.info("DB is closed!")

app = FastAPI(lifespan=lifespan)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
  logger.exception("Unhandled error on %s %s", request.method, request.url.path)
  return JSONResponse(status_code=500, content={"detail": "Internal server error"})



@app.get("/health")
def health():
  return {"status":"200"}


@app.post("/auth/register", status_code=201)
def register(body: AuthRequest):
  if get_user(body.username) is not None:
    raise HTTPException(status_code=409, detail="Username already exists")
  user = create_user(body.username, hash_password(body.password))
  return {
    "message": "User registered successfully",
    "redirect_to": "/auth/login",
    "user_id": user["id"],
    "username": user["username"],
  }


@app.post("/auth/login")
def login(body: AuthRequest, response: Response):
  user = get_user(body.username)
  if user is None or not user.get("password_hash") or not verify_password(body.password, user["password_hash"]):
    raise HTTPException(status_code=401, detail="Invalid username or password")

  tok = create_session(user["id"])
  response.set_cookie(
    key="session_token",
    value=tok,
    httponly=True,
    secure=os.getenv("COOKIE_SECURE", "false").lower() == "true",
    samesite="lax",
    max_age=3600,
  )
  return {"user_id": user["id"], "username": user["username"]}

 


@app.post("/sessions")
def open_session(body:SessionRequest,response:Response):
  res=get_user(body.username)
  if res is None:
   res= create_user(body.username)
  tok=create_session(res["id"])
  response.set_cookie(
    key="session_token",
    value=tok,
    httponly=True,
    secure=os.getenv("COOKIE_SECURE", "false").lower() == "true",
    samesite="lax",
    max_age=3600
  )
  return {"user_id":res["id"],"username":res["username"]}
  

def require_session(request: Request) -> tuple[str, int]:
    token = request.cookies.get("session_token")
    if token is None:
        raise HTTPException(status_code=401, detail="Session token missing")

    user_id = get_session_user(token)
    if user_id is None:
        raise HTTPException(status_code=401, detail="Invalid session token")

    return token, user_id


@app.post("/auth/logout")
def logout(response: Response, session: tuple[str, int] = Depends(require_session)):
  token, _ = session
  delete_session(token)
  response.delete_cookie("session_token")
  return {"message": "Logged out"}


@app.post("/workouts", status_code=201)
def create_workout(
    body: WorkoutPlanRequest,
    session: tuple[str, int] = Depends(require_session),
):
    token, user_id = session
    try:
        return start_workout(token, user_id, body)
    except ActiveWorkoutExistsError as exc:
        raise HTTPException(
            status_code=409, detail="This session already has an active workout"
        ) from exc



@app.get("/exercises")
def list_excersises():
    return {
        "exercises": get_exercises(),
        "defaults": {"exercise": "Squats", "sets": 3, "reps_per_set": 10},
    }


@app.put("/profile")
def update_profile(
    body: FitnessProfileUpdate,
    session: tuple[str, int] = Depends(require_session),
):
    """Validate and save the current user's fitness profile."""

    _, user_id = session
    return upsert_profile(user_id, body)


@app.get("/profile")
def read_profile(session: tuple[str, int] = Depends(require_session)):
    """Return the current user's fitness profile or 404 if missing."""

    _, user_id = session
    profile = get_profile(user_id)
    if profile is None:
        raise HTTPException(status_code=404, detail="Fitness profile not found")
    return profile


@app.get("/exercises/eligible")
def list_eligible_exercises(session: tuple[str, int] = Depends(require_session)):
    """Return exercises filtered by the current user's restrictions and equipment."""

    _, user_id = session
    profile = get_profile(user_id)
    if profile is None:
        raise HTTPException(status_code=404, detail="Fitness profile not found")
    return {"exercises": filter_eligible_exercises(profile, list_catalog())}


@app.get("/recommendations")
def read_recommendations(session: tuple[str, int] = Depends(require_session)):
    _, user_id = session
    profile = get_profile(user_id)
    if profile is None:
        raise HTTPException(status_code=404, detail="Fitness profile not found")
    today = datetime.now(timezone.utc).date()
    return get_recommendations(user_id, profile, list_catalog(), get_daily_history(user_id, days=30), today)


@app.post("/recommendations/{slot_index}/action")
def act_on_recommendation(
    slot_index: int,
    body: RecommendationActionRequest,
    session: tuple[str, int] = Depends(require_session),
):
    _, user_id = session
    profile = get_profile(user_id)
    if profile is None:
        raise HTTPException(status_code=404, detail="Fitness profile not found")
    today = datetime.now(timezone.utc).date()
    try:
        return replace_suggestion(
            user_id, slot_index, profile, list_catalog(), get_daily_history(user_id, days=30), today
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/workouts/today")
def read_todays_workouts(session: tuple[str, int] = Depends(require_session)):
    _, user_id = session
    today = datetime.now(timezone.utc).date()
    return get_todays_workout_view(user_id, today)


@app.post("/workouts/{workout_id}/end")
async def finish_workout(
    workout_id: str,
    session: tuple[str, int] = Depends(require_session),
) -> dict[str, str]:
    token, _ = session
    removed_workout = end_workout(token, workout_id)
    if removed_workout is None:
        raise HTTPException(status_code=404, detail="Workout not found")

    await close_workout_peer(workout_id)
    return {"workout_id": removed_workout["workout_id"], "status": "ended"}

  
# current session user’s completed reps, sets, and elapsed time, grouped by exercise and date.
@app.get("/workout-history")
def list_workout_history(
    session: tuple[str, int] = Depends(require_session),
):
    _, user_id = session
    return get_daily_history(user_id)


@app.post("/workouts/{workout_id}/webrtc/offer")
async def on_webrtc(
    workout_id: str,
    body: WebRTCOfferRequest,
    session: tuple[str, int] = Depends(require_session),
) -> dict[str, str]:
    token, _ = session
    worker = get_active_workout(token, workout_id)
    if worker is None:
        raise HTTPException(status_code=404, detail="Workout not found")

    return await accept_offer(body.sdp, token, workout_id, worker["plan"]["exercise"])


@app.websocket("/workouts/{workout_id}/events")
async def workout_events(websocket: WebSocket, workout_id: str) -> None:
    token = websocket.cookies.get("session_token")
    if token is None:
        await websocket.close(code=1008)
        return

    user_id = get_session_user(token)
    if user_id is None:
        await websocket.close(code=1008)
        return

    snapshot = get_workout_snapshot(token, workout_id)
    if snapshot is None:
        await websocket.close(code=1008)
        return

    await websocket.accept()
    try:
        await websocket.send_json(
            {
                "type": "workout_progress",
                "progress": snapshot["progress"],
                "form": snapshot["form"],
            }
        )
        last_snapshot = snapshot

        while True:
            await asyncio.sleep(0.25)
            current = get_workout_snapshot(token, workout_id)
            if current is None:
                for msg in pop_feedback(workout_id):
                    await websocket.send_json(msg)
                await websocket.close(code=1000)
                return
            if current != last_snapshot:
                await websocket.send_json(
                    {
                        "type": "workout_progress",
                        "progress": current["progress"],
                        "form": current["form"],
                    }
                )
                last_snapshot = current
            for msg in pop_feedback(workout_id):
                await websocket.send_json(msg)
    except WebSocketDisconnect:
        return
    

