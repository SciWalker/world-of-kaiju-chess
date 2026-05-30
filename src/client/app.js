import { GameController } from "./chess/game-controller.js";
import { chooseAiMove } from "./chess/ai-player.js";
import { createMovePayload } from "./chess/move-helpers.js";
import { needsPromotion } from "./chess/notation.js";
import { SoundManager } from "./audio/sound-manager.js";
import { KaijuChessScene } from "./three/scene.js";
import { getThemeById, THEMES } from "./themes/theme-registry.js";
import { MESSAGE_TYPES } from "../shared/message-types.js";
import { WS_PORT } from "../shared/constants.js";

export class KaijuChessApp {
  constructor(root) {
    this.root = root;
    this.game = new GameController();
    this.selectedSquare = null;
    this.legalMoves = [];
    this.sound = new SoundManager();
    this.mode = "local";
    this.playerColor = null;
    this.playerTypes = {
      w: "human",
      b: "human"
    };
    this.aiDifficulty = "medium";
    this.aiThinking = false;
    this.ws = null;
    this.roomId = "";
    this.themesByColor = {
      w: getThemeById("kingkong"),
      b: getThemeById("godzilla")
    };
  }

  start() {
    this.root.innerHTML = this.getMarkup();
    this.cacheElements();
    this.bindEvents();
    this.scene = new KaijuChessScene(this.elements.scene, (square) => this.handleSquareClick(square));
    this.render();
  }

  getMarkup() {
    return `
      <main class="app-shell">
        <section class="scene-panel">
          <div class="scene-toolbar">
            <div>
              <h1>World of Kaiju Chess</h1>
              <p id="game-status">White to move</p>
            </div>
            <button class="icon-button" id="reset-camera" title="Reset camera" aria-label="Reset camera">Reset</button>
          </div>
          <div id="three-scene" class="three-scene"></div>
          <div id="victory-screen" class="victory-screen" hidden>
            <div class="victory-content">
              <p id="victory-kicker">Game Over</p>
              <h2 id="victory-title">Victory</h2>
              <p id="victory-detail"></p>
              <button id="victory-new-game">New Game</button>
            </div>
          </div>
        </section>

        <aside class="control-panel">
          <section class="panel-section">
            <h2>Play</h2>
            <div class="segmented">
              <button class="selected" data-mode="local">Same Browser</button>
              <button data-mode="lan">LAN Room</button>
            </div>
            <div class="player-type-grid">
              <label>
                Player 1
                <select id="player-one-type">
                  <option value="human">Human</option>
                  <option value="ai">AI</option>
                </select>
              </label>
              <label>
                Player 2
                <select id="player-two-type">
                  <option value="human">Human</option>
                  <option value="ai">AI</option>
                </select>
              </label>
            </div>
            <label>
              AI Difficulty
              <select id="ai-difficulty">
                <option value="easy">Easy</option>
                <option value="medium" selected>Medium</option>
                <option value="hard">Hard</option>
              </select>
            </label>
            <div class="lan-controls" id="lan-controls" hidden>
              <button id="create-room">Create Room</button>
              <div class="join-row">
                <input id="room-code" maxlength="5" placeholder="ROOM" />
                <button id="join-room">Join</button>
              </div>
              <p id="room-status" class="room-status">Server: ws://${location.hostname}:${WS_PORT}</p>
            </div>
          </section>

          <section class="panel-section">
            <h2>Themes</h2>
            <label>
              White
              <select id="white-theme">${this.getThemeOptions("kingkong")}</select>
            </label>
            <label>
              Black
              <select id="black-theme">${this.getThemeOptions("godzilla")}</select>
            </label>
          </section>

          <section class="panel-section">
            <h2>Audio</h2>
            <div class="audio-controls">
              <label class="inline-control">
                <input id="sound-effects" type="checkbox" checked />
                Sound effects
              </label>
              <label class="inline-control">
                <input id="music-enabled" type="checkbox" />
                Music
              </label>
            </div>
          </section>

          <section class="panel-section">
            <h2>Game</h2>
            <button id="new-game">New Game</button>
            <ol id="move-list" class="move-list"></ol>
          </section>
        </aside>
      </main>
    `;
  }

  getThemeOptions(selectedId) {
    return THEMES.map((theme) => {
      const selected = theme.id === selectedId ? "selected" : "";
      return `<option value="${theme.id}" ${selected}>${theme.name}</option>`;
    }).join("");
  }

