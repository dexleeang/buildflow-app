import { Router, type IRouter } from "express";
import { authMiddleware } from "../middlewares/auth.js";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import projectsRouter from "./projects.js";
import messagesRouter from "./messages.js";
import updatesRouter from "./updates.js";
import approvalsRouter from "./approvals.js";
import invoicesRouter from "./invoices.js";
import quotesRouter from "./quotes.js";
import proposalsRouter from "./proposals.js";
import scheduleRouter from "./schedule.js";
import calendarRouter from "./calendar.js";
import drawingsRouter from "./drawings.js";
import changeOrdersRouter from "./change-orders.js";
import auditRouter from "./audit.js";
import voiceRouter from "./voice.js";
import invitesRouter from "./invites.js";
import paymentsRouter from "./payments.js";
import rfpRouter from "./rfp.js";
import uploadsRouter from "./uploads.js";
import contractorsRouter from "./contractors.js";
import subscriptionsRouter from "./subscriptions.js";
import timeclockRouter from "./timeclock.js";
import selectionsRouter from "./selections.js";
import todosRouter from "./todos.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);

router.use(authMiddleware);

router.use(projectsRouter);
router.use(messagesRouter);
router.use(updatesRouter);
router.use(approvalsRouter);
router.use(invoicesRouter);
router.use(quotesRouter);
router.use(proposalsRouter);
router.use(scheduleRouter);
router.use(calendarRouter);
router.use(drawingsRouter);
router.use(changeOrdersRouter);
router.use(auditRouter);
router.use(voiceRouter);
router.use(invitesRouter);
router.use(paymentsRouter);
router.use(rfpRouter);
router.use(uploadsRouter);
router.use(contractorsRouter);
router.use(subscriptionsRouter);
router.use(timeclockRouter);
router.use(selectionsRouter);
router.use(todosRouter);

export default router;
