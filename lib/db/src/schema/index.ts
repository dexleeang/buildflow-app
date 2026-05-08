import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  real,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// ── users ────────────────────────────────────────────────────────────────────
export const usersTable = pgTable("users", {
  id:                           text("id").primaryKey(),
  fullName:                     text("full_name").notNull(),
  email:                        text("email").notNull().unique(),
  phone:                        text("phone").notNull(),
  username:                     text("username").notNull().unique(),
  passwordHash:                 text("password_hash").notNull(),
  role:                         text("role").notNull(),
  companyName:                  text("company_name"),
  createdAt:                    timestamp("created_at").defaultNow(),
  subscriptionStatus:           text("subscription_status").default("free"),
  subscriptionTier:             text("subscription_tier"),
  subscriptionStartedAt:        timestamp("subscription_started_at"),
  subscriptionCurrentPeriodEnd: timestamp("subscription_current_period_end"),
  stripeCustomerId:             text("stripe_customer_id"),
  stripeSubscriptionId:         text("stripe_subscription_id"),
});

// ── projects ─────────────────────────────────────────────────────────────────
export const projectsTable = pgTable("projects", {
  id:                     text("id").primaryKey(),
  name:                   text("name").notNull(),
  address:                text("address").notNull(),
  clientId:               text("client_id").notNull(),
  clientEmail:            text("client_email"),
  clientName:             text("client_name"),
  builderId:              text("builder_id").notNull(),
  contractorIds:          jsonb("contractor_ids").$type<string[]>().default([]),
  status:                 text("status").notNull(),
  stage:                  text("stage").notNull(),
  completionPercent:      integer("completion_percent").default(0),
  startDate:              text("start_date").notNull(),
  estimatedEndDate:       text("estimated_end_date").notNull(),
  description:            text("description").notNull(),
  projectType:            text("project_type"),
  squareFootage:          integer("square_footage"),
  floors:                 integer("floors"),
  createdAt:              timestamp("created_at").defaultNow(),
  ownerRole:              text("owner_role").default("builder"),
  contractorAdminId:      text("contractor_admin_id"),
  rfpUnlocked:            boolean("rfp_unlocked").default(false),
  budgetEstimated:        integer("budget_estimated").default(0),
  budgetApprovedChanges:  integer("budget_approved_changes").default(0),
  budgetInvoiced:         integer("budget_invoiced").default(0),
  budgetPaid:             integer("budget_paid").default(0),
});

// ── subscriptions ─────────────────────────────────────────────────────────────
export const subscriptionsTable = pgTable("subscriptions", {
  id:                   text("id").primaryKey(),
  userId:               text("user_id").notNull(),
  tier:                 text("tier").notNull(),
  status:               text("status").notNull(),
  stripeSubscriptionId: text("stripe_subscription_id"),
  stripeCustomerId:     text("stripe_customer_id"),
  currentPeriodStart:   timestamp("current_period_start"),
  currentPeriodEnd:     timestamp("current_period_end"),
  cancelledAt:          timestamp("cancelled_at"),
  createdAt:            timestamp("created_at").defaultNow(),
});

// ── payment_history ───────────────────────────────────────────────────────────
export const paymentHistoryTable = pgTable("payment_history", {
  id:                   text("id").primaryKey(),
  userId:               text("user_id").notNull(),
  amount:               integer("amount").notNull(),
  currency:             text("currency").default("usd"),
  status:               text("status").notNull(),
  description:          text("description"),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  createdAt:            timestamp("created_at").defaultNow(),
});

// ── messages ─────────────────────────────────────────────────────────────────
export const messagesTable = pgTable("messages", {
  id:          text("id").primaryKey(),
  projectId:   text("project_id").notNull(),
  threadId:    text("thread_id").notNull(),
  senderId:    text("sender_id").notNull(),
  senderName:  text("sender_name").notNull(),
  senderRole:  text("sender_role").notNull(),
  content:     text("content").notNull(),
  timestamp:   timestamp("timestamp").defaultNow(),
  isRead:      boolean("is_read").default(false),
  attachments: jsonb("attachments").$type<Record<string, unknown>[]>(),
  channel:     text("channel").default("project"),
});

