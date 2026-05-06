# PLAN — Auth + Dashboard Scaffold

> Status: Awaiting confirmation before any code is written.
> Created: 2026-05-07

---

## What This Builds

A Next.js 14 dashboard shell (`apps/dashboard/`) with Microsoft Entra External ID authentication wired end-to-end. When complete:

- Visiting `/` shows a public landing page with a "Sign in" button
- Clicking "Sign in" redirects to the Entra External ID login screen
- MFA is enforced for all users (test accounts excluded via security group)
- MSPs can optionally sign in with their own company Microsoft 365 / Azure AD account (federated SSO)
- After login, the user lands on `/dashboard` — a protected page showing their name and tenant
- Logging out returns them to `/`
- The auth token is structured so Azure Functions can validate it in a later sprint (JWT audience + issuer set correctly from day one)

**What this does NOT build:** the actual dashboard content (controller list, change feed, alert history). That is the next sprint. This sprint is: auth works, shell is in place, protected routes are enforced.

---

## Pre-Work Required From Zac (Manual Steps)

These cannot be scripted — they require browser login with the runstate.one account.

**Step 1 — Create Azure subscription under runstate.one**
- Log into portal.azure.com with accounts@runstate.one
- Create a new subscription: "RunState Dev"
- Note the Subscription ID (needed for Bicep deployment)

**Step 2 — Create Entra External ID tenant**
- In the new subscription: search "Microsoft Entra External ID" → Create tenant
- Tenant type: **External** (not Workforce)
- Name: `RunState` | Domain: `runstate.onmicrosoft.com` (or custom `auth.runstate.one` later)
- Region: **Australia** (data residency)
- Note the Tenant ID

**Step 3 — Register the dashboard app**
- Inside the External ID tenant → App registrations → New registration
- Name: `RunState Dashboard`
- Redirect URI (Web): `http://localhost:3000/api/auth/callback/azure-ad` (dev) and `https://dashboard.runstate.one/api/auth/callback/azure-ad` (prod — add later)
- After creation: note the **Application (client) ID**
- Certificates & Secrets → New client secret → note the **Secret Value**

**Step 4 — Enable Azure AD federation (MSP SSO)**
- Inside External ID tenant → External Identities → All identity providers
- Add: Microsoft Entra ID (for MSPs to log in with their own M365 accounts)
- This allows an MSP to click "Sign in with Microsoft" and use their corporate credentials

**Step 5 — Configure MFA**
- Security → Conditional Access → New policy
- Name: `Require MFA`
- Users: All users
- Grant: Require MFA
- Create a security group: `TestUsers` — add Zac's test account to this group
- Exclude `TestUsers` group from the policy
- Enable policy

---

## What Claude Code Builds

### 1. Update monorepo to include `apps/`

`package.json` workspace config currently only covers `packages/*`. Add `apps/*`.

### 2. Scaffold `apps/dashboard/`

Next.js 14 App Router, TypeScript strict, Tailwind CSS (minimal — just enough to not look broken).

```
apps/dashboard/
├── app/
│   ├── layout.tsx          ← root layout, session provider
│   ├── page.tsx            ← public landing page (Sign in button)
│   ├── dashboard/
│   │   └── page.tsx        ← protected page (requires auth)
│   └── api/
│       └── auth/
│           └── [...nextauth]/
│               └── route.ts  ← next-auth handler
├── components/
│   └── SignInButton.tsx
├── lib/
│   └── auth.ts             ← next-auth config (Entra External ID provider)
├── middleware.ts            ← protects /dashboard/* routes
├── next.config.ts
├── package.json
└── tsconfig.json
```

### 3. Auth library choice

**`next-auth` v5 (Auth.js)** with the Microsoft Entra ID provider, configured to point at the External ID tenant.

Why not MSAL directly: next-auth handles the OAuth callback, session management, and middleware protection with ~30 lines of config. MSAL requires 200+ lines of boilerplate for the same result. For a solo founder, the DX gap is a real cost.

### 4. Hosting consideration — cost declaration

> **Cost:** Azure Static Web Apps **Standard tier** = ~$14 AUD/month.

Next.js 14 App Router with next-auth requires server-side rendering for auth callbacks. Azure Static Web Apps Free tier only supports static export — it cannot run SSR. The Standard tier adds Next.js hybrid rendering support.

**Alternative considered:** Vercel free tier — no cost, excellent Next.js support, but US-hosted (same IRAP blocker as Clerk). Ruled out for the same reason we ruled out Clerk.

**Decision:** Azure Static Web Apps Standard at ~$14 AUD/mo. Logged in `Finance/COSTS.md`.

### 5. Middleware — protected routes

`middleware.ts` uses next-auth's `auth()` helper to redirect unauthenticated users from `/dashboard/*` to the sign-in page. No custom route guard logic needed.

### 6. JWT configuration for Azure Functions

The next-auth session token will include the Entra External ID `sub`, `email`, and `tenantId` claims. The JWT `audience` is set to the dashboard app's client ID. This is the correct shape for Azure Functions to validate in the API package (next sprint) — nothing needs to change when we add the API layer.

---

## Files Changed / Created

| File | Change |
|---|---|
| `package.json` (root) | Add `"apps/*"` to workspaces |
| `apps/dashboard/` | New — entire Next.js app |
| `infra/main.bicep` | Add Azure Static Web Apps resource |
| `Finance/COSTS.md` | Add Static Web Apps Standard ~$14 AUD/mo |
| `CLAUDE.md` | OI-14 resolved, sprint item ticked |

---

## How We'll Know It Works

1. `npm run dev` in `apps/dashboard/` starts on localhost:3000
2. Visiting `/dashboard` without being logged in redirects to `/`
3. Clicking "Sign in" opens the Entra External ID login screen
4. Logging in with Zac's test account completes successfully
5. MFA prompt fires (unless test account is in the excluded group)
6. After login, `/dashboard` is accessible and shows the logged-in user's name/email
7. Signing out returns to `/`
8. Attempting to visit `/dashboard` directly after sign-out redirects back to sign-in

---

## Sequence

1. Zac completes Steps 1–5 above (manual Azure portal work)
2. Zac shares: Tenant ID, Client ID, Client Secret
3. Claude Code executes the build steps above
4. Verify against the test checklist
