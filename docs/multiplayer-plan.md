# Multiplayer Plan

## Goal

Make World of Kaiju Chess truly multiplayer so two players can play the same game from separate browsers/devices with reliable shared state.

The current app has a WebSocket room server, but the next version should make multiplayer more authoritative, easier to join, and safer against state drift.

## Multiplayer Modes

### Same Browser

- Both players use one browser.
- No server required.
- AI can control either side.
- This mode should continue working even if the WebSocket server is offline.

### LAN Room

- Two browser clients connect to the same local WebSocket server.
- One player creates a room.
- The second player joins with a room code.
- The server owns the canonical chess state.
- Clients render whatever state the server confirms.

### Future Remote Room

- Same architecture as LAN Room.
- Requires hosting the WebSocket server on a VPS or always-on machine.
- Not required for the immediate local version.

## Current Gaps

- Client and server both validate moves, but client state can still temporarily diverge.
- Room lifecycle is basic.
- Reconnect handling is minimal.
- There is no explicit player-ready state.
- There is no spectator/rejoin model.
- AI in LAN mode is local to a browser, not server-owned.
- The UI does not clearly separate local seat, remote seat, and AI seat ownership.

## Target Architecture

```text
Browser Client A
  |
  | WebSocket
  v
Node WebSocket Server
  |
  | authoritative chess.js game state
  v
Browser Client B
```

The server should be the source of truth for LAN multiplayer.

Clients should:

- Request room creation/join.
- Send move intents.
- Render server-confirmed state.
- Never assume a LAN move succeeded until the server accepts it.

Server should:

- Own `Chess` instances per room.
- Assign colors/seats.
- Validate moves.
- Broadcast accepted moves and full FEN.
- Reject illegal or out-of-turn moves.
- Clean up inactive rooms.

## Proposed Folder Structure

```text
src/
  client/
    multiplayer/
      multiplayer-client.js
      room-state.js
      connection-status.js
  server/
    index.js
    websocket-server.js
    rooms.js
    room-cleanup.js
  shared/
    message-types.js
    multiplayer-contract.js
    constants.js
```

## Message Contract

### Client To Server

```js
{
  type: "create-room",
  playerType: "human" | "ai"
}
```

```js
{
  type: "join-room",
  roomId: "ABCDE",
  playerType: "human" | "ai"
}
```

```js
{
  type: "move",
  roomId: "ABCDE",
  move: {
    from: "e2",
    to: "e4",
    promotion: "q"
  }
}
```

```js
{
  type: "leave-room",
  roomId: "ABCDE"
}
```

### Server To Client

```js
{
  type: "room-created",
  roomId: "ABCDE",
  color: "w",
  fen: "...",
  players: {
    w: "human",
    b: null
  }
}
```

```js
{
  type: "room-joined",
  roomId: "ABCDE",
  color: "b",
  fen: "...",
  players: {
    w: "human",
    b: "human"
  }
}
```

```js
{
  type: "state",
  roomId: "ABCDE",
  fen: "...",
  history: ["e4", "e5"],
  turn: "w",
  status: "active" | "check" | "checkmate" | "draw" | "stalemate",
  players: {
    w: "human",
    b: "human"
  }
}
```

```js
{
  type: "move-rejected",
  reason: "out-of-turn" | "illegal-move" | "room-not-found"
}
```

```js
{
  type: "peer-left",
  roomId: "ABCDE",
  color: "w" | "b"
}
```

## Room State

Each server room should store:

```js
{
  id: "ABCDE",
  chess: Chess,
  players: {
    w: {
      socket: WebSocket,
      type: "human",
      connected: true
    },
    b: {
      socket: WebSocket,
      type: "human",
      connected: true
    }
  },
  createdAt: number,
  updatedAt: number
}
```

## Implementation Phases

### Phase 1: Clean Authoritative LAN

- Move server room logic into `src/server/rooms.js`.
- Keep one canonical `Chess` instance per room.
- Add clear room state broadcasts.
- Make client apply only server-confirmed LAN moves.
- Add `move-rejected` messages.
- Keep same-browser mode unchanged.

### Phase 2: Better Client Multiplayer Layer

- Add `src/client/multiplayer/multiplayer-client.js`.
- Move raw WebSocket handling out of `app.js`.
- Track connection state:
  - disconnected
  - connecting
  - connected
  - room-created
  - joined
  - error
- Disable LAN move input while waiting for server confirmation.

### Phase 3: Player Seats

- Make Player 1 and Player 2 settings map cleanly to white and black seats.
- In Same Browser:
  - both seats are local.
- In LAN Room:
  - creator gets white by default.
  - joiner gets black by default.
  - AI seats can be local for now.
- Later, AI can be moved server-side if needed.

### Phase 4: Reconnect And Cleanup

- Keep room alive for a short grace period after disconnect.
- Allow reconnect with room code and color token.
- Remove inactive rooms after timeout.
- Show peer-left state in UI.

### Phase 5: Remote Hosting

- Add environment config for WebSocket URL.
- Support `VITE_WS_URL`.
- Document how to run the server on a VPS.
- Keep LAN defaults working without config.

## UI Changes

- Keep top-level mode buttons:
  - Same Browser
  - LAN Room
- Under the mode buttons, keep:
  - Player 1: Human / AI
  - Player 2: Human / AI
- LAN controls:
  - Create Room
  - Join Room
  - Room Code
  - Connection Status
- During LAN play:
  - Show assigned color.
  - Show whether waiting for opponent.
  - Show whether waiting for server confirmation.

## Rules

- Same-browser mode must not depend on the server.
- LAN mode must treat the server as authoritative.
- Clients must not mutate LAN game state optimistically unless rollback is implemented.
- The server must reject illegal moves and out-of-turn moves.
- The server should broadcast full FEN after every accepted move.
- All WebSocket messages must have stable `type` values in `src/shared/message-types.js`.

## Verification

- Same-browser Human vs Human still works.
- Same-browser Human vs AI still works.
- Same-browser AI vs AI still works.
- LAN browser A creates a room.
- LAN browser B joins the room.
- Only the correct side can move from each browser.
- Illegal moves are rejected.
- Accepted moves update both browsers.
- Check/checkmate/draw state is consistent on both browsers.
- Disconnecting one player does not crash the other client.

## Recommended Next Step

Start with Phase 1 and Phase 2 together:

- Extract client WebSocket code from `app.js`.
- Extract server room code from `src/server/index.js`.
- Make LAN moves server-confirmed only.
- Add explicit `move-rejected` and full `state` broadcasts.
