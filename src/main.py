
import os
from fastapi import Depends, FastAPI, HTTPException, Request, Response
from contextlib import asynccontextmanager
from database.db import init_db
from database.user import get_user,create_user
from .session import get_session_user,create_session
from .exercises import get_exercises
from .workouts import start_workout, end_workout
from error.ActiveWorkout import ActiveWorkoutExistsError
from database.history import get_daily_history
from schemas.session import SessionRequest
from schemas.workout import WorkoutPlanRequest

@asynccontextmanager
async def lifespan(app:FastAPI):
  init_db()
  print("DB is ready!")
  yield
  print("DB is closed!")

app = FastAPI(lifespan=lifespan)



@app.get("/health")
def health():
  return {"status":"200"}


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


@app.post("/workouts/{workout_id}/end")
def finish_workout(
    workout_id: str,
    session: tuple[str, int] = Depends(require_session),
) -> dict[str, str]:
    token, _ = session
    removed_workout = end_workout(token, workout_id)
    if removed_workout is None:
        raise HTTPException(status_code=404, detail="Workout not found")

    return {"workout_id": removed_workout["workout_id"], "status": "ended"}

  
# current session user’s completed reps, sets, and elapsed time, grouped by exercise and date.
@app.get("/workout-history")
def list_workout_history(
    session: tuple[str, int] = Depends(require_session),
):
    _, user_id = session
    return get_daily_history(user_id)






