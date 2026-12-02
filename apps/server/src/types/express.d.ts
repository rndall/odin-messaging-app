import type { User } from "./users.ts"

declare global {
  namespace Express {
    interface Request {
      user?: User
    }
  }
}

export {}
