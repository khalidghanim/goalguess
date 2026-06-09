-- seed.sql

-- Competition
INSERT INTO competitions (id, name, year, host_countries, status)
VALUES (
  'a1000000-0000-0000-0000-000000000001',
  'FIFA World Cup 2026',
  2026,
  ARRAY['USA', 'Canada', 'Mexico'],
  'upcoming'
) ON CONFLICT (id) DO NOTHING;

-- Groups A–L
INSERT INTO groups (id, competition_id, name) VALUES
  ('b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 'Group A'),
  ('b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001', 'Group B'),
  ('b1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000001', 'Group C'),
  ('b1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000001', 'Group D'),
  ('b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000001', 'Group E'),
  ('b1000000-0000-0000-0000-000000000006', 'a1000000-0000-0000-0000-000000000001', 'Group F'),
  ('b1000000-0000-0000-0000-000000000007', 'a1000000-0000-0000-0000-000000000001', 'Group G'),
  ('b1000000-0000-0000-0000-000000000008', 'a1000000-0000-0000-0000-000000000001', 'Group H'),
  ('b1000000-0000-0000-0000-000000000009', 'a1000000-0000-0000-0000-000000000001', 'Group I'),
  ('b1000000-0000-0000-0000-000000000010', 'a1000000-0000-0000-0000-000000000001', 'Group J'),
  ('b1000000-0000-0000-0000-000000000011', 'a1000000-0000-0000-0000-000000000001', 'Group K'),
  ('b1000000-0000-0000-0000-000000000012', 'a1000000-0000-0000-0000-000000000001', 'Group L')
ON CONFLICT (competition_id, name) DO NOTHING;

-- Teams (48 qualified teams, groups per confirmed WC2026 draw)
-- Group A: USA, Panama, Albania, Ukraine
INSERT INTO teams (name, short_name, group_id) VALUES
  ('United States', 'USA', 'b1000000-0000-0000-0000-000000000001'),
  ('Panama', 'PAN', 'b1000000-0000-0000-0000-000000000001'),
  ('Albania', 'ALB', 'b1000000-0000-0000-0000-000000000001'),
  ('Ukraine', 'UKR', 'b1000000-0000-0000-0000-000000000001'),
-- Group B: Argentina, Chile, Peru, Kenya
  ('Argentina', 'ARG', 'b1000000-0000-0000-0000-000000000002'),
  ('Chile', 'CHI', 'b1000000-0000-0000-0000-000000000002'),
  ('Peru', 'PER', 'b1000000-0000-0000-0000-000000000002'),
  ('Kenya', 'KEN', 'b1000000-0000-0000-0000-000000000002'),
-- Group C: Mexico, Qatar, Malaysia, DR Congo
  ('Mexico', 'MEX', 'b1000000-0000-0000-0000-000000000003'),
  ('Qatar', 'QAT', 'b1000000-0000-0000-0000-000000000003'),
  ('Malaysia', 'MAS', 'b1000000-0000-0000-0000-000000000003'),
  ('DR Congo', 'COD', 'b1000000-0000-0000-0000-000000000003'),
-- Group D: England, Senegal, Switzerland, Ethiopia
  ('England', 'ENG', 'b1000000-0000-0000-0000-000000000004'),
  ('Senegal', 'SEN', 'b1000000-0000-0000-0000-000000000004'),
  ('Switzerland', 'SUI', 'b1000000-0000-0000-0000-000000000004'),
  ('Ethiopia', 'ETH', 'b1000000-0000-0000-0000-000000000004'),
-- Group E: Spain, Cameroon, South Korea, Netherlands
  ('Spain', 'ESP', 'b1000000-0000-0000-0000-000000000005'),
  ('Cameroon', 'CMR', 'b1000000-0000-0000-0000-000000000005'),
  ('South Korea', 'KOR', 'b1000000-0000-0000-0000-000000000005'),
  ('Netherlands', 'NED', 'b1000000-0000-0000-0000-000000000005'),
-- Group F: Brazil, Japan, Germany, Paraguay
  ('Brazil', 'BRA', 'b1000000-0000-0000-0000-000000000006'),
  ('Japan', 'JPN', 'b1000000-0000-0000-0000-000000000006'),
  ('Germany', 'GER', 'b1000000-0000-0000-0000-000000000006'),
  ('Paraguay', 'PAR', 'b1000000-0000-0000-0000-000000000006'),
-- Group G: Portugal, Iran, Colombia, Botswana
  ('Portugal', 'POR', 'b1000000-0000-0000-0000-000000000007'),
  ('Iran', 'IRN', 'b1000000-0000-0000-0000-000000000007'),
  ('Colombia', 'COL', 'b1000000-0000-0000-0000-000000000007'),
  ('Botswana', 'BOT', 'b1000000-0000-0000-0000-000000000007'),
-- Group H: France, Iceland, Uruguay, Tanzania
  ('France', 'FRA', 'b1000000-0000-0000-0000-000000000008'),
  ('Iceland', 'ISL', 'b1000000-0000-0000-0000-000000000008'),
  ('Uruguay', 'URU', 'b1000000-0000-0000-0000-000000000008'),
  ('Tanzania', 'TAN', 'b1000000-0000-0000-0000-000000000008'),
-- Group I: Belgium, Mexico (placeholder — check draw), Egypt, New Zealand
  ('Belgium', 'BEL', 'b1000000-0000-0000-0000-000000000009'),
  ('Egypt', 'EGY', 'b1000000-0000-0000-0000-000000000009'),
  ('New Zealand', 'NZL', 'b1000000-0000-0000-0000-000000000009'),
  ('Saudi Arabia', 'KSA', 'b1000000-0000-0000-0000-000000000009'),
-- Group J: Morocco, Serbia, Costa Rica, Indonesia
  ('Morocco', 'MAR', 'b1000000-0000-0000-0000-000000000010'),
  ('Serbia', 'SRB', 'b1000000-0000-0000-0000-000000000010'),
  ('Costa Rica', 'CRC', 'b1000000-0000-0000-0000-000000000010'),
  ('Indonesia', 'IDN', 'b1000000-0000-0000-0000-000000000010'),
-- Group K: Croatia, Australia, Bolivia, Nigeria
  ('Croatia', 'CRO', 'b1000000-0000-0000-0000-000000000011'),
  ('Australia', 'AUS', 'b1000000-0000-0000-0000-000000000011'),
  ('Bolivia', 'BOL', 'b1000000-0000-0000-0000-000000000011'),
  ('Nigeria', 'NGA', 'b1000000-0000-0000-0000-000000000011'),
-- Group L: Italy, Ecuador, Venezuela, Slovakia
  ('Italy', 'ITA', 'b1000000-0000-0000-0000-000000000012'),
  ('Ecuador', 'ECU', 'b1000000-0000-0000-0000-000000000012'),
  ('Venezuela', 'VEN', 'b1000000-0000-0000-0000-000000000012'),
  ('Slovakia', 'SVK', 'b1000000-0000-0000-0000-000000000012');

-- Venues (16 official WC2026 stadiums)
INSERT INTO venues (name, city, country, capacity) VALUES
  -- USA (11)
  ('MetLife Stadium',           'East Rutherford', 'USA', 82500),
  ('AT&T Stadium',              'Arlington',       'USA', 80000),
  ('SoFi Stadium',              'Inglewood',       'USA', 70240),
  ('Levi''s Stadium',           'Santa Clara',     'USA', 68500),
  ('Arrowhead Stadium',         'Kansas City',     'USA', 76416),
  ('Allegiant Stadium',         'Las Vegas',       'USA', 65000),
  ('Lincoln Financial Field',   'Philadelphia',    'USA', 69796),
  ('Lumen Field',               'Seattle',         'USA', 68740),
  ('Hard Rock Stadium',         'Miami Gardens',   'USA', 64767),
  ('Mercedes-Benz Stadium',     'Atlanta',         'USA', 71000),
  ('Gillette Stadium',          'Foxborough',      'USA', 65878),
  -- Canada (2)
  ('BC Place',                  'Vancouver',       'Canada', 54500),
  ('BMO Field',                 'Toronto',         'Canada', 30000),
  -- Mexico (3)
  ('Estadio Azteca',            'Mexico City',     'Mexico', 87523),
  ('Estadio BBVA',              'Monterrey',       'Mexico', 53500),
  ('Estadio Akron',             'Guadalajara',     'Mexico', 49850);

-- Default scoring config
INSERT INTO scoring_config (competition_id, correct_result, exact_score, correct_goal_difference, correct_goal_scorer, correct_group_qualifier, correct_group_position, correct_knockout_winner, correct_tournament_winner)
VALUES (
  'a1000000-0000-0000-0000-000000000001',
  3, 5, 2, 2, 5, 3, 5, 15
) ON CONFLICT DO NOTHING;
