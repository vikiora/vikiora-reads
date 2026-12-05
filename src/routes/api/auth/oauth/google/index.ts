import { createFileRoute } from "@tanstack/react-router";
import {
  createOAuthState,
  getGoogleRedirectUri,
  getRequestOrigin,
  redirectToAuthError,
  stateCookieHeader,
} from "@/lib/google-oauth.server";

export const Route = createFileRoute("/api/auth/oauth/google/")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = getRequestOrigin(request);
        const clientId = process.env["GOOGLE_CLIENT_ID"]?.trim();
        if (!clientId) {
          return redirectToAuthError(origin, "Google sign-in is not configured on the server.");
        }

        const state = createOAuthState();
        const redirectUri = getGoogleRedirectUri(request);
        const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
        authUrl.searchParams.set("client_id", clientId);
        authUrl.searchParams.set("redirect_uri", redirectUri);
        authUrl.searchParams.set("response_type", "code");
        authUrl.searchParams.set("scope", "openid email profile");
        authUrl.searchParams.set("state", state);
        authUrl.searchParams.set("prompt", "select_account");

        return new Response(null, {
          status: 302,
          headers: {
            Location: authUrl.toString(),
            "Set-Cookie": stateCookieHeader(state, origin, 600),
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
