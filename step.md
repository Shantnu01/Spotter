# Project Progress Log

## Phase 2 — End-Workout & `/exercises` Fixes
- **What we did:** Fixed the `POST /workouts/{workout_id}/end` route and `/exercises` response keys.
- **What we changed:**
  - `src/main.py`: Changed `workout_id: int` → `str`, return type `-> dict[str, str]`, passed `(token, workout_id)` to `end_workout`, returned `{"workout_id": removed_workout["workout_id"], "status": "ended"}`, updated 404 detail to `"Workout not found"`, and fixed `excercises`/`excercise` → `exercises`/`exercise`.
  - `src/workouts.py`: Updated `end_workout(session_token, workout_id)` to verify `workout_id` under lock before popping.
- **Why:** UUID string IDs failed with `422`, `end_workout` could end a workout even with a mismatched URL ID, and `/exercises` had key typos.

---

## Phase 3, Step 1 — Calculate Workout Progress
- **What we did:** Fixed `apply_metrics(session_token, workout_id, total_reps)` to track sets and current-set reps safely.
- **What we changed:**
  - `src/workouts.py`: Guarded `divmod(total_reps, reps_per_set)` on positive `sets` and `reps_per_set`, removed the cap blocking updates past target sets, and returned `workout["progress"].copy()`.
- **Why:** Prevented `ZeroDivisionError` on zero targets, ensured `total_reps` always updates, and avoided exposing internal mutable state outside the lock.

---

## Phase 3, Step 2 — Save Completed Sets to SQLite
- **What we did:** Persisted newly completed sets and elapsed set duration to SQLite.
- **What we changed:**
  - `database/db.py`: Added the `exercises` table (`id`, `user_id` referencing `users.id`, `exercise_name`, `reps`, `sets`, `time`, `created_at`).
  - `database/history.py`: Created `record_completed_sets()` with parameterized SQL and `finally: connection.close()`.
  - `src/workouts.py`: Initialized `last_saved_sets = 0` and `set_started_at = time.monotonic()` in `start_workout()`; in `apply_metrics()`, saved `new_sets` and updated `last_saved_sets` + timer only after DB commit succeeds.
- **Why:** Records durable workout history in SQLite and allows retrying if a database write fails.

---

## Phase 3, Step 3 — Expose Workout History
- **What we did:** Added `GET /workout-history` grouped by exercise and date for the session user.
- **What we changed:**
  - `database/history.py`: Implemented `get_daily_history(user_id)` using `SUM()` and `GROUP BY exercise_name, DATE(created_at)` ordered newest date first, then exercise name.
  - `src/main.py`: Fixed `list_workout_history()` to read `request.cookies.get("session_token")`, raise `401` on missing/invalid token, and return `get_daily_history(user_id)`.
- **Why:** Lets the frontend display daily per-exercise totals scoped to the authenticated session.

---

## Phase 3, Step 4 — Emit Workout Events
- **What we did:** Emitted structured lifecycle events (`workout_started`, `set_completed`, `workout_completed`).
- **What we changed:**
  - `src/workout_events.py`: Implemented `emit_event(event)` to log and print each event.
  - `src/workouts.py`: Emitted `workout_started` after storing the workout, `set_completed` with `new_sets` after SQLite commit, `workout_completed (target_reached)` once via `target_completion_emitted`, and `workout_completed (manual_end)` in `end_workout()`.
- **Why:** Provides an ordered event stream for downstream consumers (and debugging) without duplicate target cues.

---

## Refactoring — Schemas, Auth Dependency & Bottleneck Fixes
- **What we did:** Extracted Pydantic schemas, deduplicated session checks, and removed concurrency/SQLite bottlenecks.
- **What we changed:**
  - `schemas/session.py`, `schemas/workout.py`, `schemas/webrtc.py`: Centralized `SessionRequest`, `WorkoutPlanRequest`, and `WebRTCOfferRequest`.
  - `src/main.py`: Added `Depends(require_session)` for protected routes and made `secure` cookie flag configurable via `COOKIE_SECURE`.
  - `src/workouts.py`: Switched to per-session locks (`_get_session_lock`) and emitted events outside locks.
  - `database/db.py`, `database/user.py`, `database/history.py`: Enabled SQLite `PRAGMA journal_mode=WAL;`, `timeout=5.0`, and `idx_exercises_user_date` index.
  - `src/session.py`: Added 1-hour TTL expiration cleanup on session tokens.
