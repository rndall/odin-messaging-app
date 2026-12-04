import { type AuthUserReturn } from "@workspace/shared"
import {
  Dialog,
  type DialogTriggerPrimitiveProps,
} from "@workspace/ui/components/dialog"
import EditProfileForm from "./edit-profile-form"

interface EditProfileDialogProps extends Pick<
  DialogTriggerPrimitiveProps,
  "isOpen" | "onOpenChange"
> {
  user: AuthUserReturn
}

export default function EditProfileDialog({
  isOpen,
  onOpenChange,
  user,
}: EditProfileDialogProps) {
  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange}>
      <EditProfileForm user={user} onSuccess={() => onOpenChange?.(false)} />
    </Dialog>
  )
}
