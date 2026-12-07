import type { ZodType } from "zod"

import { env } from "@/env"
import { removeToken } from "@/features/auth/utils"
import { ApiErrorSchema } from "@workspace/shared"

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

export const apiUrl = (path: string, query?: Record<string, unknown>) => {
  const url = new URL(`${env.VITE_API_BASE_URL}${path}`)
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value) params.set(key, String(value))
  }
  url.search = params.toString()

  return url
}

export const parseJson = async <T>(
  res: Response,
  schema?: ZodType<T>,
  options: { skipUnauthorizedRedirect?: boolean } = {
    skipUnauthorizedRedirect: false,
  }
): Promise<T> => {
  if (!res.ok) {
    if (res.status === 401 && !options.skipUnauthorizedRedirect) {
      removeToken()
      const loginUrl = new URL("/login", window.location.origin)
      loginUrl.searchParams.set(
        "redirect",
        `${window.location.pathname}${window.location.search}${window.location.hash}`
      )
      window.location.replace(loginUrl.toString())
    }

    const body = ApiErrorSchema.safeParse(await res.json().catch(() => null))
    throw new ApiError(
      body.success
        ? body.data.message
        : `Request failed with status ${res.status}`,
      res.status
    )
  }

  const text = await res.text()
  let data: unknown
  try {
    data = text ? JSON.parse(text) : undefined
  } catch {
    throw new ApiError("Invalid response from server", res.status)
  }

  if (!schema) {
    return data as T
  }

  const result = schema.safeParse(data)
  if (!result.success) {
    console.error(result.error)
    throw new ApiError("Invalid response from server", res.status)
  }

  return result.data
}
