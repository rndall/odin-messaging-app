import { useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"

import { socket } from "@/lib/socket"
import type { ServerToClientEvents } from "@workspace/shared"
import { addMessageToConversationCache } from "../cache"
import { conversationQueries } from "../queries"

export function useOnNewMessage(conversationId: string) {
  const queryClient = useQueryClient()

  useEffect(() => {
    const onNewMessage: ServerToClientEvents["newMessage"] = (payload) => {
      if (payload.conversationId !== conversationId) return

      addMessageToConversationCache(
        queryClient,
        conversationId,
        payload.message
      )

      queryClient.invalidateQueries({
        queryKey: conversationQueries.list().queryKey,
      })
    }

    socket.on("newMessage", onNewMessage)

    return () => {
      socket.off("newMessage", onNewMessage)
    }
  }, [conversationId, queryClient])
}
