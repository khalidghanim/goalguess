-- 005_prediction_lock_policy.sql
-- Prevent clients from updating predictions that are already locked.
-- Drop and recreate the update policy to add the is_locked = false guard.

DROP POLICY IF EXISTS predictions_own_update ON predictions;

CREATE POLICY predictions_own_update ON predictions FOR UPDATE
  USING (
    auth.uid() = user_id
    AND is_locked = false          -- block writes once locked
  )
  WITH CHECK (
    auth.uid() = user_id
    -- Service-role-only columns must not change from client
    AND points_result     = (SELECT points_result     FROM predictions WHERE id = predictions.id)
    AND points_exact_score= (SELECT points_exact_score FROM predictions WHERE id = predictions.id)
    AND points_goal_diff  = (SELECT points_goal_diff  FROM predictions WHERE id = predictions.id)
    AND points_scorers    = (SELECT points_scorers    FROM predictions WHERE id = predictions.id)
    AND points_total      = (SELECT points_total      FROM predictions WHERE id = predictions.id)
    AND is_locked         = (SELECT is_locked         FROM predictions WHERE id = predictions.id)
  );
