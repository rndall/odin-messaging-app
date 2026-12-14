export const formatBytes = (bytes: number, decimals = 2) => {
  if (bytes === 0) return "0 Bytes"
  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return (
    parseFloat((bytes / Math.pow(k, i)).toFixed(i < 2 ? 0 : decimals)) +
    " " +
    sizes[i]
  )
}

export const getImageType = (fileType: string) => fileType.split("image/")[1]
