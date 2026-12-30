# Spotter

> Real-time AI workout coaching backend and web studio combining WebRTC video streaming, MediaPipe pose estimation, LangGraph voice feedback, and PostgreSQL persistence.

![Python](https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.168-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-psycopg3-4169E1?logo=postgresql&logoColor=white)

---

## Overview

Spotter analyzes live webcam video during strength and conditioning workouts to count repetitions, evaluate joint-level form, persist completed sets, and deliver spoken coaching cues.

- **Problem solved:** Solo home workouts lack real-time rep tracking, objective form feedback, and automated set logging without manual input.
- **Target users:** Individuals training solo with a webcam who want automated rep/set tracking, form cues, and daily exercise history.

---

## Key Features

### Implemented
- **Authentication & Sessions:** Password-backed registration/login (`/auth/register`, `/auth/login`, `/auth/logout`) and quick username sessions (`/sessions`) using `HttpOnly` cookies and SHA-256 hashed tokens stored in PostgreSQL with expiration.
- **WebRTC Video Pipeline (`aiortc`):** Bidirectional `sendrecv` video streaming (`POST /workouts/{workout_id}/webrtc/offer`) that offloads synchronous pose/OpenCV processing to worker threads via `asyncio.to_thread` while preserving frame timestamps (`pts`, `time_base`).
- **Pose Estimation & 13-Exercise Library:** MediaPipe `PoseLandmarker` (`RunningMode.VIDEO`) paired with stateful per-workout detectors for:
  - Lower body: `Squats`, `Lunges`, `Reverse lunges`, `Romanian deadlifts`, `Glute bridges`, `Calf raises`, `Vertical Jumps`
  - Upper body: `Push-ups`, `Dumbbell rows`, `Shoulder Press`, `Biceps Curls (Dumbbell)`, `Tricep extensions`, `Pull-ups`
- **Live Progress & Form WebSocket:** `/workouts/{workout_id}/events` streams diffed `workout_progress` snapshots (reps, completed sets, current-set reps, and form metrics) every 250 ms and drains asynchronous `coach_feedback` payloads.
- **LangGraph AI Voice Coach:** Stateful `StateGraph` (`find_form_issue` → `decide_whether_to_speak` → `route_feedback` → `generate_feedback` → `synthesize_audio`) backed by Groq LLM phrasing, `gTTS` audio synthesis, and a per-session 5-second cooldown executed in a bounded `ThreadPoolExecutor`.
- **Workout History:** Completed sets and elapsed set durations persist to PostgreSQL on set boundaries and are aggregated by exercise and date via `GET /workout-history`.
- **Web Studio Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4 interface (`frontend/`) for authentication, live studio sessions, exercise browsing, and history.

### Planned (Not Yet Implemented)
- **Competitive Gym Rooms:** Multi-user Trainer and Friends rooms using LiveKit SFU, client-side landmark streaming, form-weighted live leaderboards, and audio ducking (see [plan_future.md](plan_future.md)).

---

## System Architecture

```mermaid
flowchart LR
    Browser["Browser (React + WebRTC + WebSocket)"]
    Nginx["Nginx Reverse Proxy"]
    API["FastAPI Backend (src/main.py)"]
    WebRTC["aiortc Peer + WorkoutVideoTrack"]
    CV["MediaPipe PoseProcessor + Exercise Detectors"]
    Coach["LangGraph Coach Runner (Groq + gTTS)"]
    DB["PostgreSQL (psycopg_pool)"]

    Browser <-->|"HTTPS / WSS"| Nginx
    Nginx <-->|"HTTP / WebRTC / WS"| API
    Browser <-->|"Video Track (sendrecv)"| WebRTC
    WebRTC -->|"BGR Frames (to_thread)"| CV
    CV -->|"apply_metrics() + form"| API
    API -->|"enqueue_coach_event()"| Coach
    Coach -->|"coach_feedback"| API
    API -->|"workout_progress + audio"| Browser
    API <-->|"Users, Sessions, Sets"| DB
```

---

## Technology Stack

