import { createClient } from 'npm:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

// Scoring constants — must match constants/scoring.ts
const CORRECT_RESULT = 3;
const EXACT_SCORE = 5;
const CORRECT_GOAL_DIFF = 2;

type Winner = 'H' | 'A' | 'D';

function winner(home: number, away: number): Winner {
  if (home > away) return 'H';
  if (away > home) return 'A';
  return 'D';
}

function computePoints(
  actualHome: number,
  actualAway: number,
  predictedHome: number,
  predictedAway: number,
) {
  const correctResult = winner(actualHome, actualAway) === winner(predictedHome, predictedAway);
  const exactScore = actualHome === predictedHome && actualAway === predictedAway;
  const correctGoalDiff = (actualHome - actualAway) === (predictedHome - predictedAway);

  const points_result = correctResult ? CORRECT_RESULT : 0;
  const points_exact_score = exactScore ? EXACT_SCORE : 0;
  // Goal diff only if result correct + GD correct but NOT exact (exact is a higher tier)
  const points_goal_diff = correctResult && correctGoalDiff && !exactScore ? CORRECT_GOAL_DIFF : 0;

  return {
    points_result,
    points_exact_score,
    points_goal_diff,
    points_total: points_result + points_exact_score + points_goal_diff,
  };
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const { match_id } = await req.json() as { match_id?: string };

  if (!match_id) {
    return new Response(JSON.stringify({ error: 'match_id is required' }), { status: 400 });
  }

  const { data: match, error: matchErr } = await supabase
    .from('matches')
    .select('id, status, home_score, away_score')
    .eq('id', match_id)
    .single();

  if (matchErr || !match) {
    return new Response(JSON.stringify({ error: 'Match not found' }), { status: 404 });
  }

  if (match.status !== 'finished') {
    return new Response(JSON.stringify({ error: 'Match is not finished' }), { status: 400 });
  }

  if (match.home_score === null || match.away_score === null) {
    return new Response(JSON.stringify({ error: 'Match scores not set' }), { status: 400 });
  }

  const { data: predictions, error: predsErr } = await supabase
    .from('predictions')
    .select('id, home_score, away_score')
    .eq('match_id', match_id)
    .eq('is_locked', true)
    .neq('status', 'scored');

  if (predsErr) {
    return new Response(JSON.stringify({ error: predsErr.message }), { status: 500 });
  }

  if (!predictions || predictions.length === 0) {
    return new Response(JSON.stringify({ scored: 0 }), { headers: { 'Content-Type': 'application/json' } });
  }

  const updates = (predictions as { id: string; home_score: number | null; away_score: number | null }[])
    .map((p) => {
      const points = computePoints(
        match.home_score!,
        match.away_score!,
        p.home_score ?? 0,
        p.away_score ?? 0,
      );
      return supabase
        .from('predictions')
        .update({ ...points, status: 'scored' })
        .eq('id', p.id);
    });

  await Promise.all(updates);

  return new Response(JSON.stringify({ scored: predictions.length }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
