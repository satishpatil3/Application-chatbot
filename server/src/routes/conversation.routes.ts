import { Router } from "express";
import { authenticateToken } from "../middleware/auth.middleware.js";
import {
  deleteConversation,
  getConversationMessages,
  getConversations,
} from "../controllers/chat.controller.js";

const router = Router();

router.get("/", authenticateToken, getConversations);
router.get("/:id/messages", authenticateToken, getConversationMessages);
router.delete("/:id", authenticateToken, deleteConversation);

export default router;
