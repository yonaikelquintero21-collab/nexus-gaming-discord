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
        color: '#53fc18'
      }
    ],
    channels: [
      { id: 'ch-bienvenida', serverId, name: 'bienvenida', category: '📌 BIENVENIDA & INFO', type: 'text', topic: 'WelcomeBot recibe a los nuevos jugadores del squad' },
      { id: 'ch-reglas', serverId, name: 'reglas-y-rangos', category: '📌 BIENVENIDA & INFO', type: 'text', topic: 'Normas del servidor y roles gamer' },
      { id: 'ch-general', serverId, name: 'general', category: '💬 ZONA GAMER', type: 'text', topic: 'Chat principal · Emotes Kick (:kekw:, :poggers:), GIFs y Stickers' },
      { id: 'ch-videos', serverId, name: 'clips-y-jugadas', category: '💬 ZONA GAMER', type: 'text', topic: 'Sube tus mejores clips, videos y jugadas' },
      { id: 'ch-memes', serverId, name: 'setup-y-memes', category: '💬 ZONA GAMER', type: 'text', topic: 'Comparte tu setup, GIFs y memes' },
      { id: 'ch-music', serverId, name: 'comandos-musica', category: '🤖 BOTS & MÚSICA', type: 'text', topic: 'BeatsBot & StickerBot · Usa /play, /music, /sticker, /help' },
      { id: 'vc-main', serverId, name: 'Squad Lobby', category: '🎙️ VOZ & TRANSMISIÓN', type: 'voice', topic: 'Voz y cámara para el squad' },
      { id: 'vc-stream', serverId, name: 'Stream Arena (60 FPS)', category: '🎙️ VOZ & TRANSMISIÓN', type: 'voice', topic: 'Transmite tu pantalla en vivo a 60 FPS' },
      { id: 'vc-ranked', serverId, name: 'Ranked Duo / Trio', category: '🎙️ VOZ & TRANSMISIÓN', type: 'voice', topic: 'Sala privada para rankeds' },
      { id: 'vc-chill', serverId, name: 'Sala Chill & Música', category: '🎙️ VOZ & TRANSMISIÓN', type: 'voice', topic: 'Escucha BeatsBot con tus panas' }
    ],
    messages: {
      'ch-bienvenida': [
        {
          id: uuidv4(),
          channelId: 'ch-bienvenida',
          author: 'WelcomeBot',
          isBot: true,
          botTag: 'BOT',
          avatarColor: '#53fc18',
          content: '',
          embed: {
            title: '⚡ BIENVENIDO A NEXUS GAMING',
            description: 'Servidor oficial estilo Discord + Kick. Aquí tienes bots activos, emotes animados, GIFs gaming, subida de videos y transmisión de pantalla.',
            color: '#53fc18',
            actions: [
              { label: '🎵 Activar BeatsBot', action: 'music:play', arg: 'synthwave' },
              { label: '🏆 Mandar :gg:', action: 'chat:send', arg: ':gg: :hype:' }
            ],
            fields: [
              { name: '🟢 Emotes Estilo Kick', value: 'Usa `:kekw:` `:poggers:` `:catjam:` `:gigachad:` `:sheesh:`' },
              { name: '🎬 GIFs & Stickers', value: 'Usa los botones **GIF** y **✨** en la barra de chat' },
              { name: '🖥️ Transmisión en Vivo', value: 'Entra a **Stream Arena (60 FPS)** para compartir pantalla' }
            ]
          },
          attachments: [],
          reactions: { '🔥': ['NEXUS'], '👑': ['WelcomeBot'] },
          createdAt: new Date().toISOString()
        }
      ],
      'ch-reglas': [
        {
          id: uuidv4(),
          channelId: 'ch-reglas',
          author: 'WelcomeBot',
          isBot: true,
          botTag: 'BOT',
          avatarColor: '#53fc18',
          content: '',
          embed: {
            title: '📜 REGLAS DEL SQUAD',
            description: '1. Respeto en el chat y salas de voz.\n2. Sube tus mejores clips en `#clips-y-jugadas`.\n3. Pide música en `#comandos-musica` con `/play`.\n4. ¡Disfruta y tira `:gg:`!',
            color: '#00f0ff'
          },
          attachments: [],
          reactions: {},
          createdAt: new Date().toISOString()
        }
      ],
      'ch-general': [
        {
          id: uuidv4(),
          channelId: 'ch-general',
          author: 'BeatsBot',
          isBot: true,
          botTag: 'BOT',
          avatarColor: '#10b981',
          content: '¡Qué pasa squad! :hype: :letsgo: Usa el botón **GIF**, **😎 Emotes** o **✨ Stickers** abajo para probar lo nuevo.',
          attachments: [],
          reactions: { '🔥': ['BeatsBot'] },
          createdAt: new Date().toISOString()
        }
      ],
      'ch-videos': [],
      'ch-memes': [],
      'ch-music': [
        {
          id: uuidv4(),
          channelId: 'ch-music',
          author: 'BeatsBot',
          isBot: true,
          botTag: 'BOT',
          avatarColor: '#53fc18',
          content: '',
          embed: {
            title: '🎵 BEATSBOT — ESTACIÓN DE MÚSICA GAMER',
            description: 'Elige un beat para poner ambiente en el servidor o escribe `/play <URL>` con cualquier audio MP3:',
            color: '#53fc18',
            actions: [
              { label: '▶ Synthwave', action: 'music:play', arg: 'synthwave' },
              { label: '▶ Phonk Drift', action: 'music:play', arg: 'phonk' },
              { label: '▶ Cyberpunk', action: 'music:play', arg: 'cyberpunk' },
              { label: '▶ Lo-Fi Chill', action: 'music:play', arg: 'lofi' }
            ]
          },
          attachments: [],
          reactions: {},
          createdAt: new Date().toISOString()
        }
      ]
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
    const server = { id, name: name.trim(), icon, color: color || '#53fc18' };
    state.servers.push(server);

    const textCh = { id: 'ch-' + uuidv4().slice(0, 8), serverId: id, name: 'general', category: '💬 ZONA GAMER', type: 'text', topic: 'Lobby principal' };
    const voiceCh = { id: 'vc-' + uuidv4().slice(0, 8), serverId: id, name: 'Stream Arena', category: '🎙️ VOZ & TRANSMISIÓN', type: 'voice', topic: 'Voz y pantalla' };
    state.channels.push(textCh, voiceCh);
    state.messages[textCh.id] = [];
    save();
    return { server, channels: [textCh, voiceCh] };
  },
  createChannel({ serverId, name, type, topic, category }) {
    const prefix = type === 'voice' ? 'vc-' : 'ch-';
    const cleanName = type === 'voice'
      ? name.trim()
      : name.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-_áéíóúñ]/gi, '');
    const channel = {
      id: prefix + uuidv4().slice(0, 8),
      serverId,
      name: cleanName || 'nuevo-canal',
      category: category || (type === 'voice' ? '🎙️ VOZ & TRANSMISIÓN' : '💬 ZONA GAMER'),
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
  addMessage({ channelId, author, isBot, botTag, avatarColor, content, embed, sticker, gif, replyTo, attachments }) {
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
      gif: gif || null,
      replyTo: replyTo || null,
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
