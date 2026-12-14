import { Server } from "socket.io";
import { Server as HttpServer } from "http";

<<<<<<< HEAD
import { verifyInterviewAccess } from "../services/interviewAccess";
import { ApiError } from "../utils/ErrorHandling.ts/APIError";
import { verifyAccessToken } from "../utils/token.util";
import { chatRoom, publishPresence, registerChatEvents } from "./chatSocket";

let io: Server | null = null;

const userSockets = new Map<string, Set<string>>();
const isOnline = (userId: string) => userSockets.has(userId);
const interviewRoom = (roomId: string) => `interview:${roomId}`;
=======
let io: Server | null = null;

const userSocketMap: Record<string, string> = {};
const socketUserMap: Record<string, string> = {};
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39

// ADDED: per-room whiteboard cache, so a user who joins/refreshes
// gets the current board instead of a blank one. Declared at module
// scope (not inside the connection handler) so it persists across connections.
const whiteboardState: Record<string, any[]> = {};

export const getReceiverSocketId = (receiverId: string): string | undefined => {
<<<<<<< HEAD
  return Array.from(userSockets.get(receiverId) ?? []).at(-1);
=======
  return userSocketMap[receiverId];
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
};

const getAllowedOrigins = (): string[] => {
  const rawOrigins = process.env.CLIENT_URL || "http://localhost:5173";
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

<<<<<<< HEAD
  const server = io;
  server.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (typeof token !== "string") throw new Error("Missing token");
      const claims = verifyAccessToken(token);
      if (typeof claims !== "object" || typeof claims._id !== "string" || !/^[a-f0-9]{24}$/i.test(claims._id)) {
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
        if (activeInterview === room) return;
        if (activeInterview) await socket.leave(activeInterview);
        await socket.join(room);
        activeInterview = room;
        socket.emit("joined-room", { roomId });
        socket.to(room).emit("user-joined", { id: userId });
      } catch (error) {
        socket.emit("interview-access-denied", {
          message: error instanceof ApiError ? error.message : "Could not join the interview. Please try again.",
        });
      } finally {
        joiningInterview = false;
      }
    });

    function interviewPeerSocket(id: unknown) {
      if (!activeInterview || !socket.rooms.has(activeInterview) || typeof id !== "string" || id === userId) return;
      const members = server.sockets.adapter.rooms.get(activeInterview);
      return Array.from(userSockets.get(id) ?? []).reverse().find(socketId => members?.has(socketId));
    }

    socket.on("join-videoCall", (data) => {
      const socketId = interviewPeerSocket(data?.id);
      if (socketId) socket.to(socketId).emit("incomming-call", { from: userId, offer: data.offer });
    });

    socket.on("call-accepted", (data) => {
      const socketId = interviewPeerSocket(data?.Id);
      if (socketId) socket.to(socketId).emit("call-accepted", { ans: data.ans });
    });

    socket.on("ice-candidate", (data) => {
      const socketId = interviewPeerSocket(data?.id);
      if (socketId) socket.to(socketId).emit("ice-candidate", { candidate: data.candidate });
=======
  io.on("connection", (socket) => {
    const userId = socket.handshake.query.userId as string;
    console.log(`[Socket] User ${userId} connected`, socket.id);

    if (userId) {
      userSocketMap[userId] = socket.id;
      socketUserMap[socket.id] = userId;
    }

    io!.emit("getOnlineUsers", Object.keys(userSocketMap));

    socket.on("join-room", (data) => {
      const { roomId } = data;
      const id = socketUserMap[socket.id];
      console.log("User", id, "joined room", roomId);
      socket.join(roomId);
      socket.emit("joined-room", { roomId });
      socket.broadcast.to(roomId).emit("user-joined", { id });
    });

    socket.on("join-videoCall", (data) => {
      const { id, offer } = data;
      const socketId = userSocketMap[id];
      const from = socketUserMap[socket.id];

      if (!socketId) {
        console.log(`User ${id} is not online, cannot deliver offer`);
        return;
      }

      console.log(`User ${from} sending offer to ${id}`);
      socket.to(socketId).emit("incomming-call", { from, offer });
    });

    socket.on("call-accepted", (data) => {
      const { Id, ans } = data;
      const socketId = userSocketMap[Id];
      if (!socketId) {
        console.log(`User ${Id} is not online, cannot deliver answer`);
        return;
      }
      socket.to(socketId).emit("call-accepted", { ans });
    });

    socket.on("ice-candidate", (data) => {
      const { id, candidate } = data;
      const socketId = userSocketMap[id];
      if (!socketId) return;
      socket.to(socketId).emit("ice-candidate", { candidate });
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
    });

    // ADDED: relay whiteboard changes to everyone else in the room,
    // and cache the latest full state for late joiners
    socket.on("whiteboard-update", (data) => {
<<<<<<< HEAD
      const { roomId, elements } = data ?? {};
      if (typeof roomId !== "string" || !socket.rooms.has(interviewRoom(roomId)) || !Array.isArray(elements)) return;
      whiteboardState[roomId] = elements;
      socket.to(interviewRoom(roomId)).emit("whiteboard-update", { elements });
=======
      const { roomId, elements } = data;
      if (!roomId) return;
      whiteboardState[roomId] = elements;
      socket.to(roomId).emit("whiteboard-update", { elements });
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
    });

    // ADDED: send back whatever's cached for this room (empty array if nothing yet)
    socket.on("whiteboard-request-sync", (data) => {
<<<<<<< HEAD
      const roomId = data?.roomId;
      if (typeof roomId !== "string" || !socket.rooms.has(interviewRoom(roomId))) return;
=======
      const { roomId } = data;
      if (!roomId) return;
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
      const elements = whiteboardState[roomId] ?? [];
      socket.emit("whiteboard-sync", { elements });
    });

    socket.on("disconnect", () => {
<<<<<<< HEAD
      sockets.delete(socket.id);
      if (sockets.size === 0) {
        userSockets.delete(userId);
        void publishPresence(server, userId, false, isOnline);
=======
      console.log(`[Socket] User ${userId} disconnected`, socket.id);
      if (userId) {
        delete socketUserMap[socket.id];
        delete userSocketMap[userId];
        io!.emit("getOnlineUsers", Object.keys(userSocketMap));
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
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
