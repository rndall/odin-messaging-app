import createHttpError from "http-errors"

import { and, db, eq, friendships } from "@workspace/db"
import {
  friendRequestsQuerySchema,
  userIdSchema,
  type AcceptFriendRequestResponse,
  type FriendRequestsResponse,
  type FriendsResponse,
  type RequestFriendshipResponse,
} from "@workspace/shared"
import type { Response } from "express"
import { findDirectConversationIds } from "../utils/conversations.ts"
import { makeValidatedEndpoint } from "../utils/endpoint.ts"
import {
  acceptFriendship,
  findFriendships,
  findUserSummary,
  getOtherUser,
} from "../utils/friends.ts"

export const getFriends = makeValidatedEndpoint(
  {},
  async (req, res: Response<FriendsResponse[]>) => {
    const userId = req.user!.id

    const friendships = await findFriendships({ userId, status: "accepted" })

    const friends = friendships.map((friendship) =>
      getOtherUser(friendship, userId)
    )

    const conversationIds = await findDirectConversationIds({
      userId,
      otherUserIds: friends.map((friend) => friend.id),
    })

    res.json(
      friends.map((friend) => ({
        ...friend,
        conversationId: conversationIds.get(friend.id) ?? null,
      }))
    )
  }
)

export const getFriendRequests = makeValidatedEndpoint(
  {
    query: friendRequestsQuerySchema,
  },
  async (req, res: Response<FriendRequestsResponse[]>, { query }) => {
    const userId = req.user!.id
    const direction = query.direction

    const friendships = await findFriendships({
      userId,
      status: "pending",
      ...(direction && { direction }),
    })

    const requests: FriendRequestsResponse[] = friendships.map(
      (friendship) => ({
        ...getOtherUser(friendship, userId),
        direction:
          friendship.requestedById === userId ? "outgoing" : "incoming",
        createdAt: friendship.createdAt.toISOString(),
      })
    )

    res.json(requests)
  }
)

export const requestFriendship = makeValidatedEndpoint(
  { body: userIdSchema },
  async (req, res: Response<RequestFriendshipResponse>, { body }) => {
    const userId = req.user!.id
    const { userId: targetUserId } = body

    if (userId === targetUserId) {
      throw createHttpError(400, "Cannot send friend request to yourself")
    }

    const target = await db.query.users.findFirst({
      where: { id: targetUserId },
      columns: { id: true },
    })

    if (!target) {
      throw createHttpError(404, "User not found")
    }

    const userAId = Math.min(userId, targetUserId)
    const userBId = Math.max(userId, targetUserId)

    const existingFriendship = await db.query.friendships.findFirst({
      where: { userAId, userBId },
      columns: { status: true, requestedById: true },
    })

    if (existingFriendship) {
      if (existingFriendship.status === "accepted") {
        throw createHttpError(409, "Already friends")
      }

      if (existingFriendship.requestedById === targetUserId) {
        const accepted = await acceptFriendship(userAId, userBId)

        if (!accepted) {
          throw createHttpError(409, "Friend request is no longer pending")
        }

        res.json({ message: "Friend request accepted", status: "accepted" })
        return
      }

      throw createHttpError(409, "Friend request already sent")
    }

    const [created] = await db
      .insert(friendships)
      .values({
        userAId,
        userBId,
        requestedById: userId,
      })
      .onConflictDoNothing({
        target: [friendships.userAId, friendships.userBId],
      })
      .returning({ userAId: friendships.userAId, userBId: friendships.userBId })

    if (!created) {
      throw createHttpError(409, "Friendship already exists")
    }

    res.status(201).json({ message: "Friend request sent", status: "pending" })
  }
)

export const acceptFriendRequest = makeValidatedEndpoint(
  { params: userIdSchema },
  async (req, res: Response<AcceptFriendRequestResponse>, { params }) => {
    const userId = req.user!.id
    const { userId: targetUserId } = params

    if (userId === targetUserId) {
      throw createHttpError(400, "Cannot accept your own friend request")
    }

    const userAId = Math.min(userId, targetUserId)
    const userBId = Math.max(userId, targetUserId)

    const friendship = await db.query.friendships.findFirst({
      where: { userAId, userBId },
      columns: { status: true, requestedById: true },
    })

    if (!friendship) {
      throw createHttpError(404, "Friend request not found")
    }

    if (friendship.status === "accepted") {
      throw createHttpError(409, "Already friends")
    }

    if (friendship.requestedById === userId) {
      throw createHttpError(403, "Cannot accept your own friend request")
    }

    const accepted = await acceptFriendship(userAId, userBId)

    if (!accepted) {
      throw createHttpError(409, "Friend request is no longer pending")
    }

    const friend = await findUserSummary(targetUserId)

    if (!friend) {
      throw createHttpError(404, "User not found")
    }

    const conversationIds = await findDirectConversationIds({
      userId,
      otherUserIds: [targetUserId],
    })

    res.json({
      message: "Friend request accepted",
      friend: {
        ...friend,
        conversationId: conversationIds.get(targetUserId) ?? null,
      },
    })
  }
)

export const declineOrCancelFriendRequest = makeValidatedEndpoint(
  { params: userIdSchema },
  async (req, res: Response<{ message: string }>, { params }) => {
    const userId = req.user!.id
    const { userId: targetUserId } = params

    if (userId === targetUserId) {
      throw createHttpError(
        400,
        "Cannot have a friend request with yourself to decline or cancel"
      )
    }

    const userAId = Math.min(userId, targetUserId)
    const userBId = Math.max(userId, targetUserId)

    const friendship = await db.query.friendships.findFirst({
      where: { userAId, userBId, status: "pending" },
      columns: { requestedById: true },
    })

    if (!friendship) {
      throw createHttpError(404, "Friend request not found")
    }

    const [deleted] = await db
      .delete(friendships)
      .where(
        and(
          eq(friendships.userAId, userAId),
          eq(friendships.userBId, userBId),
          eq(friendships.status, "pending")
        )
      )
      .returning({ requestedById: friendships.requestedById })

    if (!deleted) {
      throw createHttpError(409, "Friend request is no longer pending")
    }

    const action = deleted.requestedById === userId ? "cancelled" : "declined"

    res.json({ message: `Friend request ${action}` })
  }
)

export const unfriend = makeValidatedEndpoint(
  { params: userIdSchema },
  async (req, res: Response<{ message: string }>, { params }) => {
    const userId = req.user!.id
    const { userId: targetUserId } = params

    if (userId === targetUserId) {
      throw createHttpError(400, "Cannot unfriend yourself")
    }

    const userAId = Math.min(userId, targetUserId)
    const userBId = Math.max(userId, targetUserId)

    const [deleted] = await db
      .delete(friendships)
      .where(
        and(
          eq(friendships.userAId, userAId),
          eq(friendships.userBId, userBId),
          eq(friendships.status, "accepted")
        )
      )
      .returning({ userAId: friendships.userAId })

    if (!deleted) {
      const existing = await db.query.friendships.findFirst({
        where: { userAId, userBId },
        columns: { status: true, requestedById: true },
      })

      if (!existing) {
        throw createHttpError(404, "Friend not found")
      }

      if (existing.status === "pending") {
        const action = existing.requestedById === userId ? "cancel" : "decline"

        throw createHttpError(
          409,
          `Friend request is pending, use ${action} instead`
        )
      }

      throw createHttpError(409, "Friendship is no longer active")
    }

    res.json({ message: "Removed friend" })
  }
)
