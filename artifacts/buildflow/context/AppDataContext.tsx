import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type CalendarEventType = "milestone" | "site_visit" | "inspection" | "delivery" | "meeting" | "personal_note";
export type ProjectStatus = "planning" | "active" | "on_hold" | "completed";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type ProposalStatus = "draft" | "sent" | "accepted" | "declined" | "changes_requested";
export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue" | "partial";
export type QuoteStatus = "draft" | "sent" | "approved" | "rejected" | "revised";
export type QuoteCategory =
  | "pre_construction"
  | "demolition"
  | "construction"
  | "mechanical"
  | "finishes"
  | "general";

export const QUOTE_CATEGORY_LABELS: Record<QuoteCategory, string> = {
  pre_construction: "Pre-Construction",
  demolition: "Demolition",
  construction: "Construction",
  mechanical: "Mechanical",
  finishes: "Finishes",
  general: "General Items",
};
export type ChangeOrderStatus = "draft" | "submitted" | "approved" | "rejected";
export type ScheduleStatus = "upcoming" | "in_progress" | "delayed" | "completed";
export type UpdateCategory =
  | "framing"
  | "electrical"
  | "plumbing"
  | "finishing"
  | "issue"
  | "milestone"
  | "general"
  | "hvac"
  | "roofing"
  | "foundation";

export interface UpdatePhoto {
  id: string;
  label?: string;
  color: string;
  category?: UpdateCategory;
  uri?: string;
}

export interface MessageAttachment {
  id: string;
  type: "update_photo";
  sourceUpdateId: string;
  sourceUpdatePhotoId: string;
  updateTitle: string;
  photoLabel?: string;
  photoColor: string;
}

export interface Project {
  id: string;
  name: string;
  address: string;
  clientId: string;
  clientEmail?: string;
  builderId: string;
  contractorIds: string[];
  status: ProjectStatus;
  stage: string;
  completionPercent: number;
  startDate: string;
  estimatedEndDate: string;
  description: string;
  coverImage?: string;
}

export interface Message {
  id: string;
  projectId: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  content: string;
  timestamp: string;
  isRead: boolean;
  attachments?: MessageAttachment[];
}

export interface Quote {
  id: string;
  projectId: string;
  quoteNumber?: string;
  companyName?: string;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  projectAddress?: string;
  status: QuoteStatus;
  items: QuoteItem[];
  subtotal: number;
  tax: number;
  taxRate?: number;
  total: number;
  createdAt: string;
  sentAt?: string;
  notes?: string;
  legalText?: string;
  signedName?: string;
  signedAt?: string;
  squareFootage?: number;
  projectType?: ProjectType;
  floors?: number;
}

export interface QuoteItem {
  id: string;
  category?: QuoteCategory;
  description: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  total: number;
}

export interface QuotePreset {
  id: string;
  category: QuoteCategory;
  description: string;
  defaultUnitPrice: number;
  unit: string;
  isCustom?: boolean;
}

export interface Approval {
  id: string;
  projectId: string;
  type: "quote" | "change_order" | "file";
  title: string;
  submittedBy: string;
  submittedByRole: string;
  priceImpact: number;
  scheduleImpact: number;
  status: ApprovalStatus;
  createdAt: string;
  description?: string;
  quoteId?: string;
  signedName?: string;
  signatureType?: "typed" | "drawn";
  signedAt?: string;
  signatureComment?: string;
}

export interface DailyUpdate {
  id: string;
  projectId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  date: string;
  title?: string;
  content: string;
  weather?: string;
  blockers?: string;
  photos: UpdatePhoto[];
  category?: UpdateCategory;
  isOfficialUpdate?: boolean;
  voicePosted?: boolean;
}

export interface ScheduleItem {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  status: ScheduleStatus;
  assignedTo?: string[];
}

export interface ChangeOrder {
  id: string;
  projectId: string;
  title: string;
  description: string;
  costImpact: number;
  timeImpact: number;
  status: ChangeOrderStatus;
  submittedBy: string;
  submittedByRole: string;
  createdAt: string;
}

