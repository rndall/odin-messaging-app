import type { User } from "./auth.ts"
import type { ConversationParams, Message } from "./conversations.ts"

export interface ServerToClientEvents {
  newMessage: (message: Message) => void
}

export interface ClientToServerEvents {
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
  user: User
}