- **Why:** Eliminates cross-user lock contention, `database is locked` errors, slow history scans, unbounded session memory growth, and local HTTP cookie drops.

---

## Phase 4 (Steps 1–6) — Pose Processing & Exercise Detectors
- **What we did:** Built the MediaPipe pose pipeline and detectors for all 7 exercises.
- **What we changed:**
  - `src/detectors/base_exercise.py`: Added `BaseExercise` (`calculate_angle`, `get_point`).
  - `src/detectors/squat.py`, `pushup.py`, `biceps_curl.py`, `shoulder_press.py`, `pullup.py`, `jump.py`, `lunges.py`: Implemented rep counting, visibility gating, and form checks for each exercise.
  - `src/detectors/__init__.py` & `src/exercises.py`: Added `get_detector(exercise_name)` and `"Pull-ups"` / `"Vertical Jumps"` to `get_exercises()`.
  - `test_local_pipeline.py` & `.gitignore`: Connected `PoseProcessor` → `get_detector()` → `apply_metrics()` for local testing and ignored the test script in Git.
- **Why:** Converts raw webcam landmarks into accurate per-exercise rep counts and form feedback.

---

## Phase 5, Step 1 — Receive Webcam Video via WebRTC
- **What we did:** Added `aiortc` signaling and verified incoming webcam video frames in FastAPI.
- **What we changed:**
  - `requirement.txt`: Added `aiortc==1.17.2`.
  - `src/webrtc.py`: Fixed `accept_offer(sdp)` (`iceServers=[]`, `dict[str, str]`) and registered the incoming video track handler.
  - `src/workouts.py`: Added `get_active_workout(session_token, workout_id)`.
  - `src/main.py`: Added `POST /workouts/{workout_id}/webrtc/offer` validating session + active workout before returning the WebRTC answer.
- **Why:** Establishes a peer-to-peer WebRTC connection from the browser to FastAPI.

---

## Phase 5, Step 2 — Process & Return Live Annotated Video
- **What we did:** Processed incoming WebRTC frames through MediaPipe + `SquatDetector` and streamed annotated video back.
- **What we changed:**
  - `src/webrtc.py`: Added `WorkoutVideoTrack` (using `asyncio.to_thread` and preserving `pts`/`time_base`), `process_frame(image)` with strictly increasing `timestamp_ms`, `apply_metrics(...)`, OpenCV landmark/`Reps: N` overlay, and `pose_processor.close()` on track end.
  - `src/main.py`: Passed `(body.sdp, token, workout_id)` into `accept_offer()`.
- **Why:** Offloads blocking pose/CV work from the event loop and sends real-time visual feedback back to the browser.

---

## Phase 5, Step 3 — Send Live Progress over WebSocket
- **What we did:** Added a WebSocket endpoint pushing workout progress and form snapshots to the browser.
- **What we changed:**
  - `src/workouts.py`: Added `form` tracking (`pose_detected`), optional `form` param on `apply_metrics()`, `set_pose_not_detected()`, and `get_workout_snapshot()`.
  - `src/webrtc.py`: Passed `form` metrics into `apply_metrics()` and called `set_pose_not_detected()` when no pose is found.
  - `src/main.py`: Added `@app.websocket("/workouts/{workout_id}/events")` validating session/workout before `accept()`, sending the initial snapshot immediately, polling every `250 ms` on changes, and closing on disconnect or workout end.
- **Why:** Lets the browser update separate UI elements for reps, sets, and form status in real time without polling over HTTP.


---

## Phase 5, Step 4 — Close Live Connections Cleanly
- **What we did:** Tracked active WebRTC peers per `workout_id`, ensured thread-safe `PoseProcessor` teardown, and hooked cleanup into `POST /workouts/{workout_id}/end`.
- **What we changed:**
  - `src/webrtc.py`: Added `_active_peers`, `close_workout_peer(workout_id)`, and a `frame_lock` + `pose_closed` guard so `pose_processor.close()` runs in `asyncio.to_thread` only after any in-flight `process_frame()` finishes; wired cleanup into `@track.on("ended")`, `on_connection_state_change`, and `except Exception`.
  - `src/main.py`: Made `finish_workout` `async def` and called `await close_workout_peer(workout_id)` after `end_workout()` releases the workout lock.