export interface Invoice {
  id: string;
  projectId: string;
  invoiceNumber: string;
  status: InvoiceStatus;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  total: number;
  amountPaid: number;
  dueDate: string;
  issuedDate: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface ProjectFile {
  id: string;
  projectId: string;
  name: string;
  type: string;
  category: "document" | "photo" | "permit" | "plan";
  size: string;
  uploadedBy: string;
  uploadedAt: string;
  url?: string;
}

export interface ProposalLineItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export interface ProposalAuditEntry {
  id: string;
  event: string;
  actor: string;
  timestamp: string;
  note?: string;
}

export type ProjectType = "new_build" | "renovation" | "addition" | "commercial" | "other";

export interface Proposal {
  id: string;
  senderId: string;
  senderName: string;
  recipientClientName: string;
  recipientClientEmail: string;
  recipientClientPhone?: string;
  projectAddress: string;
  projectSummary: string;
  lineItems: ProposalLineItem[];
  taxRate: number;
  subtotal: number;
  tax: number;
  total: number;
  notes?: string;
  validDays: 7 | 14 | 30 | 60;
  estimatedDuration?: string;
  status: ProposalStatus;
  createdAt: string;
  sentAt?: string;
  acceptedAt?: string;
  declinedAt?: string;
  changesRequestedAt?: string;
  changesNote?: string;
  signedName?: string;
  signedAt?: string;
  squareFootage?: number;
  projectType?: ProjectType;
  floors?: number;
  auditLog: ProposalAuditEntry[];
}

export interface CalendarEvent {
  id: string;
  projectId: string;
  title: string;
  type: CalendarEventType;
  description?: string;
  date: string;
  time?: string;
  visibility: "everyone" | "private";
  createdBy: string;
  createdByName: string;
  createdByRole: "builder" | "contractor" | "client";
}

export type DrawingCategory = "architectural" | "structural" | "electrical" | "plumbing" | "hvac" | "civil" | "landscape" | "other";

export const DRAWING_CATEGORY_LABELS: Record<DrawingCategory, string> = {
  architectural: "Architectural",
  structural: "Structural",
  electrical: "Electrical",
  plumbing: "Plumbing",
  hvac: "HVAC",
  civil: "Civil",
  landscape: "Landscape",
  other: "Other",
};

export const DRAWING_CATEGORIES: DrawingCategory[] = ["architectural", "structural", "electrical", "plumbing", "hvac", "civil", "landscape", "other"];

export interface Drawing {
  id: string;
  projectId: string;
  name: string;
  category: DrawingCategory;
  version: number;
  versionNote?: string;
  fileType: "pdf" | "dwg" | "png" | "jpg";
  uploadedBy: string;
  uploadedByName: string;
  uploadedByRole: string;
  uploadedAt: string;
  baseDrawingId: string;
}

export interface ProjectAuditEntry {
  id: string;
  event: string;
  actor: string;
  timestamp: string;
}

interface AppData {
  projects: Project[];
  messages: Message[];
  quotes: Quote[];
  quotePresets: QuotePreset[];
  approvals: Approval[];
  dailyUpdates: DailyUpdate[];
  scheduleItems: ScheduleItem[];
  changeOrders: ChangeOrder[];
  invoices: Invoice[];
  files: ProjectFile[];
  proposals: Proposal[];
  calendarEvents: CalendarEvent[];
  drawings: Drawing[];
  projectAuditLog: Record<string, ProjectAuditEntry[]>;
}

interface SignApprovalData {
  signedName: string;
  signatureType: "typed" | "drawn";
  signatureComment?: string;
}

interface AppDataContextValue extends AppData {
  getProjectById: (id: string) => Project | undefined;
  getProjectMessages: (projectId: string) => Message[];
  getProjectUpdates: (projectId: string) => DailyUpdate[];
  getProjectSchedule: (projectId: string) => ScheduleItem[];
  getProjectChangeOrders: (projectId: string) => ChangeOrder[];
  getProjectInvoices: (projectId: string) => Invoice[];
  getProjectFiles: (projectId: string) => ProjectFile[];
  getProjectQuote: (projectId: string) => Quote | undefined;
  getUserProjects: (userId: string, role: string, userEmail?: string) => Project[];
  getPendingApprovals: (userId: string, role: string, userEmail?: string) => Approval[];
  addMessage: (msg: Omit<Message, "id" | "timestamp" | "isRead">) => void;
  addDailyUpdate: (update: Omit<DailyUpdate, "id">) => void;
  updateApproval: (id: string, status: ApprovalStatus) => void;
  signApproval: (id: string, data: SignApprovalData) => void;
  updateChangeOrder: (id: string, status: ChangeOrderStatus) => void;
  addChangeOrder: (co: Omit<ChangeOrder, "id">) => void;
  getTotalUnread: (userId: string) => number;
  markProjectMessagesRead: (projectId: string, userId: string) => void;
  threadReadAt: Record<string, number>;
  markThreadRead: (updateId: string, userId: string) => void;
  getThreadUnreadCount: (updateId: string, userId: string) => number;
  getTotalUnreadThreadCount: (userId: string, role: string) => number;
  approvalViewedAt: Record<string, number>;
  markApprovalViewed: (approvalId: string) => void;
  getApprovalViewedAt: (approvalId: string) => number | undefined;
  archivedProjectIds: string[];
  archiveProject: (projectId: string) => void;
  unarchiveProject: (projectId: string) => void;
  addProposal: (p: Omit<Proposal, "id" | "createdAt">) => Proposal;
  updateProposalStatus: (id: string, status: ProposalStatus, extra?: { changesNote?: string; signedName?: string; signedAt?: string }) => void;
  getUserProposals: (userId: string, role: string) => Proposal[];
  addProposalAuditEntry: (proposalId: string, entry: Omit<ProposalAuditEntry, "id">) => void;
  markProposalViewed: (proposalId: string, viewerName: string) => void;
  addDrawing: (drawing: Omit<Drawing, "id">) => Drawing;
  getProjectDrawings: (projectId: string) => Drawing[];
  addProjectAuditEntry: (projectId: string, entry: Omit<ProjectAuditEntry, "id">) => void;
  getProjectAuditLog: (projectId: string) => ProjectAuditEntry[];
  updateProjectStatus: (projectId: string, status: ProjectStatus) => void;
  addCalendarEvent: (event: Omit<CalendarEvent, "id">) => void;
  deleteCalendarEvent: (id: string) => void;
  getVisibleCalendarEvents: (userId: string, projectIds: string[]) => CalendarEvent[];
  createQuote: (q: Omit<Quote, "id" | "createdAt" | "subtotal" | "tax" | "total">) => Quote;
  updateQuote: (id: string, updates: Partial<Quote>) => void;
  sendQuoteForSignature: (quoteId: string, createdByName: string, createdByRole: string) => void;
  createAndSendQuote: (q: Omit<Quote, "id" | "createdAt" | "subtotal" | "tax" | "total">, createdByName: string, createdByRole: string) => Quote;
  addApproval: (approval: Omit<Approval, "id">) => void;
  addQuotePreset: (preset: Omit<QuotePreset, "id">) => void;
  removeQuotePreset: (id: string) => void;
  getQuoteById: (id: string) => Quote | undefined;
}

const DEMO_DATA: AppData = {
  projects: [
    {
      id: "proj-1",
      name: "2847 Riverside Dr",
      address: "2847 Riverside Drive, Austin, TX 78703",
      clientId: "client-1",
      clientEmail: "thompson@email.com",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "active",
      stage: "Framing",
      completionPercent: 38,
      startDate: "2026-01-15",
      estimatedEndDate: "2026-08-30",
      description: "4-bedroom, 3-bath new build with open floor plan and smart home integration.",
    },
    {
      id: "proj-2",
      name: "500 Congress Ave",
      address: "500 Congress Ave, Suite 400, Austin, TX 78701",
      clientId: "client-2",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "active",
      stage: "Interior Fit-Out",
      completionPercent: 62,
      startDate: "2025-11-01",
      estimatedEndDate: "2026-04-30",
      description: "Full office renovation including new HVAC, electrical, flooring, and open workspace design.",
    },
    {
      id: "proj-3",
      name: "412 Bouldin Ave",
      address: "412 Bouldin Ave, Austin, TX 78704",
      clientId: "client-1",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "active",
      stage: "Foundation",
      completionPercent: 15,
      startDate: "2026-03-10",
      estimatedEndDate: "2026-11-20",
      description: "New 3-bedroom bungalow on a corner lot with rear garage.",
    },
    {
      id: "proj-4",
      name: "1108 Barton Hills Dr",
      address: "1108 Barton Hills Dr, Austin, TX 78704",
      clientId: "client-2",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "active",
      stage: "Plumbing Rough-In",
      completionPercent: 29,
      startDate: "2026-02-01",
      estimatedEndDate: "2026-09-15",
      description: "Full gut remodel of 1960s ranch home, expanding to 2,400 sqft.",
    },
    {
      id: "proj-5",
      name: "1340 E Cesar Chavez St",
      address: "1340 E Cesar Chavez St, Austin, TX 78702",
      clientId: "client-1",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "active",
      stage: "MEP Coordination",
      completionPercent: 48,
      startDate: "2025-12-01",
      estimatedEndDate: "2026-06-30",
      description: "Mixed-use ground-floor retail with two residential units above.",
    },
    {
      id: "proj-6",
      name: "1823 Cedar Bend Dr",
      address: "1823 Cedar Bend Dr, Round Rock, TX 78681",
      clientId: "client-2",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "planning",
      stage: "Pre-Construction",
      completionPercent: 5,
      startDate: "2026-05-01",
      estimatedEndDate: "2027-01-15",
      description: "5-bedroom custom home with dedicated home office and 3-car garage.",
    },
    {
      id: "proj-7",
      name: "2204 Enfield Rd",
      address: "2204 Enfield Rd, Austin, TX 78703",
      clientId: "client-1",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "active",
      stage: "Electrical Rough-In",
      completionPercent: 44,
      startDate: "2026-01-20",
      estimatedEndDate: "2026-08-01",
      description: "Historic Clarksville cottage expansion with a new second story addition.",
    },
    {
      id: "proj-8",
      name: "2775 Bee Cave Rd",
      address: "2775 Bee Cave Rd, Austin, TX 78746",
      clientId: "client-2",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "on_hold",
      stage: "Design Review",
      completionPercent: 12,
      startDate: "2026-04-01",
      estimatedEndDate: "2026-12-01",
      description: "Luxury hillside build with panoramic views and infinity pool.",
    },
    {
      id: "proj-9",
      name: "314 W 7th St",
      address: "314 W 7th St, Austin, TX 78701",
      clientId: "client-1",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "active",
      stage: "Drywall",
      completionPercent: 67,
      startDate: "2025-10-15",
      estimatedEndDate: "2026-04-15",
      description: "Ground-floor commercial tenant improvement for restaurant buildout.",
    },
    {
      id: "proj-10",
      name: "4507 Guadalupe St",
      address: "4507 Guadalupe St, Austin, TX 78751",
      clientId: "client-2",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "on_hold",
      stage: "Framing",
      completionPercent: 22,
      startDate: "2026-01-05",
      estimatedEndDate: "2026-09-30",
      description: "Duplex new construction targeting ADA compliance throughout.",
    },
    {
      id: "proj-11",
      name: "506 Oltorf St",
      address: "506 Oltorf St, Austin, TX 78704",
      clientId: "client-1",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "active",
      stage: "Roofing",
      completionPercent: 55,
      startDate: "2025-12-10",
      estimatedEndDate: "2026-05-20",
      description: "Full exterior and roof replacement with updated insulation package.",
    },
    {
      id: "proj-12",
      name: "5819 Shoal Creek Blvd",
      address: "5819 Shoal Creek Blvd, Austin, TX 78756",
      clientId: "client-2",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "completed",
      stage: "Final Inspection",
      completionPercent: 100,
      startDate: "2025-05-01",
      estimatedEndDate: "2025-12-15",
      description: "Complete interior renovation of 4-bedroom home, all finishes replaced.",
    },
    {
      id: "proj-13",
      name: "623 E 6th St",
      address: "623 E 6th St, Austin, TX 78701",
      clientId: "client-1",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "active",
      stage: "Tile & Flooring",
      completionPercent: 72,
      startDate: "2025-09-01",
      estimatedEndDate: "2026-03-31",
      description: "Bar and entertainment venue build-out with custom millwork.",
    },
    {
      id: "proj-14",
      name: "711 W Congress Ave",
      address: "711 W Congress Ave, Austin, TX 78701",
      clientId: "client-2",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "planning",
      stage: "Permitting",
      completionPercent: 8,
      startDate: "2026-06-01",
      estimatedEndDate: "2027-02-28",
      description: "6-story mixed-use development, ground retail and 5 floors residential.",
    },
    {
      id: "proj-15",
      name: "812 N Lamar Blvd",
      address: "812 N Lamar Blvd, Austin, TX 78703",
      clientId: "client-1",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "active",
      stage: "Painting & Trim",
      completionPercent: 81,
      startDate: "2025-08-15",
      estimatedEndDate: "2026-02-28",
      description: "Retail showroom conversion with exposed-beam ceiling and feature lighting.",
    },
    {
      id: "proj-16",
      name: "921 Red River St",
      address: "921 Red River St, Austin, TX 78701",
      clientId: "client-2",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "active",
      stage: "Framing",
      completionPercent: 35,
      startDate: "2026-02-15",
      estimatedEndDate: "2026-10-01",
      description: "Live music venue renovation with acoustic treatment and stage expansion.",
    },
    {
      id: "proj-17",
      name: "1045 S 1st St",
      address: "1045 S 1st St, Austin, TX 78704",
      clientId: "client-1",
      builderId: "builder-1",
      contractorIds: ["contractor-1"],
      status: "active",
      stage: "Punch List",
      completionPercent: 95,
      startDate: "2025-07-01",
      estimatedEndDate: "2026-01-31",
      description: "Coffee shop and co-working space buildout, final finishes underway.",
    },
  ],
  messages: [
    {
      id: "msg-1",
      projectId: "proj-1",
      threadId: "thread-1",
      senderId: "builder-1",
      senderName: "Marcus Rivera",
      senderRole: "builder",
      content:
        "Hi everyone! Framing is progressing well. We expect to be done with the second floor by end of next week.",
      timestamp: "2026-04-17T09:30:00Z",
      isRead: false,
    },
    {
      id: "msg-2",
      projectId: "proj-1",
      threadId: "thread-1",
      senderId: "client-1",
      senderName: "James Thompson",
      senderRole: "client",
      content:
        "Great to hear! Will we be able to do a site walk this Saturday around 10am?",
      timestamp: "2026-04-17T10:15:00Z",
      isRead: true,
    },
    {
      id: "msg-3",
      projectId: "proj-1",
      threadId: "thread-1",
      senderId: "builder-1",
      senderName: "Marcus Rivera",
      senderRole: "builder",
      content:
        "Absolutely! I'll meet you there at 10am. Sarah from plumbing will also be on site.",
      timestamp: "2026-04-17T10:45:00Z",
      isRead: false,
    },
    {
      id: "msg-4",
      projectId: "proj-1",
      threadId: "thread-1",
      senderId: "client-1",
      senderName: "James Thompson",
      senderRole: "client",
      content: "What's going on in this area? It looks like a gap in the framing.",
      timestamp: "2026-04-17T11:00:00Z",
      isRead: false,
      attachments: [
        {
          id: "att-1",
          type: "update_photo",
          sourceUpdateId: "du-1",
          sourceUpdatePhotoId: "ph-2",
          updateTitle: "Second Floor Framing Progress",
          photoLabel: "Window rough openings - east wall",
          photoColor: "#92400e",
        },
      ],
    },
    {
      id: "msg-5",
      projectId: "proj-1",
      threadId: "thread-1",
      senderId: "builder-1",
      senderName: "Marcus Rivera",
      senderRole: "builder",
      content: "That's actually the window rough opening for the master bedroom — it's intentional and per spec!",
      timestamp: "2026-04-17T11:20:00Z",
      isRead: false,
    },
    {
      id: "msg-6",
      projectId: "proj-2",
      threadId: "thread-2",
      senderId: "contractor-1",
      senderName: "Sarah Chen",
      senderRole: "contractor",
      content:
        "HVAC installation is complete. All units tested and running properly. Moving to ductwork tomorrow.",
      timestamp: "2026-04-16T15:30:00Z",
      isRead: false,
    },
    {
      id: "msg-7",
      projectId: "proj-2",
      threadId: "thread-2",
      senderId: "builder-1",
      senderName: "Marcus Rivera",
      senderRole: "builder",
      content:
        "Excellent work Sarah! Electrical panel inspection is scheduled for Monday. Please coordinate with the electrician.",
      timestamp: "2026-04-16T16:00:00Z",
      isRead: true,
    },
    // ── Update thread demo messages ──────────────────────────────────────────
    {
      id: "msg-ut-1",
      projectId: "proj-1",
      threadId: "update-du-1",
      senderId: "client-1",
      senderName: "James Thompson",
      senderRole: "client",
      content: "Wow, this is looking great! Will the windows be installed soon?",
      timestamp: "2026-04-17T14:00:00Z",
      isRead: false,
    },
    {
      id: "msg-ut-2",
      projectId: "proj-1",
      threadId: "update-du-1",
      senderId: "client-1",
      senderName: "James Thompson",
      senderRole: "client",
      content: "Also — can we keep the original window sizes on the east side?",
      timestamp: "2026-04-17T14:05:00Z",
      isRead: false,
    },
    {
      id: "msg-ut-3",
      projectId: "proj-1",
      threadId: "update-du-2",
      senderId: "client-1",
      senderName: "James Thompson",
      senderRole: "client",
      content: "Plumbing looks clean! When does the inspection happen?",
      timestamp: "2026-04-17T13:30:00Z",
      isRead: false,
    },
    {
      id: "msg-ut-4",
      projectId: "proj-1",
      threadId: "update-du-3",
      senderId: "client-1",
      senderName: "James Thompson",
      senderRole: "client",
      content: "Amazing milestone — we are so excited to see this progress!",
      timestamp: "2026-04-16T17:00:00Z",
      isRead: false,
    },
  ],
  quotes: [
    {
      id: "quote-1",
      projectId: "proj-1",
      status: "approved",
      items: [
        { id: "qi-1", description: "Site Preparation & Foundation", quantity: 1, unitPrice: 48000, total: 48000 },
        { id: "qi-2", description: "Framing (Labor & Materials)", quantity: 1, unitPrice: 95000, total: 95000 },
        { id: "qi-3", description: "Roofing System", quantity: 1, unitPrice: 32000, total: 32000 },
        { id: "qi-4", description: "Plumbing Rough-In", quantity: 1, unitPrice: 28000, total: 28000 },
        { id: "qi-5", description: "Electrical System", quantity: 1, unitPrice: 35000, total: 35000 },
        { id: "qi-6", description: "HVAC Installation", quantity: 1, unitPrice: 22000, total: 22000 },
        { id: "qi-7", description: "Interior Finishes & Fixtures", quantity: 1, unitPrice: 85000, total: 85000 },
        { id: "qi-8", description: "Project Management & Overhead", quantity: 1, unitPrice: 25000, total: 25000 },
      ],
      subtotal: 370000,
      tax: 29600,
      total: 399600,
      createdAt: "2025-12-20T10:00:00Z",
      notes: "This quote is valid for 30 days. Prices subject to change based on material availability.",
    },
    {
      id: "quote-2",
      projectId: "proj-2",
      status: "approved",
      items: [
        { id: "qi-9", description: "Demolition & Site Prep", quantity: 1, unitPrice: 15000, total: 15000 },
        { id: "qi-10", description: "HVAC Replacement", quantity: 1, unitPrice: 45000, total: 45000 },
        { id: "qi-11", description: "Electrical Upgrade", quantity: 1, unitPrice: 28000, total: 28000 },
        { id: "qi-12", description: "Flooring (Commercial Grade)", quantity: 2800, unitPrice: 12, total: 33600 },
        { id: "qi-13", description: "Partition Walls & Offices", quantity: 1, unitPrice: 42000, total: 42000 },
        { id: "qi-14", description: "Lighting & Electrical Fixtures", quantity: 1, unitPrice: 18000, total: 18000 },
        { id: "qi-15", description: "Painting & Finishes", quantity: 1, unitPrice: 12400, total: 12400 },
      ],
      subtotal: 194000,
      tax: 15520,
      total: 209520,
      createdAt: "2025-10-15T10:00:00Z",
    },
  ],
  approvals: [
    {
      id: "appr-1",
      projectId: "proj-1",
      type: "change_order",
      title: "Upgraded Kitchen Island Countertop",
      submittedBy: "Marcus Rivera",
      submittedByRole: "builder",
      priceImpact: 4200,
      scheduleImpact: 3,
      status: "pending",
      createdAt: "2026-04-15T10:00:00Z",
      description:
        "Client requested upgrade from standard quartz to premium Calacatta marble for the kitchen island. This includes labor for installation.",
    },
    {
      id: "appr-2",
      projectId: "proj-1",
      type: "change_order",
      title: "Additional Exterior Outlet Points",
      submittedBy: "Sarah Chen",
      submittedByRole: "contractor",
      priceImpact: 1800,
      scheduleImpact: 1,
      status: "pending",
      createdAt: "2026-04-14T14:30:00Z",
      description:
        "Adding 4 exterior GFCI outlets per client request for outdoor entertaining. Includes weatherproof covers.",
    },
    {
      id: "appr-3",
      projectId: "proj-2",
      type: "change_order",
      title: "Executive Bathroom Addition",
      submittedBy: "Marcus Rivera",
      submittedByRole: "builder",
      priceImpact: 18500,
      scheduleImpact: 14,
      status: "pending",
      createdAt: "2026-04-12T09:00:00Z",
      description:
        "Addition of private executive bathroom off main conference room. Includes full plumbing, tile, and fixtures.",
    },
  ],
  dailyUpdates: [
    {
      id: "du-1",
      projectId: "proj-1",
      authorId: "builder-1",
      authorName: "Marcus Rivera",
      authorRole: "builder",
      date: "2026-04-17",
      title: "Second Floor Framing Progress",
      content:
        "Second floor framing 70% complete. Crew of 8 on site. Excellent progress today despite morning heat. All structural members installed per engineering specs. Window rough openings confirmed with architect.",
      weather: "Sunny, 82°F",
      blockers: "None",
      category: "framing",
      isOfficialUpdate: true,
      photos: [
        { id: "ph-1", label: "Second floor framing — east wall", color: "#b45309", category: "framing" },
        { id: "ph-2", label: "Window rough openings — east wall", color: "#92400e", category: "framing" },
        { id: "ph-3", label: "Structural beam installation", color: "#78350f", category: "framing" },
      ],
    },
    {
      id: "du-2",
      projectId: "proj-1",
      authorId: "contractor-1",
      authorName: "Sarah Chen",
      authorRole: "contractor",
      date: "2026-04-17",
      title: "Rough Plumbing Complete",
      content:
        "Completed rough plumbing for master bathroom and two secondary baths. All lines pressure tested and passed. Running main supply line to kitchen tomorrow.",
      weather: "Sunny, 82°F",
      category: "plumbing",
      isOfficialUpdate: false,
      photos: [
        { id: "ph-4", label: "Master bath rough plumbing", color: "#1d4ed8", category: "plumbing" },
        { id: "ph-5", label: "Main supply line routing", color: "#1e40af", category: "plumbing" },
      ],
    },
    {
      id: "du-3",
      projectId: "proj-1",
      authorId: "builder-1",
      authorName: "Marcus Rivera",
      authorRole: "builder",
      date: "2026-04-16",
      title: "First Floor Framing — Milestone Complete",
      content:
        "First floor framing complete and passed inspection. Started second floor framing in the afternoon. Delivered 4 pallets of lumber for upper levels.",
      weather: "Partly cloudy, 78°F",
      category: "milestone",
      isOfficialUpdate: true,
      photos: [
        { id: "ph-6", label: "First floor fully framed", color: "#065f46", category: "milestone" },
        { id: "ph-7", label: "Inspection pass sign-off", color: "#047857", category: "milestone" },
      ],
    },
    {
      id: "du-4",
      projectId: "proj-2",
      authorId: "contractor-1",
      authorName: "Sarah Chen",
      authorRole: "contractor",
      date: "2026-04-16",
      title: "HVAC Installation Complete",
      content:
        "All HVAC units installed and tested. System is running at optimal efficiency. Started ductwork routing in the north wing. On track for Friday completion.",
      weather: "Indoor site",
      category: "hvac",
      isOfficialUpdate: true,
      photos: [
        { id: "ph-8", label: "HVAC units installed — north wing", color: "#0f766e", category: "hvac" },
        { id: "ph-9", label: "Ductwork routing in progress", color: "#0d9488", category: "hvac" },
        { id: "ph-10", label: "Control panel wiring", color: "#0e7490", category: "electrical" },
      ],
    },
    {
      id: "du-5",
      projectId: "proj-1",
      authorId: "builder-1",
      authorName: "Marcus Rivera",
      authorRole: "builder",
      date: "2026-04-14",
      title: "Foundation Inspection — Passed",
      content:
        "City inspector visited today. Foundation passed all structural checks. Framing crew arrived and started layout. Excellent start to the week.",
      weather: "Clear, 76°F",
      category: "foundation",
      isOfficialUpdate: true,
      photos: [
        { id: "ph-11", label: "Foundation inspection complete", color: "#7c3aed", category: "foundation" },
        { id: "ph-12", label: "Framing crew layout begins", color: "#6d28d9", category: "framing" },
      ],
    },
  ],
  scheduleItems: [
    { id: "sched-1", projectId: "proj-1", title: "Foundation & Slab", description: "Excavation, forms, pour, and cure", startDate: "2026-01-15", endDate: "2026-02-10", status: "completed" },
    { id: "sched-2", projectId: "proj-1", title: "First Floor Framing", startDate: "2026-02-12", endDate: "2026-03-15", status: "completed" },
    { id: "sched-3", projectId: "proj-1", title: "Second Floor Framing", startDate: "2026-03-16", endDate: "2026-04-25", status: "in_progress" },
    { id: "sched-4", projectId: "proj-1", title: "Rough Plumbing", startDate: "2026-04-10", endDate: "2026-04-30", status: "in_progress" },
    { id: "sched-5", projectId: "proj-1", title: "Roofing Installation", startDate: "2026-04-28", endDate: "2026-05-20", status: "upcoming" },
    { id: "sched-6", projectId: "proj-1", title: "Electrical Rough-In", startDate: "2026-05-01", endDate: "2026-05-25", status: "upcoming" },
    { id: "sched-7", projectId: "proj-1", title: "Insulation & Drywall", startDate: "2026-05-26", endDate: "2026-06-30", status: "upcoming" },
    { id: "sched-8", projectId: "proj-1", title: "Interior Finishes", startDate: "2026-07-01", endDate: "2026-08-15", status: "upcoming" },
    { id: "sched-9", projectId: "proj-1", title: "Final Inspections & CO", startDate: "2026-08-16", endDate: "2026-08-30", status: "upcoming" },
    { id: "sched-10", projectId: "proj-2", title: "Demolition", startDate: "2025-11-01", endDate: "2025-11-20", status: "completed" },
    { id: "sched-11", projectId: "proj-2", title: "HVAC Installation", startDate: "2025-11-21", endDate: "2026-01-15", status: "completed" },
    { id: "sched-12", projectId: "proj-2", title: "Electrical Work", startDate: "2026-01-16", endDate: "2026-02-28", status: "completed" },
    { id: "sched-13", projectId: "proj-2", title: "Flooring Installation", startDate: "2026-03-01", endDate: "2026-03-31", status: "completed" },
    { id: "sched-14", projectId: "proj-2", title: "Interior Fit-Out & Partitions", startDate: "2026-04-01", endDate: "2026-04-25", status: "in_progress" },
    { id: "sched-15", projectId: "proj-2", title: "Final Finishes & Punch List", startDate: "2026-04-26", endDate: "2026-04-30", status: "upcoming" },
  ],
  changeOrders: [
    { id: "co-1", projectId: "proj-1", title: "Upgraded Kitchen Island Countertop", description: "Client requested upgrade from standard quartz to premium Calacatta marble for the kitchen island.", costImpact: 4200, timeImpact: 3, status: "submitted", submittedBy: "Marcus Rivera", submittedByRole: "builder", createdAt: "2026-04-15T10:00:00Z" },
    { id: "co-2", projectId: "proj-1", title: "Additional Exterior Outlet Points", description: "Adding 4 exterior GFCI outlets for outdoor entertaining.", costImpact: 1800, timeImpact: 1, status: "submitted", submittedBy: "Sarah Chen", submittedByRole: "contractor", createdAt: "2026-04-14T14:30:00Z" },
    { id: "co-3", projectId: "proj-1", title: "Smart Home Hub Installation", description: "Installation of whole-home automation hub and integration with lighting, HVAC, and security.", costImpact: 6500, timeImpact: 2, status: "approved", submittedBy: "Marcus Rivera", submittedByRole: "builder", createdAt: "2026-03-20T09:00:00Z" },
    { id: "co-4", projectId: "proj-2", title: "Executive Bathroom Addition", description: "Addition of private executive bathroom off main conference room. Includes full plumbing, tile, and fixtures.", costImpact: 18500, timeImpact: 14, status: "submitted", submittedBy: "Marcus Rivera", submittedByRole: "builder", createdAt: "2026-04-12T09:00:00Z" },
  ],
  invoices: [
    {
      id: "inv-1",
      projectId: "proj-1",
      invoiceNumber: "INV-2026-001",
      status: "paid",
      items: [{ id: "ii-1", description: "Project Deposit (10%)", quantity: 1, unitPrice: 39960, total: 39960 }],
      subtotal: 39960,
      tax: 0,
      total: 39960,
      amountPaid: 39960,
      dueDate: "2026-01-30",
      issuedDate: "2026-01-15",
    },
    {
      id: "inv-2",
      projectId: "proj-1",
      invoiceNumber: "INV-2026-003",
      status: "paid",
      items: [{ id: "ii-2", description: "Foundation & Site Prep (Progress Draw)", quantity: 1, unitPrice: 48000, total: 48000 }],
      subtotal: 48000,
      tax: 3840,
      total: 51840,
      amountPaid: 51840,
      dueDate: "2026-02-28",
      issuedDate: "2026-02-10",
    },
    {
      id: "inv-3",
      projectId: "proj-1",
      invoiceNumber: "INV-2026-007",
      status: "sent",
      items: [
        { id: "ii-3", description: "Framing Progress Draw (50%)", quantity: 1, unitPrice: 47500, total: 47500 },
        { id: "ii-4", description: "Smart Home Hub (CO-3 Approved)", quantity: 1, unitPrice: 6500, total: 6500 },
      ],
      subtotal: 54000,
      tax: 4320,
      total: 58320,
      amountPaid: 0,
      dueDate: "2026-05-01",
      issuedDate: "2026-04-15",
    },
    {
      id: "inv-4",
      projectId: "proj-2",
      invoiceNumber: "INV-2025-008",
      status: "paid",
      items: [{ id: "ii-5", description: "Project Deposit (20%)", quantity: 1, unitPrice: 41904, total: 41904 }],
      subtotal: 41904,
      tax: 0,
      total: 41904,
      amountPaid: 41904,
      dueDate: "2025-11-15",
      issuedDate: "2025-11-01",
    },
    {
      id: "inv-5",
      projectId: "proj-2",
      invoiceNumber: "INV-2025-015",
      status: "overdue",
      items: [{ id: "ii-6", description: "HVAC & Electrical Progress Draw", quantity: 1, unitPrice: 73000, total: 73000 }],
      subtotal: 73000,
      tax: 5840,
      total: 78840,
      amountPaid: 30000,
      dueDate: "2026-03-15",
      issuedDate: "2026-02-15",
    },
  ],
  files: [
    { id: "file-1", projectId: "proj-1", name: "Architectural Plans - Full Set.pdf", type: "pdf", category: "plan", size: "24.8 MB", uploadedBy: "Marcus Rivera", uploadedAt: "2026-01-10T10:00:00Z" },
    { id: "file-2", projectId: "proj-1", name: "Building Permit - City of Austin.pdf", type: "pdf", category: "permit", size: "2.1 MB", uploadedBy: "Marcus Rivera", uploadedAt: "2026-01-12T10:00:00Z" },
    { id: "file-3", projectId: "proj-1", name: "Structural Engineering Report.pdf", type: "pdf", category: "document", size: "8.4 MB", uploadedBy: "Marcus Rivera", uploadedAt: "2026-01-18T10:00:00Z" },
    { id: "file-4", projectId: "proj-1", name: "Foundation Inspection - PASS.pdf", type: "pdf", category: "document", size: "1.2 MB", uploadedBy: "Marcus Rivera", uploadedAt: "2026-02-10T10:00:00Z" },
    { id: "file-5", projectId: "proj-1", name: "Site Photos - Week 10.jpg", type: "jpg", category: "photo", size: "15.6 MB", uploadedBy: "Marcus Rivera", uploadedAt: "2026-04-10T10:00:00Z" },
    { id: "file-6", projectId: "proj-2", name: "Office Renovation Plans.pdf", type: "pdf", category: "plan", size: "18.2 MB", uploadedBy: "Marcus Rivera", uploadedAt: "2025-10-20T10:00:00Z" },
    { id: "file-7", projectId: "proj-2", name: "HVAC Specs & Manual.pdf", type: "pdf", category: "document", size: "5.7 MB", uploadedBy: "Sarah Chen", uploadedAt: "2025-11-25T10:00:00Z" },
  ],
  proposals: [
    {
      id: "proposal-1",
      senderId: "builder-1",
      senderName: "Marcus Rivera",
      recipientClientName: "James Thompson",
      recipientClientEmail: "thompson@email.com",
      recipientClientPhone: "(512) 555-0182",
      projectAddress: "1204 Westover Hills Blvd, Austin, TX 78745",
      projectSummary: "Complete kitchen renovation including demolition of existing cabinetry and countertops, installation of new custom cabinets (client-supplied), installation of new drywall, plumbing rough-in and trim for island sink, full kitchen paint throughout, and professional finishing. Project will be completed by a crew of 3 over approximately 3 weeks.",
      lineItems: [
        { id: "li-1", description: "Demo & disposal (existing cabinets, countertops)", quantity: 1, unit: "flat", unitPrice: 2200 },
        { id: "li-2", description: "Drywall supply & installation", quantity: 480, unit: "sqft", unitPrice: 4.5 },
        { id: "li-3", description: "Cabinet installation (client-supplied)", quantity: 1, unit: "flat", unitPrice: 3800 },
        { id: "li-4", description: "Plumbing – island sink rough-in & trim", quantity: 1, unit: "flat", unitPrice: 1850 },
        { id: "li-5", description: "Paint – full kitchen (walls, ceiling, trim)", quantity: 1, unit: "flat", unitPrice: 2400 },
        { id: "li-6", description: "Labour – general crew (3 workers, 3 weeks)", quantity: 360, unit: "hrs", unitPrice: 65 },
      ],
      taxRate: 8.25,
      subtotal: 37610,
      tax: 3103,
      total: 40713,
      notes: "50% deposit required before work begins. Remaining 50% due upon completion. All labour is warranted for 1 year from completion date. Materials supplied by Rivera Construction are warranted per manufacturer specifications.",
      validDays: 30,
      estimatedDuration: "3 weeks",
      status: "sent",
      createdAt: "2026-04-17T09:00:00Z",
      sentAt: "2026-04-17T09:05:00Z",
      squareFootage: 480,
      projectType: "renovation" as const,
      floors: 1,
      auditLog: [
        { id: "pal-1", event: "Proposal created by Marcus Rivera", actor: "Marcus Rivera", timestamp: "2026-04-17T09:00:00Z" },
        { id: "pal-2", event: "Sent to thompson@email.com", actor: "Marcus Rivera", timestamp: "2026-04-17T09:05:00Z" },
      ],
    },
  ],
  calendarEvents: [
    {
      id: "ce-1", projectId: "proj-1", title: "Framing Complete",
      type: "milestone", date: "2026-04-07",
      description: "Second floor framing officially wrapped. Ready for electrical rough-in.",
      visibility: "everyone", createdBy: "builder-1", createdByName: "Marcus Rivera", createdByRole: "builder",
    },
    {
      id: "ce-2", projectId: "proj-1", title: "Electrical Rough-In Inspection",
      type: "inspection", date: "2026-04-11", time: "09:00",
      description: "City inspector on site for electrical rough-in sign-off.",
      visibility: "everyone", createdBy: "builder-1", createdByName: "Marcus Rivera", createdByRole: "builder",
    },
    {
      id: "ce-3", projectId: "proj-1", title: "Window & Door Delivery",
      type: "delivery", date: "2026-04-15", time: "13:00",
      description: "Anderson windows and exterior doors arriving from warehouse.",
      visibility: "everyone", createdBy: "contractor-1", createdByName: "Sarah Chen", createdByRole: "contractor",
    },
    {
      id: "ce-4", projectId: "proj-1", title: "Client Site Walk",
      type: "site_visit", date: "2026-04-19", time: "10:00",
      description: "Walk-through with James to review framing layout and window placements.",
      visibility: "everyone", createdBy: "builder-1", createdByName: "Marcus Rivera", createdByRole: "builder",
    },
    {
      id: "ce-5", projectId: "proj-1", title: "Review Kitchen Cabinet Plans",
      type: "personal_note", date: "2026-04-23",
      description: "Need to go over the cabinet layout before final order is placed.",
      visibility: "everyone", createdBy: "client-1", createdByName: "James Thompson", createdByRole: "client",
    },
    {
      id: "ce-6", projectId: "proj-1", title: "Roof Sheathing Complete",
      type: "milestone", date: "2026-04-28",
      description: "All roof sheathing installed and weatherproof. Ready for roofing crew.",
      visibility: "everyone", createdBy: "builder-1", createdByName: "Marcus Rivera", createdByRole: "builder",
    },
  ],
  quotePresets: [
    { id: "qp-1",  category: "pre_construction", description: "Supply and Install a temporary fence at front of property", defaultUnitPrice: 850,   unit: "ea" },
    { id: "qp-2",  category: "pre_construction", description: "Supply a temporary bathroom for 3 months",                 defaultUnitPrice: 1200,  unit: "ea" },
    { id: "qp-3",  category: "pre_construction", description: "Site survey and layout",                                   defaultUnitPrice: 450,   unit: "ea" },
    { id: "qp-4",  category: "pre_construction", description: "Hoarding and site safety fencing",                        defaultUnitPrice: 1100,  unit: "ea" },
    { id: "qp-5",  category: "demolition",        description: "Remove and dispose of all construction debris",           defaultUnitPrice: 1500,  unit: "ea" },
    { id: "qp-6",  category: "demolition",        description: "Remove and dispose of existing structure",                defaultUnitPrice: 3200,  unit: "ea" },
    { id: "qp-7",  category: "demolition",        description: "Disposal of all debris",                                  defaultUnitPrice: 800,   unit: "ea" },
    { id: "qp-8",  category: "demolition",        description: "Remove and dispose of steel beams",                      defaultUnitPrice: 1200,  unit: "ea" },
    { id: "qp-9",  category: "demolition",        description: "Selective interior demolition",                           defaultUnitPrice: 2400,  unit: "ea" },
    { id: "qp-10", category: "construction",      description: "Supply and Install metal roofing repairs",                defaultUnitPrice: 4500,  unit: "ea" },
    { id: "qp-11", category: "construction",      description: "Supply and Install concrete foundation walls",            defaultUnitPrice: 8500,  unit: "ea" },
    { id: "qp-12", category: "construction",      description: "Supply and Install aluminum soffit on remaining areas",   defaultUnitPrice: 2200,  unit: "ea" },
    { id: "qp-13", category: "construction",      description: "Supply and Install 5\" aluminum eavestrough, downspout and flashing", defaultUnitPrice: 1800, unit: "ea" },
    { id: "qp-14", category: "construction",      description: "Supply and Install caulking to all windows and doors",   defaultUnitPrice: 650,   unit: "ea" },
    { id: "qp-15", category: "construction",      description: "Supply and Install wood/stud framing",                   defaultUnitPrice: 12000, unit: "ea" },
    { id: "qp-16", category: "construction",      description: "Supply and Install exterior aluminum railing system",    defaultUnitPrice: 3800,  unit: "ea" },
    { id: "qp-17", category: "construction",      description: "Supply and Install Indiana natural stone on chimney",    defaultUnitPrice: 5200,  unit: "ea" },
    { id: "qp-18", category: "mechanical",        description: "Reset all existing electrical pot lights in soffit",     defaultUnitPrice: 1200,  unit: "ea" },
    { id: "qp-19", category: "mechanical",        description: "Supply and Install doorbell rough in",                   defaultUnitPrice: 280,   unit: "ea" },
    { id: "qp-20", category: "mechanical",        description: "Supply and Install two receptacles",                     defaultUnitPrice: 380,   unit: "ea" },
    { id: "qp-21", category: "mechanical",        description: "Provide gas hook up to BBQ",                             defaultUnitPrice: 650,   unit: "ea" },
    { id: "qp-22", category: "mechanical",        description: "Supply and Install four 8\" outdoor speakers on SONOS",  defaultUnitPrice: 2400,  unit: "ea" },
    { id: "qp-23", category: "mechanical",        description: "HVAC rough-in and installation",                         defaultUnitPrice: 8500,  unit: "ea" },
    { id: "qp-24", category: "mechanical",        description: "Plumbing rough-in",                                      defaultUnitPrice: 6200,  unit: "ea" },
    { id: "qp-25", category: "finishes",          description: "Supply and Install built-in Napoleon BBQ",               defaultUnitPrice: 3800,  unit: "ea" },
    { id: "qp-26", category: "finishes",          description: "Supply and Install quartz countertop",                   defaultUnitPrice: 2200,  unit: "ea" },
    { id: "qp-27", category: "finishes",          description: "Supply and Install ceramic tile flooring",               defaultUnitPrice: 4500,  unit: "ea" },
    { id: "qp-28", category: "finishes",          description: "Supply and Install custom cabinetry",                    defaultUnitPrice: 8500,  unit: "ea" },
    { id: "qp-29", category: "finishes",          description: "Supply and Install hardwood flooring",                   defaultUnitPrice: 6800,  unit: "ea" },
    { id: "qp-30", category: "finishes",          description: "Interior painting — walls and trim",                     defaultUnitPrice: 3200,  unit: "ea" },
    { id: "qp-31", category: "general",           description: "Supply garbage bins for general debris",                 defaultUnitPrice: 450,   unit: "ea" },
    { id: "qp-32", category: "general",           description: "Supply all required labour",                             defaultUnitPrice: 0,     unit: "ea" },
    { id: "qp-33", category: "general",           description: "Provide a site supervisor for the entire duration",      defaultUnitPrice: 6500,  unit: "ea" },
    { id: "qp-34", category: "general",           description: "Permit and inspection fees",                             defaultUnitPrice: 1200,  unit: "ea" },
    { id: "qp-35", category: "general",           description: "Project management and coordination",                    defaultUnitPrice: 4500,  unit: "ea" },
  ],
  drawings: [
    { id: "drw-1", projectId: "proj-1", name: "Floor Plan – Main Level", category: "architectural" as const, version: 1, fileType: "pdf" as const, uploadedBy: "builder-1", uploadedByName: "Marcus Rivera", uploadedByRole: "builder", uploadedAt: "2026-01-20T10:00:00Z", baseDrawingId: "base-drw-1" },
    { id: "drw-2", projectId: "proj-1", name: "Floor Plan – Main Level", category: "architectural" as const, version: 2, versionNote: "Updated kitchen layout per client request", fileType: "pdf" as const, uploadedBy: "builder-1", uploadedByName: "Marcus Rivera", uploadedByRole: "builder", uploadedAt: "2026-02-15T14:30:00Z", baseDrawingId: "base-drw-1" },
    { id: "drw-3", projectId: "proj-1", name: "Structural – Foundation Detail", category: "structural" as const, version: 1, fileType: "pdf" as const, uploadedBy: "contractor-1", uploadedByName: "Sarah Chen", uploadedByRole: "contractor", uploadedAt: "2026-01-22T09:00:00Z", baseDrawingId: "base-drw-3" },
    { id: "drw-4", projectId: "proj-1", name: "Electrical – Second Floor Layout", category: "electrical" as const, version: 1, fileType: "dwg" as const, uploadedBy: "builder-1", uploadedByName: "Marcus Rivera", uploadedByRole: "builder", uploadedAt: "2026-03-05T11:00:00Z", baseDrawingId: "base-drw-4" },
    { id: "drw-5", projectId: "proj-1", name: "Electrical – Second Floor Layout", category: "electrical" as const, version: 2, versionNote: "Updated kitchen electrical layout", fileType: "dwg" as const, uploadedBy: "builder-1", uploadedByName: "Marcus Rivera", uploadedByRole: "builder", uploadedAt: "2026-04-01T08:45:00Z", baseDrawingId: "base-drw-4" },
    { id: "drw-6", projectId: "proj-1", name: "Plumbing – Rough-In Plan", category: "plumbing" as const, version: 1, fileType: "pdf" as const, uploadedBy: "contractor-1", uploadedByName: "Sarah Chen", uploadedByRole: "contractor", uploadedAt: "2026-02-10T13:00:00Z", baseDrawingId: "base-drw-6" },
    { id: "drw-7", projectId: "proj-1", name: "HVAC – Duct Layout", category: "hvac" as const, version: 1, fileType: "pdf" as const, uploadedBy: "contractor-1", uploadedByName: "Sarah Chen", uploadedByRole: "contractor", uploadedAt: "2026-02-20T10:00:00Z", baseDrawingId: "base-drw-7" },
  ],
  projectAuditLog: {
    "proj-1": [
      { id: "pa-1", event: "Project created", actor: "Marcus Rivera", timestamp: "2026-01-15T08:00:00Z" },
      { id: "pa-2", event: "Contractor Sarah Chen added to project", actor: "Marcus Rivera", timestamp: "2026-01-15T08:05:00Z" },
    ],
  },
};

const DATA_VERSION = "v9";
const THREAD_READ_KEY = "@buildflow_thread_read";
const APPROVAL_VIEWED_KEY = "@buildflow_approval_viewed";
const ARCHIVED_KEY = "@buildflow_archived";

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(DEMO_DATA);
  const [threadReadAt, setThreadReadAt] = useState<Record<string, number>>({});
  const [approvalViewedAt, setApprovalViewedAt] = useState<Record<string, number>>({});
  const [archivedProjectIds, setArchivedProjectIds] = useState<string[]>([]);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem("buildflow_appdata"),
      AsyncStorage.getItem("buildflow_data_version"),
      AsyncStorage.getItem(THREAD_READ_KEY),
      AsyncStorage.getItem(APPROVAL_VIEWED_KEY),
      AsyncStorage.getItem(ARCHIVED_KEY),
    ]).then(([stored, version, threadRead, approvalViewed, archived]) => {
      if (stored && version === DATA_VERSION) {
        try {
          setData(JSON.parse(stored));
        } catch {
          setData(DEMO_DATA);
        }
      } else {
        AsyncStorage.removeItem("buildflow_appdata");
        AsyncStorage.setItem("buildflow_data_version", DATA_VERSION);
      }
      if (threadRead) {
        try { setThreadReadAt(JSON.parse(threadRead)); } catch {}
      }
      if (approvalViewed) {
        try { setApprovalViewedAt(JSON.parse(approvalViewed)); } catch {}
      }
      if (archived) {
        try { setArchivedProjectIds(JSON.parse(archived)); } catch {}
      }
    });
  }, []);

  const persist = useCallback((newData: AppData) => {
    setData(newData);
    AsyncStorage.setItem("buildflow_appdata", JSON.stringify(newData));
  }, []);

  const getProjectById = useCallback(
    (id: string) => data.projects.find((p) => p.id === id),
    [data.projects]
  );

  const getProjectMessages = useCallback(
    (projectId: string) => data.messages.filter((m) => m.projectId === projectId),
    [data.messages]
  );

  const getProjectUpdates = useCallback(
    (projectId: string) => data.dailyUpdates.filter((u) => u.projectId === projectId),
    [data.dailyUpdates]
  );

  const getProjectSchedule = useCallback(
    (projectId: string) => data.scheduleItems.filter((s) => s.projectId === projectId),
    [data.scheduleItems]
  );

  const getProjectChangeOrders = useCallback(
    (projectId: string) => data.changeOrders.filter((c) => c.projectId === projectId),
    [data.changeOrders]
  );

  const getProjectInvoices = useCallback(
    (projectId: string) => data.invoices.filter((i) => i.projectId === projectId),
    [data.invoices]
  );

  const getProjectFiles = useCallback(
    (projectId: string) => data.files.filter((f) => f.projectId === projectId),
    [data.files]
  );

  const getProjectQuote = useCallback(
    (projectId: string) => data.quotes.find((q) => q.projectId === projectId),
    [data.quotes]
  );

  const getUserProjects = useCallback(
    (userId: string, role: string, userEmail?: string) => {
      if (role === "builder") return data.projects.filter((p) => p.builderId === userId);
      if (role === "contractor") return data.projects.filter((p) => p.contractorIds.includes(userId));
      if (role === "client") {
        const email = userEmail?.toLowerCase();
        return data.projects.filter(
          (p) =>
            p.clientId === userId ||
            (email && p.clientEmail && p.clientEmail.toLowerCase() === email)
        );
      }
      return [];
    },
    [data.projects]
  );

  const getPendingApprovals = useCallback(
    (userId: string, role: string, userEmail?: string) => {
      const userProjects = getUserProjects(userId, role, userEmail);
      const projectIds = new Set(userProjects.map((p) => p.id));
      const projectApprovals = data.approvals.filter(
        (a) => a.status === "pending" && projectIds.has(a.projectId)
      );
      if (!userEmail || role !== "client") return projectApprovals;
      const seen = new Set(projectApprovals.map((a) => a.id));
      const emailApprovals = data.approvals.filter((a) => {
        if (a.status !== "pending" || !a.quoteId || seen.has(a.id)) return false;
        const q = data.quotes.find((q) => q.id === a.quoteId);
        return q?.clientEmail?.toLowerCase() === userEmail.toLowerCase();
      });
      return [...projectApprovals, ...emailApprovals];
    },
    [data.approvals, data.quotes, getUserProjects]
  );

  const addMessage = useCallback(
    (msg: Omit<Message, "id" | "timestamp" | "isRead">) => {
      const newMsg: Message = {
        ...msg,
        id: `msg-${Date.now()}`,
        timestamp: new Date().toISOString(),
        isRead: false,
      };
      persist({ ...data, messages: [...data.messages, newMsg] });
    },
    [data, persist]
  );

  const addDailyUpdate = useCallback(
    (update: Omit<DailyUpdate, "id">) => {
      const newUpdate: DailyUpdate = { ...update, id: `du-${Date.now()}` };
      persist({ ...data, dailyUpdates: [newUpdate, ...data.dailyUpdates] });
    },
    [data, persist]
  );

  const updateApproval = useCallback(
    (id: string, status: ApprovalStatus) => {
      const updated = data.approvals.map((a) => (a.id === id ? { ...a, status } : a));
      persist({ ...data, approvals: updated });
    },
    [data, persist]
  );

  const signApproval = useCallback(
    (id: string, signData: SignApprovalData) => {
      const updated = data.approvals.map((a) =>
        a.id === id
          ? {
              ...a,
              status: "approved" as ApprovalStatus,
              signedName: signData.signedName,
              signatureType: signData.signatureType,
              signedAt: new Date().toISOString(),
              signatureComment: signData.signatureComment,
            }
          : a
      );
      persist({ ...data, approvals: updated });
    },
    [data, persist]
  );

  const updateChangeOrder = useCallback(
    (id: string, status: ChangeOrderStatus) => {
      const updated = data.changeOrders.map((c) => (c.id === id ? { ...c, status } : c));
      persist({ ...data, changeOrders: updated });
    },
    [data, persist]
  );

  const addChangeOrder = useCallback(
    (co: Omit<ChangeOrder, "id">) => {
      const newCo: ChangeOrder = { ...co, id: `co-${Date.now()}` };
      persist({ ...data, changeOrders: [...data.changeOrders, newCo] });
    },
    [data, persist]
  );

  const createQuote = useCallback(
    (q: Omit<Quote, "id" | "createdAt" | "subtotal" | "tax" | "total">): Quote => {
      const subtotal = q.items.reduce((s, i) => s + i.total, 0);
      const taxRate = q.taxRate ?? 0.13;
      const tax = Math.round(subtotal * taxRate);
      const newQ: Quote = {
        ...q,
        id: `quote-${Date.now()}`,
        createdAt: new Date().toISOString(),
        subtotal,
        tax,
        total: subtotal + tax,
      };
      persist({ ...data, quotes: [...data.quotes, newQ] });
      return newQ;
    },
    [data, persist]
  );

  const updateQuote = useCallback(
    (id: string, updates: Partial<Quote>) => {
      const updated = data.quotes.map((q) => {
        if (q.id !== id) return q;
        const merged = { ...q, ...updates };
        const subtotal = merged.items.reduce((s, i) => s + i.total, 0);
        const taxRate = merged.taxRate ?? 0.13;
        const tax = Math.round(subtotal * taxRate);
        return { ...merged, subtotal, tax, total: subtotal + tax };
      });
      persist({ ...data, quotes: updated });
    },
    [data, persist]
  );

  const addApproval = useCallback(
    (approval: Omit<Approval, "id">) => {
      const newA: Approval = { ...approval, id: `appr-${Date.now()}` };
      persist({ ...data, approvals: [...data.approvals, newA] });
    },
    [data, persist]
  );

  const sendQuoteForSignature = useCallback(
    (quoteId: string, createdByName: string, createdByRole: string) => {
      const quote = data.quotes.find((q) => q.id === quoteId);
      if (!quote) return;
      const updatedQuotes = data.quotes.map((q) =>
        q.id === quoteId ? { ...q, status: "sent" as QuoteStatus, sentAt: new Date().toISOString() } : q
      );
      const newApproval: Approval = {
        id: `appr-${Date.now()}`,
        projectId: quote.projectId,
        type: "quote",
        title: `Quote ${quote.quoteNumber ?? ""} — ${quote.clientName ?? "Client"}`.trim(),
        submittedBy: createdByName,
        submittedByRole: createdByRole,
        priceImpact: quote.total,
        scheduleImpact: 0,
        status: "pending",
        createdAt: new Date().toISOString(),
        description: `${quote.items.length} line item${quote.items.length !== 1 ? "s" : ""} — Total: $${quote.total.toLocaleString()}`,
        quoteId,
      };
      persist({ ...data, quotes: updatedQuotes, approvals: [...data.approvals, newApproval] });
    },
    [data, persist]
  );

  const createAndSendQuote = useCallback(
    (q: Omit<Quote, "id" | "createdAt" | "subtotal" | "tax" | "total">, createdByName: string, createdByRole: string): Quote => {
      const subtotal = q.items.reduce((s, i) => s + i.total, 0);
      const taxRate = q.taxRate ?? 0.13;
      const tax = Math.round(subtotal * taxRate);
      const now = new Date().toISOString();
      const newQ: Quote = {
        ...q,
        id: `quote-${Date.now()}`,
        createdAt: now,
        status: "sent" as QuoteStatus,
        sentAt: now,
        subtotal,
        tax,
        total: subtotal + tax,
      };
      const newApproval: Approval = {
        id: `appr-${Date.now() + 1}`,
        projectId: newQ.projectId,
        type: "quote",
        title: `Quote ${newQ.quoteNumber ?? ""} — ${newQ.clientName ?? "Client"}`.trim(),
        submittedBy: createdByName,
        submittedByRole: createdByRole,
        priceImpact: newQ.total,
        scheduleImpact: 0,
        status: "pending",
        createdAt: now,
        description: `${newQ.items.length} line item${newQ.items.length !== 1 ? "s" : ""} — Total: $${newQ.total.toLocaleString()}`,
        quoteId: newQ.id,
      };
      persist({ ...data, quotes: [...data.quotes, newQ], approvals: [...data.approvals, newApproval] });
      return newQ;
    },
    [data, persist]
  );

  const addQuotePreset = useCallback(
    (preset: Omit<QuotePreset, "id">) => {
      const newP: QuotePreset = { ...preset, id: `qp-${Date.now()}`, isCustom: true };
      persist({ ...data, quotePresets: [...data.quotePresets, newP] });
    },
    [data, persist]
  );

  const removeQuotePreset = useCallback(
    (id: string) => {
      persist({ ...data, quotePresets: data.quotePresets.filter((p) => p.id !== id) });
    },
    [data, persist]
  );

  const getQuoteById = useCallback(
    (id: string) => data.quotes.find((q) => q.id === id),
    [data.quotes]
  );

  const getTotalUnread = useCallback(
    (userId: string) => data.messages.filter((m) => !m.isRead && m.senderId !== userId).length,
    [data.messages]
  );

  const markProjectMessagesRead = useCallback(
    (projectId: string, userId: string) => {
      const updated = data.messages.map((m) =>
        m.projectId === projectId && m.senderId !== userId ? { ...m, isRead: true } : m
      );
      persist({ ...data, messages: updated });
    },
    [data, persist]
  );

  const markThreadRead = useCallback(
    (updateId: string, userId: string) => {
      const key = `${updateId}:${userId}`;
      setThreadReadAt((prev) => {
        const next = { ...prev, [key]: Date.now() };
        AsyncStorage.setItem(THREAD_READ_KEY, JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const getThreadUnreadCount = useCallback(
    (updateId: string, userId: string): number => {
      const key = `${updateId}:${userId}`;
      const lastRead = threadReadAt[key] ?? 0;
      const threadId = `update-${updateId}`;
      return data.messages.filter(
        (m) =>
          m.threadId === threadId &&
          m.senderId !== userId &&
          new Date(m.timestamp).getTime() > lastRead
      ).length;
    },
    [threadReadAt, data.messages]
  );

  const markApprovalViewed = useCallback(
    (approvalId: string) => {
      setApprovalViewedAt((prev) => {
        if (prev[approvalId]) return prev;
        const next = { ...prev, [approvalId]: Date.now() };
        AsyncStorage.setItem(APPROVAL_VIEWED_KEY, JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const getApprovalViewedAt = useCallback(
    (approvalId: string): number | undefined => approvalViewedAt[approvalId],
    [approvalViewedAt]
  );

  const archiveProject = useCallback(
    (projectId: string) => {
      setArchivedProjectIds((prev) => {
        if (prev.includes(projectId)) return prev;
        const next = [...prev, projectId];
        AsyncStorage.setItem(ARCHIVED_KEY, JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const unarchiveProject = useCallback(
    (projectId: string) => {
      setArchivedProjectIds((prev) => {
        const next = prev.filter((id) => id !== projectId);
        AsyncStorage.setItem(ARCHIVED_KEY, JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const addProposal = useCallback(
    (p: Omit<Proposal, "id" | "createdAt">): Proposal => {
      const now = new Date().toISOString();
      const newProposal: Proposal = {
        ...p,
        id: `proposal-${Date.now()}`,
        createdAt: now,
        auditLog: [
          ...(p.auditLog ?? []),
          { id: `pal-${Date.now()}-0`, event: `Proposal created by ${p.senderName}`, actor: p.senderName, timestamp: now },
        ],
      };
      persist({ ...data, proposals: [newProposal, ...data.proposals] });
      return newProposal;
    },
    [data, persist]
  );

  const updateProposalStatus = useCallback(
    (id: string, status: ProposalStatus, extra?: { changesNote?: string; signedName?: string; signedAt?: string }) => {
      const now = new Date().toISOString();
      const proposal = data.proposals.find((p) => p.id === id);
      let auditEntry: ProposalAuditEntry | null = null;
      if (status === "accepted" && extra?.signedName) {
        auditEntry = { id: `pal-${Date.now()}`, event: `Accepted and signed by ${extra.signedName}`, actor: extra.signedName, timestamp: now, note: `Full name entered: ${extra.signedName}` };
      } else if (status === "declined") {
        auditEntry = { id: `pal-${Date.now()}`, event: `Declined by ${proposal?.recipientClientName ?? "Client"}`, actor: proposal?.recipientClientName ?? "Client", timestamp: now };
      } else if (status === "changes_requested" && extra?.changesNote) {
        auditEntry = { id: `pal-${Date.now()}`, event: `Revision requested by ${proposal?.recipientClientName ?? "Client"}`, actor: proposal?.recipientClientName ?? "Client", timestamp: now, note: extra.changesNote };
      }
      const updatedProposals = data.proposals.map((p) =>
        p.id === id
          ? {
              ...p,
              status,
              ...(status === "accepted" ? { acceptedAt: now } : {}),
              ...(status === "declined" ? { declinedAt: now } : {}),
              ...(status === "changes_requested" ? { changesRequestedAt: now } : {}),
              ...(extra?.changesNote ? { changesNote: extra.changesNote } : {}),
              ...(extra?.signedName ? { signedName: extra.signedName } : {}),
              ...(extra?.signedAt ? { signedAt: extra.signedAt } : {}),
              auditLog: auditEntry ? [...(p.auditLog ?? []), auditEntry] : (p.auditLog ?? []),
            }
          : p
      );
      let updatedProjects = data.projects;
      if (status === "accepted" && proposal) {
        updatedProjects = data.projects.map((proj) =>
          proj.builderId === proposal.senderId && proj.status === "planning"
            ? { ...proj, status: "active" as const }
            : proj
        );
      }
      persist({ ...data, proposals: updatedProposals, projects: updatedProjects });
    },
    [data, persist]
  );

  const addProposalAuditEntry = useCallback(
    (proposalId: string, entry: Omit<ProposalAuditEntry, "id">) => {
      const newEntry: ProposalAuditEntry = { ...entry, id: `pal-${Date.now()}` };
      const updated = data.proposals.map((p) =>
        p.id === proposalId
          ? { ...p, auditLog: [...(p.auditLog ?? []), newEntry] }
          : p
      );
      persist({ ...data, proposals: updated });
    },
    [data, persist]
  );

  const markProposalViewed = useCallback(
    (proposalId: string, viewerName: string) => {
      const proposal = data.proposals.find((p) => p.id === proposalId);
      if (!proposal) return;
      const alreadyViewed = (proposal.auditLog ?? []).some((e) => e.event.startsWith("Viewed by"));
      if (alreadyViewed) return;
      const entry: ProposalAuditEntry = {
        id: `pal-${Date.now()}`,
        event: `Viewed by ${viewerName}`,
        actor: viewerName,
        timestamp: new Date().toISOString(),
      };
      const updated = data.proposals.map((p) =>
        p.id === proposalId ? { ...p, auditLog: [...(p.auditLog ?? []), entry] } : p
      );
      persist({ ...data, proposals: updated });
    },
    [data, persist]
  );

  const addDrawing = useCallback(
    (drawing: Omit<Drawing, "id">): Drawing => {
      const newDrawing: Drawing = { ...drawing, id: `drw-${Date.now()}` };
      persist({ ...data, drawings: [...(data.drawings ?? []), newDrawing] });
      return newDrawing;
    },
    [data, persist]
  );

  const getProjectDrawings = useCallback(
    (projectId: string): Drawing[] => (data.drawings ?? []).filter((d) => d.projectId === projectId),
    [data.drawings]
  );

  const addProjectAuditEntry = useCallback(
    (projectId: string, entry: Omit<ProjectAuditEntry, "id">) => {
      const newEntry: ProjectAuditEntry = { ...entry, id: `pa-${Date.now()}` };
      const existing = (data.projectAuditLog ?? {})[projectId] ?? [];
      persist({
        ...data,
        projectAuditLog: { ...(data.projectAuditLog ?? {}), [projectId]: [...existing, newEntry] },
      });
    },
    [data, persist]
  );

  const getProjectAuditLog = useCallback(
    (projectId: string): ProjectAuditEntry[] => ((data.projectAuditLog ?? {})[projectId] ?? []),
    [data.projectAuditLog]
  );

  const updateProjectStatus = useCallback(
    (projectId: string, status: ProjectStatus) => {
      const updated = data.projects.map((p) => p.id === projectId ? { ...p, status } : p);
      persist({ ...data, projects: updated });
    },
    [data, persist]
  );

  const getUserProposals = useCallback(
    (userId: string, role: string): Proposal[] => {
      if (role === "builder" || role === "contractor") {
        return data.proposals.filter((p) => p.senderId === userId);
      }
      if (role === "client") {
        const clientProjects = data.projects.filter((p) => p.clientId === userId);
        const builderIds = new Set([
          ...clientProjects.map((p) => p.builderId),
          ...clientProjects.flatMap((p) => p.contractorIds),
        ]);
        return data.proposals.filter(
          (p) => builderIds.has(p.senderId) && (p.status !== "draft")
        );
      }
      return [];
    },
    [data.proposals, data.projects]
  );

  const addCalendarEvent = useCallback(
    (event: Omit<CalendarEvent, "id">) => {
      const newEvent: CalendarEvent = { ...event, id: `ce-${Date.now()}` };
      persist({ ...data, calendarEvents: [...data.calendarEvents, newEvent] });
    },
    [data, persist]
  );

  const deleteCalendarEvent = useCallback(
    (id: string) => {
      persist({ ...data, calendarEvents: data.calendarEvents.filter((e) => e.id !== id) });
    },
    [data, persist]
  );

  const getVisibleCalendarEvents = useCallback(
    (userId: string, projectIds: string[]): CalendarEvent[] => {
      return data.calendarEvents.filter((e) => {
        if (!projectIds.includes(e.projectId)) return false;
        if (e.type === "milestone") return true;
        if (e.visibility === "private") return e.createdBy === userId;
        return true;
      });
    },
    [data.calendarEvents]
  );

  const getTotalUnreadThreadCount = useCallback(
    (userId: string, role: string): number => {
      const userProjectIds = new Set(
        data.projects
          .filter((p) =>
            role === "builder"
              ? p.builderId === userId
              : role === "contractor"
              ? p.contractorIds.includes(userId)
              : p.clientId === userId
          )
          .map((p) => p.id)
      );
      const updateIds = [
        ...new Set(
          data.messages
            .filter(
              (m) =>
                m.threadId.startsWith("update-") &&
                userProjectIds.has(m.projectId)
            )
            .map((m) => m.threadId.replace("update-", ""))
        ),
      ];
      return updateIds.filter((uid) => getThreadUnreadCount(uid, userId) > 0).length;
    },
    [data.messages, data.projects, getThreadUnreadCount]
  );

  return (
    <AppDataContext.Provider
      value={{
        ...data,
        getProjectById,
        getProjectMessages,
        getProjectUpdates,
        getProjectSchedule,
        getProjectChangeOrders,
        getProjectInvoices,
        getProjectFiles,
        getProjectQuote,
        getUserProjects,
        getPendingApprovals,
        addMessage,
        addDailyUpdate,
        updateApproval,
        signApproval,
        updateChangeOrder,
        addChangeOrder,
        getTotalUnread,
        markProjectMessagesRead,
        threadReadAt,
        markThreadRead,
        getThreadUnreadCount,
        getTotalUnreadThreadCount,
        approvalViewedAt,
        markApprovalViewed,
        getApprovalViewedAt,
        archivedProjectIds,
        archiveProject,
        unarchiveProject,
        addProposal,
        updateProposalStatus,
        getUserProposals,
        addProposalAuditEntry,
        markProposalViewed,
        addDrawing,
        getProjectDrawings,
        addProjectAuditEntry,
        getProjectAuditLog,
        updateProjectStatus,
        addCalendarEvent,
        deleteCalendarEvent,
        getVisibleCalendarEvents,
        createQuote,
        updateQuote,
        sendQuoteForSignature,
        createAndSendQuote,
        addApproval,
        addQuotePreset,
        removeQuotePreset,
        getQuoteById,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error("useAppData must be used inside AppDataProvider");
  return ctx;
}
