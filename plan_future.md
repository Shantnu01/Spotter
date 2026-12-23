# Future Plan — Competitive Gym Rooms (Post-Frontend & LangGraph)

> **Prerequisite:** Complete **Frontend** and **LangGraph Voice Coaching** first. Keep the existing solo workout mode (`POST /workouts`, `aiortc` 1:1 WebRTC, `/workouts/{workout_id}/events`) intact.

---

## 1. Media & Scaling Architecture (Discord-Style SFU)
- **LiveKit SFU:** Handles multi-user video and audio routing between the trainer and apprentices without the backend decoding video streams.
- **Client Pose → Server Scoring:** Each apprentice's browser runs MediaPipe Pose locally and streams compact landmark coordinates over WebSocket to FastAPI. FastAPI runs the existing `get_detector(exercise)` classes to compute authoritative reps, form metrics, and points with minimal server CPU load.

## 2. Room Modes & Access
- **Join Flow:** Rooms use a short **6-character invite code** (in-memory active room + leaderboard).
- **Host / Mode Selection on Creation:**
  - **Trainer Mode:** Trainer can lock/set an exercise for the room or allow free choice, and view all apprentices' video, audio, and live scores.
  - **Friends Mode:** Every participant chooses their own exercise and competes on the shared live leaderboard.

## 3. Form-Weighted Scoring & Live Leaderboard
- **Points Formula:** Each completed rep earns base points (e.g. `10` pts) scaled by form quality during that rep (`100%` for good form, `50%` for minor form issues, `0–25%` for poor form) plus a set-completion bonus.
- **Live Leaderboard:** FastAPI broadcasts rank and score updates over WebSocket to the trainer and every participant in the room.

## 4. Audio & Voice Coaching Coordination
- **Trainer Audio:** Broadcasts to the room via LiveKit.
- **LangGraph AI Voice Coach:** Plays privately to each apprentice and **auto-ducks/pauses** whenever the trainer is speaking.

## 5. Persistence (SQLite)
- Active room state and live leaderboard stay in memory for low-latency updates.
- Each user's completed sets (existing `exercises` table) and final room score/rank persist to SQLite when the room or session ends.


---

## 6. Exercise Library & Reusable Routines (Catalog Reference)

### Individual Exercise Library
| ID | Exercise |
|---|---|
| 01 | Squats |
| 02 | Reverse lunges |
| 03 | Romanian deadlifts |
| 04 | Glute bridges |
| 05 | Calf raises |
| 06 | Push-ups |
| 07 | Dumbbell rows |
| 08 | Shoulder press |
| 09 | Bicep curls |
| 10 | Tricep extensions |
| 11 | Plank |
| 12 | Crunches |

### Ten Workout Routines
| Routine | Reusable exercise IDs |
|---|---|
| Thigh development | 01, 02, 03 |
| Glute development | 01, 02, 03, 04 |
| Complete legs | 01, 02, 03, 04, 05 |
| Chest | 06, including variations |
| Back | 03, 07 |
| Shoulders | 06, 08 |
| Arms | 06, 07, 09, 10 |
| Abs and core | 11, 12 |
| Upper body | 06, 07, 08, 09, 10 |
| Full body | 01, 03, 06, 07, 08, 11 |
