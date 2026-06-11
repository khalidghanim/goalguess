import { createClient } from 'npm:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

// Points: 5 per correct qualifier, +3 if also in correct position
const CORRECT_QUALIFIER = 5;
const CORRECT_POSITION = 3;

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const { group_id } = await req.json() as { group_id?: string };

  if (!group_id) {
    return new Response(JSON.stringify({ error: 'group_id is required' }), { status: 400 });
  }

  // Get final standings for this group (ordered by position)
  const { data: standings, error: standingsErr } = await supabase
    .from('group_standings')
    .select('team_id, position')
    .eq('group_id', group_id)
    .order('position', { ascending: true });

  if (standingsErr || !standings || standings.length < 2) {
    return new Response(
      JSON.stringify({ error: standingsErr?.message ?? 'Standings not available' }),
      { status: 400 },
    );
  }

  const first = standings[0]?.team_id;
  const second = standings[1]?.team_id;

  if (!first || !second) {
    return new Response(JSON.stringify({ error: 'Could not determine top 2 teams' }), { status: 400 });
  }

  // Get all predictions for this group
  const { data: predictions, error: predsErr } = await supabase
    .from('group_qualifier_predictions')
    .select('id, first_place_team_id, second_place_team_id')
    .eq('group_id', group_id);

  if (predsErr) {
    return new Response(JSON.stringify({ error: predsErr.message }), { status: 500 });
  }

  if (!predictions || predictions.length === 0) {
    return new Response(JSON.stringify({ scored: 0 }), { headers: { 'Content-Type': 'application/json' } });
  }

  const qualifiers = new Set([first, second]);

  const updates = (predictions as {
    id: string;
    first_place_team_id: string | null;
    second_place_team_id: string | null;
  }[]).map((p) => {
    let points = 0;

    // First place prediction
    if (p.first_place_team_id && qualifiers.has(p.first_place_team_id)) {
      points += CORRECT_QUALIFIER;
      if (p.first_place_team_id === first) points += CORRECT_POSITION;
    }

    // Second place prediction
    if (p.second_place_team_id && qualifiers.has(p.second_place_team_id)) {
      points += CORRECT_QUALIFIER;
      if (p.second_place_team_id === second) points += CORRECT_POSITION;
    }

    return supabase
      .from('group_qualifier_predictions')
      .update({ points_total: points })
      .eq('id', p.id);
  });

  await Promise.all(updates);

  return new Response(JSON.stringify({ scored: predictions.length, group_id, first, second }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
