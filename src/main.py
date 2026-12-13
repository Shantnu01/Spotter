
from fastapi import FastAPI,Response,Request,HTTPException
from contextlib import asynccontextmanager
from database.db import init_db
from pydantic import BaseModel,ConfigDict,Field
from database.user import get_user,create_user
from .session import get_session_user,create_session
from .exercises import get_exercises
from .workouts import WorkoutPlanRequest,start_workout,end_workout
from error.ActiveWorkout import ActiveWorkoutExistsError


class SessionRequest(BaseModel):
  model_config=ConfigDict(str_strip_whitespace=True)
  username:str =Field(min_length=1)

@asynccontextmanager
async def lifespan(app:FastAPI):
  init_db()
  print("DB is ready!")
  yield
  print("DB is closed!")

app = FastAPI(lifespan=lifespan)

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
    secure=True,
    samesite="lax",
    max_age=3600
  )
  return {"user_id":res["id"],"username":res["username"]}
  

@app.post("/workouts", status_code=201)
def create_workout(body: WorkoutPlanRequest, request: Request):
    token = request.cookies.get("session_token")
    if token is None:
        raise HTTPException(status_code=401, detail="Session token missing")

    user_id = get_session_user(token)
    if user_id is None:
        raise HTTPException(status_code=401, detail="Invalid session token")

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
def finish_workout(workout_id: str, request: Request) -> dict[str, str]:
    token = request.cookies.get("session_token")
    if token is None:
        raise HTTPException(status_code=401, detail="Session token missing")

    user_id = get_session_user(token)
    if user_id is None:
        raise HTTPException(status_code=401, detail="Invalid session token")

    removed_workout = end_workout(token, workout_id)
    if removed_workout is None:
        raise HTTPException(status_code=404, detail="Workout not found")

    return {"workout_id": removed_workout["workout_id"], "status": "ended"}
  

   






@app.get("/health")
def health():
  return {"status":"200"}