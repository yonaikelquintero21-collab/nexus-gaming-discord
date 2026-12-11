const BUILTIN_TRACKS = [
  { id: 'synthwave', title: 'Neon Nightdrive (Synthwave)', artist: 'BeatsBot Studio', bpm: 118, style: 'synthwave', duration: '∞' },
  { id: 'lofi', title: 'Midnight Respawn (Lo-Fi)', artist: 'BeatsBot Studio', bpm: 82, style: 'lofi', duration: '∞' },
  { id: 'cyberpunk', title: 'Cyber Breach 2099', artist: 'BeatsBot Studio', bpm: 128, style: 'cyberpunk', duration: '∞' },
  { id: 'phonk', title: 'Drift King Phonk', artist: 'BeatsBot Studio', bpm: 135, style: 'phonk', duration: '∞' },
  { id: 'bossfight', title: 'Final Boss Arena', artist: 'BeatsBot Studio', bpm: 145, style: 'bossfight', duration: '∞' }
];

const STICKERS = [
  { id: 'gg', label: 'GG', color: '#00f0ff', bg: '#091a24', sub: 'GOOD GAME' },
  { id: 'clutch', label: 'CLUTCH', color: '#f59e0b', bg: '#241807', sub: '1v5 WIN' },
  { id: 'pog', label: 'POG', color: '#a855f7', bg: '#1b0d29', sub: 'INSANE PLAY' },
  { id: 'ez', label: 'EZ', color: '#10b981', bg: '#082219', sub: 'TOO EASY' },
  { id: 'hype', label: 'HYPE!', color: '#f43f5e', bg: '#270a12', sub: 'LET\'S GO' },
  { id: 'afk', label: 'AFK', color: '#64748b', bg: '#11161f', sub: 'BRB' },
  { id: 'vibe', label: 'VIBE', color: '#38bdf8', bg: '#0a1c28', sub: 'CHILLIN' },
  { id: 'rip', label: 'RIP', color: '#ef4444', bg: '#260b0b', sub: 'F IN CHAT' },
  { id: 'mvp', label: 'MVP', color: '#eab308', bg: '#241d06', sub: 'TOP FRAG' },
  { id: 'carry', label: 'CARRY', color: '#22d3ee', bg: '#072026', sub: 'ON MY BACK' },
  { id: 'noob', label: 'NOOB', color: '#fb923c', bg: '#261408', sub: 'SKILL ISSUE' },
  { id: 'glhf', label: 'GLHF', color: '#34d399', bg: '#07241a', sub: 'HAVE FUN' }
];

let musicState = {
  playing: false,
  paused: false,
  currentTrack: null,
  queue: [],
  requestedBy: null
};

function createWelcomeMessage(username, channelId) {
  return {
    channelId,
    author: 'WelcomeBot',
    isBot: true,
    botTag: 'BOT',
    avatarColor: '#00f0ff',
    content: '',
    embed: {
      title: `⚡ ¡${username} ha entrado al servidor!`,
      description: `Prepárate para la partida, **${username}**. Aquí tienes los comandos rápidos de los bots:`,
      color: '#00f0ff',
      fields: [
        { name: '🎵 Música', value: '`/play synthwave` · `/play lofi` · `/skip` · `/stop`' },
        { name: '✨ Stickers', value: 'Usa el botón ✨ o `/sticker gg`' },
        { name: '❓ Ayuda', value: 'Escribe `/help` para ver todos los comandos.' }
      ]
    },
    attachments: []
  };
}

