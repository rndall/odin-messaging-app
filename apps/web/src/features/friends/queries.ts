import { queryOptions } from "@tanstack/react-query"

import { getFriends } from "./api"

export const friendQueries = {
  all: () => ["friends"],
  lists: () => [...friendQueries.all(), "list"],
  list: () =>
    queryOptions({
      queryKey: [...friendQueries.lists()],
      queryFn: getFriends,
    }),
}
