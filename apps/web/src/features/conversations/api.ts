import z from "zod"

import { apiUrl, parseJson } from "@/utils/api"
import { toFormData } from "@/utils/form-data"
import {
  conversationResponseSchema,
  conversationsResponseSchema,
  messageSchema,
  messagesResponseSchema,
  startOrGetConvoResponseSchema,
  type ConversationParams,
  type CursorQueryInput,
  type SendMessageBody,
  type StartOrGetConvoBody,
} from "@workspace/shared"
import { getToken } from "../auth/utils"

export const getConversations = async () => {
  const res = await fetch(apiUrl("/conversations"), {
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  })
  return parseJson(res, z.array(conversationsResponseSchema))
}

export const startOrGetConvo = async (body: StartOrGetConvoBody) => {
  const res = await fetch(apiUrl("/conversations"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(body),
  })
  return parseJson(res, startOrGetConvoResponseSchema)
}

export const getConversation = async (conversationId: string) => {
  const res = await fetch(apiUrl(`/conversations/${conversationId}`), {
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  })
  return parseJson(res, conversationResponseSchema)
}

export const getConversationMessages = async ({
  conversationId,
  ...query
}: ConversationParams & CursorQueryInput) => {
  const res = await fetch(
    apiUrl(`/conversations/${conversationId}/messages`, query),
    {
      headers: {
        Authorization: `Bearer ${getToken()}`,
      },
    }
  )
  return parseJson(res, messagesResponseSchema)
}

export type SendMessageParams = ConversationParams & SendMessageBody
export const sendMessage = async ({
  conversationId,
  ...body
}: SendMessageParams) => {
  const formData = toFormData(body)
  console.log(formData, formData.getAll("attachments"))

  const res = await fetch(apiUrl(`/conversations/${conversationId}/messages`), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
    body: formData,
  })

  return parseJson(res, messageSchema)
}
