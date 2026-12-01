import { db, messages } from "@workspace/db"
import { sendMessageBodySchema } from "@workspace/shared"
import type { Socket, SocketServer } from "../lib/socket.ts"
import { toMessage } from "../utils/messages.ts"

export function registerMessageHandlers(io: SocketServer, socket: Socket) {
  socket.on("sendMessage", async (body, callback) => {
    const parsed = sendMessageBodySchema.safeParse(body)

    if (!parsed.success) {
      callback({ error: true, message: "Invalid message body" })
      return
    }

    const { id, content, conversationId } = parsed.data

    const conversation = await db.query.conversations.findFirst({
      columns: { id: true },
      where: {
        id: conversationId,
        users: { id: socket.data.user.id },
      },
    })

    if (!conversation) {
      callback({ error: true, message: "Conversation not found" })
      return
    }

    const [inserted] = await db
      .insert(messages)
      .values({
        id,
        content,
        conversationId,
        senderId: socket.data.user.id,
      })
      .returning({ id: messages.id })

    if (!inserted) {
      callback({ error: true, message: "Failed to send message" })
      return
    }

    const message = await db.query.messages.findFirst({
      where: { id: inserted.id },
      with: {
        sender: {
          columns: { id: true, username: true },
          with: {
            profileInfo: {
              columns: { displayName: true, avatarUrl: true },
            },
          },
        },
      },
    })

    if (!message) {
      callback({ error: true, message: "Failed to retrieve message" })
      return
    }

    const messageData = toMessage(message)

    io.to(conversationId).emit("newMessage", messageData)

    callback({ error: false, data: messageData })
  })
}
