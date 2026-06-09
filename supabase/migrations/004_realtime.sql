-- 004_realtime.sql
-- Enable Supabase Realtime on tables that need live updates

ALTER PUBLICATION supabase_realtime ADD TABLE matches;
ALTER PUBLICATION supabase_realtime ADD TABLE group_standings;
