import { WebSocketServer } from "ws";
import { Chess } from "chess.js";
import { WS_PORT } from "../shared/constants.js";
import { MESSAGE_TYPES } from "../shared/message-types.js";
import { createRoomId } from "./sessions.js";

const rooms = new Map();
const clients = new Map();

const wss = new WebSocketServer({ port: WS_PORT });

function send(ws, message) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function broadcast(room, message) {
  for (const client of room.clients) {
    send(client, message);
  }
}

function createRoom(ws) {
  const roomId = createRoomId(rooms);
  const room = {
    id: roomId,
    chess: new Chess(),
    clients: new Set([ws])
  };

  rooms.set(roomId, room);
  clients.set(ws, { roomId, color: "w" });
  send(ws, {
    type: MESSAGE_TYPES.ROOM_CREATED,
    roomId,
    color: "w",
    fen: room.chess.fen(),
    history: room.chess.history()
  });
}

function joinRoom(ws, roomId) {
  const room = rooms.get(roomId);
  if (!room) {
    send(ws, { type: MESSAGE_TYPES.ROOM_ERROR, error: "Room not found" });
    return;
  }

  if (room.clients.size >= 2) {
    send(ws, { type: MESSAGE_TYPES.ROOM_ERROR, error: "Room is full" });
    return;
  }

  room.clients.add(ws);
  clients.set(ws, { roomId, color: "b" });
  send(ws, {
    type: MESSAGE_TYPES.ROOM_JOINED,
    roomId,
    color: "b",
    fen: room.chess.fen(),
    history: room.chess.history()
  });
  broadcast(room, {
    type: MESSAGE_TYPES.STATE,
    roomId,
    fen: room.chess.fen(),
    history: room.chess.history()
  });
}

function handleMove(ws, payload) {
  const client = clients.get(ws);
  if (!client) {
    return;
  }

  const room = rooms.get(client.roomId);
  if (!room || room.chess.turn() !== client.color) {
    return;
  }

  let move = null;
  try {
    move = room.chess.move(payload.move);
  } catch {
    move = null;
  }

  if (!move) {
    send(ws, { type: MESSAGE_TYPES.ROOM_ERROR, error: "Illegal move" });
    return;
  }

  broadcast(room, {
    type: MESSAGE_TYPES.MOVE_ACCEPTED,
    roomId: room.id,
    move: {
      from: move.from,
      to: move.to,
      promotion: move.promotion
    },
    fen: room.chess.fen(),
    history: room.chess.history()
  });
}

function handleClose(ws) {
  const client = clients.get(ws);
  clients.delete(ws);

  if (!client) {
    return;
  }

  const room = rooms.get(client.roomId);
  if (!room) {
    return;
  }

  room.clients.delete(ws);
  broadcast(room, { type: MESSAGE_TYPES.PEER_LEFT, roomId: room.id });

  if (room.clients.size === 0) {
    rooms.delete(room.id);
  }
}

wss.on("connection", (ws) => {
  ws.on("message", (data) => {
    let payload;
    try {
      payload = JSON.parse(data.toString());
    } catch {
      return;
    }

    if (payload.type === MESSAGE_TYPES.CREATE_ROOM) {
      createRoom(ws);
    }

    if (payload.type === MESSAGE_TYPES.JOIN_ROOM) {
      joinRoom(ws, String(payload.roomId || "").toUpperCase());
    }

    if (payload.type === MESSAGE_TYPES.MOVE) {
      handleMove(ws, payload);
    }
  });

  ws.on("close", () => handleClose(ws));
});

console.log(`Kaiju Chess WebSocket server running on ws://localhost:${WS_PORT}`);
