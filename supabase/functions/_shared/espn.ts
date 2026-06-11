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

const BASE_URL = 'https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world';
const STANDINGS_URL = 'https://site.api.espn.com/apis/v2/sports/soccer/fifa.world/standings';
const TIMEOUT_MS = 12_000;

const STATUS_MAP: Record<string, MatchStatusNormalized> = {
  STATUS_SCHEDULED:   'scheduled',
  STATUS_TIMED:       'scheduled',
  STATUS_IN_PROGRESS: 'live',
  STATUS_HALFTIME:    'live',
  STATUS_FINAL:       'finished',
  STATUS_FULL_TIME:   'finished',
  STATUS_FT:          'finished',
  STATUS_POSTPONED:   'postponed',
  STATUS_CANCELED:    'cancelled',
  STATUS_CANCELLED:   'cancelled',
  STATUS_ABANDONED:   'cancelled',
};

function formatDateStr(d: Date): string {
  return d.toISOString().slice(0, 10).replace(/-/g, '');
}

function normalizeStage(slug: string): string {
  const s = (slug ?? '').toLowerCase();
  if (s.includes('group'))   return 'group';
  if (s.includes('32'))      return 'round_of_32';
  if (s.includes('16'))      return 'round_of_16';
  if (s.includes('quarter')) return 'quarter_final';
  if (s.includes('semi'))    return 'semi_final';
  if (s.includes('third'))   return 'third_place';
  if (s.includes('final'))   return 'final';
  return 'group';
}

interface EspnTeam {
  id: string;
  abbreviation: string;
  displayName: string;
}

interface EspnCompetitor {
  homeAway: 'home' | 'away';
  team: EspnTeam;
  score: string;
}

interface EspnEvent {
  id: string;
  date: string;
  season: { slug: string };
  competitions: Array<{
    status: { type: { name: string } };
    competitors: EspnCompetitor[];
    venue?: { fullName?: string };
  }>;
}

interface EspnStandingEntry {
  team: EspnTeam;
  stats: Array<{ name: string; value: number }>;
}

interface EspnStandingGroup {
  name: string;
  standings: { entries: EspnStandingEntry[] };
}

function parseScore(s: string): number | null {
  const n = parseInt(s, 10);
  return isNaN(n) ? null : n;
}

function toNormalizedFixture(e: EspnEvent): NormalizedFixture {
  const comp = e.competitions[0];
  const home = comp.competitors.find((c) => c.homeAway === 'home')!;
  const away = comp.competitors.find((c) => c.homeAway === 'away')!;
  const status: MatchStatusNormalized = STATUS_MAP[comp.status.type.name] ?? 'scheduled';

  return {
    externalId:         e.id,
    homeTeamExternalId: home.team.id,
    homeTeamName:       home.team.displayName,
    homeTeamTla:        home.team.abbreviation,
    awayTeamExternalId: away.team.id,
    awayTeamName:       away.team.displayName,
    awayTeamTla:        away.team.abbreviation,
    kickoffAt:          new Date(e.date),
    status,
    round:              normalizeStage(e.season?.slug ?? 'group'),
    homeScore:          status === 'finished' ? parseScore(home.score) : null,
    awayScore:          status === 'finished' ? parseScore(away.score) : null,
  };
}

export class EspnProvider implements FootballDataProvider {
  readonly name = 'espn';

  private async fetch<T>(url: string): Promise<T> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'GoalGuess/1.0' },
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`ESPN HTTP ${res.status} for ${url}`);
      return await res.json() as T;
    } finally {
      clearTimeout(timer);
    }
  }

  async getFixtures(opts: FixtureQuery): Promise<NormalizedFixture[]> {
    const from = opts.fromDate ? formatDateStr(opts.fromDate) : '20260611';
    const to   = opts.toDate   ? formatDateStr(opts.toDate)   : '20260719';
    const data = await this.fetch<{ events?: EspnEvent[] }>(
      `${BASE_URL}/scoreboard?dates=${from}-${to}`,
    );
    return (data.events ?? []).map(toNormalizedFixture);
  }

  async getLiveMatches(_competitionExternalId: string): Promise<NormalizedFixture[]> {
    const today = formatDateStr(new Date());
    const data = await this.fetch<{ events?: EspnEvent[] }>(
      `${BASE_URL}/scoreboard?dates=${today}`,
    );
    return (data.events ?? []).map(toNormalizedFixture).filter((f) => f.status === 'live');
  }

  async getResult(externalMatchId: string): Promise<NormalizedResult | null> {
    const data = await this.fetch<{
      header?: { competitions?: Array<{ competitors: EspnCompetitor[]; status: { type: { name: string } } }> };
    }>(`${BASE_URL}/summary?event=${externalMatchId}`);

    const comp = data?.header?.competitions?.[0];
    if (!comp) return null;

    const home = comp.competitors.find((c) => c.homeAway === 'home');
    const away = comp.competitors.find((c) => c.homeAway === 'away');
    if (!home || !away) return null;

    const hs = parseScore(home.score) ?? 0;
    const as_ = parseScore(away.score) ?? 0;

    return {
      externalId: externalMatchId,
      homeScore:  hs,
      awayScore:  as_,
      winner:     hs > as_ ? 'home' : as_ > hs ? 'away' : 'draw',
      scorers:    [],
      finishedAt: new Date(),
    };
  }

  async getStandings(_competitionExternalId: string, _season: number): Promise<NormalizedStanding[]> {
    const data = await this.fetch<{ children?: EspnStandingGroup[] }>(STANDINGS_URL);

    return (data.children ?? []).flatMap((group) => {
      const entries = group.standings?.entries ?? [];
      return entries.map((entry): NormalizedStanding => {
        const stat = (name: string) => entry.stats.find((s) => s.name === name)?.value ?? 0;
        return {
          teamExternalId: entry.team.id,
          teamName:       entry.team.displayName,
          teamTla:        entry.team.abbreviation,
          groupName:      group.name,
          position:       stat('rank'),
          played:         stat('gamesPlayed'),
          won:            stat('wins'),
          drawn:          stat('ties'),
          lost:           stat('losses'),
          goalsFor:       stat('pointsFor'),
          goalsAgainst:   stat('pointsAgainst'),
          goalDifference: stat('pointDifferential'),
          points:         stat('points'),
        };
      });
    });
  }

  async getScorers(_externalMatchId: string): Promise<NormalizedScorer[]> {
    return [];
  }

  async healthCheck(): Promise<ProviderHealth> {
    const start = Date.now();
    try {
      await this.fetch<unknown>(`${BASE_URL}/scoreboard`);
      return { healthy: true, latencyMs: Date.now() - start };
    } catch (err) {
      return { healthy: false, latencyMs: Date.now() - start, error: String(err) };
    }
  }
}
