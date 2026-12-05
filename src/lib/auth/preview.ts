/**
 * Live-preview host allowlist and default issuer (server-only — NEVER import
 * from the client).
 *
 * The sandbox serves each live preview on a dynamic `https://*.grok-sandbox.com`
 * URL, which can't be pre-registered per app. Preview OAuth client credentials
 * come only from the environment (`GROK_AUTH_CLIENT_ID`, `GROK_AUTH_CLIENT_SECRET`,
 * and optionally `GROK_AUTH_ISSUER`). They are not stored in this file. When
 * those variables are unset, preview sign-in stays off (see `server.ts`).
 */

/** The shared auth broker issuer (OIDC discovery lives under it). */
export const GROK_ISSUER_DEFAULT = "https://auth.grok.me";

/**
 * Host patterns whose callbacks a preview client accepts. Better Auth derives
 * the live preview's real origin from the request host and validates it against
 * this list (wildcard-matched), so the OAuth `redirect_uri` becomes the concrete
 * `https://<preview-host>/api/auth/oauth2/callback/...` the broker allows.
 */
export const PREVIEW_ALLOWED_HOSTS = ["*.grok-sandbox.com"] as const;
