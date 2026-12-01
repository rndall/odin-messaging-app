import type { Messages } from "@workspace/shared"

interface MessageRow {
  id: string
  content: string
  createdAt: Date
  editedAt: Date | null
  sender: {
    id: number
    username: string
    profileInfo: {
      displayName: string | null
      avatarUrl: string | null
    } | null
  }
}

export const toMessage = (message: MessageRow): Messages => ({
  id: message.id,
  content: message.content,
  createdAt: message.createdAt.toISOString(),
  editedAt: message.editedAt?.toISOString() ?? null,
  sender: {
    id: message.sender.id,
    username: message.sender.username,
    profileInfo: message.sender.profileInfo
      ? {
          displayName: message.sender.profileInfo.displayName,
          avatarUrl: message.sender.profileInfo.avatarUrl,
        }
      : null,
  },
})
