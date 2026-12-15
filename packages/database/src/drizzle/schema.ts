import { defineRelations, sql } from "drizzle-orm"
import {
  check,
  index,
  integer,
  pgEnum,
  primaryKey,
  snakeCase,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"

import { conversationTypes } from "@workspace/shared"

export const users = snakeCase.table("users", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  username: varchar({ length: 32 }).notNull().unique(),
  passwordHash: text().notNull(),
})

export const profileInfo = snakeCase.table("profile_info", {
  userId: integer()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  displayName: varchar({ length: 128 }),
  avatarUrl: text(),
  avatarPath: text(),
  bio: varchar({ length: 250 }),
})

export const friendshipStatusEnum = pgEnum("friendship_status", [
  "pending",
  "accepted",
])

export const friendships = snakeCase.table(
  "friendships",
  {
    userAId: integer()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userBId: integer()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    requestedById: integer()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: friendshipStatusEnum().notNull().default("pending"),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    respondedAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.userAId, t.userBId] }),
    check("friendship_ordered_pair", sql`${t.userAId} < ${t.userBId}`),
    check(
      "friendship_requester_in_pair",
      sql`${t.requestedById} IN (${t.userAId}, ${t.userBId})`
    ),
    index("friendships_user_b_idx").on(t.userBId),
  ]
)

export const messages = snakeCase.table(
  "messages",
  {
    id: uuid().primaryKey().defaultRandom(),
    content: varchar({ length: 250 }),
    senderId: integer()
      .notNull()
      .references(() => users.id),
    conversationId: uuid()
      .notNull()
      .references(() => conversations.id),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    editedAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    index("messages_conversation_id_idx").on(
      t.conversationId,
      t.createdAt,
      t.id
    ),
  ]
)

export const messageAttachments = snakeCase.table(
  "message_attachments",
  {
    id: uuid().primaryKey().defaultRandom(),
    messageId: uuid()
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    path: text().notNull(),
    mimeType: varchar({ length: 100 }).notNull(),
    size: integer().notNull(),
    width: integer(),
    height: integer(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("message_attachments_message_id_idx").on(t.messageId)]
)

export const conversationTypeEnum = pgEnum(
  "conversation_type",
  conversationTypes
)

export const conversations = snakeCase.table(
  "conversations",
  {
    id: uuid().primaryKey().defaultRandom(),
    type: conversationTypeEnum().notNull(),
    name: varchar({ length: 128 }),
    directKey: varchar({ length: 32 }).unique(),
  },
  (t) => [
    check(
      "direct_key_matches_type",
      sql`(${t.type} = 'direct') = (${t.directKey} IS NOT NULL)`
    ),
  ]
)

export const usersToConversations = snakeCase.table(
  "users_to_conversations",
  {
    userId: integer()
      .notNull()
      .references(() => users.id),
    conversationId: uuid()
      .notNull()
      .references(() => conversations.id),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.conversationId] }),
    index("users_to_conversations_composite_idx").on(
      t.userId,
      t.conversationId
    ),
  ]
)

export const relations = defineRelations(
  {
    users,
    profileInfo,
    messages,
    conversations,
    usersToConversations,
    messageAttachments,
    friendships,
  },
  (r) => ({
    users: {
      profileInfo: r.one.profileInfo({
        from: r.users.id,
        to: r.profileInfo.userId,
        optional: false,
      }),
      conversations: r.many.conversations({
        from: r.users.id.through(r.usersToConversations.userId),
        to: r.conversations.id.through(r.usersToConversations.conversationId),
      }),
      messages: r.many.messages(),
    },

    messages: {
      sender: r.one.users({
        from: r.messages.senderId,
        to: r.users.id,
        optional: false,
      }),
      conversation: r.one.conversations({
        from: r.messages.conversationId,
        to: r.conversations.id,
        optional: false,
      }),
      attachments: r.many.messageAttachments(),
    },

    conversations: {
      users: r.many.users(),
      messages: r.many.messages(),
    },

    messageAttachments: {
      message: r.one.messages({
        from: r.messageAttachments.messageId,
        to: r.messages.id,
        optional: false,
      }),
    },

    friendships: {
      userA: r.one.users({
        from: r.friendships.userAId,
        to: r.users.id,
        optional: false,
      }),
      userB: r.one.users({
        from: r.friendships.userBId,
        to: r.users.id,
        optional: false,
      }),
    },
  })
)
