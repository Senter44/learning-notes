# ⚿ Auth Concepts Explorer

A hands-on authentication playground. Every method has a live demo, HTTP inspector, and step-by-step explanation — so you can see exactly what's happening under the hood.

---

## Quick Start

```bash
cd auth-explorer
npm install
cp .env.example .env        # edit with your secrets
npm start
# → http://localhost:3002
```

Windows users can instead double-click `START.cmd` (runs `npm install` if `node_modules` is missing, copies `.env.example` to `.env` if missing, then starts the server) and `STOP.cmd` to stop processes listening on port 3002.

---

## What's inside

| # | Route | Auth Method | What you'll see |
|---|-------|-------------|-----------------|
| 1 | `/basic` | Basic Authentication | Base64 encoding of credentials in the Authorization header |
| 2 | `/digest` | Digest Authentication | 2-step challenge-response, MD5 hash computation shown step by step |
| 3 | `/apikey` | API Keys | Generate a key, use it via `X-API-Key` header OR `?api_key=` query param |
| 4 | `/session` | Session-Based Auth | Cookie lifecycle: `Set-Cookie`, session lookup, logout/destroy |
| 5 | `/jwt` | JWT / Bearer Tokens | Signed token with colored header.payload.signature breakdown |
| 6 | `/refresh` | Refresh Token Rotation | 30-second access tokens + refresh flow with live countdown |
| 7 | `/oauth` | OAuth 2.0 (GitHub) | Full Authorization Code flow with GitHub, access token + profile |
| 8 | `/oidc` | OpenID Connect | ID token claims (sub, iss, aud, name, email, picture) |
| 9 | `/sso` | Single Sign-On | Login once → access App A and App B without re-logging in |
| 10 | `/comparison` | SAML vs OIDC | Side-by-side flow diagrams and feature comparison table |

**Demo credentials:** `alice / password123` · `bob / letmein`

---

## Setting up GitHub OAuth (for demos 7 & 8)

1. Go to **github.com/settings/developers** → *OAuth Apps* → **New OAuth App**
2. Fill in:
   - Application name: `Auth Explorer`
   - Homepage URL: `http://localhost:3002`
   - Authorization callback URL: `http://localhost:3002/oauth/callback`
3. Click **Register application**
4. Copy the **Client ID** and generate a **Client Secret**
5. Paste both into your `.env` file:
   ```
   GITHUB_CLIENT_ID=your_id_here
   GITHUB_CLIENT_SECRET=your_secret_here
   ```
6. Restart the server — the GitHub buttons will now be active

> Without GitHub credentials, the OAuth and OIDC pages still load and show the flow diagram — you just can't click "Login with GitHub".

---

## Try breaking things (this is where the real learning happens)

### Basic Auth
- Open DevTools → Network → watch the `Authorization` header on every request
- Change the password — what error do you get? What hint does the server give?
- Copy the `Basic YWxpY2...` value and decode it: `atob("YWxpY2...") → alice:password123`
- **Takeaway:** Base64 is trivially reversible — always use HTTPS!

### Digest Auth
- Replay the same `response` hash twice — the server rejects it (nonces expire)
- Change one character in the hash — watch the MD5 mismatch
- **Takeaway:** Even if someone intercepts the hash, they can't reuse it

### JWT
- Go to `/jwt`, log in, copy your token
- Paste it at **jwt.io** — see the decoded payload in real-time
- Change `"role":"user"` to `"role":"admin"` in the payload, re-encode, paste it back
- **Takeaway:** The signature fails — the server knows you tampered with it
- Change the `exp` timestamp to a past date — what error do you see?

### Refresh Tokens
- Log in, wait 30 seconds — watch the access token expire
- Try "Access Protected Route" after expiry — you get a 401
- Click "Refresh" — new access token issued, countdown resets
- Try using the **old** refresh token again after rotation — it's been marked `used`
- **Takeaway:** Rotation means stolen refresh tokens can only be used once

### Sessions
- Log in, open DevTools → Application → Cookies — find `connect.sid`
- Delete the cookie manually — refresh the page → you're logged out
- Log in again, then click Logout — check the `Set-Cookie` response header; it clears the cookie
- **Takeaway:** The session exists on the server; the cookie is just a pointer to it

### SSO
- Log in via the IdP
- Access App A and App B — both work
- Delete the `connect.sid` cookie manually
- Try App A again — 401, SSO broken
- **Takeaway:** If the IdP session dies, all apps lose access simultaneously

---

## Environment Variables

See `.env.example` for all options:

```
PORT=3002
SESSION_SECRET=          # random string, used to sign session cookies
JWT_SECRET=              # random string, used to sign JWTs
GITHUB_CLIENT_ID=        # from github.com/settings/developers
GITHUB_CLIENT_SECRET=    # from github.com/settings/developers
GITHUB_CALLBACK_URL=http://localhost:3002/oauth/callback
```

---

## Architecture Notes

- **No database** — all state is in-memory (restart resets everything)
- **No HTTPS** — learning-only; never deploy this as-is
- Private keys stored in `.env` only — never commit real secrets
- Access tokens expire in **30 seconds** (not 15 min) so you can watch expiry happen live
