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

## Phase 6 — Standalone Editorial Frontend (`SPOTTER`)
- **What we did:** Built the standalone Awwwards-grade React 19 + TypeScript + Tailwind CSS + GSAP + Lenis frontend inside `frontend/` with Editorial Obsidian & Warm Stone styling, local curated royalty-free fitness photography, and a mock/live service layer aligned to the FastAPI backend.
- **What we changed:**
  - `frontend/`: Scaffolded Vite React TypeScript app (`vite.config.ts`, `index.html`, `src/index.css`).
  - `frontend/public/media/`: Downloaded 10 royalty-free gym & movement photos (`hero-gym.jpg`, `squat.jpg`, `pushup.jpg`, `curl.jpg`, `press.jpg`, `lunges.jpg`, `pullup.jpg`, `jump.jpg`, `studio-interior.jpg`, `spotter-session.jpg`).
  - `frontend/src/types/api.ts`, `frontend/src/services/apiClient.ts`, `frontend/src/services/mockEngine.ts`: Added exact TypeScript contracts and mock engine mirroring `/sessions`, `/exercises`, `/workouts`, `/workouts/{id}/end`, `/workout-history`, `/workouts/{id}/webrtc/offer`, and `WS /workouts/{id}/events`.
  - `frontend/src/components/` & `frontend/src/pages/`: Built `SmoothScrollProvider`, `Navbar`, `MagneticButton`, `LandingPage` (5 GSAP/Lenis editorial sections), `StudioPage`, and `HistoryPage`.
- **Why:** Delivers a zero-AI-slop, high-craft frontend ready to connect to the FastAPI backend later via `VITE_API_MODE=live`.


---

## Phase 6, Polish — Heavyweight Block Typography & Contrast Background Architecture
- **What we did:** Upgraded all display typography to `Syne 800` uppercase block lettering + `Space Grotesk 700`, introduced the Architectural Dark (`#0B0B0C`) + Warm Alabaster (`#F4F1EA`) contrast rhythm with vertical column grid lines and bronze studio spotlight glow, and rewrote landing copy for athletic authority.
- **What we changed:**
  - `frontend/index.html` & `frontend/src/index.css`: Replaced serif display font with `Syne` (700/800) and `Space Grotesk` (600/700); added `.font-block`, `.font-grotesk-bold`, `.bg-arch-grid-dark`, `.bg-arch-grid-light`, and `.bg-studio-glow`.
  - `frontend/src/data/movements.ts` & `frontend/src/components/landing/*`: Updated all 5 landing sections (`HeroSection`, `ManifestoSection`, `PinnedMovementsSection`, `KineticStripSection`, `StudioTiersFooter`) with heavy block lettering, high-contrast dark/alabaster alternation, and athletic copy.
  - `frontend/src/pages/StudioPage.tsx` & `frontend/src/pages/HistoryPage.tsx`: Aligned headings and backgrounds with `.font-block` and `.bg-arch-grid-dark.bg-studio-glow`.
- **Why:** Delivers the bold, architectural block-lettering presence and rich background depth requested from the reference sites.


---

## Phase 6, Upgrade — Awwwards Navbar Overlay, Upscaled Typography & Dedicated White Mode UI
- **What we did:** Added a floating architectural Navbar with a GSAP full-screen menu overlay, upscaled all body copy and labels to `Space Grotesk` (`17px–20px` body, `12px–13px` bold labels), and built a completely separate White / Bright Mode UI (`ivory`) inspired by Vita & Essor Fitness.
- **What we changed:**
  - `frontend/src/context/ThemeContext.tsx`: Added `'obsidian' | 'ivory'` theme state persisted in `localStorage`.
  - `frontend/src/components/Navbar.tsx`: Replaced static inline links with a 3-control floating bar (`SPOTTER` wordmark + Theme Toggle + `STUDIO` CTA + `MENU` button) and a GSAP `clipPath` full-screen menu overlay with oversized block links and live hover image previews.
  - `frontend/src/index.css` & `frontend/src/components/landing/*`: Added `.font-body-lg`, `.text-label-bold`, `.daylight-photo`, and upscaled Dark Mode body copy and movement metric pills.
  - `frontend/src/components/light/LightLandingView.tsx` & `frontend/src/pages/LandingPage.tsx`: Built the dedicated White Mode layout (`#FAF8F4` Warm Ivory, `#FFFFFF` gallery cards, `#C45B3B` Burnt Clay accents, Split-Screen Hero, Swiss Movement Gallery Grid, Daylight Diptych, and Light Tiers Footer).
  - `frontend/src/pages/StudioPage.tsx` & `frontend/src/pages/HistoryPage.tsx`: Made both pages fully theme-aware with upscaled typography.
- **Why:** Delivers an Awwwards-caliber navigation overlay, effortless readability across all text tiers, and a genuinely distinct editorial White Mode experience.


---

## Phase 6, Scroll Choreography — Phive, Vita & Fit-Song Scroll Upgrades
- **What we did:** Upgraded scroll-driven animations and info-block reveals across both Dark Mode and White Mode while keeping the Navbar, typography, and color palettes unchanged.
- **What we changed:**
  - `frontend/src/components/ScrollProgressBar.tsx` & `SmoothScrollProvider.tsx`: Added a global 2px GSAP ScrollTrigger progress hairline at the top edge.
  - `frontend/src/components/landing/PinnedMovementsSection.tsx`: Added Phive-style `clipPath` curtain transitions, vertical index progress rail (`01 → 07`), hairline draw-ins (`scaleX: 0 → 1`), and info-block entrance reveals.
  - `frontend/src/components/landing/KineticStripSection.tsx`: Added dual opposing kinetic marquees and `clipPath` + parallax diptych frames.
  - `frontend/src/components/landing/StudioTiersFooter.tsx`: Added staggered tier card reveals and masked footer wordmark rise.
  - `frontend/src/components/light/LightLandingView.tsx`: Added hero photo/telemetry counter-parallax, `clipPath` card media reveals, diptych aperture wipes, and staggered tier/footer reveals.
