import { buildRegistry } from '../_shared/registry.ts';
import { getServiceClient, isAuthorized, upsertFixtures, writeSyncLog } from '../_shared/db.ts';

Deno.serve(async (req) => {
  if (!isAuthorized(req)) return new Response('Unauthorized', { status: 401 });

  const supabase = getServiceClient();
  const start = Date.now();

  try {
    const registry = buildRegistry();
    const provider = registry.getActive();

    const competitionExtId = Deno.env.get('FOOTBALL_WC_LEAGUE_ID') ?? 'WC';
    const season = parseInt(Deno.env.get('FOOTBALL_WC_SEASON') ?? '2026', 10);

    // Resolve internal competition ID
    const { data: competition } = await supabase
      .from('competitions').select('id').eq('external_id', competitionExtId).maybeSingle() as unknown as { data: { id: string } | null };

    if (!competition) {
      const msg = `Competition with external_id=${competitionExtId} not found. Run: UPDATE competitions SET external_id='${competitionExtId}' WHERE year=2026;`;
      await writeSyncLog(supabase, { source: 'sync-matches', entityType: 'matches', recordsSynced: 0, errors: [msg], durationMs: Date.now() - start });
      return new Response(JSON.stringify({ error: msg }), { status: 422, headers: { 'Content-Type': 'application/json' } });
    }

    // Fetch upcoming + scheduled fixtures for the next 30 days
    const now = new Date();
    const thirtyDaysOut = new Date(now.getTime() + 30 * 86_400_000);
    const fixtures = await provider.getFixtures({
      competitionExternalId: competitionExtId,
      season,
      fromDate: now,
      toDate: thirtyDaysOut,
    });

    const { synced, errors } = await upsertFixtures(supabase, fixtures, competition.id);

    // Fire deadline notifications for matches kicking off in 90–150 minutes
    const windowStart = new Date(Date.now() + 90  * 60_000).toISOString();
    const windowEnd   = new Date(Date.now() + 150 * 60_000).toISOString();
    const { data: upcoming } = await supabase
      .from('matches').select('id')
      .eq('status', 'scheduled')
      .gte('scheduled_at', windowStart)
      .lte('scheduled_at', windowEnd) as unknown as { data: { id: string }[] | null };

    const baseUrl    = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    for (const m of upcoming ?? []) {
      fetch(`${baseUrl}/functions/v1/send-notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${serviceKey}` },
        body: JSON.stringify({ type: 'deadline', entityId: m.id }),
      }).catch(() => {});
    }

    const result = { source: 'sync-matches', entityType: 'matches', recordsSynced: synced, errors, durationMs: Date.now() - start };
    await writeSyncLog(supabase, result);

    return new Response(JSON.stringify({ synced, errors: errors.length, durationMs: result.durationMs }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await writeSyncLog(supabase, { source: 'sync-matches', entityType: 'matches', recordsSynced: 0, errors: [message], durationMs: Date.now() - start });
    return new Response(JSON.stringify({ error: message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
});
