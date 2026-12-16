import { useMutation, useQueryClient } from "@tanstack/react-query"

import { unfriend } from "../api"
import { friendQueries } from "../queries"

export function useUnfriendMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: unfriend,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: friendQueries.list().queryKey })
    },
  })
}
