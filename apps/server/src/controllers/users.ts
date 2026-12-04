import {
  editProfileBodySchema,
  usersQuerySchema,
  type AuthUserReturn,
  type UsersReturn,
} from "@workspace/shared"
import type { Response } from "express"

import { db, eq, profileInfo } from "@workspace/db"
import createHttpError from "http-errors"
import { extname } from "node:path"
import { BUCKETS } from "../constants/supabase.ts"
import { supabase } from "../lib/supabase.ts"
import { makeValidatedEndpoint } from "../utils/endpoint.ts"
import { uploadFile } from "../utils/supabase.ts"
import { findOtherUsers } from "../utils/users.ts"

export const getUsers = makeValidatedEndpoint(
  { query: usersQuerySchema },
  async (req, res: Response<UsersReturn[]>, { query }) => {
    const users = await findOtherUsers({
      ...query,
      currentUserId: req.user!.id,
    })

    res.json(users)
  }
)

export const getMe = makeValidatedEndpoint(
  {},
  async (req, res: Response<AuthUserReturn>) => {
    const user = await db.query.users.findFirst({
      columns: { id: true, username: true },
      with: {
        profileInfo: {
          columns: {
            displayName: true,
            avatarUrl: true,
            bio: true,
          },
        },
      },
      where: { id: req.user!.id },
    })

    if (!user) {
      throw createHttpError(401)
    }

    res.json(user)
  }
)

export const editProfile = makeValidatedEndpoint(
  { body: editProfileBodySchema.omit({ avatar: true }) },
  async (req, res: Response, { body }) => {
    const { removeAvatar, ...profileFields } = body
    const userId = req.user!.id
    const avatarStorage = supabase.storage.from(BUCKETS.avatars)

    const newProfileInfo: Omit<typeof profileInfo.$inferInsert, "userId"> = {
      ...profileFields,
    }

    if (removeAvatar) {
      const profile = await db.query.profileInfo.findFirst({
        where: { userId },
      })

      if (profile?.avatarPath) {
        const { error } = await avatarStorage.remove([profile.avatarPath])
        if (error) throw error
      }

      newProfileInfo.avatarPath = null
      newProfileInfo.avatarUrl = null
    } else if (req.file) {
      const { buffer: file, originalname, mimetype } = req.file
      const path = `${userId}/avatar${extname(originalname)}`

      await uploadFile({
        bucket: "avatars",
        file,
        path,
        options: { contentType: mimetype, upsert: true },
      })

      newProfileInfo.avatarPath = path
      newProfileInfo.avatarUrl = avatarStorage.getPublicUrl(path).data.publicUrl
    }

    await db
      .update(profileInfo)
      .set(newProfileInfo)
      .where(eq(profileInfo.userId, userId))

    res.status(204).end()
  }
)
