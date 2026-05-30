import { DEFAULT_ROOM_ID_LENGTH } from "../shared/constants.js";

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function createRoomId(existingRooms) {
  let roomId = "";

  do {
    roomId = Array.from({ length: DEFAULT_ROOM_ID_LENGTH }, () => {
      return CHARS[Math.floor(Math.random() * CHARS.length)];
    }).join("");
  } while (existingRooms.has(roomId));

  return roomId;
}
