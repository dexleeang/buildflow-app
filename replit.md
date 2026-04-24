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
  - `app/(tabs)/approvals.tsx` — approvals center (hidden from tab bar, still navigable)
  - `app/(tabs)/finance.tsx` — invoices & finance (hidden from tab bar, still navigable)
  - `app/project/[id]/index.tsx` — project detail (7 tabs + Drawings tab for active projects)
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
- `components/ProposalCard.tsx` — compact card for proposals with status chip, validity, totals, sender/recipient info
- `components/ProposalDetailModal.tsx` — full-screen proposal viewer; clients can Accept (e-sign), Request Changes, or Decline
- `components/CreateProposalModal.tsx` — AI-powered proposal generator; rough notes → Claude → structured line items, summary, notes; manual form + client picker

#### Navigation additions
- `app/(tabs)/profile.tsx` — avatar header, archive prompts for completed projects, archived list, account info, sign-out
- `_layout.tsx` — 6-tab layout: Home, Messages, Projects (merged approvals sub-tab), Schedule, Finance, Profile. Approvals tab hidden via `href: null` but still routable.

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

#### Quote/Proposal Overhaul (DATA_VERSION v9)
- **Project Specs in Quote Builder**: Step 1 now includes Square Footage (required for send), Project Type (pill selector: New Build/Renovation/Addition/Commercial/Other), and Floors (pill selector: 1/2/3/4+); fields stored on `Quote` as `squareFootage`, `projectType`, `floors`
- **Proposal Audit Trail**: `Proposal` interface includes `auditLog: ProposalAuditEntry[]`; `addProposal` and `updateProposalStatus` auto-log events; `markProposalViewed` logs client view; full "Record of Events" in `ProposalDetailModal`
- **E-Signature & Lock**: `ProposalDetailModal` shows e-sig modal (checkbox + typed name + legal timestamp); once accepted, renders "SIGNED & ACCEPTED" green banner + signature block (bordered box)
- **Drawings Library**: `Drawing` interface with `category`, `version`, `versionNote`, `uploadedByName`, `fileType`; `DRAWING_CATEGORIES` and `DRAWING_CATEGORY_LABELS` exported from AppDataContext; Drawings tab on active projects with category pills, search, grouped cards, and upload button for builders/contractors
- **Project Audit Log**: `ProjectAuditEntry` interface (`event`, `actor`, `timestamp`); `getProjectAuditLog` and `addProjectAuditEntry` context functions; "Project Record" section at bottom of Overview tab shows up to 8 entries with colored dots

#### Demo Data (v5)
- 2 demo projects (Riverside Modern Home + Downtown Office Renovation)
- 7 demo messages including 1 with update photo attachment
- 3 pending approvals (ready to sign as client)
- 5 daily updates with 12 colored photo placeholders across framing/plumbing/hvac/milestone categories
- Full schedule timelines
- Multiple invoices (paid, sent, overdue)
- Change orders (submitted, approved)
- Files catalog
- 1 demo proposal (builder-1 Marcus Rivera → James Thompson, $47,500 kitchen renovation, status: "sent")
- 6 demo calendar events on proj-1 (2 milestones, 1 inspection, 1 delivery, 1 site visit, 1 personal note — all in April 2026)
- Data versioning via `buildflow_data_version` key to handle schema migrations (current: v7)

#### Quote Builder
- **Entry point**: Builder/Contractor only — `+` button on Projects tab → "New Quote"
- **Components**: `QuoteBuilderModal.tsx` (3-step builder) + `QuoteViewModal.tsx` (client signing view)
- **Step 1 — Client Info**: Quote number, company name, client name, client phone, project address
- **Step 2 — Line Items**: 6 category pills (Pre-Construction, Demolition, Construction, Mechanical, Finishes, General Items); each category shows preset library + added items + custom entry form with mic dictation button (Web Speech API); toggle to save custom items to library
- **Step 3 — Preview**: Full quote preview grouped by category with sub-totals; HST 13% calculation; editable terms & conditions; "Send for Signature" creates an Approval record with `quoteId` reference
- **Client flow**: Approval card in Approvals tab shows "View & Sign Quote" button → opens QuoteViewModal → typed e-signature + checkbox acknowledgement → signs quote + approval simultaneously
- **Preset library**: 35 built-in presets seeded from Pine Glen Homes PDF across all 6 categories; custom presets persist in `quotePresets` array in AppData; `addQuotePreset` / `removeQuotePreset` context functions
- **New context functions**: `createQuote`, `updateQuote`, `sendQuoteForSignature`, `addApproval`, `addQuotePreset`, `removeQuotePreset`, `getQuoteById`
- **Quote interface additions**: `quoteNumber`, `companyName`, `clientName`, `clientPhone`, `projectAddress`, `quoteNumber`, `taxRate`, `sentAt`, `legalText`, `signedName`, `signedAt`
- **Approval interface addition**: `quoteId` optional field links approval to a Quote record

#### Voice AI Assistant
- **Entry point**: Microphone icon in every tab screen header (Builder/Contractor only, hidden from Clients)
- **Placement**: Left of profile avatar on Home; rightmost header button on all other screens
- **Web**: Uses Web Speech API (full functionality in browser preview)
- **Native**: Uses expo-av for permission request; voice transcription requires dev build
- **States**: idle → listening (orange pulsing mic) → processing → confirming/unknown_result
- **Overlay**: `VoiceAssistantContext` + `VoiceOverlay` (banner + confirm card) rendered at root layout level
- **Actions on confirm**: calendar → `addCalendarEvent`, update → `addDailyUpdate` (voicePosted=true), approval → `addChangeOrder`
- **Permissions**: NSMicrophoneUsageDescription in iOS infoPlist, RECORD_AUDIO in Android

#### AI Integration
- **Proposal endpoint**: `POST /api/generate-proposal` — structured cost proposal from rough notes
- **Voice endpoint**: `POST /api/voice-command` — intent detection from transcript (calendar/update/approval/unknown)
- **Model**: claude-sonnet-4-5 / claude-sonnet-4-6 via `@workspace/integrations-anthropic-ai` (Replit-managed key)
- **Input**: `roughNotes` string (builder's informal description)
- **Output**: `{ proposal: { projectSummary, lineItems, notes, estimatedDuration } }`
