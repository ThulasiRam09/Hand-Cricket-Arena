ALTER TABLE matches ADD COLUMN IF NOT EXISTS toss_winner_player_id BIGINT;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS toss_decision VARCHAR(10);
ALTER TABLE matches ADD COLUMN IF NOT EXISTS rematch_parent_match_id BIGINT;

CREATE TABLE IF NOT EXISTS match_events (
    id BIGSERIAL PRIMARY KEY,
    match_id BIGINT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    innings_number INTEGER NOT NULL DEFAULT 1,
    delivery_number INTEGER,
    event_type VARCHAR(40) NOT NULL,
    actor_player_id BIGINT,
    actor_name VARCHAR(100),
    title VARCHAR(160),
    message VARCHAR(500),
    metadata_json TEXT,
    sequence_number BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_match_events_match_seq ON match_events(match_id, sequence_number);

CREATE TABLE IF NOT EXISTS milestone_events (
    id BIGSERIAL PRIMARY KEY,
    match_id BIGINT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    innings_number INTEGER NOT NULL,
    match_player_id BIGINT NOT NULL REFERENCES match_players(id) ON DELETE CASCADE,
    player_name VARCHAR(100) NOT NULL,
    is_computer BOOLEAN NOT NULL DEFAULT FALSE,
    milestone_runs INTEGER NOT NULL,
    score_at_milestone INTEGER NOT NULL,
    balls_at_milestone INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_milestone_once UNIQUE (match_id, innings_number, match_player_id, milestone_runs)
);

CREATE INDEX IF NOT EXISTS idx_milestone_events_match_inn ON milestone_events(match_id, innings_number);
