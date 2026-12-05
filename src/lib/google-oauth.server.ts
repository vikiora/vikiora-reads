export const OAUTH_STATE_COOKIE = "vk_google_oauth_state";

export function getRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  const proto = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  const host = request.headers.get("x-forwarded-host") ?? url.host;
  return `${proto}://${host}`;
}

export function getGoogleRedirectUri(request: Request): string {
  const explicit = process.env["GOOGLE_REDIRECT_URI"]?.trim();
  if (explicit) return explicit;
  return `${getRequestOrigin(request)}/api/auth/oauth/google/callback`;
}

export function createOAuthState(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${name}=`)) continue;
    return decodeURIComponent(trimmed.slice(name.length + 1));
  }
  return null;
}

export function stateCookieHeader(value: string, origin: string, maxAgeSeconds: number): string {
  const parts = [
    `${OAUTH_STATE_COOKIE}=${encodeURIComponent(value)}`,
    "Path=/api/auth/oauth/google",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (origin.startsWith("https://")) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function redirectToAuthError(origin: string, message: string, clearStateCookie = false): Response {
  const target = new URL("/auth", origin);
  target.searchParams.set("error", message);
  const headers = new Headers({ Location: target.toString(), "Cache-Control": "no-store" });
  if (clearStateCookie) {
    headers.append("Set-Cookie", stateCookieHeader("", origin, 0));
  }
  return new Response(null, { status: 302, headers });
}
