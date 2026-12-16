import { afterAll, beforeEach, describe, expect, test } from "@jest/globals"
import request from "supertest"

import {
  conversations,
  db,
  eq,
  friendshipStatusEnum,
  friendships,
  profileInfo,
  users,
  usersToConversations,
} from "@workspace/db"
import { getDirectKey } from "@workspace/shared/utils"
import { app } from "../app.ts"
import { createUser, generateToken } from "../utils/auth.ts"
import { describeUnauthorized } from "./utils/auth.ts"

type SeededUser = Awaited<ReturnType<typeof createUser>>
type FriendshipStatus = (typeof friendshipStatusEnum.enumValues)[number]

const seedUser = async (username: string) => {
  const user = await createUser({ username, password: "password123" })

  if (!user) throw new Error(`Failed to create user ${username}`)

  return user
}

const seedFriendship = async ({
  requester,
  recipient,
  status = "pending",
}: {
  requester: NonNullable<SeededUser>
  recipient: NonNullable<SeededUser>
  status?: FriendshipStatus
}) => {
  const userAId = Math.min(requester.id, recipient.id)
  const userBId = Math.max(requester.id, recipient.id)

  const [created] = await db
    .insert(friendships)
    .values({
      userAId,
      userBId,
      requestedById: requester.id,
      status,
      respondedAt: status === "accepted" ? new Date() : null,
    })
    .returning()

  if (!created) throw new Error("Failed to create friendship")

  return created
}

const seedConversation = async (userAId: number, userBId: number) => {
  const [conversation] = await db
    .insert(conversations)
    .values({ type: "direct", directKey: getDirectKey(userAId, userBId) })
    .returning()

  if (!conversation) throw new Error("Failed to create conversation")

  await db.insert(usersToConversations).values([
    { conversationId: conversation.id, userId: userAId },
    { conversationId: conversation.id, userId: userBId },
  ])

  return conversation
}

