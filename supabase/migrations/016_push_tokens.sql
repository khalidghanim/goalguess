-- Push notification token registry.
-- One row per device per user — upserted on every app launch.

CREATE TABLE IF NOT EXISTS push_tokens (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token        TEXT NOT NULL,
  platform     TEXT NOT NULL CHECK (platform IN ('ios', 'android')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, token)
);

ALTER TABLE push_tokens ENABLE ROW LEVEL SECURITY;

-- Users can only read/write their own tokens
CREATE POLICY push_tokens_owner ON push_tokens
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Notification log: records every notification sent (for deduplication)
CREATE TABLE IF NOT EXISTS notification_log (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type         TEXT NOT NULL,   -- 'deadline' | 'result' | 'standings'
  entity_id    TEXT,            -- match_id, group_id, etc.
  sent_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, type, entity_id)
);

ALTER TABLE notification_log ENABLE ROW LEVEL SECURITY;

-- Service role only (edge functions write via service client, no user access needed)
CREATE POLICY notification_log_service ON notification_log
  USING (false) WITH CHECK (false);
