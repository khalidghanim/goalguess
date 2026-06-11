import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200 });
  }

  // Validate webhook secret set in Supabase dashboard → Auth → Phone → Custom provider → Bearer token
  const secret = Deno.env.get('SEND_OTP_SECRET');
  if (secret) {
    const auth = req.headers.get('authorization') ?? '';
    if (auth !== `Bearer ${secret}`) {
      return new Response('Unauthorized', { status: 401 });
    }
  }

  let body: { phone?: string; otp?: string; type?: string };
  try {
    body = await req.json();
  } catch {
    return new Response('Bad Request', { status: 400 });
  }

  const { phone, otp } = body;
  if (!phone || !otp) {
    return new Response('Missing phone or otp', { status: 400 });
  }

  const whatsappToken = Deno.env.get('WHATSAPP_ACCESS_TOKEN');
  const twilioSid = Deno.env.get('TWILIO_ACCOUNT_SID');

  try {
    if (whatsappToken) {
      await sendViaWhatsApp(phone, otp, whatsappToken);
    } else if (twilioSid) {
      await sendViaTwilio(phone, otp, twilioSid);
    } else {
      console.error('No SMS provider configured. Set WHATSAPP_ACCESS_TOKEN or TWILIO_ACCOUNT_SID.');
      // Still return 200 so Supabase doesn't block the OTP flow during development
    }
  } catch (err) {
    console.error('OTP send failed:', err);
    return new Response('Provider error', { status: 500 });
  }

  return new Response('ok', { status: 200 });
});

// ─── Meta WhatsApp Cloud API ──────────────────────────────────────────────────
// Setup:  1. Create Meta Developer account → https://developers.facebook.com
//         2. Add "WhatsApp Business" product to your app
//         3. Get a permanent system user access token
//         4. Create an OTP template (Category: AUTHENTICATION, name = goalguess_otp)
//            Body: "{{1}} is your GoalGuess verification code."
//         5. Set env vars: WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID,
//            WHATSAPP_OTP_TEMPLATE_NAME (default: goalguess_otp)
//
// Free tier: 1,000 service conversations / month — no credit card required.

async function sendViaWhatsApp(to: string, otp: string, token: string) {
  const phoneNumberId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');
  if (!phoneNumberId) throw new Error('WHATSAPP_PHONE_NUMBER_ID not set');

  const templateName = Deno.env.get('WHATSAPP_OTP_TEMPLATE_NAME') ?? 'goalguess_otp';

  const res = await fetch(
    `https://graph.facebook.com/v19.0/${phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: templateName,
          language: { code: 'en_US' },
          components: [
            {
              type: 'body',
              parameters: [{ type: 'text', text: otp }],
            },
          ],
        },
      }),
    },
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`WhatsApp API error ${res.status}: ${text}`);
  }
}

// ─── Twilio SMS (fallback) ────────────────────────────────────────────────────
// Setup:  1. Create Twilio account → https://twilio.com (free $15 trial credit)
//         2. Buy a phone number (or use trial number)
//         3. Set env vars: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER
//
// Cost:   ~$0.0075 / SMS after trial credit runs out.
// WhatsApp via Twilio: set TWILIO_PHONE_NUMBER to "whatsapp:+14155238886" (sandbox)
//          or your approved WhatsApp sender for production.

async function sendViaTwilio(to: string, otp: string, accountSid: string) {
  const authToken = Deno.env.get('TWILIO_AUTH_TOKEN');
  const from = Deno.env.get('TWILIO_PHONE_NUMBER');
  if (!authToken || !from) throw new Error('TWILIO_AUTH_TOKEN or TWILIO_PHONE_NUMBER not set');

  const credentials = btoa(`${accountSid}:${authToken}`);
  const body = new URLSearchParams({
    From: from,
    To: to,
    Body: `Your GoalGuess verification code is: ${otp}\n\nExpires in 10 minutes. Do not share this code.`,
  });

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    },
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Twilio API error ${res.status}: ${text}`);
  }
}
