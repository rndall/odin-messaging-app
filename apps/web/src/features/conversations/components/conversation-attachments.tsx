import { AttachmentGroup } from "@workspace/ui/components/attachment"
import ConversationAttachment from "./conversation-attachment"

interface ConversationAttachmentsProps {
  attachments: File[]
  onRemoveAttachment?: (index: number) => void
}

export default function ConversationAttachments({
  attachments,
  onRemoveAttachment,
}: ConversationAttachmentsProps) {
  return (
    <AttachmentGroup>
      {attachments.map((attachment, i) => (
        <ConversationAttachment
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
