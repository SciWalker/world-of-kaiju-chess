import { Chess } from "chess.js";

export class GameController {
  constructor(fen) {
    this.chess = new Chess(fen);
  }

  reset() {
    this.chess.reset();
  }

  loadFen(fen) {
    this.chess.load(fen);
  }

  getFen() {
    return this.chess.fen();
  }

  getTurn() {
    return this.chess.turn();
  }

  getBoard() {
    return this.chess.board();
  }

  getPiece(square) {
    return this.chess.get(square);
  }

  getHistory() {
    return this.chess.history();
  }

  getTurnCount() {
    return this.getHistory().length;
  }

  isFreePlayLimitReached() {
    return this.getTurnCount() >= 20;
  }

  getLegalMoves(square) {
    return this.chess.moves({ square, verbose: true });
  }

  move(move) {
    try {
      return this.chess.move(move);
    } catch {
      return null;
    }
  }

  getStatus() {
    if (this.chess.isCheckmate()) {
      return `${this.chess.turn() === "w" ? "Black" : "White"} wins by checkmate`;
    }

    if (this.chess.isStalemate()) {
      return "Stalemate";
    }

    if (this.chess.isDraw()) {
      return "Draw";
    }

    if (this.chess.isCheck()) {
      return `${this.chess.turn() === "w" ? "White" : "Black"} is in check`;
    }

    return `${this.chess.turn() === "w" ? "White" : "Black"} to move`;
  }
}