- **Why:** Brings Phive, Vita, and Fit-Song kinetic polish to every scroll-triggered info block across both themes.


---

## Phase 6, Narrative & Cursor — `fit-song.jp` & `history.jailhouselawyers.org` Upgrades
- **What we did:** Added a contextual GSAP `CustomCursor`, a pinned horizontal 4-chapter `ScrollStorySection` in Dark Mode, and a Swiss editorial top masthead rail in Bright Mode.
- **What we changed:**
  - `frontend/src/components/CustomCursor.tsx` & `SmoothScrollProvider.tsx`: Added GSAP `quickTo` circular cursor that morphs into labeled pills (`STORY`, `VIEW`, `TRAIN`, `STUDIO`) over interactive frames.
  - `frontend/src/components/landing/ScrollStorySection.tsx` & `LandingPage.tsx`: Added a pinned 4-chapter horizontal scroll story (`01 CALIBRATION`, `02 DEPTH`, `03 SYMMETRY`, `04 ARCHIVE`) with clickable chapter jump pills and live progress bar.
  - `frontend/src/components/light/LightLandingView.tsx`: Added the `ISSUE 01 — ATHLETIC FORM LAB` Swiss editorial top masthead rail and `data-cursor` hooks.
- **Why:** Delivers the tactile cursor motion, chaptered horizontal scrollytelling, and editorial masthead polish inspired by `fit-song.jp` and `history.jailhouselawyers.org`.


---

## Phase 6, Preloader & White Mode Redesign — `eatnaked.co` & `history.jailhouselawyers.org`
- **What we did:** Added an `eatnaked.co`-inspired fitness preloader and redesigned the White Mode hero & movement gallery into a centered architectural hero + pinned horizontal scroll showcase.
- **What we changed:**
  - `frontend/src/components/Preloader.tsx` & `App.tsx`: Built a `000% → 100%` athletic counter & rotating cue preloader with a GSAP curtain wipe.
  - `frontend/src/components/light/LightLandingView.tsx`: Replaced the split hero & 3-col grid with a centered `PRECISION BUILT FOR STRENGTH.` architectural centerpiece hero + expanding daylight stage, and a pinned horizontal scroll gallery (`01`–`07`) with clickable pills and terracotta progress rail.
- **Why:** Eliminates the cluttered White Mode split columns and delivers a cohesive editorial preloader and horizontal scroll showcase.


---

## Phase 6, Final Polish — Always-On Preloader, Dual-Ring Cursor, Hero Canvas & Full-Screen Chapters
- **What we did:** Made the fitness preloader always-on on page load, upgraded `CustomCursor` to a dual-ring follower, added a 60fps `HeroMotionCanvas` backdrop, redesigned Dark Mode `02 — THE CODE` with 3 architectural pillars, and replaced White Mode's pill slider with 7 full-screen vertical movement chapters.
- **What we changed:**
  - `frontend/src/components/Preloader.tsx`: Removed `sessionStorage` skip and added circular SVG telemetry ring synced to `000% → 100%`.
  - `frontend/src/components/CustomCursor.tsx`: Dual-element GSAP `quickTo` dot + lagging 38px outer ring + expanding labeled pill.
  - `frontend/src/components/HeroMotionCanvas.tsx`, `HeroSection.tsx`, `LightLandingView.tsx`: Added live 60fps contour-wave canvas backdrop behind both heroes.
  - `frontend/src/components/landing/ManifestoSection.tsx`: Redesigned `02 — THE CODE` into a Dark Obsidian/Charcoal stage with 3 animated pillars (`01 VERIFIED DEPTH`, `02 CONTROLLED TEMPO`, `03 BILATERAL SYMMETRY`).
  - `frontend/src/components/light/LightLandingView.tsx`: Removed the `01–07` pill slider and built 7 full-screen vertical scroll chapters (`min-h-[92vh]`) with `clip-path` and parallax reveals.
- **Why:** Matches the user's exact visual direction from `eatnaked.co` and `history.jailhouselawyers.org`.


---

## Phase 6, Full-Screen Chapters — Zero-Column `history.jailhouselawyers.org` Layout
- **What we did:** Converted White Mode `#movements` (`01 / 07` through `07 / 07`) from a 2-column split into full-screen (`min-h-screen`), full-bleed editorial chapters with full-width typography and `clipPath` + parallax reveals.
- **What we changed:**
  - `frontend/src/components/light/LightLandingView.tsx`: Replaced the 5/7 column grid inside `.light-chapter-section` with a full-bleed background image + daylight scrim and full-width top metadata rail & bottom editorial data block.
- **Why:** Displays each movement's full data across the entire screen width as you scroll down, matching `history.jailhouselawyers.org`.


---

