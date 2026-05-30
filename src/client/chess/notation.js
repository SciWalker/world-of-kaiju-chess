const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

export function squareFromCoords(fileIndex, rankIndex) {
  return `${FILES[fileIndex]}${rankIndex + 1}`;
}

export function coordsFromSquare(square) {
  return {
    file: FILES.indexOf(square[0]),
    rank: Number(square[1]) - 1
  };
}

export function needsPromotion(piece, targetSquare) {
  if (!piece || piece.type !== "p") {
    return false;
  }

  return piece.color === "w" ? targetSquare.endsWith("8") : targetSquare.endsWith("1");
}
