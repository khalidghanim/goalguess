-- Deduplicate matches table.
--
-- Canonical rows = those seeded by migrations 010/011, identifiable by their
-- hand-assigned UUIDs that begin with 'f1000000'. All other rows for the same
-- (home_team_id, away_team_id) pairing are duplicates and should be removed.
--
-- If no canonical row exists for a pairing (pure ESPN-sync rows), keep the one
-- with the smallest id and delete the rest.

-- Round 1: delete non-canonical duplicates where a canonical row exists
DELETE FROM matches dup
WHERE NOT (dup.id::text LIKE 'f1000000%')
  AND EXISTS (
    SELECT 1 FROM matches canon
    WHERE canon.id::text LIKE 'f1000000%'
      AND canon.home_team_id = dup.home_team_id
      AND canon.away_team_id = dup.away_team_id
  );

-- Round 2: for any remaining duplicates (all non-canonical), keep only the smallest id
DELETE FROM matches dup
WHERE NOT (dup.id::text LIKE 'f1000000%')
  AND EXISTS (
    SELECT 1 FROM matches keep_row
    WHERE keep_row.home_team_id = dup.home_team_id
      AND keep_row.away_team_id = dup.away_team_id
      AND keep_row.id < dup.id
  );

-- Round 3: if somehow TWO canonical rows exist for the same pairing, keep the smaller id
DELETE FROM matches dup
WHERE dup.id::text LIKE 'f1000000%'
  AND EXISTS (
    SELECT 1 FROM matches keep_row
    WHERE keep_row.id::text LIKE 'f1000000%'
      AND keep_row.home_team_id = dup.home_team_id
      AND keep_row.away_team_id = dup.away_team_id
      AND keep_row.id < dup.id
  );
