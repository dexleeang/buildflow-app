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
- `pnpm --filter @workspace/scripts run seed` — (re)seed database with all demo data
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
- `@buildflow_onboarded_v1` — walkthrough shown flag (per device)
- `@buildflow_notif_banner_dismissed` — persistent banner dismissal flag
- `@buildflow_notif_asked` — notification permission requested flag

#### Invite System
- `POST /api/invites` — builder creates invite; returns 8-char alphanumeric code (SMTP email optional)
- `POST /api/invites/accept` — any user redeems code to join project as client or contractor
- `GET /api/invites` — list invites created by the authenticated builder
- Code expires 30 days from creation; gracefully skips email if SMTP_HOST/SMTP_USER/SMTP_PASS not set

#### Payment System
- `POST /api/payments/create-intent` — client creates payment intent for outstanding invoice amount
- `POST /api/payments/confirm` — confirm payment; updates invoice amountPaid + status automatically
- `GET /api/payments/:invoiceId` — list payments for an invoice
- Simulated mode (no STRIPE_SECRET_KEY): skips Stripe, creates local payment record, instantly confirmable
- Real mode: uses Stripe PaymentIntents; set STRIPE_SECRET_KEY env var to activate

#### Project Creation Flow
- 3-step modal (`components/ProjectCreationFlow.tsx`) replaces the old builder-only action sheet stub
- Step 1: name, address, project type (picker), sq footage, floors, stage (picker), dates, description
- Step 2: client email + name (optional — generates invite code on project creation)
- Step 3: success screen with invite code displayed; code also emailed if SMTP configured
- Wired to HomeScreen "Create Your First Project" button (empty state) and Projects tab action sheet

#### Payment Bottom Sheet
- `components/PaymentBottomSheet.tsx` — card form with number formatter, expiry, CVC
- Calls create-intent then confirm; shows success animation + updates invoice in AppDataContext via `updateInvoice`
- Replaces old Alert-only payment prompt in finance.tsx

#### Walkthrough Modal
- `components/WalkthroughModal.tsx` — 3-slide per-role first-launch walkthrough
- Gated by AsyncStorage key `@buildflow_onboarded_v1` (never shows again once dismissed)
- Builder: Welcome → Invite Team → Quotes & Invoices
- Contractor: Welcome → Stay Connected → Join via Code
- Client: Welcome → Approve Changes → Pay Invoices

#### Empty States
- BuilderHome with 0 projects shows a full welcome card with "Create Your First Project" orange CTA
- Feature hint pills below the button (invite team, schedule, quotes)

#### Bug Fixes
- Removed `GreepingHeader` typo wrapper; ContractorHome now uses `GreetingHeader` directly
- Notification banner dismissal now persists across app restarts via `@buildflow_notif_banner_dismissed` AsyncStorage key
- Badge counts capped at 99+ via `formatBadge()` helper in index.tsx
- Project interface extended with `projectType?`, `squareFootage?`, `floors?`, `clientName?`
- AppDataContext gains `addProject(input) → Promise<Project>` and `updateInvoice(id, updates)` functions

#### Quote/Proposal Overhaul (DATA_VERSION v9)
- **Project Specs in Quote Builder**: Step 1 now includes Square Footage (required for send), Project Type (pill selector: New Build/Renovation/Addition/Commercial/Other), and Floors (pill selector: 1/2/3/4+); fields stored on `Quote` as `squareFootage`, `projectType`, `floors`
- **Proposal Audit Trail**: `Proposal` interface includes `auditLog: ProposalAuditEntry[]`; `addProposal` and `updateProposalStatus` auto-log events; `markProposalViewed` logs client view; full "Record of Events" in `ProposalDetailModal`
- **E-Signature & Lock**: `ProposalDetailModal` shows e-sig modal (checkbox + typed name + legal timestamp); once accepted, renders "SIGNED & ACCEPTED" green banner + signature block (bordered box)
- **Drawings Library**: `Drawing` interface with `category`, `version`, `versionNote`, `uploadedByName`, `fileType`; `DRAWING_CATEGORIES` and `DRAWING_CATEGORY_LABELS` exported from AppDataContext; Drawings tab on active projects with category pills, search, grouped cards, and upload button for builders/contractors
- **Project Audit Log**: `ProjectAuditEntry` interface (`event`, `actor`, `timestamp`); `getProjectAuditLog` and `addProjectAuditEntry` context functions; "Project Record" section at bottom of Overview tab shows up to 8 entries with colored dots

#### Demo Data (v9)
- 17 demo projects across all statuses (active, on_hold, planning, completed)
- 11 messages (project threads + update-reply threads)
- 5 daily updates with colored photo placeholders
- 3 pending approvals
- 5 invoices (paid, sent, overdue)
- 2 quotes (both approved)
- 4 change orders (submitted, approved)
- 1 proposal (sent, with audit log)
- 6 calendar events on proj-1
- 15 schedule items across proj-1 and proj-2
- 7 drawings across all categories
- 2 project audit log entries for proj-1
- Data versioning via `buildflow_data_version` key (current: v9)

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
