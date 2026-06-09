/**
 * Mock football data for local development.
 * Switch between mock and live data via EXPO_PUBLIC_APP_ENV=development.
 * All shapes conform exactly to the types in types/models.ts.
 */

import type { Competition, Group, Team, Venue, Match, GroupStanding } from '@/types/models';
import type { MatchWithRelations, GroupStandingWithTeam } from '@/types/queries';

export const MOCK_COMPETITION: Competition = {
  id: 'a1000000-0000-0000-0000-000000000001',
  name: 'FIFA World Cup 2026',
  year: 2026,
  host_countries: ['USA', 'Canada', 'Mexico'],
  status: 'upcoming',
  created_at: '2025-01-01T00:00:00Z',
};

export const MOCK_GROUPS: Group[] = Array.from({ length: 12 }, (_, i) => ({
  id: `b1000000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`,
  competition_id: MOCK_COMPETITION.id,
  name: `Group ${String.fromCharCode(65 + i)}`,
  created_at: '2025-01-01T00:00:00Z',
}));

export const MOCK_VENUES: Venue[] = [
  { id: 'v001', name: 'MetLife Stadium',         city: 'East Rutherford', country: 'USA',    capacity: 82500, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v002', name: 'AT&T Stadium',             city: 'Arlington',       country: 'USA',    capacity: 80000, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v003', name: 'SoFi Stadium',             city: 'Inglewood',       country: 'USA',    capacity: 70240, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v004', name: "Levi's Stadium",           city: 'Santa Clara',     country: 'USA',    capacity: 68500, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v005', name: 'Arrowhead Stadium',        city: 'Kansas City',     country: 'USA',    capacity: 76416, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v006', name: 'Allegiant Stadium',        city: 'Las Vegas',       country: 'USA',    capacity: 65000, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v007', name: 'Lincoln Financial Field',  city: 'Philadelphia',    country: 'USA',    capacity: 69796, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v008', name: 'Lumen Field',              city: 'Seattle',         country: 'USA',    capacity: 68740, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v009', name: 'Hard Rock Stadium',        city: 'Miami Gardens',   country: 'USA',    capacity: 64767, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v010', name: 'Mercedes-Benz Stadium',    city: 'Atlanta',         country: 'USA',    capacity: 71000, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v011', name: 'Gillette Stadium',         city: 'Foxborough',      country: 'USA',    capacity: 65878, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v012', name: 'BC Place',                 city: 'Vancouver',       country: 'Canada', capacity: 54500, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v013', name: 'BMO Field',                city: 'Toronto',         country: 'Canada', capacity: 30000, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v014', name: 'Estadio Azteca',           city: 'Mexico City',     country: 'Mexico', capacity: 87523, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v015', name: 'Estadio BBVA',             city: 'Monterrey',       country: 'Mexico', capacity: 53500, created_at: '2025-01-01T00:00:00Z' },
  { id: 'v016', name: 'Estadio Akron',            city: 'Guadalajara',     country: 'Mexico', capacity: 49850, created_at: '2025-01-01T00:00:00Z' },
];

// 48 teams — one per slot across groups A–L (4 per group)
const TEAM_DATA: [string, string, string][] = [
  // [name, short_name, groupIndex (0-based)]
  ['United States', 'USA', '0'], ['Panama', 'PAN', '0'], ['Albania', 'ALB', '0'], ['Ukraine', 'UKR', '0'],
  ['Argentina', 'ARG', '1'], ['Chile', 'CHI', '1'], ['Peru', 'PER', '1'], ['Kenya', 'KEN', '1'],
  ['Mexico', 'MEX', '2'], ['Qatar', 'QAT', '2'], ['Malaysia', 'MAS', '2'], ['DR Congo', 'COD', '2'],
  ['England', 'ENG', '3'], ['Senegal', 'SEN', '3'], ['Switzerland', 'SUI', '3'], ['Ethiopia', 'ETH', '3'],
  ['Spain', 'ESP', '4'], ['Cameroon', 'CMR', '4'], ['South Korea', 'KOR', '4'], ['Netherlands', 'NED', '4'],
  ['Brazil', 'BRA', '5'], ['Japan', 'JPN', '5'], ['Germany', 'GER', '5'], ['Paraguay', 'PAR', '5'],
  ['Portugal', 'POR', '6'], ['Iran', 'IRN', '6'], ['Colombia', 'COL', '6'], ['Botswana', 'BOT', '6'],
  ['France', 'FRA', '7'], ['Iceland', 'ISL', '7'], ['Uruguay', 'URU', '7'], ['Tanzania', 'TAN', '7'],
  ['Belgium', 'BEL', '8'], ['Egypt', 'EGY', '8'], ['New Zealand', 'NZL', '8'], ['Saudi Arabia', 'KSA', '8'],
  ['Morocco', 'MAR', '9'], ['Serbia', 'SRB', '9'], ['Costa Rica', 'CRC', '9'], ['Indonesia', 'IDN', '9'],
  ['Croatia', 'CRO', '10'], ['Australia', 'AUS', '10'], ['Bolivia', 'BOL', '10'], ['Nigeria', 'NGA', '10'],
  ['Italy', 'ITA', '11'], ['Ecuador', 'ECU', '11'], ['Venezuela', 'VEN', '11'], ['Slovakia', 'SVK', '11'],
];

export const MOCK_TEAMS: Team[] = TEAM_DATA.map(([name, short_name, groupIdx], i) => ({
  id: `t${String(i + 1).padStart(3, '0')}`,
  name,
  short_name,
  flag_url: null,
  group_id: MOCK_GROUPS[Number(groupIdx)].id,
  created_at: '2025-01-01T00:00:00Z',
}));

// Helper: get teams in a group
export function getTeamsByGroup(groupId: string): Team[] {
  return MOCK_TEAMS.filter((t) => t.group_id === groupId);
}

// Sample group-stage matches (first 8 — enough to populate a UI)
export const MOCK_MATCHES: Match[] = [
  {
    id: 'm001',
    competition_id: MOCK_COMPETITION.id,
    home_team_id: 't001', // USA
    away_team_id: 't002', // Panama
    venue_id: 'v001',
    group_id: MOCK_GROUPS[0].id,
    round: 'group',
    scheduled_at: '2026-06-11T19:00:00Z',
    status: 'scheduled',
    home_score: null,
    away_score: null,
    match_day: 1,
    created_at: '2025-01-01T00:00:00Z',
  },
  {
    id: 'm002',
    competition_id: MOCK_COMPETITION.id,
    home_team_id: 't003', // Albania
    away_team_id: 't004', // Ukraine
    venue_id: 'v014',
    group_id: MOCK_GROUPS[0].id,
    round: 'group',
    scheduled_at: '2026-06-11T22:00:00Z',
    status: 'scheduled',
    home_score: null,
    away_score: null,
    match_day: 1,
    created_at: '2025-01-01T00:00:00Z',
  },
  {
    id: 'm003',
    competition_id: MOCK_COMPETITION.id,
    home_team_id: 't005', // Argentina
    away_team_id: 't006', // Chile
    venue_id: 'v002',
    group_id: MOCK_GROUPS[1].id,
    round: 'group',
    scheduled_at: '2026-06-12T19:00:00Z',
    status: 'scheduled',
    home_score: null,
    away_score: null,
    match_day: 1,
    created_at: '2025-01-01T00:00:00Z',
  },
  {
    id: 'm004',
    competition_id: MOCK_COMPETITION.id,
    home_team_id: 't021', // Brazil
    away_team_id: 't023', // Germany
    venue_id: 'v003',
    group_id: MOCK_GROUPS[5].id,
    round: 'group',
    scheduled_at: '2026-06-14T19:00:00Z',
    status: 'scheduled',
    home_score: null,
    away_score: null,
    match_day: 1,
    created_at: '2025-01-01T00:00:00Z',
  },
  {
    id: 'm005',
    competition_id: MOCK_COMPETITION.id,
    home_team_id: 't017', // Spain
    away_team_id: 't020', // Netherlands
    venue_id: 'v005',
    group_id: MOCK_GROUPS[4].id,
    round: 'group',
    scheduled_at: '2026-06-15T19:00:00Z',
    status: 'scheduled',
    home_score: null,
    away_score: null,
    match_day: 1,
    created_at: '2025-01-01T00:00:00Z',
  },
];

export const MOCK_STANDINGS: GroupStanding[] = MOCK_GROUPS.flatMap((group) =>
  getTeamsByGroup(group.id).map((team, pos) => ({
    id: `s-${group.id}-${team.id}`,
    group_id: group.id,
    team_id: team.id,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goals_for: 0,
    goals_against: 0,
    goal_difference: 0,
    points: 0,
    position: pos + 1,
    created_at: '2025-01-01T00:00:00Z',
  }))
);

// Joined shapes used by hooks
const teamById = (id: string): Team =>
  MOCK_TEAMS.find((t) => t.id === id) ?? MOCK_TEAMS[0];
const venueById = (id: string | null): Venue | null =>
  id ? (MOCK_VENUES.find((v) => v.id === id) ?? null) : null;
const groupById = (id: string | null): Group | null =>
  id ? (MOCK_GROUPS.find((g) => g.id === id) ?? null) : null;

export const MOCK_MATCHES_WITH_RELATIONS: MatchWithRelations[] = MOCK_MATCHES.map((m) => ({
  ...m,
  home_team: teamById(m.home_team_id),
  away_team: teamById(m.away_team_id),
  venue: venueById(m.venue_id),
  group: groupById(m.group_id),
}));

export const MOCK_STANDINGS_WITH_TEAMS: GroupStandingWithTeam[] = MOCK_STANDINGS.map((s) => ({
  ...s,
  team: teamById(s.team_id),
}));

export const isMockMode = process.env.EXPO_PUBLIC_APP_ENV === 'development';