## Phase 6, Component Integration — `components/ui/horizontal-feature-reveal.tsx`
- **What we did:** Integrated `HorizontalFeatureReveal` (`gsap` + `ScrollTrigger` + `SplitText`) into `frontend/src/components/ui/horizontal-feature-reveal.tsx` and wired all 7 `MOVEMENTS` into White Mode without changing images, content, or color palette.
- **What we changed:**
  - `frontend/src/components/ui/horizontal-feature-reveal.tsx`: Created the component with `SplitText` masked line/char reveals, horizontal parallax image scrub, and dynamic 7-item scroll width calculation.
  - `frontend/src/components/light/LightLandingView.tsx`: Passed `MOVEMENTS` (`01`–`07`) into `<HorizontalFeatureReveal />` preserving `#FAF8F4` / `#0B0B0C` / `#C45B3B` and `/media/*.jpg`.
  - `frontend/src/index.css`: Switched `body` to `overflow-x: clip` so `position: sticky` works reliably.
- **Why:** Applies the exact `HorizontalFeatureReveal` scroll & `SplitText` animation to sections `01`–`07`.


---

## Phase 6, Cursor Integration — `components/ui/motion-cursor.tsx`
- **What we did:** Installed `motion` (`motion/react`), created `frontend/src/components/ui/motion-cursor.tsx` (`Stage`, `Cursor`, `CursorAdaptiveCaret`), and wired `<Stage>` + `<Cursor fixed follow magnetic={{ morph: true, snap: 0.35 }} />` into `SmoothScrollProvider.tsx`.
- **What we changed:**
  - `frontend/package.json`: Installed `motion`.
  - `frontend/src/components/ui/motion-cursor.tsx`: Added `Stage`, `Cursor` (with viewport `fixed` mode support), and `CursorAdaptiveCaret`.
  - `frontend/src/components/SmoothScrollProvider.tsx`, `HeroSection.tsx`, `LightLandingView.tsx`: Replaced `CustomCursor` with `MotionCursor` and added `data-cursor-text=""` and `data-magnetic=""` targets.
- **Why:** Provides spring-physics cursor tracking, adaptive text-caret sizing, and magnetic morphing on CTAs.


---

## Phase 6, Water-Fill CTAs & White Mode Split Poster Header
- **What we did:** Added a liquid-wave bottom-up water-fill hover animation (`.btn-water`, `.btn-water-fill`, `.btn-water-wave`) to `MagneticButton` and primary CTAs, and redesigned the White Mode Hero into an Editorial Split Poster Header.
- **What we changed:**
  - `frontend/src/index.css` & `frontend/src/components/MagneticButton.tsx`: Added curved SVG liquid wave rise on hover (`@keyframes waterWaveDrift`).
  - `frontend/src/components/landing/HeroSection.tsx`: Updated Dark Mode primary CTA to use `waterColor="#C8B69E"`.
  - `frontend/src/components/light/LightLandingView.tsx`: Built the 8/4 Editorial Split Poster Header with oversized left-aligned headline, floating circular `ENTER STUDIO` water-fill badge (`#C45B3B`), and bottom-docked daylight motion strip.
- **Why:** Delivers tactile liquid-fill CTA micro-interactions and a sharper, poster-grade White Mode header.


---

## Phase 6, Experimental Video Scrub Hero & Global Water-Fill Buttons
- **What we did:** Integrated `sunset-skyline-hero.tsx` into `frontend/src/components/ui/sunset-skyline-hero.tsx` as an experimental White Mode hero (`USE_EXPERIMENTAL_VIDEO_HERO = true`), generated local `frontend/public/media/hero-gym.webm`, and applied the slower (`0.92s`) liquid-wave water-fill animation across all buttons/CTAs.
- **What we changed:**
  - `frontend/public/media/hero-gym.webm`: Generated local gym video loop from our curated photography.
  - `frontend/src/components/ui/sunset-skyline-hero.tsx`: Added `TokyoSkylineHero` with automatic scroll-lock release at `targetProgress >= 0.995` so users can scroll into `#movements`.
  - `frontend/src/components/WaterButton.tsx` & `index.css`: Slowed `.btn-water-fill` to `0.92s` and wave drift to `3.6s`; wired `WaterFillLayer` / `WaterLink` into `Navbar.tsx`, `horizontal-feature-reveal.tsx`, `StudioTiersFooter.tsx`, and `LightLandingView.tsx`.
- **Why:** Delivers the requested scroll-scrubbed experimental White Mode hero and consistent medium-slow water-fill interactions on every button.


---

## Phase 6, Sunset Runner Video Hero — Auto-Play Loop + Scroll-Driven Text Overlap
- **What we did:** Copied the user's sunset runner video to `frontend/public/media/sunset-runner.mp4` and added `autoPlayLoop` mode to `TokyoSkylineHero` so the video plays continuously in White Mode while scroll drives the overlapping text transitions (`PRECISION BUILT FOR STRENGTH.` → `SPOTTER`).
- **What we changed:**
  - `frontend/public/media/sunset-runner.mp4`: Copied local runner silhouette video (`16.0 MB`).
  - `frontend/src/components/ui/sunset-skyline-hero.tsx`: Added `autoPlayLoop` prop, crisp Warm White (`#FAF8F4`) typography, and subtle dark sunset vignette.
  - `frontend/src/components/light/LightLandingView.tsx`: Passed `videoSrc="/media/sunset-runner.mp4"` and `autoPlayLoop` into `<TokyoSkylineHero />`.
- **Why:** Keeps the vibrant sunset runner video playing smoothly while scroll drives the overlapping editorial typography and unlocks `#movements`.


---

