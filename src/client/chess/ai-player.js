import { Chess } from "chess.js";

const PIECE_VALUES = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0
};

const CENTER_BONUS = {
  d4: 18,
  e4: 18,
  d5: 18,
  e5: 18,
  c3: 8,
  d3: 8,
  e3: 8,
  f3: 8,
  c6: 8,
  d6: 8,
  e6: 8,
  f6: 8
};

export function chooseAiMove(fen, aiColor = "b", depth = 2) {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });

  if (moves.length === 0) {
    return null;
  }

  let bestScore = -Infinity;
  let bestMoves = [];

  for (const move of moves) {
    const next = new Chess(fen);
    next.move(toPayload(move));
    const score = minimax(next, depth - 1, -Infinity, Infinity, false, aiColor);

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [move];
    } else if (score === bestScore) {
      bestMoves.push(move);
    }
  }

  return toPayload(bestMoves[Math.floor(Math.random() * bestMoves.length)]);
}

function minimax(chess, depth, alpha, beta, maximizing, aiColor) {
  if (depth === 0 || chess.isGameOver()) {
    return evaluate(chess, aiColor);
  }

  const moves = chess.moves({ verbose: true });

  if (maximizing) {
    let best = -Infinity;
    for (const move of moves) {
      const next = new Chess(chess.fen());
      next.move(toPayload(move));
      best = Math.max(best, minimax(next, depth - 1, alpha, beta, false, aiColor));
      alpha = Math.max(alpha, best);
      if (beta <= alpha) {
        break;
      }
    }
    return best;
  }

  let best = Infinity;
  for (const move of moves) {
    const next = new Chess(chess.fen());
    next.move(toPayload(move));
    best = Math.min(best, minimax(next, depth - 1, alpha, beta, true, aiColor));
    beta = Math.min(beta, best);
    if (beta <= alpha) {
      break;
    }
  }
  return best;
}

function evaluate(chess, aiColor) {
  if (chess.isCheckmate()) {
    return chess.turn() === aiColor ? -100000 : 100000;
  }

  if (chess.isDraw()) {
    return 0;
  }

  let score = 0;
  const board = chess.board();

  for (let rankIndex = 0; rankIndex < board.length; rankIndex += 1) {
    for (let fileIndex = 0; fileIndex < board[rankIndex].length; fileIndex += 1) {
      const piece = board[rankIndex][fileIndex];
      if (!piece) {
        continue;
      }

      const square = `${"abcdefgh"[fileIndex]}${8 - rankIndex}`;
      const value = PIECE_VALUES[piece.type] + (CENTER_BONUS[square] || 0);
      score += piece.color === aiColor ? value : -value;
    }
  }

  if (chess.isCheck()) {
    score += chess.turn() === aiColor ? -35 : 35;
  }

  return score;
}

function toPayload(move) {
  return {
    from: move.from,
    to: move.to,
    promotion: move.promotion || (move.flags.includes("p") ? "q" : undefined)
  };
}
