import type { SendMessageBody } from "@workspace/shared"

export type ConversationDraft = Pick<SendMessageBody, "content" | "attachments">

const drafts = new Map<string, ConversationDraft>()

export const getConversationDraft = (conversationId: string) =>
  drafts.get(conversationId)

export const setConversationDraft = (
  conversationId: string,
  draft: ConversationDraft
) => {
  if (!draft.content?.trim() && draft.attachments.length === 0) {
    drafts.delete(conversationId)
    return
  }

  drafts.set(conversationId, draft)
}

export const clearConversationDraft = (conversationId: string) => {
  drafts.delete(conversationId)
}

export const clearConversationDrafts = () => {
  drafts.clear()
}
