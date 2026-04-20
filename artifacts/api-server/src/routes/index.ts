import { Router, type IRouter } from "express";
import healthRouter from "./health";
import proposalsRouter from "./proposals";
import voiceRouter from "./voice";

const router: IRouter = Router();

router.use(healthRouter);
router.use(proposalsRouter);
router.use(voiceRouter);

export default router;
