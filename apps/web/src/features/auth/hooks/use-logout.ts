import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "@tanstack/react-router"

import { clearConversationDrafts } from "@/features/conversations/drafts"
import { socket } from "@/lib/socket"
import { removeToken } from "../utils"

export function useLogout() {
  const router = useRouter()
  const queryClient = useQueryClient()

  return () => {
    socket.disconnect()
    removeToken()
    clearConversationDrafts()
    queryClient.clear()
    router.invalidate()
  }
}
