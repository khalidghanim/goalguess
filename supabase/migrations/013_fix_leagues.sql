-- Fix 1: League owner must be able to read their own league.
-- Without this, INSERT ... RETURNING on a private league returns 0 rows
-- because the member-read policy hasn't been satisfied yet (user isn't a member yet).
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'leagues' AND policyname = 'leagues_owner_read'
  ) THEN
    CREATE POLICY leagues_owner_read ON leagues
      FOR SELECT USING (auth.uid() = owner_id);
  END IF;
END $$;

-- Fix 2: fn_generate_join_code must run as SECURITY DEFINER so it can see
-- ALL join codes (including private leagues) when checking for uniqueness.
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
