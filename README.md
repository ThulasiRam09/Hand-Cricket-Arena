# 🏏 HandCricket Arena

> **A production-ready, full-stack, real-time multiplayer cricket web platform inspired by the traditional Indian hand cricket game.**

Built with **Java 21**, **Spring Boot 3**, **Spring Security (JWT)**, **Spring WebSocket (STOMP)**, **Spring Data JPA**, **PostgreSQL**, and **React (Vite + Tailwind CSS)**.

---

## 🌟 Key Highlights

- 🤖 **Computer Mode**: Play against an AI opponent powered by pluggable `OpponentStrategy` engines.
- 👥 **Real-time Friend Battles**: Private rooms with 6-character codes, synchronized simultaneous number selection over STOMP WebSockets, delivery resolution, and automatic reconnection.
- ⏱️ **Overs-Based Mode**: 1 Over (Super Over), 3 Overs, 5 Overs, 20 Overs (T20), 50 Overs (ODI), and custom overs. Official cricket notation (`0.1`, `0.5`, `1.0`).
- 🎯 **Wickets-Based Mode**: 1 Wicket (Sudden Death), 3, 5, or 10 Wickets with unlimited deliveries.
- 🏆 **Two-Innings Match & Chase Engine**: Server-authoritative scoring, coin toss simulation, target computation (`Innings 1 + 1`), immediate finish upon reaching target, tie handling, and run rate calculations (CRR & RRR).
- 📊 **Career Statistics & Leaderboards**: Matches played, wins, win rates, highest score, total runs, and match history with complete ball-by-ball scorecards.
- 🔊 **Web Audio Cricket Synthesizer**: Zero external audio downloads; authentic bat hits, dismissals, cheers, and keypad clicks synthesized via Web Audio API with one-click mute controls.
- 🏟️ **Stadium Visuals**: Modern dark stadium floodlight theme, glassmorphic scoreboard cards, and tactile keypad with keyboard shortcuts (`1-9` and `0` for 10).

---

## 🏗️ Project Architecture

```
handcricket-arena/
├── backend/                  # Java 21 & Spring Boot 3 Application
│   ├── src/main/java/com/handcricket/arena/
│   │   ├── config/           # Security, WebSocket STOMP, CORS
│   │   ├── controller/       # Auth, Match, Player REST controllers
│   │   ├── dto/              # Strongly typed request/response records
│   │   ├── entity/           # JPA Entities (User, Match, Innings, Delivery, Stats)
│   │   ├── game/             # Server-authoritative cricket rules engine
│   │   │   └── strategy/     # Random & Deterministic AI strategies
│   │   ├── mapper/           # Entity to DTO mappers
│   │   ├── repository/       # Spring Data JPA repositories
│   │   ├── security/         # JWT Provider, Auth Filter, UserPrincipal
│   │   ├── service/          # Match, Auth, Player & Multiplayer Room Managers
│   │   └── websocket/        # STOMP message mappings and event payloads
│   ├── src/test/java/        # JUnit 5 & MockMvc Test Suite (16+ automated tests)
│   ├── pom.xml               # Maven configuration
│   └── Dockerfile            # Multi-stage production container build
│
├── frontend/                 # React 18 & Vite SPA
│   ├── src/
│   │   ├── components/       # Scoreboard, Keypad, BallTimeline, Commentary, Toss
│   │   ├── context/          # AuthContext (JWT & Guest support)
│   │   ├── pages/            # 12 platform views (Live match, Waiting room, Leaderboard, etc.)
│   │   ├── services/         # REST API & WebSocket STOMP client
│   │   └── utils/            # Web Audio API Sound Synthesizer
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── Dockerfile
│
├── database/
│   └── schema.sql            # PostgreSQL relational schema & indexes
├── docs/
│   ├── API.md                # REST & WebSocket STOMP specification
│   ├── DATABASE.md           # Database tables and relationship design
│   └── DEPLOYMENT.md         # Render & Vercel deployment guide
├── docker-compose.yml        # One-command full stack development environment
├── .env.example              # Environment variables template
└── README.md
```

---

## 🚀 Quickstart

### Prerequisites
- **Java 21**
- **Maven 3.9+**
- **Node.js 18+ & npm**
- *(Optional)* **Docker & Docker Compose**

---

### Method A: Local Development (Standalone)

#### 1. Start the Backend
The backend runs out-of-the-box using an in-memory PostgreSQL-compatible database (H2) or connected to local PostgreSQL.
```bash
cd backend
mvn clean spring-boot:run
```
*Backend starts on `http://localhost:8080`.*  
*H2 Web Console available at `http://localhost:8080/h2-console`.*

#### 2. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```
*Frontend opens at `http://localhost:5173` with automatic API and WebSocket proxying.*

---

### Method B: Docker Compose (Full Stack with PostgreSQL)

```bash
docker-compose up --build
```
- **Frontend**: `http://localhost:80`
- **Backend**: `http://localhost:8080`
- **PostgreSQL**: `localhost:5432`

---

## 🧪 Running Tests

Run the backend automated test suite:
```bash
cd backend
mvn test
```
**Test Suite Coverage:**
- GameEngine scoring with different numbers.
- Dismissals on matching numbers.
- Input range validation (1–10).
- Overs completion and balls faced calculation.
- Wicket limit completion.
- Successful second innings chase (immediate victory).
- Defeat during chase.
- Tied match resolution.
- Cricket notation (`0.1`, `0.5`, `1.0`, etc.).
- Deterministic computer strategy.
- REST authentication and JWT token verification.
- Match creation, room joining, and scorecard generation.
- Security rejection of unauthorized endpoints.

---

## ☁️ Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for full instructions:
- **Backend & Database**: Render (Web Service + Managed PostgreSQL)
- **Frontend**: Vercel Static Hosting
- **Multiplayer STOMP**: Works seamlessly across deployed instances.
