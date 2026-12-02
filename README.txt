BLOCKBUILDER MULTIPLAYER - FIRST VERSION

FILES
- index.html: game page; loads Socket.IO before game.js.
- game.js: your existing BlockBuilder game with first multiplayer support added.
- server.js: Node.js multiplayer server.
- package.json: server dependencies and start command.

RUN THE SERVER ON A COMPUTER
1. Install Node.js (version 18 or newer).
2. Put all four files in the same folder.
3. Open a terminal in that folder.
4. Run: npm install
5. Run: npm start
6. Open http://localhost:3000 in your browser.

HOW TO PLAY ONLINE
1. Click ONLINE.
2. Click CREATE WORLD and enter your player name.
3. Share the room code shown in the upper-right corner with a friend.
4. Your friend opens the same hosted game, clicks ONLINE, then JOIN WORLD.
5. They enter their name and your room code.

IMPORTANT LIMITATIONS OF THIS FIRST VERSION
- The server must be running and reachable by both players. These files do not deploy or host the server by themselves.
- The multiplayer server keeps rooms in memory. If the server restarts, rooms disappear.
- The Overworld is shared: player movement and block changes synchronize. Other dimensions, mobs, combat, inventory, time of day, and chat are not synchronized yet.
- Up to 12 players can join one room.
- This is a first playable multiplayer foundation, not a hardened public production server.

FOR MIRG.AI
Mirg.ai can host or edit the browser game files, but the multiplayer Node.js server must run on a host that supports a persistent Node.js process and WebSocket connections. The browser page and server should use the same public origin for this setup.
