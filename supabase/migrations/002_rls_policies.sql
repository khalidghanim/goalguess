-- 002_rls_policies.sql

-- Enable RLS on all tables
ALTER TABLE competitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_scorers ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_standings ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE prediction_scorers ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_qualifier_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE knockout_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE tournament_winner_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE leagues ENABLE ROW LEVEL SECURITY;
ALTER TABLE league_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE scoring_config ENABLE ROW LEVEL SECURITY;

-- Public read, no client write: competitions
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'competitions' AND policyname = 'competitions_public_read') THEN
    CREATE POLICY competitions_public_read ON competitions FOR SELECT USING (true);
  END IF;
END $$;

-- Public read, no client write: teams
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'teams' AND policyname = 'teams_public_read') THEN
    CREATE POLICY teams_public_read ON teams FOR SELECT USING (true);
  END IF;
END $$;

-- Public read, no client write: groups
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'groups' AND policyname = 'groups_public_read') THEN
    CREATE POLICY groups_public_read ON groups FOR SELECT USING (true);
  END IF;
END $$;

-- Public read, no client write: venues
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'venues' AND policyname = 'venues_public_read') THEN
    CREATE POLICY venues_public_read ON venues FOR SELECT USING (true);
  END IF;
END $$;

-- Public read, no client write: matches
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'matches' AND policyname = 'matches_public_read') THEN
    CREATE POLICY matches_public_read ON matches FOR SELECT USING (true);
  END IF;
END $$;

-- Public read, no client write: match_scorers
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'match_scorers' AND policyname = 'match_scorers_public_read') THEN
    CREATE POLICY match_scorers_public_read ON match_scorers FOR SELECT USING (true);
  END IF;
END $$;

-- Public read, no client write: players
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'players' AND policyname = 'players_public_read') THEN
    CREATE POLICY players_public_read ON players FOR SELECT USING (true);
  END IF;
END $$;

-- Public read, no client write: group_standings
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'group_standings' AND policyname = 'group_standings_public_read') THEN
    CREATE POLICY group_standings_public_read ON group_standings FOR SELECT USING (true);
  END IF;
END $$;

-- predictions: own row SELECT/INSERT/UPDATE
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'predictions' AND policyname = 'predictions_own_select') THEN
    CREATE POLICY predictions_own_select ON predictions FOR SELECT USING (auth.uid() = user_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'predictions' AND policyname = 'predictions_own_insert') THEN
    CREATE POLICY predictions_own_insert ON predictions FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'predictions' AND policyname = 'predictions_own_update') THEN
    CREATE POLICY predictions_own_update ON predictions FOR UPDATE
      USING (auth.uid() = user_id)
      WITH CHECK (
        auth.uid() = user_id
        -- Enforce immutable server-only columns: client cannot change points or lock status
        AND points_result = (SELECT points_result FROM predictions WHERE id = predictions.id)
        AND points_exact_score = (SELECT points_exact_score FROM predictions WHERE id = predictions.id)
        AND points_goal_diff = (SELECT points_goal_diff FROM predictions WHERE id = predictions.id)
        AND points_scorers = (SELECT points_scorers FROM predictions WHERE id = predictions.id)
        AND points_total = (SELECT points_total FROM predictions WHERE id = predictions.id)
        AND is_locked = (SELECT is_locked FROM predictions WHERE id = predictions.id)
      );
  END IF;
END $$;

