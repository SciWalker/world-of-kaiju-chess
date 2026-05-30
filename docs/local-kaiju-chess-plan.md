# Local Kaiju Chess: High-Level Plan

## Goal

Build a localhost browser chess game for kids where each player can choose animated chess-piece themes:

- King Kong
- Godzilla
- Capybara

The game should be simple to run locally, quick to load in a browser, and playful without requiring accounts, cloud hosting, or a heavy game engine.

## Product Scope

### First Version

- Local browser game served from `localhost`.
- Two-player chess on the same machine/browser.
- Local-network multiplayer for two browser clients on the same Wi-Fi/LAN.
- Theme picker before starting a game.
- Animated 3D chess pieces using lightweight Three.js rendering.
- Legal move validation.
- Check, checkmate, stalemate, castling, en passant, and promotion support.
- Move history and restart controls.
- Kid-friendly visual design and sound toggle.

### Later Versions

- Basic AI opponent.
- Saved match history using SQLite.
- More creature themes.
- Timed games.
- Custom board skins.

## Stack Direction

This follows the spirit of `ref/pieter_levels_tech_stack.md`: lightweight browser-first code, minimal dependencies, and local-first infrastructure.

### Frontend

- **Runtime:** Browser.
- **Language:** Vanilla JavaScript ES modules.
- **Rendering:** Three.js for the chessboard scene, character pieces, camera, lighting, and move animations.
- **Chess rules:** Use a proven small chess rules library instead of hand-rolling chess legality.
- **Animation:** Three.js object animation for pieces and CSS animations only for lightweight UI transitions.
- **Audio:** Native browser audio APIs for optional effects.
- **UI:** HTML and CSS overlay for menus, status, move history, promotion choices, and settings.

### Backend

For the first local version, the backend should stay small but include local-network multiplayer.

- **Runtime:** Node.js.
- **Frontend dev server:** Vite.
- **Real-time networking:** Small WebSocket server for LAN multiplayer.
- **State:** In-memory game sessions.
- **Database:** None for v1. SQLite can be added later for saved games or player profiles.

### Data

- **Active game state:** Browser memory for same-browser play.
- **Shared multiplayer state:** Node in-memory state for LAN WebSocket rooms.
- **Persistent data:** Optional SQLite in a later version.

## Proposed Folder Structure

```text
world-of-kaiju/
  README.md
  package.json
  docs/
    local-kaiju-chess-plan.md
  ref/
    pieter_levels_tech_stack.md
  public/
    index.html
    favicon.svg
    assets/
      audio/
        move.mp3
        capture.mp3
        check.mp3
      models/
        kingkong/
          king.glb
          queen.glb
          rook.glb
          bishop.glb
          knight.glb
          pawn.glb
        godzilla/
          king.glb
          queen.glb
          rook.glb
          bishop.glb
          knight.glb
          pawn.glb
        capybara/
          king.glb
          queen.glb
          rook.glb
          bishop.glb
          knight.glb
          pawn.glb
      textures/
        board-wood.png
        board-jungle.png
        piece-white.png
        piece-black.png
  src/
    client/
      main.js
      app.js
      styles/
        base.css
        board.css
        controls.css
      chess/
        game-controller.js
        move-helpers.js
        notation.js
      three/
        scene.js
        camera.js
        lights.js
        asset-loader.js
        board-mesh.js
        piece-meshes.js
        animations.js
        raycaster.js
        coordinates.js
      themes/
        theme-registry.js
        kingkong.js
        godzilla.js
        capybara.js
      ui/
        theme-select.js
        game-status.js
        move-list.js
        promotion-dialog.js
      audio/
        sound-manager.js
    server/
      index.js
      static-server.js
      websocket-server.js
      sessions.js
    shared/
      constants.js
      message-types.js
```

## Frontend Architecture

### `src/client/main.js`

Browser entry point.

- Loads styles.
- Creates the app.
- Mounts UI into `public/index.html`.

### `src/client/app.js`

Top-level client coordinator.

- Handles screen flow.
- Owns selected themes.
- Starts, restarts, and tears down games.

### `src/client/chess/`

Chess-specific game logic.

- Wraps the chess rules library.
- Converts board coordinates to user-facing notation.
- Tracks selected piece, legal moves, captures, checks, and promotion.

### `src/client/three/`

Three.js board and piece rendering.

- Creates the WebGL renderer, scene, camera, and lights.
- Builds the 3D chessboard.
- Loads themed GLB models and textures.
- Maps chess squares like `e4` to 3D positions.
- Uses raycasting to convert pointer clicks into selected squares.
- Runs idle, move, capture, check, promotion, and victory animations.
- Keeps animation code separate from chess rules.

### `src/client/themes/`

Theme metadata and animation configuration.

Each theme should define:

- Display name.
- Piece model paths.
- Animation timing.
- Sound set.
- Board accent colors.
- Optional per-piece personality details.

Example theme object:

```js
export const godzillaTheme = {
  id: "godzilla",
  name: "Godzilla",
  models: {
    king: "/assets/models/godzilla/king.glb",
    queen: "/assets/models/godzilla/queen.glb",
    rook: "/assets/models/godzilla/rook.glb",
    bishop: "/assets/models/godzilla/bishop.glb",
    knight: "/assets/models/godzilla/knight.glb",
    pawn: "/assets/models/godzilla/pawn.glb"
  },
  accentColor: "#39a96b",
  animationStyle: "stomp"
};
```

### `src/client/ui/`

DOM UI components.

- Theme selection.
- Current turn display.
- Move history.
- Restart and sound controls.
- Promotion picker.
- End-game status.

