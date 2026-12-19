(() => {
  'use strict';

  const THREE = window.THREE;

  // ===== WORLD & GAMEPLAY CONSTANTS =====
  const GRID = 64;
  const CELL = 1.5;
  const WORLD = GRID * CELL; // 96x96 3D world units
  const HALF_WORLD = WORLD * 0.5; // 48
  const TOTAL_CELLS = GRID * GRID; // 4096
  const PAD = GRID + 2;
  const SHIELD_REGEN_CELLS = Math.round(TOTAL_CELLS * 0.10); // 10% new turf restores shield
  const DASH_RING_CIRC = 2 * Math.PI * 44; // 276.46

  const COMBO_DECAY = 5.5;
  const FEVER_DURATION = 8.0;
  const GOAL_TIMEOUT = 20.0;

  const DEFAULT_CONFIG = {
    botCount: 7,
    gameSpeed: 1.0,
    vaultFrequency: 'high',
    dashCooldown: 7.5,
  };

  const RANKS = [
    { minPct: 0,  name: 'ROOKIE',   scale: 1.00 },
    { minPct: 3,  name: 'RAIDER',   scale: 1.05 },
    { minPct: 7,  name: 'BOSS',     scale: 1.10 },
    { minPct: 12, name: 'KING',     scale: 1.15 },
    { minPct: 20, name: 'EMPEROR',  scale: 1.20 },
    { minPct: 30, name: 'TURF GOD', scale: 1.25 },
  ];

  // Player: Royal Gold-Cyan Crowned Bandit Kart
  const PLAYER_PALETTE = {
    tile: '#f5b82e',
    tileAlt: '#eab308',
    trail: '#38e8ff',
    body: '#f7c137',
    accent: '#06d6f0',
    dark: '#2a1d44',
    visor: '#22d3ee',
    dot: '#f59e0b',
  };

  // 7 Distinct Jewel-Toned AI Rivals (+3 overflow for Edit Mode up to 10)
  const BOT_SPECS = [
    { name: 'Viper',   style: 'greedy',   tile: '#ef4444', tileAlt: '#dc2626', trail: '#ff5268', body: '#f43f5e', accent: '#ffe4e6', dark: '#4c1122', visor: '#fda4af', dot: '#ef4444' },
    { name: 'Apex',    style: 'hunter',   tile: '#3b82f6', tileAlt: '#2563eb', trail: '#4da3ff', body: '#2563eb', accent: '#bae6fd', dark: '#172554', visor: '#7dd3fc', dot: '#3b82f6' },
    { name: 'Mantis',  style: 'raider',   tile: '#10b981', tileAlt: '#059669', trail: '#2ee8a6', body: '#10b981', accent: '#d1fae5', dark: '#064e3b', visor: '#6ee7b7', dot: '#10b981' },
    { name: 'Phantom', style: 'cautious', tile: '#8b5cf6', tileAlt: '#7c3aed', trail: '#b07cff', body: '#7c3aed', accent: '#ede9fe', dark: '#2e1065', visor: '#c4b5fd', dot: '#8b5cf6' },
    { name: 'Nova',    style: 'greedy',   tile: '#fb7185', tileAlt: '#f43f5e', trail: '#ff8da1', body: '#fb7185', accent: '#fff1f2', dark: '#4c1d2e', visor: '#fecdd3', dot: '#fb7185' },
    { name: 'Frost',   style: 'raider',   tile: '#2dd4bf', tileAlt: '#14b8a6', trail: '#4df5e0', body: '#14b8a6', accent: '#ccfbf1', dark: '#113a3d', visor: '#99f6e4', dot: '#2dd4bf' },
    { name: 'Blaze',   style: 'hunter',   tile: '#f97316', tileAlt: '#ea580c', trail: '#ff9642', body: '#f97316', accent: '#ffedd5', dark: '#542008', visor: '#fdba74', dot: '#f97316' },
    { name: 'Ruby',    style: 'raider',   tile: '#ec4899', tileAlt: '#db2777', trail: '#ff66b5', body: '#db2777', accent: '#fce7f3', dark: '#500724', visor: '#f9a8d4', dot: '#ec4899' },
    { name: 'Indigo',  style: 'cautious', tile: '#6366f1', tileAlt: '#4f46e5', trail: '#818cf8', body: '#4f46e5', accent: '#e0e7ff', dark: '#1e1b4b', visor: '#a5b4fc', dot: '#6366f1' },
    { name: 'Volt',    style: 'greedy',   tile: '#84cc16', tileAlt: '#65a30d', trail: '#a8eb34', body: '#65a30d', accent: '#ecfccb', dark: '#1a2e05', visor: '#bef264', dot: '#84cc16' },
  ];

  const UPGRADE_DEFS = [
    {
      key: 'startSizeLv',
      name: 'START TURF',
      maxLv: 5,
      costs: [350, 800, 1600, 3200],
      desc: lv => `+${(lv - 1) * 15}% Radius`,
      svg: '<svg class="upg-svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 18h16v-8l-4 3-4-6-4 6-4-3v8z" fill="currentColor"/></svg>',
    },
    {
      key: 'dashCdLv',
      name: 'DASH CD',
      maxLv: 5,
      costs: [350, 800, 1600, 3200],
      desc: lv => `${getDashCooldownForLevel(lv).toFixed(1)}s CD`,
      svg: '<svg class="upg-svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M13.6 2.5 5.4 13.4h6.1l-1.1 8.1 8.2-10.9h-6.1l1.1-8.1z" fill="currentColor"/></svg>',
    },
    {
      key: 'magnetLv',
      name: 'MAGNET',
      maxLv: 5,
      costs: [350, 800, 1600, 3200],
      desc: lv => `${(4.8 + (lv - 1) * 1.4).toFixed(1)}m Pull`,
      svg: '<svg class="upg-svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 5v7a6 6 0 0 0 12 0V5h-3.5v7a2.5 2.5 0 0 1-5 0V5H6z" fill="currentColor"/></svg>',
    },
  ];

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
  const COMBO_PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  const MICRO_GOALS = [
    {
      type: 'turf',
      build(loop, curPct) {
        const target = loop === 0 ? 3 : Math.max(3 + loop * 5, Math.ceil(curPct + 4));
        const reward = 150 + loop * 100;
        return { type: 'turf', target, reward, rewardKind: 'cash', label: `Claim ${target}% Turf → +$${reward}` };
      },
    },
    {
      type: 'slice',
      build(loop) {
        const target = 1 + Math.min(2, loop);
        const reward = 150 + loop * 100;
        return {
          type: 'slice',
          target,
          reward,
          rewardKind: 'fever',
          label: target === 1 ? 'Slice 1 Rival → Instant Fever' : `Slice ${target} Rivals → Instant Fever`,
        };
      },
    },
    {
      type: 'vault',
      build(loop) {
        const target = 1 + (loop >= 2 ? 1 : 0);
        const reward = 250 + loop * 150;
        return { type: 'vault', target, reward, rewardKind: 'cash', label: `Crack ${target} Vault → +$${reward}` };
      },
    },
    {
      type: 'combo',
      build(loop) {
        const target = Math.min(5, 3 + loop);
        const reward = 300 + loop * 150;
        return { type: 'combo', target, reward, rewardKind: 'shield_cash', label: `${target}x Combo → Shield + $${reward}` };
      },
    },
    {
      type: 'turf_big',
      build(loop, curPct) {
        const target = loop === 0
          ? (curPct >= 11.5 ? Math.ceil(curPct + 4) : 12)
          : Math.max(12 + loop * 6, Math.ceil(curPct + 5));
        const reward = 500 + loop * 250;
        return { type: 'turf_big', target, reward, rewardKind: 'crown', label: `Claim ${target}% → +$${reward}` };
      },
    },
  ];

  // ===== CLOUD PERSISTENT STATE =====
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
  let fxCtx = null;
  let viewW = 720;
  let viewH = 1280;
  let fxDpr = 1;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function clampGrid(v) {
    return v < 0 ? 0 : (v >= GRID ? GRID - 1 : v);
  }
  function gridIdx(gx, gy) {
    return gy * GRID + gx;
  }
  function cellToWorldX(gx) {
    return -HALF_WORLD + (gx + 0.5) * CELL;
  }
  function cellToWorldZ(gy) {
    return -HALF_WORLD + (gy + 0.5) * CELL;
  }
  function worldToGridX(wx) {
    return clampGrid(Math.floor((wx + HALF_WORLD) / CELL));
  }
  function worldToGridY(wz) {
    return clampGrid(Math.floor((wz + HALF_WORLD) / CELL));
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
  function getRankIdxForPct(pct) {
    let idx = 0;
    for (let i = 0; i < RANKS.length; i++) {
      if (pct >= RANKS[i].minPct) idx = i;
    }
    return idx;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function getCfg() {
    const cfg = window.gameConfig || (window.gameConfig = Object.assign({}, DEFAULT_CONFIG));
    if (typeof cfg.botCount !== 'number') cfg.botCount = DEFAULT_CONFIG.botCount;
    if (typeof cfg.gameSpeed !== 'number') cfg.gameSpeed = DEFAULT_CONFIG.gameSpeed;
    if (!cfg.vaultFrequency) cfg.vaultFrequency = DEFAULT_CONFIG.vaultFrequency;
    if (typeof cfg.dashCooldown !== 'number') cfg.dashCooldown = DEFAULT_CONFIG.dashCooldown;
    return cfg;
  }

  function getDashCooldownForLevel(lv) {
    const cfgCd = Number(getCfg().dashCooldown) || DEFAULT_CONFIG.dashCooldown;
    return Math.max(4.0, cfgCd - (lv - 1) * 0.825);
  }

  function getBaseDashCooldown() {
    return getDashCooldownForLevel(cloudState.dashCdLv);
  }

  function getMagnetRadius() {
    const feverBonus = state.feverTimer > 0 ? 5.2 : 0;
    return 4.8 + (cloudState.magnetLv - 1) * 1.4 + state.magnetStacks * 2.4 + feverBonus;
  }

  // ===== ASTROCADE CDN AUDIO (lib.getAsset + crossOrigin BEFORE .src) & BARE HAPTICS =====
  const AUDIO_IDS = ['bgm_arena', 'sfx_slice', 'sfx_jackpot'];
  const cdnAudio = Object.create(null);
  let audioInitialized = false;
  let audioUnlocked = false;
  let lastCoinHapticTime = 0;

  function hapticLight() {
    try { lib.haptics.play('light'); } catch (_) {}
  }
  function hapticMedium() {
    try { lib.haptics.play('medium'); } catch (_) {}
  }
  function hapticHeavy() {
    try { lib.haptics.play('heavy'); } catch (_) {}
  }
  function hapticCoinTick(now) {
    if (now - lastCoinHapticTime < 0.09) return;
    lastCoinHapticTime = now;
    try { lib.haptics.play('light'); } catch (_) {}
  }

  function getAstrocadeAssetUrl(id) {
    try {
      return lib.getAsset(id)?.url || null;
    } catch (_) {
      return null;
    }
  }

  function syncBgmPlayback() {
    const bgm = cdnAudio.bgm_arena;
    if (!bgm || bgm.errored) return;
    const shouldPlay = audioUnlocked && cloudState.soundOn && !document.hidden;
    if (shouldPlay) {
      bgm.el.loop = true;
      bgm.el.volume = 0.28;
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

  function preloadAudioAssets() {
    if (audioInitialized) return;
    audioInitialized = true;

    for (let i = 0; i < AUDIO_IDS.length; i++) {
      const id = AUDIO_IDS[i];
      const url = getAstrocadeAssetUrl(id);
      if (!url) continue;

      if (id === 'bgm_arena') {
        const el = document.createElement('audio');
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        el.loop = true;
        el.volume = 0.28;
        const entry = { el, ready: false, errored: false };
        const onReady = () => {
          entry.ready = true;
          syncBgmPlayback();
        };
        el.addEventListener('canplay', onReady);
        el.addEventListener('canplaythrough', onReady);
        el.addEventListener('loadeddata', onReady);
        el.addEventListener('error', () => { entry.errored = true; entry.ready = false; });
        el.src = url;
        try { el.load(); } catch (_) {}
        cdnAudio[id] = entry;
      } else {
        const pool = [];
        const entry = { pool, cursor: 0, ready: false, errored: false, lastPlayMs: 0 };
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
      if (ac.state === 'suspended') ac.resume().catch(() => {});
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
      g.gain.linearRampToValueAtTime(vol || 0.11, t0 + 0.01);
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
      g.gain.value = vol || 0.13;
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
            const e = cdnAudio[AUDIO_IDS[i]];
            if (e && e.pool) {
              for (let k = 0; k < e.pool.length; k++) {
                try { e.pool[k].pause(); } catch (_) {}
              }
            }
          }
          if (ac && ac.state === 'running') ac.suspend().catch(() => {});
        } else if (!document.hidden && ac && ac.state === 'suspended') {
          ac.resume().catch(() => {});
        }
      },
      click() { tone(560, 0.05, 'triangle', 0.08, 380); },
      coin(now) {
        if (now - lastCoinPlay < 0.04) return;
        lastCoinPlay = now;
        if (now - lastCoinTime > 0.42) coinStep = 0;
        else coinStep = Math.min(PENTATONIC.length - 1, coinStep + 1);
        lastCoinTime = now;
        const f = PENTATONIC[coinStep];
        tone(f, 0.10, 'sine', 0.09, f * 1.04, 0);
        tone(f * 2, 0.055, 'triangle', 0.032, f * 2.06, 0.005);
      },
      coinTick(now) {
        if (now - lastTickPlay < 0.038) return;
        lastTickPlay = now;
        const f = 1318.5 + Math.random() * 220;
        tone(f, 0.05, 'sine', 0.05, f * 1.1, 0);
      },
      capture(tileCount, pctGain) {
        if (pctGain >= 4 && playCdnSfx('sfx_jackpot', 0.7)) return;
        const big = tileCount >= 35;
        const base = big ? 330 : 392;
        tone(base, 0.11, 'triangle', 0.13, base * 1.5, 0);
        tone(base * 1.25, 0.12, 'triangle', 0.12, base * 1.88, 0.05);
        tone(base * 1.5, 0.17, 'sine', 0.13, base * 2.0, 0.10);
        if (big) tone(base * 2.0, 0.22, 'sine', 0.14, base * 2.4, 0.15);
      },
      vault(isCrown) {
        if (playCdnSfx('sfx_jackpot', 0.72)) return;
        tone(220, 0.08, 'square', 0.09, 140, 0);
        noise(0.11, 0.14, 2200, 0.02);
        const notes = isCrown ? [523, 659, 784, 1046, 1318] : [440, 554, 659, 880];
        notes.forEach((n, i) => tone(n, 0.15, 'triangle', 0.12, n * 1.03, 0.05 + i * 0.05));
      },
      dash() {
        tone(240, 0.22, 'sawtooth', 0.1, 880, 0);
        tone(480, 0.20, 'sine', 0.09, 1320, 0.03);
        noise(0.16, 0.11, 1800, 0);
      },
      shieldShatter() {
        tone(140, 0.24, 'sine', 0.2, 48, 0);
        noise(0.22, 0.2, 3200, 0);
        tone(1480, 0.11, 'triangle', 0.1, 620, 0.02);
        tone(587, 0.14, 'sine', 0.1, 880, 0.14);
      },
      shieldReady() {
        tone(523, 0.09, 'sine', 0.1, 659, 0);
        tone(784, 0.16, 'sine', 0.12, 1046, 0.07);
      },
      kill() {
        if (playCdnSfx('sfx_slice', 0.78)) return;
        tone(115, 0.22, 'sine', 0.22, 40, 0);
        noise(0.14, 0.16, 950, 0);
        tone(440, 0.09, 'triangle', 0.13, 660, 0.05);
        tone(660, 0.11, 'triangle', 0.13, 880, 0.12);
        tone(880, 0.20, 'sine', 0.14, 1320, 0.18);
      },
      rankUp() {
        if (playCdnSfx('sfx_jackpot', 0.7)) return;
        [523, 659, 784, 1046].forEach((n, i) => tone(n, 0.18, 'triangle', 0.13, n * 1.02, i * 0.06));
      },
      death() {
        tone(220, 0.32, 'sawtooth', 0.14, 72, 0);
        tone(160, 0.40, 'triangle', 0.16, 48, 0.05);
        noise(0.24, 0.15, 650, 0.02);
      },
      buy() {
        tone(660, 0.08, 'triangle', 0.11, 880, 0);
        tone(988, 0.15, 'sine', 0.13, 1318, 0.07);
      },
      comboChime(comboCount) {
        const idx = clamp(comboCount - 1, 0, COMBO_PENTATONIC.length - 1);
        const f = COMBO_PENTATONIC[idx];
        tone(f, 0.15, 'triangle', 0.12, f * 1.02, 0);
        tone(f * 1.5, 0.10, 'sine', 0.065, f * 1.53, 0.025);
        if (comboCount >= 5) tone(f * 2, 0.13, 'sine', 0.055, f * 2.04, 0.05);
      },
      fever() {
        playCdnSfx('sfx_jackpot', 0.65);
        tone(130.81, 0.34, 'sawtooth', 0.1, 261.63, 0);
        const chord = [523.25, 659.25, 783.99, 1046.5, 1174.66, 1567.98];
        for (let i = 0; i < chord.length; i++) {
          tone(chord[i], 0.26, 'triangle', 0.10, chord[i] * 1.015, i * 0.04);
        }
      },
      questClear() {
        const notes = [587.33, 783.99, 987.77, 1174.66];
        for (let i = 0; i < notes.length; i++) {
          tone(notes[i], 0.15, 'triangle', 0.11, notes[i] * 1.03, i * 0.05);
        }
      },
    };
  })();

  // ===== FLAT GRID & ZERO-GC BFS BUFFERS =====
  const owner = new Uint8Array(TOTAL_CELLS);
  const trail = new Uint8Array(TOTAL_CELLS);
  const popStart = new Float32Array(TOTAL_CELLS);
  const bfsVisited = new Uint8Array(PAD * PAD);
  const bfsQueue = new Int32Array(PAD * PAD);
  const cellCounts = new Int32Array(16);

  // ===== PROCEDURAL PBR TEXTURES & SUNSET SKY DOME =====
  const texCache = Object.create(null);

  function makeCanvasTex(w, h, drawFn, repeatN, isLinear, maxAniso) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    drawFn(g, w, h);
    const tex = new THREE.CanvasTexture(c);
    if (!isLinear) tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (repeatN && repeatN > 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatN, repeatN);
    }
    if (maxAniso) tex.anisotropy = Math.min(8, maxAniso);
    tex.needsUpdate = true;
    return tex;
  }

  function createContactAOTexture() {
    return makeCanvasTex(128, 128, (g, W, H) => {
      const grad = g.createRadialGradient(W * 0.5, H * 0.5, W * 0.10, W * 0.5, H * 0.5, W * 0.5);
      grad.addColorStop(0, 'rgba(20, 10, 42, 0.72)');
      grad.addColorStop(0.55, 'rgba(28, 14, 52, 0.34)');
      grad.addColorStop(1, 'rgba(28, 14, 52, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
    }, 1, false);
  }

  // Sunlit-Twilight Wet Marble & Brushed Slate Monaco Arena Floor (8x8 repeats -> 8x8 grid cells per tile)
  function createArenaFloorPBR(maxAniso) {
    const CELLS_PER_REPEAT = 8;
    const REPEATS = GRID / CELLS_PER_REPEAT; // 8

    // 1. Albedo (sRGB): Checkered warm twilight travertine-marble & brushed indigo-slate with fine veins + champagne seams
    const map = makeCanvasTex(1024, 1024, (g, W, H) => {
      const step = W / CELLS_PER_REPEAT; // 128px per arena cell

      // Base twilight-champagne grout
      g.fillStyle = '#4e3c6b';
      g.fillRect(0, 0, W, H);

      for (let cy = 0; cy < CELLS_PER_REPEAT; cy++) {
        for (let cx = 0; cx < CELLS_PER_REPEAT; cx++) {
          const x = cx * step;
          const y = cy * step;
          const isLight = (cx + cy) % 2 === 0;
          const pad = 4;

          // Sunlit-twilight wet marble & warm brushed rose-slate slabs
          const grad = g.createLinearGradient(x, y, x + step, y + step);
          if (isLight) {
            grad.addColorStop(0, '#786191');
            grad.addColorStop(0.5, '#6a5382');
            grad.addColorStop(1, '#5e4876');
          } else {
            grad.addColorStop(0, '#624d7c');
            grad.addColorStop(0.5, '#55416e');
            grad.addColorStop(1, '#4b3863');
          }
          g.fillStyle = grad;
          g.fillRect(x + pad, y + pad, step - pad * 2, step - pad * 2);

          // Brushed mineral micro-streaks & warm sunlit marble veining
          g.save();
          g.beginPath();
          g.rect(x + pad, y + pad, step - pad * 2, step - pad * 2);
          g.clip();
          const seed = (cx * 37 + cy * 91) % 17;
          g.strokeStyle = isLight ? 'rgba(255, 224, 196, 0.16)' : 'rgba(255, 198, 178, 0.10)';
          g.lineWidth = 1.8;
          g.beginPath();
          g.moveTo(x - 10, y + 20 + seed * 4);
          g.bezierCurveTo(x + 42, y + 10 + seed * 2, x + 84, y + 92 - seed * 3, x + step + 10, y + 66 + seed * 2);
          g.stroke();

          g.strokeStyle = 'rgba(255, 196, 148, 0.09)';
          g.lineWidth = 3.2;
          g.beginPath();
          g.moveTo(x + 12 + seed * 3, y - 6);
          g.quadraticCurveTo(x + 64, y + 64, x + step - 8, y + step + 6);
          g.stroke();
          g.restore();

          // Subtle chamfered sunlit highlight edge
          g.strokeStyle = 'rgba(255, 222, 190, 0.22)';
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(x + pad + 1, y + step - pad - 1);
          g.lineTo(x + pad + 1, y + pad + 1);
          g.lineTo(x + step - pad - 1, y + pad + 1);
          g.stroke();

          // Hairline champagne-gold inlay along major 4-cell luxury court lines
          if (cx % 4 === 0) {
            g.fillStyle = 'rgba(255, 206, 142, 0.36)';
            g.fillRect(x, y, 2.5, step);
          }
          if (cy % 4 === 0) {
            g.fillStyle = 'rgba(255, 206, 142, 0.36)';
            g.fillRect(x, y, step, 2.5);
          }
        }
      }
    }, REPEATS, false, maxAniso);

    // 2. Roughness Map (linear): Glossy wet-marble interiors (~0.24) + matte stone grout seams (~0.84)
    const roughnessMap = makeCanvasTex(1024, 1024, (g, W, H) => {
      const step = W / CELLS_PER_REPEAT;
      // Matte stone grout seams
      g.fillStyle = 'rgb(214, 214, 214)';
      g.fillRect(0, 0, W, H);

      for (let cy = 0; cy < CELLS_PER_REPEAT; cy++) {
        for (let cx = 0; cx < CELLS_PER_REPEAT; cx++) {
          const x = cx * step;
          const y = cy * step;
          const isLight = (cx + cy) % 2 === 0;
          const pad = 5;
          // Glossy wet-marble interior catching sunset reflections!
          const v = isLight ? 44 : 60;
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(x + pad, y + pad, step - pad * 2, step - pad * 2);

          // Subtle wet sheen puddle variation
          const rg = g.createRadialGradient(x + step * 0.42, y + step * 0.38, 6, x + step * 0.5, y + step * 0.5, step * 0.52);
          rg.addColorStop(0, 'rgba(34, 34, 34, 0.48)');
          rg.addColorStop(1, 'rgba(95, 95, 95, 0)');
          g.fillStyle = rg;
          g.fillRect(x + pad, y + pad, step - pad * 2, step - pad * 2);
        }
      }
    }, REPEATS, true, maxAniso);

    // 3. Bump Map (linear): Raised polished marble slabs + recessed grout seams + subtle brushed slate micro-grain
    const bumpMap = makeCanvasTex(1024, 1024, (g, W, H) => {
      const step = W / CELLS_PER_REPEAT;
      // Deep recessed grout
      g.fillStyle = 'rgb(42, 42, 42)';
      g.fillRect(0, 0, W, H);

      for (let cy = 0; cy < CELLS_PER_REPEAT; cy++) {
        for (let cx = 0; cx < CELLS_PER_REPEAT; cx++) {
          const x = cx * step;
          const y = cy * step;
          g.fillStyle = 'rgb(154, 154, 154)';
          g.fillRect(x + 3, y + 3, step - 6, step - 6);
          g.fillStyle = 'rgb(212, 212, 212)';
          g.fillRect(x + 6, y + 6, step - 12, step - 12);
        }
      }
      // Subtle mineral grain
      for (let i = 0; i < 6000; i++) {
        const px = (i * 4999) % W;
        const py = (i * 7823) % H;
        g.fillStyle = (i & 1) ? 'rgba(240,240,240,0.18)' : 'rgba(170,170,170,0.18)';
        g.fillRect(px, py, 2, 2);
      }
    }, REPEATS, true, maxAniso);

    return { map, roughnessMap, bumpMap };
  }

  // Glossy beveled tile cap texture (multiplied by per-instance color in InstancedMesh!)
  function createBevelTileTexture() {
    return makeCanvasTex(128, 128, (g, W, H) => {
      g.fillStyle = '#cfcfcf';
      g.fillRect(0, 0, W, H);

      // Soft inner bevel frame
      const grad = g.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.5, '#f0f0f0');
      grad.addColorStop(1, '#d8d8d8');
      g.fillStyle = grad;
      g.fillRect(7, 7, W - 14, H - 14);

      // Diagonal glass-lacquer specular gleam
      g.fillStyle = 'rgba(255, 255, 255, 0.22)';
      g.beginPath();
      g.moveTo(10, 10);
      g.lineTo(74, 10);
      g.lineTo(10, 74);
      g.closePath();
      g.fill();

      // Subtle inner chamfer outline
      g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      g.lineWidth = 3;
      g.strokeRect(10, 10, W - 20, H - 20);
    }, 1, false);
  }

  // Monaco GP red-and-cream chevron rumble curb texture
  function createCurbTexture() {
    return makeCanvasTex(512, 64, (g, W, H) => {
      const stripes = 16;
      const sw = W / stripes;
      for (let i = 0; i < stripes; i++) {
        g.fillStyle = (i % 2 === 0) ? '#f43f5e' : '#fff7ed';
        g.fillRect(i * sw, 0, sw + 1, H);
      }
      g.fillStyle = 'rgba(42, 16, 74, 0.14)';
      g.fillRect(0, H - 8, W, 8);
    }, 6, false);
  }

  // Dramatic Golden-Coral-to-Twilight-Indigo Monaco Sunset Sky Dome Shader
  function createSunsetSkyDomeMaterial(isEnvMap) {
    const sunDir = new THREE.Vector3(-0.36, 0.21, -0.91).normalize();
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uSunDir: { value: sunDir },
        uIsEnv: { value: isEnvMap ? 1.0 : 0.0 },
      },
      vertexShader: [
        'varying vec3 vDir;',
        'void main() {',
        '  vDir = normalize(position);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uSunDir;',
        'uniform float uIsEnv;',
        'varying vec3 vDir;',
        'void main() {',
        '  vec3 d = normalize(vDir);',
        '  float h = clamp(d.y, -1.0, 1.0);',
        '  vec3 seaDeep   = vec3(0.14, 0.08, 0.28);',
        '  vec3 horizon   = vec3(1.00, 0.60, 0.46);', // #ff9a76 warm coral-amber
        '  vec3 roseBand  = vec3(0.79, 0.42, 0.58);', // dusky riviera rose
        '  vec3 zenith    = vec3(0.235, 0.118, 0.439);', // #3c1e70 deep twilight violet
        '  vec3 sky = mix(horizon, roseBand, smoothstep(0.0, 0.28, max(h, 0.0)));',
        '  sky = mix(sky, zenith, smoothstep(0.20, 0.85, max(h, 0.0)));',
        '  vec3 col = mix(seaDeep, sky, smoothstep(-0.14, 0.05, h));',
        '  // Warm amber-coral horizon band near sunset azimuth',
        '  float sunDot = max(dot(d, uSunDir), 0.0);',
        '  col += vec3(1.0, 0.68, 0.36) * pow(sunDot, 5.0) * (0.45 + uIsEnv * 0.25);',
        '  col += vec3(1.0, 0.86, 0.56) * pow(sunDot, 28.0) * (0.55 + uIsEnv * 0.35);',
        '  // Low glowing amber sunset solar disc',
        '  float disc = smoothstep(0.9945, 0.9985, sunDot);',
        '  col += vec3(1.85, 1.28, 0.64) * disc * (1.0 + uIsEnv * 0.55);',
        '  // Soft Riviera sunset cloud ribbons',
        '  if (h > 0.02 && h < 0.48) {',
        '    float wave = sin(d.x * 9.0 + d.z * 5.0) * cos(d.z * 7.0 - d.x * 4.0);',
        '    float cloud = smoothstep(0.25, 0.85, wave) * smoothstep(0.02, 0.14, h) * (1.0 - smoothstep(0.24, 0.48, h));',
        '    col = mix(col, vec3(1.0, 0.74, 0.58), cloud * 0.22);',
        '  }',
        '  // Electric-cyan twilight rim lobe in PMREM IBL for sleek metallic reflections',
        '  if (uIsEnv > 0.5) {',
        '    vec3 cyanRim = normalize(vec3(0.55, 0.35, 0.75));',
        '    col += vec3(0.24, 0.88, 1.0) * pow(max(dot(d, cyanRim), 0.0), 4.0) * 0.52;',
        '  }',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });
  }

  // ===== SHARED GEOMETRIES & MATERIALS =====
  let GEO = null;
  let MAT = null;

  function initSharedAssets() {
    if (GEO) return;
    texCache.contactAO = createContactAOTexture();
    texCache.bevelTile = createBevelTileTexture();
    texCache.curb = createCurbTexture();

    GEO = {
      box: new THREE.BoxGeometry(1, 1, 1),
      aoPlane: new THREE.PlaneGeometry(1, 1),
      turfTile: new THREE.BoxGeometry(1.39, 0.28, 1.39),
      trailOuter: new THREE.BoxGeometry(1.12, 0.32, 1.12),
      trailCore: new THREE.BoxGeometry(0.54, 0.42, 0.54),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
      cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
      cone: new THREE.ConeGeometry(1, 1, 8),
      cone4: new THREE.ConeGeometry(1, 1, 4),
      sphere: new THREE.SphereGeometry(1, 10, 8),
      sphereLow: new THREE.SphereGeometry(1, 8, 6),
      octa: new THREE.OctahedronGeometry(1, 0),
      wheel: new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10),
      hub: new THREE.CylinderGeometry(0.16, 0.16, 0.26, 8),
      coin: new THREE.CylinderGeometry(0.36, 0.36, 0.10, 8),
      ringThin: new THREE.TorusGeometry(1, 0.045, 6, 24),
      ringShock: new THREE.TorusGeometry(1, 0.022, 6, 28),
      auraDisc: new THREE.RingGeometry(0.84, 1.08, 24),
    };

    // Align flat XZ shapes so they rotate cleanly around Y (NEVER rotation.z!)
    GEO.aoPlane.rotateX(-Math.PI * 0.5);
    GEO.wheel.rotateZ(Math.PI * 0.5);
    GEO.hub.rotateZ(Math.PI * 0.5);
    GEO.coin.rotateX(Math.PI * 0.5);
    GEO.ringThin.rotateX(-Math.PI * 0.5);
    GEO.ringShock.rotateX(-Math.PI * 0.5);
    GEO.auraDisc.rotateX(-Math.PI * 0.5);

    const std = (color, roughness, metalness, extra) => new THREE.MeshStandardMaterial(Object.assign({
      color,
      roughness: roughness ?? 0.45,
      metalness: metalness ?? 0.15,
      envMapIntensity: 1.15,
    }, extra || {}));

    MAT = {
      contactAO: new THREE.MeshBasicMaterial({
        map: texCache.contactAO,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      }),
      turfInstanced: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        map: texCache.bevelTile,
        roughness: 0.22,
        metalness: 0.24,
        envMapIntensity: 1.38,
      }),
      trailOuterInst: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.78,
        toneMapped: false,
      }),
      trailCoreInst: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.92,
        toneMapped: false,
      }),
      coinInstanced: new THREE.MeshStandardMaterial({
        color: '#ffd64d',
        emissive: '#f59e0b',
        emissiveIntensity: 0.62,
        roughness: 0.16,
        metalness: 0.88,
        envMapIntensity: 1.5,
      }),
      tire: std('#1e1a2b', 0.84, 0.05, { envMapIntensity: 0.55 }),
      chrome: std('#e2e8f0', 0.14, 0.88, { envMapIntensity: 1.55 }),
      carbon: std('#221b38', 0.42, 0.35, { envMapIntensity: 1.1 }),
      alabaster: std('#fff5eb', 0.62, 0.06, { envMapIntensity: 0.95 }),
      terraceStone: std('#eadbd2', 0.72, 0.05, { envMapIntensity: 0.85 }),
      villaPeach: std('#f6c3a8', 0.68, 0.04, { envMapIntensity: 0.85 }),
      villaRose: std('#df9aa7', 0.68, 0.04, { envMapIntensity: 0.85 }),
      villaCream: std('#f8e8d8', 0.66, 0.04, { envMapIntensity: 0.85 }),
      villaRoof: std('#683b6e', 0.62, 0.08, { envMapIntensity: 0.8 }),
      windowWarm: std('#ffe8a3', 0.18, 0.1, { emissive: '#ffae42', emissiveIntensity: 1.45 }),
      palmTrunk: std('#7c5248', 0.85, 0.03, { envMapIntensity: 0.6 }),
      palmFrondA: std('#1c7c6e', 0.66, 0.05, { envMapIntensity: 0.85 }),
      palmFrondB: std('#279e88', 0.64, 0.05, { envMapIntensity: 0.85 }),
      curb: new THREE.MeshStandardMaterial({ map: texCache.curb, roughness: 0.55, metalness: 0.08, envMapIntensity: 0.9 }),
      railGold: std('#ffcf75', 0.18, 0.65, { emissive: '#ff9642', emissiveIntensity: 1.55 }),
      railCyan: std('#67f3ff', 0.15, 0.45, { emissive: '#06d6f0', emissiveIntensity: 1.65 }),
      lampGlow: std('#fff1c7', 0.14, 0.05, { emissive: '#ffc168', emissiveIntensity: 1.8 }),
      gold: std('#fbbf24', 0.16, 0.88, { emissive: '#d97706', emissiveIntensity: 0.42, envMapIntensity: 1.55 }),
      crownGold: std('#fde047', 0.14, 0.90, { emissive: '#f59e0b', emissiveIntensity: 0.95, envMapIntensity: 1.6 }),
      rubyGem: std('#fb7185', 0.12, 0.25, { emissive: '#f43f5e', emissiveIntensity: 1.75 }),
      cyanGem: std('#67e8f9', 0.12, 0.25, { emissive: '#06d6f0', emissiveIntensity: 1.85 }),
      vaultDark: std('#291c45', 0.34, 0.48, { envMapIntensity: 1.2 }),
      flameAmber: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.2, 0.35), transparent: true, opacity: 0.9, toneMapped: false }),
      flameCyan: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.75, 2.1), transparent: true, opacity: 0.92, toneMapped: false }),
      shieldDome: new THREE.MeshStandardMaterial({
        color: '#67e8f9',
        emissive: '#22d3ee',
        emissiveIntensity: 0.65,
        roughness: 0.08,
        metalness: 0.15,
        transparent: true,
        opacity: 0.075,
        depthWrite: false,
      }),
      shieldRing: new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.35, 1.55, 1.85),
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
      feverRing: new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.0, 1.45, 0.35),
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
    };
  }

  function addPart(parent, geo, mat, sx, sy, sz, px, py, pz, castShadow, rx, ry, rz) {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(px || 0, py || 0, pz || 0);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    if (castShadow) m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // ===== ARTICULATED 3D BANDIT KART BUILDER =====
  function buildKartMesh(palette, isPlayer) {
    const root = new THREE.Group();

    // Grounded Contact AO Decal
    const ao = new THREE.Mesh(GEO.aoPlane, MAT.contactAO);
    ao.scale.set(2.35, 1, 2.85);
    ao.position.y = 0.03;
    ao.renderOrder = 1;
    root.add(ao);

    // Tilting Chassis Group (leans into drift turns + suspension bounce)
    const chassis = new THREE.Group();
    root.add(chassis);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: palette.body,
      roughness: 0.18,
      metalness: isPlayer ? 0.55 : 0.42,
      emissive: palette.body,
      emissiveIntensity: isPlayer ? 0.14 : 0.08,
      envMapIntensity: 1.45,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: palette.accent,
      roughness: 0.2,
      metalness: 0.35,
      emissive: isPlayer ? palette.accent : '#000000',
      emissiveIntensity: isPlayer ? 0.55 : 0.0,
      envMapIntensity: 1.4,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: palette.dark,
      roughness: 0.45,
      metalness: 0.3,
      envMapIntensity: 1.0,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: palette.visor,
      emissive: palette.visor,
      emissiveIntensity: 0.95,
      roughness: 0.12,
      metalness: 0.4,
    });

    // Lower monocoque chassis + tapered front nose (+Z is forward)
    addPart(chassis, GEO.box, bodyMat, 1.02, 0.34, 1.72, 0, 0.42, 0.04, true);
    addPart(chassis, GEO.box, bodyMat, 0.72, 0.26, 0.62, 0, 0.38, 1.02, false, 0.12, 0, 0);
    addPart(chassis, GEO.box, accentMat, 0.32, 0.08, 1.92, 0, 0.58, 0.22, false);

    // Sculpted side-pod fenders
    addPart(chassis, GEO.box, accentMat, 0.28, 0.28, 1.15, -0.60, 0.40, -0.05, false);
    addPart(chassis, GEO.box, accentMat, 0.28, 0.28, 1.15,  0.60, 0.40, -0.05, false);

    // Chrome front bumper bar + glowing twin headlights
    addPart(chassis, GEO.box, MAT.chrome, 1.08, 0.12, 0.14, 0, 0.28, 1.32, false);
    addPart(chassis, GEO.box, MAT.lampGlow, 0.22, 0.11, 0.08, -0.34, 0.42, 1.28, false);
    addPart(chassis, GEO.box, MAT.lampGlow, 0.22, 0.11, 0.08,  0.34, 0.42, 1.28, false);

    // Rear twin-pylon luxury racing spoiler wing
    addPart(chassis, GEO.box, darkMat, 0.10, 0.44, 0.16, -0.44, 0.76, -0.78, false, -0.18, 0, 0);
    addPart(chassis, GEO.box, darkMat, 0.10, 0.44, 0.16,  0.44, 0.76, -0.78, false, -0.18, 0, 0);
    addPart(chassis, GEO.box, bodyMat, 1.38, 0.09, 0.34, 0, 0.98, -0.84, true, 0.14, 0, 0);
    addPart(chassis, GEO.box, accentMat, 0.08, 0.24, 0.40, -0.70, 0.96, -0.84, false);
    addPart(chassis, GEO.box, accentMat, 0.08, 0.24, 0.40,  0.70, 0.96, -0.84, false);

    // Cockpit tub, steering column & Helmeted Bandit Driver
    addPart(chassis, GEO.box, darkMat, 0.68, 0.28, 0.66, 0, 0.62, -0.16, false);
    addPart(chassis, GEO.box, bodyMat, 0.56, 0.44, 0.36, 0, 0.86, -0.22, false); // driver shoulders/jacket
    addPart(chassis, GEO.sphere, darkMat, 0.33, 0.33, 0.34, 0, 1.28, -0.16, true); // bandit helmet
    addPart(chassis, GEO.box, visorMat, 0.48, 0.15, 0.26, 0, 1.30, 0.03, false); // glowing racing visor
    addPart(chassis, GEO.box, accentMat, 0.12, 0.36, 0.46, 0, 1.42, -0.18, false); // helmet crest stripe

    // Twin chrome exhaust pipes + dynamic HDR boost flames (at -Z rear)
    addPart(chassis, GEO.cyl8, MAT.chrome, 0.10, 0.42, 0.10, -0.26, 0.44, -0.96, false, Math.PI * 0.44, 0, 0);
    addPart(chassis, GEO.cyl8, MAT.chrome, 0.10, 0.42, 0.10,  0.26, 0.44, -0.96, false, Math.PI * 0.44, 0, 0);

    const flameL = new THREE.Mesh(GEO.cone, MAT.flameAmber);
    flameL.rotation.x = -Math.PI * 0.5;
    flameL.scale.set(0.14, 0.72, 0.14);
    flameL.position.set(-0.26, 0.44, -1.36);
    chassis.add(flameL);

    const flameR = new THREE.Mesh(GEO.cone, MAT.flameAmber);
    flameR.rotation.x = -Math.PI * 0.5;
    flameR.scale.set(0.14, 0.72, 0.14);
    flameR.position.set(0.26, 0.44, -1.36);
    chassis.add(flameR);

    // 4 Spinning Rubber Wheels (Front steerable pivots + wider Rear slicks)
    const wheels = [];
    function makeWheel(sx, sy, sz) {
      const wg = new THREE.Group();
      const tire = new THREE.Mesh(GEO.wheel, MAT.tire);
      tire.scale.set(sx, sy, sz);
      wg.add(tire);
      const hub = new THREE.Mesh(GEO.hub, MAT.chrome);
      hub.scale.set(sx, sy, sz);
      wg.add(hub);
      wheels.push(wg);
      return wg;
    }

    const flPivot = new THREE.Group();
    flPivot.position.set(-0.74, 0.32, 0.76);
    flPivot.add(makeWheel(0.96, 0.96, 0.96));
    root.add(flPivot);

    const frPivot = new THREE.Group();
    frPivot.position.set(0.74, 0.32, 0.76);
    frPivot.add(makeWheel(0.96, 0.96, 0.96));
    root.add(frPivot);

    const rlWheel = makeWheel(1.22, 1.12, 1.12);
    rlWheel.position.set(-0.78, 0.36, -0.66);
    root.add(rlWheel);

    const rrWheel = makeWheel(1.22, 1.12, 1.12);
    rrWheel.position.set(0.78, 0.36, -0.66);
    root.add(rrWheel);

    // Player-only Golden Shield bubble & Fever ground ring (XZ rings use rotation.y ONLY!)
    let shieldGroup = null;
    let shieldRing = null;
    let feverRing = null;
    if (isPlayer) {
      shieldGroup = new THREE.Group();
      const dome = new THREE.Mesh(GEO.sphere, MAT.shieldDome);
      dome.scale.set(1.52, 1.05, 1.68);
      dome.position.y = 0.72;
      shieldGroup.add(dome);
      shieldRing = new THREE.Mesh(GEO.ringThin, MAT.shieldRing);
      shieldRing.scale.set(1.52, 1.52, 1.52);
      shieldRing.position.y = 0.16;
      shieldGroup.add(shieldRing);
      root.add(shieldGroup);

      feverRing = new THREE.Mesh(GEO.auraDisc, MAT.feverRing);
      feverRing.scale.set(1.85, 1, 1.85);
      feverRing.position.y = 0.08;
      feverRing.visible = false;
      root.add(feverRing);
    }

    return {
      root,
      chassis,
      flPivot,
      frPivot,
      wheels,
      flameL,
      flameR,
      bodyMat,
      shieldGroup,
      shieldRing,
      feverRing,
    };
  }

  // Articulated Floating 3D Golden Crown for #1 Turf Leader
  function buildLeaderCrown() {
    const g = new THREE.Group();
    addPart(g, GEO.cyl8, MAT.crownGold, 0.44, 0.24, 0.44, 0, 0.12, 0, false);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      addPart(g, GEO.cone4, MAT.crownGold, 0.16, 0.36, 0.16, Math.cos(a) * 0.34, 0.36, Math.sin(a) * 0.34, false, 0, a, 0);
    }
    addPart(g, GEO.octa, MAT.rubyGem, 0.13, 0.15, 0.13, 0, 0.16, 0.44, false);
    addPart(g, GEO.octa, MAT.cyanGem, 0.11, 0.13, 0.11, 0.42, 0.16, 0, false);
    addPart(g, GEO.octa, MAT.cyanGem, 0.11, 0.13, 0.11, -0.42, 0.16, 0, false);
    return g;
  }

  // 3D Spinning Golden Vault Chest (Lucky & Royal Crown tiers)
  function buildVaultMesh(tier) {
    const isCrown = tier === 'crown';
    const g = new THREE.Group();

    const ao = new THREE.Mesh(GEO.aoPlane, MAT.contactAO);
    ao.scale.set(2.5, 1, 2.2);
    ao.position.y = 0.04;
    g.add(ao);

    const ringMat = new THREE.MeshBasicMaterial({
      color: isCrown ? new THREE.Color(1.9, 0.55, 1.85) : new THREE.Color(1.95, 1.45, 0.35),
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const ring = new THREE.Mesh(GEO.auraDisc, ringMat);
    ring.scale.set(1.42, 1, 1.42);
    ring.position.y = 0.08;
    g.add(ring);

    const chestBody = new THREE.Group();
    chestBody.position.y = 0.25;
    g.add(chestBody);

    const primaryMat = isCrown
      ? new THREE.MeshStandardMaterial({ color: '#e879f9', emissive: '#a21caf', emissiveIntensity: 0.45, roughness: 0.18, metalness: 0.75, envMapIntensity: 1.5 })
      : MAT.gold;

    addPart(chestBody, GEO.box, MAT.vaultDark, 1.58, 0.92, 1.18, 0, 0.46, 0, true);
    addPart(chestBody, GEO.box, primaryMat, 1.66, 0.16, 1.26, 0, 0.14, 0, false);
    addPart(chestBody, GEO.box, primaryMat, 1.66, 0.16, 1.26, 0, 0.88, 0, false);
    addPart(chestBody, GEO.box, primaryMat, 0.20, 0.96, 1.26, -0.56, 0.48, 0, false);
    addPart(chestBody, GEO.box, primaryMat, 0.20, 0.96, 1.26,  0.56, 0.48, 0, false);
    // Arched lid
    addPart(chestBody, GEO.cyl, primaryMat, 0.58, 1.56, 0.58, 0, 0.94, 0, true, 0, 0, Math.PI * 0.5);
    // Glowing lock clasp
    addPart(chestBody, GEO.box, isCrown ? MAT.rubyGem : MAT.cyanGem, 0.28, 0.34, 0.14, 0, 0.74, 0.62, false);

    // Floating spinning gem / crown beacon above chest
    const gem = new THREE.Mesh(GEO.octa, isCrown ? MAT.rubyGem : MAT.cyanGem);
    gem.scale.set(0.36, 0.52, 0.36);
    gem.position.y = 2.05;
    g.add(gem);

    return { group: g, chestBody, gem, ring };
  }

  // Build Luxury Monaco Stadium Barrier Rails & Outer Palm-Lined Riviera Terraces (Instanced + Directional Culling)
  function buildRivieraSurroundings(worldGroup) {
    // 1. Twilight Mediterranean Sea reflecting sunset
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 520),
      new THREE.MeshStandardMaterial({
        color: '#251a48',
        roughness: 0.14,
        metalness: 0.48,
        envMapIntensity: 1.55,
      })
    );
    sea.rotation.x = -Math.PI * 0.5;
    sea.position.y = -1.6;
    worldGroup.add(sea);

    // 2. Stepped Alabaster Stadium Plinth under arena
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(WORLD + 4.4, 1.65, WORLD + 4.4),
      MAT.terraceStone
    );
    plinth.position.y = -0.84;
    plinth.receiveShadow = true;
    worldGroup.add(plinth);

    // Outer waterfront stone promenade ring
    const promOuter = new THREE.Mesh(
      new THREE.BoxGeometry(WORLD + 22, 1.15, WORLD + 22),
      MAT.alabaster
    );
    promOuter.position.y = -1.18;
    promOuter.receiveShadow = true;
    worldGroup.add(promOuter);

    // Helper: commit array of matrix transforms into a single InstancedMesh
    const tmpObj = new THREE.Group();
    const tmpParentMat = new THREE.Matrix4();
    const tmpLocalMat = new THREE.Matrix4();
    const tmpFinalMat = new THREE.Matrix4();

    function makeStaticInst(parent, geo, mat, mats) {
      if (!mats.length) return null;
      const im = new THREE.InstancedMesh(geo, mat, mats.length);
      for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
      im.instanceMatrix.needsUpdate = true;
      im.frustumCulled = false;
      im.castShadow = false;
      im.receiveShadow = false;
      parent.add(im);
      return im;
    }

    function pushBox(arr, sx, sy, sz, px, py, pz, rx, ry, rz) {
      tmpObj.position.set(px || 0, py || 0, pz || 0);
      tmpObj.rotation.set(rx || 0, ry || 0, rz || 0);
      tmpObj.scale.set(sx, sy, sz);
      tmpObj.updateMatrix();
      arr.push(tmpObj.matrix.clone());
    }

    function pushPalm(trunkArr, frondAArr, frondBArr, bx, by, bz, scale, leanAngle) {
      const segs = 5;
      let curY = 0;
      let curX = 0;
      for (let i = 0; i < segs; i++) {
        const h = 1.45 * scale;
        const r = (0.34 - i * 0.042) * scale;
        const tilt = (i * 0.065) * Math.cos(leanAngle);
        pushBox(trunkArr, r, h, r, bx + curX, by + curY + h * 0.5, bz, 0, 0, -tilt);
        curX += Math.sin(tilt) * h * 0.75;
        curY += h * 0.94;
      }
      const crownX = bx + curX;
      const crownY = by + curY;
      const frondCount = 7;
      for (let f = 0; f < frondCount; f++) {
        const a = (f / frondCount) * Math.PI * 2 + leanAngle;
        tmpObj.position.set(crownX, crownY, bz);
        tmpObj.rotation.set(0, a, 0);
        tmpObj.scale.set(1, 1, 1);
        tmpObj.updateMatrix();
        tmpParentMat.copy(tmpObj.matrix);

        const targetArr = (f % 2 === 0) ? frondAArr : frondBArr;
        tmpObj.position.set(0, 0.18 * scale, 1.25 * scale);
        tmpObj.rotation.set(0.26, 0, 0);
        tmpObj.scale.set(0.42 * scale, 0.10 * scale, 2.55 * scale);
        tmpObj.updateMatrix();
        tmpLocalMat.copy(tmpObj.matrix);
        tmpFinalMat.multiplyMatrices(tmpParentMat, tmpLocalMat);
        targetArr.push(tmpFinalMat.clone());

        tmpObj.position.set(0, -0.34 * scale, 2.95 * scale);
        tmpObj.rotation.set(0.68, 0, 0);
        tmpObj.scale.set(0.30 * scale, 0.08 * scale, 1.55 * scale);
        tmpObj.updateMatrix();
        tmpLocalMat.copy(tmpObj.matrix);
        tmpFinalMat.multiplyMatrices(tmpParentMat, tmpLocalMat);
        targetArr.push(tmpFinalMat.clone());
      }
    }

    // 3. Monaco GP Red/Cream Chevron Rumble Curbs + Glowing Luxury Barrier Rails
    const edge = HALF_WORLD + 0.65;
    const wallLen = WORLD + 1.4;
    const sides = [
      { key: 'N', x: 0, z: -edge, ry: 0 },
      { key: 'S', x: 0, z:  edge, ry: Math.PI },
      { key: 'W', x: -edge, z: 0, ry: Math.PI * 0.5 },
      { key: 'E', x:  edge, z: 0, ry: -Math.PI * 0.5 },
    ];

    const perimGroups = { N: new THREE.Group(), S: new THREE.Group(), W: new THREE.Group(), E: new THREE.Group() };
    gfx.perimeterGroups = perimGroups;

    for (let s = 0; s < sides.length; s++) {
      const sd = sides[s];
      const sg = new THREE.Group();
      sg.position.set(sd.x, 0, sd.z);
      sg.rotation.y = sd.ry;

      addPart(sg, GEO.box, MAT.curb, wallLen, 0.34, 1.1, 0, 0.17, -0.1, false);
      addPart(sg, GEO.box, MAT.alabaster, wallLen, 0.72, 0.45, 0, 0.52, -0.68, false);
      addPart(sg, GEO.box, MAT.railGold, wallLen, 0.14, 0.18, 0, 1.06, -0.62, false);
      addPart(sg, GEO.box, MAT.railCyan, wallLen, 0.10, 0.16, 0, 0.64, -0.44, false);

      const stanchions = [];
      const lampPoles = [];
      const lampGlobes = [];
      for (let k = -42; k <= 42; k += 12) {
        pushBox(stanchions, 0.24, 1.24, 0.34, k, 0.62, -0.68, 0, 0, 0);
        if (Math.abs(k) % 24 === 6) {
          pushBox(lampPoles, 0.14, 3.8, 0.14, k, 1.6, -4.6, 0, 0, 0);
          pushBox(lampGlobes, 0.44, 0.44, 0.44, k, 3.65, -4.6, 0, 0, 0);
        }
      }
      makeStaticInst(sg, GEO.box, MAT.chrome, stanchions);
      makeStaticInst(sg, GEO.cyl8, MAT.carbon, lampPoles);
      makeStaticInst(sg, GEO.sphereLow, MAT.lampGlow, lampGlobes);
      worldGroup.add(sg);
    }

    // 4. Grand Corner Beacon Pylons (batched)
    const corners = [
      [-HALF_WORLD - 1.5, -HALF_WORLD - 1.5],
      [ HALF_WORLD + 1.5, -HALF_WORLD - 1.5],
      [-HALF_WORLD - 1.5,  HALF_WORLD + 1.5],
      [ HALF_WORLD + 1.5,  HALF_WORLD + 1.5],
    ];
    const cornerBase = [], cornerTrim = [], cornerGem = [];
    for (let i = 0; i < corners.length; i++) {
      const [cx, cz] = corners[i];
      pushBox(cornerBase, 2.4, 3.2, 2.4, cx, 1.5, cz);
      pushBox(cornerTrim, 2.55, 0.26, 2.55, cx, 2.65, cz);
      pushBox(cornerGem, 0.65, 0.95, 0.65, cx, 3.85, cz);
    }
    makeStaticInst(worldGroup, GEO.box, MAT.alabaster, cornerBase);
    makeStaticInst(worldGroup, GEO.box, MAT.railGold, cornerTrim);
    makeStaticInst(worldGroup, GEO.octa, MAT.railCyan, cornerGem);

    // 5. Outer Palm-Lined Riviera Promenade Trees (instanced per compass side for distance culling!)
    const sidePalmData = {
      N: { t: [], a: [], b: [] },
      S: { t: [], a: [], b: [] },
      W: { t: [], a: [], b: [] },
      E: { t: [], a: [], b: [] },
    };
    for (let i = 0; i < 8; i++) {
      const off = -42 + i * 12;
      pushPalm(sidePalmData.N.t, sidePalmData.N.a, sidePalmData.N.b, off, -0.6, -HALF_WORLD - 6.8, 0.95 + (i % 3) * 0.14, i * 0.7);
      pushPalm(sidePalmData.S.t, sidePalmData.S.a, sidePalmData.S.b, off, -0.6, HALF_WORLD + 6.8, 0.92 + ((i + 1) % 3) * 0.13, i * 0.9 + 1.4);
      pushPalm(sidePalmData.W.t, sidePalmData.W.a, sidePalmData.W.b, -HALF_WORLD - 6.8, -0.6, off, 0.96 + ((i + 2) % 3) * 0.12, i * 0.6 + 2.2);
      pushPalm(sidePalmData.E.t, sidePalmData.E.a, sidePalmData.E.b, HALF_WORLD + 6.8, -0.6, off, 0.94 + (i % 2) * 0.16, i * 1.1 + 0.5);
    }
    for (const key of ['N', 'S', 'W', 'E']) {
      makeStaticInst(perimGroups[key], GEO.cyl8, MAT.palmTrunk, sidePalmData[key].t);
      makeStaticInst(perimGroups[key], GEO.box, MAT.palmFrondA, sidePalmData[key].a);
      makeStaticInst(perimGroups[key], GEO.box, MAT.palmFrondB, sidePalmData[key].b);
    }

    // 6. Distant Stepped Riviera Terrace Villas (batched into InstancedMesh per compass side!)
    const villaMats = [MAT.villaPeach, MAT.villaRose, MAT.villaCream];
    const villaN = [[], [], []], roofN = [], winN = [];
    for (let i = 0; i < 11; i++) {
      const vx = -68 + i * 13.6;
      const vz = -HALF_WORLD - 22 - (i % 3) * 6;
      const vh = 6.5 + (i % 4) * 3.4;
      const vw = 8.4 + (i % 2) * 2.4;
      const vd = 7.2;
      pushBox(villaN[i % 3], vw, vh, vd, vx, vh * 0.5 - 1.5, vz);
      pushBox(roofN, vw + 0.6, 0.7, vd + 0.6, vx, vh - 1.35, vz);
      for (let w = -1; w <= 1; w++) {
        pushBox(winN, 1.5, 1.2, 0.16, vx + w * 2.4, vh - 3.6, vz + vd * 0.5 + 0.05);
      }
    }
    for (let m = 0; m < 3; m++) makeStaticInst(perimGroups.N, GEO.box, villaMats[m], villaN[m]);
    makeStaticInst(perimGroups.N, GEO.box, MAT.villaRoof, roofN);
    makeStaticInst(perimGroups.N, GEO.box, MAT.windowWarm, winN);

    const villaW = [[], [], []], winW = [];
    const villaE = [[], [], []], winE = [];
    for (let i = 0; i < 7; i++) {
      const vz = -46 + i * 15;
      const vh = 6.0 + (i % 3) * 3.2;
      pushBox(villaW[(i + 1) % 3], 7.4, vh, 9.2, -HALF_WORLD - 23 - (i % 2) * 5, vh * 0.5 - 1.5, vz);
      pushBox(winW, 0.16, 1.2, 2.2, -HALF_WORLD - 19.2 - (i % 2) * 5, vh - 3.4, vz);
      pushBox(villaE[(i + 2) % 3], 7.4, vh, 9.2, HALF_WORLD + 23 + (i % 2) * 5, vh * 0.5 - 1.5, vz);
      pushBox(winE, 0.16, 1.2, 2.2, HALF_WORLD + 19.2 + (i % 2) * 5, vh - 3.4, vz);
    }
    for (let m = 0; m < 3; m++) {
      makeStaticInst(perimGroups.W, GEO.box, villaMats[m], villaW[m]);
      makeStaticInst(perimGroups.E, GEO.box, villaMats[m], villaE[m]);
    }
    makeStaticInst(perimGroups.W, GEO.box, MAT.windowWarm, winW);
    makeStaticInst(perimGroups.E, GEO.box, MAT.windowWarm, winE);

    worldGroup.add(perimGroups.N);
    worldGroup.add(perimGroups.S);
    worldGroup.add(perimGroups.W);
    worldGroup.add(perimGroups.E);
  }

  // ===== 2-PASS CINEMATIC HDR BLOOM + ACES FILMIC + SUNSET SPLIT-TONE POST-PROCESSING =====
  function initPostProcessing(renderer) {
    try {
      const gl = renderer.getContext();
      if (!gl) return null;
      const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
      const hasFloatFBO = !!(isWebGL2 && gl.getExtension('EXT_color_buffer_float'));
      const hasHalfFloatFBO = !!(hasFloatFBO || gl.getExtension('EXT_color_buffer_half_float'));
      if (!hasHalfFloatFBO) return null;

      const dpr = renderer.getPixelRatio();
      const rw = Math.max(2, Math.round(viewW * dpr));
      const rh = Math.max(2, Math.round(viewH * dpr));
      const bw = Math.max(2, Math.round(rw * 0.35));
      const bh = Math.max(2, Math.round(rh * 0.35));

      const sceneRT = new THREE.WebGLRenderTarget(rw, rh, {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        depthBuffer: true,
        samples: 0,
      });

      const bloomOpts = {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        depthBuffer: false,
      };
      const bloomA = new THREE.WebGLRenderTarget(bw, bh, bloomOpts);
      const bloomB = new THREE.WebGLRenderTarget(bw, bh, bloomOpts);

      const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const quadGeo = new THREE.PlaneGeometry(2, 2);
      const passVert = [
        'varying vec2 vUv;',
        'void main() {',
        '  vUv = uv;',
        '  gl_Position = vec4(position.xy, 0.0, 1.0);',
        '}',
      ].join('\n');

      // Pass 1: Soft-knee HDR bright extract + horizontal Gaussian blur
      const brightBlurHMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tInput: { value: sceneRT.texture },
          uTexel: { value: new THREE.Vector2(1.45 / bw, 0.0) },
        },
        vertexShader: passVert,
        fragmentShader: [
          'uniform sampler2D tInput;',
          'uniform vec2 uTexel;',
          'varying vec2 vUv;',
          'vec3 softBright(vec3 c) {',
          '  float br = max(c.r, max(c.g, c.b));',
          '  float thr = 1.04;',
          '  float knee = 0.34;',
          '  float soft = clamp(br - thr + knee, 0.0, 2.0 * knee);',
          '  soft = (soft * soft) / (4.0 * knee + 0.0001);',
          '  float contrib = max(soft, br - thr) / max(br, 0.0001);',
          '  return c * max(contrib, 0.0);',
          '}',
          'void main() {',
          '  vec3 acc = softBright(texture2D(tInput, vUv).rgb) * 0.227027;',
          '  acc += softBright(texture2D(tInput, vUv + uTexel * 1.3846).rgb) * 0.316216;',
          '  acc += softBright(texture2D(tInput, vUv - uTexel * 1.3846).rgb) * 0.316216;',
          '  acc += softBright(texture2D(tInput, vUv + uTexel * 3.2307).rgb) * 0.070270;',
          '  acc += softBright(texture2D(tInput, vUv - uTexel * 3.2307).rgb) * 0.070270;',
          '  gl_FragColor = vec4(acc, 1.0);',
          '}',
        ].join('\n'),
      });

      // Pass 2: Vertical separable Gaussian blur
      const blurVMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tInput: { value: bloomA.texture },
          uTexel: { value: new THREE.Vector2(0.0, 1.45 / bh) },
        },
        vertexShader: passVert,
        fragmentShader: [
          'uniform sampler2D tInput;',
          'uniform vec2 uTexel;',
          'varying vec2 vUv;',
          'void main() {',
          '  vec3 acc = texture2D(tInput, vUv).rgb * 0.227027;',
          '  acc += texture2D(tInput, vUv + uTexel * 1.3846).rgb * 0.316216;',
          '  acc += texture2D(tInput, vUv - uTexel * 1.3846).rgb * 0.316216;',
          '  acc += texture2D(tInput, vUv + uTexel * 3.2307).rgb * 0.070270;',
          '  acc += texture2D(tInput, vUv - uTexel * 3.2307).rgb * 0.070270;',
          '  gl_FragColor = vec4(acc, 1.0);',
          '}',
        ].join('\n'),
      });

      // Composite: HDR Bloom (0.30) + ACES Filmic (0.88) + Twilight-Violet Shadow / Warm-Amber Highlight Split-Tone + Soft Vignette
      const compositeMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tScene: { value: sceneRT.texture },
          tBloom: { value: bloomB.texture },
          uExposure: { value: 0.88 },
          uBloomStrength: { value: 0.30 },
        },
        vertexShader: passVert,
        fragmentShader: [
          'uniform sampler2D tScene;',
          'uniform sampler2D tBloom;',
          'uniform float uExposure;',
          'uniform float uBloomStrength;',
          'varying vec2 vUv;',
          'vec3 acesFilm(vec3 x) {',
          '  const float a = 2.51;',
          '  const float b = 0.03;',
          '  const float c = 2.43;',
          '  const float d = 0.59;',
          '  const float e = 0.14;',
          '  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);',
          '}',
          'void main() {',
          '  vec3 hdr = texture2D(tScene, vUv).rgb;',
          '  vec3 bloom = texture2D(tBloom, vUv).rgb;',
          '  vec3 col = hdr + bloom * uBloomStrength;',
          '  col = acesFilm(col * uExposure);',
          '  // Split-tone grading: luminous twilight-violet shadows + warm golden-amber highlights',
          '  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  vec3 shadowViolet = vec3(0.965, 0.935, 1.065);',
          '  vec3 highlightAmber = vec3(1.055, 0.995, 0.925);',
          '  col *= mix(shadowViolet, highlightAmber, smoothstep(0.16, 0.80, luma));',
          '  // Gentle S-curve micro-contrast & Riviera color vibrancy',
          '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.13);',
          '  float satLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  col = clamp(mix(vec3(satLuma), col, 1.13), 0.0, 1.0);',
          '  // Soft sunset vignette',
          '  vec2 p = vUv * 2.0 - 1.0;',
          '  float vig = 1.0 - 0.13 * smoothstep(0.42, 1.44, dot(p, p));',
          '  col *= vig;',
          '  // Linear -> sRGB',
          '  col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));',
          '  gl_FragColor = vec4(col, 1.0);',
          '}',
        ].join('\n'),
      });

      const sceneBright = new THREE.Scene();
      sceneBright.add(new THREE.Mesh(quadGeo, brightBlurHMat));
      const sceneBlurV = new THREE.Scene();
      sceneBlurV.add(new THREE.Mesh(quadGeo, blurVMat));
      const sceneComp = new THREE.Scene();
      sceneComp.add(new THREE.Mesh(quadGeo, compositeMat));

      return {
        enabled: true,
        sceneRT,
        bloomA,
        bloomB,
        postCam,
        sceneBright,
        sceneBlurV,
        sceneComp,
        brightBlurHMat,
        blurVMat,
        compositeMat,
      };
    } catch (_) {
      return null;
    }
  }

  // ===== THREE.JS SCENE GRAPH =====
  const gfx = {
    renderer: null,
    scene: null,
    camera: null,
    skyDome: null,
    sunLight: null,
    worldGroup: null,
    turfMesh: null,
    trailOuterMesh: null,
    trailCoreMesh: null,
    coinMesh: null,
    kartsGroup: null,
    vaultsGroup: null,
    fx3dGroup: null,
    leaderCrown: null,
    post: null,
    dummyMat: new THREE.Matrix4(),
    dummyPos: new THREE.Vector3(),
    dummyQuat: new THREE.Quaternion(),
    dummyScale: new THREE.Vector3(),
    dummyEuler: new THREE.Euler(),
    tmpColor: new THREE.Color(),
    tmpColorB: new THREE.Color(),
    whiteColor: new THREE.Color(1, 1, 1),
    tmpV: new THREE.Vector3(),
    camPos: new THREE.Vector3(0, 26, 20),
    camLook: new THREE.Vector3(0, 0, 0),
    tileCount: 0,
    trailCount: 0,
    prevTrailCount: -1,
    turfDirty: true,
    turfAnimEnd: 0,
    perimeterGroups: null,
    shrapnelMats: Object.create(null),
  };

  function markTurfDirty(animEndTime) {
    gfx.turfDirty = true;
    if (animEndTime && animEndTime > gfx.turfAnimEnd) gfx.turfAnimEnd = animEndTime;
  }

  function initThreeScene() {
    initSharedAssets();

    const renderer = new THREE.WebGLRenderer({
      canvas: ui.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    gfx.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#c98ca7');
    scene.fog = new THREE.FogExp2('#c98ca7', 0.0034);
    gfx.scene = scene;

    // 1. Sunset Sky Dome Shader baked into PMREMGenerator IBL
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.add(new THREE.Mesh(
        new THREE.SphereGeometry(20, 18, 12),
        createSunsetSkyDomeMaterial(true)
      ));
      const envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch (_) {}

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(240, 18, 12),
      createSunsetSkyDomeMaterial(false)
    );
    scene.add(skyDome);
    gfx.skyDome = skyDome;

    const camera = new THREE.PerspectiveCamera(42, viewW / Math.max(1, viewH), 0.5, 340);
    gfx.camera = camera;

    // 2. 3-Point Monaco Sunset Lighting
    const hemi = new THREE.HemisphereLight('#ffd1b3', '#3b2c63', 1.15);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ffb978', 1.75);
    sun.position.set(-28, 30, -34);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 6;
    sun.shadow.camera.far = 140;
    sun.shadow.camera.left = -28;
    sun.shadow.camera.right = 28;
    sun.shadow.camera.top = 28;
    sun.shadow.camera.bottom = -28;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
    scene.add(sun.target);
    gfx.sunLight = sun;

    // Cool electric-cyan rim back-light
    const rim = new THREE.DirectionalLight('#38e8ff', 0.64);
    rim.position.set(34, 24, 38);
    scene.add(rim);

    // 3. Procedural PBR Wet Marble & Brushed Slate Arena + Riviera Surroundings
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);
    gfx.worldGroup = worldGroup;

    const maxAniso = renderer.capabilities && renderer.capabilities.getMaxAnisotropy
      ? renderer.capabilities.getMaxAnisotropy() : 4;
    const floorPBR = createArenaFloorPBR(maxAniso);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD, WORLD),
      new THREE.MeshStandardMaterial({
        map: floorPBR.map,
        roughnessMap: floorPBR.roughnessMap,
        bumpMap: floorPBR.bumpMap,
        bumpScale: 0.08,
        roughness: 1.0,
        metalness: 0.14,
        envMapIntensity: 1.25,
      })
    );
    floor.rotation.x = -Math.PI * 0.5;
    floor.position.y = 0;
    floor.receiveShadow = true;
    worldGroup.add(floor);

    buildRivieraSurroundings(worldGroup);

    // 4. High-Speed InstancedMeshes for 3D Popping Territory Tiles, Glowing Neon Trails & Gold Coins
    const turfMesh = new THREE.InstancedMesh(GEO.turfTile, MAT.turfInstanced, TOTAL_CELLS);
    turfMesh.castShadow = false;
    turfMesh.receiveShadow = true;
    turfMesh.frustumCulled = false;
    turfMesh.setColorAt(0, new THREE.Color('#ffffff'));
    turfMesh.count = 0;
    scene.add(turfMesh);
    gfx.turfMesh = turfMesh;

    const trailOuterMesh = new THREE.InstancedMesh(GEO.trailOuter, MAT.trailOuterInst, 1024);
    trailOuterMesh.frustumCulled = false;
    trailOuterMesh.setColorAt(0, new THREE.Color('#ffffff'));
    trailOuterMesh.count = 0;
    scene.add(trailOuterMesh);
    gfx.trailOuterMesh = trailOuterMesh;

    const trailCoreMesh = new THREE.InstancedMesh(GEO.trailCore, MAT.trailCoreInst, 1024);
    trailCoreMesh.frustumCulled = false;
    trailCoreMesh.setColorAt(0, new THREE.Color('#ffffff'));
    trailCoreMesh.count = 0;
    scene.add(trailCoreMesh);
    gfx.trailCoreMesh = trailCoreMesh;

    const coinMesh = new THREE.InstancedMesh(GEO.coin, MAT.coinInstanced, 360);
    coinMesh.castShadow = false;
    coinMesh.frustumCulled = false;
    coinMesh.count = 0;
    scene.add(coinMesh);
    gfx.coinMesh = coinMesh;

    // 5. Dynamic Scene Groups
    gfx.kartsGroup = new THREE.Group();
    gfx.vaultsGroup = new THREE.Group();
    gfx.fx3dGroup = new THREE.Group();
    scene.add(gfx.kartsGroup);
    scene.add(gfx.vaultsGroup);
    scene.add(gfx.fx3dGroup);

    gfx.leaderCrown = buildLeaderCrown();
    gfx.leaderCrown.visible = false;
    scene.add(gfx.leaderCrown);

    // 6. 2-Pass Post-Processing
    gfx.post = initPostProcessing(renderer);

    handleResize();
  }

  function handleResize() {
    // The portal letterboxes a portrait game inside landscape and desktop frames.
    const frame = document.getElementById('app').getBoundingClientRect();
    viewW = Math.round(frame.width) || 720;
    viewH = Math.round(frame.height) || 1280;
    fxDpr = Math.min(window.devicePixelRatio || 1, 1.5);

    if (gfx.renderer && gfx.camera) {
      gfx.renderer.setPixelRatio(fxDpr);
      gfx.renderer.setSize(viewW, viewH, false);
      gfx.camera.aspect = viewW / Math.max(1, viewH);
      gfx.camera.updateProjectionMatrix();
      if (gfx.post && gfx.post.enabled) {
        const dpr = gfx.renderer.getPixelRatio();
        const rw = Math.max(2, Math.round(viewW * dpr));
        const rh = Math.max(2, Math.round(viewH * dpr));
        const bw = Math.max(2, Math.round(rw * 0.35));
        const bh = Math.max(2, Math.round(rh * 0.35));
        gfx.post.sceneRT.setSize(rw, rh);
        gfx.post.bloomA.setSize(bw, bh);
        gfx.post.bloomB.setSize(bw, bh);
        gfx.post.brightBlurHMat.uniforms.uTexel.value.set(1.45 / bw, 0.0);
        gfx.post.blurVMat.uniforms.uTexel.value.set(0.0, 1.45 / bh);
      }
    }
    if (ui && ui.fxCanvas) {
      ui.fxCanvas.width = Math.round(viewW * fxDpr);
      ui.fxCanvas.height = Math.round(viewH * fxDpr);
    }
  }

  // ===== GAME STATE =====
  const state = {
    phase: 'PLAYING', // PLAYING | DYING | RESULT
    started: false,
    time: 0,
    runTime: 0,
    hitStopTimer: 0,
    slowMoTimer: 0,
    deathDelayTimer: 0,
    deathCause: '',
    shake: 0,
    flashAlpha: 0,
    flashColor: '#fde047',

    entities: [], // 1 = player, 2..N = bots
    player: null,
    worldCoins: [],
    fountainCoins: [],
    flyingCoins: [],
    hudSparks: [],
    vaults: [],
    shrapnel3d: [],
    shocks3d: [],
    popups: [],

    camX: 0,
    camZ: 0,
    camZoom: 1.0,
    baseCamZoom: 1.0,
    camZoomPunch: 0,
    camZoomVel: 0,

    cash: 0,
    displayCash: 0,
    runGold: 0,
    coinScale: 1.0,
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
    hunterWave: 0,
    domCache: Object.create(null),

    goalIdx: 0,
    goalLoop: 0,
    goalProgress: 0,
    goalTimer: GOAL_TIMEOUT,
    goalIdleTimer: 0,
    activeGoal: null,
    goalFlashTimer: 0,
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

    hudAccum: 0,
    vaultSpawnTimer: 0,
    coinClusterTimer: 0,
    globalLeaderboard: [],
    lastRunScore: 0,
  };

  let empireSnapshot = null;

  function dismissStartOverlay() {
    if (state.started) return;
    state.started = true;
    if (ui && ui.startOverlay) {
      ui.startOverlay.classList.add('dismissed');
      setTimeout(() => {
        if (state.started && ui && ui.startOverlay) {
          ui.startOverlay.classList.add('hidden');
        }
      }, 260);
    }
  }

  // ===== BULLETPROOF PADDED BFS FLOOD-FILL TERRITORY ENGINE =====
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

  function runFloodFillCapture(ownerId, trailCells, originGx, originGy, nowTime) {
    let trailCount = 0;
    let stolenCount = 0;
    const capturedIndices = [];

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

    bfsVisited.fill(0);
    let head = 0;
    let tail = 0;
    bfsVisited[0] = 1;
    bfsQueue[tail++] = 0;

    while (head < tail) {
      const cur = bfsQueue[head++];
      const px = cur % PAD;
      const py = (cur - px) / PAD;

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

    if (nowTime !== undefined) {
      let maxEnd = nowTime + 0.56;
      for (let i = 0; i < capturedIndices.length; i++) {
        const idx = capturedIndices[i];
        const gx = idx % GRID;
        const gy = (idx - gx) / GRID;
        const dist = Math.hypot(gx - originGx, gy - originGy);
        const startT = nowTime + Math.min(0.32, dist * 0.024);
        popStart[idx] = startT;
        if (startT + 0.56 > maxEnd) maxEnd = startT + 0.56;
      }
      markTurfDirty(maxEnd);
    } else if (capturedIndices.length > 0) {
      markTurfDirty(0);
    }

    return {
      trailCount,
      interiorCount,
      totalNew: trailCount + interiorCount,
      stolenCount,
      capturedIndices,
    };
  }

  function paintCircleTurf(ownerId, cx, cy, radius, popNow) {
    const r2 = radius * radius;
    const minX = clampGrid(Math.floor(cx - radius));
    const maxX = clampGrid(Math.ceil(cx + radius));
    const minY = clampGrid(Math.floor(cy - radius));
    const maxY = clampGrid(Math.ceil(cy + radius));
    let maxEnd = 0;
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const dx = gx - cx;
        const dy = gy - cy;
        if (dx * dx + dy * dy <= r2) {
          const idx = gridIdx(gx, gy);
          owner[idx] = ownerId;
          if (trail[idx] === ownerId) trail[idx] = 0;
          if (popNow) {
            const st = state.time + Math.hypot(dx, dy) * 0.028;
            popStart[idx] = st;
            if (st + 0.56 > maxEnd) maxEnd = st + 0.56;
          }
        }
      }
    }
    markTurfDirty(maxEnd);
  }

  function clearGroup(group) {
    while (group.children.length > 0) group.remove(group.children[0]);
  }

  function createEntity(id, isPlayer, spec, gx, gy, startRadius, angle) {
    paintCircleTurf(id, gx, gy, startRadius, false);
    const wx = cellToWorldX(gx);
    const wz = cellToWorldZ(gy);
    const pal = isPlayer ? PLAYER_PALETTE : spec;
    const kartObj = buildKartMesh(pal, isPlayer);
    kartObj.root.position.set(wx, 0.28, wz);
    kartObj.root.rotation.y = Math.PI * 0.5 - angle;
    gfx.kartsGroup.add(kartObj.root);

    return {
      id,
      isPlayer,
      name: isPlayer ? 'YOU' : spec.name,
      style: isPlayer ? 'player' : spec.style,
      palette: pal,
      tileColor: new THREE.Color(pal.tile),
      tileAltColor: new THREE.Color(pal.tileAlt),
      trailColor: new THREE.Color(pal.trail),
      alive: true,
      respawnTimer: 0,
      x: wx,
      z: wz,
      y: 0.28,
      gx,
      gy,
      angle,
      targetAngle: angle,
      turnVel: 0,
      driftRoll: 0,
      wheelSpin: 0,
      trailCells: [],
      cellCount: 0,
      shieldActive: isPlayer,
      shieldRegenCells: 0,
      invulnTimer: isPlayer ? 1.5 : 1.0,
      dashTimer: 0,
      dashCooldownTimer: 0,
      aiState: 'EXPAND',
      aiTimer: 0.7 + Math.random() * 1.1,
      aiHomeX: wx,
      aiHomeZ: wz,
      aiTurnDir: Math.random() < 0.5 ? 1 : -1,
      aiLunging: false,
      knockVx: 0,
      knockVz: 0,
      hitFlash: 0,
      wobble: Math.random() * 6.28,
      kart: kartObj,
    };
  }

  function findOpenSpawnSpot(minDistFromPlayer) {
    const p = state.player;
    let bestGx = 10 + Math.floor(Math.random() * (GRID - 20));
    let bestGy = 10 + Math.floor(Math.random() * (GRID - 20));
    let bestScore = -1e9;

    for (let attempt = 0; attempt < 26; attempt++) {
      const gx = 7 + Math.floor(Math.random() * (GRID - 14));
      const gy = 7 + Math.floor(Math.random() * (GRID - 14));
      let score = 0;
      if (p) {
        const dp = Math.hypot(gx - p.gx, gy - p.gy);
        if (dp < minDistFromPlayer) continue;
        score += Math.min(dp, 26) * 2;
      }
      let occupied = 0;
      for (let oy = -3; oy <= 3; oy += 2) {
        for (let ox = -3; ox <= 3; ox += 2) {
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

  // ===== VAULTS, COINS & 3D JUICE FX =====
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
        x: cellToWorldX(gx),
        z: cellToWorldZ(gy),
        val: 15,
        phase: Math.random() * 6.28,
      });
    }
  }

  function addVaultAt(gx, gy, tier) {
    const wx = cellToWorldX(gx);
    const wz = cellToWorldZ(gy);
    const meshObj = buildVaultMesh(tier);
    meshObj.group.position.set(wx, 0.04, wz);
    gfx.vaultsGroup.add(meshObj.group);
    state.vaults.push({
      id: Math.random(),
      gx,
      gy,
      x: wx,
      z: wz,
      tier,
      phase: Math.random() * 6.28,
      meshObj,
    });
  }

  function spawnRandomVault(forcedTier) {
    const p = state.player;
    let bestGx = 10 + Math.floor(Math.random() * (GRID - 20));
    let bestGy = 10 + Math.floor(Math.random() * (GRID - 20));
    for (let tries = 0; tries < 24; tries++) {
      const gx = 6 + Math.floor(Math.random() * (GRID - 12));
      const gy = 6 + Math.floor(Math.random() * (GRID - 12));
      if (owner[gridIdx(gx, gy)] === 1) continue;
      if (p && Math.hypot(gx - p.gx, gy - p.gy) < 8) continue;
      let tooClose = false;
      for (let i = 0; i < state.vaults.length; i++) {
        if (Math.hypot(gx - state.vaults[i].gx, gy - state.vaults[i].gy) < 11) {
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
    const tier = forcedTier || (Math.random() < 0.30 ? 'crown' : 'lucky');
    addVaultAt(bestGx, bestGy, tier);
  }

  function spawnStarterChoreography() {
    const cx = state.player ? state.player.gx : Math.floor(GRID * 0.5);
    const cy = state.player ? state.player.gy : Math.floor(GRID * 0.30);
    const startR = 3.6 + (cloudState.startSizeLv - 1) * 0.45;
    const vaultGx = clampGrid(Math.round(cx + 3));
    const vaultGy = clampGrid(Math.round(cy - startR - 2.4));
    addVaultAt(vaultGx, vaultGy, 'lucky');

    // Irresistible golden coin breadcrumb arc curving cleanly around starter Vault
    const arcAngles = [-2.25, -1.88, -1.52, -1.16, -0.80, -0.44, -0.08];
    const arcR = startR + 3.0;
    for (let i = 0; i < arcAngles.length; i++) {
      const a = arcAngles[i];
      const gx = clampGrid(Math.round(cx + Math.cos(a) * arcR));
      const gy = clampGrid(Math.round(cy + Math.sin(a) * arcR));
      if (owner[gridIdx(gx, gy)] !== 1) {
        state.worldCoins.push({
          gx,
          gy,
          x: cellToWorldX(gx),
          z: cellToWorldZ(gy),
          val: 20,
          phase: i * 0.5,
        });
      }
    }

    const offsets = [[-10, 6], [-11, -5], [10, 8], [11, -4], [-3, 12], [4, 15]];
    for (let i = 0; i < offsets.length; i++) {
      spawnCoinCluster(clampGrid(cx + offsets[i][0]), clampGrid(cy + offsets[i][1]), 5, 2.2);
    }

    spawnRandomVault('lucky');
    spawnRandomVault('lucky');
    spawnRandomVault('crown');
  }

  function spawnCoinFountain(wx, wz, count, goldPerCoin, spreadSpeed) {
    const maxActive = 180;
    let n = count;
    let val = goldPerCoin;
    if (state.fountainCoins.length + n > maxActive) {
      const avail = Math.max(8, maxActive - state.fountainCoins.length);
      val = Math.max(goldPerCoin, Math.round((count * goldPerCoin) / avail));
      n = avail;
    }
    const baseSpd = spreadSpeed || 9.5;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = baseSpd * (0.3 + Math.random() * 0.9);
      state.fountainCoins.push({
        x: wx + (Math.random() - 0.5) * 0.8,
        z: wz + (Math.random() - 0.5) * 0.8,
        y: 0.7 + Math.random() * 0.6,
        vx: Math.cos(a) * spd,
        vz: Math.sin(a) * spd,
        vy: 8.5 + Math.random() * 7.5,
        val,
        age: 0,
        magnetDelay: 0.16 + Math.random() * 0.34,
        spin: Math.random() * 6.28,
        bounced: false,
      });
    }
  }

  function spawnShockwave3D(wx, wz, maxR, colorHex, dur) {
    if (state.shocks3d.length > 18) return;
    const col = new THREE.Color(colorHex).multiplyScalar(1.45);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(GEO.ringShock, mat);
    mesh.position.set(wx, 0.36, wz);
    mesh.scale.set(0.6, 1, 0.6);
    gfx.fx3dGroup.add(mesh);
    state.shocks3d.push({
      mesh,
      mat,
      maxR,
      age: 0,
      dur: dur || 0.42,
    });
  }

  function spawnShrapnelBurst(wx, wz, colorHex, count, includeWheels) {
    if (state.shrapnel3d.length > 90) return;
    let baseMat = gfx.shrapnelMats[colorHex];
    if (!baseMat) {
      baseMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.4,
      });
      gfx.shrapnelMats[colorHex] = baseMat;
    }
    const total = Math.min(count, 18);
    for (let i = 0; i < total; i++) {
      const isWheel = includeWheels && i < 4;
      const mesh = new THREE.Mesh(isWheel ? GEO.wheel : GEO.box, isWheel ? MAT.tire : baseMat);
      const s = isWheel ? 1.0 : (0.24 + Math.random() * 0.34);
      mesh.scale.set(s, isWheel ? s : s * 0.55, isWheel ? s : s * 1.1);
      mesh.position.set(wx, 0.65 + Math.random() * 0.4, wz);
      mesh.castShadow = false;
      gfx.fx3dGroup.add(mesh);
      const a = Math.random() * Math.PI * 2;
      const spd = (isWheel ? 8.5 : 6.0) + Math.random() * 11.5;
      state.shrapnel3d.push({
        mesh,
        vx: Math.cos(a) * spd,
        vz: Math.sin(a) * spd,
        vy: 6.5 + Math.random() * 8.5,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        rz: (Math.random() - 0.5) * 14,
        life: 0.65 + Math.random() * 0.45,
        maxLife: 1.0,
      });
    }
  }

  function projectToScreen(wx, wy, wz) {
    gfx.tmpV.set(wx, wy, wz).project(gfx.camera);
    return {
      x: (gfx.tmpV.x * 0.5 + 0.5) * viewW,
      y: (-gfx.tmpV.y * 0.5 + 0.5) * viewH,
      inFront: gfx.tmpV.z < 1.0,
    };
  }

  function spawnPopup(wx, wz, text, color, scale) {
    state.popups.push({
      wx,
      wz,
      wy: 2.0,
      text,
      color: color || '#fff9db',
      scale: scale || 1.0,
      age: 0,
      dur: 1.12,
    });
  }

  function pushToast(text, kind) {
    if (!ui || !ui.toastSlot || !state.started) return;
    const el = document.createElement('div');
    el.className = `riviera-toast ${kind || 'gold'}`;
    el.textContent = text;
    ui.toastSlot.innerHTML = '';
    ui.toastSlot.appendChild(el);
    setTimeout(() => {
      el.classList.add('fade-out');
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 250);
    }, 1750);
  }

  function awardGold(amount, silent) {
    const mult = state.feverTimer > 0 ? 2 : 1;
    const gain = Math.round(amount * mult);
    state.cash += gain;
    state.runGold = state.cash;
    cloudState.bankGold += gain;
    if (!silent) {
      state.coinScale = Math.max(state.coinScale, 1.24);
    }
    return gain;
  }

  function punchCameraZoom(amount) {
    state.camZoomPunch = Math.max(state.camZoomPunch, amount);
    state.camZoom = state.baseCamZoom + state.camZoomPunch;
  }

  function getCoinHudTarget() {
    if (ui && ui.coinFloat) {
      const r = ui.coinFloat.getBoundingClientRect();
      if (r.width > 0) return { x: r.left + 18, y: r.top + r.height * 0.5 };
    }
    return { x: 46, y: 122 };
  }

  function spawnFlyingCoins(wx, wz, count, cashPerCoin) {
    const maxFly = 40;
    const avail = Math.max(0, maxFly - state.flyingCoins.length);
    const n = Math.min(count, avail);
    const overflow = count - n;
    if (overflow > 0 && cashPerCoin > 0) awardGold(overflow * cashPerCoin, true);
    if (n <= 0) return;

    const pt = projectToScreen(wx, 1.1, wz);
    const sx0 = clamp(pt.x, 42, viewW - 42);
    const sy0 = clamp(pt.y, 110, viewH - 110);
    const tgt = getCoinHudTarget();

    for (let i = 0; i < n; i++) {
      const sx = sx0 + (Math.random() - 0.5) * 48;
      const sy = sy0 + (Math.random() - 0.5) * 48;
      const mx = (sx + tgt.x) * 0.5;
      const my = (sy + tgt.y) * 0.5;
      const bend = (i % 2 === 0 ? 1 : -1) * (68 + Math.random() * 95);
      const dx = tgt.x - sx;
      const dy = tgt.y - sy;
      const len = Math.hypot(dx, dy) || 1;
      state.flyingCoins.push({
        sx,
        sy,
        cx: mx - (dy / len) * bend,
        cy: my + (dx / len) * bend - (40 + Math.random() * 55),
        tx: tgt.x,
        ty: tgt.y,
        val: cashPerCoin,
        age: -(i * 0.03),
        dur: 0.44 + Math.random() * 0.20,
        spin: Math.random() * 6.28,
        size: 8.5 + Math.random() * 2.5,
      });
    }
  }

  // ===== FEVER, COMBO & CYCLING 20s MICRO-GOALS =====
  function triggerHeistFever() {
    state.feverCharge = 0;
    state.feverTimer = Math.max(state.feverTimer, FEVER_DURATION);
    punchCameraZoom(0.11);
    state.shake = Math.max(state.shake, 0.85);
    state.flashColor = '#fde047';
    state.flashAlpha = 0.24;

    SFX.fever();
    hapticHeavy();

    const p = state.player;
    if (p && p.alive) {
      spawnShockwave3D(p.x, p.z, 10.5, '#fde047', 0.5);
      spawnShockwave3D(p.x, p.z, 7.5, '#fb7185', 0.42);
      spawnPopup(p.x, p.z, 'HEIST FEVER 2×!', '#fde047', 1.38);
    }

    pushToast('HEIST FEVER · +25% SPEED · 2× CASH', 'fever');
    updateHudUI();
  }

  function addFeverCharge(amount) {
    if (state.feverTimer > 0) return;
    state.feverCharge = Math.min(100, state.feverCharge + amount);
    if (state.feverCharge >= 100) triggerHeistFever();
  }

  function registerComboHit(wx, wz, feverGain) {
    state.comboCount++;
    state.comboTimer = COMBO_DECAY;
    state.comboPopScale = 1.32;
    SFX.comboChime(state.comboCount);
    addFeverCharge(feverGain);

    if (state.comboCount >= 2) {
      const label = state.comboCount === 2 ? 'DOUBLE HEIST ×2'
        : state.comboCount === 3 ? 'TRIPLE HEIST ×3'
        : state.comboCount === 4 ? 'QUAD HEIST ×4'
        : `FRENZY ×${state.comboCount}!`;
      spawnPopup(wx, wz, label, state.comboCount >= 5 ? '#fda4af' : '#fde047', state.comboCount >= 5 ? 1.34 : 1.18);
    }

    checkMicroGoal('combo', state.comboCount);
  }

  function buildActiveGoal() {
    const p = state.player;
    const curPct = p ? (p.cellCount / TOTAL_CELLS) * 100 : 0;
    const def = MICRO_GOALS[state.goalIdx % MICRO_GOALS.length];
    state.goalProgress = 0;
    state.goalTimer = GOAL_TIMEOUT;
    state.activeGoal = def.build(state.goalLoop, curPct);
    updateGoalUI();
  }

  function setDomText(key, el, val) {
    if (!el || state.domCache[key] === val) return;
    state.domCache[key] = val;
    el.textContent = val;
  }

  function setDomStyle(key, el, prop, val) {
    if (!el || state.domCache[key] === val) return;
    state.domCache[key] = val;
    el.style[prop] = val;
  }

  function setDomClass(key, el, val) {
    if (!el || state.domCache[key] === val) return;
    state.domCache[key] = val;
    el.className = val;
  }

  function setDomToggle(key, el, cls, flag) {
    if (!el || state.domCache[key] === flag) return;
    state.domCache[key] = flag;
    el.classList.toggle(cls, flag);
  }

  function updateGoalUI() {
    if (!ui || !ui.goalChip || !ui.goalText || !ui.goalBarFill) return;
    const isIdle = !state.activeGoal || state.goalIdleTimer > 0;
    setDomToggle('goalIdle', ui.goalChip, 'idle', isIdle);
    if (isIdle) return;
    setDomToggle('goalClear', ui.goalChip, 'cleared', state.goalFlashTimer > 0);
    const q = state.activeGoal;
    const p = state.player;
    const curPct = p ? (p.cellCount / TOTAL_CELLS) * 100 : 0;

    let ratio = 0;
    if (q.type === 'turf' || q.type === 'turf_big') ratio = Math.min(1, curPct / Math.max(0.1, q.target));
    else if (q.type === 'combo') ratio = Math.min(1, state.comboCount / Math.max(1, q.target));
    else ratio = Math.min(1, state.goalProgress / Math.max(1, q.target));

    setDomText('goalText', ui.goalText, q.label);
    setDomStyle('goalBarW', ui.goalBarFill, 'width', `${Math.round(ratio * 100)}%`);
  }

  function completeActiveGoal() {
    const q = state.activeGoal;
    const p = state.player;
    if (!q || !p) return;

    SFX.questClear();
    hapticMedium();
    state.goalFlashTimer = 0.6;
    state.goalIdleTimer = 0;

    if (q.rewardKind === 'fever') {
      triggerHeistFever();
      spawnFlyingCoins(p.x, p.z, 8, 20);
      pushToast('GOAL CLEAR · INSTANT HEIST FEVER!', 'fever');
    } else if (q.rewardKind === 'shield_cash') {
      p.shieldActive = true;
      p.shieldRegenCells = 0;
      SFX.shieldReady();
      spawnShockwave3D(p.x, p.z, 6.5, '#38e8ff', 0.45);
      spawnFlyingCoins(p.x, p.z, 10, Math.max(12, Math.round(q.reward / 10)));
      pushToast(`GOAL CLEAR · SHIELD + $${q.reward}`, 'shield');
    } else {
      const cnt = q.rewardKind === 'crown' ? 14 : 10;
      spawnFlyingCoins(p.x, p.z, cnt, Math.max(12, Math.round(q.reward / cnt)));
      pushToast(`GOAL CLEAR · +$${q.reward}`, 'gold');
    }

    state.goalIdx++;
    if (state.goalIdx >= MICRO_GOALS.length) {
      state.goalIdx = 0;
      state.goalLoop++;
    }
    buildActiveGoal();
  }

  function checkMicroGoal(eventType, value) {
    const q = state.activeGoal;
    if (!q || state.phase !== 'PLAYING') return;
    state.goalIdleTimer = 0;

    if ((q.type === 'turf' || q.type === 'turf_big') && eventType === 'turf') {
      if (value >= q.target) completeActiveGoal();
      else updateGoalUI();
    } else if (q.type === 'slice' && eventType === 'slice') {
      state.goalProgress += value || 1;
      state.goalTimer = GOAL_TIMEOUT;
      if (state.goalProgress >= q.target) completeActiveGoal();
      else updateGoalUI();
    } else if (q.type === 'vault' && eventType === 'vault') {
      state.goalProgress += value || 1;
      state.goalTimer = GOAL_TIMEOUT;
      if (state.goalProgress >= q.target) completeActiveGoal();
      else updateGoalUI();
    } else if (q.type === 'combo' && eventType === 'combo') {
      state.goalTimer = GOAL_TIMEOUT;
      if (value >= q.target) completeActiveGoal();
      else updateGoalUI();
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
    let topBot = null;

    for (let i = 2; i < state.entities.length; i++) {
      const bot = state.entities[i];
      if (!bot || !bot.alive) continue;
      if (state.revengeTarget && bot.name === state.revengeTarget) revengeBot = bot;
      if (bot.trailCells.length >= 2) {
        const d = Math.hypot(bot.gx - p.gx, bot.gy - p.gy);
        if (d < 22 && d < exposedDist) {
          exposedDist = d;
          exposedBot = bot;
        }
      }
      if (!topBot || bot.cellCount > topBot.cellCount) topBot = bot;
    }

    const chosen = revengeBot || exposedBot || topBot;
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
      return `#${myIdx + 1} — ONLY ${gapToFirst.toFixed(1)}% FROM #1!`;
    }
    const nextRank = RANKS[state.rankIdx + 1];
    if (nextRank) {
      const gapRank = Math.max(0.1, nextRank.minPct - playerPct);
      return `#1 IN ARENA — ONLY ${gapRank.toFixed(1)}% FROM ${nextRank.name}!`;
    }
    return `#1 TURF GOD — ${playerPct.toFixed(1)}% MONACO EMPIRE!`;
  }

  // ===== VAULT CRACKING, CAPTURE & COMBAT =====
  function crackVault(vault, byPlayer) {
    if (vault.meshObj && vault.meshObj.group.parent) {
      vault.meshObj.group.parent.remove(vault.meshObj.group);
    }
    const isCrown = vault.tier === 'crown';

    if (byPlayer) {
      state.vaultsCracked++;
      const coinCount = isCrown ? 46 : 30;
      const perCoin = isCrown ? 16 : 12;
      const flyCount = isCrown ? 12 : 9;
      const flyPer = isCrown ? 28 : 18;

      spawnCoinFountain(vault.x, vault.z, coinCount, perCoin, isCrown ? 11.5 : 9.5);
      spawnFlyingCoins(vault.x, vault.z, flyCount, flyPer);
      spawnShockwave3D(vault.x, vault.z, isCrown ? 9.5 : 7.5, isCrown ? '#e879f9' : '#fde047', 0.46);
      spawnShrapnelBurst(vault.x, vault.z, isCrown ? '#e879f9' : '#fbbf24', 12, false);

      punchCameraZoom(isCrown ? 0.10 : 0.08);
      state.shake = Math.max(state.shake, isCrown ? 0.85 : 0.6);
      state.flashColor = isCrown ? '#e879f9' : '#fde047';
      state.flashAlpha = 0.20;

      SFX.vault(isCrown);
      hapticMedium();
      addFeverCharge(22);
      registerComboHit(vault.x, vault.z, 10);

      const p = state.player;
      let toast = '';
      if (isCrown) {
        if (state.feverTimer <= 0) triggerHeistFever();
        else state.feverTimer = Math.max(state.feverTimer, FEVER_DURATION);
        if (state.turboStacks < 4) {
          state.turboStacks++;
          toast = `CROWN VAULT · HEIST FEVER + TURBO ×${state.turboStacks}`;
        } else {
          const bonus = awardGold(400, false);
          toast = `CROWN VAULT · HEIST FEVER + $${bonus}`;
        }
        spawnPopup(vault.x, vault.z, 'CROWN VAULT!', '#f5d0fe', 1.32);
      } else {
        if (p && !p.shieldActive && Math.random() < 0.35) {
          p.shieldActive = true;
          p.shieldRegenCells = 0;
          SFX.shieldReady();
          spawnShockwave3D(p.x, p.z, 6.2, '#38e8ff', 0.42);
          toast = 'VAULT CRACKED · SHIELD RESTORED';
        } else {
          const pool = ['jackpot'];
          if (state.turboStacks < 4) pool.push('turbo');
          if (state.magnetStacks < 4) pool.push('magnet');
          const pick = pool[(Math.random() * pool.length) | 0];
          if (pick === 'turbo') {
            state.turboStacks++;
            toast = `VAULT CRACKED · TURBO +5% (×${state.turboStacks})`;
          } else if (pick === 'magnet') {
            state.magnetStacks++;
            toast = `VAULT CRACKED · MEGA MAGNET (×${state.magnetStacks})`;
          } else {
            spawnFlyingCoins(vault.x, vault.z, 7, 32);
            toast = 'VAULT JACKPOT · +$250 + FEVER';
          }
        }
        spawnPopup(vault.x, vault.z, 'VAULT CRACKED!', '#fef08a', 1.24);
      }
      pushToast(toast, isCrown ? 'fever' : 'gold');
      checkMicroGoal('vault', 1);
    } else {
      spawnShockwave3D(vault.x, vault.z, 5.5, '#fbbf24', 0.38);
      spawnShrapnelBurst(vault.x, vault.z, '#fbbf24', 8, false);
    }
  }

  function completeLoopCapture(entity, entryGx, entryGy) {
    if (entity.trailCells.length === 0) return;

    const prevCounts = new Int32Array(state.entities.length);
    for (let i = 1; i < state.entities.length; i++) {
      prevCounts[i] = state.entities[i]?.cellCount || 0;
    }

    const res = runFloodFillCapture(entity.id, entity.trailCells, entryGx, entryGy, state.time);
    entity.trailCells.length = 0;
    recountAllTurf();

    // Check annexed entities (0 cells left)
    for (let i = 1; i < state.entities.length; i++) {
      const target = state.entities[i];
      if (target && target.alive && prevCounts[i] > 0 && target.cellCount === 0) {
        if (target.isPlayer && target.shieldActive) {
          paintCircleTurf(1, target.gx, target.gy, 2.0, true);
          recountAllTurf();
          triggerPlayerShieldShatter(entity);
        } else {
          eliminateEntity(target, entity, 'Territory annexed');
        }
      }
    }

    // Crack vaults enclosed inside captured turf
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

      // Vacuum world coins inside newly captured turf
      for (let i = state.worldCoins.length - 1; i >= 0; i--) {
        const c = state.worldCoins[i];
        if (owner[gridIdx(c.gx, c.gy)] === 1) {
          state.worldCoins.splice(i, 1);
          spawnCoinFountain(c.x, c.z, 2, Math.round(c.val * 0.8), 6.5);
        }
      }

      const fountainN = clamp(Math.round(res.totalNew * 0.45), 6, 36);
      const coinVal = res.stolenCount > 6 ? 12 : 8;
      const flyN = clamp(Math.round(res.totalNew * 0.14), 4, 12);
      const flyVal = Math.max(8, Math.round((res.totalNew * 2.2) / flyN));

      spawnCoinFountain(entity.x, entity.z, fountainN, coinVal, res.totalNew > 50 ? 10.5 : 8.0);
      spawnFlyingCoins(entity.x, entity.z, flyN, flyVal);
      spawnShockwave3D(entity.x, entity.z, Math.min(9.5, 3.8 + res.totalNew * 0.06), '#fde047', 0.42);

      SFX.capture(res.totalNew, pctGain);
      if (pctGain >= 3.5 || res.totalNew >= 35) hapticMedium();
      else hapticLight();
      state.shake = Math.max(state.shake, Math.min(0.65, 0.16 + res.totalNew * 0.006));

      if (pctGain >= 1.0) {
        const feverAdd = clamp(Math.round(14 + (pctGain - 1.0) * 4.2), 14, 28);
        registerComboHit(entity.x, entity.z, feverAdd);
      }

      const estGold = (fountainN * coinVal + flyN * flyVal) * (state.feverTimer > 0 ? 2 : 1);
      if (pctGain >= 2.5 || res.totalNew >= 85) {
        punchCameraZoom(0.09);
        spawnShockwave3D(entity.x, entity.z, 10.5, '#fb7185', 0.48);
        spawnPopup(entity.x, entity.z, `MEGA BANK +${pctGain.toFixed(1)}%!`, '#fde047', 1.32);
        pushToast(`MEGA HEIST · +${pctGain.toFixed(1)}% TURF`, 'gold');
      } else {
        spawnPopup(entity.x, entity.z, `+${pctGain.toFixed(1)}% · +$${estGold}`, '#fff9db', res.totalNew >= 40 ? 1.18 : 1.0);
      }

      // Passive Golden Shield regen (10% new turf)
      if (!entity.shieldActive) {
        entity.shieldRegenCells += res.totalNew;
        if (entity.shieldRegenCells >= SHIELD_REGEN_CELLS) {
          entity.shieldActive = true;
          entity.shieldRegenCells = 0;
          SFX.shieldReady();
          hapticMedium();
          spawnShockwave3D(entity.x, entity.z, 6.2, '#38e8ff', 0.44);
          pushToast('GOLDEN SHIELD RESTORED', 'shield');
        }
      }

      // Track peak % & Rank Evolution
      if (curPct > state.peakPct) {
        state.peakPct = curPct;
        const newRankIdx = getRankIdxForPct(state.peakPct);
        if (newRankIdx > state.rankIdx) {
          state.rankIdx = newRankIdx;
          const rank = RANKS[state.rankIdx];
          SFX.rankUp();
          hapticHeavy();
          punchCameraZoom(0.09);
          spawnShockwave3D(entity.x, entity.z, 9.5, '#fde047', 0.5);
          pushToast(`RANK UP · ${rank.name}`, 'gold');
        }
      }

      checkMicroGoal('turf', curPct);

      if (ui && ui.turfTelemetry) {
        ui.turfTelemetry.classList.remove('pop');
        void ui.turfTelemetry.offsetWidth;
        ui.turfTelemetry.classList.add('pop');
        setTimeout(() => ui?.turfTelemetry?.classList.remove('pop'), 150);
      }
    }
  }

  function triggerPlayerShieldShatter(attacker) {
    const p = state.player;
    p.shieldActive = false;
    p.shieldRegenCells = 0;
    p.invulnTimer = 1.35;
    state.slowMoTimer = 0.28;
    state.shake = 0.95;
    state.flashColor = '#38e8ff';
    state.flashAlpha = 0.34;

    if (attacker && attacker.alive) {
      const ang = Math.atan2(attacker.z - p.z, attacker.x - p.x);
      attacker.knockVx = Math.cos(ang) * 24;
      attacker.knockVz = Math.sin(ang) * 24;
      attacker.angle = ang;
      attacker.targetAngle = ang;
      attacker.aiState = 'RETURN';
      attacker.aiTimer = 1.2;
      attacker.aiLunging = false;
      attacker.hitFlash = 0.35;
    }

    spawnShockwave3D(p.x, p.z, 8.8, '#38e8ff', 0.48);
    spawnShockwave3D(p.x, p.z, 6.2, '#fde047', 0.38);
    spawnShrapnelBurst(p.x, p.z, '#67e8f9', 14, false);
    spawnPopup(p.x, p.z, 'CLUTCH SAVE!', '#67e8f9', 1.32);

    SFX.shieldShatter();
    hapticHeavy();
    pushToast('SHIELD SHATTERED · SPRINT HOME!', 'shield');
  }

  function clearEntityFromGrid(entityId) {
    let changed = false;
    for (let i = 0; i < TOTAL_CELLS; i++) {
      if (owner[i] === entityId) { owner[i] = 0; changed = true; }
      if (trail[i] === entityId) trail[i] = 0;
    }
    if (changed) markTurfDirty(0);
  }

  function eliminateEntity(victim, attacker, reason) {
    if (!victim || !victim.alive) return;

    if (victim.isPlayer) {
      if (victim.dashTimer > 0 || victim.invulnTimer > 0) return;
      if (victim.shieldActive) {
        triggerPlayerShieldShatter(attacker);
        return;
      }

      victim.alive = false;
      victim.kart.root.visible = false;
      state.phase = 'DYING';
      state.deathDelayTimer = 0.65;
      state.killedByName = (attacker && !attacker.isPlayer) ? attacker.name : null;
      state.revengeTarget = state.killedByName;
      state.nearMissText = computeNearMissText();
      state.comboCount = 0;
      state.comboTimer = 0;
      state.deathCause = attacker ? `Trail sliced by ${attacker.name}` : (reason || 'Eliminated in arena');
      state.hitStopTimer = 0.075;
      state.shake = 1.1;
      state.flashColor = '#f43f5e';
      state.flashAlpha = 0.38;

      spawnShockwave3D(victim.x, victim.z, 9.2, '#f43f5e', 0.52);
      spawnShrapnelBurst(victim.x, victim.z, PLAYER_PALETTE.body, 22, true);

      SFX.death();
      hapticHeavy();

      empireSnapshot = new Uint8Array(owner);
      for (let i = 0; i < victim.trailCells.length; i++) {
        const idx = victim.trailCells[i];
        if (trail[idx] === 1) trail[idx] = 0;
      }
      victim.trailCells.length = 0;
      return;
    }

    // Rival bot eliminated!
    victim.alive = false;
    victim.kart.root.visible = false;
    const waveRespawnCut = Math.min(0.9, state.hunterWave * 0.16);
    victim.respawnTimer = Math.max(1.5, (2.6 - waveRespawnCut) + Math.random() * 1.2);
    victim.trailCells.length = 0;

    spawnShockwave3D(victim.x, victim.z, 8.2, victim.palette.trail, 0.45);
    spawnShrapnelBurst(victim.x, victim.z, victim.palette.body, 20, true);

    clearEntityFromGrid(victim.id);
    recountAllTurf();

    if (attacker && attacker.isPlayer) {
      const isRevenge = Boolean(state.revengeTarget && victim.name === state.revengeTarget);
      const isBounty = victim.id === state.bountyTargetId;
      if (isRevenge) state.revengeTarget = null;

      state.kills++;
      cloudState.totalKills++;
      state.hitStopTimer = 0.065; // Crisp 65ms hit-stop!
      punchCameraZoom(isRevenge ? 0.13 : 0.10);
      state.shake = isRevenge ? 1.05 : 0.85;
      state.flashColor = isRevenge ? '#f43f5e' : '#fde047';
      state.flashAlpha = 0.24;

      spawnShockwave3D(victim.x, victim.z, 10.6, '#fde047', 0.5);

      // Refund 2.5s off Dash Shield cooldown on every rival kill!
      state.player.dashCooldownTimer = Math.max(0, state.player.dashCooldownTimer - 2.5);
      updateDashButtonUI();

      const pPctNow = state.player ? (state.player.cellCount / TOTAL_CELLS) * 100 : 0;
      const crownScaleBonus = Math.round(150 + pPctNow * 28 + state.hunterWave * 90);
      let baseBounty = 1200 + (isBounty ? crownScaleBonus : Math.round(state.hunterWave * 75));
      if (isRevenge) baseBounty *= 2;
      const flyN = isRevenge ? 14 : 11;
      const flyShare = Math.round(baseBounty * 0.30);
      const flyPer = Math.max(15, Math.round(flyShare / flyN));
      const fountainShare = Math.max(350, baseBounty - flyN * flyPer);
      const perCoin = Math.max(8, Math.round(fountainShare / 48));

      spawnCoinFountain(victim.x, victim.z, 48, perCoin, 11.5);
      spawnFlyingCoins(victim.x, victim.z, flyN, flyPer);

      SFX.kill();
      hapticHeavy();

      registerComboHit(victim.x, victim.z, 28);

      const shownBounty = baseBounty * (state.feverTimer > 0 ? 2 : 1);
      if (isRevenge) {
        spawnPopup(victim.x, victim.z, `REVENGE 2× · +$${shownBounty.toLocaleString()}`, '#fde047', 1.4);
        pushToast(`REVENGE ON ${victim.name.toUpperCase()} · +$${shownBounty.toLocaleString()}`, 'slice');
      } else {
        spawnPopup(victim.x, victim.z, `SLICE! +$${shownBounty.toLocaleString()}`, '#fecdd3', 1.3);
        pushToast(`SLICED ${victim.name.toUpperCase()} · -2.5s DASH CD`, 'slice');
      }

      checkMicroGoal('slice', 1);
    } else {
      spawnCoinCluster(victim.gx, victim.gy, 4, 2.0);
    }
  }

  // ===== DASH SHIELD ACTION =====
  function activateDashShield() {
    if (state.phase !== 'PLAYING') return;
    dismissStartOverlay();
    const p = state.player;
    if (!p || !p.alive) return;
    if (p.dashCooldownTimer > 0 || p.dashTimer > 0) return;

    SFX.unlock();
    p.dashTimer = 1.1;
    p.invulnTimer = Math.max(p.invulnTimer, 1.15);
    p.dashCooldownTimer = getBaseDashCooldown();
    state.shake = Math.max(state.shake, 0.45);
    state.flashColor = '#38e8ff';
    state.flashAlpha = 0.14;

    spawnShockwave3D(p.x, p.z, 7.2, '#38e8ff', 0.4);
    spawnPopup(p.x, p.z, 'DASH SHIELD!', '#67e8f9', 1.18);

    SFX.dash();
    hapticMedium();
    updateDashButtonUI();
  }

  // ===== MOVEMENT & 4-CONNECTED GRID STEPPING =====
  function stepEntityGridCell(entity, gx, gy) {
    const idx = gridIdx(gx, gy);

    // 1. Enemy trail collision (pause player trail-slicing until player actually starts driving)
    const tOwner = trail[idx];
    if (tOwner !== 0 && tOwner !== entity.id && !(entity.isPlayer && !state.started)) {
      const victim = state.entities[tOwner];
      if (victim && victim.alive) {
        if (victim.isPlayer && (victim.dashTimer > 0 || victim.invulnTimer > 0)) {
          const ang = Math.atan2(entity.z - victim.z, entity.x - victim.x);
          entity.knockVx = Math.cos(ang) * 18;
          entity.knockVz = Math.sin(ang) * 18;
          spawnShockwave3D(cellToWorldX(gx), cellToWorldZ(gy), 2.8, '#38e8ff', 0.25);
          return false;
        }
        eliminateEntity(victim, entity, 'Trail sliced');
        if (victim.alive) return false;
      }
    }

    // 2. Own turf re-entry vs expanding trail
    if (owner[idx] === entity.id) {
      if (entity.trailCells.length > 0) {
        completeLoopCapture(entity, gx, gy);
      }
    } else if (trail[idx] !== entity.id) {
      if (trail[idx] === 1 && state.player && (state.player.dashTimer > 0 || state.player.invulnTimer > 0)) {
        return false;
      }
      trail[idx] = entity.id;
      entity.trailCells.push(idx);
    }
    return true;
  }

  function updateEntityMovement(entity, dt) {
    if (!entity.alive) return;

    const speedMult = Number(getCfg().gameSpeed) || 1.0;
    let speed = entity.isPlayer ? 11.4 * speedMult : (10.3 + (entity.id % 4) * 0.35) * speedMult;

    if (entity.isPlayer) {
      // Gentle safe cruise loop inside home turf until first drag/key/startPlay
      if (!state.started) {
        const homeX = cellToWorldX(Math.floor(GRID * 0.5));
        const homeZ = cellToWorldZ(Math.floor(GRID * 0.25));
        const dxH = entity.x - homeX;
        const dzH = entity.z - homeZ;
        const homeDist = Math.hypot(dxH, dzH);
        const orbitAng = Math.atan2(dzH, dxH) + 1.38;
        entity.targetAngle = homeDist > 2.6 ? Math.atan2(-dzH, -dxH) : orbitAng;
        speed *= 0.62;
      }

      speed *= 1 + Math.min(4, state.turboStacks) * 0.05;
      if (state.feverTimer > 0) speed *= 1.25;
      if (entity.dashTimer > 0) {
        speed *= 1.85;
        entity.dashTimer = Math.max(0, entity.dashTimer - dt);
      }
      if (entity.dashCooldownTimer > 0 && entity.dashTimer <= 0) {
        entity.dashCooldownTimer = Math.max(0, entity.dashCooldownTimer - dt);
      }
    } else if (entity.style === 'hunter' && entity.aiLunging) {
      speed *= 1.14 + Math.min(0.14, state.hunterWave * 0.025);
    }

    if (entity.invulnTimer > 0) entity.invulnTimer = Math.max(0, entity.invulnTimer - dt);
    if (entity.hitFlash > 0) entity.hitFlash = Math.max(0, entity.hitFlash - dt);

    const turnRate = entity.isPlayer ? (entity.dashTimer > 0 ? 14.5 : 11.6) : 6.6;
    let desired = entity.targetAngle;
    if (entity.trailCells.length > 0) {
      const diff = wrapAngle(desired - entity.angle);
      if (Math.abs(diff) > 2.72) {
        desired = wrapAngle(entity.angle + (diff >= 0 ? 2.2 : -2.2));
      }
    }
    const prevAngle = entity.angle;
    entity.angle = moveAngleTowards(entity.angle, desired, turnRate * dt);
    const dAng = wrapAngle(entity.angle - prevAngle) / Math.max(0.001, dt);
    entity.turnVel = lerp(entity.turnVel, dAng, Math.min(1, dt * 12));
    entity.driftRoll = lerp(entity.driftRoll, clamp(entity.turnVel * 0.055, -0.34, 0.34), Math.min(1, dt * 10));

    entity.knockVx *= Math.pow(0.008, dt);
    entity.knockVz *= Math.pow(0.008, dt);

    const vx = Math.cos(entity.angle) * speed + entity.knockVx;
    const vz = Math.sin(entity.angle) * speed + entity.knockVz;

    let nx = entity.x + vx * dt;
    let nz = entity.z + vz * dt;

    // Smooth Monaco barrier rail slide (never cheap wall instant death)
    const wallLim = HALF_WORLD - CELL * 0.55;
    if (nx < -wallLim) {
      nx = -wallLim;
      if (!entity.isPlayer) entity.targetAngle = wrapAngle(Math.PI - entity.angle);
    } else if (nx > wallLim) {
      nx = wallLim;
      if (!entity.isPlayer) entity.targetAngle = wrapAngle(Math.PI - entity.angle);
    }
    if (nz < -wallLim) {
      nz = -wallLim;
      if (!entity.isPlayer) entity.targetAngle = wrapAngle(-entity.angle);
    } else if (nz > wallLim) {
      nz = wallLim;
      if (!entity.isPlayer) entity.targetAngle = wrapAngle(-entity.angle);
    }

    entity.x = nx;
    entity.z = nz;
    entity.wheelSpin += speed * dt * 2.4;
    entity.wobble += dt * (entity.dashTimer > 0 ? 18 : 10);

    // 4-connected stepping prevents diagonal trail gaps
    const newGx = worldToGridX(entity.x);
    const newGy = worldToGridY(entity.z);
    let cx = entity.gx;
    let cy = entity.gy;
    let guard = 0;

    while ((cx !== newGx || cy !== newGy) && guard < 10 && entity.alive) {
      guard++;
      if (Math.abs(newGx - cx) >= Math.abs(newGy - cy)) cx += Math.sign(newGx - cx);
      else cy += Math.sign(newGy - cy);
      if (!stepEntityGridCell(entity, cx, cy)) break;
    }

    entity.gx = newGx;
    entity.gy = newGy;

    // Direct drive-through Vault cracking!
    if (entity.isPlayer || !entity.isPlayer) {
      for (let i = state.vaults.length - 1; i >= 0; i--) {
        const v = state.vaults[i];
        const dv = Math.hypot(v.x - entity.x, v.z - entity.z);
        if (dv < 1.85) {
          state.vaults.splice(i, 1);
          crackVault(v, entity.isPlayer);
        }
      }
    }

    // Update 3D articulated kart transform & visual juice
    const onOwned = owner[gridIdx(entity.gx, entity.gy)] !== 0;
    const targetY = onOwned ? 0.28 : 0.02;
    entity.y = lerp(entity.y, targetY, Math.min(1, dt * 16));

    const k = entity.kart;
    const rankScale = entity.isPlayer ? RANKS[state.rankIdx].scale : 1.0;
    const kartVis = entity.isPlayer || (
      Math.abs(entity.x - state.camX) < 28 &&
      entity.z > state.camZ - 36 &&
      entity.z < state.camZ + 18
    );
    k.root.visible = kartVis;
    k.root.position.set(entity.x, entity.y, entity.z);
    k.root.rotation.y = Math.PI * 0.5 - entity.angle;
    k.root.scale.setScalar(rankScale);
    if (!kartVis) return;

    // Chassis drift lean + dash acceleration pitch + engine hum bounce
    k.chassis.position.y = Math.sin(entity.wobble * 2.1) * 0.028;
    k.chassis.rotation.z = entity.driftRoll;
    k.chassis.rotation.x = entity.dashTimer > 0 ? -0.10 : (state.feverTimer > 0 && entity.isPlayer ? -0.05 : 0);

    // Steer front wheels + spin all 4 wheels
    const steerAng = clamp(-entity.turnVel * 0.14, -0.45, 0.45);
    k.flPivot.rotation.y = steerAng;
    k.frPivot.rotation.y = steerAng;
    for (let w = 0; w < k.wheels.length; w++) {
      k.wheels[w].rotation.x = entity.wheelSpin;
    }

    // Exhaust flames scale & color
    const flicker = 0.85 + 0.28 * Math.sin(state.time * 48 + entity.id);
    const isDash = entity.isPlayer && entity.dashTimer > 0;
    const isFever = entity.isPlayer && state.feverTimer > 0;
    const flameMat = isDash ? MAT.flameCyan : MAT.flameAmber;
    const flameLen = isDash ? 1.65 * flicker : (isFever ? 1.25 * flicker : (entity.isPlayer ? (0.68 + state.turboStacks * 0.14) * flicker : 0.48 * flicker));
    const flameW = isDash ? 0.21 : (isFever ? 0.17 : 0.12);
    k.flameL.material = flameMat;
    k.flameR.material = flameMat;
    k.flameL.scale.set(flameW, flameLen, flameW);
    k.flameR.scale.set(flameW, flameLen, flameW);
    k.flameL.position.z = -1.04 - flameLen * 0.42;
    k.flameR.position.z = -1.04 - flameLen * 0.42;

    // Player Shield dome & Fever XZ aura ring (rotation.y ONLY!)
    if (entity.isPlayer && k.shieldGroup) {
      k.shieldGroup.visible = entity.shieldActive || entity.dashTimer > 0;
      if (k.shieldRing) k.shieldRing.rotation.y = state.time * 2.2;
      if (k.feverRing) {
        k.feverRing.visible = state.feverTimer > 0;
        if (k.feverRing.visible) {
          k.feverRing.rotation.y = -state.time * 3.2;
          const pulse = 1.85 + 0.15 * Math.sin(state.time * 12);
          k.feverRing.scale.set(pulse, 1, pulse);
        }
      }
    }
  }

  // ===== SMART BOT AI (HUNTERS AGGRESSIVELY HUNT CROWN HOLDER) =====
  function findNearestOwnCell(entity) {
    let bestD2 = 1e12;
    let bestGx = worldToGridX(entity.aiHomeX);
    let bestGy = worldToGridY(entity.aiHomeZ);

    const minX = clampGrid(entity.gx - 22);
    const maxX = clampGrid(entity.gx + 22);
    const minY = clampGrid(entity.gy - 22);
    const maxY = clampGrid(entity.gy + 22);

    for (let gy = minY; gy <= maxY; gy += 2) {
      const row = gy * GRID;
      for (let gx = minX; gx <= maxX; gx += 2) {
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
    return { x: cellToWorldX(bestGx), z: cellToWorldZ(bestGy) };
  }

  function updateBotAI(bot, dt) {
    if (!bot.alive) {
      bot.aiLunging = false;
      bot.respawnTimer -= dt;
      if (bot.respawnTimer <= 0) {
        const spot = findOpenSpawnSpot(14);
        paintCircleTurf(bot.id, spot.gx, spot.gy, 2.6, true);
        bot.x = cellToWorldX(spot.gx);
        bot.z = cellToWorldZ(spot.gy);
        bot.gx = spot.gx;
        bot.gy = spot.gy;
        bot.aiHomeX = bot.x;
        bot.aiHomeZ = bot.z;
        bot.angle = Math.random() * Math.PI * 2;
        bot.targetAngle = bot.angle;
        bot.trailCells.length = 0;
        bot.alive = true;
        bot.invulnTimer = 1.0;
        bot.aiState = 'EXPAND';
        bot.aiTimer = 0.8 + Math.random() * 1.0;
        recountAllTurf();
      }
      return;
    }

    bot.aiLunging = false;
    const inOwnTurf = owner[gridIdx(bot.gx, bot.gy)] === bot.id;
    if (inOwnTurf) {
      bot.aiHomeX = bot.x;
      bot.aiHomeZ = bot.z;
    }
    bot.aiTimer -= dt;

    const p = state.player;
    const bounty = state.bountyHeat;
    const isHunter = bot.style === 'hunter' || (state.hunterWave >= 2 && bot.style === 'raider' && (bot.id % 2 === 0));

    // Identify current Crown holder (#1) so Hunters aggressively hunt them!
    let crownHolder = null;
    for (let i = 1; i < state.entities.length; i++) {
      const e = state.entities[i];
      if (e && e.alive && (!crownHolder || e.cellCount > crownHolder.cellCount)) {
        crownHolder = e;
      }
    }

    let huntTarget = null;
    const huntTrailLimit = (bounty && isHunter) ? 12 : 10;
    if (bot.trailCells.length < huntTrailLimit && bot.style !== 'cautious') {
      const scanR = (isHunter ? 7 : 5) + (bounty ? 3 : 0);
      let bestScore = 999;

      for (let oy = -scanR; oy <= scanR; oy += 2) {
        for (let ox = -scanR; ox <= scanR; ox += 2) {
          const tx = clampGrid(bot.gx + ox);
          const ty = clampGrid(bot.gy + oy);
          const tId = trail[gridIdx(tx, ty)];
          if (tId > 0 && tId !== bot.id) {
            if (tId === 1 && (!state.started || state.runTime < 4.5)) continue;
            const d = Math.hypot(ox, oy);
            const isCrown = crownHolder && tId === crownHolder.id;
            const effD = (isHunter && isCrown) ? d * 0.48 : ((bounty && tId === 1) ? d * 0.65 : d);
            if (effD < bestScore) {
              bestScore = effD;
              huntTarget = { x: cellToWorldX(tx), z: cellToWorldZ(ty) };
            }
          }
        }
      }

      // Direct trail-lock for Hunters targeting the Crown holder
      if (isHunter && crownHolder && crownHolder.id !== bot.id && crownHolder.trailCells.length > 0) {
        if (!(crownHolder.isPlayer && (!state.started || state.runTime < 4.5))) {
          const senseR = scanR + 5;
          for (let i = 0; i < crownHolder.trailCells.length; i += 2) {
            const idx = crownHolder.trailCells[i];
            if (trail[idx] !== crownHolder.id) continue;
            const tx = idx % GRID;
            const ty = (idx - tx) / GRID;
            const d = Math.hypot(tx - bot.gx, ty - bot.gy);
            if (d <= senseR && d * 0.48 < bestScore) {
              bestScore = d * 0.48;
              huntTarget = { x: cellToWorldX(tx), z: cellToWorldZ(ty) };
            }
          }
        }
      }
    }

    const pClose = p && p.alive && Math.hypot(p.x - bot.x, p.z - bot.z) < CELL * 7.5;
    const maxLen = bot.style === 'greedy' ? 18 : (bot.style === 'cautious' ? 9 : 13);

    if (bot.trailCells.length >= maxLen || (bot.trailCells.length >= 5 && pClose && bot.style === 'cautious')) {
      bot.aiState = 'RETURN';
    } else if (huntTarget && bot.trailCells.length < (isHunter ? 11 : 8)) {
      bot.targetAngle = Math.atan2(huntTarget.z - bot.z, huntTarget.x - bot.x);
      bot.aiLunging = true;
      return;
    }

    const wallPad = HALF_WORLD - CELL * 4.5;
    if (!state.started && p && Math.hypot(bot.x - p.x, bot.z - p.z) < CELL * 7.5) {
      bot.targetAngle = Math.atan2(bot.z - p.z, bot.x - p.x);
      return;
    }
    if (Math.abs(bot.x) > wallPad || Math.abs(bot.z) > wallPad) {
      bot.targetAngle = Math.atan2(-bot.z, -bot.x);
      if (bot.trailCells.length > 3) bot.aiState = 'RETURN';
      return;
    }

    if (bot.aiState === 'RETURN') {
      if (inOwnTurf) {
        bot.aiState = 'EXPAND';
        bot.aiTurnDir = Math.random() < 0.5 ? 1 : -1;
        bot.aiTimer = 0.6 + Math.random() * 1.0;
        bot.targetAngle = wrapAngle(bot.angle + (Math.random() - 0.5) * 1.6);
      } else {
        const home = findNearestOwnCell(bot);
        bot.targetAngle = Math.atan2(home.z - bot.z, home.x - bot.x);
      }
    } else {
      if (!inOwnTurf) {
        const curveRate = bot.style === 'greedy' ? 0.72 : 1.15;
        bot.targetAngle = wrapAngle(bot.targetAngle + bot.aiTurnDir * curveRate * dt);
      }
      if (bot.aiTimer <= 0) {
        if (!inOwnTurf && bot.trailCells.length >= 5) {
          bot.aiState = 'RETURN';
        } else {
          bot.aiTurnDir = Math.random() < 0.5 ? 1 : -1;
          bot.targetAngle = wrapAngle(bot.targetAngle + bot.aiTurnDir * (0.7 + Math.random() * 0.8));
          bot.aiTimer = 0.55 + Math.random() * 0.9;
        }
      }
    }
  }

  function resolveHeadOnCollisions() {
    const p = state.player;
    if (!p || !p.alive || !state.started) return;
    const hitDist = 1.65;

    for (let i = 2; i < state.entities.length; i++) {
      const bot = state.entities[i];
      if (!bot || !bot.alive) continue;
      const dx = bot.x - p.x;
      const dz = bot.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < hitDist) {
        const pHome = owner[gridIdx(p.gx, p.gy)] === 1;
        const bHome = owner[gridIdx(bot.gx, bot.gy)] === bot.id;

        if (p.dashTimer > 0) {
          if (!bHome) {
            eliminateEntity(bot, p, 'Dash smash');
          } else {
            const ang = Math.atan2(dz, dx);
            bot.knockVx = Math.cos(ang) * 20;
            bot.knockVz = Math.sin(ang) * 20;
            spawnShockwave3D(bot.x, bot.z, 3.0, '#38e8ff', 0.25);
          }
        } else if (pHome && !bHome) {
          eliminateEntity(bot, p, 'Home defense');
        } else if (bHome && !pHome) {
          eliminateEntity(p, bot, 'Ambushed in rival turf');
        } else {
          const ang = Math.atan2(dz, dx) || 0.1;
          bot.knockVx = Math.cos(ang) * 14;
          bot.knockVz = Math.sin(ang) * 14;
          p.knockVx = -Math.cos(ang) * 9;
          p.knockVz = -Math.sin(ang) * 9;
          spawnShockwave3D((p.x + bot.x) * 0.5, (p.z + bot.z) * 0.5, 2.4, '#fde047', 0.22);
          hapticLight();
        }
      }
    }
  }

  // ===== UPDATE COINS, 3D FX, INSTANCED TILE WAVE-POPS & CAMERA =====
  function updateCoinsAndFX(dt) {
    const p = state.player;
    const magR = getMagnetRadius();

    // World coins magnetized toward player
    if (p && p.alive && state.started) {
      for (let i = state.worldCoins.length - 1; i >= 0; i--) {
        const c = state.worldCoins[i];
        c.phase += dt * 4.5;
        const d = Math.hypot(c.x - p.x, c.z - p.z);
        if (d < magR) {
          state.worldCoins.splice(i, 1);
          state.fountainCoins.push({
            x: c.x,
            z: c.z,
            y: 0.72,
            vx: (c.x - p.x) * 0.8,
            vz: (c.z - p.z) * 0.8,
            vy: 4.5,
            val: c.val,
            age: 0,
            magnetDelay: 0.05,
            spin: c.phase,
            bounced: true,
          });
        }
      }
    } else {
      for (let i = 0; i < state.worldCoins.length; i++) state.worldCoins[i].phase += dt * 4.0;
    }

    // Physical bouncing 3D fountain coins
    for (let i = state.fountainCoins.length - 1; i >= 0; i--) {
      const c = state.fountainCoins[i];
      c.age += dt;
      c.spin += dt * 13;

      if (c.age < c.magnetDelay || !p || !p.alive) {
        c.x += c.vx * dt;
        c.z += c.vz * dt;
        c.vx *= Math.pow(0.18, dt);
        c.vz *= Math.pow(0.18, dt);
        c.vy -= 30 * dt;
        c.y += c.vy * dt;
        if (c.y <= 0.45) {
          c.y = 0.45;
          if (!c.bounced) {
            c.bounced = true;
            c.vy = Math.abs(c.vy) * 0.42;
          } else {
            c.vy = 0;
          }
        }
      } else {
        const dx = p.x - c.x;
        const dz = p.z - c.z;
        const d = Math.hypot(dx, dz) || 1;
        const pull = 24 + Math.min(30, (c.age - c.magnetDelay) * 48);
        c.x += (dx / d) * pull * dt;
        c.z += (dz / d) * pull * dt;
        c.y = lerp(c.y, p.y + 0.7, Math.min(1, dt * 8));

        if (d < 1.35 || c.age > 3.0) {
          state.fountainCoins.splice(i, 1);
          awardGold(c.val, false);
          SFX.coin(state.time);
          hapticCoinTick(state.time);
        }
      }
    }

    // Vault animations & periodic spawns (distance-culled offscreen!)
    for (let i = 0; i < state.vaults.length; i++) {
      const v = state.vaults[i];
      v.phase += dt * 3.0;
      const m = v.meshObj;
      const vVis = Math.abs(v.x - state.camX) < 28 && v.z > state.camZ - 36 && v.z < state.camZ + 18;
      m.group.visible = vVis;
      if (!vVis) continue;
      m.chestBody.rotation.y = v.phase * 0.45;
      m.chestBody.position.y = 0.28 + Math.sin(v.phase * 1.4) * 0.14;
      m.gem.rotation.y = v.phase * 1.6;
      m.gem.position.y = 2.05 + Math.sin(v.phase * 2.0) * 0.18;
      // Ground ring spins strictly on rotation.y!
      m.ring.rotation.y = -v.phase * 0.85;
      const s = 1.36 + 0.12 * Math.sin(v.phase * 2.2);
      m.ring.scale.set(s, 1, s);
    }

    const freq = getCfg().vaultFrequency;
    const maxVaults = freq === 'insane' ? 7 : (freq === 'normal' ? 4 : 5);
    const spawnGap = freq === 'insane' ? 4.2 : (freq === 'normal' ? 9.0 : 6.2);
    state.vaultSpawnTimer += dt;
    if (state.vaultSpawnTimer >= spawnGap) {
      state.vaultSpawnTimer = 0;
      if (state.vaults.length < maxVaults) spawnRandomVault(null);
    }

    state.coinClusterTimer += dt;
    if (state.coinClusterTimer >= 5.5) {
      state.coinClusterTimer = 0;
      if (state.worldCoins.length < 36) {
        const spot = findOpenSpawnSpot(7);
        spawnCoinCluster(spot.gx, spot.gy, 5, 2.0);
      }
    }

    // 3D Shockwave rings (XZ scale + rotation.y ONLY!)
    for (let i = state.shocks3d.length - 1; i >= 0; i--) {
      const sw = state.shocks3d[i];
      sw.age += dt;
      if (sw.age >= sw.dur) {
        gfx.fx3dGroup.remove(sw.mesh);
        sw.mat.dispose();
        state.shocks3d.splice(i, 1);
        continue;
      }
      const u = sw.age / sw.dur;
      const r = 0.6 + (sw.maxR - 0.6) * (1 - Math.pow(1 - u, 3));
      sw.mesh.scale.set(r, 1, r);
      sw.mesh.rotation.y += dt * 2.2;
      sw.mat.opacity = (1 - u) * 0.9;
    }

    // 3D Kart Shrapnel Bursts
    for (let i = state.shrapnel3d.length - 1; i >= 0; i--) {
      const sh = state.shrapnel3d[i];
      sh.life -= dt;
      if (sh.life <= 0) {
        gfx.fx3dGroup.remove(sh.mesh);
        state.shrapnel3d.splice(i, 1);
        continue;
      }
      sh.vy -= 26 * dt;
      sh.mesh.position.x += sh.vx * dt;
      sh.mesh.position.y += sh.vy * dt;
      sh.mesh.position.z += sh.vz * dt;
      if (sh.mesh.position.y < 0.22) {
        sh.mesh.position.y = 0.22;
        sh.vy = Math.abs(sh.vy) * 0.42;
        sh.vx *= 0.72;
        sh.vz *= 0.72;
      }
      sh.mesh.rotation.x += sh.rx * dt;
      sh.mesh.rotation.y += sh.ry * dt;
      sh.mesh.rotation.z += sh.rz * dt;
      const sFade = Math.min(1, sh.life * 3.5);
      sh.mesh.scale.multiplyScalar(0.992);
      if (sFade < 0.99) sh.mesh.visible = sh.life > 0.04;
    }

    // Floating popups
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.age += dt;
      if (pop.age >= pop.dur) {
        state.popups.splice(i, 1);
        continue;
      }
      pop.wy += dt * 2.4;
    }

    // Flying HUD Bezier Coins
    for (let i = state.flyingCoins.length - 1; i >= 0; i--) {
      const fc = state.flyingCoins[i];
      fc.age += dt;
      fc.spin += dt * 16;
      if (fc.age < 0) continue;
      if (fc.age >= fc.dur) {
        state.flyingCoins.splice(i, 1);
        if (fc.val > 0) awardGold(fc.val, true);
        state.coinScale = 1.26;
        SFX.coinTick(state.time);
        hapticCoinTick(state.time);
        for (let s = 0; s < 3; s++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 55 + Math.random() * 90;
          state.hudSparks.push({
            x: fc.tx,
            y: fc.ty,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            life: 0.24,
            maxLife: 0.24,
            size: 2.5 + Math.random() * 2.5,
          });
        }
      }
    }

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

    // Combo, Fever & 20s Cycling Micro-Goal timers
    if (state.comboTimer > 0) {
      state.comboTimer = Math.max(0, state.comboTimer - dt);
      if (state.comboTimer <= 0) state.comboCount = 0;
    }
    if (state.comboPopScale > 1.001) {
      state.comboPopScale += (1.0 - state.comboPopScale) * Math.min(1, dt * 14);
    }
    if (state.feverTimer > 0) {
      state.feverTimer = Math.max(0, state.feverTimer - dt);
    }
    if (state.goalFlashTimer > 0) state.goalFlashTimer = Math.max(0, state.goalFlashTimer - dt);
    if (state.goalIdleTimer > 0) {
      state.goalIdleTimer = Math.max(0, state.goalIdleTimer - dt);
      if (state.goalIdleTimer === 0) updateGoalUI();
    } else if (state.phase === 'PLAYING' && state.started && state.activeGoal) {
      state.goalTimer -= dt;
      if (state.goalTimer <= 0) {
        state.goalIdx++;
        if (state.goalIdx >= MICRO_GOALS.length) {
          state.goalIdx = 0;
          state.goalLoop++;
        }
        state.goalIdleTimer = 1.6;
        buildActiveGoal();
      }
    }

    // Shake, flash & rolling Coin Counter (`scale(1.26)` pop!)
    state.shake *= Math.pow(0.001, dt);
    if (state.shake < 0.01) state.shake = 0;
    state.flashAlpha = Math.max(0, state.flashAlpha - dt * 2.0);

    if (state.displayCash < state.cash) {
      const diff = state.cash - state.displayCash;
      state.displayCash = Math.min(state.cash, state.displayCash + Math.max(1, Math.ceil(diff * Math.min(1, dt * 14))));
      if (ui && ui.coinVal) setDomText('coinVal', ui.coinVal, `$${state.displayCash.toLocaleString()}`);
    }
    if (state.coinScale > 1.001) {
      state.coinScale += (1.0 - state.coinScale) * Math.min(1, dt * 14);
      if (state.coinScale < 1.003) state.coinScale = 1.0;
      if (ui && ui.coinFloat) {
        setDomStyle('coinTf', ui.coinFloat, 'transform', state.coinScale > 1.003 ? `scale(${state.coinScale.toFixed(3)})` : '');
      }
    }
    if (ui && ui.comboChip && state.comboCount >= 2 && state.comboTimer > 0) {
      setDomStyle('comboTf', ui.comboChip, 'transform', `scale(${state.comboPopScale.toFixed(3)})`);
    }

    // Update Floating Spinning 3D Golden Crown above #1 turf leader!
    let leader = null;
    for (let i = 1; i < state.entities.length; i++) {
      const e = state.entities[i];
      if (e && e.alive && e.cellCount > 0 && (!leader || e.cellCount > leader.cellCount)) {
        leader = e;
      }
    }
    if (leader && gfx.leaderCrown) {
      gfx.leaderCrown.visible = true;
      gfx.leaderCrown.position.set(
        leader.x,
        leader.y + 2.35 + Math.sin(state.time * 4.5) * 0.16,
        leader.z
      );
      gfx.leaderCrown.rotation.y = state.time * 2.4;
    } else if (gfx.leaderCrown) {
      gfx.leaderCrown.visible = false;
    }

    // Spring-Follow Stylized 3D Camera + Shadow Frustum Tracking
    if (p) {
      const curPct = (p.cellCount / TOTAL_CELLS) * 100;
      const targetZoom = Math.max(0.72, 1.0 - Math.sqrt(Math.max(0, curPct)) * 0.044 - (p.dashTimer > 0 ? 0.05 : 0));
      state.baseCamZoom += (targetZoom - state.baseCamZoom) * Math.min(1, dt * 3.6);

      const springAcc = -135 * state.camZoomPunch - 18 * state.camZoomVel;
      state.camZoomVel += springAcc * dt;
      state.camZoomPunch += state.camZoomVel * dt;
      if (Math.abs(state.camZoomPunch) < 0.0008 && Math.abs(state.camZoomVel) < 0.004) {
        state.camZoomPunch = 0;
        state.camZoomVel = 0;
      }
      state.camZoom = Math.max(0.64, state.baseCamZoom + state.camZoomPunch);

      const leadX = (p.alive && state.started) ? Math.cos(p.angle) * 2.2 : 0;
      const leadZ = (p.alive && state.started) ? Math.sin(p.angle) * 2.2 : 0;
      state.camX += (p.x + leadX - state.camX) * Math.min(1, dt * 7.2);
      state.camZ += (p.z + leadZ - state.camZ) * Math.min(1, dt * 7.2);

      const invZoom = 1.0 / state.camZoom;
      const aspectBoost = viewW < viewH ? 1.12 : 0.88;
      const camH = 19.6 * invZoom * aspectBoost;
      const camBack = 23.4 * invZoom * aspectBoost;
      const sx = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 1.4 : 0;
      const sz = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 1.4 : 0;

      gfx.camPos.set(state.camX + sx, camH, state.camZ + camBack + sz);
      gfx.camLook.set(state.camX, 0.5, state.camZ - 4.4);
      gfx.camera.position.copy(gfx.camPos);
      gfx.camera.lookAt(gfx.camLook);

      if (gfx.skyDome) gfx.skyDome.position.copy(gfx.camPos);

      // Keep crisp 1024x1024 sunset shadow frustum centered around player!
      if (gfx.sunLight) {
        gfx.sunLight.position.set(state.camX - 28, 30, state.camZ - 34);
        gfx.sunLight.target.position.set(state.camX, 0, state.camZ);
        gfx.sunLight.target.updateMatrixWorld();
      }
      // Distance-cull offscreen Riviera perimeter palms, lamps & villas
      if (gfx.perimeterGroups) {
        gfx.perimeterGroups.N.visible = state.camZ < 24;
        gfx.perimeterGroups.S.visible = state.camZ > 12;
        gfx.perimeterGroups.W.visible = state.camX < 20;
        gfx.perimeterGroups.E.visible = state.camX > -20;
      }
    }
  }

  // ===== HIGH-SPEED INSTANCEDMESH SYNCHRONIZATION (DIRTY-TRACKED 60 FPS FOR TILES + TRAILS + COINS) =====
  function syncInstancedMeshes() {
    const now = state.time;
    const mat4 = gfx.dummyMat;
    const pos = gfx.dummyPos;
    const quat = gfx.dummyQuat;
    const scl = gfx.dummyScale;
    const eul = gfx.dummyEuler;
    const col = gfx.tmpColor;
    const colB = gfx.tmpColorB;
    const feverActive = state.feverTimer > 0;

    // 1. Physically Popping 3D Territory Tiles (only rebuild when tiles change or actively pop/wave!)
    const turfAnimating = feverActive || now <= gfx.turfAnimEnd;
    if (gfx.turfDirty || turfAnimating || gfx.wasTurfAnimating) {
      let tileCount = 0;
      quat.set(0, 0, 0, 1);

      for (let gy = 0; gy < GRID; gy++) {
        const row = gy * GRID;
        const wz = cellToWorldZ(gy);
        for (let gx = 0; gx < GRID; gx++) {
          const idx = row + gx;
          const o = owner[idx];
          if (o === 0) continue;
          const ent = state.entities[o];
          if (!ent) continue;

          const wx = cellToWorldX(gx);
          let yScale = 1.0;
          let xzScale = 1.0;
          let flashBoost = 0;

          const ps = popStart[idx];
          if (ps > 0) {
            const el = now - ps;
            if (el >= 0 && el < 0.54) {
              const u = el / 0.54;
              const spring = Math.sin(u * Math.PI * 1.45) * Math.exp(-u * 2.8);
              yScale = Math.max(0.65, 1.0 + spring * 2.35);
              xzScale = 1.0 + Math.max(0, spring) * 0.08;
              flashBoost = Math.max(0, 1.0 - u * 2.2) * 0.65;
            } else if (el < 0) {
              yScale = 0.22;
            } else {
              popStart[idx] = 0;
            }
          }

          // Subtle golden wave ripple across player turf during HEIST FEVER
          if (feverActive && o === 1) {
            const wv = 0.5 + 0.5 * Math.sin(now * 8.0 - (gx + gy) * 0.35);
            yScale += wv * 0.24;
            flashBoost = Math.max(flashBoost, wv * 0.32);
          }

          const tileH = 0.28 * yScale;
          pos.set(wx, tileH * 0.5, wz);
          scl.set(xzScale, yScale, xzScale);
          mat4.compose(pos, quat, scl);
          gfx.turfMesh.setMatrixAt(tileCount, mat4);

          const baseCol = ((gx + gy) & 1) === 0 ? ent.tileColor : ent.tileAltColor;
          col.copy(baseCol);
          if (flashBoost > 0.01) {
            colB.setRGB(1.38, 1.24, 0.78);
            col.lerp(colB, flashBoost);
          }
          gfx.turfMesh.setColorAt(tileCount, col);
          tileCount++;
        }
      }

      gfx.turfMesh.count = tileCount;
      gfx.tileCount = tileCount;
      if (tileCount > 0) {
        gfx.turfMesh.instanceMatrix.needsUpdate = true;
        if (gfx.turfMesh.instanceColor) gfx.turfMesh.instanceColor.needsUpdate = true;
      }
      gfx.turfDirty = false;
      gfx.wasTurfAnimating = turfAnimating;
    }

    // 2. Luminous Glowing 3D Neon Ribbon Trails (HDR emissive -> real Bloom!)
    quat.set(0, 0, 0, 1);
    let trailCount = 0;
    for (let i = 1; i < state.entities.length; i++) {
      const ent = state.entities[i];
      if (!ent || !ent.alive || ent.trailCells.length === 0) continue;
      const cells = ent.trailCells;
      const isPlayerFever = ent.isPlayer && feverActive;

      for (let k = 0; k < cells.length && trailCount < 1024; k++) {
        const idx = cells[k];
        if (trail[idx] !== ent.id) continue;
        const gx = idx % GRID;
        const gy = (idx - gx) / GRID;
        const wx = cellToWorldX(gx);
        const wz = cellToWorldZ(gy);
        const pulse = 1.0 + 0.16 * Math.sin(now * 10 - k * 0.45);
        const baseY = owner[idx] !== 0 ? 0.30 : 0.04;

        pos.set(wx, baseY + 0.17 * pulse, wz);
        scl.set(1.0, pulse, 1.0);
        mat4.compose(pos, quat, scl);
        gfx.trailOuterMesh.setMatrixAt(trailCount, mat4);

        pos.set(wx, baseY + 0.24 * pulse, wz);
        scl.set(1.0, pulse * 1.05, 1.0);
        mat4.compose(pos, quat, scl);
        gfx.trailCoreMesh.setMatrixAt(trailCount, mat4);

        if (isPlayerFever) {
          col.setRGB(1.85, 1.38, 0.35);
          colB.setRGB(2.1, 1.9, 1.1);
        } else {
          col.copy(ent.trailColor).multiplyScalar(1.48);
          colB.copy(ent.trailColor).lerp(gfx.whiteColor, 0.55).multiplyScalar(1.65);
        }
        gfx.trailOuterMesh.setColorAt(trailCount, col);
        gfx.trailCoreMesh.setColorAt(trailCount, colB);
        trailCount++;
      }
    }

    gfx.trailOuterMesh.count = trailCount;
    gfx.trailCoreMesh.count = trailCount;
    gfx.trailCount = trailCount;
    if (trailCount > 0) {
      gfx.trailOuterMesh.instanceMatrix.needsUpdate = true;
      gfx.trailCoreMesh.instanceMatrix.needsUpdate = true;
      if (gfx.trailOuterMesh.instanceColor) gfx.trailOuterMesh.instanceColor.needsUpdate = true;
      if (gfx.trailCoreMesh.instanceColor) gfx.trailCoreMesh.instanceColor.needsUpdate = true;
    }
    gfx.prevTrailCount = trailCount;

    // 3. Floating Spinning 3D Gold Coins (World + Fountain)
    let coinCount = 0;
    for (let i = 0; i < state.worldCoins.length && coinCount < 360; i++) {
      const c = state.worldCoins[i];
      const bob = Math.sin(c.phase) * 0.14;
      eul.set(0, c.phase * 0.9, 0);
      quat.setFromEuler(eul);
      pos.set(c.x, 0.72 + bob, c.z);
      scl.set(1, 1, 1);
      mat4.compose(pos, quat, scl);
      gfx.coinMesh.setMatrixAt(coinCount++, mat4);
    }
    for (let i = 0; i < state.fountainCoins.length && coinCount < 360; i++) {
      const c = state.fountainCoins[i];
      eul.set(0, c.spin, 0);
      quat.setFromEuler(eul);
      pos.set(c.x, c.y, c.z);
      scl.set(0.92, 0.92, 0.92);
      mat4.compose(pos, quat, scl);
      gfx.coinMesh.setMatrixAt(coinCount++, mat4);
    }
    gfx.coinMesh.count = coinCount;
    if (coinCount > 0) gfx.coinMesh.instanceMatrix.needsUpdate = true;
  }

  // ===== 2D FX OVERLAY (FLYING BEZIER COINS, POPUPS, RIVAL TAGS & EDGE BOUNTY INDICATOR) =====
  function drawRoundedRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function renderFxOverlay() {
    if (!fxCtx) return;
    fxCtx.save();
    fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
    fxCtx.clearRect(0, 0, viewW, viewH);

    // Subtle screen impact flash
    if (state.flashAlpha > 0.005) {
      fxCtx.fillStyle = state.flashColor;
      fxCtx.globalAlpha = state.flashAlpha * 0.45;
      fxCtx.fillRect(0, 0, viewW, viewH);
      fxCtx.globalAlpha = 1;
    }

    // Rival subtle frosted tags & Revenge badges
    if (state.phase === 'PLAYING') {
      for (let i = 2; i < state.entities.length; i++) {
        const bot = state.entities[i];
        if (!bot || !bot.alive) continue;
        const scr = projectToScreen(bot.x, bot.y + 2.1, bot.z);
        if (!scr.inFront || scr.x < 36 || scr.x > viewW - 36 || scr.y < 80 || scr.y > viewH - 60) continue;

        const isRevenge = Boolean(state.revengeTarget && bot.name === state.revengeTarget);
        const label = isRevenge ? `2× ${bot.name.toUpperCase()}` : bot.name;
        fxCtx.font = 'italic 900 11px "SF Pro Display", system-ui, sans-serif';
        const tw = fxCtx.measureText(label).width;
        const bw = tw + 16;
        const bh = 20;

        fxCtx.fillStyle = isRevenge ? 'rgba(225, 29, 72, 0.92)' : 'rgba(255, 250, 244, 0.84)';
        drawRoundedRect(fxCtx, scr.x - bw * 0.5, scr.y - bh * 0.5, bw, bh, 10);
        fxCtx.fill();

        if (isRevenge) {
          fxCtx.strokeStyle = '#fde047';
          fxCtx.lineWidth = 1.6;
          fxCtx.stroke();
        }

        fxCtx.fillStyle = isRevenge ? '#fffdf8' : '#231942';
        fxCtx.textAlign = 'center';
        fxCtx.textBaseline = 'middle';
        fxCtx.fillText(label, scr.x, scr.y + 0.5);
      }

      // Clean Edge Bounty / 2x Revenge Target Indicator
      const bounty = selectBountyTarget();
      if (bounty && state.started) {
        const isRev = Boolean(state.revengeTarget && bounty.name === state.revengeTarget);
        const pt = projectToScreen(bounty.x, 1.0, bounty.z);
        const onScreen = pt.inFront && pt.x > 64 && pt.x < viewW - 64 && pt.y > 130 && pt.y < viewH - 130;
        if (!onScreen) {
          let dx = pt.x - viewW * 0.5;
          let dy = pt.y - viewH * 0.5;
          if (!pt.inFront) { dx = -dx; dy = -dy; }
          const ang = Math.atan2(dy, dx);
          const padX = 56;
          const padTop = 148;
          const padBot = 136;
          const rx = (viewW * 0.5 - padX) / (Math.abs(Math.cos(ang)) || 0.0001);
          const ry = (Math.sin(ang) < 0 ? (viewH * 0.5 - padTop) : (viewH * 0.5 - padBot)) / (Math.abs(Math.sin(ang)) || 0.0001);
          const t = Math.min(rx, ry);
          const px = viewW * 0.5 + Math.cos(ang) * t;
          const py = viewH * 0.5 + Math.sin(ang) * t;

          fxCtx.save();
          fxCtx.translate(px, py);

          // Crisp pointer triangle
          fxCtx.save();
          fxCtx.rotate(ang);
          fxCtx.fillStyle = isRev ? '#e11d48' : '#f59e0b';
          fxCtx.beginPath();
          fxCtx.moveTo(46, 0);
          fxCtx.lineTo(34, -7);
          fxCtx.lineTo(34, 7);
          fxCtx.closePath();
          fxCtx.fill();
          fxCtx.restore();

          const curPctB = state.player ? (state.player.cellCount / TOTAL_CELLS) * 100 : 0;
          const bAmt = Math.round(150 + curPctB * 28 + state.hunterWave * 90);
          const text = isRev ? '2× REVENGE' : `+$${bAmt}`;
          const pillW = isRev ? 86 : 64;
          fxCtx.fillStyle = isRev ? 'rgba(225, 29, 72, 0.94)' : 'rgba(255, 250, 244, 0.92)';
          drawRoundedRect(fxCtx, -pillW * 0.5, -13, pillW, 26, 13);
          fxCtx.fill();
          fxCtx.strokeStyle = isRev ? '#fde047' : '#f59e0b';
          fxCtx.lineWidth = 1.8;
          fxCtx.stroke();

          fxCtx.font = 'italic 900 11px "SF Pro Display", system-ui, sans-serif';
          fxCtx.textAlign = 'center';
          fxCtx.textBaseline = 'middle';
          fxCtx.fillStyle = isRev ? '#fffdf8' : '#231942';
          fxCtx.fillText(text, 0, 0.5);
          fxCtx.restore();
        }
      }
    }

    // World-projected floating capture & slice popups
    for (let i = 0; i < state.popups.length; i++) {
      const pop = state.popups[i];
      const scr = projectToScreen(pop.wx, pop.wy, pop.wz);
      if (!scr.inFront) continue;
      const u = pop.age / pop.dur;
      const alpha = u < 0.7 ? 1 : Math.max(0, 1 - (u - 0.7) / 0.3);
      const bump = u < 0.14 ? 0.75 + (u / 0.14) * 0.38 : 1.0;

      fxCtx.save();
      fxCtx.globalAlpha = alpha;
      fxCtx.translate(scr.x, scr.y);
      fxCtx.scale(pop.scale * bump, pop.scale * bump);
      fxCtx.font = 'italic 900 19px "SF Pro Display", system-ui, sans-serif';
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.lineWidth = 4.5;
      fxCtx.strokeStyle = 'rgba(35, 25, 66, 0.78)';
      fxCtx.strokeText(pop.text, 0, 0);
      fxCtx.fillStyle = pop.color;
      fxCtx.fillText(pop.text, 0, 0);
      fxCtx.restore();
    }

    // Flying Bezier HUD Gold Coins + Arrival Sparks
    for (let i = 0; i < state.flyingCoins.length; i++) {
      const fc = state.flyingCoins[i];
      if (fc.age < 0) continue;
      const u = Math.min(1, fc.age / fc.dur);
      const t = u * u * (3 - 2 * u);
      const omt = 1 - t;
      const x = omt * omt * fc.sx + 2 * omt * t * fc.cx + t * t * fc.tx;
      const y = omt * omt * fc.sy + 2 * omt * t * fc.cy + t * t * fc.ty;
      const spinW = Math.max(0.28, Math.abs(Math.cos(fc.spin + state.time * 6)));
      const s = 0.85 + 0.35 * Math.sin(u * Math.PI);

      fxCtx.save();
      fxCtx.translate(x, y);
      fxCtx.scale(spinW * s, s);
      fxCtx.fillStyle = '#d97706';
      fxCtx.beginPath();
      fxCtx.arc(0, 0, fc.size, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.fillStyle = '#fde047';
      fxCtx.beginPath();
      fxCtx.arc(0, 0, fc.size * 0.72, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }

    for (let i = 0; i < state.hudSparks.length; i++) {
      const sp = state.hudSparks[i];
      const a = Math.max(0, sp.life / sp.maxLife);
      fxCtx.globalAlpha = a;
      fxCtx.fillStyle = '#fef08a';
      fxCtx.beginPath();
      fxCtx.arc(sp.x, sp.y, sp.size * a, 0, Math.PI * 2);
      fxCtx.fill();
    }
    fxCtx.globalAlpha = 1;

    // Minimal translucent floating joystick feedback while actively dragging
    if (state.pointerActive && state.phase === 'PLAYING') {
      const dx = state.joyCurrX - state.joyOriginX;
      const dy = state.joyCurrY - state.joyOriginY;
      const dist = Math.hypot(dx, dy);
      const maxR = 46;
      const kx = dist > maxR ? state.joyOriginX + (dx / dist) * maxR : state.joyCurrX;
      const ky = dist > maxR ? state.joyOriginY + (dy / dist) * maxR : state.joyCurrY;

      fxCtx.strokeStyle = 'rgba(255, 250, 244, 0.42)';
      fxCtx.lineWidth = 2.2;
      fxCtx.beginPath();
      fxCtx.arc(state.joyOriginX, state.joyOriginY, maxR, 0, Math.PI * 2);
      fxCtx.stroke();

      fxCtx.fillStyle = 'rgba(253, 224, 71, 0.72)';
      fxCtx.beginPath();
      fxCtx.arc(kx, ky, 15, 0, Math.PI * 2);
      fxCtx.fill();
    }

    fxCtx.restore();
  }

  // ===== RENDER FRAME (2-PASS POST + GRACEFUL FALLBACK) =====
  function renderFrame() {
    syncInstancedMeshes();

    const r = gfx.renderer;
    const post = gfx.post;
    if (post && post.enabled) {
      try {
        r.setRenderTarget(post.sceneRT);
        r.render(gfx.scene, gfx.camera);

        r.setRenderTarget(post.bloomA);
        r.render(post.sceneBright, post.postCam);

        r.setRenderTarget(post.bloomB);
        r.render(post.sceneBlurV, post.postCam);

        r.setRenderTarget(null);
        r.render(post.sceneComp, post.postCam);
      } catch (_) {
        post.enabled = false;
        r.setRenderTarget(null);
        r.render(gfx.scene, gfx.camera);
      }
    } else {
      r.render(gfx.scene, gfx.camera);
    }

    renderFxOverlay();
  }

  // ===== HUD UPDATES (CACHED DOM WRITES) =====
  function updateHudUI() {
    if (!ui || !state.player) return;
    const p = state.player;
    const curPct = (p.cellCount / TOTAL_CELLS) * 100;
    const rank = RANKS[state.rankIdx];

    setDomText('turfVal', ui.turfVal, `${curPct.toFixed(1)}%`);
    setDomText('rankLabel', ui.rankLabel, `${rank.name} · OWNED`);
    setDomText('coinVal', ui.coinVal, `$${state.displayCash.toLocaleString()}`);

    if (p.shieldActive) {
      setDomClass('shieldCls', ui.shieldBadge, 'shield-badge ready');
      setDomText('shieldText', ui.shieldText, 'SHIELD');
    } else {
      const reg = Math.min(99, Math.round((p.shieldRegenCells / SHIELD_REGEN_CELLS) * 100));
      setDomClass('shieldCls', ui.shieldBadge, 'shield-badge recharging');
      setDomText('shieldText', ui.shieldText, `${reg}%`);
    }

    if (state.feverTimer > 0) {
      const pct = clamp((state.feverTimer / FEVER_DURATION) * 100, 0, 100);
      setDomToggle('feverAct', ui.feverStrip, 'active', true);
      setDomStyle('feverW', ui.feverFill, 'width', `${pct.toFixed(1)}%`);
      setDomText('feverLbl', ui.feverLbl, `FEVER ${state.feverTimer.toFixed(1)}s`);
      setDomToggle('coinMultH', ui.coinMult, 'hidden', false);
    } else {
      const pct = clamp(Math.round(state.feverCharge), 0, 100);
      setDomToggle('feverAct', ui.feverStrip, 'active', false);
      setDomStyle('feverW', ui.feverFill, 'width', `${pct}%`);
      setDomText('feverLbl', ui.feverLbl, `FEVER ${pct}%`);
      setDomToggle('coinMultH', ui.coinMult, 'hidden', true);
    }

    if (state.comboCount >= 2 && state.comboTimer > 0 && state.phase === 'PLAYING') {
      setDomToggle('comboH', ui.comboChip, 'hidden', false);
      setDomToggle('comboFr', ui.comboChip, 'frenzy', state.comboCount >= 5);
      setDomText('comboTxt', ui.comboText, state.comboCount >= 5 ? `×${state.comboCount} FRENZY` : `×${state.comboCount} COMBO`);
      setDomStyle('comboW', ui.comboFill, 'width', `${clamp((state.comboTimer / COMBO_DECAY) * 100, 0, 100).toFixed(1)}%`);
    } else {
      setDomToggle('comboH', ui.comboChip, 'hidden', true);
    }

    updateGoalUI();

    if (ui.lbModal.classList.contains('hidden')) return;
    const list = [];
    for (let i = 1; i < state.entities.length; i++) {
      const e = state.entities[i];
      if (e && (e.alive || e.isPlayer)) {
        list.push({ name: e.name, dot: e.palette.dot, pct: (e.cellCount / TOTAL_CELLS) * 100, isPlayer: e.isPlayer });
      }
    }
    list.sort((a, b) => b.pct - a.pct);
    const top4 = list.slice(0, 4);
    const crownSvg = '<svg class="rank-crown" viewBox="0 0 20 20" aria-hidden="true"><path d="M2.5 14.5 4 6.5l4.2 3.6L10 4.5l1.8 5.6L16 6.5l1.5 8H2.5z" fill="currentColor"/></svg>';
    let html = '';
    for (let i = 0; i < top4.length; i++) {
      const r = top4[i];
      html += `<div class="rank-row${r.isPlayer ? ' is-player' : ''}"><span class="rank-row-left">${i === 0 ? crownSvg : `<span class="rank-dot" style="background:${r.dot}"></span>`}<span class="rank-name">${i + 1}. ${escapeHtml(r.name)}</span></span><span class="rank-pct">${r.pct.toFixed(1)}%</span></div>`;
    }
    if (state.domCache.lbHtml !== html) {
      state.domCache.lbHtml = html;
      ui.liveLbRows.innerHTML = html;
    }
  }

  function updateDashButtonUI() {
    if (!ui || !state.player) return;
    const p = state.player;
    const baseCd = getBaseDashCooldown();

    if (p.dashTimer > 0) {
      setDomClass('dashCls', ui.dashBtn, 'dash-btn active');
      setDomText('dashLbl', ui.dashLbl, 'SURGE');
      setDomText('dashSub', ui.dashSub, `${p.dashTimer.toFixed(1)}s`);
      setDomStyle('dashOff', ui.dashRingArc, 'strokeDashoffset', `${(DASH_RING_CIRC * (1 - p.dashTimer / 1.1)).toFixed(1)}`);
    } else if (p.dashCooldownTimer > 0) {
      const ratio = clamp(1 - p.dashCooldownTimer / baseCd, 0, 1);
      setDomClass('dashCls', ui.dashBtn, 'dash-btn cooling');
      setDomText('dashLbl', ui.dashLbl, 'DASH');
      setDomText('dashSub', ui.dashSub, `${p.dashCooldownTimer.toFixed(1)}s`);
      setDomStyle('dashOff', ui.dashRingArc, 'strokeDashoffset', `${(DASH_RING_CIRC * (1 - ratio)).toFixed(1)}`);
    } else {
      setDomClass('dashCls', ui.dashBtn, 'dash-btn ready');
      setDomText('dashLbl', ui.dashLbl, 'DASH');
      setDomText('dashSub', ui.dashSub, 'READY');
      setDomStyle('dashOff', ui.dashRingArc, 'strokeDashoffset', '0');
    }
  }

  function updateSoundUI() {
    if (!ui) return;
    ui.soundOnSvg.classList.toggle('hidden', !cloudState.soundOn);
    ui.soundOffSvg.classList.toggle('hidden', cloudState.soundOn);
  }

  // ===== START / RESTART RUN =====
  function startNewRun(immediatePlay) {
    owner.fill(0);
    trail.fill(0);
    popStart.fill(0);
    cellCounts.fill(0);

    clearGroup(gfx.kartsGroup);
    clearGroup(gfx.vaultsGroup);
    clearGroup(gfx.fx3dGroup);

    state.phase = 'PLAYING';
    state.started = Boolean(immediatePlay);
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
    state.shrapnel3d = [];
    state.shocks3d = [];
    state.popups = [];

    state.cash = 0;
    state.displayCash = 0;
    state.runGold = 0;
    state.coinScale = 1.0;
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
    state.hunterWave = 0;
    state.domCache = Object.create(null);
    markTurfDirty(0);
    state.goalIdx = 0;
    state.goalLoop = 0;
    state.goalProgress = 0;
    state.goalTimer = GOAL_TIMEOUT;
    state.goalIdleTimer = 0;
    state.goalFlashTimer = 0;
    state.bountyTargetId = 0;
    state.killedByName = null;
    state.nearMissText = '';
    state.vaultSpawnTimer = 0;
    state.coinClusterTimer = 0;
    state.pointerActive = false;
    state.pointerId = null;

    if (ui) {
      ui.resultOverlay.classList.add('hidden');
      ui.shareOverlay.classList.add('hidden');
      ui.lbModal.classList.add('hidden');
      ui.toastSlot.innerHTML = '';
      ui.shareStatus.textContent = '';
      ui.coinFloat.style.transform = '';
      ui.comboChip.classList.add('hidden');
      if (state.started) {
        ui.startOverlay.classList.add('hidden');
      } else {
        ui.startOverlay.classList.remove('hidden', 'dismissed');
      }
    }

    // Spawn Player in scenic upper-north zone so Monaco neon rails, palm Riviera terraces & coral-indigo sunset glow across the vista!
    const cx = Math.floor(GRID * 0.5);
    const cy = Math.floor(GRID * 0.25);
    const startR = 3.6 + (cloudState.startSizeLv - 1) * 0.45;
    const player = createEntity(1, true, PLAYER_PALETTE, cx, cy, startR, -0.45);
    state.entities.push(player);
    state.player = player;

    state.camX = player.x;
    state.camZ = player.z;
    state.baseCamZoom = 1.0;
    state.camZoom = 1.0;
    state.camZoomPunch = 0;
    state.camZoomVel = 0;

    // Spawn 7 Jewel-Toned AI Rivals (prioritize Revenge Nemesis nearby)
    const botTotal = clamp(Math.round(Number(getCfg().botCount) || DEFAULT_CONFIG.botCount), 4, 10);
    const chosen = [];
    if (state.revengeTarget) {
      const rev = BOT_SPECS.find(s => s.name === state.revengeTarget);
      if (rev) chosen.push(rev);
    }
    for (let i = 0; i < BOT_SPECS.length && chosen.length < botTotal; i++) {
      if (!chosen.includes(BOT_SPECS[i])) chosen.push(BOT_SPECS[i]);
    }
    for (let i = 0; i < botTotal; i++) {
      const spec = chosen[i % chosen.length];
      let spot;
      let initAng = Math.random() * Math.PI * 2;
      if (i === 0) {
        spot = { gx: clampGrid(cx + 9), gy: clampGrid(cy - 6) };
        initAng = 2.8;
      } else if (i === 1) {
        spot = { gx: clampGrid(cx - 9), gy: clampGrid(cy - 5) };
        initAng = 0.4;
      } else {
        spot = findOpenSpawnSpot(13);
      }
      const bot = createEntity(i + 2, false, spec, spot.gx, spot.gy, 2.8, initAng);
      state.entities.push(bot);
    }

    recountAllTurf();
    state.peakPct = (player.cellCount / TOTAL_CELLS) * 100;
    spawnStarterChoreography();
    buildActiveGoal();
    selectBountyTarget();

    if (state.revengeTarget) {
      pushToast(`REVENGE HUNT · SLICE ${state.revengeTarget.toUpperCase()} FOR 2×`, 'slice');
    }

    updateHudUI();
    updateDashButtonUI();
    updateSoundUI();
  }

  // ===== END RUN, CLOUD SAVE, LEADERBOARD & EMPIRE SHARE CARD =====
  async function showResultScreen() {
    state.phase = 'RESULT';

    for (let i = 0; i < state.flyingCoins.length; i++) {
      if (state.flyingCoins[i].val > 0) awardGold(state.flyingCoins[i].val, true);
    }
    state.flyingCoins.length = 0;
    state.displayCash = state.cash;

    const peak = state.peakPct;
    const kills = state.kills;
    const score = Math.round(peak * 100) + kills * 250;
    state.lastRunScore = score;

    if (score > cloudState.bestScore) cloudState.bestScore = score;
    if (peak > cloudState.bestPct) cloudState.bestPct = peak;
    saveCloudState();

    try {
      if (score > 0) await window.lib?.addPlayerScoreToLeaderboard?.(score);
    } catch (_) {}
    await refreshGlobalLeaderboard();

    const rank = RANKS[state.rankIdx];
    ui.resRankText.textContent = rank.name;
    ui.resTitle.textContent = peak >= 20 ? 'Riviera conquered' : 'Heist complete';
    ui.resCause.textContent = state.deathCause || 'Monaco showdown complete';

    if (state.nearMissText) {
      ui.nearMissStrip.textContent = state.nearMissText;
      ui.nearMissStrip.classList.remove('hidden');
    } else {
      ui.nearMissStrip.classList.add('hidden');
    }

    if (state.killedByName) {
      ui.revengeText.textContent = `Beat ${state.killedByName} for 2× coins`;
      ui.revengeBanner.classList.remove('hidden');
      ui.playAgainBtn.classList.add('revenge');
      ui.playAgainLbl.textContent = 'Play again';
    } else {
      ui.revengeBanner.classList.add('hidden');
      ui.playAgainBtn.classList.remove('revenge');
      ui.playAgainLbl.textContent = 'PLAY AGAIN';
    }

    ui.resPeakPct.textContent = `${peak.toFixed(1)}%`;
    ui.resKills.textContent = String(kills);
    ui.resGold.textContent = `+$${state.runGold.toLocaleString()}`;
    ui.resScore.textContent = score.toLocaleString();
    ui.resBestScore.textContent = cloudState.bestScore.toLocaleString();
    ui.resBankGold.textContent = `$${cloudState.bankGold.toLocaleString()}`;

    renderUpgradeCards();
    ui.resultOverlay.classList.remove('hidden');
  }

  async function loadCloudAndLeaderboard() {
    try {
      const res = await window.lib?.getUserGameState?.();
      const d = res?.state && typeof res.state === 'object' ? res.state : (res && typeof res === 'object' ? res : null);
      if (d) {
        if (typeof d.bankGold === 'number') cloudState.bankGold = Math.max(0, Math.floor(d.bankGold));
        if (typeof d.bestScore === 'number') cloudState.bestScore = Math.max(0, Math.floor(d.bestScore));
        if (typeof d.bestPct === 'number') cloudState.bestPct = Math.max(0, d.bestPct);
        if (typeof d.totalKills === 'number') cloudState.totalKills = Math.max(0, Math.floor(d.totalKills));
        if (typeof d.startSizeLv === 'number') cloudState.startSizeLv = clamp(Math.floor(d.startSizeLv), 1, 5);
        if (typeof d.dashCdLv === 'number') cloudState.dashCdLv = clamp(Math.floor(d.dashCdLv), 1, 5);
        if (typeof d.magnetLv === 'number') cloudState.magnetLv = clamp(Math.floor(d.magnetLv), 1, 5);
        if (typeof d.soundOn === 'boolean') cloudState.soundOn = d.soundOn;
      }
    } catch (_) {}
    await refreshGlobalLeaderboard();
    updateSoundUI();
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
    renderLbModal();
  }

  function renderLbModal() {
    if (!ui || !ui.modalLbList) return;
    ui.modalLbList.innerHTML = '';
    const entries = state.globalLeaderboard;
    if (!entries || entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'glb-empty';
      empty.textContent = `PERSONAL BEST: ${cloudState.bestScore.toLocaleString()} PTS (${cloudState.bestPct.toFixed(1)}% TURF)`;
      ui.modalLbList.appendChild(empty);
      return;
    }
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const name = e.username || e.playerName || e.name || `Racer #${i + 1}`;
      const score = Math.round(Number(e.score || 0));
      const row = document.createElement('div');
      row.className = 'glb-row' + (e.isCurrentPlayer ? ' me' : '');
      row.innerHTML = `<span>#${i + 1} ${escapeHtml(String(name).slice(0, 16))}</span><span>${score.toLocaleString()} PTS</span>`;
      ui.modalLbList.appendChild(row);
    }
  }

  function renderUpgradeCards() {
    if (!ui || !ui.upgradeGrid) return;
    ui.upgradeGrid.innerHTML = '';
    ui.resBankGold.textContent = `$${cloudState.bankGold.toLocaleString()}`;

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
        ${def.svg}
        <span class="upg-name">${def.name}</span>
        <span class="upg-lv">LV ${lv}/${def.maxLv}</span>
        <span class="upg-desc">${def.desc(lv)}</span>
        <span class="upg-cost">${maxed ? 'MAXED' : '$' + cost.toLocaleString()}</span>
      `;
      if (canBuy) {
        btn.addEventListener('click', () => {
          if (cloudState.bankGold < cost || cloudState[def.key] >= def.maxLv) return;
          cloudState.bankGold -= cost;
          cloudState[def.key]++;
          SFX.unlock();
          SFX.buy();
          hapticLight();
          saveCloudState();
          renderUpgradeCards();
        });
      }
      ui.upgradeGrid.appendChild(btn);
    }
  }

  function generateShareCardDataUrl() {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1080;
    const g = c.getContext('2d');

    // Sunset Monaco Riviera poster backdrop
    const bg = g.createLinearGradient(0, 0, 0, 1080);
    bg.addColorStop(0, '#3c1e70');
    bg.addColorStop(0.48, '#a54a78');
    bg.addColorStop(1, '#ff9a76');
    g.fillStyle = bg;
    g.fillRect(0, 0, 720, 1080);

    g.strokeStyle = 'rgba(255, 250, 244, 0.85)';
    g.lineWidth = 6;
    drawRoundedRect(g, 24, 24, 672, 1032, 28);
    g.stroke();

    g.textAlign = 'center';
    g.fillStyle = '#fffdf8';
    g.font = 'italic 900 58px "SF Pro Display", system-ui, sans-serif';
    g.fillText('TURF HEIST.io', 360, 106);

    const rank = RANKS[state.rankIdx];
    g.fillStyle = '#fde047';
    drawRoundedRect(g, 220, 128, 280, 40, 20);
    g.fill();
    g.fillStyle = '#231942';
    g.font = '900 20px "SF Pro Display", system-ui, sans-serif';
    g.fillText(`${rank.name} · MONACO RIVIERA`, 360, 155);

    // Empire map snapshot
    const mapX = 130;
    const mapY = 198;
    const mapS = 460;
    g.fillStyle = 'rgba(255, 250, 244, 0.94)';
    drawRoundedRect(g, mapX - 10, mapY - 10, mapS + 20, mapS + 20, 22);
    g.fill();

    g.save();
    drawRoundedRect(g, mapX, mapY, mapS, mapS, 14);
    g.clip();
    g.fillStyle = '#3b2e5a';
    g.fillRect(mapX, mapY, mapS, mapS);
    const snap = empireSnapshot || owner;
    const step = mapS / GRID;
    for (let gy = 0; gy < GRID; gy++) {
      const row = gy * GRID;
      for (let gx = 0; gx < GRID; gx++) {
        const o = snap[row + gx];
        if (o === 0) continue;
        const ent = state.entities[o];
        g.fillStyle = o === 1 ? '#f5b82e' : (ent ? ent.palette.tile : '#94a3b8');
        g.fillRect(mapX + gx * step, mapY + gy * step, step + 0.6, step + 0.6);
      }
    }
    g.restore();

    const stats = [
      { lbl: 'PEAK TURF', val: `${state.peakPct.toFixed(1)}%` },
      { lbl: 'RIVALS SLICED', val: String(state.kills) },
      { lbl: 'CASH HEISTED', val: `$${state.runGold.toLocaleString()}` },
      { lbl: 'SCORE', val: state.lastRunScore.toLocaleString() },
    ];
    for (let i = 0; i < 4; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 66 + col * 304;
      const by = 696 + row * 124;
      g.fillStyle = 'rgba(255, 250, 244, 0.92)';
      drawRoundedRect(g, bx, by, 284, 104, 18);
      g.fill();
      g.fillStyle = '#6f5c8f';
      g.font = '800 15px "SF Pro Display", system-ui, sans-serif';
      g.fillText(stats[i].lbl, bx + 142, by + 34);
      g.fillStyle = '#231942';
      g.font = 'italic 900 38px "SF Pro Display", system-ui, sans-serif';
      g.fillText(stats[i].val, bx + 142, by + 80);
    }

    g.fillStyle = '#fffdf8';
    g.font = 'italic 900 22px "SF Pro Display", system-ui, sans-serif';
    g.fillText('CAN YOU CLAIM THE MONACO CROWN?', 360, 1004);
    return c.toDataURL('image/png');
  }

  // ===== INPUT HANDLING (1-THUMB DRAG + WASD/ARROWS + SPACE) =====
  function handleKeyboardSteering() {
    if (state.pointerActive || state.phase !== 'PLAYING' || !state.player) return;
    let kx = 0;
    let kz = 0;
    if (state.keys['ArrowLeft'] || state.keys['KeyA']) kx -= 1;
    if (state.keys['ArrowRight'] || state.keys['KeyD']) kx += 1;
    if (state.keys['ArrowUp'] || state.keys['KeyW']) kz -= 1;
    if (state.keys['ArrowDown'] || state.keys['KeyS']) kz += 1;
    if (kx !== 0 || kz !== 0) {
      dismissStartOverlay();
      state.player.targetAngle = Math.atan2(kz, kx);
    }
  }

  function bindInputEvents() {
    const unlockFromGesture = e => {
      if (e && e.target && ui.soundBtn && (e.target === ui.soundBtn || ui.soundBtn.contains(e.target))) return;
      SFX.unlock();
    };
    window.addEventListener('pointerdown', unlockFromGesture, { passive: true });
    window.addEventListener('keydown', unlockFromGesture, { passive: true });
    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', () => SFX.syncVisibility());

    ui.canvas.addEventListener('pointerdown', e => {
      if (state.phase !== 'PLAYING') return;
      SFX.unlock();
      dismissStartOverlay();
      state.pointerActive = true;
      state.pointerId = e.pointerId;
      state.joyOriginX = e.clientX;
      state.joyOriginY = e.clientY;
      state.joyCurrX = e.clientX;
      state.joyCurrY = e.clientY;
      try { ui.canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    ui.canvas.addEventListener('pointermove', e => {
      if (!state.pointerActive || e.pointerId !== state.pointerId || state.phase !== 'PLAYING') return;
      state.joyCurrX = e.clientX;
      state.joyCurrY = e.clientY;
      const dx = e.clientX - state.joyOriginX;
      const dy = e.clientY - state.joyOriginY;
      const dist = Math.hypot(dx, dy);
      if (dist > 8 && state.player) {
        state.player.targetAngle = Math.atan2(dy, dx);
        if (dist > 58) {
          const pull = dist - 58;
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

    ui.dashBtn.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
      activateDashShield();
    });

    window.addEventListener('keydown', e => {
      state.keys[e.code] = true;
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (state.phase === 'PLAYING') {
          e.preventDefault();
          activateDashShield();
        } else if (state.phase === 'RESULT') {
          e.preventDefault();
          startNewRun(true);
        }
      }
    });
    window.addEventListener('keyup', e => {
      state.keys[e.code] = false;
    });

    ui.soundBtn.addEventListener('click', e => {
      e.stopPropagation();
      cloudState.soundOn = !cloudState.soundOn;
      updateSoundUI();
      SFX.setSoundEnabled(cloudState.soundOn);
      saveCloudState();
      if (cloudState.soundOn) SFX.click();
    });

    ui.trophyBtn.addEventListener('click', e => {
      e.stopPropagation();
      SFX.unlock();
      SFX.click();
      renderLbModal();
      ui.lbModal.classList.remove('hidden');
      updateHudUI();
      refreshGlobalLeaderboard();
    });
    ui.closeLbBtn.addEventListener('click', () => {
      SFX.click();
      ui.lbModal.classList.add('hidden');
    });
    ui.lbModal.addEventListener('click', e => {
      if (e.target === ui.lbModal) ui.lbModal.classList.add('hidden');
    });

    ui.playAgainBtn.addEventListener('click', () => {
      SFX.unlock();
      SFX.click();
      hapticLight();
      startNewRun(true);
    });

    ui.shareBtn.addEventListener('click', async () => {
      SFX.unlock();
      SFX.click();
      const dataUrl = generateShareCardDataUrl();
      const rank = RANKS[state.rankIdx];
      try {
        if (typeof lib !== 'undefined' && typeof lib.share === 'function') {
          await lib.share?.({
            image: dataUrl,
            title: `TURF HEIST.io · ${state.peakPct.toFixed(1)}% EMPIRE`.slice(0, 48),
            description: `${rank.name} · ${state.kills} Slices · $${state.runGold.toLocaleString()} Heisted!`,
            text: `I claimed ${state.peakPct.toFixed(1)}% of Monaco Riviera as ${rank.name} with ${state.kills} slices in TURF HEIST.io!`,
          });
          ui.shareStatus.textContent = 'EMPIRE CARD SHARED';
          hapticMedium();
          return;
        }
      } catch (_) {
        ui.shareStatus.textContent = 'SHARE CANCELLED';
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

  // ===== MAIN SIMULATION LOOP =====
  let lastTs = 0;

  function stepSimulation(rawDt) {
    const dt = clamp(rawDt, 0.001, 0.05);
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
      if (state.started) state.runTime += simDt;
      handleKeyboardSteering();

      const p = state.player;
      if (p && p.alive) {
        const pPct = (p.cellCount / TOTAL_CELLS) * 100;
        let isRank1 = p.cellCount > 0;
        if (isRank1) {
          for (let i = 2; i < state.entities.length; i++) {
            const e = state.entities[i];
            if (e && e.alive && e.cellCount > p.cellCount) { isRank1 = false; break; }
          }
        }
        state.bountyHeat = pPct >= 12.0 || (state.runTime >= 15.0 && isRank1);
        const waveThresholds = [12, 22, 35, 50, 68, 85];
        let targetWave = 0;
        for (let w = 0; w < waveThresholds.length; w++) {
          if (pPct >= waveThresholds[w]) targetWave = w + 1;
        }
        if (targetWave > state.hunterWave) {
          state.hunterWave = targetWave;
          state.bountyAlertShown = true;
          const waveBonus = Math.round(150 + pPct * 28 + state.hunterWave * 90);
          pushToast(`HUNTER WAVE ${state.hunterWave} · CROWN BOUNTY +$${waveBonus}`, 'slice');
          if (state.vaults.length < 7) spawnRandomVault('crown');
          hapticMedium();
        }
      } else {
        state.bountyHeat = false;
      }

      updateEntityMovement(state.player, simDt);

      for (let i = 2; i < state.entities.length; i++) {
        const bot = state.entities[i];
        if (!bot) continue;
        updateBotAI(bot, simDt);
        updateEntityMovement(bot, simDt);
      }

      resolveHeadOnCollisions();
    } else if (state.phase === 'DYING') {
      state.deathDelayTimer -= dt;
      if (state.deathDelayTimer <= 0) showResultScreen();
    }

    updateCoinsAndFX(simDt);

    state.hudAccum += dt;
    if (state.hudAccum >= 0.08) {
      state.hudAccum = 0;
      updateHudUI();
      updateDashButtonUI();
    }
  }

  // Lightweight Adaptive FPS Watchdog (disables post-FX gracefully if rolling avg >24ms for 25 frames)
  let fpsWarmup = 0;
  let fpsAvgMs = 16.6;
  let fpsSlowStreak = 0;

  function frame(ts) {
    const dtMs = lastTs ? (ts - lastTs) : 16.6;
    const rawDt = dtMs / 1000;
    lastTs = ts;
    if (gfx.post && gfx.post.enabled && !document.hidden && dtMs > 4 && dtMs < 120) {
      if (fpsWarmup < 10) {
        fpsWarmup++;
      } else {
        fpsAvgMs = fpsAvgMs * 0.88 + dtMs * 0.12;
        if (fpsAvgMs > 24.0) {
          if (++fpsSlowStreak >= 25) gfx.post.enabled = false;
        } else {
          fpsSlowStreak = 0;
        }
      }
    }
    stepSimulation(rawDt);
    renderFrame();
    requestAnimationFrame(frame);
  }

  // ===== DOM BINDING & ASTROCADE ENTRYPOINT =====
  function bindDOM() {
    ui = {
      canvas: document.getElementById('gameCanvas'),
      fxCanvas: document.getElementById('fxCanvas'),
      turfTelemetry: document.getElementById('turfTelemetry'),
      turfVal: document.getElementById('turfVal'),
      shieldBadge: document.getElementById('shieldBadge'),
      shieldText: document.getElementById('shieldText'),
      rankLabel: document.getElementById('rankLabel'),
      feverStrip: document.getElementById('feverStrip'),
      feverFill: document.getElementById('feverFill'),
      feverLbl: document.getElementById('feverLbl'),
      coinFloat: document.getElementById('coinFloat'),
      coinVal: document.getElementById('coinVal'),
      coinMult: document.getElementById('coinMult'),
      goalChip: document.getElementById('goalChip'),
      goalText: document.getElementById('goalText'),
      goalBarFill: document.getElementById('goalBarFill'),
      comboChip: document.getElementById('comboChip'),
      comboText: document.getElementById('comboText'),
      comboFill: document.getElementById('comboFill'),
      trophyBtn: document.getElementById('trophyBtn'),
      soundBtn: document.getElementById('soundBtn'),
      soundOnSvg: document.getElementById('soundOnSvg'),
      soundOffSvg: document.getElementById('soundOffSvg'),
      liveLbRows: document.getElementById('liveLbRows'),
      toastSlot: document.getElementById('toastSlot'),
      dashBtn: document.getElementById('dashBtn'),
      dashRingArc: document.getElementById('dashRingArc'),
      dashLbl: document.getElementById('dashLbl'),
      dashSub: document.getElementById('dashSub'),
      startOverlay: document.getElementById('startOverlay'),
      lbModal: document.getElementById('lbModal'),
      modalLbList: document.getElementById('modalLbList'),
      closeLbBtn: document.getElementById('closeLbBtn'),
      resultOverlay: document.getElementById('resultOverlay'),
      resRankText: document.getElementById('resRankText'),
      resTitle: document.getElementById('resTitle'),
      resCause: document.getElementById('resCause'),
      nearMissStrip: document.getElementById('nearMissStrip'),
      revengeBanner: document.getElementById('revengeBanner'),
      revengeText: document.getElementById('revengeText'),
      resPeakPct: document.getElementById('resPeakPct'),
      resKills: document.getElementById('resKills'),
      resGold: document.getElementById('resGold'),
      resScore: document.getElementById('resScore'),
      resBestScore: document.getElementById('resBestScore'),
      resBankGold: document.getElementById('resBankGold'),
      upgradeGrid: document.getElementById('upgradeGrid'),
      playAgainBtn: document.getElementById('playAgainBtn'),
      playAgainLbl: document.getElementById('playAgainLbl'),
      shareBtn: document.getElementById('shareBtn'),
      shareStatus: document.getElementById('shareStatus'),
      shareOverlay: document.getElementById('shareOverlay'),
      sharePreviewImg: document.getElementById('sharePreviewImg'),
      closeShareBtn: document.getElementById('closeShareBtn'),
      closeShareDoneBtn: document.getElementById('closeShareDoneBtn'),
    };
    fxCtx = ui.fxCanvas.getContext('2d');
  }

  /* Arcade UI v1 */
// Run once before the game's original event binding, without an extra render loop.
function mountArcadeUI(mode) {
  const root = document.getElementById('app');
  const byId = id => document.getElementById(id);
  const ready = root.querySelector('.arc-ready');
  if (!ready || ready.dataset.mounted) return;
  ready.dataset.mounted = 'true';
  const hud = byId('hudLayer') || byId('hud');
  const head = root.querySelector('.arc-head');
  if (head) hud.prepend(head);
  for (const slot of root.querySelectorAll('[data-arc-id]')) {
    const el = byId(slot.dataset.arcId);
    if (!el) throw new Error('Missing HUD element ' + slot.dataset.arcId);
    slot.replaceWith(el);
  }
  // Fit long city names and balances on content changes only, without measuring layout.
  function compact(node,normal,limit,min) {
    if (!node) return;
    function fitText() {
      const n = Math.max(limit, node.textContent.trim().length);
      const next = Math.max(min, Math.round(normal*limit/n))+'px';
      if (node.style.fontSize !== next) node.style.fontSize = next;
    }
    new MutationObserver(fitText).observe(node, {subtree:true, childList:true, characterData:true});
    fitText();
  }
  compact(root.querySelector('.arc-bank'),29,6,16);
  compact(root.querySelector('.arc-name'),31,16,17);
  compact(root.querySelector('.arc-labels > span:first-child'),23,24,18);
  const live = byId('liveLbRows');
  if (live && byId('modalLbList')) {
    live.classList.add('arc-standing');
    byId('modalLbList').before(live);
  }
  if (byId('startCtaBtn')) byId('startCtaBtn').textContent = 'Drag to move • Auto-fire';
  if (byId('playBtn')) byId('playBtn').textContent = 'Play heist';
  if (byId('startBtn')) byId('startBtn').textContent = 'Start shift';
  const overlay = byId(ready.dataset.overlay);
  // Native start/retry transitions control the title. Sandbox games start with a world gesture.
  if (overlay) {
    overlay.classList.add('arc-origin');
    overlay.append(ready);
  } else {
    const controls = new AbortController();
    const options = {capture:true, signal:controls.signal};
    function begin(e) {
      if (e.type === 'keydown' && !['Space','KeyR','KeyF','Enter','ArrowUp'].includes(e.code)) return;
      if (e.target?.closest?.('.arc-menu')) return;
      ready.hidden = true;
      controls.abort();
    }
    root.addEventListener('pointerdown', begin, options);
    window.addEventListener('keydown', begin, options);
  }
  if (mode === 'edit') ready.hidden = true;
  function fitArcade() {
    root.style.setProperty('--arc-fit', (root.clientWidth || 720) / 720);
  }
  fitArcade();
  window.addEventListener('resize', fitArcade);
}
/* End Arcade UI */

  async function run(mode) {
    mountArcadeUI(mode);
    currentMode = mode === 'edit' ? 'edit' : 'play';
    window.mode = currentMode;
    const cfg = getCfg();

    if (typeof window.lib?.showGameParameters === 'function') {
      window.lib.showGameParameters({
        name: 'TURF HEIST.io',
        params: {
          'Rival Karts': {
            key: 'botCount',
            type: 'slider',
            min: 4,
            max: 10,
            step: 1,
            onChange: val => {
              cfg.botCount = clamp(Number(val) || 7, 4, 10);
              if (booted) startNewRun(false);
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
        editBanner.textContent = 'EDIT MODE · TUNE KARTS, SPEED, VAULTS & DASH CD';
        document.body.appendChild(editBanner);
      }
    } else if (editBanner) {
      editBanner.remove();
    }

    if (!booted) {
      booted = true;
      bindDOM();
      initThreeScene();
      preloadAudioAssets();
      bindInputEvents();
      startNewRun(false);
      syncInstancedMeshes();
      try {
        gfx.renderer.compile(gfx.scene, gfx.camera);
        if (gfx.post) {
          gfx.renderer.compile(gfx.post.sceneBright, gfx.post.postCam);
          gfx.renderer.compile(gfx.post.sceneBlurV, gfx.post.postCam);
          gfx.renderer.compile(gfx.post.sceneComp, gfx.post.postCam);
        }
      } catch (_) {}
      requestAnimationFrame(frame);

      await loadCloudAndLeaderboard();
      if (cloudState.startSizeLv > 1 && state.runTime < 0.8 && state.player) {
        const cx = Math.floor(GRID * 0.5);
        const cy = Math.floor(GRID * 0.25);
        const startR = 3.6 + (cloudState.startSizeLv - 1) * 0.45;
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

  // Lightweight inspection & verification helpers for automated Chrome WebGL visual checks
  window.__th3d = {
    getState() {
      const p = state.player;
      return {
        phase: state.phase,
        started: state.started,
        turfPct: p ? Number(((p.cellCount / TOTAL_CELLS) * 100).toFixed(2)) : 0,
        peakPct: Number(state.peakPct.toFixed(2)),
        cash: state.cash,
        kills: state.kills,
        combo: state.comboCount,
        feverCharge: state.feverCharge,
        feverTimer: Number(state.feverTimer.toFixed(2)),
        shieldActive: !!(p && p.shieldActive),
        postEnabled: !!(gfx.post && gfx.post.enabled),
        hasEnvMap: !!(gfx.scene && gfx.scene.environment),
        tileCount: gfx.tileCount,
        trailCount: gfx.trailCount,
        vaultCount: state.vaults.length,
        rank: RANKS[state.rankIdx].name,
      };
    },
    startPlay() {
      dismissStartOverlay();
      if (state.phase === 'RESULT') startNewRun(true);
      updateHudUI();
    },
    demoCapture() {
      dismissStartOverlay();
      const p = state.player;
      if (!p || !p.alive) startNewRun(true);
      const pl = state.player;
      // Paint a rich connected loop outside player turf and close it for live 3D wave-pop!
      const gx0 = clampGrid(pl.gx);
      const gy0 = clampGrid(pl.gy);
      const loopCells = [];
      for (let x = gx0 + 1; x <= clampGrid(gx0 + 7); x++) loopCells.push(gridIdx(x, gy0));
      for (let y = gy0; y >= clampGrid(gy0 - 6); y--) loopCells.push(gridIdx(clampGrid(gx0 + 7), y));
      for (let x = clampGrid(gx0 + 7); x >= gx0; x--) loopCells.push(gridIdx(x, clampGrid(gy0 - 6)));
      for (let y = clampGrid(gy0 - 6); y <= gy0; y++) loopCells.push(gridIdx(gx0, y));
      pl.trailCells = loopCells;
      completeLoopCapture(pl, gx0, gy0);

      // Leave an active glowing neon trail right outside turf while keeping newly wave-popped golden turf centered!
      for (let s = 1; s <= 4; s++) {
        const tx = clampGrid(pl.gx + s);
        const ty = clampGrid(pl.gy + 2);
        const idx = gridIdx(tx, ty);
        if (owner[idx] !== 1) {
          trail[idx] = 1;
          pl.trailCells.push(idx);
        }
      }
      pl.x = cellToWorldX(clampGrid(pl.gx + 4));
      pl.z = cellToWorldZ(clampGrid(pl.gy + 2));
      pl.gx = worldToGridX(pl.x);
      pl.gy = worldToGridY(pl.z);
      pl.angle = 0.15;
      pl.targetAngle = 0.15;
      updateHudUI();
      updateDashButtonUI();
    },
    triggerFever() {
      dismissStartOverlay();
      if (!state.player || !state.player.alive) startNewRun(true);
      state.comboCount = Math.max(state.comboCount, 3);
      state.comboTimer = COMBO_DECAY;
      triggerHeistFever();
      updateHudUI();
      updateDashButtonUI();
    },
    triggerGameOver() {
      dismissStartOverlay();
      if (!state.player) startNewRun(true);
      state.peakPct = Math.max(state.peakPct, 14.2);
      state.rankIdx = getRankIdxForPct(state.peakPct);
      state.kills = Math.max(state.kills, 3);
      if (state.cash < 1850) awardGold(1850 - state.cash, true);
      state.killedByName = 'Viper';
      state.revengeTarget = 'Viper';
      state.deathCause = 'Trail sliced by Viper';
      state.nearMissText = '#2 — ONLY 1.4% FROM #1!';
      empireSnapshot = new Uint8Array(owner);
      showResultScreen();
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => { if (!booted && !window.lib) run('play'); }, 50);
    });
  } else {
    setTimeout(() => { if (!booted && !window.lib) run('play'); }, 50);
  }
})();
