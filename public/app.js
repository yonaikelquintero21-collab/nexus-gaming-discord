const hasSocketIO = typeof io !== 'undefined' && !window.__noSocketIO;
const socket = hasSocketIO ? io({ reconnectionAttempts: 3, timeout: 3000 }) : null;
let useRestMode = !hasSocketIO;

// Profile persistence
const savedProfile = JSON.parse(localStorage.getItem('mi_discord_profile') || 'null');
const myProfile = savedProfile || {
  username: 'Gamer-' + Math.floor(100 + Math.random() * 900),
  avatarColor: '#53fc18'
};

// App State
let appState = { servers: [], channels: [], isVercel: false };
let currentServerId = null;
let currentTextChannelId = null;
let currentVoiceChannelId = null;
let onlineUsers = [];
let voiceStates = {};
let pendingFiles = [];
let replyTarget = null;
let botCatalog = { tracks: [], emotes: [], stickers: [], gifs: [] };
let pollTimer = null;
let lastMessageCount = 0;

// Voice / WebRTC State
let localAudioStream = null;
let localCameraStream = null;
let localScreenStream = null;
let isMuted = false;
let isDeafened = false;
let isCameraOn = false;
let isScreenSharing = false;
let focusedPeerId = null;

const peers = new Map();
const rtcConfig = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

// BeatsBot Audio Engine
let audioCtx = null;
let synthTimer = null;
let externalAudio = null;
let currentMusicState = { playing: false, paused: false, currentTrack: null };

// DOM Elements
const serverListEl = document.getElementById('server-list');
const currentServerNameEl = document.getElementById('current-server-name');
const channelScrollEl = document.getElementById('channel-scroll');
const headerIconEl = document.getElementById('header-icon');
const headerChannelNameEl = document.getElementById('header-channel-name');
const headerChannelTopicEl = document.getElementById('header-channel-topic');
const messagesContainerEl = document.getElementById('messages-container');
const messageInputEl = document.getElementById('message-input');
const chatFormEl = document.getElementById('chat-form');
const fileInputEl = document.getElementById('file-input');
const pendingAttachmentsEl = document.getElementById('pending-attachments');
const uploadProgressBarEl = document.getElementById('upload-progress-bar');
const uploadProgressFillEl = document.getElementById('upload-progress-fill');
const uploadProgressTextEl = document.getElementById('upload-progress-text');
const botsListEl = document.getElementById('bots-list');
const membersListEl = document.getElementById('members-list');
const onlineCountEl = document.getElementById('online-count');
const membersSidebarEl = document.getElementById('members-sidebar');
const typingIndicatorEl = document.getElementById('typing-indicator');
const replyBarEl = document.getElementById('reply-bar');

// Music DOM
const musicPanelEl = document.getElementById('music-player-panel');
const musicTrackTitleEl = document.getElementById('music-track-title');
const musicEqEl = document.getElementById('music-eq');
const btnMusicToggleEl = document.getElementById('btn-music-toggle');

// Voice DOM
const voiceStatusPanelEl = document.getElementById('voice-status-panel');
const voiceConnectedNameEl = document.getElementById('voice-connected-name');
const voiceStageEl = document.getElementById('voice-stage');
const videoGridEl = document.getElementById('video-grid');
const stageTitleEl = document.getElementById('stage-title');
const btnToggleStageEl = document.getElementById('btn-toggle-stage');
const btnUnfocusStreamEl = document.getElementById('btn-unfocus-stream');

// Init
async function init() {
  renderMyProfile();
  await fetchBots();
  await fetchState();

  if (socket) {
    socket.on('connect', () => {
      useRestMode = appState.isVercel;
      socket.emit('user:register', myProfile);
    });
    socket.on('connect_error', () => {
      useRestMode = true;
      startRestPolling();
    });
  } else {
    useRestMode = true;
    startRestPolling();
  }

  bindEvents();
}

function renderMyProfile() {
  document.getElementById('my-username').textContent = myProfile.username;
  const av = document.getElementById('my-avatar');
  av.textContent = myProfile.username.slice(0, 2).toUpperCase();
  av.style.background = myProfile.avatarColor;
}

async function fetchBots() {
  try {
    const res = await fetch('/api/bots');
    botCatalog = await res.json();
    renderEmotePicker();
    renderGifPicker();
    renderStickerPicker();
    renderBotsSidebar();
    if (botCatalog.musicState) applyMusicState(botCatalog.musicState);
  } catch (err) {
    console.warn('Could not load bots:', err);
  }
}

function renderBotsSidebar() {
  const bots = [
    { username: 'WelcomeBot', role: 'Bienvenida', avatarColor: '#53fc18' },
    { username: 'BeatsBot', role: 'Música 24/7', avatarColor: '#10b981' },
    { username: 'StickerBot', role: 'Stickers & GIFs', avatarColor: '#f43f5e' }
  ];
  botsListEl.innerHTML = '';
  bots.forEach(b => {
    const item = document.createElement('div');
    item.className = 'member-item';
    item.innerHTML = `
      <div class="member-avatar-wrap">
        <div class="avatar" style="background:${b.avatarColor};color:#030406;width:28px;height:28px;font-size:11px;">${b.username.slice(0, 2).toUpperCase()}</div>
        <span class="online-dot"></span>
      </div>
      <div style="overflow:hidden;">
        <div class="member-name" style="color:#fff;">${b.username} <span class="bot-badge">BOT</span></div>
        <div style="font-size:10px;color:var(--text-muted);">${b.role}</div>
      </div>
    `;
    botsListEl.appendChild(item);
  });
}

async function fetchState() {
  const res = await fetch('/api/state');
  appState = await res.json();
  if (appState.isVercel) {
    useRestMode = true;
    startRestPolling();
    renderMembersList([{ username: myProfile.username, avatarColor: myProfile.avatarColor }]);
  }
  if (!currentServerId && appState.servers.length > 0) {
    currentServerId = appState.servers[0].id;
  }
  renderServers();
  renderChannels();
  if (!currentTextChannelId) {
    const firstText =
      appState.channels.find(c => c.serverId === currentServerId && c.id === 'ch-general') ||
      appState.channels.find(c => c.serverId === currentServerId && c.type === 'text');
    if (firstText) selectTextChannel(firstText.id);
  }
}

