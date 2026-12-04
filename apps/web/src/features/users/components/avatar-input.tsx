import { PencilEditIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { InputHTMLAttributes, RefAttributes } from "react"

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
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

interface AvatarInputProps
  extends
    Omit<
      InputHTMLAttributes<HTMLInputElement>,
      "type" | "accept" | "className"
    >,
    RefAttributes<HTMLInputElement> {
  src?: string
  fallback?: string
  onChangeAvatar: () => void
  onRemoveAvatar?: () => void
}

export default function AvatarInput({
  src,
  fallback,
  onChangeAvatar,
  onRemoveAvatar,
  ...props
}: AvatarInputProps) {
  return (
    <div className="max-h-[56px]">
      <DropdownMenuTrigger>
        <Button variant="ghost" className="group size-14 rounded-full">
          <Avatar className="size-14">
            {src && <AvatarImage src={src} />}
            <AvatarFallback>{fallback}</AvatarFallback>
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
              <HugeiconsIcon icon={PencilEditIcon} className="size-5" />
            </div>
          </Avatar>
        </Button>
        <DropdownMenu placement="right" offset={10}>
          <DropdownMenuGroup>
            <DropdownMenuItem onAction={() => onChangeAvatar?.()}>
              Change
            </DropdownMenuItem>
            {onRemoveAvatar && (
              <DropdownMenuItem
                variant="destructive"
                onAction={() => onRemoveAvatar()}
              >
                Remove
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
        </DropdownMenu>
      </DropdownMenuTrigger>

      <input
        {...props}
        className="hidden"
        type="file"
        accept="image/png, image/jpeg"
      />
    </div>
  )
}