-- prediction_scorers: own row
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'prediction_scorers' AND policyname = 'prediction_scorers_own_select') THEN
    CREATE POLICY prediction_scorers_own_select ON prediction_scorers FOR SELECT
      USING (EXISTS (SELECT 1 FROM predictions p WHERE p.id = prediction_id AND p.user_id = auth.uid()));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'prediction_scorers' AND policyname = 'prediction_scorers_own_insert') THEN
    CREATE POLICY prediction_scorers_own_insert ON prediction_scorers FOR INSERT
      WITH CHECK (EXISTS (SELECT 1 FROM predictions p WHERE p.id = prediction_id AND p.user_id = auth.uid()));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'prediction_scorers' AND policyname = 'prediction_scorers_own_delete') THEN
    CREATE POLICY prediction_scorers_own_delete ON prediction_scorers FOR DELETE
      USING (EXISTS (SELECT 1 FROM predictions p WHERE p.id = prediction_id AND p.user_id = auth.uid()));
  END IF;
END $$;

-- group_qualifier_predictions: own row
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'group_qualifier_predictions' AND policyname = 'gqp_own_select') THEN
    CREATE POLICY gqp_own_select ON group_qualifier_predictions FOR SELECT USING (auth.uid() = user_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'group_qualifier_predictions' AND policyname = 'gqp_own_insert') THEN
    CREATE POLICY gqp_own_insert ON group_qualifier_predictions FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'group_qualifier_predictions' AND policyname = 'gqp_own_update') THEN
    CREATE POLICY gqp_own_update ON group_qualifier_predictions FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- knockout_predictions: own row
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'knockout_predictions' AND policyname = 'kp_own_select') THEN
    CREATE POLICY kp_own_select ON knockout_predictions FOR SELECT USING (auth.uid() = user_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'knockout_predictions' AND policyname = 'kp_own_insert') THEN
    CREATE POLICY kp_own_insert ON knockout_predictions FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'knockout_predictions' AND policyname = 'kp_own_update') THEN
    CREATE POLICY kp_own_update ON knockout_predictions FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- tournament_winner_predictions: own row
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'tournament_winner_predictions' AND policyname = 'twp_own_select') THEN
    CREATE POLICY twp_own_select ON tournament_winner_predictions FOR SELECT USING (auth.uid() = user_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'tournament_winner_predictions' AND policyname = 'twp_own_insert') THEN
    CREATE POLICY twp_own_insert ON tournament_winner_predictions FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'tournament_winner_predictions' AND policyname = 'twp_own_update') THEN
    CREATE POLICY twp_own_update ON tournament_winner_predictions FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- profiles: public SELECT, own row INSERT/UPDATE
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND policyname = 'profiles_public_read') THEN
    CREATE POLICY profiles_public_read ON profiles FOR SELECT USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND policyname = 'profiles_own_insert') THEN
    CREATE POLICY profiles_own_insert ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND policyname = 'profiles_own_update') THEN
    CREATE POLICY profiles_own_update ON profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
  END IF;
END $$;

-- leagues: public SELECT for public leagues; member SELECT for private
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'leagues' AND policyname = 'leagues_public_read') THEN
    CREATE POLICY leagues_public_read ON leagues FOR SELECT USING (is_public = true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'leagues' AND policyname = 'leagues_member_read') THEN
    CREATE POLICY leagues_member_read ON leagues FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM league_members lm
          WHERE lm.league_id = id AND lm.user_id = auth.uid()
        )
      );
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'leagues' AND policyname = 'leagues_owner_insert') THEN
    CREATE POLICY leagues_owner_insert ON leagues FOR INSERT WITH CHECK (auth.uid() = owner_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'leagues' AND policyname = 'leagues_owner_update') THEN
    CREATE POLICY leagues_owner_update ON leagues FOR UPDATE USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
  END IF;
END $$;

-- league_members: SELECT only if you are a member of that league
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'league_members' AND policyname = 'league_members_member_select') THEN
    CREATE POLICY league_members_member_select ON league_members FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM league_members lm2
          WHERE lm2.league_id = league_id AND lm2.user_id = auth.uid()
        )
      );
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'league_members' AND policyname = 'league_members_own_insert') THEN
    CREATE POLICY league_members_own_insert ON league_members FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- No client access: sync_logs, admin_overrides, scoring_config (service role only — no policies = deny all)
