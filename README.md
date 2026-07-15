# Family — WhatsApp Business webhook

A small Node.js + Express server that receives WhatsApp Cloud API webhooks and
sends messages back. It handles the webhook verification handshake, verifies
Meta's request signature, logs incoming messages, and echoes text replies.

## Meta setup (do this once)

1. **Business verification** — [business.facebook.com](https://business.facebook.com)
   → Business Info → Verification. Submit your legal business details.
2. **Create the app** — [developers.facebook.com](https://developers.facebook.com)
   → Create App → **Business** → Add Product → **WhatsApp**.
3. **Get a number** — WhatsApp → API Setup. Use the free test number for dev, or
   add a dedicated number that is not registered on the consumer WhatsApp app.
4. **Collect credentials:**
   - **Phone number ID** — API Setup page (numeric ID, not the phone number).
   - **Permanent token** — Business Settings → System Users → create an Admin
     system user → Generate token → scopes `whatsapp_business_messaging` +
     `whatsapp_business_management`.
   - **App secret** — App Settings → Basic → App Secret.
5. **Configure the webhook** — WhatsApp → Configuration → Webhook → Edit:
   - Callback URL: `https://YOUR_DOMAIN/webhook`
   - Verify token: the same string you put in `WEBHOOK_VERIFY_TOKEN`
   - Subscribe to the **messages** field.

## Run it

```bash
npm install
cp .env.example .env   # then fill in the values
npm run dev
```

The server must be reachable over **public HTTPS** for Meta to call it. For
local development, tunnel it:

```bash
npx localtunnel --port 3000
# or: ngrok http 3000
```

Use the tunnel's HTTPS URL (plus `/webhook`) as the Callback URL in step 5.

## What it does

- `GET /webhook` — answers Meta's verification handshake.
- `POST /webhook` — verifies the `X-Hub-Signature-256` header with your app
  secret, then processes incoming messages and delivery statuses. Text messages
  get an echo reply so you can confirm the round trip.

## Sending messages

`src/whatsapp.js` exports `sendText(to, body)` and
`sendTemplate(to, name, lang, components)`. Note the 24-hour rule: to start a
conversation with a user who hasn't messaged you recently, you must use an
approved **template**; free-form text only works inside a 24h window after the
user's last message.
