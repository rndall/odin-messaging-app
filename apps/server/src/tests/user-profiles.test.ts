/* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/require-await */

import {
  afterAll,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals"
import request from "supertest"

import { db, eq, profileInfo, users } from "@workspace/db"
import type { supabase } from "../lib/supabase.ts"
import { createUser, generateToken } from "../utils/auth.ts"
import { describeUnauthorized } from "./utils/auth.ts"

type UploadFn = ReturnType<typeof supabase.storage.from>["upload"]
type RemoveFn = (
  paths: string[]
) =>
  Promise<{ data: []; error: null }> | Promise<{ data: null; error: unknown }>
type GetPublicUrlFn = ReturnType<typeof supabase.storage.from>["getPublicUrl"]

const upload = jest.fn<UploadFn>(async (path, _file, _options) => ({
  data: { path, fullPath: `test/${path}`, id: "test-id" },
  error: null,
}))

const remove = jest.fn<RemoveFn>(async (_paths) => ({
  data: [],
  error: null,
}))

const from = jest.fn(() => ({
  upload,
  remove,
  getPublicUrl: jest.fn<GetPublicUrlFn>((path) => ({
    data: { publicUrl: `https://example.com/${path}` },
  })),
}))

jest.unstable_mockModule("../lib/supabase.ts", () => ({
  supabase: { storage: { from } },
}))

const { app } = await import("../app.ts")

const getProfile = (userId: number) =>
  db.query.profileInfo.findFirst({ where: { userId } })

const seedUser = async (avatar?: { path: string; url: string }) => {
  const user = await createUser({
    username: "profileUser",
    password: "password123",
  })

  if (!user) throw new Error("Failed to create user")

  if (avatar) {
    await db
      .update(profileInfo)
      .set({ avatarPath: avatar.path, avatarUrl: avatar.url })
      .where(eq(profileInfo.userId, user.id))
  }

  return user
}

const editProfile = (token: string) =>
  request(app)
    .put("/api/users/me/profile")
    .set("Authorization", `Bearer ${token}`)

describe("User profiles", () => {
  beforeEach(async () => {
    await db.delete(users)
  })

  afterAll(async () => {
    await db.$client.end()
  })

  describe("get me route", () => {
    test("returns the current user's profile", async () => {
      const user = await seedUser({
        path: "avatar.png",
        url: "https://example.com/avatar.png",
      })

      await db
        .update(profileInfo)
        .set({ displayName: "Display Name", bio: "Bio" })
        .where(eq(profileInfo.userId, user.id))

      const res = await request(app)
        .get("/api/users/me")
        .set("Authorization", `Bearer ${generateToken(user)}`)

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(200)
      expect(res.body).toStrictEqual({
        id: user.id,
        username: user.username,
        profileInfo: {
          displayName: "Display Name",
          avatarUrl: "https://example.com/avatar.png",
          bio: "Bio",
        },
      })
    })

    describeUnauthorized(() => request(app).get("/api/users/me"))
  })

  describe("edit profile route", () => {
    beforeEach(async () => {
      jest.clearAllMocks()
    })

    test("updates display name and bio", async () => {
      const user = await seedUser()

      const res = await editProfile(generateToken(user)).send({
        displayName: "New Name",
        bio: "New bio",
      })

      expect(res.status).toBe(204)

      const profile = await getProfile(user.id)

      expect(profile).toMatchObject({
        displayName: "New Name",
        bio: "New bio",
      })
    })

    test("trims fields and stores empty strings as null", async () => {
      const user = await seedUser()

      const res = await editProfile(generateToken(user)).send({
        displayName: "  New Name  ",
        bio: "  ",
      })

      expect(res.status).toBe(204)

      const profile = await getProfile(user.id)

      expect(profile).toMatchObject({
        displayName: "New Name",
        bio: null,
      })
    })

    test("uploads a new avatar and removes the old one", async () => {
      const user = await seedUser({
        path: "old/avatar.png",
        url: "https://example.com/old/avatar.png",
      })
      const avatar = Buffer.from("fake png")

      const res = await editProfile(generateToken(user))
        .field("displayName", "New Name")
        .field("bio", "New bio")
        .attach("avatar", avatar, {
          filename: "avatar.png",
          contentType: "image/png",
        })

      expect(res.status).toBe(204)

      const profile = await getProfile(user.id)

      if (!profile || !profile.avatarPath) {
        throw new Error("Avatar path missing")
      }

      const avatarPath = profile.avatarPath

      expect(avatarPath).toMatch(new RegExp(`^${user.id}/[0-9a-f-]+\\.png$`))
      expect(profile.avatarUrl).toBe(`https://example.com/${avatarPath}`)
      expect(upload).toHaveBeenCalledWith(avatarPath, avatar, {
        contentType: "image/png",
        upsert: true,
      })
      expect(remove).toHaveBeenCalledWith(["old/avatar.png"])
    })

    test("does not remove an avatar when there was no old one", async () => {
      const user = await seedUser()

      const res = await editProfile(generateToken(user))
        .field("displayName", "New Name")
        .field("bio", "New bio")
        .attach("avatar", Buffer.from("fake png"), {
          filename: "avatar.png",
          contentType: "image/png",
        })

      expect(res.status).toBe(204)
      expect(upload).toHaveBeenCalled()
      expect(remove).not.toHaveBeenCalled()
    })

    test("removes the avatar", async () => {
      const user = await seedUser({
        path: "old/avatar.png",
        url: "https://example.com/old/avatar.png",
      })

      const res = await editProfile(generateToken(user)).send({
        displayName: "New Name",
        bio: "New bio",
        removeAvatar: "true",
      })

      expect(res.status).toBe(204)

      const profile = await getProfile(user.id)

      expect(profile).toMatchObject({
        displayName: "New Name",
        bio: "New bio",
        avatarPath: null,
        avatarUrl: null,
      })
      expect(remove).toHaveBeenCalledWith(["old/avatar.png"])
      expect(upload).not.toHaveBeenCalled()
    })

    test("does not remove an avatar when none exists", async () => {
      const user = await seedUser()

      const res = await editProfile(generateToken(user)).send({
        displayName: "New Name",
        bio: "New bio",
        removeAvatar: "true",
      })

      expect(res.status).toBe(204)
      expect(remove).not.toHaveBeenCalled()
    })

    test("rejects an avatar with an invalid mimetype", async () => {
      const user = await seedUser()

      const res = await editProfile(generateToken(user))
        .field("displayName", "New Name")
        .field("bio", "New bio")
        .attach("avatar", Buffer.from("not an image"), {
          filename: "avatar.txt",
          contentType: "text/plain",
        })

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(400)

      const profile = await getProfile(user.id)

      expect(upload).not.toHaveBeenCalled()
      expect(profile).toMatchObject({ avatarPath: null, avatarUrl: null })
    })

    test("rejects an avatar larger than 8MB", async () => {
      const user = await seedUser()

      const res = await editProfile(generateToken(user))
        .field("displayName", "New Name")
        .field("bio", "New bio")
        .attach("avatar", Buffer.alloc(8 * 1024 * 1024 + 1), {
          filename: "avatar.png",
          contentType: "image/png",
        })

      expect(res.headers["content-type"]).toMatch(/json/)
      expect(res.status).toBe(400)
      expect(res.body).toMatchObject({
        message: "Avatar must be at most 8MB.",
      })
      expect(upload).not.toHaveBeenCalled()
    })

    test("returns 500 and keeps the old avatar when upload fails", async () => {
      const user = await seedUser({
        path: "old/avatar.png",
        url: "https://example.com/old/avatar.png",
      })

      upload.mockRejectedValueOnce(new Error("upload failed"))

      const res = await editProfile(generateToken(user))
        .field("displayName", "New Name")
        .field("bio", "New bio")
        .attach("avatar", Buffer.from("fake png"), {
          filename: "avatar.png",
          contentType: "image/png",
        })

      expect(res.status).toBe(500)

      const profile = await getProfile(user.id)

      expect(profile).toMatchObject({
        avatarPath: "old/avatar.png",
        avatarUrl: "https://example.com/old/avatar.png",
      })
      expect(remove).not.toHaveBeenCalled()
    })

    test("still returns 204 when removing the old avatar fails", async () => {
      const user = await seedUser({
        path: "old/avatar.png",
        url: "https://example.com/old/avatar.png",
      })

      remove.mockResolvedValueOnce({
        data: null,
        error: new Error("remove failed"),
      })

      const res = await editProfile(generateToken(user)).send({
        displayName: "New Name",
        bio: "New bio",
        removeAvatar: "true",
      })

      expect(res.status).toBe(204)

      const profile = await getProfile(user.id)

      expect(profile).toMatchObject({
        avatarPath: null,
        avatarUrl: null,
      })
    })

    describe("body validation", () => {
      test.each([
        { description: "missing displayName", body: { bio: "New bio" } },
        { description: "missing bio", body: { displayName: "New Name" } },
        {
          description: "displayName too long",
          body: { displayName: "a".repeat(129), bio: "New bio" },
        },
        {
          description: "bio too long",
          body: { displayName: "New Name", bio: "a".repeat(251) },
        },
        {
          description: "displayName is not a string",
          body: { displayName: 123, bio: "New bio" },
        },
        {
          description: "bio is not a string",
          body: { displayName: "New Name", bio: 123 },
        },
        {
          description: "removeAvatar is not a boolean string",
          body: {
            displayName: "New Name",
            bio: "New bio",
            removeAvatar: "maybe",
          },
        },
      ])("returns 422 with $description", async ({ body }) => {
        const user = await seedUser()

        const res = await editProfile(generateToken(user)).send(body)

        expect(res.headers["content-type"]).toMatch(/json/)
        expect(res.status).toBe(422)
      })
    })

    describeUnauthorized(() => request(app).put("/api/users/me/profile"))
  })
})
