import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "@tanstack/react-router"

import { socket } from "@/lib/socket"
import { removeToken } from "../utils"

export function useLogout() {
  const router = useRouter()
  const queryClient = useQueryClient()

  return () => {
    socket.disconnect()
    removeToken()
    queryClient.clear()
    router.invalidate()
  }
}
