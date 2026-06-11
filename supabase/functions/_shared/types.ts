// ── Provider-agnostic normalized types ───────────────────────────────────────

export type MatchStatusNormalized = 'scheduled' | 'live' | 'finished' | 'postponed' | 'cancelled';

export interface FixtureQuery {
  competitionExternalId: string;
  season: number;
  status?: MatchStatusNormalized | MatchStatusNormalized[];
  fromDate?: Date;
  toDate?: Date;
}

export interface NormalizedFixture {
  externalId: string;
  homeTeamExternalId: string;
  homeTeamName?: string;
  homeTeamTla?: string;
  awayTeamExternalId: string;
  awayTeamName?: string;
  awayTeamTla?: string;
  venueExternalId?: string;
  kickoffAt: Date;
  status: MatchStatusNormalized;
  round: string;
  homeScore: number | null;
  awayScore: number | null;
}

export interface NormalizedScorer {
  playerExternalId: string;
  teamExternalId: string;
  playerName: string;
  minute: number | null;
  isPenalty: boolean;
  isOwnGoal: boolean;
}

export interface NormalizedResult {
  externalId: string;
  homeScore: number;
  awayScore: number;
  winner: 'home' | 'away' | 'draw';
  scorers: NormalizedScorer[];
  finishedAt: Date;
}

export interface NormalizedStanding {
  teamExternalId: string;
  teamName?: string;
  teamTla?: string;
  groupName: string;
  position: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface ProviderHealth {
  healthy: boolean;
  rateLimit?: { remaining: number; resetAt: Date };
  latencyMs?: number;
  error?: string;
}

// ── Core provider interface ────────────────────────────────────────────────

export interface FootballDataProvider {
  readonly name: string;
  getFixtures(opts: FixtureQuery): Promise<NormalizedFixture[]>;
  getResult(externalMatchId: string): Promise<NormalizedResult | null>;
  getStandings(competitionExternalId: string, season: number): Promise<NormalizedStanding[]>;
  getScorers(externalMatchId: string): Promise<NormalizedScorer[]>;
  getLiveMatches(competitionExternalId: string): Promise<NormalizedFixture[]>;
  healthCheck(): Promise<ProviderHealth>;
}

// ── Sync result type ──────────────────────────────────────────────────────

export interface SyncResult {
  source: string;
  entityType: string;
  recordsSynced: number;
  errors: string[];
  durationMs: number;
}
