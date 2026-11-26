import { createHmac } from "node:crypto";
import { isIP } from "node:net";

const RATE_LIMIT_SCRIPT =
  "local count = redis.call('INCR', KEYS[1]); " +
  "if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]); end; " +
  "return count;";
const RATE_LIMIT_TIMEOUT_MS = 3000;

function getClientIp(request) {
  if (globalThis.process?.env?.VERCEL === "1") {
    const forwardedFor = request.headers?.["x-forwarded-for"];
    const candidate = Array.isArray(forwardedFor)
      ? forwardedFor[0]
      : forwardedFor;
    const ip = typeof candidate === "string" ? candidate.split(",")[0].trim() : "";
    return isIP(ip) ? ip : null;
  }

  const socketIp = request.socket?.remoteAddress;
  return typeof socketIp === "string" && isIP(socketIp) ? socketIp : null;
}

export async function checkRateLimit(request, { scope, limit, windowSeconds }) {
  const redisUrl = globalThis.process?.env?.UPSTASH_REDIS_REST_URL;
  const redisToken = globalThis.process?.env?.UPSTASH_REDIS_REST_TOKEN;
  const ip = getClientIp(request);

  if (!redisUrl || !redisToken || !ip) {
    return { status: "unavailable" };
  }

  let endpoint;
  try {
    endpoint = new URL(redisUrl);
  } catch {
    return { status: "unavailable" };
  }
  if (
    endpoint.protocol !== "https:" ||
    endpoint.username ||
    endpoint.password
  ) {
    return { status: "unavailable" };
  }

  const ipHash = createHmac("sha256", redisToken).update(ip).digest("hex");
  const key = `portfolio:ratelimit:${scope}:${ipHash}`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        "EVAL",
        RATE_LIMIT_SCRIPT,
        "1",
        key,
        String(windowSeconds),
      ]),
      signal: AbortSignal.timeout(RATE_LIMIT_TIMEOUT_MS),
    });

    if (!response.ok) return { status: "unavailable" };

    const payload = await response.json();
    const count = Number(payload?.result);
    if (!Number.isSafeInteger(count) || count < 1) {
      return { status: "unavailable" };
    }

    return { status: count > limit ? "limited" : "allowed" };
  } catch {
    return { status: "unavailable" };
  }
}