function startRestPolling() {
  if (pollTimer) return;
  pollTimer = setInterval(async () => {
    if (!currentTextChannelId) return;
    try {
      const res = await fetch(`/api/channels/${currentTextChannelId}/messages`);
      const messages = await res.json();
      if (messages.length !== lastMessageCount) {
        renderMessages(messages);
      }
    } catch (_) {}
  }, 2500);
}

function renderServers() {
  serverListEl.innerHTML = '';
  appState.servers.forEach(srv => {
    const btn = document.createElement('button');
    btn.className = 'server-pill' + (srv.id === currentServerId ? ' active' : '');
    btn.textContent = srv.icon;
    btn.title = srv.name;
    btn.onclick = () => {
      currentServerId = srv.id;
      renderServers();
      renderChannels();
      const firstText = appState.channels.find(c => c.serverId === currentServerId && c.type === 'text');
      if (firstText) selectTextChannel(firstText.id);
    };
    serverListEl.appendChild(btn);
  });
}

function renderChannels() {
  const srv = appState.servers.find(s => s.id === currentServerId);
  currentServerNameEl.textContent = srv ? srv.name : 'NEXUS GAMING';

  const channels = appState.channels.filter(c => c.serverId === currentServerId);
  const categories = [];
  channels.forEach(ch => {
    const cat = ch.category || (ch.type === 'voice' ? '🎙️ VOZ & TRANSMISIÓN' : '💬 ZONA GAMER');
    if (!categories.includes(cat)) categories.push(cat);
  });

  channelScrollEl.innerHTML = '';
  categories.forEach(catName => {
    const catChannels = channels.filter(c => (c.category || (c.type === 'voice' ? '🎙️ VOZ & TRANSMISIÓN' : '💬 ZONA GAMER')) === catName);
    const isVoiceCat = catChannels.some(c => c.type === 'voice');

    const catHeader = document.createElement('div');
    catHeader.className = 'channel-category';
    catHeader.innerHTML = `
      <span>${escapeHtml(catName)}</span>
      <button class="cat-add-btn" title="Crear canal">+</button>
    `;
    catHeader.querySelector('.cat-add-btn').onclick = () => openCreateChannelModal(isVoiceCat ? 'voice' : 'text', catName);
    channelScrollEl.appendChild(catHeader);

    const listEl = document.createElement('div');
    listEl.className = 'channel-list';

    catChannels.forEach(ch => {
      const isActive = ch.type === 'text' ? ch.id === currentTextChannelId : ch.id === currentVoiceChannelId;
      const item = document.createElement('div');
      item.className = 'channel-item' + (isActive ? ' active' : '');
      const icon = ch.type === 'voice' ? (ch.name.toLowerCase().includes('stream') ? '🖥️' : '🔊') : '#';
      item.innerHTML = `
        <div class="channel-item-left">
          <span>${icon}</span>
          <span class="channel-item-name">${escapeHtml(ch.name)}</span>
        </div>
        ${channels.length > 2 ? '<button class="channel-del-btn" title="Eliminar canal">✕</button>' : ''}
      `;
      item.onclick = (e) => {
        if (e.target.classList.contains('channel-del-btn')) {
          deleteChannel(ch.id);
          return;
        }
        if (ch.type === 'text') selectTextChannel(ch.id);
        else joinVoiceChannel(ch.id);
      };
      listEl.appendChild(item);

      if (ch.type === 'voice') {
        const participants = voiceStates[ch.id] || [];
        if (participants.length > 0) {
          const miniList = document.createElement('div');
          miniList.className = 'voice-participants-mini';
          participants.forEach(p => {
            const u = document.createElement('div');
            u.className = 'voice-mini-user';
            u.innerHTML = `
              <div class="voice-mini-avatar" style="background:${p.avatarColor}">${escapeHtml(p.username.slice(0, 2).toUpperCase())}</div>
              <span>${escapeHtml(p.username)}</span>
              ${p.muted ? '<span title="Silenciado">🔇</span>' : ''}
              ${p.screenSharing ? '<span class="live-badge">EN VIVO</span>' : ''}
            `;
            miniList.appendChild(u);
          });
          listEl.appendChild(miniList);
        }
      }
    });

    channelScrollEl.appendChild(listEl);
  });
}

async function selectTextChannel(channelId) {
  if (socket && currentTextChannelId) {
    socket.emit('channel:leave', currentTextChannelId);
  }
  currentTextChannelId = channelId;
  if (socket) socket.emit('channel:join', channelId);

  const ch = appState.channels.find(c => c.id === channelId);
  if (ch) {
    headerIconEl.textContent = '#';
    headerChannelNameEl.textContent = ch.name;
    headerChannelTopicEl.textContent = ch.topic || '';
    messageInputEl.placeholder = `Escribe en #${ch.name} · :kekw: :poggers: · /play synthwave · /help`;
  }
  renderChannels();

  const res = await fetch(`/api/channels/${channelId}/messages`);
  const messages = await res.json();
  renderMessages(messages);
}

async function deleteChannel(channelId) {
  if (!confirm('¿Eliminar este canal y sus mensajes?')) return;
  await fetch(`/api/channels/${channelId}`, { method: 'DELETE' });
  if (currentTextChannelId === channelId) currentTextChannelId = null;
  if (currentVoiceChannelId === channelId) leaveVoiceChannel();
  fetchState();
}

function renderMessages(messages) {
  lastMessageCount = messages.length;
  messagesContainerEl.innerHTML = '';
  messages.forEach(appendMessage);
  scrollToBottom();
}