describe("Friends", () => {
  beforeEach(async () => {
    await db.delete(usersToConversations)
    await db.delete(conversations)
    await db.delete(friendships)
    await db.delete(users)
  })

  afterAll(async () => {
    await db.$client.end()
  })

  describe("get friends route", () => {
    const getFriends = (token: string) =>
      request(app).get("/api/friends").set("Authorization", `Bearer ${token}`)

    test("returns accepted friends with the other user's profile", async () => {
      const user = await seedUser("user")
      const friend = await seedUser("friend")
      const stranger = await seedUser("stranger")

      await db
        .update(profileInfo)
        .set({
          displayName: "Friend Name",
          avatarUrl: "https://example.com/avatar.png",
        })
        .where(eq(profileInfo.userId, friend.id))

      await seedFriendship({
        requester: user,
        recipient: friend,
        status: "accepted",
      })
      await seedFriendship({ requester: stranger, recipient: user })

      const res = await getFriends(generateToken(user))

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(200)
      expect(res.body).toStrictEqual([
        {
          id: friend.id,
          username: "friend",
          profileInfo: {
            displayName: "Friend Name",
            avatarUrl: "https://example.com/avatar.png",
          },
          conversationId: null,
        },
      ])
    })

    test("returns the direct conversation id when a friend has one", async () => {
      const user = await seedUser("user")
      const friend = await seedUser("friend")
      const friendWithoutConversation = await seedUser("no-conversation")

      await seedFriendship({
        requester: user,
        recipient: friend,
        status: "accepted",
      })
      await seedFriendship({
        requester: friendWithoutConversation,
        recipient: user,
        status: "accepted",
      })

      const conversation = await seedConversation(user.id, friend.id)

      const res = await getFriends(generateToken(user))

      expect(res.status).toBe(200)
      expect(res.body).toHaveLength(2)
      expect(res.body).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: friend.id,
            conversationId: conversation.id,
          }),
          expect.objectContaining({
            id: friendWithoutConversation.id,
            conversationId: null,
          }),
        ])
      )
    })

    test("returns an empty array when the user has no friends", async () => {
      const user = await seedUser("user")

      const res = await getFriends(generateToken(user))

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(200)
      expect(res.body).toStrictEqual([])
    })

    test("does not return pending requests", async () => {
      const user = await seedUser("user")
      const other = await seedUser("other")

      await seedFriendship({ requester: user, recipient: other })

      const res = await getFriends(generateToken(user))

      expect(res.status).toBe(200)
      expect(res.body).toStrictEqual([])
    })

    describeUnauthorized(() => request(app).get("/api/friends"))
  })

  describe("get friend requests route", () => {
    const getFriendRequests = (token: string) =>
      request(app)
        .get("/api/friends/requests")
        .set("Authorization", `Bearer ${token}`)

    test("returns incoming and outgoing pending requests", async () => {
      const user = await seedUser("user")
      const incoming = await seedUser("incoming")
      const outgoing = await seedUser("outgoing")

      const incomingFriendship = await seedFriendship({
        requester: incoming,
        recipient: user,
      })
      const outgoingFriendship = await seedFriendship({
        requester: user,
        recipient: outgoing,
      })

      const res = await getFriendRequests(generateToken(user))

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(200)
      expect(res.body).toStrictEqual(
        expect.arrayContaining([
          {
            id: incoming.id,
            username: "incoming",
            profileInfo: { displayName: null, avatarUrl: null },
            direction: "incoming",
            createdAt: incomingFriendship.createdAt.toISOString(),
          },
          {
            id: outgoing.id,
            username: "outgoing",
            profileInfo: { displayName: null, avatarUrl: null },
            direction: "outgoing",
            createdAt: outgoingFriendship.createdAt.toISOString(),
          },
        ])
      )
      expect(res.body).toHaveLength(2)
    })

    test.each([
      { direction: "incoming", expectedUsername: "incoming" },
      { direction: "outgoing", expectedUsername: "outgoing" },
    ])(
      "filters $direction requests",
      async ({ direction, expectedUsername }) => {
        const user = await seedUser("user")
        const incoming = await seedUser("incoming")
        const outgoing = await seedUser("outgoing")

        await seedFriendship({ requester: incoming, recipient: user })
        await seedFriendship({ requester: user, recipient: outgoing })

        const res = await getFriendRequests(generateToken(user)).query({
          direction,
        })

        expect(res.status).toBe(200)
        expect(res.body).toHaveLength(1)
        expect(
          (res.body as { username: string; direction: string }[])[0]
        ).toMatchObject({
          username: expectedUsername,
          direction,
        })
      }
    )

    test("does not return accepted friendships", async () => {
      const user = await seedUser("user")
      const friend = await seedUser("friend")

      await seedFriendship({
        requester: user,
        recipient: friend,
        status: "accepted",
      })

      const res = await getFriendRequests(generateToken(user))

      expect(res.status).toBe(200)
      expect(res.body).toStrictEqual([])
    })

    test("returns 422 with an invalid direction", async () => {
      const user = await seedUser("user")

      const res = await getFriendRequests(generateToken(user)).query({
        direction: "sideways",
      })

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(422)
    })

    describeUnauthorized(() => request(app).get("/api/friends/requests"))
  })

  describe("send friend request route", () => {
    const sendFriendRequest = (token: string, body: object) =>
      request(app)
        .post("/api/friends/requests")
        .set("Authorization", `Bearer ${token}`)
        .send(body)

    test("creates a pending friend request", async () => {
      const user = await seedUser("user")
      const target = await seedUser("target")

      const res = await sendFriendRequest(generateToken(user), {
        userId: target.id,
      })

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(201)
      expect(res.body).toStrictEqual({
        message: "Friend request sent",
        status: "pending",
      })

      const stored = await db.query.friendships.findFirst({
        where: {
          userAId: Math.min(user.id, target.id),
          userBId: Math.max(user.id, target.id),
        },
      })

      expect(stored).toMatchObject({
        requestedById: user.id,
        status: "pending",
      })
    })

    test("accepts the request when the target already requested the user", async () => {
      const user = await seedUser("user")
      const target = await seedUser("target")

      await seedFriendship({ requester: target, recipient: user })

      const res = await sendFriendRequest(generateToken(user), {
        userId: target.id,
      })

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(200)
      expect(res.body).toStrictEqual({
        message: "Friend request accepted",
        status: "accepted",
      })

      const stored = await db.query.friendships.findFirst({
        where: {
          userAId: Math.min(user.id, target.id),
          userBId: Math.max(user.id, target.id),
        },
      })

      expect(stored?.status).toBe("accepted")
      expect(stored?.respondedAt).toBeInstanceOf(Date)
    })

    test("returns 409 when already friends", async () => {
      const user = await seedUser("user")
      const target = await seedUser("target")

      await seedFriendship({
        requester: user,
        recipient: target,
        status: "accepted",
      })

      const res = await sendFriendRequest(generateToken(user), {
        userId: target.id,
      })

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(409)
      expect(res.body).toStrictEqual({ message: "Already friends" })
    })

    test("returns 409 when a request was already sent", async () => {
      const user = await seedUser("user")
      const target = await seedUser("target")

      await seedFriendship({ requester: user, recipient: target })

      const res = await sendFriendRequest(generateToken(user), {
        userId: target.id,
      })

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(409)
      expect(res.body).toStrictEqual({
        message: "Friend request already sent",
      })
    })

    test("returns 400 when requesting yourself", async () => {
      const user = await seedUser("user")

      const res = await sendFriendRequest(generateToken(user), {
        userId: user.id,
      })

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(400)
      expect(res.body).toStrictEqual({
        message: "Cannot send friend request to yourself",
      })
    })

    test("returns 404 when the target user does not exist", async () => {
      const user = await seedUser("user")

      const res = await sendFriendRequest(generateToken(user), {
        userId: 999999,
      })

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(404)
      expect(res.body).toStrictEqual({ message: "User not found" })
    })

    describe("body validation", () => {
      test.each([
        { description: "missing userId", body: {} },
        { description: "userId is not a number", body: { userId: "target" } },
        { description: "userId is not positive", body: { userId: 0 } },
        { description: "userId is not an integer", body: { userId: 1.5 } },
      ])("returns 422 with $description", async ({ body }) => {
        const user = await seedUser("user")

        const res = await sendFriendRequest(generateToken(user), body)

        expect(res.headers["content-type"]).toMatch(/json/)
        expect(res.status).toBe(422)
      })
    })

    describeUnauthorized(() =>
      request(app).post("/api/friends/requests").send({ userId: 1 })
    )
  })

  describe("accept friend request route", () => {
    const acceptFriendRequest = (token: string, userId: number | string) =>
      request(app)
        .post(`/api/friends/requests/${userId}/accept`)
        .set("Authorization", `Bearer ${token}`)

    test("accepts an incoming friend request", async () => {
      const user = await seedUser("user")
      const requester = await seedUser("requester")

      await seedFriendship({ requester, recipient: user })

      const res = await acceptFriendRequest(generateToken(user), requester.id)

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(200)
      expect(res.body).toStrictEqual({
        message: "Friend request accepted",
        friend: {
          id: requester.id,
          username: "requester",
          profileInfo: { displayName: null, avatarUrl: null },
          conversationId: null,
        },
      })

      const stored = await db.query.friendships.findFirst({
        where: {
          userAId: Math.min(user.id, requester.id),
          userBId: Math.max(user.id, requester.id),
        },
      })

      expect(stored?.status).toBe("accepted")
      expect(stored?.respondedAt).toBeInstanceOf(Date)
    })

    test("returns 400 when accepting your own request", async () => {
      const user = await seedUser("user")

      const res = await acceptFriendRequest(generateToken(user), user.id)

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(400)
      expect(res.body).toStrictEqual({
        message: "Cannot accept your own friend request",
      })
    })

    test("returns 404 when the request does not exist", async () => {
      const user = await seedUser("user")
      const other = await seedUser("other")

      const res = await acceptFriendRequest(generateToken(user), other.id)

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(404)
      expect(res.body).toStrictEqual({ message: "Friend request not found" })
    })

    test("returns 409 when already friends", async () => {
      const user = await seedUser("user")
      const other = await seedUser("other")

      await seedFriendship({
        requester: other,
        recipient: user,
        status: "accepted",
      })

      const res = await acceptFriendRequest(generateToken(user), other.id)

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(409)
      expect(res.body).toStrictEqual({ message: "Already friends" })
    })

    test("returns 403 when accepting a request you sent", async () => {
      const user = await seedUser("user")
      const other = await seedUser("other")

      await seedFriendship({ requester: user, recipient: other })

      const res = await acceptFriendRequest(generateToken(user), other.id)

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(403)
      expect(res.body).toStrictEqual({
        message: "Cannot accept your own friend request",
      })
    })

    test.each(["abc", 0, -1, 1.5])(
      "returns 422 with an invalid userId %s",
      async (userId) => {
        const user = await seedUser("user")

        const res = await acceptFriendRequest(generateToken(user), userId)

        expect(res.headers["content-type"]).toMatch(/json/)
        expect(res.status).toBe(422)
      }
    )

    describeUnauthorized(() =>
      request(app).post("/api/friends/requests/1/accept")
    )
  })

  describe("decline or cancel friend request route", () => {
    const declineOrCancelFriendRequest = (
      token: string,
      userId: number | string
    ) =>
      request(app)
        .delete(`/api/friends/requests/${userId}`)
        .set("Authorization", `Bearer ${token}`)

    test("declines an incoming friend request", async () => {
      const user = await seedUser("user")
      const requester = await seedUser("requester")

      await seedFriendship({ requester, recipient: user })

      const res = await declineOrCancelFriendRequest(
        generateToken(user),
        requester.id
      )

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(200)
      expect(res.body).toStrictEqual({ message: "Friend request declined" })
      expect(
        await db.query.friendships.findFirst({
          where: {
            userAId: Math.min(user.id, requester.id),
            userBId: Math.max(user.id, requester.id),
          },
        })
      ).toBeUndefined()
    })

    test("cancels an outgoing friend request", async () => {
      const user = await seedUser("user")
      const recipient = await seedUser("recipient")

      await seedFriendship({ requester: user, recipient })

      const res = await declineOrCancelFriendRequest(
        generateToken(user),
        recipient.id
      )

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(200)
      expect(res.body).toStrictEqual({ message: "Friend request cancelled" })
      expect(
        await db.query.friendships.findFirst({
          where: {
            userAId: Math.min(user.id, recipient.id),
            userBId: Math.max(user.id, recipient.id),
          },
        })
      ).toBeUndefined()
    })

    test("returns 400 when targeting yourself", async () => {
      const user = await seedUser("user")

      const res = await declineOrCancelFriendRequest(
        generateToken(user),
        user.id
      )

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(400)
      expect(res.body).toStrictEqual({
        message:
          "Cannot have a friend request with yourself to decline or cancel",
      })
    })

    test("returns 404 when there is no pending request", async () => {
      const user = await seedUser("user")
      const other = await seedUser("other")

      await seedFriendship({
        requester: other,
        recipient: user,
        status: "accepted",
      })

      const res = await declineOrCancelFriendRequest(
        generateToken(user),
        other.id
      )

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(404)
      expect(res.body).toStrictEqual({ message: "Friend request not found" })
    })

    test.each(["abc", 0, -1, 1.5])(
      "returns 422 with an invalid userId %s",
      async (userId) => {
        const user = await seedUser("user")

        const res = await declineOrCancelFriendRequest(
          generateToken(user),
          userId
        )

        expect(res.headers["content-type"]).toMatch(/json/)
        expect(res.status).toBe(422)
      }
    )

    describeUnauthorized(() => request(app).delete("/api/friends/requests/1"))
  })

  describe("unfriend route", () => {
    const unfriend = (token: string, userId: number | string) =>
      request(app)
        .delete(`/api/friends/${userId}`)
        .set("Authorization", `Bearer ${token}`)

    test("removes an accepted friendship", async () => {
      const user = await seedUser("user")
      const friend = await seedUser("friend")

      await seedFriendship({
        requester: user,
        recipient: friend,
        status: "accepted",
      })

      const res = await unfriend(generateToken(user), friend.id)

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(200)
      expect(res.body).toStrictEqual({ message: "Removed friend" })
      expect(
        await db.query.friendships.findFirst({
          where: {
            userAId: Math.min(user.id, friend.id),
            userBId: Math.max(user.id, friend.id),
          },
        })
      ).toBeUndefined()
    })

    test("returns 400 when unfriending yourself", async () => {
      const user = await seedUser("user")

      const res = await unfriend(generateToken(user), user.id)

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(400)
      expect(res.body).toStrictEqual({ message: "Cannot unfriend yourself" })
    })

    test("returns 404 when there is no friendship", async () => {
      const user = await seedUser("user")
      const other = await seedUser("other")

      const res = await unfriend(generateToken(user), other.id)

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(404)
      expect(res.body).toStrictEqual({ message: "Friend not found" })
    })

    test.each([
      {
        description: "incoming",
        requester: "other" as const,
        message: "Friend request is pending, use decline instead",
      },
      {
        description: "outgoing",
        requester: "user" as const,
        message: "Friend request is pending, use cancel instead",
      },
    ])(
      "returns 409 when a $description request is pending",
      async ({ requester, message }) => {
        const user = await seedUser("user")
        const other = await seedUser("other")

        await seedFriendship(
          requester === "user"
            ? { requester: user, recipient: other }
            : { requester: other, recipient: user }
        )

        const res = await unfriend(generateToken(user), other.id)

        expect(res.headers["content-type"]).toMatch(/json/)
        expect(res.status).toBe(409)
        expect(res.body).toStrictEqual({ message })
      }
    )

    test.each(["abc", 0, -1, 1.5])(
      "returns 422 with an invalid userId %s",
      async (userId) => {
        const user = await seedUser("user")

        const res = await unfriend(generateToken(user), userId)

        expect(res.headers["content-type"]).toMatch(/json/)
        expect(res.status).toBe(422)
      }
    )

    describeUnauthorized(() => request(app).delete("/api/friends/1"))
  })
})