- **Why:** Prevents orphaned camera streams, MediaPipe memory leaks, and thread-safety crashes when ending a workout early or closing the browser track.


---

## Future Planning — Competitive Gym Rooms (`plan_future.md`)
- **What we did:** Designed and documented the post-Frontend/LangGraph Competitive Gym Rooms architecture.
- **What we changed:**
  - `plan_future.md`: Created future roadmap covering LiveKit SFU media routing, client-side MediaPipe + server-side `get_detector()` scoring, Trainer vs. Friends modes, 6-char invite codes, form-weighted leaderboard, audio ducking, and SQLite persistence.
- **Why:** Captures all architectural decisions before moving into LangGraph and Frontend work while keeping solo mode untouched.


---

## LangGraph Coach — Demo Script (`src/coach/demo.py`)
- **What we did:** Added a `coach_graph.invoke(...)` demo covering milestone events, form issues (first cue, cooldown active, cooldown passed), and normal form.
- **What we changed:**
  - `src/coach/demo.py`: Imported `coach_graph` from `.graph` and added `run_demo()` exercising all 5 graph paths while preserving existing commented examples.
- **Why:** Verifies the full LangGraph `find_form_issue → decide_whether_to_speak → route_feedback → generate_feedback → synthesize_audio` flow end to end.


---

## Coach Step 7 — Standalone Session Runner & Pytest Suite
- **What we did:** Added per-session cooldown tracking with stale-session TTL cleanup and verified cooldowns, session isolation, Groq/gTTS failure fallbacks, and session cleanup with `pytest`.
- **What we changed:**
  - `src/coach/graph.py`: Fixed `synthesize_audio` fallback to return `b""` cleanly on error.
  - `src/coach/runner.py`: Added `run_coach_event`, `set_last_spoken` (with `STALE_SECONDS = 3600` TTL sweep), and `clear_session`.
  - `tests/test_coach.py`: Added 5 pytest unit tests with mocked Groq and `gTTS`.
- **Why:** Ensures the standalone coach handles multi-session cooldowns safely and never crashes if Groq or `gTTS` fails before plugging it into FastAPI (Step 8).


---

## Coach Step 8 — FastAPI & WebSocket Integration
- **What we did:** Plugged the background AI coach into workout milestones, live WebRTC frame metrics, and the WebSocket progress stream without blocking rep tracking.
- **What we changed:**
  - `src/coach/runner.py`: Added `enqueue_coach_event` (`ThreadPoolExecutor` + `_in_flight` guard + `_feedback_queues`) and `pop_feedback`, split `_cooldown_lock` / `_queue_lock`, and guarded the stale-session sweep (`len > 1000`).
  - `src/workout_events.py`: Hooked `emit_event` to `enqueue_coach_event` for `workout_started`, `set_completed`, and `workout_completed`.
  - `src/webrtc.py`: Called `enqueue_coach_event` with `"frame_metrics"` inside `process_frame()` right after `apply_metrics()`.
  - `src/main.py`: Imported `pop_feedback` cleanly at the top and drained ready `coach_feedback` messages over `/workouts/{workout_id}/events` on every tick and before closing.
- **Why:** Sends live Groq coaching cues and gTTS audio to the browser in real time while keeping video processing and rep counting non-blocking.


---

## Exercise Library — Added Missing Detectors (01–10)
- **What we did:** Added the 5 missing exercise detectors (`Romanian deadlifts`, `Glute bridges`, `Calf raises`, `Dumbbell rows`, `Tricep extensions`), mapped `Reverse lunges` to `LungesDetector`, and registered all of them in `get_exercises()` and `get_detector()`.
- **What we changed:**
  - `src/detectors/romanian_deadlift.py`, `glute_bridge.py`, `calf_raise.py`, `dumbbell_row.py`, `tricep_extension.py`: Implemented `BaseExercise` subclasses with rep counting and form metrics.
  - `src/detectors/__init__.py` & `src/exercises.py`: Registered all new exercises and `"Reverse lunges"`.
