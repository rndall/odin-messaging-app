import { Router } from "express"

import { editProfile, getMe, getUsers } from "../controllers/users.ts"
import { avatarUploadMiddleware } from "../middlewares/upload.ts"

export const usersRouter: Router = Router()

usersRouter.get("/", getUsers)
usersRouter.get("/me", getMe)
usersRouter.put("/me/profile", avatarUploadMiddleware, editProfile)
