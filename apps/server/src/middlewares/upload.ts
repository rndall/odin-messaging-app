import type { RequestHandler } from "express"
import createHttpError from "http-errors"
import { MulterError } from "multer"

import { avatarUpload, messageAttachmentsUpload } from "../lib/multer.ts"

export const avatarUploadMiddleware: RequestHandler = (req, res, next) =>
  avatarUpload.single("avatar")(req, res, (err) => {
    if (!err) return next()

    if (err instanceof MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return next(createHttpError(400, "Avatar must be at most 8MB."))
      }
      return next(createHttpError(400, err.message))
    }

    return next(err)
  })

export const messageAttachmentsUploadMiddleware: RequestHandler = (
  req,
  res,
  next
) =>
  messageAttachmentsUpload.array("attachments")(req, res, (err) => {
    if (!err) return next()

    if (err instanceof MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return next(createHttpError(400, "Attachment must be at most 20MB."))
      }
      return next(createHttpError(400, err.message))
    }

    return next(err)
  })
