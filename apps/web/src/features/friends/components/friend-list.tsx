import { useSuspenseQuery } from "@tanstack/react-query"
import { getRouteApi } from "@tanstack/react-router"

import { ItemGroup } from "@workspace/ui/components/item"
import FriendListItem from "./friend-list-item"

const route = getRouteApi("/_authed/friends")

export default function FriendList() {
  const context = route.useRouteContext()
  const { data } = useSuspenseQuery(context.friendsQueryOptions)

  return (
    <div className="flex flex-col gap-1">
      <h2 className="uppercase">Friends {data.length}</h2>
      <ItemGroup>
        {data.map((friend) => (
          <FriendListItem key={friend.id} {...friend} />
        ))}
      </ItemGroup>
    </div>
  )
}
