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
const MAX_BLOCK = 17; // 0 = air ... 15 Doom Rock, 16 Ember Block, 17 Lava
const MODES = ['s', 'c', 'z']; // rooms are peaceful: Survival, Creative or Zen (no Hardcore online)
const MAX_DIMENSION = 3; // 0 Overworld, 1 Void, 2 Loot World, 3 The Doom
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
    world.every(value => Number.isInteger(value) && value >= 0 && value <= MAX_BLOCK);
}

function publicPlayer(player) {
  return { id: player.id, name: player.name, x: player.x, y: player.y, d: player.d || 0, hp: player.hp == null ? 10 : player.hp };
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
      lastAttack: 0
    };
    const room = {
      code,
      mode: MODES.includes(data.mode) ? data.mode : 's',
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
      lastAttack: 0
    };
    const existingPlayers = {};
    for (const [id, other] of room.players) existingPlayers[id] = publicPlayer(other);

    room.players.set(socket.id, player);
    socket.join(code);
    socket.data.roomCode = code;
    socket.emit('roomJoined', {
      code,
      mode: room.mode,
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
    const dim = Number(data.d);
    player.d = Number.isInteger(dim) && dim >= 0 && dim <= MAX_DIMENSION ? dim : 0;
    socket.to(code).emit('playerMoved', publicPlayer(player));
  });

  socket.on('blockChange', data => {
    const code = socket.data.roomCode;
    const room = code && rooms.get(code);
    if (!room || !data) return;

    const x = Number(data.x);
    const y = Number(data.y);
    const value = Number(data.v);
    if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(value)) return;
    if (x < 0 || x >= WORLD_WIDTH || y < 0 || y >= WORLD_HEIGHT || value < 0 || value > MAX_BLOCK) return;

    room.world[y * WORLD_WIDTH + x] = value;
    socket.to(code).emit('blockChanged', { x, y, v: value });
  });


  // Server-validated player-versus-player combat. Clients cannot choose damage or range.
  socket.on('playerAttack', data => {
    const code = socket.data.roomCode;
    const room = code && rooms.get(code);
    const attacker = room && room.players.get(socket.id);
    if (!attacker || !data) return;
    const target = room.players.get(String(data.targetId || ''));
    if (!target || target.id === attacker.id || (target.d || 0) !== (attacker.d || 0)) return;
    const now = Date.now();
    if (now - (attacker.lastAttack || 0) < 400) return;
    const distance = Math.hypot((attacker.x + 10) - (target.x + 10), (attacker.y + 28) - (target.y + 28));
    if (distance > 128) return;
    attacker.lastAttack = now;
    const requestedDamage = Number(data.damage);
    const damage = requestedDamage >= 5 ? 5 : requestedDamage >= 3 ? 3 : 1;
    target.hp = Math.max(0, (target.hp == null ? 10 : target.hp) - damage);
    let respawn = false;
    if (target.hp <= 0) {
      target.hp = 10;
      target.x = WORLD_WIDTH * 16 + Math.floor(Math.random() * 120 - 60);
      target.y = 0;
      respawn = true;
    }
    io.to(code).emit('playerDamaged', {
      id: target.id,
      hp: target.hp,
      by: attacker.name,
      x: target.x,
      y: target.y,
      respawn
    });
  });

  socket.on('chat', data => {
    const code = socket.data.roomCode;
    const room = code && rooms.get(code);
    const player = room && room.players.get(socket.id);
    if (!player || !data) return;

    const text = String(data.text || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80);
    if (!text) return;

    // Slow down spamming: one message every 0.4 seconds per player.
    const now = Date.now();
    if (now - (player.lastChat || 0) < 400) return;
    player.lastChat = now;

    io.to(code).emit('chat', { id: socket.id, name: player.name, text });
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