function formatRichText(text) {
  let html = escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');

  // Render Kick-style animated emotes (:kekw:, :poggers:, etc.)
  (botCatalog.emotes || []).forEach(em => {
    const regex = new RegExp(em.code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const badge = `<span class="kick-emote anim-${em.anim}" style="color:${em.color}" title="${em.code}">${em.emoji} ${em.label}</span>`;
    html = html.replace(regex, badge);
  });

  return html;
}

function appendMessage(msg) {
  if (messagesContainerEl.querySelector(`[data-id="${msg.id}"]`)) return;
  const el = document.createElement('div');
  el.className = 'message-item';
  el.dataset.id = msg.id;

  const time = new Date(msg.createdAt).toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit'
  });

  let replyHtml = '';
  if (msg.replyTo) {
    replyHtml = `<div class="msg-reply-quote">↩️ <strong>${escapeHtml(msg.replyTo.author)}</strong>: ${escapeHtml(msg.replyTo.preview)}</div>`;
  }

  let embedHtml = '';
  if (msg.embed) {
    const fieldsHtml = msg.embed.fields && msg.embed.fields.length > 0
      ? '<div class="embed-fields">' + msg.embed.fields.map(f => `
          <div>
            <div class="embed-field-name">${formatRichText(f.name)}</div>
            <div class="embed-field-val">${formatRichText(f.value)}</div>
          </div>
        `).join('') + '</div>'
      : '';
    const actionsHtml = msg.embed.actions && msg.embed.actions.length > 0
      ? '<div class="embed-actions">' + msg.embed.actions.map(a => `
          <button type="button" class="embed-action-btn" data-action="${escapeHtml(a.action)}" data-arg="${escapeHtml(a.arg || '')}">${escapeHtml(a.label)}</button>
        `).join('') + '</div>'
      : '';
    embedHtml = `
      <div class="msg-embed" style="border-left-color:${msg.embed.color || '#53fc18'}">
        ${msg.embed.title ? `<div class="embed-title" style="color:${msg.embed.color || '#53fc18'}">${escapeHtml(msg.embed.title)}</div>` : ''}
        ${msg.embed.description ? `<div class="embed-desc">${formatRichText(msg.embed.description)}</div>` : ''}
        ${fieldsHtml}
        ${actionsHtml}
      </div>
    `;
  }

  let stickerHtml = '';
  if (msg.sticker) {
    stickerHtml = `
      <div class="msg-sticker" style="color:${msg.sticker.color};background:${msg.sticker.bg}">
        <div class="sticker-main">${escapeHtml(msg.sticker.label)}</div>
        <div class="sticker-sub">${escapeHtml(msg.sticker.sub)}</div>
      </div>
    `;
  }

  let gifHtml = '';
  if (msg.gif) {
    gifHtml = `
      <div class="msg-gif-card" style="--gif-color:${msg.gif.color}">
        <span class="gif-tag-pill">GIF</span>
        <div class="gif-card-icon">${msg.gif.icon}</div>
        <div>
          <div class="gif-card-title">${escapeHtml(msg.gif.title)}</div>
          <div class="gif-card-sub">${escapeHtml(msg.gif.sub)}</div>
        </div>
      </div>
    `;
  }

  let attachmentsHtml = '';
  if (msg.attachments && msg.attachments.length > 0) {
    attachmentsHtml = '<div class="msg-attachments">' + msg.attachments.map(att => {
      if (att.mimetype && att.mimetype.startsWith('video/')) {
        return `<video class="attachment-video" controls preload="metadata" src="${att.url}"></video>`;
      }
      if (att.mimetype && att.mimetype.startsWith('image/')) {
        return `<img class="attachment-image" src="${att.url}" alt="${escapeHtml(att.originalName)}" onclick="openLightbox('${att.url}')" />`;
      }
      if (att.mimetype && att.mimetype.startsWith('audio/')) {
        return `<audio controls src="${att.url}"></audio>`;
      }
      return `
        <a class="attachment-file" href="${att.url}" download="${escapeHtml(att.originalName)}">
          <span>📄</span>
          <div class="file-meta">
            <span class="file-name">${escapeHtml(att.originalName)}</span>
            <span class="file-size">${formatBytes(att.size)}</span>
          </div>
        </a>
      `;
    }).join('') + '</div>';
  }

  const reactionsHtml = renderReactionsHtml(msg);

  el.innerHTML = `
    <div class="msg-avatar" style="background:${msg.avatarColor || '#8b5cf6'};color:${msg.avatarColor === '#53fc18' ? '#030406' : '#fff'}">${escapeHtml((msg.author || 'U').slice(0, 2).toUpperCase())}</div>
    <div class="msg-body">
      <div class="msg-header">
        <span class="msg-author">${escapeHtml(msg.author)}</span>
        ${msg.isBot ? `<span class="bot-badge">${escapeHtml(msg.botTag || 'BOT')}</span>` : ''}
        <span class="msg-time">${time}</span>
      </div>
      ${replyHtml}
      ${msg.content ? `<div class="msg-text">${formatRichText(msg.content)}</div>` : ''}
      ${embedHtml}
      ${stickerHtml}
      ${gifHtml}
      ${attachmentsHtml}
      <div class="msg-reactions">${reactionsHtml}</div>
    </div>
    <div class="msg-actions">
      <button class="msg-action-btn" onclick="startReply('${msg.id}', '${escapeHtml(msg.author)}', '${escapeHtml((msg.content || msg.embed?.title || 'Media').slice(0, 45))}')" title="Responder">↩️</button>
      <button class="msg-action-btn" onclick="reactMessage('${msg.id}', '🔥')" title="Fuego">🔥</button>
      <button class="msg-action-btn" onclick="reactMessage('${msg.id}', '🤣')" title="KEKW">🤣</button>
      <button class="msg-action-btn" onclick="reactMessage('${msg.id}', '👑')" title="W">👑</button>
      <button class="msg-action-btn" onclick="deleteMessage('${msg.id}')" title="Eliminar">🗑️</button>
    </div>
  `;

  // Bind interactive embed buttons
  el.querySelectorAll('.embed-action-btn').forEach(btn => {
    btn.onclick = () => {
      const action = btn.dataset.action;
      const arg = btn.dataset.arg;
      if (action === 'music:play') controlMusic('play', arg);
      else if (action === 'music:pause') controlMusic('pause');
      else if (action === 'music:skip') controlMusic('skip');
      else if (action === 'music:stop') controlMusic('stop');
      else if (action === 'chat:send') sendMessagePayload({ content: arg, attachments: [] });
    };
  });

  messagesContainerEl.appendChild(el);
  lastMessageCount++;
}

window.startReply = (id, author, preview) => {
  replyTarget = { id, author, preview };
  document.getElementById('reply-author').textContent = author;
  document.getElementById('reply-preview').textContent = preview;
  replyBarEl.classList.remove('hidden');
  messageInputEl.focus();
};

function renderReactionsHtml(msg) {
  if (!msg.reactions) return '';
  return Object.entries(msg.reactions).map(([emoji, users]) => {
    const reacted = users.includes(myProfile.username) ? 'reacted' : '';
    return `<button class="reaction-pill ${reacted}" onclick="reactMessage('${msg.id}', '${emoji}')">${emoji} <span>${users.length}</span></button>`;
  }).join('');
}

