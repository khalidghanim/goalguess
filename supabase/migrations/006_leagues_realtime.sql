-- Add leagues + league_members to Realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE leagues;
ALTER PUBLICATION supabase_realtime ADD TABLE league_members;

-- Allow any authenticated user to SELECT a league by join_code so they can preview before joining
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'leagues' AND policyname = 'leagues_joincode_lookup') THEN
    CREATE POLICY leagues_joincode_lookup ON leagues FOR SELECT
      USING (auth.role() = 'authenticated');
  END IF;
END $$;

-- Allow members to leave (delete own membership)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'league_members' AND policyname = 'league_members_own_delete') THEN
    CREATE POLICY league_members_own_delete ON league_members FOR DELETE
      USING (auth.uid() = user_id);
  END IF;
END $$;
