import { coordsFromSquare, squareFromCoords } from "../chess/notation.js";

export const SQUARE_SIZE = 1.25;
export const BOARD_OFFSET = ((8 - 1) * SQUARE_SIZE) / 2;

export function squareToPosition(square) {
  const { file, rank } = coordsFromSquare(square);

  return {
    x: file * SQUARE_SIZE - BOARD_OFFSET,
    y: 0,
    z: rank * SQUARE_SIZE - BOARD_OFFSET
  };
}

export function positionToSquare(point) {
  const file = Math.floor((point.x + BOARD_OFFSET + SQUARE_SIZE / 2) / SQUARE_SIZE);
  const rank = Math.floor((point.z + BOARD_OFFSET + SQUARE_SIZE / 2) / SQUARE_SIZE);

  if (file < 0 || file > 7 || rank < 0 || rank > 7) {
    return null;
  }

  return squareFromCoords(file, rank);
}
