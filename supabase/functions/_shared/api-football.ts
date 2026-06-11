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

const BASE_URL = 'https://v3.football.api-sports.io';
const TIMEOUT_MS = 10_000;

// ── Status mapping ──────────────────────────────────────────────────────────
const STATUS_MAP: Record<string, MatchStatusNormalized> = {
  NS:   'scheduled',
  TBD:  'scheduled',
  '1H': 'live', HT: 'live', '2H': 'live', ET: 'live', BT: 'live',
  P:    'live', INT: 'live', LIVE: 'live',
  FT:   'finished', AET: 'finished', PEN: 'finished',
  PST:  'postponed',
  CANC: 'cancelled', ABD: 'cancelled', AWD: 'cancelled', WO: 'cancelled',
};

function normalizeStatus(raw: string): MatchStatusNormalized {
  return STATUS_MAP[raw] ?? 'scheduled';
}

function toNormalizedFixture(f: ApiFixture): NormalizedFixture {
  return {
    externalId:            String(f.fixture.id),
    homeTeamExternalId:    String(f.teams.home.id),
    awayTeamExternalId:    String(f.teams.away.id),
    venueExternalId:       f.fixture.venue?.id ? String(f.fixture.venue.id) : undefined,
    kickoffAt:             new Date(f.fixture.date),
    status:                normalizeStatus(f.fixture.status.short),
    round:                 f.league.round ?? 'Group Stage',
    homeScore:             f.goals.home ?? null,
    awayScore:             f.goals.away ?? null,
  };
}

// ── Types returned by API-Football ──────────────────────────────────────────
interface ApiFixture {
  fixture: { id: number; date: string; status: { short: string }; venue?: { id?: number } };
  league:  { round: string };
  teams:   { home: { id: number; name: string }; away: { id: number; name: string } };
  goals:   { home: number | null; away: number | null };
}

interface ApiEvent {
  team: { id: number };
  player: { id: number; name: string };
  time: { elapsed: number | null };
  detail: string; // 'Normal Goal', 'Penalty', 'Own Goal'
  type: string;   // 'Goal', 'Card', 'subst', ...
}

interface ApiStanding {
  team: { id: number };
  group: string;
  rank: number;
  all: { played: number; win: number; draw: number; lose: number; goals: { for: number; against: number } };
  goalsDiff: number;
  points: number;
}

// ── Provider implementation ─────────────────────────────────────────────────
export class ApiFootballProvider implements FootballDataProvider {
  readonly name = 'api-football';

  constructor(private readonly apiKey: string) {}

  private async fetch<T>(path: string): Promise<T> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(`${BASE_URL}${path}`, {
        headers: { 'x-apisports-key': this.apiKey },
        signal: ctrl.signal,
      });

      if (res.status === 429) throw new Error(`RATE_LIMITED: retry-after=${res.headers.get('x-ratelimit-requests-reset')}`);
      if (res.status === 401) throw new Error('AUTH_FAILED: invalid API key');
      if (res.status === 404) throw new Error(`NOT_FOUND: ${path}`);
      if (res.status >= 500) throw new Error(`SERVER_ERROR: ${res.status}`);

      const json = await res.json() as { response: T; errors: unknown };
      if (Array.isArray(json.errors) && json.errors.length > 0) {
        throw new Error(`API_ERROR: ${JSON.stringify(json.errors)}`);
      }
      return json.response;
    } finally {
      clearTimeout(timer);
    }
  }

  async getFixtures(opts: FixtureQuery): Promise<NormalizedFixture[]> {
    const params = new URLSearchParams({
      league: opts.competitionExternalId,
      season: String(opts.season),
      timezone: 'UTC',
    });
    if (opts.fromDate) params.set('from', opts.fromDate.toISOString().slice(0, 10));
    if (opts.toDate)   params.set('to',   opts.toDate.toISOString().slice(0, 10));

    const statuses = Array.isArray(opts.status) ? opts.status : opts.status ? [opts.status] : [];
    if (statuses.length > 0) {
      // API-Football uses short status codes; map back
      const apiCodes = statuses.flatMap((s) =>
        Object.entries(STATUS_MAP).filter(([, v]) => v === s).map(([k]) => k)
      );
      params.set('status', [...new Set(apiCodes)].join('-'));
    }

    console.log(`[api-football] GET /fixtures?${params}`);
    const data = await this.fetch<ApiFixture[]>(`/fixtures?${params}`);
    console.log(`[api-football] /fixtures returned ${data.length} items`);
    return data.map(toNormalizedFixture);
  }

  async getResult(externalMatchId: string): Promise<NormalizedResult | null> {
    const data = await this.fetch<ApiFixture[]>(`/fixtures?id=${externalMatchId}`);
    if (data.length === 0) return null;
    const f = data[0];

    const events = await this.getScorers(externalMatchId);
    const home = f.goals.home ?? 0;
    const away = f.goals.away ?? 0;

    return {
      externalId: String(f.fixture.id),
      homeScore:  home,
      awayScore:  away,
      winner:     home > away ? 'home' : away > home ? 'away' : 'draw',
      scorers:    events,
      finishedAt: new Date(f.fixture.date),
    };
  }

  async getStandings(competitionExternalId: string, season: number): Promise<NormalizedStanding[]> {
    const data = await this.fetch<Array<{ league: { standings: ApiStanding[][] } }>>(
      `/standings?league=${competitionExternalId}&season=${season}`,
    );
    if (data.length === 0) return [];
    const groups = data[0].league.standings;
    return groups.flatMap((group) =>
      group.map((s): NormalizedStanding => ({
        teamExternalId: String(s.team.id),
        groupName:      s.group,
        position:       s.rank,
        played:         s.all.played,
        won:            s.all.win,
        drawn:          s.all.draw,
        lost:           s.all.lose,
        goalsFor:       s.all.goals.for,
        goalsAgainst:   s.all.goals.against,
        goalDifference: s.goalsDiff,
        points:         s.points,
      })),
    );
  }

  async getScorers(externalMatchId: string): Promise<NormalizedScorer[]> {
    const events = await this.fetch<ApiEvent[]>(`/fixtures/events?fixture=${externalMatchId}`);
    return events
      .filter((e) => e.type === 'Goal')
      .map((e): NormalizedScorer => ({
        playerExternalId: String(e.player.id),
        teamExternalId:   String(e.team.id),
        playerName:       e.player.name,
        minute:           e.time.elapsed,
        isPenalty:        e.detail === 'Penalty',
        isOwnGoal:        e.detail === 'Own Goal',
      }));
  }

  async getLiveMatches(competitionExternalId: string): Promise<NormalizedFixture[]> {
    const data = await this.fetch<ApiFixture[]>(`/fixtures?live=all&league=${competitionExternalId}`);
    return data.map(toNormalizedFixture);
  }

  async healthCheck(): Promise<ProviderHealth> {
    const start = Date.now();
    try {
      await this.fetch<unknown>('/status');
      return { healthy: true, latencyMs: Date.now() - start };
    } catch (err) {
      return { healthy: false, latencyMs: Date.now() - start, error: String(err) };
    }
  }
}
