# World of Kaiju Chess

Local-first Three.js chess game with King Kong, Godzilla, and Capybara themes.

## Run

From the project folder:

```sh
npm install
npm run dev
```

Open the Vite URL shown in the terminal, usually:

```text
http://127.0.0.1:5173/
```

## Run In VS Code

Open the project in VS Code:

```sh
code /Users/wenweiwong/Projects/games/world-of-kaiju
```

Then use the VS Code terminal:

1. Open `View > Terminal`.
2. Run `npm install`.
3. Run `npm run dev`.
4. Click the Vite URL shown in the terminal.

## LAN Multiplayer

For local-network multiplayer, run the WebSocket server in another terminal:

```sh
npm run server
```

Then run Vite on the LAN:

```sh
npm run dev:lan
```

Open the Vite LAN URL from two browsers/devices on the same network.

In VS Code, use a split terminal:

- Terminal 1: `npm run server`
- Terminal 2: `npm run dev:lan`
