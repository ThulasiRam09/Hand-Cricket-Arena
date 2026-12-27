-- Seed core HandCricket Arena achievements

INSERT INTO achievements (code, name, description, icon, category, threshold_value)
VALUES
    ('FIRST_MATCH', 'Pitch Debut', 'Complete your very first match in HandCricket Arena.', '🏏', 'MILESTONE', 1),
    ('FIRST_VICTORY', 'First Blood', 'Win your first match against AI or a friend.', '🏆', 'VICTORY', 1),
    ('HAT_TRICK_WINS', 'Hat-Trick Hero', 'Achieve a winning streak of 3 consecutive matches.', '🔥', 'STREAK', 3),
    ('PERFECT_PREDICTION', 'Mind Reader', 'Take 3 or more wickets in a single match.', '🎯', 'BOWLING', 3),
    ('RUN_MACHINE', 'Run Machine', 'Score 500 or more total career runs.', '⚡', 'BATTING', 500),
    ('WICKET_HUNTER', 'Wicket Hunter', 'Capture 25 or more career wickets.', '💥', 'BOWLING', 25),
    ('LEGENDARY_CHALLENGER', 'Legend Slayer', 'Defeat the Legendary adaptive AI opponent.', '👑', 'AI', 1),
    ('HALF_CENTURION', 'Half-Centurion', 'Score 50 or more runs in a single innings.', '👏', 'BATTING', 50),
    ('CENTURION', 'Century Maker', 'Score 100 or more runs in a single innings.', '💯', 'BATTING', 100);
