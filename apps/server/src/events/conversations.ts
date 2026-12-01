import { db } from "@workspace/db"
import type { Socket } from "../lib/socket.ts"

export const registerConversationHandlers = (socket: Socket) => {
  socket.on("joinConversation", async (conversationId) => {
    const conversation = await db.query.conversations.findFirst({
      where: {
        id: conversationId,
        users: { id: socket.data.user.id },
      },
    })

    if (!conversation) return

    await socket.join(conversationId)
  })

  socket.on("leaveConversation", async (conversationId) => {
    await socket.leave(conversationId)
  })
}
