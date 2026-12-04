import { queryOptions } from "@tanstack/react-query"

import type { UsersQueryInput } from "@workspace/shared"
import { getMe, getUsers } from "./api"

export const userQueries = {
  all: () => ["users"],
  me: () =>
    queryOptions({
      queryKey: [...userQueries.all(), "me"],
      queryFn: getMe,
      staleTime: Infinity,
    }),
  lists: () => [...userQueries.all(), "list"],
  list: (query: UsersQueryInput) =>
    queryOptions({
      queryKey: [...userQueries.lists(), query],
      queryFn: () => getUsers(query),
    }),
}
