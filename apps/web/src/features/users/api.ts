import z from "zod"

import { apiUrl, parseJson } from "@/utils/api"
import { toFormData } from "@/utils/form-data"
import {
  authUserReturnSchema,
  usersReturnSchema,
  type EditProfileBodyInput,
  type UsersQueryInput,
} from "@workspace/shared"
import { getToken } from "../auth/utils"

export const getUsers = async (query: UsersQueryInput) => {
  const res = await fetch(apiUrl("/users", query), {
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  })

  return parseJson(res, z.array(usersReturnSchema))
}

export const getMe = async () => {
  const res = await fetch(apiUrl("/users/me"), {
    headers: { Authorization: `Bearer ${getToken()}` },
  })
  return parseJson(res, authUserReturnSchema)
}

export const editProfile = async (body: EditProfileBodyInput) => {
  const formData = toFormData(body)

  const res = await fetch(apiUrl("/users/me/profile"), {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
    body: formData,
  })

  return parseJson(res)
}
