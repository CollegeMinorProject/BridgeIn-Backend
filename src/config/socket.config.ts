import { Server } from "socket.io";
import { Server as HttpServer } from "http";

import { verifyInterviewAccess } from "../services/interviewAccess";
import { ApiError } from "../utils/ErrorHandling.ts/APIError";
import { verifyAccessToken } from "../utils/token.util";
import { chatRoom, publishPresence, registerChatEvents } from "./chatSocket";

let io: Server | null = null;

const userSockets = new Map<string, Set<string>>();
const isOnline = (userId: string) => userSockets.has(userId);
const interviewRoom = (roomId: string) => `interview:${roomId}`;

// ADDED: per-room whiteboard cache, so a user who joins/refreshes
// gets the current board instead of a blank one. Declared at module
// scope (not inside the connection handler) so it persists across connections.
const whiteboardState: Record<string, any[]> = {};

export function closeInterviewRoom(roomId: string) {
  const room = interviewRoom(roomId);
  io?.to(room).emit("interview-closed");
  io?.in(room).socketsLeave(room);
  delete whiteboardState[roomId];
}

export const getReceiverSocketId = (receiverId: string): string | undefined => {
  return Array.from(userSockets.get(receiverId) ?? []).at(-1);
};

const getAllowedOrigins = (): string[] => {
  const rawOrigins = process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:5173";
  return rawOrigins
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin): origin is string => origin.length > 0);
};

export const initializeSocket = (httpServer: HttpServer): Server => {
  if (io) {
    throw new Error(
      "Socket.io is already initialized. Do not call initializeSocket multiple times.",
    );
  }

  io = new Server(httpServer, {
    cors: {
      origin: getAllowedOrigins(),
      credentials: true,
    },
  });

  const server = io;
  server.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (typeof token !== "string") throw new Error("Missing token");
      const claims = verifyAccessToken(token);
      if (
        typeof claims !== "object" ||
        typeof claims._id !== "string" ||
        !/^[a-f0-9]{24}$/i.test(claims._id)
      ) {
        throw new Error("Invalid token");
      }
      socket.data.userId = claims._id.toLowerCase();
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  server.on("connection", (socket) => {
    const userId: string = socket.data.userId;
    const previous = userSockets.get(userId);
    const sockets = previous ?? new Set<string>();
    sockets.add(socket.id);
    userSockets.set(userId, sockets);
    socket.join(chatRoom(userId));
    registerChatEvents(server, socket, userId, isOnline);
    if (!previous) void publishPresence(server, userId, true, isOnline);

    let activeInterview: string | undefined;
    let joiningInterview = false;

    socket.on("join-room", async (data) => {
      if (joiningInterview) return;
      joiningInterview = true;
      try {
        const roomId = await verifyInterviewAccess(data?.roomId, userId);
        if (!socket.connected) return;
        const room = interviewRoom(roomId);
        if (activeInterview === room && socket.rooms.has(room)) return;
        if (activeInterview) await socket.leave(activeInterview);
        await socket.join(room);
        // A decision can close the room between the access check and the join.
        try {
          await verifyInterviewAccess(roomId, userId);
        } catch (error) {
          await socket.leave(room);
          throw error;
        }
        if (!socket.rooms.has(room)) return;
        activeInterview = room;
        socket.emit("joined-room", { roomId });
        socket.to(room).emit("user-joined", { id: userId });
      } catch (error) {
        socket.emit("interview-access-denied", {
          message:
            error instanceof ApiError
              ? error.message
              : "Could not join the interview. Please try again.",
        });
      } finally {
        joiningInterview = false;
      }
    });

    function interviewPeerSocket(id: unknown) {
      if (
        !activeInterview ||
        !socket.rooms.has(activeInterview) ||
        typeof id !== "string" ||
        id === userId
      )
        return;
      const members = server.sockets.adapter.rooms.get(activeInterview);
      return Array.from(userSockets.get(id) ?? [])
        .reverse()
        .find((socketId) => members?.has(socketId));
    }

    socket.on("join-videoCall", (data) => {
      const socketId = interviewPeerSocket(data?.id);
      if (socketId)
        socket
          .to(socketId)
          .emit("incomming-call", { from: userId, offer: data.offer });
    });

    socket.on("call-accepted", (data) => {
      const socketId = interviewPeerSocket(data?.Id);
      if (socketId)
        socket.to(socketId).emit("call-accepted", { ans: data.ans });
    });

    socket.on("ice-candidate", (data) => {
      const socketId = interviewPeerSocket(data?.id);
      if (socketId)
        socket
          .to(socketId)
          .emit("ice-candidate", { candidate: data.candidate });
    });

    // ADDED: relay whiteboard changes to everyone else in the room,
    // and cache the latest full state for late joiners
    socket.on("whiteboard-update", (data) => {
      const { roomId, elements } = data ?? {};
      if (
        typeof roomId !== "string" ||
        !socket.rooms.has(interviewRoom(roomId)) ||
        !Array.isArray(elements)
      )
        return;
      whiteboardState[roomId] = elements;
      socket.to(interviewRoom(roomId)).emit("whiteboard-update", { elements });
    });

    // ADDED: send back whatever's cached for this room (empty array if nothing yet)
    socket.on("whiteboard-request-sync", (data) => {
      const roomId = data?.roomId;
      if (
        typeof roomId !== "string" ||
        !socket.rooms.has(interviewRoom(roomId))
      )
        return;
      const elements = whiteboardState[roomId] ?? [];
      socket.emit("whiteboard-sync", { elements });
    });

    socket.on("disconnect", () => {
      sockets.delete(socket.id);
      if (sockets.size === 0) {
        userSockets.delete(userId);
        void publishPresence(server, userId, false, isOnline);
      }
    });
  });

  return io;
};

export const getIO = (): Server => {
  if (!io) {
    throw new Error(
      "Socket.io has not been initialized. Call initializeSocket first.",
    );
  }
  return io;
};
