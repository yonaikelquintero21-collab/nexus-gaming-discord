const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const db = require('./db');
const bots = require('./bots');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 1e7
});

const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(db.UPLOADS_DIR));

// Multer configuration for video, image, audio, and file uploads (up to 500MB locally)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, db.UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${uuidv4().slice(0, 8)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: db.IS_VERCEL ? 4.5 * 1024 * 1024 : 500 * 1024 * 1024 }
});

// REST API
app.get('/api/state', (req, res) => {
  res.json({
    ...db.getState(),
    isVercel: db.IS_VERCEL
  });
});

app.get('/api/bots', (req, res) => {
  res.json({
    tracks: bots.BUILTIN_TRACKS,
    emotes: bots.KICK_EMOTES,
    stickers: bots.STICKERS,
    gifs: bots.GAMING_GIFS,
    musicState: bots.getMusicState()
  });
});

app.post('/api/servers', (req, res) => {
  const { name, color } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'El nombre del servidor es requerido' });
  }
  const result = db.createServer({ name, color });
  io.emit('state:updated', db.getState());
  res.status(201).json(result);
});

app.post('/api/channels', (req, res) => {
  const { serverId, name, type, topic } = req.body;
  if (!serverId || !name || !name.trim()) {
    return res.status(400).json({ error: 'serverId y name son requeridos' });
  }
  const channel = db.createChannel({ serverId, name, type, topic });
  io.emit('state:updated', db.getState());
  res.status(201).json(channel);
});

app.delete('/api/channels/:id', (req, res) => {
  const ok = db.deleteChannel(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Canal no encontrado' });
  io.emit('state:updated', db.getState());
  res.json({ ok: true });
});

app.get('/api/channels/:id/messages', (req, res) => {
  res.json(db.getMessages(req.params.id));
});

app.post('/api/channels/:id/messages', (req, res) => {
  const channelId = req.params.id;
  const { author, avatarColor, content, attachments, sticker, gif, replyTo } = req.body;
  const username = author || 'Gamer';

  const msg = db.addMessage({
    channelId,
    author: username,
    avatarColor: avatarColor || '#8b5cf6',
    content: content || '',
    sticker: sticker || null,
    gif: gif || null,
    replyTo: replyTo || null,
    attachments: attachments || []
  });
  io.to(`text:${channelId}`).emit('chat:message', msg);

  const botResult = bots.handleCommand({ channelId, content, username });
  const botMessages = [];
  if (botResult) {
    if (botResult.messages) {
      for (const bm of botResult.messages) {
        const savedBm = db.addMessage(bm);
        botMessages.push(savedBm);
        io.to(`text:${channelId}`).emit('chat:message', savedBm);
      }
    }
    if (botResult.musicState) {
      io.emit('music:state', botResult.musicState);
    }
  }

  res.status(201).json({
    message: msg,
    botMessages,
    musicState: bots.getMusicState()
  });
});

app.delete('/api/channels/:id/messages/:messageId', (req, res) => {
  const ok = db.deleteMessage(req.params.id, req.params.messageId);
  if (!ok) return res.status(404).json({ error: 'Mensaje no encontrado' });
  io.to(`text:${req.params.id}`).emit('chat:deleted', {
    channelId: req.params.id,
    messageId: req.params.messageId
  });
  res.json({ ok: true });
});

app.post('/api/channels/:id/messages/:messageId/react', (req, res) => {
  const { emoji, username } = req.body;
  const updated = db.toggleReaction(req.params.id, req.params.messageId, emoji, username || 'Gamer');
  if (!updated) return res.status(404).json({ error: 'Mensaje no encontrado' });
  io.to(`text:${req.params.id}`).emit('chat:updated', updated);
  res.json(updated);
});

app.post('/api/music/control', (req, res) => {
  const { action, track, channelId, username } = req.body;
  const cmdMap = {
    play: `/play ${track || 'synthwave'}`,
    pause: '/pause',
    resume: '/resume',
    skip: '/skip',
    stop: '/stop'
  };
  const cmd = cmdMap[action];
  if (!cmd) return res.status(400).json({ error: 'Acción inválida' });

  const targetChannel = channelId || 'ch-general';
  const result = bots.handleCommand({ channelId: targetChannel, content: cmd, username: username || 'Gamer' });
  if (result && result.messages) {
    for (const bm of result.messages) {
      const savedBm = db.addMessage(bm);
      io.to(`text:${targetChannel}`).emit('chat:message', savedBm);
    }
  }
  const state = bots.getMusicState();
  io.emit('music:state', state);
  res.json({ musicState: state });
});

app.post('/api/upload', upload.array('files', 10), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'No se subió ningún archivo' });
  }
  const attachments = req.files.map(f => ({
    id: uuidv4(),
    url: `/uploads/${f.filename}`,
    originalName: f.originalname,
    mimetype: f.mimetype,
    size: f.size
  }));
  res.json({ attachments });
});

