import {
  useMutationState,
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { getRouteApi } from "@tanstack/react-router"
import { useMemo, useState } from "react"
import { useOnInView } from "react-intersection-observer"

import { useNow } from "@/hooks/use-now"
import { getDateDistance } from "@/utils/date"
import { RefreshCcwIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { getFirstTwoInitials, getUserText } from "@workspace/shared/utils"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Bubble, BubbleContent } from "@workspace/ui/components/bubble"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from "@workspace/ui/components/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@workspace/ui/components/message-scroller"
import { Spinner } from "@workspace/ui/components/spinner"
import type { SendMessageParams } from "../api"
import { useRetrySendMessage } from "../hooks/use-retry-send-message"
import MessageAttachment from "./message-attachment"

const route = getRouteApi("/_authed/$conversationId")

export default function ConversationMessages() {
  const [root, setRoot] = useState<HTMLDivElement | null>(null)
  const context = route.useRouteContext()
  const { conversationId } = route.useParams()
  const { data: me } = useSuspenseQuery(context.meQueryOptions)
  const { data: conversation } = useSuspenseQuery(
    context.conversationQueryOptions
  )
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useSuspenseInfiniteQuery(context.messagesQueryOptions)

  const ref = useOnInView(
    (inView) => {
      if (inView && hasNextPage && !isFetchingNextPage) {
        fetchNextPage()
      }
    },
    { root, rootMargin: "200px 0px 0px 0px" }
  )

  const messages = useMemo(
    () => data.pages.flatMap((page) => page.data).reverse(),
    [data.pages]
  )

  const optimisticMessages = useMutationState({
    filters: {
      mutationKey: ["sendMessage"],
      predicate: (mutation) =>
        (mutation.state.status === "pending" ||
          mutation.state.status === "error") &&
        (mutation.state.variables as SendMessageParams).conversationId ===
          conversationId,
    },
    select: (mutation) => ({
      ...(mutation.state.variables as SendMessageParams),
      status: mutation.state.status,
      submittedAt: mutation.state.submittedAt,
    }),
  })

  const messageIds = new Set(messages.map((message) => message.id))
  const pendingMessages = optimisticMessages.filter(
    (message) => !message.id || !messageIds.has(message.id)
  )

  const timeline = [
    ...messages.map((message) => ({
      type: "sent" as const,
      timestamp: new Date(message.createdAt).getTime(),
      message,
    })),

    ...pendingMessages.map((message) => ({
      type: "optimistic" as const,
      timestamp: message.submittedAt,
      message,
    })),
  ].sort((a, b) => a.timestamp - b.timestamp)

  const timelineRows = timeline.map((item, index) => ({
    item,
    id:
      item.type === "sent"
        ? item.message.id
        : (item.message.id ?? `pending-${item.message.submittedAt}`),
    senderId: item.type === "sent" ? item.message.sender.id : me.id,
    isMostRecent: index === timeline.length - 1,
  }))

  const messageGroups: Array<{
    key: string
    senderId: number
    rows: Array<(typeof timelineRows)[number]>
  }> = []

  for (const row of timelineRows) {
    const group = messageGroups[messageGroups.length - 1]

    if (group?.senderId === row.senderId) {
      group.rows.push(row)
    } else {
      messageGroups.push({
        key: row.id,
        senderId: row.senderId,
        rows: [row],
      })
    }
  }

  const { handleRetry } = useRetrySendMessage()

  return (
    <div className="flex min-h-0 flex-1">
      {messages.length === 0 && pendingMessages.length === 0 ? (
        <Empty className="flex-1">
          <EmptyHeader>
            <EmptyTitle>No messages yet</EmptyTitle>
            <EmptyDescription>
              Send a message to start the conversation.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <MessageScrollerProvider autoScroll>
          <MessageScroller>
            <MessageScrollerViewport ref={setRoot}>
              <MessageScrollerContent className="justify-end px-4 pb-4">
                {messageGroups.map((group) => (
                  <MessageScrollerItem
                    key={group.key}
                    messageId={group.rows[group.rows.length - 1]?.id}
                  >
                    <MessageGroup>
                      {group.rows.map((row, index) => {
                        const isFirst = index === 0
                        const isLast = index === group.rows.length - 1

                        if (row.item.type === "sent") {
                          const message = row.item.message
                          const senderText = getUserText({
                            username: message.sender.username,
                            displayName: message.sender.profileInfo.displayName,
                          })
                          const isOwn = message.sender.id === me.id

                          return (
                            <Message
                              key={row.id}
                              align={isOwn ? "end" : "start"}
                            >
                              {!isOwn &&
                                (isLast ? (
                                  <MessageAvatar>
                                    <Avatar size="sm">
                                      <AvatarImage
                                        src={
                                          message.sender.profileInfo
                                            .avatarUrl ?? undefined
                                        }
                                        alt={senderText}
                                      />
                                      <AvatarFallback>
                                        {getFirstTwoInitials(senderText)}
                                      </AvatarFallback>
                                    </Avatar>
                                  </MessageAvatar>
                                ) : (
                                  <MessageAvatar />
                                ))}
                              <MessageContent>
                                {!isOwn &&
                                  isFirst &&
                                  conversation.type === "group" && (
                                    <MessageHeader>{senderText}</MessageHeader>
                                  )}
                                {message.attachments.map((attachment) => (
                                  <MessageAttachment
                                    key={attachment.id}
                                    img={attachment.url}
                                    width={attachment.width ?? undefined}
                                    height={attachment.height ?? undefined}
                                  />
                                ))}
                                {message.content && (
                                  <Bubble
                                    variant={isOwn ? "default" : "secondary"}
                                    align={isOwn ? "end" : "start"}
                                  >
                                    <BubbleContent>
                                      {message.content}
                                    </BubbleContent>
                                  </Bubble>
                                )}
                                {isOwn && row.isMostRecent && (
                                  <SentFooter createdAt={message.createdAt} />
                                )}
                              </MessageContent>
                            </Message>
                          )
                        }

                        const msg = row.item.message

                        return (
                          <Message key={row.id} align="end">
                            <MessageContent>
                              {msg.attachments.map((attachment, i) => (
                                <MessageAttachment key={i} img={attachment} />
                              ))}
                              {msg.content && (
                                <Bubble variant="default" align="end">
                                  <BubbleContent>{msg.content}</BubbleContent>
                                </Bubble>
                              )}

                              {msg.status === "error" && (
                                <MessageFooter className="gap-2">
                                  <span className="font-normal text-destructive">
                                    Couldn't send
                                  </span>
                                  <Button
                                    variant="ghost"
                                    size="icon-xs"
                                    aria-label="Retry"
                                    onPress={() => handleRetry(msg)}
                                  >
                                    <HugeiconsIcon icon={RefreshCcwIcon} />
                                  </Button>
                                </MessageFooter>
                              )}
                            </MessageContent>
                          </Message>
                        )
                      })}
                    </MessageGroup>
                  </MessageScrollerItem>
                ))}

                {hasNextPage && (
                  <div className="relative order-first grid h-8 place-items-center">
                    <div
                      ref={ref}
                      className="absolute inset-x-0 top-0 h-px"
                      aria-hidden
                    />
                    {isFetchingNextPage && <Spinner className="size-5" />}
                  </div>
                )}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton />
          </MessageScroller>
        </MessageScrollerProvider>
      )}
    </div>
  )
}

function SentFooter({ createdAt }: { createdAt: string }) {
  const now = useNow()
  const sentAt = new Date(createdAt)
  const isMoreThanMinuteAgo = Math.abs(now - sentAt.getTime()) >= 60 * 1000
  const isMoreThanWeekAgo =
    Math.abs(now - sentAt.getTime()) >= 7 * 24 * 60 * 60 * 1000

  return (
    <MessageFooter>
      Sent{" "}
      {isMoreThanMinuteAgo && !isMoreThanWeekAgo && (
        <>{getDateDistance(sentAt, new Date(now))} ago</>
      )}
    </MessageFooter>
  )
}