## Phase 6, Dark Mode Sunset Video Hero
- **What we did:** Applied the same `autoPlayLoop` sunset runner video hero (`TokyoSkylineHero`) to Dark Mode in `LandingPage.tsx` (`USE_DARK_VIDEO_HERO = true`).
- **What we changed:**
  - `frontend/src/pages/LandingPage.tsx`: Rendered `<TokyoSkylineHero videoSrc="/media/sunset-runner.mp4" title="OWN EVERY SINGLE REP." brandMark="SPOTTER" autoPlayLoop lightTheme={false} hideNav />` for Dark Mode.
- **Why:** Gives Dark Mode the exact same video-backed, scroll-revealed header experience as White Mode.


---

## Phase 6, Artistic Preloader — Kinetic Barbell Fulcrum & Split Shutter
- **What we did:** Replaced the generic prompt-style preloader with an artistic kinetic sculpture and split-shutter preloader tailored to SPOTTER's strength & biomechanics identity.
- **What we changed:**
  - `frontend/src/components/Preloader.tsx`: Built an SVG optical protractor + inward-locking barbell weight-plate sculpture paired with a hollow-to-solid liquid-filled `SPOTTER` wordmark, `IRON · DEPTH · FORM` cadence, and a two-part horizontal split-shutter exit (`yPercent: -100` / `+100`).
- **Why:** Delivers an editorial, gallery-grade opening ritual that feels custom-crafted for SPOTTER rather than generic AI boilerplate.

## Self-Host & Apply `Black Ops One` Display Font
- **What we did**: Downloaded and self-hosted `Black Ops One` (`400` weight `.woff2` subsets) locally, added `<link rel="preload">` for the Latin subset, and switched `.font-block` display typography to `'Black Ops One', 'Syne', sans-serif`.
- **What we changed**:
  - Added `frontend/public/fonts/BlackOpsOne-400-1.woff2` through `BlackOpsOne-400-4.woff2`.
  - `frontend/src/fonts.css`: appended `@font-face` declarations for `Black Ops One` with `font-display: block`.
  - `frontend/index.html`: added `<link rel="preload" as="font" href="/fonts/BlackOpsOne-400-4.woff2" type="font/woff2" crossorigin />`.
  - `frontend/src/index.css`: updated `.font-block` to `font-family: 'Black Ops One', 'Syne', sans-serif; font-weight: 400; text-transform: uppercase; letter-spacing: 0.01em;`.
  - Synced updated font assets, `index.html`, `src/fonts.css`, and `src/index.css` to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Give all oversized display headings, hero titles, and the `SPOTTER` preloader wordmark an athletic stencil display typeface without FOUT jumps.

## Self-Host & Apply `Rubik Distressed` Display Font
- **What we did**: Downloaded and self-hosted `Rubik Distressed` (`400` weight `.woff2` subsets) locally, updated `<link rel="preload">` to `RubikDistressed-400-5.woff2`, and switched `.font-block` display typography to `'Rubik Distressed', 'Syne', sans-serif`.
- **What we changed**:
  - Added `frontend/public/fonts/RubikDistressed-400-1.woff2` through `RubikDistressed-400-5.woff2`.
  - `frontend/src/fonts.css`: appended `@font-face` declarations for `Rubik Distressed` with `font-display: block`.
  - `frontend/index.html`: updated preload to `/fonts/RubikDistressed-400-5.woff2`.
  - `frontend/src/index.css`: updated `.font-block` to `font-family: 'Rubik Distressed', 'Syne', sans-serif; font-weight: 400; text-transform: uppercase; letter-spacing: 0.01em;`.
  - Synced updated font assets, `index.html`, `src/fonts.css`, and `src/index.css` to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Test `Rubik Distressed` across all oversized display headings, hero titles, and the `SPOTTER` preloader wordmark without FOUT jumps.

