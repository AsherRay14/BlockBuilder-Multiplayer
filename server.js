const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: true, methods: ['GET', 'POST'] }
});

const PORT = process.env.PORT || 3000;
const WORLD_WIDTH = 240;
const WORLD_HEIGHT = 90;
const WORLD_SIZE = WORLD_WIDTH * WORLD_HEIGHT;
const rooms = new Map();

// Serve index.html, game.js, and the other game files from this folder.
app.use(express.static(__dirname));
app.get('/health', (_req, res) => res.json({ ok: true, game: 'BlockBuilder' }));

function makeCode() {
  let code;
  do {
    code = crypto.randomBytes(3).toString('hex').toUpperCase();
  } while (rooms.has(code));
  return code;
}

function cleanName(value) {
  const name = String(value || 'Player').replace(/[<>\r\n]/g, '').trim();
  return (name || 'Player').slice(0, 16);
}

function validWorld(world) {
  return Array.isArray(world) && world.length === WORLD_SIZE &&
    world.every(value => Number.isInteger(value) && value >= 0 && value <= 14);
}

function publicPlayer(player) {
  return {
    id: player.id,
    name: player.name,
    x: player.x,
    y: player.y,
    hp: player.hp
  };
}

io.on('connection', socket => {
  socket.on('createRoom', data => {
    if (!data || !validWorld(data.world)) {
      socket.emit('roomError', 'Could not create room: the world data was invalid.');
      return;
    }

    const code = makeCode();
    const player = {
      id: socket.id,
      name: cleanName(data.name),
      x: WORLD_WIDTH * 16,
      y: 0,
      hp: 10,
      lastHitAt: 0
    };
    const room = {
      code,
      world: data.world.slice(),
      players: new Map([[socket.id, player]])
    };

    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    socket.emit('roomCreated', { code, player: publicPlayer(player) });
  });

  socket.on('joinRoom', data => {
    const code = String(data && data.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      socket.emit('roomError', 'That room code was not found. Ask the host to create a new room.');
      return;
    }
    if (room.players.size >= 12) {
      socket.emit('roomError', 'That room is full (12 players maximum).');
      return;
    }

    const player = {
      id: socket.id,
      name: cleanName(data.name),
      x: WORLD_WIDTH * 16 + (room.players.size * 28),
      y: 0,
      hp: 10,
      lastHitAt: 0
    };
    const existingPlayers = {};
    for (const [id, other] of room.players) existingPlayers[id] = publicPlayer(other);

    room.players.set(socket.id, player);
    socket.join(code);
    socket.data.roomCode = code;
    socket.emit('roomJoined', {
      code,
      world: room.world,
      players: existingPlayers
    });
    socket.to(code).emit('playerJoined', publicPlayer(player));
  });

  socket.on('playerMove', data => {
    const code = socket.data.roomCode;
    const room = code && rooms.get(code);
    const player = room && room.players.get(socket.id);
    if (!player || !data) return;

    const x = Number(data.x);
    const y = Number(data.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;

    player.x = Math.max(0, Math.min(WORLD_WIDTH * 32 - 20, x));
    player.y = Math.max(0, Math.min(WORLD_HEIGHT * 32 - 56, y));
    socket.to(code).emit('playerMoved', publicPlayer(player));
  });

  // PLAYER VS PLAYER COMBAT
  socket.on('playerHit', data => {
    const code = socket.data.roomCode;
    const room = code && rooms.get(code);
    if (!room || !data) return;

    const attacker = room.players.get(socket.id);
    const target = room.players.get(String(data.targetId));
    if (!attacker || !target || attacker.id === target.id) return;

    const dx = (attacker.x + 10) - (target.x + 10);
    const dy = (attacker.y + 28) - (target.y + 28);
    if (Math.hypot(dx, dy) > 32 * 5) return;

    const now = Date.now();
    if (now - target.lastHitAt < 600) return;
    target.lastHitAt = now;

    const damage = Math.max(1, Math.min(5, Math.floor(Number(data.damage) || 1)));
    target.hp = Math.max(0, target.hp - damage);

    io.to(code).emit('playerDamaged', {
      id: target.id,
      hp: target.hp,
      damage,
      attackerId: attacker.id,
      attackerName: attacker.name,
      knockback: dx >= 0 ? 1 : -1
    });
  });

  // PLAYER RESPAWN
  socket.on('playerRespawn', data => {
    const code = socket.data.roomCode;
    const room = code && rooms.get(code);
    const player = room && room.players.get(socket.id);
    if (!player) return;

    player.hp = 10;
    if (data && Number.isFinite(Number(data.x)) && Number.isFinite(Number(data.y))) {
      player.x = Math.max(0, Math.min(WORLD_WIDTH * 32 - 20, Number(data.x)));
      player.y = Math.max(0, Math.min(WORLD_HEIGHT * 32 - 56, Number(data.y)));
    }
    io.to(code).emit('playerMoved', publicPlayer(player));
  });

  socket.on('blockChange', data => {
    const code = socket.data.roomCode;
    const room = code && rooms.get(code);
    if (!room || !data) return;

    const x = Number(data.x);
    const y = Number(data.y);
    const value = Number(data.v);
    if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(value)) return;
    if (x < 0 || x >= WORLD_WIDTH || y < 0 || y >= WORLD_HEIGHT || value < 0 || value > 14) return;

    room.world[y * WORLD_WIDTH + x] = value;
    socket.to(code).emit('blockChanged', { x, y, v: value });
  });

  socket.on('disconnect', () => {
    const code = socket.data.roomCode;
    const room = code && rooms.get(code);
    if (!room) return;

    room.players.delete(socket.id);
    socket.to(code).emit('playerLeft', socket.id);
    if (room.players.size === 0) rooms.delete(code);
  });
});

server.listen(PORT, () => {
  console.log(`BlockBuilder multiplayer server running on port ${PORT}`);
});
