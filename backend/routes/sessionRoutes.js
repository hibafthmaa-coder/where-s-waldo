import { Router } from "express";
import {
  startSession,
  checkCharacter,
  completeSession,
} from "../controllers/sessionController.js";

const router = Router();

router.post("/start", startSession);
router.post("/check", checkCharacter);
router.post("/complete", completeSession);

export default router;