| Layer | Technology | Responsibility |
|---|---|---|
| API & WebSocket | FastAPI, Uvicorn | Async HTTP signaling, cookie auth, and WebSocket event streaming |
| Real-Time Video | `aiortc`, PyAV (`av`), OpenCV | Browser-to-Python WebRTC peer connections and frame annotation |
| Pose Estimation | MediaPipe (`PoseLandmarker`) | 33-point body landmark extraction in `VIDEO` mode |
| AI Coaching | LangGraph, Groq (`langchain-groq`), `gTTS` | Cooldown-gated form cue generation and text-to-speech synthesis |
| Database | PostgreSQL, `psycopg`, `psycopg-pool` | Persistent user accounts, hashed sessions, and aggregated set history |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, Three.js | Interactive studio UI, live video/WebSocket client, and history views |
| Reverse Proxy | Nginx (`nginx/conf/nginx.conf`) | Routing frontend and backend traffic |

---

## Getting Started

### Prerequisites
- Python 3.12+ (developed on Python 3.14)
- Node.js 20+ and npm (for `frontend/`)
- PostgreSQL instance (local or managed, e.g., Neon)
- Groq API key (optional; falls back cleanly if unavailable)

### Installation

1. **Clone the repository and activate a virtual environment:**
   ```powershell
   git clone https://github.com/Shantnu01/Spotter.git
   cd Spotter
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r requirement.txt
   ```

2. **Install frontend dependencies:**
   ```powershell
   cd frontend
   npm install
   cd ..
   ```

### Configuration

Create a `.env` file in the repository root:

```env
DATABASE_URL=postgresql://user:password@host:5432/spotter
GROQ_API_KEY=your_groq_api_key
COOKIE_SECURE=false
```

| Variable | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | — | PostgreSQL connection string used by `psycopg_pool` |
| `GROQ_API_KEY` | No | — | API key for Groq-generated coaching text |
| `COOKIE_SECURE` | No | `false` | Set `true` behind HTTPS in production so `session_token` sets `Secure` |

### Running the Application

Start the FastAPI backend (initializes the connection pool and tables on startup):

```powershell
.\venv\Scripts\python.exe -m uvicorn src.main:app --reload
```

In a second terminal, start the React frontend:

```powershell
cd frontend
npm run dev
```

---

## Usage

1. Open `http://localhost:8000/docs` (or the Vite frontend dev server).
2. Register (`POST /auth/register`) and log in (`POST /auth/login`), or open a quick session (`POST /sessions`).
3. Create a workout (`POST /workouts`) with an exercise from `GET /exercises`, `sets`, and `reps_per_set`.
4. Send a WebRTC SDP offer to `POST /workouts/{workout_id}/webrtc/offer` and connect to `ws://localhost:8000/workouts/{workout_id}/events` for live progress and coaching audio.
5. End the workout via `POST /workouts/{workout_id}/end` to close the WebRTC peer, release `PoseProcessor`, and close the WebSocket.
6. Query `GET /workout-history` to inspect daily per-exercise totals.

---

## API Reference

| Method & Path | Auth | Description |
|---|---|---|
| `GET /health` | Public | Health check (`{"status": "200"}`) |
| `GET /exercises` | Public | Supported exercise list and default plan values |
| `POST /auth/register` | Public | Register a new user with password hashing |
| `POST /auth/login` | Public | Verify credentials and set `session_token` cookie |
| `POST /auth/logout` | Cookie | Delete session from PostgreSQL and clear cookie |
| `POST /sessions` | Public | Create/fetch user by username and issue `session_token` cookie |
| `POST /workouts` | Cookie | Start an active workout (`201`, or `409` if one is already active) |
| `POST /workouts/{workout_id}/end` | Cookie | End active workout and close WebRTC peer (`200` / `404`) |
| `GET /workout-history` | Cookie | Daily reps, sets, and elapsed seconds grouped by exercise and date |
| `POST /workouts/{workout_id}/webrtc/offer` | Cookie | Accept WebRTC SDP offer and return SDP answer |
| `WS /workouts/{workout_id}/events` | Cookie | Stream `workout_progress` snapshots and `coach_feedback` events |

Interactive OpenAPI documentation is available at `/docs` when the backend is running.

---

## Project Structure

