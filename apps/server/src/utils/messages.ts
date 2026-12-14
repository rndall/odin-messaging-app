import type { Message } from "@workspace/shared"
import { BUCKETS } from "../constants/supabase.ts"
import { supabase } from "../lib/supabase.ts"

interface MessageRow {
  id: string
  content: string | null
  attachments: {
    id: string
    path: string
    mimeType: string
    size: number
    width: number | null
    height: number | null
  }[]
  createdAt: Date
  editedAt: Date | null
  sender: {
    id: number
    username: string
    profileInfo: {
      displayName: string | null
      avatarUrl: string | null
    }
  }
}

export const toMessage = async (message: MessageRow): Promise<Message> => {
  const signedUrls = new Map<string, string>()

  if (message.attachments.length > 0) {
    const { data, error } = await supabase.storage
      .from(BUCKETS.chatMedia)
      .createSignedUrls(
        message.attachments.map((attachment) => attachment.path),
        60 * 60 // 1 hour
      )

    if (error) {
      console.error(
        `Failed to create signed URLs for message ${message.id}:`,
        error.message
      )
    }

    for (const item of data ?? []) {
      if (item.path && item.signedUrl) {
        signedUrls.set(item.path, item.signedUrl)
      } else {
        console.error(
          `Failed to create signed URL for ${item.path ?? "unknown path"}:`,
          item.error ?? error?.message ?? "Unknown error"
        )
      }
    }
  }

  return {
    id: message.id,
    content: message.content,
    createdAt: message.createdAt.toISOString(),
    editedAt: message.editedAt?.toISOString() ?? null,
    sender: {
      id: message.sender.id,
      username: message.sender.username,
      profileInfo: {
        displayName: message.sender.profileInfo.displayName,
        avatarUrl: message.sender.profileInfo.avatarUrl,
      },
    },
    attachments: message.attachments.flatMap((attachment) => {
      const url = signedUrls.get(attachment.path)

      if (!url) {
        console.error(`Skipping attachment ${attachment.id}: no signed URL`)
        return []
      }

      return [
        {
          id: attachment.id,
          url,
          mimeType: attachment.mimeType,
          size: attachment.size,
          width: attachment.width,
          height: attachment.height,
        },
      ]
    }),
  }
}
