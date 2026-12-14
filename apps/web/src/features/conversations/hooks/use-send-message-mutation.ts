import { useMutation, useQueryClient } from "@tanstack/react-query"

import { sendMessage } from "../api"
import { addMessageToConversationCache } from "../cache"
import { conversationQueries } from "../queries"

export function useSendMessageMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: sendMessage,
    onSuccess: (message, variables) => {
      addMessageToConversationCache(
        queryClient,
        variables.conversationId,
        message
      )

      queryClient.invalidateQueries({
        queryKey: conversationQueries.list().queryKey,
      })
    },
    mutationKey: ["sendMessage"],
  })
}
