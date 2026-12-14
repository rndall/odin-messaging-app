import {
  Attachment,
  AttachmentMedia,
} from "@workspace/ui/components/attachment"
import { useImageFile } from "../hooks/use-image-dimensions"

export default function MessageAttachment({
  img,
  width,
  height,
}: {
  img: string | File
  width?: number
  height?: number
}) {
  const file = typeof img === "string" ? undefined : img
  const fileImage = useImageFile(file)
  const imageUrl = typeof img === "string" ? img : fileImage?.url
  const resolvedWidth = width ?? fileImage?.width
  const resolvedHeight = height ?? fileImage?.height
  const aspectRatio =
    resolvedWidth && resolvedHeight
      ? `${resolvedWidth}/${resolvedHeight}`
      : undefined

  if (!imageUrl) return null

  return (
    <Attachment orientation="vertical" className="w-auto max-w-md">
      <AttachmentMedia variant="image" style={{ aspectRatio }}>
        <img src={imageUrl} style={{ aspectRatio }} />
      </AttachmentMedia>
    </Attachment>
  )
}
