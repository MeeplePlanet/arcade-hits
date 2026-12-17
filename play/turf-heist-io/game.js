(() => {
  'use strict';

  // ===== CONSTANTS & TUNING =====
  const CANVAS_W = 720;
  const CANVAS_H = 1280;
  const GRID = 96;
  const CELL = 36;
  const WORLD = GRID * CELL;
  const TOTAL_CELLS = GRID * GRID;
  const SHIELD_REGEN_CELLS = Math.round(TOTAL_CELLS * 0.10); // 10% new turf
  const PAD = GRID + 2;
  const RING_CIRC = 2 * Math.PI * 59; // 370.708

  const DEFAULT_CONFIG = {
    botCount: 8,
    gameSpeed: 1.0,
    vaultFrequency: 'high',
    dashCooldown: 7.5,
  };

  const RANKS = [
    { minPct: 0,  name: 'ROOKIE',   icon: '🎯', scale: 1.00, color: '#fde047' },
    { minPct: 3,  name: 'RAIDER',   icon: '⚡', scale: 1.10, color: '#fbbf24' },
    { minPct: 7,  name: 'BOSS',     icon: '💼', scale: 1.18, color: '#f59e0b' },
    { minPct: 12, name: 'KING',     icon: '👑', scale: 1.26, color: '#facc15' },
    { minPct: 20, name: 'EMPEROR',  icon: '🔥', scale: 1.34, color: '#fb923c' },
    { minPct: 30, name: 'TURF GOD', icon: '🌟', scale: 1.42, color: '#fef08a' },
  ];

  const PLAYER_PALETTE = {
    top: '#fbbf24',
    topAlt: '#f59e0b',
    bevel: '#b45309',
    hi: '#fef08a',
    trail: 'rgba(251, 191, 36, 0.72)',
    trailStroke: '#fef08a',
    body: '#facc15',
    bodyDark: '#ca8a04',
  };

  const BOT_SPECS = [
    { name: 'Viper',   style: 'greedy',   top: '#ef4444', topAlt: '#dc2626', bevel: '#991b1b', hi: '#fca5a5', trail: 'rgba(239, 68, 68, 0.68)',   body: '#f87171', bodyDark: '#b91c1c' },
    { name: 'Apex',    style: 'hunter',   top: '#3b82f6', topAlt: '#2563eb', bevel: '#1d4ed8', hi: '#93c5fd', trail: 'rgba(59, 130, 246, 0.68)',  body: '#60a5fa', bodyDark: '#1e40af' },
    { name: 'Mantis',  style: 'raider',   top: '#10b981', topAlt: '#059669', bevel: '#047857', hi: '#6ee7b7', trail: 'rgba(16, 185, 129, 0.68)',  body: '#34d399', bodyDark: '#065f46' },
    { name: 'Nova',    style: 'greedy',   top: '#ec4899', topAlt: '#db2777', bevel: '#9d174d', hi: '#f9a8d4', trail: 'rgba(236, 72, 153, 0.68)',  body: '#f472b6', bodyDark: '#9d174d' },
    { name: 'Phantom', style: 'cautious', top: '#8b5cf6', topAlt: '#7c3aed', bevel: '#5b21b6', hi: '#c4b5fd', trail: 'rgba(139, 92, 246, 0.68)',  body: '#a78bfa', bodyDark: '#5b21b6' },
    { name: 'Frost',   style: 'raider',   top: '#06b6d4', topAlt: '#0891b2', bevel: '#0e7490', hi: '#67e8f9', trail: 'rgba(6, 182, 212, 0.68)',   body: '#22d3ee', bodyDark: '#155e75' },
    { name: 'Blaze',   style: 'hunter',   top: '#f97316', topAlt: '#ea580c', bevel: '#c2410c', hi: '#fdba74', trail: 'rgba(249, 115, 22, 0.68)',  body: '#fb923c', bodyDark: '#9a3412' },
    { name: 'Volt',    style: 'greedy',   top: '#84cc16', topAlt: '#65a30d', bevel: '#4d7c0f', hi: '#bef264', trail: 'rgba(132, 204, 22, 0.68)',  body: '#a3e635', bodyDark: '#3f6212' },
    { name: 'Onyx',    style: 'cautious', top: '#64748b', topAlt: '#475569', bevel: '#334155', hi: '#cbd5e1', trail: 'rgba(100, 116, 139, 0.68)', body: '#94a3b8', bodyDark: '#1e293b' },
    { name: 'Ruby',    style: 'raider',   top: '#f43f5e', topAlt: '#e11d48', bevel: '#9f1239', hi: '#fda4af', trail: 'rgba(244, 63, 94, 0.68)',   body: '#fb7185', bodyDark: '#881337' },
  ];

  const UPGRADE_DEFS = [
    { key: 'startSizeLv', name: 'START SIZE',  icon: '🏰', maxLv: 5, costs: [350, 800, 1600, 3200], desc: lv => `Radius +${(lv - 1) * 15}%` },
    { key: 'dashCdLv',    name: 'DASH CD',     icon: '⚡', maxLv: 5, costs: [350, 800, 1600, 3200], desc: lv => `CD ${getDashCooldownForLevel(lv).toFixed(1)}s` },
    { key: 'magnetLv',    name: 'COIN MAGNET', icon: '🧲', maxLv: 5, costs: [350, 800, 1600, 3200], desc: lv => `Pull ${130 + (lv - 1) * 42}px` },
  ];

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0];
  const COMBO_PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
  const COMBO_DECAY = 5.5;
  const FEVER_DURATION = 8.0;
  const HUD_COIN_TARGET_X = 86;
  const HUD_COIN_TARGET_Y = 138;

  const MICRO_QUESTS = [
    {
      type: 'turf',
      build(loop, curPct) {
        const target = loop === 0 ? 3 : Math.max(3 + loop * 5, Math.ceil(curPct + 4));
        const reward = 150 + loop * 100;
        return {
          type: 'turf',
          target,
          reward,
          rewardKind: 'cash',
          label: `🎯 CLAIM ${target}% TURF → 🎁 +$${reward}`,
        };
      },
    },
    {
      type: 'slice',
      build(loop) {
        const target = 1 + Math.min(2, loop);
        return {
          type: 'slice',
          target,
          reward: 150 + loop * 100,
          rewardKind: 'fever',
          label: target === 1
            ? '🎯 SLICE 1 RIVAL → 🔥 INSTANT FEVER!'
            : `🎯 SLICE ${target} RIVALS → 🔥 INSTANT FEVER!`,
        };
      },
    },
    {
      type: 'vault',
      build(loop) {
        const target = 1 + (loop >= 2 ? 1 : 0);
        const reward = 250 + loop * 150;
        return {
          type: 'vault',
          target,
          reward,
          rewardKind: 'cash',
          label: `🎯 CRACK ${target} VAULT CHEST${target > 1 ? 'S' : ''} → 🎁 +$${reward}`,
        };
      },
    },
    {
      type: 'combo',
      build(loop) {
        const target = Math.min(5, 3 + loop);
        const reward = 300 + loop * 150;
        return {
          type: 'combo',
          target,
          reward,
          rewardKind: 'shield_cash',
          label: `🎯 REACH ${target}x COMBO → 🛡️ SHIELD + $${reward}`,
        };
      },
    },
    {
      type: 'turf_big',
      build(loop, curPct) {
        const target = loop === 0
          ? (curPct >= 11.5 ? Math.ceil(curPct + 4) : 12)
          : Math.max(12 + loop * 6, Math.ceil(curPct + 5));
        const reward = 500 + loop * 250;
        return {
          type: 'turf_big',
          target,
          reward,
          rewardKind: 'crown',
          label: `🎯 CLAIM ${target}% TURF → 👑 +$${reward} CROWN BONUS`,
        };
      },
    },
  ];

  // ===== PERSISTENT CLOUD STATE =====
  const cloudState = {
    bankGold: 0,
    bestScore: 0,
    bestPct: 0,
    totalKills: 0,
    startSizeLv: 1,
    dashCdLv: 1,
    magnetLv: 1,
    soundOn: true,
  };

  let booted = false;
  let currentMode = 'play';
  let ui = null;
  let ctx = null;
  let mmCtx = null;
  let dpr = 1;

  function getCfg() {
    const cfg = window.gameConfig || (window.gameConfig = Object.assign({}, DEFAULT_CONFIG));
    if (typeof cfg.botCount !== 'number') cfg.botCount = DEFAULT_CONFIG.botCount;
    if (typeof cfg.gameSpeed !== 'number') cfg.gameSpeed = DEFAULT_CONFIG.gameSpeed;
    if (!cfg.vaultFrequency) cfg.vaultFrequency = DEFAULT_CONFIG.vaultFrequency;
    if (typeof cfg.dashCooldown !== 'number') cfg.dashCooldown = DEFAULT_CONFIG.dashCooldown;
    return cfg;
  }

  // ===== ASTROCADE CDN ASSETS (SPRITES & AUDIO VIA lib.getAsset) =====
  const SPRITE_IDS = ['kart_king', 'kart_rival', 'vault_chest'];
  const AUDIO_IDS = ['bgm_arena', 'sfx_slice', 'sfx_jackpot'];

  const sprites = Object.create(null);
  const cdnAudio = Object.create(null);
  let assetsInitialized = false;
  let audioUnlocked = false;

  function getAstrocadeAssetUrl(id) {
    try {
      return lib.getAsset(id)?.url || null;
    } catch (_) {
      return null;
    }
  }

  function getLoadedSprite(id) {
    const entry = sprites[id];
    if (!entry || !entry.loaded) return null;
    const img = entry.img;
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  function syncBgmPlayback() {
    const bgm = cdnAudio.bgm_arena;
    if (!bgm || bgm.errored) return;
    const shouldPlay = audioUnlocked && cloudState.soundOn && !document.hidden;
    if (shouldPlay) {
      bgm.el.loop = true;
      bgm.el.volume = 0.30;
      if (bgm.el.paused) {
        const p = bgm.el.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } else if (!bgm.el.paused) {
      try { bgm.el.pause(); } catch (_) {}
    }
  }

  function playCdnSfx(id, volume) {
    if (!cloudState.soundOn || document.hidden) return false;
    const entry = cdnAudio[id];
    if (!entry || entry.errored || !entry.pool || entry.pool.length === 0) return false;
    const loaded = entry.ready || entry.pool.some(el => el.readyState >= 2);
    if (!loaded) return false;
    const nowMs = performance.now();
    if (nowMs - entry.lastPlayMs < 90) return true;
    entry.lastPlayMs = nowMs;
    const el = entry.pool[entry.cursor % entry.pool.length];
    entry.cursor++;
    try {
      el.pause();
      el.currentTime = 0;
      el.volume = volume;
      const p = el.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
      return true;
    } catch (_) {
      return false;
    }
  }

  function preloadAstrocadeAssets() {
    if (assetsInitialized) return;
    assetsInitialized = true;

    // Preload transparent sprites with crossOrigin = 'anonymous' BEFORE src so canvas never taints
    for (let i = 0; i < SPRITE_IDS.length; i++) {
      const id = SPRITE_IDS[i];
      const url = getAstrocadeAssetUrl(id);
      if (!url) continue;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const entry = { img, loaded: false };
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) entry.loaded = true;
      };
      img.onerror = () => {
        entry.loaded = false;
      };
      img.src = url;
      sprites[id] = entry;
    }

    // Preload CDN looping BGM & high-impact SFX <audio> elements
    for (let i = 0; i < AUDIO_IDS.length; i++) {
      const id = AUDIO_IDS[i];
      const url = getAstrocadeAssetUrl(id);
      if (!url) continue;
      if (id === 'bgm_arena') {
        const el = document.createElement('audio');
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        el.loop = true;
        el.volume = 0.30;
        const entry = { el, url, ready: false, errored: false };
        const onReady = () => {
          entry.ready = true;
          syncBgmPlayback();
        };
        el.addEventListener('canplay', onReady);
        el.addEventListener('canplaythrough', onReady);
        el.addEventListener('loadeddata', onReady);
        el.addEventListener('error', () => {
          entry.errored = true;
          entry.ready = false;
        });
        el.src = url;
        try { el.load(); } catch (_) {}
        cdnAudio[id] = entry;
      } else {
        const pool = [];
        const entry = { pool, cursor: 0, url, ready: false, errored: false, lastPlayMs: 0 };
        for (let k = 0; k < 2; k++) {
          const el = document.createElement('audio');
          el.preload = 'auto';
          el.crossOrigin = 'anonymous';
          el.addEventListener('canplay', () => { entry.ready = true; });
          el.addEventListener('canplaythrough', () => { entry.ready = true; });
          el.addEventListener('loadeddata', () => { entry.ready = true; });
          el.addEventListener('error', () => { entry.errored = true; });
          el.src = url;
          try { el.load(); } catch (_) {}
          pool.push(el);
        }
        cdnAudio[id] = entry;
      }
    }
  }

  // ===== HAPTICS & HYBRID CDN/WEBAUDIO SFX =====
  let lastCoinHapticTime = 0;
  function haptic(kind) {
    try { lib.haptics.play(kind); } catch (_) {}
  }
  function hapticCoinTap(now) {
    if (now - lastCoinHapticTime < 0.085) return;
    lastCoinHapticTime = now;
    haptic('tap');
  }

  const SFX = (() => {
    let ac = null;
    let coinStep = 0;
    let lastCoinTime = 0;
    let lastCoinPlay = 0;
    let lastTickPlay = 0;

    function ensure() {
      if (!cloudState.soundOn || document.hidden) return null;
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
      }
      if (ac.state === 'suspended') {
        ac.resume().catch(() => {});
      }
      return ac;
    }

    function tone(freq, dur, type, vol, freqEnd, delay) {
      const c = ensure();
      if (!c) return;
      const t0 = c.currentTime + (delay || 0);
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(24, freq), t0);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol || 0.12, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    function noise(dur, vol, cutoff, delay) {
      const c = ensure();
      if (!c) return;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const flt = c.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = cutoff || 1200;
      const g = c.createGain();
      g.gain.value = vol || 0.14;
      src.connect(flt);
      flt.connect(g);
      g.connect(c.destination);
      src.start(c.currentTime + (delay || 0));
    }

    return {
      unlock() {
        audioUnlocked = true;
        ensure();
        syncBgmPlayback();
      },
      syncVisibility() {
        syncBgmPlayback();
        if (!ac) return;
        if (document.hidden || !cloudState.soundOn) {
          if (ac.state === 'running') ac.suspend().catch(() => {});
        } else if (audioUnlocked && ac.state === 'suspended') {
          ac.resume().catch(() => {});
        }
      },
      setSoundEnabled(enabled) {
        audioUnlocked = true;
        syncBgmPlayback();
        if (!enabled) {
          for (let i = 0; i < AUDIO_IDS.length; i++) {
            const entry = cdnAudio[AUDIO_IDS[i]];
            if (entry && entry.pool) {
              for (let k = 0; k < entry.pool.length; k++) {
                try { entry.pool[k].pause(); } catch (_) {}
              }
            }
          }
          if (ac && ac.state === 'running') ac.suspend().catch(() => {});
        } else if (!document.hidden && ac && ac.state === 'suspended') {
          ac.resume().catch(() => {});
        }
      },
      click() { tone(540, 0.055, 'triangle', 0.09, 360); },
      coin(now) {
        if (now - lastCoinPlay < 0.038) return;
        lastCoinPlay = now;
        if (now - lastCoinTime > 0.42) coinStep = 0;
        else coinStep = Math.min(PENTATONIC.length - 1, coinStep + 1);
        lastCoinTime = now;
        const f = PENTATONIC[coinStep];
        tone(f, 0.11, 'sine', 0.095, f * 1.04, 0);
        tone(f * 2, 0.06, 'triangle', 0.035, f * 2.08, 0.005);
      },
      capture(tileCount, pctGain) {
        if (pctGain >= 4 && playCdnSfx('sfx_jackpot', 0.72)) return;
        const big = tileCount >= 55;
        const base = big ? 330 : 392;
        tone(base, 0.11, 'triangle', 0.14, base * 1.5, 0);
        tone(base * 1.25, 0.12, 'triangle', 0.13, base * 1.88, 0.055);
        tone(base * 1.5, 0.18, 'sine', 0.14, base * 2.0, 0.11);
        if (big) tone(base * 2.0, 0.24, 'sine', 0.15, base * 2.5, 0.17);
      },
      vault(isCrown) {
        if (playCdnSfx('sfx_jackpot', 0.72)) return;
        tone(220, 0.09, 'square', 0.1, 140, 0);
        noise(0.12, 0.15, 2200, 0.02);
        const notes = isCrown ? [523, 659, 784, 1046, 1318] : [440, 554, 659, 880];
        notes.forEach((n, i) => tone(n, 0.16, 'triangle', 0.13, n * 1.03, 0.06 + i * 0.055));
      },
      dash() {
        tone(240, 0.24, 'sawtooth', 0.11, 880, 0);
        tone(480, 0.22, 'sine', 0.09, 1320, 0.03);
        noise(0.18, 0.12, 1800, 0);
      },
      shieldShatter() {
        tone(140, 0.26, 'sine', 0.22, 46, 0);
        noise(0.24, 0.22, 3400, 0);
        tone(1480, 0.12, 'triangle', 0.11, 620, 0.02);
        tone(587, 0.14, 'sine', 0.11, 880, 0.14);
        tone(880, 0.2, 'sine', 0.12, 1175, 0.23);
      },
      shieldReady() {
        tone(523, 0.1, 'sine', 0.1, 659, 0);
        tone(784, 0.18, 'sine', 0.12, 1046, 0.08);
      },
      kill() {
        if (playCdnSfx('sfx_slice', 0.78)) return;
        tone(115, 0.24, 'sine', 0.25, 38, 0);
        noise(0.14, 0.18, 950, 0);
        tone(440, 0.09, 'triangle', 0.14, 660, 0.06);
        tone(660, 0.11, 'triangle', 0.14, 880, 0.13);
        tone(880, 0.22, 'sine', 0.16, 1320, 0.20);
      },
      rankUp() {
        if (playCdnSfx('sfx_jackpot', 0.72)) return;
        [523, 659, 784, 1046].forEach((n, i) => tone(n, 0.2, 'triangle', 0.14, n * 1.02, i * 0.07));
      },
      death() {
        tone(220, 0.34, 'sawtooth', 0.15, 72, 0);
        tone(160, 0.42, 'triangle', 0.18, 48, 0.05);
        noise(0.26, 0.16, 650, 0.02);
      },
      buy() {
        tone(660, 0.08, 'triangle', 0.12, 880, 0);
        tone(988, 0.16, 'sine', 0.14, 1318, 0.07);
      },
      comboChime(comboCount) {
        const idx = Math.min(COMBO_PENTATONIC.length - 1, Math.max(0, comboCount - 1));
        const f = COMBO_PENTATONIC[idx];
        tone(f, 0.16, 'triangle', 0.13, f * 1.02, 0);
        tone(f * 1.5, 0.11, 'sine', 0.07, f * 1.53, 0.025);
        if (comboCount >= 5) {
          tone(f * 2, 0.14, 'sine', 0.06, f * 2.04, 0.05);
        }
      },
      fever() {
        playCdnSfx('sfx_jackpot', 0.65);
        tone(130.81, 0.36, 'sawtooth', 0.11, 261.63, 0);
        const chord = [523.25, 659.25, 783.99, 1046.5, 1174.66, 1567.98];
        for (let i = 0; i < chord.length; i++) {
          tone(chord[i], 0.28, 'triangle', 0.11, chord[i] * 1.015, i * 0.042);
        }
      },
      coinTick(now) {
        if (now - lastTickPlay < 0.036) return;
        lastTickPlay = now;
        const f = 1318.51 + Math.random() * 240;
        tone(f, 0.055, 'sine', 0.055, f * 1.12, 0);
      },
      questClear() {
        const notes = [587.33, 783.99, 987.77, 1174.66];
        for (let i = 0; i < notes.length; i++) {
          tone(notes[i], 0.16, 'triangle', 0.12, notes[i] * 1.03, i * 0.055);
        }
      },
    };
  })();

  // ===== FLAT GRID & BFS BUFFERS (ZERO GC) =====
  const owner = new Uint8Array(TOTAL_CELLS);
  const trail = new Uint8Array(TOTAL_CELLS);
  const popStart = new Float32Array(TOTAL_CELLS);
  const bfsVisited = new Uint8Array(PAD * PAD);
  const bfsQueue = new Int32Array(PAD * PAD);
  const cellCounts = new Int32Array(16);

  function gridIdx(gx, gy) {
    return gy * GRID + gx;
  }

  function clampGrid(v) {
    return v < 0 ? 0 : (v >= GRID ? GRID - 1 : v);
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function moveAngleTowards(cur, target, maxStep) {
    const diff = wrapAngle(target - cur);
    if (Math.abs(diff) <= maxStep) return target;
    return wrapAngle(cur + Math.sign(diff) * maxStep);
  }

  function getRankForPct(pct) {
    let r = RANKS[0];
    for (let i = 0; i < RANKS.length; i++) {
      if (pct >= RANKS[i].minPct) r = RANKS[i];
    }
    return r;
  }

  function getRankIdxForPct(pct) {
    let idx = 0;
    for (let i = 0; i < RANKS.length; i++) {
      if (pct >= RANKS[i].minPct) idx = i;
    }
    return idx;
  }

  // ===== GAME STATE =====
  const state = {
    phase: 'PLAYING', // PLAYING | DYING | RESULT
    time: 0,
    runTime: 0,
    hitStopTimer: 0,
    slowMoTimer: 0,
    deathDelayTimer: 0,
    deathCause: '',
    shake: 0,
    flashAlpha: 0,
    flashColor: '#ffffff',

    entities: [], // index 0 = unused, 1 = player, 2..N = bots
    player: null,
    worldCoins: [],
    fountainCoins: [],
    flyingCoins: [],
    hudSparks: [],
    vaults: [],
    particles: [],
    afterimages: [],
    shockwaves: [],
    popups: [],

    camX: WORLD * 0.5,
    camY: WORLD * 0.5,
    baseCamZoom: 1.0,
    camZoom: 1.0,
    camZoomPunch: 0,
    camZoomVel: 0,

    cash: 0,
    displayCash: 0,
    runGold: 0,
    displayGold: 0,
    coinPillScale: 1.0,
    kills: 0,
    peakPct: 0,
    rankIdx: 0,
    vaultsCracked: 0,
    turboStacks: 0,
    magnetStacks: 0,
    comboCount: 0,
    comboTimer: 0,
    comboPopScale: 1.0,
    feverCharge: 0,
    feverTimer: 0,
    bountyHeat: false,
    bountyAlertShown: false,
    hasSteered: false,

    // Micro-Quest, Bounty, Ticker & Revenge Loop
    questIdx: 0,
    questLoop: 0,
    questProgress: 0,
    activeQuest: null,
    questFlashTimer: 0,
    tickerText: '🔥 ARENA LIVE · LOOP VAULTS & SLICE RIVALS!',
    tickerKind: 'info',
    tickerTimer: 0,
    bountyTargetId: 0,
    killedByName: null,
    nearMissText: '',
    revengeTarget: null,

    // Input
    pointerActive: false,
    pointerId: null,
    joyOriginX: 0,
    joyOriginY: 0,
    joyCurrX: 0,
    joyCurrY: 0,
    keys: Object.create(null),

    // Timers for throttled HUD/minimap updates
    hudAccum: 0,
    mmAccum: 0,
    vaultSpawnTimer: 0,
    coinClusterTimer: 0,
    globalLeaderboard: [],
    lastRunScore: 0,
  };

  // ===== CORE BULLETPROOF FLOOD-FILL ENGINE =====
  function recountAllTurf() {
    cellCounts.fill(0);
    for (let i = 0; i < TOTAL_CELLS; i++) {
      const o = owner[i];
      if (o > 0 && o < cellCounts.length) cellCounts[o]++;
    }
    for (let i = 1; i < state.entities.length; i++) {
      const e = state.entities[i];
      if (e) e.cellCount = cellCounts[e.id] || 0;
    }
  }

  /**
   * Bulletproof 1-cell padded outside-ring BFS flood-fill capture.
   * Converts all trailCells to ownerId, marks all outside cells reachable from
   * virtual border (0,0), and captures every non-reachable interior cell.
   * Returns { trailCount, interiorCount, totalNew, stolenCount, capturedIndices }.
   */
  function runFloodFillCapture(ownerId, trailCells, originGx, originGy, nowTime) {
    let trailCount = 0;
    let stolenCount = 0;
    const capturedIndices = [];

    // 1. Convert trail cells to owner's turf
    for (let i = 0; i < trailCells.length; i++) {
      const idx = trailCells[i];
      if (trail[idx] === ownerId) trail[idx] = 0;
      const prev = owner[idx];
      if (prev !== ownerId) {
        if (prev > 0) stolenCount++;
        owner[idx] = ownerId;
        trailCount++;
        capturedIndices.push(idx);
      }
    }

    // 2. Padded outside-ring BFS on (GRID+2) x (GRID+2)
    bfsVisited.fill(0);
    let head = 0;
    let tail = 0;
    bfsVisited[0] = 1;
    bfsQueue[tail++] = 0;

    while (head < tail) {
      const cur = bfsQueue[head++];
      const px = cur % PAD;
      const py = (cur - px) / PAD;

      // Left
      if (px > 0) {
        const nIdx = cur - 1;
        if (!bfsVisited[nIdx]) {
          const nx = px - 1;
          if (nx === 0 || nx > GRID || py === 0 || py > GRID || owner[(py - 1) * GRID + (nx - 1)] !== ownerId) {
            bfsVisited[nIdx] = 1;
            bfsQueue[tail++] = nIdx;
          }
        }
      }
      // Right
      if (px < PAD - 1) {
        const nIdx = cur + 1;
        if (!bfsVisited[nIdx]) {
          const nx = px + 1;
          if (nx === 0 || nx > GRID || py === 0 || py > GRID || owner[(py - 1) * GRID + (nx - 1)] !== ownerId) {
            bfsVisited[nIdx] = 1;
            bfsQueue[tail++] = nIdx;
          }
        }
      }
      // Up
      if (py > 0) {
        const nIdx = cur - PAD;
        if (!bfsVisited[nIdx]) {
          const ny = py - 1;
          if (px === 0 || px > GRID || ny === 0 || ny > GRID || owner[(ny - 1) * GRID + (px - 1)] !== ownerId) {
            bfsVisited[nIdx] = 1;
            bfsQueue[tail++] = nIdx;
          }
        }
      }
      // Down
      if (py < PAD - 1) {
        const nIdx = cur + PAD;
        if (!bfsVisited[nIdx]) {
          const ny = py + 1;
          if (px === 0 || px > GRID || ny === 0 || ny > GRID || owner[(ny - 1) * GRID + (px - 1)] !== ownerId) {
            bfsVisited[nIdx] = 1;
            bfsQueue[tail++] = nIdx;
          }
        }
      }
    }

    // 3. Every unvisited interior cell becomes captured by ownerId!
    let interiorCount = 0;
    for (let gy = 0; gy < GRID; gy++) {
      const pRow = (gy + 1) * PAD + 1;
      const gRow = gy * GRID;
      for (let gx = 0; gx < GRID; gx++) {
        if (!bfsVisited[pRow + gx]) {
          const idx = gRow + gx;
          const prev = owner[idx];
          if (prev !== ownerId) {
            if (prev > 0) stolenCount++;
            owner[idx] = ownerId;
            if (trail[idx] === ownerId) trail[idx] = 0;
            interiorCount++;
            capturedIndices.push(idx);
          }
        }
      }
    }

    // 4. Assign cascading pop wave timers from re-entry cell
    if (nowTime !== undefined) {
      for (let i = 0; i < capturedIndices.length; i++) {
        const idx = capturedIndices[i];
        const gx = idx % GRID;
        const gy = (idx - gx) / GRID;
        const dist = Math.hypot(gx - originGx, gy - originGy);
        popStart[idx] = nowTime + Math.min(0.28, dist * 0.015);
      }
    }

    return {
      trailCount,
      interiorCount,
      totalNew: trailCount + interiorCount,
      stolenCount,
      capturedIndices,
    };
  }

  // ===== ENTITY & SPAWNING =====
  function paintCircleTurf(ownerId, cx, cy, radius, popNow) {
    const r2 = radius * radius;
    const minX = clampGrid(Math.floor(cx - radius));
    const maxX = clampGrid(Math.ceil(cx + radius));
    const minY = clampGrid(Math.floor(cy - radius));
    const maxY = clampGrid(Math.ceil(cy + radius));
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const dx = gx - cx;
        const dy = gy - cy;
        if (dx * dx + dy * dy <= r2) {
          const idx = gridIdx(gx, gy);
          owner[idx] = ownerId;
          if (trail[idx] === ownerId) trail[idx] = 0;
          if (popNow) popStart[idx] = state.time + Math.hypot(dx, dy) * 0.02;
        }
      }
    }
  }

  function createEntity(id, isPlayer, spec, gx, gy, startRadius, angle) {
    paintCircleTurf(id, gx, gy, startRadius, false);
    const wx = (gx + 0.5) * CELL;
    const wy = (gy + 0.5) * CELL;
    return {
      id,
      isPlayer,
      name: isPlayer ? 'YOU' : spec.name,
      style: isPlayer ? 'player' : spec.style,
      palette: isPlayer ? PLAYER_PALETTE : spec,
      alive: true,
      respawnTimer: 0,
      x: wx,
      y: wy,
      gx,
      gy,
      angle,
      targetAngle: angle,
      trailCells: [],
      cellCount: 0,
      // Player defenses & dash
      shieldActive: isPlayer,
      shieldRegenCells: 0,
      invulnTimer: isPlayer ? 1.5 : 1.0,
      dashTimer: 0,
      dashCooldownTimer: 0,
      afterimageAccum: 0,
      // Bot AI
      aiState: 'EXPAND',
      aiTimer: 0.8 + Math.random() * 1.4,
      aiHomeX: wx,
      aiHomeY: wy,
      aiTurnDir: Math.random() < 0.5 ? 1 : -1,
      aiTargetLen: 10 + Math.floor(Math.random() * 14),
      aiArcPhase: 0,
      aiLunging: false,
      knockVx: 0,
      knockVy: 0,
      hitFlash: 0,
      wobble: Math.random() * 6.28,
    };
  }

  function findOpenSpawnSpot(minDistFromPlayer) {
    const p = state.player;
    let bestGx = 20 + Math.floor(Math.random() * (GRID - 40));
    let bestGy = 20 + Math.floor(Math.random() * (GRID - 40));
    let bestScore = -1e9;

    for (let attempt = 0; attempt < 28; attempt++) {
      const gx = 9 + Math.floor(Math.random() * (GRID - 18));
      const gy = 9 + Math.floor(Math.random() * (GRID - 18));
      let score = 0;
      if (p) {
        const dp = Math.hypot(gx - p.gx, gy - p.gy);
        if (dp < minDistFromPlayer) continue;
        score += Math.min(dp, 36) * 2;
      }
      // Prefer empty neutral neighborhoods
      let occupied = 0;
      for (let oy = -4; oy <= 4; oy += 2) {
        for (let ox = -4; ox <= 4; ox += 2) {
          const idx = gridIdx(clampGrid(gx + ox), clampGrid(gy + oy));
          if (owner[idx] !== 0 || trail[idx] !== 0) occupied++;
        }
      }
      score -= occupied * 12;
      if (score > bestScore) {
        bestScore = score;
        bestGx = gx;
        bestGy = gy;
      }
    }
    return { gx: bestGx, gy: bestGy };
  }

  // ===== WORLD COINS & LUCKY VAULTS =====
  function spawnCoinCluster(cx, cy, count, radiusCells) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const r = (0.35 + Math.random() * 0.65) * radiusCells;
      const gx = clampGrid(Math.round(cx + Math.cos(a) * r));
      const gy = clampGrid(Math.round(cy + Math.sin(a) * r));
      if (owner[gridIdx(gx, gy)] === 1) continue;
      state.worldCoins.push({
        gx,
        gy,
        x: (gx + 0.5) * CELL,
        y: (gy + 0.5) * CELL,
        val: 15,
        phase: Math.random() * 6.28,
      });
    }
  }

  function spawnStarterChoreography() {
    // Player spawns at (48, 48) gliding toward angle -0.35 (up-right).
    // Place an irresistible golden coin arc + Lucky Vault RIGHT outside starter turf!
    const cx = Math.floor(GRID * 0.5);
    const cy = Math.floor(GRID * 0.5);
    const startR = 4.5 + (cloudState.startSizeLv - 1) * 0.6;
    const vaultGx = clampGrid(Math.round(cx + startR + 2.4));
    const vaultGy = cy - 2;

    state.vaults.push({
      id: Math.random(),
      gx: vaultGx,
      gy: vaultGy,
      x: (vaultGx + 0.5) * CELL,
      y: (vaultGy + 0.5) * CELL,
      tier: 'lucky',
      phase: 0,
      starter: true,
    });

    // Golden coin bread-crumb curve guiding the player's first 2.5s loop around the starter Vault!
    const arcAngles = [-0.82, -0.55, -0.28, -0.02, 0.24, 0.50, 0.76, 1.02];
    const arcR = startR + 3.6;
    for (let i = 0; i < arcAngles.length; i++) {
      const a = arcAngles[i];
      const gx = clampGrid(Math.round(cx + Math.cos(a) * arcR));
      const gy = clampGrid(Math.round(cy + Math.sin(a) * arcR));
      if (owner[gridIdx(gx, gy)] !== 1) {
        state.worldCoins.push({
          gx,
          gy,
          x: (gx + 0.5) * CELL,
          y: (gy + 0.5) * CELL,
          val: 20,
          phase: i * 0.45,
        });
      }
    }

    // Extra coin clusters around mid-map
    const offsets = [[-14, -10], [-15, 12], [12, 15], [15, -14], [-4, -17], [2, 18]];
    for (let i = 0; i < offsets.length; i++) {
      spawnCoinCluster(cx + offsets[i][0], cy + offsets[i][1], 6, 2.6);
    }

    // Spawn 4 more Vaults (including 1 Royal Crown Chest!)
    spawnRandomVault('lucky');
    spawnRandomVault('lucky');
    spawnRandomVault('lucky');
    spawnRandomVault('crown');
  }

  function spawnRandomVault(forcedTier) {
    const p = state.player;
    let bestGx = 15 + Math.floor(Math.random() * (GRID - 30));
    let bestGy = 15 + Math.floor(Math.random() * (GRID - 30));

    for (let tries = 0; tries < 24; tries++) {
      const gx = 8 + Math.floor(Math.random() * (GRID - 16));
      const gy = 8 + Math.floor(Math.random() * (GRID - 16));
      if (owner[gridIdx(gx, gy)] === 1) continue;
      if (p && Math.hypot(gx - p.gx, gy - p.gy) < 10) continue;
      let tooClose = false;
      for (let i = 0; i < state.vaults.length; i++) {
        if (Math.hypot(gx - state.vaults[i].gx, gy - state.vaults[i].gy) < 15) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) {
        bestGx = gx;
        bestGy = gy;
        break;
      }
    }

    const tier = forcedTier || (Math.random() < 0.28 ? 'crown' : 'lucky');
    state.vaults.push({
      id: Math.random(),
      gx: bestGx,
      gy: bestGy,
      x: (bestGx + 0.5) * CELL,
      y: (bestGy + 0.5) * CELL,
      tier,
      phase: Math.random() * 6.28,
      starter: false,
    });
  }

  // ===== EXPLOSIVE COIN FOUNTAIN & JUICE FX =====
  function spawnCoinFountain(wx, wy, count, goldPerCoin, spreadSpeed) {
    const maxActive = 220;
    let actualCount = count;
    let coinVal = goldPerCoin;

    if (state.fountainCoins.length + actualCount > maxActive) {
      const avail = Math.max(12, maxActive - state.fountainCoins.length);
      coinVal = Math.max(goldPerCoin, Math.round((count * goldPerCoin) / avail));
      actualCount = avail;
    }

    const baseSpd = spreadSpeed || 240;
    for (let i = 0; i < actualCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = baseSpd * (0.3 + Math.random() * 0.95);
      state.fountainCoins.push({
        x: wx + (Math.random() - 0.5) * 18,
        y: wy + (Math.random() - 0.5) * 18,
        z: 10 + Math.random() * 20,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 240 + Math.random() * 230,
        val: coinVal,
        age: 0,
        magnetDelay: 0.16 + Math.random() * 0.36,
        spin: Math.random() * 6.28,
        bounced: false,
      });
    }
  }

  function spawnParticles(wx, wy, count, color, speed, sizeMin, sizeMax, lifeMin, lifeMax) {
    if (state.particles.length > 260) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.85);
      const life = lifeMin + Math.random() * (lifeMax - lifeMin);
      state.particles.push({
        x: wx,
        y: wy,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color,
        life,
        maxLife: life,
        shape: Math.random() < 0.4 ? 'diamond' : 'circle',
      });
    }
  }

  function spawnShockwave(wx, wy, maxR, color, lineWidth) {
    state.shockwaves.push({
      x: wx,
      y: wy,
      r: 18,
      maxR,
      color,
      lineWidth: lineWidth || 7,
      age: 0,
      dur: 0.42,
    });
  }

  function spawnPopup(wx, wy, text, color, scale) {
    state.popups.push({
      x: wx,
      y: wy,
      vy: -68,
      text,
      color: color || '#fef08a',
      scale: scale || 1,
      age: 0,
      dur: 1.15,
    });
  }

  function pushBanner(text, kind) {
    if (!ui || !ui.bannerStack) return;
    const el = document.createElement('div');
    el.className = `heist-banner ${kind || 'gold'}`;
    el.textContent = text;
    ui.bannerStack.appendChild(el);
    while (ui.bannerStack.children.length > 3) {
      ui.bannerStack.removeChild(ui.bannerStack.firstChild);
    }
    setTimeout(() => {
      el.classList.add('fade-out');
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 290);
    }, 1850);
  }

  function awardGold(amount, silent) {
    const mult = state.feverTimer > 0 ? 2 : 1;
    const gain = Math.round(amount * mult);
    state.cash += gain;
    state.runGold = state.cash;
    cloudState.bankGold += gain;
    if (!silent) {
      state.coinPillScale = Math.max(state.coinPillScale, 1.15);
    }
    return gain;
  }

  function punchCameraZoom(amount) {
    state.camZoomPunch = Math.max(state.camZoomPunch, amount);
    state.camZoom = state.baseCamZoom + state.camZoomPunch;
  }

  function worldToScreen(wx, wy) {
    return {
      x: CANVAS_W * 0.5 + (wx - state.camX) * state.camZoom,
      y: CANVAS_H * 0.5 + (wy - state.camY) * state.camZoom,
    };
  }

  function spawnFlyingCoins(wx, wy, count, cashPerCoin) {
    const maxFly = 46;
    const avail = Math.max(0, maxFly - state.flyingCoins.length);
    const n = Math.min(count, avail);
    const overflow = count - n;
    if (overflow > 0 && cashPerCoin > 0) {
      awardGold(overflow * cashPerCoin, true);
    }
    if (n <= 0) return;

    const pt = worldToScreen(wx, wy);
    const sx0 = Math.max(40, Math.min(CANVAS_W - 40, pt.x));
    const sy0 = Math.max(110, Math.min(CANVAS_H - 120, pt.y));
    const tx = HUD_COIN_TARGET_X;
    const ty = HUD_COIN_TARGET_Y;

    for (let i = 0; i < n; i++) {
      const spreadX = (Math.random() - 0.5) * 64;
      const spreadY = (Math.random() - 0.5) * 64;
      const sx = sx0 + spreadX;
      const sy = sy0 + spreadY;
      const mx = (sx + tx) * 0.5;
      const my = (sy + ty) * 0.5;
      const bend = (i % 2 === 0 ? 1 : -1) * (95 + Math.random() * 140);
      const dx = tx - sx;
      const dy = ty - sy;
      const len = Math.hypot(dx, dy) || 1;
      const cx = mx - (dy / len) * bend;
      const cy = my + (dx / len) * bend - (55 + Math.random() * 75);

      state.flyingCoins.push({
        sx,
        sy,
        cx,
        cy,
        tx,
        ty,
        val: cashPerCoin,
        age: -(i * 0.032),
        dur: 0.46 + Math.random() * 0.22,
        spin: Math.random() * 6.28,
        size: 10 + Math.random() * 3,
      });
    }
  }

  function pushTicker(text, kind) {
    state.tickerText = text;
    state.tickerKind = kind || 'info';
    state.tickerTimer = 0;
    if (ui?.arenaTickerText) {
      ui.arenaTickerText.textContent = text;
    }
    if (ui?.arenaTicker) {
      ui.arenaTicker.className = `arena-ticker ${state.tickerKind}`;
      void ui.arenaTicker.offsetWidth;
      ui.arenaTicker.classList.add('tick-pop');
    }
  }

  function emitAmbientTicker() {
    let leader = null;
    let openBot = null;
    for (let i = 1; i < state.entities.length; i++) {
      const e = state.entities[i];
      if (!e || !e.alive) continue;
      if (!leader || e.cellCount > leader.cellCount) leader = e;
      if (!e.isPlayer && e.trailCells.length >= 3 && !openBot) openBot = e;
    }
    const pool = [];
    if (leader) {
      const pct = ((leader.cellCount / TOTAL_CELLS) * 100).toFixed(1);
      pool.push({ t: `👑 ${leader.name} leads with ${pct}% turf!`, k: 'info' });
    }
    if (openBot) {
      pool.push({ t: `🎯 ${openBot.name}'s trail is WIDE OPEN!`, k: 'kill' });
    }
    if (state.revengeTarget) {
      pool.push({ t: `⚔️ ${state.revengeTarget} holds your 2× REVENGE!`, k: 'kill' });
    }
    if (state.vaults.length > 0) {
      const hasCrown = state.vaults.some(v => v.tier === 'crown');
      pool.push({ t: hasCrown ? '👑 Royal Crown Vault active in arena!' : '🔓 Lucky Vault ready to crack!', k: 'fever' });
    }
    if (pool.length > 0) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      pushTicker(pick.t, pick.k);
    }
  }

  function triggerHeistFever() {
    state.feverCharge = 0;
    state.feverTimer = Math.max(state.feverTimer, FEVER_DURATION);
    punchCameraZoom(0.11);
    state.shake = Math.max(state.shake, 13);
    state.flashColor = '#fde047';
    state.flashAlpha = 0.28;

    SFX.fever();
    try { lib.haptics.play('heavy'); } catch (_) {}

    const p = state.player;
    if (p && p.alive) {
      spawnShockwave(p.x, p.y, 280, '#fde047', 11);
      spawnShockwave(p.x, p.y, 200, '#f43f5e', 8);
      spawnParticles(p.x, p.y, 36, '#fde047', 340, 4, 10, 0.35, 0.85);
      spawnPopup(p.x, p.y - 46, '🔥 HEIST FEVER!! 2×', '#fde047', 1.42);
    }

    pushBanner('🔥 HEIST FEVER! +25% SPEED · 2× CASH!', 'fever');
    pushTicker('🔥 YOU triggered HEIST FEVER!', 'fever');
    updateBuffStripUI();
    updateHudUI();
  }

  function addFeverCharge(amount) {
    if (state.feverTimer > 0) return;
    state.feverCharge = Math.min(100, state.feverCharge + amount);
    if (state.feverCharge >= 100) {
      triggerHeistFever();
    }
  }

  function registerComboHit(kind, wx, wy, feverGain) {
    state.comboCount++;
    state.comboTimer = COMBO_DECAY;
    state.comboPopScale = 1.34;
    SFX.comboChime(state.comboCount);
    addFeverCharge(feverGain);

    if (state.comboCount >= 2) {
      let tag = '';
      if (state.comboCount === 2) tag = 'DOUBLE HEIST!! x2';
      else if (state.comboCount === 3) tag = 'TRIPLE HEIST!! x3';
      else if (state.comboCount === 4) tag = 'QUAD HEIST!! x4';
      else tag = `🔥 x${state.comboCount} FRENZY!!`;
      spawnPopup(wx, wy - 64, tag, state.comboCount >= 5 ? '#fda4af' : '#fde047', state.comboCount >= 5 ? 1.38 : 1.22);
    }

    checkMicroQuest('combo', state.comboCount);
  }

  function buildActiveQuest() {
    const p = state.player;
    const curPct = p ? (p.cellCount / TOTAL_CELLS) * 100 : 0;
    const def = MICRO_QUESTS[state.questIdx % MICRO_QUESTS.length];
    state.questProgress = 0;
    state.activeQuest = def.build(state.questLoop, curPct);
    updateMicroQuestUI();
  }

  function updateMicroQuestUI() {
    if (!ui?.mqText || !ui?.mqProgress || !state.activeQuest) return;
    const q = state.activeQuest;
    const p = state.player;
    const curPct = p ? (p.cellCount / TOTAL_CELLS) * 100 : 0;

    let ratio = 0;
    if (q.type === 'turf' || q.type === 'turf_big') {
      ratio = Math.min(1, curPct / Math.max(0.1, q.target));
    } else if (q.type === 'combo') {
      ratio = Math.min(1, state.comboCount / Math.max(1, q.target));
    } else {
      ratio = Math.min(1, state.questProgress / Math.max(1, q.target));
    }

    ui.mqText.textContent = q.label;
    ui.mqProgress.style.width = `${Math.round(ratio * 100)}%`;
    if (ui.microQuestBar) {
      ui.microQuestBar.classList.toggle('cleared', state.questFlashTimer > 0);
    }
  }

  function completeActiveQuest() {
    const q = state.activeQuest;
    const p = state.player;
    if (!q || !p) return;

    SFX.questClear();
    haptic('success');
    state.questFlashTimer = 0.65;

    if (q.rewardKind === 'fever') {
      triggerHeistFever();
      spawnFlyingCoins(p.x, p.y, 8, 20);
      pushBanner('✅ QUEST CLEAR! 🔥 INSTANT HEIST FEVER!', 'fever');
    } else if (q.rewardKind === 'shield_cash') {
      p.shieldActive = true;
      p.shieldRegenCells = 0;
      SFX.shieldReady();
      spawnShockwave(p.x, p.y, 175, '#38bdf8', 8);
      const count = 10;
      spawnFlyingCoins(p.x, p.y, count, Math.max(10, Math.round(q.reward / count)));
      pushBanner(`✅ QUEST CLEAR! 🛡️ SHIELD + $${q.reward}!`, 'clutch');
    } else if (q.rewardKind === 'crown') {
      spawnShockwave(p.x, p.y, 260, '#facc15', 10);
      const count = 14;
      spawnFlyingCoins(p.x, p.y, count, Math.max(15, Math.round(q.reward / count)));
      pushBanner(`👑 CROWN QUEST CLEAR! +$${q.reward}!`, 'evo');
    } else {
      const count = 10;
      spawnFlyingCoins(p.x, p.y, count, Math.max(10, Math.round(q.reward / count)));
      pushBanner(`✅ QUEST CLEAR! +$${q.reward}!`, 'gold');
    }

    pushTicker(`🎯 YOU cleared a Quest (+$${q.reward})!`, 'gold');

    state.questIdx++;
    if (state.questIdx >= MICRO_QUESTS.length) {
      state.questIdx = 0;
      state.questLoop++;
    }
    buildActiveQuest();
  }

  function checkMicroQuest(eventType, value) {
    const q = state.activeQuest;
    if (!q || state.phase !== 'PLAYING') return;

    if ((q.type === 'turf' || q.type === 'turf_big') && eventType === 'turf') {
      if (value >= q.target) {
        completeActiveQuest();
      } else {
        updateMicroQuestUI();
      }
    } else if (q.type === 'slice' && eventType === 'slice') {
      state.questProgress += value || 1;
      if (state.questProgress >= q.target) {
        completeActiveQuest();
      } else {
        updateMicroQuestUI();
      }
    } else if (q.type === 'vault' && eventType === 'vault') {
      state.questProgress += value || 1;
      if (state.questProgress >= q.target) {
        completeActiveQuest();
      } else {
        updateMicroQuestUI();
      }
    } else if (q.type === 'combo' && eventType === 'combo') {
      if (value >= q.target) {
        completeActiveQuest();
      } else {
        updateMicroQuestUI();
      }
    }
  }

  function selectBountyTarget() {
    const p = state.player;
    if (!p || !p.alive) {
      state.bountyTargetId = 0;
      return null;
    }

    let revengeBot = null;
    let exposedBot = null;
    let exposedDist = 1e9;
    let topTurfBot = null;

    for (let i = 2; i < state.entities.length; i++) {
      const bot = state.entities[i];
      if (!bot || !bot.alive) continue;
      if (state.revengeTarget && bot.name === state.revengeTarget) {
        revengeBot = bot;
      }
      if (bot.trailCells.length >= 2) {
        const d = Math.hypot(bot.gx - p.gx, bot.gy - p.gy);
        if (d < 28 && d < exposedDist) {
          exposedDist = d;
          exposedBot = bot;
        }
      }
      if (!topTurfBot || bot.cellCount > topTurfBot.cellCount) {
        topTurfBot = bot;
      }
    }

    const chosen = revengeBot || exposedBot || topTurfBot;
    state.bountyTargetId = chosen ? chosen.id : 0;
    return chosen;
  }

  function computeNearMissText() {
    const p = state.player;
    const playerPct = Math.max(state.peakPct, p ? (p.cellCount / TOTAL_CELLS) * 100 : 0);
    const ranked = [];
    for (let i = 1; i < state.entities.length; i++) {
      const e = state.entities[i];
      if (!e) continue;
      const pct = e.isPlayer ? playerPct : (e.cellCount / TOTAL_CELLS) * 100;
      if (e.isPlayer || e.alive) ranked.push({ isPlayer: e.isPlayer, name: e.name, pct });
    }
    ranked.sort((a, b) => b.pct - a.pct);
    const myIdx = ranked.findIndex(r => r.isPlayer);
    if (myIdx > 0) {
      const gapToFirst = Math.max(0.1, ranked[0].pct - playerPct);
      if (gapToFirst <= 12.0) {
        return `🔥 SO CLOSE! ONLY ${gapToFirst.toFixed(1)}% FROM #1!`;
      }
      const gapNext = Math.max(0.1, ranked[myIdx - 1].pct - playerPct);
      return `🔥 SO CLOSE! ONLY ${gapNext.toFixed(1)}% FROM #${myIdx}!`;
    }
    const nextRank = RANKS[state.rankIdx + 1];
    if (nextRank) {
      const gapRank = Math.max(0.1, nextRank.minPct - playerPct);
      return `👑 #1 IN ARENA · ONLY ${gapRank.toFixed(1)}% FROM ${nextRank.name}!`;
    }
    return `👑 #1 TURF GOD · ${playerPct.toFixed(1)}% EMPIRE!`;
  }

  // ===== VAULT CRACKING & POWER-UPS =====
  function crackVault(vault, byPlayer) {
    const isCrown = vault.tier === 'crown';
    if (byPlayer) {
      state.vaultsCracked++;
      const coinCount = isCrown ? 75 : 50;
      const perCoin = isCrown ? 14 : 10;
      const flyCount = isCrown ? 14 : 10;
      const flyPerCoin = isCrown ? 25 : 15;
      spawnCoinFountain(vault.x, vault.y, coinCount, perCoin, isCrown ? 310 : 265);
      spawnFlyingCoins(vault.x, vault.y, flyCount, flyPerCoin);
      spawnShockwave(vault.x, vault.y, isCrown ? 260 : 210, isCrown ? '#e879f9' : '#fde047', 10);
      spawnParticles(vault.x, vault.y, 34, isCrown ? '#e879f9' : '#fbbf24', 320, 4, 10, 0.35, 0.78);
      spawnParticles(vault.x, vault.y, 18, '#ffffff', 250, 3, 7, 0.25, 0.55);

      punchCameraZoom(isCrown ? 0.10 : 0.08);
      state.shake = Math.max(state.shake, isCrown ? 13 : 10);
      state.flashColor = isCrown ? '#e879f9' : '#fde047';
      state.flashAlpha = 0.22;

      const p = state.player;
      SFX.vault(isCrown);
      haptic('success');

      addFeverCharge(20);

      let label = '';
      if (isCrown) {
        if (state.feverTimer <= 0) {
          triggerHeistFever();
        } else {
          state.feverTimer = Math.max(state.feverTimer, FEVER_DURATION);
        }
        if (state.turboStacks < 4) {
          state.turboStacks++;
          label = `👑 CROWN CHEST! 🔥 HEIST FEVER + ⚡ TURBO x${state.turboStacks}!`;
        } else {
          const bonus = awardGold(400, false);
          label = `👑 CROWN CHEST! 🔥 HEIST FEVER + $${bonus}!`;
        }
        spawnPopup(vault.x, vault.y - 26, '👑 CROWN HEIST!', '#f5d0fe', 1.35);
      } else {
        if (!p.shieldActive && Math.random() < 0.35) {
          p.shieldActive = true;
          p.shieldRegenCells = 0;
          SFX.shieldReady();
          spawnShockwave(p.x, p.y, 150, '#38bdf8', 7);
          label = '🔓 VAULT CRACKED! 🛡️ SHIELD RECHARGED!';
        } else {
          const pool = ['jackpot'];
          if (state.turboStacks < 4) pool.push('turbo');
          if (state.magnetStacks < 4) pool.push('magnet');

          const pick = pool[Math.floor(Math.random() * pool.length)];
          if (pick === 'turbo') {
            state.turboStacks = Math.min(4, state.turboStacks + 1);
            label = `🔓 VAULT CRACKED! ⚡ TURBO +5% (x${state.turboStacks}) · +20% FEVER`;
          } else if (pick === 'magnet') {
            state.magnetStacks++;
            label = `🔓 VAULT CRACKED! 🧲 MEGA MAGNET (x${state.magnetStacks}) · +20% FEVER`;
          } else {
            spawnFlyingCoins(vault.x, vault.y, 8, 32);
            label = '🔓 VAULT JACKPOT! 💰 +$250 · +20% FEVER!';
          }
        }
        spawnPopup(vault.x, vault.y - 24, '🔓 VAULT CRACKED!', '#fef08a', 1.25);
      }
      const estVaultGold = (coinCount * perCoin + flyCount * flyPerCoin) * (state.feverTimer > 0 ? 2 : 1);
      pushTicker(`💰 YOU cracked a ${isCrown ? 'Crown ' : ''}Vault (+$${estVaultGold.toLocaleString()})!`, 'gold');
      pushBanner(label, isCrown ? 'evo' : 'gold');
      checkMicroQuest('vault', 1);
      updateDashButtonUI();
      updateBuffStripUI();
    } else {
      spawnShockwave(vault.x, vault.y, 140, '#fbbf24', 6);
      spawnParticles(vault.x, vault.y, 16, '#fbbf24', 220, 3, 7, 0.25, 0.55);
    }
  }

  // ===== CAPTURE COMPLETION & RANK EVOLUTION =====
  function completeLoopCapture(entity, entryGx, entryGy) {
    if (entity.trailCells.length === 0) return;

    const prevCounts = new Int32Array(state.entities.length);
    for (let i = 1; i < state.entities.length; i++) {
      prevCounts[i] = state.entities[i]?.cellCount || 0;
    }

    const res = runFloodFillCapture(entity.id, entity.trailCells, entryGx, entryGy, state.time);
    entity.trailCells.length = 0;
    recountAllTurf();

    // Check if any entity was completely annexed (0 cells left!)
    for (let i = 1; i < state.entities.length; i++) {
      const target = state.entities[i];
      if (target && target.alive && prevCounts[i] > 0 && target.cellCount === 0) {
        if (target.isPlayer && target.shieldActive) {
          paintCircleTurf(1, target.gx, target.gy, 2.2, true);
          recountAllTurf();
          triggerPlayerShieldShatter(entity);
        } else {
          eliminateEntity(target, entity, 'ANNEXED');
        }
      }
    }

    // Check Vaults captured inside new territory
    for (let i = state.vaults.length - 1; i >= 0; i--) {
      const v = state.vaults[i];
      if (owner[gridIdx(v.gx, v.gy)] === entity.id) {
        state.vaults.splice(i, 1);
        crackVault(v, entity.isPlayer);
      }
    }

    if (entity.isPlayer && res.totalNew > 0) {
      const pctGain = (res.totalNew / TOTAL_CELLS) * 100;
      const curPct = (entity.cellCount / TOTAL_CELLS) * 100;

      // Vacuum any world coins inside player's newly captured turf
      for (let i = state.worldCoins.length - 1; i >= 0; i--) {
        const c = state.worldCoins[i];
        if (owner[gridIdx(c.gx, c.gy)] === 1) {
          state.worldCoins.splice(i, 1);
          spawnCoinFountain(c.x, c.y, 2, Math.round(c.val * 0.8), 160);
        }
      }

      // Coin fountain + physical HUD flying coins scaled to capture size
      const fountainN = Math.min(42, Math.max(6, Math.round(res.totalNew * 0.36)));
      const coinVal = res.stolenCount > 10 ? 12 : 8;
      const flyN = Math.min(12, Math.max(4, Math.round(res.totalNew * 0.10)));
      const flyVal = Math.max(6, Math.round((res.totalNew * 1.4) / flyN));
      spawnCoinFountain(entity.x, entity.y, fountainN, coinVal, res.totalNew > 80 ? 275 : 210);
      spawnFlyingCoins(entity.x, entity.y, flyN, flyVal);
      spawnShockwave(entity.x, entity.y, Math.min(240, 85 + res.totalNew * 0.9), '#fde047', 7);
      spawnParticles(entity.x, entity.y, Math.min(28, 8 + Math.floor(res.totalNew * 0.2)), '#fef08a', 240, 3, 8, 0.25, 0.6);

      SFX.capture(res.totalNew, pctGain);
      haptic(pctGain >= 4 || res.totalNew >= 45 ? 'success' : 'tap');
      state.shake = Math.max(state.shake, Math.min(9, 2.5 + res.totalNew * 0.04));

      // Continuous combo & Fever charge for meaningful loop banks (>= 1.2%)
      if (pctGain >= 1.2) {
        const feverAdd = Math.min(25, Math.max(12, Math.round(12 + (pctGain - 1.2) * 3.8)));
        registerComboHit('capture', entity.x, entity.y, feverAdd);
      }

      const estGold = (fountainN * coinVal + flyN * flyVal) * (state.feverTimer > 0 ? 2 : 1);
      if (pctGain >= 2.6 || res.totalNew >= 110) {
        punchCameraZoom(0.09);
        spawnShockwave(entity.x, entity.y, 260, '#f43f5e', 8);
        spawnPopup(entity.x, entity.y - 32, `MEGA BANK +${pctGain.toFixed(1)}%!`, '#fde047', 1.32);
        pushBanner(`🔥 MEGA HEIST! +${pctGain.toFixed(1)}% TURF!`, 'gold');
        pushTicker(`🔥 YOU banked a MEGA +${pctGain.toFixed(1)}% loop!`, 'gold');
      } else {
        spawnPopup(entity.x, entity.y - 30, `+${pctGain.toFixed(1)}% TURF! +$${estGold}`, '#fef08a', res.totalNew >= 55 ? 1.2 : 1.0);
      }

      // Shield regeneration: capture 10% new turf restores Golden Shield
      if (!entity.shieldActive) {
        entity.shieldRegenCells += res.totalNew;
        if (entity.shieldRegenCells >= SHIELD_REGEN_CELLS) {
          entity.shieldActive = true;
          entity.shieldRegenCells = 0;
          SFX.shieldReady();
          haptic('success');
          spawnShockwave(entity.x, entity.y, 150, '#38bdf8', 7);
          pushBanner('🛡️ GOLDEN SHIELD RESTORED!', 'clutch');
        }
      }

      // Track peak % and check Avatar Evolution Rank Up
      if (curPct > state.peakPct) {
        state.peakPct = curPct;
        const newRankIdx = getRankIdxForPct(state.peakPct);
        if (newRankIdx > state.rankIdx) {
          state.rankIdx = newRankIdx;
          const rank = RANKS[state.rankIdx];
          SFX.rankUp();
          haptic('success');
          punchCameraZoom(0.09);
          spawnShockwave(entity.x, entity.y, 240, '#facc15', 10);
          spawnParticles(entity.x, entity.y, 32, '#fde047', 290, 4, 9, 0.35, 0.8);
          pushBanner(`${rank.icon} EVOLVED: ${rank.name}!`, 'evo');
        }
      }

      checkMicroQuest('turf', curPct);

      // Pop Turf HUD
      if (ui?.turfPill) {
        ui.turfPill.classList.remove('pop');
        void ui.turfPill.offsetWidth;
        ui.turfPill.classList.add('pop');
        setTimeout(() => ui?.turfPill?.classList.remove('pop'), 150);
      }
    }
  }

  // ===== COMBAT, 2-HIT GOLDEN SHIELD & ELIMINATIONS =====
  function triggerPlayerShieldShatter(attacker) {
    const p = state.player;
    p.shieldActive = false;
    p.shieldRegenCells = 0;
    p.invulnTimer = 1.35;
    state.slowMoTimer = 0.28;
    state.shake = 16;
    state.flashColor = '#38bdf8';
    state.flashAlpha = 0.38;

    // Knock back attacking rival sharply away from player's trail!
    if (attacker && attacker.alive) {
      const ang = Math.atan2(attacker.y - p.y, attacker.x - p.x);
      attacker.knockVx = Math.cos(ang) * 580;
      attacker.knockVy = Math.sin(ang) * 580;
      attacker.angle = ang;
      attacker.targetAngle = ang;
      attacker.aiState = 'RETURN';
      attacker.aiTimer = 1.2;
      attacker.aiLunging = false;
      attacker.hitFlash = 0.35;
    }

    spawnShockwave(p.x, p.y, 240, '#38bdf8', 11);
    spawnShockwave(p.x, p.y, 175, '#fde047', 7);
    spawnParticles(p.x, p.y, 32, '#7dd3fc', 360, 5, 11, 0.35, 0.85);
    spawnParticles(p.x, p.y, 20, '#fef08a', 310, 4, 9, 0.3, 0.75);
    spawnPopup(p.x, p.y - 36, '🛡️ CLUTCH SAVE!!', '#7dd3fc', 1.35);

    SFX.shieldShatter();
    haptic('thud');
    pushBanner('🛡️ SHIELD SHATTERED · CLUTCH SAVE!! SPRINT HOME!', 'clutch');
  }

  function clearEntityFromGrid(entityId) {
    for (let i = 0; i < TOTAL_CELLS; i++) {
      if (owner[i] === entityId) owner[i] = 0;
      if (trail[i] === entityId) trail[i] = 0;
    }
  }

  function eliminateEntity(victim, attacker, reason) {
    if (!victim || !victim.alive) return;

    if (victim.isPlayer) {
      if (victim.dashTimer > 0 || victim.invulnTimer > 0) return;
      if (victim.shieldActive) {
        triggerPlayerShieldShatter(attacker);
        return;
      }
      // Player defeated
      victim.alive = false;
      state.phase = 'DYING';
      state.deathDelayTimer = 0.62;
      state.killedByName = (attacker && !attacker.isPlayer) ? attacker.name : null;
      state.revengeTarget = state.killedByName;
      state.nearMissText = computeNearMissText();
      state.comboCount = 0;
      state.comboTimer = 0;
      state.deathCause = attacker
        ? `Trail sliced by ${attacker.name}`
        : (reason || 'Eliminated in arena');
      state.hitStopTimer = 0.075;
      state.shake = 18;
      state.flashColor = '#ef4444';
      state.flashAlpha = 0.42;

      spawnShockwave(victim.x, victim.y, 240, '#ef4444', 10);
      spawnParticles(victim.x, victim.y, 44, '#fbbf24', 340, 5, 12, 0.4, 0.9);
      spawnParticles(victim.x, victim.y, 28, '#ef4444', 280, 4, 9, 0.35, 0.8);

      SFX.death();
      haptic('error');

      // Snapshot turf before clearing player's cells for Share Card
      captureEmpireSnapshot();
      for (let i = 0; i < victim.trailCells.length; i++) {
        const idx = victim.trailCells[i];
        if (trail[idx] === 1) trail[idx] = 0;
      }
      victim.trailCells.length = 0;
      return;
    }

    // Rival bot eliminated
    victim.alive = false;
    victim.respawnTimer = 2.6 + Math.random() * 1.4;
    victim.trailCells.length = 0;

    // Burst particles in victim's color
    spawnShockwave(victim.x, victim.y, 210, victim.palette.top, 9);
    spawnParticles(victim.x, victim.y, 30, victim.palette.top, 310, 4, 10, 0.3, 0.75);
    spawnParticles(victim.x, victim.y, 16, '#ffffff', 250, 3, 7, 0.22, 0.52);

    clearEntityFromGrid(victim.id);
    recountAllTurf();

    if (attacker && attacker.isPlayer) {
      const isRevenge = Boolean(state.revengeTarget && victim.name === state.revengeTarget);
      const isBounty = victim.id === state.bountyTargetId;
      if (isRevenge) state.revengeTarget = null;

      state.kills++;
      cloudState.totalKills++;
      state.hitStopTimer = 0.065;
      punchCameraZoom(isRevenge ? 0.12 : 0.10);
      state.shake = isRevenge ? 17 : 14;
      state.flashColor = isRevenge ? '#f43f5e' : '#fde047';
      state.flashAlpha = 0.26;

      // Dual neon shockwave ring on rival slice
      spawnShockwave(victim.x, victim.y, 275, '#fde047', 8);

      // Refund 2.5s off Dash Shield cooldown on rival kill
      state.player.dashCooldownTimer = Math.max(0, state.player.dashCooldownTimer - 2.5);
      updateDashButtonUI();

      // Split total kill bounty across arena fountain + physical HUD flying coins
      let baseBounty = 1500 + (isBounty ? 150 : 0);
      if (isRevenge) baseBounty *= 2;
      const flyN = isRevenge ? 16 : 12;
      const flyShare = Math.round(baseBounty * 0.28);
      const flyPerCoin = Math.max(15, Math.round(flyShare / flyN));
      const fountainShare = Math.max(400, baseBounty - flyN * flyPerCoin);
      const perCoin = Math.max(6, Math.round(fountainShare / 80));

      spawnCoinFountain(victim.x, victim.y, 80, perCoin, 310);
      spawnFlyingCoins(victim.x, victim.y, flyN, flyPerCoin);

      SFX.kill();
      haptic('thud');
      setTimeout(() => haptic('success'), 75);

      registerComboHit('slice', victim.x, victim.y, 28);

      const shownBounty = baseBounty * (state.feverTimer > 0 ? 2 : 1);
      if (isRevenge) {
        spawnPopup(victim.x, victim.y - 32, `⚔️ REVENGE 2×! +$${shownBounty.toLocaleString()}`, '#fde047', 1.42);
        pushBanner(`⚔️ REVENGE ON ${victim.name.toUpperCase()}! 2× +$${shownBounty.toLocaleString()}`, 'kill');
        pushTicker(`⚔️ YOU avenged ${victim.name} (2×)!`, 'kill');
      } else {
        spawnPopup(victim.x, victim.y - 32, `SLICE! +$${shownBounty.toLocaleString()}`, '#fecaca', 1.32);
        pushBanner(`💀 SLICED ${victim.name.toUpperCase()}! +$${shownBounty.toLocaleString()}`, 'kill');
        pushTicker(`💀 YOU sliced ${victim.name}!`, 'kill');
      }

      checkMicroQuest('slice', 1);
    } else {
      spawnCoinCluster(victim.gx, victim.gy, 5, 2.2);
      if (attacker && attacker.name) {
        pushTicker(`👑 ${attacker.name} sliced ${victim.name}!`, 'info');
      }
    }
  }

  // ===== DASH SHIELD ACTION =====
  function activateDashShield() {
    if (state.phase !== 'PLAYING') return;
    const p = state.player;
    if (!p || !p.alive) return;
    if (p.dashCooldownTimer > 0 || p.dashTimer > 0) return;

    SFX.unlock();
    p.dashTimer = 1.1;
    p.invulnTimer = Math.max(p.invulnTimer, 1.15);
    p.dashCooldownTimer = getBaseDashCooldown();
    state.shake = Math.max(state.shake, 7);
    state.flashColor = '#38bdf8';
    state.flashAlpha = 0.16;

    spawnShockwave(p.x, p.y, 175, '#38bdf8', 9);
    spawnParticles(p.x, p.y, 24, '#fde047', 280, 4, 9, 0.22, 0.55);
    spawnPopup(p.x, p.y - 30, '⚡ DASH SHIELD!', '#7dd3fc', 1.18);

    SFX.dash();
    haptic('tap');
    updateDashButtonUI();
  }

  function getDashCooldownForLevel(lv) {
    const cfgCd = Number(getCfg().dashCooldown) || DEFAULT_CONFIG.dashCooldown;
    return Math.max(4.2, cfgCd - (lv - 1) * 0.825);
  }

  function getBaseDashCooldown() {
    return getDashCooldownForLevel(cloudState.dashCdLv);
  }

  function getMagnetRadius() {
    const feverBonus = state.feverTimer > 0 ? 185 : 0;
    return 130 + (cloudState.magnetLv - 1) * 42 + state.magnetStacks * 95 + feverBonus;
  }

  // ===== MOVEMENT & 4-CONNECTED STEPPING =====
  function stepEntityGridCell(entity, gx, gy) {
    const idx = gridIdx(gx, gy);

    // 1. Check enemy trail collision
    const tOwner = trail[idx];
    if (tOwner !== 0 && tOwner !== entity.id) {
      const victim = state.entities[tOwner];
      if (victim && victim.alive) {
        // If victim is Player with Dash or Invuln, bounce the attacker away without breaking player's trail!
        if (victim.isPlayer && (victim.dashTimer > 0 || victim.invulnTimer > 0)) {
          const ang = Math.atan2(entity.y - victim.y, entity.x - victim.x);
          entity.knockVx = Math.cos(ang) * 420;
          entity.knockVy = Math.sin(ang) * 420;
          spawnParticles((gx + 0.5) * CELL, (gy + 0.5) * CELL, 8, '#7dd3fc', 180, 3, 6, 0.15, 0.35);
          return false;
        }
        eliminateEntity(victim, entity, 'SLICED');
        // If victim survived via Golden Shield, stop stepping attacker onto player's trail
        if (victim.alive) return false;
      }
    }

    // 2. Check own turf re-entry vs expanding trail
    if (owner[idx] === entity.id) {
      if (entity.trailCells.length > 0) {
        completeLoopCapture(entity, gx, gy);
      }
    } else {
      // Outside own territory: add to trail if not already our trail
      if (trail[idx] !== entity.id) {
        // Protect player's trail if invincible
        if (trail[idx] === 1 && state.player && (state.player.dashTimer > 0 || state.player.invulnTimer > 0)) {
          return false;
        }
        trail[idx] = entity.id;
        entity.trailCells.push(idx);
      }
    }
    return true;
  }

  function updateEntityMovement(entity, dt) {
    if (!entity.alive) return;

    const speedMult = Number(getCfg().gameSpeed) || 1.0;
    let speed = entity.isPlayer ? 252 * speedMult : (232 + (entity.id % 4) * 8) * speedMult;

    if (entity.isPlayer) {
      speed *= 1 + Math.min(4, state.turboStacks) * 0.05;
      if (state.feverTimer > 0) {
        speed *= 1.25;
      }
      if (entity.dashTimer > 0) {
        speed *= 1.88;
        entity.dashTimer = Math.max(0, entity.dashTimer - dt);
        entity.afterimageAccum += dt;
        if (entity.afterimageAccum >= 0.032) {
          entity.afterimageAccum = 0;
          state.afterimages.push({
            x: entity.x,
            y: entity.y,
            angle: entity.angle,
            life: 0.24,
            maxLife: 0.24,
            scale: RANKS[state.rankIdx].scale,
          });
        }
      }
      if (entity.dashCooldownTimer > 0 && entity.dashTimer <= 0) {
        entity.dashCooldownTimer = Math.max(0, entity.dashCooldownTimer - dt);
      }
    } else if (entity.style === 'hunter' && entity.aiLunging) {
      speed *= 1.14;
    }

    if (entity.invulnTimer > 0) entity.invulnTimer = Math.max(0, entity.invulnTimer - dt);
    if (entity.hitFlash > 0) entity.hitFlash = Math.max(0, entity.hitFlash - dt);

    // Smooth responsive steering
    const turnRate = entity.isPlayer ? (entity.dashTimer > 0 ? 14.5 : 11.8) : 6.8;
    // Anti-180 snap protection for silky U-turns when trailing outside turf
    let desired = entity.targetAngle;
    if (entity.trailCells.length > 0) {
      const diff = wrapAngle(desired - entity.angle);
      if (Math.abs(diff) > 2.75) {
        desired = wrapAngle(entity.angle + (diff >= 0 ? 2.2 : -2.2));
      }
    }
    entity.angle = moveAngleTowards(entity.angle, desired, turnRate * dt);

    // Apply knockback decay
    entity.knockVx *= Math.pow(0.008, dt);
    entity.knockVy *= Math.pow(0.008, dt);

    const vx = Math.cos(entity.angle) * speed + entity.knockVx;
    const vy = Math.sin(entity.angle) * speed + entity.knockVy;

    let nx = entity.x + vx * dt;
    let ny = entity.y + vy * dt;

    // Smooth wall slide (NEVER cheap instant wall death!)
    const pad = CELL * 0.48;
    if (nx < pad) {
      nx = pad;
      if (!entity.isPlayer) entity.targetAngle = wrapAngle(Math.PI - entity.angle);
    } else if (nx > WORLD - pad) {
      nx = WORLD - pad;
      if (!entity.isPlayer) entity.targetAngle = wrapAngle(Math.PI - entity.angle);
    }
    if (ny < pad) {
      ny = pad;
      if (!entity.isPlayer) entity.targetAngle = wrapAngle(-entity.angle);
    } else if (ny > WORLD - pad) {
      ny = WORLD - pad;
      if (!entity.isPlayer) entity.targetAngle = wrapAngle(-entity.angle);
    }

    entity.x = nx;
    entity.y = ny;
    entity.wobble += dt * (entity.dashTimer > 0 ? 18 : (entity.aiLunging ? 15 : 9));

    // 4-connected stepping from (entity.gx, entity.gy) to (newGx, newGy) so trails NEVER have diagonal gaps!
    const newGx = clampGrid(Math.floor(entity.x / CELL));
    const newGy = clampGrid(Math.floor(entity.y / CELL));
    let cx = entity.gx;
    let cy = entity.gy;
    let guard = 0;

    while ((cx !== newGx || cy !== newGy) && guard < 12 && entity.alive) {
      guard++;
      if (Math.abs(newGx - cx) >= Math.abs(newGy - cy)) {
        cx += Math.sign(newGx - cx);
      } else {
        cy += Math.sign(newGy - cy);
      }
      const ok = stepEntityGridCell(entity, cx, cy);
      if (!ok) break;
    }

    entity.gx = newGx;
    entity.gy = newGy;
  }

  // ===== SMART BOT AI =====
  function findNearestOwnCell(entity) {
    // Fast radial sampling search around entity
    let bestD2 = 1e12;
    let bestGx = Math.floor(entity.aiHomeX / CELL);
    let bestGy = Math.floor(entity.aiHomeY / CELL);

    const step = 2;
    const minX = clampGrid(entity.gx - 28);
    const maxX = clampGrid(entity.gx + 28);
    const minY = clampGrid(entity.gy - 28);
    const maxY = clampGrid(entity.gy + 28);

    for (let gy = minY; gy <= maxY; gy += step) {
      const row = gy * GRID;
      for (let gx = minX; gx <= maxX; gx += step) {
        if (owner[row + gx] === entity.id) {
          const dx = gx - entity.gx;
          const dy = gy - entity.gy;
          const d2 = dx * dx + dy * dy;
          if (d2 < bestD2) {
            bestD2 = d2;
            bestGx = gx;
            bestGy = gy;
          }
        }
      }
    }
    return { x: (bestGx + 0.5) * CELL, y: (bestGy + 0.5) * CELL };
  }

  function updateBotAI(bot, dt) {
    if (!bot.alive) {
      bot.aiLunging = false;
      bot.respawnTimer -= dt;
      if (bot.respawnTimer <= 0) {
        const spot = findOpenSpawnSpot(18);
        const radius = 3.2;
        paintCircleTurf(bot.id, spot.gx, spot.gy, radius, true);
        bot.x = (spot.gx + 0.5) * CELL;
        bot.y = (spot.gy + 0.5) * CELL;
        bot.gx = spot.gx;
        bot.gy = spot.gy;
        bot.aiHomeX = bot.x;
        bot.aiHomeY = bot.y;
        bot.angle = Math.random() * Math.PI * 2;
        bot.targetAngle = bot.angle;
        bot.trailCells.length = 0;
        bot.alive = true;
        bot.invulnTimer = 1.0;
        bot.aiState = 'EXPAND';
        bot.aiTimer = 0.9 + Math.random() * 1.1;
        bot.aiLunging = false;
        recountAllTurf();
      }
      return;
    }

    bot.aiLunging = false;
    const inOwnTurf = owner[gridIdx(bot.gx, bot.gy)] === bot.id;
    if (inOwnTurf) {
      bot.aiHomeX = bot.x;
      bot.aiHomeY = bot.y;
    }

    bot.aiTimer -= dt;

    const p = state.player;
    const bounty = state.bountyHeat;
    const isHunter = bot.style === 'hunter';

    // 1. Opportunistic trail hunt (widens under Crown Bounty Heat; hunters bias player trails)
    let huntTarget = null;
    const huntTrailLimit = (bounty && isHunter) ? 16 : 14;
    if (bot.trailCells.length < huntTrailLimit && bot.style !== 'cautious') {
      const baseScanR = isHunter ? 7 : 5;
      const scanR = bounty ? baseScanR + 3 : baseScanR;
      let bestScore = 999;
      for (let oy = -scanR; oy <= scanR; oy += 2) {
        for (let ox = -scanR; ox <= scanR; ox += 2) {
          const tx = clampGrid(bot.gx + ox);
          const ty = clampGrid(bot.gy + oy);
          const tId = trail[gridIdx(tx, ty)];
          if (tId > 0 && tId !== bot.id) {
            // Don't relentlessly grief brand-new player during first 4 seconds
            if (tId === 1 && state.runTime < 4.0) continue;
            const d = Math.hypot(ox, oy);
            const effD = (bounty && tId === 1) ? d * (isHunter ? 0.55 : 0.78) : d;
            if (effD < bestScore) {
              bestScore = effD;
              huntTarget = { x: (tx + 0.5) * CELL, y: (ty + 0.5) * CELL };
            }
          }
        }
      }

      // Direct trail-lock for hunters under Crown Bounty Heat so thin player trails are never skipped
      if (bounty && isHunter && p && p.alive && p.trailCells.length > 0 && state.runTime >= 4.0) {
        const hunterSenseR = scanR + 5;
        const stride = p.trailCells.length > 24 ? 2 : 1;
        for (let i = 0; i < p.trailCells.length; i += stride) {
          const idx = p.trailCells[i];
          if (trail[idx] !== 1) continue;
          const tx = idx % GRID;
          const ty = (idx - tx) / GRID;
          const d = Math.hypot(tx - bot.gx, ty - bot.gy);
          if (d <= hunterSenseR) {
            const effD = d * 0.55;
            if (effD < bestScore) {
              bestScore = effD;
              huntTarget = { x: (tx + 0.5) * CELL, y: (ty + 0.5) * CELL };
            }
          }
        }
      }
    }

    // 2. Danger check: if bot is exposed and player is charging near its trail, flee home!
    const pClose = p && p.alive && Math.hypot(p.x - bot.x, p.y - bot.y) < CELL * 9;
    const maxLen = bot.style === 'greedy' ? 24 : (bot.style === 'cautious' ? 11 : 17);
    const lungeTrailCap = (bounty && isHunter) ? 13 : 10;

    if (bot.trailCells.length >= maxLen || (bot.trailCells.length >= 6 && pClose && bot.style === 'cautious')) {
      bot.aiState = 'RETURN';
    } else if (huntTarget && bot.trailCells.length < lungeTrailCap) {
      bot.targetAngle = Math.atan2(huntTarget.y - bot.y, huntTarget.x - bot.x);
      bot.aiLunging = true;
      return;
    }

    // Wall margin steering
    const margin = CELL * 5;
    if (bot.x < margin || bot.x > WORLD - margin || bot.y < margin || bot.y > WORLD - margin) {
      bot.targetAngle = Math.atan2(WORLD * 0.5 - bot.y, WORLD * 0.5 - bot.x);
      if (bot.trailCells.length > 4) bot.aiState = 'RETURN';
      return;
    }

    if (bot.aiState === 'RETURN') {
      if (inOwnTurf) {
        bot.aiState = 'EXPAND';
        bot.aiTurnDir = Math.random() < 0.5 ? 1 : -1;
        bot.aiTimer = 0.6 + Math.random() * 1.1;
        bot.targetAngle = wrapAngle(bot.angle + (Math.random() - 0.5) * 1.6);
      } else {
        const home = findNearestOwnCell(bot);
        bot.targetAngle = Math.atan2(home.y - bot.y, home.x - bot.x);
      }
    } else {
      // Crown Bounty Heat: hunter bots contest nearest vaults to deny the leader
      if (bounty && isHunter && state.vaults.length > 0 && bot.trailCells.length < 11) {
        let bestVault = null;
        let bestVaultScore = 1e9;
        for (let i = 0; i < state.vaults.length; i++) {
          const v = state.vaults[i];
          const db = Math.hypot(v.gx - bot.gx, v.gy - bot.gy);
          if (db > 28) continue;
          const dp = (p && p.alive) ? Math.hypot(v.gx - p.gx, v.gy - p.gy) : 20;
          const score = db + dp * 0.35 - (v.tier === 'crown' ? 4 : 0);
          if (score < bestVaultScore) {
            bestVaultScore = score;
            bestVault = v;
          }
        }
        if (bestVault) {
          if (trail[gridIdx(bestVault.gx, bestVault.gy)] === bot.id) {
            bot.aiState = 'RETURN';
          } else {
            bot.targetAngle = Math.atan2(bestVault.y - bot.y, bestVault.x - bot.x);
            return;
          }
        }
      }

      // EXPAND: carve curved loops!
      if (!inOwnTurf) {
        const curveRate = bot.style === 'greedy' ? 0.65 : 1.05;
        bot.targetAngle = wrapAngle(bot.targetAngle + bot.aiTurnDir * curveRate * dt);
      }
      if (bot.aiTimer <= 0) {
        if (!inOwnTurf && bot.trailCells.length >= 6) {
          bot.aiState = 'RETURN';
        } else {
          bot.aiTurnDir = Math.random() < 0.5 ? 1 : -1;
          bot.targetAngle = wrapAngle(bot.targetAngle + bot.aiTurnDir * (0.7 + Math.random() * 0.8));
          bot.aiTimer = 0.55 + Math.random() * 0.95;
        }
      }
    }
  }

  // ===== HEAD-ON COLLISIONS =====
  function resolveHeadOnCollisions() {
    const p = state.player;
    if (!p || !p.alive) return;
    const hitDist = CELL * 0.88;

    for (let i = 2; i < state.entities.length; i++) {
      const bot = state.entities[i];
      if (!bot || !bot.alive) continue;
      const dx = bot.x - p.x;
      const dy = bot.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < hitDist) {
        const pHome = owner[gridIdx(p.gx, p.gy)] === 1;
        const bHome = owner[gridIdx(bot.gx, bot.gy)] === bot.id;

        if (p.dashTimer > 0) {
          if (!bHome) {
            eliminateEntity(bot, p, 'DASH SMASH');
          } else {
            const ang = Math.atan2(dy, dx);
            bot.knockVx = Math.cos(ang) * 480;
            bot.knockVy = Math.sin(ang) * 480;
            spawnParticles(bot.x, bot.y, 12, '#7dd3fc', 240, 3, 7, 0.2, 0.45);
          }
        } else if (pHome && !bHome) {
          eliminateEntity(bot, p, 'HOME DEFENSE');
        } else if (bHome && !pHome) {
          eliminateEntity(p, bot, 'AMBUSHED');
        } else {
          // Mutual head-on bounce with sparks!
          const ang = Math.atan2(dy, dx) || 0.1;
          bot.knockVx = Math.cos(ang) * 320;
          bot.knockVy = Math.sin(ang) * 320;
          p.knockVx = -Math.cos(ang) * 200;
          p.knockVy = -Math.sin(ang) * 200;
          spawnParticles((p.x + bot.x) * 0.5, (p.y + bot.y) * 0.5, 10, '#fef08a', 200, 3, 6, 0.18, 0.4);
          haptic('tap');
        }
      }
    }
  }

  // ===== UPDATE COINS, FX & CAMERA =====
  function updateCoinsAndFX(dt) {
    const p = state.player;
    const magR = getMagnetRadius();

    // World coins magnetized when player glides near
    if (p && p.alive) {
      for (let i = state.worldCoins.length - 1; i >= 0; i--) {
        const c = state.worldCoins[i];
        c.phase += dt * 4.5;
        const d = Math.hypot(c.x - p.x, c.y - p.y);
        if (d < magR) {
          state.worldCoins.splice(i, 1);
          state.fountainCoins.push({
            x: c.x,
            y: c.y,
            z: 10,
            vx: (c.x - p.x) * 0.8,
            vy: (c.y - p.y) * 0.8,
            vz: 130,
            val: c.val,
            age: 0,
            magnetDelay: 0.05,
            spin: c.phase,
            bounced: true,
          });
        }
      }
    }

    // Physical fountain coins
    for (let i = state.fountainCoins.length - 1; i >= 0; i--) {
      const c = state.fountainCoins[i];
      c.age += dt;
      c.spin += dt * 14;

      if (c.age < c.magnetDelay || !p || !p.alive) {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vx *= Math.pow(0.18, dt);
        c.vy *= Math.pow(0.18, dt);
        c.vz -= 980 * dt;
        c.z += c.vz * dt;
        if (c.z <= 0) {
          c.z = 0;
          if (!c.bounced) {
            c.bounced = true;
            c.vz = Math.abs(c.vz) * 0.42;
          } else {
            c.vz = 0;
          }
        }
      } else {
        // Zip into player avatar!
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        const d = Math.hypot(dx, dy) || 1;
        const pullSpd = 680 + Math.min(820, (c.age - c.magnetDelay) * 1400);
        c.x += (dx / d) * pullSpd * dt;
        c.y += (dy / d) * pullSpd * dt;
        c.z = Math.max(8, c.z * (1 - dt * 5));

        if (d < 34 || c.age > 3.2) {
          state.fountainCoins.splice(i, 1);
          awardGold(c.val, false);
          SFX.coin(state.time);
          hapticCoinTap(state.time);
        }
      }
    }

    // Vault ambient animations & respawning
    for (let i = 0; i < state.vaults.length; i++) {
      state.vaults[i].phase += dt * 3.2;
    }

    const freq = getCfg().vaultFrequency;
    const maxVaults = freq === 'insane' ? 8 : (freq === 'normal' ? 4 : 6);
    const spawnGap = freq === 'insane' ? 4.0 : (freq === 'normal' ? 9.0 : 6.0);
    state.vaultSpawnTimer += dt;
    if (state.vaultSpawnTimer >= spawnGap) {
      state.vaultSpawnTimer = 0;
      if (state.vaults.length < maxVaults) {
        spawnRandomVault(null);
      }
    }

    state.coinClusterTimer += dt;
    if (state.coinClusterTimer >= 5.5) {
      state.coinClusterTimer = 0;
      if (state.worldCoins.length < 45) {
        const spot = findOpenSpawnSpot(8);
        spawnCoinCluster(spot.gx, spot.gy, 6, 2.5);
      }
    }

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.08, dt);
      pt.vy *= Math.pow(0.08, dt);
    }

    // Dash afterimages
    for (let i = state.afterimages.length - 1; i >= 0; i--) {
      const a = state.afterimages[i];
      a.life -= dt;
      if (a.life <= 0) state.afterimages.splice(i, 1);
    }

    // Shockwaves
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.age += dt;
      if (sw.age >= sw.dur) {
        state.shockwaves.splice(i, 1);
        continue;
      }
      const u = sw.age / sw.dur;
      sw.r = 18 + (sw.maxR - 18) * (1 - Math.pow(1 - u, 3));
    }

    // Floating popups
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.age += dt;
      if (pop.age >= pop.dur) {
        state.popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= Math.pow(0.35, dt);
    }

    // Physical HUD flying coins (quadratic bezier arc straight to top-left coin counter)
    for (let i = state.flyingCoins.length - 1; i >= 0; i--) {
      const fc = state.flyingCoins[i];
      fc.age += dt;
      fc.spin += dt * 16;
      if (fc.age < 0) continue;
      if (fc.age >= fc.dur) {
        state.flyingCoins.splice(i, 1);
        if (fc.val > 0) awardGold(fc.val, true);
        state.coinPillScale = 1.28;
        SFX.coinTick(state.time);
        hapticCoinTap(state.time);
        for (let s = 0; s < 3; s++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 65 + Math.random() * 110;
          state.hudSparks.push({
            x: fc.tx,
            y: fc.ty,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            life: 0.24 + Math.random() * 0.14,
            maxLife: 0.36,
            size: 2.5 + Math.random() * 3,
          });
        }
      }
    }

    // HUD arrival sparks
    for (let i = state.hudSparks.length - 1; i >= 0; i--) {
      const sp = state.hudSparks[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        state.hudSparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= Math.pow(0.06, dt);
      sp.vy *= Math.pow(0.06, dt);
    }

    // Combo decay & badge elastic scale
    if (state.comboTimer > 0) {
      state.comboTimer = Math.max(0, state.comboTimer - dt);
      if (state.comboTimer <= 0) {
        state.comboCount = 0;
      }
    }
    if (state.comboPopScale > 1.001) {
      state.comboPopScale += (1.0 - state.comboPopScale) * Math.min(1, dt * 14);
      if (state.comboPopScale < 1.003) state.comboPopScale = 1.0;
    }

    // Fever timer + golden ambient trail sparks during overdrive
    if (state.feverTimer > 0) {
      state.feverTimer = Math.max(0, state.feverTimer - dt);
      if (p && p.alive && Math.random() < dt * 28) {
        spawnParticles(p.x, p.y, 1, Math.random() < 0.5 ? '#fde047' : '#fb923c', 110, 3, 6, 0.2, 0.45);
      }
    }

    // Micro-quest completion flash & Live Arena Ticker ambient 14s cadence
    if (state.questFlashTimer > 0) {
      state.questFlashTimer = Math.max(0, state.questFlashTimer - dt);
    }
    if (state.phase === 'PLAYING') {
      state.tickerTimer += dt;
      if (state.tickerTimer >= 14.0) {
        state.tickerTimer = 0;
        emitAmbientTicker();
      }
    }

    // Screen shake & flash decay
    state.shake *= Math.pow(0.0008, dt);
    if (state.shake < 0.2) state.shake = 0;
    state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.9);

    // Smooth rolling displayCash every frame + elastic coin counter scale
    if (state.displayCash < state.cash) {
      const diff = state.cash - state.displayCash;
      const step = Math.max(1, Math.ceil(diff * Math.min(1, dt * 12)));
      state.displayCash = Math.min(state.cash, state.displayCash + step);
      state.displayGold = state.displayCash;
      if (ui?.goldVal) ui.goldVal.textContent = state.displayCash.toLocaleString();
    }
    if (state.coinPillScale > 1.001) {
      state.coinPillScale += (1.0 - state.coinPillScale) * Math.min(1, dt * 15);
      if (state.coinPillScale < 1.002) state.coinPillScale = 1.0;
      if (ui?.goldPill) {
        ui.goldPill.style.transform = state.coinPillScale > 1.002 ? `scale(${state.coinPillScale.toFixed(3)})` : '';
      }
    }
    if (ui?.comboBadge && state.comboCount >= 2 && state.comboTimer > 0) {
      ui.comboBadge.style.transform = `translateX(-50%) scale(${state.comboPopScale.toFixed(3)})`;
    }

    // Spring-follow camera + dynamic zoom punch & turf expansion pull-back
    if (p) {
      const curPct = (p.cellCount / TOTAL_CELLS) * 100;
      const targetZoom = Math.max(0.64, 1.0 - Math.sqrt(Math.max(0, curPct)) * 0.062 - (p.dashTimer > 0 ? 0.045 : 0));
      state.baseCamZoom += (targetZoom - state.baseCamZoom) * Math.min(1, dt * 3.8);

      // Damped spring recovery for camera zoom punch
      const springAcc = -135 * state.camZoomPunch - 18 * state.camZoomVel;
      state.camZoomVel += springAcc * dt;
      state.camZoomPunch += state.camZoomVel * dt;
      if (Math.abs(state.camZoomPunch) < 0.0008 && Math.abs(state.camZoomVel) < 0.004) {
        state.camZoomPunch = 0;
        state.camZoomVel = 0;
      }
      state.camZoom = Math.max(0.55, state.baseCamZoom + state.camZoomPunch);

      const leadX = p.alive ? Math.cos(p.angle) * 42 : 0;
      const leadY = p.alive ? Math.sin(p.angle) * 42 : 0;
      const tx = p.x + leadX;
      const ty = p.y + leadY;
      state.camX += (tx - state.camX) * Math.min(1, dt * 7.5);
      state.camY += (ty - state.camY) * Math.min(1, dt * 7.5);
    }
  }

  // ===== EMPIRE SNAPSHOT FOR SHARE CARD =====
  let empireSnapshot = null;
  function captureEmpireSnapshot() {
    empireSnapshot = new Uint8Array(owner);
  }

  // ===== START / RESTART RUN (0.5s INSTANT PLAY) =====
  function startNewRun() {
    owner.fill(0);
    trail.fill(0);
    popStart.fill(0);
    cellCounts.fill(0);

    state.phase = 'PLAYING';
    state.runTime = 0;
    state.hitStopTimer = 0;
    state.slowMoTimer = 0;
    state.deathDelayTimer = 0;
    state.deathCause = '';
    state.shake = 0;
    state.flashAlpha = 0;

    state.entities = [null];
    state.worldCoins = [];
    state.fountainCoins = [];
    state.flyingCoins = [];
    state.hudSparks = [];
    state.vaults = [];
    state.particles = [];
    state.afterimages = [];
    state.shockwaves = [];
    state.popups = [];

    state.cash = 0;
    state.displayCash = 0;
    state.runGold = 0;
    state.displayGold = 0;
    state.coinPillScale = 1.0;
    state.kills = 0;
    state.rankIdx = 0;
    state.vaultsCracked = 0;
    state.turboStacks = 0;
    state.magnetStacks = 0;
    state.comboCount = 0;
    state.comboTimer = 0;
    state.comboPopScale = 1.0;
    state.feverCharge = 0;
    state.feverTimer = 0;
    state.bountyHeat = false;
    state.bountyAlertShown = false;
    state.hasSteered = false;
    state.questIdx = 0;
    state.questLoop = 0;
    state.questProgress = 0;
    state.questFlashTimer = 0;
    state.bountyTargetId = 0;
    state.killedByName = null;
    state.nearMissText = '';
    state.tickerTimer = 0;
    state.vaultSpawnTimer = 0;
    state.coinClusterTimer = 0;
    state.pointerActive = false;
    state.pointerId = null;

    if (ui) {
      ui.resultOverlay.classList.add('hidden');
      ui.shareOverlay.classList.add('hidden');
      ui.bannerStack.innerHTML = '';
      ui.steerHint.classList.remove('hide');
      ui.shareStatus.textContent = '';
      if (ui.goldPill) ui.goldPill.style.transform = '';
      if (ui.comboBadge) ui.comboBadge.classList.add('hidden');
    }

    // Spawn Player at arena center already gliding forward
    const cx = Math.floor(GRID * 0.5);
    const cy = Math.floor(GRID * 0.5);
    const startR = 4.5 + (cloudState.startSizeLv - 1) * 0.6;
    const player = createEntity(1, true, PLAYER_PALETTE, cx, cy, startR, -0.35);
    state.entities.push(player);
    state.player = player;

    state.camX = player.x;
    state.camY = player.y;
    state.baseCamZoom = 1.0;
    state.camZoom = 1.0;
    state.camZoomPunch = 0;
    state.camZoomVel = 0;

    // Spawn Rival Bots (ensure active revengeTarget spawns nearby if set)
    const botTotal = Math.max(4, Math.min(10, Math.round(Number(getCfg().botCount) || 8)));
    const selectedSpecs = [];
    if (state.revengeTarget) {
      const revSpec = BOT_SPECS.find(s => s.name === state.revengeTarget);
      if (revSpec) selectedSpecs.push(revSpec);
    }
    for (let i = 0; i < BOT_SPECS.length && selectedSpecs.length < botTotal; i++) {
      if (!selectedSpecs.includes(BOT_SPECS[i])) {
        selectedSpecs.push(BOT_SPECS[i]);
      }
    }
    for (let i = 0; i < botTotal; i++) {
      const spec = selectedSpecs[i % selectedSpecs.length];
      let spot;
      let initAngle = Math.random() * Math.PI * 2;
      if (i === 0) {
        spot = { gx: cx + 14, gy: cy - 11 };
        initAngle = 2.88;
      } else {
        spot = findOpenSpawnSpot(17);
      }
      const bot = createEntity(i + 2, false, spec, spot.gx, spot.gy, 3.5, initAngle);
      state.entities.push(bot);
    }

    recountAllTurf();
    state.peakPct = (player.cellCount / TOTAL_CELLS) * 100;
    spawnStarterChoreography();
    buildActiveQuest();
    selectBountyTarget();

    if (state.revengeTarget) {
      pushBanner(`⚔️ REVENGE HUNT: SLICE ${state.revengeTarget.toUpperCase()} FOR 2×!`, 'kill');
      pushTicker(`⚔️ REVENGE ON ${state.revengeTarget} · 2× COINS!`, 'kill');
    } else {
      pushTicker('🔥 ARENA LIVE · LOOP VAULTS & SLICE RIVALS!', 'info');
    }

    updateHudUI();
    updateDashButtonUI();
    updateBuffStripUI();
    drawMinimap();
  }

  // ===== END RUN & CLOUD SYNC =====
  async function showResultScreen() {
    state.phase = 'RESULT';

    // Flush any remaining in-flight HUD coins so earned cash is never lost
    for (let i = 0; i < state.flyingCoins.length; i++) {
      const fc = state.flyingCoins[i];
      if (fc.val > 0) awardGold(fc.val, true);
    }
    state.flyingCoins.length = 0;
    state.displayCash = state.cash;
    state.displayGold = state.cash;

    const peak = state.peakPct;
    const kills = state.kills;
    const score = Math.round(peak * 100) + kills * 250;
    state.lastRunScore = score;

    if (score > cloudState.bestScore) cloudState.bestScore = score;
    if (peak > cloudState.bestPct) cloudState.bestPct = peak;

    saveCloudState();

    // Submit score to Astrocade Leaderboard
    try {
      if (score > 0) {
        await window.lib?.addPlayerScoreToLeaderboard?.(score);
      }
    } catch (_) {}
    await refreshGlobalLeaderboard();

    const rank = RANKS[state.rankIdx];
    ui.resRankPill.textContent = `${rank.icon} ${rank.name}`;
    ui.resTitle.textContent = peak >= 20 ? 'EMPIRE CONQUERED!' : 'HEIST COMPLETE!';
    ui.resCause.textContent = state.deathCause || 'Great heist!';

    if (ui.nearMissStrip) {
      if (state.nearMissText) {
        ui.nearMissStrip.textContent = state.nearMissText;
        ui.nearMissStrip.classList.remove('hidden');
      } else {
        ui.nearMissStrip.classList.add('hidden');
      }
    }

    if (ui.revengeCard && ui.revengeText && ui.playAgainBtn) {
      if (state.killedByName) {
        ui.revengeText.textContent = `REVENGE ON ${state.killedByName.toUpperCase()}: 2× COINS ON NEXT SLICE!`;
        ui.revengeCard.classList.remove('hidden');
        ui.playAgainBtn.classList.add('revenge');
        if (ui.playAgainLbl) ui.playAgainLbl.textContent = '⚡ REVENGE NOW!';
      } else {
        ui.revengeCard.classList.add('hidden');
        ui.playAgainBtn.classList.remove('revenge');
        if (ui.playAgainLbl) ui.playAgainLbl.textContent = '⚡ PLAY AGAIN';
      }
    }

    ui.resPeakPct.textContent = `${peak.toFixed(1)}%`;
    ui.resKills.textContent = String(kills);
    ui.resGold.textContent = `+${state.runGold.toLocaleString()}`;
    ui.resScore.textContent = score.toLocaleString();
    ui.resGlobalRank.textContent = `🏆 BEST: ${cloudState.bestScore.toLocaleString()}`;
    ui.resBankGold.textContent = `🪙 BANK: ${cloudState.bankGold.toLocaleString()}`;

    renderUpgradeCards();
    renderGlobalLeaderboard();
    ui.resultOverlay.classList.remove('hidden');
  }

  // ===== CLOUD SAVE & GLOBAL LEADERBOARD =====
  async function loadCloudAndLeaderboard() {
    try {
      const res = await window.lib?.getUserGameState?.();
      const d = res?.state && typeof res.state === 'object' ? res.state : (res && typeof res === 'object' ? res : null);
      if (d) {
        if (typeof d.bankGold === 'number') cloudState.bankGold = Math.max(0, Math.floor(d.bankGold));
        if (typeof d.bestScore === 'number') cloudState.bestScore = Math.max(0, Math.floor(d.bestScore));
        if (typeof d.bestPct === 'number') cloudState.bestPct = Math.max(0, d.bestPct);
        if (typeof d.totalKills === 'number') cloudState.totalKills = Math.max(0, Math.floor(d.totalKills));
        if (typeof d.startSizeLv === 'number') cloudState.startSizeLv = Math.max(1, Math.min(5, Math.floor(d.startSizeLv)));
        if (typeof d.dashCdLv === 'number') cloudState.dashCdLv = Math.max(1, Math.min(5, Math.floor(d.dashCdLv)));
        if (typeof d.magnetLv === 'number') cloudState.magnetLv = Math.max(1, Math.min(5, Math.floor(d.magnetLv)));
        if (typeof d.soundOn === 'boolean') cloudState.soundOn = d.soundOn;
      }
    } catch (_) {}
    await refreshGlobalLeaderboard();
    updateMuteButton();
    syncBgmPlayback();
  }

  function saveCloudState() {
    try {
      window.lib?.saveUserGameState?.({
        bankGold: cloudState.bankGold,
        bestScore: cloudState.bestScore,
        bestPct: Number(cloudState.bestPct.toFixed(2)),
        totalKills: cloudState.totalKills,
        startSizeLv: cloudState.startSizeLv,
        dashCdLv: cloudState.dashCdLv,
        magnetLv: cloudState.magnetLv,
        soundOn: cloudState.soundOn,
      });
    } catch (_) {}
  }

  async function refreshGlobalLeaderboard() {
    try {
      const res = await window.lib?.getTopNEntriesFromLeaderboard?.(5);
      const entries = Array.isArray(res) ? res : (Array.isArray(res?.entries) ? res.entries : []);
      state.globalLeaderboard = entries.slice(0, 5);
    } catch (_) {}
  }

  function renderUpgradeCards() {
    if (!ui?.upgradeGrid) return;
    ui.upgradeGrid.innerHTML = '';
    ui.resBankGold.textContent = `🪙 BANK: ${cloudState.bankGold.toLocaleString()}`;

    for (let i = 0; i < UPGRADE_DEFS.length; i++) {
      const def = UPGRADE_DEFS[i];
      const lv = cloudState[def.key] || 1;
      const maxed = lv >= def.maxLv;
      const cost = maxed ? 0 : def.costs[lv - 1];
      const canBuy = !maxed && cloudState.bankGold >= cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'upg-btn' + (maxed ? ' maxed' : (canBuy ? ' can-buy' : ''));
      btn.disabled = !canBuy;
      btn.innerHTML = `
        <span class="upg-ico">${def.icon}</span>
        <span class="upg-name">${def.name}</span>
        <span class="upg-lv">LV ${lv}/${def.maxLv}</span>
        <span class="upg-desc">${def.desc(lv)}</span>
        <span class="upg-cost">${maxed ? 'MAXED' : '🪙 ' + cost.toLocaleString()}</span>
      `;
      if (canBuy) {
        btn.addEventListener('click', () => {
          if (cloudState.bankGold < cost || cloudState[def.key] >= def.maxLv) return;
          cloudState.bankGold -= cost;
          cloudState[def.key]++;
          SFX.unlock();
          SFX.buy();
          haptic('tap');
          saveCloudState();
          renderUpgradeCards();
        });
      }
      ui.upgradeGrid.appendChild(btn);
    }
  }

  function renderGlobalLeaderboard() {
    if (!ui?.globalLbList) return;
    ui.globalLbList.innerHTML = '';
    const entries = state.globalLeaderboard;
    if (!entries || entries.length === 0) {
      const div = document.createElement('div');
      div.className = 'glb-empty';
      div.textContent = `PERSONAL RECORD: ${cloudState.bestScore.toLocaleString()} PTS (${cloudState.bestPct.toFixed(1)}% PEAK)`;
      ui.globalLbList.appendChild(div);
      return;
    }

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const name = e.username || e.playerName || e.name || `Heister #${i + 1}`;
      const score = Number(e.score || 0);
      const row = document.createElement('div');
      row.className = 'glb-row' + (e.isCurrentPlayer ? ' me' : '');
      row.innerHTML = `<span>#${i + 1} ${escapeHtml(String(name).slice(0, 16))}</span><span>${Math.round(score).toLocaleString()} PTS</span>`;
      ui.globalLbList.appendChild(row);
    }
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  // ===== 720x1080 VIRAL EMPIRE SHARE CARD GENERATOR =====
  function generateShareCardDataUrl() {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1080;
    const g = c.getContext('2d');

    // Deep luxury heist gradient background
    const bg = g.createLinearGradient(0, 0, 0, 1080);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.5, '#1e1b4b');
    bg.addColorStop(1, '#0c1222');
    g.fillStyle = bg;
    g.fillRect(0, 0, 720, 1080);

    // Subtle diagonal gold vault beams
    g.save();
    g.fillStyle = 'rgba(251, 191, 36, 0.05)';
    for (let x = -300; x < 1100; x += 90) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 36, 0);
      g.lineTo(x - 240, 1080);
      g.lineTo(x - 276, 1080);
      g.closePath();
      g.fill();
    }
    g.restore();

    // Outer gold border frame
    g.strokeStyle = '#fbbf24';
    g.lineWidth = 8;
    roundRectPath(g, 20, 20, 680, 1040, 32);
    g.stroke();

    // Header Logo
    g.textAlign = 'center';
    g.fillStyle = '#fef08a';
    g.font = '900 58px Inter, system-ui, sans-serif';
    g.fillText('TURF HEIST.io', 360, 104);

    const rank = RANKS[state.rankIdx];
    g.fillStyle = '#f59e0b';
    roundRectPath(g, 210, 126, 300, 44, 22);
    g.fill();
    g.fillStyle = '#1c1917';
    g.font = '900 22px Inter, system-ui, sans-serif';
    g.fillText(`${rank.icon} ${rank.name} EMPIRE`, 360, 156);

    // Framed Empire Map Snapshot (460 x 460)
    const mapX = 130;
    const mapY = 198;
    const mapS = 460;
    g.fillStyle = '#0f172a';
    roundRectPath(g, mapX - 10, mapY - 10, mapS + 20, mapS + 20, 24);
    g.fill();
    g.strokeStyle = 'rgba(251, 191, 36, 0.7)';
    g.lineWidth = 4;
    g.stroke();

    // Draw territory map cells
    g.save();
    roundRectPath(g, mapX, mapY, mapS, mapS, 16);
    g.clip();
    g.fillStyle = '#e2e8f0';
    g.fillRect(mapX, mapY, mapS, mapS);

    const snap = empireSnapshot || owner;
    const step = mapS / GRID;
    for (let gy = 0; gy < GRID; gy++) {
      const row = gy * GRID;
      for (let gx = 0; gx < GRID; gx++) {
        const o = snap[row + gx];
        if (o === 0) continue;
        const ent = state.entities[o];
        g.fillStyle = o === 1 ? '#fbbf24' : (ent ? ent.palette.top : '#94a3b8');
        g.fillRect(mapX + gx * step, mapY + gy * step, step + 0.6, step + 0.6);
      }
    }
    g.restore();

    // Stats 2x2 grid
    const stats = [
      { lbl: 'PEAK TURF OWNED', val: `${state.peakPct.toFixed(1)}%`, col: '#fde047' },
      { lbl: 'RIVALS ELIMINATED', val: `${state.kills} 💀`, col: '#fca5a5' },
      { lbl: 'GOLD HEISTED', val: `$${state.runGold.toLocaleString()}`, col: '#fbbf24' },
      { lbl: 'GLOBAL SCORE', val: state.lastRunScore.toLocaleString(), col: '#7dd3fc' },
    ];
    for (let i = 0; i < 4; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 66 + col * 304;
      const by = 696 + row * 124;
      g.fillStyle = 'rgba(15, 23, 42, 0.85)';
      roundRectPath(g, bx, by, 284, 106, 20);
      g.fill();
      g.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      g.lineWidth = 2;
      g.stroke();

      g.textAlign = 'center';
      g.fillStyle = '#94a3b8';
      g.font = '800 16px Inter, system-ui, sans-serif';
      g.fillText(stats[i].lbl, bx + 142, by + 35);
      g.fillStyle = stats[i].col;
      g.font = '900 40px Inter, system-ui, sans-serif';
      g.fillText(stats[i].val, bx + 142, by + 84);
    }

    // Footer CTA
    g.textAlign = 'center';
    g.fillStyle = '#e2e8f0';
    g.font = '800 22px Inter, system-ui, sans-serif';
    g.fillText('CAN YOU STEAL MY CROWN?', 360, 992);
    g.fillStyle = '#fbbf24';
    g.font = '900 18px Inter, system-ui, sans-serif';
    g.fillText('PLAY TURF HEIST.io ON ASTROCADE', 360, 1026);

    return c.toDataURL('image/png');
  }

  // ===== HUD & MINIMAP UPDATES =====
  function updateHudUI() {
    if (!ui || !state.player) return;
    const p = state.player;
    const curPct = (p.cellCount / TOTAL_CELLS) * 100;
    const rank = RANKS[state.rankIdx];

    ui.rankBadge.textContent = `${rank.icon} ${rank.name}`;
    ui.turfVal.textContent = `${curPct.toFixed(1)}%`;
    ui.goldVal.textContent = state.displayCash.toLocaleString();

    if (p.shieldActive) {
      ui.shieldChip.textContent = '🛡️ SHIELD UP';
      ui.shieldChip.className = 'shield-chip ready';
      ui.shieldBarFill.style.width = '100%';
    } else {
      const pctRegen = Math.min(100, Math.round((p.shieldRegenCells / SHIELD_REGEN_CELLS) * 100));
      ui.shieldChip.textContent = `🛡️ ${pctRegen}%`;
      ui.shieldChip.className = 'shield-chip down';
      ui.shieldBarFill.style.width = `${pctRegen}%`;
    }

    // Fever Gauge Bar right beneath % OWNED pill
    if (ui.feverBarWrap && ui.feverBarFill && ui.feverBarLbl) {
      if (state.feverTimer > 0) {
        const pct = Math.min(100, Math.max(0, (state.feverTimer / FEVER_DURATION) * 100));
        ui.feverBarWrap.classList.add('active');
        ui.feverBarFill.style.width = `${pct.toFixed(1)}%`;
        ui.feverBarLbl.textContent = `🔥 HEIST FEVER! ${state.feverTimer.toFixed(1)}s`;
      } else {
        const pct = Math.min(100, Math.round(state.feverCharge));
        ui.feverBarWrap.classList.remove('active');
        ui.feverBarFill.style.width = `${pct}%`;
        ui.feverBarLbl.textContent = `🔥 FEVER ${pct}%`;
      }
    }

    // Animated Combo Badge
    if (ui.comboBadge && ui.comboText && ui.comboBarFill) {
      if (state.comboCount >= 2 && state.comboTimer > 0 && state.phase === 'PLAYING') {
        ui.comboBadge.classList.remove('hidden');
        ui.comboBadge.classList.toggle('frenzy', state.comboCount >= 5);
        ui.comboText.textContent = state.comboCount >= 5
          ? `🔥 x${state.comboCount} FRENZY!`
          : `⚡ x${state.comboCount} COMBO`;
        ui.comboBarFill.style.width = `${Math.max(0, (state.comboTimer / COMBO_DECAY) * 100).toFixed(1)}%`;
      } else {
        ui.comboBadge.classList.add('hidden');
      }
    }

    updateMicroQuestUI();

    if (state.feverTimer > 0) {
      ui.feverTag.classList.remove('hidden');
      ui.feverTag.textContent = `2x ${state.feverTimer.toFixed(1)}s`;
      ui.goldPill.classList.add('fever');
    } else {
      ui.feverTag.classList.add('hidden');
      ui.goldPill.classList.remove('fever');
    }

    if (state.kills > 0) {
      ui.killsPill.classList.remove('hidden');
      ui.killsVal.textContent = String(state.kills);
    } else {
      ui.killsPill.classList.add('hidden');
    }

    // Top-5 Live Territory Leaderboard
    const list = [];
    for (let i = 1; i < state.entities.length; i++) {
      const e = state.entities[i];
      if (e && (e.alive || e.isPlayer)) {
        list.push({ id: e.id, name: e.name, color: e.palette.top, pct: (e.cellCount / TOTAL_CELLS) * 100, isPlayer: e.isPlayer });
      }
    }
    list.sort((a, b) => b.pct - a.pct);
    const top5 = list.slice(0, 5);
    let html = '';
    for (let i = 0; i < top5.length; i++) {
      const row = top5[i];
      html += `<div class="lb-row${row.isPlayer ? ' is-player' : ''}"><span class="lb-row-left"><span class="lb-dot" style="background:${row.color}"></span><span class="lb-name">${i + 1}. ${escapeHtml(row.name)}</span></span><span>${row.pct.toFixed(1)}%</span></div>`;
    }
    ui.liveLbRows.innerHTML = html;

    if (state.hasSteered || state.runTime > 4.2) {
      ui.steerHint.classList.add('hide');
    }
  }

  function updateDashButtonUI() {
    if (!ui || !state.player) return;
    const p = state.player;
    const maxCd = getBaseDashCooldown();

    if (p.dashTimer > 0) {
      ui.dashBtn.className = 'dash-btn active';
      ui.dashLbl.textContent = 'NITRO!';
      ui.dashSub.textContent = `${p.dashTimer.toFixed(1)}s`;
      const ratio = p.dashTimer / 1.1;
      ui.dashRingFg.style.strokeDashoffset = String(RING_CIRC * (1 - ratio));
    } else if (p.dashCooldownTimer > 0) {
      ui.dashBtn.className = 'dash-btn cooling';
      ui.dashLbl.textContent = 'DASH';
      ui.dashSub.textContent = `${p.dashCooldownTimer.toFixed(1)}s`;
      const readyRatio = Math.max(0, Math.min(1, 1 - p.dashCooldownTimer / maxCd));
      ui.dashRingFg.style.strokeDashoffset = String(RING_CIRC * (1 - readyRatio));
    } else {
      ui.dashBtn.className = 'dash-btn ready';
      ui.dashLbl.textContent = 'DASH';
      ui.dashSub.textContent = 'READY!';
      ui.dashRingFg.style.strokeDashoffset = '0';
    }
  }

  function updateBuffStripUI() {
    if (!ui?.buffStrip) return;
    let html = '';
    if (state.turboStacks > 0) html += `<span class="buff-chip">⚡ TURBO x${state.turboStacks}</span>`;
    if (state.magnetStacks > 0) html += `<span class="buff-chip">🧲 MAGNET x${state.magnetStacks}</span>`;
    if (state.feverTimer > 0) html += `<span class="buff-chip fever">🔥 FEVER 2x ${state.feverTimer.toFixed(1)}s</span>`;
    ui.buffStrip.innerHTML = html;
  }

  function updateMuteButton() {
    if (ui?.muteBtn) ui.muteBtn.textContent = cloudState.soundOn ? '🔊' : '🔇';
  }

  function drawMinimap() {
    if (!mmCtx) return;
    const w = 116;
    mmCtx.fillStyle = '#0f172a';
    mmCtx.fillRect(0, 0, w, w);

    const scale = w / GRID;
    // Sample every 2nd cell for blazing speed on minimap
    for (let gy = 0; gy < GRID; gy += 2) {
      const row = gy * GRID;
      for (let gx = 0; gx < GRID; gx += 2) {
        const o = owner[row + gx];
        if (o === 0) continue;
        const ent = state.entities[o];
        mmCtx.fillStyle = o === 1 ? '#fbbf24' : (ent ? ent.palette.top : '#64748b');
        mmCtx.fillRect(gx * scale, gy * scale, scale * 2.1, scale * 2.1);
      }
    }

    // Vault beacons on minimap
    for (let i = 0; i < state.vaults.length; i++) {
      const v = state.vaults[i];
      mmCtx.fillStyle = v.tier === 'crown' ? '#f0abfc' : '#fef08a';
      mmCtx.beginPath();
      mmCtx.arc(v.gx * scale, v.gy * scale, 3.2, 0, Math.PI * 2);
      mmCtx.fill();
    }

    // Player bright pulsing dot
    const p = state.player;
    if (p && p.alive) {
      mmCtx.fillStyle = '#ffffff';
      mmCtx.beginPath();
      mmCtx.arc(p.gx * scale, p.gy * scale, 4, 0, Math.PI * 2);
      mmCtx.fill();
      mmCtx.strokeStyle = '#fbbf24';
      mmCtx.lineWidth = 1.8;
      mmCtx.stroke();
    }
  }

  // ===== CANVAS RENDERER (3D-BEVELED STUDIO VISUALS) =====
  function roundRectPath(c, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function render() {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Outer deep midnight background outside arena
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 2 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 2 : 0;
    const zoom = state.camZoom;

    ctx.save();
    ctx.translate(CANVAS_W * 0.5 + shakeX, CANVAS_H * 0.5 + shakeY);
    ctx.scale(zoom, zoom);
    ctx.translate(-state.camX, -state.camY);

    // Compute visible world rectangle for fast frustum culling
    const halfW = (CANVAS_W * 0.5) / zoom + CELL * 2;
    const halfH = (CANVAS_H * 0.5) / zoom + CELL * 2;
    const gx0 = clampGrid(Math.floor((state.camX - halfW) / CELL));
    const gx1 = clampGrid(Math.ceil((state.camX + halfW) / CELL));
    const gy0 = clampGrid(Math.floor((state.camY - halfH) / CELL));
    const gy1 = clampGrid(Math.ceil((state.camY + halfH) / CELL));

    // 1. Arena Hazard Border Frame
    const borderW = 28;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-borderW, -borderW, WORLD + borderW * 2, WORLD + borderW * 2);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 6;
    ctx.strokeRect(-4, -4, WORLD + 8, WORLD + 8);

    // 2. Bright Crisp Checkerboard Neutral Arena Floor
    ctx.fillStyle = '#eef4fb';
    ctx.fillRect(gx0 * CELL, gy0 * CELL, (gx1 - gx0 + 1) * CELL, (gy1 - gy0 + 1) * CELL);
    ctx.fillStyle = '#e3ecf6';
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        if (((gx + gy) & 1) === 1 && owner[gridIdx(gx, gy)] === 0) {
          ctx.fillRect(gx * CELL, gy * CELL, CELL, CELL);
        }
      }
    }

    // Subtle crisp grid grooves
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = gx0; gx <= gx1 + 1; gx++) {
      const x = gx * CELL;
      ctx.moveTo(x, gy0 * CELL);
      ctx.lineTo(x, (gy1 + 1) * CELL);
    }
    for (let gy = gy0; gy <= gy1 + 1; gy++) {
      const y = gy * CELL;
      ctx.moveTo(gx0 * CELL, y);
      ctx.lineTo((gx1 + 1) * CELL, y);
    }
    ctx.stroke();

    // 3. 3D-BEVELED TERRITORY TILES (Row-by-row depth sorted!)
    const bevelH = 9;
    const now = state.time;
    const feverOn = state.feverTimer > 0;

    for (let gy = gy0; gy <= gy1; gy++) {
      const row = gy * GRID;
      const wy = gy * CELL;
      for (let gx = gx0; gx <= gx1; gx++) {
        const idx = row + gx;
        const o = owner[idx];
        if (o === 0) continue;

        const ent = state.entities[o];
        const pal = o === 1 ? PLAYER_PALETTE : (ent ? ent.palette : PLAYER_PALETTE);
        const wx = gx * CELL;

        // Cascading tile pop wave!
        let lift = 0;
        let flash = 0;
        const ps = popStart[idx];
        if (ps > 0) {
          const dtPop = now - ps;
          if (dtPop >= 0 && dtPop < 0.34) {
            const u = dtPop / 0.34;
            lift = Math.sin(u * Math.PI) * 11;
            flash = (1 - u) * 0.62;
          } else if (dtPop >= 0.34) {
            popStart[idx] = 0;
          }
        }

        const southDiff = gy === GRID - 1 || owner[idx + GRID] !== o;
        const northDiff = gy === 0 || owner[idx - GRID] !== o;
        const westDiff = gx === 0 || owner[idx - 1] !== o;

        // 3D Extruded Bevel Underside & Ground Drop Shadow
        if (southDiff || lift > 1.2) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
          ctx.fillRect(wx + 2, wy + CELL + bevelH - 2, CELL, 5);
          ctx.fillStyle = pal.bevel;
          ctx.fillRect(wx, wy + CELL - lift, CELL + 0.6, bevelH + lift * 0.45);
        }

        // Crisp tile top face (subtle checkerboard richness)
        ctx.fillStyle = ((gx + gy) & 1) === 0 ? pal.top : pal.topAlt;
        ctx.fillRect(wx, wy - lift, CELL + 0.6, CELL + 0.6);

        // Exposed northern & western specular bevel highlights
        if (northDiff) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
          ctx.fillRect(wx, wy - lift, CELL + 0.6, 3.5);
        }
        if (westDiff) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.fillRect(wx, wy - lift, 3, CELL + 0.6);
        }

        // 2x Gold Fever shimmer across player's golden kingdom!
        if (feverOn && o === 1) {
          const wave = Math.sin(gx * 0.35 + gy * 0.35 - now * 9);
          if (wave > 0.72) {
            ctx.fillStyle = `rgba(255, 255, 255, ${(wave - 0.72) * 1.15})`;
            ctx.fillRect(wx, wy - lift, CELL, CELL);
          }
        }

        // Capture pop specular flash
        if (flash > 0.01) {
          ctx.fillStyle = `rgba(255, 255, 255, ${flash})`;
          ctx.fillRect(wx, wy - lift, CELL, CELL);
        }
      }
    }

    // 4. ACTIVE EXPOSED TRAILS (Bold glowing ribbons + golden fever aura)
    const p = state.player;
    const playerShieldedTrail = p && (p.dashTimer > 0 || p.invulnTimer > 0);
    for (let gy = gy0; gy <= gy1; gy++) {
      const row = gy * GRID;
      const wy = gy * CELL;
      for (let gx = gx0; gx <= gx1; gx++) {
        const tId = trail[row + gx];
        if (tId === 0) continue;
        const ent = state.entities[tId];
        if (!ent) continue;
        const wx = gx * CELL;
        const pal = ent.palette;

        if (tId === 1 && feverOn) {
          const glowPulse = 0.32 + 0.2 * Math.sin(now * 14 + (gx + gy) * 0.7);
          ctx.fillStyle = `rgba(250, 204, 21, ${glowPulse})`;
          roundRectPath(ctx, wx - 3, wy - 3, CELL + 6, CELL + 6, 11);
          ctx.fill();
        }

        ctx.fillStyle = (tId === 1 && playerShieldedTrail)
          ? 'rgba(56, 189, 248, 0.78)'
          : ((tId === 1 && feverOn) ? 'rgba(253, 224, 71, 0.92)' : pal.trail);
        roundRectPath(ctx, wx + 3, wy + 3, CELL - 6, CELL - 6, 8);
        ctx.fill();

        if (tId === 1 && feverOn) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Pulsing center core dot
        const pulse = 0.55 + 0.35 * Math.sin(now * 10 + (gx + gy) * 0.6);
        ctx.fillStyle = `rgba(255, 255, 255, ${pulse * (tId === 1 && feverOn ? 0.95 : 0.65)})`;
        ctx.fillRect(wx + CELL * 0.36, wy + CELL * 0.36, CELL * 0.28, CELL * 0.28);
      }
    }

    // 5. WORLD GOLD COINS
    for (let i = 0; i < state.worldCoins.length; i++) {
      const c = state.worldCoins[i];
      if (c.gx < gx0 || c.gx > gx1 || c.gy < gy0 || c.gy > gy1) continue;
      const bob = Math.sin(c.phase) * 3.5;
      const spinW = Math.max(0.28, Math.abs(Math.cos(c.phase * 0.85)));

      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + 11, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(c.x, c.y - 3 + bob);
      ctx.scale(spinW, 1);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -6, 3, 6);
      ctx.restore();
    }

    // 6. LUCKY VAULTS & CROWN CHESTS
    for (let i = 0; i < state.vaults.length; i++) {
      const v = state.vaults[i];
      if (v.gx < gx0 - 2 || v.gx > gx1 + 2 || v.gy < gy0 - 2 || v.gy > gy1 + 2) continue;
      drawVaultChest(v, now);
    }

    // 7. SHOCKWAVES
    for (let i = 0; i < state.shockwaves.length; i++) {
      const sw = state.shockwaves[i];
      const alpha = Math.max(0, 1 - sw.age / sw.dur);
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = alpha * 0.9;
      ctx.lineWidth = sw.lineWidth * alpha;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 8. DASH NITRO AFTERIMAGES
    const heroAfterimageImg = getLoadedSprite('kart_king');
    for (let i = 0; i < state.afterimages.length; i++) {
      const a = state.afterimages[i];
      const alpha = (a.life / a.maxLife) * 0.52;
      const sz = 36 * a.scale;
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.globalAlpha = alpha;
      if (heroAfterimageImg) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.36)';
        ctx.beginPath();
        ctx.arc(0, 0, sz * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate(a.angle + Math.PI / 2);
        drawSpriteFit(heroAfterimageImg, sz * 1.68);
      } else {
        ctx.rotate(a.angle);
        ctx.fillStyle = '#38bdf8';
        roundRectPath(ctx, -sz * 0.5, -sz * 0.5, sz, sz, 11);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        roundRectPath(ctx, -sz * 0.35, -sz * 0.35, sz * 0.7, sz * 0.7, 8);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. AVATARS (Y-sorted)
    let leaderId = 1;
    let leaderCells = -1;
    const drawList = [];
    for (let i = 1; i < state.entities.length; i++) {
      const e = state.entities[i];
      if (!e || !e.alive) continue;
      drawList.push(e);
      if (e.cellCount > leaderCells) {
        leaderCells = e.cellCount;
        leaderId = e.id;
      }
    }
    drawList.sort((a, b) => a.y - b.y);
    for (let i = 0; i < drawList.length; i++) {
      drawAvatar(drawList[i], drawList[i].id === leaderId, now);
    }

    // 10. EXPLOSIVE PHYSICAL FOUNTAIN COINS
    for (let i = 0; i < state.fountainCoins.length; i++) {
      const c = state.fountainCoins[i];
      const spinW = Math.max(0.25, Math.abs(Math.cos(c.spin)));

      // Ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + 8, Math.max(4, 10 - c.z * 0.04), 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Flying golden coin
      ctx.save();
      ctx.translate(c.x, c.y - c.z);
      ctx.scale(spinW, 1);
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -5.5, 3, 5.5);
      ctx.restore();
    }

    // 11. PARTICLES
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      if (pt.shape === 'diamond') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(0.785);
        const s = pt.size * alpha;
        ctx.fillRect(-s, -s, s * 2, s * 2);
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 12. FLOATING WORLD POPUPS
    ctx.textAlign = 'center';
    for (let i = 0; i < state.popups.length; i++) {
      const pop = state.popups[i];
      const u = pop.age / pop.dur;
      const alpha = u < 0.7 ? 1 : (1 - u) / 0.3;
      const s = pop.scale * (u < 0.14 ? 0.65 + (u / 0.14) * 0.45 : 1.0);
      ctx.save();
      ctx.translate(pop.x, pop.y);
      ctx.scale(s, s);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = '900 24px Inter, system-ui, sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }

    ctx.restore(); // End world space

    // ===== SCREEN-SPACE OVERLAYS =====
    // 13. Edge-of-screen Vault Compass Pointers & Active Bounty Target Arrow
    drawVaultCompasses(now);
    drawBountyArrow(now);

    // 14. Dash / Heist Fever Screen Vignette
    if (p && p.alive && p.dashTimer > 0) {
      const g = ctx.createRadialGradient(CANVAS_W * 0.5, CANVAS_H * 0.5, 240, CANVAS_W * 0.5, CANVAS_H * 0.5, 680);
      g.addColorStop(0, 'rgba(56, 189, 248, 0)');
      g.addColorStop(1, 'rgba(56, 189, 248, 0.28)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    } else if (state.feverTimer > 0) {
      const pulse = 0.20 + 0.11 * Math.sin(now * 9.5);
      const g = ctx.createRadialGradient(CANVAS_W * 0.5, CANVAS_H * 0.5, 250, CANVAS_W * 0.5, CANVAS_H * 0.5, 690);
      g.addColorStop(0, 'rgba(250, 204, 21, 0)');
      g.addColorStop(0.68, `rgba(245, 158, 11, ${pulse * 0.45})`);
      g.addColorStop(1, `rgba(250, 204, 21, ${pulse})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    // 15. Physical Flying HUD Coins & Arrival Sparks
    drawFlyingHudCoins(now);

    // 16. Impact Flash
    if (state.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = state.flashAlpha;
      ctx.fillStyle = state.flashColor;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.restore();
    }

    // 16. Floating Translucent Virtual Joystick
    if (state.pointerActive && state.phase === 'PLAYING') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(state.joyOriginX, state.joyOriginY, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const dx = state.joyCurrX - state.joyOriginX;
      const dy = state.joyCurrY - state.joyOriginY;
      const dist = Math.hypot(dx, dy);
      const maxR = 46;
      const kx = dist > maxR ? state.joyOriginX + (dx / dist) * maxR : state.joyCurrX;
      const ky = dist > maxR ? state.joyOriginY + (dy / dist) * maxR : state.joyCurrY;

      ctx.fillStyle = 'rgba(251, 191, 36, 0.9)';
      ctx.beginPath();
      ctx.arc(kx, ky, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawSpriteFit(img, maxSize) {
    const nw = img.naturalWidth || 1;
    const nh = img.naturalHeight || 1;
    const aspect = nw / nh;
    let w = maxSize;
    let h = maxSize;
    if (aspect > 1) h = maxSize / aspect;
    else w = maxSize * aspect;
    ctx.drawImage(img, -w * 0.5, -h * 0.5, w, h);
  }

  function drawSparkleStar(x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.quadraticCurveTo(0, 0, 0, r);
    ctx.quadraticCurveTo(0, 0, -r, 0);
    ctx.quadraticCurveTo(0, 0, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawVaultChest(v, now) {
    const isCrown = v.tier === 'crown';
    const pulse = 0.5 + 0.5 * Math.sin(v.phase);
    const bob = Math.sin(v.phase * 1.1) * 4.5;
    const bounceScale = 1 + 0.075 * Math.sin(v.phase * 1.6);
    const vaultImg = getLoadedSprite('vault_chest');

    ctx.save();
    ctx.translate(v.x, v.y);

    // Golden sparkle aura radial glow
    const glowR = (isCrown ? 46 : 40) + pulse * 8;
    const glow = ctx.createRadialGradient(0, -2, 6, 0, -2, glowR);
    glow.addColorStop(0, isCrown ? 'rgba(245, 208, 254, 0.62)' : 'rgba(254, 240, 138, 0.58)');
    glow.addColorStop(0.55, isCrown ? 'rgba(232, 121, 249, 0.24)' : 'rgba(251, 191, 36, 0.22)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -2, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Pulsing beacon ring inviting player to enclose it!
    ctx.strokeStyle = isCrown ? `rgba(232, 121, 249, ${0.42 + pulse * 0.5})` : `rgba(251, 191, 36, ${0.42 + pulse * 0.5})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 26 + pulse * 10, 0, Math.PI * 2);
    ctx.stroke();

    // Soft rotating starburst rays
    ctx.save();
    ctx.rotate(now * 0.9);
    ctx.fillStyle = isCrown ? 'rgba(232, 121, 249, 0.18)' : 'rgba(253, 224, 71, 0.24)';
    for (let k = 0; k < 6; k++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-6, -36);
      ctx.lineTo(6, -36);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Drop shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 16, 22 * (2 - bounceScale), 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chest body (CDN sprite with procedural fallback)
    ctx.translate(0, bob - 4);
    if (vaultImg) {
      ctx.save();
      ctx.scale(bounceScale, bounceScale);
      if (isCrown) {
        ctx.strokeStyle = 'rgba(232, 121, 249, 0.85)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 31, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawSpriteFit(vaultImg, isCrown ? 68 : 56);
      ctx.restore();
    } else {
      ctx.save();
      ctx.scale(bounceScale, bounceScale);
      ctx.fillStyle = isCrown ? '#581c87' : '#78350f';
      roundRectPath(ctx, -20, -10, 40, 24, 6);
      ctx.fill();

      ctx.fillStyle = isCrown ? '#9333ea' : '#d97706';
      roundRectPath(ctx, -21, -18, 42, 14, 6);
      ctx.fill();

      ctx.fillStyle = isCrown ? '#f0abfc' : '#fde047';
      ctx.fillRect(-15, -18, 5, 32);
      ctx.fillRect(10, -18, 5, 32);
      ctx.fillRect(-21, -6, 42, 4);

      ctx.fillStyle = '#ffffff';
      roundRectPath(ctx, -5, -9, 10, 11, 3);
      ctx.fill();
      ctx.fillStyle = isCrown ? '#e879f9' : '#f59e0b';
      roundRectPath(ctx, -3, -7, 6, 7, 2);
      ctx.fill();
      ctx.restore();
    }

    // Orbiting golden sparkle stars
    for (let k = 0; k < 4; k++) {
      const ang = now * 1.65 + k * (Math.PI * 0.5) + v.phase * 0.3;
      const sr = (isCrown ? 31 : 26) + Math.sin(now * 4 + k * 1.9) * 4;
      const sx = Math.cos(ang) * sr;
      const sy = Math.sin(ang) * sr * 0.72 - 2;
      const starSize = 4.2 + 2.8 * Math.max(0, Math.sin(now * 6.5 + k * 2.1));
      drawSparkleStar(sx, sy, starSize, isCrown && (k & 1) ? '#f5d0fe' : '#fef08a');
    }

    // Label tag (shows "LOOP HOME!" when tagged on player's trail!)
    const taggedByPlayer = trail[gridIdx(v.gx, v.gy)] === 1;
    const tagY = vaultImg ? (isCrown ? -40 : -34) : -25;
    ctx.font = '900 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    const tag = taggedByPlayer ? '⚡ LOOP HOME!' : (isCrown ? '👑 CROWN VAULT' : '🔓 LUCKY VAULT');
    ctx.strokeText(tag, 0, tagY);
    ctx.fillStyle = taggedByPlayer ? '#7dd3fc' : (isCrown ? '#f5d0fe' : '#fef08a');
    ctx.fillText(tag, 0, tagY);

    ctx.restore();
  }

  function drawAvatar(ent, isLeader, now) {
    const rank = ent.isPlayer ? RANKS[state.rankIdx] : RANKS[0];
    const scale = ent.isPlayer ? rank.scale : 1.0;
    const sz = 36 * scale;
    const bounce = Math.sin(ent.wobble) * 2.2;
    const heroImg = ent.isPlayer ? getLoadedSprite('kart_king') : null;
    const rivalImg = !ent.isPlayer ? getLoadedSprite('kart_rival') : null;

    ctx.save();
    ctx.translate(ent.x, ent.y);

    // Player glowing speed aura underneath (intensifies with dash, Heist Fever, turbo & evolution rank)
    if (ent.isPlayer) {
      const dashBoost = ent.dashTimer > 0 ? 1 : 0;
      const feverBoost = state.feverTimer > 0 ? 1 : 0;
      const auraPulse = 0.09 * Math.sin(now * (dashBoost || feverBoost ? 18 : 7));
      const auraR = sz * (1.02 + auraPulse + state.rankIdx * 0.08 + state.turboStacks * 0.05 + dashBoost * 0.24 + feverBoost * 0.28);
      const g = ctx.createRadialGradient(0, 0, sz * 0.16, 0, 0, auraR);
      if (dashBoost) {
        g.addColorStop(0, 'rgba(125, 211, 252, 0.65)');
        g.addColorStop(0.5, 'rgba(56, 189, 248, 0.34)');
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
      } else if (feverBoost) {
        g.addColorStop(0, 'rgba(254, 240, 138, 0.88)');
        g.addColorStop(0.5, 'rgba(245, 158, 11, 0.48)');
        g.addColorStop(1, 'rgba(244, 63, 94, 0)');
      } else if (state.rankIdx >= 5) {
        g.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
        g.addColorStop(0.55, 'rgba(232, 121, 249, 0.30)');
        g.addColorStop(1, 'rgba(251, 191, 36, 0)');
      } else {
        g.addColorStop(0, 'rgba(254, 240, 138, 0.54)');
        g.addColorStop(0.55, 'rgba(251, 191, 36, 0.22)');
        g.addColorStop(1, 'rgba(251, 191, 36, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      if (feverBoost) {
        ctx.save();
        ctx.rotate(now * 4.2);
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([10, 7]);
        ctx.beginPath();
        ctx.arc(0, 0, sz * 1.06, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Emperor & Turf God fluttering golden wings underneath
      if (state.rankIdx >= 4) {
        const flap = Math.sin(now * 12) * 0.22;
        ctx.save();
        ctx.translate(0, -4 + bounce);
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.scale(side, 1);
          ctx.rotate(flap);
          ctx.fillStyle = state.rankIdx >= 5 ? '#fef08a' : '#fbbf24';
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sz * 0.42, -2);
          ctx.quadraticCurveTo(sz * 0.95, -sz * 0.48, sz * 1.02, -4);
          ctx.quadraticCurveTo(sz * 0.85, sz * 0.22, sz * 0.44, sz * 0.16);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
    } else {
      // Rival crisp colored glowing under-ring matching bot's territory color
      const ringR = sz * 0.72;
      const rg = ctx.createRadialGradient(0, 2, ringR * 0.45, 0, 2, ringR * 1.48);
      rg.addColorStop(0, ent.palette.trail);
      rg.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 2, ringR * 1.48, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(0, 2);
      ctx.fillStyle = ent.palette.trail;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.strokeStyle = ent.palette.top;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = ent.palette.hi;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, ringR - 3.5, 0, Math.PI * 2);
      ctx.stroke();

      // Colored heading chevron on the under-ring
      ctx.rotate(ent.angle);
      ctx.fillStyle = ent.palette.top;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ringR + 9, 0);
      ctx.lineTo(ringR - 1, -6.5);
      ctx.lineTo(ringR - 1, 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 2-Hit Golden Shield orbiting energy bubble!
    if (ent.isPlayer && ent.shieldActive) {
      ctx.save();
      ctx.rotate(now * 2.2);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.92)';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, sz * (heroImg ? 0.92 : 0.78), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
      ctx.beginPath();
      ctx.arc(0, 0, sz * (heroImg ? 0.90 : 0.76), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Invulnerability / Dash Shield electric ring
    if (ent.isPlayer && (ent.invulnTimer > 0 || ent.dashTimer > 0)) {
      ctx.save();
      ctx.rotate(-now * 5.5);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, sz * (heroImg ? 1.02 : 0.88), 0, Math.PI * 1.55);
      ctx.stroke();
      ctx.restore();
    }

    // Ground drop shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, sz * 0.44, sz * 0.56, sz * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Avatar Body (Cover-matched CDN kart sprites with procedural cube fallback)
    if (heroImg || rivalImg) {
      ctx.save();
      ctx.translate(0, -4 + bounce);
      ctx.rotate(ent.angle + Math.PI / 2);

      // Player turbo exhaust & blazing dash flame trail behind rear of kart (+Y since sprite faces UP)
      if (ent.isPlayer) {
        const flicker = 0.84 + 0.24 * Math.sin(now * 46);
        const rearY = sz * 0.56;
        if (ent.dashTimer > 0) {
          const flameLen = sz * 1.15 * flicker;
          // Outer electric cyan nitro flame
          ctx.fillStyle = 'rgba(56, 189, 248, 0.88)';
          ctx.beginPath();
          ctx.moveTo(-sz * 0.34, rearY);
          ctx.quadraticCurveTo(-sz * 0.18, rearY + flameLen * 0.75, 0, rearY + flameLen);
          ctx.quadraticCurveTo(sz * 0.18, rearY + flameLen * 0.75, sz * 0.34, rearY);
          ctx.closePath();
          ctx.fill();

          // Middle blazing golden core
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.moveTo(-sz * 0.22, rearY);
          ctx.quadraticCurveTo(0, rearY + flameLen * 0.78, sz * 0.22, rearY);
          ctx.closePath();
          ctx.fill();

          // White-hot exhaust tip
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(-sz * 0.11, rearY);
          ctx.lineTo(0, rearY + flameLen * 0.42);
          ctx.lineTo(sz * 0.11, rearY);
          ctx.closePath();
          ctx.fill();
        } else {
          // Continuous turbo exhaust jet scaling with turbo stacks
          const jetLen = sz * (0.36 + state.turboStacks * 0.12) * flicker;
          ctx.fillStyle = 'rgba(251, 191, 36, 0.72)';
          ctx.beginPath();
          ctx.moveTo(-sz * 0.20, rearY - 2);
          ctx.lineTo(0, rearY + jetLen);
          ctx.lineTo(sz * 0.20, rearY - 2);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
          ctx.beginPath();
          ctx.moveTo(-sz * 0.10, rearY - 2);
          ctx.lineTo(0, rearY + jetLen * 0.58);
          ctx.lineTo(sz * 0.10, rearY - 2);
          ctx.closePath();
          ctx.fill();
        }
      }

      drawSpriteFit(heroImg || rivalImg, ent.isPlayer ? sz * 1.68 : sz * 1.56);

      if (ent.hitFlash > 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath();
        ctx.arc(0, 0, sz * 0.62, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      // Procedural 3D heist cube fallback before sprite finishes loading
      ctx.save();
      ctx.translate(0, -4 + bounce);
      ctx.rotate(ent.angle);

      ctx.fillStyle = ent.palette.bodyDark;
      roundRectPath(ctx, -sz * 0.5, -sz * 0.5 + 4, sz, sz, 11 * scale);
      ctx.fill();

      ctx.fillStyle = ent.hitFlash > 0 ? '#ffffff' : (ent.dashTimer > 0 ? '#7dd3fc' : ent.palette.body);
      roundRectPath(ctx, -sz * 0.5, -sz * 0.5, sz, sz, 11 * scale);
      ctx.fill();

      ctx.strokeStyle = ent.isPlayer ? '#ffffff' : 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = ent.isPlayer ? 3 : 2.2;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
      roundRectPath(ctx, -sz * 0.36, -sz * 0.38, sz * 0.52, sz * 0.26, 5);
      ctx.fill();

      const eyeX = sz * 0.18;
      const eyeSep = sz * 0.19;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(eyeX, -eyeSep, 3.6 * scale, 0, Math.PI * 2);
      ctx.arc(eyeX, eyeSep, 3.6 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(eyeX + 1.1, -eyeSep - 1.1, 1.4 * scale, 0, Math.PI * 2);
      ctx.arc(eyeX + 1.1, eyeSep - 1.1, 1.4 * scale, 0, Math.PI * 2);
      ctx.fill();

      if (ent.isPlayer && state.rankIdx >= 1) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(sz * 0.04, -sz * 0.38, sz * 0.26, sz * 0.76);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(sz * 0.14, -eyeSep - 2.5, 4 * scale, 5 * scale);
        ctx.fillRect(sz * 0.14, eyeSep - 2.5, 4 * scale, 5 * scale);
      }

      ctx.restore();
    }

    // Upright Crown / Evolution Headgear above avatar
    if (ent.isPlayer && heroImg) {
      // Turf God radiant halo above kart_king's golden crown
      if (state.rankIdx >= 5) {
        ctx.save();
        ctx.translate(0, -sz * 0.94 + bounce);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 18 * scale * 0.8, 5.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      const showCrown = isLeader || (ent.isPlayer && state.rankIdx >= 2);
      if (showCrown) {
        const crownScale = ent.isPlayer ? (0.82 + state.rankIdx * 0.11) : 0.9;
        ctx.save();
        ctx.translate(0, -sz * (rivalImg ? 0.86 : 0.68) + bounce);
        ctx.scale(crownScale, crownScale);

        if (ent.isPlayer && state.rankIdx >= 5) {
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.ellipse(0, -18, 16, 5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-13, 6);
        ctx.lineTo(-15, -8);
        ctx.lineTo(-6, -1);
        ctx.lineTo(0, -12);
        ctx.lineTo(6, -1);
        ctx.lineTo(15, -8);
        ctx.lineTo(13, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = ent.isPlayer && state.rankIdx >= 4 ? '#f43f5e' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Name tag under rivals + glowing Revenge Skull/Crown badge
    if (!ent.isPlayer) {
      const isRevengeBot = Boolean(state.revengeTarget && ent.name === state.revengeTarget);
      if (isRevengeBot) {
        const pulse = 1 + 0.09 * Math.sin(now * 9);
        ctx.save();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 2, sz * 0.96 * pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.translate(0, -sz * (rivalImg ? 1.24 : 1.04) + bounce);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = 'rgba(185, 28, 28, 0.94)';
        roundRectPath(ctx, -64, -14, 128, 24, 12);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '900 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('⚔️ 2× REVENGE 💀', 0, -1);
        ctx.restore();
      }

      const nameY = rivalImg ? sz * 1.04 : sz * 0.82;
      ctx.font = '800 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeText(ent.name, 0, nameY);
      ctx.fillStyle = isRevengeBot ? '#fca5a5' : '#ffffff';
      ctx.fillText(ent.name, 0, nameY);
    }

    ctx.restore();
  }

  function drawVaultCompasses(now) {
    if (!state.player || !state.player.alive || state.vaults.length === 0) return;

    const zoom = state.camZoom;
    // Pick up to 2 nearest off-screen Vaults (prioritizing Crown Chest!)
    const candidates = [];
    for (let i = 0; i < state.vaults.length; i++) {
      const v = state.vaults[i];
      const sx = CANVAS_W * 0.5 + (v.x - state.camX) * zoom;
      const sy = CANVAS_H * 0.5 + (v.y - state.camY) * zoom;
      const onScreen = sx > 44 && sx < CANVAS_W - 44 && sy > 150 && sy < CANVAS_H - 180;
      if (!onScreen) {
        const d = Math.hypot(v.x - state.player.x, v.y - state.player.y);
        candidates.push({ v, sx, sy, d, priority: v.tier === 'crown' ? d * 0.55 : d });
      }
    }
    candidates.sort((a, b) => a.priority - b.priority);
    const shown = candidates.slice(0, 2);

    const padX = 48;
    const padTop = 185;
    const padBot = 205;

    for (let i = 0; i < shown.length; i++) {
      const item = shown[i];
      const ang = Math.atan2(item.sy - CANVAS_H * 0.5, item.sx - CANVAS_W * 0.5);
      // Ray-box intersection to place cleanly on viewport edge
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      const rx = (CANVAS_W * 0.5 - padX) / (Math.abs(dx) || 0.0001);
      const ry = (dy < 0 ? (CANVAS_H * 0.5 - padTop) : (CANVAS_H * 0.5 - padBot)) / (Math.abs(dy) || 0.0001);
      const t = Math.min(rx, ry);
      const px = CANVAS_W * 0.5 + dx * t;
      const py = CANVAS_H * 0.5 + dy * t;
      const isCrown = item.v.tier === 'crown';
      const pulse = 1 + 0.08 * Math.sin(now * 7 + i);

      ctx.save();
      ctx.translate(px, py);
      ctx.scale(pulse, pulse);

      // Directional triangle pointer
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = isCrown ? '#e879f9' : '#fbbf24';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(10, -10);
      ctx.lineTo(10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Badge pill
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = isCrown ? '#e879f9' : '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '900 17px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isCrown ? '👑' : '🔓', 0, 1);
      ctx.restore();
    }
  }

  function drawBountyArrow(now) {
    if (state.phase !== 'PLAYING' || !state.player || !state.player.alive) return;
    const target = selectBountyTarget();
    if (!target) return;

    const isRevenge = Boolean(state.revengeTarget && target.name === state.revengeTarget);
    const pt = worldToScreen(target.x, target.y);
    const sx = pt.x;
    const sy = pt.y;
    const onScreen = sx > 56 && sx < CANVAS_W - 56 && sy > 220 && sy < CANVAS_H - 196;
    const pulse = 1 + 0.065 * Math.sin(now * 8);
    const label = isRevenge ? '⚔️ 2× REVENGE' : '🎯 +$150';

    if (onScreen) {
      if (isRevenge) return;
      const bob = Math.sin(now * 7) * 4;
      ctx.save();
      ctx.translate(sx, Math.max(216, sy - 58 + bob));
      ctx.scale(pulse, pulse);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      roundRectPath(ctx, -46, -15, 92, 26, 13);
      ctx.fill();
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(-6, 11);
      ctx.lineTo(6, 11);
      ctx.lineTo(0, 19);
      ctx.closePath();
      ctx.fill();

      ctx.font = '900 12px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(label, 0, -2);
      ctx.restore();
      return;
    }

    const padX = 64;
    const padTop = 228;
    const padBot = 214;
    const ang = Math.atan2(sy - CANVAS_H * 0.5, sx - CANVAS_W * 0.5);
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const rx = (CANVAS_W * 0.5 - padX) / (Math.abs(dx) || 0.0001);
    const ry = (dy < 0 ? (CANVAS_H * 0.5 - padTop) : (CANVAS_H * 0.5 - padBot)) / (Math.abs(dy) || 0.0001);
    const t = Math.min(rx, ry);
    const px = CANVAS_W * 0.5 + dx * t;
    const py = CANVAS_H * 0.5 + dy * t;

    ctx.save();
    ctx.translate(px, py);
    ctx.scale(pulse, pulse);

    // Directional bounty arrowhead
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = isRevenge ? '#ef4444' : '#f43f5e';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(48, 0);
    ctx.lineTo(31, -11);
    ctx.lineTo(31, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const pillW = isRevenge ? 114 : 88;
    ctx.fillStyle = isRevenge ? 'rgba(153, 27, 27, 0.94)' : 'rgba(15, 23, 42, 0.92)';
    roundRectPath(ctx, -pillW * 0.5, -16, pillW, 32, 16);
    ctx.fill();
    ctx.strokeStyle = isRevenge ? '#fde047' : '#f43f5e';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.font = '900 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(label, 0, 1);
    ctx.restore();
  }

  function drawFlyingHudCoins(now) {
    if (state.flyingCoins.length === 0 && state.hudSparks.length === 0) return;

    for (let i = 0; i < state.flyingCoins.length; i++) {
      const fc = state.flyingCoins[i];
      if (fc.age < 0) continue;
      const u = Math.min(1, fc.age / fc.dur);
      const t = u * u * (3 - 2 * u);
      const omt = 1 - t;
      const x = omt * omt * fc.sx + 2 * omt * t * fc.cx + t * t * fc.tx;
      const y = omt * omt * fc.sy + 2 * omt * t * fc.cy + t * t * fc.ty;
      const spinW = Math.max(0.28, Math.abs(Math.cos(fc.spin + now * 6)));
      const s = 0.85 + 0.35 * Math.sin(u * Math.PI);

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(spinW * s, s);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
      ctx.beginPath();
      ctx.arc(0, 0, fc.size + 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(0, 0, fc.size, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, fc.size * 0.74, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -fc.size * 0.45, 2.8, fc.size * 0.45);
      ctx.restore();
    }

    for (let i = 0; i < state.hudSparks.length; i++) {
      const sp = state.hudSparks[i];
      const alpha = Math.max(0, sp.life / sp.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ===== INPUT HANDLING (1-THUMB DRAG + WASD/ARROWS + SPACE) =====
  function handleKeyboardSteering() {
    if (state.pointerActive || state.phase !== 'PLAYING' || !state.player) return;
    let kx = 0;
    let ky = 0;
    if (state.keys['ArrowLeft'] || state.keys['KeyA']) kx -= 1;
    if (state.keys['ArrowRight'] || state.keys['KeyD']) kx += 1;
    if (state.keys['ArrowUp'] || state.keys['KeyW']) ky -= 1;
    if (state.keys['ArrowDown'] || state.keys['KeyS']) ky += 1;
    if (kx !== 0 || ky !== 0) {
      state.player.targetAngle = Math.atan2(ky, kx);
      state.hasSteered = true;
    }
  }

  function toCanvasCoords(clientX, clientY) {
    const rect = ui.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / (rect.width || 720)) * CANVAS_W,
      y: ((clientY - rect.top) / (rect.height || 1280)) * CANVAS_H,
    };
  }

  function bindInputEvents() {
    // Unlock audio & start looping bgm_arena on first user pointerdown/keydown
    const unlockFromGesture = e => {
      if (e && e.target && ui.muteBtn && (e.target === ui.muteBtn || ui.muteBtn.contains(e.target))) return;
      SFX.unlock();
    };
    window.addEventListener('pointerdown', unlockFromGesture, { passive: true });
    window.addEventListener('keydown', unlockFromGesture, { passive: true });
    document.addEventListener('visibilitychange', () => SFX.syncVisibility());

    ui.canvas.addEventListener('pointerdown', e => {
      if (state.phase !== 'PLAYING') return;
      SFX.unlock();
      const pt = toCanvasCoords(e.clientX, e.clientY);
      state.pointerActive = true;
      state.pointerId = e.pointerId;
      state.joyOriginX = pt.x;
      state.joyOriginY = pt.y;
      state.joyCurrX = pt.x;
      state.joyCurrY = pt.y;
      try { ui.canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    ui.canvas.addEventListener('pointermove', e => {
      if (!state.pointerActive || e.pointerId !== state.pointerId || state.phase !== 'PLAYING') return;
      const pt = toCanvasCoords(e.clientX, e.clientY);
      state.joyCurrX = pt.x;
      state.joyCurrY = pt.y;
      const dx = pt.x - state.joyOriginX;
      const dy = pt.y - state.joyOriginY;
      const dist = Math.hypot(dx, dy);
      if (dist > 10 && state.player) {
        state.player.targetAngle = Math.atan2(dy, dx);
        state.hasSteered = true;
        // Floating joystick origin follows gently beyond 72px so direction reversals are instant!
        if (dist > 72) {
          const pull = dist - 72;
          state.joyOriginX += (dx / dist) * pull;
          state.joyOriginY += (dy / dist) * pull;
        }
      }
    });

    const releasePointer = e => {
      if (state.pointerId !== null && e.pointerId === state.pointerId) {
        state.pointerActive = false;
        state.pointerId = null;
      }
    };
    ui.canvas.addEventListener('pointerup', releasePointer);
    ui.canvas.addEventListener('pointercancel', releasePointer);

    // Giant DASH SHIELD button (pointerdown for zero touch latency!)
    ui.dashBtn.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
      activateDashShield();
    });

    // Keyboard controls
    window.addEventListener('keydown', e => {
      state.keys[e.code] = true;
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (state.phase === 'PLAYING') {
          e.preventDefault();
          activateDashShield();
        } else if (state.phase === 'RESULT') {
          e.preventDefault();
          startNewRun();
        }
      }
    });
    window.addEventListener('keyup', e => {
      state.keys[e.code] = false;
    });

    // Mute button
    ui.muteBtn.addEventListener('click', e => {
      e.stopPropagation();
      cloudState.soundOn = !cloudState.soundOn;
      updateMuteButton();
      SFX.setSoundEnabled(cloudState.soundOn);
      saveCloudState();
      if (cloudState.soundOn) SFX.click();
    });

    // Instant 0.3s Replay!
    ui.playAgainBtn.addEventListener('click', () => {
      SFX.unlock();
      SFX.click();
      haptic('tap');
      startNewRun();
    });

    // Viral 720x1080 Empire Share Card (direct bare lib.share?.(...))
    ui.shareBtn.addEventListener('click', async () => {
      SFX.unlock();
      SFX.click();
      const dataUrl = generateShareCardDataUrl();
      const rank = RANKS[state.rankIdx];
      let shared = false;
      try {
        if (typeof lib !== 'undefined' && typeof lib.share === 'function') {
          await lib.share?.({
            image: dataUrl,
            title: `TURF HEIST.io · ${state.peakPct.toFixed(1)}% EMPIRE!`.slice(0, 48),
            description: `${rank.name} · ${state.kills} Eliminations · $${state.runGold.toLocaleString()} Heisted!`,
            text: `I conquered ${state.peakPct.toFixed(1)}% of the arena as ${rank.name} with ${state.kills} kills in TURF HEIST.io!`,
          });
          shared = true;
        }
      } catch (_) {
        ui.shareStatus.textContent = 'SHARE CANCELLED';
        return;
      }
      if (shared) {
        ui.shareStatus.textContent = '✓ EMPIRE CARD SHARED!';
        haptic('success');
        return;
      }
      ui.sharePreviewImg.src = dataUrl;
      ui.shareOverlay.classList.remove('hidden');
    });

    const closeShare = () => {
      SFX.click();
      ui.shareOverlay.classList.add('hidden');
    };
    ui.closeShareBtn.addEventListener('click', closeShare);
    ui.closeShareDoneBtn.addEventListener('click', closeShare);
  }

  // ===== MAIN GAME LOOP (dt <= 0.05) =====
  let lastTs = 0;

  function stepSimulation(rawDt) {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    state.time += dt;

    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
      state.shake *= Math.pow(0.02, dt);
      return;
    }

    let simDt = dt;
    if (state.slowMoTimer > 0) {
      state.slowMoTimer = Math.max(0, state.slowMoTimer - dt);
      simDt = dt * 0.36;
    }

    if (state.phase === 'PLAYING') {
      state.runTime += simDt;
      handleKeyboardSteering();

      // Crown Bounty Heat: activates at >=15% turf or #1 rank after 15s
      const p = state.player;
      if (p && p.alive) {
        const pPct = (p.cellCount / TOTAL_CELLS) * 100;
        let isRank1 = p.cellCount > 0;
        if (isRank1) {
          for (let i = 2; i < state.entities.length; i++) {
            const e = state.entities[i];
            if (e && e.alive && e.cellCount > p.cellCount) {
              isRank1 = false;
              break;
            }
          }
        }
        state.bountyHeat = pPct >= 15.0 || (state.runTime >= 15.0 && isRank1);
        if (!state.bountyAlertShown && pPct >= 18.0) {
          state.bountyAlertShown = true;
          pushBanner('👑 BOUNTY ON YOU!', 'kill');
          haptic('tap');
        }
      } else {
        state.bountyHeat = false;
      }

      // Update Player
      updateEntityMovement(state.player, simDt);

      // Update Rival Bots
      for (let i = 2; i < state.entities.length; i++) {
        const bot = state.entities[i];
        if (!bot) continue;
        updateBotAI(bot, simDt);
        updateEntityMovement(bot, simDt);
      }

      resolveHeadOnCollisions();
    } else if (state.phase === 'DYING') {
      state.deathDelayTimer -= dt;
      if (state.deathDelayTimer <= 0) {
        showResultScreen();
      }
    }

    updateCoinsAndFX(simDt);

    // Throttled DOM HUD updates (12Hz for buttery zero-jank performance)
    state.hudAccum += dt;
    if (state.hudAccum >= 0.08) {
      state.hudAccum = 0;
      updateHudUI();
      updateDashButtonUI();
      updateBuffStripUI();
    }

    // Minimap update (8Hz)
    state.mmAccum += dt;
    if (state.mmAccum >= 0.125) {
      state.mmAccum = 0;
      drawMinimap();
    }
  }

  function frame(ts) {
    const rawDt = lastTs ? (ts - lastTs) / 1000 : 1 / 60;
    lastTs = ts;
    stepSimulation(rawDt);
    render();
    requestAnimationFrame(frame);
  }

  // ===== MOUNT & ASTROCADE ENTRYPOINT: run(mode) =====
  function bindDOM() {
    ui = {
      canvas: document.getElementById('gameCanvas'),
      minimapCanvas: document.getElementById('minimapCanvas'),
      turfPill: document.getElementById('turfPill'),
      rankBadge: document.getElementById('rankBadge'),
      shieldChip: document.getElementById('shieldChip'),
      turfVal: document.getElementById('turfVal'),
      shieldBarFill: document.getElementById('shieldBarFill'),
      feverBarWrap: document.getElementById('feverBarWrap'),
      feverBarFill: document.getElementById('feverBarFill'),
      feverBarLbl: document.getElementById('feverBarLbl'),
      goldPill: document.getElementById('goldPill'),
      goldVal: document.getElementById('goldVal'),
      feverTag: document.getElementById('feverTag'),
      arenaTicker: document.getElementById('arenaTicker'),
      arenaTickerText: document.getElementById('arenaTickerText'),
      comboBadge: document.getElementById('comboBadge'),
      comboText: document.getElementById('comboText'),
      comboBarFill: document.getElementById('comboBarFill'),
      microQuestBar: document.getElementById('microQuestBar'),
      mqProgress: document.getElementById('mqProgress'),
      mqText: document.getElementById('mqText'),
      liveLbRows: document.getElementById('liveLbRows'),
      muteBtn: document.getElementById('muteBtn'),
      killsPill: document.getElementById('killsPill'),
      killsVal: document.getElementById('killsVal'),
      bannerStack: document.getElementById('bannerStack'),
      steerHint: document.getElementById('steerHint'),
      buffStrip: document.getElementById('buffStrip'),
      dashBtn: document.getElementById('dashBtn'),
      dashRingFg: document.getElementById('dashRingFg'),
      dashLbl: document.getElementById('dashLbl'),
      dashSub: document.getElementById('dashSub'),
      resultOverlay: document.getElementById('resultOverlay'),
      resRankPill: document.getElementById('resRankPill'),
      resTitle: document.getElementById('resTitle'),
      resCause: document.getElementById('resCause'),
      nearMissStrip: document.getElementById('nearMissStrip'),
      revengeCard: document.getElementById('revengeCard'),
      revengeText: document.getElementById('revengeText'),
      resPeakPct: document.getElementById('resPeakPct'),
      resKills: document.getElementById('resKills'),
      resGold: document.getElementById('resGold'),
      resScore: document.getElementById('resScore'),
      resGlobalRank: document.getElementById('resGlobalRank'),
      resBankGold: document.getElementById('resBankGold'),
      upgradeGrid: document.getElementById('upgradeGrid'),
      globalLbList: document.getElementById('globalLbList'),
      playAgainBtn: document.getElementById('playAgainBtn'),
      playAgainLbl: document.getElementById('playAgainLbl'),
      shareBtn: document.getElementById('shareBtn'),
      shareStatus: document.getElementById('shareStatus'),
      shareOverlay: document.getElementById('shareOverlay'),
      sharePreviewImg: document.getElementById('sharePreviewImg'),
      closeShareBtn: document.getElementById('closeShareBtn'),
      closeShareDoneBtn: document.getElementById('closeShareDoneBtn'),
    };

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    ui.canvas.width = Math.round(CANVAS_W * dpr);
    ui.canvas.height = Math.round(CANVAS_H * dpr);
    ctx = ui.canvas.getContext('2d');
    mmCtx = ui.minimapCanvas ? ui.minimapCanvas.getContext('2d') : null;
  }

  async function run(mode) {
    currentMode = mode === 'edit' ? 'edit' : 'play';
    window.mode = currentMode;
    const cfg = getCfg();

    if (typeof window.lib?.showGameParameters === 'function') {
      window.lib.showGameParameters({
        name: 'TURF HEIST.io',
        params: {
          'Rival Bots': {
            key: 'botCount',
            type: 'slider',
            min: 4,
            max: 10,
            step: 1,
            onChange: val => {
              cfg.botCount = Math.max(4, Math.min(10, Number(val) || 8));
              if (booted) startNewRun();
            },
          },
          'Game Speed': {
            key: 'gameSpeed',
            type: 'slider',
            min: 0.75,
            max: 1.4,
            step: 0.05,
            onChange: val => {
              cfg.gameSpeed = Number(val) || 1.0;
            },
          },
          'Vault Spawn Rate': {
            key: 'vaultFrequency',
            type: 'dropdown',
            options: [
              { label: 'Normal', value: 'normal' },
              { label: 'High (Default)', value: 'high' },
              { label: 'Insane', value: 'insane' },
            ],
            onChange: val => {
              cfg.vaultFrequency = String(val || 'high');
            },
          },
          'Base Dash Cooldown (s)': {
            key: 'dashCooldown',
            type: 'slider',
            min: 5.0,
            max: 10.0,
            step: 0.5,
            onChange: val => {
              cfg.dashCooldown = Number(val) || 7.5;
              if (ui) updateDashButtonUI();
            },
          },
        },
      });
    }

    let editBanner = document.getElementById('astrocadeEditBanner');
    if (currentMode === 'edit') {
      if (!editBanner) {
        editBanner = document.createElement('div');
        editBanner.id = 'astrocadeEditBanner';
        editBanner.textContent = 'EDIT MODE · TUNE ARENA SPEED, BOTS & VAULTS';
        document.body.appendChild(editBanner);
      }
    } else if (editBanner) {
      editBanner.remove();
    }

    if (!booted) {
      booted = true;
      bindDOM();
      preloadAstrocadeAssets();
      bindInputEvents();
      // Start live instant-play arena immediately (0.5s instant play!), then apply cloud upgrades
      startNewRun();
      requestAnimationFrame(frame);
      await loadCloudAndLeaderboard();
      // Apply unlocked Start Size bonus cleanly if cloud state had higher level & run just began
      if (cloudState.startSizeLv > 1 && state.runTime < 0.8 && state.player) {
        const cx = Math.floor(GRID * 0.5);
        const cy = Math.floor(GRID * 0.5);
        const startR = 4.5 + (cloudState.startSizeLv - 1) * 0.6;
        paintCircleTurf(1, cx, cy, startR, true);
        recountAllTurf();
        state.peakPct = Math.max(state.peakPct, (state.player.cellCount / TOTAL_CELLS) * 100);
        updateHudUI();
      }
    } else {
      updateHudUI();
      updateDashButtonUI();
    }
  }

  window.run = run;
  // Expose internal engine for dry-run verification (no external side effects)
  window.__turfHeistEngine = {
    GRID,
    owner,
    trail,
    state,
    runFloodFillCapture,
    gridIdx,
    startNewRun,
    stepSimulation,
    render,
    completeLoopCapture,
    eliminateEntity,
    crackVault,
    registerComboHit,
    addFeverCharge,
    spawnFlyingCoins,
    showResultScreen,
  };

  // Standalone browser fallback when Astrocade host is absent
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => { if (!booted && !window.lib) run('play'); }, 50);
    });
  } else {
    setTimeout(() => { if (!booted && !window.lib) run('play'); }, 50);
  }
})();
