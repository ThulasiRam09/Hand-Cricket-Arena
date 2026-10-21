# HandCricket Arena — API & WebSocket Documentation

## 1. Base URLs
- Local REST: `http://localhost:8080/api`
- Local STOMP WebSocket: `ws://localhost:8080/ws` (with SockJS fallback at `http://localhost:8080/ws`)

---

## 2. Authentication Endpoints (`/api/auth`)

### Register
`POST /api/auth/register`
```json
{
  "username": "sachin_champ",
  "email": "player@arena.com",
  "password": "Password123!"
}
```
**Response (201 Created):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "tokenType": "Bearer",
  "userId": 1,
  "username": "sachin_champ",
  "email": "player@arena.com",
  "role": "ROLE_USER"
}
```

### Login
`POST /api/auth/login`
```json
{
  "usernameOrEmail": "sachin_champ",
  "password": "Password123!"
}
```

### Current User Profile
`GET /api/auth/me`  
*Header: `Authorization: Bearer <token>`*

---

## 3. Match Endpoints (`/api/matches`)

### Get Formats
`GET /api/matches/formats`
```json
{
  "oversOptions": [1, 3, 5, 10, 20, 50],
  "wicketsOptions": [1, 3, 5, 10],
  "modes": ["COMPUTER", "MULTIPLAYER"],
  "defaultOvers": 5,
  "defaultWickets": 10
}
```

### Create Match
`POST /api/matches`
```json
{
  "matchMode": "COMPUTER",
  "formatType": "OVERS",
  "oversLimit": 5,
  "wicketsLimit": 10,
  "userBatsFirst": true,
  "computerStrategy": "RANDOM"
}
```

### Join Match (Friend Room)
`POST /api/matches/join`
```json
{
  "roomCode": "7X9K2P"
}
```

### Start Multiplayer Match
`POST /api/matches/{id}/start?hostBatsFirst=true`

### Submit Delivery Move (Computer Mode / REST Fallback)
`POST /api/matches/{id}/move`
```json
{
  "number": 6,
  "clientDeliveryIndex": 1
}
```
**Response (200 OK):**
```json
{
  "matchId": 1,
  "currentInnings": 1,
  "deliveryNumber": 1,
  "batterNumber": 6,
  "opponentNumber": 4,
  "runsScored": 6,
  "isWicket": false,
  "commentary": "SIX! Straight into the floodlights! Huge maximum!",
  "oversNotation": "0.1",
  "totalRuns": 6,
  "wicketsLost": 0,
  "inningsCompleted": false,
  "matchCompleted": false,
  "matchState": { ... }
}
```

### Match Full Scorecard
`GET /api/matches/{id}/scorecard`

### Match History
`GET /api/matches/history?page=0&size=10`

---

## 4. Leaderboard & Statistics (`/api/leaderboard`, `/api/players`)

### Global Leaderboard
`GET /api/leaderboard?page=0&size=20`

### Player Career Stats
`GET /api/players/me/statistics`

---

## 5. WebSocket STOMP Architecture

### Connection Setup
- STOMP URL: `/ws`
- Subscribed Topic: `/topic/match/{roomCode}`

### Client Publishing Destinations:
- Send Move: `/app/match/{roomCode}/move`
  ```json
  {
    "number": 4,
    "clientDeliveryIndex": 3
  }
  ```
- Start Match: `/app/match/{roomCode}/start`

### Server Event Types Broadcasted to Room:
1. `ROOM_UPDATE`: Player joined or changed settings.
2. `MOVE_LOCKED`: Player has locked in their number (opponent number remains hidden).
3. `DELIVERY_RESOLVED`: Both players submitted; ball resolved atomically, score updated.
4. `INNINGS_TRANSITION`: Innings 1 finished, target announced, roles reversed.
5. `MATCH_COMPLETED`: Winner announced, final scorecard persisted.