  cacheElements() {
    this.elements = {
      scene: this.root.querySelector("#three-scene"),
      status: this.root.querySelector("#game-status"),
      modeButtons: [...this.root.querySelectorAll("[data-mode]")],
      playerOneType: this.root.querySelector("#player-one-type"),
      playerTwoType: this.root.querySelector("#player-two-type"),
      aiDifficulty: this.root.querySelector("#ai-difficulty"),
      lanControls: this.root.querySelector("#lan-controls"),
      createRoom: this.root.querySelector("#create-room"),
      joinRoom: this.root.querySelector("#join-room"),
      roomCode: this.root.querySelector("#room-code"),
      roomStatus: this.root.querySelector("#room-status"),
      whiteTheme: this.root.querySelector("#white-theme"),
      blackTheme: this.root.querySelector("#black-theme"),
      soundEffects: this.root.querySelector("#sound-effects"),
      musicEnabled: this.root.querySelector("#music-enabled"),
      newGame: this.root.querySelector("#new-game"),
      moveList: this.root.querySelector("#move-list"),
      resetCamera: this.root.querySelector("#reset-camera"),
      victoryScreen: this.root.querySelector("#victory-screen"),
      victoryTitle: this.root.querySelector("#victory-title"),
      victoryDetail: this.root.querySelector("#victory-detail"),
      victoryNewGame: this.root.querySelector("#victory-new-game")
    };
  }

  bindEvents() {
    this.elements.modeButtons.forEach((button) => {
      button.addEventListener("click", () => this.setMode(button.dataset.mode));
    });
    this.elements.whiteTheme.addEventListener("change", () => this.updateThemes());
    this.elements.blackTheme.addEventListener("change", () => this.updateThemes());
    this.elements.playerOneType.addEventListener("change", () => this.updatePlayerTypes());
    this.elements.playerTwoType.addEventListener("change", () => this.updatePlayerTypes());
    this.elements.aiDifficulty.addEventListener("change", () => this.updateAiDifficulty());
    this.elements.soundEffects.addEventListener("change", () => {
      this.sound.setSfxEnabled(this.elements.soundEffects.checked);
    });
    this.elements.musicEnabled.addEventListener("change", () => {
      this.sound.setMusicEnabled(this.elements.musicEnabled.checked);
    });
    this.elements.newGame.addEventListener("click", () => this.newGame());
    this.elements.victoryNewGame.addEventListener("click", () => this.newGame());
    this.elements.resetCamera.addEventListener("click", () => this.scene.resetCamera());
    this.elements.createRoom.addEventListener("click", () => this.createRoom());
    this.elements.joinRoom.addEventListener("click", () => this.joinRoom());
  }

  setMode(mode) {
    this.mode = mode;
    this.playerColor = mode === "local" ? null : this.playerColor;
    this.elements.modeButtons.forEach((button) => {
      button.classList.toggle("selected", button.dataset.mode === mode);
    });
    this.elements.lanControls.hidden = mode !== "lan";
    this.updateStatus();
    this.maybeQueueAiMove();
  }

  updatePlayerTypes() {
    this.playerTypes = {
      w: this.elements.playerOneType.value,
      b: this.elements.playerTwoType.value
    };
    this.clearSelection();
    this.updateStatus();
    this.maybeQueueAiMove();
  }

  updateAiDifficulty() {
    this.aiDifficulty = this.elements.aiDifficulty.value;
    this.updateStatus();
  }

  updateThemes() {
    this.themesByColor = {
      w: getThemeById(this.elements.whiteTheme.value),
      b: getThemeById(this.elements.blackTheme.value)
    };
    this.render();
  }

  newGame() {
    this.selectedSquare = null;
    this.legalMoves = [];
    this.aiThinking = false;
    this.game.reset();
    this.sound.playMove();
    this.hideVictoryScreen();
    this.render().then(() => this.maybeQueueAiMove());
  }

  async render() {
    await this.scene.renderPosition(this.game.getBoard(), this.themesByColor);
    this.refreshHighlights();
    this.updateStatus();
    this.renderMoveList();
    this.updateVictoryScreen();
  }

