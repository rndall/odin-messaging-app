import {
  loginSchema,
  registerSchema,
  type AuthUserReturn,
  type LoginReturn,
  type RegisterReturn,
} from "@workspace/shared"
import type { Request, Response } from "express"
import createHttpError from "http-errors"

import { db } from "@workspace/db"
import { createUser, generateToken, loginUser } from "../utils/auth.ts"
import { makeValidatedEndpoint } from "../utils/endpoint.ts"

export const register = makeValidatedEndpoint(
  { body: registerSchema },
  async (_req, res: Response<RegisterReturn>, { body }) => {
    const { username, password } = body

    const user = await createUser({ username, password })

    if (!user) {
      throw createHttpError(409, "Username already taken")
    }

    res.status(201).json({ message: "User created successfully", user })
  }
)

export const login = makeValidatedEndpoint(
  { body: loginSchema },
  async (_req, res: Response<LoginReturn>, { body }) => {
    const { username, password } = body

    const user = await loginUser({ username, password })

    if (!user) {
      throw createHttpError(401, "Invalid credentials")
    }

    const token = generateToken(user)

    res.json({ message: "Login successful", user, token })
  }
)

export const getMe = async (req: Request, res: Response<AuthUserReturn>) => {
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
