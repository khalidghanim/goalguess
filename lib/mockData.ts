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

// Venue IDs: d1000000-0000-0000-0000-000000000001 … 000016 (match migration 009)
function vId(n: number): string {
  return `d1000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
}

export const MOCK_VENUES: Venue[] = [
  { id: vId(1),  name: 'MetLife Stadium',         city: 'East Rutherford', country: 'USA',    capacity: 82500, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(2),  name: 'AT&T Stadium',             city: 'Arlington',       country: 'USA',    capacity: 80000, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(3),  name: 'SoFi Stadium',             city: 'Inglewood',       country: 'USA',    capacity: 70240, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(4),  name: "Levi's Stadium",           city: 'Santa Clara',     country: 'USA',    capacity: 68500, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(5),  name: 'GEHA Field at Arrowhead Stadium', city: 'Kansas City', country: 'USA',    capacity: 76416, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(6),  name: 'NRG Stadium',              city: 'Houston',         country: 'USA',    capacity: 72220, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(7),  name: 'Lincoln Financial Field',  city: 'Philadelphia',    country: 'USA',    capacity: 69796, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(8),  name: 'Lumen Field',              city: 'Seattle',         country: 'USA',    capacity: 68740, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(9),  name: 'Hard Rock Stadium',        city: 'Miami Gardens',   country: 'USA',    capacity: 64767, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(10), name: 'Mercedes-Benz Stadium',    city: 'Atlanta',         country: 'USA',    capacity: 71000, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(11), name: 'Gillette Stadium',         city: 'Foxborough',      country: 'USA',    capacity: 65878, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(12), name: 'BC Place',                 city: 'Vancouver',       country: 'Canada', capacity: 54500, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(13), name: 'BMO Field',                city: 'Toronto',         country: 'Canada', capacity: 30000, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(14), name: 'Estadio Banorte',           city: 'Monterrey',       country: 'Mexico', capacity: 35000, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(15), name: 'Estadio BBVA',             city: 'Monterrey',       country: 'Mexico', capacity: 53500, created_at: '2025-01-01T00:00:00Z' },
  { id: vId(16), name: 'Estadio Akron',            city: 'Guadalajara',     country: 'Mexico', capacity: 49850, created_at: '2025-01-01T00:00:00Z' },
];

// 48 teams — order matches DB IDs c…001–048 from migration 011
const TEAM_DATA: [string, string, string][] = [
  // [name, short_name, groupIndex (0-based A=0 … L=11)]
  // Group A
  ['Mexico', 'MEX', '0'], ['Czechia', 'CZE', '0'], ['South Korea', 'KOR', '0'], ['South Africa', 'RSA', '0'],
  // Group B
  ['Canada', 'CAN', '1'], ['Bosnia-Herzegovina', 'BIH', '1'], ['Switzerland', 'SUI', '1'], ['Qatar', 'QAT', '1'],
  // Group C
  ['Brazil', 'BRA', '2'], ['Scotland', 'SCO', '2'], ['Haiti', 'HAI', '2'], ['Morocco', 'MAR', '2'],
  // Group D
  ['Paraguay', 'PAR', '3'], ['Türkiye', 'TUR', '3'], ['Australia', 'AUS', '3'], ['United States', 'USA', '3'],
  // Group E
  ['Ecuador', 'ECU', '4'], ['Germany', 'GER', '4'], ['Ivory Coast', 'CIV', '4'], ['Curaçao', 'CUW', '4'],
  // Group F
  ['Netherlands', 'NED', '5'], ['Sweden', 'SWE', '5'], ['Japan', 'JPN', '5'], ['Tunisia', 'TUN', '5'],
  // Group G
  ['Belgium', 'BEL', '6'], ['Iran', 'IRN', '6'], ['Egypt', 'EGY', '6'], ['New Zealand', 'NZL', '6'],
  // Group H
  ['Spain', 'ESP', '7'], ['Uruguay', 'URU', '7'], ['Saudi Arabia', 'KSA', '7'], ['Cape Verde', 'CPV', '7'],
  // Group I
  ['Norway', 'NOR', '8'], ['France', 'FRA', '8'], ['Senegal', 'SEN', '8'], ['Iraq', 'IRQ', '8'],
  // Group J
  ['Argentina', 'ARG', '9'], ['Austria', 'AUT', '9'], ['Algeria', 'ALG', '9'], ['Jordan', 'JOR', '9'],
  // Group K
  ['Colombia', 'COL', '10'], ['Portugal', 'POR', '10'], ['Uzbekistan', 'UZB', '10'], ['Congo DR', 'COD', '10'],
  // Group L
  ['England', 'ENG', '11'], ['Croatia', 'CRO', '11'], ['Panama', 'PAN', '11'], ['Ghana', 'GHA', '11'],
];

// Team IDs: c1000000-0000-0000-0000-000000000001 … 000048 (match migration 009)
export const MOCK_TEAMS: Team[] = TEAM_DATA.map(([name, short_name, groupIdx], i) => ({
  id: `c1000000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`,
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

// Match IDs mirror migration 010 (f1000000-…) so dev mode stays in sync with DB
function mId(n: number): string {
  return `f1000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
}
function tId(n: number): string {
  return `c1000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
}

// Sample group-stage matches — mirrors migration 011 (enough to populate a UI)
export const MOCK_MATCHES: Match[] = [
  {
    id: mId(1),
    competition_id: MOCK_COMPETITION.id,
    home_team_id: tId(1),  // Mexico
    away_team_id: tId(4),  // South Africa
    venue_id: vId(14),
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
    id: mId(2),
    competition_id: MOCK_COMPETITION.id,
    home_team_id: tId(3),  // South Korea
    away_team_id: tId(2),  // Czechia
    venue_id: vId(16),
    group_id: MOCK_GROUPS[0].id,
    round: 'group',
    scheduled_at: '2026-06-12T02:00:00Z',
    status: 'scheduled',
    home_score: null,
    away_score: null,
    match_day: 1,
    created_at: '2025-01-01T00:00:00Z',
  },
  {
    id: mId(3),
    competition_id: MOCK_COMPETITION.id,
    home_team_id: tId(5),  // Canada
    away_team_id: tId(6),  // Bosnia-Herzegovina
    venue_id: vId(13),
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
    id: mId(22),
    competition_id: MOCK_COMPETITION.id,
    home_team_id: tId(45), // England
    away_team_id: tId(46), // Croatia
    venue_id: vId(2),
    group_id: MOCK_GROUPS[11].id,
    round: 'group',
    scheduled_at: '2026-06-17T20:00:00Z',
    status: 'scheduled',
    home_score: null,
    away_score: null,
    match_day: 1,
    created_at: '2025-01-01T00:00:00Z',
  },
  {
    id: mId(19),
    competition_id: MOCK_COMPETITION.id,
    home_team_id: tId(37), // Argentina
    away_team_id: tId(39), // Algeria
    venue_id: vId(5),
    group_id: MOCK_GROUPS[9].id,
    round: 'group',
    scheduled_at: '2026-06-17T01:00:00Z',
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
