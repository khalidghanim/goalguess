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
  return auth === `Bearer ${serviceKey}` || (!!cronSecret && secret === cronSecret);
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

// ── Match upsert ─────────────────────────────────────────────────────────────
export async function upsertFixtures(
  supabase: ReturnType<typeof getServiceClient>,
  fixtures: NormalizedFixture[],
  competitionId: string,
): Promise<{ synced: number; errors: string[] }> {
  const errors: string[] = [];
  let synced = 0;

  for (const f of fixtures) {
    // Resolve team IDs
    const { data: homeTeam } = await supabase
      .from('teams').select('id').eq('external_id', f.homeTeamExternalId).maybeSingle();
    const { data: awayTeam } = await supabase
      .from('teams').select('id').eq('external_id', f.awayTeamExternalId).maybeSingle();

    if (!homeTeam || !awayTeam) {
      errors.push(`Team mapping missing for fixture ${f.externalId}: home=${f.homeTeamExternalId} away=${f.awayTeamExternalId}`);
      continue;
    }

    let venueId: string | null = null;
    if (f.venueExternalId) {
      const { data: venue } = await supabase
        .from('venues').select('id').eq('external_id', f.venueExternalId).maybeSingle();
      venueId = venue?.id ?? null;
    }

    const round = normalizeRound(f.round);

    const { error } = await supabase.from('matches').upsert(
      {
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
      },
      { onConflict: 'external_id' },
    );

    if (error) {
      errors.push(`Fixture ${f.externalId}: ${error.message}`);
    } else {
      synced++;
    }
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
    const { data: team } = await supabase
      .from('teams').select('id, group_id').eq('external_id', s.teamExternalId).maybeSingle();

    if (!team?.group_id) {
      errors.push(`Team ${s.teamExternalId} has no group mapping`);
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
