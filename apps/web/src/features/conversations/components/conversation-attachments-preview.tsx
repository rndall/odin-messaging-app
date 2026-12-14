import { AttachmentGroup } from "@workspace/ui/components/attachment"
import ConversationAttachmentPreview from "./conversation-attachment-preview"

interface ConversationAttachmentsPreviewProps {
  attachments: File[]
  onRemoveAttachment?: (index: number) => void
}

export default function ConversationAttachmentsPreview({
  attachments,
  onRemoveAttachment,
}: ConversationAttachmentsPreviewProps) {
  return (
    <AttachmentGroup>
      {attachments.map((attachment, i) => (
        <ConversationAttachmentPreview
          key={i}
          attachment={attachment}
          onRemove={
            onRemoveAttachment ? () => onRemoveAttachment(i) : undefined
          }
        />
      ))}
    </AttachmentGroup>
  )
}
