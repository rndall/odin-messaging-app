import { useQueryClient } from "@tanstack/react-query"
import type { SendMessageBody } from "@workspace/shared"
import type { SendMessageParams } from "../api"
import { useSendMessageMutation } from "./use-send-message-mutation"

export function useRetrySendMessage() {
  const queryClient = useQueryClient()
  const mutationCache = queryClient.getMutationCache()
  const { mutate: retrySendMessage } = useSendMessageMutation()

  const handleRetry = (msg: SendMessageParams) => {
    const previousAttempts = mutationCache
      .findAll({ mutationKey: ["sendMessage"] })
      .filter(
        (mutation) =>
          (mutation.state.variables as SendMessageBody | undefined)?.id ===
            msg.id && mutation.state.status === "error"
      )

    for (const mutation of previousAttempts) {
      mutationCache.remove(mutation)
    }

    retrySendMessage(msg)
  }

  return { handleRetry }
}
