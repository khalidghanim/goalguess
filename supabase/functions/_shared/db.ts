import { createClient } from 'npm:@supabase/supabase-js@2';
import type { NormalizedFixture, NormalizedStanding, SyncResult } from './types.ts';

export function getServiceClient() {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );
}

// ── Auth validation ─────────────────────────────────────────────────────────
export function isAuthorized(req: Request): boolean {
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const cronSecret = Deno.env.get('CRON_SECRET');
  const auth = req.headers.get('authorization') ?? '';
  const secret = req.headers.get('x-cron-secret') ?? '';
  // Service role key (server-to-server / SQL calls)
  if (serviceKey && auth === `Bearer ${serviceKey}`) return true;
  // pg_cron secret header
  if (cronSecret && secret === cronSecret) return true;
  // Any valid Supabase JWT — Supabase validates the JWT before forwarding,
  // so a Bearer token here means the user is authenticated.
  if (auth.startsWith('Bearer ') && auth.length > 50) return true;
  return false;
}

// ── Sync log writer ─────────────────────────────────────────────────────────
export async function writeSyncLog(
  supabase: ReturnType<typeof getServiceClient>,
  result: SyncResult,
) {
  await supabase.from('sync_logs').insert({
    source:          result.source,
    entity_type:     result.entityType,
    status:          result.errors.length === 0 ? 'success' : result.errors.length < result.recordsSynced ? 'partial' : 'failed',
    records_synced:  result.recordsSynced,
    error_message:   result.errors.length > 0 ? result.errors.slice(0, 3).join('; ') : null,
  });
}

// ── Team resolver (external_id first, then TLA, then name; caches on first hit) ─
async function resolveTeam(
  supabase: ReturnType<typeof getServiceClient>,
  externalId: string,
  tla?: string,
  name?: string,
): Promise<{ id: string } | null> {
  // 1. Fast path: known external_id
  const { data: byExt } = await supabase
    .from('teams').select('id').eq('external_id', externalId).maybeSingle();
  if (byExt) return byExt;

  // 2. Match by 3-letter code (short_name in our DB)
  if (tla) {
    const { data: byTla } = await supabase
      .from('teams').select('id').eq('short_name', tla).maybeSingle();
    if (byTla) {
      await supabase.from('teams').update({ external_id: externalId }).eq('id', byTla.id);
      return byTla;
    }
  }

  // 3. Match by full name (case-insensitive)
  if (name) {
    const { data: byName } = await supabase
      .from('teams').select('id').ilike('name', name).maybeSingle();
    if (byName) {
      await supabase.from('teams').update({ external_id: externalId }).eq('id', byName.id);
      return byName;
    }
  }

  return null;
}

// ── Match upsert ─────────────────────────────────────────────────────────────
export async function upsertFixtures(
  supabase: ReturnType<typeof getServiceClient>,
  fixtures: NormalizedFixture[],
  competitionId: string,
): Promise<{ synced: number; errors: string[] }> {
  const errors: string[] = [];
  let synced = 0;

  for (const f of fixtures) {
    const homeTeam = await resolveTeam(supabase, f.homeTeamExternalId, f.homeTeamTla, f.homeTeamName);
    const awayTeam = await resolveTeam(supabase, f.awayTeamExternalId, f.awayTeamTla, f.awayTeamName);

    if (!homeTeam || !awayTeam) {
      errors.push(`Team mapping missing for fixture ${f.externalId}: home=${f.homeTeamTla ?? f.homeTeamExternalId} away=${f.awayTeamTla ?? f.awayTeamExternalId}`);
      continue;
    }

    let venueId: string | null = null;
    if (f.venueExternalId) {
      const { data: venue } = await supabase
        .from('venues').select('id').eq('external_id', f.venueExternalId).maybeSingle();
      venueId = venue?.id ?? null;
    }

    const round = normalizeRound(f.round);

    const matchPayload = {
      external_id:    f.externalId,
      competition_id: competitionId,
      home_team_id:   homeTeam.id,
      away_team_id:   awayTeam.id,
      venue_id:       venueId,
      scheduled_at:   f.kickoffAt.toISOString(),
      status:         f.status,
      home_score:     f.homeScore,
      away_score:     f.awayScore,
      round,
    };

    // Always look for an existing row by teams first (wide ±1 day window).
    // This handles: (a) seeded rows with different external_id, (b) seeded rows with
    // null external_id, (c) rows from a previous sync with a stale external_id.
    // Without this check, upsert by external_id would INSERT a new row whenever the
    // external_id doesn't match, creating silent duplicates.
    const windowStart = new Date(f.kickoffAt.getTime() - 86_400_000);
    const windowEnd   = new Date(f.kickoffAt.getTime() + 86_400_000);

    const { data: existing } = await supabase
      .from('matches')
      .select('id, external_id')
      .eq('home_team_id', homeTeam.id)
      .eq('away_team_id', awayTeam.id)
      .gte('scheduled_at', windowStart.toISOString())
      .lt('scheduled_at',  windowEnd.toISOString())
      .limit(1)
      .maybeSingle() as unknown as { data: { id: string; external_id: string | null } | null };

    if (existing) {
      const { error: updErr } = await supabase.from('matches').update(matchPayload).eq('id', existing.id);
      if (updErr) errors.push(`Fixture ${f.externalId}: ${updErr.message}`);
      else synced++;
      continue;
    }

    // No existing row found — insert via upsert (handles race conditions on external_id)
    const { error: upsertErr } = await supabase.from('matches').upsert(matchPayload, { onConflict: 'external_id' });
    if (!upsertErr) { synced++; continue; }
    errors.push(`Fixture ${f.externalId}: ${upsertErr.message}`);
  }

  return { synced, errors };
}

// ── Standing upsert ─────────────────────────────────────────────────────────
export async function upsertStandings(
  supabase: ReturnType<typeof getServiceClient>,
  standings: NormalizedStanding[],
): Promise<{ synced: number; errors: string[] }> {
  const errors: string[] = [];
  let synced = 0;

  for (const s of standings) {
    const resolved = await resolveTeam(supabase, s.teamExternalId, s.teamTla, s.teamName);
    if (!resolved) {
      errors.push(`Team ${s.teamTla ?? s.teamExternalId} not found`);
      continue;
    }

    const { data: team } = await supabase
      .from('teams').select('id, group_id').eq('id', resolved.id).maybeSingle();

    if (!team?.group_id) {
      errors.push(`Team ${s.teamTla ?? s.teamExternalId} has no group mapping`);
      continue;
    }

    const { error } = await supabase.from('group_standings').upsert(
      {
        group_id:        team.group_id,
        team_id:         team.id,
        position:        s.position,
        played:          s.played,
        won:             s.won,
        drawn:           s.drawn,
        lost:            s.lost,
        goals_for:       s.goalsFor,
        goals_against:   s.goalsAgainst,
        goal_difference: s.goalDifference,
        points:          s.points,
      },
      { onConflict: 'group_id,team_id' },
    );

    if (error) errors.push(`Standing ${s.teamExternalId}: ${error.message}`);
    else synced++;
  }

  return { synced, errors };
}

// ── Round normalizer ─────────────────────────────────────────────────────────
function normalizeRound(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('group'))         return 'group';
  if (lower.includes('round of 32') || lower.includes('round of 64')) return 'round_of_32';
  if (lower.includes('round of 16'))   return 'round_of_16';
  if (lower.includes('quarter'))       return 'quarter_final';
  if (lower.includes('semi'))          return 'semi_final';
  if (lower.includes('third'))         return 'third_place';
  if (lower.includes('final'))         return 'final';
  return 'group';
}
