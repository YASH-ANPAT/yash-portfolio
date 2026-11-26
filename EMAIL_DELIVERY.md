# Email delivery setup

The portfolio contact composer sends `POST /api/send-email`. The endpoint is
compatible with Vercel's serverless function runtime and uses the Resend REST
API without exposing credentials to the browser.

## Required deployment variables

Configure these variables in the deployment environment:

- `RESEND_API_KEY` — a Resend API key.
- `RESEND_FROM_EMAIL` — a sender address on a verified Resend domain.
- `CONTACT_TO_EMAIL` — the verified recipient address for portfolio messages.

The API returns a configuration error until all three variables are present.
The composer then shows a mailto fallback rather than reporting a false
delivery success. The fallback uses the existing verified portfolio contact
address.

## Provider setup

1. Create a Resend project and API key.
2. Verify the sending domain, then use an address from that domain for
   `RESEND_FROM_EMAIL`.
3. Set `CONTACT_TO_EMAIL` to the intended inbox.
4. Deploy and submit a test message through the composer.

Resend API documentation:

- https://resend.com/docs/email/send
- https://resend.com/docs/api-reference/introduction

The endpoint validates all fields, rejects honeypot submissions, limits each
client IP to five attempts per hour, and does not return provider credentials
or provider response details to the client. Both the email and assistant APIs
use a shared, atomic Upstash Redis REST rate limiter; email allows five requests
per IP per hour and YASH AI allows twenty.

## Local API development

`npm run dev` starts the Vite frontend only. It does not execute Vercel
serverless functions. Use `npm run dev:vercel` to run the frontend and both
`/api/send-email` and `/api/assistant` locally through the linked Vercel
project:

1. Make sure the Vercel CLI is available through `npx vercel`.
2. Run `npm run dev:vercel`.
3. Configure local-only values with `vercel env pull .env.local` or an existing
   `.env.local`; never commit that file or print its values.

Both APIs require server-only `UPSTASH_REDIS_REST_URL` and
`UPSTASH_REDIS_REST_TOKEN`. Local API calls also fail closed with HTTP 503 if
these are missing or Redis cannot be reached. Do not bypass this behavior with
an in-memory fallback.

The assistant requires `GROQ_API_KEY` and optionally `GROQ_MODEL`
(`openai/gpt-oss-20b`). Email delivery requires `RESEND_API_KEY`,
`RESEND_FROM_EMAIL`, and `CONTACT_TO_EMAIL`. These variables must remain
server-side and should be configured separately for Vercel Preview and
Production.

## Upstash free-tier limits

Use the Upstash Redis Free plan only (the published free plan requires no
credit card). Its limits are one database, 250 MB storage, 500,000 commands
per month, and 10 GB monthly bandwidth:
https://upstash.com/pricing/redis

Each protected API request uses an atomic Redis Lua `EVAL` through the REST
endpoint. If the database is unavailable, its quota is exhausted, or the
response is invalid, the APIs return a safe HTTP 503 and do not bypass the
limiter. This can temporarily disable AI and email submissions until Redis is
available or the free monthly quota resets. Do not enable automatic upgrades,
attach billing for a paid tier, or configure a paid fallback.

The limiter trusts Vercel's `X-Forwarded-For` header only in the Vercel
runtime; Vercel documents that it overwrites this header to prevent IP
spoofing. Outside Vercel, local development uses the connection's socket IP,
not a client-supplied forwarding header.

Upstash implementation references:

- https://upstash.com/docs/redis/commands/scripting/eval
- https://upstash.com/docs/redis/overall/billing

## YASH AI configuration

The portfolio assistant uses the Groq OpenAI-compatible chat-completions API
from the server-side `api/assistant.js` function. Configure these Vercel
environment variables for the assistant:

- `GROQ_API_KEY` — server-only Groq API key; never expose it through `VITE_*`.
- `GROQ_MODEL` — optional model ID; defaults to `openai/gpt-oss-20b`.

The assistant returns a clear configuration error when `GROQ_API_KEY` is
absent; it never fabricates a model response. Its deployed runtime package
contains only the verified public records needed for retrieval. The original
knowledge-base audit reports and answer-policy files are not included in the
assistant context.
