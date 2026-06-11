-- Seed default scoring config for WC 2026
INSERT INTO scoring_config (
  competition_id,
  correct_result,
  exact_score,
  correct_goal_difference,
  correct_goal_scorer,
  correct_group_qualifier,
  correct_group_position,
  correct_knockout_winner,
  correct_tournament_winner
)
SELECT
  'a1000000-0000-0000-0000-000000000001',
  3, 5, 2, 2, 5, 3, 5, 15
WHERE NOT EXISTS (
  SELECT 1 FROM scoring_config
  WHERE competition_id = 'a1000000-0000-0000-0000-000000000001'
);
