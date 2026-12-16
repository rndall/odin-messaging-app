import z from "zod"

import { emptyToUndef } from "../utils.ts"

// GET /
export const friendsResponseSchema = z.object({
  id: z.number(),
  username: z.string(),
  profileInfo: z.object({
    displayName: z.string().nullable(),
    avatarUrl: z.string().nullable(),
  }),
  conversationId: z.uuid().nullable(),
})
export type FriendsResponse = z.infer<typeof friendsResponseSchema>

// GET /requests
const directionSchema = z.enum(["incoming", "outgoing"])

export const friendRequestsQuerySchema = z.object({
  direction: emptyToUndef(directionSchema.optional()),
})
export type FriendRequestsQuery = z.infer<typeof friendRequestsQuerySchema>

export const friendRequestsResponseSchema = z.object({
  id: z.number(),
  username: z.string(),
  profileInfo: z.object({
    displayName: z.string().nullable(),
    avatarUrl: z.string().nullable(),
  }),
  direction: directionSchema,
  createdAt: z.string(),
})
export type FriendRequestsResponse = z.infer<
  typeof friendRequestsResponseSchema
>

// POST /
export const requestFriendshipResponseSchema = z.object({
  message: z.string(),
  status: z.enum(["pending", "accepted"]),
})
export type RequestFriendshipResponse = z.infer<
  typeof requestFriendshipResponseSchema
>

// POST /:userId/accept
export const acceptFriendRequestResponseSchema = z.object({
  message: z.string(),
  friend: friendsResponseSchema,
})
export type AcceptFriendRequestResponse = z.infer<
  typeof acceptFriendRequestResponseSchema
>
