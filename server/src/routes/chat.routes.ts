import { Router } from "express";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { sendMessage } from "../controllers/chat.controller.js";

const router = Router();

router.post("/", authenticateToken, sendMessage);

export default router;