```text
Spotter/
├── database/           # PostgreSQL pool setup (db.py), user auth queries, and set history
├── error/              # Domain exceptions (ActiveWorkoutExistsError)
├── frontend/           # React + TypeScript + Vite web application
├── models/             # MediaPipe pose_landmarker_full.task model binary
├── nginx/              # Nginx reverse-proxy configuration
├── schemas/            # Pydantic request schemas (session, workout, webrtc)
├── src/
│   ├── main.py         # FastAPI app, routes, lifespan, and WebSocket handler
│   ├── session.py      # SHA-256 session token persistence in PostgreSQL
│   ├── workouts.py     # Per-session locked workout state, rep/set math, and snapshots
│   ├── webrtc.py       # aiortc WorkoutVideoTrack, PoseProcessor loop, and peer teardown
│   ├── workout_events.py # Event emitter forwarding milestones to the coach runner
│   ├── pose_processor.py # MediaPipe PoseLandmarker wrapper
│   ├── exercises.py    # Canonical list of supported exercises
│   ├── coach/          # LangGraph StateGraph, form rules, cooldown runner, and demo
│   └── detectors/      # BaseExercise and 12 exercise detector implementations
├── tests/              # Pytest unit suite (mocked Groq/gTTS coach tests)
├── plan_future.md      # Architecture plan for Competitive Gym Rooms
├── step.md             # Chronological engineering progress log
└── requirement.txt     # Pinned Python dependencies
```

---

## Engineering Design

- **Per-session locking outside I/O & events:** `src/workouts.py` uses per-session `threading.Lock` instances (`_get_session_lock`) so concurrent users do not block each other, and emits events only after releasing the lock.
- **Non-blocking CV and AI coaching:** Video frames run via `asyncio.to_thread` in `WorkoutVideoTrack.recv()`, while LangGraph + Groq + `gTTS` run in a bounded `ThreadPoolExecutor` (`_in_flight` guard drops overlapping cues per session) so LLM/network latency never stalls rep counting.
- **Thread-safe MediaPipe teardown:** `close_workout_peer()` waits on `frame_lock` in `asyncio.to_thread` before calling `pose_processor.close()`, ensuring any in-flight frame finishes before native resources are freed.
- **Trade-off — in-memory active workouts:** Active workout state (`_active_workouts`) and WebRTC peers (`_active_peers`) live in process memory for low-latency frame updates, which currently limits horizontal scaling to a single Uvicorn worker.

---

## Security

- Session tokens are generated with `secrets.token_urlsafe(32)`, stored in PostgreSQL as SHA-256 hashes (`sessions.token_hash`), and validated against `expires_at > NOW()`.
- Cookies use `HttpOnly` and `SameSite=Lax` (with `Secure` controlled by `COOKIE_SECURE`).
- Passwords are salted and hashed in `database/user.py`; all SQL queries use parameterized placeholders (`%s`).
- Unhandled server exceptions are caught by a global FastAPI handler that logs the traceback server-side and returns a generic `500` JSON response.

---

## Testing

Run the coach unit test suite (mocks Groq and `gTTS` to verify cooldowns, session isolation, fallback behavior, and form rules across all exercises):

```powershell
.\venv\Scripts\python.exe -m pytest tests/test_coach.py -v
```

---

## Deployment

- `nginx/conf/nginx.conf` provides reverse-proxy routing for the frontend and FastAPI backend.
- Run Uvicorn as a **single worker** (`--workers 1`) while `_active_workouts` and `_active_peers` are stored in process memory, and set `COOKIE_SECURE=true` behind TLS.

---

## Known Limitations

- Active workouts and WebRTC peer connections are stored in process memory (single-worker deployment only).
- `aiortc` is configured with `iceServers=[]` for local/same-network testing; NAT traversal across remote networks requires STUN/TURN servers.
- Formal load and end-to-end latency benchmarks have not been recorded yet.

---

## Roadmap

1. Complete frontend integration for live WebRTC coaching audio playback and full workout flows.
2. Add STUN/TURN ICE configuration for remote WebRTC connections.
3. Implement **Competitive Gym Rooms** (LiveKit SFU, client-side landmarks, Trainer/Friends modes, form-weighted live leaderboards) as detailed in [plan_future.md](plan_future.md).

---

## Contributing

1. Fork the repository and create a feature branch.
2. Keep changes scoped and add/update tests in `tests/`.
3. Verify `pytest tests/test_coach.py -v` and `npm run lint` / `npm run build` in `frontend/` pass before opening a pull request.

---

## License

No license file is currently included in this repository. All rights reserved unless a license is added.