// Real-time state (Socket.IO for local/Node server)
const onlineUsers = new Map();
const voiceRooms = new Map();
const welcomedUsers = new Set();

function broadcastOnlineUsers() {
  const botUsers = [
    { id: 'bot-welcome', username: 'WelcomeBot', isBot: true, avatarColor: '#00f0ff' },
    { id: 'bot-beats', username: 'BeatsBot', isBot: true, avatarColor: '#10b981' },
    { id: 'bot-sticker', username: 'StickerBot', isBot: true, avatarColor: '#f43f5e' }
  ];
  io.emit('users:online', [...botUsers, ...Array.from(onlineUsers.values())]);
}

function broadcastVoiceParticipants(voiceChannelId) {
  const room = voiceRooms.get(voiceChannelId);
  const participants = room
    ? Array.from(room).map(id => onlineUsers.get(id)).filter(Boolean)
    : [];
  io.emit('voice:participants', { voiceChannelId, participants });
}

function getAllVoiceStates() {
  const result = {};
  for (const [channelId, room] of voiceRooms.entries()) {
    result[channelId] = Array.from(room).map(id => onlineUsers.get(id)).filter(Boolean);
  }
  return result;
}

io.on('connection', (socket) => {
  socket.on('user:register', ({ username, avatarColor }) => {
    const cleanName = username || 'Gamer';
    onlineUsers.set(socket.id, {
      id: socket.id,
      username: cleanName,
      avatarColor: avatarColor || '#8b5cf6',
      voiceChannelId: null,
      muted: false,
      deafened: false,
      screenSharing: false,
      cameraOn: false
    });
    broadcastOnlineUsers();
    socket.emit('voice:all-states', getAllVoiceStates());
    socket.emit('music:state', bots.getMusicState());

    if (!welcomedUsers.has(cleanName)) {
      welcomedUsers.add(cleanName);
      const welcomeMsg = db.addMessage(bots.createWelcomeMessage(cleanName, 'ch-bienvenida'));
      io.to('text:ch-bienvenida').emit('chat:message', welcomeMsg);
    }
  });

  socket.on('user:update-profile', ({ username, avatarColor }) => {
    const user = onlineUsers.get(socket.id);
    if (!user) return;
    if (username) user.username = username;
    if (avatarColor) user.avatarColor = avatarColor;
    broadcastOnlineUsers();
    if (user.voiceChannelId) broadcastVoiceParticipants(user.voiceChannelId);
  });

  socket.on('channel:join', (channelId) => {
    socket.join(`text:${channelId}`);
  });

  socket.on('channel:leave', (channelId) => {
    socket.leave(`text:${channelId}`);
  });

  socket.on('chat:message', (payload) => {
    const user = onlineUsers.get(socket.id);
    const username = user ? user.username : (payload.author || 'Gamer');
    const avatarColor = user ? user.avatarColor : (payload.avatarColor || '#8b5cf6');

    const msg = db.addMessage({
      channelId: payload.channelId,
      author: username,
      avatarColor,
      content: payload.content,
      sticker: payload.sticker || null,
      gif: payload.gif || null,
      replyTo: payload.replyTo || null,
      attachments: payload.attachments
    });
    io.to(`text:${payload.channelId}`).emit('chat:message', msg);

    const botResult = bots.handleCommand({
      channelId: payload.channelId,
      content: payload.content,
      username
    });
    if (botResult) {
      if (botResult.messages) {
        for (const bm of botResult.messages) {
          const savedBm = db.addMessage(bm);
          io.to(`text:${payload.channelId}`).emit('chat:message', savedBm);
        }
      }
      if (botResult.musicState) {
        io.emit('music:state', botResult.musicState);
      }
    }
  });

  socket.on('chat:delete', ({ channelId, messageId }) => {
    const ok = db.deleteMessage(channelId, messageId);
    if (ok) {
      io.to(`text:${channelId}`).emit('chat:deleted', { channelId, messageId });
    }
  });

  socket.on('chat:react', ({ channelId, messageId, emoji }) => {
    const user = onlineUsers.get(socket.id);
    if (!user) return;
    const updated = db.toggleReaction(channelId, messageId, emoji, user.username);
    if (updated) {
      io.to(`text:${channelId}`).emit('chat:updated', updated);
    }
  });

  socket.on('chat:typing', ({ channelId, isTyping }) => {
    const user = onlineUsers.get(socket.id);
    if (!user) return;
    socket.to(`text:${channelId}`).emit('chat:typing', {
      channelId,
      username: user.username,
      isTyping
    });
  });

  // Voice & Screen Share Signaling
  socket.on('voice:join', (voiceChannelId) => {
    const user = onlineUsers.get(socket.id);
    if (!user) return;

    if (user.voiceChannelId && user.voiceChannelId !== voiceChannelId) {
      leaveVoiceChannel(socket, user);
    }

    if (!voiceRooms.has(voiceChannelId)) {
      voiceRooms.set(voiceChannelId, new Set());
    }
    const room = voiceRooms.get(voiceChannelId);
    const existingPeers = Array.from(room).filter(id => id !== socket.id);

    room.add(socket.id);
    user.voiceChannelId = voiceChannelId;
    socket.join(`voice:${voiceChannelId}`);

    socket.emit('voice:peers', {
      voiceChannelId,
      peers: existingPeers.map(id => onlineUsers.get(id)).filter(Boolean)
    });

    broadcastOnlineUsers();
    broadcastVoiceParticipants(voiceChannelId);
  });

  socket.on('voice:leave', () => {
    const user = onlineUsers.get(socket.id);
    if (user) leaveVoiceChannel(socket, user);
  });

  socket.on('voice:state', (partialState) => {
    const user = onlineUsers.get(socket.id);
    if (!user) return;
    Object.assign(user, partialState);
    if (user.voiceChannelId) {
      broadcastVoiceParticipants(user.voiceChannelId);
    }
    broadcastOnlineUsers();
  });

  socket.on('webrtc:offer', ({ targetId, offer, streamType }) => {
    io.to(targetId).emit('webrtc:offer', {
      fromId: socket.id,
      fromUser: onlineUsers.get(socket.id),
      offer,
      streamType
    });
  });

  socket.on('webrtc:answer', ({ targetId, answer }) => {
    io.to(targetId).emit('webrtc:answer', {
      fromId: socket.id,
      answer
    });
  });

  socket.on('webrtc:ice-candidate', ({ targetId, candidate }) => {
    io.to(targetId).emit('webrtc:ice-candidate', {
      fromId: socket.id,
      candidate
    });
  });

  socket.on('disconnect', () => {
    const user = onlineUsers.get(socket.id);
    if (user && user.voiceChannelId) {
      leaveVoiceChannel(socket, user);
    }
    onlineUsers.delete(socket.id);
    broadcastOnlineUsers();
  });
});

function leaveVoiceChannel(socket, user) {
  const prevId = user.voiceChannelId;
  if (!prevId) return;
  const room = voiceRooms.get(prevId);
  if (room) {
    room.delete(socket.id);
    if (room.size === 0) voiceRooms.delete(prevId);
  }
  socket.leave(`voice:${prevId}`);
  socket.to(`voice:${prevId}`).emit('voice:peer-left', { peerId: socket.id });
  user.voiceChannelId = null;
  user.screenSharing = false;
  user.cameraOn = false;
  broadcastVoiceParticipants(prevId);
  broadcastOnlineUsers();
}

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`\n🚀 NEXUS GAMING (Mi Discord) corriendo en: http://localhost:${PORT}\n`);
  });
}

module.exports = app;
