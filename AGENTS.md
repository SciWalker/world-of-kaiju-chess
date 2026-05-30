# AGENTS.md

## Project

World of Kaiju Chess is a local-first browser chess game for kids. It uses Three.js for the 3D chessboard and animated creature pieces, `chess.js` for legal chess rules, and a small Node WebSocket server for local-network multiplayer.

## Architecture

- Keep chess rules separate from rendering.
- `src/client/chess/` owns game state, legal moves, notation, and move helpers.
- `src/client/three/` owns Three.js scene setup, camera, board meshes, piece meshes, raycasting, and animations.
- `src/client/themes/` owns King Kong, Godzilla, and Capybara theme metadata.
- `src/server/` owns the LAN WebSocket server and in-memory rooms.
- `src/shared/` owns constants and message types used by both client and server.

## Implementation Rules

- Use `chess.js` for chess legality. Do not hand-roll chess rules.
- Use Three.js for the primary play surface.
- For anything related to chess-piece modeling, creature silhouettes, procedural fallback models, GLB loading assumptions, or piece materials, first read and follow `agents/piece-modeling-agent.md`.
- Use the sound/music agent spec for any task that changes or evaluates sound effects, background music, audio playback, audio files, mute/music controls, Web Audio behavior, theme-specific sounds, or missing-audio fallback behavior. First read and follow `agents/sound-music-agent.md`.
- Keep the default camera readable. Camera controls must stay constrained and include reset.
- Prefer hand-authored GLB models in `public/assets/models/`, but keep fallback meshes working when models are missing.
- Same-browser play must work without the WebSocket server.
- LAN multiplayer should use the same move payload shape as same-browser play.
- Keep dependencies small and browser-first.

## Commands

```sh
npm install
npm run dev
npm run server
npm run build
```

Use `npm run dev` for same-browser play. Use `npm run server` plus `npm run dev:lan` for local-network multiplayer.

## UX Notes

- The first screen should be the playable app, not a landing page.
- Prioritize board readability over elaborate animation.
- Animations should be short and interruptible.
- UI should remain compact and usable on desktop and tablet-sized screens.
