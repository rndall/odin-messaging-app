import { Router } from "express"

import {
  acceptFriendRequest,
  declineOrCancelFriendRequest,
  getFriendRequests,
  getFriends,
  requestFriendship,
  unfriend,
} from "../controllers/friends.ts"

export const friendsRouter: Router = Router()

friendsRouter.get("/", getFriends)
friendsRouter.delete("/:userId", unfriend)
friendsRouter.get("/requests", getFriendRequests)
friendsRouter.post("/requests", requestFriendship)
friendsRouter.post("/requests/:userId/accept", acceptFriendRequest)
friendsRouter.delete("/requests/:userId", declineOrCancelFriendRequest)
