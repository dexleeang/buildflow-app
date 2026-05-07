# BuildFlow

BuildFlow is a construction project management app for builders, contractors, and clients.

## Run & Operate

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — (re)seed database with all demo data
- `pnpm --filter @workspace/api-server run dev` — run API server locally

**Required Environment Variables:**
- `STRIPE_SECRET_KEY` (for real payment processing + subscriptions)
- `STRIPE_PRICE_BUILDER` — Stripe Price ID for Builder plan ($499/mo)
- `STRIPE_PRICE_CONTRACTOR_BASIC` — Stripe Price ID for Contractor plan ($299/mo)
- `STRIPE_PRICE_CONTRACTOR_PRO_UPGRADE` — Stripe Price ID for RFP unlock ($199 one-time)
- `STRIPE_WEBHOOK_SECRET` — Stripe webhook signing secret
- `STRIPE_PORTAL_RETURN_URL` — (optional) return URL after Stripe portal session
- `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` (for email invites)

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Where things live

- `artifacts/buildflow/` — Expo mobile app source
    - `context/AuthContext.tsx` — Role-based authentication
    - `context/AppDataContext.tsx` — Demo data management
    - `context/SubscriptionContext.tsx` — Subscription status provider
    - `lib/permissions.ts` — Permission engine (canCreateProject, canPostRFP, etc.)
    - `components/PaywallModal.tsx` — Reusable paywall sheet
    - `components/SubscriptionBanner.tsx` — Amber lockout banner for past_due/cancelled
    - `app/` — Expo Router file-based routing
- `artifacts/api-server/src/routes/subscriptions.ts` — Stripe subscription endpoints
- `artifacts/api-server/src/lib/projectAdmin.ts` — `isProjectAdmin()` helper
- `lib/db/src/schema/index.ts` — Database schema (source of truth)

## Architecture decisions

- **Monorepo Structure**: pnpm workspaces for consistent tooling and dependency management.
- **Role-Based Access Control**: Implemented at the application level (`AuthContext.tsx`) with a dedicated permissions engine (`lib/permissions.ts`) for subscription-aware gating.
- **Subscription System**: Stripe Checkout + webhook-driven status updates. Subscription data stored on `usersTable` (status, tier, period end, Stripe IDs). Webhook raw body is parsed before `express.json()` in `app.ts`.
- **Contractor Admin Mode**: Contractors can create their own projects — stored with `ownerRole: "contractor"` and `contractorAdminId`. `isProjectAdmin()` helper checks both `builderId` and `contractorAdminId`.
- **Demo Data Integration**: `AppDataContext.tsx` provides seeded demo data without a live backend. Data versioning (`buildflow_data_version`) handles schema evolution.
- **AI-Powered Workflows**: Integrates Anthropic's Claude for AI-powered proposal generation and voice command intent detection.

## Product

- **Project Management**: Create, manage, and track construction projects from planning to completion.
- **Subscription Paywalls**: Builder ($499/mo) and Contractor ($299/mo) plans gate project creation, RFPs, proposals, and invoices. Past-due accounts enter read-only mode with a persistent amber banner.
- **Contractor Admin Mode**: Contractors with a subscription can create and fully manage their own projects.
- **RFP Add-on**: Contractors can unlock RFP & subcontractor features for a $199 one-time fee.
- **Communication**: Real-time messaging with project-wide and team-only channels.
- **Approvals & Signatures**: Client approvals with typed e-signatures for quotes and change orders.
- **Financial Management**: Quotes, invoices, and payment processing.
- **Daily Updates**: Site updates with photos and categories.
- **Voice AI Assistant**: Voice commands for calendar events, daily updates, and more.

## User preferences

- _Populate as you build_

## Gotchas

- **DB Schema Changes**: Always run `pnpm --filter @workspace/db run push` after modifying `lib/db/src/schema/index.ts`.
- **Stripe Webhook Raw Body**: `/api/subscriptions/webhook` uses `express.raw()` registered in `app.ts` BEFORE `express.json()`. Do not reorder.
- **Stripe API Version**: Must match the installed `stripe` package — currently `2026-04-22.dahlia`.
- **Stripe vs. Simulated Payments**: Invoice payment processing falls back to simulation when `STRIPE_SECRET_KEY` is absent. Subscription endpoints will error without it.
- **API Spec Regeneration**: If `packages/api-spec/openapi.yaml` is updated, run `pnpm --filter @workspace/api-spec run codegen`.
- **SMTP for Invites**: Email sending for invites is skipped if SMTP env vars are absent.
- **Native Voice Transcription**: Requires a dev build of the Expo app (due to `expo-av` requirements).

## Pointers

- [Expo Router documentation](https://docs.expo.dev/router/overview/)
- [Drizzle ORM documentation](https://orm.drizzle.team/docs/overview)
- [Stripe API documentation](https://stripe.com/docs/api)
- [Stripe Webhooks guide](https://stripe.com/docs/webhooks)
