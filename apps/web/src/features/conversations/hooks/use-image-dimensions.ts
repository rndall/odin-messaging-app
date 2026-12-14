import { useEffect, useState } from "react"

export function useImageFile(file?: File) {
  const [state, setState] = useState<{
    file: File
    url: string
    width: number
    height: number
  }>()

  useEffect(() => {
    if (!file) return
    let cancelled = false
    const url = URL.createObjectURL(file)

    createImageBitmap(file, { imageOrientation: "from-image" })
      .then((bitmap) => {
        if (cancelled) {
          bitmap.close()
          return
        }
        setState({ file, url, width: bitmap.width, height: bitmap.height })
        bitmap.close()
      })
      .catch(() => {
        if (!cancelled) setState({ file, url, width: 1, height: 1 })
      })

    return () => {
      cancelled = true
      URL.revokeObjectURL(url)
    }
  }, [file])

  return state?.file === file ? state : undefined
}