// ── daily_updates ─────────────────────────────────────────────────────────────
export const dailyUpdatesTable = pgTable("daily_updates", {
  id:               text("id").primaryKey(),
  projectId:        text("project_id").notNull(),
  authorId:         text("author_id").notNull(),
  authorName:       text("author_name").notNull(),
  authorRole:       text("author_role").notNull(),
  date:             text("date").notNull(),
  title:            text("title"),
  content:          text("content").notNull(),
  weather:          text("weather"),
  blockers:         text("blockers"),
  photos:           jsonb("photos").$type<Record<string, unknown>[]>().default([]),
  category:         text("category"),
  isOfficialUpdate: boolean("is_official_update").default(false),
  voicePosted:      boolean("voice_posted").default(false),
});

// ── approvals ─────────────────────────────────────────────────────────────────
export const approvalsTable = pgTable("approvals", {
  id:               text("id").primaryKey(),
  projectId:        text("project_id").notNull(),
  type:             text("type").notNull(),
  title:            text("title").notNull(),
  submittedBy:      text("submitted_by").notNull(),
  submittedByRole:  text("submitted_by_role").notNull(),
  priceImpact:      integer("price_impact").default(0),
  scheduleImpact:   integer("schedule_impact").default(0),
  status:           text("status").default("pending"),
  createdAt:        timestamp("created_at").defaultNow(),
  description:      text("description"),
  quoteId:          text("quote_id"),
  signedName:       text("signed_name"),
  signatureType:    text("signature_type"),
  signedAt:         timestamp("signed_at"),
  signatureComment: text("signature_comment"),
});

// ── invoices ──────────────────────────────────────────────────────────────────
export const invoicesTable = pgTable("invoices", {
  id:            text("id").primaryKey(),
  projectId:     text("project_id").notNull(),
  invoiceNumber: text("invoice_number").notNull(),
  status:        text("status").notNull(),
  items:         jsonb("items").$type<Record<string, unknown>[]>().default([]),
  subtotal:      integer("subtotal").default(0),
  tax:           integer("tax").default(0),
  total:         integer("total").default(0),
  amountPaid:    integer("amount_paid").default(0),
  dueDate:       text("due_date").notNull(),
  issuedDate:    text("issued_date").notNull(),
});

// ── quotes ────────────────────────────────────────────────────────────────────
export const quotesTable = pgTable("quotes", {
  id:             text("id").primaryKey(),
  projectId:      text("project_id").notNull(),
  quoteNumber:    text("quote_number"),
  companyName:    text("company_name"),
  clientName:     text("client_name"),
  clientEmail:    text("client_email"),
  clientPhone:    text("client_phone"),
  projectAddress: text("project_address"),
  status:         text("status").default("draft"),
  items:          jsonb("items").$type<Record<string, unknown>[]>().default([]),
  subtotal:       integer("subtotal").default(0),
  tax:            integer("tax").default(0),
  taxRate:        integer("tax_rate"),
  total:          integer("total").default(0),
  createdAt:      timestamp("created_at").defaultNow(),
  sentAt:         timestamp("sent_at"),
  notes:          text("notes"),
  legalText:      text("legal_text"),
  signedName:     text("signed_name"),
  signedAt:       timestamp("signed_at"),
  squareFootage:  integer("square_footage"),
  projectType:    text("project_type"),
  floors:         integer("floors"),
});

