import { and, db, eq, friendshipStatusEnum, friendships } from "@workspace/db"

const userSummaryWith = {
  columns: { id: true, username: true },
  with: {
    profileInfo: {
      columns: {
        displayName: true,
        avatarUrl: true,
      },
    },
  },
} as const

export const getOtherUser = (
  friendship: Awaited<ReturnType<typeof findFriendships>>[number],
  userId: number
) => (friendship.userAId === userId ? friendship.userB : friendship.userA)

export const findUserSummary = (userId: number) =>
  db.query.users.findFirst({
    where: { id: userId },
    ...userSummaryWith,
  })

type FriendshipStatus = (typeof friendshipStatusEnum.enumValues)[number]
export const findFriendships = ({
  userId,
  status,
  direction,
}: {
  userId: number
  status: FriendshipStatus
  direction?: "incoming" | "outgoing"
}) =>
  db.query.friendships.findMany({
    where: {
      OR: [{ userAId: userId }, { userBId: userId }],
      status,
      ...(direction && {
        requestedById: direction === "outgoing" ? userId : { ne: userId },
      }),
    },
    with: {
      userA: userSummaryWith,
      userB: userSummaryWith,
    },
  })

export const acceptFriendship = async (userAId: number, userBId: number) => {
  const [accepted] = await db
    .update(friendships)
    .set({ status: "accepted", respondedAt: new Date() })
    .where(
      and(
        eq(friendships.userAId, userAId),
        eq(friendships.userBId, userBId),
        eq(friendships.status, "pending")
      )
    )
    .returning({ userAId: friendships.userAId })

  return Boolean(accepted)
}
