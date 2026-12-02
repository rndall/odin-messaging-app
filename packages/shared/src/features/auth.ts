import z from "zod"

export const userSchema = z.object({
  id: z.number(),
  username: z.string(),
})
export type User = z.infer<typeof userSchema>

export const authUserReturnSchema = userSchema.extend({
  profileInfo: z
    .object({
      displayName: z.string().nullable(),
      avatarUrl: z.string().nullable(),
      bio: z.string().nullable(),
    })
    .nullable(),
})
export type AuthUserReturn = z.infer<typeof authUserReturnSchema>

// POST /register
export const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(1, "Username is required.")
      .max(32, "Username must be at most 32 characters."),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Passwords do not match",
    path: ["confirmPassword"],
  })
export type Register = z.infer<typeof registerSchema>

export const registerReturnSchema = z.object({
  message: z.string(),
  user: userSchema,
})
export type RegisterReturn = z.infer<typeof registerReturnSchema>

// POST /login
export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required."),
  password: z.string().min(1, "Password is required."),
})
export type Login = z.infer<typeof loginSchema>

export const loginReturnSchema = z.object({
  message: z.string(),
  user: userSchema,
  token: z.string(),
})
export type LoginReturn = z.infer<typeof loginReturnSchema>
