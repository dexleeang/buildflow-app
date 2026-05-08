import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Alert } from "react-native";
import { apiFetch, getToken } from "../lib/api";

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
  clientName?: string;
  builderId: string;
  contractorIds: string[];
  status: ProjectStatus;
  stage: string;
  completionPercent: number;
  startDate: string;
  estimatedEndDate: string;
  description: string;
  projectType?: string;
  squareFootage?: number;
  floors?: number;
  coverImage?: string;
  ownerRole?: string;
  contractorAdminId?: string | null;
  rfpUnlocked?: boolean;
  budgetEstimated?: number;
  budgetApprovedChanges?: number;
  budgetInvoiced?: number;
  budgetPaid?: number;
}

export interface CreateProjectInput {
  name: string;
  address: string;
  startDate: string;
  estimatedEndDate: string;
  description?: string;
  stage?: string;
  status?: ProjectStatus;
  projectType?: string;
  squareFootage?: number;
  floors?: number;
  clientEmail?: string;
  clientName?: string;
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
  channel?: "project" | "team";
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

export const UPDATE_CATEGORIES: { key: UpdateCategory; label: string; icon: string; color: string }[] = [
  { key: "framing",     label: "Framing",     icon: "construct-outline",    color: "#b45309" },
  { key: "electrical",  label: "Electrical",  icon: "flash-outline",        color: "#d97706" },
  { key: "plumbing",    label: "Plumbing",    icon: "water-outline",        color: "#1d4ed8" },
  { key: "hvac",        label: "HVAC",        icon: "thermometer-outline",  color: "#0f766e" },
  { key: "roofing",     label: "Roofing",     icon: "home-outline",         color: "#92400e" },
  { key: "foundation",  label: "Foundation",  icon: "layers-outline",       color: "#6d28d9" },
  { key: "finishing",   label: "Finishing",   icon: "brush-outline",        color: "#7c3aed" },
  { key: "milestone",   label: "Milestone",   icon: "trophy-outline",       color: "#065f46" },
  { key: "issue",       label: "Issue",       icon: "warning-outline",      color: "#dc2626" },
  { key: "general",     label: "General",     icon: "camera-outline",       color: "#475569" },
];

export interface Proposal {
  id: string;
  projectId?: string;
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
  isLoading: boolean;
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
  markProjectMessagesRead: (projectId: string, userId: string, channel?: "project" | "team") => void;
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
  addProject: (input: CreateProjectInput) => Promise<Project>;
  updateInvoice: (id: string, updates: Partial<Invoice>) => void;
}

const DEFAULT_QUOTE_PRESETS: QuotePreset[] = [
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
];

const THREAD_READ_KEY = "@buildflow_thread_read";
const APPROVAL_VIEWED_KEY = "@buildflow_approval_viewed";
const ARCHIVED_KEY = "@buildflow_archived";
const QUOTE_PRESETS_KEY = "@buildflow_quote_presets";

const EMPTY_DATA: AppData = {
  projects: [],
  messages: [],
  quotes: [],
  quotePresets: DEFAULT_QUOTE_PRESETS,
  approvals: [],
  dailyUpdates: [],
  scheduleItems: [],
  changeOrders: [],
  invoices: [],
  files: [],
  proposals: [],
  calendarEvents: [],
  drawings: [],
  projectAuditLog: {},
};

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(EMPTY_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [threadReadAt, setThreadReadAt] = useState<Record<string, number>>({});
  const [approvalViewedAt, setApprovalViewedAt] = useState<Record<string, number>>({});
  const [archivedProjectIds, setArchivedProjectIds] = useState<string[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [threadRead, approvalViewed, archived, savedPresets] = await Promise.all([
          AsyncStorage.getItem(THREAD_READ_KEY),
          AsyncStorage.getItem(APPROVAL_VIEWED_KEY),
          AsyncStorage.getItem(ARCHIVED_KEY),
          AsyncStorage.getItem(QUOTE_PRESETS_KEY),
        ]);
        if (threadRead) { try { setThreadReadAt(JSON.parse(threadRead)); } catch {} }
        if (approvalViewed) { try { setApprovalViewedAt(JSON.parse(approvalViewed)); } catch {} }
        if (archived) { try { setArchivedProjectIds(JSON.parse(archived)); } catch {} }

        const token = await getToken();
        if (!token) { setIsLoading(false); return; }

        const [
          projectsRes, messagesRes, approvalsRes, invoicesRes, proposalsRes,
          updatesRes, calendarRes, quotesRes,
        ] = await Promise.all([
          apiFetch("/projects"),
          apiFetch("/projects/all-messages").catch(() => null),
          apiFetch("/approvals"),
          apiFetch("/invoices"),
          apiFetch("/proposals"),
          apiFetch("/updates/all").catch(() => null),
          apiFetch("/calendar-events"),
          apiFetch("/quotes/all").catch(() => null),
        ]);

        const safeJson = async (res: Response | null) => {
          if (!res || !res.ok) return [];
          try { return await res.json(); } catch { return []; }
        };

        const [projects, approvals, invoices, proposals, calendarEvents] = await Promise.all([
          projectsRes.ok ? (projectsRes.json() as Promise<Project[]>) : Promise.resolve([]),
          safeJson(approvalsRes),
          safeJson(invoicesRes),
          safeJson(proposalsRes),
          safeJson(calendarRes),
        ]);

        const fetchProjectData = async (projectIds: string[]) => {
          if (projectIds.length === 0) return { messages: [], updates: [], quotes: [], scheduleItems: [], changeOrders: [], drawings: [] };
          const results = await Promise.all(
            projectIds.map((id) =>
              Promise.all([
                apiFetch(`/projects/${id}/messages`).then((r) => r.ok ? r.json() : []).catch(() => []),
                apiFetch(`/projects/${id}/updates`).then((r) => r.ok ? r.json() : []).catch(() => []),
                apiFetch(`/quotes/${id}`).then((r) => r.ok ? r.json() : []).catch(() => []),
                apiFetch(`/projects/${id}/schedule`).then((r) => r.ok ? r.json() : []).catch(() => []),
                apiFetch(`/projects/${id}/change-orders`).then((r) => r.ok ? r.json() : []).catch(() => []),
                apiFetch(`/projects/${id}/drawings`).then((r) => r.ok ? r.json() : []).catch(() => []),
              ])
            )
          );
          return {
            messages:      results.flatMap((r) => r[0] as Message[]),
            updates:       results.flatMap((r) => r[1] as DailyUpdate[]),
            quotes:        results.flatMap((r) => r[2] as Quote[]),
            scheduleItems: results.flatMap((r) => r[3] as ScheduleItem[]),
            changeOrders:  results.flatMap((r) => r[4] as ChangeOrder[]),
            drawings:      results.flatMap((r) => r[5] as Drawing[]),
          };
        };

        const projectIds = (projects as Project[]).map((p) => p.id);
        const perProject = await fetchProjectData(projectIds);

        const customPresets: QuotePreset[] = savedPresets
          ? (JSON.parse(savedPresets) as QuotePreset[]).filter((p) => p.isCustom)
          : [];

        setData({
          projects:      projects as Project[],
          messages:      perProject.messages,
          quotes:        perProject.quotes,
          quotePresets:  [...DEFAULT_QUOTE_PRESETS, ...customPresets],
          approvals:     approvals as Approval[],
          dailyUpdates:  perProject.updates,
          scheduleItems: perProject.scheduleItems,
          changeOrders:  perProject.changeOrders,
          invoices:      invoices as Invoice[],
          files:         [],
          proposals:     proposals as Proposal[],
          calendarEvents: calendarEvents as CalendarEvent[],
          drawings:      perProject.drawings,
          projectAuditLog: {},
        });
      } catch {
        // Leave data empty — user will see an empty state
      } finally {
        setIsLoading(false);
      }
    })();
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

  // ── Write helpers ──────────────────────────────────────────────────────────

  const addMessage = useCallback(
    (msg: Omit<Message, "id" | "timestamp" | "isRead">) => {
      const tempId = `msg-${Date.now()}`;
      const optimistic: Message = { ...msg, id: tempId, timestamp: new Date().toISOString(), isRead: false };
      setData((prev) => ({ ...prev, messages: [...prev.messages, optimistic] }));
      apiFetch("/messages", { method: "POST", body: JSON.stringify(msg) })
        .then((r) => (r.ok ? (r.json() as Promise<Message>) : Promise.reject(r.status)))
        .then((saved) => {
          setData((prev) => ({ ...prev, messages: prev.messages.map((m) => (m.id === tempId ? saved : m)) }));
        })
        .catch(() => {
          setData((prev) => ({ ...prev, messages: prev.messages.filter((m) => m.id !== tempId) }));
          Alert.alert("Error", "Failed to send message. Please try again.");
        });
    },
    []
  );

  const addDailyUpdate = useCallback(
    (update: Omit<DailyUpdate, "id">) => {
      const tempId = `du-${Date.now()}`;
      const optimistic: DailyUpdate = { ...update, id: tempId };
      setData((prev) => ({ ...prev, dailyUpdates: [optimistic, ...prev.dailyUpdates] }));
      apiFetch("/updates", { method: "POST", body: JSON.stringify(update) })
        .then((r) => (r.ok ? (r.json() as Promise<DailyUpdate>) : Promise.reject(r.status)))
        .then((saved) => {
          setData((prev) => ({ ...prev, dailyUpdates: prev.dailyUpdates.map((u) => (u.id === tempId ? saved : u)) }));
        })
        .catch(() => {
          setData((prev) => ({ ...prev, dailyUpdates: prev.dailyUpdates.filter((u) => u.id !== tempId) }));
          Alert.alert("Error", "Failed to post update. Please try again.");
        });
    },
    []
  );

  const updateApproval = useCallback(
    (id: string, status: ApprovalStatus) => {
      setData((prev) => ({ ...prev, approvals: prev.approvals.map((a) => (a.id === id ? { ...a, status } : a)) }));
      apiFetch(`/approvals/${id}`, { method: "PATCH", body: JSON.stringify({ status }) })
        .then((r) => { if (!r.ok) throw new Error(); })
        .catch(() => {
          Alert.alert("Error", "Failed to update approval.");
        });
    },
    []
  );

  const signApproval = useCallback(
    (id: string, signData: SignApprovalData) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        approvals: prev.approvals.map((a) =>
          a.id === id
            ? { ...a, status: "approved" as ApprovalStatus, signedName: signData.signedName, signatureType: signData.signatureType, signedAt: now, signatureComment: signData.signatureComment }
            : a
        ),
      }));
      apiFetch(`/approvals/${id}/sign`, { method: "PATCH", body: JSON.stringify(signData) })
        .then((r) => { if (!r.ok) throw new Error(); })
        .catch(() => {
          Alert.alert("Error", "Failed to sign approval.");
        });
    },
    []
  );

  const updateChangeOrder = useCallback(
    (id: string, status: ChangeOrderStatus) => {
      setData((prev) => ({ ...prev, changeOrders: prev.changeOrders.map((c) => (c.id === id ? { ...c, status } : c)) }));
      apiFetch(`/change-orders/${id}`, { method: "PATCH", body: JSON.stringify({ status }) })
        .then((r) => { if (!r.ok) throw new Error(); })
        .catch(() => {
          Alert.alert("Error", "Failed to update change order.");
        });
    },
    []
  );

  const addChangeOrder = useCallback(
    (co: Omit<ChangeOrder, "id">) => {
      const tempId = `co-${Date.now()}`;
      const optimistic: ChangeOrder = { ...co, id: tempId };
      setData((prev) => ({ ...prev, changeOrders: [...prev.changeOrders, optimistic] }));
      apiFetch("/change-orders", { method: "POST", body: JSON.stringify(co) })
        .then((r) => (r.ok ? (r.json() as Promise<ChangeOrder>) : Promise.reject(r.status)))
        .then((saved) => {
          setData((prev) => ({ ...prev, changeOrders: prev.changeOrders.map((c) => (c.id === tempId ? saved : c)) }));
        })
        .catch(() => {
          setData((prev) => ({ ...prev, changeOrders: prev.changeOrders.filter((c) => c.id !== tempId) }));
          Alert.alert("Error", "Failed to submit change order. Please try again.");
        });
    },
    []
  );

  const addApproval = useCallback(
    (approval: Omit<Approval, "id">) => {
      const tempId = `appr-${Date.now()}`;
      const optimistic: Approval = { ...approval, id: tempId };
      setData((prev) => ({ ...prev, approvals: [...prev.approvals, optimistic] }));
      apiFetch("/approvals", { method: "POST", body: JSON.stringify(approval) })
        .then((r) => (r.ok ? (r.json() as Promise<Approval>) : Promise.reject(r.status)))
        .then((saved) => {
          setData((prev) => ({ ...prev, approvals: prev.approvals.map((a) => (a.id === tempId ? saved : a)) }));
        })
        .catch(() => {
          setData((prev) => ({ ...prev, approvals: prev.approvals.filter((a) => a.id !== tempId) }));
        });
    },
    []
  );

  const createQuote = useCallback(
    (q: Omit<Quote, "id" | "createdAt" | "subtotal" | "tax" | "total">): Quote => {
      const subtotal = q.items.reduce((s, i) => s + i.total, 0);
      const taxRate = q.taxRate ?? 0.13;
      const tax = Math.round(subtotal * taxRate);
      const tempId = `quote-${Date.now()}`;
      const optimistic: Quote = { ...q, id: tempId, createdAt: new Date().toISOString(), subtotal, tax, total: subtotal + tax };
      setData((prev) => ({ ...prev, quotes: [...prev.quotes, optimistic] }));
      apiFetch("/quotes", { method: "POST", body: JSON.stringify({ ...q, subtotal, tax, total: subtotal + tax }) })
        .then((r) => (r.ok ? (r.json() as Promise<Quote>) : Promise.reject(r.status)))
        .then((saved) => {
          setData((prev) => ({ ...prev, quotes: prev.quotes.map((q) => (q.id === tempId ? saved : q)) }));
        })
        .catch(() => {
          setData((prev) => ({ ...prev, quotes: prev.quotes.filter((q) => q.id !== tempId) }));
          Alert.alert("Error", "Failed to create quote. Please try again.");
        });
      return optimistic;
    },
    []
  );

  const updateQuote = useCallback(
    (id: string, updates: Partial<Quote>) => {
      setData((prev) => ({
        ...prev,
        quotes: prev.quotes.map((q) => {
          if (q.id !== id) return q;
          const merged = { ...q, ...updates };
          const subtotal = merged.items.reduce((s, i) => s + i.total, 0);
          const taxRate = merged.taxRate ?? 0.13;
          const tax = Math.round(subtotal * taxRate);
          return { ...merged, subtotal, tax, total: subtotal + tax };
        }),
      }));
      apiFetch(`/quotes/${id}`, { method: "PATCH", body: JSON.stringify(updates) })
        .then((r) => { if (!r.ok) throw new Error(); })
        .catch(() => {
          Alert.alert("Error", "Failed to update quote.");
        });
    },
    []
  );

  const sendQuoteForSignature = useCallback(
    (quoteId: string, createdByName: string, createdByRole: string) => {
      const quote = data.quotes.find((q) => q.id === quoteId);
      if (!quote) return;
      const now = new Date().toISOString();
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
        createdAt: now,
        description: `${quote.items.length} line item${quote.items.length !== 1 ? "s" : ""} — Total: $${quote.total.toLocaleString()}`,
        quoteId,
      };
      setData((prev) => ({
        ...prev,
        quotes: prev.quotes.map((q) => q.id === quoteId ? { ...q, status: "sent" as QuoteStatus, sentAt: now } : q),
        approvals: [...prev.approvals, newApproval],
      }));
      apiFetch(`/quotes/${quoteId}/send`, { method: "PATCH", body: JSON.stringify({ createdByName, createdByRole }) })
        .then((r) => { if (!r.ok) throw new Error(); })
        .catch(() => {
          Alert.alert("Error", "Failed to send quote for signature.");
        });
    },
    [data.quotes]
  );

  const createAndSendQuote = useCallback(
    (q: Omit<Quote, "id" | "createdAt" | "subtotal" | "tax" | "total">, createdByName: string, createdByRole: string): Quote => {
      const subtotal = q.items.reduce((s, i) => s + i.total, 0);
      const taxRate = q.taxRate ?? 0.13;
      const tax = Math.round(subtotal * taxRate);
      const now = new Date().toISOString();
      const tempId = `quote-${Date.now()}`;
      const newQ: Quote = { ...q, id: tempId, createdAt: now, status: "sent" as QuoteStatus, sentAt: now, subtotal, tax, total: subtotal + tax };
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
        quoteId: tempId,
      };
      setData((prev) => ({ ...prev, quotes: [...prev.quotes, newQ], approvals: [...prev.approvals, newApproval] }));
      apiFetch("/quotes", { method: "POST", body: JSON.stringify({ ...newQ }) })
        .then((r) => (r.ok ? (r.json() as Promise<Quote>) : Promise.reject(r.status)))
        .then((saved) => {
          setData((prev) => ({ ...prev, quotes: prev.quotes.map((q) => (q.id === tempId ? saved : q)) }));
        })
        .catch(() => {
          Alert.alert("Error", "Failed to save quote. Please try again.");
        });
      return newQ;
    },
    []
  );

  const markProjectMessagesRead = useCallback(
    (projectId: string, userId: string, channel?: "project" | "team") => {
      setData((prev) => ({
        ...prev,
        messages: prev.messages.map((m) =>
          m.projectId === projectId &&
          m.senderId !== userId &&
          (!channel || (m.channel ?? "project") === channel)
            ? { ...m, isRead: true }
            : m
        ),
      }));
      apiFetch("/messages/read", { method: "PATCH", body: JSON.stringify({ projectId, userId, channel }) })
        .then((r) => { if (!r.ok) throw new Error(); })
        .catch(() => {});
    },
    []
  );

  const getTotalUnread = useCallback(
    (userId: string) => data.messages.filter((m) => !m.isRead && m.senderId !== userId).length,
    [data.messages]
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
      const tempId = `proposal-${Date.now()}`;
      const optimistic: Proposal = {
        ...p,
        id: tempId,
        createdAt: now,
        auditLog: [
          ...(p.auditLog ?? []),
          { id: `pal-${Date.now()}-0`, event: `Proposal created by ${p.senderName}`, actor: p.senderName, timestamp: now },
        ],
      };
      setData((prev) => ({ ...prev, proposals: [optimistic, ...prev.proposals] }));
      apiFetch("/proposals", { method: "POST", body: JSON.stringify(p) })
        .then((r) => (r.ok ? (r.json() as Promise<Proposal>) : Promise.reject(r.status)))
        .then((saved) => {
          setData((prev) => ({ ...prev, proposals: prev.proposals.map((pr) => (pr.id === tempId ? saved : pr)) }));
        })
        .catch(() => {
          setData((prev) => ({ ...prev, proposals: prev.proposals.filter((pr) => pr.id !== tempId) }));
          Alert.alert("Error", "Failed to save proposal. Please try again.");
        });
      return optimistic;
    },
    []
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
      setData((prev) => {
        const updatedProposals = prev.proposals.map((p) =>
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
        const updatedProjects =
          status === "accepted" && proposal?.projectId
            ? prev.projects.map((proj) =>
                proj.id === proposal.projectId && proj.status === "planning"
                  ? { ...proj, status: "active" as ProjectStatus }
                  : proj
              )
            : prev.projects;
        return { ...prev, proposals: updatedProposals, projects: updatedProjects };
      });
      apiFetch(`/proposals/${id}/status`, { method: "PATCH", body: JSON.stringify({ status, ...extra }) })
        .then((r) => { if (!r.ok) throw new Error(); })
        .catch(() => {
          Alert.alert("Error", "Failed to update proposal status.");
        });
    },
    [data.proposals]
  );

  const addProposalAuditEntry = useCallback(
    (proposalId: string, entry: Omit<ProposalAuditEntry, "id">) => {
      const newEntry: ProposalAuditEntry = { ...entry, id: `pal-${Date.now()}` };
      setData((prev) => ({
        ...prev,
        proposals: prev.proposals.map((p) =>
          p.id === proposalId ? { ...p, auditLog: [...(p.auditLog ?? []), newEntry] } : p
        ),
      }));
    },
    []
  );

  const markProposalViewed = useCallback(
    (proposalId: string, viewerName: string) => {
      const proposal = data.proposals.find((p) => p.id === proposalId);
      if (!proposal) return;
      const alreadyViewed = (proposal.auditLog ?? []).some((e) => e.event.startsWith("Viewed by"));
      if (alreadyViewed) return;
      const entry: ProposalAuditEntry = { id: `pal-${Date.now()}`, event: `Viewed by ${viewerName}`, actor: viewerName, timestamp: new Date().toISOString() };
      setData((prev) => ({
        ...prev,
        proposals: prev.proposals.map((p) => p.id === proposalId ? { ...p, auditLog: [...(p.auditLog ?? []), entry] } : p),
      }));
      apiFetch(`/proposals/${proposalId}/viewed`, { method: "PATCH", body: JSON.stringify({ viewerName }) })
        .then((r) => { if (!r.ok) throw new Error(); })
        .catch(() => {});
    },
    [data.proposals]
  );

  const addDrawing = useCallback(
    (drawing: Omit<Drawing, "id">): Drawing => {
      const tempId = `drw-${Date.now()}`;
      const optimistic: Drawing = { ...drawing, id: tempId };
      setData((prev) => ({ ...prev, drawings: [...(prev.drawings ?? []), optimistic] }));
      apiFetch("/drawings", { method: "POST", body: JSON.stringify(drawing) })
        .then((r) => (r.ok ? (r.json() as Promise<Drawing>) : Promise.reject(r.status)))
        .then((saved) => {
          setData((prev) => ({ ...prev, drawings: prev.drawings.map((d) => (d.id === tempId ? saved : d)) }));
        })
        .catch(() => {
          setData((prev) => ({ ...prev, drawings: prev.drawings.filter((d) => d.id !== tempId) }));
          Alert.alert("Error", "Failed to upload drawing. Please try again.");
        });
      return optimistic;
    },
    []
  );

  const getProjectDrawings = useCallback(
    (projectId: string): Drawing[] => (data.drawings ?? []).filter((d) => d.projectId === projectId),
    [data.drawings]
  );

  const addProjectAuditEntry = useCallback(
    (projectId: string, entry: Omit<ProjectAuditEntry, "id">) => {
      const tempId = `pa-${Date.now()}`;
      const newEntry: ProjectAuditEntry = { ...entry, id: tempId };
      setData((prev) => ({
        ...prev,
        projectAuditLog: {
          ...(prev.projectAuditLog ?? {}),
          [projectId]: [...((prev.projectAuditLog ?? {})[projectId] ?? []), newEntry],
        },
      }));
      apiFetch(`/projects/${projectId}/audit`, { method: "POST", body: JSON.stringify(entry) })
        .then((r) => { if (!r.ok) throw new Error(); })
        .catch(() => {});
    },
    []
  );

  const getProjectAuditLog = useCallback(
    (projectId: string): ProjectAuditEntry[] => ((data.projectAuditLog ?? {})[projectId] ?? []),
    [data.projectAuditLog]
  );

  const updateProjectStatus = useCallback(
    (projectId: string, status: ProjectStatus) => {
      setData((prev) => ({ ...prev, projects: prev.projects.map((p) => p.id === projectId ? { ...p, status } : p) }));
      apiFetch(`/projects/${projectId}/status`, { method: "PATCH", body: JSON.stringify({ status }) })
        .then((r) => { if (!r.ok) throw new Error(); })
        .catch(() => {
          Alert.alert("Error", "Failed to update project status.");
        });
    },
    []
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
        return data.proposals.filter((p) => builderIds.has(p.senderId) && p.status !== "draft");
      }
      return [];
    },
    [data.proposals, data.projects]
  );

  const addCalendarEvent = useCallback(
    (event: Omit<CalendarEvent, "id">) => {
      const tempId = `ce-${Date.now()}`;
      const optimistic: CalendarEvent = { ...event, id: tempId };
      setData((prev) => ({ ...prev, calendarEvents: [...prev.calendarEvents, optimistic] }));
      apiFetch("/calendar-events", { method: "POST", body: JSON.stringify(event) })
        .then((r) => (r.ok ? (r.json() as Promise<CalendarEvent>) : Promise.reject(r.status)))
        .then((saved) => {
          setData((prev) => ({ ...prev, calendarEvents: prev.calendarEvents.map((e) => (e.id === tempId ? saved : e)) }));
        })
        .catch(() => {
          setData((prev) => ({ ...prev, calendarEvents: prev.calendarEvents.filter((e) => e.id !== tempId) }));
          Alert.alert("Error", "Failed to add calendar event. Please try again.");
        });
    },
    []
  );

  const deleteCalendarEvent = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, calendarEvents: prev.calendarEvents.filter((e) => e.id !== id) }));
      apiFetch(`/calendar-events/${id}`, { method: "DELETE" })
        .then((r) => { if (!r.ok) throw new Error(); })
        .catch(() => {
          Alert.alert("Error", "Failed to delete event.");
        });
    },
    []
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
            .filter((m) => m.threadId.startsWith("update-") && userProjectIds.has(m.projectId))
            .map((m) => m.threadId.replace("update-", ""))
        ),
      ];
      return updateIds.filter((uid) => getThreadUnreadCount(uid, userId) > 0).length;
    },
    [data.messages, data.projects, getThreadUnreadCount]
  );

  const addQuotePreset = useCallback(
    (preset: Omit<QuotePreset, "id">) => {
      const newP: QuotePreset = { ...preset, id: `qp-${Date.now()}`, isCustom: true };
      setData((prev) => {
        const updated = { ...prev, quotePresets: [...prev.quotePresets, newP] };
        const custom = updated.quotePresets.filter((p) => p.isCustom);
        AsyncStorage.setItem(QUOTE_PRESETS_KEY, JSON.stringify(custom));
        return updated;
      });
    },
    []
  );

  const removeQuotePreset = useCallback(
    (id: string) => {
      setData((prev) => {
        const updated = { ...prev, quotePresets: prev.quotePresets.filter((p) => p.id !== id) };
        const custom = updated.quotePresets.filter((p) => p.isCustom);
        AsyncStorage.setItem(QUOTE_PRESETS_KEY, JSON.stringify(custom));
        return updated;
      });
    },
    []
  );

  const getQuoteById = useCallback(
    (id: string) => data.quotes.find((q) => q.id === id),
    [data.quotes]
  );

  const addProject = useCallback(
    async (input: CreateProjectInput): Promise<Project> => {
      const res = await apiFetch("/projects", {
        method: "POST",
        body: JSON.stringify({
          name: input.name,
          address: input.address,
          startDate: input.startDate,
          estimatedEndDate: input.estimatedEndDate,
          description: input.description ?? "",
          stage: input.stage ?? "Pre-Construction",
          status: input.status ?? "planning",
          projectType: input.projectType,
          squareFootage: input.squareFootage,
          floors: input.floors,
          clientEmail: input.clientEmail,
          clientName: input.clientName,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(err.error ?? "Failed to create project");
      }
      const project = await res.json() as Project;
      setData((prev) => ({ ...prev, projects: [...prev.projects, project] }));
      return project;
    },
    []
  );

  const updateInvoice = useCallback(
    (id: string, updates: Partial<Invoice>) => {
      setData((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) => (inv.id === id ? { ...inv, ...updates } : inv)),
      }));
    },
    []
  );

  return (
    <AppDataContext.Provider
      value={{
        ...data,
        isLoading,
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
        addProject,
        updateInvoice,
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
