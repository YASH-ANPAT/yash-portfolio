import { validateContact } from "../src/utils/contactValidation.js";
import { checkRateLimit } from "./_lib/rateLimit.js";

const RATE_LIMIT_WINDOW_SECONDS = 60 * 60;
const MAX_REQUESTS_PER_WINDOW = 5;

function sendJson(response, status, payload) {
  response.status(status).setHeader("Content-Type", "application/json");
  return response.end(JSON.stringify(payload));
}

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return sendJson(response, 405, { message: "Method not allowed." });
  }

  const rateLimit = await checkRateLimit(request, {
    scope: "send-email",
    limit: MAX_REQUESTS_PER_WINDOW,
    windowSeconds: RATE_LIMIT_WINDOW_SECONDS,
  });
  if (rateLimit.status === "unavailable") {
    return sendJson(response, 503, {
      code: "rate_limit_unavailable",
      message: "Email delivery is temporarily unavailable. Please try again later.",
    });
  }
  if (rateLimit.status === "limited") {
    return sendJson(response, 429, {
      message: "Too many messages. Please try again later.",
    });
  }

  const payload = request.body;
  if (payload?.company) {
    return sendJson(response, 200, { ok: true });
  }

  const errors = validateContact(payload);
  if (Object.keys(errors).length > 0) {
    return sendJson(response, 400, { message: "Please check the form fields.", errors });
  }

  if (JSON.stringify(payload).length > 12000) {
    return sendJson(response, 413, { message: "Message payload is too large." });
  }

  const { RESEND_API_KEY, RESEND_FROM_EMAIL, CONTACT_TO_EMAIL } =
    globalThis.process?.env || {};
  if (!RESEND_API_KEY || !RESEND_FROM_EMAIL || !CONTACT_TO_EMAIL) {
    return sendJson(response, 503, {
      code: "email_not_configured",
      message: "Email delivery is not configured.",
    });
  }

  const { name, email, subject, message } = payload;
  let providerResponse;
  try {
    providerResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "User-Agent": "yash-portfolio-contact-form",
    },
    body: JSON.stringify({
      from: RESEND_FROM_EMAIL,
      to: [CONTACT_TO_EMAIL],
      reply_to: email.trim(),
      subject: `[Portfolio] ${subject.trim()}`,
      text: `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`,
    }),
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    console.error("Email provider request failed:", {
      name: String(error?.name || "Error").slice(0, 80),
      message: String(error?.message || "Unknown network error")
        .replace(/[\r\n]/g, " ")
        .slice(0, 240),
    });
    return sendJson(response, 502, {
      message: "The email provider could not be reached.",
    });
  }

  if (!providerResponse.ok) {
    const providerError = await providerResponse
      .clone()
      .json()
      .catch(() => null);
    const providerCode =
      providerError?.name ||
      providerError?.code ||
      providerError?.error?.code ||
      "unknown";
    const providerMessage =
      providerError?.message ||
      providerError?.error?.message ||
      "No provider message returned.";
    console.error("Email provider rejected the message:", {
      status: providerResponse.status,
      code: String(providerCode).slice(0, 120),
      message: String(providerMessage).replace(/[\r\n]/g, " ").slice(0, 240),
    });
    return sendJson(response, 502, {
      message: "The email provider could not deliver this message.",
    });
  }

  return sendJson(response, 200, { ok: true });
}
