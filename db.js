const fs = require('fs');
const path = require('path');
const os = require('os');
const { v4: uuidv4 } = require('uuid');

const IS_VERCEL = Boolean(process.env.VERCEL);
const BASE_DIR = IS_VERCEL ? path.join(os.tmpdir(), 'mi-discord-data') : path.join(__dirname, 'data');
const DATA_DIR = BASE_DIR;
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'db.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const defaultData = () => {
  const serverId = 'srv-default';
  return {
    servers: [
      {
        id: serverId,
        name: 'NEXUS GAMING',
        icon: 'NX',
        color: '#8b5cf6'
      }
    ],
    channels: [
      { id: 'ch-general', serverId, name: 'general', type: 'text', topic: 'Lobby principal · Comandos: /play, /sticker, /welcome, /help' },
      { id: 'ch-videos', serverId, name: 'clips-y-jugadas', type: 'text', topic: 'Sube tus mejores clips, videos y jugadas' },
      { id: 'ch-music', serverId, name: 'musica-y-bots', type: 'text', topic: 'Pide música con /play o manda stickers con /sticker' },
      { id: 'vc-main', serverId, name: 'Squad Voice', type: 'voice', topic: 'Voz, cámara y transmisión de pantalla' },
      { id: 'vc-stream', serverId, name: 'Stream Arena', type: 'voice', topic: 'Comparte tu pantalla en vivo a 60 FPS' }
    ],
    messages: {
      'ch-general': [
        {
          id: uuidv4(),
          channelId: 'ch-general',
          author: 'WelcomeBot',
          isBot: true,
          botTag: 'BOT',
          avatarColor: '#00f0ff',
          content: '',
          embed: {
            title: '⚡ BIENVENIDO A NEXUS GAMING',
            description: 'Tu propio Discord oscuro con temática gaming, bots integrados, subida de videos y transmisión de pantalla.',
            color: '#00f0ff',
            fields: [
              { name: '🎵 BeatsBot', value: 'Usa `/play synthwave`, `/play lofi` o pega una URL de audio.' },
              { name: '✨ StickerBot', value: 'Pulsa el botón ✨ o escribe `/sticker gg` para enviar stickers.' },
              { name: '🖥️ Stream', value: 'Entra a **Stream Arena** para compartir tu pantalla.' }
            ]
          },
          attachments: [],
          reactions: { '🔥': ['NEXUS'] },
          createdAt: new Date().toISOString()
        }
      ],
      'ch-videos': [],
      'ch-music': []
    }
  };
};

let state;

function load() {
  if (fs.existsSync(DB_FILE)) {
    try {
      state = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      return;
    } catch (err) {
      console.error('Error reading db.json, resetting:', err);
    }
  }
  state = defaultData();
  save();
}

function save() {
  try {
    const tmpFile = DB_FILE + '.tmp';
    fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('Save warning:', err.message);
  }
}

load();

module.exports = {
  IS_VERCEL,
  UPLOADS_DIR,
  getState() {
    return {
      servers: state.servers,
      channels: state.channels
    };
  },
  createServer({ name, color }) {
    const id = 'srv-' + uuidv4().slice(0, 8);
    const words = name.trim().split(/\s+/);
    const icon = words.length > 1
      ? (words[0][0] + words[1][0]).toUpperCase()
      : name.trim().slice(0, 2).toUpperCase();
    const server = { id, name: name.trim(), icon, color: color || '#8b5cf6' };
    state.servers.push(server);

    const textCh = { id: 'ch-' + uuidv4().slice(0, 8), serverId: id, name: 'general', type: 'text', topic: 'Lobby principal' };
    const voiceCh = { id: 'vc-' + uuidv4().slice(0, 8), serverId: id, name: 'Squad Voice', type: 'voice', topic: 'Voz y pantalla' };
    state.channels.push(textCh, voiceCh);
    state.messages[textCh.id] = [];
    save();
    return { server, channels: [textCh, voiceCh] };
  },
  createChannel({ serverId, name, type, topic }) {
    const prefix = type === 'voice' ? 'vc-' : 'ch-';
    const cleanName = type === 'voice'
      ? name.trim()
      : name.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-_áéíóúñ]/gi, '');
    const channel = {
      id: prefix + uuidv4().slice(0, 8),
      serverId,
      name: cleanName || 'nuevo-canal',
      type: type === 'voice' ? 'voice' : 'text',
      topic: topic || ''
    };
    state.channels.push(channel);
    if (channel.type === 'text') {
      state.messages[channel.id] = [];
    }
    save();
    return channel;
  },
  deleteChannel(channelId) {
    const idx = state.channels.findIndex(c => c.id === channelId);
    if (idx === -1) return false;
    state.channels.splice(idx, 1);
    delete state.messages[channelId];
    save();
    return true;
  },
  getMessages(channelId) {
    return state.messages[channelId] || [];
  },
  addMessage({ channelId, author, isBot, botTag, avatarColor, content, embed, sticker, attachments }) {
    if (!state.messages[channelId]) state.messages[channelId] = [];
    const msg = {
      id: uuidv4(),
      channelId,
      author,
      isBot: Boolean(isBot),
      botTag: botTag || null,
      avatarColor: avatarColor || '#8b5cf6',
      content: content || '',
      embed: embed || null,
      sticker: sticker || null,
      attachments: attachments || [],
      reactions: {},
      createdAt: new Date().toISOString()
    };
    state.messages[channelId].push(msg);
    if (state.messages[channelId].length > 500) {
      state.messages[channelId] = state.messages[channelId].slice(-500);
    }
    save();
    return msg;
  },
  deleteMessage(channelId, messageId) {
    const list = state.messages[channelId];
    if (!list) return false;
    const idx = list.findIndex(m => m.id === messageId);
    if (idx === -1) return false;
    list.splice(idx, 1);
    save();
    return true;
  },
  toggleReaction(channelId, messageId, emoji, username) {
    const list = state.messages[channelId];
    if (!list) return null;
    const msg = list.find(m => m.id === messageId);
    if (!msg) return null;
    if (!msg.reactions) msg.reactions = {};
    if (!msg.reactions[emoji]) msg.reactions[emoji] = [];
    const userIdx = msg.reactions[emoji].indexOf(username);
    if (userIdx === -1) {
      msg.reactions[emoji].push(username);
    } else {
      msg.reactions[emoji].splice(userIdx, 1);
      if (msg.reactions[emoji].length === 0) delete msg.reactions[emoji];
    }
    save();
    return msg;
  }
};
