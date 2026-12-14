import type { InfiniteData, QueryClient } from "@tanstack/react-query"

import type { Message, MessagesResponse } from "@workspace/shared"
import { conversationQueries } from "./queries"

export function addMessageToConversationCache(
  queryClient: QueryClient,
  conversationId: string,
  message: Message
) {
  queryClient.setQueryData<InfiniteData<MessagesResponse>>(
    conversationQueries.messages(conversationId).queryKey,
    (old) =>
      old && {
        ...old,
        pages: old.pages.map((page, index) =>
          index === 0
            ? {
                ...page,
                data: page.data.some((m) => m.id === message.id)
                  ? page.data
                  : [message, ...page.data],
              }
            : page
        ),
      }
  )
}
