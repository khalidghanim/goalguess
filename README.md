# GoalGuess — 2026 FIFA World Cup Predictor

A mobile prediction game for the 2026 FIFA World Cup. Predict match scores, group qualifiers, knockout winners, and the tournament champion. Compete in private leagues with friends.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Expo SDK 56 + Expo Router (file-based nav) |
| Backend | Supabase (Postgres, Auth, RLS, Edge Functions) |
| Auth | Email/password + Apple Sign In + Google OAuth |
| State | Zustand (auth) + React Query (server data) |
| Validation | Zod v4 |
| Error tracking | Sentry |
| CI/CD | GitHub Actions + EAS Build |

## Project Structure

```
goalguess/
├── app/
│   ├── (tabs)/          # authenticated tab screens
│   ├── auth/            # login, register, OAuth callback
│   └── _layout.tsx      # root layout — auth gate + QueryClient + Sentry
├── components/shared/   # ErrorBoundary, LoadingState
├── constants/           # scoring config, routes
├── hooks/               # useSession
├── lib/                 # supabase client, auth helpers, mock data, notifications
├── stores/              # authStore (Zustand)
├── supabase/
│   ├── migrations/      # 001 schema · 002 RLS · 003 functions
│   └── seed.sql         # competition, 12 groups, 48 teams, 16 venues
└── types/               # database.types.ts, models.ts
```

## Getting Started

### Prerequisites

- Node.js 20+
- [Supabase CLI](https://supabase.com/docs/guides/cli) (for local dev with Docker) **or** a free [Supabase cloud project](https://supabase.com)
- [EAS CLI](https://docs.expo.dev/eas/) for device builds (`npm install -g eas-cli`)

### 1. Clone & install

```bash
git clone https://github.com/khalidghanim/goalguess.git
cd goalguess
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```
EXPO_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
EXPO_PUBLIC_SENTRY_DSN=          # optional
EXPO_PUBLIC_APP_ENV=development
```

### 3. Apply database migrations

**Cloud project (recommended):**
```bash
supabase link --project-ref <your-project-ref>
supabase db push
supabase db query --linked --file supabase/seed.sql
```

**Local (requires Docker):**
```bash
supabase start
supabase db reset   # applies migrations + seed automatically
```

### 4. Configure OAuth providers (optional)

In your Supabase dashboard → Authentication → Providers:
- **Google** — add your Google OAuth client ID/secret; set redirect URL to `goalguess://auth/callback`
- **Apple** — add your Apple credentials; requires Apple Developer membership

### 5. Run the app

```bash
npx expo start          # Expo Go / dev server
npx expo run:ios        # iOS Simulator (requires Xcode)
eas build --profile development --platform ios  # real device
```

## CI/CD

| Workflow | Trigger | Action |
|---|---|---|
| `ci.yml` | PR / push to `main` or `develop` | TypeScript check |
| `eas-build.yml` | Push to `main` | EAS preview builds (iOS + Android) |

Add `EXPO_TOKEN` to your GitHub repo secrets (Settings → Secrets → Actions) to enable EAS builds.

## Database Schema

19 tables with full RLS. Key design decisions:

- `predictions` — one row per user per match (`UNIQUE(user_id, match_id)`); points columns are service-role-only via RLS update policy
- `league_members` — standings recalculated by `fn_update_league_standings()` with tie-breaking: total points → exact score count → correct result count → predictions submitted → alphabetical
- `fn_lock_predictions(match_id)` — called by a scheduled Edge Function before kick-off
- All primary keys use `gen_random_uuid()`

## Scoring

| Prediction | Points |
|---|---|
| Correct result (W/D/L) | 3 |
| Exact score | 5 |
| Correct goal difference | 2 |
| Correct goal scorer | 2 |
| Correct group qualifier | 5 |
| Correct group position | 3 |
| Correct knockout winner | 5 |
| Correct tournament winner | 15 |
