type FormDataValue = string | Blob | Blob[]

export const toFormData = <T extends Record<string, FormDataValue>>(
  values: T
) => {
  const formData = new FormData()

  for (const [key, value] of Object.entries(values)) {
    if (!value) continue

    if (Array.isArray(value)) {
      for (const item of value) formData.append(key, item)
      continue
    }

    formData.append(key, value)
  }

  return formData
}