// ── proposals ─────────────────────────────────────────────────────────────────
export const proposalsTable = pgTable("proposals", {
  id:                   text("id").primaryKey(),
  projectId:            text("project_id"),
  senderId:             text("sender_id").notNull(),
  senderName:           text("sender_name").notNull(),
  recipientClientName:  text("recipient_client_name").notNull(),
  recipientClientEmail: text("recipient_client_email").notNull(),
  recipientClientPhone: text("recipient_client_phone"),
  projectAddress:       text("project_address").notNull(),
  projectSummary:       text("project_summary").notNull(),
  lineItems:            jsonb("line_items").$type<Record<string, unknown>[]>().default([]),
  taxRate:              integer("tax_rate").default(0),
  subtotal:             integer("subtotal").default(0),
  tax:                  integer("tax").default(0),
  total:                integer("total").default(0),
  notes:                text("notes"),
  validDays:            integer("valid_days").default(30),
  estimatedDuration:    text("estimated_duration"),
  status:               text("status").default("draft"),
  createdAt:            timestamp("created_at").defaultNow(),
  sentAt:               timestamp("sent_at"),
  acceptedAt:           timestamp("accepted_at"),
  declinedAt:           timestamp("declined_at"),
  changesRequestedAt:   timestamp("changes_requested_at"),
  changesNote:          text("changes_note"),
  signedName:           text("signed_name"),
  signedAt:             timestamp("signed_at"),
  squareFootage:        integer("square_footage"),
  projectType:          text("project_type"),
  floors:               integer("floors"),
  auditLog:             jsonb("audit_log").$type<Record<string, unknown>[]>().default([]),
});

// ── change_orders ─────────────────────────────────────────────────────────────
export const changeOrdersTable = pgTable("change_orders", {
  id:               text("id").primaryKey(),
  projectId:        text("project_id").notNull(),
  title:            text("title").notNull(),
  description:      text("description").notNull(),
  costImpact:       integer("cost_impact").default(0),
  timeImpact:       integer("time_impact").default(0),
  status:           text("status").default("draft"),
  submittedBy:      text("submitted_by").notNull(),
  submittedByRole:  text("submitted_by_role").notNull(),
  createdAt:        timestamp("created_at").defaultNow(),
});

// ── calendar_events ───────────────────────────────────────────────────────────
export const calendarEventsTable = pgTable("calendar_events", {
  id:            text("id").primaryKey(),
  projectId:     text("project_id").notNull(),
  title:         text("title").notNull(),
  type:          text("type").notNull(),
  description:   text("description"),
  date:          text("date").notNull(),
  time:          text("time"),
  visibility:    text("visibility").default("everyone"),
  createdBy:     text("created_by").notNull(),
  createdByName: text("created_by_name"),
  createdByRole: text("created_by_role"),
});

// ── drawings ──────────────────────────────────────────────────────────────────
export const drawingsTable = pgTable("drawings", {
  id:             text("id").primaryKey(),
  projectId:      text("project_id").notNull(),
  name:           text("name").notNull(),
  category:       text("category").notNull(),
  fileType:       text("file_type").notNull(),
  version:        integer("version").default(1),
  versionNote:    text("version_note"),
  uploadedById:   text("uploaded_by_id").notNull(),
  uploadedByName: text("uploaded_by_name").notNull(),
  uploadedByRole: text("uploaded_by_role").notNull(),
  uploadedAt:     timestamp("uploaded_at").defaultNow(),
  url:            text("url"),
  baseDrawingId:  text("base_drawing_id"),
});

// ── project_audit_log ─────────────────────────────────────────────────────────
export const projectAuditLogTable = pgTable("project_audit_log", {
  id:        text("id").primaryKey(),
  projectId: text("project_id").notNull(),
  event:     text("event").notNull(),
  actor:     text("actor").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
});

// ── schedule_items ────────────────────────────────────────────────────────────
export const scheduleItemsTable = pgTable("schedule_items", {
  id:          text("id").primaryKey(),
  projectId:   text("project_id").notNull(),
  title:       text("title").notNull(),
  description: text("description"),
  startDate:   text("start_date").notNull(),
  endDate:     text("end_date").notNull(),
  status:      text("status").default("upcoming"),
  assignedTo:  jsonb("assigned_to").$type<string[]>().default([]),
});

// ── invites ───────────────────────────────────────────────────────────────────
export const invitesTable = pgTable("invites", {
  id:         text("id").primaryKey(),
  code:       text("code").notNull().unique(),
  projectId:  text("project_id").notNull(),
  role:       text("role").notNull(),
  email:      text("email"),
  invitedBy:  text("invited_by").notNull(),
  acceptedBy: text("accepted_by"),
  acceptedAt: timestamp("accepted_at"),
  createdAt:  timestamp("created_at").defaultNow(),
  expiresAt:  timestamp("expires_at"),
});