  handleSquareClick(square) {
    if (!this.isHumanTurn()) {
      return;
    }

    if (this.mode === "lan" && this.playerColor && this.game.getTurn() !== this.playerColor) {
      return;
    }

    const selectedPiece = this.selectedSquare ? this.game.getPiece(this.selectedSquare) : null;
    const clickedPiece = this.game.getPiece(square);

    if (!this.selectedSquare) {
      this.selectSquare(square);
      return;
    }

    const legalMove = this.legalMoves.find((move) => move.to === square);
    if (legalMove && selectedPiece) {
      const move = createMovePayload(legalMove);
      if (needsPromotion(selectedPiece, square)) {
        move.promotion = "q";
      }
      this.requestMove(move);
      return;
    }

    if (clickedPiece && clickedPiece.color === this.game.getTurn()) {
      this.selectSquare(square);
      return;
    }

    this.clearSelection();
  }

  selectSquare(square) {
    const piece = this.game.getPiece(square);
    if (!piece || piece.color !== this.game.getTurn()) {
      this.clearSelection();
      return;
    }

    this.selectedSquare = square;
    this.legalMoves = this.game.getLegalMoves(square);
    this.refreshHighlights();
  }

  clearSelection() {
    this.selectedSquare = null;
    this.legalMoves = [];
    this.refreshHighlights();
  }

