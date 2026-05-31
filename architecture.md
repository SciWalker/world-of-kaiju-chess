# World of Kaiju Chess Architecture

## Overview
World of Kaiju Chess is a local-first browser chess game designed for kids. It features a 3D environment with animated creature pieces. 
The application separates game logic from rendering and includes a small backend for local-network multiplayer capabilities.

## Core Technologies
- **Game Logic**: [`chess.js`](https://github.com/jhlywa/chess.js) manages all legal chess rules, preventing the need to hand-roll chess logic.
- **Rendering**: **Three.js** is used as the primary play surface, handling the 3D chessboard, pieces, and animations.
- **Multiplayer**: A lightweight **Node WebSocket server** facilitates local-network (LAN) multiplayer. 

## Project Structure

The codebase is organized into `client`, `server`, and `shared` modules to maintain a clean separation of concerns.

### `src/client/`
The browser client is the main part of the application. It operates fully standalone for same-browser play and can connect to the WebSocket server for LAN play.

- **`chess/`**: Owns the game state, legal moves validation, chess notation (FEN/PGN), and move helpers. It strictly enforces `chess.js` rules.
- **`three/`**: Owns the visual layer. This includes the Three.js scene setup, camera management, board meshes, piece meshes, raycasting for user interaction, and piece animations.
- **`themes/`**: Contains metadata for the game's creature themes (e.g., King Kong, Godzilla, Capybara).
- **`audio/`**: Manages sound effects, background music, audio playback, and mute controls using the Web Audio API. 
- **`ui/`**: Houses the HTML/JS UI overlay components that sit above the 3D canvas.
- **`styles/`**: CSS styling for the application UI.
- **`app.js` & `main.js`**: Application entry points that coordinate game state, rendering, and networking.

### `src/server/`
The backend handles real-time multiplayer connections.

- Owns the LAN WebSocket server.
- Manages in-memory game rooms to pair up players on the same local network.

### `src/shared/`
Code shared between the client and the server.

- Owns shared constants and WebSocket message types.
- Ensures the payload shape for LAN multiplayer moves matches same-browser play exactly.

### `public/assets/`
Static assets served to the client.

- **`models/`**: Stores hand-authored GLB 3D models for the creature pieces. Fallback procedural meshes are used if these are missing.

## Architectural Principles

- **Separation of Concerns**: Strict boundary between chess rules (`src/client/chess/`) and 3D rendering (`src/client/three/`).
- **Local-First**: The game must be fully playable in a single browser without relying on the WebSocket server. 
- **Simplicity**: Favor simple, functional scripts over complex class hierarchies. YAGNI (You Aren't Gonna Need It) is the default stance.
- **Browser-First Dependencies**: Keep the client bundle small and rely on browser APIs where possible.
- **Resilience**: The UI and gameplay should function gracefully even if specific assets (like GLB models or sound files) fail to load, using fallbacks.
