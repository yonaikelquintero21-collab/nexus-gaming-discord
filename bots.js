const BUILTIN_TRACKS = [
  { id: 'synthwave', title: 'Neon Nightdrive (Synthwave)', artist: 'BeatsBot Studio', bpm: 118, style: 'synthwave', duration: '∞' },
  { id: 'lofi', title: 'Midnight Respawn (Lo-Fi)', artist: 'BeatsBot Studio', bpm: 82, style: 'lofi', duration: '∞' },
  { id: 'cyberpunk', title: 'Cyber Breach 2099', artist: 'BeatsBot Studio', bpm: 128, style: 'cyberpunk', duration: '∞' },
  { id: 'phonk', title: 'Drift King Phonk', artist: 'BeatsBot Studio', bpm: 135, style: 'phonk', duration: '∞' },
  { id: 'bossfight', title: 'Final Boss Arena', artist: 'BeatsBot Studio', bpm: 145, style: 'bossfight', duration: '∞' },
  { id: 'kickhype', title: 'Kick Stream Hype Beat', artist: 'DJ Kick Bot', bpm: 126, style: 'cyberpunk', duration: '∞' }
];

const KICK_EMOTES = [
  { id: 'kekw', code: ':kekw:', label: 'KEKW', emoji: '🤣', color: '#53fc18', anim: 'shake' },
  { id: 'poggers', code: ':poggers:', label: 'POGGERS', emoji: '😲', color: '#00f0ff', anim: 'bounce' },
  { id: 'catjam', code: ':catjam:', label: 'catJAM', emoji: '🐱', color: '#a855f7', anim: 'jam' },
  { id: 'gigachad', code: ':gigachad:', label: 'CHAD', emoji: '🗿', color: '#f59e0b', anim: 'glow' },
  { id: 'sheesh', code: ':sheesh:', label: 'SHEESH', emoji: '🥶', color: '#38bdf8', anim: 'pulse' },
  { id: 'clutch', code: ':clutch:', label: 'CLUTCH', emoji: '🎯', color: '#f43f5e', anim: 'bounce' },
  { id: 'hype', code: ':hype:', label: 'HYPE', emoji: '⚡', color: '#53fc18', anim: 'pulse' },
  { id: 'gg', code: ':gg:', label: 'GG', emoji: '🏆', color: '#eab308', anim: 'glow' },
  { id: 'w', code: ':w:', label: 'W', emoji: '👑', color: '#53fc18', anim: 'bounce' },
  { id: 'l', code: ':l:', label: 'L', emoji: '💀', color: '#ef4444', anim: 'shake' },
  { id: 'cracked', code: ':cracked:', label: 'CRACKED', emoji: '🔥', color: '#fb923c', anim: 'pulse' },
  { id: 'letsgo', code: ':letsgo:', label: 'LETSGO', emoji: '🚀', color: '#00f0ff', anim: 'bounce' },
  { id: 'sus', code: ':sus:', label: 'SUS', emoji: '👀', color: '#f43f5e', anim: 'shake' },
  { id: 'pepega', code: ':pepega:', label: 'PEPEGA', emoji: '🐸', color: '#53fc18', anim: 'jam' },
  { id: 'rip', code: ':rip:', label: 'RIP', emoji: '⚰️', color: '#94a3b8', anim: 'shake' },
  { id: 'mvp', code: ':mvp:', label: 'MVP', emoji: '💎', color: '#00f0ff', anim: 'glow' }
];