## Cursor Difference Inversion, Larger Radius, Universal Text Hover & Footer Wordmark Balance
- **What we did**: Updated the custom cursor to a larger `mix-blend-mode: difference` white circle (`26px` base, expanding smoothly to `46px` over any text element) and balanced the `SPOTTER` footer wordmark sizing/line-height in both Dark Mode and Bright Mode.
- **What we changed**:
  - `frontend/src/components/ui/motion-cursor.tsx`: expanded text detection in `Stage` to match `[data-cursor-text], h1, h2, h3, h4, h5, h6, p, span, a, li, blockquote, label, strong, em, small, button` with non-empty text; added spring-smoothed width/height (`useSpring`) and optional `textSize` prop to `Cursor` so hovering text expands the circle instead of collapsing into a 2px caret.
  - `frontend/src/components/SmoothScrollProvider.tsx`: configured `<Cursor>` with `width: 26`, `height: 26`, `textSize={46}`, `backgroundColor: '#FFFFFF'`, and `mixBlendMode: 'difference'` in both Dark and Bright modes so white text under the circle turns black and black text turns white.
  - `frontend/src/components/landing/StudioTiersFooter.tsx` & `frontend/src/components/light/LightLandingView.tsx`: adjusted the `SPOTTER` footer wordmark to `text-[clamp(2.8rem,12vw,10.5rem)] leading-[0.88] pb-1` with `shrink-0` on the right-side club/copyright stack.
  - Synced all 4 updated files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` bundles.
- **Why**: Ensure all text across the site responds to the inverted difference circle cursor with a slightly larger radius, and prevent distress-font clipping/imbalance in the footer wordmark.

## Self-Host `Iceland` Subheading/Body Font, Fix Cursor Center-Jump & Stretch Footer Wordmark
- **What we did**:
  1. Self-hosted Google Font `Iceland` (`400` weight `.woff2`) and applied it to `.font-grotesk-bold` and `.font-body-lg` for smaller text directly below headings.
  2. Fixed the cursor deviation bug in `Stage`/`Cursor` where `useEffect` re-running on `kind` changes reset `rawX`/`rawY` to viewport center, and tightened the follow spring (`stiffness: 650, damping: 42`).
  3. Restored the `SPOTTER` footer wordmark to its original height (`text-[clamp(2.6rem,11vw,9.5rem)] leading-[0.82]`) and elongated it horizontally (`inline-block origin-left sm:scale-x-[1.35]`).
- **What we changed**:
  - Added `frontend/public/fonts/Iceland-400-1.woff2`.
  - `frontend/src/fonts.css` & `frontend/index.html`: added `@font-face` (`font-display: block`) and `<link rel="preload">` for `Iceland`.
  - `frontend/src/index.css`: updated `.font-grotesk-bold` and `.font-body-lg` to `'Iceland', 'Space Grotesk', sans-serif`.
  - `frontend/src/components/ui/motion-cursor.tsx` & `frontend/src/components/SmoothScrollProvider.tsx`: prevented `rawX`/`rawY` reset on hover-state transitions and tightened cursor spring.
  - `frontend/src/components/landing/StudioTiersFooter.tsx` & `frontend/src/components/light/LightLandingView.tsx`: applied horizontal stretch (`sm:scale-x-[1.35]`) on `SPOTTER` without increasing vertical font size.
  - Synced all updated files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Apply `Iceland` to sub-heading/body copy, keep the difference cursor locked cleanly to the pointer over text without jumping, and elongate the footer wordmark across the row.

## Self-Host `Special Elite` Body/UI Font & Compress Footer Wordmark Vertically
- **What we did**:
  1. Self-hosted Google Font `Special Elite` (`400` weight `.woff2` subsets) and applied it across all non-header text (`html`, `.font-grotesk-bold`, `.font-body-lg`, `.text-label-bold`, `.font-mono-tabular`) while keeping `Rubik Distressed` on `.font-block` headers.
  2. Adjusted the `SPOTTER` footer wordmark in both Dark Mode and Bright Mode to be shorter vertically (`scale-y-[0.78]`, `clamp(2.2rem,8.5vw,7.5rem)`) and elongated horizontally (`scale-x-[1.45]`, `origin-bottom-left`) cleanly side-by-side with the right-hand club/copyright block.
- **What we changed**:
  - Added `frontend/public/fonts/SpecialElite-400-1.woff2` and `SpecialElite-400-2.woff2`.
  - `frontend/src/fonts.css` & `frontend/index.html`: added `@font-face` (`font-display: block`) and `<link rel="preload">` for `Special Elite`.
  - `frontend/src/index.css`: switched `html`, `.font-grotesk-bold`, `.font-body-lg`, `.text-label-bold`, and `.font-mono-tabular` to `'Special Elite'`.
  - `frontend/src/components/landing/StudioTiersFooter.tsx` & `frontend/src/components/light/LightLandingView.tsx`: applied `origin-bottom-left pl-0.5 text-[clamp(2.2rem,8.5vw,7.5rem)] leading-[0.82] sm:scale-x-[1.45] sm:scale-y-[0.78]`.
  - Synced all updated files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` bundles.
- **Why**: Use `Special Elite` for all non-header text sizes and give the footer `SPOTTER` wordmark a wide, low-profile horizontal stretch.

## Harmonize Bright Mode & Dark Mode Background Palettes
- **What we did**:
  1. Replaced jarring pure-white (`bg-white`) and mismatched warm-gray (`#ECE8DF`) surfaces across Bright Mode with `#EEF1DA` (base), `#F6F8EB` (elevated cards/footer/controls), and `#E4E9CB` (media frames) so the entire Bright Mode flow shares one cohesive sage-cream tonal hierarchy.
  2. Replaced the jarring bright `#F4F1EA` background flash on Dark Mode's `KineticStripSection` with `#111113` (`bg-arch-grid-dark bg-studio-glow`, `#F4F1EA` text, `#C8B69E` accents) so Dark Mode maintains an unbroken obsidian-charcoal palette.
- **What we changed**:
  - `frontend/src/components/light/LightLandingView.tsx`, `frontend/src/components/ui/horizontal-feature-reveal.tsx`, `frontend/src/pages/HistoryPage.tsx`, `frontend/src/pages/StudioPage.tsx`, `frontend/src/components/Navbar.tsx`: unified Bright Mode surfaces onto `#EEF1DA` / `#F6F8EB` / `#E4E9CB`.
  - `frontend/src/components/landing/KineticStripSection.tsx`: updated section background to `#111113` with dark architectural grid and `#F4F1EA` / `#C8B69E` foregrounds.
  - Synced all 6 updated files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Eliminate jarring background color jumps between sections and cards in both Bright Mode and Dark Mode.

## Auto-Select Image Scale Effect in Horizontal Scroll & Park Dark Mode
- **What we did**:
  1. Added automatic scroll-driven selection/deselection scale & opacity transitions (`0.9` → `1.03` frame scale, `0.52` → `1.0` opacity, `1.0` → `1.06` inner image zoom) to each chapter card in `HorizontalFeatureReveal` as you slide left-to-right through the 7 chapters.
  2. Parked Dark Mode (`obsidian`) out of active use by defaulting and locking `ThemeProvider` to `'ivory'` (Bright Mode) and hiding the navbar theme toggle while keeping all Dark Mode components and code intact.
