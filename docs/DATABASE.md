# HandCricket Arena — Database Architecture & Schema

## Entity Relationship Overview

```
 [User] 1 ──── 1 [PlayerStatistics]
   │
   ├─────── 1..* [MatchPlayer] ─── 1..* [Innings (batting/bowling)]
   │                                           │
   └─────── 1..* [Match] 1 ──────── 1..* [Innings]
                                            │
                                            └────── 1..* [Delivery]
```

---

## Tables Specification

### 1. `users`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | BIGSERIAL | PK | Unique user ID |
| `username` | VARCHAR(50) | NOT NULL, UNIQUE | Player username |
| `email` | VARCHAR(100) | NOT NULL, UNIQUE | Player email |
| `password_hash` | VARCHAR(255) | NOT NULL | BCrypt hash |
| `role` | VARCHAR(20) | NOT NULL | ROLE_USER / ROLE_ADMIN |
| `created_at` | TIMESTAMPTZ | NOT NULL | Registration timestamp |

### 2. `matches`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | BIGSERIAL | PK | Match ID |
| `room_code` | VARCHAR(16) | UNIQUE | 6-char room code for multiplayer |
| `match_mode` | VARCHAR(20) | NOT NULL | COMPUTER / MULTIPLAYER |
| `format_type` | VARCHAR(20) | NOT NULL | OVERS / WICKETS |
| `overs_limit` | INT | NULLABLE | Total overs (e.g. 1, 3, 5, 20, 50) |
| `wickets_limit` | INT | NULLABLE | Total wickets (e.g. 1, 3, 5, 10) |
| `status` | VARCHAR(30) | NOT NULL | WAITING_FOR_PLAYERS, READY, IN_PROGRESS, COMPLETED |
| `current_innings` | INT | DEFAULT 1 | Current active innings (1 or 2) |
| `winner_id` | BIGINT | FK -> users(id) | Winner reference |
| `result_summary` | VARCHAR(255)| NULLABLE | "Team A won by 4 runs!" |
| `created_at` | TIMESTAMPTZ | NOT NULL | Creation timestamp |
| `completed_at` | TIMESTAMPTZ | NULLABLE | Completion timestamp |

### 3. `match_players`
Tracks player stats in an individual match:
- `match_id` (FK -> matches)
- `user_id` (FK -> users, nullable for AI)
- `player_name`
- `is_computer` (BOOLEAN)
- `batting_order` (1 or 2)
- `final_score`
- `wickets_lost`
- `balls_faced`
- `result` (WON / LOST / TIED)

### 4. `innings`
Stores each of the two innings in a match:
- `match_id` (FK -> matches)
- `innings_number` (1 or 2)
- `batting_player_id` (FK -> match_players)
- `bowling_player_id` (FK -> match_players)
- `total_runs`
- `wickets_lost`
- `balls_faced`
- `target_runs` (Innings 2 target = Innings 1 total + 1)
- `status` (NOT_STARTED, IN_PROGRESS, COMPLETED)
- `completion_reason` (ALL_OUT, OVERS_EXHAUSTED, TARGET_CHASED)

### 5. `deliveries`
Ball-by-ball immutable delivery log:
- `innings_id` (FK -> innings)
- `delivery_number` (1, 2, 3...)
- `batter_number` (1 to 10)
- `opponent_number` (1 to 10)
- `runs_scored`
- `is_wicket` (BOOLEAN)
- `commentary` (Cricket commentary line)
- `created_at`

### 6. `player_statistics`
Aggregated player career records:
- `user_id` (OneToOne -> users)
- `matches_played`
- `matches_won`
- `matches_lost`
- `matches_tied`
- `highest_score`
- `total_runs`
