import { createFileRoute } from "@tanstack/react-router"

import ConversationHeader from "@/features/conversations/components/conversation-header"
import ConversationInput from "@/features/conversations/components/conversation-input"
import ConversationMessages from "@/features/conversations/components/conversation-messages"
import { useJoinConversation } from "@/features/conversations/hooks/use-join-conversation"
import { useOnNewMessage } from "@/features/conversations/hooks/use-on-new-message"
import { conversationQueries } from "@/features/conversations/queries"
import { ApiError } from "@/utils/api"

export const Route = createFileRoute("/_authed/$conversationId")({
  context: ({ params }) => ({
    conversationQueryOptions: conversationQueries.detail(params.conversationId),
    messagesQueryOptions: conversationQueries.messages(params.conversationId),
  }),
  loader: async ({ context }) => {
    try {
      await context.queryClient.query({
        ...context.conversationQueryOptions,
        staleTime: "static",
      })

      context.queryClient.infiniteQuery({
        ...context.messagesQueryOptions,
        staleTime: "static",
      })
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        throw Route.redirect({ to: "/" })
      }

      throw err
    }
  },
  component: RouteComponent,
})

function RouteComponent() {
  const { conversationId } = Route.useParams()

  useJoinConversation(conversationId)
  useOnNewMessage(conversationId)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <ConversationHeader />
      <ConversationMessages />
      <ConversationInput key={conversationId} />
    </div>
  )
}
