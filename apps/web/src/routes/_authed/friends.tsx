import { UsersIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { createFileRoute } from "@tanstack/react-router"

import FriendList from "@/features/friends/components/friend-list"
import { friendQueries } from "@/features/friends/queries"

export const Route = createFileRoute("/_authed/friends")({
  context: () => ({
    friendsQueryOptions: friendQueries.list(),
  }),
  loader: ({ context }) => {
    context.queryClient.query({
      ...context.friendsQueryOptions,
      staleTime: "static",
    })
  },
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <div className="p-4">
      <header className="flex items-center gap-3">
        <HugeiconsIcon icon={UsersIcon} strokeWidth={2} />
        <h1 className="text-lg font-semibold">Friends</h1>
      </header>

      <div className="mx-auto max-w-310 pt-3">
        <FriendList />
      </div>
    </div>
  )
}
