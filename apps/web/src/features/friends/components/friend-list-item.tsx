import { useStartOrGetConversationMutation } from "@/features/conversations/hooks/use-start-or-get-conversation-mutation"
import {
  MessageIcon,
  MoreVerticalIcon,
  UserRemoveIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Link, useNavigate } from "@tanstack/react-router"
import { useState } from "react"

import type { FriendsResponse } from "@workspace/shared"
import { getFirstTwoInitials, getUserText } from "@workspace/shared/utils"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"
import UnfriendAlertDialog from "./unfriend-alert-dialog"

export default function FriendListItem({
  id,
  username,
  profileInfo,
  conversationId,
}: FriendsResponse) {
  const { mutate: startConversation, isPending: isStartingConversation } =
    useStartOrGetConversationMutation()
  const navigate = useNavigate()
  const [isUnfriendDialogOpen, setIsUnfriendDialogOpen] = useState(false)

  const handleStartConversation = () => {
    startConversation(
      { toUserId: id },
      {
        onSuccess: ({ id }) => {
          navigate({
            to: "/$conversationId",
            params: { conversationId: id },
          })
        },
      }
    )
  }

  const userText = getUserText({
    username,
    displayName: profileInfo.displayName,
  })

  return (
    <Item variant="outline">
      <ItemMedia>
        <Avatar>
          <AvatarImage
            src={profileInfo.avatarUrl ?? undefined}
            alt={userText}
          />
          <AvatarFallback>{getFirstTwoInitials(userText)}</AvatarFallback>
        </Avatar>
      </ItemMedia>
      <ItemContent>
        <ItemTitle>
          <span className="font-bold">
            {profileInfo.displayName ?? `@${username}`}
          </span>
          {profileInfo.displayName && (
            <span className="text-muted-foreground">@{username}</span>
          )}
        </ItemTitle>
        <ItemDescription>Online status</ItemDescription>
      </ItemContent>
      <ItemActions>
        {conversationId ? (
          <Link
            to="/$conversationId"
            params={{ conversationId }}
            className={buttonVariants({ variant: "secondary" })}
          >
            <HugeiconsIcon data-icon="inline-start" icon={MessageIcon} />
            Message
          </Link>
        ) : (
          <Button
            variant="secondary"
            loading={isStartingConversation}
            onClick={handleStartConversation}
          >
            <HugeiconsIcon data-icon="inline-start" icon={MessageIcon} />
            Message
          </Button>
        )}
        <DropdownMenuTrigger>
          <Button size="icon" variant="ghost">
            <HugeiconsIcon data-icon="inline-start" icon={MoreVerticalIcon} />
          </Button>
          <DropdownMenu>
            <DropdownMenuGroup>
              <DropdownMenuItem
                variant="destructive"
                onAction={() => setIsUnfriendDialogOpen(true)}
              >
                <HugeiconsIcon icon={UserRemoveIcon} />
                Unfriend
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenu>
        </DropdownMenuTrigger>
        <UnfriendAlertDialog
          user={{
            id,
            username,
            displayName: profileInfo.displayName ?? undefined,
          }}
          isOpen={isUnfriendDialogOpen}
          onOpenChange={setIsUnfriendDialogOpen}
        />
      </ItemActions>
    </Item>
  )
}