- **Why:** Completes detector coverage for all 10 exercises in the core exercise library.


---

## Coach Polish #1 — Form Rules for All Exercises
- **What we did:** Expanded `find_form_issue` in `src/coach/nodes.py` using a `FORM_RULES` lookup table to cover Squats, Lunges, Reverse lunges, Biceps Curls (Dumbbell), Shoulder Press, Romanian deadlifts, Glute bridges, Calf raises, Dumbbell rows, and Tricep extensions, plus unit tests.
- **What we changed:**
  - `src/coach/nodes.py`: Added `FORM_RULES` table and `back_angle < 120` check for Squats inside `find_form_issue`.
  - `tests/test_coach.py`: Added parametrized `test_find_form_issue_other_exercises` covering all new rules and good-form cases.
- **Why:** Enables live AI coaching cues across all supported exercises, not just Push-ups.


---

## Polish #2 — Supabase PostgreSQL + Connection Pooling
- **What we did:** Replaced SQLite (`data.db`) with Supabase PostgreSQL using `psycopg` and `psycopg_pool` (`min_size=1, max_size=5`), wired pool lifecycle into FastAPI `lifespan`, and verified live read/write queries.
- **What we changed:**
  - `database/db.py`: Added `ConnectionPool` (`dict_row`, `connect_timeout=5`, `max_lifetime=1800`, `check_connection`), `init_pool()`, `close_pool()`, `get_conn()`, and Postgres `init_db()` schema.
  - `database/user.py` & `database/history.py`: Migrated queries from `sqlite3` to `get_conn()` with `%s` placeholders, `RETURNING`, and UTC date casting.
  - `src/main.py`: Wired `init_pool()` and `close_pool()` in `lifespan`.
- **Why:** Eliminates local SQLite file locks, bounds DB connections for Supabase, and prepares the database layer for Auth and Stages 1–9.


---

## Polish Plan Created (`polish_plan.md`)
- **What we did:** Created `polish_plan.md` with the 5-stage Backend Polish checklist (Other Exercises, Supabase Postgres, Real Auth, Error Handling & Logging, and Multi-Layer Security Hardening).
- **What we changed:**
  - `polish_plan.md`: Added full checklist covering Polish #1–#5 and deferred pre-launch items.
- **Why:** Gives a clear, trackable roadmap to finish database, auth, logging, and security hardening before starting Stage 1.


---

## Polish #3 — Real Auth (`scrypt` + DB-Backed Sessions)
- **What we did:** Implemented password hashing (`hashlib.scrypt` + `hmac.compare_digest`), DB-backed `sessions` (SHA-256 token hashes), and `POST /auth/register`, `POST /auth/login`, `POST /auth/logout` endpoints, then verified the full auth flow against live Supabase.
- **What we changed:**
  - `database/db.py`: Added `password_hash` column on `users` and `sessions` table + expiry index.
  - `database/user.py`: Fixed `SELECT` comma in `get_user`, added `hash_password`/`verify_password` with `None`/format guard.
  - `src/session.py`: Fixed `database.db` import, SQL syntax in `create_session`, and `.fetchone()` + `None` guard in `get_session_user`.
  - `schemas/session.py`: Added `AuthRequest` (`username` + `password` `min_length=8`).
  - `src/main.py`: Added `/auth/register`, `/auth/login`, and `/auth/logout` (placed after `require_session`), and removed an empty leftover stub.
- **Why:** Prevents username impersonation and keeps user logins persistent across server restarts and horizontal scaling.


---

## Polish #4 — Central Logging & Global Error Handling
- **What we did:** Configured central `logging`, replaced `print()` calls with `logger.info()`, logged Groq/`gTTS` fallback warnings, and added a global FastAPI exception handler returning safe `500` JSON responses.
- **What we changed:**
  - `src/main.py`: Updated `logging.basicConfig` format, replaced `print()` in `lifespan` with `logger.info()`, and added `@app.exception_handler(Exception)`.
  - `src/workout_events.py`: Removed redundant `print(event)`.
  - `src/coach/graph.py`: Added `logger.warning(...)` in `generate_feedback` and `synthesize_audio` fallback blocks.
- **Why:** Makes failures visible in server logs without leaking stack traces or sensitive data to clients.
