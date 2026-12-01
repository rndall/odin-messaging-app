import { socket } from "@/lib/socket"
import { useEffect } from "react"

export function useJoinConversation(conversationId: string) {
  useEffect(() => {
    const join = () => {
      socket.emit("joinConversation", conversationId)
    }

    socket.on("connect", join)
    if (socket.connected) {
      join()
    }

    return () => {
      socket.off("connect", join)
      if (socket.connected) {
        socket.emit("leaveConversation", conversationId)
      }
    }
  }, [conversationId])
}