- **What we changed**:
  - `frontend/src/components/ui/horizontal-feature-reveal.tsx`: added `.hfr-img-frame` selection scale/opacity interpolation driven by `horizontalTween` `ScrollTrigger.onUpdate`.
  - `frontend/src/context/ThemeContext.tsx`: defaulted `theme` to `'ivory'` with no-op `setTheme`/`toggleTheme` while preserving `ThemeMode` types and Dark Mode components.
  - `frontend/src/components/Navbar.tsx`: removed the active Dark/White toggle button and cleaned up unused `Moon`/`Sun` imports.
  - Synced all 3 updated files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Automatically spotlight each movement image when scrolled into its horizontal chapter, and focus the active experience on Bright Mode without discarding Dark Mode code.

## Fix Horizontal Scroll Image Blur (`HorizontalFeatureReveal`)
- **What we did**: Eliminated compositor upscaling blur during left-to-right scroll by capping the selected `.hfr-img-frame` scale at native `1.0` (`0.88` → `1.0`, `opacity: 0.5` → `1.0`), removing the redundant inner `<img>` zoom, setting `force3D: false` on `.hfr-img-frame`, and tightening `scrub` from `1` to `0.45`.
- **What we changed**:
  - `frontend/src/components/ui/horizontal-feature-reveal.tsx`: updated `applySelectionScale` and `horizontalTween` `ScrollTrigger.scrub`.
  - Synced to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Keep active movement photography 100% crisp during horizontal scrolling without GPU texture upscaling blur.

## Add `4cs-ad` Inspired Alternating L→R / R→L Telemetry Columns (`AlternatingColumnsSection`)
- **What we did**: Implemented a new `04 — VERIFIED TELEMETRY` section (`AlternatingColumnsSection`) modeled after `https://branding.4cs-ad.co.jp/`'s `#after #data` alternating 2-column blocks with extended crosshair hairlines, opposing R→L / L→R blur-to-crisp entrance animations, and subtle scroll-scrubbed opposing horizontal drift.
- **What we changed**:
  - Created `frontend/src/components/light/AlternatingColumnsSection.tsx`.
  - Wired `AlternatingColumnsSection` into `frontend/src/components/light/LightLandingView.tsx` between `03 — STUDIO STANDARD` and `05 — ACCESS`.
  - Synced both files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Deliver the alternating left-to-right and right-to-left column scroll representation and architectural crosshair framing in SPOTTER's Bright Mode palette (`#EEF1DA`, `#F6F8EB`, `#0B0B0C`, `#C45B3B`).

## Add `#EEF1DA` Crumpled Plain Paper Background Texture
- **What we did**: Created a procedural SVG turbulence/diffuse-lighting crumpled paper texture (`.bg-crumpled-paper` / `.bg-arch-grid-light`) tinted directly in `#EEF1DA` (`lighting-color="#EEF1DA"`) so the page keeps its olive-sage base color (not white) while displaying organic paper fold creases across all Bright Mode sections, Studio, and History pages.
- **What we changed**:
  - `frontend/src/index.css`: updated `.bg-arch-grid-light, .bg-crumpled-paper` with the `#EEF1DA` crumpled paper SVG layer + subtle vertical architectural grid hairlines.
  - `frontend/src/components/light/AlternatingColumnsSection.tsx`, `frontend/src/components/light/LightLandingView.tsx`, `frontend/src/components/ui/horizontal-feature-reveal.tsx`: applied `bg-crumpled-paper` to section surfaces.
  - Synced all 4 updated files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Give Bright Mode a tactile crumpled paper surface in the exact `#EEF1DA` palette rather than flat color or white paper.

## Full-Page Circular Vertex Takeover (`HorizontalFeatureReveal`)
- **What we did**: Converted the 7-chapter movement showcase (`HorizontalFeatureReveal`) from an `84vw` horizontal side-by-side strip into full-page (`100vw × 100dvh`) stacked slides (image on left, text on right) where each incoming chapter expands as a `clip-path: circle(0% → 155%)` from alternating corner vertices (`100% 100%`, `0% 100%`, `100% 0%`, `0% 0%`) and snaps immediately upon scroll to take over the entire viewport.
- **What we changed**:
  - `frontend/src/components/ui/horizontal-feature-reveal.tsx`: stacked `.industry-card` slides (`absolute inset-0`), replaced `x` strip translation with `clipPath` vertex-circle timeline + `ScrollTrigger` snap (`delay: 0`, `scrub: 0.2`, `power3.out`), and removed unused `SplitText`/`CSSProperties` imports.
  - Synced to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Give each movement chapter full-screen focus with an immediate circular vertex wipe instead of partial neighboring cards peeking at the edges.

## Three.js 3D Paper-Ball Crumple & Throw Transition + Unified Site-Wide Crumpled Paper BG
- **What we did**:
  1. Installed `three` and `@types/three` in both `frontend/` and `E:\Backend projects\GYM\frontend`.
  2. Unified the `#EEF1DA` crumpled paper background (`bg-crumpled-paper`) across the entire site, including the footer and `AlternatingColumnsSection` blocks, eliminating differing section background colors.
  3. Implemented the `@kedhareswer/crumpled-paper-reveal` Three.js `crumpleGeometry` + `SHEET_VERT` / `SHEET_FRAG` engine in `crumpled-paper-reveal.tsx` and wired it into `HorizontalFeatureReveal` (`01`–`07` chapters only): each slide uses a distinct `#EEF1DA`-family paper shade, and scrolling to the next chapter crushes the outgoing slide into a 3D crumpled paper ball (`uT: 1 → 0`) and tosses it off-screen while revealing the new slide underneath.
  4. Fixed right-edge badge clipping in `HorizontalFeatureReveal` (`min-w-0`, `shrink-0`, `md:w-[46%]`).
