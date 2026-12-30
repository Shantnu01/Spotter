# Backend Polish Plan (Before Stage 1)

> Goal: Harden the current FastAPI + Supabase + WebRTC + AI Coach backend for **scalability, reliability, strong security, low cost, and low latency** before starting the 9-stage LangChain plan.

---

## Polish #1 — Other Exercises & Form Rules ✅
- [x] Add missing exercise detectors (`Romanian deadlifts`, `Glute bridges`, `Calf raises`, `Dumbbell rows`, `Tricep extensions`, `Reverse lunges`).
- [x] Register all exercises in `src/exercises.py` and `src/detectors/__init__.py`.
- [x] Add `FORM_RULES` lookup table in `src/coach/nodes.py` + parametrized tests in `tests/test_coach.py` (`18 passed`).

---

## Polish #2 — Supabase PostgreSQL + Connection Pooling
- [x] **2.1:** Install `"psycopg[binary]"` + `psycopg_pool`, update `requirement.txt`, and add Supabase Session Pooler `DATABASE_URL` (`?sslmode=require`) to `.env`.
- [x] **2.2:** Replace SQLite in `database/db.py` with `ConnectionPool` (`min_size=1, max_size=5`), `init_pool()`, `close_pool()`, `get_conn()`, and Postgres `init_db()`.
- [ ] **2.3:** Update `database/user.py` and `database/history.py` (`get_conn()`, `%s` placeholders, `VALUES (%s)` + `RETURNING`, UTC date cast).
- [x] **2.4:** Wire `init_pool()` / `close_pool()` in `src/main.py` `lifespan`.
- [ ] **2.5:** Verify end-to-end with `TestClient(app)` (`/health`, `/sessions`, `/workout-history`) and `pytest tests/test_coach.py -v`.

---

## Polish #3 — Real Auth & Persistent Sessions
- [ ] **3.1:** Install Argon2id password hashing (`pwdlib[argon2]`) and add `password_hash` to `users` table.
- [ ] **3.2:** Create `sessions` table (`id`, `token_hash`, `user_id`, `ip_address`, `user_agent`, `expires_at`, `created_at`) storing only `SHA-256(token)`.
- [ ] **3.3:** Build `POST /auth/register`, `POST /auth/login` (generic `"Invalid credentials"` error), `POST /auth/logout`, `GET /me`, `GET /sessions`, and single/other-session revocation (prevent deleting current session via other-session endpoint).
- [ ] **3.4:** Update `require_session` and WebSocket auth to validate against Postgres `sessions`, and verify ownership on all private routes.

---

## Polish #4 — Error Handling & Structured Logging
- [ ] **4.1:** Configure Python's built-in `logging` once at startup and replace `print(...)` statements.
- [ ] **4.2:** Log Groq, `gTTS`, and DB pool errors with `logger.warning(...)` / `logger.exception(...)` (never log secrets, tokens, or sensitive user data).
- [ ] **4.3:** Add a global FastAPI exception handler returning safe JSON `500` responses without leaking tracebacks.

---

## Polish #5 — Security Hardening & Attack Protection
- [ ] **5.1 Sliding-Window Rate Limiting:** Per-IP & per-username limits on `/auth/login` and `/auth/register`, plus limits on `/workouts`, `/webrtc/offer`, and AI/coach routes.
- [ ] **5.2 Brute-Force Lockout:** Track failed logins and apply progressive `locked_until` cooldowns (reset on successful login).
- [ ] **5.3 Auth Audit Logs:** Add `auth_audit_logs` table recording `login_success`, `login_failed`, `logout`, `session_revoked`, and `account_locked` (IP + user-agent, no secrets).
- [ ] **5.4 Strict Input Bounds:** Add `extra="forbid"` and `max_length` / `ge` / `le` limits across all `schemas/*.py`.
- [ ] **5.5 CORS & Security Headers:** Restrict CORS to exact frontend origin(s) from `.env`; add `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security`, `Referrer-Policy`, and `Content-Security-Policy`.
- [ ] **5.6 Supabase Hardening:** Enable Row Level Security (RLS) on all Supabase tables to block anonymous PostgREST access, and rotate DB password before deploy.
- [ ] **5.7 Security Tests (`tests/test_security.py`):** Verify `429` rate limits, account lockout, `extra="forbid"` `422`, security headers, and cross-user isolation.

---

## Pre-Launch Security *(Deferred until Email + Redis are added)*
- [ ] Email OTP verification & atomic one-time consumption
- [ ] Forgot / reset password email flow
- [ ] TOTP Multi-Factor Authentication (Google Authenticator + hashed backup codes)
- [ ] New-device login alerts
