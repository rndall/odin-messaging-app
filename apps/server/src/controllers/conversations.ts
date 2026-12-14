import type { Response } from "express"
import createHttpError from "http-errors"
import sharp from "sharp"

import { db, messageAttachments, messages } from "@workspace/db"
import {
  conversationParamsSchema,
  createCursorQuerySchema,
  messageCursorSchema,
  sendMessageBodySchema,
  startOrGetConvoBodySchema,
  type ConversationResponse,
  type ConversationsResponse,
  type Message,
  type MessagesResponse,
  type StartOrGetConvoResponse,
} from "@workspace/shared"
import { randomUUID } from "node:crypto"
import { extname } from "node:path"
import { getIO } from "../lib/socket.ts"
import {
  findConversationById,
  findConversations,
  getDisplay,
  getOrCreateConversation,
} from "../utils/conversations.ts"
import { decodeCursor, encodeCursor } from "../utils/cursor.ts"
import { makeValidatedEndpoint } from "../utils/endpoint.ts"
import { toMessage } from "../utils/messages.ts"
import { uploadFile } from "../utils/supabase.ts"

export const getConversations = makeValidatedEndpoint(
  {},
  async (req, res: Response<ConversationsResponse[]>) => {
    res.json(await findConversations(req.user!.id))
  }
)

export const startOrGetConvo = makeValidatedEndpoint(
  { body: startOrGetConvoBodySchema },
  async (req, res: Response<StartOrGetConvoResponse>, { body }) => {
    const user = req.user!
    const { toUserId } = body

    const recipient = await db.query.users.findFirst({
      where: {
        id: toUserId,
      },
      columns: {
        id: true,
      },
    })

    if (!recipient) {
      throw createHttpError(404, "User not found")
    }

    if (recipient.id === user.id) {
      throw createHttpError(400, "Cannot start a conversation with yourself")
    }

    const result = await getOrCreateConversation({
      userId: user.id,
      recipientId: recipient.id,
    })

    res.status(result.isNew ? 201 : 200).json(result.conversation)
  }
)

export const getConversation = makeValidatedEndpoint(
  {
    params: conversationParamsSchema,
  },
  async (req, res: Response<ConversationResponse>, { params }) => {
    const conversation = await findConversationById({
      conversationId: params.conversationId,
      userId: req.user!.id,
    })

    if (!conversation) {
      throw createHttpError(404, "Conversation not found")
    }

    res.json({
      id: conversation.id,
      type: conversation.type,
      display: getDisplay(conversation),
    })
  }
)

export const getConversationMessages = makeValidatedEndpoint(
  {
    params: conversationParamsSchema,
    query: createCursorQuerySchema(50),
  },
  async (req, res: Response<MessagesResponse>, { params, query }) => {
    const conversation = await db.query.conversations.findFirst({
      columns: { id: true },
      where: {
        id: params.conversationId,
        users: { id: req.user!.id },
      },
    })

    if (!conversation) {
      throw createHttpError(404, "Conversation not found")
    }

    const { cursor, limit } = query
    let cursorValue

    if (cursor) {
      cursorValue = decodeCursor(cursor, messageCursorSchema)
    }

    const messages = await db.query.messages.findMany({
      columns: {
        id: true,
        content: true,
        createdAt: true,
        editedAt: true,
      },
      where: {
        conversationId: params.conversationId,
        conversation: { users: { id: req.user!.id } },
        ...(cursorValue && {
          OR: [
            { createdAt: { lt: cursorValue.createdAt } },
            {
              createdAt: { eq: cursorValue.createdAt },
              id: { lt: cursorValue.id },
            },
          ],
        }),
      },
      with: {
        attachments: {
          columns: {
            id: true,
            path: true,
            mimeType: true,
            size: true,
            width: true,
            height: true,
          },
        },
        sender: {
          columns: {
            id: true,
            username: true,
          },
          with: {
            profileInfo: {
              columns: {
                displayName: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
      limit: limit + 1,
      orderBy: { createdAt: "desc", id: "desc" },
    })

    const hasMore = messages.length > limit
    const page = messages.slice(0, limit)
    const nextCursor = hasMore ? encodeCursor(page.at(-1)) : null

    res.json({
      data: await Promise.all(page.map(toMessage)),
      pagination: { hasMore, nextCursor },
    })
  }
)

export const sendMessage = makeValidatedEndpoint(
  {
    params: conversationParamsSchema,
    body: sendMessageBodySchema.omit({ attachments: true }),
  },
  async (req, res: Response<Message>, { body, params }) => {
    const { id, content } = body
    const conversationId = params.conversationId
    const userId = req.user!.id

    const files = (req.files as Express.Multer.File[] | undefined) ?? []

    if (!content && files.length === 0) {
      throw createHttpError(422, "Content or attachment is required")
    }

    const conversation = await db.query.conversations.findFirst({
      columns: { id: true },
      where: {
        id: conversationId,
        users: { id: userId },
      },
    })

    if (!conversation) {
      throw createHttpError(404, "Conversation not found")
    }

    const filesWithDimensions = await Promise.all(
      files.map(async (file) => {
        const { autoOrient } = await sharp(file.buffer).metadata()
        const { width, height } = autoOrient
        const path = `${params.conversationId}/${randomUUID()}${extname(file.originalname)}`
        return {
          size: file.size,
          mimeType: file.mimetype,
          width,
          height,
          path,
          file: file.buffer,
        }
      })
    )

    const { inserted } = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(messages)
        .values({
          id,
          content,
          conversationId,
          senderId: userId,
        })
        .returning({ id: messages.id })

      if (!inserted) {
        throw createHttpError(500, "Failed to send message")
      }

      for (const file of filesWithDimensions) {
        await uploadFile({
          bucket: "chatMedia",
          path: file.path,
          file: file.file,
          options: { contentType: file.mimeType },
        })

        await tx.insert(messageAttachments).values({
          messageId: inserted.id,
          ...file,
        })
      }

      return { inserted }
    })

    const message = await db.query.messages.findFirst({
      where: { id: inserted.id },
      with: {
        attachments: {
          columns: {
            id: true,
            path: true,
            mimeType: true,
            size: true,
            width: true,
            height: true,
          },
        },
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
      throw createHttpError(500, "Failed to retrieve message")
    }

    const messageData = await toMessage(message)

    res.on("finish", () => {
      getIO()
        .to(conversationId)
        .emit("newMessage", { conversationId, message: messageData })
    })
    res.status(201).json(messageData)
  }
)