window.reactMessage = async (messageId, emoji) => {
  if (useRestMode || !socket || !socket.connected) {
    const res = await fetch(`/api/channels/${currentTextChannelId}/messages/${messageId}/react`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emoji, username: myProfile.username })
    });
    if (res.ok) {
      const updated = await res.json();
      const el = messagesContainerEl.querySelector(`[data-id="${updated.id}"]`);
      if (el) el.querySelector('.msg-reactions').innerHTML = renderReactionsHtml(updated);
    }
  } else {
    socket.emit('chat:react', { channelId: currentTextChannelId, messageId, emoji });
  }
};

window.deleteMessage = async (messageId) => {
  if (useRestMode || !socket || !socket.connected) {
    const res = await fetch(`/api/channels/${currentTextChannelId}/messages/${messageId}`, { method: 'DELETE' });
    if (res.ok) {
      const el = messagesContainerEl.querySelector(`[data-id="${messageId}"]`);
      if (el) el.remove();
    }
  } else {
    socket.emit('chat:delete', { channelId: currentTextChannelId, messageId });
  }
};

window.openLightbox = (url) => {
  document.getElementById('lightbox-img').src = url;
  document.getElementById('lightbox').classList.remove('hidden');
};

function scrollToBottom() {
  messagesContainerEl.scrollTop = messagesContainerEl.scrollHeight;
}

// ========================
// EMOTES, GIFS & STICKERS
// ========================
function renderEmotePicker() {
  const grid = document.getElementById('emote-grid');
  grid.innerHTML = '';
  (botCatalog.emotes || []).forEach(em => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'emote-pick-btn';
    btn.innerHTML = `
      <span style="font-size:20px;">${em.emoji}</span>
      <span class="emote-pick-label" style="color:${em.color}">${em.label}</span>
    `;
    btn.onclick = () => {
      messageInputEl.value += (messageInputEl.value ? ' ' : '') + em.code + ' ';
      document.getElementById('emoji-popover').classList.add('hidden');
      messageInputEl.focus();
    };
    grid.appendChild(btn);
  });
}

function renderGifPicker(filter = '') {
  const grid = document.getElementById('gif-grid');
  grid.innerHTML = '';
  const q = filter.trim().toLowerCase();
  const list = (botCatalog.gifs || []).filter(g =>
    !q || g.title.toLowerCase().includes(q) || g.tag.toLowerCase().includes(q)
  );
  list.forEach(g => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gif-pick-btn';
    btn.style.color = g.color;
    btn.innerHTML = `
      <div class="gif-pick-icon">${g.icon}</div>
      <div class="gif-pick-title">${g.title}</div>
    `;
    btn.onclick = () => {
      document.getElementById('gif-popover').classList.add('hidden');
      sendMessagePayload({ content: '', gif: g, attachments: [] });
    };
    grid.appendChild(btn);
  });
}

function renderStickerPicker() {
  const grid = document.getElementById('sticker-grid');
  grid.innerHTML = '';
  (botCatalog.stickers || []).forEach(st => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sticker-pick-btn';
    btn.style.color = st.color;
    btn.style.background = st.bg;
    btn.textContent = st.label;
    btn.title = st.sub;
    btn.onclick = () => {
      document.getElementById('sticker-popover').classList.add('hidden');
      sendMessagePayload({ content: '', sticker: st, attachments: [] });
    };
    grid.appendChild(btn);
  });
}

// ========================
// BEATSBOT AUDIO ENGINE
// ========================
function applyMusicState(state) {
  currentMusicState = state;
  if (!state || !state.playing || !state.currentTrack) {
    musicPanelEl.classList.add('hidden');
    stopAudioEngine();
    return;
  }

  musicPanelEl.classList.remove('hidden');
  musicTrackTitleEl.textContent = state.currentTrack.title;
  musicEqEl.classList.toggle('paused', state.paused);
  btnMusicToggleEl.textContent = state.paused ? '▶️' : '⏸️';

  if (state.paused) pauseAudioEngine();
  else startAudioEngine(state.currentTrack);
}

function stopAudioEngine() {
  if (synthTimer) { clearInterval(synthTimer); synthTimer = null; }
  if (externalAudio) { externalAudio.pause(); externalAudio = null; }
}

function pauseAudioEngine() {
  if (synthTimer) { clearInterval(synthTimer); synthTimer = null; }
  if (externalAudio) externalAudio.pause();
}

function startAudioEngine(track) {
  stopAudioEngine();
  if (isDeafened) return;

  if (track.style === 'url' && track.url) {
    externalAudio = new Audio(track.url);
    externalAudio.volume = 0.45;
    externalAudio.play().catch(() => {});
    return;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const bpm = track.bpm || 118;
  const stepMs = (60 / bpm / 2) * 1000;
  const scales = {
    synthwave: [110, 130.81, 164.81, 196, 220, 196, 164.81, 130.81],
    lofi: [130.81, 155.56, 196, 233.08, 196, 155.56, 146.83, 174.61],
    cyberpunk: [82.41, 82.41, 110, 98, 123.47, 82.41, 146.83, 130.81],
    phonk: [73.42, 73.42, 87.31, 98, 73.42, 110, 87.31, 82.41],
    bossfight: [98, 116.54, 130.81, 146.83, 164.81, 146.83, 130.81, 116.54]
  };
  const notes = scales[track.style] || scales.synthwave;
  let step = 0;

  synthTimer = setInterval(() => {
    if (!audioCtx || isDeafened) return;
    const now = audioCtx.currentTime;

    if (step % 2 === 0) {
      const kickOsc = audioCtx.createOscillator();
      const kickGain = audioCtx.createGain();
      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(125, now);
      kickOsc.frequency.exponentialRampToValueAtTime(38, now + 0.12);
      kickGain.gain.setValueAtTime(0.18, now);
      kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      kickOsc.connect(kickGain).connect(audioCtx.destination);
      kickOsc.start(now);
      kickOsc.stop(now + 0.15);
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = track.style === 'lofi' ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(notes[step % notes.length], now);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (stepMs / 1000) * 0.9);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + (stepMs / 1000));
    step++;
  }, stepMs);
}

async function controlMusic(action, track) {
  if (useRestMode || !socket || !socket.connected) {
    const res = await fetch('/api/music/control', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, track, channelId: currentTextChannelId, username: myProfile.username })
    });
    if (res.ok) {
      const data = await res.json();
      applyMusicState(data.musicState);
      const msgsRes = await fetch(`/api/channels/${currentTextChannelId}/messages`);
      renderMessages(await msgsRes.json());
    }
  } else {
    const cmd = action === 'play' ? `/play ${track || 'synthwave'}` : `/${action}`;
    socket.emit('chat:message', { channelId: currentTextChannelId, content: cmd, attachments: [] });
  }
}

