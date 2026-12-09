import createHttpError from "http-errors"
import multer from "multer"

export const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB
  fileFilter: (_req, file, cb) => {
    if (["image/png", "image/jpeg"].includes(file.mimetype)) {
      cb(null, true)
      return
    }

    cb(createHttpError(400, "Avatar must be a PNG or JPG image."))
  },
})

export const messageAttachmentsUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: (_req, file, cb) => {
    if (["image/png", "image/jpeg"].includes(file.mimetype)) {
      cb(null, true)
      return
    }

    cb(createHttpError(400, "Avatar must be a PNG or JPG image."))
  },
})
