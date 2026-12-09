import { useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"

import { socket } from "@/lib/socket"
import type { ServerToClientEvents } from "@workspace/shared"
import { conversationQueries } from "../queries"

export function useOnNewMessage(conversationId: string) {
  const queryClient = useQueryClient()

  useEffect(() => {
    const onNewMessage: ServerToClientEvents["newMessage"] = (message) => {
      queryClient.setQueryData(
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
