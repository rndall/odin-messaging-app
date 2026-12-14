import { XIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useObjectUrl } from "@/hooks/use-object-url"
import { formatBytes, getImageType } from "@/utils/file"
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@workspace/ui/components/attachment"

interface ConversationAttachmentPreviewProps {
  attachment: File
  onRemove?: () => void
}

export default function ConversationAttachmentPreview({
  attachment,
  onRemove,
}: ConversationAttachmentPreviewProps) {
  const imageUrl = useObjectUrl(attachment)

  return (
    <Attachment>
      <AttachmentMedia variant="image">
        {imageUrl ? <img src={imageUrl} alt={attachment.name} /> : null}
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle>{attachment.name}</AttachmentTitle>
        <AttachmentDescription>
          {getImageType(attachment.type).toUpperCase()} ·{" "}
          {formatBytes(attachment.size)}
        </AttachmentDescription>
      </AttachmentContent>
      <AttachmentActions>
        {onRemove && (
          <AttachmentAction aria-label="Remove attachment" onClick={onRemove}>
            <HugeiconsIcon icon={XIcon} />
          </AttachmentAction>
        )}
      </AttachmentActions>
    </Attachment>
  )
}