// ── rfps ──────────────────────────────────────────────────────────────────────
export const rfpsTable = pgTable("rfps", {
  id:                   text("id").primaryKey(),
  projectId:            text("project_id").notNull(),
  title:                text("title").notNull(),
  description:          text("description").notNull(),
  tradeCategory:        text("trade_category").notNull(),
  stage:                text("stage").notNull(),
  scopeOfWork:          text("scope_of_work").notNull(),
  budgetEstimate:       integer("budget_estimate"),
  dueDate:              text("due_date").notNull(),
  status:               text("status").default("open"),
  createdBy:            text("created_by").notNull(),
  createdAt:            timestamp("created_at").defaultNow(),
  awardedContractorId:  text("awarded_contractor_id"),
  inviteAll:            boolean("invite_all").default(false),
});

// ── rfp_responses ─────────────────────────────────────────────────────────────
export const rfpResponsesTable = pgTable("rfp_responses", {
  id:                text("id").primaryKey(),
  rfpId:             text("rfp_id").notNull(),
  contractorId:      text("contractor_id").notNull(),
  contractorName:    text("contractor_name").notNull(),
  contractorCompany: text("contractor_company"),
  submittedAt:       timestamp("submitted_at").defaultNow(),
  status:            text("status").default("submitted"),
  totalAmount:       integer("total_amount").notNull(),
  notes:             text("notes"),
  pdfUrl:            text("pdf_url"),
  lineItems:         jsonb("line_items").$type<Record<string, unknown>[]>().default([]),
});

// ── rfp_invites ───────────────────────────────────────────────────────────────
export const rfpInvitesTable = pgTable("rfp_invites", {
  id:           text("id").primaryKey(),
  rfpId:        text("rfp_id").notNull(),
  contractorId: text("contractor_id").notNull(),
  invitedAt:    timestamp("invited_at").defaultNow(),
  status:       text("status").default("pending"),
});

// ── time_clock ────────────────────────────────────────────────────────────────
export const timeClockTable = pgTable("time_clock", {
  id:             text("id").primaryKey(),
  projectId:      text("project_id").notNull(),
  userId:         text("user_id").notNull(),
  userName:       text("user_name").notNull(),
  userRole:       text("user_role").notNull(),
  clockInAt:      timestamp("clock_in_at").notNull(),
  clockOutAt:     timestamp("clock_out_at"),
  durationMinutes: integer("duration_minutes"),
  locationLat:    real("location_lat"),
  locationLng:    real("location_lng"),
  locationLabel:  text("location_label"),
  notes:          text("notes"),
  createdAt:      timestamp("created_at").defaultNow(),
});

// ── selections ────────────────────────────────────────────────────────────────
export const selectionsTable = pgTable("selections", {
  id:               text("id").primaryKey(),
  projectId:        text("project_id").notNull(),
  createdBy:        text("created_by").notNull(),
  category:         text("category").notNull(),
  title:            text("title").notNull(),
  description:      text("description"),
  deadline:         text("deadline"),
  status:           text("status").default("pending"),
  options:          jsonb("options").$type<Record<string, unknown>[]>().default([]),
  selectedOptionId: text("selected_option_id"),
  selectedAt:       timestamp("selected_at"),
  selectedBy:       text("selected_by"),
  approvedAt:       timestamp("approved_at"),
  approvedBy:       text("approved_by"),
  lockedAt:         timestamp("locked_at"),
  budgetImpact:     integer("budget_impact").default(0),
  createdAt:        timestamp("created_at").defaultNow(),
});

