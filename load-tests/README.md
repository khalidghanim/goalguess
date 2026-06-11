# Load Tests — GoalGuess 2026

All load tests use [k6](https://k6.io). Install once:

```bash
brew install k6          # macOS
# or: https://k6.io/docs/get-started/installation/
```

---

## 1. Concurrent predictions (`predict_concurrent.js`)

Simulates 10,000 users all predicting the same match at kick-off time.

### Prerequisites

Create a CSV file of test users (one per line, `email,password`):

```
testuser1@example.com,Password123!
testuser2@example.com,Password123!
...
```

These users must already exist in your Supabase project (bulk-created via the admin API or seeded).

### Run

```bash
k6 run load-tests/k6/predict_concurrent.js \
  -e SUPABASE_URL=https://<project-ref>.supabase.co \
  -e SUPABASE_ANON_KEY=<anon_key> \
  -e MATCH_ID=<uuid-of-scheduled-match> \
  -e USER_POOL_CSV=load-tests/users.csv
```

### Thresholds

| Metric | Threshold |
|---|---|
| `predict_latency_ms` p95 | < 2 000 ms |
| `predict_error_rate` | < 1 % |
| `auth_error_rate` | < 1 % |

---

## 2. Scoring recalculation (`scoring_recalculation.js`)

Triggers the scoring RPC for a match with ~50,000 predictions while 200
clients simultaneously poll the leaderboard.

### Run

```bash
k6 run load-tests/k6/scoring_recalculation.js \
  -e SUPABASE_URL=https://<project-ref>.supabase.co \
  -e SUPABASE_ANON_KEY=<anon_key> \
  -e SERVICE_ROLE_KEY=<service_role_key> \
  -e MATCH_ID=<uuid-of-finished-match> \
  -e LEAGUE_ID=<uuid-of-large-league>
```

> **Note**: The RPC function `fn_score_match_predictions(p_match_id)` must
> exist in your schema. If it's named differently, update `scoring_recalculation.js`.

### Thresholds

| Metric | Threshold |
|---|---|
| `scoring_rpc_ms` max | < 30 000 ms |
| `leaderboard_read_ms` p95 | < 1 000 ms |

---

## 3. Realtime subscription scale (`realtime_scale.js`)

Ramps 1,000 WebSocket clients subscribed to the same league channel and
measures broadcast delivery latency when a leaderboard change is pushed.

### Run

```bash
k6 run load-tests/k6/realtime_scale.js \
  -e SUPABASE_URL=https://<project-ref>.supabase.co \
  -e SUPABASE_ANON_KEY=<anon_key> \
  -e LEAGUE_ID=<uuid-of-league>
```

During the 60-second hold stage, trigger a leaderboard update from another
terminal to generate the change event:

```bash
# Example: update a member's points to force a broadcast
curl -X PATCH "https://<project-ref>.supabase.co/rest/v1/league_members?id=eq.<member-id>" \
  -H "apikey: <service_role_key>" \
  -H "Authorization: Bearer <service_role_key>" \
  -H "Content-Type: application/json" \
  -d '{"total_points": 999}'
```

### Thresholds

| Metric | Threshold |
|---|---|
| `realtime_receive_ms` p95 | < 3 000 ms |
| `ws_connect_error_rate` | < 1 % |

---

## Interpreting results

k6 prints a summary at the end. Key things to check:

- **`http_req_failed`** — should be near 0%
- **`checks`** — should be ≥ 99%
- **Custom trend metrics** — compare p50/p95/max against thresholds above
- **`iterations`** and **`data_received`** — confirm expected scale was reached
