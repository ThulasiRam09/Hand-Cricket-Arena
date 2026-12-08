-- HandCricket Arena Database Schema (PostgreSQL)

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'ROLE_USER',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

CREATE TABLE IF NOT EXISTS matches (
    id BIGSERIAL PRIMARY KEY,
    room_code VARCHAR(16) UNIQUE,
    match_mode VARCHAR(20) NOT NULL, -- COMPUTER, MULTIPLAYER
    format_type VARCHAR(20) NOT NULL, -- OVERS, WICKETS
    overs_limit INT,
    wickets_limit INT,
    status VARCHAR(30) NOT NULL DEFAULT 'WAITING_FOR_PLAYERS', -- WAITING_FOR_PLAYERS, READY, IN_PROGRESS, INNINGS_BREAK, COMPLETED, ABANDONED
    current_innings INT DEFAULT 1,
    winner_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    result_summary VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_matches_room_code ON matches(room_code);
CREATE INDEX IF NOT EXISTS idx_matches_status ON matches(status);

CREATE TABLE IF NOT EXISTS match_players (
    id BIGSERIAL PRIMARY KEY,
    match_id BIGINT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    player_name VARCHAR(100) NOT NULL,
    is_computer BOOLEAN DEFAULT FALSE,
    batting_order INT DEFAULT 1,
    final_score INT DEFAULT 0,
    wickets_lost INT DEFAULT 0,
    balls_faced INT DEFAULT 0,
    is_ready BOOLEAN DEFAULT FALSE,
    result VARCHAR(20), -- WON, LOST, TIED
    CONSTRAINT uq_match_player UNIQUE (match_id, user_id, is_computer)
);

CREATE TABLE IF NOT EXISTS innings (
    id BIGSERIAL PRIMARY KEY,
    match_id BIGINT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    innings_number INT NOT NULL, -- 1 or 2
    batting_player_id BIGINT REFERENCES match_players(id) ON DELETE SET NULL,
    bowling_player_id BIGINT REFERENCES match_players(id) ON DELETE SET NULL,
    total_runs INT DEFAULT 0,
    wickets_lost INT DEFAULT 0,
    balls_faced INT DEFAULT 0,
    target_runs INT,
    status VARCHAR(20) NOT NULL DEFAULT 'NOT_STARTED', -- NOT_STARTED, IN_PROGRESS, COMPLETED
    CONSTRAINT uq_match_innings UNIQUE (match_id, innings_number)
);

CREATE TABLE IF NOT EXISTS deliveries (
    id BIGSERIAL PRIMARY KEY,
    innings_id BIGINT NOT NULL REFERENCES innings(id) ON DELETE CASCADE,
    delivery_number INT NOT NULL,
    batter_number INT NOT NULL,
    opponent_number INT NOT NULL,
    runs_scored INT NOT NULL,
    is_wicket BOOLEAN NOT NULL DEFAULT FALSE,
    commentary VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_deliveries_innings ON deliveries(innings_id, delivery_number);

CREATE TABLE IF NOT EXISTS player_statistics (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    matches_played INT NOT NULL DEFAULT 0,
    matches_won INT NOT NULL DEFAULT 0,
    matches_lost INT NOT NULL DEFAULT 0,
    matches_tied INT NOT NULL DEFAULT 0,
    highest_score INT NOT NULL DEFAULT 0,
    total_runs INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_player_stats_wins ON player_statistics(matches_won DESC, total_runs DESC);
