import { UserMinus02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { ComponentProps } from "react"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import { Button } from "@workspace/ui/components/button"
import { useUnfriendMutation } from "../hooks/use-unfriend-mutation"

type UnfriendAlertDialogProps = Required<
  Pick<ComponentProps<typeof AlertDialog>, "isOpen" | "onOpenChange">
> & {
  user: {
    id: number
    username: string
    displayName?: string
  }
}

export default function UnfriendAlertDialog({
  user,
  isOpen,
  onOpenChange,
}: UnfriendAlertDialogProps) {
  const {
    mutate: unfriend,
    isPending: isUnfriending,
    error,
    reset,
  } = useUnfriendMutation()

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      reset()
    }
    onOpenChange(open)
  }

  const handleUnfriend = () => {
    unfriend(user.id, {
      onSuccess: () => onOpenChange(false),
    })
  }

  const userText = user.displayName ?? `@${user.username}`

  return (
    <AlertDialog isOpen={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialogHeader>
        <AlertDialogMedia className="bg-destructive/50">
          <HugeiconsIcon icon={UserMinus02Icon} />
        </AlertDialogMedia>
        <AlertDialogTitle>Remove {userText}?</AlertDialogTitle>
        <AlertDialogDescription>
          This will remove {user.displayName} @{user.username} from your friends
          list. You can send a new friend request later if you change your mind.
          {error && <p className="text-destructive">{error.message}</p>}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <Button
          variant="destructive"
          loading={isUnfriending}
          onPress={handleUnfriend}
        >
          Remove friend
        </Button>
      </AlertDialogFooter>
    </AlertDialog>
  )
}
