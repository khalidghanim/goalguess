-- ─────────────────────────────────────────────────────────────────────────────
-- 1. fn_generate_join_code — SECURITY DEFINER so it can see all rows,
--    plus explicit GRANT so authenticated users can call it via RPC.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION fn_generate_join_code()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  code  TEXT;
  taken BOOLEAN;
BEGIN
  LOOP
    code := '';
    FOR i IN 1..6 LOOP
      code := code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    END LOOP;
    SELECT EXISTS (SELECT 1 FROM leagues WHERE join_code = code) INTO taken;
    EXIT WHEN NOT taken;
  END LOOP;
  RETURN code;
END;
$$;

GRANT EXECUTE ON FUNCTION fn_generate_join_code() TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Break the infinite-recursion in league_members_member_select.
--
--    The old policy did:
--      USING ( EXISTS (SELECT 1 FROM league_members WHERE ...) )
--    That SELECT triggers the same policy → infinite recursion.
--
--    Fix: wrap the check in a SECURITY DEFINER function that runs without RLS,
--    then reference that function from the policy.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION is_league_member(p_league_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM league_members
    WHERE league_id = p_league_id AND user_id = auth.uid()
  );
$$;

GRANT EXECUTE ON FUNCTION is_league_member(UUID) TO authenticated;

-- Drop the recursive policy and replace it with a non-recursive one
DROP POLICY IF EXISTS league_members_member_select ON league_members;

CREATE POLICY league_members_member_select ON league_members
  FOR SELECT
  USING (is_league_member(league_id));

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Remaining policy gaps
-- ─────────────────────────────────────────────────────────────────────────────

-- Owner can always read their own league (INSERT...RETURNING needs this
-- on private leagues before the owner is added as a member)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'leagues' AND policyname = 'leagues_owner_read'
  ) THEN
    CREATE POLICY leagues_owner_read ON leagues
      FOR SELECT USING (auth.uid() = owner_id);
  END IF;
END $$;

-- Any authenticated user can look up a league by join_code
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'leagues' AND policyname = 'leagues_joincode_lookup'
  ) THEN
    CREATE POLICY leagues_joincode_lookup ON leagues
      FOR SELECT USING (auth.role() = 'authenticated');
  END IF;
END $$;

-- Members can delete their own membership row (leave)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'league_members' AND policyname = 'league_members_own_delete'
  ) THEN
    CREATE POLICY league_members_own_delete ON league_members
      FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;
