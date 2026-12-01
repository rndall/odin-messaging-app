import type { AuthUserReturn } from "./auth.ts"
import type {
  ConversationParams,
  Messages,
  SendMessageBody,
} from "./conversations.ts"

export interface ServerToClientEvents {
  newMessage: (message: Messages) => void
}

export interface ClientToServerEvents {
  sendMessage: (
    body: SendMessageBody,
    callback: (
      response:
        { error: true; message: string } | { error: false; data: Messages }
    ) => void
  ) => void
  joinConversation: (
    conversationId: ConversationParams["conversationId"]
  ) => void
  leaveConversation: (
    conversationId: ConversationParams["conversationId"]
  ) => void
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface InterServerEvents {}

export interface SocketData {
  user: AuthUserReturn
}
