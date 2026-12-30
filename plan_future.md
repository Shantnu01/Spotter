# Future Plan — Staged Roadmap (Single-User First → Multi-User Live Gym)

> **Rule:** Keep the existing solo workout mode (`POST /workouts`, `aiortc` 1:1 WebRTC, `/workouts/{workout_id}/events`) working at every step. Build and harden all **Phase A (Single-User)** services before adding **Phase B (Multi-User Live Gym)** infrastructure.

---

## Phase A — Single-User Services (Build & Harden First)

### A1. Foundation Polish (Current Priority)
1. **PostgreSQL (Supabase) + Connection Pooling:** Replace SQLite (`data.db`) with `psycopg` + `psycopg_pool` (`min_size=1, max_size=5`), `?sslmode=require`, and `DATABASE_URL` in `.env`.
2. **Real Auth:** Password hashing, `register` / `login` / `logout`, and DB-backed sessions (or JWT) so sessions survive restarts.
3. **Error Handling & Logging:** Structured `logging` (no `print()`), explicit error logging on Groq/gTTS fallbacks, and safe global FastAPI error handlers without leaking sensitive data.

### A2. Fitness Profile, Exercise Catalog & Greedy Recommendation System (Stages 1–2)
- **Stage 1 (Profile & Catalog):**
  - Store user goals, availability, equipment, and clinician-provided restrictions in PostgreSQL.
  - Store the 12-exercise library and 10 reusable routines (plus `Plank` & `Crunches` detectors).
  - **Eligibility Service:** Strictly exclude any exercise conflicting with stored restrictions or missing required equipment.
- **Stage 2 (Greedy Recommendation System):**
  - **Why greedy:** Zero LLM cost, `< 5 ms` deterministic Python + SQL, no cold-start issues, 100% explainable, and safety-first.
  - **Step 1 — Hard Filter (Safety First):** Run the eligibility service before any ranking. Never surface a restricted exercise.
  - **Step 2 — Deterministic Greedy Score:** Rank eligible exercises using a simple weighted score:
    - **Goal match** (aligns with user's active goal: strength, hypertrophy, endurance, mobility)
    - **Recency / Rotation penalty** (down-rank exercises completed in the last 24–48 hours)
    - **Muscle-group balance** (boost under-trained muscle groups from recent workout history)
  - **Step 3 — Stable Slots & Single-Slot Replacement:**
    - **1 Daily Exercise:** Top-ranked eligible exercise for today (pinned for the day unless completed/dismissed).
    - **3 Rotating Suggestions:** Next 3 distinct eligible exercises, saved per user/date so page refreshes stay stable. Completing or dismissing slot `i` replaces **only** slot `i` with the next highest-ranked eligible exercise not already shown.
    - **Discovery List:** Remaining eligible exercises and matching routines from the 10-routine catalog.
    - **Empty-slot rule:** If no eligible exercise remains for a slot, return an empty result cleanly.

### A3. AI Planners, Tracking & Adaptive Training (Stages 3–6)
- **Stage 3 (Exercise Planner & Enrollment):** LangGraph `StateGraph`, checkpoints, Groq structured output, `interrupt()` approval before saving enrollment.
- **Stage 4 (Workout Scheduling & Tracking):** Read today's scheduled workouts, record results idempotently, and emit `workout_completed`.
- **Stage 5 (Coordination & Adaptive Training):** Review graph loading all active enrollments + recent performance, proposing future session edits with approval.
- **Stage 6 (Diet Planner & Food Tracking):** Multi-turn diet graph with allergy/restriction validation + FastAPI meal logging.

### A4. Personal Conversational Coach & Reliability (Stages 7–9)
- **Stage 7 (Central Conversational Coach):** Message state, read-only user-scoped history tools, routing to exercise/diet/adaptation graphs.
- **Stage 8 (Proactive Monitoring):** Event-triggered check-ins, bounded retries, idempotent actions, revalidation before applying pending proposals.
- **Stage 9 (Integration, Safety & Reliability):** Restart-safe checkpoints, strict user data isolation, clear model-failure handling, and sanitized logs.

---

## Phase B — Multi-User & Live Gym Services (Scale & Social Second)

### B1. Client-Side Pose & Server Authority (Scale Prep)
- **Browser MediaPipe:** Run MediaPipe Pose in the browser (model cached via CDN) and stream compact landmark/rep events over WebSocket instead of continuous solo video.
- **Server Authority:** FastAPI runs `get_detector(exercise)` / rep-sequence validation, owns official scoring, and enforces rate limits + replay checks.

### B2. Redis Shared Live State & Audio Cache
- Use Redis for active room state, live leaderboards, rate limiting, multi-server cooldowns, and cached common `gTTS` MP3 audio.

### B3. Competitive Gym Rooms
- **Media & Scaling (Discord-Style SFU):** **LiveKit SFU** handles multi-user video and audio routing without the backend decoding video streams.
- **Join Flow:** Rooms use a short **6-character invite code** (in-memory/Redis active room + leaderboard).
- **Room Modes:**
  - **Trainer Mode:** Trainer locks/sets an exercise or allows free choice, and views all apprentices' video, audio, and live scores.
  - **Friends Mode:** Each participant chooses their own exercise and competes on the shared live leaderboard.
- **Form-Weighted Scoring & Live Leaderboard:** Base points per rep scaled by form quality (`100%` good, `50%` minor issue, `0–25%` poor) + set-completion bonus, broadcast live over WebSocket.
- **Audio Coordination:** Trainer audio broadcasts via LiveKit; private LangGraph AI coach audio **auto-ducks/pauses** when the trainer speaks.
- **Persistence:** Completed sets and final room scores/ranks persist to PostgreSQL when the room or session ends.

### B4. Horizontal Scale & Load Testing
- Bounded durable background jobs (ARQ/Celery + Redis/RabbitMQ) for cross-user async tasks, Nginx load balancing, autoscaling, and load testing toward target concurrency.

---

## Catalog Reference — Exercise Library & Reusable Routines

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
