import { createClient } from 'npm:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

const CORRECT_TOURNAMENT_WINNER = 15;

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  // winner_team_id: the team that actually won the tournament
  const { competition_id, winner_team_id } = await req.json() as {
    competition_id?: string;
    winner_team_id?: string;
  };

  if (!competition_id || !winner_team_id) {
    return new Response(
      JSON.stringify({ error: 'competition_id and winner_team_id are required' }),
      { status: 400 },
    );
  }

  const { data: predictions, error: predsErr } = await supabase
    .from('tournament_winner_predictions')
    .select('id, winner_team_id')
    .eq('competition_id', competition_id);

  if (predsErr) {
    return new Response(JSON.stringify({ error: predsErr.message }), { status: 500 });
  }

  if (!predictions || predictions.length === 0) {
    return new Response(JSON.stringify({ scored: 0 }), { headers: { 'Content-Type': 'application/json' } });
  }

  const updates = (predictions as { id: string; winner_team_id: string | null }[]).map((p) => {
    const points = p.winner_team_id === winner_team_id ? CORRECT_TOURNAMENT_WINNER : 0;
    return supabase
      .from('tournament_winner_predictions')
      .update({ points_total: points })
      .eq('id', p.id);
  });

  await Promise.all(updates);

  const correct = predictions.filter(
    (p) => (p as { winner_team_id: string | null }).winner_team_id === winner_team_id,
  ).length;

  return new Response(
    JSON.stringify({ scored: predictions.length, correct, winner_team_id }),
    { headers: { 'Content-Type': 'application/json' } },
  );
});
