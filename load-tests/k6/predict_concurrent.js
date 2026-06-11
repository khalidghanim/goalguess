/**
 * Load test: 10,000 users predicting the same match simultaneously.
 *
 * Run:
 *   k6 run load-tests/k6/predict_concurrent.js \
 *     -e SUPABASE_URL=https://<project>.supabase.co \
 *     -e SUPABASE_ANON_KEY=<anon_key> \
 *     -e MATCH_ID=<uuid> \
 *     -e USER_POOL_CSV=/path/to/users.csv
 *
 * users.csv format (no header):  email,password
 *
 * Thresholds:
 *   - p95 response time < 2 s
 *   - error rate       < 1 %
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate, Counter } from 'k6/metrics';
import { SharedArray } from 'k6/data';
import { uuidv4 } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

// ─── env ──────────────────────────────────────────────────────────────────────

const BASE   = __ENV.SUPABASE_URL;
const ANON   = __ENV.SUPABASE_ANON_KEY;
const MATCH  = __ENV.MATCH_ID;

if (!BASE || !ANON || !MATCH) {
  throw new Error('SUPABASE_URL, SUPABASE_ANON_KEY and MATCH_ID must be set');
}

// ─── user pool ────────────────────────────────────────────────────────────────

const users = new SharedArray('users', function () {
  const raw = open(__ENV.USER_POOL_CSV || './users.csv');
  return raw.trim().split('\n').map((line) => {
    const [email, password] = line.split(',');
    return { email: email.trim(), password: password.trim() };
  });
});

// ─── custom metrics ───────────────────────────────────────────────────────────

const authLatency    = new Trend('auth_latency_ms',    true);
const predictLatency = new Trend('predict_latency_ms', true);
const authErrors     = new Rate('auth_error_rate');
const predictErrors  = new Rate('predict_error_rate');
const predictions    = new Counter('predictions_submitted');

// ─── scenario ────────────────────────────────────────────────────────────────

export const options = {
  scenarios: {
    concurrent_rush: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 1000  },  // ramp up
        { duration: '60s', target: 10000 },  // peak load
        { duration: '30s', target: 0     },  // ramp down
      ],
    },
  },
  thresholds: {
    predict_latency_ms: ['p(95)<2000'],
    predict_error_rate: ['rate<0.01'],
    auth_error_rate:    ['rate<0.01'],
    http_req_failed:    ['rate<0.02'],
  },
};

// ─── per-VU logic ─────────────────────────────────────────────────────────────

export default function () {
  const user = users[__VU % users.length];

  // 1. Authenticate
  const authStart = Date.now();
  const authRes = http.post(
    `${BASE}/auth/v1/token?grant_type=password`,
    JSON.stringify({ email: user.email, password: user.password }),
    {
      headers: {
        'Content-Type': 'application/json',
        'apikey': ANON,
      },
    },
  );
  authLatency.add(Date.now() - authStart);
  const authOk = check(authRes, {
    'auth 200': (r) => r.status === 200,
    'has access_token': (r) => !!r.json('access_token'),
  });
  authErrors.add(!authOk);

  if (!authOk) {
    sleep(1);
    return;
  }

  const jwt = authRes.json('access_token');
  const headers = {
    'Content-Type': 'application/json',
    'apikey': ANON,
    'Authorization': `Bearer ${jwt}`,
  };

  // 2. Submit prediction
  const homeScore = Math.floor(Math.random() * 5);
  const awayScore = Math.floor(Math.random() * 5);

  const predStart = Date.now();
  const predRes = http.post(
    `${BASE}/rest/v1/predictions`,
    JSON.stringify({
      match_id:   MATCH,
      home_score: homeScore,
      away_score: awayScore,
    }),
    {
      headers: {
        ...headers,
        'Prefer': 'resolution=merge-duplicates,return=minimal',
      },
    },
  );
  predictLatency.add(Date.now() - predStart);

  const predOk = check(predRes, {
    'predict 201 or 200': (r) => r.status === 200 || r.status === 201,
  });
  predictErrors.add(!predOk);
  if (predOk) predictions.add(1);

  sleep(Math.random() * 0.5); // slight jitter between users
}
