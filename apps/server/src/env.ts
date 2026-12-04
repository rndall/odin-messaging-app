import z from "zod"

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  JWT_SECRET: z.string().nonempty(),
  DATABASE_URL: z.string().nonempty(),
  SUPABASE_URL: z.string().nonempty(),
  SUPABASE_SECRET_KEY: z.string().nonempty(),
})

export const env = envSchema.parse(process.env)
