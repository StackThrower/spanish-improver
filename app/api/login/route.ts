import { authConfigured, checkCredentials, createSessionToken, safeNext, sessionCookie } from "@/lib/auth";

export const runtime = "nodejs";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;
const failures = new Map<string, { count: number; resetAt: number }>();

function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
}

function redirect(location: string, cookie?: string): Response {
  const headers = new Headers({ Location: location });
  if (cookie) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}

function loginUrl(error: string, next: string): string {
  const params = new URLSearchParams({ error });
  if (next !== "/") params.set("next", next);
  return `/login?${params}`;
}

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const username = String(form?.get("username") ?? "");
  const password = String(form?.get("password") ?? "");
  const next = safeNext(form?.get("next"));

  if (!authConfigured()) return redirect(loginUrl("config", next));

  const ip = clientIp(req);
  const now = Date.now();
  const entry = failures.get(ip);
  if (entry && entry.resetAt > now && entry.count >= MAX_FAILURES) {
    return redirect(loginUrl("locked", next));
  }

  if (!(await checkCredentials(username, password))) {
    const fresh = !entry || entry.resetAt <= now;
    failures.set(ip, { count: fresh ? 1 : entry.count + 1, resetAt: fresh ? now + WINDOW_MS : entry.resetAt });
    await new Promise((r) => setTimeout(r, 500)); // slows down guessing
    return redirect(loginUrl("invalid", next));
  }

  failures.delete(ip);
  return redirect(next, sessionCookie(await createSessionToken(), req));
}
