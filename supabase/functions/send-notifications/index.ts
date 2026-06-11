/**
 * send-notifications — POST { type, entityId?, payload }
 *
 * type: 'deadline'   → entityId = match_id  (warn users 2h before kickoff)
 *       'result'     → entityId = match_id  (match finished, points awarded)
 *       'standings'  → entityId = group_id  (group standings updated)
 *       'broadcast'  → send to all users (no entityId)
 *
 * Reads push_tokens, deduplicates via notification_log, then POSTs
 * to the Expo Push API in batches of 100.
 */

import { getServiceClient, isAuthorized } from '../_shared/db.ts';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const BATCH_SIZE = 100;

interface SendRequest {
  type: 'deadline' | 'result' | 'standings' | 'broadcast';
  entityId?: string;
  title?: string;
  body?: string;
  data?: Record<string, string>;
}

interface ExpoMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  channelId?: string;
  sound?: 'default' | null;
  badge?: number;
}

Deno.serve(async (req) => {
  if (!isAuthorized(req)) return new Response('Unauthorized', { status: 401 });

  const payload: SendRequest = await req.json();
  const { type, entityId, data } = payload;

  const supabase = getServiceClient();

  // Build notification content based on type
  let title = payload.title ?? '';
  let body  = payload.body  ?? '';
  let channelId = 'default';
  let notifData: Record<string, string> = data ?? {};

  if (!title || !body) {
    switch (type) {
      case 'deadline': {
        const { data: match } = await supabase
          .from('matches')
          .select('scheduled_at, home_team:home_team_id(short_name), away_team:away_team_id(short_name)')
          .eq('id', entityId!)
          .maybeSingle() as unknown as { data: { scheduled_at: string; home_team: { short_name: string }; away_team: { short_name: string } } | null };

        if (!match) return new Response(JSON.stringify({ sent: 0 }), { headers: { 'Content-Type': 'application/json' } });
        title = '⏰ Prediction deadline soon!';
        body  = `${match.home_team.short_name} vs ${match.away_team.short_name} kicks off in 2 hours. Lock in your pick!`;
        channelId = 'deadline';
        notifData = { matchId: entityId! };
        break;
      }
      case 'result': {
        const { data: match } = await supabase
          .from('matches')
          .select('home_score, away_score, home_team:home_team_id(short_name), away_team:away_team_id(short_name)')
          .eq('id', entityId!)
          .maybeSingle() as unknown as { data: { home_score: number; away_score: number; home_team: { short_name: string }; away_team: { short_name: string } } | null };

        if (!match) return new Response(JSON.stringify({ sent: 0 }), { headers: { 'Content-Type': 'application/json' } });
        title = '⚽ Result in!';
        body  = `${match.home_team.short_name} ${match.home_score}–${match.away_score} ${match.away_team.short_name} — your points have been calculated.`;
        channelId = 'results';
        notifData = { matchId: entityId! };
        break;
      }
      case 'standings': {
        const { data: group } = await supabase
          .from('groups').select('name').eq('id', entityId!).maybeSingle() as unknown as { data: { name: string } | null };
        title = '📊 Standings updated';
        body  = `${group?.name ?? 'Group'} standings have been updated.`;
        notifData = { groupId: entityId! };
        break;
      }
      case 'broadcast':
        title = payload.title ?? 'GoalGuess';
        body  = payload.body  ?? '';
        break;
    }
  }

  // Collect tokens, deduplicating users already notified for this entity
  const { data: tokens } = await supabase
    .from('push_tokens')
    .select('user_id, token') as unknown as { data: { user_id: string; token: string }[] | null };

  if (!tokens?.length) return new Response(JSON.stringify({ sent: 0 }), { headers: { 'Content-Type': 'application/json' } });

  // Filter out users already notified (dedup via notification_log)
  let eligibleTokens = tokens;
  if (entityId) {
    const { data: alreadySent } = await supabase
      .from('notification_log')
      .select('user_id')
      .eq('type', type)
      .eq('entity_id', entityId) as unknown as { data: { user_id: string }[] | null };

    const sentSet = new Set((alreadySent ?? []).map((r) => r.user_id));
    eligibleTokens = tokens.filter((t) => !sentSet.has(t.user_id));
  }

  if (!eligibleTokens.length) return new Response(JSON.stringify({ sent: 0, reason: 'already_sent' }), { headers: { 'Content-Type': 'application/json' } });

  // Build Expo messages
  const messages: ExpoMessage[] = eligibleTokens
    .filter((t) => t.token.startsWith('ExponentPushToken[') || t.token.startsWith('ExpoPushToken['))
    .map((t) => ({
      to: t.token,
      title,
      body,
      data: notifData,
      channelId,
      sound: 'default',
    }));

  // Send in batches
  let sent = 0;
  for (let i = 0; i < messages.length; i += BATCH_SIZE) {
    const batch = messages.slice(i, i + BATCH_SIZE);
    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(batch),
    });
    if (res.ok) sent += batch.length;
  }

  // Record in notification_log to prevent duplicates
  if (entityId && eligibleTokens.length > 0) {
    await supabase.from('notification_log').upsert(
      eligibleTokens.map((t) => ({ user_id: t.user_id, type, entity_id: entityId })),
      { onConflict: 'user_id,type,entity_id', ignoreDuplicates: true },
    );
  }

  return new Response(JSON.stringify({ sent }), { headers: { 'Content-Type': 'application/json' } });
});