const STICKERS = [
  { id: 'gg', label: 'GG', color: '#53fc18', bg: '#071c0a', sub: 'GOOD GAME' },
  { id: 'clutch', label: 'CLUTCH', color: '#f59e0b', bg: '#241807', sub: '1v5 WIN' },
  { id: 'pog', label: 'POG', color: '#a855f7', bg: '#1b0d29', sub: 'INSANE PLAY' },
  { id: 'ez', label: 'EZ', color: '#00f0ff', bg: '#061d24', sub: 'TOO EASY' },
  { id: 'hype', label: 'HYPE!', color: '#f43f5e', bg: '#270a12', sub: 'LET\'S GO' },
  { id: 'afk', label: 'AFK', color: '#64748b', bg: '#11161f', sub: 'BRB' },
  { id: 'vibe', label: 'VIBE', color: '#38bdf8', bg: '#0a1c28', sub: 'CHILLIN' },
  { id: 'rip', label: 'RIP', color: '#ef4444', bg: '#260b0b', sub: 'F IN CHAT' },
  { id: 'mvp', label: 'MVP', color: '#eab308', bg: '#241d06', sub: 'TOP FRAG' },
  { id: 'carry', label: 'CARRY', color: '#22d3ee', bg: '#072026', sub: 'ON MY BACK' },
  { id: 'noob', label: 'NOOB', color: '#fb923c', bg: '#261408', sub: 'SKILL ISSUE' },
  { id: 'glhf', label: 'GLHF', color: '#53fc18', bg: '#071f0c', sub: 'HAVE FUN' }
];

