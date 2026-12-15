(() => {
  'use strict';

  // ===== CONSTANTS & CONFIG =====
  const VIEW_W = 720;
  const VIEW_H = 1280;
  const DT_MAX = 0.05;
  const SUBSTEPS = 4;

  const GROUND_Y = 1015;
  const WALL_L = 18;
  const WALL_R = 702;
  const CEIL_Y = 30;

  const SLING_X = 136;
  const SLING_Y = 852;
  const MAX_PULL = 148;
  const MIN_PULL = 18;
  const BASE_GRAVITY = 1280;
  const BASE_LAUNCH_SPEED = 1240;
  const SHOTS_TOWER_1 = 4;
  const SHOTS_TOWER_LATER = 3;
  const QUAKE_MAX_CHARGE = 3;

  function getShotsForTower(idx) {
    return idx === 0 ? SHOTS_TOWER_1 : SHOTS_TOWER_LATER;
  }

  const COIN_TARGET_X = 112;
  const COIN_TARGET_Y = 46;

  // Ascending musical chime scale (C5..E6)
  const CHIME_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  const FALLBACK_LB = [
    { name: 'TNT TITAN', score: 185000 },
    { name: 'YEET KING', score: 94200 },
    { name: 'WRECK QUEEN', score: 42800 },
    { name: 'GLASS SMASH', score: 16400 },
    { name: 'DERPY BOSS', score: 4800 },
  ];

  const MATERIALS = {
    wood:  { hp: 40, density: 1.05, restitution: 0.24, friction: 0.45, value: 38, coins: 4, color: '#d98a36', hi: '#f7c170', dark: '#7c4314' },
    glass: { hp: 16, density: 0.72, restitution: 0.18, friction: 0.28, value: 48, coins: 5, color: '#38bdf8', hi: '#e0f2fe', dark: '#0369a1' },
    stone: { hp: 96, density: 2.25, restitution: 0.16, friction: 0.56, value: 78, coins: 7, color: '#94a3b8', hi: '#cbd5e1', dark: '#334155' },
    tnt:   { hp: 13, density: 1.05, restitution: 0.22, friction: 0.44, value: 110, coins: 18, color: '#ef4444', hi: '#fca5a5', dark: '#7f1d1d' },
    vault: { hp: 34, density: 1.45, restitution: 0.22, friction: 0.44, value: 240, coins: 26, color: '#fbbf24', hi: '#fef08a', dark: '#92400e' },
  };

  const BIOMES = [
    { skyTop: '#1e88e5', skyMid: '#64b5f6', skyBot: '#ffe082', hillFar: '#4ea8de', hillNear: '#38a169', accent: '#f59e0b' },
    { skyTop: '#c2410c', skyMid: '#fb923c', skyBot: '#fef08a', hillFar: '#9a3412', hillNear: '#b45309', accent: '#ef4444' },
    { skyTop: '#0369a1', skyMid: '#38bdf8', skyBot: '#cffafe', hillFar: '#0c4a6e', hillNear: '#0284c7', accent: '#22d3ee' },
    { skyTop: '#581c87', skyMid: '#a855f7', skyBot: '#fde047', hillFar: '#4c1d95', hillNear: '#6d28d9', accent: '#fbbf24' },
    { skyTop: '#0f766e', skyMid: '#2dd4bf', skyBot: '#fef9c3', hillFar: '#115e59', hillNear: '#0d9488', accent: '#f97316' },
    { skyTop: '#991b1b', skyMid: '#f97316', skyBot: '#fde68a', hillFar: '#7f1d1d', hillNear: '#b91c1c', accent: '#facc15' },
  ];

  // ===== UTILITIES =====
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rand(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function fmtMoney(n) {
    const v = Math.max(0, Math.floor(n || 0));
    if (v >= 1e9) return '$' + (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return '$' + (v / 1e6).toFixed(2) + 'M';
    if (v >= 1e4) return '$' + (v / 1e3).toFixed(1) + 'K';
    return '$' + v.toLocaleString('en-US');
  }

  function getCfg() {
    if (!window.gameConfig || typeof window.gameConfig !== 'object') {
      window.gameConfig = {};
    }
    const c = window.gameConfig;
    if (typeof c.ballPower !== 'number' || !Number.isFinite(c.ballPower)) c.ballPower = 1;
    if (typeof c.gravityScale !== 'number' || !Number.isFinite(c.gravityScale)) c.gravityScale = 1;
    if (typeof c.coinMultiplier !== 'number' || !Number.isFinite(c.coinMultiplier)) c.coinMultiplier = 1;
    if (typeof c.quakeStrength !== 'number' || !Number.isFinite(c.quakeStrength)) c.quakeStrength = 1;
    return c;
  }

  // ===== BARE ASTROCADE LIB WRAPPERS (NO ALIASING, NO FEATURE-CHECKS) =====
  let lastTapHapticMs = 0;

  function hapticPlay(kind) {
    if (kind === 'tap' || kind === 'light') {
      const now = performance.now();
      if (now - lastTapHapticMs < 65) return;
      lastTapHapticMs = now;
    }
    try { lib.haptics.play(kind); } catch (_) {}
  }

  function hapticStart(intensity, sharpness) {
    try { lib.haptics.start({ intensity, sharpness }); } catch (_) {}
  }

  function hapticStop() {
    try { lib.haptics.stop(); } catch (_) {}
  }

  let motionBooted = false;
  function startMotionOnce() {
    if (motionBooted) return;
    motionBooted = true;
    try {
      const p = lib.motion.start();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (_) {}
    try {
      lib.motion.onShake(() => {
        triggerQuake(true);
      });
    } catch (_) {}
  }

  // ===== CDN SPRITES & AUDIO VIA BARE lib.getAsset(id) =====
  const SPRITE_IDS = ['wreck_ball', 'ragdoll_boss'];
  const SPRITES = Object.create(null);
  const CDN_SFX = Object.create(null);
  let bgmAudio = null;
  let audioUnlocked = false;
  let assetsLoaded = false;

  function resolveAssetUrl(id) {
    try {
      return lib.getAsset(id)?.url || null;
    } catch (_) {
      return null;
    }
  }

  function createCdnSfx(url) {
    if (typeof Audio === 'undefined') return null;
    const audio = new Audio();
    audio.preload = 'auto';
    const entry = { audio, loaded: false, url };
    const mark = () => { entry.loaded = true; };
    audio.addEventListener('canplay', mark, { once: true });
    audio.addEventListener('canplaythrough', mark, { once: true });
    audio.addEventListener('loadeddata', mark, { once: true });
    audio.src = url;
    try { audio.load(); } catch (_) {}
    return entry;
  }

  function preloadAssets() {
    if (assetsLoaded) return;
    assetsLoaded = true;

    if (typeof Image !== 'undefined') {
      for (const id of SPRITE_IDS) {
        const url = resolveAssetUrl(id);
        if (!url) continue;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = url;
        SPRITES[id] = img;
      }
    }

    if (typeof Audio !== 'undefined') {
      const bgmUrl = resolveAssetUrl('bgm_wreck');
      if (bgmUrl) {
        bgmAudio = new Audio();
        bgmAudio.loop = true;
        bgmAudio.preload = 'auto';
        bgmAudio.volume = 0.30;
        bgmAudio.addEventListener('canplay', () => syncBgm());
        bgmAudio.src = bgmUrl;
        try { bgmAudio.load(); } catch (_) {}
      }

      for (const sfxId of ['sfx_boom', 'sfx_jackpot']) {
        const sfxUrl = resolveAssetUrl(sfxId);
        if (sfxUrl) {
          CDN_SFX[sfxId] = createCdnSfx(sfxUrl);
        }
      }
    }
  }

  function getSprite(id) {
    const img = SPRITES[id];
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  function syncBgm() {
    if (!bgmAudio) return;
    if (G.muted || (typeof document !== 'undefined' && document.hidden) || !audioUnlocked) {
      if (!bgmAudio.paused) bgmAudio.pause();
      return;
    }
    bgmAudio.loop = true;
    bgmAudio.volume = 0.30;
    if (bgmAudio.paused) {
      const p = bgmAudio.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  }

  function playCdnSfx(id, volume) {
    if (G.muted || (typeof document !== 'undefined' && document.hidden)) return false;
    const entry = CDN_SFX[id];
    if (!entry || !entry.audio) return false;
    if (!entry.loaded && entry.audio.readyState < 2) return false;
    try {
      let node = entry.audio;
      if (!node.paused && !node.ended) {
        node = node.cloneNode();
      } else {
        node.currentTime = 0;
      }
      node.volume = clamp(volume, 0, 1);
      const p = node.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
      return true;
    } catch (_) {
      return false;
    }
  }

  // ===== PROCEDURAL WEBAUDIO SYNTH + CDN LAYER =====
  const SFX = (() => {
    let ac = null;
    let noiseBuf = null;
    let lastCoinMs = 0;
    let lastStretchMs = 0;
    let lastBonkMs = 0;
    let lastHitMs = 0;

    function ensure() {
      if (G.muted) return null;
      if (!ac) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        try { ac = new Ctx(); } catch (_) { return null; }
      }
      if (ac.state === 'suspended') {
        ac.resume().catch(() => {});
      }
      if (!noiseBuf && ac) {
        const len = Math.floor(ac.sampleRate * 0.45);
        noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      return ac;
    }

    function unlock() {
      audioUnlocked = true;
      ensure();
      syncBgm();
      for (const id of ['sfx_boom', 'sfx_jackpot']) {
        const e = CDN_SFX[id];
        if (e && !e.loaded && e.audio.readyState === 0) {
          try { e.audio.load(); } catch (_) {}
        }
      }
    }

    function tone(freq, endFreq, dur, type, vol, delay) {
      const a = ensure();
      if (!a) return;
      const t0 = a.currentTime + (delay || 0);
      const osc = a.createOscillator();
      const g = a.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(Math.max(40, freq), t0);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(35, endFreq), t0 + dur);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(a.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    function noise(dur, cutoff, q, vol, delay) {
      const a = ensure();
      if (!a || !noiseBuf) return;
      const t0 = a.currentTime + (delay || 0);
      const src = a.createBufferSource();
      src.buffer = noiseBuf;
      const flt = a.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(cutoff, t0);
      flt.Q.setValueAtTime(q || 1.2, t0);
      const g = a.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(a.destination);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    }

    return {
      unlock,
      setMuted(m) {
        G.muted = !!m;
        syncBgm();
      },
      stretch(ratio) {
        const now = performance.now();
        if (now - lastStretchMs < 95) return;
        lastStretchMs = now;
        tone(170 + ratio * 220, 210 + ratio * 260, 0.06, 'sawtooth', 0.045);
      },
      launch(power) {
        tone(160, 540 + power * 180, 0.16, 'triangle', 0.16);
        noise(0.14, 900, 0.9, 0.09);
      },
      wood() {
        const now = performance.now();
        if (now - lastHitMs < 35) return;
        lastHitMs = now;
        tone(210, 88, 0.09, 'square', 0.11);
        noise(0.08, 650, 1.4, 0.12);
      },
      glass() {
        const now = performance.now();
        if (now - lastHitMs < 30) return;
        lastHitMs = now;
        tone(1680, 2550, 0.08, 'sine', 0.09);
        tone(2240, 1200, 0.11, 'triangle', 0.07, 0.02);
        noise(0.11, 3600, 2.2, 0.10);
      },
      stone() {
        const now = performance.now();
        if (now - lastHitMs < 45) return;
        lastHitMs = now;
        tone(125, 48, 0.13, 'sawtooth', 0.14);
        noise(0.12, 320, 1.0, 0.14);
      },
      bonk(pitch) {
        const now = performance.now();
        if (now - lastBonkMs < 60) return;
        lastBonkMs = now;
        const p = pitch || 1;
        tone(340 * p, 620 * p, 0.09, 'sine', 0.15);
        tone(580 * p, 240 * p, 0.14, 'triangle', 0.11, 0.04);
      },
      boom(heavy) {
        const played = playCdnSfx('sfx_boom', heavy ? 0.78 : 0.52);
        // Sub-bass punch + full synth fallback if CDN SFX isn't ready
        tone(110, 32, 0.34, 'sawtooth', played ? 0.14 : 0.24);
        noise(heavy ? 0.38 : 0.24, 240, 0.7, played ? 0.14 : 0.28);
        if (!played) {
          tone(220, 58, 0.22, 'square', 0.16, 0.02);
        }
      },
      jackpot() {
        const played = playCdnSfx('sfx_jackpot', 0.74);
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
        const vol = played ? 0.07 : 0.14;
        notes.forEach((f, i) => tone(f, f * 1.01, 0.22, 'triangle', vol, i * 0.055));
      },
      coin(stepIdx) {
        const now = performance.now();
        if (now - lastCoinMs < 38) return;
        lastCoinMs = now;
        const f = CHIME_SCALE[stepIdx % CHIME_SCALE.length];
        tone(f, f * 1.04, 0.11, 'sine', 0.11);
        tone(f * 2, f * 2.02, 0.06, 'triangle', 0.045, 0.015);
      },
      quake() {
        tone(78, 36, 0.65, 'sawtooth', 0.22);
        tone(112, 48, 0.55, 'triangle', 0.16, 0.08);
        noise(0.65, 190, 0.6, 0.24);
      },
      upgrade() {
        tone(440, 660, 0.11, 'triangle', 0.14);
        tone(660, 990, 0.15, 'triangle', 0.14, 0.07);
      },
      fail() {
        tone(310, 210, 0.18, 'triangle', 0.15);
        tone(215, 132, 0.30, 'sawtooth', 0.12, 0.14);
      },
    };
  })();

  // ===== GAME STATE =====
  let canvas = null;
  let ctx = null;
  let ui = {};
  let booted = false;
  let currentMode = 'play';
  let rafId = 0;
  let lastFrameMs = 0;
  let nextBlockId = 1;

  const G = {
    time: 0,
    muted: false,
    cash: 0,
    displayCash: 0,
    totalCash: 0,
    lastSubmittedScore: 0,
    towerIndex: 0,
    highestTower: 1,
    massLv: 1,
    blastLv: 1,
    multLv: 1,
    totalBlocksSmashed: 0,
    totalRagdollsYeeted: 0,
    biggestShotCash: 0,

    // Shot & Tower loop
    shotsMax: SHOTS_TOWER_1,
    shotsLeft: SHOTS_TOWER_1,
    shotCash: 0,
    towerEarnedCash: 0,
    shotCombo: 0,
    shotComboTimer: 0,
    coinChimeIdx: 0,
    coinChimeReset: 0,
    hasEverPulled: false,
    towerTotalBlocks: 1,
    towerBrokenBlocks: 0,
    towerCleared: false,
    towerFailed: false,
    failUpgraded: false,
    lastShotSettleTimer: 0,
    lastShotWaitTotal: 0,
    clearTimer: 0,
    clearBannerText: '',
    clearBonusCash: 0,
    shareToastTimer: 0,
    cashPopTimer: 0,

    // Quake hardware superpower
    quakeCharge: 0, // starts 0/3; charges every 3 shots (QUAKE_MAX_CHARGE)
    quakeTimer: 0,
    quakePulse: 0,
    quakeDir: 1,
    quakeHapticTimer: 0,

    // Juice
    hitStop: 0,
    flashAlpha: 0,
    flashColor: '#ffffff',
    shakeMag: 0,
    shakeX: 0,
    shakeY: 0,
    shakeBiasX: 0,
    shakeBiasY: 0,

    // Slingshot aim
    aim: {
      active: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      pullX: 0,
      pullY: 0,
      power: 0,
      rumbling: false,
    },

    // Active projectile
    ball: null,

    // Entities
    blocks: [],
    ragdolls: [],
    coins: [],
    particles: [],
    shockwaves: [],
    popups: [],
    confetti: [],
    clouds: [],

    leaderboard: FALLBACK_LB.map(e => ({ name: e.name, score: e.score, isMe: false })),
    saveDirty: false,
    saveTimer: 0,
  };

  // ===== UPGRADE FORMULAS =====
  function getMassCost() {
    return Math.round(300 * Math.pow(1.62, G.massLv - 1));
  }

  function getBlastCost() {
    return Math.round(360 * Math.pow(1.64, G.blastLv - 1));
  }

  function getMultCost() {
    return Math.round(440 * Math.pow(1.72, G.multLv - 1));
  }

  function getBallRadius() {
    return 26 + Math.min(18, (G.massLv - 1) * 1.45);
  }

  function getBallMass() {
    return 5.6 + (G.massLv - 1) * 1.55;
  }

  function getBlastMult() {
    return (1 + (G.blastLv - 1) * 0.16) * getCfg().ballPower;
  }

  function getLaunchSpeed() {
    return BASE_LAUNCH_SPEED * (1 + Math.min(0.42, (G.blastLv - 1) * 0.045)) * Math.sqrt(getCfg().ballPower);
  }

  function getCoinMult() {
    const lv = G.multLv;
    const base = lv === 1 ? 1.0
      : lv === 2 ? 1.5
      : lv === 3 ? 2.2
      : lv === 4 ? 3.0
      : lv === 5 ? 4.5
      : lv === 6 ? 6.0
      : lv === 7 ? 8.0
      : 8.0 * Math.pow(1.32, lv - 7);
    return base * getCfg().coinMultiplier;
  }

  function getPrestigeTier(idx) {
    return Math.floor(idx / TOWER_BLUEPRINTS.length);
  }

  function getTowerPayoutMult() {
    const prestige = getPrestigeTier(G.towerIndex);
    return (1 + G.towerIndex * 0.16) * Math.pow(1.38, prestige);
  }

  // ===== CLOUD SAVE & LEADERBOARD (BARE lib) =====
  function serializeState() {
    return {
      cash: Math.round(G.cash),
      totalCash: Math.round(G.totalCash),
      towerIndex: G.towerIndex,
      highestTower: G.highestTower,
      massLv: G.massLv,
      blastLv: G.blastLv,
      multLv: G.multLv,
      totalBlocksSmashed: G.totalBlocksSmashed,
      totalRagdollsYeeted: G.totalRagdollsYeeted,
      biggestShotCash: Math.round(G.biggestShotCash),
      quakeCharge: G.quakeCharge,
      muted: G.muted,
    };
  }

  function saveStateNow() {
    G.saveDirty = false;
    try {
      const p = lib.saveUserGameState(serializeState());
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (_) {}
  }

  function markDirty() {
    G.saveDirty = true;
  }

  function submitLeaderboardScore(force) {
    const score = Math.round(G.totalCash);
    if (score <= 0) return;
    if (!force && score < G.lastSubmittedScore + Math.max(250, G.lastSubmittedScore * 0.15)) return;
    G.lastSubmittedScore = score;
    try {
      const p = lib.addPlayerScoreToLeaderboard(score);
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (_) {}
  }

  async function refreshLeaderboard() {
    try {
      const res = await lib.getTopNEntriesFromLeaderboard(10);
      const rows = Array.isArray(res) ? res : (Array.isArray(res && res.entries) ? res.entries : []);
      if (rows.length) {
        G.leaderboard = rows.slice(0, 10).map((r, i) => ({
          name: String(r.playerName || r.username || r.name || ('WRECKER ' + (i + 1))).slice(0, 18),
          score: Number(r.score || r.value || 0),
          isMe: !!r.isCurrentPlayer,
        }));
        return;
      }
    } catch (_) {}

    const merged = FALLBACK_LB.map(x => ({ name: x.name, score: x.score, isMe: false }));
    merged.push({ name: 'YOU', score: Math.round(G.totalCash), isMe: true });
    merged.sort((a, b) => b.score - a.score);
    G.leaderboard = merged.slice(0, 10);
  }

  async function loadCloudState() {
    try {
      const res = await lib.getUserGameState();
      const data = res && res.state && typeof res.state === 'object'
        ? res.state
        : (res && typeof res === 'object' ? res : null);
      if (data) {
        if (typeof data.cash === 'number' && Number.isFinite(data.cash)) {
          G.cash = Math.max(0, data.cash);
          G.displayCash = G.cash;
        }
        if (typeof data.totalCash === 'number' && Number.isFinite(data.totalCash)) {
          G.totalCash = Math.max(G.cash, data.totalCash);
          G.lastSubmittedScore = G.totalCash;
        }
        if (typeof data.towerIndex === 'number' && Number.isFinite(data.towerIndex)) {
          G.towerIndex = Math.max(0, Math.floor(data.towerIndex));
        }
        if (typeof data.highestTower === 'number' && Number.isFinite(data.highestTower)) {
          G.highestTower = Math.max(G.towerIndex + 1, Math.floor(data.highestTower));
        }
        if (typeof data.massLv === 'number') G.massLv = clamp(Math.floor(data.massLv), 1, 30);
        if (typeof data.blastLv === 'number') G.blastLv = clamp(Math.floor(data.blastLv), 1, 30);
        if (typeof data.multLv === 'number') G.multLv = clamp(Math.floor(data.multLv), 1, 30);
        if (typeof data.totalBlocksSmashed === 'number') G.totalBlocksSmashed = Math.max(0, Math.floor(data.totalBlocksSmashed));
        if (typeof data.totalRagdollsYeeted === 'number') G.totalRagdollsYeeted = Math.max(0, Math.floor(data.totalRagdollsYeeted));
        if (typeof data.biggestShotCash === 'number') G.biggestShotCash = Math.max(0, data.biggestShotCash);
        if (typeof data.quakeCharge === 'number') G.quakeCharge = clamp(Math.floor(data.quakeCharge), 0, QUAKE_MAX_CHARGE);
        if (typeof data.muted === 'boolean') SFX.setMuted(data.muted);
      }
    } catch (_) {}
  }

  // ===== ENTITY CONSTRUCTORS =====
  function createBlock(type, x, y, w, h) {
    const mat = MATERIALS[type] || MATERIALS.wood;
    const prestige = getPrestigeTier(G.towerIndex);
    const reinforced = type === 'stone' && G.towerIndex >= 6;
    let hpScale = 1;
    if (type === 'stone' || type === 'wood') {
      hpScale = 1 + G.towerIndex * 0.18 + prestige * 0.35;
      if (reinforced) hpScale *= 1.25;
    } else if (type === 'vault') {
      hpScale = 1 + prestige * 0.25;
    }
    const area = Math.max(250, w * h);
    const massScale = type === 'stone'
      ? (1.55 + G.towerIndex * 0.25 + prestige * 0.4) * (reinforced ? 1.35 : 1)
      : 1;
    const mass = Math.max(0.6, (area * mat.density * massScale) / 1400);
    const inertia = Math.max(120, (mass * (w * w + h * h)) / 12);
    return {
      id: nextBlockId++,
      type,
      reinforced,
      x,
      y,
      spawnX: x,
      spawnY: y,
      w,
      h,
      hw: w * 0.5,
      hh: h * 0.5,
      br: Math.hypot(w * 0.5, h * 0.5),
      angle: 0,
      vx: 0,
      vy: 0,
      av: 0,
      mass,
      invMass: 1 / mass,
      inertia,
      invInertia: 1 / inertia,
      hp: mat.hp * hpScale,
      maxHp: mat.hp * hpScale,
      restitution: mat.restitution,
      friction: type === 'stone' ? Math.max(mat.friction, 0.78) : mat.friction,
      value: mat.value,
      coins: mat.coins,
      awake: false,
      broken: false,
      hitFlash: 0,
      fuseTimer: 0,
    };
  }

  function createRagdoll(cx, groundTopY, isBoss) {
    const scale = isBoss ? 1.18 : 0.94;
    const footY = groundTopY - 10 * scale;
    const hipY = footY - 24 * scale;
    const chestY = hipY - 22 * scale;
    const headY = chestY - 24 * scale;

    const mk = (x, y, r) => ({ x, y, ox: x, oy: y, r });
    const nodes = [
      mk(cx, headY, 17 * scale),              // 0 head
      mk(cx, chestY, 15 * scale),             // 1 chest
      mk(cx, hipY, 14 * scale),               // 2 hip
      mk(cx - 22 * scale, chestY + 8 * scale, 9 * scale),  // 3 lHand
      mk(cx + 22 * scale, chestY + 8 * scale, 9 * scale),  // 4 rHand
      mk(cx - 12 * scale, footY, 10 * scale), // 5 lFoot
      mk(cx + 12 * scale, footY, 10 * scale), // 6 rFoot
    ];

    const link = (a, b, stiff) => ({
      a,
      b,
      len: Math.hypot(nodes[b].x - nodes[a].x, nodes[b].y - nodes[a].y),
      stiff: stiff || 1,
    });

    const links = [
      link(0, 1, 1.0),
      link(1, 2, 1.0),
      link(0, 2, 0.45),
      link(1, 3, 0.9),
      link(1, 4, 0.9),
      link(2, 5, 0.95),
      link(2, 6, 0.95),
      link(5, 6, 0.25),
      link(3, 4, 0.15),
    ];

    return {
      isBoss: !!isBoss,
      scale,
      nodes,
      links,
      spawnX: cx,
      spawnY: chestY,
      awake: false,
      ko: false,
      dizzy: 0,
      squash: 1,
      hitFlash: 0,
      bonks: 0,
      bonkCooldown: 0,
      quakeHop: 0,
      wobblePhase: rand(0, Math.PI * 2),
      palette: isBoss ? '#ef4444' : pick(['#f97316', '#3b82f6', '#eab308', '#ec4899']),
    };
  }

  function createWreckBall() {
    const r = getBallRadius();
    return {
      x: SLING_X,
      y: SLING_Y,
      vx: 0,
      vy: 0,
      r,
      mass: getBallMass(),
      angle: 0,
      av: 0,
      launched: false,
      hitCount: 0,
      firstHitAge: 0,
      flightAge: 0,
      restTime: 0,
      trail: [],
      blastCharges: 2,
    };
  }

  // ===== 12 HANDCRAFTED ESCALATING BOSS TOWERS =====
  function addB(blocks, type, cx, yFromGround, w, h) {
    blocks.push(createBlock(type, cx, GROUND_Y - yFromGround - h * 0.5, w, h));
  }

  function addR(ragdolls, cx, yFromGround, isBoss) {
    ragdolls.push(createRagdoll(cx, GROUND_Y - yFromGround, isBoss));
  }

  const TOWER_BLUEPRINTS = [
    {
      name: 'WOOD FORT',
      biome: 0,
      build(B, R) {
        // Classic 3-story fort with central TNT barrel & Vault Crate — instant 1-shot dopamine!
        addB(B, 'wood', 392, 0, 24, 112);
        addB(B, 'glass', 424, 0, 18, 112);
        addB(B, 'tnt', 476, 0, 50, 58);
        addB(B, 'glass', 528, 0, 18, 112);
        addB(B, 'wood', 560, 0, 24, 112);
        addB(B, 'wood', 476, 112, 206, 24);

        addB(B, 'wood', 416, 136, 22, 94);
        addB(B, 'vault', 476, 136, 56, 56);
        addB(B, 'wood', 536, 136, 22, 94);
        addB(B, 'wood', 476, 230, 166, 22);

        addB(B, 'glass', 436, 252, 18, 76);
        addB(B, 'glass', 516, 252, 18, 76);
        addB(B, 'wood', 476, 328, 126, 20);
        addR(R, 476, 348, true);

        // Cheeky side sentry dummy on a wood crate
        addB(B, 'wood', 616, 0, 54, 54);
        addR(R, 616, 54, false);
      },
    },
    {
      name: 'TNT PYRAMID',
      biome: 1,
      build(B, R) {
        // 4 staggered TNT barrels separated by glass for a 4-stage chain explosion!
        addB(B, 'wood', 340, 0, 22, 92);
        addB(B, 'tnt', 388, 0, 48, 56);
        addB(B, 'glass', 438, 0, 18, 92);
        addB(B, 'vault', 488, 0, 54, 54);
        addB(B, 'glass', 538, 0, 18, 92);
        addB(B, 'tnt', 588, 0, 48, 56);
        addB(B, 'wood', 636, 0, 22, 92);

        addB(B, 'wood', 406, 92, 158, 22);
        addB(B, 'wood', 570, 92, 158, 22);

        addB(B, 'wood', 392, 114, 22, 90);
        addB(B, 'tnt', 442, 114, 48, 56);
        addB(B, 'glass', 488, 114, 20, 90);
        addB(B, 'tnt', 534, 114, 48, 56);
        addB(B, 'wood', 584, 114, 22, 90);

        addB(B, 'wood', 488, 204, 224, 22);
        addB(B, 'glass', 442, 226, 18, 82);
        addB(B, 'vault', 488, 226, 54, 54);
        addB(B, 'glass', 534, 226, 18, 82);
        addB(B, 'wood', 488, 308, 138, 22);

        addR(R, 488, 330, true);
        addR(R, 360, 114, false);
        addR(R, 616, 114, false);
      },
    },
    {
      name: 'GLASS SKYSCRAPER',
      biome: 2,
      build(B, R) {
        // Gleaming 5-story glass tower — shatter heaven!
        const cx = 486;
        for (let f = 0; f < 4; f++) {
          const y0 = f * 108;
          const span = 152 - f * 14;
          addB(B, 'glass', cx - span * 0.5, y0, 20, 88);
          addB(B, 'glass', cx + span * 0.5, y0, 20, 88);
          if (f === 0) addB(B, 'tnt', cx, y0, 48, 56);
          if (f === 1) addB(B, 'vault', cx, y0, 54, 54);
          if (f === 2) addB(B, 'tnt', cx, y0, 48, 56);
          if (f === 3) addB(B, 'vault', cx, y0, 52, 52);
          addB(B, 'wood', cx, y0 + 88, span + 34, 20);
        }
        addR(R, cx, 432, true);
        // Side glass kiosk
        addB(B, 'glass', 314, 0, 18, 88);
        addB(B, 'glass', 370, 0, 18, 88);
        addB(B, 'wood', 342, 88, 78, 20);
        addR(R, 342, 108, false);
      },
    },
    {
      name: 'VAULT CITADEL',
      biome: 3,
      build(B, R) {
        // Stone outer bank pillars + 3 Golden Vault Crates + twin TNT kegs
        addB(B, 'stone', 356, 0, 28, 116);
        addB(B, 'vault', 416, 0, 56, 56);
        addB(B, 'tnt', 482, 0, 48, 58);
        addB(B, 'vault', 548, 0, 56, 56);
        addB(B, 'stone', 608, 0, 28, 116);
        addB(B, 'wood', 482, 116, 282, 24);

        addB(B, 'glass', 388, 140, 20, 96);
        addB(B, 'tnt', 442, 140, 48, 56);
        addB(B, 'vault', 506, 140, 56, 56);
        addB(B, 'glass', 576, 140, 20, 96);
        addB(B, 'wood', 482, 236, 224, 24);

        addB(B, 'wood', 432, 260, 22, 86);
        addB(B, 'wood', 532, 260, 22, 86);
        addB(B, 'wood', 482, 346, 144, 22);

        addR(R, 482, 368, true);
        addR(R, 368, 140, false);
        addR(R, 598, 140, false);
      },
    },
    {
      name: 'TWIN TOWERS',
      biome: 4,
      build(B, R) {
        // Two tall connected towers with explosive TNT skybridge!
        const leftX = 396;
        const rightX = 576;
        for (const tx of [leftX, rightX]) {
          addB(B, 'wood', tx - 44, 0, 22, 108);
          addB(B, 'wood', tx + 44, 0, 22, 108);
          addB(B, 'tnt', tx, 0, 46, 56);
          addB(B, 'wood', tx, 108, 122, 22);

          addB(B, 'glass', tx - 40, 130, 18, 96);
          addB(B, 'glass', tx + 40, 130, 18, 96);
          addB(B, 'vault', tx, 130, 52, 52);
          addB(B, 'wood', tx, 226, 116, 22);

          addB(B, 'wood', tx - 34, 248, 20, 84);
          addB(B, 'wood', tx + 34, 248, 20, 84);
          addB(B, 'wood', tx, 332, 104, 20);
          addR(R, tx, 352, true);
        }
        // Skybridge connecting both towers with central TNT!
        addB(B, 'wood', 486, 226, 62, 22);
        addB(B, 'tnt', 486, 248, 48, 56);
        addR(R, 486, 304, false);
      },
    },
    {
      name: 'RAGDOLL CASTLE',
      biome: 5,
      build(B, R) {
        // Wide battlement fortress packed with ragdoll bosses & powder kegs
        addB(B, 'stone', 332, 0, 26, 114);
        addB(B, 'wood', 418, 0, 22, 114);
        addB(B, 'tnt', 462, 0, 46, 56);
        addB(B, 'tnt', 514, 0, 46, 56);
        addB(B, 'wood', 558, 0, 22, 114);
        addB(B, 'stone', 644, 0, 26, 114);

        addB(B, 'wood', 368, 114, 104, 22);
        addB(B, 'wood', 488, 114, 132, 22);
        addB(B, 'wood', 608, 114, 104, 22);

        // Side turrets
        addB(B, 'glass', 350, 136, 18, 86);
        addB(B, 'glass', 402, 136, 18, 86);
        addB(B, 'wood', 376, 222, 84, 20);
        addR(R, 376, 242, false);

        addB(B, 'glass', 574, 136, 18, 86);
        addB(B, 'glass', 626, 136, 18, 86);
        addB(B, 'wood', 600, 222, 84, 20);
        addR(R, 600, 242, false);

        // Central royal keep
        addB(B, 'wood', 442, 136, 22, 108);
        addB(B, 'vault', 488, 136, 56, 56);
        addB(B, 'wood', 534, 136, 22, 108);
        addB(B, 'wood', 488, 244, 136, 22);

        addB(B, 'glass', 452, 266, 18, 82);
        addB(B, 'tnt', 488, 266, 46, 54);
        addB(B, 'glass', 524, 266, 18, 82);
        addB(B, 'wood', 488, 348, 112, 20);
        addR(R, 488, 368, true);
        addR(R, 488, 0, false);
      },
    },
    {
      name: 'DOMINO DOMINION',
      biome: 0,
      build(B, R) {
        // 4 tall domino columns — hit column 1 and watch all 4 topple in sequence!
        const xs = [350, 434, 518, 602];
        xs.forEach((x, idx) => {
          addB(B, idx % 2 === 0 ? 'wood' : 'glass', x, 0, 28, 146);
          addB(B, 'wood', x, 146, 56, 20);
          addB(B, idx === 1 || idx === 3 ? 'tnt' : 'vault', x, 166, 48, 54);
          addB(B, 'glass', x, 220, 26, 98);
          addB(B, 'wood', x, 318, 58, 20);
          addR(R, x, 338, idx === 3 || idx === 1);
        });
      },
    },
    {
      name: 'GLASS GREENHOUSE',
      biome: 2,
      build(B, R) {
        // Fragile glass cathedral overflowing with 4 Golden Vault Crates!
        addB(B, 'glass', 350, 0, 20, 110);
        addB(B, 'vault', 398, 0, 54, 54);
        addB(B, 'glass', 446, 0, 20, 110);
        addB(B, 'tnt', 492, 0, 48, 56);
        addB(B, 'glass', 538, 0, 20, 110);
        addB(B, 'vault', 586, 0, 54, 54);
        addB(B, 'glass', 634, 0, 20, 110);

        addB(B, 'wood', 414, 110, 150, 20);
        addB(B, 'wood', 570, 110, 150, 20);

        addB(B, 'glass', 384, 130, 18, 102);
        addB(B, 'tnt', 436, 130, 46, 54);
        addB(B, 'vault', 492, 130, 54, 54);
        addB(B, 'tnt', 548, 130, 46, 54);
        addB(B, 'glass', 600, 130, 18, 102);
        addB(B, 'wood', 492, 232, 246, 20);

        addB(B, 'glass', 438, 252, 18, 92);
        addB(B, 'vault', 492, 252, 54, 54);
        addB(B, 'glass', 546, 252, 18, 92);
        addB(B, 'wood', 492, 344, 148, 20);
        addR(R, 492, 364, true);
        addR(R, 368, 130, false);
        addR(R, 616, 130, false);
      },
    },
    {
      name: 'BUNKER FORTRESS',
      biome: 1,
      build(B, R) {
        // Heavy stone front shield with vulnerable glass skylight & TNT heart!
        addB(B, 'stone', 346, 0, 32, 128);
        addB(B, 'wood', 416, 0, 22, 128);
        addB(B, 'tnt', 466, 0, 48, 58);
        addB(B, 'vault', 524, 0, 54, 54);
        addB(B, 'wood', 576, 0, 22, 128);
        addB(B, 'stone', 632, 0, 32, 128);

        addB(B, 'stone', 490, 128, 320, 24);

        addB(B, 'glass', 392, 152, 20, 96);
        addB(B, 'tnt', 442, 152, 48, 56);
        addB(B, 'tnt', 538, 152, 48, 56);
        addB(B, 'glass', 588, 152, 20, 96);
        addB(B, 'wood', 490, 248, 232, 22);

        addB(B, 'wood', 442, 270, 22, 86);
        addB(B, 'vault', 490, 270, 54, 54);
        addB(B, 'wood', 538, 270, 22, 86);
        addB(B, 'wood', 490, 356, 140, 22);

        addR(R, 490, 378, true);
        addR(R, 356, 152, false);
        addR(R, 622, 152, false);
      },
    },
    {
      name: "KING'S SKYBRIDGE",
      biome: 3,
      build(B, R) {
        // Tall aqueduct pillars carrying a massive royal palace packed with TNT & loot!
        addB(B, 'stone', 356, 0, 30, 146);
        addB(B, 'tnt', 418, 0, 48, 56);
        addB(B, 'wood', 488, 0, 24, 146);
        addB(B, 'tnt', 558, 0, 48, 56);
        addB(B, 'stone', 620, 0, 30, 146);

        addB(B, 'wood', 413, 146, 146, 24);
        addB(B, 'wood', 563, 146, 146, 24);

        addB(B, 'glass', 376, 170, 18, 96);
        addB(B, 'vault', 426, 170, 54, 54);
        addB(B, 'tnt', 488, 170, 48, 56);
        addB(B, 'vault', 550, 170, 54, 54);
        addB(B, 'glass', 600, 170, 18, 96);
        addB(B, 'wood', 488, 266, 258, 22);

        addB(B, 'wood', 426, 288, 22, 88);
        addB(B, 'tnt', 488, 288, 48, 56);
        addB(B, 'wood', 550, 288, 22, 88);
        addB(B, 'wood', 488, 376, 168, 22);

        addR(R, 444, 398, true);
        addR(R, 532, 398, true);
        addR(R, 356, 170, false);
        addR(R, 620, 170, false);
      },
    },
    {
      name: 'DYNAMITE FACTORY',
      biome: 5,
      build(B, R) {
        // 7 TNT barrels on glass shelves — catastrophic cartoon fireworks!
        addB(B, 'wood', 342, 0, 22, 92);
        addB(B, 'tnt', 392, 0, 48, 56);
        addB(B, 'glass', 442, 0, 18, 92);
        addB(B, 'tnt', 492, 0, 48, 56);
        addB(B, 'glass', 542, 0, 18, 92);
        addB(B, 'tnt', 592, 0, 48, 56);
        addB(B, 'wood', 642, 0, 22, 92);

        addB(B, 'wood', 410, 92, 158, 20);
        addB(B, 'wood', 574, 92, 158, 20);

        addB(B, 'glass', 368, 112, 18, 90);
        addB(B, 'tnt', 422, 112, 48, 56);
        addB(B, 'vault', 492, 112, 56, 56);
        addB(B, 'tnt', 562, 112, 48, 56);
        addB(B, 'glass', 616, 112, 18, 90);
        addB(B, 'wood', 492, 202, 276, 20);

        addB(B, 'wood', 412, 222, 20, 88);
        addB(B, 'tnt', 460, 222, 46, 54);
        addB(B, 'tnt', 524, 222, 46, 54);
        addB(B, 'wood', 572, 222, 20, 88);
        addB(B, 'wood', 492, 310, 196, 20);

        addR(R, 434, 330, true);
        addR(R, 550, 330, true);
        addR(R, 492, 330, false);
      },
    },
    {
      name: 'MEGA BOSS CITADEL',
      biome: 4,
      build(B, R) {
        // Grand 5-story citadel packed with 4 vaults, 5 TNT kegs, 3 Bosses!
        addB(B, 'stone', 336, 0, 28, 112);
        addB(B, 'vault', 392, 0, 54, 54);
        addB(B, 'tnt', 450, 0, 46, 56);
        addB(B, 'wood', 492, 0, 22, 112);
        addB(B, 'tnt', 534, 0, 46, 56);
        addB(B, 'vault', 592, 0, 54, 54);
        addB(B, 'stone', 648, 0, 28, 112);

        addB(B, 'wood', 406, 112, 168, 22);
        addB(B, 'wood', 578, 112, 168, 22);

        addB(B, 'glass', 368, 134, 18, 96);
        addB(B, 'tnt', 426, 134, 46, 54);
        addB(B, 'vault', 492, 134, 56, 56);
        addB(B, 'tnt', 558, 134, 46, 54);
        addB(B, 'glass', 616, 134, 18, 96);
        addB(B, 'wood', 492, 230, 276, 22);

        addB(B, 'wood', 418, 252, 22, 92);
        addB(B, 'vault', 492, 252, 54, 54);
        addB(B, 'wood', 566, 252, 22, 92);
        addB(B, 'wood', 492, 344, 186, 22);

        addB(B, 'glass', 446, 366, 18, 84);
        addB(B, 'tnt', 492, 366, 46, 54);
        addB(B, 'glass', 538, 366, 18, 84);
        addB(B, 'wood', 492, 450, 134, 20);

        addR(R, 492, 470, true);
        addR(R, 376, 252, true);
        addR(R, 608, 252, true);
      },
    },
  ];

  // ===== TOWER LOADING =====
  function getTowerMeta(idx) {
    const bp = TOWER_BLUEPRINTS[idx % TOWER_BLUEPRINTS.length];
    const prestige = getPrestigeTier(idx);
    const num = idx + 1;
    const prefix = prestige > 0 ? '★P' + prestige + ' ' : '';
    return {
      num,
      name: prefix + bp.name,
      biome: BIOMES[(bp.biome + prestige) % BIOMES.length],
      bp,
      prestige,
    };
  }

  function loadTower(idx) {
    G.towerIndex = Math.max(0, idx);
    if (G.towerIndex + 1 > G.highestTower) {
      G.highestTower = G.towerIndex + 1;
    }
    const meta = getTowerMeta(G.towerIndex);

    G.blocks = [];
    G.ragdolls = [];
    G.shockwaves = [];
    G.confetti = [];
    G.towerCleared = false;
    G.towerFailed = false;
    G.failUpgraded = false;
    G.clearTimer = 0;
    G.lastShotSettleTimer = 0;
    G.lastShotWaitTotal = 0;
    G.shotsMax = getShotsForTower(G.towerIndex);
    G.shotsLeft = G.shotsMax;
    G.shotCash = 0;
    G.towerEarnedCash = 0;
    G.shotCombo = 0;
    G.shotComboTimer = 0;
    G.aim.active = false;
    if (G.aim.rumbling) {
      G.aim.rumbling = false;
      hapticStop();
    }

    meta.bp.build(G.blocks, G.ragdolls);

    // Prestige towers upgrade select wood planks to golden vaults & add extra TNT joy!
    if (meta.prestige > 0) {
      let upgraded = 0;
      for (const b of G.blocks) {
        if (b.type === 'wood' && b.w < 70 && b.h < 70 && upgraded < meta.prestige + 1) {
          b.type = 'vault';
          b.value = MATERIALS.vault.value;
          b.coins = MATERIALS.vault.coins;
          upgraded++;
        }
      }
    }

    G.towerTotalBlocks = Math.max(1, G.blocks.length);
    G.towerBrokenBlocks = 0;
    G.ball = createWreckBall();

    hideClearBanner();
    hideFailOverlay();
    updateHUD(true);
    markDirty();
  }

  // ===== FX & JUICE HELPERS =====
  function addShake(mag, bx, by) {
    G.shakeMag = Math.min(34, Math.max(G.shakeMag, mag));
    if (bx || by) {
      const len = Math.hypot(bx, by) || 1;
      G.shakeBiasX = (bx / len) * mag * 0.45;
      G.shakeBiasY = (by / len) * mag * 0.45;
    }
  }

  function addFlash(alpha, color) {
    G.flashAlpha = Math.max(G.flashAlpha, alpha);
    G.flashColor = color || '#ffffff';
  }

  function spawnPopup(x, y, text, color, scale) {
    if (G.popups.length > 26) G.popups.shift();
    G.popups.push({
      x: clamp(x, 68, VIEW_W - 68),
      y: clamp(y, 150, GROUND_Y - 30),
      vy: -95,
      text,
      color: color || '#fef08a',
      scale: scale || 1,
      age: 0,
      life: 0.92,
    });
  }

  function spawnShockwave(x, y, maxR, color, width) {
    G.shockwaves.push({
      x,
      y,
      r: 14,
      maxR,
      color: color || '#fbbf24',
      width: width || 12,
      age: 0,
      life: 0.38,
    });
  }

  function spawnDebris(x, y, type, count, power) {
    const mat = MATERIALS[type] || MATERIALS.wood;
    const pwr = power || 1;
    const maxAllowed = 260;
    const n = Math.min(count, Math.max(4, maxAllowed - G.particles.length));
    for (let i = 0; i < n; i++) {
      const ang = rand(0, Math.PI * 2);
      const spd = rand(120, 480) * pwr;
      const isGlass = type === 'glass';
      const isFire = type === 'fire';
      G.particles.push({
        x: x + rand(-14, 14),
        y: y + rand(-14, 14),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(60, 220),
        size: isFire ? rand(12, 34) : isGlass ? rand(6, 15) : rand(6, 18),
        w: isGlass ? rand(6, 14) : rand(8, 22),
        h: isGlass ? rand(4, 11) : rand(5, 11),
        angle: rand(0, Math.PI * 2),
        av: rand(-14, 14),
        color: isFire ? pick(['#fef08a', '#fb923c', '#ef4444', '#ffffff'])
          : isGlass ? pick(['#e0f2fe', '#7dd3fc', '#38bdf8', '#ffffff'])
          : pick([mat.color, mat.hi, mat.dark]),
        shape: isFire ? 'circle' : isGlass ? 'shard' : 'rect',
        gravity: isFire ? -180 : 980,
        age: 0,
        life: isFire ? rand(0.28, 0.58) : rand(0.45, 0.95),
      });
    }
  }

  function spawnCoins(x, y, count, totalCash) {
    const mult = getCoinMult() * getTowerPayoutMult() * (1 + Math.min(1.0, G.shotCombo * 0.08));
    const cashAward = Math.max(5, Math.round(totalCash * mult));
    G.shotCash += cashAward;
    G.towerEarnedCash += cashAward;
    if (G.shotCash > G.biggestShotCash) G.biggestShotCash = G.shotCash;

    const visibleCount = clamp(Math.round(count), 3, 42);
    const maxCap = 120;
    const spawnCount = Math.min(visibleCount, Math.max(2, maxCap - G.coins.length));
    const perCoin = cashAward / spawnCount;

    for (let i = 0; i < spawnCount; i++) {
      const ang = rand(-Math.PI * 0.92, -Math.PI * 0.08);
      const spd = rand(180, 560);
      G.coins.push({
        x: x + rand(-12, 12),
        y: y + rand(-12, 12),
        vx: Math.cos(ang) * spd + rand(-90, 90),
        vy: Math.sin(ang) * spd - rand(60, 180),
        r: rand(10, 13.5),
        val: perCoin,
        age: 0,
        magnetDelay: rand(0.32, 0.72),
        spinPhase: rand(0, Math.PI * 2),
      });
    }
  }

  function spawnConfettiBurst(count) {
    const colors = ['#fbbf24', '#ef4444', '#38bdf8', '#4ade80', '#f472b6', '#a855f7', '#ffffff'];
    for (let i = 0; i < count; i++) {
      G.confetti.push({
        x: rand(60, VIEW_W - 60),
        y: rand(120, 420),
        vx: rand(-260, 260),
        vy: rand(-420, -80),
        w: rand(9, 17),
        h: rand(6, 11),
        angle: rand(0, Math.PI * 2),
        av: rand(-12, 12),
        color: pick(colors),
        age: 0,
        life: rand(1.3, 2.4),
      });
    }
  }

  function registerCombo(x, y, label) {
    G.shotCombo += 1;
    G.shotComboTimer = 1.65;
    if (G.shotCombo >= 3 && label) {
      spawnPopup(x, y - 34, label, '#fef08a', 1.25);
    }
    if (ui.comboBanner) {
      if (G.shotCombo >= 3) {
        const title = G.shotCombo >= 10 ? '💥 x' + G.shotCombo + ' GODLIKE WRECK!'
          : G.shotCombo >= 6 ? '🔥 x' + G.shotCombo + ' MEGA WRECK!'
          : '⚡ x' + G.shotCombo + ' COMBO!';
        ui.comboText.textContent = title;
        ui.comboBanner.classList.remove('hidden');
      }
    }
  }

  // ===== DESTRUCTION & CHAIN-REACTION TNT =====
  function wakeNearby(cx, cy, radius) {
    const rSq = radius * radius;
    for (const b of G.blocks) {
      if (b.broken || b.awake) continue;
      const dx = b.x - cx;
      const dy = b.y - cy;
      if (dx * dx + dy * dy <= rSq) {
        b.awake = true;
      }
    }
    for (const rg of G.ragdolls) {
      if (rg.awake || rg.isBoss) continue;
      const c = rg.nodes[1];
      const dx = c.x - cx;
      const dy = c.y - cy;
      if (dx * dx + dy * dy <= rSq) {
        rg.awake = true;
      }
    }
  }

  function wakeUnsupported() {
    // Cascade wake upward for any sleeping block/ragdoll sitting directly above broken/moved space
    let changed = true;
    let passes = 0;
    while (changed && passes < 6) {
      changed = false;
      passes++;
      for (const b of G.blocks) {
        if (b.broken || b.awake) continue;
        const bottom = b.y + b.hh;
        if (bottom >= GROUND_Y - 4) continue;
        let supported = false;
        for (const o of G.blocks) {
          if (o === b || o.broken) continue;
          const oTop = o.y - o.hh;
          if (Math.abs(oTop - bottom) < 16 && Math.abs(o.x - b.x) < o.hw + b.hw - 2) {
            if (!o.awake || (Math.abs(o.vx) < 35 && Math.abs(o.vy) < 35 && Math.abs(o.angle) < 0.25)) {
              supported = true;
              break;
            }
          }
        }
        if (!supported) {
          b.awake = true;
          changed = true;
        }
      }
    }

    for (const rg of G.ragdolls) {
      if (rg.awake) continue;
      const footY = Math.max(rg.nodes[5].y + rg.nodes[5].r, rg.nodes[6].y + rg.nodes[6].r);
      if (footY >= GROUND_Y - 8) continue;
      const cx = rg.nodes[2].x;
      let supported = false;
      for (const o of G.blocks) {
        if (o.broken) continue;
        const oTop = o.y - o.hh;
        const tolY = G.quakeTimer > 0 ? 34 : 22;
        if (Math.abs(oTop - footY) < tolY && Math.abs(o.x - cx) < o.hw + 22) {
          const upright = Math.abs(o.angle) < 0.42;
          const stable = !o.awake || (G.quakeTimer > 0 ? (upright && o.vy < 140) : (Math.abs(o.vx) < 40 && Math.abs(o.vy) < 40 && upright));
          if (stable) {
            supported = true;
            break;
          }
        }
      }
      if (!supported) {
        rg.awake = true;
      }
    }
  }

  function impulseRagdoll(rg, ix, iy, spinBoost, noDirectKo) {
    rg.awake = true;
    rg.hitFlash = 0.24;
    rg.squash = 1.38;
    const dtStep = (1 / 60) / SUBSTEPS;
    for (let i = 0; i < rg.nodes.length; i++) {
      const n = rg.nodes[i];
      const jitter = i >= 3 ? rand(-160, 160) : rand(-45, 45);
      const vx = clamp(ix + jitter, -1600, 1600);
      const vy = clamp(iy + (i === 0 ? -120 : rand(-70, 70)), -1600, 1600);
      n.ox = n.x - vx * dtStep;
      n.oy = n.y - vy * dtStep;
    }
    if (spinBoost) {
      rg.nodes[0].ox -= spinBoost * dtStep;
      rg.nodes[5].ox += spinBoost * dtStep;
    }
    if (!noDirectKo && !rg.ko && Math.hypot(ix, iy) > 260) {
      koRagdoll(rg, 'YEET!');
    }
  }

  function koRagdoll(rg, word) {
    if (rg.ko) return;
    rg.ko = true;
    rg.dizzy = 4.5;
    G.totalRagdollsYeeted += 1;
    const head = rg.nodes[0];
    const cashVal = rg.isBoss ? 220 : 110;
    const coinCount = rg.isBoss ? 24 : 12;
    spawnCoins(head.x, head.y, coinCount, cashVal);
    registerCombo(head.x, head.y, rg.isBoss ? '👑 BOSS YEETED!' : word || 'YEET!');
    spawnPopup(head.x, head.y - 26, word || (rg.isBoss ? 'MEGA YEET!' : 'BONK!'), rg.isBoss ? '#fef08a' : '#7dd3fc', rg.isBoss ? 1.32 : 1.08);
    spawnDebris(head.x, head.y, 'fire', rg.isBoss ? 14 : 8, 0.85);
    SFX.bonk(rg.isBoss ? 0.88 : 1.12);
    hapticPlay(rg.isBoss ? 'heavy' : 'medium');
    markDirty();
  }

  function explodeTNT(srcBlock, isChain) {
    const cx = srcBlock.x;
    const cy = srcBlock.y;
    const bMult = getBlastMult();
    const radius = 205 * clamp(bMult, 0.8, 2.2);
    const maxForce = 1120 * clamp(bMult, 0.8, 2.2);

    // 75ms HIT-STOP + violent directional camera shake + flash!
    G.hitStop = Math.max(G.hitStop, 0.075);
    addShake(isChain ? 28 : 23, rand(-1, 1), -1);
    addFlash(isChain ? 0.42 : 0.34, '#fef08a');

    spawnShockwave(cx, cy, radius * 1.12, '#fb923c', 18);
    spawnShockwave(cx, cy, radius * 0.72, '#fef08a', 12);
    spawnDebris(cx, cy, 'fire', 34, 1.35);
    spawnDebris(cx, cy, 'tnt', 16, 1.2);
    spawnCoins(cx, cy, 24, srcBlock.value + (isChain ? 90 : 0));

    registerCombo(cx, cy, isChain ? '🔥 TNT CHAIN!' : '💥 KA-BOOM!');
    spawnPopup(cx, cy - 30, isChain ? 'MEGA CHAIN!!' : 'KA-BOOM!!', '#fef08a', isChain ? 1.48 : 1.35);

    SFX.boom(true);
    hapticPlay('heavy');

    // Blast all blocks within radius
    for (const b of G.blocks) {
      if (b.broken || b === srcBlock) continue;
      const dx = b.x - cx;
      const dy = b.y - cy;
      const d = Math.hypot(dx, dy);
      if (d < radius + b.br) {
        b.awake = true;
        const falloff = clamp(1 - d / (radius + b.br), 0.12, 1);
        const nx = d > 1 ? dx / d : rand(-1, 1);
        const ny = d > 1 ? dy / d : -1;
        const push = (maxForce * falloff) / Math.sqrt(b.mass);
        b.vx = clamp(b.vx + nx * push, -1700, 1700);
        b.vy = clamp(b.vy + ny * push - 260 * falloff, -1700, 1700);
        b.av = clamp(b.av + rand(-12, 12) * falloff, -16, 16);
        b.hitFlash = 0.25;

        if (b.type === 'tnt') {
          if (b.fuseTimer <= 0) {
            b.fuseTimer = 0.095; // Staggered domino chain reaction!
          }
        } else {
          const blastDmg = 95 * falloff * bMult;
          damageBlock(b, blastDmg, true);
        }
      }
    }

    // Blast all ragdolls within generous radius
    for (const rg of G.ragdolls) {
      const c = rg.nodes[1];
      const dx = c.x - cx;
      const dy = c.y - cy;
      const d = Math.hypot(dx, dy);
      if (d < radius * 1.35) {
        const falloff = clamp(1 - d / (radius * 1.35), 0.22, 1);
        const nx = d > 1 ? dx / d : rand(-0.6, 0.6);
        const ny = d > 1 ? dy / d : -1;
        impulseRagdoll(rg, nx * 1050 * falloff, ny * 980 * falloff - 380 * falloff, rand(-420, 420));
      }
    }

    // Nudge active ball slightly for extra fireworks
    if (G.ball && G.ball.launched) {
      const dx = G.ball.x - cx;
      const dy = G.ball.y - cy;
      const d = Math.hypot(dx, dy);
      if (d < radius && d > 1) {
        const f = clamp(1 - d / radius, 0, 1) * 320;
        G.ball.vx += (dx / d) * f;
        G.ball.vy += (dy / d) * f - 110;
      }
    }

    wakeUnsupported();
  }

  function breakBlock(b, fromChain) {
    if (b.broken) return;
    b.broken = true;
    G.towerBrokenBlocks += 1;
    G.totalBlocksSmashed += 1;

    if (b.type === 'tnt') {
      explodeTNT(b, !!fromChain);
      return;
    }

    if (b.type === 'vault') {
      spawnShockwave(b.x, b.y, 120, '#fef08a', 10);
      spawnDebris(b.x, b.y, 'vault', 18, 1.1);
      spawnCoins(b.x, b.y, 30, b.value);
      spawnPopup(b.x, b.y - 24, '💰 JACKPOT!', '#fef08a', 1.34);
      registerCombo(b.x, b.y, '💰 VAULT CRACKED!');
      SFX.jackpot();
      hapticPlay('success');
      addShake(11, 0, -1);
    } else if (b.type === 'glass') {
      spawnDebris(b.x, b.y, 'glass', 16, 1.05);
      spawnCoins(b.x, b.y, b.coins, b.value);
      registerCombo(b.x, b.y);
      SFX.glass();
      hapticPlay('light');
    } else if (b.type === 'stone') {
      spawnDebris(b.x, b.y, 'stone', 14, 1.0);
      spawnCoins(b.x, b.y, b.coins, b.value);
      registerCombo(b.x, b.y);
      SFX.stone();
      hapticPlay('medium');
    } else {
      spawnDebris(b.x, b.y, 'wood', 12, 0.95);
      spawnCoins(b.x, b.y, b.coins, b.value);
      registerCombo(b.x, b.y);
      SFX.wood();
      hapticPlay('light');
    }

    wakeNearby(b.x, b.y, 145);
    wakeUnsupported();
    markDirty();
  }

  function damageBlock(b, amount, fromChain) {
    if (b.broken || amount <= 0) return false;
    b.hp -= amount;
    b.hitFlash = 0.16;
    if (b.hp <= 0) {
      breakBlock(b, fromChain);
      return true;
    }
    return false;
  }

  function kineticBlastSplash(cx, cy, radius, strength) {
    spawnShockwave(cx, cy, radius, '#fbbf24', 10);
    for (const b of G.blocks) {
      if (b.broken) continue;
      const dx = b.x - cx;
      const dy = b.y - cy;
      const d = Math.hypot(dx, dy);
      if (d < radius + b.br) {
        b.awake = true;
        const falloff = clamp(1 - d / (radius + b.br), 0.15, 1);
        const nx = d > 1 ? dx / d : 1;
        const ny = d > 1 ? dy / d : -0.5;
        const imp = (strength * falloff) / Math.sqrt(b.mass);
        b.vx = clamp(b.vx + nx * imp, -1500, 1500);
        b.vy = clamp(b.vy + ny * imp - 120 * falloff, -1500, 1500);
        b.av = clamp(b.av + rand(-7, 7) * falloff, -14, 14);
        if (b.type === 'glass' || b.type === 'tnt') {
          damageBlock(b, 26 * falloff * getBlastMult(), false);
        }
      }
    }
  }

  // ===== ⚡ QUAKE HARDWARE SUPERPOWER (TOUCH BUTTON + lib.motion.onShake) =====
  function triggerQuake(fromShake) {
    SFX.unlock();
    startMotionOnce();

    if (G.towerCleared || G.towerFailed) return;

    if (G.quakeCharge < QUAKE_MAX_CHARGE) {
      if (fromShake) {
        // Playful mini-tremor when shaken early so motion always feels alive!
        addShake(7, rand(-1, 1), 0);
        spawnPopup(VIEW_W * 0.5, 360, '⚡ QUAKE ' + G.quakeCharge + '/' + QUAKE_MAX_CHARGE + ' — FIRE SHOTS!', '#7dd3fc', 1.05);
        hapticPlay('light');
      } else {
        spawnPopup(VIEW_W * 0.5, 360, '⚡ CHARGE: ' + G.quakeCharge + '/' + QUAKE_MAX_CHARGE + ' SHOTS!', '#7dd3fc', 1.05);
        hapticPlay('tap');
      }
      return;
    }

    G.quakeCharge = 0;
    G.quakeTimer = 0.85;
    G.quakePulse = 0.14;
    G.quakeDir = Math.random() < 0.5 ? -1 : 1;
    const qStr = getCfg().quakeStrength;

    addShake(24 * qStr, 1, -0.5);
    addFlash(0.24, '#38bdf8');
    spawnShockwave(VIEW_W * 0.5, GROUND_Y - 10, 420, '#38bdf8', 16);
    spawnShockwave(VIEW_W * 0.5, GROUND_Y - 10, 290, '#fef08a', 10);
    spawnPopup(VIEW_W * 0.5, 340, fromShake ? '📱 SHAKE QUAKE!!' : '⚡ MEGA QUAKE!!', '#38bdf8', 1.48);

    SFX.quake();
    hapticStart(0.92, 0.72);
    G.quakeHapticTimer = 0.46;

    // Clutch seismic toppler: rattles entire tower visually, cracks glass (8) & wood/stone (5), reliably ignites damaged TNT (22% undamaged), and violently topples weakened/awake structures!
    const swayDir = G.quakeDir;
    for (const b of G.blocks) {
      if (b.broken) continue;
      const alreadyDamaged = b.hp < b.maxHp - 0.5;
      const weakened = alreadyDamaged || b.awake || Math.abs(b.angle) > 0.08;
      const anchoredStone = b.type === 'stone' && (b.y + b.hh >= GROUND_Y - 10) && b.hp > b.maxHp * 0.5;
      b.quakeJitter = 0.85;
      b.hitFlash = Math.max(b.hitFlash, 0.14);

      if (weakened && !anchoredStone) {
        const heightRatio = clamp((GROUND_Y - b.y) / 380, 0.15, 1.15);
        b.awake = true;
        b.vx = clamp(b.vx + swayDir * (120 + heightRatio * 155) * qStr + rand(-45, 45), -1400, 1400);
        b.vy = clamp(b.vy - rand(75, 165) * qStr, -1400, 1400);
        b.av = clamp(b.av + (swayDir * 3.4 + rand(-2.5, 2.5)) * qStr, -14, 14);
      }

      if (b.type === 'glass') {
        damageBlock(b, 8 * qStr, false);
      } else if (b.type === 'tnt') {
        if (alreadyDamaged || Math.random() < 0.22) {
          if (b.fuseTimer <= 0) b.fuseTimer = rand(0.14, 0.32);
        } else {
          damageBlock(b, 5 * qStr, false);
        }
      } else {
        damageBlock(b, 5 * qStr, false);
      }
    }

    for (const rg of G.ragdolls) {
      if (rg.awake || !rg.isBoss) {
        impulseRagdoll(rg, rand(-420, 420) * qStr, -rand(380, 640) * qStr, rand(-340, 340), rg.isBoss);
      } else {
        rg.hitFlash = 0.28;
        rg.squash = 1.38;
        rg.dizzy = Math.max(rg.dizzy, 1.8);
        rg.quakeHop = 1.0;
      }
    }

    wakeUnsupported();
    spawnDebris(480, GROUND_Y - 16, 'stone', 22, 1.1);
    updateHUD(true);
    markDirty();
  }

  // ===== 2D RIGID-BODY OBB + CIRCLE + RAGDOLL PHYSICS =====
  function getCorners(b) {
    const c = Math.cos(b.angle);
    const s = Math.sin(b.angle);
    const hw = b.hw;
    const hh = b.hh;
    const dx1 = hw * c;
    const dy1 = hw * s;
    const dx2 = -hh * s;
    const dy2 = hh * c;
    return [
      { x: b.x - dx1 - dx2, y: b.y - dy1 - dy2 },
      { x: b.x + dx1 - dx2, y: b.y + dy1 - dy2 },
      { x: b.x + dx1 + dx2, y: b.y + dy1 + dy2 },
      { x: b.x - dx1 + dx2, y: b.y - dy1 + dy2 },
    ];
  }

  function resolveBlockWall(b, nx, ny, pen, cx, cy) {
    const rx = cx - b.x;
    const ry = cy - b.y;
    const vx = b.vx - b.av * ry;
    const vy = b.vy + b.av * rx;
    const vn = vx * nx + vy * ny;

    // Positional correction
    const corr = Math.max(0, pen - 0.35) * 0.62;
    b.x += nx * corr;
    b.y += ny * corr;

    if (vn >= 0) return;

    const rCrossN = rx * ny - ry * nx;
    const invMassEff = b.invMass + rCrossN * rCrossN * b.invInertia;
    const e = Math.abs(vn) < 85 ? 0 : b.restitution;
    const j = -(1 + e) * vn / invMassEff;

    const jx = j * nx;
    const jy = j * ny;
    b.vx += jx * b.invMass;
    b.vy += jy * b.invMass;
    b.av += (rx * jy - ry * jx) * b.invInertia;

    // Friction
    const tx = -ny;
    const ty = nx;
    const vt = vx * tx + vy * ty;
    const rCrossT = rx * ty - ry * tx;
    const invMassT = b.invMass + rCrossT * rCrossT * b.invInertia;
    let jt = -vt / invMassT;
    const maxF = j * b.friction;
    jt = clamp(jt, -maxF, maxF);
    b.vx += jt * tx * b.invMass;
    b.vy += jt * ty * b.invMass;
    b.av += (rx * (jt * ty) - ry * (jt * tx)) * b.invInertia;

    // Impact crush damage on hard floor/wall slam
    const impact = -vn;
    if (impact > 215) {
      const dmg = (impact - 190) * (b.type === 'glass' ? 0.14 : b.type === 'tnt' ? 0.16 : 0.085);
      damageBlock(b, dmg, false);
    }
  }

  function resolveBlockBounds(b) {
    const corners = getCorners(b);

    // Floor contact (average deepest corners so flat blocks rest rock-solid!)
    let maxPen = 0;
    let sumX = 0;
    let sumY = 0;
    let cnt = 0;
    for (let i = 0; i < 4; i++) {
      const pen = corners[i].y - GROUND_Y;
      if (pen > 0) {
        if (pen > maxPen - 2.5) {
          if (pen > maxPen) maxPen = pen;
          sumX += corners[i].x;
          sumY += corners[i].y;
          cnt++;
        }
      }
    }
    if (cnt > 0 && maxPen > 0) {
      resolveBlockWall(b, 0, -1, maxPen, sumX / cnt, sumY / cnt);
    }

    // Left wall
    maxPen = 0; sumX = 0; sumY = 0; cnt = 0;
    for (let i = 0; i < 4; i++) {
      const pen = WALL_L - corners[i].x;
      if (pen > 0) {
        if (pen > maxPen) maxPen = pen;
        sumX += corners[i].x; sumY += corners[i].y; cnt++;
      }
    }
    if (cnt > 0) resolveBlockWall(b, 1, 0, maxPen, sumX / cnt, sumY / cnt);

    // Right wall
    maxPen = 0; sumX = 0; sumY = 0; cnt = 0;
    for (let i = 0; i < 4; i++) {
      const pen = corners[i].x - WALL_R;
      if (pen > 0) {
        if (pen > maxPen) maxPen = pen;
        sumX += corners[i].x; sumY += corners[i].y; cnt++;
      }
    }
    if (cnt > 0) resolveBlockWall(b, -1, 0, maxPen, sumX / cnt, sumY / cnt);

    // Ceiling
    maxPen = 0; sumX = 0; sumY = 0; cnt = 0;
    for (let i = 0; i < 4; i++) {
      const pen = CEIL_Y - corners[i].y;
      if (pen > 0) {
        if (pen > maxPen) maxPen = pen;
        sumX += corners[i].x; sumY += corners[i].y; cnt++;
      }
    }
    if (cnt > 0) resolveBlockWall(b, 0, 1, maxPen, sumX / cnt, sumY / cnt);
  }

  function resolveBlockPair(a, b) {
    if (a.broken || b.broken) return;
    if (!a.awake && !b.awake) return;

    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const sumBr = a.br + b.br;
    if (dx * dx + dy * dy > sumBr * sumBr) return;

    const ca = Math.cos(a.angle), sa = Math.sin(a.angle);
    const cb = Math.cos(b.angle), sb = Math.sin(b.angle);

    const axes = [
      { x: ca, y: sa },
      { x: -sa, y: ca },
      { x: cb, y: sb },
      { x: -sb, y: cb },
    ];

    let minOverlap = Infinity;
    let nx = 0;
    let ny = 0;

    for (let i = 0; i < 4; i++) {
      const ax = axes[i].x;
      const ay = axes[i].y;

      const projA = a.hw * Math.abs(ca * ax + sa * ay) + a.hh * Math.abs(-sa * ax + ca * ay);
      const projB = b.hw * Math.abs(cb * ax + sb * ay) + b.hh * Math.abs(-sb * ax + cb * ay);
      const distProj = Math.abs(dx * ax + dy * ay);
      const overlap = projA + projB - distProj;

      if (overlap <= 0) return;
      if (overlap < minOverlap) {
        minOverlap = overlap;
        nx = ax;
        ny = ay;
      }
    }

    // Orient normal from A to B
    if (dx * nx + dy * ny < 0) {
      nx = -nx;
      ny = -ny;
    }

    // Contact point: support vertex along collision normal
    const cornersA = getCorners(a);
    let bestA = cornersA[0], maxDotA = -Infinity;
    for (let i = 0; i < 4; i++) {
      const d = (cornersA[i].x - a.x) * nx + (cornersA[i].y - a.y) * ny;
      if (d > maxDotA) { maxDotA = d; bestA = cornersA[i]; }
    }
    const cornersB = getCorners(b);
    let bestB = cornersB[0], minDotB = Infinity;
    for (let i = 0; i < 4; i++) {
      const d = (cornersB[i].x - b.x) * nx + (cornersB[i].y - b.y) * ny;
      if (d < minDotB) { minDotB = d; bestB = cornersB[i]; }
    }
    const cx = (bestA.x + bestB.x) * 0.5;
    const cy = (bestA.y + bestB.y) * 0.5;

    // Wake sleeping neighbor on meaningful contact
    const rvxRaw = b.vx - a.vx;
    const rvyRaw = b.vy - a.vy;
    const approach = -(rvxRaw * nx + rvyRaw * ny);
    if (approach > 35 || minOverlap > 2.4) {
      a.awake = true;
      b.awake = true;
    }
    if (!a.awake || !b.awake) return;

    const rAx = cx - a.x, rAy = cy - a.y;
    const rBx = cx - b.x, rBy = cy - b.y;
    const vAx = a.vx - a.av * rAy, vAy = a.vy + a.av * rAx;
    const vBx = b.vx - b.av * rBy, vBy = b.vy + b.av * rBx;
    const rvx = vBx - vAx;
    const rvy = vBy - vAy;
    const vn = rvx * nx + rvy * ny;

    // Positional slop correction
    const totalInvM = a.invMass + b.invMass;
    const corr = Math.max(0, minOverlap - 0.5) * 0.45 / totalInvM;
    a.x -= nx * corr * a.invMass;
    a.y -= ny * corr * a.invMass;
    b.x += nx * corr * b.invMass;
    b.y += ny * corr * b.invMass;

    if (vn >= 0) return;

    const rACrossN = rAx * ny - rAy * nx;
    const rBCrossN = rBx * ny - rBy * nx;
    const denom = totalInvM + rACrossN * rACrossN * a.invInertia + rBCrossN * rBCrossN * b.invInertia;
    const e = Math.abs(vn) < 80 ? 0 : Math.min(a.restitution, b.restitution);
    const j = -(1 + e) * vn / denom;

    const jx = j * nx;
    const jy = j * ny;
    a.vx -= jx * a.invMass;
    a.vy -= jy * a.invMass;
    a.av -= (rAx * jy - rAy * jx) * a.invInertia;
    b.vx += jx * b.invMass;
    b.vy += jy * b.invMass;
    b.av += (rBx * jy - rBy * jx) * b.invInertia;

    // Tangent friction
    const tx = -ny, ty = nx;
    const vt = rvx * tx + rvy * ty;
    const rACrossT = rAx * ty - rAy * tx;
    const rBCrossT = rBx * ty - rBy * tx;
    const denomT = totalInvM + rACrossT * rACrossT * a.invInertia + rBCrossT * rBCrossT * b.invInertia;
    const mu = Math.sqrt(a.friction * b.friction);
    const jt = clamp(-vt / denomT, -j * mu, j * mu);
    const ftx = jt * tx, fty = jt * ty;
    a.vx -= ftx * a.invMass;
    a.vy -= fty * a.invMass;
    a.av -= (rAx * fty - rAy * ftx) * a.invInertia;
    b.vx += ftx * b.invMass;
    b.vy += fty * b.invMass;
    b.av += (rBx * fty - rBy * ftx) * b.invInertia;

    // Crush / collision damage between fast-moving blocks
    const impact = -vn;
    if (impact > 185) {
      const dmgToA = (impact - 160) * 0.085 * Math.min(2.2, b.mass / Math.max(0.5, a.mass));
      const dmgToB = (impact - 160) * 0.085 * Math.min(2.2, a.mass / Math.max(0.5, b.mass));
      damageBlock(a, dmgToA, false);
      damageBlock(b, dmgToB, false);
    }
  }

  function resolveBallVsBlock(ball, b) {
    if (b.broken) return;
    const dx = ball.x - b.x;
    const dy = ball.y - b.y;
    const maxR = ball.r + b.br;
    if (dx * dx + dy * dy > maxR * maxR) return;

    const c = Math.cos(b.angle);
    const s = Math.sin(b.angle);
    const lx = dx * c + dy * s;
    const ly = -dx * s + dy * c;

    const cx = clamp(lx, -b.hw, b.hw);
    const cy = clamp(ly, -b.hh, b.hh);
    const dlx = lx - cx;
    const dly = ly - cy;
    const distSq = dlx * dlx + dly * dly;
    if (distSq >= ball.r * ball.r) return;

    let lnx, lny, pen;
    if (distSq > 0.0001) {
      const d = Math.sqrt(distSq);
      lnx = dlx / d;
      lny = dly / d;
      pen = ball.r - d;
    } else {
      const px = b.hw - Math.abs(lx);
      const py = b.hh - Math.abs(ly);
      if (px < py) {
        lnx = lx >= 0 ? 1 : -1;
        lny = 0;
        pen = px + ball.r;
      } else {
        lnx = 0;
        lny = ly >= 0 ? 1 : -1;
        pen = py + ball.r;
      }
    }

    // World normal pointing from block toward ball
    const nx = lnx * c - lny * s;
    const ny = lnx * s + lny * c;
    const wx = b.x + cx * c - cy * s;
    const wy = b.y + cx * s + cy * c;

    const ballSpeed = Math.hypot(ball.vx, ball.vy);
    const rvx = ball.vx - b.vx;
    const rvy = ball.vy - b.vy;
    const vn = rvx * nx + rvy * ny;
    const approaching = vn < -45;
    const hitSpeed = approaching ? Math.max(-vn, ballSpeed * 0.68) : 0;

    let broke = false;
    if (approaching && hitSpeed > 120 && (b.ballHitCooldown || 0) <= 0) {
      b.ballHitCooldown = 0.12;
      ball.hitCount += 1;

      const massFactor = 0.85 + (G.massLv - 1) * 0.24;
      const powerFactor = getBlastMult();
      const baseImpact = hitSpeed * 0.095 + clamp((hitSpeed - 120) * 0.06, 0, 18);
      const dmg = baseImpact * massFactor * Math.sqrt(powerFactor);

      broke = damageBlock(b, dmg, false);

      // Kinetic shockwave on first 2 heavy strikes (surviving stone armor absorbs splash until BLAST LV 3+)
      const penetratesArmor = broke || b.type !== 'stone' || G.blastLv >= 3;
      if (penetratesArmor && ball.blastCharges > 0 && hitSpeed > 340) {
        ball.blastCharges -= 1;
        const shockR = 96 + (G.blastLv - 1) * 14;
        kineticBlastSplash(wx, wy, shockR, 340 * powerFactor);
        if (ball.hitCount === 1) {
          G.hitStop = Math.max(G.hitStop, 0.055);
          addShake(15, ball.vx, ball.vy);
          spawnPopup(wx, wy - 28, pick(['SMASH!', 'CRUNCH!', 'WHAM!']), '#fef08a', 1.24);
          SFX.boom(false);
          hapticPlay('heavy');
        }
      } else if (!broke && b.type === 'stone' && hitSpeed > 260) {
        spawnDebris(wx, wy, 'stone', 7, 0.7);
        spawnPopup(wx, wy - 24, 'ARMORED!', '#cbd5e1', 0.96);
      }
    }

    if (broke) {
      // PLOW-THROUGH FEEL: heavy golden spiked ball rips straight through shattered wood/glass/TNT!
      const retain = b.type === 'glass' ? 0.93 : b.type === 'stone' ? 0.72 : 0.84;
      ball.vx *= retain;
      ball.vy *= retain;
      ball.av = clamp(ball.av + (ball.vx >= 0 ? 5.5 : -5.5), -22, 22);
      return;
    }

    // Intact grounded stone foundations stay firmly anchored until cracked below 40% HP!
    const anchoredStone = b.type === 'stone' && (b.y + b.hh >= GROUND_Y - 10) && b.hp > b.maxHp * 0.4;
    if (anchoredStone) {
      ball.x += nx * Math.max(0, pen);
      ball.y += ny * Math.max(0, pen);
      if (vn < 0) {
        const j = -(1 + 0.42) * vn;
        ball.vx += j * nx;
        ball.vy += j * ny;
        const vt = rvx * (-ny) + rvy * nx;
        ball.av = clamp(ball.av + (vt / Math.max(18, ball.r)) * 0.45, -24, 24);
        if (hitSpeed > 120) {
          addShake(Math.min(10, hitSpeed * 0.012), -nx, -ny);
          SFX.stone();
          hapticPlay('medium');
        }
      }
      return;
    }

    if (approaching && hitSpeed > 120) {
      b.awake = true;
      wakeNearby(b.x, b.y, b.type === 'stone' ? 115 : 175);
    }

    // Surviving heavy block: full momentum transfer + torque + separation
    const invBallM = 1 / ball.mass;
    const totalInvM = invBallM + b.invMass;
    const sep = Math.max(0, pen) / totalInvM;
    ball.x += nx * sep * invBallM;
    ball.y += ny * sep * invBallM;
    b.x -= nx * sep * b.invMass;
    b.y -= ny * sep * b.invMass;

    if (vn < 0) {
      const rx = wx - b.x;
      const ry = wy - b.y;
      const rCrossN = rx * ny - ry * nx;
      const denom = totalInvM + rCrossN * rCrossN * b.invInertia;
      const j = -(1 + 0.36) * vn / denom;
      ball.vx += j * nx * invBallM;
      ball.vy += j * ny * invBallM;
      b.vx -= j * nx * b.invMass;
      b.vy -= j * ny * b.invMass;
      b.av -= (rx * (j * ny) - ry * (j * nx)) * b.invInertia;
      // Spiked ball spins off tangent impact
      const vt = rvx * (-ny) + rvy * nx;
      ball.av = clamp(ball.av + (vt / Math.max(18, ball.r)) * 0.45, -24, 24);
      addShake(Math.min(12, hitSpeed * 0.015), -nx, -ny);
      if (b.type === 'stone') SFX.stone(); else SFX.wood();
      hapticPlay('medium');
    }
  }

  function stepRagdoll(rg, subDt, gravity) {
    if (!rg.awake) {
      rg.wobblePhase += subDt * 4.2;
      if (rg.quakeHop > 0) rg.quakeHop = Math.max(0, rg.quakeHop - subDt * 1.4);
      if (rg.dizzy > 0) rg.dizzy = Math.max(0, rg.dizzy - subDt);
      if (rg.hitFlash > 0) rg.hitFlash = Math.max(0, rg.hitFlash - subDt);
      rg.squash = lerp(rg.squash, 1, Math.min(1, subDt * 10));
      return;
    }

    rg.dizzy = Math.max(0, rg.dizzy - subDt);
    rg.hitFlash = Math.max(0, rg.hitFlash - subDt);
    rg.bonkCooldown = Math.max(0, rg.bonkCooldown - subDt);
    rg.squash = lerp(rg.squash, 1, Math.min(1, subDt * 12));

    const damp = 0.9965;
    const gravStep = gravity * subDt * subDt;

    for (let i = 0; i < rg.nodes.length; i++) {
      const n = rg.nodes[i];
      const vx = clamp((n.x - n.ox) * damp, -36, 36);
      const vy = clamp((n.y - n.oy) * damp, -36, 36);
      n.ox = n.x;
      n.oy = n.y;
      n.x += vx;
      n.y += vy + gravStep;
    }

    // Distance constraints
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < rg.links.length; i++) {
        const l = rg.links[i];
        const a = rg.nodes[l.a];
        const b = rg.nodes[l.b];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const diff = ((d - l.len) / d) * 0.5 * l.stiff;
        a.x += dx * diff;
        a.y += dy * diff;
        b.x -= dx * diff;
        b.y -= dy * diff;
      }
    }

    // Arena walls & floor bounces with hilarious BONK coins!
    const bounce = 0.66;
    let hardBounceSpeed = 0;
    let bounceX = rg.nodes[0].x;
    let bounceY = rg.nodes[0].y;

    for (let i = 0; i < rg.nodes.length; i++) {
      const n = rg.nodes[i];
      const vx = n.x - n.ox;
      const vy = n.y - n.oy;

      if (n.y + n.r > GROUND_Y) {
        n.y = GROUND_Y - n.r;
        n.oy = n.y + vy * bounce;
        n.ox = n.x - vx * 0.86;
        const spd = Math.abs(vy) / subDt;
        if (spd > hardBounceSpeed) { hardBounceSpeed = spd; bounceX = n.x; bounceY = n.y; }
      } else if (n.y - n.r < CEIL_Y) {
        n.y = CEIL_Y + n.r;
        n.oy = n.y + vy * bounce;
        const spd = Math.abs(vy) / subDt;
        if (spd > hardBounceSpeed) { hardBounceSpeed = spd; bounceX = n.x; bounceY = n.y; }
      }

      if (n.x - n.r < WALL_L) {
        n.x = WALL_L + n.r;
        n.ox = n.x + vx * bounce;
        const spd = Math.abs(vx) / subDt;
        if (spd > hardBounceSpeed) { hardBounceSpeed = spd; bounceX = n.x; bounceY = n.y; }
      } else if (n.x + n.r > WALL_R) {
        n.x = WALL_R - n.r;
        n.ox = n.x + vx * bounce;
        const spd = Math.abs(vx) / subDt;
        if (spd > hardBounceSpeed) { hardBounceSpeed = spd; bounceX = n.x; bounceY = n.y; }
      }
    }

    // Check KO by falling off perch
    if (!rg.ko && rg.nodes[1].y - rg.spawnY > 105) {
      koRagdoll(rg, rg.isBoss ? '👑 TOPPLED!' : 'SPLAT!');
    }

    // Pinball wall/floor BONK bonus coins!
    if (hardBounceSpeed > 280 && rg.bonkCooldown <= 0 && rg.bonks < 7) {
      rg.bonks += 1;
      rg.bonkCooldown = 0.24;
      rg.dizzy = Math.max(rg.dizzy, 3.0);
      rg.squash = 1.35;
      rg.hitFlash = 0.16;
      if (!rg.ko) koRagdoll(rg, 'BONK!');
      else {
        spawnCoins(bounceX, bounceY, 6, rg.isBoss ? 55 : 32);
        spawnPopup(bounceX, bounceY - 22, pick(['BONK!', 'BOING!', 'SPLAT!', 'OUCH!', 'YEET!']), '#fef08a', 1.04);
        SFX.bonk(rand(0.85, 1.3));
        hapticPlay('light');
      }
      spawnDebris(bounceX, bounceY, 'fire', 5, 0.55);
    }
  }

  function resolveBallAndBlocksVsRagdolls(ball, subDt) {
    for (const rg of G.ragdolls) {
      // Ball vs Ragdoll torso/head
      if (ball && ball.launched) {
        const chest = rg.nodes[1];
        const head = rg.nodes[0];
        const hitDist = ball.r + chest.r + 12;
        const d1 = Math.hypot(ball.x - chest.x, ball.y - chest.y);
        const d0 = Math.hypot(ball.x - head.x, ball.y - head.y);
        if (d1 < hitDist || d0 < hitDist) {
          const spd = Math.hypot(ball.vx, ball.vy);
          if (spd > 90) {
            const boost = clamp(1.38 + (G.massLv - 1) * 0.08, 1.38, 2.2);
            impulseRagdoll(rg, ball.vx * boost + 180, ball.vy * boost - 340, (ball.vx >= 0 ? 1 : -1) * 460);
            koRagdoll(rg, rg.isBoss ? '👑 MEGA YEET!' : 'YEET!');
            G.hitStop = Math.max(G.hitStop, 0.045);
            addShake(13, ball.vx, ball.vy);
            // Push ball slightly away so it doesn't double-trigger every substep
            ball.vx *= 0.88;
            ball.vy *= 0.88;
            rg.bonkCooldown = 0.22;
          }
        }
      }

      // Fast moving blocks whacking ragdolls (actual OBB proximity so flat floor beams don't false-hit perched bosses)
      const chest = rg.nodes[1];
      for (const b of G.blocks) {
        if (b.broken || !b.awake) continue;
        const spd = Math.hypot(b.vx, b.vy);
        if (spd < 150) continue;
        const dx = chest.x - b.x;
        const dy = chest.y - b.y;
        const rr = b.br + chest.r;
        if (dx * dx + dy * dy >= rr * rr) continue;
        const bc = Math.cos(b.angle);
        const bs = Math.sin(b.angle);
        const lx = dx * bc + dy * bs;
        const ly = -dx * bs + dy * bc;
        const clx = clamp(lx, -b.hw, b.hw);
        const cly = clamp(ly, -b.hh, b.hh);
        const odx = lx - clx;
        const ody = ly - cly;
        if (odx * odx + ody * ody < (chest.r + 4) * (chest.r + 4)) {
          if (!rg.awake || rg.bonkCooldown <= 0) {
            impulseRagdoll(rg, b.vx * 1.15, b.vy * 1.15 - 220, b.av * 45);
            rg.bonkCooldown = 0.28;
            if (!rg.ko && spd > 210) koRagdoll(rg, 'BONK!');
          }
        }
      }
    }
  }

  // ===== SHOT LAUNCH & TOWER CLEAR PROGRESSION =====
  function launchBall(pullX, pullY) {
    if (!G.ball || G.ball.launched || G.towerCleared || G.towerFailed) return;
    const pullDist = Math.hypot(pullX, pullY);
    if (pullDist < MIN_PULL) return;

    const power = clamp(pullDist / MAX_PULL, 0.15, 1);
    const launchSpd = getLaunchSpeed() * power;
    const dirX = -pullX / pullDist;
    const dirY = -pullY / pullDist;

    G.hasEverPulled = true;
    G.ball.x = SLING_X + pullX;
    G.ball.y = SLING_Y + pullY;
    G.ball.vx = dirX * launchSpd;
    G.ball.vy = dirY * launchSpd;
    G.ball.av = (dirX >= 0 ? 1 : -1) * (9 + power * 10);
    G.ball.launched = true;
    G.ball.hitCount = 0;
    G.ball.flightAge = 0;
    G.ball.firstHitAge = 0;
    G.ball.restTime = 0;
    G.ball.trail = [];
    G.ball.blastCharges = 2;

    G.shotsLeft = Math.max(0, G.shotsLeft - 1);
    G.shotCash = 0;
    G.shotCombo = 0;
    G.shotComboTimer = 0;
    G.lastShotSettleTimer = 0;
    G.lastShotWaitTotal = 0;

    // Charge ⚡ QUAKE (+1 per shot, ready at 3/3!)
    if (G.quakeCharge < QUAKE_MAX_CHARGE) {
      G.quakeCharge = Math.min(QUAKE_MAX_CHARGE, G.quakeCharge + 1);
      if (G.quakeCharge === QUAKE_MAX_CHARGE) {
        spawnPopup(VIEW_W - 108, GROUND_Y - 38, '⚡ QUAKE READY!', '#38bdf8', 1.12);
      }
    }

    SFX.launch(power);
    hapticPlay('medium');
    addShake(5 * power, dirX, dirY);
    updateHUD(true);
  }

  function hasActiveChainOrMotion() {
    if (G.quakeTimer > 0) return true;
    for (let i = 0; i < G.blocks.length; i++) {
      const b = G.blocks[i];
      if (b.broken) continue;
      if (b.fuseTimer > 0) return true;
      if (b.awake && Math.hypot(b.vx, b.vy) > 95) return true;
    }
    for (let i = 0; i < G.ragdolls.length; i++) {
      const rg = G.ragdolls[i];
      if (rg.isBoss && rg.awake && !rg.ko) {
        const c = rg.nodes[1];
        if (Math.hypot(c.x - c.ox, c.y - c.oy) > 1.2) return true;
      }
    }
    return false;
  }

  function reloadNextShot() {
    if (G.towerCleared || G.towerFailed) return;
    if (G.shotsLeft <= 0) {
      checkTowerCleared();
      if (!G.towerCleared) {
        triggerTowerFailed();
      }
      return;
    }
    G.ball = createWreckBall();
    updateHUD(true);
  }

  function checkTowerCleared() {
    if (G.towerCleared || G.towerFailed) return;
    const pct = G.towerBrokenBlocks / G.towerTotalBlocks;
    const bosses = G.ragdolls.filter(r => r.isBoss);
    const allBossesKO = bosses.length > 0 && bosses.every(r => r.ko);
    if (allBossesKO || pct >= 0.72) {
      triggerTowerClear(allBossesKO);
    }
  }

  function triggerTowerClear(bossClear) {
    if (G.towerCleared || G.towerFailed) return;
    G.towerCleared = true;
    G.clearTimer = 1.75;

    // Auto-pop remaining vaults / unused shots into BONUS JACKPOT coins!
    const unusedBonus = G.shotsLeft * 120;
    const baseClearBonus = 260 + G.towerIndex * 85 + unusedBonus;
    const finalBonus = Math.round(baseClearBonus * getCoinMult() * getTowerPayoutMult());
    G.clearBonusCash = finalBonus;

    spawnCoins(480, 440, 36, baseClearBonus);
    spawnConfettiBurst(64);
    addFlash(0.32, '#fef08a');
    addShake(14, 0, -1);

    SFX.jackpot();
    hapticPlay('success');

    const oneShot = G.shotsLeft === (G.shotsMax || getShotsForTower(G.towerIndex)) - 1;
    const title = oneShot ? '💥 1-SHOT STRIKE!!'
      : bossClear ? '👑 BOSSES WRECKED!'
      : '💥 TOWER SMASHED!';

    if (ui.clearTitle) ui.clearTitle.textContent = title;
    if (ui.clearBonus) ui.clearBonus.textContent = '+' + fmtMoney(finalBonus) + ' JACKPOT!';
    if (ui.clearBanner) ui.clearBanner.classList.remove('hidden');
    if (ui.nextTowerBtn) ui.nextTowerBtn.classList.remove('hidden');
    if (ui.skipShotBtn) ui.skipShotBtn.classList.add('hidden');

    if (G.towerIndex >= 1 && G.towerIndex % 2 === 1) {
      G.shareToastTimer = 5.5;
      if (ui.shareToast) ui.shareToast.classList.remove('hidden');
    }

    submitLeaderboardScore(false);
    saveStateNow();
    updateHUD(true);
  }

  function hideClearBanner() {
    if (ui.clearBanner) ui.clearBanner.classList.add('hidden');
    if (ui.nextTowerBtn) ui.nextTowerBtn.classList.add('hidden');
    if (ui.skipShotBtn) ui.skipShotBtn.classList.add('hidden');
  }

  // ===== TOWER SURVIVED! FAIL -> UPGRADE -> RETRY OVERLAY =====
  function ensureFailOverlay() {
    if (ui.failOverlay) return;
    if (typeof document === 'undefined') return;

    if (document.head && !document.getElementById('wcs-fail-style')) {
      const style = document.createElement('style');
      style.id = 'wcs-fail-style';
      style.textContent = [
        '.fail-overlay{position:absolute;top:186px;left:50%;transform:translateX(-50%);width:610px;z-index:14;pointer-events:auto;',
        'background:linear-gradient(180deg,#251d47 0%,#131a38 100%);border:4.5px solid #fb7185;border-radius:30px;padding:20px 22px 18px;',
        'box-shadow:0 12px 0 #090e1f,0 0 42px rgba(239,68,68,.55),inset 0 2px 0 rgba(255,255,255,.22);',
        'display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;}',
        '.fail-title{font-size:34px;font-weight:900;color:#fecaca;text-shadow:0 4px 0 #450a0a;letter-spacing:.03em;line-height:1.05;}',
        '.fail-sub{font-size:15px;font-weight:900;color:#93c5fd;letter-spacing:.06em;margin-top:-4px;}',
        '.fail-stats{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:10px;}',
        '.fail-stat{background:rgba(9,14,31,.68);border:2.5px solid #334a80;border-radius:18px;padding:10px 8px;',
        'display:flex;flex-direction:column;align-items:center;gap:2px;}',
        '.fail-stat-cash{border-color:#4ade80;background:rgba(16,42,36,.72);}',
        '.fail-k{font-size:12px;font-weight:900;color:#cbd5e1;letter-spacing:.06em;}',
        '.fail-v{font-size:31px;font-weight:900;color:#fef08a;text-shadow:0 3px 0 #090e1f;line-height:1.05;}',
        '.fail-stat-cash .fail-v{color:#4ade80;}',
        '.fail-note{font-size:11px;font-weight:800;color:#94a3b8;letter-spacing:.04em;}',
        '.fail-stat-cash .fail-note{color:#bbf7d0;}',
        '.fail-tip{width:100%;padding:9px 14px;border-radius:14px;background:rgba(251,191,36,.16);border:2px solid rgba(251,191,36,.65);',
        'font-size:15px;font-weight:900;color:#fef08a;letter-spacing:.02em;text-shadow:0 2px 0 #090e1f;}',
        '.fail-tip.boosted{background:rgba(34,197,94,.22);border-color:#4ade80;color:#bbf7d0;}',
        '.retry-cta{width:100%;padding:16px 20px;border-radius:20px;border:4px solid #fef08a;',
        'background:linear-gradient(180deg,#f97316 0%,#dc2626 100%);color:#fff;font-family:var(--font);font-size:24px;font-weight:900;',
        'letter-spacing:.04em;text-shadow:0 3px 0 #7f1d1d;box-shadow:0 7px 0 #450a0a,0 0 24px rgba(249,115,22,.6);cursor:pointer;}',
        '.retry-cta:active{transform:translateY(4px) scale(.97);box-shadow:0 3px 0 #450a0a;}',
      ].join('');
      document.head.appendChild(style);
    }

    const host = document.getElementById('hud') || document.getElementById('app');
    if (!host) return;

    const card = document.createElement('div');
    card.id = 'fail-overlay';
    card.className = 'fail-overlay hidden';

    const title = document.createElement('div');
    title.id = 'fail-title';
    title.className = 'fail-title';
    title.textContent = '🧱 TOWER SURVIVED!';

    const sub = document.createElement('div');
    sub.id = 'fail-sub';
    sub.className = 'fail-sub';

    const stats = document.createElement('div');
    stats.className = 'fail-stats';

    const stWreck = document.createElement('div');
    stWreck.className = 'fail-stat';
    const wk = document.createElement('span');
    wk.className = 'fail-k';
    wk.textContent = '% WRECKED';
    const wv = document.createElement('strong');
    wv.id = 'fail-wreck-pct';
    wv.className = 'fail-v num';
    wv.textContent = '0%';
    const wn = document.createElement('span');
    wn.className = 'fail-note';
    wn.textContent = 'NEED 72% OR KO BOSS';
    stWreck.appendChild(wk);
    stWreck.appendChild(wv);
    stWreck.appendChild(wn);

    const stCash = document.createElement('div');
    stCash.className = 'fail-stat fail-stat-cash';
    const ck = document.createElement('span');
    ck.className = 'fail-k';
    ck.textContent = 'CASH KEPT';
    const cv = document.createElement('strong');
    cv.id = 'fail-cash-kept';
    cv.className = 'fail-v num';
    cv.textContent = '+$0';
    const cn = document.createElement('span');
    cn.className = 'fail-note';
    cn.textContent = 'YOU KEEP ALL CASH!';
    stCash.appendChild(ck);
    stCash.appendChild(cv);
    stCash.appendChild(cn);

    stats.appendChild(stWreck);
    stats.appendChild(stCash);

    const tip = document.createElement('div');
    tip.id = 'fail-tip';
    tip.className = 'fail-tip';

    const retryBtn = document.createElement('button');
    retryBtn.id = 'retry-tower-btn';
    retryBtn.className = 'retry-cta';
    retryBtn.type = 'button';
    retryBtn.textContent = '🔄 RETRY TOWER';
    retryBtn.addEventListener('click', (e) => {
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      retryTower();
    });

    card.appendChild(title);
    card.appendChild(sub);
    card.appendChild(stats);
    card.appendChild(tip);
    card.appendChild(retryBtn);
    host.appendChild(card);

    ui.failOverlay = card;
    ui.failTitle = title;
    ui.failSub = sub;
    ui.failWreckPct = wv;
    ui.failCashKept = cv;
    ui.failTip = tip;
    ui.retryTowerBtn = retryBtn;
  }

  function refreshFailOverlay() {
    if (!G.towerFailed) return;
    ensureFailOverlay();
    if (!ui.failOverlay) return;

    const meta = getTowerMeta(G.towerIndex);
    const pct = clamp(Math.round((G.towerBrokenBlocks / G.towerTotalBlocks) * 100), 0, 100);
    if (ui.failTitle) ui.failTitle.textContent = '🧱 TOWER SURVIVED!';
    if (ui.failSub) ui.failSub.textContent = 'TOWER ' + meta.num + ' · ' + meta.name;
    if (ui.failWreckPct) ui.failWreckPct.textContent = pct + '%';
    if (ui.failCashKept) ui.failCashKept.textContent = '+' + fmtMoney(G.towerEarnedCash);

    if (ui.failTip) {
      const canMass = G.cash >= getMassCost() && G.massLv < 30;
      const canBlast = G.cash >= getBlastCost() && G.blastLv < 30;
      ui.failTip.classList.toggle('boosted', G.failUpgraded);
      if (G.failUpgraded) {
        ui.failTip.textContent = '🔥 POWERED UP! TAP RETRY TOWER FOR REVENGE!';
      } else if (canMass || canBlast) {
        ui.failTip.textContent = '👇 UPGRADE MASS OR BLAST BELOW TO CRUSH ARMOR!';
      } else {
        ui.failTip.textContent = '🎯 AIM FOR RED TNT & BLUE GLASS — OR UPGRADE MASS / BLAST BELOW!';
      }
    }
  }

  function triggerTowerFailed() {
    if (G.towerCleared || G.towerFailed) return;
    G.towerFailed = true;
    G.failUpgraded = false;
    G.ball = null;
    G.aim.active = false;
    if (G.aim.rumbling) {
      G.aim.rumbling = false;
      hapticStop();
    }

    // Bank any remaining in-flight coins immediately so MASS/BLAST upgrades light up right away
    for (let i = 0; i < G.coins.length; i++) {
      const cn = G.coins[i];
      if (cn.val > 0) {
        G.cash += cn.val;
        G.totalCash += cn.val;
        cn.val = 0;
      }
      cn.magnetDelay = 0;
    }
    G.cash = Math.round(G.cash);
    G.totalCash = Math.round(G.totalCash);
    G.displayCash = G.cash;

    hideClearBanner();
    ensureFailOverlay();
    refreshFailOverlay();
    if (ui.failOverlay) ui.failOverlay.classList.remove('hidden');

    SFX.fail();
    hapticPlay('medium');
    addShake(9, 0, 1);
    saveStateNow();
    updateHUD(true);
  }

  function hideFailOverlay() {
    if (ui.failOverlay) ui.failOverlay.classList.add('hidden');
  }

  function retryTower() {
    SFX.unlock();
    startMotionOnce();
    SFX.upgrade();
    hapticPlay('medium');
    loadTower(G.towerIndex);
  }

  // ===== UPGRADES =====
  function buyMassUpgrade() {
    SFX.unlock();
    startMotionOnce();
    const cost = getMassCost();
    if (G.cash < cost || G.massLv >= 30) {
      hapticPlay('tap');
      return;
    }
    G.cash -= cost;
    G.displayCash = Math.min(G.displayCash, G.cash);
    G.massLv += 1;
    if (G.towerFailed) G.failUpgraded = true;
    if (G.ball && !G.ball.launched) {
      G.ball.r = getBallRadius();
      G.ball.mass = getBallMass();
    }
    spawnPopup(SLING_X + 60, SLING_Y - 70, '💣 MASS LV ' + G.massLv + '!', '#fbbf24', 1.24);
    spawnDebris(SLING_X, SLING_Y, 'vault', 14, 0.85);
    SFX.upgrade();
    hapticPlay('success');
    refreshFailOverlay();
    updateHUD(true);
    saveStateNow();
  }

  function buyBlastUpgrade() {
    SFX.unlock();
    startMotionOnce();
    const cost = getBlastCost();
    if (G.cash < cost || G.blastLv >= 30) {
      hapticPlay('tap');
      return;
    }
    G.cash -= cost;
    G.displayCash = Math.min(G.displayCash, G.cash);
    G.blastLv += 1;
    if (G.towerFailed) G.failUpgraded = true;
    spawnPopup(SLING_X + 60, SLING_Y - 70, '🔥 BLAST LV ' + G.blastLv + '!', '#fb7185', 1.24);
    spawnDebris(SLING_X, SLING_Y, 'fire', 16, 0.9);
    SFX.upgrade();
    hapticPlay('success');
    refreshFailOverlay();
    updateHUD(true);
    saveStateNow();
  }

  function buyMultUpgrade() {
    SFX.unlock();
    startMotionOnce();
    const cost = getMultCost();
    if (G.cash < cost || G.multLv >= 30) {
      hapticPlay('tap');
      return;
    }
    G.cash -= cost;
    G.displayCash = Math.min(G.displayCash, G.cash);
    G.multLv += 1;
    if (G.towerFailed) G.failUpgraded = true;
    spawnPopup(SLING_X + 60, SLING_Y - 70, '💰 CASH x' + getCoinMult().toFixed(1) + '!', '#4ade80', 1.28);
    spawnDebris(SLING_X, SLING_Y, 'vault', 16, 0.9);
    SFX.upgrade();
    hapticPlay('success');
    refreshFailOverlay();
    updateHUD(true);
    saveStateNow();
  }

  // ===== MAIN SIMULATION STEP =====
  function step(dt) {
    G.time += dt;

    // Clouds drift
    for (const cl of G.clouds) {
      cl.x += cl.spd * dt;
      if (cl.x > VIEW_W + 130) cl.x = -130;
    }

    // Screen flash & shake decay
    G.flashAlpha = Math.max(0, G.flashAlpha - dt * 1.9);
    if (G.shakeMag > 0.2) {
      G.shakeX = (Math.random() * 2 - 1) * G.shakeMag + G.shakeBiasX;
      G.shakeY = (Math.random() * 2 - 1) * G.shakeMag + G.shakeBiasY;
      G.shakeMag *= Math.pow(0.0008, dt);
      G.shakeBiasX *= Math.pow(0.002, dt);
      G.shakeBiasY *= Math.pow(0.002, dt);
    } else {
      G.shakeMag = 0;
      G.shakeX = 0;
      G.shakeY = 0;
    }

    // Cash pill spring animation
    if (G.cashPopTimer > 0) {
      G.cashPopTimer -= dt;
      if (G.cashPopTimer <= 0 && ui.cashPill) {
        ui.cashPill.classList.remove('pop');
      }
    }

    // Smooth cash display count-up
    if (Math.abs(G.displayCash - G.cash) > 0.5) {
      G.displayCash = lerp(G.displayCash, G.cash, Math.min(1, dt * 14));
    } else {
      G.displayCash = G.cash;
    }

    // Combo banner decay
    if (G.shotComboTimer > 0) {
      G.shotComboTimer -= dt;
      if (G.shotComboTimer <= 0) {
        G.shotCombo = 0;
        if (ui.comboBanner) ui.comboBanner.classList.add('hidden');
      }
    }

    if (G.coinChimeReset > 0) {
      G.coinChimeReset -= dt;
      if (G.coinChimeReset <= 0) G.coinChimeIdx = 0;
    }

    if (G.shareToastTimer > 0) {
      G.shareToastTimer -= dt;
      if (G.shareToastTimer <= 0 && ui.shareToast) {
        ui.shareToast.classList.add('hidden');
      }
    }

    if (G.quakeHapticTimer > 0) {
      G.quakeHapticTimer -= dt;
      if (G.quakeHapticTimer <= 0) {
        G.quakeHapticTimer = 0;
        hapticStop();
      }
    }

    // Ongoing alternating seismic Quake pulses (rock left-right-left-right!)
    if (G.quakeTimer > 0) {
      G.quakeTimer -= dt;
      G.quakePulse -= dt;
      if (G.quakePulse <= 0) {
        G.quakePulse = 0.14;
        G.quakeDir = -(G.quakeDir || 1);
        const qStr = getCfg().quakeStrength;
        const dir = G.quakeDir;
        addShake(15 * qStr, dir, -0.4);
        for (const b of G.blocks) {
          if (b.broken) continue;
          b.quakeJitter = Math.max(b.quakeJitter || 0, 0.28);
          if (!b.awake) continue;
          const anchoredStone = b.type === 'stone' && (b.y + b.hh >= GROUND_Y - 10) && b.hp > b.maxHp * 0.5;
          if (anchoredStone) continue;
          const heightRatio = clamp((GROUND_Y - b.y) / 380, 0.2, 1.15);
          b.vx = clamp(b.vx + dir * (48 + heightRatio * 72) * qStr, -1400, 1400);
          b.vy = clamp(b.vy - rand(28, 65) * qStr, -1400, 1400);
          b.av = clamp(b.av + dir * 1.4 * qStr, -14, 14);
        }
        for (const rg of G.ragdolls) {
          if (rg.awake || !rg.isBoss) {
            if (Math.random() < 0.55) {
              impulseRagdoll(rg, dir * rand(150, 290), -rand(160, 260), rand(-180, 180), rg.isBoss);
            }
          } else {
            rg.quakeHop = Math.max(rg.quakeHop || 0, 0.78);
            rg.dizzy = Math.max(rg.dizzy, 1.4);
          }
        }
        wakeUnsupported();
      }
    }

    // Periodic cloud save flush
    if (G.saveDirty) {
      G.saveTimer += dt;
      if (G.saveTimer >= 2.2) {
        G.saveTimer = 0;
        saveStateNow();
      }
    }

    // Hit-stop freezes rigid physics briefly for crunchy arcade impact feel!
    if (G.hitStop > 0) {
      G.hitStop = Math.max(0, G.hitStop - dt);
      stepVisualEntities(dt * 0.4);
      updateHUD(false);
      return;
    }

    // Check staggered TNT fuses
    for (const b of G.blocks) {
      if (b.broken) continue;
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
      if (b.ballHitCooldown > 0) b.ballHitCooldown = Math.max(0, b.ballHitCooldown - dt);
      if (b.quakeJitter > 0) b.quakeJitter = Math.max(0, b.quakeJitter - dt);
      if (b.fuseTimer > 0) {
        b.fuseTimer -= dt;
        if (b.fuseTimer <= 0) {
          breakBlock(b, true);
        }
      }
    }

    // ===== SUBSTEPPED RIGID-BODY + RAGDOLL PHYSICS =====
    const gravity = BASE_GRAVITY * getCfg().gravityScale;
    const subDt = dt / SUBSTEPS;

    for (let s = 0; s < SUBSTEPS; s++) {
      // 1. Integrate Wrecking Ball
      const ball = G.ball;
      if (ball && ball.launched) {
        ball.vy += gravity * subDt;
        ball.x += ball.vx * subDt;
        ball.y += ball.vy * subDt;
        ball.angle += ball.av * subDt;

        // Arena bounds for Wrecking Ball
        if (ball.y + ball.r > GROUND_Y) {
          ball.y = GROUND_Y - ball.r;
          if (ball.vy > 180) {
            SFX.stone();
            hapticPlay('light');
            spawnDebris(ball.x, GROUND_Y - 4, 'stone', 4, 0.45);
          }
          ball.vy = -ball.vy * 0.48;
          ball.vx *= 0.86;
          ball.av = ball.vx / Math.max(20, ball.r);
        } else if (ball.y - ball.r < CEIL_Y) {
          ball.y = CEIL_Y + ball.r;
          ball.vy = Math.abs(ball.vy) * 0.55;
        }

        if (ball.x - ball.r < WALL_L) {
          ball.x = WALL_L + ball.r;
          ball.vx = Math.abs(ball.vx) * 0.65;
          hapticPlay('light');
        } else if (ball.x + ball.r > WALL_R) {
          ball.x = WALL_R - ball.r;
          ball.vx = -Math.abs(ball.vx) * 0.65;
          hapticPlay('light');
        }

        // Ball vs Blocks
        for (let i = 0; i < G.blocks.length; i++) {
          resolveBallVsBlock(ball, G.blocks[i]);
        }
      }

      // 2. Integrate Blocks
      for (let i = 0; i < G.blocks.length; i++) {
        const b = G.blocks[i];
        if (b.broken || !b.awake) continue;
        b.vy += gravity * subDt;
        b.vx = clamp(b.vx * 0.9985, -1850, 1850);
        b.vy = clamp(b.vy * 0.9985, -1850, 1850);
        b.av = clamp(b.av * 0.993, -18, 18);
        b.x += b.vx * subDt;
        b.y += b.vy * subDt;
        b.angle += b.av * subDt;

        // Safety NaN guard
        if (!Number.isFinite(b.x) || !Number.isFinite(b.y) || !Number.isFinite(b.angle)) {
          b.broken = true;
          continue;
        }
        resolveBlockBounds(b);
      }

      // 3. Block vs Block collisions
      for (let i = 0; i < G.blocks.length; i++) {
        const a = G.blocks[i];
        if (a.broken) continue;
        for (let j = i + 1; j < G.blocks.length; j++) {
          resolveBlockPair(a, G.blocks[j]);
        }
      }

      // 4. Ragdolls
      for (let i = 0; i < G.ragdolls.length; i++) {
        stepRagdoll(G.ragdolls[i], subDt, gravity);
      }
      resolveBallAndBlocksVsRagdolls(G.ball, subDt);
    }

    // Track ball trail & shot reset timing
    if (G.ball && G.ball.launched) {
      G.ball.flightAge += dt;
      if (G.ball.hitCount > 0) G.ball.firstHitAge += dt;

      G.ball.trail.push({ x: G.ball.x, y: G.ball.y, r: G.ball.r * 0.72, age: 0 });
      if (G.ball.trail.length > 16) G.ball.trail.shift();

      const spd = Math.hypot(G.ball.vx, G.ball.vy);
      if (spd < 65 && G.ball.y + G.ball.r >= GROUND_Y - 10) {
        G.ball.restTime += dt;
      } else {
        G.ball.restTime = 0;
      }

      if (ui.skipShotBtn && !G.towerCleared && !G.towerFailed) {
        ui.skipShotBtn.textContent = G.shotsLeft > 0 ? 'NEXT SHOT ⏩' : 'FINISH SHOT ⏩';
        ui.skipShotBtn.classList.toggle('hidden', G.ball.flightAge < 1.15);
      }

      const done = G.ball.restTime > 0.65 || G.ball.firstHitAge > 3.5 || G.ball.flightAge > 5.0;
      if (done && !G.towerCleared && !G.towerFailed) {
        if (G.shotsLeft > 0) {
          reloadNextShot();
        } else {
          G.lastShotWaitTotal += dt;
          if (!hasActiveChainOrMotion()) {
            G.lastShotSettleTimer += dt;
          } else {
            G.lastShotSettleTimer = 0;
          }
          if (G.lastShotSettleTimer >= 0.45 || G.lastShotWaitTotal >= 2.8) {
            reloadNextShot();
          }
        }
      }
    } else if (ui.skipShotBtn) {
      ui.skipShotBtn.classList.add('hidden');
    }

    // Remove broken blocks cleanly once processed
    if (G.blocks.length > 0) {
      let hasBroken = false;
      for (let i = 0; i < G.blocks.length; i++) {
        if (G.blocks[i].broken) { hasBroken = true; break; }
      }
      if (hasBroken) {
        G.blocks = G.blocks.filter(b => !b.broken);
      }
    }

    stepVisualEntities(dt);
    checkTowerCleared();

    // Auto-advance to next tower on clear!
    if (G.towerCleared) {
      G.clearTimer -= dt;
      if (G.clearTimer <= 0) {
        loadTower(G.towerIndex + 1);
      }
    }

    updateHUD(false);
  }

  function stepVisualEntities(dt) {
    // Ball trail fade
    if (G.ball && G.ball.trail.length) {
      for (let i = G.ball.trail.length - 1; i >= 0; i--) {
        G.ball.trail[i].age += dt;
        if (G.ball.trail[i].age > 0.34) G.ball.trail.splice(i, 1);
      }
    }

    // Physical Gold Coins -> bounce then magnetize into Cash Pill!
    for (let i = G.coins.length - 1; i >= 0; i--) {
      const c = G.coins[i];
      c.age += dt;
      c.spinPhase += dt * 15;
      if (c.age < c.magnetDelay) {
        c.vy += 1080 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        if (c.y + c.r > GROUND_Y) {
          c.y = GROUND_Y - c.r;
          c.vy = -Math.abs(c.vy) * 0.58;
          c.vx *= 0.82;
        }
        if (c.x < WALL_L + c.r) { c.x = WALL_L + c.r; c.vx = Math.abs(c.vx) * 0.6; }
        if (c.x > WALL_R - c.r) { c.x = WALL_R - c.r; c.vx = -Math.abs(c.vx) * 0.6; }
      } else {
        const dx = COIN_TARGET_X - c.x;
        const dy = COIN_TARGET_Y - c.y;
        const d = Math.hypot(dx, dy);
        if (d < 34 || c.age > 2.4) {
          G.cash += c.val;
          G.totalCash += c.val;
          G.cashPopTimer = 0.1;
          if (ui.cashPill) ui.cashPill.classList.add('pop');
          SFX.coin(G.coinChimeIdx++);
          G.coinChimeReset = 0.55;
          G.coins.splice(i, 1);
          markDirty();
          continue;
        }
        const pullSpd = 1280 + (c.age - c.magnetDelay) * 1650;
        c.x += (dx / d) * pullSpd * dt;
        c.y += (dy / d) * pullSpd * dt;
      }
    }

    // Debris & Fireball particles
    for (let i = G.particles.length - 1; i >= 0; i--) {
      const p = G.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        G.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.av * dt;
      if (p.shape !== 'circle' && p.y > GROUND_Y) {
        p.y = GROUND_Y;
        p.vy = -Math.abs(p.vy) * 0.35;
        p.vx *= 0.72;
      }
    }

    // Shockwave rings
    for (let i = G.shockwaves.length - 1; i >= 0; i--) {
      const sw = G.shockwaves[i];
      sw.age += dt;
      if (sw.age >= sw.life) {
        G.shockwaves.splice(i, 1);
        continue;
      }
      const t = sw.age / sw.life;
      sw.r = lerp(16, sw.maxR, 1 - Math.pow(1 - t, 3));
    }

    // Comic popups
    for (let i = G.popups.length - 1; i >= 0; i--) {
      const pp = G.popups[i];
      pp.age += dt;
      if (pp.age >= pp.life) {
        G.popups.splice(i, 1);
        continue;
      }
      pp.y += pp.vy * dt;
      pp.vy *= Math.pow(0.18, dt);
    }

    // Confetti
    for (let i = G.confetti.length - 1; i >= 0; i--) {
      const cf = G.confetti[i];
      cf.age += dt;
      if (cf.age >= cf.life) {
        G.confetti.splice(i, 1);
        continue;
      }
      cf.vy += 520 * dt;
      cf.x += cf.vx * dt + Math.sin(G.time * 9 + i) * 28 * dt;
      cf.y += cf.vy * dt;
      cf.angle += cf.av * dt;
    }
  }

  // ===== RENDERING (BRIGHT VIBRANT 60FPS CARTOON DEMOLITION ARENA) =====
  function initClouds() {
    G.clouds = [
      { x: 110, y: 175, s: 1.05, spd: 11 },
      { x: 430, y: 128, s: 0.85, spd: 8 },
      { x: 640, y: 225, s: 1.15, spd: 14 },
      { x: 260, y: 295, s: 0.72, spd: 9.5 },
    ];
  }

  function drawSkyAndYard(c, meta) {
    const b = meta.biome;
    const grad = c.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, b.skyTop);
    grad.addColorStop(0.56, b.skyMid);
    grad.addColorStop(1, b.skyBot);
    c.fillStyle = grad;
    c.fillRect(0, 0, VIEW_W, GROUND_Y + 20);

    // Subtle sunlit radial glow behind tower
    const sun = c.createRadialGradient(500, 360, 20, 500, 360, 390);
    sun.addColorStop(0, 'rgba(255, 251, 205, 0.42)');
    sun.addColorStop(1, 'rgba(255, 251, 205, 0)');
    c.fillStyle = sun;
    c.fillRect(0, 0, VIEW_W, GROUND_Y);

    // Fluffy cartoon clouds
    for (const cl of G.clouds) {
      c.save();
      c.translate(cl.x, cl.y);
      c.scale(cl.s, cl.s);
      c.fillStyle = 'rgba(255, 255, 255, 0.86)';
      c.beginPath();
      c.arc(0, 0, 30, 0, Math.PI * 2);
      c.arc(30, -8, 36, 0, Math.PI * 2);
      c.arc(66, 0, 28, 0, Math.PI * 2);
      c.arc(32, 12, 32, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // Distant skyline & demolition crane silhouettes
    c.fillStyle = 'rgba(15, 23, 42, 0.14)';
    const buildings = [
      [30, 740, 62, 275], [105, 790, 54, 225], [220, 760, 72, 255],
      [310, 700, 58, 315], [608, 725, 78, 290], [666, 785, 54, 230],
    ];
    for (const [bx, by, bw, bh] of buildings) {
      c.fillRect(bx, by, bw, bh);
    }

    // Background crane boom (iconic demolition yard silhouette)
    c.strokeStyle = 'rgba(30, 41, 59, 0.18)';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(648, GROUND_Y);
    c.lineTo(648, 430);
    c.lineTo(500, 430);
    c.moveTo(648, 430);
    c.lineTo(695, 455);
    c.stroke();

    // Rolling cartoon hills
    c.fillStyle = b.hillFar;
    c.beginPath();
    c.moveTo(0, GROUND_Y);
    c.quadraticCurveTo(180, GROUND_Y - 125, 380, GROUND_Y - 58);
    c.quadraticCurveTo(560, GROUND_Y - 135, VIEW_W, GROUND_Y - 46);
    c.lineTo(VIEW_W, GROUND_Y);
    c.closePath();
    c.fill();

    c.fillStyle = b.hillNear;
    c.beginPath();
    c.moveTo(0, GROUND_Y);
    c.quadraticCurveTo(210, GROUND_Y - 62, 460, GROUND_Y - 34);
    c.quadraticCurveTo(610, GROUND_Y - 72, VIEW_W, GROUND_Y - 22);
    c.lineTo(VIEW_W, GROUND_Y);
    c.closePath();
    c.fill();

    // Concrete Demolition Slab + Hazard Stripes + Dark Steel Apron for bottom dock
    c.fillStyle = '#475569';
    c.fillRect(0, GROUND_Y, VIEW_W, 38);
    c.fillStyle = '#64748b';
    c.fillRect(0, GROUND_Y, VIEW_W, 10);

    // Bold black/yellow hazard strip right beneath top concrete edge
    c.save();
    c.beginPath();
    c.rect(0, GROUND_Y + 12, VIEW_W, 16);
    c.clip();
    c.fillStyle = '#facc15';
    c.fillRect(0, GROUND_Y + 12, VIEW_W, 16);
    c.fillStyle = '#1e293b';
    for (let sx = -24; sx < VIEW_W + 40; sx += 34) {
      c.beginPath();
      c.moveTo(sx, GROUND_Y + 28);
      c.lineTo(sx + 14, GROUND_Y + 12);
      c.lineTo(sx + 28, GROUND_Y + 12);
      c.lineTo(sx + 14, GROUND_Y + 28);
      c.closePath();
      c.fill();
    }
    c.restore();

    // Concrete outline
    c.fillStyle = '#0f172a';
    c.fillRect(0, GROUND_Y - 2, VIEW_W, 4);
    c.fillRect(0, GROUND_Y + 28, VIEW_W, 4);

    // Bottom dark metal dock backing
    const dockGrad = c.createLinearGradient(0, GROUND_Y + 32, 0, VIEW_H);
    dockGrad.addColorStop(0, '#16213e');
    dockGrad.addColorStop(1, '#0b1121');
    c.fillStyle = dockGrad;
    c.fillRect(0, GROUND_Y + 32, VIEW_W, VIEW_H - (GROUND_Y + 32));

    // Steel bouncy side bumper strips
    c.fillStyle = 'rgba(15, 23, 42, 0.35)';
    c.fillRect(0, 0, WALL_L, GROUND_Y);
    c.fillRect(WALL_R, 0, VIEW_W - WALL_R, GROUND_Y);
  }

  function drawSlingshotBack(c) {
    // Pedestal base on concrete slab
    c.save();
    c.lineWidth = 4;
    c.strokeStyle = '#111827';

    // Heavy armored base
    const baseGrad = c.createLinearGradient(SLING_X - 42, GROUND_Y - 56, SLING_X + 42, GROUND_Y);
    baseGrad.addColorStop(0, '#fbbf24');
    baseGrad.addColorStop(1, '#b45309');
    c.fillStyle = baseGrad;
    c.beginPath();
    c.moveTo(SLING_X - 46, GROUND_Y);
    c.lineTo(SLING_X - 30, GROUND_Y - 52);
    c.lineTo(SLING_X + 30, GROUND_Y - 52);
    c.lineTo(SLING_X + 46, GROUND_Y);
    c.closePath();
    c.fill();
    c.stroke();

    // Steel fork stem
    c.fillStyle = '#334155';
    c.fillRect(SLING_X - 14, SLING_Y + 34, 28, GROUND_Y - 52 - (SLING_Y + 34));
    c.strokeRect(SLING_X - 14, SLING_Y + 34, 28, GROUND_Y - 52 - (SLING_Y + 34));

    // Back prong of Y-slingshot
    c.strokeStyle = '#111827';
    c.lineWidth = 18;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(SLING_X + 2, SLING_Y + 38);
    c.lineTo(SLING_X + 22, SLING_Y - 12);
    c.stroke();
    c.strokeStyle = '#d97706';
    c.lineWidth = 11;
    c.stroke();

    // Back elastic band when pulling
    if (G.ball && !G.ball.launched) {
      const bx = SLING_X + (G.aim.active ? G.aim.pullX : 0);
      const by = SLING_Y + (G.aim.active ? G.aim.pullY : 0);
      c.strokeStyle = '#991b1b';
      c.lineWidth = 10;
      c.beginPath();
      c.moveTo(SLING_X + 22, SLING_Y - 12);
      c.lineTo(bx, by);
      c.stroke();
      c.strokeStyle = '#f87171';
      c.lineWidth = 5;
      c.stroke();
    }
    c.restore();
  }

  function drawSlingshotFront(c) {
    c.save();
    c.lineCap = 'round';
    // Front elastic band
    if (G.ball && !G.ball.launched) {
      const bx = SLING_X + (G.aim.active ? G.aim.pullX : 0);
      const by = SLING_Y + (G.aim.active ? G.aim.pullY : 0);
      c.strokeStyle = '#7f1d1d';
      c.lineWidth = 12;
      c.beginPath();
      c.moveTo(SLING_X - 20, SLING_Y - 10);
      c.lineTo(bx, by);
      c.stroke();
      c.strokeStyle = '#ef4444';
      c.lineWidth = 6;
      c.stroke();
    }

    // Front prong of Y-slingshot
    c.strokeStyle = '#111827';
    c.lineWidth = 20;
    c.beginPath();
    c.moveTo(SLING_X - 2, SLING_Y + 40);
    c.lineTo(SLING_X - 20, SLING_Y - 10);
    c.stroke();
    c.strokeStyle = '#fbbf24';
    c.lineWidth = 12;
    c.stroke();

    // Rim bolt highlight
    c.fillStyle = '#fef08a';
    c.beginPath();
    c.arc(SLING_X - 20, SLING_Y - 10, 5, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function drawTrajectoryArc(c, pullX, pullY, isDemo) {
    const pullDist = Math.hypot(pullX, pullY);
    if (pullDist < MIN_PULL) return;

    const power = clamp(pullDist / MAX_PULL, 0.15, 1);
    const spd = getLaunchSpeed() * power;
    const vx = (-pullX / pullDist) * spd;
    const vy = (-pullY / pullDist) * spd;
    const sx = SLING_X + pullX;
    const sy = SLING_Y + pullY;
    const grav = BASE_GRAVITY * getCfg().gravityScale;

    c.save();
    const dotCount = isDemo ? 16 : 24;
    const animOffset = (G.time * 2.4) % 1;

    for (let i = 1; i <= dotCount; i++) {
      const t = (i + animOffset * 0.65) * 0.036;
      const px = sx + vx * t;
      const py = sy + vy * t + 0.5 * grav * t * t;
      if (px > WALL_R || py > GROUND_Y) break;
      const alpha = (1 - i / (dotCount + 2)) * (isDemo ? 0.72 : 0.96);
      const r = lerp(isDemo ? 7.5 : 9.5, 3.2, i / dotCount);

      c.fillStyle = 'rgba(15, 23, 42, ' + (alpha * 0.7) + ')';
      c.beginPath();
      c.arc(px, py, r + 2.5, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = isDemo
        ? 'rgba(254, 240, 138, ' + alpha + ')'
        : (power > 0.82 ? 'rgba(254, 240, 138, ' + alpha + ')' : 'rgba(255, 255, 255, ' + alpha + ')');
      c.beginPath();
      c.arc(px, py, r, 0, Math.PI * 2);
      c.fill();
    }

    // Power meter tag near ball when actively aiming
    if (!isDemo) {
      const pct = Math.round(power * 100);
      c.font = '900 22px Fredoka, Nunito, sans-serif';
      c.textAlign = 'center';
      const label = pct >= 96 ? '🔥 MAX POWER!' : pct + '% POWER';
      c.lineWidth = 6;
      c.strokeStyle = '#0f172a';
      c.strokeText(label, sx, sy + 56);
      c.fillStyle = pct >= 96 ? '#fef08a' : '#ffffff';
      c.fillText(label, sx, sy + 56);
    }
    c.restore();
  }

  function drawPullCue(c) {
    if (G.hasEverPulled || G.aim.active || !G.ball || G.ball.launched) return;
    // Live animated dotted demo trajectory + "PULL & SMASH!" cue — vanishes on first touch!
    const osc = Math.sin(G.time * 3.4);
    const demoPullX = -78 - osc * 16;
    const demoPullY = 48 + osc * 9;
    drawTrajectoryArc(c, demoPullX, demoPullY, true);

    const pulse = 1 + Math.sin(G.time * 6) * 0.06;
    const cx = SLING_X + 76;
    const cy = SLING_Y - 92;

    c.save();
    c.translate(cx, cy);
    c.scale(pulse, pulse);

    // Pill backing
    c.fillStyle = 'rgba(15, 23, 42, 0.85)';
    c.strokeStyle = '#fef08a';
    c.lineWidth = 3.5;
    roundRect(c, -118, -26, 236, 52, 26);
    c.fill();
    c.stroke();

    c.font = '900 24px Fredoka, Nunito, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fef08a';
    c.fillText('👈 PULL & SMASH!', 0, 2);
    c.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function drawBlock(c, b) {
    const mat = MATERIALS[b.type] || MATERIALS.wood;
    const hw = b.hw;
    const hh = b.hh;

    c.save();
    const jMag = b.quakeJitter > 0 ? Math.min(1, b.quakeJitter * 1.4) : 0;
    const jx = jMag ? Math.sin(G.time * 58 + b.id * 1.7) * 5.5 * jMag : 0;
    const jy = jMag ? Math.cos(G.time * 47 + b.id * 2.3) * 2.5 * jMag : 0;
    const ja = jMag ? Math.sin(G.time * 41 + b.id) * 0.045 * jMag : 0;
    c.translate(b.x + jx, b.y + jy);
    c.rotate(b.angle + ja);

    // Drop shadow slight depth
    c.fillStyle = 'rgba(15, 23, 42, 0.22)';
    roundRect(c, -hw + 3, -hh + 4, b.w, b.h, 5);
    c.fill();

    if (b.type === 'wood') {
      const grad = c.createLinearGradient(-hw, -hh, hw, hh);
      grad.addColorStop(0, mat.hi);
      grad.addColorStop(0.55, mat.color);
      grad.addColorStop(1, mat.dark);
      c.fillStyle = grad;
      roundRect(c, -hw, -hh, b.w, b.h, 5);
      c.fill();

      // Wood grain lines
      c.strokeStyle = 'rgba(124, 67, 20, 0.35)';
      c.lineWidth = 2;
      if (b.w >= b.h) {
        c.beginPath();
        c.moveTo(-hw + 6, -hh * 0.3); c.lineTo(hw - 6, -hh * 0.3);
        c.moveTo(-hw + 8, hh * 0.32); c.lineTo(hw - 8, hh * 0.32);
        c.stroke();
      } else {
        c.beginPath();
        c.moveTo(-hw * 0.3, -hh + 6); c.lineTo(-hw * 0.3, hh - 6);
        c.moveTo(hw * 0.32, -hh + 8); c.lineTo(hw * 0.32, hh - 8);
        c.stroke();
      }

      // Corner bolts
      c.fillStyle = '#451a03';
      c.beginPath();
      c.arc(-hw + 5, -hh + 5, 2.2, 0, Math.PI * 2);
      c.arc(hw - 5, hh - 5, 2.2, 0, Math.PI * 2);
      c.fill();
    } else if (b.type === 'glass') {
      const grad = c.createLinearGradient(-hw, -hh, hw, hh);
      grad.addColorStop(0, 'rgba(224, 242, 254, 0.88)');
      grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.65)');
      grad.addColorStop(1, 'rgba(2, 132, 199, 0.78)');
      c.fillStyle = grad;
      roundRect(c, -hw, -hh, b.w, b.h, 4);
      c.fill();

      // Sparkling glass sheen
      c.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-hw + 4, -hh + 10);
      c.lineTo(hw - 4, -hh + 26);
      c.stroke();
    } else if (b.type === 'stone') {
      const grad = c.createLinearGradient(0, -hh, 0, hh);
      grad.addColorStop(0, b.reinforced ? '#94a3b8' : mat.hi);
      grad.addColorStop(0.6, b.reinforced ? '#475569' : mat.color);
      grad.addColorStop(1, b.reinforced ? '#1e293b' : mat.dark);
      c.fillStyle = grad;
      roundRect(c, -hw, -hh, b.w, b.h, 4);
      c.fill();

      // Reinforced bevel inner frame
      c.strokeStyle = b.reinforced ? 'rgba(226,232,240,0.45)' : 'rgba(255,255,255,0.28)';
      c.lineWidth = 2;
      c.strokeRect(-hw + 4, -hh + 4, b.w - 8, b.h - 8);

      if (b.reinforced) {
        c.fillStyle = '#cbd5e1';
        const rx = Math.max(4, hw - 7);
        const ry = Math.max(4, hh - 7);
        c.beginPath();
        c.arc(-rx, -ry, 2.5, 0, Math.PI * 2);
        c.arc(rx, -ry, 2.5, 0, Math.PI * 2);
        c.arc(-rx, ry, 2.5, 0, Math.PI * 2);
        c.arc(rx, ry, 2.5, 0, Math.PI * 2);
        c.fill();
      }
    } else if (b.type === 'tnt') {
      const pulse = b.fuseTimer > 0
        ? 0.5 + 0.5 * Math.sin(G.time * 55)
        : 0.5 + 0.5 * Math.sin(G.time * 7 + b.id);
      const grad = c.createLinearGradient(-hw, 0, hw, 0);
      grad.addColorStop(0, '#b91c1c');
      grad.addColorStop(0.45, b.fuseTimer > 0 ? '#ffffff' : '#ef4444');
      grad.addColorStop(1, '#7f1d1d');
      c.fillStyle = grad;
      roundRect(c, -hw, -hh, b.w, b.h, 8);
      c.fill();

      // Barrel metal bands
      c.fillStyle = '#1e293b';
      c.fillRect(-hw + 1, -hh + 7, b.w - 2, 6);
      c.fillRect(-hw + 1, hh - 13, b.w - 2, 6);

      // Center yellow hazard label
      c.fillStyle = '#fef08a';
      c.fillRect(-hw + 4, -10, b.w - 8, 20);
      c.font = '900 15px Fredoka, Nunito, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#991b1b';
      c.fillText('TNT', 0, 1);

      // Glowing sizzling fuse spark at top!
      c.strokeStyle = '#fde047';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(0, -hh);
      c.quadraticCurveTo(6, -hh - 9, 11, -hh - 13);
      c.stroke();
      c.fillStyle = pulse > 0.5 ? '#ffffff' : '#fb923c';
      c.beginPath();
      c.arc(11, -hh - 13, 4 + pulse * 3, 0, Math.PI * 2);
      c.fill();
    } else if (b.type === 'vault') {
      const grad = c.createLinearGradient(-hw, -hh, hw, hh);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.5, '#fbbf24');
      grad.addColorStop(1, '#b45309');
      c.fillStyle = grad;
      roundRect(c, -hw, -hh, b.w, b.h, 8);
      c.fill();

      // Gold vault cross straps + lock clasp
      c.strokeStyle = '#78350f';
      c.lineWidth = 4;
      c.strokeRect(-hw + 5, -hh + 5, b.w - 10, b.h - 10);
      c.fillStyle = '#fef9c3';
      c.beginPath();
      c.arc(0, 0, 11, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.font = '900 15px Fredoka, Nunito, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#92400e';
      c.fillText('$', 0, 1);
    }

    // Damage cracks
    if (b.hp < b.maxHp * 0.68) {
      c.strokeStyle = b.type === 'glass' ? '#ffffff' : '#111827';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-hw * 0.45, -hh * 0.4);
      c.lineTo(0, 2);
      c.lineTo(hw * 0.48, -hh * 0.15);
      c.moveTo(0, 2);
      c.lineTo(-hw * 0.18, hh * 0.55);
      c.stroke();
    }

    // Crisp cartoon dark outline
    c.strokeStyle = b.hitFlash > 0 ? '#ffffff' : '#111827';
    c.lineWidth = 3.2;
    roundRect(c, -hw, -hh, b.w, b.h, b.type === 'tnt' || b.type === 'vault' ? 8 : 5);
    c.stroke();

    c.restore();
  }

  function drawRagdoll(c, rg) {
    const n = rg.nodes;
    const head = n[0], chest = n[1], hip = n[2];
    const lHand = n[3], rHand = n[4], lFoot = n[5], rFoot = n[6];

    // Idle goofy wobble when perched (+ panic bounce during seismic Quake!)
    const hopY = (!rg.awake && rg.quakeHop > 0) ? -Math.abs(Math.sin(G.time * 20)) * 26 * rg.quakeHop : 0;
    const idleLean = rg.awake ? 0 : Math.sin(rg.wobblePhase) * (rg.quakeHop > 0 ? 0.34 : 0.14);
    const bossSprite = rg.isBoss ? getSprite('ragdoll_boss') : null;

    if (rg.isBoss && bossSprite) {
      // Draw crisp CDN ragdoll_boss sprite driven by ragdoll spine angle + dynamic impact squash/stretch!
      const cx = (head.x + hip.x) * 0.5;
      const cy = (head.y + hip.y) * 0.5 + 8 * rg.scale + hopY;
      const spineAngle = rg.awake
        ? Math.atan2(chest.y - head.y, chest.x - head.x) - Math.PI * 0.5
        : idleLean;
      const targetH = 104 * rg.scale;
      const aspect = bossSprite.naturalWidth / bossSprite.naturalHeight;
      const dw = targetH * aspect;
      const dh = targetH;

      c.save();
      c.translate(cx, cy);
      c.rotate(spineAngle);
      c.scale(rg.squash, 1 / Math.max(0.75, rg.squash));
      if (rg.hitFlash > 0) {
        c.shadowColor = '#fef08a';
        c.shadowBlur = 18;
      }
      c.drawImage(bossSprite, -dw * 0.5, -dh * 0.54, dw, dh);
      c.restore();
    } else {
      // Multi-limb articulated cartoon crash-dummy (for Minions & crisp Boss fallback!)
      c.save();
      if (!rg.awake) {
        c.translate(hip.x, hip.y + 24 * rg.scale + hopY);
        c.rotate(idleLean);
        c.translate(-hip.x, -(hip.y + 24 * rg.scale));
      }

      const drawLimb = (ax, ay, bx, by, width) => {
        c.lineCap = 'round';
        c.strokeStyle = '#111827';
        c.lineWidth = width + 6;
        c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
        c.strokeStyle = rg.hitFlash > 0 ? '#ffffff' : rg.palette;
        c.lineWidth = width;
        c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      };

      // Flailing arms & legs
      drawLimb(chest.x, chest.y, lHand.x, lHand.y, 10 * rg.scale);
      drawLimb(chest.x, chest.y, rHand.x, rHand.y, 10 * rg.scale);
      drawLimb(hip.x, hip.y, lFoot.x, lFoot.y, 11 * rg.scale);
      drawLimb(hip.x, hip.y, rFoot.x, rFoot.y, 11 * rg.scale);

      // Torso capsule
      drawLimb(chest.x, chest.y, hip.x, hip.y, 24 * rg.scale);

      // Crash-test yellow/black chest emblem
      c.save();
      c.translate((chest.x + hip.x) * 0.5, (chest.y + hip.y) * 0.5);
      const er = 8 * rg.scale;
      c.fillStyle = '#facc15';
      c.strokeStyle = '#111827';
      c.lineWidth = 2.5;
      c.beginPath(); c.arc(0, 0, er, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#111827';
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, er, 0, Math.PI * 0.5); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, er, Math.PI, Math.PI * 1.5); c.closePath(); c.fill();
      c.restore();

      // Big goofy head
      const hr = head.r;
      c.save();
      c.translate(head.x, head.y);
      const headAng = Math.atan2(chest.y - head.y, chest.x - head.x) - Math.PI * 0.5;
      c.rotate(rg.awake ? headAng : 0);

      c.fillStyle = rg.hitFlash > 0 ? '#ffffff' : rg.palette;
      c.strokeStyle = '#111827';
      c.lineWidth = 3.5;
      c.beginPath(); c.arc(0, 0, hr, 0, Math.PI * 2); c.fill(); c.stroke();

      // Googly eyes
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(-hr * 0.34, -hr * 0.14, hr * 0.36, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.arc(hr * 0.32, -hr * 0.18, hr * 0.31, 0, Math.PI * 2); c.fill(); c.stroke();

      // Pupils (spin wildly when KO'd!)
      const pAng = rg.dizzy > 0 ? G.time * 12 : Math.sin(G.time * 2) * 0.5;
      c.fillStyle = '#111827';
      c.beginPath(); c.arc(-hr * 0.34 + Math.cos(pAng) * 2.5, -hr * 0.14 + Math.sin(pAng) * 2.5, 3.2, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(hr * 0.32 - Math.cos(pAng) * 2.5, -hr * 0.18 + Math.sin(pAng) * 2.5, 2.8, 0, Math.PI * 2); c.fill();

      // Open goofy mouth + sticking-out pink tongue
      c.fillStyle = '#450a0a';
      c.beginPath(); c.arc(0, hr * 0.32, hr * 0.34, 0, Math.PI); c.fill();
      c.fillStyle = '#fb7185';
      c.beginPath(); c.ellipse(hr * 0.14, hr * 0.56, hr * 0.18, hr * 0.24, 0.3, 0, Math.PI * 2); c.fill();

      // Boss crown fallback
      if (rg.isBoss) {
        c.fillStyle = '#fbbf24';
        c.strokeStyle = '#111827';
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(-12, -hr + 2);
        c.lineTo(-14, -hr - 14);
        c.lineTo(-4, -hr - 7);
        c.lineTo(0, -hr - 17);
        c.lineTo(5, -hr - 7);
        c.lineTo(14, -hr - 14);
        c.lineTo(12, -hr + 2);
        c.closePath();
        c.fill();
        c.stroke();
      }
      c.restore();
      c.restore();
    }

    // Orbiting comic dizzy stars around head when KO'd / bonked!
    if (rg.dizzy > 0) {
      c.save();
      c.translate(head.x, head.y - head.r - 12);
      for (let i = 0; i < 3; i++) {
        const a = G.time * 7.5 + (i * Math.PI * 2) / 3;
        const sx = Math.cos(a) * 24;
        const sy = Math.sin(a) * 8;
        drawStar(c, sx, sy, 7, 3.2, '#fef08a', '#111827');
      }
      c.restore();
    }
  }

  function drawStar(c, x, y, rOut, rIn, fill, stroke) {
    c.save();
    c.translate(x, y);
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? rOut : rIn;
      const a = (i * Math.PI) / 5 - Math.PI * 0.5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 2;
      c.stroke();
    }
    c.restore();
  }

  function drawWreckBall(c, ball) {
    if (!ball) return;

    // Fiery golden comet trail when launched
    if (ball.launched && ball.trail.length > 1) {
      for (let i = 0; i < ball.trail.length; i++) {
        const tr = ball.trail[i];
        const alpha = (1 - tr.age / 0.34) * 0.55;
        if (alpha <= 0) continue;
        c.fillStyle = i % 2 === 0
          ? 'rgba(251, 191, 36, ' + alpha + ')'
          : 'rgba(249, 115, 22, ' + alpha + ')';
        c.beginPath();
        c.arc(tr.x, tr.y, tr.r * (1 - tr.age / 0.42), 0, Math.PI * 2);
        c.fill();
      }
    }

    const bx = ball.launched ? ball.x : SLING_X + (G.aim.active ? G.aim.pullX : 0);
    const by = ball.launched ? ball.y : SLING_Y + (G.aim.active ? G.aim.pullY : 0);
    const r = ball.r;

    // Glowing golden power aura
    c.save();
    c.translate(bx, by);
    const glowR = r * (1.55 + Math.sin(G.time * 8) * 0.08 + Math.min(0.4, (G.blastLv - 1) * 0.05));
    const aura = c.createRadialGradient(0, 0, r * 0.4, 0, 0, glowR);
    aura.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
    aura.addColorStop(0.55, 'rgba(249, 115, 22, 0.32)');
    aura.addColorStop(1, 'rgba(249, 115, 22, 0)');
    c.fillStyle = aura;
    c.beginPath();
    c.arc(0, 0, glowR, 0, Math.PI * 2);
    c.fill();

    // Rotate by angular velocity!
    c.rotate(ball.angle);

    const sprite = getSprite('wreck_ball');
    if (sprite) {
      const sz = r * 2.55;
      c.drawImage(sprite, -sz * 0.5, -sz * 0.5, sz, sz);
    } else {
      // Crisp procedural golden spiked wrecking ball fallback
      const spikes = 8;
      c.fillStyle = '#f59e0b';
      c.strokeStyle = '#111827';
      c.lineWidth = 3.5;
      for (let i = 0; i < spikes; i++) {
        const a = (i * Math.PI * 2) / spikes;
        c.save();
        c.rotate(a);
        c.beginPath();
        c.moveTo(-7, -r + 3);
        c.lineTo(0, -r - 14);
        c.lineTo(7, -r + 3);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }
      const grad = c.createRadialGradient(-r * 0.3, -r * 0.3, 4, 0, 0, r);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.55, '#fbbf24');
      grad.addColorStop(1, '#b45309');
      c.fillStyle = grad;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Magma crack glow
      c.strokeStyle = '#fef08a';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-r * 0.5, r * 0.2);
      c.lineTo(-r * 0.1, -r * 0.1);
      c.lineTo(r * 0.45, -r * 0.3);
      c.stroke();
    }
    c.restore();
  }

  function drawCoinsAndFx(c) {
    // Shockwave rings
    for (const sw of G.shockwaves) {
      const alpha = Math.max(0, 1 - sw.age / sw.life);
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = sw.color;
      c.lineWidth = Math.max(2, sw.width * alpha);
      c.beginPath();
      c.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // Debris & fireballs
    for (const p of G.particles) {
      const alpha = clamp(1 - p.age / p.life, 0, 1);
      c.save();
      c.globalAlpha = alpha;
      c.translate(p.x, p.y);
      c.rotate(p.angle);
      c.fillStyle = p.color;
      if (p.shape === 'circle') {
        c.beginPath();
        c.arc(0, 0, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        c.fill();
      } else if (p.shape === 'shard') {
        c.beginPath();
        c.moveTo(0, -p.h);
        c.lineTo(p.w * 0.7, 0);
        c.lineTo(0, p.h);
        c.lineTo(-p.w * 0.7, 0);
        c.closePath();
        c.fill();
        c.strokeStyle = '#ffffff';
        c.lineWidth = 1.5;
        c.stroke();
      } else {
        c.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
        c.strokeStyle = '#111827';
        c.lineWidth = 1.6;
        c.strokeRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
      }
      c.restore();
    }

    // Spinning physical gold coins
    for (const cn of G.coins) {
      const spinW = Math.max(0.28, Math.abs(Math.cos(cn.spinPhase)));
      c.save();
      c.translate(cn.x, cn.y);
      c.scale(spinW, 1);
      c.fillStyle = '#fbbf24';
      c.strokeStyle = '#78350f';
      c.lineWidth = 2.6;
      c.beginPath();
      c.arc(0, 0, cn.r, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#fef08a';
      c.beginPath();
      c.arc(-cn.r * 0.25, -cn.r * 0.25, cn.r * 0.36, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // Celebration confetti
    for (const cf of G.confetti) {
      const alpha = clamp(1 - cf.age / cf.life, 0, 1);
      c.save();
      c.globalAlpha = alpha;
      c.translate(cf.x, cf.y);
      c.rotate(cf.angle);
      c.fillStyle = cf.color;
      c.fillRect(-cf.w * 0.5, -cf.h * 0.5, cf.w, cf.h);
      c.restore();
    }

    // Comic Popups (BONK!, YEET!, MEGA WRECK!, KA-BOOM!)
    for (const pp of G.popups) {
      const t = pp.age / pp.life;
      const popScale = t < 0.14 ? lerp(0.45, 1.18, t / 0.14) : lerp(1.18, 0.96, (t - 0.14) / 0.86);
      const alpha = t > 0.72 ? clamp(1 - (t - 0.72) / 0.28, 0, 1) : 1;
      c.save();
      c.globalAlpha = alpha;
      c.translate(pp.x, pp.y);
      c.scale(pp.scale * popScale, pp.scale * popScale);
      c.font = '900 30px Fredoka, Nunito, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 7;
      c.strokeStyle = '#0f172a';
      c.strokeText(pp.text, 0, 0);
      c.fillStyle = pp.color;
      c.fillText(pp.text, 0, 0);
      c.restore();
    }
  }

  function render() {
    if (!ctx) return;
    const meta = getTowerMeta(G.towerIndex);

    ctx.save();
    ctx.translate(G.shakeX, G.shakeY);

    drawSkyAndYard(ctx, meta);
    drawSlingshotBack(ctx);

    // Blocks
    for (let i = 0; i < G.blocks.length; i++) {
      drawBlock(ctx, G.blocks[i]);
    }

    // Ragdolls
    for (let i = 0; i < G.ragdolls.length; i++) {
      drawRagdoll(ctx, G.ragdolls[i]);
    }

    // Aim trajectory or animated demo cue
    if (G.aim.active && G.ball && !G.ball.launched) {
      drawTrajectoryArc(ctx, G.aim.pullX, G.aim.pullY, false);
    } else {
      drawPullCue(ctx);
    }

    drawWreckBall(ctx, G.ball);
    drawSlingshotFront(ctx);
    drawCoinsAndFx(ctx);

    ctx.restore();

    // Screen-wide blast flash overlay
    if (G.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = G.flashAlpha;
      ctx.fillStyle = G.flashColor;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.restore();
    }
  }

  // ===== HUD UPDATES =====
  let lastHudMs = 0;
  function updateHUD(force) {
    const now = performance.now();
    if (!force && now - lastHudMs < 70) return;
    lastHudMs = now;

    if (ui.cashVal) ui.cashVal.textContent = fmtMoney(G.displayCash);

    const meta = getTowerMeta(G.towerIndex);
    if (ui.towerLabel) ui.towerLabel.textContent = 'TOWER ' + meta.num + ' · ' + meta.name;

    const pct = clamp(Math.round((G.towerBrokenBlocks / G.towerTotalBlocks) * 100), 0, 100);
    if (ui.wreckFill) ui.wreckFill.style.width = pct + '%';
    if (ui.wreckPct) ui.wreckPct.textContent = pct + '%';
    if (ui.ballsVal) ui.ballsVal.textContent = 'x' + G.shotsLeft;

    // Upgrade pills
    const massCost = getMassCost();
    const blastCost = getBlastCost();
    const multCost = getMultCost();

    if (ui.massLv) ui.massLv.textContent = G.massLv >= 30 ? 'MAX' : 'LV ' + G.massLv;
    if (ui.massCost) ui.massCost.textContent = G.massLv >= 30 ? 'MAXED' : fmtMoney(massCost);
    if (ui.upgMass) {
      const ok = G.cash >= massCost && G.massLv < 30;
      ui.upgMass.classList.toggle('ready', ok);
      ui.upgMass.classList.toggle('locked', !ok);
    }

    if (ui.blastLv) ui.blastLv.textContent = G.blastLv >= 30 ? 'MAX' : 'LV ' + G.blastLv;
    if (ui.blastCost) ui.blastCost.textContent = G.blastLv >= 30 ? 'MAXED' : fmtMoney(blastCost);
    if (ui.upgBlast) {
      const ok = G.cash >= blastCost && G.blastLv < 30;
      ui.upgBlast.classList.toggle('ready', ok);
      ui.upgBlast.classList.toggle('locked', !ok);
    }

    if (ui.multLv) ui.multLv.textContent = 'x' + getCoinMult().toFixed(1);
    if (ui.multCost) ui.multCost.textContent = G.multLv >= 30 ? 'MAXED' : fmtMoney(multCost);
    if (ui.upgMult) {
      const ok = G.cash >= multCost && G.multLv < 30;
      ui.upgMult.classList.toggle('ready', ok);
      ui.upgMult.classList.toggle('locked', !ok);
    }

    // Quake 120x120 button
    if (ui.quakeBtn) {
      const ready = G.quakeCharge >= QUAKE_MAX_CHARGE;
      ui.quakeBtn.classList.toggle('ready', ready);
      if (ui.quakeCharge) {
        ui.quakeCharge.textContent = ready ? 'READY!' : (G.quakeCharge + '/' + QUAKE_MAX_CHARGE);
      }
    }

    updateMuteUI();
  }

  function updateMuteUI() {
    if (ui.muteBtn) {
      ui.muteBtn.textContent = G.muted ? '🔇' : '🔊';
    }
  }

  // ===== 720x1080 "MEGA WRECK" SHARE CARD =====
  function generateShareCardCanvas() {
    const cv = document.createElement('canvas');
    cv.width = 720;
    cv.height = 1080;
    const c = cv.getContext('2d');

    // Comic explosion sunburst backdrop
    const bg = c.createRadialGradient(360, 420, 40, 360, 420, 680);
    bg.addColorStop(0, '#fef08a');
    bg.addColorStop(0.32, '#f97316');
    bg.addColorStop(0.68, '#b91c1c');
    bg.addColorStop(1, '#1e1b4b');
    c.fillStyle = bg;
    c.fillRect(0, 0, 720, 1080);

    // Sunburst rays
    c.save();
    c.translate(360, 420);
    c.fillStyle = 'rgba(255, 255, 255, 0.11)';
    for (let i = 0; i < 16; i++) {
      c.rotate(Math.PI / 8);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(-42, -760);
      c.lineTo(42, -760);
      c.closePath();
      c.fill();
    }
    c.restore();

    // Header badge
    c.fillStyle = '#0f172a';
    roundRect(c, 58, 44, 604, 78, 39);
    c.fill();
    c.strokeStyle = '#fbbf24';
    c.lineWidth = 5;
    c.stroke();

    c.font = '900 32px Fredoka, Nunito, system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fef08a';
    c.fillText('WRECK & CASH: RAGDOLL SMASH', 360, 84);

    // Big MEGA WRECK banner
    c.font = '900 76px Fredoka, Nunito, system-ui, sans-serif';
    c.lineWidth = 14;
    c.strokeStyle = '#111827';
    c.strokeText('MEGA WRECK!', 360, 198);
    c.fillStyle = '#ffffff';
    c.fillText('MEGA WRECK!', 360, 198);

    // Hero Showcase: Wrecking Ball smashing Ragdoll Boss!
    const ballImg = getSprite('wreck_ball');
    const bossImg = getSprite('ragdoll_boss');

    c.save();
    // Impact starburst behind collision
    drawStar(c, 365, 430, 155, 88, '#fef08a', '#111827');

    if (ballImg) {
      c.save();
      c.translate(230, 435);
      c.rotate(-0.35);
      c.drawImage(ballImg, -125, -125, 250, 250);
      c.restore();
    } else {
      c.fillStyle = '#fbbf24';
      c.strokeStyle = '#111827';
      c.lineWidth = 8;
      c.beginPath();
      c.arc(230, 435, 92, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    if (bossImg) {
      c.save();
      c.translate(495, 415);
      c.rotate(0.45);
      c.drawImage(bossImg, -125, -145, 250, 290);
      c.restore();
    } else {
      c.fillStyle = '#ef4444';
      c.strokeStyle = '#111827';
      c.lineWidth = 8;
      c.beginPath();
      c.arc(495, 415, 76, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.restore();

    // 4 Stat Cards
    const stats = [
      ['TOTAL CASH', fmtMoney(G.totalCash), '#4ade80'],
      ['TOWER REACHED', 'TOWER #' + G.highestTower, '#38bdf8'],
      ['RAGDOLLS YEETED', String(G.totalRagdollsYeeted), '#fb7185'],
      ['BLOCKS SMASHED', String(G.totalBlocksSmashed), '#fef08a'],
    ];

    stats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const sx = 54 + col * 318;
      const sy = 640 + row * 158;
      c.fillStyle = 'rgba(15, 23, 42, 0.88)';
      c.strokeStyle = '#fbbf24';
      c.lineWidth = 4;
      roundRect(c, sx, sy, 294, 136, 26);
      c.fill();
      c.stroke();

      c.font = '800 20px Fredoka, Nunito, system-ui, sans-serif';
      c.fillStyle = '#cbd5e1';
      c.fillText(st[0], sx + 147, sy + 44);

      c.font = '900 44px Fredoka, Nunito, system-ui, sans-serif';
      c.fillStyle = st[2];
      c.fillText(st[1], sx + 147, sy + 94);
    });

    // Footer CTA
    c.font = '900 22px Fredoka, Nunito, system-ui, sans-serif';
    c.fillStyle = '#fef08a';
    c.fillText('CAN YOU WRECK BIGGER THAN ME? · ASTROCADE', 360, 1020);

    return cv;
  }

  async function openShareCard() {
    SFX.unlock();
    startMotionOnce();
    SFX.upgrade();
    hapticPlay('tap');
    const cardCanvas = generateShareCardCanvas();

    try {
      const shareResult = await lib.share?.({
        image: cardCanvas,
        title: ('MEGA WRECK · ' + fmtMoney(G.totalCash)).slice(0, 48),
        description: ('Reached Tower #' + G.highestTower + ' & yeeted ' + G.totalRagdollsYeeted + ' ragdolls in WRECK & CASH: RAGDOLL SMASH!').slice(0, 120),
        text: ('I smashed ' + G.totalBlocksSmashed + ' blocks for ' + fmtMoney(G.totalCash) + ' in WRECK & CASH: RAGDOLL SMASH! Beat my score!').slice(0, 140),
      });
      if (shareResult !== undefined) {
        hapticPlay('success');
        return;
      }
    } catch (_) {}

    // Standalone preview fallback
    try {
      if (ui.sharePreview) ui.sharePreview.src = cardCanvas.toDataURL('image/png');
    } catch (_) {}
    if (ui.shareModal) ui.shareModal.classList.remove('hidden');
  }

  async function openLeaderboardModal() {
    SFX.unlock();
    startMotionOnce();
    SFX.upgrade();
    hapticPlay('tap');
    submitLeaderboardScore(true);
    await refreshLeaderboard();

    if (ui.statTotalCash) ui.statTotalCash.textContent = fmtMoney(G.totalCash);
    if (ui.statTower) ui.statTower.textContent = '#' + G.highestTower;
    if (ui.statRagdolls) ui.statRagdolls.textContent = String(G.totalRagdollsYeeted);
    if (ui.statBlocks) ui.statBlocks.textContent = String(G.totalBlocksSmashed);

    if (ui.lbList) {
      ui.lbList.innerHTML = '';
      const medals = ['🥇', '🥈', '🥉'];
      G.leaderboard.forEach((entry, idx) => {
        const row = document.createElement('div');
        row.className = 'lb-row' + (entry.isMe ? ' me' : '');
        const rank = document.createElement('span');
        rank.className = 'lb-rank num';
        rank.textContent = medals[idx] || ('#' + (idx + 1));
        const name = document.createElement('span');
        name.className = 'lb-name';
        name.textContent = entry.name;
        const sc = document.createElement('span');
        sc.className = 'lb-score num';
        sc.textContent = fmtMoney(entry.score);
        row.appendChild(rank);
        row.appendChild(name);
        row.appendChild(sc);
        ui.lbList.appendChild(row);
      });
    }

    if (ui.lbModal) ui.lbModal.classList.remove('hidden');
  }

  // ===== INPUT BINDINGS (1-THUMB PULL-BACK ANYWHERE + DESKTOP KEYS) =====
  function clientToCanvas(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const rw = rect.width || VIEW_W;
    const rh = rect.height || VIEW_H;
    return {
      x: (clientX - rect.left) * (VIEW_W / rw),
      y: (clientY - rect.top) * (VIEW_H / rh),
    };
  }

  function bindInputs() {
    const onFirstGesture = () => {
      SFX.unlock();
      startMotionOnce();
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true });
    document.addEventListener('visibilitychange', () => {
      syncBgm();
      if (document.hidden) {
        if (G.aim.rumbling) {
          G.aim.rumbling = false;
          hapticStop();
        }
        if (G.quakeHapticTimer > 0) {
          G.quakeHapticTimer = 0;
          hapticStop();
        }
      }
    });

    canvas.addEventListener('pointerdown', (e) => {
      SFX.unlock();
      startMotionOnce();
      if (G.towerCleared) {
        loadTower(G.towerIndex + 1);
        return;
      }
      if (G.towerFailed) return;
      if (!G.ball || G.ball.launched) return;
      if (G.aim.active) return;

      const pt = clientToCanvas(e.clientX, e.clientY);
      G.hasEverPulled = true;
      G.aim.active = true;
      G.aim.pointerId = e.pointerId;
      G.aim.startX = pt.x;
      G.aim.startY = pt.y;
      G.aim.pullX = 0;
      G.aim.pullY = 0;
      G.aim.power = 0;
      G.aim.rumbling = true;

      // Continuous charge rumble on pull-back!
      hapticStart(0.45, 0.65);
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!G.aim.active || e.pointerId !== G.aim.pointerId) return;
      const pt = clientToCanvas(e.clientX, e.clientY);
      let dx = pt.x - G.aim.startX;
      let dy = pt.y - G.aim.startY;
      const d = Math.hypot(dx, dy);

      if (d > MAX_PULL) {
        dx = (dx / d) * MAX_PULL;
        dy = (dy / d) * MAX_PULL;
      }
      // Keep slingshot firing forward toward the tower (mostly pulling left/down)
      if (dx > 28) dx = 28;
      if (dy < -95) dy = -95;

      G.aim.pullX = dx;
      G.aim.pullY = dy;
      G.aim.power = clamp(Math.hypot(dx, dy) / MAX_PULL, 0, 1);

      if (G.aim.power > 0.14) {
        SFX.stretch(G.aim.power);
      }
    });

    const releaseAim = (e) => {
      if (!G.aim.active || e.pointerId !== G.aim.pointerId) return;
      const px = G.aim.pullX;
      const py = G.aim.pullY;
      G.aim.active = false;
      G.aim.pointerId = null;
      if (G.aim.rumbling) {
        G.aim.rumbling = false;
        hapticStop();
      }
      if (Math.hypot(px, py) >= MIN_PULL) {
        launchBall(px, py);
      }
    };

    canvas.addEventListener('pointerup', releaseAim);
    canvas.addEventListener('pointercancel', releaseAim);

    // Bottom Dock & Quick Bar
    if (ui.upgMass) ui.upgMass.addEventListener('click', buyMassUpgrade);
    if (ui.upgBlast) ui.upgBlast.addEventListener('click', buyBlastUpgrade);
    if (ui.upgMult) ui.upgMult.addEventListener('click', buyMultUpgrade);

    if (ui.quakeBtn) {
      ui.quakeBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        triggerQuake(false);
      });
    }

    if (ui.skipShotBtn) {
      ui.skipShotBtn.addEventListener('click', () => {
        SFX.unlock();
        hapticPlay('tap');
        reloadNextShot();
      });
    }

    if (ui.nextTowerBtn) {
      ui.nextTowerBtn.addEventListener('click', () => {
        SFX.unlock();
        hapticPlay('tap');
        loadTower(G.towerIndex + 1);
      });
    }

    if (ui.muteBtn) {
      ui.muteBtn.addEventListener('click', () => {
        SFX.setMuted(!G.muted);
        if (!G.muted) {
          SFX.unlock();
          SFX.coin(4);
        }
        updateMuteUI();
        saveStateNow();
      });
    }

    if (ui.lbBtn) ui.lbBtn.addEventListener('click', openLeaderboardModal);
    if (ui.lbClose) ui.lbClose.addEventListener('click', () => ui.lbModal.classList.add('hidden'));
    if (ui.lbShareBtn) {
      ui.lbShareBtn.addEventListener('click', () => {
        ui.lbModal.classList.add('hidden');
        openShareCard();
      });
    }

    if (ui.shareBtn) ui.shareBtn.addEventListener('click', openShareCard);
    if (ui.shareToast) {
      ui.shareToast.addEventListener('click', () => {
        ui.shareToast.classList.add('hidden');
        openShareCard();
      });
    }
    if (ui.shareClose) ui.shareClose.addEventListener('click', () => ui.shareModal.classList.add('hidden'));

    // Desktop keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (G.towerCleared) {
          loadTower(G.towerIndex + 1);
        } else if (G.towerFailed) {
          retryTower();
        } else if (G.ball && !G.ball.launched) {
          launchBall(-124, 52);
        } else {
          reloadNextShot();
        }
      } else if (e.code === 'KeyR') {
        if (G.towerFailed) retryTower();
      } else if (e.code === 'KeyQ') {
        triggerQuake(false);
      } else if (e.code === 'Digit1') {
        buyMassUpgrade();
      } else if (e.code === 'Digit2') {
        buyBlastUpgrade();
      } else if (e.code === 'Digit3') {
        buyMultUpgrade();
      } else if (e.code === 'KeyN') {
        if (G.towerCleared) loadTower(G.towerIndex + 1);
        else if (G.towerFailed) retryTower();
        else reloadNextShot();
      } else if (e.code === 'KeyM') {
        SFX.setMuted(!G.muted);
        if (!G.muted) SFX.unlock();
        updateMuteUI();
        saveStateNow();
      }
    });
  }

  // ===== RESPONSIVE 720x1280 STAGE FIT =====
  function fitStage() {
    const app = document.getElementById('app');
    if (!app) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!vw || !vh || (vw === VIEW_W && vh === VIEW_H)) {
      app.style.transform = '';
      return;
    }
    const scale = Math.min(vw / VIEW_W, vh / VIEW_H);
    app.style.transform = 'scale(' + scale.toFixed(4) + ')';
  }

  // ===== MAIN LOOP =====
  function frame(now) {
    if (!lastFrameMs) lastFrameMs = now;
    const dt = Math.min(DT_MAX, Math.max(0, (now - lastFrameMs) / 1000));
    lastFrameMs = now;

    step(dt);
    render();
    rafId = requestAnimationFrame(frame);
  }

  function cacheUI() {
    const $ = (id) => document.getElementById(id);
    canvas = $('game');
    ctx = canvas ? canvas.getContext('2d') : null;
    ui = {
      cashPill: $('cash-pill'),
      cashVal: $('cash-val'),
      towerLabel: $('tower-label'),
      wreckFill: $('wreck-fill'),
      wreckPct: $('wreck-pct'),
      ballsVal: $('balls-val'),
      shareBtn: $('share-btn'),
      lbBtn: $('lb-btn'),
      muteBtn: $('mute-btn'),
      comboBanner: $('combo-banner'),
      comboText: $('combo-text'),
      clearBanner: $('clear-banner'),
      clearTitle: $('clear-title'),
      clearBonus: $('clear-bonus'),
      skipShotBtn: $('skip-shot-btn'),
      nextTowerBtn: $('next-tower-btn'),
      shareToast: $('share-toast'),
      upgMass: $('upg-mass'),
      massLv: $('mass-lv'),
      massCost: $('mass-cost'),
      upgBlast: $('upg-blast'),
      blastLv: $('blast-lv'),
      blastCost: $('blast-cost'),
      upgMult: $('upg-mult'),
      multLv: $('mult-lv'),
      multCost: $('mult-cost'),
      quakeBtn: $('quake-btn'),
      quakeCharge: $('quake-charge'),
      lbModal: $('lb-modal'),
      lbClose: $('lb-close'),
      lbList: $('lb-list'),
      lbShareBtn: $('lb-share-btn'),
      statTotalCash: $('stat-total-cash'),
      statTower: $('stat-tower'),
      statRagdolls: $('stat-ragdolls'),
      statBlocks: $('stat-blocks'),
      shareModal: $('share-modal'),
      shareClose: $('share-close'),
      sharePreview: $('share-preview'),
      editBanner: $('edit-banner'),
    };
    ensureFailOverlay();
  }

  // ===== ASTROCADE ENTRYPOINT: window.run(mode) =====
  async function run(mode) {
    currentMode = mode === 'edit' ? 'edit' : 'play';
    window.mode = currentMode;
    const cfg = getCfg();

    try {
      lib.showGameParameters({
        name: 'WRECK & CASH: RAGDOLL SMASH',
        params: {
          'Ball & Blast Power': {
            key: 'ballPower',
            type: 'slider',
            min: 0.6,
            max: 2.2,
            step: 0.2,
            onChange: (val) => {
              cfg.ballPower = Number(val) || 1;
            },
          },
          'Gravity Scale': {
            key: 'gravityScale',
            type: 'slider',
            min: 0.6,
            max: 1.6,
            step: 0.1,
            onChange: (val) => {
              cfg.gravityScale = Number(val) || 1;
            },
          },
          'Coin Multiplier': {
            key: 'coinMultiplier',
            type: 'slider',
            min: 0.5,
            max: 5,
            step: 0.5,
            onChange: (val) => {
              cfg.coinMultiplier = Number(val) || 1;
              updateHUD(true);
            },
          },
          'Quake Strength': {
            key: 'quakeStrength',
            type: 'slider',
            min: 0.6,
            max: 2.0,
            step: 0.2,
            onChange: (val) => {
              cfg.quakeStrength = Number(val) || 1;
            },
          },
        },
      });
    } catch (_) {}

    if (!booted) {
      booted = true;
      preloadAssets();
      cacheUI();
      fitStage();
      window.addEventListener('resize', fitStage);
      initClouds();
      bindInputs();

      if (currentMode !== 'edit') {
        await loadCloudState();
      }
      loadTower(G.towerIndex);

      lastFrameMs = performance.now();
      rafId = requestAnimationFrame(frame);
    }

    if (ui.editBanner) {
      ui.editBanner.classList.toggle('hidden', currentMode !== 'edit');
    }
  }

  window.run = run;

  // Standalone browser preview auto-boot if Astrocade host is absent
  function autoBootIfStandalone() {
    setTimeout(() => {
      if (!booted && typeof lib === 'undefined') {
        run('play');
      }
    }, 50);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', autoBootIfStandalone);
    } else {
      autoBootIfStandalone();
    }
  }
})();
