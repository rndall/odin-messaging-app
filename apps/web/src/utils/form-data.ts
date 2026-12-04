export const toFormData = <T extends Record<string, string | Blob>>(
  values: T
) => {
  const formData = new FormData()

  for (const [key, value] of Object.entries(values)) {
    if (!value) continue
    formData.append(key, value)
  }

  return formData
}
