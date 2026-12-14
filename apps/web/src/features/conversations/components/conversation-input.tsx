import { FileImageIcon, SendHorizontalIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useForm, useSelector } from "@tanstack/react-form"
import { getRouteApi } from "@tanstack/react-router"

import { sendMessageBodySchema, type SendMessageBody } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldGroup } from "@workspace/ui/components/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { useRef } from "react"
import {
  clearConversationDraft,
  getConversationDraft,
  setConversationDraft,
} from "../drafts"
import { useSendMessageMutation } from "../hooks/use-send-message-mutation"
import ConversationAttachments from "./conversation-attachments-preview"

const route = getRouteApi("/_authed/$conversationId")

export default function ConversationInput() {
  const { conversationId } = route.useParams()
  const { mutate } = useSendMessageMutation()
  const draft = getConversationDraft(conversationId)

  const form = useForm({
    defaultValues: {
      content: draft?.content ?? "",
      attachments: draft?.attachments ?? [],
    } as SendMessageBody,
    listeners: {
      onChange: ({ formApi }) => {
        setConversationDraft(conversationId, {
          content: formApi.state.values.content,
          attachments: formApi.state.values.attachments,
        })
      },
    },
    validators: {
      onSubmit: sendMessageBodySchema.omit({ id: true }),
    },
    onSubmit: async ({ value }) => {
      mutate({
        id: crypto.randomUUID(),
        conversationId,
        ...value,
      })
      clearConversationDraft(conversationId)
      form.reset()
    },
  })

  const attachmentsInputRef = useRef<HTMLInputElement>(null)

  const attachments = useSelector(
    form.store,
    (state) => state.values.attachments
  )

  return (
    <div className="px-4 pb-4">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          form.handleSubmit()
        }}
      >
        <FieldGroup className="gap-2">
          <form.Field
            name="attachments"
            children={(field) => {
              return (
                <>
                  <div className="ps-10">
                    <ConversationAttachments
                      attachments={field.state.value}
                      onRemoveAttachment={(index) => {
                        const newAttachments = [...field.state.value]
                        newAttachments.splice(index, 1)
                        field.setValue(newAttachments)
                      }}
                    />
                  </div>
                  <input
                    multiple
                    type="file"
                    ref={attachmentsInputRef}
                    accept="image/png, image/jpeg"
                    className="hidden"
                    onChange={(e) => {
                      const files = e.target.files
                      if (!files) return
                      field.setValue([
                        ...field.state.value,
                        ...Array.from(files),
                      ])
                    }}
                  />
                </>
              )
            }}
          />

          <form.Field
            name="content"
            children={(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid
              return (
                <Field orientation="horizontal" data-invalid={isInvalid}>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => attachmentsInputRef.current?.click()}
                  >
                    <HugeiconsIcon icon={FileImageIcon} />
                  </Button>
                  <InputGroup>
                    <InputGroupInput
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      placeholder="Aa"
                      autoComplete="off"
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupButton
                        isDisabled={!field.state.value && !attachments.length}
                        type="submit"
                        size="icon-sm"
                      >
                        <HugeiconsIcon icon={SendHorizontalIcon} />
                      </InputGroupButton>
                    </InputGroupAddon>
                  </InputGroup>
                </Field>
              )
            }}
          />
        </FieldGroup>
      </form>
    </div>
  )
}
