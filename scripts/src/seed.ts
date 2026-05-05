import bcrypt from "bcryptjs";
import { db, pool } from "@workspace/db";
import * as schema from "@workspace/db/schema";

const BCRYPT_ROUNDS = 12;

async function main(): Promise<void> {
  console.log("Seeding database…");

  // ── Truncate all tables in dependency order ────────────────────────────────
  await db.delete(schema.projectAuditLogTable);
  await db.delete(schema.drawingsTable);
  await db.delete(schema.calendarEventsTable);
  await db.delete(schema.scheduleItemsTable);
  await db.delete(schema.changeOrdersTable);
  await db.delete(schema.approvalsTable);
  await db.delete(schema.invoicesTable);
  await db.delete(schema.quotesTable);
  await db.delete(schema.proposalsTable);
  await db.delete(schema.dailyUpdatesTable);
  await db.delete(schema.messagesTable);
  await db.delete(schema.projectsTable);
  await db.delete(schema.usersTable);

  console.log("Cleared existing data");

  // ── Users ──────────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash("demo1234", BCRYPT_ROUNDS);

  await db.insert(schema.usersTable).values([
    {
      id: "builder-1",
      fullName: "Marcus Rivera",
      email: "marcus@riveraconstruction.com",
      phone: "(512) 555-0101",
      username: "marcus.rivera",
      passwordHash,
      role: "builder",
      companyName: "Rivera Construction Co.",
    },
    {
      id: "contractor-1",
      fullName: "Sarah Chen",
      email: "sarah@chenplumbing.com",
      phone: "(512) 555-0102",
      username: "sarah.chen",
      passwordHash,
      role: "contractor",
      companyName: "Chen Plumbing & HVAC",
    },
    {
      id: "client-1",
      fullName: "James Thompson",
      email: "thompson@email.com",
      phone: "(512) 555-0182",
      username: "james.thompson",
      passwordHash,
      role: "client",
    },
  ]);
  console.log("Inserted 3 users");

  // ── Projects ───────────────────────────────────────────────────────────────
  await db.insert(schema.projectsTable).values([
    { id: "proj-1",  name: "2847 Riverside Dr",       address: "2847 Riverside Drive, Austin, TX 78703",         clientId: "client-1", clientEmail: "thompson@email.com", builderId: "builder-1", contractorIds: ["contractor-1"], status: "active",    stage: "Framing",             completionPercent: 38,  startDate: "2026-01-15", estimatedEndDate: "2026-08-30", description: "4-bedroom, 3-bath new build with open floor plan and smart home integration." },
    { id: "proj-2",  name: "500 Congress Ave",         address: "500 Congress Ave, Suite 400, Austin, TX 78701",  clientId: "client-2",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "active",    stage: "Interior Fit-Out",    completionPercent: 62,  startDate: "2025-11-01", estimatedEndDate: "2026-04-30", description: "Full office renovation including new HVAC, electrical, flooring, and open workspace design." },
    { id: "proj-3",  name: "412 Bouldin Ave",           address: "412 Bouldin Ave, Austin, TX 78704",             clientId: "client-1",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "active",    stage: "Foundation",          completionPercent: 15,  startDate: "2026-03-10", estimatedEndDate: "2026-11-20", description: "New 3-bedroom bungalow on a corner lot with rear garage." },
    { id: "proj-4",  name: "1108 Barton Hills Dr",      address: "1108 Barton Hills Dr, Austin, TX 78704",        clientId: "client-2",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "active",    stage: "Plumbing Rough-In",   completionPercent: 29,  startDate: "2026-02-01", estimatedEndDate: "2026-09-15", description: "Full gut remodel of 1960s ranch home, expanding to 2,400 sqft." },
    { id: "proj-5",  name: "1340 E Cesar Chavez St",    address: "1340 E Cesar Chavez St, Austin, TX 78702",      clientId: "client-1",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "active",    stage: "MEP Coordination",    completionPercent: 48,  startDate: "2025-12-01", estimatedEndDate: "2026-06-30", description: "Mixed-use ground-floor retail with two residential units above." },
    { id: "proj-6",  name: "1823 Cedar Bend Dr",         address: "1823 Cedar Bend Dr, Round Rock, TX 78681",     clientId: "client-2",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "planning",  stage: "Pre-Construction",    completionPercent: 5,   startDate: "2026-05-01", estimatedEndDate: "2027-01-15", description: "5-bedroom custom home with dedicated home office and 3-car garage." },
    { id: "proj-7",  name: "2204 Enfield Rd",            address: "2204 Enfield Rd, Austin, TX 78703",            clientId: "client-1",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "active",    stage: "Electrical Rough-In", completionPercent: 44,  startDate: "2026-01-20", estimatedEndDate: "2026-08-01", description: "Historic Clarksville cottage expansion with a new second story addition." },
    { id: "proj-8",  name: "2775 Bee Cave Rd",           address: "2775 Bee Cave Rd, Austin, TX 78746",           clientId: "client-2",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "on_hold",   stage: "Design Review",       completionPercent: 12,  startDate: "2026-04-01", estimatedEndDate: "2026-12-01", description: "Luxury hillside build with panoramic views and infinity pool." },
    { id: "proj-9",  name: "314 W 7th St",               address: "314 W 7th St, Austin, TX 78701",               clientId: "client-1",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "active",    stage: "Drywall",             completionPercent: 67,  startDate: "2025-10-15", estimatedEndDate: "2026-04-15", description: "Ground-floor commercial tenant improvement for restaurant buildout." },
    { id: "proj-10", name: "4507 Guadalupe St",           address: "4507 Guadalupe St, Austin, TX 78751",          clientId: "client-2",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "on_hold",   stage: "Framing",             completionPercent: 22,  startDate: "2026-01-05", estimatedEndDate: "2026-09-30", description: "Duplex new construction targeting ADA compliance throughout." },
    { id: "proj-11", name: "506 Oltorf St",               address: "506 Oltorf St, Austin, TX 78704",              clientId: "client-1",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "active",    stage: "Roofing",             completionPercent: 55,  startDate: "2025-12-10", estimatedEndDate: "2026-05-20", description: "Full exterior and roof replacement with updated insulation package." },
    { id: "proj-12", name: "5819 Shoal Creek Blvd",       address: "5819 Shoal Creek Blvd, Austin, TX 78756",      clientId: "client-2",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "completed", stage: "Final Inspection",    completionPercent: 100, startDate: "2025-05-01", estimatedEndDate: "2025-12-15", description: "Complete interior renovation of 4-bedroom home, all finishes replaced." },
    { id: "proj-13", name: "623 E 6th St",                address: "623 E 6th St, Austin, TX 78701",               clientId: "client-1",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "active",    stage: "Tile & Flooring",     completionPercent: 72,  startDate: "2025-09-01", estimatedEndDate: "2026-03-31", description: "Bar and entertainment venue build-out with custom millwork." },
    { id: "proj-14", name: "711 W Congress Ave",          address: "711 W Congress Ave, Austin, TX 78701",          clientId: "client-2",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "planning",  stage: "Permitting",          completionPercent: 8,   startDate: "2026-06-01", estimatedEndDate: "2027-02-28", description: "6-story mixed-use development, ground retail and 5 floors residential." },
    { id: "proj-15", name: "812 N Lamar Blvd",            address: "812 N Lamar Blvd, Austin, TX 78703",           clientId: "client-1",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "active",    stage: "Painting & Trim",     completionPercent: 81,  startDate: "2025-08-15", estimatedEndDate: "2026-02-28", description: "Retail showroom conversion with exposed-beam ceiling and feature lighting." },
    { id: "proj-16", name: "921 Red River St",            address: "921 Red River St, Austin, TX 78701",            clientId: "client-2",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "active",    stage: "Framing",             completionPercent: 35,  startDate: "2026-02-15", estimatedEndDate: "2026-10-01", description: "Live music venue renovation with acoustic treatment and stage expansion." },
    { id: "proj-17", name: "1045 S 1st St",               address: "1045 S 1st St, Austin, TX 78704",              clientId: "client-1",                                   builderId: "builder-1", contractorIds: ["contractor-1"], status: "active",    stage: "Punch List",          completionPercent: 95,  startDate: "2025-07-01", estimatedEndDate: "2026-01-31", description: "Coffee shop and co-working space buildout, final finishes underway." },
  ]);
  console.log("Inserted 17 projects");

  // ── Messages ───────────────────────────────────────────────────────────────
  await db.insert(schema.messagesTable).values([
    { id: "msg-1",    projectId: "proj-1", threadId: "thread-1",    senderId: "builder-1",    senderName: "Marcus Rivera",  senderRole: "builder",    content: "Hi everyone! Framing is progressing well. We expect to be done with the second floor by end of next week.",                                 timestamp: new Date("2026-04-17T09:30:00Z"), isRead: false },
    { id: "msg-2",    projectId: "proj-1", threadId: "thread-1",    senderId: "client-1",     senderName: "James Thompson", senderRole: "client",     content: "Great to hear! Will we be able to do a site walk this Saturday around 10am?",                                                              timestamp: new Date("2026-04-17T10:15:00Z"), isRead: true  },
    { id: "msg-3",    projectId: "proj-1", threadId: "thread-1",    senderId: "builder-1",    senderName: "Marcus Rivera",  senderRole: "builder",    content: "Absolutely! I'll meet you there at 10am. Sarah from plumbing will also be on site.",                                                      timestamp: new Date("2026-04-17T10:45:00Z"), isRead: false },
    { id: "msg-4",    projectId: "proj-1", threadId: "thread-1",    senderId: "client-1",     senderName: "James Thompson", senderRole: "client",     content: "What's going on in this area? It looks like a gap in the framing.", timestamp: new Date("2026-04-17T11:00:00Z"), isRead: false, attachments: [{ id: "att-1", type: "update_photo", sourceUpdateId: "du-1", sourceUpdatePhotoId: "ph-2", updateTitle: "Second Floor Framing Progress", photoLabel: "Window rough openings - east wall", photoColor: "#92400e" }] },
    { id: "msg-5",    projectId: "proj-1", threadId: "thread-1",    senderId: "builder-1",    senderName: "Marcus Rivera",  senderRole: "builder",    content: "That's actually the window rough opening for the master bedroom — it's intentional and per spec!",                                         timestamp: new Date("2026-04-17T11:20:00Z"), isRead: false },
    { id: "msg-6",    projectId: "proj-2", threadId: "thread-2",    senderId: "contractor-1", senderName: "Sarah Chen",     senderRole: "contractor", content: "HVAC installation is complete. All units tested and running properly. Moving to ductwork tomorrow.",                                      timestamp: new Date("2026-04-16T15:30:00Z"), isRead: false },
    { id: "msg-7",    projectId: "proj-2", threadId: "thread-2",    senderId: "builder-1",    senderName: "Marcus Rivera",  senderRole: "builder",    content: "Excellent work Sarah! Electrical panel inspection is scheduled for Monday. Please coordinate with the electrician.",                      timestamp: new Date("2026-04-16T16:00:00Z"), isRead: true  },
    { id: "msg-ut-1", projectId: "proj-1", threadId: "update-du-1", senderId: "client-1",     senderName: "James Thompson", senderRole: "client",     content: "Wow, this is looking great! Will the windows be installed soon?",                                                                         timestamp: new Date("2026-04-17T14:00:00Z"), isRead: false },
    { id: "msg-ut-2", projectId: "proj-1", threadId: "update-du-1", senderId: "client-1",     senderName: "James Thompson", senderRole: "client",     content: "Also — can we keep the original window sizes on the east side?",                                                                           timestamp: new Date("2026-04-17T14:05:00Z"), isRead: false },
    { id: "msg-ut-3", projectId: "proj-1", threadId: "update-du-2", senderId: "client-1",     senderName: "James Thompson", senderRole: "client",     content: "Plumbing looks clean! When does the inspection happen?",                                                                                  timestamp: new Date("2026-04-17T13:30:00Z"), isRead: false },
    { id: "msg-ut-4", projectId: "proj-1", threadId: "update-du-3", senderId: "client-1",     senderName: "James Thompson", senderRole: "client",     content: "Amazing milestone — we are so excited to see this progress!",                                                                             timestamp: new Date("2026-04-16T17:00:00Z"), isRead: false },
  ]);
  console.log("Inserted 11 messages");

  // ── Daily Updates ──────────────────────────────────────────────────────────
  await db.insert(schema.dailyUpdatesTable).values([
    {
      id: "du-1", projectId: "proj-1", authorId: "builder-1", authorName: "Marcus Rivera", authorRole: "builder",
      date: "2026-04-17", title: "Second Floor Framing Progress",
      content: "Second floor framing 70% complete. Crew of 8 on site. Excellent progress today despite morning heat. All structural members installed per engineering specs. Window rough openings confirmed with architect.",
      weather: "Sunny, 82°F", blockers: "None", category: "framing", isOfficialUpdate: true,
      photos: [
        { id: "ph-1", label: "Second floor framing — east wall", color: "#b45309", category: "framing" },
        { id: "ph-2", label: "Window rough openings — east wall", color: "#92400e", category: "framing" },
        { id: "ph-3", label: "Structural beam installation",      color: "#78350f", category: "framing" },
      ],
    },
    {
      id: "du-2", projectId: "proj-1", authorId: "contractor-1", authorName: "Sarah Chen", authorRole: "contractor",
      date: "2026-04-17", title: "Rough Plumbing Complete",
      content: "Completed rough plumbing for master bathroom and two secondary baths. All lines pressure tested and passed. Running main supply line to kitchen tomorrow.",
      weather: "Sunny, 82°F", category: "plumbing", isOfficialUpdate: false,
      photos: [
        { id: "ph-4", label: "Master bath rough plumbing",  color: "#1d4ed8", category: "plumbing" },
        { id: "ph-5", label: "Main supply line routing",    color: "#1e40af", category: "plumbing" },
      ],
    },
    {
      id: "du-3", projectId: "proj-1", authorId: "builder-1", authorName: "Marcus Rivera", authorRole: "builder",
      date: "2026-04-16", title: "First Floor Framing — Milestone Complete",
      content: "First floor framing complete and passed inspection. Started second floor framing in the afternoon. Delivered 4 pallets of lumber for upper levels.",
      weather: "Partly cloudy, 78°F", category: "milestone", isOfficialUpdate: true,
      photos: [
        { id: "ph-6", label: "First floor fully framed",   color: "#065f46", category: "milestone" },
        { id: "ph-7", label: "Inspection pass sign-off",   color: "#047857", category: "milestone" },
      ],
    },
    {
      id: "du-4", projectId: "proj-2", authorId: "contractor-1", authorName: "Sarah Chen", authorRole: "contractor",
      date: "2026-04-16", title: "HVAC Installation Complete",
      content: "All HVAC units installed and tested. System is running at optimal efficiency. Started ductwork routing in the north wing. On track for Friday completion.",
      weather: "Indoor site", category: "hvac", isOfficialUpdate: true,
      photos: [
        { id: "ph-8",  label: "HVAC units installed — north wing", color: "#0f766e", category: "hvac"       },
        { id: "ph-9",  label: "Ductwork routing in progress",      color: "#0d9488", category: "hvac"       },
        { id: "ph-10", label: "Control panel wiring",              color: "#0e7490", category: "electrical" },
      ],
    },
    {
      id: "du-5", projectId: "proj-1", authorId: "builder-1", authorName: "Marcus Rivera", authorRole: "builder",
      date: "2026-04-14", title: "Foundation Inspection — Passed",
      content: "City inspector visited today. Foundation passed all structural checks. Framing crew arrived and started layout. Excellent start to the week.",
      weather: "Clear, 76°F", category: "foundation", isOfficialUpdate: true,
      photos: [
        { id: "ph-11", label: "Foundation inspection complete", color: "#7c3aed", category: "foundation" },
        { id: "ph-12", label: "Framing crew layout begins",    color: "#6d28d9", category: "framing"    },
      ],
    },
  ]);
  console.log("Inserted 5 daily updates");

  // ── Approvals ──────────────────────────────────────────────────────────────
  await db.insert(schema.approvalsTable).values([
    { id: "appr-1", projectId: "proj-1", type: "change_order", title: "Upgraded Kitchen Island Countertop", submittedBy: "Marcus Rivera", submittedByRole: "builder",    priceImpact: 4200,  scheduleImpact: 3,  status: "pending", createdAt: new Date("2026-04-15T10:00:00Z"), description: "Client requested upgrade from standard quartz to premium Calacatta marble for the kitchen island. This includes labor for installation." },
    { id: "appr-2", projectId: "proj-1", type: "change_order", title: "Additional Exterior Outlet Points",  submittedBy: "Sarah Chen",    submittedByRole: "contractor", priceImpact: 1800,  scheduleImpact: 1,  status: "pending", createdAt: new Date("2026-04-14T14:30:00Z"), description: "Adding 4 exterior GFCI outlets per client request for outdoor entertaining. Includes weatherproof covers." },
    { id: "appr-3", projectId: "proj-2", type: "change_order", title: "Executive Bathroom Addition",         submittedBy: "Marcus Rivera", submittedByRole: "builder",    priceImpact: 18500, scheduleImpact: 14, status: "pending", createdAt: new Date("2026-04-12T09:00:00Z"), description: "Addition of private executive bathroom off main conference room. Includes full plumbing, tile, and fixtures." },
  ]);
  console.log("Inserted 3 approvals");

  // ── Invoices ───────────────────────────────────────────────────────────────
  await db.insert(schema.invoicesTable).values([
    { id: "inv-1", projectId: "proj-1", invoiceNumber: "INV-2026-001", status: "paid",    items: [{ id: "ii-1", description: "Project Deposit (10%)",                   quantity: 1, unitPrice: 39960, total: 39960 }],                                                                                                                                subtotal: 39960, tax: 0,    total: 39960, amountPaid: 39960, dueDate: "2026-01-30", issuedDate: "2026-01-15" },
    { id: "inv-2", projectId: "proj-1", invoiceNumber: "INV-2026-003", status: "paid",    items: [{ id: "ii-2", description: "Foundation & Site Prep (Progress Draw)", quantity: 1, unitPrice: 48000, total: 48000 }],                                                                                                                                subtotal: 48000, tax: 3840, total: 51840, amountPaid: 51840, dueDate: "2026-02-28", issuedDate: "2026-02-10" },
    { id: "inv-3", projectId: "proj-1", invoiceNumber: "INV-2026-007", status: "sent",    items: [{ id: "ii-3", description: "Framing Progress Draw (50%)",             quantity: 1, unitPrice: 47500, total: 47500 }, { id: "ii-4", description: "Smart Home Hub (CO-3 Approved)", quantity: 1, unitPrice: 6500, total: 6500 }], subtotal: 54000, tax: 4320, total: 58320, amountPaid: 0,     dueDate: "2026-05-01", issuedDate: "2026-04-15" },
    { id: "inv-4", projectId: "proj-2", invoiceNumber: "INV-2025-008", status: "paid",    items: [{ id: "ii-5", description: "Project Deposit (20%)",                   quantity: 1, unitPrice: 41904, total: 41904 }],                                                                                                                                subtotal: 41904, tax: 0,    total: 41904, amountPaid: 41904, dueDate: "2025-11-15", issuedDate: "2025-11-01" },
    { id: "inv-5", projectId: "proj-2", invoiceNumber: "INV-2025-015", status: "overdue", items: [{ id: "ii-6", description: "HVAC & Electrical Progress Draw",          quantity: 1, unitPrice: 73000, total: 73000 }],                                                                                                                                subtotal: 73000, tax: 5840, total: 78840, amountPaid: 30000, dueDate: "2026-03-15", issuedDate: "2026-02-15" },
  ]);
  console.log("Inserted 5 invoices");

  // ── Quotes ─────────────────────────────────────────────────────────────────
  await db.insert(schema.quotesTable).values([
    {
      id: "quote-1", projectId: "proj-1", status: "approved",
      items: [
        { id: "qi-1", description: "Site Preparation & Foundation",  quantity: 1,    unitPrice: 48000, total: 48000 },
        { id: "qi-2", description: "Framing (Labor & Materials)",    quantity: 1,    unitPrice: 95000, total: 95000 },
        { id: "qi-3", description: "Roofing System",                 quantity: 1,    unitPrice: 32000, total: 32000 },
        { id: "qi-4", description: "Plumbing Rough-In",              quantity: 1,    unitPrice: 28000, total: 28000 },
        { id: "qi-5", description: "Electrical System",              quantity: 1,    unitPrice: 35000, total: 35000 },
        { id: "qi-6", description: "HVAC Installation",              quantity: 1,    unitPrice: 22000, total: 22000 },
        { id: "qi-7", description: "Interior Finishes & Fixtures",   quantity: 1,    unitPrice: 85000, total: 85000 },
        { id: "qi-8", description: "Project Management & Overhead",  quantity: 1,    unitPrice: 25000, total: 25000 },
      ],
      subtotal: 370000, tax: 29600, total: 399600,
      createdAt: new Date("2025-12-20T10:00:00Z"),
      notes: "This quote is valid for 30 days. Prices subject to change based on material availability.",
    },
    {
      id: "quote-2", projectId: "proj-2", status: "approved",
      items: [
        { id: "qi-9",  description: "Demolition & Site Prep",         quantity: 1,    unitPrice: 15000, total: 15000 },
        { id: "qi-10", description: "HVAC Replacement",               quantity: 1,    unitPrice: 45000, total: 45000 },
        { id: "qi-11", description: "Electrical Upgrade",             quantity: 1,    unitPrice: 28000, total: 28000 },
        { id: "qi-12", description: "Flooring (Commercial Grade)",    quantity: 2800, unitPrice: 12,    total: 33600 },
        { id: "qi-13", description: "Partition Walls & Offices",      quantity: 1,    unitPrice: 42000, total: 42000 },
        { id: "qi-14", description: "Lighting & Electrical Fixtures", quantity: 1,    unitPrice: 18000, total: 18000 },
        { id: "qi-15", description: "Painting & Finishes",            quantity: 1,    unitPrice: 12400, total: 12400 },
      ],
      subtotal: 194000, tax: 15520, total: 209520,
      createdAt: new Date("2025-10-15T10:00:00Z"),
    },
  ]);
  console.log("Inserted 2 quotes");

  // ── Proposals ──────────────────────────────────────────────────────────────
  await db.insert(schema.proposalsTable).values([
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
        { id: "li-1", description: "Demo & disposal (existing cabinets, countertops)", quantity: 1,   unit: "flat", unitPrice: 2200 },
        { id: "li-2", description: "Drywall supply & installation",                    quantity: 480, unit: "sqft", unitPrice: 4.5  },
        { id: "li-3", description: "Cabinet installation (client-supplied)",           quantity: 1,   unit: "flat", unitPrice: 3800 },
        { id: "li-4", description: "Plumbing – island sink rough-in & trim",           quantity: 1,   unit: "flat", unitPrice: 1850 },
        { id: "li-5", description: "Paint – full kitchen (walls, ceiling, trim)",      quantity: 1,   unit: "flat", unitPrice: 2400 },
        { id: "li-6", description: "Labour – general crew (3 workers, 3 weeks)",       quantity: 360, unit: "hrs",  unitPrice: 65   },
      ],
      taxRate: 825,
      subtotal: 37610, tax: 3103, total: 40713,
      notes: "50% deposit required before work begins. Remaining 50% due upon completion. All labour is warranted for 1 year from completion date. Materials supplied by Rivera Construction are warranted per manufacturer specifications.",
      validDays: 30,
      estimatedDuration: "3 weeks",
      status: "sent",
      createdAt: new Date("2026-04-17T09:00:00Z"),
      sentAt: new Date("2026-04-17T09:05:00Z"),
      squareFootage: 480,
      projectType: "renovation",
      floors: 1,
      auditLog: [
        { id: "pal-1", event: "Proposal created by Marcus Rivera", actor: "Marcus Rivera", timestamp: "2026-04-17T09:00:00Z" },
        { id: "pal-2", event: "Sent to thompson@email.com",        actor: "Marcus Rivera", timestamp: "2026-04-17T09:05:00Z" },
      ],
    },
  ]);
  console.log("Inserted 1 proposal");

  // ── Change Orders ──────────────────────────────────────────────────────────
  await db.insert(schema.changeOrdersTable).values([
    { id: "co-1", projectId: "proj-1", title: "Upgraded Kitchen Island Countertop", description: "Client requested upgrade from standard quartz to premium Calacatta marble for the kitchen island.", costImpact: 4200,  timeImpact: 3,  status: "submitted", submittedBy: "Marcus Rivera", submittedByRole: "builder",    createdAt: new Date("2026-04-15T10:00:00Z") },
    { id: "co-2", projectId: "proj-1", title: "Additional Exterior Outlet Points",  description: "Adding 4 exterior GFCI outlets for outdoor entertaining.",                                          costImpact: 1800,  timeImpact: 1,  status: "submitted", submittedBy: "Sarah Chen",    submittedByRole: "contractor", createdAt: new Date("2026-04-14T14:30:00Z") },
    { id: "co-3", projectId: "proj-1", title: "Smart Home Hub Installation",        description: "Installation of whole-home automation hub and integration with lighting, HVAC, and security.",       costImpact: 6500,  timeImpact: 2,  status: "approved",  submittedBy: "Marcus Rivera", submittedByRole: "builder",    createdAt: new Date("2026-03-20T09:00:00Z") },
    { id: "co-4", projectId: "proj-2", title: "Executive Bathroom Addition",        description: "Addition of private executive bathroom off main conference room. Includes full plumbing, tile, and fixtures.", costImpact: 18500, timeImpact: 14, status: "submitted", submittedBy: "Marcus Rivera", submittedByRole: "builder",    createdAt: new Date("2026-04-12T09:00:00Z") },
  ]);
  console.log("Inserted 4 change orders");

  // ── Calendar Events ────────────────────────────────────────────────────────
  await db.insert(schema.calendarEventsTable).values([
    { id: "ce-1", projectId: "proj-1", title: "Framing Complete",               type: "milestone",     date: "2026-04-07",              description: "Second floor framing officially wrapped. Ready for electrical rough-in.",        visibility: "everyone", createdBy: "builder-1",    createdByName: "Marcus Rivera", createdByRole: "builder"    },
    { id: "ce-2", projectId: "proj-1", title: "Electrical Rough-In Inspection", type: "inspection",    date: "2026-04-11", time: "09:00", description: "City inspector on site for electrical rough-in sign-off.",                     visibility: "everyone", createdBy: "builder-1",    createdByName: "Marcus Rivera", createdByRole: "builder"    },
    { id: "ce-3", projectId: "proj-1", title: "Window & Door Delivery",         type: "delivery",      date: "2026-04-15", time: "13:00", description: "Anderson windows and exterior doors arriving from warehouse.",                 visibility: "everyone", createdBy: "contractor-1", createdByName: "Sarah Chen",    createdByRole: "contractor" },
    { id: "ce-4", projectId: "proj-1", title: "Client Site Walk",               type: "site_visit",    date: "2026-04-19", time: "10:00", description: "Walk-through with James to review framing layout and window placements.",     visibility: "everyone", createdBy: "builder-1",    createdByName: "Marcus Rivera", createdByRole: "builder"    },
    { id: "ce-5", projectId: "proj-1", title: "Review Kitchen Cabinet Plans",   type: "personal_note", date: "2026-04-23",              description: "Need to go over the cabinet layout before final order is placed.",             visibility: "everyone", createdBy: "client-1",     createdByName: "James Thompson", createdByRole: "client"    },
    { id: "ce-6", projectId: "proj-1", title: "Roof Sheathing Complete",        type: "milestone",     date: "2026-04-28",              description: "All roof sheathing installed and weatherproof. Ready for roofing crew.",        visibility: "everyone", createdBy: "builder-1",    createdByName: "Marcus Rivera", createdByRole: "builder"    },
  ]);
  console.log("Inserted 6 calendar events");

  // ── Schedule Items ─────────────────────────────────────────────────────────
  await db.insert(schema.scheduleItemsTable).values([
    { id: "sched-1",  projectId: "proj-1", title: "Foundation & Slab",              description: "Excavation, forms, pour, and cure", startDate: "2026-01-15", endDate: "2026-02-10", status: "completed"   },
    { id: "sched-2",  projectId: "proj-1", title: "First Floor Framing",                                                              startDate: "2026-02-12", endDate: "2026-03-15", status: "completed"   },
    { id: "sched-3",  projectId: "proj-1", title: "Second Floor Framing",                                                             startDate: "2026-03-16", endDate: "2026-04-25", status: "in_progress" },
    { id: "sched-4",  projectId: "proj-1", title: "Rough Plumbing",                                                                   startDate: "2026-04-10", endDate: "2026-04-30", status: "in_progress" },
    { id: "sched-5",  projectId: "proj-1", title: "Roofing Installation",                                                             startDate: "2026-04-28", endDate: "2026-05-20", status: "upcoming"    },
    { id: "sched-6",  projectId: "proj-1", title: "Electrical Rough-In",                                                              startDate: "2026-05-01", endDate: "2026-05-25", status: "upcoming"    },
    { id: "sched-7",  projectId: "proj-1", title: "Insulation & Drywall",                                                             startDate: "2026-05-26", endDate: "2026-06-30", status: "upcoming"    },
    { id: "sched-8",  projectId: "proj-1", title: "Interior Finishes",                                                                startDate: "2026-07-01", endDate: "2026-08-15", status: "upcoming"    },
    { id: "sched-9",  projectId: "proj-1", title: "Final Inspections & CO",                                                           startDate: "2026-08-16", endDate: "2026-08-30", status: "upcoming"    },
    { id: "sched-10", projectId: "proj-2", title: "Demolition",                                                                       startDate: "2025-11-01", endDate: "2025-11-20", status: "completed"   },
    { id: "sched-11", projectId: "proj-2", title: "HVAC Installation",                                                                startDate: "2025-11-21", endDate: "2026-01-15", status: "completed"   },
    { id: "sched-12", projectId: "proj-2", title: "Electrical Work",                                                                  startDate: "2026-01-16", endDate: "2026-02-28", status: "completed"   },
    { id: "sched-13", projectId: "proj-2", title: "Flooring Installation",                                                            startDate: "2026-03-01", endDate: "2026-03-31", status: "completed"   },
    { id: "sched-14", projectId: "proj-2", title: "Interior Fit-Out & Partitions",                                                    startDate: "2026-04-01", endDate: "2026-04-25", status: "in_progress" },
    { id: "sched-15", projectId: "proj-2", title: "Final Finishes & Punch List",                                                      startDate: "2026-04-26", endDate: "2026-04-30", status: "upcoming"    },
  ]);
  console.log("Inserted 15 schedule items");

  // ── Drawings ───────────────────────────────────────────────────────────────
  await db.insert(schema.drawingsTable).values([
    { id: "drw-1", projectId: "proj-1", name: "Floor Plan – Main Level",          category: "architectural", fileType: "pdf", version: 1,                                                             uploadedById: "builder-1",    uploadedByName: "Marcus Rivera", uploadedByRole: "builder",    uploadedAt: new Date("2026-01-20T10:00:00Z") },
    { id: "drw-2", projectId: "proj-1", name: "Floor Plan – Main Level",          category: "architectural", fileType: "pdf", version: 2, versionNote: "Updated kitchen layout per client request",  baseDrawingId: "drw-1", uploadedById: "builder-1",    uploadedByName: "Marcus Rivera", uploadedByRole: "builder",    uploadedAt: new Date("2026-02-15T14:30:00Z") },
    { id: "drw-3", projectId: "proj-1", name: "Structural – Foundation Detail",   category: "structural",    fileType: "pdf", version: 1,                                                             uploadedById: "contractor-1", uploadedByName: "Sarah Chen",    uploadedByRole: "contractor", uploadedAt: new Date("2026-01-22T09:00:00Z") },
    { id: "drw-4", projectId: "proj-1", name: "Electrical – Second Floor Layout", category: "electrical",    fileType: "dwg", version: 1,                                                             uploadedById: "builder-1",    uploadedByName: "Marcus Rivera", uploadedByRole: "builder",    uploadedAt: new Date("2026-03-05T11:00:00Z") },
    { id: "drw-5", projectId: "proj-1", name: "Electrical – Second Floor Layout", category: "electrical",    fileType: "dwg", version: 2, versionNote: "Updated kitchen electrical layout",          baseDrawingId: "drw-4", uploadedById: "builder-1",    uploadedByName: "Marcus Rivera", uploadedByRole: "builder",    uploadedAt: new Date("2026-04-01T08:45:00Z") },
    { id: "drw-6", projectId: "proj-1", name: "Plumbing – Rough-In Plan",         category: "plumbing",      fileType: "pdf", version: 1,                                                             uploadedById: "contractor-1", uploadedByName: "Sarah Chen",    uploadedByRole: "contractor", uploadedAt: new Date("2026-02-10T13:00:00Z") },
    { id: "drw-7", projectId: "proj-1", name: "HVAC – Duct Layout",               category: "hvac",          fileType: "pdf", version: 1,                                                             uploadedById: "contractor-1", uploadedByName: "Sarah Chen",    uploadedByRole: "contractor", uploadedAt: new Date("2026-02-20T10:00:00Z") },
  ]);
  console.log("Inserted 7 drawings");

  // ── Project Audit Log ──────────────────────────────────────────────────────
  await db.insert(schema.projectAuditLogTable).values([
    { id: "pa-1", projectId: "proj-1", event: "Project created",                        actor: "Marcus Rivera", timestamp: new Date("2026-01-15T08:00:00Z") },
    { id: "pa-2", projectId: "proj-1", event: "Contractor Sarah Chen added to project", actor: "Marcus Rivera", timestamp: new Date("2026-01-15T08:05:00Z") },
  ]);
  console.log("Inserted 2 project audit log entries");

  await pool.end();
  console.log("\nSeed complete ✓");
}

main().catch((err: unknown) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
