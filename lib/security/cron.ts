import { timingSafeEqual } from "crypto";

const MIN_CRON_SECRET_LENGTH = 16;
const WEAK_CRON_SECRETS = new Set(["change-me", "changeme", "secret", "password", "cron_secret"]);

type CronAuthResult =
  | { ok: true }
  | {
      ok: false;
      status: 401 | 500;
      responseError: "unauthorized" | "cron_secret_misconfigured";
      logMessage: string;
    };

function isWeakCronSecret(secret: string) {
  return secret.length < MIN_CRON_SECRET_LENGTH || WEAK_CRON_SECRETS.has(secret.toLowerCase());
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function authorizeCronRequest(req: Request): CronAuthResult {
  const expected = process.env.CRON_SECRET?.trim();
  if (!expected || isWeakCronSecret(expected)) {
    return {
      ok: false,
      status: 500,
      responseError: "cron_secret_misconfigured",
      logMessage: "CRON_SECRET is missing or too weak for cron endpoint protection.",
    };
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) {
    return {
      ok: false,
      status: 401,
      responseError: "unauthorized",
      logMessage: "Cron request rejected: missing Bearer authorization header.",
    };
  }

  const supplied = authHeader.slice(prefix.length).trim();
  if (!safeEqual(supplied, expected)) {
    return {
      ok: false,
      status: 401,
      responseError: "unauthorized",
      logMessage: "Cron request rejected: invalid bearer token.",
    };
  }

  return { ok: true };
}
