import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import { sendText } from './whatsapp.js';

const {
  PORT = 3000,
  WEBHOOK_VERIFY_TOKEN,
  APP_SECRET,
} = process.env;

const app = express();

// Capture the raw body so we can verify Meta's signature. express.json() alone
// gives us the parsed object but not the exact bytes Meta signed.
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

// --- Webhook verification (Meta calls this once when you save the webhook) ---
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === WEBHOOK_VERIFY_TOKEN) {
    console.log('Webhook verified');
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// --- Incoming events (messages, statuses) ---
app.post('/webhook', async (req, res) => {
  if (!isValidSignature(req)) {
    console.warn('Invalid signature — rejecting request');
    return res.sendStatus(401);
  }

  // Acknowledge fast. Meta retries if we are slow or non-200.
  res.sendStatus(200);

  try {
    for (const entry of req.body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        await handleChange(change.value);
      }
    }
  } catch (err) {
    console.error('Error handling webhook event:', err);
  }
});

async function handleChange(value) {
  const messages = value?.messages ?? [];
  for (const message of messages) {
    const from = message.from; // sender's WhatsApp number
    const type = message.type;
    console.log(`Message from ${from} (${type}):`, JSON.stringify(message));

    if (type === 'text') {
      // Simple echo so you can confirm the round trip works end to end.
      await sendText(from, `You said: ${message.text.body}`);
    }
  }

  const statuses = value?.statuses ?? [];
  for (const status of statuses) {
    console.log(`Status: message ${status.id} is ${status.status}`);
  }
}

// Verifies the X-Hub-Signature-256 header against the raw body using APP_SECRET.
function isValidSignature(req) {
  if (!APP_SECRET) {
    console.warn('APP_SECRET not set — skipping signature verification (dev only)');
    return true;
  }
  const signature = req.get('x-hub-signature-256');
  if (!signature || !req.rawBody) return false;

  const expected =
    'sha256=' +
    crypto.createHmac('sha256', APP_SECRET).update(req.rawBody).digest('hex');

  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

app.get('/', (_req, res) => res.send('Family WhatsApp webhook is running'));

app.listen(PORT, () => {
  console.log(`Listening on port ${PORT}`);
});
