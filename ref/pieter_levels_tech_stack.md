# Tech Stack: Pieter Levels' Browser-Based Flight Simulator (Fly.pieter)

Despite being built rapidly, the underlying architecture for a browser-based MMO flight simulator relies on extremely fast, lightweight web technologies rather than heavy traditional game engines. 

Below is the reconstructed tech stack used to power the real-time 3D flight experience, excluding the AI coding tools used to write it.

## 1. Frontend (Client-Side)
The client is designed to be as lightweight as possible to ensure instant loading times directly in the browser without requiring downloads.

* **Core Logic & Physics:** Vanilla JavaScript (ES6+). Custom physics algorithms are used to calculate thrust, lift, drag, and gravity rather than relying on a heavy physics engine.
* **Rendering:** HTML5 Canvas / WebGL. 3D objects (airplanes, ground, simple obstacles) are rendered directly using browser APIs. (While standard raw JS was used, similar web-based 3D games often leverage lightweight wrappers like *Three.js*).
* **Markup & Styling:** Vanilla HTML & CSS. Minimal DOM elements used solely for the HUD (Heads Up Display), menus, and leaderboards.

## 2. Backend & Networking (Server-Side)
The most critical part of an MMO flight simulator is handling the real-time spatial data of hundreds of players simultaneously.

* **Runtime Environment:** Node.js. Chosen for its fast, event-driven architecture, which is ideal for handling continuous streams of player coordinates.
* **Real-Time Communication:** WebSockets (via libraries like `ws` or `Socket.io`). This creates a persistent, two-way connection between the browser and the server to broadcast pitch, yaw, roll, and throttle inputs at 30-60 ticks per second.
* **Peer-to-Peer Networking (Optional/Hybrid):** WebRTC / PeerJS. To reduce server load, player-to-player interactions (like seeing exactly where another plane is locally) can be offloaded to direct browser-to-browser connections, falling back to the main server when necessary.

## 3. Database & State Management
Because the game is heavily real-time, traditional databases are too slow for active gameplay. Instead, a multi-tiered approach to data is required.

* **Active Gameplay State:** In-Memory Server State (RAM). The exact X, Y, Z coordinates of every active plane are held purely in the server's memory. This data is highly ephemeral and is updated dozens of times per second.
* **Fast Data / Queueing (If scaled):** Redis. If the server needs to handle thousands of concurrent connections across multiple Node instances, a Redis instance is used as an ultra-fast message broker to sync player locations across servers.
* **Persistent Storage (Database):** SQLite. Pieter Levels is famous for relying on SQLite for almost all of his projects due to its simplicity and portability as a single file. In the flight simulator, this is strictly used for persistent, non-gameplay data, such as:
    * User accounts and authentication.
    * High scores, kill/death ratios, and leaderboards.
    * Player customization saves (e.g., plane color or callsign).

## 4. Hosting & Deployment
* **Server Hosting:** VPS (Virtual Private Server) such as Hetzner, DigitalOcean, or AWS EC2. Real-time WebSocket servers cannot be deployed on standard serverless architectures (like Vercel or AWS Lambda) because they require long-lived connections.
* **Domain & Proxy:** Cloudflare. Used for DNS routing, basic DDoS protection, and caching the static HTML/JS frontend assets globally.
