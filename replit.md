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
- `STRIPE_SECRET_KEY` (for real payment processing)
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

- `apps/` — Contains main applications (e.g., `api-server`, `buildflow`).
- `packages/` — Houses shared libraries and utilities (e.g., `api-spec`, `db`, `integrations-anthropic-ai`, `scripts`).
- `artifacts/buildflow/` — Expo mobile app source.
    - `context/AuthContext.tsx` — Role-based authentication.
    - `context/AppDataContext.tsx` — Demo data management.
    - `app/` — Expo Router file-based routing.
    - `components/` — Reusable UI components.
- `packages/db/schema.ts` — Database schema definition.
- `packages/api-spec/openapi.yaml` — OpenAPI specification for API contracts.

## Architecture decisions

- **Monorepo Structure**: Uses pnpm workspaces for managing multiple packages with shared dependencies, ensuring consistent tooling and efficient dependency management.
- **Role-Based Access Control**: Implemented at the application level (`AuthContext.tsx`) to manage user permissions and UI presentation based on `Builder`, `Contractor`, and `Client` roles.
- **Demo Data Integration**: `AppDataContext.tsx` provides a robust system for seeding and managing demo data, crucial for development and showcasing features without a live backend. Data versioning (`buildflow_data_version`) is used for schema evolution.
- **AI-Powered Workflows**: Integrates Anthropic's Claude for features like AI-powered proposal generation and voice command intent detection, enhancing user productivity.
- **Deep Linking for Invites**: The invite system supports deep linking (`app/invite/[code].tsx`) for a seamless user onboarding experience, pre-filling signup forms with invite codes.

## Product

- **Project Management**: Create, manage, and track construction projects from planning to completion.
- **Communication**: Real-time messaging with project-wide and team-only channels.
- **Approvals & Signatures**: Facilitate client approvals with typed e-signatures for quotes, change orders, and other documents.
- **Financial Management**: Generate and manage quotes, invoices, and process payments.
- **Daily Updates**: Post site updates with photos and categorize them for easy tracking.
- **RFP System**: Builders can create RFPs, invite contractors, and award bids; contractors can respond to RFPs.
- **Voice AI Assistant**: Interact with the app using voice commands for tasks like adding calendar events or daily updates.

## User preferences

- _Populate as you build_

## Gotchas

- **DB Schema Changes**: Always run `pnpm --filter @workspace/db run push` after modifying `packages/db/schema.ts` to apply changes to the development database.
- **API Spec Regeneration**: If OpenAPI spec (`packages/api-spec/openapi.yaml`) is updated, run `pnpm --filter @workspace/api-spec run codegen` to regenerate API hooks and Zod schemas.
- **Stripe vs. Simulated Payments**: Payment processing behaves differently based on the presence of `STRIPE_SECRET_KEY`. Ensure correct env var is set for desired behavior.
- **SMTP for Invites**: Email sending for invites is skipped if SMTP environment variables (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`) are not configured.
- **Native Voice Transcription**: Requires a dev build of the Expo app for full voice transcription functionality (due to `expo-av` requirements).

## Pointers

- [pnpm-workspace skill](https://replit.com/path/to/pnpm-workspace-skill)
- [Expo Router documentation](https://docs.expo.dev/router/overview/)
- [Drizzle ORM documentation](https://orm.drizzle.team/docs/overview)
- [Zod documentation](https://zod.dev/)
- [Orval documentation](https://orval.dev/)
- [Anthropic AI documentation](https://docs.anthropic.com/)
- [Stripe API documentation](https://stripe.com/docs/api)