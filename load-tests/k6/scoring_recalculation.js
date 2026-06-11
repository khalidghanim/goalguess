/**
 * Load test: scoring recalculation for 50,000 predictions on a single match.
 *
 * This simulates the admin triggering fn_score_predictions() (or equivalent
 * RPC) immediately after a match result is entered, while the DB must also
 * serve live leaderboard reads from concurrent league members.
 *
 * Run:
 *   k6 run load-tests/k6/scoring_recalculation.js \
 *     -e SUPABASE_URL=https://<project>.supabase.co \
 *     -e SUPABASE_ANON_KEY=<anon_key> \
 *     -e SERVICE_ROLE_KEY=<service_role_key> \
 *     -e MATCH_ID=<uuid> \
 *     -e LEAGUE_ID=<uuid>
 *
 * Thresholds:
 *   - Scoring RPC completes in < 30 s
 *   - Leaderboard reads p95 < 1 s under concurrent load
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

const BASE         = __ENV.SUPABASE_URL;
const ANON         = __ENV.SUPABASE_ANON_KEY;
const SERVICE_KEY  = __ENV.SERVICE_ROLE_KEY;
const MATCH        = __ENV.MATCH_ID;
const LEAGUE       = __ENV.LEAGUE_ID;

if (!BASE || !ANON || !SERVICE_KEY || !MATCH || !LEAGUE) {
  throw new Error('SUPABASE_URL, SUPABASE_ANON_KEY, SERVICE_ROLE_KEY, MATCH_ID, LEAGUE_ID must be set');
}

const scoringLatency     = new Trend('scoring_rpc_ms',         true);
const leaderboardLatency = new Trend('leaderboard_read_ms',    true);
const scoringErrors      = new Rate('scoring_error_rate');
const leaderboardErrors  = new Rate('leaderboard_error_rate');

export const options = {
  scenarios: {
    // One VU triggers the scoring RPC once
    trigger_scoring: {
      executor: 'shared-iterations',
      vus: 1,
      iterations: 1,
      exec: 'triggerScoring',
    },
    // 200 VUs simulate concurrent leaderboard reads during recalculation
    read_leaderboard: {
      executor: 'constant-vus',
      vus: 200,
      duration: '45s',
      exec: 'readLeaderboard',
      startTime: '2s',  // start shortly after scoring begins
    },
  },
  thresholds: {
    scoring_rpc_ms:      ['max<30000'],
    leaderboard_read_ms: ['p(95)<1000'],
    scoring_error_rate:  ['rate<0.01'],
    leaderboard_error_rate: ['rate<0.01'],
  },
};

const serviceHeaders = {
  'Content-Type': 'application/json',
  'apikey': SERVICE_KEY,
  'Authorization': `Bearer ${SERVICE_KEY}`,
};

const anonHeaders = {
  'Content-Type': 'application/json',
  'apikey': ANON,
  'Authorization': `Bearer ${ANON}`,
};

/** Trigger the scoring RPC (runs as service role). */
export function triggerScoring() {
  const start = Date.now();

  // First, update the match result (admin operation)
  const matchRes = http.patch(
    `${BASE}/rest/v1/matches?id=eq.${MATCH}`,
    JSON.stringify({
      home_score: 2,
      away_score: 1,
      status: 'finished',
    }),
    { headers: { ...serviceHeaders, 'Prefer': 'return=minimal' } },
  );
  check(matchRes, { 'match update 204': (r) => r.status === 204 });

  // Then invoke scoring via RPC (adjust function name to match your schema)
  const scoreRes = http.post(
    `${BASE}/rest/v1/rpc/fn_score_match_predictions`,
    JSON.stringify({ p_match_id: MATCH }),
    { headers: serviceHeaders },
  );
  scoringLatency.add(Date.now() - start);

  const ok = check(scoreRes, {
    'scoring rpc 200': (r) => r.status === 200,
    'no error body':   (r) => !r.json('message'),
  });
  scoringErrors.add(!ok);
}

/** Poll the league leaderboard (simulates live client reads). */
export function readLeaderboard() {
  const start = Date.now();
  const res = http.get(
    `${BASE}/rest/v1/league_members?league_id=eq.${LEAGUE}&select=user_id,total_points,rank&order=rank.asc&limit=50`,
    { headers: anonHeaders },
  );
  leaderboardLatency.add(Date.now() - start);

  const ok = check(res, {
    'leaderboard 200': (r) => r.status === 200,
    'returns array':   (r) => Array.isArray(r.json()),
  });
  leaderboardErrors.add(!ok);
  sleep(0.5);
}