// ========================
// FILE UPLOADS & SEND
// ========================
function addPendingFiles(fileList) {
  for (const file of fileList) pendingFiles.push(file);
  renderPendingFiles();
}

function renderPendingFiles() {
  if (pendingFiles.length === 0) {
    pendingAttachmentsEl.classList.add('hidden');
    pendingAttachmentsEl.innerHTML = '';
    return;
  }
  pendingAttachmentsEl.classList.remove('hidden');
  pendingAttachmentsEl.innerHTML = '';
  pendingFiles.forEach((f, idx) => {
    const chip = document.createElement('div');
    chip.className = 'pending-chip';
    const icon = f.type.startsWith('video/') ? '🎬' : f.type.startsWith('image/') ? '🖼️' : '📄';
    chip.innerHTML = `
      <span>${icon} ${escapeHtml(f.name)} (${formatBytes(f.size)})</span>
      <button type="button" onclick="removePendingFile(${idx})">✕</button>
    `;
    pendingAttachmentsEl.appendChild(chip);
  });
}

window.removePendingFile = (idx) => {
  pendingFiles.splice(idx, 1);
  renderPendingFiles();
};

function uploadFilesWithProgress(files) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    files.forEach(f => formData.append('files', f));
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload');

    uploadProgressBarEl.classList.remove('hidden');
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const pct = Math.round((e.loaded / e.total) * 100);
        uploadProgressFillEl.style.width = pct + '%';
        uploadProgressTextEl.textContent = `Subiendo... ${pct}%`;
      }
    };

    xhr.onload = () => {
      uploadProgressBarEl.classList.add('hidden');
      uploadProgressFillEl.style.width = '0%';
      if (xhr.status >= 200 && xhr.status < 300) resolve(JSON.parse(xhr.responseText).attachments);
      else reject(new Error('Error al subir archivo (límite 4.5MB en Vercel, 500MB local)'));
    };

    xhr.onerror = () => {
      uploadProgressBarEl.classList.add('hidden');
      reject(new Error('Error de red al subir archivo'));
    };
    xhr.send(formData);
  });
}