// ── todos ─────────────────────────────────────────────────────────────────────
export const todosTable = pgTable("todos", {
  id:               text("id").primaryKey(),
  projectId:        text("project_id").notNull(),
  createdBy:        text("created_by").notNull(),
  assignedTo:       jsonb("assigned_to").$type<string[]>().default([]),
  assignedToNames:  jsonb("assigned_to_names").$type<string[]>().default([]),
  title:            text("title").notNull(),
  description:      text("description"),
  dueDate:          text("due_date"),
  priority:         text("priority").default("normal"),
  status:           text("status").default("open"),
  visibleToClient:  boolean("visible_to_client").default(false),
  completedAt:      timestamp("completed_at"),
  completedBy:      text("completed_by"),
  checklistItems:   jsonb("checklist_items").$type<Record<string, unknown>[]>().default([]),
  createdAt:        timestamp("created_at").defaultNow(),
});

// ── files ─────────────────────────────────────────────────────────────────────
export const filesTable = pgTable("files", {
  id:             text("id").primaryKey(),
  projectId:      text("project_id").notNull(),
  uploadedBy:     text("uploaded_by").notNull(),
  uploadedByName: text("uploaded_by_name").notNull(),
  uploadedByRole: text("uploaded_by_role").notNull(),
  fileName:       text("file_name").notNull(),
  fileType:       text("file_type").notNull(),
  fileSize:       integer("file_size").notNull(),
  url:            text("url").notNull(),
  folder:         text("folder").default("General"),
  description:    text("description"),
  uploadedAt:     timestamp("uploaded_at").defaultNow(),
});

// ── warranties ────────────────────────────────────────────────────────────────
export const warrantiesTable = pgTable("warranties", {
  id:                text("id").primaryKey(),
  projectId:         text("project_id").notNull(),
  createdBy:         text("created_by").notNull(),
  title:             text("title").notNull(),
  description:       text("description").notNull(),
  category:          text("category").notNull(),
  startDate:         text("start_date").notNull(),
  endDate:           text("end_date").notNull(),
  warrantyProvider:  text("warranty_provider"),
  contactInfo:       text("contact_info"),
  status:            text("status").default("active"),
  claimsLog:         jsonb("claims_log").$type<Record<string, unknown>[]>().default([]),
  documentUrl:       text("document_url"),
  createdAt:         timestamp("created_at").defaultNow(),
});

// ── payments ──────────────────────────────────────────────────────────────────
export const paymentsTable = pgTable("payments", {
  id:                    text("id").primaryKey(),
  invoiceId:             text("invoice_id").notNull(),
  projectId:             text("project_id").notNull(),
  amount:                integer("amount").notNull(),
  currency:              text("currency").default("usd"),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  stripeClientSecret:    text("stripe_client_secret"),
  status:                text("status").default("pending"),
  createdAt:             timestamp("created_at").defaultNow(),
  confirmedAt:           timestamp("confirmed_at"),
});

// ── Insert schemas ────────────────────────────────────────────────────────────
export const insertUserSchema            = createInsertSchema(usersTable);
export const insertProjectSchema         = createInsertSchema(projectsTable);
export const insertMessageSchema         = createInsertSchema(messagesTable);
export const insertDailyUpdateSchema     = createInsertSchema(dailyUpdatesTable);
export const insertApprovalSchema        = createInsertSchema(approvalsTable);
export const insertInvoiceSchema         = createInsertSchema(invoicesTable);
export const insertQuoteSchema           = createInsertSchema(quotesTable);
export const insertProposalSchema        = createInsertSchema(proposalsTable);
export const insertChangeOrderSchema     = createInsertSchema(changeOrdersTable);
export const insertCalendarEventSchema   = createInsertSchema(calendarEventsTable);
export const insertDrawingSchema         = createInsertSchema(drawingsTable);
export const insertProjectAuditSchema    = createInsertSchema(projectAuditLogTable);
export const insertScheduleItemSchema    = createInsertSchema(scheduleItemsTable);
export const insertInviteSchema          = createInsertSchema(invitesTable);
export const insertPaymentSchema         = createInsertSchema(paymentsTable);
export const insertRfpSchema             = createInsertSchema(rfpsTable);
export const insertRfpResponseSchema     = createInsertSchema(rfpResponsesTable);
export const insertRfpInviteSchema       = createInsertSchema(rfpInvitesTable);
export const insertSubscriptionSchema    = createInsertSchema(subscriptionsTable);
export const insertPaymentHistorySchema  = createInsertSchema(paymentHistoryTable);
export const insertTimeClockSchema       = createInsertSchema(timeClockTable);
export const insertSelectionSchema       = createInsertSchema(selectionsTable);
export const insertTodoSchema            = createInsertSchema(todosTable);
export const insertFileSchema            = createInsertSchema(filesTable);
export const insertWarrantySchema        = createInsertSchema(warrantiesTable);

