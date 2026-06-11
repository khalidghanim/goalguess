import type {
  FootballDataProvider,
  FixtureQuery,
  NormalizedFixture,
  NormalizedResult,
  NormalizedScorer,
  NormalizedStanding,
  ProviderHealth,
  MatchStatusNormalized,
} from './types.ts';

const BASE_URL = 'https://api.football-data.org/v4';
const TIMEOUT_MS = 12_000;

// ── Status mapping ───────────────────────────────────────────────────────────
const STATUS_MAP: Record<string, MatchStatusNormalized> = {
  SCHEDULED:  'scheduled',
  TIMED:      'scheduled',
  IN_PLAY:    'live',
  PAUSED:     'live',
  FINISHED:   'finished',
  POSTPONED:  'postponed',
  CANCELLED:  'cancelled',
  SUSPENDED:  'cancelled',
};

function normalizeStatus(raw: string): MatchStatusNormalized {
  return STATUS_MAP[raw] ?? 'scheduled';
}

// Stage from API → internal round value
function normalizeStage(stage: string): string {
  const s = stage.toUpperCase();
  if (s.includes('GROUP'))        return 'group';
  if (s.includes('32'))           return 'round_of_32';
  if (s.includes('16'))           return 'round_of_16';
  if (s.includes('QUARTER'))      return 'quarter_final';
  if (s.includes('SEMI'))         return 'semi_final';
  if (s.includes('THIRD'))        return 'third_place';
  if (s.includes('FINAL'))        return 'final';
  return 'group';
}

// Internal status → football-data.org status codes
const STATUS_TO_API: Record<MatchStatusNormalized, string> = {
  scheduled: 'SCHEDULED,TIMED',
  live:      'IN_PLAY,PAUSED',
  finished:  'FINISHED',
  postponed: 'POSTPONED',
  cancelled: 'CANCELLED,SUSPENDED',
};

// ── API response types ───────────────────────────────────────────────────────
interface ApiTeam {
  id: number;
  name: string;
  shortName: string;
  tla: string;
  crest: string;
}

interface ApiScore {
  winner: string | null;
  fullTime: { home: number | null; away: number | null };
}

interface ApiMatch {
  id: number;
  utcDate: string;
  status: string;
  matchday: number | null;
  stage: string;
  group: string | null;
  homeTeam: ApiTeam;
  awayTeam: ApiTeam;
  score: ApiScore;
  venue?: string;
}

interface ApiStandingRow {
  position: number;
  team: ApiTeam;
  playedGames: number;
  won: number;
  draw: number;
  lost: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
}

interface ApiStandingGroup {
  stage: string;
  type: string;
  group: string | null;
  table: ApiStandingRow[];
}

// ── Normaliser helpers ───────────────────────────────────────────────────────
function toNormalizedFixture(m: ApiMatch): NormalizedFixture {
  return {
    externalId:         String(m.id),
    homeTeamExternalId: String(m.homeTeam.id),
    homeTeamName:       m.homeTeam.name,
    homeTeamTla:        m.homeTeam.tla,
    awayTeamExternalId: String(m.awayTeam.id),
    awayTeamName:       m.awayTeam.name,
    awayTeamTla:        m.awayTeam.tla,
    kickoffAt:          new Date(m.utcDate),
    status:             normalizeStatus(m.status),
    round:              normalizeStage(m.stage),
    homeScore:          m.score.fullTime.home ?? null,
    awayScore:          m.score.fullTime.away ?? null,
  };
}

// ── Provider ─────────────────────────────────────────────────────────────────
export class FootballDataOrgProvider implements FootballDataProvider {
  readonly name = 'football-data-org';

  constructor(private readonly apiKey: string) {}

  private async fetch<T>(path: string): Promise<T> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(`${BASE_URL}${path}`, {
        headers: { 'X-Auth-Token': this.apiKey },
        signal: ctrl.signal,
      });

      if (res.status === 429) {
        const reset = res.headers.get('X-RequestCounter-Reset') ?? 'unknown';
        throw new Error(`RATE_LIMITED: resets in ${reset}s`);
      }
      if (res.status === 400 || res.status === 403) throw new Error('AUTH_FAILED: invalid API key or restricted competition');
      if (res.status === 404) throw new Error(`NOT_FOUND: ${path}`);
      if (!res.ok) throw new Error(`HTTP_ERROR: ${res.status}`);

      return await res.json() as T;
    } finally {
      clearTimeout(timer);
    }
  }

  async getFixtures(opts: FixtureQuery): Promise<NormalizedFixture[]> {
    const params = new URLSearchParams({ season: String(opts.season) });

    if (opts.fromDate) params.set('dateFrom', opts.fromDate.toISOString().slice(0, 10));
    if (opts.toDate)   params.set('dateTo',   opts.toDate.toISOString().slice(0, 10));

    if (opts.status) {
      const statuses = Array.isArray(opts.status) ? opts.status : [opts.status];
      const apiCodes = [...new Set(statuses.map((s) => STATUS_TO_API[s]))].join(',');
      params.set('status', apiCodes);
    }

    const data = await this.fetch<{ matches: ApiMatch[] }>(
      `/competitions/${opts.competitionExternalId}/matches?${params}`,
    );
    return (data.matches ?? []).map(toNormalizedFixture);
  }

  async getResult(externalMatchId: string): Promise<NormalizedResult | null> {
    const data = await this.fetch<ApiMatch>(`/matches/${externalMatchId}`);
    if (!data) return null;

    const home = data.score.fullTime.home ?? 0;
    const away = data.score.fullTime.away ?? 0;

    return {
      externalId: String(data.id),
      homeScore:  home,
      awayScore:  away,
      winner:     home > away ? 'home' : away > home ? 'away' : 'draw',
      scorers:    [],
      finishedAt: new Date(data.utcDate),
    };
  }

  async getStandings(competitionExternalId: string, season: number): Promise<NormalizedStanding[]> {
    const data = await this.fetch<{ standings: ApiStandingGroup[] }>(
      `/competitions/${competitionExternalId}/standings?season=${season}`,
    );

    return (data.standings ?? [])
      .filter((g) => g.type === 'TOTAL')
      .flatMap((g) =>
        (g.table ?? []).map((row): NormalizedStanding => ({
          teamExternalId: String(row.team.id),
          teamName:       row.team.name,
          teamTla:        row.team.tla,
          groupName:      g.group ?? 'Unknown',
          position:       row.position,
          played:         row.playedGames,
          won:            row.won,
          drawn:          row.draw,
          lost:           row.lost,
          goalsFor:       row.goalsFor,
          goalsAgainst:   row.goalsAgainst,
          goalDifference: row.goalDifference,
          points:         row.points,
        }))
      );
  }

  // Goal events not available on free tier — return empty
  async getScorers(_externalMatchId: string): Promise<NormalizedScorer[]> {
    return [];
  }

  async getLiveMatches(competitionExternalId: string): Promise<NormalizedFixture[]> {
    const data = await this.fetch<{ matches: ApiMatch[] }>(
      `/competitions/${competitionExternalId}/matches?status=IN_PLAY,PAUSED`,
    );
    return (data.matches ?? []).map(toNormalizedFixture);
  }

  async healthCheck(): Promise<ProviderHealth> {
    const start = Date.now();
    try {
      await this.fetch<unknown>('/competitions/WC');
      return { healthy: true, latencyMs: Date.now() - start };
    } catch (err) {
      return { healthy: false, latencyMs: Date.now() - start, error: String(err) };
    }
  }
}
