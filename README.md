# HandCricket Arena

> **Every Number Has a Story. Every Match Is a Battle.**

A production-quality, full-stack online hand-cricket gaming platform built with **React 18 + Vite + Tailwind CSS + Framer Motion + Lottie**, **Java 21 + Spring Boot 3.3 + Spring Security (JWT) + Spring WebSocket/STOMP**, **PostgreSQL + Flyway**, and **real peer-to-peer WebRTC voice chat**.

## Key Features

- **Adaptive Probabilistic AI (5 Tiers):** Persistent cross-match player learning profiles (`player_ai_profiles`, `ai_training_history`) powered by Laplace-smoothed frequency analysis, exponential recency decay, first-order Markov transitions, and match-phase context (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`, `EXPERT`, `LEGENDARY`).
- **Match Formats:** Overs-based (`1, 3, 5, 10, 20, 50`, custom) and Wickets-based (`1, 3, 5, 10`, custom); **Single Innings** and **Two Innings** chase modes. All authoritative scoring and overs notation (`0.1`..`1.0`) run strictly on the Java backend.
- **Friends Arena (Real-Time Multiplayer):** Search users, send/accept/reject friend requests, remove friends, view online status, create private rooms (`HCA-XXXXX`), invite friends directly from the waiting lobby, toggle Ready status, and play fair simultaneous secret submissions over STOMP WebSocket.
- **Live Text Chat:** Sanitized, rate-limited (5 msgs / 5s) STOMP room chat with room-membership enforcement and automatic Arena Umpire system messages (joins, wickets, boundaries, innings transitions, results).
- **Real WebRTC Voice Chat:** Peer-to-peer audio via `RTCPeerConnection` and browser `getUserMedia`. Spring WebSocket/STOMP carries signaling only (`join`, `leave`, `offer`, `answer`, `ice-candidate`, `mute-state`). Never stores audio or routes audio through REST.
- **Analytics, Insights & Achievements:** CRICKAID-inspired dashboard with Phase-Wise Run Rate bars (`Powerplay`/`Middle`/`Death`), Last-10 Form pills, AI Risk Heatmap (1–10), Cricket Intelligence coaching tips, 6 categorized leaderboards (`WINS`, `WIN_RATE`, `RUNS`, `WICKETS`, `STREAK`, `MATCHES`), filtered paginated history, and 9 Flyway-seeded achievements.
- **Premium Design System:** Glassmorphic panels, tactile neumorphic controls, organic liquid/blob backgrounds, Dark Stadium & Light Arena themes, local Lottie cricket animations with SVG fallbacks, reduced-motion support, and multi-device responsiveness.
- **Unmistakable Exit Game Alert:** Intercepts Exit Match button, Navbar links, browser back navigation, and tab reloads during active matches with a forfeit warning modal.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite 5, React Router 6, Tailwind CSS, Framer Motion, Lottie React, Lucide Icons, `@stomp/stompjs`, WebRTC |
| Backend | Java 21, Spring Boot 3.3.4, Spring Web, Spring Security (JWT + BCrypt), Spring Data JPA / Hibernate, Spring WebSocket + STOMP, Flyway |
| Database | PostgreSQL 16 (prod/Docker) & H2 PostgreSQL-mode (zero-setup local dev & tests) |
| Testing | JUnit 5, Spring Boot MockMvc, Vitest, React Testing Library, jsdom |

---

## How to Run Locally

### Prerequisites
- **Java 21+** and **Maven 3.9+** (`java -version`, `mvn -version`)
- **Node.js 20+** and **npm 10+** (`node -v`, `npm -v`)
- *Optional:* **PostgreSQL 16** (if running Option B) or **Docker Desktop** (if running Option C)

### Option A — Quickest Local Dev (Zero DB Setup, H2 PostgreSQL-Mode + Flyway)

No database installation is needed. The default `application.yml` starts an in-memory H2 database in PostgreSQL compatibility mode, runs Flyway migrations (`V1__initial_schema.sql`, `V2__seed_achievements.sql`), and validates all Hibernate entities.

**Terminal 1 — Backend:**
```bash
cd backend
mvn spring-boot:run
```
- API & WebSocket run at `http://localhost:9090` (`ws://localhost:9090/ws`)
- Health check: `http://localhost:9090/actuator/health`
- H2 console (dev only): `http://localhost:9090/h2-console`
  - JDBC URL: `jdbc:h2:mem:handcricket;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1`
  - Username: `sa` | Password: *(leave empty)*

**Terminal 2 — Frontend:**
```bash
cd frontend
npm install
npm run dev
```
- Open **`http://localhost:4000`** in your browser.
- Vite (`frontend/vite.config.js`) automatically proxies `/api` and `/ws` to `http://localhost:9090`.

> Note: With H2 in-memory mode, data resets whenever the backend restarts. Use Option B or Option C for persistent storage.

---

### Option B — Local Dev with PostgreSQL 16

1. **Create the database and user in PostgreSQL:**
   ```sql
   CREATE DATABASE handcricket_db;
   CREATE USER handcricket_user WITH PASSWORD 'your_strong_password';
   GRANT ALL PRIVILEGES ON DATABASE handcricket_db TO handcricket_user;
   ```

2. **Start the backend with the `prod` profile:**

   **Windows PowerShell:**
   ```powershell
   cd backend
   $env:SPRING_PROFILES_ACTIVE="prod"
   $env:SPRING_DATASOURCE_URL="jdbc:postgresql://localhost:5432/handcricket_db"
   $env:SPRING_DATASOURCE_USERNAME="handcricket_user"
   $env:SPRING_DATASOURCE_PASSWORD="your_strong_password"
   $env:JWT_SECRET="replace-with-a-64-char-random-hex-secret"
   mvn spring-boot:run
   ```

   **macOS / Linux (Bash):**
   ```bash
   cd backend
   SPRING_PROFILES_ACTIVE=prod \
   SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/handcricket_db \
   SPRING_DATASOURCE_USERNAME=handcricket_user \
   SPRING_DATASOURCE_PASSWORD=your_strong_password \
   JWT_SECRET=replace-with-a-64-char-random-hex-secret \
   mvn spring-boot:run
   ```

   Flyway automatically creates all tables and seeds the 9 achievements on startup.

3. **Start the frontend** (in a second terminal):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open **`http://localhost:4000`**.

---

### Option C — Full Stack with Docker Compose (PostgreSQL 16 + Backend + Nginx Frontend)

1. **Copy the environment template and update secrets:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` to set a strong `POSTGRES_PASSWORD`, a random `JWT_SECRET`, and (optionally) your `WEBRTC_TURN_*` values.

2. **Build and start all containers:**
   ```bash
   docker compose up --build
   ```
   - Frontend (Nginx): **`http://localhost`** (proxies `/api/` and `/ws/` to `backend:8080`)
   - Backend API: `http://localhost:8080`
   - PostgreSQL 16: `localhost:5432` (persisted in Docker volume `pgdata`)

3. **Stop containers:**
   ```bash
   docker compose down
   ```
   *(Add `-v` only if you want to wipe the PostgreSQL data volume.)*

---

## Step-by-Step Production Deployment

Recommended production topology: **Managed PostgreSQL** + **Render (Backend Docker)** + **Vercel (Frontend Vite)**.

> **Important:** Never commit real passwords, JWT secrets, OAuth client secrets, email API keys, or TURN credentials to GitHub or put them in `VITE_*` frontend variables.

### Google OAuth 2.0 / OpenID Connect Setup
1. Open [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services → Credentials → Create OAuth Client ID (Web application)**.
2. Request **only** identity scopes: `openid`, `email`, `profile` (never Gmail mailbox access).
3. Add Authorized Redirect URI:
   - Local: `http://localhost:9090/login/oauth2/code/google`
   - Production: `https://<your-backend>.onrender.com/login/oauth2/code/google`
4. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the backend environment.

### Transactional Email Setup (Resend / SendGrid / SMTP)
Set `EMAIL_PROVIDER` to `auto` (default), `resend`, `sendgrid`, `smtp`, or `none`. With `auto`, the backend automatically picks the configured provider from `RESEND_API_KEY`, `SENDGRID_API_KEY`, or `SMTP_HOST`:
- **Resend:** `EMAIL_PROVIDER=resend` (or `auto`), `RESEND_API_KEY=...`, `EMAIL_FROM=HandCricket Arena <onboarding@resend.dev>` (or your verified domain sender).
  - **Important Resend restriction:** `onboarding@resend.dev` can **only** deliver to the email address that owns your Resend account. Sending to any other user returns HTTP `403` until you verify a custom domain in Resend (or switch to Gmail SMTP).
- **SendGrid:** `EMAIL_PROVIDER=sendgrid`, `SENDGRID_API_KEY=...`, `EMAIL_FROM=noreply@yourdomain.com`
- **Gmail / SMTP (sends to any recipient without a custom domain):** `EMAIL_PROVIDER=smtp`, `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USERNAME=your@gmail.com`, `SMTP_PASSWORD=<16-char Google App Password>`, `EMAIL_FROM=your@gmail.com`
- Configure **SPF**, **DKIM**, and **DMARC** DNS records on your sending domain before production launch.
- Authenticated users can inspect delivery diagnostics (`provider`, `from`, and last 10 `SENT`/`FAILED` events) at `GET /api/auth/email-status`.

*Tip for quick local dev without email delivery:* set `REQUIRE_EMAIL_VERIFICATION=false` when running `mvn spring-boot:run`.

### Design Identity
**Orange (`#FF7A1A`, `#F05A00`, `#FF9D42`)**, **Clean White (`#FFFFFF`, `#F6F8FA`)**, **Electric Cyan (`#00CFEA`, `#00AFC8`)**, and **Dark Navy (`#101820`)** with Dark & Light themes, Glassmorphism, Neumorphism, Liquid/Blob backgrounds, and local Cricket Lottie animations.

### Step 1 — Provision Managed PostgreSQL

Create a PostgreSQL 16 instance on **Neon**, **Supabase**, or **Render PostgreSQL**. Collect:
- Host, port (`5432`), database name, username, and password.
- Format the **JDBC URL** as:
  ```text
  jdbc:postgresql://<host>:5432/<database>?sslmode=require
  ```
- You do **not** need to run SQL scripts manually — Flyway executes `V1__initial_schema.sql` and `V2__seed_achievements.sql` automatically when the backend boots.

### Step 2 — Deploy Backend to Render (Docker)

`backend/Dockerfile` is a multi-stage Java 21 / Maven build that produces and runs the Spring Boot JAR on `$PORT` (default `8080`) with persistent WebSocket support.

1. Push your repository to GitHub.
2. In Render, click **New → Web Service** and connect your repository.
3. Configure the service:
   - **Root Directory:** `backend`
   - **Runtime / Environment:** `Docker` *(auto-detects `backend/Dockerfile`)*
   - **Health Check Path:** `/actuator/health`
4. Generate a strong `JWT_SECRET` (at least 32 bytes / 64 hex chars):
   ```bash
   # OpenSSL
   openssl rand -hex 32

   # Or PowerShell
   -join ((1..32) | ForEach-Object { '{0:x2}' -f (Get-Random -Maximum 256) })
   ```
5. Add these **Environment Variables** in Render (see `.env.example`):

   | Variable | Value | Required |
   |---|---|---|
   | `SPRING_PROFILES_ACTIVE` | `prod` | Yes |
   | `SPRING_DATASOURCE_URL` | `jdbc:postgresql://<host>:5432/<db>?sslmode=require` | Yes |
   | `SPRING_DATASOURCE_USERNAME` | `<db-username>` | Yes |
   | `SPRING_DATASOURCE_PASSWORD` | `<db-password>` | Yes |
   | `JWT_SECRET` | `<64-char-random-hex-secret>` | Yes |
   | `CORS_ALLOWED_ORIGINS` | `https://your-app.vercel.app` *(add exact Vercel URL after Step 3)* | Yes |
   | `JWT_EXPIRATION_MS` | `86400000` *(24h)* | No |
   | `JWT_REFRESH_EXPIRATION_MS` | `604800000` *(7d)* | No |
   | `WEBRTC_STUN_URLS` | `stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302` | No |
   | `WEBRTC_TURN_URLS` | `turn:<turn-host>:3478,turns:<turn-host>:5349` | Recommended |
   | `WEBRTC_TURN_USERNAME` | `<turn-username>` | Recommended |
   | `WEBRTC_TURN_CREDENTIAL` | `<turn-credential>` | Recommended |

   *Render injects `PORT` automatically; `application.yml` already binds `server.port: ${PORT:9090}`.*

6. Deploy and verify:
   - `GET https://<your-backend>.onrender.com/actuator/health` → `{"status":"UP"}`
   - `GET https://<your-backend>.onrender.com/api/ai/difficulty` → JSON list of 5 AI tiers

### Step 3 — Deploy Frontend to Vercel

`frontend/vercel.json` is already configured with SPA fallback rewrites so React Router routes (`/dashboard`, `/room/HCA-XXXXX`, `/match/:id`) work on refresh.

1. In Vercel, click **Add New → Project** and import your GitHub repository.
2. Configure build settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add these **Environment Variables** in Vercel:

   | Variable | Value |
   |---|---|
   | `VITE_API_URL` | `https://<your-backend>.onrender.com/api` |
   | `VITE_WS_URL` | `wss://<your-backend>.onrender.com/ws` |

4. Deploy Vercel and copy your production URL (e.g., `https://handcricket-arena.vercel.app`).
5. **Update CORS on Render:** Set `CORS_ALLOWED_ORIGINS` to include your exact Vercel URL (comma-separated if using multiple origins, no trailing slash) and redeploy the backend.

### Step 4 — Configure TURN Server for Production Voice Chat

Browsers **require HTTPS** for microphone access (`navigator.mediaDevices.getUserMedia`), which Vercel provides automatically.

STUN alone does not traverse symmetric NATs or strict corporate/mobile firewalls. For reliable cross-network voice chat, configure a managed TURN provider (e.g., **Metered**, **Twilio Network Traversal Service**, or **Cloudflare Calls**) or self-hosted **coturn** using **backend environment variables only**:

```env
WEBRTC_STUN_URLS=stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302
WEBRTC_TURN_URLS=turn:your-turn-host.example.com:3478,turns:your-turn-host.example.com:5349
WEBRTC_TURN_USERNAME=your_turn_username
WEBRTC_TURN_CREDENTIAL=your_turn_credential
```

The frontend fetches ICE configuration dynamically from `GET /api/voice/ice-servers`.

---

## Troubleshooting & Deployment Checklist

- **CORS error on API or WebSocket:** Make sure `CORS_ALLOWED_ORIGINS` on the backend contains your exact frontend origin (e.g., `https://your-app.vercel.app`) with no trailing slash.
- **WebSocket fails to connect in production:** Verify `VITE_WS_URL` uses `wss://` (not `ws://`) when the frontend is served over `https://`. If `VITE_WS_URL` is omitted, `frontend/src/services/websocket.js` automatically derives `wss://.../ws` from `VITE_API_URL`.
- **Slow first request on Render free tier:** Free instances sleep after inactivity. The first request wakes the container (~30–60s); subsequent requests and WebSocket messages run normally.
- **Voice chat mic permission denied:** Microphone access only works on `https://` origins or `http://localhost`. If denied, check browser site permissions and test via **Settings → Test Mic**.
- **Port already in use locally:** Change backend port via `PORT` env var (default `9090`), and update the proxy target in `frontend/vite.config.js` if needed.
- **Final production checklist:**
  - [ ] `GET /actuator/health` returns `UP`
  - [ ] `SPRING_PROFILES_ACTIVE=prod` and `h2-console` is disabled
  - [ ] Strong unique `JWT_SECRET` set
  - [ ] Exact Vercel domain added to `CORS_ALLOWED_ORIGINS`
  - [ ] `VITE_API_URL` (`https://.../api`) and `VITE_WS_URL` (`wss://.../ws`) set in Vercel
  - [ ] Register, login, play AI match, check `/ai-insights`, create & join private room, test chat & WebRTC voice across two devices/networks

---

## Automated Tests

```bash
# Backend (JUnit 5 + Spring Boot Integration + Adaptive AI Validation)
cd backend
mvn test

# Frontend (Vitest + React Testing Library)
cd frontend
npm test
npm run build
```

## Architecture Overview

```text
backend/src/main/java/com/handcricket/arena/
  ai/          AIDifficulty, AIContext, AIPredictionStrategy, Frequency/Adaptive/ContextAware strategies, AIProfileService
  config/      SecurityConfig, WebSocketConfig (JWT + room-membership SUBSCRIBE guards)
  controller/  Auth, User, Friend, Room, Match, AI, Statistics, Voice, Player
  entity/      User, Match, MatchPlayer, Innings, Delivery, PlayerStatistics, FriendRequest, Friendship, MatchInvitation, ChatMessage, PlayerAIProfile, AITrainingHistory, Achievement, UserAchievement
  game/        GameEngine (1 & 2 innings), MatchRuleConfig, CricketNotationHelper
  service/     Auth, Match, MultiplayerGameManager, Friend, Chat, Achievement, OnlinePresence, Player
  websocket/   MatchWebSocketController, ChatAndVoiceWebSocketController

frontend/src/
  assets/lottie/  Optimized local cricket Lottie JSON animations
  components/     CricketPitchArena, Keypad, Scoreboard, LiveChatPanel, VoiceChatPanel, ExitMatchModal, Navbar, CricketLottie, CricketLoader, LiquidBlobs
  context/        AuthContext, ThemeContext, MatchGuardContext
  hooks/          useVoiceChat (WebRTC peer connection + speaking level analyser)
  pages/          Landing, Login, Register, Dashboard, AIArena, AIInsights, FriendsArena, JoinRoom, MatchSetup, WaitingRoom, LiveMatch, MatchResult, MatchHistory, Leaderboard, Profile, Settings, Rules
  services/       api.js, websocket.js, guestStorage.js
```
