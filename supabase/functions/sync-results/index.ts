import { buildRegistry } from '../_shared/registry.ts';
import { getServiceClient, isAuthorized, writeSyncLog } from '../_shared/db.ts';

Deno.serve(async (req) => {
  if (!isAuthorized(req)) return new Response('Unauthorized', { status: 401 });

  const supabase = getServiceClient();
  const start = Date.now();
  const errors: string[] = [];
  let synced = 0;

  try {
    const registry = buildRegistry();
    const provider = registry.getActive();

    // Find matches that are live or finished without scores yet (within last 6h)
    const sixHoursAgo = new Date(Date.now() - 6 * 3_600_000).toISOString();
    const { data: matches } = await supabase
      .from('matches')
      .select('id, external_id, status, home_score, away_score')
      .not('external_id', 'is', null)
      .or(`status.eq.live,and(status.eq.finished,home_score.is.null),and(scheduled_at.gte.${sixHoursAgo},status.eq.scheduled)`)
      .limit(50) as unknown as { data: Array<{ id: string; external_id: string; status: string; home_score: number | null; away_score: number | null }> | null };

    for (const match of matches ?? []) {
      try {
        const result = await provider.getResult(match.external_id);
        if (!result) continue;

        const newStatus = result.homeScore !== null ? 'finished' : match.status;
        const { error } = await supabase.from('matches').update({
          status:     newStatus,
          home_score: result.homeScore,
          away_score: result.awayScore,
        }).eq('id', match.id);

        if (error) throw error;
        synced++;

        // Fire result notification when a match transitions to finished
        if (newStatus === 'finished' && match.status !== 'finished') {
          const baseUrl = Deno.env.get('SUPABASE_URL')!;
          const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
          fetch(`${baseUrl}/functions/v1/send-notifications`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${serviceKey}` },
            body: JSON.stringify({ type: 'result', entityId: match.id }),
          }).catch(() => {}); // fire-and-forget
        }
      } catch (err) {
        errors.push(`Match ${match.external_id}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    const res = { source: 'sync-results', entityType: 'matches', recordsSynced: synced, errors, durationMs: Date.now() - start };
    await writeSyncLog(supabase, res);

    return new Response(JSON.stringify({ synced, errors: errors.length, durationMs: res.durationMs }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await writeSyncLog(supabase, { source: 'sync-results', entityType: 'matches', recordsSynced: synced, errors: [...errors, message], durationMs: Date.now() - start });
    return new Response(JSON.stringify({ error: message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
});
