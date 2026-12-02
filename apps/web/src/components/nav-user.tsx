import { useLogout } from "@/features/auth/hooks/use-logout"
import {
  ChevronsDownUpIcon,
  Logout01Icon,
  PencilEdit01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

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
  const userText = getUserText({
    username: user.username,
    displayName: user.profileInfo?.displayName ?? null,
  })
  const avatarUrl = user.profileInfo?.avatarUrl ?? undefined
  const userInitials = getFirstTwoInitials(userText)

  const logout = useLogout()

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenuTrigger>
          <SidebarMenuButton
            size="lg"
            className="data-pressed:bg-sidebar-accent data-pressed:text-sidebar-accent-foreground"
          >
            <Avatar>
              <AvatarImage src={avatarUrl} alt={userText} />
              <AvatarFallback>{userInitials}</AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{user.username}</span>
              <span className="truncate text-xs">
                {user.profileInfo?.displayName}
              </span>
            </div>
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
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-medium">
                        {user.username}
                      </span>
                      <span className="truncate text-xs">
                        {user.profileInfo?.displayName}
                      </span>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon-sm">
                    <HugeiconsIcon icon={PencilEdit01Icon} />
                  </Button>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem onPress={logout}>
                <HugeiconsIcon icon={Logout01Icon} />
                Log out
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenu>
        </DropdownMenuTrigger>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
