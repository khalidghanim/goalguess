import { buildRegistry } from '../_shared/registry.ts';
import { getServiceClient, isAuthorized, upsertStandings, writeSyncLog } from '../_shared/db.ts';

Deno.serve(async (req) => {
  if (!isAuthorized(req)) return new Response('Unauthorized', { status: 401 });

  const supabase = getServiceClient();
  const start = Date.now();

  try {
    const registry = buildRegistry();
    const provider = registry.getActive();

    const competitionExtId = Deno.env.get('FOOTBALL_WC_LEAGUE_ID') ?? 'WC';
    const season = parseInt(Deno.env.get('FOOTBALL_WC_SEASON') ?? '2026', 10);

    const standings = await provider.getStandings(competitionExtId, season);
    const { synced, errors } = await upsertStandings(supabase, standings);

    const result = { source: 'sync-standings', entityType: 'group_standings', recordsSynced: synced, errors, durationMs: Date.now() - start };
    await writeSyncLog(supabase, result);

    return new Response(JSON.stringify({ synced, errors: errors.length, durationMs: result.durationMs }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await writeSyncLog(supabase, { source: 'sync-standings', entityType: 'group_standings', recordsSynced: 0, errors: [message], durationMs: Date.now() - start });
    return new Response(JSON.stringify({ error: message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
});