- **What we changed**:
  - Added `frontend/src/components/ui/crumpled-paper-reveal.tsx`.
  - Updated `frontend/src/components/ui/horizontal-feature-reveal.tsx`, `frontend/src/components/light/LightLandingView.tsx`, and `frontend/src/components/light/AlternatingColumnsSection.tsx`.
  - Synced updated files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Match the 3D crumpled-paper-ball crush-and-throw transition on the 7-chapter movement section while keeping a single cohesive `#EEF1DA` crumpled paper background across the site.

## Slow Paper Crumple, Bottom-Left Translucent Dustbin & Scroll-Back Paper Recovery
- **What we did**:
  1. Slowed the 3D paper-ball crumple & throw sequence (`t: 1 → 0` over `1.05s`, arc throw over `0.85s`) so every fold and crease is clearly visible.
  2. Added a bottom-left translucent architectural mesh dustbin (`BIN · N`) that catches thrown crumpled balls with a subtle bounce and displays mini shaded paper balls inside.
  3. Added `recoverSlide` so scrolling backward pulls the previous chapter's crumpled paper ball back out of the left-corner dustbin and smoothly flattens/uncrumples (`t: 0 → 1` over `0.95s`) it back into the full page.
- **What we changed**:
  - `frontend/src/components/ui/crumpled-paper-reveal.tsx`: updated `throwSlide` timing & bottom-left bin target (`-W/2 + 80`, `-H/2 + 78`), and added `recoverSlide`.
  - `frontend/src/components/ui/horizontal-feature-reveal.tsx`: wired forward `throwSlide` vs backward `recoverSlide`, tracked `thrownIndices`, and rendered the bottom-left translucent dustbin UI.
  - Synced both files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Make the crumpling clearly visible, anchor thrown balls into a translucent bottom-left dustbin, and uncrumple recovered sheets when scrolling back up.

## 1:1 Live DOM-Matched Paper Texture & Seamless Recover Swap
- **What we did**: Eliminated the layout/frame shift between the Three.js crumpled paper mesh and the live DOM slide by dynamically matching `PlaneGeometry` aspect to the live viewport (`W / H`) and painting each `CanvasTexture` from the exact live DOM bounding boxes & computed styles (`paintSlideFromDOM`), including the `TRAIN IN STUDIO` CTA button and unlit-to-lit `SHEET_FRAG` blending.
- **What we changed**:
  - `frontend/src/components/ui/crumpled-paper-reveal.tsx`: added `paintSlideFromDOM`, dynamic viewport `aspect` geometry, `mix(tex, lit, ...)` fragment lighting so `uT = 1` matches the DOM 1:1, and one-frame deferred deactivation after `recoverSlide` completes.
  - `frontend/src/components/ui/horizontal-feature-reveal.tsx`: passed live `.industry-card` DOM elements to `createPaperBallThrowEngine` / `resize`, removed `transition-opacity duration-200`, and added selector hooks `.hfr-badge`, `.hfr-subtitle`, `.hfr-cta`.
  - Synced both files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Ensure the recovered, flattened paper sheet matches the live slide pixel-for-pixel with zero frame jump.

## Strict One-Slide-At-A-Time Crumple & Immediate In-Place Creasing
- **What we did**:
  1. Kept the sheet full-screen (`e >= 0.80`) with zero premature Z-lift (`arcZ = -th * 240`) and shifted `relax` to `smoothstep(0.72, 1.0, uT)` so sharp 3D creases ripple across the paper immediately instead of floating like a flat card.
  2. Enforced strict one-slide-at-a-time forward/backward stepping (`isAnimatingRef` lock + `prevIdx ± 1` clamping + `1.05 * innerHeight` scroll runway per chapter) so a fast scroll never crumples multiple slides at once.
- **What we changed**:
  - `frontend/src/components/ui/crumpled-paper-reveal.tsx`: adjusted `SHEET_VERT` `relax`, `renderFrame` `grow`/`arcZ`, and `throwSlide` `onComplete` callback.
  - `frontend/src/components/ui/horizontal-feature-reveal.tsx`: added `isAnimatingRef` lock and `±1` clamping in `ScrollTrigger.onUpdate`.
  - Synced both files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Prevent multiple slides from crumpling on a single wheel flick and make the paper visibly crease in-place from the very start of the transition.

## Realistic Translucent Wire-Mesh Wastebasket & Asymmetric Paper Wads
- **What we did**: Replaced the boxy CSS bin and uniform circular balls with an SVG translucent wire-mesh office wastebasket (3D elliptical rim, interior depth, diamond mesh lattice, vertical structural ribs, floor contact shadow) and irregularly faceted, asymmetrically piled crumpled paper wads (`WAD_POSITIONS`) with internal crease lines.
- **What we changed**:
  - `frontend/src/components/ui/horizontal-feature-reveal.tsx`: added `WAD_POSITIONS` and the realistic wire-mesh SVG wastebasket in the bottom-left corner.
  - Synced to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Give the bottom-left dustbin a realistic physical silhouette and natural, non-symmetrical crumpled paper pileup.

## Continuous Scroll-Scrubbed Paper Crumple & Hidden Right Scrollbar
- **What we did**:
  1. Hid the right-side browser scrollbar globally (`scrollbar-width: none`, `-ms-overflow-style: none`, `::-webkit-scrollbar { display: none }`) while preserving smooth scrolling.
  2. Replaced the discrete step-triggered `gsap.timeline` crumple with continuous 60fps scroll-scrubbed `setProgress(floatIndex)` interpolation (`localP: 0 → 1`) so even a tiny scroll immediately begins creasing and crumpling the outgoing slide frame-by-frame in sync with scroll, and scrolling backward uncrumples/flattens it frame-by-frame in exact reverse.
