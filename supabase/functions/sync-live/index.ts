import { buildRegistry } from '../_shared/registry.ts';
import { getServiceClient, isAuthorized, writeSyncLog } from '../_shared/db.ts';

// Live window: active when any match has status='live' or kickoff is within 3h
async function isLiveWindowActive(supabase: ReturnType<typeof getServiceClient>): Promise<boolean> {
  const threeHoursAhead = new Date(Date.now() + 3 * 3_600_000).toISOString();
  const { count } = await supabase
    .from('matches')
    .select('*', { count: 'exact', head: true })
    .or(`status.eq.live,and(status.eq.scheduled,scheduled_at.lte.${threeHoursAhead})`) as { count: number | null };
  return (count ?? 0) > 0;
}

Deno.serve(async (req) => {
  if (!isAuthorized(req)) return new Response('Unauthorized', { status: 401 });

  const supabase = getServiceClient();
  const start = Date.now();

  try {
    // Gate: skip expensive API call outside live windows
    const active = await isLiveWindowActive(supabase);
    if (!active) {
      return new Response(JSON.stringify({ skipped: true, reason: 'no live window' }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const registry = buildRegistry();
    const provider = registry.getActive();

    const competitionExtId = Deno.env.get('FOOTBALL_WC_LEAGUE_ID') ?? 'WC';
    const liveFixtures = await provider.getLiveMatches(competitionExtId);

    const errors: string[] = [];
    let synced = 0;

    for (const f of liveFixtures) {
      const { data: match } = await supabase
        .from('matches')
        .select('id')
        .eq('external_id', f.externalId)
        .maybeSingle() as unknown as { data: { id: string } | null };

      if (!match) {
        errors.push(`No DB match for external_id=${f.externalId}`);
        continue;
      }

      const { error } = await supabase.from('matches').update({
        status:     f.status,
        home_score: f.homeScore,
        away_score: f.awayScore,
      }).eq('id', match.id);

      if (error) errors.push(error.message);
      else synced++;
    }

    const result = { source: 'sync-live', entityType: 'matches', recordsSynced: synced, errors, durationMs: Date.now() - start };
    await writeSyncLog(supabase, result);

    return new Response(JSON.stringify({ liveMatches: liveFixtures.length, synced, errors: errors.length }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await writeSyncLog(supabase, { source: 'sync-live', entityType: 'matches', recordsSynced: 0, errors: [message], durationMs: Date.now() - start });
    return new Response(JSON.stringify({ error: message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
});
