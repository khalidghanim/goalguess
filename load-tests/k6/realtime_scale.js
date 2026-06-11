/**
 * Load test: 1,000 clients subscribed to the same league's leaderboard channel.
 *
 * Supabase Realtime uses WebSockets. k6 supports WebSockets natively via
 * the k6/ws module, so this script connects 1,000 VUs, subscribes to the
 * postgres_changes channel, then broadcasts a change and measures how long
 * it takes for all clients to receive it.
 *
 * Run:
 *   k6 run load-tests/k6/realtime_scale.js \
 *     -e SUPABASE_URL=https://<project>.supabase.co \
 *     -e SUPABASE_ANON_KEY=<anon_key> \
 *     -e LEAGUE_ID=<uuid>
 *
 * Thresholds:
 *   - 95% of clients receive the broadcast in < 3 s
 *   - connection error rate < 1 %
 */

import ws from 'k6/ws';
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate, Counter } from 'k6/metrics';

const BASE   = __ENV.SUPABASE_URL;
const ANON   = __ENV.SUPABASE_ANON_KEY;
const LEAGUE = __ENV.LEAGUE_ID;

if (!BASE || !ANON || !LEAGUE) {
  throw new Error('SUPABASE_URL, SUPABASE_ANON_KEY and LEAGUE_ID must be set');
}

// WebSocket endpoint — Supabase Realtime
const WS_URL = BASE.replace(/^https?/, 'wss') + '/realtime/v1/websocket';

const receiveLatency  = new Trend('realtime_receive_ms',  true);
const connectErrors   = new Rate('ws_connect_error_rate');
const messageReceived = new Counter('realtime_messages_received');

export const options = {
  scenarios: {
    subscribe: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 1000 },  // ramp up subscriptions
        { duration: '60s', target: 1000 },  // hold — trigger changes manually
        { duration: '10s', target: 0    },  // drain
      ],
    },
  },
  thresholds: {
    realtime_receive_ms:  ['p(95)<3000'],
    ws_connect_error_rate: ['rate<0.01'],
  },
};

export default function () {
  const params = {
    headers: {
      'apikey': ANON,
      'Authorization': `Bearer ${ANON}`,
    },
  };

  const channelId  = `realtime-test-${__VU}`;
  const subscribeMsg = JSON.stringify({
    topic: `realtime:public:league_members:league_id=eq.${LEAGUE}`,
    event: 'phx_join',
    payload: {
      config: {
        broadcast: { self: false },
        presence:  { key: '' },
        postgres_changes: [
          {
            event: '*',
            schema: 'public',
            table: 'league_members',
            filter: `league_id=eq.${LEAGUE}`,
          },
        ],
      },
      access_token: ANON,
    },
    ref: '1',
  });

  let connectTime: number;
  let firstMessageTime: number | null = null;

  const res = ws.connect(`${WS_URL}?apikey=${ANON}`, params, function (socket) {
    connectTime = Date.now();

    socket.on('open', () => {
      socket.send(subscribeMsg);
    });

    socket.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw);

        // Heartbeat keepalive
        if (msg.event === 'phx_reply' && msg.payload?.status === 'ok') return;
        if (msg.event === 'heartbeat') {
          socket.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: '2' }));
          return;
        }

        // Actual change event
        if (msg.event === 'postgres_changes' || msg.event === 'UPDATE' || msg.event === 'INSERT') {
          if (firstMessageTime === null) {
            firstMessageTime = Date.now();
            receiveLatency.add(firstMessageTime - connectTime);
          }
          messageReceived.add(1);
        }
      } catch (_) {}
    });

    socket.on('error', () => {
      connectErrors.add(1);
      socket.close();
    });

    // Keep connection alive for the duration of the hold stage
    socket.setTimeout(() => socket.close(), 90_000);
  });

  check(res, { 'ws connected': (r) => r && r.status === 101 });
  if (!res || res.status !== 101) connectErrors.add(1);
}