- **What we changed**:
  - `frontend/src/index.css`: hid browser scrollbars on `html` and `body`.
  - `frontend/src/components/ui/crumpled-paper-reveal.tsx`: replaced `throwSlide`/`recoverSlide` with continuous lerped `setProgress(floatIndex)` in `renderFrame`, and removed unused `gsap` import.
  - `frontend/src/components/ui/horizontal-feature-reveal.tsx`: wired `ScrollTrigger` `scrub: 0.35` `onUpdate` to `setProgress` and synced `activeIndex`/`thrownIndices`.
  - Synced all 3 files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Eliminate the delay/snap-jump feel so the paper responds immediately to any slight scroll and remove the right-side scrollbar.

## Mini Basketball Hoop Above Wastebasket & Shot-Specific Trajectories
- **What we did**:
  1. Added a mini translucent architectural basketball hoop (backboard, shooter's square, terracotta rim, and animated swish net) directly above the bottom-left wire-mesh wastebasket.
  2. Calibrated the Three.js paper-ball landing coordinates directly from live DOM bounding boxes (`hoopRef.getBoundingClientRect()` and `binRef.getBoundingClientRect()`) so every crumpled paper ball passes straight through the hoop rim and drops into the center of the wastebasket.
  3. Implemented distinct per-slide basketball shot trajectories (`shotType = idx % 6`: clean rainbow swish, backboard bank shot, rim-rattle, high fadeaway, double-rim bounce, and sweeping sky-hook).
- **What we changed**:
  - `frontend/src/components/ui/crumpled-paper-reveal.tsx`: added `updateTargets()` DOM calibration and 6 per-slide basketball trajectories through the hoop into the bin.
  - `frontend/src/components/ui/horizontal-feature-reveal.tsx`: added the SVG mini basketball hoop (`hoopRef`) with `hoopSwish` net animation above `binRef`.
  - Synced both files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Align the crumpled paper toss 1:1 with the hoop and wastebasket while giving each chapter a distinct basketball shot reaction.

## Architectural Tempered-Glass Backboard Hoop & Proportional Ball Fit
- **What we did**: Upgraded the bottom-left basketball hoop to an architectural sharp-cornered tempered-glass backboard (`w-40 md:w-48`, steel corner bolts, shooter's box, heavy steel rim bracket, front/back 3D forged rim arcs, and braided diamond net) with the wastebasket enlarged to `w-24 md:w-28` below, and calibrated `hoopBallScale` (`~54px`) so the crumpled paper ball fits cleanly through the `~100px` rim.
- **What we changed**:
  - `frontend/src/components/ui/horizontal-feature-reveal.tsx`: replaced the small hoop SVG with the larger architectural tempered-glass backboard + rim + braided net and enlarged `binRef`.
  - `frontend/src/components/ui/crumpled-paper-reveal.tsx`: updated `hoopX`/`hoopY` rim center calibration and `hoopBallScale`.
  - Synced both files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Give the hoop realistic physical construction and proper size clearance for the crumpled paper ball.

## Compact Architectural Hoop & Proportional Small Paper Ball (`~32px`)
- **What we did**: Scaled the architectural glass backboard hoop down to a sleek `h-20 w-28 md:h-24 md:w-32` (`~68px` rim) above the `h-24 w-20 md:h-28 md:w-24` (`96px`) wire-mesh wastebasket, and sized the crumpled paper ball down to `~76–110px` at initial crumple and `~32px` at the hoop/bin so it clears the rim and wastebasket naturally.
- **What we changed**:
  - `frontend/src/components/ui/horizontal-feature-reveal.tsx`: refined SVG sizes for the backboard hoop (`h-20 w-28 md:h-24 md:w-32`) and wastebasket (`h-24 w-20 md:h-28 md:w-24`).
  - `frontend/src/components/ui/crumpled-paper-reveal.tsx`: tuned `ballPx` (`76–110px`) and `hoopBallScale` (`~32px`).
  - Synced both files to `E:\Backend projects\GYM\frontend` and rebuilt both `dist/` folders.
- **Why**: Keep the corner hoop and wastebasket compact while making the paper ball small enough to pass cleanly through the rim.

## Codebase Cleanup (Unused Files, Fonts & Media)
- **What we did**: Audited all source files, public assets, and font definitions across `frontend/` and `E:\Backend projects\GYM\frontend`, and removed unused template/experimental leftovers while keeping parked Dark Mode components intact.
- **What we removed / changed**:
  - Removed unused source/template files: `src/App.css`, `src/assets/` (`hero.png`, `react.svg`, `vite.svg`), `src/components/CustomCursor.tsx`, `src/components/ui/paper-crumple-data.ts`, `src/components/ui/paperCrumpleBakedData.ts`.
  - Removed unused public/media/font files: `public/icons.svg`, `public/media/crumpled-paper.webp`, `public/fonts/BlackOpsOne-400-*.woff2`, `public/fonts/Iceland-400-1.woff2`.
  - Removed unused `Black Ops One` and `Iceland` `@font-face` blocks from `frontend/src/fonts.css`.
  - Synced cleaned files to `E:\Backend projects\GYM\frontend` and verified `npm run lint`, `npx tsc --noEmit`, and `npm run build` in both directories.
- **Why**: Keep the repository lean and free of dead experimental files without altering active features or parked Dark Mode code.
