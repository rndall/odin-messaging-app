import { useEffect, useState } from "react"

export function useObjectUrl(obj?: Parameters<typeof URL.createObjectURL>[0]) {
  const [url, setUrl] = useState<string>()

  useEffect(() => {
    if (!obj) return

    const objectUrl = URL.createObjectURL(obj)

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(objectUrl)

    return () => URL.revokeObjectURL(objectUrl)
  }, [obj])

  return url
}
