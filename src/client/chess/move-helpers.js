export function createMovePayload(move) {
  return {
    from: move.from,
    to: move.to,
    promotion: move.promotion || undefined
  };
}

export function isSameSquare(a, b) {
  return a && b && a === b;
}
