import z from "zod"

import { apiUrl, parseJson } from "@/utils/api"
import {
  friendRequestsResponseSchema,
  friendsResponseSchema,
} from "@workspace/shared"
import { getToken } from "../auth/utils"

export const getFriends = async () => {
  const res = await fetch(apiUrl("/friends"), {
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  })
  return parseJson(res, z.array(friendsResponseSchema))
}

export const unfriend = async (userId: number) => {
  const res = await fetch(apiUrl(`/friends/${userId}`), {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  })
  return parseJson(res, z.object({ message: z.string() }))
}

export const getFriendRequests = async () => {
  const res = await fetch(apiUrl("/friends/requests"), {
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  })
  return parseJson(res, z.array(friendRequestsResponseSchema))
}

export const requestFriendship = async (userId: number) => {
  const res = await fetch(apiUrl("/friends/requests"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({ userId }),
  })
  return parseJson(res, z.object({ message: z.string() }))
}

export const acceptFriendRequest = async (userId: number) => {
  const res = await fetch(apiUrl(`/friends/requests/${userId}/accept`), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  })
  return parseJson(res, z.object({ message: z.string() }))
}

export const declineOrCancelFriendRequest = async (userId: number) => {
  const res = await fetch(apiUrl(`/friends/requests/${userId}`), {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  })
  return parseJson(res, z.object({ message: z.string() }))
}