// ── Select types ──────────────────────────────────────────────────────────────
export type User            = typeof usersTable.$inferSelect;
export type Project         = typeof projectsTable.$inferSelect;
export type Message         = typeof messagesTable.$inferSelect;
export type DailyUpdate     = typeof dailyUpdatesTable.$inferSelect;
export type Approval        = typeof approvalsTable.$inferSelect;
export type Invoice         = typeof invoicesTable.$inferSelect;
export type Quote           = typeof quotesTable.$inferSelect;
export type Proposal        = typeof proposalsTable.$inferSelect;
export type ChangeOrder     = typeof changeOrdersTable.$inferSelect;
export type CalendarEvent   = typeof calendarEventsTable.$inferSelect;
export type Drawing         = typeof drawingsTable.$inferSelect;
export type ProjectAudit    = typeof projectAuditLogTable.$inferSelect;
export type ScheduleItem    = typeof scheduleItemsTable.$inferSelect;
export type Invite          = typeof invitesTable.$inferSelect;
export type Payment         = typeof paymentsTable.$inferSelect;
export type Rfp             = typeof rfpsTable.$inferSelect;
export type RfpResponse     = typeof rfpResponsesTable.$inferSelect;
export type RfpInvite       = typeof rfpInvitesTable.$inferSelect;
export type Subscription    = typeof subscriptionsTable.$inferSelect;
export type PaymentHistory  = typeof paymentHistoryTable.$inferSelect;
export type TimeClock       = typeof timeClockTable.$inferSelect;
export type Selection       = typeof selectionsTable.$inferSelect;
export type Todo            = typeof todosTable.$inferSelect;
export type ProjectFile     = typeof filesTable.$inferSelect;
export type Warranty        = typeof warrantiesTable.$inferSelect;

// ── Insert types ──────────────────────────────────────────────────────────────
export type InsertUser            = z.infer<typeof insertUserSchema>;
export type InsertProject         = z.infer<typeof insertProjectSchema>;
export type InsertMessage         = z.infer<typeof insertMessageSchema>;
export type InsertDailyUpdate     = z.infer<typeof insertDailyUpdateSchema>;
export type InsertApproval        = z.infer<typeof insertApprovalSchema>;
export type InsertInvoice         = z.infer<typeof insertInvoiceSchema>;
export type InsertQuote           = z.infer<typeof insertQuoteSchema>;
export type InsertProposal        = z.infer<typeof insertProposalSchema>;
export type InsertChangeOrder     = z.infer<typeof insertChangeOrderSchema>;
export type InsertCalendarEvent   = z.infer<typeof insertCalendarEventSchema>;
export type InsertDrawing         = z.infer<typeof insertDrawingSchema>;
export type InsertProjectAudit    = z.infer<typeof insertProjectAuditSchema>;
export type InsertScheduleItem    = z.infer<typeof insertScheduleItemSchema>;
export type InsertInvite          = z.infer<typeof insertInviteSchema>;
export type InsertPayment         = z.infer<typeof insertPaymentSchema>;
export type InsertRfp             = z.infer<typeof insertRfpSchema>;
export type InsertRfpResponse     = z.infer<typeof insertRfpResponseSchema>;
export type InsertRfpInvite       = z.infer<typeof insertRfpInviteSchema>;
export type InsertSubscription    = z.infer<typeof insertSubscriptionSchema>;
export type InsertPaymentHistory  = z.infer<typeof insertPaymentHistorySchema>;
export type InsertTimeClock       = z.infer<typeof insertTimeClockSchema>;
export type InsertSelection       = z.infer<typeof insertSelectionSchema>;
export type InsertTodo            = z.infer<typeof insertTodoSchema>;
