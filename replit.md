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

#### Demo Data
- 2 demo projects (Riverside Modern Home + Downtown Office Renovation)
- 6 demo messages across projects
- 3 pending approvals
- 4 daily updates
- Full schedule timelines
- Multiple invoices (paid, sent, overdue)
- Change orders (submitted, approved)
- Files catalog
