-- ── Extensions ─────────────────────────────────────────────────────────────
-- Enable via Supabase Dashboard → Database → Extensions if these fail
CREATE EXTENSION IF NOT EXISTS pg_cron  WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net   WITH SCHEMA extensions;

-- ── External ID columns ──────────────────────────────────────────────────────
ALTER TABLE teams        ADD COLUMN IF NOT EXISTS external_id TEXT UNIQUE;
ALTER TABLE venues       ADD COLUMN IF NOT EXISTS external_id TEXT UNIQUE;
ALTER TABLE matches      ADD COLUMN IF NOT EXISTS external_id TEXT UNIQUE;
ALTER TABLE competitions ADD COLUMN IF NOT EXISTS external_id TEXT;

-- Index for fast lookup during sync upserts
CREATE INDEX IF NOT EXISTS idx_teams_external_id   ON teams(external_id)   WHERE external_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_venues_external_id  ON venues(external_id)  WHERE external_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_matches_external_id ON matches(external_id) WHERE external_id IS NOT NULL;

-- ── sync_logs RLS ─────────────────────────────────────────────────────────────
ALTER TABLE sync_logs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'sync_logs' AND policyname = 'sync_logs_auth_read') THEN
    CREATE POLICY sync_logs_auth_read ON sync_logs FOR SELECT USING (auth.role() = 'authenticated');
  END IF;
END $$;

-- ── Cron helper (reads secrets from Vault) ───────────────────────────────────
-- Requires: vault.create_secret('cron-secret', '<your-secret>');
--           vault.create_secret('edge-fn-url', 'https://iycybzphavrgnqdfjmyz.supabase.co/functions/v1');
CREATE OR REPLACE FUNCTION extensions.call_edge_function(fn_name TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  base_url  TEXT;
  secret    TEXT;
BEGIN
  SELECT decrypted_secret INTO base_url FROM vault.decrypted_secrets WHERE name = 'edge-fn-url' LIMIT 1;
  SELECT decrypted_secret INTO secret   FROM vault.decrypted_secrets WHERE name = 'cron-secret' LIMIT 1;

  IF base_url IS NULL THEN RETURN; END IF; -- silently skip if not configured

  PERFORM net.http_post(
    url                  := base_url || '/' || fn_name,
    headers              := jsonb_build_object(
                              'Content-Type',   'application/json',
                              'x-cron-secret',  COALESCE(secret, '')
                            ),
    body                 := '{"source":"pg_cron"}'::jsonb,
    timeout_milliseconds := 30000
  );
END;
$$;

-- ── Cron schedules ─────────────────────────────────────────────────────────
-- Requires pg_cron to be enabled. Will silently fail if extension is missing.
DO $$
BEGIN
  -- sync-matches: every 6 hours
  PERFORM cron.schedule('sync-matches',    '0 */6 * * *',  'SELECT extensions.call_edge_function(''sync-matches'')');
  -- sync-standings: every 30 minutes
  PERFORM cron.schedule('sync-standings',  '*/30 * * * *', 'SELECT extensions.call_edge_function(''sync-standings'')');
  -- sync-results: every 5 minutes
  PERFORM cron.schedule('sync-results',    '*/5 * * * *',  'SELECT extensions.call_edge_function(''sync-results'')');
  -- sync-live: every 2 minutes (function self-gates on live window)
  PERFORM cron.schedule('sync-live',       '*/2 * * * *',  'SELECT extensions.call_edge_function(''sync-live'')');
  -- lock-predictions: every 1 minute
  PERFORM cron.schedule('lock-predictions-cron', '* * * * *', 'SELECT extensions.call_edge_function(''lock-predictions'')');
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_cron not available: %', SQLERRM;
END;
$$;

-- ── DB trigger: calculate-points after match result update ───────────────────
CREATE OR REPLACE FUNCTION trigger_calculate_points()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Fire when a match transitions to 'finished' with scores
  IF NEW.status = 'finished'
     AND (OLD.status != 'finished' OR OLD.home_score IS DISTINCT FROM NEW.home_score OR OLD.away_score IS DISTINCT FROM NEW.away_score)
     AND NEW.home_score IS NOT NULL AND NEW.away_score IS NOT NULL
  THEN
    PERFORM extensions.call_edge_function('calculate-points?match_id=' || NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_calculate_points ON matches;
CREATE TRIGGER trg_calculate_points
  AFTER UPDATE OF status, home_score, away_score ON matches
  FOR EACH ROW EXECUTE FUNCTION trigger_calculate_points();

-- ── DB trigger: update league standings after prediction scored ───────────────
CREATE OR REPLACE FUNCTION trigger_update_league_standings()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  league_rec RECORD;
BEGIN
  IF NEW.status = 'scored' AND OLD.status != 'scored' THEN
    FOR league_rec IN
      SELECT lm.league_id FROM league_members lm WHERE lm.user_id = NEW.user_id
    LOOP
      PERFORM fn_update_league_standings(league_rec.league_id);
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_update_league_standings ON predictions;
CREATE TRIGGER trg_update_league_standings
  AFTER UPDATE OF status ON predictions
  FOR EACH ROW EXECUTE FUNCTION trigger_update_league_standings();