const GAMING_GIFS = [
  { id: 'victory', title: 'VICTORY ROYALE', tag: 'win', color: '#53fc18', accent: '#00f0ff', icon: '🏆', sub: 'GG EZ CLAP' },
  { id: 'headshot', title: 'HEADSHOT!', tag: 'aim', color: '#f43f5e', accent: '#fb923c', icon: '🎯', sub: '100% PRECISION' },
  { id: 'hype-train', title: 'HYPE TRAIN', tag: 'hype', color: '#8b5cf6', accent: '#53fc18', icon: '🚄', sub: 'CHAT GOING CRAZY' },
  { id: 'live-stream', title: 'STREAM EN VIVO', tag: 'stream', color: '#f43f5e', accent: '#00f0ff', icon: '🔴', sub: '60 FPS ULTRA' },
  { id: 'catjam-vibe', title: 'CATJAM VIBE', tag: 'music', color: '#a855f7', accent: '#00f0ff', icon: '🐱', sub: 'DROP THE BEAT' },
  { id: 'rage-quit', title: 'RAGE QUIT', tag: 'fail', color: '#ef4444', accent: '#f59e0b', icon: '💥', sub: 'ALT + F4' },
  { id: 'gigachad-w', title: 'GIGACHAD W', tag: 'chad', color: '#eab308', accent: '#53fc18', icon: '🗿', sub: 'ABSOLUTE W' },
  { id: 'loading-next', title: 'NEXT MATCH', tag: 'queue', color: '#00f0ff', accent: '#8b5cf6', icon: '⚡', sub: 'READY UP' }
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
    avatarColor: '#53fc18',
    content: '',
    embed: {
      title: `⚡ ¡${username} SE UNIÓ AL SQUAD!`,
      description: `Bienvenido a **NEXUS GAMING**, **${username}**. Ya estás listo para chatear, mandar emotes estilo Kick, escuchar música y transmitir pantalla.`,
      color: '#53fc18',
      actions: [
        { label: '🎵 Poner Synthwave', action: 'music:play', arg: 'synthwave' },
        { label: '🎧 Poner Lo-Fi', action: 'music:play', arg: 'lofi' },
        { label: '🏆 Mandar :gg:', action: 'chat:send', arg: ':gg: :hype:' }
      ],
      fields: [
        { name: '🎵 BeatsBot', value: '`/play synthwave` · `/play phonk` · `/skip`' },
        { name: '🟢 Kick Emotes & GIFs', value: 'Usa `:kekw:` `:poggers:` `:catjam:` o los botones 😎 / GIF' },
        { name: '🖥️ Stream 60 FPS', value: 'Entra a **Stream Arena** para transmitir pantalla' }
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

  if (cmd === '/welcome') {
    return { messages: [createWelcomeMessage(arg || username, channelId)] };
  }

  if (cmd === '/help') {
    return {
      messages: [{
        channelId,
        author: 'WelcomeBot',
        isBot: true,
        botTag: 'BOT',
        avatarColor: '#53fc18',
        content: '',
        embed: {
          title: '🤖 CENTRO DE COMANDOS GAMER',
          description: 'Todos los bots activos en el servidor:',
          color: '#00f0ff',
          fields: [
            { name: '🎵 BeatsBot (Música)', value: '`/play <synthwave|lofi|cyberpunk|phonk|bossfight|kickhype|URL>`\n`/pause`, `/resume`, `/skip`, `/stop`, `/queue`, `/music`' },
            { name: '✨ StickerBot & Kick Emotes', value: '`/sticker <gg|clutch|pog|ez|hype>`\nEmotes inline: `:kekw:` `:poggers:` `:catjam:` `:gigachad:` `:sheesh:`' },
            { name: '👋 WelcomeBot', value: '`/welcome [nombre]`' }
          ]
        },
        attachments: []
      }]
    };
  }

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
            description: 'Usa `/sticker <nombre>` o abre el selector ✨:\n' + STICKERS.map(s => `\`${s.id}\``).join(' · '),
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

  if (cmd === '/music') {
    return {
      messages: [{
        channelId,
        author: 'BeatsBot',
        isBot: true,
        botTag: 'BOT',
        avatarColor: '#53fc18',
        content: '',
        embed: {
          title: '🎵 BEATSBOT — PANEL DE MÚSICA',
          description: 'Haz clic en un botón o escribe `/play <nombre>` / URL de audio:',
          color: '#53fc18',
          actions: [
            { label: '▶ Synthwave', action: 'music:play', arg: 'synthwave' },
            { label: '▶ Phonk', action: 'music:play', arg: 'phonk' },
            { label: '▶ Boss Fight', action: 'music:play', arg: 'bossfight' },
            { label: '▶ Lo-Fi', action: 'music:play', arg: 'lofi' }
          ],
          fields: BUILTIN_TRACKS.map(t => ({
            name: `🎧 ${t.title}`,
            value: `\`/play ${t.id}\` · ${t.bpm} BPM`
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
          avatarColor: '#53fc18',
          content: 'Uso: `/play synthwave` (`lofi`, `cyberpunk`, `phonk`, `bossfight`, `kickhype` o una URL).',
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
          avatarColor: '#53fc18',
          content: '',
          embed: {
            title: '➕ Añadido a la cola',
            description: `**${track.title}** · Pedido por ${username} (Posición #${musicState.queue.length})`,
            color: '#53fc18'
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
        avatarColor: '#53fc18',
        content: '',
        embed: {
          title: '🎵 REPRODUCIENDO AHORA',
          description: `**${track.title}** — ${track.artist}\nPedido por **${username}**`,
          color: '#53fc18',
          actions: [
            { label: '⏸️ Pausar', action: 'music:pause', arg: '' },
            { label: '⏭️ Siguiente', action: 'music:skip', arg: '' },
            { label: '⏹️ Detener', action: 'music:stop', arg: '' }
          ]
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
        avatarColor: '#53fc18',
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
        avatarColor: '#53fc18',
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
          avatarColor: '#53fc18',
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
        avatarColor: '#53fc18',
        content: '⏭️ Cola terminada. Reproducción detenida.',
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
        avatarColor: '#53fc18',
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
        avatarColor: '#53fc18',
        content: '',
        embed: { title: '🎶 COLA DE REPRODUCCIÓN', description: desc, color: '#53fc18' },
        attachments: []
      }]
    };
  }

  return null;
}

module.exports = {
  BUILTIN_TRACKS,
  KICK_EMOTES,
  STICKERS,
  GAMING_GIFS,
  getMusicState: () => ({ ...musicState }),
  createWelcomeMessage,
  handleCommand
};
