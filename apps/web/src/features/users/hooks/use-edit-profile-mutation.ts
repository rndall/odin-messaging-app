import { useMutation, useQueryClient } from "@tanstack/react-query"

import { editProfile } from "../api"
import { userQueries } from "../queries"

export function useEditProfileMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: editProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userQueries.me().queryKey })
    },
  })
}
