import { Router, type IRouter } from "express";
import healthRouter from "./health";
import aiRouter from "./ai";
import chatRouter from "./chat";
import { requireFirebaseAuth, rateLimit } from "../lib/firebaseAuth";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/ai", requireFirebaseAuth, rateLimit, aiRouter);
router.use("/ai", requireFirebaseAuth, rateLimit, chatRouter);

export default router;
