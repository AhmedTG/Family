import 'dotenv/config';

const {
  WHATSAPP_TOKEN,
  PHONE_NUMBER_ID,
  GRAPH_API_VERSION = 'v21.0',
} = process.env;

const BASE_URL = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

// Low-level call to the Cloud API messages endpoint.
async function sendMessage(payload) {
  if (!WHATSAPP_TOKEN || !PHONE_NUMBER_ID) {
    throw new Error('WHATSAPP_TOKEN and PHONE_NUMBER_ID must be set');
  }

  const res = await fetch(`${BASE_URL}/${PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${WHATSAPP_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...payload }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(`WhatsApp API error ${res.status}: ${JSON.stringify(data)}`);
  }
  return data;
}

// Send a plain text message to a recipient (E.164 number, no leading +).
export function sendText(to, body) {
  return sendMessage({
    to,
    type: 'text',
    text: { preview_url: false, body },
  });
}

// Send a pre-approved template — required to open a conversation with a user
// who hasn't messaged you in the last 24 hours.
export function sendTemplate(to, name, languageCode = 'en_US', components = []) {
  return sendMessage({
    to,
    type: 'template',
    template: { name, language: { code: languageCode }, components },
  });
}
