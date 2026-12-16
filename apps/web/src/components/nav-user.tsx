import { useLogout } from "@/features/auth/hooks/use-logout"
import {
  ChevronsDownUpIcon,
  Logout01Icon,
  PencilEdit01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useState } from "react"

import EditProfileDialog from "@/features/users/components/edit-profile-dialog"
import type { AuthUserReturn } from "@workspace/shared"
import { getFirstTwoInitials, getUserText } from "@workspace/shared/utils"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar"

export default function NavUser({ user }: { user: AuthUserReturn }) {
  const [isMenuOpen, setMenuOpen] = useState(false)
  const [isProfileOpen, setProfileOpen] = useState(false)

  const userText = getUserText({
    username: user.username,
    displayName: user.profileInfo.displayName,
  })
  const avatarUrl = user.profileInfo.avatarUrl ?? undefined
  const userInitials = getFirstTwoInitials(userText)

  const logout = useLogout()

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenuTrigger isOpen={isMenuOpen} onOpenChange={setMenuOpen}>
          <SidebarMenuButton
            size="lg"
            className="data-pressed:bg-sidebar-accent data-pressed:text-sidebar-accent-foreground"
          >
            <Avatar>
              {avatarUrl && <AvatarImage src={avatarUrl} alt={userText} />}
              <AvatarFallback>{userInitials}</AvatarFallback>
            </Avatar>
            <UserDetails
              displayName={user.profileInfo.displayName}
              username={user.username}
            />
            <HugeiconsIcon icon={ChevronsDownUpIcon} />
          </SidebarMenuButton>
          <DropdownMenu placement="end" className="min-w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal text-popover-foreground">
                <div className="flex items-center justify-between px-1 py-1.5">
                  <div className="flex items-center gap-2 text-left text-sm">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={avatarUrl} alt={userText} />
                      <AvatarFallback>{userInitials}</AvatarFallback>
                    </Avatar>
                    <UserDetails
                      displayName={user.profileInfo.displayName}
                      username={user.username}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Edit profile"
                    onPress={() => {
                      setMenuOpen(false)
                      setProfileOpen(true)
                    }}
                  >
                    <HugeiconsIcon icon={PencilEdit01Icon} />
                  </Button>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem onAction={logout}>
                <HugeiconsIcon icon={Logout01Icon} />
                Log out
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenu>
        </DropdownMenuTrigger>
        <EditProfileDialog
          user={user}
          isOpen={isProfileOpen}
          onOpenChange={setProfileOpen}
        />
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

function UserDetails({
  displayName,
  username,
}: {
  displayName: string | null
  username: string
}) {
  return (
    <div className="grid flex-1 text-left text-sm leading-tight">
      {displayName ? (
        <>
          <span className="truncate font-medium">{displayName}</span>
          <span className="truncate text-xs">@{username}</span>
        </>
      ) : (
        <span className="truncate font-medium">@{username}</span>
      )}
    </div>
  )
}
