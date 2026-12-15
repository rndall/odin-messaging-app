import z from "zod"

import { emptyToUndef } from "../utils.ts"

// GET /requests
export const friendRequestsQuerySchema = z.object({
  direction: emptyToUndef(z.enum(["incoming", "outgoing"]).optional()),
})
export type FriendRequestsQuery = z.infer<typeof friendRequestsQuerySchema>