async function sendMessagePayload({ content, sticker, gif, attachments }) {
  const payload = {
    channelId: currentTextChannelId,
    content: content || '',
    sticker: sticker || null,
    gif: gif || null,
    replyTo: replyTarget,
    attachments: attachments || []
  };

  replyTarget = null;
  replyBarEl.classList.add('hidden');

  if (useRestMode || !socket || !socket.connected) {
    const res = await fetch(`/api/channels/${currentTextChannelId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        author: myProfile.username,
        avatarColor: myProfile.avatarColor,
        ...payload
      })
    });
    if (res.ok) {
      const data = await res.json();
      appendMessage(data.message);
      if (data.botMessages) data.botMessages.forEach(appendMessage);
      if (data.musicState) applyMusicState(data.musicState);
      scrollToBottom();
    }
  } else {
    socket.emit('chat:message', payload);
  }
}

chatFormEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  const content = messageInputEl.value.trim();
  if (!content && pendingFiles.length === 0) return;

  let attachments = [];
  if (pendingFiles.length > 0) {
    try {
      attachments = await uploadFilesWithProgress(pendingFiles);
      pendingFiles = [];
      renderPendingFiles();
    } catch (err) {
      alert(err.message);
      return;
    }
  }

  await sendMessagePayload({ content, attachments });
  messageInputEl.value = '';
  if (socket && socket.connected) {
    socket.emit('chat:typing', { channelId: currentTextChannelId, isTyping: false });
  }
});

// ========================
// VOICE & SCREEN SHARING (WebRTC)
// ========================
async function joinVoiceChannel(channelId) {
  if (!socket || !socket.connected) {
    return alert('Los canales de voz y transmisión en vivo requieren ejecutar el servidor local (npm start).');
  }
  if (currentVoiceChannelId === channelId) {
    voiceStageEl.classList.remove('hidden');
    return;
  }
  if (currentVoiceChannelId) leaveVoiceChannel();

  try {
    localAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    if (isMuted) localAudioStream.getAudioTracks().forEach(t => (t.enabled = false));
  } catch (err) {
    localAudioStream = null;
  }

  currentVoiceChannelId = channelId;
  const ch = appState.channels.find(c => c.id === channelId);
  voiceConnectedNameEl.textContent = ch ? ch.name : 'Canal de Voz';
  stageTitleEl.textContent = '🔊 ' + (ch ? ch.name : 'Canal de Voz');

  voiceStatusPanelEl.classList.remove('hidden');
  voiceStageEl.classList.remove('hidden');
  btnToggleStageEl.classList.remove('hidden');

  socket.emit('voice:join', channelId);
  renderChannels();
  renderVideoGrid();
}

function leaveVoiceChannel() {
  if (!currentVoiceChannelId) return;
  stopScreenShare(false);
  stopCamera(false);
  if (localAudioStream) {
    localAudioStream.getTracks().forEach(t => t.stop());
    localAudioStream = null;
  }
  for (const [, peerObj] of peers.entries()) peerObj.pc.close();
  peers.clear();

  if (socket) socket.emit('voice:leave');
  currentVoiceChannelId = null;
  focusedPeerId = null;
  voiceStatusPanelEl.classList.add('hidden');
  voiceStageEl.classList.add('hidden');
  btnToggleStageEl.classList.add('hidden');
  renderChannels();
  renderVideoGrid();
}

function createPeerConnection(peerId, peerUser) {
  if (peers.has(peerId)) return peers.get(peerId);
  const pc = new RTCPeerConnection(rtcConfig);
  const peerObj = { pc, user: peerUser || { id: peerId, username: 'Gamer', avatarColor: '#53fc18' }, streams: [] };
  peers.set(peerId, peerObj);

  if (localAudioStream) localAudioStream.getTracks().forEach(t => pc.addTrack(t, localAudioStream));
  if (localCameraStream) localCameraStream.getTracks().forEach(t => pc.addTrack(t, localCameraStream));
  if (localScreenStream) localScreenStream.getTracks().forEach(t => pc.addTrack(t, localScreenStream));

  pc.onicecandidate = (e) => {
    if (e.candidate && socket) socket.emit('webrtc:ice-candidate', { targetId: peerId, candidate: e.candidate });
  };

  pc.ontrack = (e) => {
    const stream = e.streams[0];
    if (stream && !peerObj.streams.some(s => s.id === stream.id)) {
      peerObj.streams.push(stream);
      stream.onremovetrack = () => {
        if (stream.getTracks().length === 0) {
          peerObj.streams = peerObj.streams.filter(s => s.id !== stream.id);
          renderVideoGrid();
        }
      };
    }
    e.track.onended = () => renderVideoGrid();
    renderVideoGrid();
  };
  return peerObj;
}

async function renegotiateAllPeers() {
  if (!socket) return;
  for (const [peerId, peerObj] of peers.entries()) {
    try {
      const offer = await peerObj.pc.createOffer();
      await peerObj.pc.setLocalDescription(offer);
      socket.emit('webrtc:offer', { targetId: peerId, offer });
    } catch (err) {}
  }
}

async function toggleScreenShare() {
  if (!currentVoiceChannelId) {
    const firstVoice = appState.channels.find(c => c.serverId === currentServerId && c.type === 'voice');
    if (firstVoice) await joinVoiceChannel(firstVoice.id);
    else return alert('Crea o entra a un canal de voz primero.');
  }
  if (!currentVoiceChannelId) return;
  if (isScreenSharing) { stopScreenShare(true); return; }

  try {
    localScreenStream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60 }, audio: true });
    isScreenSharing = true;
    localScreenStream.getVideoTracks()[0].onended = () => stopScreenShare(true);
    for (const [, peerObj] of peers.entries()) {
      localScreenStream.getTracks().forEach(t => peerObj.pc.addTrack(t, localScreenStream));
    }
    await renegotiateAllPeers();
    if (socket) socket.emit('voice:state', { screenSharing: true });
    updateVoiceControlButtons();
    renderVideoGrid();
  } catch (err) {}
}

function stopScreenShare(notify = true) {
  if (!localScreenStream) return;
  const tracks = localScreenStream.getTracks();
  for (const [, peerObj] of peers.entries()) {
    peerObj.pc.getSenders().forEach(sender => {
      if (sender.track && tracks.includes(sender.track)) peerObj.pc.removeTrack(sender);
    });
  }
  tracks.forEach(t => t.stop());
  localScreenStream = null;
  isScreenSharing = false;
  if (notify && socket) {
    renegotiateAllPeers();
    socket.emit('voice:state', { screenSharing: false });
  }
  updateVoiceControlButtons();
  renderVideoGrid();
}

async function toggleCamera() {
  if (!currentVoiceChannelId) return;
  if (isCameraOn) { stopCamera(true); return; }
  try {
    localCameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    isCameraOn = true;
    for (const [, peerObj] of peers.entries()) {
      localCameraStream.getTracks().forEach(t => peerObj.pc.addTrack(t, localCameraStream));
    }
    await renegotiateAllPeers();
    if (socket) socket.emit('voice:state', { cameraOn: true });
    updateVoiceControlButtons();
    renderVideoGrid();
  } catch (err) {
    alert('No se pudo acceder a la cámara: ' + err.message);
  }
}

function stopCamera(notify = true) {
  if (!localCameraStream) return;
  const tracks = localCameraStream.getTracks();
  for (const [, peerObj] of peers.entries()) {
    peerObj.pc.getSenders().forEach(sender => {
      if (sender.track && tracks.includes(sender.track)) peerObj.pc.removeTrack(sender);
    });
  }
  tracks.forEach(t => t.stop());
  localCameraStream = null;
  isCameraOn = false;
  if (notify && socket) {
    renegotiateAllPeers();
    socket.emit('voice:state', { cameraOn: false });
  }
  updateVoiceControlButtons();
  renderVideoGrid();
}

function toggleMic() {
  isMuted = !isMuted;
  if (localAudioStream) localAudioStream.getAudioTracks().forEach(t => (t.enabled = !isMuted));
  if (socket) socket.emit('voice:state', { muted: isMuted });
  updateVoiceControlButtons();
}

function toggleDeafen() {
  isDeafened = !isDeafened;
  document.querySelectorAll('.remote-media').forEach(el => (el.muted = isDeafened));
  if (isDeafened) pauseAudioEngine();
  else if (currentMusicState.playing && !currentMusicState.paused) startAudioEngine(currentMusicState.currentTrack);
  if (socket) socket.emit('voice:state', { deafened: isDeafened });
  updateVoiceControlButtons();
}

function updateVoiceControlButtons() {
  document.getElementById('btn-mic').classList.toggle('active-red', isMuted);
  document.getElementById('btn-deafen').classList.toggle('active-red', isDeafened);
  document.getElementById('stage-btn-mic').classList.toggle('active-red', isMuted);
  document.getElementById('stage-btn-cam').classList.toggle('active-green', isCameraOn);
  document.getElementById('stage-btn-screen').classList.toggle('active-green', isScreenSharing);
  document.getElementById('btn-quick-screen').classList.toggle('active', isScreenSharing);
  document.getElementById('btn-quick-cam').classList.toggle('active', isCameraOn);
}

function renderVideoGrid() {
  videoGridEl.innerHTML = '';
  if (!currentVoiceChannelId) return;
  videoGridEl.classList.toggle('focused-mode', Boolean(focusedPeerId));
  btnUnfocusStreamEl.classList.toggle('hidden', !focusedPeerId);

  if (localScreenStream) createTile('local-screen', `${myProfile.username} (Tu pantalla)`, myProfile.avatarColor, localScreenStream, true);
  if (localCameraStream) createTile('local-cam', `${myProfile.username} (Tu cámara)`, myProfile.avatarColor, localCameraStream, true);
  if (!localScreenStream && !localCameraStream) createTile('local-audio', `${myProfile.username} (Tú)`, myProfile.avatarColor, null, true);

  for (const [peerId, peerObj] of peers.entries()) {
    const videoStreams = peerObj.streams.filter(s => s.getVideoTracks().some(t => t.readyState === 'live'));
    const audioStreams = peerObj.streams.filter(s => s.getVideoTracks().length === 0 && s.getAudioTracks().length > 0);
    if (videoStreams.length > 0) {
      videoStreams.forEach((stream, idx) => createTile(`${peerId}-${idx}`, peerObj.user.username, peerObj.user.avatarColor, stream, false));
    } else {
      createTile(peerId, peerObj.user.username, peerObj.user.avatarColor, audioStreams[0] || null, false);
    }
  }
}

function createTile(tileId, label, color, stream, isLocal) {
  const tile = document.createElement('div');
  tile.className = 'video-tile' + (focusedPeerId === tileId ? ' focused' : '');
  if (focusedPeerId && focusedPeerId !== tileId) tile.style.display = 'none';

  const hasVideo = stream && stream.getVideoTracks().some(t => t.readyState === 'live');
  if (hasVideo) {
    const video = document.createElement('video');
    video.autoplay = true;
    video.playsInline = true;
    video.srcObject = stream;
    if (isLocal) video.muted = true;
    else { video.className = 'remote-media'; video.muted = isDeafened; }
    tile.appendChild(video);

    const fsBtn = document.createElement('button');
    fsBtn.className = 'tile-fullscreen-btn';
    fsBtn.textContent = '⛶ Pantalla completa';
    fsBtn.onclick = (e) => { e.stopPropagation(); if (video.requestFullscreen) video.requestFullscreen(); };
    tile.appendChild(fsBtn);
  } else {
    if (stream && !isLocal) {
      const audio = document.createElement('audio');
      audio.autoplay = true;
      audio.srcObject = stream;
      audio.className = 'remote-media';
      audio.muted = isDeafened;
      tile.appendChild(audio);
    }
    const avatar = document.createElement('div');
    avatar.className = 'tile-avatar-fallback';
    avatar.style.background = color || '#53fc18';
    avatar.textContent = label.slice(0, 2).toUpperCase();
    tile.appendChild(avatar);
  }

  const lbl = document.createElement('div');
  lbl.className = 'tile-label';
  lbl.textContent = label;
  tile.appendChild(lbl);

  tile.onclick = () => {
    focusedPeerId = focusedPeerId === tileId ? null : tileId;
    renderVideoGrid();
  };
  videoGridEl.appendChild(tile);
}

// ========================
// SOCKET EVENTS
// ========================
function renderMembersList(users) {
  const humanUsers = users.filter(u => !u.isBot);
  onlineUsers = humanUsers;
  onlineCountEl.textContent = humanUsers.length;
  membersListEl.innerHTML = '';
  humanUsers.forEach(u => {
    const item = document.createElement('div');
    item.className = 'member-item';
    item.innerHTML = `
      <div class="member-avatar-wrap">
        <div class="avatar" style="background:${u.avatarColor};width:28px;height:28px;font-size:11px;">${escapeHtml(u.username.slice(0, 2).toUpperCase())}</div>
        <span class="online-dot"></span>
      </div>
      <span class="member-name">${escapeHtml(u.username)}</span>
      ${u.screenSharing ? '<span class="live-badge">LIVE</span>' : ''}
    `;
    membersListEl.appendChild(item);
  });
}

if (socket) {
  socket.on('state:updated', (newState) => { appState = newState; renderServers(); renderChannels(); });
  socket.on('users:online', renderMembersList);
  socket.on('music:state', applyMusicState);
  socket.on('chat:message', (msg) => {
    if (msg.channelId === currentTextChannelId) { appendMessage(msg); scrollToBottom(); }
  });
  socket.on('chat:deleted', ({ channelId, messageId }) => {
    if (channelId === currentTextChannelId) {
      const el = messagesContainerEl.querySelector(`[data-id="${messageId}"]`);
      if (el) el.remove();
    }
  });
  socket.on('chat:updated', (updatedMsg) => {
    if (updatedMsg.channelId === currentTextChannelId) {
      const el = messagesContainerEl.querySelector(`[data-id="${updatedMsg.id}"]`);
      if (el) el.querySelector('.msg-reactions').innerHTML = renderReactionsHtml(updatedMsg);
    }
  });
  socket.on('chat:typing', ({ channelId, username, isTyping }) => {
    if (channelId !== currentTextChannelId) return;
    if (isTyping) { typingIndicatorEl.textContent = `${username} está escribiendo...`; typingIndicatorEl.classList.remove('hidden'); }
    else typingIndicatorEl.classList.add('hidden');
  });
  socket.on('voice:all-states', (states) => { voiceStates = states; renderChannels(); });
  socket.on('voice:participants', ({ voiceChannelId, participants }) => {
    voiceStates[voiceChannelId] = participants;
    participants.forEach(p => { if (peers.has(p.id)) peers.get(p.id).user = p; });
    renderChannels();
  });
  socket.on('voice:peers', async ({ peers: existingPeers }) => {
    for (const peerUser of existingPeers) {
      const peerObj = createPeerConnection(peerUser.id, peerUser);
      const offer = await peerObj.pc.createOffer();
      await peerObj.pc.setLocalDescription(offer);
      socket.emit('webrtc:offer', { targetId: peerUser.id, offer });
    }
    renderVideoGrid();
  });
  socket.on('voice:peer-left', ({ peerId }) => {
    const peerObj = peers.get(peerId);
    if (peerObj) { peerObj.pc.close(); peers.delete(peerId); renderVideoGrid(); }
  });
  socket.on('webrtc:offer', async ({ fromId, fromUser, offer }) => {
    const peerObj = createPeerConnection(fromId, fromUser);
    await peerObj.pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await peerObj.pc.createAnswer();
    await peerObj.pc.setLocalDescription(answer);
    socket.emit('webrtc:answer', { targetId: fromId, answer });
  });
  socket.on('webrtc:answer', async ({ fromId, answer }) => {
    const peerObj = peers.get(fromId);
    if (peerObj) await peerObj.pc.setRemoteDescription(new RTCSessionDescription(answer));
  });
  socket.on('webrtc:ice-candidate', async ({ fromId, candidate }) => {
    const peerObj = peers.get(fromId);
    if (peerObj && candidate) { try { await peerObj.pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch (err) {} }
  });
}

// ========================
// UI EVENTS & MODALS
// ========================
let pendingChannelCategory = '💬 ZONA GAMER';

function openCreateChannelModal(type, category) {
  pendingChannelCategory = category;
  document.querySelector(`input[name="ch-type"][value="${type}"]`).checked = true;
  document.getElementById('input-channel-name').value = '';
  document.getElementById('input-channel-topic').value = '';
  document.getElementById('modal-channel').classList.remove('hidden');
}

function bindEvents() {
  document.getElementById('btn-attach').onclick = () => fileInputEl.click();
  fileInputEl.onchange = () => {
    if (fileInputEl.files.length > 0) addPendingFiles(fileInputEl.files);
    fileInputEl.value = '';
  };

  document.getElementById('btn-cancel-reply').onclick = () => {
    replyTarget = null;
    replyBarEl.classList.add('hidden');
  };

  const dropZone = document.getElementById('drop-zone');
  const dragOverlay = document.getElementById('drag-overlay');
  let dragCounter = 0;

  dropZone.addEventListener('dragenter', (e) => { e.preventDefault(); dragCounter++; dragOverlay.classList.remove('hidden'); });
  dropZone.addEventListener('dragleave', (e) => { e.preventDefault(); dragCounter--; if (dragCounter <= 0) { dragCounter = 0; dragOverlay.classList.add('hidden'); } });
  dropZone.addEventListener('dragover', (e) => e.preventDefault());
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault(); dragCounter = 0; dragOverlay.classList.add('hidden');
    if (e.dataTransfer.files.length > 0) addPendingFiles(e.dataTransfer.files);
  });

  messageInputEl.addEventListener('paste', (e) => {
    if (e.clipboardData && e.clipboardData.files.length > 0) addPendingFiles(e.clipboardData.files);
  });

  let typingTimeout;
  messageInputEl.addEventListener('input', () => {
    if (!socket || !socket.connected) return;
    socket.emit('chat:typing', { channelId: currentTextChannelId, isTyping: true });
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
      socket.emit('chat:typing', { channelId: currentTextChannelId, isTyping: false });
    }, 1500);
  });

  // Popovers
  const emojiPopover = document.getElementById('emoji-popover');
  const gifPopover = document.getElementById('gif-popover');
  const stickerPopover = document.getElementById('sticker-popover');

  const closeAllPopovers = () => {
    emojiPopover.classList.add('hidden');
    gifPopover.classList.add('hidden');
    stickerPopover.classList.add('hidden');
  };

  document.getElementById('btn-emoji').onclick = () => {
    const wasHidden = emojiPopover.classList.contains('hidden');
    closeAllPopovers();
    if (wasHidden) emojiPopover.classList.remove('hidden');
  };
  document.getElementById('btn-gif').onclick = () => {
    const wasHidden = gifPopover.classList.contains('hidden');
    closeAllPopovers();
    if (wasHidden) gifPopover.classList.remove('hidden');
  };
  document.getElementById('btn-sticker').onclick = () => {
    const wasHidden = stickerPopover.classList.contains('hidden');
    closeAllPopovers();
    if (wasHidden) stickerPopover.classList.remove('hidden');
  };

  document.getElementById('gif-search').oninput = (e) => renderGifPicker(e.target.value);

  // Music controls
  document.getElementById('btn-quick-music').onclick = () => {
    if (!currentMusicState.playing) controlMusic('play', 'synthwave');
    else controlMusic(currentMusicState.paused ? 'resume' : 'pause');
  };
  btnMusicToggleEl.onclick = () => controlMusic(currentMusicState.paused ? 'resume' : 'pause');
  document.getElementById('btn-music-skip').onclick = () => controlMusic('skip');
  document.getElementById('btn-music-stop').onclick = () => controlMusic('stop');

  document.getElementById('btn-toggle-members').onclick = () => membersSidebarEl.classList.toggle('hidden');

  // Voice buttons
  document.getElementById('btn-mic').onclick = toggleMic;
  document.getElementById('stage-btn-mic').onclick = toggleMic;
  document.getElementById('btn-deafen').onclick = toggleDeafen;
  document.getElementById('stage-btn-cam').onclick = toggleCamera;
  document.getElementById('btn-quick-cam').onclick = toggleCamera;
  document.getElementById('stage-btn-screen').onclick = toggleScreenShare;
  document.getElementById('btn-quick-screen').onclick = toggleScreenShare;
  document.getElementById('btn-disconnect-voice').onclick = leaveVoiceChannel;
  document.getElementById('stage-btn-leave').onclick = leaveVoiceChannel;

  document.getElementById('btn-hide-stage').onclick = () => voiceStageEl.classList.add('hidden');
  btnToggleStageEl.onclick = () => voiceStageEl.classList.toggle('hidden');
  btnUnfocusStreamEl.onclick = () => { focusedPeerId = null; renderVideoGrid(); };

  // Modals
  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.onclick = () => btn.closest('.modal-backdrop').classList.add('hidden');
  });
  document.getElementById('lightbox').onclick = (e) => {
    if (e.target.id === 'lightbox') e.target.classList.add('hidden');
  };

  document.getElementById('btn-add-server').onclick = () => {
    document.getElementById('input-server-name').value = '';
    document.getElementById('modal-server').classList.remove('hidden');
  };
  document.getElementById('confirm-create-server').onclick = async () => {
    const name = document.getElementById('input-server-name').value.trim();
    if (!name) return;
    const res = await fetch('/api/servers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    const data = await res.json();
    currentServerId = data.server.id;
    document.getElementById('modal-server').classList.add('hidden');
    await fetchState();
    const firstText = appState.channels.find(c => c.serverId === currentServerId && c.type === 'text');
    if (firstText) selectTextChannel(firstText.id);
  };

  document.getElementById('confirm-create-channel').onclick = async () => {
    const name = document.getElementById('input-channel-name').value.trim();
    const topic = document.getElementById('input-channel-topic').value.trim();
    const type = document.querySelector('input[name="ch-type"]:checked').value;
    if (!name) return;
    const res = await fetch('/api/channels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serverId: currentServerId, name, type, topic, category: pendingChannelCategory })
    });
    const ch = await res.json();
    document.getElementById('modal-channel').classList.add('hidden');
    await fetchState();
    if (ch.type === 'text') selectTextChannel(ch.id);
  };

  const openProfile = () => {
    document.getElementById('input-profile-name').value = myProfile.username;
    document.getElementById('input-profile-color').value = myProfile.avatarColor;
    document.getElementById('modal-profile').classList.remove('hidden');
  };
  document.getElementById('btn-edit-profile').onclick = openProfile;
  document.getElementById('btn-settings').onclick = openProfile;
  document.getElementById('confirm-profile').onclick = () => {
    const name = document.getElementById('input-profile-name').value.trim();
    const color = document.getElementById('input-profile-color').value;
    if (name) myProfile.username = name;
    myProfile.avatarColor = color;
    localStorage.setItem('mi_discord_profile', JSON.stringify(myProfile));
    renderMyProfile();
    if (socket && socket.connected) socket.emit('user:update-profile', myProfile);
    document.getElementById('modal-profile').classList.add('hidden');
  };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

init();
