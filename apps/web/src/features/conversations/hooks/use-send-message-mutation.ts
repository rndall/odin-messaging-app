import { useMutation, useQueryClient } from "@tanstack/react-query"

import { sendMessage } from "../api"
import { conversationQueries } from "../queries"

export function useSendMessageMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: sendMessage,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: conversationQueries.list().queryKey,
      })
    },
    mutationKey: ["sendMessage"],
  })
}
