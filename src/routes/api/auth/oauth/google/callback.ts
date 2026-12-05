import { createFileRoute } from "@tanstack/react-router";
import {
  getGoogleRedirectUri,
  getRequestOrigin,
  OAUTH_STATE_COOKIE,
  readCookie,
  redirectToAuthError,
  stateCookieHeader,
} from "@/lib/google-oauth.server";

type GoogleTokenResponse = {
  access_token?: string;
  error?: string;
  error_description?: string;
};

type GoogleUserInfo = {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
};

export const Route = createFileRoute("/api/auth/oauth/google/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = getRequestOrigin(request);
        const url = new URL(request.url);

        const oauthError = url.searchParams.get("error");
        if (oauthError) {
          const desc = url.searchParams.get("error_description") || "Google sign-in was cancelled.";
          return redirectToAuthError(origin, desc, true);
        }

        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        const expectedState = readCookie(request, OAUTH_STATE_COOKIE);

        if (!code || !state || !expectedState || state !== expectedState) {
          return redirectToAuthError(origin, "Invalid sign-in state. Please try again.", true);
        }

        const clientId = process.env["GOOGLE_CLIENT_ID"]?.trim();
        const clientSecret = process.env["GOOGLE_CLIENT_SECRET"]?.trim();
        if (!clientId || !clientSecret) {
          return redirectToAuthError(origin, "Google sign-in is not configured on the server.", true);
        }

        const redirectUri = getGoogleRedirectUri(request);
        const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: redirectUri,
            grant_type: "authorization_code",
          }),
        });

        const tokenJson = (await tokenRes.json().catch(() => ({}))) as GoogleTokenResponse;
        if (!tokenRes.ok || !tokenJson.access_token) {
          console.error("[Google OAuth] token exchange failed:", tokenJson.error, tokenJson.error_description);
          return redirectToAuthError(origin, "Could not complete Google sign-in. Please try again.", true);
        }

        const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
          headers: { Authorization: `Bearer ${tokenJson.access_token}` },
        });
        const profile = (await userRes.json().catch(() => ({}))) as GoogleUserInfo;
        if (!userRes.ok || !profile.email || !profile.email_verified) {
          console.error("[Google OAuth] userinfo failed or unverified email");
          return redirectToAuthError(origin, "A verified Google email address is required.", true);
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
          type: "magiclink",
          email: profile.email,
        });

        const hashedToken = linkData?.properties?.hashed_token;
        if (linkError || !hashedToken) {
          console.error("[Google OAuth] generateLink failed:", linkError?.message);
          return redirectToAuthError(origin, "Could not create your session. Please try again.", true);
        }

        if (linkData.user?.id && (profile.name || profile.picture)) {
          const existingMeta = (linkData.user.user_metadata ?? {}) as Record<string, unknown>;
          if (!existingMeta["full_name"] || !existingMeta["avatar_url"]) {
            await supabaseAdmin.auth.admin
              .updateUserById(linkData.user.id, {
                user_metadata: {
                  ...existingMeta,
                  ...(profile.name ? { full_name: profile.name, name: profile.name } : {}),
                  ...(profile.picture ? { avatar_url: profile.picture, picture: profile.picture } : {}),
                },
              })
              .catch((err) => console.error("[Google OAuth] metadata sync failed:", err));
          }
        }

        const target = new URL("/auth", origin);
        target.searchParams.set("token_hash", hashedToken);
        target.searchParams.set("type", "magiclink");

        return new Response(null, {
          status: 302,
          headers: {
            Location: target.toString(),
            "Set-Cookie": stateCookieHeader("", origin, 0),
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
