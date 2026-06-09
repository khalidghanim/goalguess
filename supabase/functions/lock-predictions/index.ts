import { createClient } from 'npm:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const { match_id } = await req.json() as { match_id?: string };

  if (!match_id) {
    return new Response(JSON.stringify({ error: 'match_id is required' }), { status: 400 });
  }

  const { error } = await supabase.rpc('fn_lock_predictions', { p_match_id: match_id });

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ locked: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
