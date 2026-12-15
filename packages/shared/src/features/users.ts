import z from "zod"

import { emptyToUndef, limitSchema } from "../utils.ts"

export const userIdSchema = z.object({
  userId: z.coerce.number().int().positive(),
})
export type UserIdParams = z.infer<typeof userIdSchema>

// GET /
export const usersQuerySchema = z.object({
  search: z.string().trim().optional(),
  limit: emptyToUndef(limitSchema.optional().default(10)),
})
export type UsersQueryInput = z.input<typeof usersQuerySchema>
export type UsersQuery = z.infer<typeof usersQuerySchema>

export const usersReturnSchema = z.object({
  id: z.number().positive(),
  username: z.string(),
  profileInfo: z.object({
    displayName: z.string().nullable(),
    avatarUrl: z.url().nullable(),
  }),
})
export type UsersReturn = z.infer<typeof usersReturnSchema>

// PUT /profile
const baseEditProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(128, "Display name must be at most 128 characters long.")
    .transform((value) => value || null),
  bio: z
    .string()
    .trim()
    .max(250, "Bio must be at most 250 characters long.")
    .transform((value) => value || null),
})

export const editProfileFormSchema = baseEditProfileSchema.extend({
  avatar: z
    .file()
    .mime(["image/png", "image/jpeg"], "Avatar must be a PNG or JPG image.")
    .max(8 * 1024 * 1024, "Avatar must be at most 8MB.")
    .optional(),
})
export type EditProfileFormInput = z.input<typeof editProfileFormSchema>

export const editProfileBodySchema = editProfileFormSchema.extend({
  removeAvatar: emptyToUndef(z.stringbool().optional()),
})
export type EditProfileBodyInput = z.input<typeof editProfileBodySchema>
