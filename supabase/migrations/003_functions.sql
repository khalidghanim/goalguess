-- 003_functions.sql

CREATE OR REPLACE FUNCTION fn_generate_join_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  code TEXT;
  exists BOOLEAN;
BEGIN
  LOOP
    code := '';
    FOR i IN 1..6 LOOP
      code := code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    END LOOP;
    SELECT EXISTS (SELECT 1 FROM leagues WHERE join_code = code) INTO exists;
    EXIT WHEN NOT exists;
  END LOOP;
  RETURN code;
END;
$$;

CREATE OR REPLACE FUNCTION fn_lock_predictions(p_match_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE predictions
  SET
    is_locked = TRUE,
    locked_at = NOW(),
    status = 'locked'
  WHERE
    match_id = p_match_id
    AND is_locked = FALSE;
END;
$$;

CREATE OR REPLACE FUNCTION fn_update_league_standings(p_league_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  WITH member_points AS (
    SELECT
      lm.user_id,
      lm.id AS member_id,
      COALESCE(SUM(p.points_total), 0) AS total_pts,
      COUNT(CASE WHEN p.points_exact_score > 0 THEN 1 END) AS exact_count,
      COUNT(CASE WHEN p.points_result > 0 THEN 1 END) AS result_count,
      COUNT(p.id) AS prediction_count,
      pr.display_name
    FROM league_members lm
    LEFT JOIN predictions p ON p.user_id = lm.user_id AND p.status = 'scored'
    LEFT JOIN profiles pr ON pr.id = lm.user_id
    WHERE lm.league_id = p_league_id
    GROUP BY lm.user_id, lm.id, pr.display_name
  ),
  ranked AS (
    SELECT
      member_id,
      total_pts,
      RANK() OVER (
        ORDER BY
          total_pts DESC,
          exact_count DESC,
          result_count DESC,
          prediction_count DESC,
          display_name ASC
      ) AS new_rank
    FROM member_points
  )
  UPDATE league_members lm
  SET
    total_points = r.total_pts,
    rank = r.new_rank
  FROM ranked r
  WHERE lm.id = r.member_id;
END;
$$;

CREATE OR REPLACE FUNCTION fn_derive_winner(home_score INT, away_score INT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF home_score > away_score THEN
    RETURN 'home';
  ELSIF away_score > home_score THEN
    RETURN 'away';
  ELSE
    RETURN 'draw';
  END IF;
END;
$$;
