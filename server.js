const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, "public")));

const rooms = new Map();
const makeCode = () => Math.random().toString(36).slice(2, 6).toUpperCase();

io.on("connection", socket => {
  socket.on("createRoom", (_, reply) => {
    let code;
    do { code = makeCode(); } while (rooms.has(code));
    rooms.set(code, { players: new Map(), scores: new Map() });
    joinRoom(socket, code, reply);
  });

  socket.on("joinRoom", (raw, reply) => {
    const code = String(raw || "").trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return reply?.({ ok:false, message:"Room not found. Check the code." });
    if (room.players.size >= 2) return reply?.({ ok:false, message:"This room is full." });
    joinRoom(socket, code, reply);
  });

  function joinRoom(client, code, reply) {
    const room = rooms.get(code);
    if (room.players.size >= 2) return reply?.({ ok:false, message:"This room is full." });
    const spawn = room.players.size === 0 ? { x:-4, z:0, yaw:Math.PI/2 } : { x:4, z:0, yaw:-Math.PI/2 };
    const player = { id:client.id, x:spawn.x, z:spawn.z, yaw:spawn.yaw, hp:100 };
    room.players.set(client.id, player);
    room.scores.set(client.id, 0);
    client.join(code);
    client.data.room = code;
    reply?.({ ok:true, code, player, players:[...room.players.values()] });
    io.to(code).emit("roomUpdate", { players:[...room.players.values()], count:room.players.size });
    if (room.players.size === 2) io.to(code).emit("matchStart");
  }

  socket.on("move", data => {
    const room = rooms.get(socket.data.room);
    const p = room?.players.get(socket.id);
    if (!p || !data) return;
    p.x = Math.max(-13, Math.min(13, Number(data.x) || 0));
    p.z = Math.max(-9, Math.min(9, Number(data.z) || 0));
    p.yaw = Number(data.yaw) || 0;
    socket.to(socket.data.room).emit("playerMoved", p);
  });

  socket.on("shoot", targetId => {
    const room = rooms.get(socket.data.room);
    const shooter = room?.players.get(socket.id);
    const target = room?.players.get(targetId);
    if (!shooter || !target || shooter.id === target.id || target.hp <= 0) return;
    // Prototype hit validation: server applies damage only to the opponent in this room.
    target.hp = Math.max(0, target.hp - 25);
    io.to(socket.data.room).emit("playerHit", { targetId, hp:target.hp, shooterId:socket.id });
    if (target.hp === 0) {
      room.scores.set(socket.id, (room.scores.get(socket.id) || 0) + 1);
      io.to(socket.data.room).emit("roundOver", { winnerId:socket.id });
      setTimeout(() => {
        if (!rooms.has(socket.data.room)) return;
        for (const p of room.players.values()) p.hp = 100;
        io.to(socket.data.room).emit("roundReset", { players:[...room.players.values()] });
      }, 3500);
    }
  });

  socket.on("disconnect", () => {
    const code = socket.data.room;
    const room = rooms.get(code);
    if (!room) return;
    room.players.delete(socket.id);
    io.to(code).emit("opponentLeft");
    if (room.players.size === 0) rooms.delete(code);
    else io.to(code).emit("roomUpdate", { players:[...room.players.values()], count:room.players.size });
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Arena 1v1 running on http://localhost:${PORT}`));