## Backend Architecture

### `src/server/index.js`

Server entry point.

- Starts the local WebSocket server for LAN multiplayer.
- Keeps multiplayer state in memory.
- Runs alongside Vite during development.

### `src/server/static-server.js`

Optional static asset server for production-style local runs.

- Serves HTML, JS, CSS, images, and audio.
- Not needed for normal Vite development.

### `src/server/websocket-server.js`

LAN multiplayer transport.

- Accepts local WebSocket connections.
- Creates and joins game rooms.
- Broadcasts validated moves between players.
- Does not block same-browser play if it is not running.

### `src/server/sessions.js`

In-memory multiplayer session store.

- Creates game rooms.
- Stores latest board state.
- Removes inactive sessions.

## Game Flow

1. Open `http://localhost:3000`.
2. Choose same-browser play or local-network multiplayer.
3. Player 1 chooses a theme.
4. Player 2 chooses a theme, or joins from another browser on the LAN.
5. Game starts with a themed animated board.
6. Player selects a piece.
7. Legal moves are highlighted.
8. Move is validated by the chess rules layer.
9. Three.js scene animates the move.
10. Same-browser state updates locally, or LAN state syncs through WebSockets.
11. UI updates turn, status, and move history.
12. End state shows checkmate, stalemate, draw, or restart option.

## Animation Plan

Animations should stay readable and not interfere with chess clarity.

- **Idle:** subtle breathing, blinking, or bobbing.
- **Move:** slide, hop, stomp, or scurry depending on theme.
- **Capture:** short impact animation.
- **Check:** board pulse plus threatened king animation.
- **Promotion:** themed reveal animation.
- **Victory:** short celebratory animation.

Three.js implementation notes:

- Use an adjustable camera with constrained orbit, zoom, and reset-to-default controls.
- Keep camera limits tight enough that the chess position remains readable.
- Use hand-authored GLB assets for the real themes when available.
- Use simple low-poly fallback meshes only if a GLB asset is missing during development.
- Use shared materials to distinguish white and black sides.
- Keep model scale consistent across all themes so moves and captures remain clear.
- The default view should be stable and kid-friendly, even though the camera is adjustable.

Theme ideas:

- **King Kong:** heavy thumps, chest-beat victory, climbing-style hops.
- **Godzilla:** stomps, tail swipes, atomic glow on check.
- **Capybara:** gentle waddles, relaxed bounce, calm victory pose.

## Dependency Plan

Keep dependencies small.

Recommended initial dependencies:

- `vite` for local frontend development and bundling.
- `chess.js` for legal chess rules.
- `three` for the 3D board, animated pieces, camera, lighting, and picking.
- `ws` for same-LAN multiplayer between two browser clients.

Potential `package.json` scripts:

```json
{
  "scripts": {
    "dev": "vite --host 127.0.0.1",
    "dev:lan": "vite --host 0.0.0.0",
    "server": "node src/server/index.js",
    "build": "vite build",
    "preview": "vite preview --host 127.0.0.1"
  }
}
```

## Implementation Phases

### Phase 1: Playable Local Chess

- Create Vite app shell.
- Add `chess.js`.
- Add Three.js scene, camera, lights, and board mesh.
- Build click-to-move selection using Three.js raycasting.
- Add adjustable camera controls with reset.
- Support drag or click-to-move.
- Show legal moves, check, checkmate, and restart.

### Phase 2: Kaiju Themes

- Add theme selector.
- Add hand-authored GLB model loading.
- Add low-poly fallback pieces for missing development assets.
- Create King Kong, Godzilla, and Capybara theme configs.
- Add idle, move, capture, and check animations.
- Add basic sound effects with mute control.

### Phase 3: Same-Browser and LAN Multiplayer

- Support same-browser two-player mode.
- Add Node WebSocket server for local-network multiplayer.
- Add room creation and joining.
- Sync legal moves between two browser clients.
- Keep canonical multiplayer game state server-side.
- Keep same-browser mode fully usable without WebSockets.

### Phase 4: Polish for Kids

- Improve piece readability.
- Add promotion UI.
- Add move history.
- Add friendly end-game states.
- Test on desktop and tablet-sized screens.

### Phase 5: Optional Persistence

- Add SQLite only if saved games, profiles, or stats become necessary.
- Keep active gameplay state in memory.

## Key Design Constraints

- The chessboard must remain easy to read.
- Three.js should be used for the primary play surface, not decorative background only.
- Camera movement must be constrained and include a reset button.
- Animations must be short and interruptible.
- Pieces should be visually distinct even when themed.
- Hand-authored GLB models are preferred for the three creature themes.
- 3D models should be low-poly or otherwise optimized for quick local loading.
- The game should run locally without login or internet access after dependencies are installed.
- Same-browser mode should work even if the WebSocket server is not running.
- The first screen should be the actual game setup, not a marketing page.
- The architecture should stay small enough for fast iteration.

## Decisions

- **3D assets:** Use hand-authored GLB assets when available, with simple generated fallback meshes during development.
- **Camera:** Use an adjustable camera with constrained orbit, zoom, and a reset control.
- **Play modes:** Include both same-browser play and local-network multiplayer in v1.
- **Serving approach:** Use Vite for the frontend. Add the smallest practical Node WebSocket server for LAN multiplayer instead of a heavier backend framework.

## Recommended Starting Choice

Start with Vite, vanilla JavaScript, `chess.js`, Three.js, and `ws`. Build the chess rules and same-browser game first, add constrained adjustable camera controls, load hand-authored GLB theme assets with fallback meshes, then wire the same move protocol through a small WebSocket server for local-network multiplayer.
