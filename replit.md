# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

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

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Artifacts

### BuildFlow (artifacts/buildflow)
- **Type**: Expo mobile app
- **Preview Path**: `/`
- **Description**: Construction project management app for builders, contractors, and clients

#### Architecture
- **Auth**: `context/AuthContext.tsx` — role-based auth with AsyncStorage persistence
- **Data**: `context/AppDataContext.tsx` — demo data for projects, messages, approvals, invoices, etc.
- **Navigation**: Expo Router file-based routing
  - `app/onboarding/index.tsx` — role selection landing screen
  - `app/onboarding/signup.tsx` — sign up form
  - `app/onboarding/login.tsx` — login form
  - `app/(tabs)/index.tsx` — home dashboard
  - `app/(tabs)/messages.tsx` — project messages list
  - `app/(tabs)/projects.tsx` — projects list
  - `app/(tabs)/approvals.tsx` — approvals center
  - `app/(tabs)/finance.tsx` — invoices & finance
  - `app/project/[id]/index.tsx` — project detail (7 tabs)
  - `app/project/[id]/messages.tsx` — project team chat

#### Roles
- **Builder**: Full project management, quotes, invoices, change orders
- **Contractor**: View assigned projects, post daily updates, submit change requests  
- **Client**: View progress, approve/reject quotes and changes, pay invoices

#### Key Components
- `components/SignatureApprovalModal.tsx` — typed e-signature modal with legal checkbox, cost/schedule summary, success state
- `components/ApprovalCard.tsx` — approval card with read-receipt tracking (viewerRole prop, markApprovalViewed); Sign & Approve → signature modal
- `components/UpdatePhotoCard.tsx` — PhotoThumb and PhotoGrid for colored photo placeholders (no real uploads)
- `components/CreateUpdateSheet.tsx` — reusable bottom-sheet for posting site updates (3 photo slots, 7-category picker, caption, Post gating)
- `components/MessageBubble.tsx` — message bubbles
- `components/DevRoleSwitcher.tsx` — dev-only floating role switcher button (__DEV__ only)

#### Navigation additions
- `app/(tabs)/profile.tsx` — avatar header, archive prompts for completed projects, archived list, account info, sign-out
- `_layout.tsx` — Profile tab added (4th tab)

#### Features
- **Updates Tab** (project detail) — visual feed with category banners, colored photo grids, builder badge, tap-to-detail modal; create update via reusable `CreateUpdateSheet`
- **Archived Project Mode** — `profile.tsx` shows completed projects in an "Archived" section; tapping opens `project/[id]?archived=1` which shows a read-only "Completed · Archived · Read-only" banner and hides FAB / edit actions
- **Signature Approvals** — clients sign approvals via typed e-signature flow; signed badge shows on approved items
- **Approval Read Receipts** — `AppDataContext` tracks `approvalViewedAt`; auto-marks when client views; shows "Viewed · time" or "Not yet viewed" dot for builders/contractors
- **Post a Site Update shortcut** — orange pill button on BuilderHome and ContractorHome above the activity feed; opens `CreateUpdateSheet`
- **Push Notification Permission** — `hooks/useNotifications.ts` requests permission on first launch; if denied, shows dismissible "Enable notifications in Settings" banner on HomeScreen root
- **Chat with Image Picker** — 📷 button opens modal to choose from project update photos; selected photo appears inline
- **Mark Messages Read** — entering a chat thread auto-marks all messages as read; badge clears
- **Dev Role Switcher** — 🛠 floating button for fast role switching during development

#### Storage Keys
- `@buildflow_thread_read` — thread read timestamps
- `@buildflow_approval_viewed` — approval viewed timestamps (read receipts)
- `@buildflow_archived` — archived project IDs

#### Demo Data (v4)
- 2 demo projects (Riverside Modern Home + Downtown Office Renovation)
- 7 demo messages including 1 with update photo attachment
- 3 pending approvals (ready to sign as client)
- 5 daily updates with 12 colored photo placeholders across framing/plumbing/hvac/milestone categories
- Full schedule timelines
- Multiple invoices (paid, sent, overdue)
- Change orders (submitted, approved)
- Files catalog
- Data versioning via `buildflow_data_version` key to handle schema migrations