  requestMove(move) {
    if (this.mode === "lan" && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: MESSAGE_TYPES.MOVE, move }));
      return;
    }

    this.applyLocalMove(move);
  }

  applyLocalMove(move, nextFen = null, options = {}) {
    const shouldQueueAi = options.queueAi !== false;
    const result = this.game.move(move);
    if (!result && nextFen) {
      this.game.loadFen(nextFen);
      this.render().then(() => {
        if (shouldQueueAi) {
          this.maybeQueueAiMove();
        }
      });
      return;
    }

    if (!result) {
      this.clearSelection();
      return;
    }

    this.playMoveSound(result);
    this.clearSelection();
    this.scene.animateMove(move, () => {
      if (nextFen) {
        this.game.loadFen(nextFen);
      }
      this.render().then(() => {
        if (shouldQueueAi) {
          this.maybeQueueAiMove();
        }
      });
    });
  }

  isHumanTurn() {
    return this.playerTypes[this.game.getTurn()] === "human";
  }

  maybeQueueAiMove() {
    const aiColor = this.game.getTurn();

    if (this.aiThinking || this.playerTypes[aiColor] !== "ai" || this.game.chess.isGameOver()) {
      return;
    }

    if (this.mode === "lan" && this.playerColor && this.playerColor !== aiColor) {
      return;
    }

    this.aiThinking = true;
    this.updateStatus();

    window.setTimeout(() => {
      if (this.playerTypes[this.game.getTurn()] !== "ai" || this.game.chess.isGameOver()) {
        this.aiThinking = false;
        this.updateStatus();
        return;
      }

      const move = chooseAiMove(this.game.getFen(), this.game.getTurn(), this.getAiDepth());
      this.aiThinking = false;

      if (!move) {
        this.updateStatus();
        return;
      }

      if (this.mode === "lan" && this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: MESSAGE_TYPES.MOVE, move }));
        return;
      }

      this.applyLocalMove(move);
    }, 450);
  }

  refreshHighlights() {
    this.scene.updateHighlights(this.selectedSquare, this.legalMoves, this.findCheckedKingSquare());
  }

  findCheckedKingSquare() {
    if (!this.game.chess.isCheck()) {
      return null;
    }

    const turn = this.game.getTurn();
    const board = this.game.getBoard();
    for (let rankIndex = 0; rankIndex < board.length; rankIndex += 1) {
      for (let fileIndex = 0; fileIndex < board[rankIndex].length; fileIndex += 1) {
        const piece = board[rankIndex][fileIndex];
        if (piece?.type === "k" && piece.color === turn) {
          return `${"abcdefgh"[fileIndex]}${8 - rankIndex}`;
        }
      }
    }

    return null;
  }

  updateStatus() {
    const modeText = this.mode === "local" ? "Same browser" : this.roomId ? `Room ${this.roomId}` : "LAN room";
    const colorText = this.playerColor ? ` - You are ${this.playerColor === "w" ? "White" : "Black"}` : "";
    const thinkingText = this.aiThinking ? " - AI thinking" : "";
    this.elements.status.textContent = `${this.game.getStatus()} - ${modeText}${colorText}${thinkingText}`;
  }

  updateVictoryScreen() {
    const result = this.getGameResult();
    if (!result) {
      this.hideVictoryScreen();
      return;
    }

    this.elements.victoryTitle.textContent = result.title;
    this.elements.victoryDetail.textContent = result.detail;
    this.elements.victoryScreen.hidden = false;
  }

  hideVictoryScreen() {
    this.elements.victoryScreen.hidden = true;
  }

  getGameResult() {
    if (this.game.chess.isCheckmate()) {
      const winnerColor = this.game.getTurn() === "w" ? "b" : "w";
      const winnerName = winnerColor === "w" ? "Player 1" : "Player 2";
      const winnerSide = winnerColor === "w" ? "White" : "Black";
      return {
        title: `${winnerName} Wins`,
        detail: `${winnerSide} wins by checkmate.`
      };
    }

    if (this.game.chess.isStalemate()) {
      return {
        title: "Stalemate",
        detail: "No legal moves remain, so the game is a draw."
      };
    }

    if (this.game.chess.isDraw()) {
      return {
        title: "Draw",
        detail: "The game ended without a winner."
      };
    }

    return null;
  }

  getAiDepth() {
    if (this.aiDifficulty === "easy") {
      return 1;
    }

    if (this.aiDifficulty === "hard") {
      return 3;
    }

    return 2;
  }

  playMoveSound(result) {
    if (this.game.chess.isCheckmate() || this.game.chess.isDraw()) {
      this.sound.playGameEnd();
      return;
    }

    if (this.game.chess.isCheck()) {
      this.sound.playCheck();
      return;
    }

    if (result.promotion) {
      this.sound.playPromotion();
      return;
    }

    if (result.captured) {
      this.sound.playCapture();
      return;
    }

    this.sound.playMove();
  }

  renderMoveList() {
    const history = this.game.getHistory();
    this.elements.moveList.innerHTML = history.map((move, index) => {
      const moveNumber = Math.floor(index / 2) + 1;
      const prefix = index % 2 === 0 ? `${moveNumber}.` : "";
      return `<li><span>${prefix}</span>${move}</li>`;
    }).join("");
  }

  ensureSocket() {
    if (this.ws && this.ws.readyState <= WebSocket.OPEN) {
      return this.ws;
    }

    this.ws = new WebSocket(`ws://${location.hostname}:${WS_PORT}`);
    this.ws.addEventListener("open", () => {
      this.elements.roomStatus.textContent = "Connected to LAN server";
    });
    this.ws.addEventListener("error", () => {
      this.elements.roomStatus.textContent = "LAN server unavailable. Run npm run server.";
    });
    this.ws.addEventListener("close", () => {
      this.elements.roomStatus.textContent = "LAN server disconnected";
    });
    this.ws.addEventListener("message", (event) => this.handleSocketMessage(event));
    return this.ws;
  }

  createRoom() {
    this.setMode("lan");
    const ws = this.ensureSocket();
    ws.addEventListener("open", () => {
      ws.send(JSON.stringify({ type: MESSAGE_TYPES.CREATE_ROOM }));
    }, { once: true });

    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: MESSAGE_TYPES.CREATE_ROOM }));
    }
  }

  joinRoom() {
    this.setMode("lan");
    const roomId = this.elements.roomCode.value.trim().toUpperCase();
    if (!roomId) {
      this.elements.roomStatus.textContent = "Enter a room code";
      return;
    }

    const ws = this.ensureSocket();
    const sendJoin = () => ws.send(JSON.stringify({ type: MESSAGE_TYPES.JOIN_ROOM, roomId }));
    ws.addEventListener("open", sendJoin, { once: true });
    if (ws.readyState === WebSocket.OPEN) {
      sendJoin();
    }
  }

  handleSocketMessage(event) {
    const message = JSON.parse(event.data);

    if (message.type === MESSAGE_TYPES.ROOM_CREATED || message.type === MESSAGE_TYPES.ROOM_JOINED) {
      this.roomId = message.roomId;
      this.playerColor = message.color;
      this.game.loadFen(message.fen);
      this.elements.roomCode.value = message.roomId;
      this.elements.roomStatus.textContent = `Room ${message.roomId}. You are ${message.color === "w" ? "White" : "Black"}.`;
      this.render().then(() => this.maybeQueueAiMove());
    }

    if (message.type === MESSAGE_TYPES.MOVE_ACCEPTED) {
      this.applyLocalMove(message.move, message.fen);
    }

    if (message.type === MESSAGE_TYPES.STATE) {
      this.game.loadFen(message.fen);
      this.render().then(() => this.maybeQueueAiMove());
    }

    if (message.type === MESSAGE_TYPES.ROOM_ERROR) {
      this.elements.roomStatus.textContent = message.error;
    }

    if (message.type === MESSAGE_TYPES.PEER_LEFT) {
      this.elements.roomStatus.textContent = "Other player left the room";
    }
  }
}
