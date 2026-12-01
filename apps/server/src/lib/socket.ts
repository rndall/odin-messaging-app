import type { Server as HTTPServer } from "node:http"
import { Server, type Socket as SocketIOSocket } from "socket.io"

import {
  type ClientToServerEvents,
  type InterServerEvents,
  type ServerToClientEvents,
  type SocketData,
} from "@workspace/shared"
import { registerConversationHandlers } from "../events/conversations.ts"
import { registerMessageHandlers } from "../events/messages.ts"
import { authenticateSocket } from "../middlewares/socket.ts"

export type Socket = SocketIOSocket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>

export type SocketServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>

export const setupSocket = (server: HTTPServer): SocketServer => {
  const io = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(server, {
    cors: {
      origin: ["https://hoppscotch.io", "http://localhost:5173"],
    },
  })

  io.use(authenticateSocket)

  io.on("connection", (socket) => {
    registerConversationHandlers(socket)
    registerMessageHandlers(io, socket)

    console.log("CONNECTED:", socket.id)
  })

  return io
}
