import { useForm, useSelector } from "@tanstack/react-form"
import { useRef, useState } from "react"

import { useEditProfileMutation } from "@/features/users/hooks/use-edit-profile-mutation"
import { useObjectUrl } from "@/hooks/use-object-url"
import {
  editProfileFormSchema,
  type AuthUserReturn,
  type EditProfileFormInput,
} from "@workspace/shared"
import { getFirstTwoInitials, getUserText } from "@workspace/shared/utils"
import { Button } from "@workspace/ui/components/button"
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import AvatarInput from "./avatar-input"

interface EditProfileFormProps {
  user: AuthUserReturn
  onSuccess?: () => void
}

export default function EditProfileForm({
  user,
  onSuccess,
}: EditProfileFormProps) {
  const [removeAvatar, setRemoveAvatar] = useState(false)
  const { mutate, isPending } = useEditProfileMutation()

  const form = useForm({
    defaultValues: {
      displayName: user.profileInfo.displayName ?? "",
      bio: user.profileInfo.bio ?? "",
      avatar: undefined,
    } as EditProfileFormInput,
    validators: {
      onSubmit: editProfileFormSchema,
    },
    onSubmit: ({ value }) => {
      mutate(
        {
          ...value,
          ...(removeAvatar &&
            user.profileInfo.avatarUrl && {
              removeAvatar: String(removeAvatar),
            }),
        },
        {
          onSuccess: () => {
            onSuccess?.()
          },
        }
      )
    },
  })

  const avatarFile = useSelector(form.store, (state) => state.values.avatar)
  const objectUrl = useObjectUrl(avatarFile)
  const preview = removeAvatar
    ? undefined
    : (objectUrl ?? user.profileInfo.avatarUrl ?? undefined)

  const avatarInputRef = useRef<HTMLInputElement>(null)

  const handleClick = () => {
    avatarInputRef.current?.click()
  }

  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        form.handleSubmit()
      }}
    >
      <DialogHeader>
        <DialogTitle>Edit profile</DialogTitle>
        <DialogDescription>
          Make changes to your profile here. Click save when you&apos;re done.
        </DialogDescription>
      </DialogHeader>
      <FieldGroup>
        <form.Field
          name="avatar"
          children={(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Avatar</FieldLabel>
                <AvatarInput
                  fallback={getFirstTwoInitials(
                    getUserText({
                      username: user.username,
                      displayName: user.profileInfo.displayName,
                    })
                  )}
                  onChangeAvatar={handleClick}
                  onRemoveAvatar={() => {
                    field.handleChange(undefined)
                    setRemoveAvatar(true)
                  }}
                  src={preview}
                  id={field.name}
                  name={field.name}
                  ref={avatarInputRef}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      field.handleChange(file)
                    }
                  }}
                  aria-invalid={isInvalid}
                />
                <FieldDescription>
                  Upload a PNG or JPG under 8MB.
                </FieldDescription>
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        />
        <form.Field
          name="displayName"
          children={(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Display Name</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={isInvalid}
                  placeholder={user.username ?? undefined}
                  autoComplete="off"
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        />
        <form.Field
          name="bio"
          children={(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Bio</FieldLabel>
                <Textarea
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={isInvalid}
                  autoComplete="off"
                />
                <FieldDescription className="text-right tabular-nums">
                  {field.state.value.length} / 250
                </FieldDescription>
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        />
      </FieldGroup>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <Button loading={isPending} type="submit">
          Save changes
        </Button>
      </DialogFooter>
    </form>
  )
}
