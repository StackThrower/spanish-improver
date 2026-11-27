/**
 * Single-user login: credentials come from AUTH_USERNAME / AUTH_PASSWORD, and a session is an
 * HMAC-signed cookie holding its expiry. Uses Web Crypto so it runs in the proxy and route handlers.
 */

export const SESSION_COOKIE = "si_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

const encoder = new TextEncoder();

export function authConfigured(): boolean {
  return Boolean(process.env.AUTH_USERNAME && process.env.AUTH_PASSWORD);
}

// Without AUTH_SECRET the key is derived from the credentials, so changing the password signs everyone out.
function secret(): string {
  return process.env.AUTH_SECRET || `${process.env.AUTH_USERNAME}\u0000${process.env.AUTH_PASSWORD}`;
}

async function hmac(key: string, data: string): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey("raw", encoder.encode(key), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(data)));
}

function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Constant-time check of a submitted username and password. */
export async function checkCredentials(username: string, password: string): Promise<boolean> {
  if (!authConfigured()) return false;
  // Comparing HMACs keeps the comparison length-independent and constant-time.
  const key = secret();
  const [u1, u2, p1, p2] = await Promise.all([
    hmac(key, `u:${username}`),
    hmac(key, `u:${process.env.AUTH_USERNAME}`),
    hmac(key, `p:${password}`),
    hmac(key, `p:${process.env.AUTH_PASSWORD}`),
  ]);
  // Evaluate both so timing does not reveal which one was wrong.
  const userOk = equalBytes(u1, u2);
  const passOk = equalBytes(p1, p2);
  return userOk && passOk;
}

export async function createSessionToken(): Promise<string> {
  const expires = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const sig = toBase64Url(await hmac(secret(), `session:v1:${expires}`));
  return `${expires}.${sig}`;
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token || !authConfigured()) return false;
  const [expiresRaw, sig] = token.split(".");
  const expires = Number(expiresRaw);
  if (!sig || !Number.isInteger(expires) || expires < Date.now() / 1000) return false;
  const expected = toBase64Url(await hmac(secret(), `session:v1:${expires}`));
  return equalBytes(encoder.encode(sig), encoder.encode(expected));
}

/** Reads the session cookie from a raw request (route handlers). */
export async function isAuthenticated(req: Request): Promise<boolean> {
  const cookie = req.headers.get("cookie") ?? "";
  const match = cookie.split(/;\s*/).find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  return verifySessionToken(match ? decodeURIComponent(match.slice(SESSION_COOKIE.length + 1)) : undefined);
}

/** Only same-site relative paths are allowed as a post-login destination. */
export function safeNext(next: unknown): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")
    ? next
    : "/";
}

/** Secure cookies only over HTTPS, so plain-HTTP local Docker runs still work. */
export function isHttps(req: Request): boolean {
  const forwarded = req.headers.get("x-forwarded-proto");
  if (forwarded) return forwarded.split(",")[0].trim() === "https";
  return new URL(req.url).protocol === "https:";
}

export function sessionCookie(value: string, req: Request, maxAge = SESSION_TTL_SECONDS): string {
  return [
    `${SESSION_COOKIE}=${encodeURIComponent(value)}`,
    "Path=/",
    `Max-Age=${maxAge}`,
    "HttpOnly",
    "SameSite=Lax",
    ...(isHttps(req) ? ["Secure"] : []),
  ].join("; ");
}
