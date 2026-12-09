import { Router } from "express"

import {
  getConversation,
  getConversationMessages,
  getConversations,
  sendMessage,
  startOrGetConvo,
} from "../controllers/conversations.ts"
import { messageAttachmentsUploadMiddleware } from "../middlewares/upload.ts"

export const conversationsRouter: Router = Router()

conversationsRouter.get("/", getConversations)
conversationsRouter.post("/", startOrGetConvo)
conversationsRouter.get("/:conversationId", getConversation)
conversationsRouter.get("/:conversationId/messages", getConversationMessages)
conversationsRouter.post(
  "/:conversationId/messages",
  messageAttachmentsUploadMiddleware,
  sendMessage
)