function handleCommand({ channelId, content, username }) {
  const trimmed = (content || '').trim();
  if (!trimmed.startsWith('/')) return null;

  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const arg = parts.slice(1).join(' ').trim();

  // WelcomeBot
  if (cmd === '/welcome') {
    return { messages: [createWelcomeMessage(arg || username, channelId)] };
  }

  // Help
  if (cmd === '/help') {
    return {
      messages: [{
        channelId,
        author: 'WelcomeBot',
        isBot: true,
        botTag: 'BOT',
        avatarColor: '#00f0ff',
        content: '',
        embed: {
          title: '🤖 COMANDOS DE BOTS',
          description: 'Controla música, bienvenida y stickers directamente desde el chat.',
          color: '#8b5cf6',
          fields: [
            { name: '🎵 BeatsBot (Música)', value: '`/play <synthwave|lofi|cyberpunk|phonk|bossfight|URL>`\n`/pause`, `/resume`, `/skip`, `/stop`, `/queue`, `/music`' },
            { name: '✨ StickerBot', value: '`/sticker <gg|clutch|pog|ez|hype|afk|vibe|rip|mvp|carry|noob|glhf>`' },
            { name: '👋 WelcomeBot', value: '`/welcome [nombre]`' }
          ]
        },
        attachments: []
      }]
    };
  }

  // StickerBot
  if (cmd === '/sticker' || cmd === '/stickers') {
    if (!arg || cmd === '/stickers') {
      return {
        messages: [{
          channelId,
          author: 'StickerBot',
          isBot: true,
          botTag: 'BOT',
          avatarColor: '#f43f5e',
          content: '',
          embed: {
            title: '✨ STICKERS DISPONIBLES',
            description: 'Usa `/sticker <nombre>` o abre el selector ✨ en la barra de chat:\n' + STICKERS.map(s => `\`${s.id}\``).join(' · '),
            color: '#f43f5e'
          },
          attachments: []
        }]
      };
    }
    const found = STICKERS.find(s => s.id === arg.toLowerCase());
    if (!found) {
      return {
        messages: [{
          channelId,
          author: 'StickerBot',
          isBot: true,
          botTag: 'BOT',
          avatarColor: '#f43f5e',
          content: `No encontré el sticker \`${arg}\`. Prueba con: ${STICKERS.map(s => `\`${s.id}\``).join(', ')}`,
          attachments: []
        }]
      };
    }
    return {
      messages: [{
        channelId,
        author: username,
        avatarColor: '#8b5cf6',
        content: '',
        sticker: found,
        attachments: []
      }]
    };
  }

  // BeatsBot
  if (cmd === '/music') {
    return {
      messages: [{
        channelId,
        author: 'BeatsBot',
        isBot: true,
        botTag: 'BOT',
        avatarColor: '#10b981',
        content: '',
        embed: {
          title: '🎵 CATÁLOGO DE BEATSBOT',
          description: 'Escribe `/play <nombre>` o pega una URL directa de audio (.mp3/.ogg):',
          color: '#10b981',
          fields: BUILTIN_TRACKS.map(t => ({
            name: `🎧 ${t.title}`,
            value: `Comando: \`/play ${t.id}\` · ${t.bpm} BPM`
          }))
        },
        attachments: []
      }]
    };
  }

  if (cmd === '/play') {
    if (!arg) {
      return {
        messages: [{
          channelId,
          author: 'BeatsBot',
          isBot: true,
          botTag: 'BOT',
          avatarColor: '#10b981',
          content: 'Uso: `/play synthwave` (o `lofi`, `cyberpunk`, `phonk`, `bossfight`, o una URL de audio).',
          attachments: []
        }]
      };
    }

    let track;
    if (/^https?:\/\//i.test(arg)) {
      track = {
        id: 'url-' + Date.now(),
        title: arg.split('/').pop().split('?')[0] || 'Audio Stream',
        artist: 'URL Externa',
        url: arg,
        style: 'url',
        duration: 'LIVE'
      };
    } else {
      const q = arg.toLowerCase();
      track = BUILTIN_TRACKS.find(t => t.id.includes(q) || t.title.toLowerCase().includes(q)) || BUILTIN_TRACKS[0];
    }

    if (musicState.playing && musicState.currentTrack) {
      musicState.queue.push({ ...track, requestedBy: username });
      return {
        musicState: { ...musicState },
        messages: [{
          channelId,
          author: 'BeatsBot',
          isBot: true,
          botTag: 'BOT',
          avatarColor: '#10b981',
          content: '',
          embed: {
            title: '➕ Añadido a la cola',
            description: `**${track.title}** · Pedido por ${username} (Posición #${musicState.queue.length})`,
            color: '#10b981'
          },
          attachments: []
        }]
      };
    }

    musicState = {
      playing: true,
      paused: false,
      currentTrack: { ...track, requestedBy: username },
      queue: [],
      requestedBy: username
    };

    return {
      musicState: { ...musicState },
      messages: [{
        channelId,
        author: 'BeatsBot',
        isBot: true,
        botTag: 'BOT',
        avatarColor: '#10b981',
        content: '',
        embed: {
          title: '🎵 REPRODUCIENDO AHORA',
          description: `**${track.title}** — ${track.artist}\nPedido por **${username}**`,
          color: '#10b981'
        },
        attachments: []
      }]
    };
  }

  if (cmd === '/pause') {
    if (!musicState.playing) return null;
    musicState.paused = true;
    return {
      musicState: { ...musicState },
      messages: [{
        channelId,
        author: 'BeatsBot',
        isBot: true,
        botTag: 'BOT',
        avatarColor: '#10b981',
        content: '⏸️ Música en pausa. Usa `/resume` para continuar.',
        attachments: []
      }]
    };
  }

  if (cmd === '/resume') {
    if (!musicState.playing) return null;
    musicState.paused = false;
    return {
      musicState: { ...musicState },
      messages: [{
        channelId,
        author: 'BeatsBot',
        isBot: true,
        botTag: 'BOT',
        avatarColor: '#10b981',
        content: '▶️ Reproducción reanudada.',
        attachments: []
      }]
    };
  }

  if (cmd === '/skip') {
    if (musicState.queue.length > 0) {
      const next = musicState.queue.shift();
      musicState.currentTrack = next;
      musicState.playing = true;
      musicState.paused = false;
      return {
        musicState: { ...musicState },
        messages: [{
          channelId,
          author: 'BeatsBot',
          isBot: true,
          botTag: 'BOT',
          avatarColor: '#10b981',
          content: `⏭️ Saltando a **${next.title}**`,
          attachments: []
        }]
      };
    }
    musicState = { playing: false, paused: false, currentTrack: null, queue: [], requestedBy: null };
    return {
      musicState: { ...musicState },
      messages: [{
        channelId,
        author: 'BeatsBot',
        isBot: true,
        botTag: 'BOT',
        avatarColor: '#10b981',
        content: '⏭️ No hay más canciones en la cola. Reproducción detenida.',
        attachments: []
      }]
    };
  }

  if (cmd === '/stop') {
    musicState = { playing: false, paused: false, currentTrack: null, queue: [], requestedBy: null };
    return {
      musicState: { ...musicState },
      messages: [{
        channelId,
        author: 'BeatsBot',
        isBot: true,
        botTag: 'BOT',
        avatarColor: '#10b981',
        content: '⏹️ Música detenida y cola limpiada.',
        attachments: []
      }]
    };
  }

  if (cmd === '/queue') {
    const desc = musicState.currentTrack
      ? `**Sonando:** ${musicState.currentTrack.title}\n\n` +
        (musicState.queue.length ? musicState.queue.map((t, i) => `${i + 1}. ${t.title}`).join('\n') : '_La cola está vacía_')
      : '_No hay nada reproduciéndose ahora. Usa `/play synthwave`_';
    return {
      messages: [{
        channelId,
        author: 'BeatsBot',
        isBot: true,
        botTag: 'BOT',
        avatarColor: '#10b981',
        content: '',
        embed: { title: '🎶 COLA DE REPRODUCCIÓN', description: desc, color: '#10b981' },
        attachments: []
      }]
    };
  }

  return null;
}

module.exports = {
  BUILTIN_TRACKS,
  STICKERS,
  getMusicState: () => ({ ...musicState }),
  createWelcomeMessage,
  handleCommand
};
