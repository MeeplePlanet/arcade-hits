(() => {
  'use strict';

  // ===== CONSTANTS & CONFIG =====
  const VIEW_W = 720;
  const VIEW_H = 1280;
  const WORLD_W = 1600;
  const WORLD_H = 1920;
  const ARENA_PAD = 96;
  const DT_MAX = 0.05;

  const CONVEYOR = { x: 720, y: 160, w: 160, h: 1600, speed: 66 };

  const RARITIES = {
    COMMON:    { key: 'COMMON',    label: 'COMMON',    color: '#cbd5e1', glow: '#94a3b8', dark: '#334155', tier: 1 },
    RARE:      { key: 'RARE',      label: 'RARE',      color: '#38bdf8', glow: '#0ea5e9', dark: '#0c4a6e', tier: 2 },
    EPIC:      { key: 'EPIC',      label: 'EPIC',      color: '#c084fc', glow: '#a855f7', dark: '#3b0764', tier: 3 },
    LEGENDARY: { key: 'LEGENDARY', label: 'LEGENDARY', color: '#fbbf24', glow: '#f59e0b', dark: '#78350f', tier: 4 },
    MYTHIC:    { key: 'MYTHIC',    label: 'MYTHIC',    color: '#f472b6', glow: '#ec4899', dark: '#831843', tier: 5 },
    SECRET:    { key: 'SECRET',    label: 'SECRET',    color: '#e879f9', glow: '#8b5cf6', dark: '#2e1065', tier: 6 },
  };

  const PET_CATALOG = {
    egg_dragon: {
      id: 'egg_dragon',
      name: 'Golden Dragon Egg',
      shortName: 'DRAGON EGG',
      rarity: 'LEGENDARY',
      baseRate: 250,
      cost: 3200,
    },
    duck: {
      id: 'duck',
      name: 'Duck Bot',
      shortName: 'DUCK BOT',
      rarity: 'COMMON',
      baseRate: 15,
      cost: 100,
    },
    frog: {
      id: 'frog',
      name: 'Cyber Frog',
      shortName: 'CYBER FROG',
      rarity: 'RARE',
      baseRate: 45,
      cost: 450,
    },
    shark: {
      id: 'shark',
      name: 'Laser Shark',
      shortName: 'LASER SHARK',
      rarity: 'EPIC',
      baseRate: 140,
      cost: 1800,
    },
    dragon: {
      id: 'dragon',
      name: 'Gold Dragon',
      shortName: 'GOLD DRAGON',
      rarity: 'LEGENDARY',
      baseRate: 420,
      cost: 6500,
    },
    capybara: {
      id: 'capybara',
      name: 'Rainbow Capybara',
      shortName: 'RAINBOW CAPY',
      rarity: 'MYTHIC',
      baseRate: 1400,
      cost: 24000,
    },
    galaxy_cat: {
      id: 'galaxy_cat',
      name: 'Galaxy Cat',
      shortName: 'GALAXY CAT',
      rarity: 'SECRET',
      baseRate: 5000,
      cost: 95000,
    },
  };

  const CONVEYOR_POOL = ['duck', 'frog', 'shark', 'dragon', 'capybara', 'galaxy_cat'];

  const MUTATIONS = {
    none:    { id: 'none',    label: '',           mult: 1, color: '#ffffff' },
    gold:    { id: 'gold',    label: 'GOLD x2',    mult: 2, color: '#fde047' },
    rainbow: { id: 'rainbow', label: 'RAINBOW x5', mult: 5, color: '#f472b6' },
  };

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

  const FALLBACK_LB = [
    { name: 'MEGA CAT', score: 18400 },
    { name: 'DRIP SHARK', score: 9200 },
    { name: 'CHEF FROG', score: 4100 },
    { name: 'BONK BOT', score: 1650 },
    { name: 'LUCKY NOOB', score: 420 },
  ];

  // ===== UTILITIES =====
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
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
    const abs = Math.abs(n);
    const sign = n < 0 ? '-' : '';
    if (abs >= 1e9) return sign + '$' + (abs / 1e9).toFixed(abs >= 1e10 ? 1 : 2).replace(/\.00$/, '') + 'B';
    if (abs >= 1e6) return sign + '$' + (abs / 1e6).toFixed(abs >= 1e7 ? 1 : 2).replace(/\.00$/, '') + 'M';
    if (abs >= 1e4) return sign + '$' + (abs / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    if (abs >= 1e3) return sign + '$' + Math.round(abs).toLocaleString('en-US');
    return sign + '$' + Math.floor(abs);
  }

  function getCfg() {
    if (!window.gameConfig || typeof window.gameConfig !== 'object') {
      window.gameConfig = {};
    }
    const c = window.gameConfig;
    if (typeof c.slapPower !== 'number') c.slapPower = 1;
    if (typeof c.incomeMultiplier !== 'number') c.incomeMultiplier = 1;
    if (typeof c.doorOpenSeconds !== 'number') c.doorOpenSeconds = 14;
    if (typeof c.rivalAggression !== 'string') c.rivalAggression = 'normal';
    return c;
  }

  function petRate(pet, rebirthMult) {
    if (!pet) return 0;
    const def = PET_CATALOG[pet.typeId] || PET_CATALOG.duck;
    const mut = MUTATIONS[pet.mutation] || MUTATIONS.none;
    const cfg = getCfg();
    return Math.max(1, Math.round(def.baseRate * mut.mult * (rebirthMult || 1) * cfg.incomeMultiplier));
  }

  function petCost(pet) {
    if (!pet) return 100;
    const def = PET_CATALOG[pet.typeId] || PET_CATALOG.duck;
    const mut = MUTATIONS[pet.mutation] || MUTATIONS.none;
    return Math.round(def.cost * (mut.id === 'rainbow' ? 2.6 : mut.id === 'gold' ? 1.5 : 1));
  }

  function makePet(typeId, mutation) {
    return {
      uid: 'p_' + Math.random().toString(36).slice(2, 9),
      typeId: PET_CATALOG[typeId] ? typeId : 'duck',
      mutation: MUTATIONS[mutation] ? mutation : 'none',
      bobPhase: Math.random() * Math.PI * 2,
    };
  }

  function rollMutation(bonusLuck) {
    const r = Math.random();
    if (r < 0.06 + (bonusLuck || 0) * 0.02) return 'rainbow';
    if (r < 0.24 + (bonusLuck || 0) * 0.04) return 'gold';
    return 'none';
  }

  // ===== ASTROCADE LIB & HAPTICS =====
  function getLib() {
    if (typeof window !== 'undefined' && window.lib) return window.lib;
    if (typeof lib !== 'undefined') return lib;
    return null;
  }

  let lastTapHapticMs = 0;

  function haptic(kind) {
    if (kind === 'tap') {
      const now = performance.now();
      if (now - lastTapHapticMs < 80) return;
      lastTapHapticMs = now;
    }
    try { lib.haptics.play(kind); } catch (_) {}
  }

  // ===== ASTROCADE CDN ASSETS (SPRITES, BGM & SFX) =====
  const SPRITE_IDS = [
    'hero_slap',
    'guard_rival',
    'egg_dragon',
    'pet_capybara',
    'pet_galaxy_cat',
    'pet_laser_shark',
  ];

  const PET_SPRITE_MAP = {
    egg_dragon: 'egg_dragon',
    dragon: 'egg_dragon',
    capybara: 'pet_capybara',
    galaxy_cat: 'pet_galaxy_cat',
    shark: 'pet_laser_shark',
  };

  const SPRITES = Object.create(null);
  const CDN_SFX = Object.create(null);
  let bgmAudio = null;
  let audioUnlocked = false;
  let assetsPreloaded = false;

  function resolveAssetUrl(id) {
    try {
      return lib.getAsset(id)?.url || null;
    } catch (_) {
      return null;
    }
  }

  function createCdnSfx(url) {
    const audio = new Audio();
    audio.preload = 'auto';
    const entry = { audio, loaded: false, url };
    const markLoaded = () => { entry.loaded = true; };
    audio.addEventListener('canplay', markLoaded, { once: true });
    audio.addEventListener('canplaythrough', markLoaded, { once: true });
    audio.addEventListener('loadeddata', markLoaded, { once: true });
    audio.src = url;
    try { audio.load(); } catch (_) {}
    return entry;
  }

  function preloadAssets() {
    if (assetsPreloaded) return;
    assetsPreloaded = true;

    for (const id of SPRITE_IDS) {
      const url = resolveAssetUrl(id);
      if (!url) continue;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = url;
      SPRITES[id] = img;
    }

    const bgmUrl = resolveAssetUrl('bgm_heist');
    if (bgmUrl) {
      bgmAudio = new Audio();
      bgmAudio.loop = true;
      bgmAudio.preload = 'auto';
      bgmAudio.volume = 0.32;
      bgmAudio.addEventListener('canplay', () => syncBgm());
      bgmAudio.src = bgmUrl;
      try { bgmAudio.load(); } catch (_) {}
    }

    for (const sfxId of ['sfx_slap', 'sfx_jackpot']) {
      const sfxUrl = resolveAssetUrl(sfxId);
      if (sfxUrl) {
        CDN_SFX[sfxId] = createCdnSfx(sfxUrl);
      }
    }
  }

  function getReadySprite(id) {
    if (!id) return null;
    const img = SPRITES[id];
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  function drawSpriteFit(c, img, targetSize, offsetY) {
    const aspect = img.naturalWidth / img.naturalHeight;
    let dw, dh;
    if (aspect >= 1) {
      dw = targetSize;
      dh = targetSize / aspect;
    } else {
      dh = targetSize;
      dw = targetSize * aspect;
    }
    c.drawImage(img, -dw * 0.5, -dh * 0.5 + (offsetY || 0), dw, dh);
  }

  function syncBgm() {
    if (!bgmAudio) return;
    if (G.muted || document.hidden || !audioUnlocked) {
      if (!bgmAudio.paused) bgmAudio.pause();
      return;
    }
    bgmAudio.loop = true;
    bgmAudio.volume = 0.32;
    if (bgmAudio.paused) {
      const p = bgmAudio.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  }

  function unlockAudio() {
    audioUnlocked = true;
    syncBgm();
    for (const id of ['sfx_slap', 'sfx_jackpot']) {
      const entry = CDN_SFX[id];
      if (entry && !entry.loaded && entry.audio.readyState === 0) {
        try { entry.audio.load(); } catch (_) {}
      }
    }
  }

  function playCdnSfx(id, volume) {
    if (G.muted || document.hidden) return false;
    const entry = CDN_SFX[id];
    if (!entry || !entry.audio) return false;
    if (!entry.loaded && entry.audio.readyState < 2) return false;
    try {
      let node = entry.audio;
      if (!node.paused && !node.ended) {
        node = entry.audio.cloneNode();
      } else {
        node.currentTime = 0;
      }
      node.volume = volume;
      const p = node.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
      return true;
    } catch (_) {
      return false;
    }
  }

  // ===== PROCEDURAL WEBAUDIO SFX ENGINE =====
  const SFX = (() => {
    let ctx = null;
    let muted = false;
    let noiseBuf = null;

    function ensure() {
      if (muted || G.muted) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          ctx = new AC();
        } catch (_) {
          return null;
        }
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (!noiseBuf && ctx) {
        const len = Math.floor(ctx.sampleRate * 0.25);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      return ctx;
    }

    function unlock() {
      ensure();
      unlockAudio();
    }

    function setMuted(v) {
      muted = !!v;
      G.muted = muted;
      syncBgm();
    }

    function isMuted() {
      return G.muted;
    }

    function tone(freqStart, freqEnd, dur, type, gainPeak, delay) {
      const c = ensure();
      if (!c) return;
      const t0 = c.currentTime + (delay || 0);
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(30, freqStart), t0);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + dur);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainPeak || 0.16, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    function noise(dur, filterFreq, q, gainPeak, delay) {
      const c = ensure();
      if (!c || !noiseBuf) return;
      const t0 = c.currentTime + (delay || 0);
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      const filt = c.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(filterFreq || 1200, t0);
      filt.Q.setValueAtTime(q || 1.2, t0);
      const g = c.createGain();
      g.gain.setValueAtTime(gainPeak || 0.25, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(c.destination);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    }

    return {
      unlock,
      setMuted,
      isMuted,
      whoosh() {
        noise(0.11, 900, 1.5, 0.14);
        tone(340, 140, 0.1, 'triangle', 0.09);
      },
      slap(big) {
        noise(0.12, 1650, 0.9, big ? 0.36 : 0.28);
        tone(190, 46, 0.14, 'sine', big ? 0.34 : 0.26);
        tone(680, 220, 0.08, 'square', 0.11);
      },
      whistle() {
        const c = ensure();
        if (!c) return;
        const t0 = c.currentTime + 0.04;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(540, t0);
        osc.frequency.exponentialRampToValueAtTime(1420, t0 + 0.18);
        osc.frequency.exponentialRampToValueAtTime(640, t0 + 0.36);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.14, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + 0.4);
      },
      coin(step) {
        const idx = clamp(step, 0, PENTATONIC.length - 1);
        const f = PENTATONIC[idx];
        tone(f, f * 1.01, 0.14, 'triangle', 0.14);
        tone(f * 2, f * 2.02, 0.09, 'sine', 0.07, 0.01);
      },
      yoink() {
        tone(330, 880, 0.16, 'triangle', 0.18);
        tone(660, 1320, 0.14, 'sine', 0.11, 0.05);
      },
      drop() {
        tone(140, 60, 0.15, 'sine', 0.25);
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          tone(f, f, 0.22, 'triangle', 0.14, i * 0.055);
        });
      },
      rarityFanfare(tier) {
        const notes = tier >= 5
          ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
          : [440, 554.37, 659.25, 880];
        notes.forEach((f, i) => {
          tone(f, f * 1.005, 0.32, 'triangle', 0.15, i * 0.065);
          tone(f * 1.5, f * 1.5, 0.22, 'sine', 0.06, i * 0.065 + 0.02);
        });
      },
      laserLock() {
        tone(220, 660, 0.22, 'sawtooth', 0.08);
        tone(440, 880, 0.25, 'sine', 0.14, 0.04);
      },
      laserZap() {
        tone(170, 90, 0.14, 'sawtooth', 0.12);
        noise(0.08, 2400, 2.2, 0.12);
      },
      siren() {
        tone(740, 587, 0.18, 'sawtooth', 0.09, 0);
        tone(587, 740, 0.18, 'sawtooth', 0.09, 0.18);
      },
      upgrade() {
        [523.25, 783.99, 1046.5].forEach((f, i) => {
          tone(f, f, 0.16, 'triangle', 0.15, i * 0.05);
        });
      },
      rebirth() {
        [392, 523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
          tone(f, f * 1.01, 0.42, 'triangle', 0.16, i * 0.06);
          tone(f * 0.5, f * 0.5, 0.4, 'sine', 0.1, i * 0.06);
        });
      },
    };
  })();

  // ===== BASE & WORLD BUILDER =====
  function buildBaseWalls(b) {
    const t = 16;
    const walls = [];
    const { x, y, w, h, doorSide, doorMin, doorMax } = b;

    if (doorSide === 'top') {
      walls.push({ x, y, w: doorMin - x, h: t });
      walls.push({ x: doorMax, y, w: x + w - doorMax, h: t });
    } else {
      walls.push({ x, y, w, h: t });
    }

    if (doorSide === 'bottom') {
      walls.push({ x, y: y + h - t, w: doorMin - x, h: t });
      walls.push({ x: doorMax, y: y + h - t, w: x + w - doorMax, h: t });
    } else {
      walls.push({ x, y: y + h - t, w, h: t });
    }

    if (doorSide === 'left') {
      walls.push({ x, y, w: t, h: doorMin - y });
      walls.push({ x, y: doorMax, w: t, h: y + h - doorMax });
    } else {
      walls.push({ x, y, w: t, h });
    }

    if (doorSide === 'right') {
      walls.push({ x: x + w - t, y, w: t, h: doorMin - y });
      walls.push({ x: x + w - t, y: doorMax, w: t, h: y + h - doorMax });
    } else {
      walls.push({ x: x + w - t, y, w: t, h });
    }

    return walls;
  }

  function createBases() {
    const list = [
      {
        id: 'player',
        ownerId: 'player',
        name: 'YOUR BASE',
        color: '#22d3ee',
        accent: '#67e8f9',
        floor: '#0d273c',
        x: 170, y: 1260, w: 450, h: 430,
        doorSide: 'top', doorMin: 305, doorMax: 485,
        doorCenter: { x: 395, y: 1260 },
        doorOut: { x: 395, y: 1200 },
        doorIn: { x: 395, y: 1345 },
        locked: false,
        doorTimer: 0,
        lockPad: { x: 240, y: 1325, r: 42 },
        pedestals: [
          { x: 395, y: 1455, pet: null, cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 248, y: 1455, pet: null, cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 542, y: 1455, pet: null, cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 395, y: 1605, pet: null, cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 248, y: 1605, pet: null, cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 542, y: 1605, pet: null, cashPile: 0, incomeTick: 0, bounce: 0 },
        ],
      },
      {
        id: 'rival_0',
        ownerId: 'rival_0',
        name: 'BONK BOT',
        color: '#fb923c',
        accent: '#fed7aa',
        floor: '#321c12',
        x: 170, y: 690, w: 450, h: 340,
        doorSide: 'bottom', doorMin: 305, doorMax: 485,
        doorCenter: { x: 395, y: 1030 },
        doorOut: { x: 395, y: 1095 },
        doorIn: { x: 395, y: 955 },
        locked: false,
        doorTimer: 22,
        pedestals: [
          { x: 395, y: 875, pet: makePet('egg_dragon', 'none'), cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 265, y: 780, pet: makePet('duck', 'gold'), cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 395, y: 765, pet: null, cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 525, y: 780, pet: makePet('frog', 'none'), cashPile: 0, incomeTick: 0, bounce: 0 },
        ],
      },
      {
        id: 'rival_1',
        ownerId: 'rival_1',
        name: 'CHEF FROG',
        color: '#f472b6',
        accent: '#fbcfe8',
        floor: '#30142a',
        x: 170, y: 170, w: 450, h: 340,
        doorSide: 'right', doorMin: 255, doorMax: 425,
        doorCenter: { x: 620, y: 340 },
        doorOut: { x: 678, y: 340 },
        doorIn: { x: 540, y: 340 },
        locked: false,
        doorTimer: 11,
        pedestals: [
          { x: 265, y: 260, pet: makePet('frog', 'gold'), cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 430, y: 260, pet: makePet('shark', 'none'), cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 265, y: 420, pet: makePet('duck', 'none'), cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 430, y: 420, pet: null, cashPile: 0, incomeTick: 0, bounce: 0 },
        ],
      },
      {
        id: 'rival_2',
        ownerId: 'rival_2',
        name: 'DRIP SHARK',
        color: '#a855f7',
        accent: '#e9d5ff',
        floor: '#22143a',
        x: 980, y: 1180, w: 450, h: 350,
        doorSide: 'left', doorMin: 1270, doorMax: 1440,
        doorCenter: { x: 980, y: 1355 },
        doorOut: { x: 922, y: 1355 },
        doorIn: { x: 1060, y: 1355 },
        locked: true,
        doorTimer: 7,
        pedestals: [
          { x: 1165, y: 1275, pet: makePet('shark', 'gold'), cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 1335, y: 1275, pet: makePet('dragon', 'none'), cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 1165, y: 1435, pet: makePet('frog', 'none'), cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 1335, y: 1435, pet: null, cashPile: 0, incomeTick: 0, bounce: 0 },
        ],
      },
      {
        id: 'rival_3',
        ownerId: 'rival_3',
        name: 'MEGA CAT',
        color: '#facc15',
        accent: '#fef08a',
        floor: '#2d240f',
        x: 980, y: 340, w: 450, h: 350,
        doorSide: 'left', doorMin: 430, doorMax: 600,
        doorCenter: { x: 980, y: 515 },
        doorOut: { x: 922, y: 515 },
        doorIn: { x: 1060, y: 515 },
        locked: true,
        doorTimer: 12,
        pedestals: [
          { x: 1165, y: 435, pet: makePet('dragon', 'gold'), cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 1335, y: 435, pet: makePet('capybara', 'none'), cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 1165, y: 595, pet: makePet('shark', 'none'), cashPile: 0, incomeTick: 0, bounce: 0 },
          { x: 1335, y: 595, pet: null, cashPile: 0, incomeTick: 0, bounce: 0 },
        ],
      },
    ];
    for (const b of list) {
      b.walls = buildBaseWalls(b);
    }
    return list;
  }

  function createRivals(bases) {
    const configs = [
      { id: 'rival_0', name: 'BONK BOT',   color: '#fb923c', hat: 'propeller', baseIdx: 1, x: 395,  y: 995,  cash: 600,  maxPoise: 1, breakSlapLv: 1 },
      { id: 'rival_1', name: 'CHEF FROG',  color: '#f472b6', hat: 'chef',      baseIdx: 2, x: 475,  y: 340,  cash: 1200, maxPoise: 2, breakSlapLv: 3 },
      { id: 'rival_2', name: 'DRIP SHARK', color: '#a855f7', hat: 'shades',    baseIdx: 3, x: 1110, y: 1355, cash: 3200, maxPoise: 2, breakSlapLv: 4 },
      { id: 'rival_3', name: 'MEGA CAT',   color: '#facc15', hat: 'crown',     baseIdx: 4, x: 1110, y: 515,  cash: 8500, maxPoise: 2, breakSlapLv: 5 },
    ];
    return configs.map((c, idx) => ({
      id: c.id,
      name: c.name,
      color: c.color,
      hat: c.hat,
      base: bases[c.baseIdx],
      x: c.x,
      y: c.y,
      vx: 0,
      vy: 0,
      r: 25,
      facing: Math.PI * 0.5,
      faceDir: idx >= 2 ? -1 : 1,
      walkCycle: idx * 1.4,
      squash: 1,
      cash: c.cash,
      carrying: null,
      carryFromBase: null,
      carryFromSlot: -1,
      stunTimer: 0,
      ragdollZ: 0,
      ragdollVz: 0,
      ragdollSpin: 0,
      ragdollAngle: 0,
      slapCd: 0,
      zapCd: 0,
      aiState: 'PATROL',
      aiTimer: 2 + idx * 1.3,
      targetX: c.x,
      targetY: c.y,
      targetConveyorId: null,
      raidTargetBase: null,
      raidSlotIdx: -1,
      mood: 'idle',
      speechText: '',
      speechTimer: 0,
      restockTimer: 0,
      hitFlash: 0,
      maxPoise: c.maxPoise,
      poise: c.maxPoise,
      breakSlapLv: c.breakSlapLv,
      poiseResetTimer: 0,
      enraged: false,
      rageDustTimer: 0,
    }));
  }

  // ===== GAME STATE =====
  let canvas, ctx;
  let ui = {};
  let booted = false;
  let currentMode = 'play';
  let rafId = 0;
  let lastFrameMs = 0;

  const G = {
    time: 0,
    hitStop: 0,
    muted: false,
    cash: 0,
    displayCash: 0,
    cashPerSec: 0,
    bestCashPerSec: 0,
    lastSubmittedScore: 0,
    slapLv: 1,
    speedLv: 1,
    rebirths: 0,
    totalSlaps: 0,
    totalHeists: 0,
    firstHeistDone: false,
    firstSlapDone: false,
    conveyorSpawnTimer: 0.4,
    conveyorCount: 0,
    raidCooldown: 14,
    sirenCooldown: 0,
    saveTimer: 0,
    coinCombo: 0,
    coinComboTimer: 0,
    lastCoinSfx: 0,
    alertText: '',
    alertType: '',
    alertTimer: 0,
    shareToastTimer: 0,
    shareToastLabel: '',
    lastBestHeistPet: null,
    leaderboard: [],

    camX: 455,
    camY: 1125,
    camZoom: 1,
    camZoomVel: 0,
    shakeMag: 0,
    shakeX: 0,
    shakeY: 0,

    player: {
      x: 395,
      y: 1195,
      vx: 0,
      vy: 0,
      r: 26,
      facing: -Math.PI * 0.5,
      faceDir: 1,
      walkCycle: 0,
      squash: 1,
      slapCd: 0,
      slapMaxCd: 0.42,
      slapAnim: 0,
      slapAngle: -Math.PI * 0.5,
      slapHitRange: 145,
      carrying: null,
      carryFromBase: null,
      carryFromSlot: -1,
      stunTimer: 0,
      zapCd: 0,
      hitFlash: 0,
      buyTargetId: null,
      buyProgress: 0,
      stepDustTimer: 0,
    },

    bases: [],
    rivals: [],
    conveyorPets: [],
    dashingPets: [],
    droppedPets: [],
    coins: [],
    particles: [],
    shockwaves: [],
    popups: [],

    // Input
    keys: Object.create(null),
    stick: {
      active: false,
      pointerId: null,
      originX: 0,
      originY: 0,
      currX: 0,
      currY: 0,
      dx: 0,
      dy: 0,
      downTime: 0,
      maxDrag: 0,
    },
  };

  function rebirthMult() {
    return Math.pow(2, G.rebirths);
  }

  function slapCost() {
    return Math.round(250 * Math.pow(1.82, G.slapLv - 1));
  }

  function speedCost() {
    return Math.round(300 * Math.pow(1.82, G.speedLv - 1));
  }

  function rebirthCost() {
    return Math.round(15000 * Math.pow(4.5, G.rebirths));
  }

  const CARRY_SLOWDOWN_BY_RARITY = {
    COMMON: 0.82,
    RARE: 0.82,
    EPIC: 0.74,
    LEGENDARY: 0.74,
    MYTHIC: 0.67,
    SECRET: 0.67,
  };
  const ENRAGED_SPEED_MULT = 1.25;

  function carrySpeedRatio(pet) {
    const def = pet && PET_CATALOG[pet.typeId];
    const baseRatio = (def && CARRY_SLOWDOWN_BY_RARITY[def.rarity]) || 0.82;
    const speedBonus = Math.min(0.12, Math.max(0, (G.speedLv - 1) * 0.015));
    return Math.min(0.95, baseRatio + speedBonus);
  }

  function playerSpeed() {
    const base = Math.min(490, 268 + (G.speedLv - 1) * 26);
    if (G.player.carrying) {
      return base * carrySpeedRatio(G.player.carrying);
    }
    return base;
  }

  function rivalBaseSpeed() {
    return 215 + Math.min(85, G.speedLv * 12 + G.rebirths * 20);
  }

  function thiefFleeSpeed() {
    return Math.min(310, 210 + (G.speedLv - 1) * 14);
  }

  function playerSlapRange() {
    return (142 + (G.slapLv - 1) * 15) * (0.85 + getCfg().slapPower * 0.15);
  }

  function playerKnockback() {
    return (790 + (G.slapLv - 1) * 115) * getCfg().slapPower;
  }

  function playerMagnetRadius() {
    return 145 + (G.speedLv - 1) * 18;
  }

  function isInsideBase(x, y, base, margin) {
    const m = margin || 0;
    return x > base.x + m && x < base.x + base.w - m && y > base.y + m && y < base.y + base.h - m;
  }

  // ===== EFFECTS & JUICE SPAWNERS =====
  function addShake(mag) {
    G.shakeMag = Math.max(G.shakeMag, mag);
  }

  function addZoomPunch(impulse) {
    G.camZoom = Math.min(1.13, G.camZoom + impulse);
    G.camZoomVel = 0;
  }

  function triggerHitStop(sec) {
    G.hitStop = Math.max(G.hitStop, sec);
  }

  function spawnPopup(x, y, text, color, scale, vy) {
    G.popups.push({
      x,
      y,
      text,
      color: color || '#ffffff',
      scale: scale || 1,
      vy: vy || -75,
      age: 0,
      life: 1.05,
    });
  }

  function spawnShockwave(x, y, maxR, color, lineW) {
    G.shockwaves.push({
      x,
      y,
      r: 14,
      maxR: maxR || 140,
      color: color || '#fef08a',
      lineW: lineW || 10,
      age: 0,
      life: 0.34,
    });
  }

  function spawnSparkBurst(x, y, count, colors, speedLo, speedHi) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = rand(speedLo || 120, speedHi || 420);
      G.particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: rand(5, 12),
        color: pick(colors),
        age: 0,
        life: rand(0.28, 0.56),
        rot: a,
        vrot: rand(-9, 9),
      });
    }
  }

  function spawnConfetti(x, y, count) {
    const colors = ['#fbbf24', '#22d3ee', '#f472b6', '#4ade80', '#a855f7', '#fb7185', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const a = rand(-Math.PI, 0) + rand(-0.6, 0.6);
      const spd = rand(180, 560);
      G.particles.push({
        kind: 'confetti',
        x: x + rand(-24, 24),
        y: y + rand(-24, 24),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - rand(60, 180),
        w: rand(7, 13),
        h: rand(5, 9),
        color: pick(colors),
        age: 0,
        life: rand(0.9, 1.55),
        rot: rand(0, Math.PI * 2),
        vrot: rand(-12, 12),
      });
    }
  }

  function spawnDust(x, y, color) {
    G.particles.push({
      kind: 'dust',
      x: x + rand(-10, 10),
      y: y + rand(-6, 6),
      vx: rand(-25, 25),
      vy: rand(-25, 10),
      size: rand(7, 13),
      color: color || 'rgba(226, 232, 240, 0.55)',
      age: 0,
      life: rand(0.25, 0.42),
    });
  }

  function spawnCoinFountain(x, y, count, totalCash, immediateMagnet) {
    const n = clamp(Math.round(count), 1, 65);
    const valPer = Math.max(1, totalCash / n);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = immediateMagnet ? rand(70, 210) : rand(120, 340);
      G.coins.push({
        x: x + rand(-10, 10),
        y: y + rand(-10, 10),
        z: rand(12, 30),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: immediateMagnet ? rand(170, 290) : rand(240, 440),
        value: valPer,
        spin: rand(0, Math.PI * 2),
        delay: immediateMagnet ? rand(0.03, 0.22) : rand(0.2, 0.52),
        age: 0,
        state: 'arc',
      });
    }
  }

  function showAlert(text, type, duration) {
    G.alertText = text;
    G.alertType = type || 'rare';
    G.alertTimer = duration || 3.4;
    if (ui.alertBanner) {
      ui.alertText.textContent = text;
      ui.alertBanner.className = 'alert-banner ' + G.alertType;
    }
  }

  function showShareToast(label) {
    G.shareToastLabel = label;
    G.shareToastTimer = 6.5;
    if (ui.heistShareToast) {
      ui.heistShareText.textContent = label;
      ui.heistShareToast.classList.remove('hidden');
    }
  }

  // ===== CLOUD SAVE & LEADERBOARD =====
  function serializeState() {
    const pBase = G.bases[0];
    return {
      cash: Math.floor(G.cash),
      slapLv: G.slapLv,
      speedLv: G.speedLv,
      rebirths: G.rebirths,
      bestCashPerSec: Math.round(G.bestCashPerSec),
      totalSlaps: G.totalSlaps,
      totalHeists: G.totalHeists,
      firstHeistDone: G.firstHeistDone,
      muted: SFX.isMuted(),
      pedestals: pBase ? pBase.pedestals.map(p => (p.pet ? { typeId: p.pet.typeId, mutation: p.pet.mutation } : null)) : [],
    };
  }

  function saveStateNow() {
    try {
      const L = getLib();
      if (L && typeof L.saveUserGameState === 'function') {
        L.saveUserGameState(serializeState()).catch(() => {});
      }
    } catch (_) {}
  }

  function submitScoreIfMilestone(force) {
    const score = Math.round(G.bestCashPerSec);
    if (score <= 0) return;
    if (!force && score < G.lastSubmittedScore + Math.max(50, G.lastSubmittedScore * 0.15)) return;
    G.lastSubmittedScore = score;
    try {
      const L = getLib();
      if (L && typeof L.addPlayerScoreToLeaderboard === 'function') {
        L.addPlayerScoreToLeaderboard(score).catch(() => {});
      }
    } catch (_) {}
  }

  async function refreshLeaderboard() {
    try {
      const L = getLib();
      if (L && typeof L.getTopNEntriesFromLeaderboard === 'function') {
        const res = await L.getTopNEntriesFromLeaderboard(10);
        const rows = Array.isArray(res) ? res : (Array.isArray(res && res.entries) ? res.entries : []);
        if (rows.length) {
          G.leaderboard = rows.slice(0, 10).map((r, i) => ({
            name: String(r.playerName || r.username || r.name || ('PLAYER ' + (i + 1))).slice(0, 18),
            score: Number(r.score || r.value || 0),
            isMe: !!r.isCurrentPlayer,
          }));
          return;
        }
      }
    } catch (_) {}

    // Offline / empty fallback merged with current player
    const merged = FALLBACK_LB.map(x => ({ name: x.name, score: x.score, isMe: false }));
    merged.push({ name: 'YOU', score: Math.round(Math.max(G.bestCashPerSec, G.cashPerSec)), isMe: true });
    merged.sort((a, b) => b.score - a.score);
    G.leaderboard = merged.slice(0, 10);
  }

  async function loadCloudState() {
    try {
      const L = getLib();
      if (L && typeof L.getUserGameState === 'function') {
        const res = await L.getUserGameState();
        const data = res && res.state && typeof res.state === 'object'
          ? res.state
          : (res && typeof res === 'object' ? res : null);
        if (data) {
          if (typeof data.cash === 'number' && Number.isFinite(data.cash)) {
            G.cash = Math.max(0, data.cash);
            G.displayCash = G.cash;
          }
          if (typeof data.slapLv === 'number') G.slapLv = clamp(Math.floor(data.slapLv), 1, 50);
          if (typeof data.speedLv === 'number') G.speedLv = clamp(Math.floor(data.speedLv), 1, 50);
          if (typeof data.rebirths === 'number') G.rebirths = clamp(Math.floor(data.rebirths), 0, 20);
          if (typeof data.bestCashPerSec === 'number') {
            G.bestCashPerSec = Math.max(0, data.bestCashPerSec);
            G.lastSubmittedScore = G.bestCashPerSec;
          }
          if (typeof data.totalSlaps === 'number') G.totalSlaps = Math.max(0, data.totalSlaps);
          if (typeof data.totalHeists === 'number') G.totalHeists = Math.max(0, data.totalHeists);
          if (typeof data.firstHeistDone === 'boolean') G.firstHeistDone = data.firstHeistDone;
          if (typeof data.muted === 'boolean') SFX.setMuted(data.muted);

          const pBase = G.bases[0];
          if (Array.isArray(data.pedestals) && pBase) {
            let loadedAny = false;
            for (let i = 0; i < pBase.pedestals.length && i < data.pedestals.length; i++) {
              const savedPet = data.pedestals[i];
              if (savedPet && savedPet.typeId && PET_CATALOG[savedPet.typeId]) {
                pBase.pedestals[i].pet = makePet(savedPet.typeId, savedPet.mutation || 'none');
                loadedAny = true;
              }
            }
            if (loadedAny) {
              G.firstHeistDone = true;
              // Replace rival 0's starter egg with a regular Gold Dragon so returning players have fresh loot
              if (G.bases[1] && G.bases[1].pedestals[0].pet && G.bases[1].pedestals[0].pet.typeId === 'egg_dragon') {
                G.bases[1].pedestals[0].pet = makePet('dragon', 'none');
              }
            }
          }
        }
      }
    } catch (_) {}
    recomputeCashPerSec();
    updateMuteUI();
    updateHUD(true);
    refreshLeaderboard();
  }

  // ===== CONVEYOR SPAWNING =====
  function pickConveyorType() {
    G.conveyorCount += 1;
    const wealth = Math.max(G.cash, G.bestCashPerSec * 12);
    // Guarantee exciting showcase pet every 6th spawn
    if (G.conveyorCount % 6 === 0) {
      const r = Math.random();
      if (wealth > 30000 && r < 0.28) return 'galaxy_cat';
      if (r < 0.55) return 'capybara';
      return 'dragon';
    }
    const r = Math.random();
    if (wealth > 45000) {
      if (r < 0.14) return 'galaxy_cat';
      if (r < 0.34) return 'capybara';
      if (r < 0.58) return 'dragon';
      if (r < 0.8) return 'shark';
      return 'frog';
    }
    if (wealth > 8000) {
      if (r < 0.05) return 'galaxy_cat';
      if (r < 0.18) return 'capybara';
      if (r < 0.42) return 'dragon';
      if (r < 0.72) return 'shark';
      if (r < 0.9) return 'frog';
      return 'duck';
    }
    // Early game still teases high rarities so the Red Carpet feels electric!
    if (r < 0.025) return 'galaxy_cat';
    if (r < 0.08) return 'capybara';
    if (r < 0.22) return 'dragon';
    if (r < 0.46) return 'shark';
    if (r < 0.76) return 'frog';
    return 'duck';
  }

  function spawnConveyorPet(yOverride) {
    const typeId = pickConveyorType();
    const mutation = rollMutation(G.rebirths);
    const pet = makePet(typeId, mutation);
    const item = {
      id: pet.uid,
      pet,
      x: CONVEYOR.x + CONVEYOR.w * 0.5 + rand(-14, 14),
      y: typeof yOverride === 'number' ? yOverride : CONVEYOR.y + 18,
      cost: petCost(pet),
      hopPhase: Math.random() * Math.PI * 2,
    };
    G.conveyorPets.push(item);

    const def = PET_CATALOG[typeId];
    const rar = RARITIES[def.rarity];
    if (typeof yOverride !== 'number' && (rar.tier >= 5 || mutation === 'rainbow')) {
      const tag = mutation === 'rainbow' ? '🌈 RAINBOW ' : (rar.tier === 6 ? '🌌 SECRET ' : '🌈 MYTHIC ');
      showAlert(tag + def.shortName + ' ON CARPET!!', 'rare', 3.6);
      SFX.rarityFanfare(rar.tier);
    }
  }

  function seedInitialConveyor() {
    const ys = [360, 620, 880, 1140, 1400];
    const types = ['capybara', 'shark', 'dragon', 'frog', 'duck'];
    for (let i = 0; i < ys.length; i++) {
      const pet = makePet(types[i], i === 2 ? 'gold' : 'none');
      G.conveyorPets.push({
        id: pet.uid,
        pet,
        x: CONVEYOR.x + CONVEYOR.w * 0.5,
        y: ys[i],
        cost: petCost(pet),
        hopPhase: i * 1.1,
      });
    }
  }

  // ===== PEDESTAL HELPERS =====
  function recomputeCashPerSec() {
    const pBase = G.bases[0];
    let total = 0;
    const mult = rebirthMult();
    if (pBase) {
      for (const ped of pBase.pedestals) {
        if (ped.pet) total += petRate(ped.pet, mult);
      }
    }
    G.cashPerSec = total;
    if (total > G.bestCashPerSec) {
      G.bestCashPerSec = total;
      submitScoreIfMilestone(false);
    }
  }

  function findBestPlayerSlotFor(pet) {
    const pBase = G.bases[0];
    const emptyIdx = pBase.pedestals.findIndex(p => !p.pet);
    if (emptyIdx !== -1) return { idx: emptyIdx, replaced: null };

    // Auto-replace weakest slot if incoming pet earns more
    const mult = rebirthMult();
    const newRate = petRate(pet, mult);
    let worstIdx = -1;
    let worstRate = Infinity;
    for (let i = 0; i < pBase.pedestals.length; i++) {
      const r = petRate(pBase.pedestals[i].pet, mult);
      if (r < worstRate) {
        worstRate = r;
        worstIdx = i;
      }
    }
    if (worstIdx !== -1 && newRate > worstRate) {
      return { idx: worstIdx, replaced: pBase.pedestals[worstIdx].pet };
    }
    return { idx: -1, replaced: null };
  }

  function placePetOnPlayerPedestal(pet, slotIdx, replacedPet, isHeist) {
    const pBase = G.bases[0];
    const ped = pBase.pedestals[slotIdx];
    ped.pet = pet;
    ped.bounce = 1;
    ped.incomeTick = 0.25; // burst first cash fast!

    const mult = rebirthMult();
    const rate = petRate(pet, mult);
    const def = PET_CATALOG[pet.typeId];
    const rar = RARITIES[def.rarity];

    if (replacedPet) {
      const refund = Math.round(petCost(replacedPet) * 0.5);
      G.cash += refund;
      spawnPopup(ped.x, ped.y - 72, 'SWAPPED +' + fmtMoney(refund), '#38bdf8', 1.0);
    }

    recomputeCashPerSec();

    // Giant Dopamine Celebration!
    const confettiCount = rar.tier >= 4 ? 54 : 30;
    spawnConfetti(ped.x, ped.y - 20, confettiCount);
    spawnSparkBurst((G.player.x + ped.x) * 0.5, (G.player.y + ped.y) * 0.5, 10, ['#67e8f9', rar.color, '#fef08a'], 60, 180);
    spawnShockwave(ped.x, ped.y, 130, rar.color, 9);
    addShake(rar.tier >= 5 ? 11 : 7);
    addZoomPunch(rar.tier >= 5 ? 0.075 : 0.048);
    if (rar.tier >= 5) triggerHitStop(0.07);

    spawnPopup(ped.x, ped.y - 42, '+' + fmtMoney(rate) + '/s!', '#4ade80', 1.35);
    if (pet.mutation !== 'none') {
      spawnPopup(ped.x, ped.y - 82, MUTATIONS[pet.mutation].label + '!!', MUTATIONS[pet.mutation].color, 1.2);
    }

    SFX.drop();
    if (rar.tier >= 4) {
      if (!playCdnSfx('sfx_jackpot', 0.72)) SFX.rarityFanfare(rar.tier);
    }
    haptic('success');

    if (isHeist) {
      G.totalHeists += 1;
      if (!G.firstHeistDone) {
        G.firstHeistDone = true;
        spawnPopup(G.player.x, G.player.y - 78, 'HEIST COMPLETE! 🔥', '#fef08a', 1.35);
      }
      if (rar.tier >= 4 || pet.mutation === 'rainbow') {
        G.lastBestHeistPet = { typeId: pet.typeId, mutation: pet.mutation };
        showShareToast('✨ ' + rar.label + ' HEIST! TAP TO SHARE 📸');
      }
    }

    // Immediate starter coin burst from the new pedestal
    spawnCoinFountain(ped.x, ped.y, 12, rate, true);

    submitScoreIfMilestone(rar.tier >= 4);
    saveStateNow();
    updateHUD(true);
  }

  // ===== COMBAT: SLAP! =====
  function performPlayerSlap() {
    const p = G.player;
    if (p.slapCd > 0 || p.stunTimer > 0) return;

    SFX.unlock();
    p.slapCd = p.slapMaxCd;
    p.slapAnim = 0.24;
    p.slapHitRange = playerSlapRange();
    p.squash = 1.24;

    if (ui.slapBtn) {
      ui.slapBtn.classList.add('pressed');
      setTimeout(() => ui.slapBtn && ui.slapBtn.classList.remove('pressed'), 100);
    }

    // Auto-aim toward nearest rival within generous assist radius so mobile slaps ALWAYS feel crisp!
    let bestRival = null;
    let bestDist = p.slapHitRange + 36;
    for (const rv of G.rivals) {
      if (rv.stunTimer > 0.4) continue;
      const d = dist(p.x, p.y, rv.x, rv.y);
      if (d < bestDist) {
        bestDist = d;
        bestRival = rv;
      }
    }

    if (bestRival) {
      p.slapAngle = Math.atan2(bestRival.y - p.y, bestRival.x - p.x);
      p.facing = p.slapAngle;
    } else {
      p.slapAngle = p.facing;
    }
    if (Math.abs(Math.cos(p.slapAngle)) > 0.12) {
      p.faceDir = Math.cos(p.slapAngle) < 0 ? -1 : 1;
    }

    // Small forward lunge with immediate wall/laser collision guard
    const preX = p.x;
    const preY = p.y;
    p.x += Math.cos(p.slapAngle) * 14;
    p.y += Math.sin(p.slapAngle) * 14;
    resolveArenaAndBases(p, 'player', preX, preY, false);

    // Check all rivals in slap cone/radius
    let hitCount = 0;
    let bustedThief = false;
    let bigTierHit = false;
    let fullLaunchHit = false;
    const hitRange = p.slapHitRange;

    for (const rv of G.rivals) {
      if (rv.stunTimer > 0.35) continue;
      const d = dist(p.x, p.y, rv.x, rv.y);
      if (d > hitRange + rv.r) continue;
      const ang = Math.atan2(rv.y - p.y, rv.x - p.x);
      let diff = ang - p.slapAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (d > 68 && Math.abs(diff) > 1.35) continue;

      hitCount += 1;
      G.totalSlaps += 1;

      const kb = playerKnockback();
      const launchAng = d > 4 ? ang : p.slapAngle;
      const bypassPoise = !!rv.carrying || G.slapLv >= rv.breakSlapLv || getCfg().slapPower >= 1.75;
      const poiseDmg = bypassPoise ? rv.maxPoise : 1;
      rv.poise = Math.max(0, rv.poise - poiseDmg);
      rv.poiseResetTimer = rv.poise > 0 ? 4.5 : 0;

      const topTier = rv.base.pedestals.reduce((m, s) => Math.max(m, s.pet ? RARITIES[PET_CATALOG[s.pet.typeId].rarity].tier : 0), 0);
      if (topTier >= 5) bigTierHit = true;

      if (rv.poise > 0) {
        // Tough guard poise crack (hit 1): stagger knockback + coin pop before full launch on hit 2
        rv.vx = Math.cos(launchAng) * (kb * 0.34);
        rv.vy = Math.sin(launchAng) * (kb * 0.34);
        rv.stunTimer = 0.34;
        rv.slapCd = Math.max(rv.slapCd, 0.78);
        rv.ragdollZ = 8;
        rv.ragdollVz = 175;
        rv.ragdollSpin = 0;
        rv.ragdollAngle = 0;
        rv.squash = 1.28;
        rv.hitFlash = 0.25;
        rv.speechText = pick(['TOUGH!! 😠', '1 MORE?!', 'MY GUARD!']);
        rv.speechTimer = 1.3;

        const chipCoins = Math.max(14, 12 + G.slapLv * 2);
        const chipCash = Math.round(
          35 * (1 + (G.slapLv - 1) * 0.65) * rebirthMult()
          + Math.min(G.cashPerSec * 0.65, 22000)
        );
        spawnCoinFountain(rv.x, rv.y, chipCoins, Math.max(20, chipCash), false);
        spawnSparkBurst(rv.x, rv.y, 18, ['#38bdf8', '#fef08a', '#fb923c', '#ffffff'], 150, 420);
        spawnShockwave(rv.x, rv.y, 98 + G.slapLv * 10, '#38bdf8', 9);
        G.firstSlapDone = true;
        spawnPopup(rv.x, rv.y - 36, 'CRACKED! 💥', '#38bdf8', 1.32);
        continue;
      }

      fullLaunchHit = true;
      rv.vx = Math.cos(launchAng) * kb;
      rv.vy = Math.sin(launchAng) * kb;
      rv.stunTimer = 2.85;
      rv.ragdollZ = 18;
      rv.ragdollVz = 380 + G.slapLv * 25;
      rv.ragdollSpin = (Math.random() < 0.5 ? -1 : 1) * (13 + G.slapLv * 1.4);
      rv.ragdollAngle = 0;
      rv.hitFlash = 0.25;
      rv.aiState = 'STUNNED';
      rv.speechText = pick(['AAAH!!', 'MY FACE!', 'NOOO!', 'OOF!!']);
      rv.speechTimer = 1.6;

      // Did we bust a thief carrying a pet?
      if (rv.carrying) {
        const stolenPet = rv.carrying;
        const fromBase = rv.carryFromBase;
        const fromSlot = rv.carryFromSlot;
        rv.carrying = null;
        rv.carryFromBase = null;
        rv.carryFromSlot = -1;

        if (fromBase && fromBase.id === 'player') {
          bustedThief = true;
          // Zip player's pet safely home!
          const targetSlot = (fromSlot >= 0 && !fromBase.pedestals[fromSlot].pet)
            ? fromSlot
            : fromBase.pedestals.findIndex(s => !s.pet);
          if (targetSlot !== -1) {
            G.dashingPets.push({
              pet: stolenPet,
              x: rv.x,
              y: rv.y,
              targetBase: fromBase,
              slotIdx: targetSlot,
              isRescue: true,
              speed: 640,
            });
          }
        } else {
          // Drop rival's pet briefly or return it
          if (fromBase && fromSlot >= 0 && !fromBase.pedestals[fromSlot].pet) {
            fromBase.pedestals[fromSlot].pet = stolenPet;
          }
        }
      }

      // Coin explosion! Guarantee at least 30 physical gold coins on slap!
      const coinCount = bustedThief ? 42 : Math.max(30, 26 + G.slapLv * 4);
      const bountyCash = Math.round(
        (bustedThief ? 220 : 65) * (1 + (G.slapLv - 1) * 0.65) * rebirthMult()
        + Math.min(G.cashPerSec * (bustedThief ? 4.5 : 1.4), 50000)
      );
      spawnCoinFountain(rv.x, rv.y, coinCount, Math.max(40, bountyCash), false);
      spawnSparkBurst(rv.x, rv.y, 24, ['#fef08a', '#fb923c', '#ffffff', '#ef4444'], 180, 520);
      spawnShockwave(rv.x, rv.y, 125 + G.slapLv * 14, bustedThief ? '#4ade80' : '#fef08a', 11);

      const word = bustedThief
        ? 'THIEF BUSTED! 💰'
        : (!G.firstSlapDone ? 'WHACK! 💥' : pick(['WHACK! 💥', 'SMACK! 💥', 'BONK! ⭐', 'YEETED! 🚀']));
      G.firstSlapDone = true;
      spawnPopup(rv.x, rv.y - 36, word, bustedThief ? '#4ade80' : '#fef08a', bustedThief ? 1.55 : 1.4);
    }

    if (hitCount > 0) {
      triggerHitStop(bustedThief || bigTierHit ? 0.08 : (fullLaunchHit ? 0.055 : 0.05));
      addShake(bustedThief ? 18 : (fullLaunchHit ? 13 : 9));
      addZoomPunch(bustedThief ? 0.085 : (fullLaunchHit ? 0.062 : 0.045));
      SFX.slap(bustedThief || (fullLaunchHit && G.slapLv >= 3));
      playCdnSfx('sfx_slap', fullLaunchHit ? 0.78 : 0.68);
      if (fullLaunchHit) SFX.whistle();
      haptic('thud');
      if (bustedThief) {
        showAlert('🛡️ THIEF BUSTED! BOUNTY COINS!', 'rare', 2.4);
        if (!playCdnSfx('sfx_jackpot', 0.72)) SFX.rarityFanfare(5);
        setTimeout(() => haptic('success'), 90);
      }
      saveStateNow();
    } else {
      SFX.whoosh();
      spawnShockwave(
        p.x + Math.cos(p.slapAngle) * 48,
        p.y + Math.sin(p.slapAngle) * 48,
        62 + G.slapLv * 6,
        'rgba(254, 240, 138, 0.55)',
        5
      );
      haptic('tap');
    }
  }

  // ===== UPGRADES & REBIRTH =====
  function buySlapUpgrade() {
    SFX.unlock();
    const cost = slapCost();
    if (G.cash < cost) {
      SFX.laserZap();
      haptic('warning');
      return;
    }
    G.cash -= cost;
    G.slapLv += 1;
    SFX.upgrade();
    haptic('tap');
    addZoomPunch(0.04);
    spawnShockwave(G.player.x, G.player.y, 125, '#fbbf24', 9);
    spawnSparkBurst(G.player.x, G.player.y, 18, ['#fbbf24', '#fef08a', '#fb923c'], 130, 340);
    spawnPopup(G.player.x, G.player.y - 54, 'SLAP LV ' + G.slapLv + '! 🖐️', '#fde047', 1.3);
    saveStateNow();
    updateHUD(true);
  }

  function buySpeedUpgrade() {
    SFX.unlock();
    const cost = speedCost();
    if (G.cash < cost) {
      SFX.laserZap();
      haptic('warning');
      return;
    }
    G.cash -= cost;
    G.speedLv += 1;
    SFX.upgrade();
    haptic('tap');
    addZoomPunch(0.04);
    spawnShockwave(G.player.x, G.player.y, 125, '#38bdf8', 9);
    spawnSparkBurst(G.player.x, G.player.y, 18, ['#38bdf8', '#67e8f9', '#ffffff'], 130, 340);
    spawnPopup(G.player.x, G.player.y - 54, 'SPEED LV ' + G.speedLv + '! ⚡', '#67e8f9', 1.3);
    saveStateNow();
    updateHUD(true);
  }

  function triggerRebirth() {
    SFX.unlock();
    const cost = rebirthCost();
    if (G.cash < cost) {
      SFX.laserZap();
      haptic('warning');
      return;
    }

    G.rebirths += 1;
    G.cash = 350 * rebirthMult();
    G.displayCash = G.cash;
    G.player.carrying = null;
    G.player.carryFromBase = null;
    G.player.carryFromSlot = -1;
    G.droppedPets.length = 0;
    for (const rv of G.rivals) {
      rv.enraged = false;
      rv.poise = rv.maxPoise;
      rv.poiseResetTimer = 0;
    }

    // Reset home pedestals for fresh escalated heist loop, keep Slap & Speed upgrades!
    const pBase = G.bases[0];
    for (const ped of pBase.pedestals) {
      ped.pet = null;
      ped.cashPile = 0;
    }

    // Restock rival 0 with a juicy Gold/Rainbow Dragon & open door so post-rebirth starts explosive!
    const r0 = G.bases[1];
    r0.locked = false;
    r0.doorTimer = 20;
    r0.pedestals[0].pet = makePet(G.rebirths >= 2 ? 'capybara' : 'dragon', G.rebirths >= 2 ? 'gold' : 'none');

    recomputeCashPerSec();
    triggerHitStop(0.08);
    addShake(16);
    addZoomPunch(0.09);
    spawnConfetti(G.player.x, G.player.y, 85);
    spawnShockwave(G.player.x, G.player.y, 240, '#fef08a', 14);
    spawnPopup(G.player.x, G.player.y - 68, '👑 REBIRTH x' + rebirthMult() + '!!', '#fef08a', 1.6);
    showAlert('👑 REBIRTH x' + rebirthMult() + ' PERMANENT BOOST!', 'rare', 4.0);
    showShareToast('👑 REBIRTH x' + rebirthMult() + '! TAP TO FLEX 📸');

    SFX.rebirth();
    haptic('success');
    saveStateNow();
    updateHUD(true);
  }

  // ===== COLLISION RESOLUTION =====
  function resolveCircleRect(ent, rect) {
    const cx = clamp(ent.x, rect.x, rect.x + rect.w);
    const cy = clamp(ent.y, rect.y, rect.y + rect.h);
    const dx = ent.x - cx;
    const dy = ent.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 >= ent.r * ent.r) return false;
    const d = Math.sqrt(d2);
    if (d > 0.0001) {
      const push = ent.r - d;
      ent.x += (dx / d) * push;
      ent.y += (dy / d) * push;
    } else {
      // Push out along shallowest axis
      const left = Math.abs(ent.x - rect.x);
      const right = Math.abs(rect.x + rect.w - ent.x);
      const top = Math.abs(ent.y - rect.y);
      const bottom = Math.abs(rect.y + rect.h - ent.y);
      const m = Math.min(left, right, top, bottom);
      if (m === left) ent.x = rect.x - ent.r;
      else if (m === right) ent.x = rect.x + rect.w + ent.r;
      else if (m === top) ent.y = rect.y - ent.r;
      else ent.y = rect.y + rect.h + ent.r;
    }
    return true;
  }

  function resolveArenaAndBases(ent, ownerId, prevX, prevY, isFlying) {
    // Clamp to arena outer bounds
    ent.x = clamp(ent.x, ARENA_PAD + ent.r, WORLD_W - ARENA_PAD - ent.r);
    ent.y = clamp(ent.y, ARENA_PAD + ent.r, WORLD_H - ARENA_PAD - ent.r);

    if (isFlying) return; // Ragdolls soar over walls cleanly!

    for (const base of G.bases) {
      for (const w of base.walls) {
        resolveCircleRect(ent, w);
      }

      // One-way locked laser door: blocks intruders entering from OUTSIDE, always allows exiting so zero softlocks!
      if (base.locked && base.ownerId !== ownerId) {
        const wasInside = isInsideBase(prevX, prevY, base, 6);
        if (!wasInside) {
          let blocked = false;
          const pad = ent.r + 10;
          if (base.doorSide === 'top' && ent.x > base.doorMin - 8 && ent.x < base.doorMax + 8) {
            if (ent.y > base.y - pad && ent.y < base.y + 42) {
              ent.y = base.y - pad;
              blocked = true;
            }
          } else if (base.doorSide === 'bottom' && ent.x > base.doorMin - 8 && ent.x < base.doorMax + 8) {
            if (ent.y < base.y + base.h + pad && ent.y > base.y + base.h - 42) {
              ent.y = base.y + base.h + pad;
              blocked = true;
            }
          } else if (base.doorSide === 'left' && ent.y > base.doorMin - 8 && ent.y < base.doorMax + 8) {
            if (ent.x > base.x - pad && ent.x < base.x + 42) {
              ent.x = base.x - pad;
              blocked = true;
            }
          } else if (base.doorSide === 'right' && ent.y > base.doorMin - 8 && ent.y < base.doorMax + 8) {
            if (ent.x < base.x + base.w + pad && ent.x > base.x + base.w - 42) {
              ent.x = base.x + base.w + pad;
              blocked = true;
            }
          }

          if (blocked && ent.zapCd <= 0) {
            ent.zapCd = 0.55;
            spawnSparkBurst(ent.x, ent.y, 10, ['#ef4444', '#fca5a5', '#ffffff'], 90, 240);
            if (ownerId === 'player') {
              SFX.laserZap();
              haptic('warning');
              addShake(5);
              spawnPopup(ent.x, ent.y - 34, 'LOCKED! 🔒', '#f87171', 1.1);
            }
          }
        }
      }
    }
  }

  // ===== CONVEYOR BUY =====
  function buyConveyorItem(item) {
    const slot = findBestPlayerSlotFor(item.pet);
    if (slot.idx === -1) {
      spawnPopup(item.x, item.y - 36, 'SLOTS FULL!', '#fb923c', 1.0);
      SFX.laserZap();
      return false;
    }
    if (G.cash < item.cost) return false;

    G.cash -= item.cost;
    const idx = G.conveyorPets.indexOf(item);
    if (idx !== -1) G.conveyorPets.splice(idx, 1);

    G.dashingPets.push({
      pet: item.pet,
      x: item.x,
      y: item.y,
      targetBase: G.bases[0],
      slotIdx: slot.idx,
      replacedPet: slot.replaced,
      isRescue: false,
      speed: 520,
    });

    const def = PET_CATALOG[item.pet.typeId];
    const rar = RARITIES[def.rarity];
    spawnSparkBurst(item.x, item.y, 18, [rar.color, '#ffffff', '#fde047'], 110, 320);
    spawnPopup(item.x, item.y - 40, 'BOUGHT ' + def.shortName + '!', rar.color, 1.15);
    SFX.yoink();
    haptic('tap');
    updateHUD(true);
    return true;
  }

  // ===== UPDATE LOOP =====
  function updatePlayer(dt) {
    const p = G.player;
    const prevX = p.x;
    const prevY = p.y;

    if (p.slapCd > 0) p.slapCd = Math.max(0, p.slapCd - dt);
    if (p.slapAnim > 0) p.slapAnim = Math.max(0, p.slapAnim - dt);
    if (p.zapCd > 0) p.zapCd = Math.max(0, p.zapCd - dt);
    if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.squash = lerp(p.squash, 1, 1 - Math.exp(-14 * dt));

    if (p.stunTimer > 0) {
      p.stunTimer = Math.max(0, p.stunTimer - dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-6 * dt);
      p.vy *= Math.exp(-6 * dt);
      resolveArenaAndBases(p, 'player', prevX, prevY, false);
      return;
    }

    // Read movement input (keyboard + floating thumbstick)
    let ix = 0;
    let iy = 0;
    if (G.keys.KeyW || G.keys.ArrowUp) iy -= 1;
    if (G.keys.KeyS || G.keys.ArrowDown) iy += 1;
    if (G.keys.KeyA || G.keys.ArrowLeft) ix -= 1;
    if (G.keys.KeyD || G.keys.ArrowRight) ix += 1;

    if (ix !== 0 || iy !== 0) {
      const m = Math.hypot(ix, iy);
      ix /= m;
      iy /= m;
    } else if (G.stick.active) {
      ix = G.stick.dx;
      iy = G.stick.dy;
    }

    const spd = playerSpeed();
    const mag = Math.hypot(ix, iy);
    if (mag > 0.05) {
      p.vx = lerp(p.vx, ix * spd, 1 - Math.exp(-16 * dt));
      p.vy = lerp(p.vy, iy * spd, 1 - Math.exp(-16 * dt));
      p.facing = Math.atan2(iy, ix);
      if (Math.abs(ix) > 0.12) p.faceDir = ix < 0 ? -1 : 1;
      p.walkCycle += dt * (11 + mag * 4 + (G.speedLv - 1) * 0.6);
      p.stepDustTimer -= dt;
      if (p.stepDustTimer <= 0) {
        p.stepDustTimer = G.speedLv >= 3 ? 0.09 : 0.14;
        spawnDust(p.x - Math.cos(p.facing) * 14, p.y + 18, G.rebirths > 0 ? 'rgba(253, 224, 71, 0.55)' : 'rgba(203, 213, 225, 0.45)');
      }
    } else {
      p.vx *= Math.exp(-14 * dt);
      p.vy *= Math.exp(-14 * dt);
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    resolveArenaAndBases(p, 'player', prevX, prevY, false);

    // 1. Check Home Base LOCK PAD walk-over
    const home = G.bases[0];
    if (dist(p.x, p.y, home.lockPad.x, home.lockPad.y) < home.lockPad.r + p.r * 0.5) {
      if (!home.locked || home.doorTimer < 3) {
        home.locked = true;
        home.doorTimer = 18;
        SFX.laserLock();
        haptic('success');
        addZoomPunch(0.035);
        spawnShockwave(home.lockPad.x, home.lockPad.y, 130, '#22d3ee', 9);
        spawnPopup(home.lockPad.x, home.lockPad.y - 36, 'BASE LOCKED! 18s 🔒', '#67e8f9', 1.25);
        updateHUD(true);
      }
    }

    // 2. Check Home Base PEDESTAL COIN VACUUM & DROP-OFF
    const magR = playerMagnetRadius();
    for (let i = 0; i < home.pedestals.length; i++) {
      const ped = home.pedestals[i];
      const d = dist(p.x, p.y, ped.x, ped.y);

      // Vacuum cash pile!
      if (ped.cashPile >= 1 && d < magR) {
        const amt = ped.cashPile;
        ped.cashPile = 0;
        const coinNum = clamp(Math.ceil(Math.log10(amt + 10) * 5), 4, 24);
        spawnCoinFountain(ped.x, ped.y + 22, coinNum, amt, true);
      }
    }

    // If player is carrying a stolen Lucky God and crosses into Home Base -> AUTO SLAM DROP!
    if (p.carrying && isInsideBase(p.x, p.y, home, 2)) {
      const slot = findBestPlayerSlotFor(p.carrying);
      if (slot.idx !== -1) {
        const pet = p.carrying;
        p.carrying = null;
        p.carryFromBase = null;
        p.carryFromSlot = -1;
        placePetOnPlayerPedestal(pet, slot.idx, slot.replaced, true);
      } else {
        // All 6 slots full with equal/better pets -> instant cash-in sell!
        const val = Math.round(petCost(p.carrying) * 0.75 * rebirthMult());
        const carryDef = PET_CATALOG[p.carrying.typeId] || PET_CATALOG.duck;
        const carryRar = RARITIES[carryDef.rarity];
        const name = carryDef.shortName;
        p.carrying = null;
        p.carryFromBase = null;
        p.carryFromSlot = -1;
        spawnCoinFountain(p.x, p.y, 26, val, true);
        spawnPopup(p.x, p.y - 54, 'CASHED ' + name + ' +' + fmtMoney(val), '#4ade80', 1.25);
        SFX.drop();
        if (carryRar.tier >= 4) {
          if (!playCdnSfx('sfx_jackpot', 0.72)) SFX.rarityFanfare(carryRar.tier);
        }
        haptic('success');
      }
    }

    // 3. Check STEALING from any Rival's pedestal (instant YOINK!)
    if (!p.carrying) {
      for (let bIdx = 1; bIdx < G.bases.length; bIdx++) {
        const base = G.bases[bIdx];
        if (!isInsideBase(p.x, p.y, base, -10)) continue;
        for (let sIdx = 0; sIdx < base.pedestals.length; sIdx++) {
          const ped = base.pedestals[sIdx];
          if (!ped.pet) continue;
          if (dist(p.x, p.y, ped.x, ped.y) < 62) {
            const stolen = ped.pet;
            ped.pet = null;
            ped.cashPile = 0;
            p.carrying = stolen;
            p.carryFromBase = base;
            p.carryFromSlot = sIdx;
            p.squash = 1.25;

            const def = PET_CATALOG[stolen.typeId];
            const rar = RARITIES[def.rarity];
            SFX.yoink();
            if (rar.tier >= 4) {
              if (!playCdnSfx('sfx_jackpot', 0.72)) SFX.rarityFanfare(rar.tier);
            }
            haptic('success');
            addZoomPunch(rar.tier >= 4 ? 0.075 : 0.045);
            addShake(rar.tier >= 4 ? 10 : 6);
            if (rar.tier >= 4) triggerHitStop(0.08);
            spawnShockwave(ped.x, ped.y, 120, rar.color, 9);
            spawnSparkBurst(ped.x, ped.y, 20, [rar.color, '#ffffff', '#fef08a'], 120, 360);
            spawnPopup(ped.x, ped.y - 44, rar.tier >= 5 ? 'MYTHIC YOINK!! 🔥' : 'YOINK!! 🔥', rar.color, 1.4);

            // Enrage owner rival; stunned guards burst into enraged chase on wakeup
            const owner = G.rivals.find(r => r.base === base);
            if (owner) {
              owner.enraged = true;
              if (owner.stunTimer <= 0 && !owner.carrying) {
                owner.aiState = 'CHASE_PLAYER';
                owner.aiTimer = 12;
                const starterGrace = owner.id === 'rival_0' && !G.firstHeistDone ? 1.15 : 0.75;
                owner.slapCd = Math.max(owner.slapCd, starterGrace);
                owner.speechText = pick(['HEY!! STOP! 😡', 'MY LUCKY GOD!', 'GET BACK HERE!']);
                owner.speechTimer = 2.4;
              }
            }
            updateHUD(true);
            break;
          }
        }
        if (p.carrying) break;
      }
    }

    // 3b. Recover dropped stolen pet off the ground before owner reclaims it
    if (!p.carrying && G.droppedPets.length > 0) {
      for (let i = G.droppedPets.length - 1; i >= 0; i--) {
        const dp = G.droppedPets[i];
        if (dp.playerLock > 0) continue;
        if (dist(p.x, p.y, dp.x, dp.y) < 54) {
          G.droppedPets.splice(i, 1);
          p.carrying = dp.pet;
          p.carryFromBase = dp.fromBase;
          p.carryFromSlot = dp.fromSlot;
          p.squash = 1.22;
          SFX.yoink();
          haptic('success');
          spawnSparkBurst(dp.x, dp.y, 14, ['#fde047', '#ffffff', '#67e8f9'], 100, 280);
          spawnPopup(dp.x, dp.y - 42, 'RECOVERED! 🔥', '#fde047', 1.25);
          const owner = G.rivals.find(r => r.base === dp.fromBase);
          if (owner) {
            owner.enraged = true;
            if (owner.stunTimer <= 0 && !owner.carrying) {
              owner.aiState = 'CHASE_PLAYER';
              owner.aiTimer = 12;
              owner.slapCd = Math.max(owner.slapCd, 0.55);
            }
          }
          updateHUD(true);
          break;
        }
      }
    }

    // 4. Check CONVEYOR PROXIMITY BUY (0.32s hold ring so you never accidentally waste cash brushing past!)
    let nearConv = null;
    let nearDist = 92;
    if (!p.carrying) {
      for (const item of G.conveyorPets) {
        const d = dist(p.x, p.y, item.x, item.y);
        if (d < nearDist) {
          nearDist = d;
          nearConv = item;
        }
      }
    }
    if (nearConv && G.cash >= nearConv.cost && findBestPlayerSlotFor(nearConv.pet).idx !== -1) {
      if (p.buyTargetId === nearConv.id) {
        p.buyProgress += dt / 0.32;
        if (p.buyProgress >= 1) {
          p.buyTargetId = null;
          p.buyProgress = 0;
          buyConveyorItem(nearConv);
        }
      } else {
        p.buyTargetId = nearConv.id;
        p.buyProgress = 0.08;
      }
    } else {
      p.buyTargetId = null;
      p.buyProgress = 0;
    }
  }

  function updateBasesAndEconomy(dt) {
    const cfg = getCfg();
    const mult = rebirthMult();

    for (let i = 0; i < G.bases.length; i++) {
      const b = G.bases[i];

      // Laser Door Timers
      if (b.id === 'player') {
        if (b.locked) {
          b.doorTimer -= dt;
          if (b.doorTimer <= 0) {
            b.locked = false;
            b.doorTimer = 0;
            spawnPopup(b.doorCenter.x, b.doorCenter.y - 20, 'DOOR OPEN!', '#4ade80', 1.0);
          }
        }
      } else {
        b.doorTimer -= dt;
        if (b.doorTimer <= 0) {
          b.locked = !b.locked;
          b.doorTimer = b.locked ? 12 : clamp(cfg.doorOpenSeconds, 6, 24);
        }
      }

      // Pedestal cash generation every 1.0s
      for (const ped of b.pedestals) {
        if (ped.bounce > 0) ped.bounce = Math.max(0, ped.bounce - dt * 3.5);
        if (!ped.pet) continue;

        ped.incomeTick -= dt;
        if (ped.incomeTick <= 0) {
          ped.incomeTick += 1.0;
          if (b.id === 'player') {
            const inc = petRate(ped.pet, mult);
            ped.cashPile = Math.min(ped.cashPile + inc, inc * 120);
            ped.bounce = Math.max(ped.bounce, 0.35);
            spawnPopup(ped.x + rand(-14, 14), ped.y - 44, '+' + fmtMoney(inc), '#4ade80', 0.92, -52);
          } else {
            const rv = G.rivals.find(r => r.base === b);
            if (rv) rv.cash += petRate(ped.pet, 1) * 0.5;
          }
        }
      }
    }
  }

  function moveActorToward(actor, tx, ty, speed, dt) {
    const dx = tx - actor.x;
    const dy = ty - actor.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) {
      actor.vx *= 0.8;
      actor.vy *= 0.8;
      return true;
    }
    const nx = dx / d;
    const ny = dy / d;
    actor.vx = lerp(actor.vx, nx * speed, 1 - Math.exp(-10 * dt));
    actor.vy = lerp(actor.vy, ny * speed, 1 - Math.exp(-10 * dt));
    actor.facing = Math.atan2(ny, nx);
    if (Math.abs(nx) > 0.12) actor.faceDir = nx < 0 ? -1 : 1;
    actor.walkCycle += dt * 10;
    actor.x += actor.vx * dt;
    actor.y += actor.vy * dt;
    return false;
  }

  function steerToPoint(actor, destX, destY, speed, dt) {
    // Smart doorway routing if entering/exiting a base
    const curBase = G.bases.find(b => isInsideBase(actor.x, actor.y, b, -6));
    const dstBase = G.bases.find(b => isInsideBase(destX, destY, b, -6));

    if (curBase && curBase !== dstBase) {
      // Exit through current base's doorway first
      if (dist(actor.x, actor.y, curBase.doorOut.x, curBase.doorOut.y) > 48) {
        const dIn = dist(actor.x, actor.y, curBase.doorIn.x, curBase.doorIn.y);
        const target = dIn > 42 && isInsideBase(actor.x, actor.y, curBase, 24) ? curBase.doorIn : curBase.doorOut;
        moveActorToward(actor, target.x, target.y, speed, dt);
        return false;
      }
    }
    if (dstBase && curBase !== dstBase) {
      // Approach destination base's doorway before walking inside
      if (dist(actor.x, actor.y, dstBase.doorOut.x, dstBase.doorOut.y) > 58 &&
          dist(actor.x, actor.y, dstBase.doorIn.x, dstBase.doorIn.y) > 95) {
        moveActorToward(actor, dstBase.doorOut.x, dstBase.doorOut.y, speed, dt);
        return false;
      }
    }
    return moveActorToward(actor, destX, destY, speed, dt);
  }

  function updateRivals(dt) {
    const cfg = getCfg();
    const aggr = cfg.rivalAggression === 'chaos' ? 1.5 : cfg.rivalAggression === 'chill' ? 0.6 : 1.0;
    const home = G.bases[0];
    const p = G.player;

    if (G.raidCooldown > 0) G.raidCooldown -= dt * aggr;
    if (G.sirenCooldown > 0) G.sirenCooldown -= dt;

    let activeThief = null;

    for (const rv of G.rivals) {
      const prevX = rv.x;
      const prevY = rv.y;

      if (rv.slapCd > 0) rv.slapCd = Math.max(0, rv.slapCd - dt);
      if (rv.zapCd > 0) rv.zapCd = Math.max(0, rv.zapCd - dt);
      if (rv.hitFlash > 0) rv.hitFlash = Math.max(0, rv.hitFlash - dt);
      if (rv.speechTimer > 0) rv.speechTimer = Math.max(0, rv.speechTimer - dt);
      rv.squash = lerp(rv.squash, 1, 1 - Math.exp(-12 * dt));

      // Restock empty rival base so arena always has juicy targets!
      const occupied = rv.base.pedestals.filter(s => !!s.pet).length;
      if (occupied < 2) {
        rv.restockTimer += dt;
        if (rv.restockTimer > 8.5) {
          rv.restockTimer = 0;
          const empty = rv.base.pedestals.find(s => !s.pet);
          if (empty) {
            const tierPool = rv.id === 'rival_3'
              ? ['dragon', 'capybara', 'galaxy_cat']
              : rv.id === 'rival_2'
                ? ['shark', 'dragon', 'capybara']
                : ['frog', 'shark', 'dragon'];
            empty.pet = makePet(pick(tierPool), rollMutation(G.rebirths));
            empty.bounce = 1;
          }
        }
      } else {
        rv.restockTimer = 0;
      }

      // Ragdoll physics when slapped!
      if (rv.stunTimer > 0) {
        rv.stunTimer = Math.max(0, rv.stunTimer - dt);
        rv.x += rv.vx * dt;
        rv.y += rv.vy * dt;
        rv.ragdollZ += rv.ragdollVz * dt;
        rv.ragdollVz -= 1150 * dt;
        if (rv.ragdollZ <= 0) {
          rv.ragdollZ = 0;
          if (Math.abs(rv.ragdollVz) > 120) {
            rv.ragdollVz = -rv.ragdollVz * 0.44;
            rv.vx *= 0.62;
            rv.vy *= 0.62;
            spawnDust(rv.x, rv.y, 'rgba(255,255,255,0.65)');
          } else {
            rv.ragdollVz = 0;
            rv.vx *= Math.exp(-9 * dt);
            rv.vy *= Math.exp(-9 * dt);
          }
        }
        rv.ragdollAngle += rv.ragdollSpin * dt;
        rv.ragdollSpin *= Math.exp(-2.2 * dt);
        resolveArenaAndBases(rv, rv.id, prevX, prevY, rv.poise <= 0 && rv.ragdollZ > 8);
        if (rv.stunTimer <= 0) {
          rv.ragdollAngle = 0;
          rv.ragdollZ = 0;
          if (rv.poise <= 0) {
            rv.poise = rv.maxPoise;
            rv.poiseResetTimer = 0;
          }
          if (p.carrying && p.carryFromBase === rv.base && !rv.carrying) {
            rv.enraged = true;
            rv.aiState = 'CHASE_PLAYER';
            rv.aiTimer = 12;
            rv.slapCd = Math.max(rv.slapCd, 0.45);
            rv.speechText = pick(['GET BACK HERE!! 😡', 'MY LUCKY GOD!', 'NOT SO FAST!!']);
            rv.speechTimer = 2.0;
          } else {
            rv.enraged = false;
            rv.aiState = 'PATROL';
            rv.aiTimer = 1.2;
          }
        }
        continue;
      }

      if (rv.poise < rv.maxPoise && rv.poiseResetTimer > 0) {
        rv.poiseResetTimer -= dt;
        if (rv.poiseResetTimer <= 0) {
          rv.poise = rv.maxPoise;
        }
      }

      // Keep Rival 0 politely guarding in front of their Golden Dragon Egg until player completes first heist!
      if (rv.id === 'rival_0' && !G.firstHeistDone && rv.aiState !== 'CHASE_PLAYER') {
        const guardX = 395 + Math.sin(G.time * 1.6) * 32;
        const guardY = 995;
        moveActorToward(rv, guardX, guardY, 85, dt);
        resolveArenaAndBases(rv, rv.id, prevX, prevY, false);
        continue;
      }

      rv.aiTimer -= dt;
      const baseSpd = rivalBaseSpeed();

      // Enraged chase whenever player is fleeing with a pet from this rival's base
      if (p.carrying && p.carryFromBase === rv.base && !rv.carrying) {
        rv.enraged = true;
        if (rv.aiState !== 'CHASE_PLAYER') {
          rv.aiState = 'CHASE_PLAYER';
          rv.aiTimer = 12;
          rv.slapCd = Math.max(rv.slapCd, 0.5);
          rv.speechText = pick(['HEY!! STOP! 😡', 'MY LUCKY GOD!', 'GET BACK HERE!']);
          rv.speechTimer = 2.2;
        }
      }

      // Trigger RAID ON PLAYER if player base is open & has pets
      const playerPets = home.pedestals.filter(s => !!s.pet).length;
      const alreadyRaiding = G.rivals.some(r => r.aiState === 'RAID_PLAYER' || r.aiState === 'FLEE_HOME');
      if (
        G.firstHeistDone &&
        playerPets > 0 &&
        !home.locked &&
        G.raidCooldown <= 0 &&
        !alreadyRaiding &&
        rv.aiState === 'PATROL' &&
        !rv.carrying
      ) {
        const targetSlot = home.pedestals.findIndex(s => !!s.pet);
        if (targetSlot !== -1) {
          rv.aiState = 'RAID_PLAYER';
          rv.raidTargetBase = home;
          rv.raidSlotIdx = targetSlot;
          rv.aiTimer = 14;
          rv.speechText = 'HEHE MINE! 😈';
          rv.speechTimer = 2.6;
          G.raidCooldown = Math.max(11, 20 / aggr);
          showAlert('🚨 THIEF RAIDING YOUR BASE!', 'thief', 4.5);
          if (G.sirenCooldown <= 0) {
            G.sirenCooldown = 3.5;
            SFX.siren();
            haptic('warning');
          }
        }
      }

      // State Machine
      if (rv.aiState === 'CHASE_PLAYER') {
        if (p.carrying && p.carryFromBase === rv.base) {
          rv.enraged = true;
          const chaseSpd = baseSpd * ENRAGED_SPEED_MULT;
          steerToPoint(rv, p.x, p.y, chaseSpd, dt);

          rv.rageDustTimer -= dt;
          if (rv.rageDustTimer <= 0) {
            rv.rageDustTimer = 0.09;
            spawnDust(rv.x - Math.cos(rv.facing) * 14, rv.y + 18, 'rgba(239, 68, 68, 0.65)');
          }

          if (dist(rv.x, rv.y, p.x, p.y) < 64 && rv.slapCd <= 0) {
            // Enraged guard slaps player back and forces them to drop the stolen pet
            rv.slapCd = 1.4;
            rv.squash = 1.28;
            rv.enraged = false;
            const dropped = p.carrying;
            const fromBase = p.carryFromBase || rv.base;
            const fromSlot = p.carryFromSlot;
            p.carrying = null;
            p.carryFromBase = null;
            p.carryFromSlot = -1;

            const ang = Math.atan2(p.y - rv.y, p.x - rv.x);
            p.vx = Math.cos(ang) * 520;
            p.vy = Math.sin(ang) * 520;
            p.stunTimer = 0.4;
            p.hitFlash = 0.3;

            G.droppedPets.push({
              pet: dropped,
              x: p.x,
              y: p.y,
              z: 24,
              vx: -Math.cos(ang) * 105,
              vy: -Math.sin(ang) * 105,
              vz: 300,
              fromBase,
              fromSlot,
              playerLock: 0.68,
              reclaimDelay: 0.72,
              returnTimer: 2.1,
            });

            triggerHitStop(0.055);
            addShake(14);
            addZoomPunch(0.05);
            SFX.slap(true);
            playCdnSfx('sfx_slap', 0.72);
            haptic('error');
            spawnShockwave(p.x, p.y, 118, '#ef4444', 10);
            spawnSparkBurst(p.x, p.y, 18, ['#ef4444', '#fde047', '#ffffff'], 140, 360);
            spawnPopup(p.x, p.y - 46, 'DROPPED! 😱', '#f87171', 1.45);
            rv.speechText = pick(['MINE AGAIN! 😤', 'HANDS OFF!', 'DROPPED IT!']);
            rv.speechTimer = 1.8;
            rv.aiState = 'PATROL';
            rv.aiTimer = 1.6;
            updateHUD(true);
          }
        } else {
          rv.enraged = false;
          rv.aiState = 'PATROL';
          rv.aiTimer = 1.5;
        }
      } else if (rv.aiState === 'RAID_PLAYER') {
        activeThief = rv;
        if (home.locked && !isInsideBase(rv.x, rv.y, home, 10)) {
          rv.speechText = 'DRATS! LOCKED!';
          rv.speechTimer = 1.8;
          rv.aiState = 'PATROL';
          rv.aiTimer = 2.5;
        } else {
          const ped = home.pedestals[rv.raidSlotIdx];
          if (!ped || !ped.pet) {
            const alt = home.pedestals.findIndex(s => !!s.pet);
            if (alt === -1) {
              rv.aiState = 'PATROL';
            } else {
              rv.raidSlotIdx = alt;
            }
          } else {
            const arrived = steerToPoint(rv, ped.x, ped.y, baseSpd, dt);
            if (arrived || dist(rv.x, rv.y, ped.x, ped.y) < 42) {
              rv.carrying = ped.pet;
              rv.carryFromBase = home;
              rv.carryFromSlot = rv.raidSlotIdx;
              ped.pet = null;
              recomputeCashPerSec();
              rv.aiState = 'FLEE_HOME';
              rv.speechText = 'YOINKED!! 🏃‍♂️';
              rv.speechTimer = 3.0;
              showAlert('🚨 THIEF STOLE YOUR PET! SLAP THEM!', 'thief', 5.0);
              SFX.siren();
              haptic('warning');
              updateHUD(true);
            }
          }
        }
      } else if (rv.aiState === 'FLEE_HOME') {
        if (rv.carryFromBase === home) activeThief = rv;
        if (!rv.carrying) {
          rv.aiState = 'PATROL';
        } else {
          const fleeSpd = rv.carryFromBase === home
            ? thiefFleeSpeed()
            : Math.min(260, 175 + (G.speedLv - 1) * 10);
          const reached = steerToPoint(rv, rv.base.doorIn.x, rv.base.doorIn.y, fleeSpd, dt);
          if (reached || isInsideBase(rv.x, rv.y, rv.base, 24)) {
            const slot = rv.base.pedestals.findIndex(s => !s.pet);
            if (slot !== -1) {
              rv.base.pedestals[slot].pet = rv.carrying;
            } else {
              rv.base.pedestals[rv.base.pedestals.length - 1].pet = rv.carrying;
            }
            spawnPopup(rv.x, rv.y - 40, 'GOT AWAY! 😱', '#f87171', 1.25);
            if (rv.carryFromBase === home) {
              haptic('error');
              showAlert('😱 ' + rv.name + ' STOLE YOUR PET! RAID THEM BACK!', 'thief', 3.6);
            }
            rv.carrying = null;
            rv.carryFromBase = null;
            rv.carryFromSlot = -1;
            rv.aiState = 'PATROL';
            rv.aiTimer = 3.0;
            saveStateNow();
          }
        }
      } else if (rv.aiState === 'RAID_RIVAL') {
        const targetBase = rv.raidTargetBase;
        if (!targetBase || (targetBase.locked && !isInsideBase(rv.x, rv.y, targetBase, 10)) || rv.aiTimer <= 0) {
          rv.aiState = 'PATROL';
          rv.aiTimer = 2.0;
        } else {
          const ped = targetBase.pedestals[rv.raidSlotIdx];
          if (!ped || !ped.pet) {
            rv.aiState = 'PATROL';
          } else {
            const arrived = steerToPoint(rv, ped.x, ped.y, baseSpd * 0.92, dt);
            if (arrived || dist(rv.x, rv.y, ped.x, ped.y) < 42) {
              rv.carrying = ped.pet;
              rv.carryFromBase = targetBase;
              rv.carryFromSlot = rv.raidSlotIdx;
              ped.pet = null;
              rv.aiState = 'FLEE_HOME';
              rv.speechText = 'YOINK! 😈';
              rv.speechTimer = 2.0;
            }
          }
        }
      } else if (rv.aiState === 'BUY_CARPET') {
        const target = G.conveyorPets.find(c => c.id === rv.targetConveyorId);
        if (!target || rv.aiTimer <= 0) {
          rv.aiState = 'PATROL';
          rv.aiTimer = 2.0;
        } else {
          const reached = steerToPoint(rv, target.x, target.y, baseSpd * 0.95, dt);
          if (reached || dist(rv.x, rv.y, target.x, target.y) < 52) {
            const empty = rv.base.pedestals.findIndex(s => !s.pet);
            const cIdx = G.conveyorPets.indexOf(target);
            if (cIdx !== -1 && empty !== -1) {
              G.conveyorPets.splice(cIdx, 1);
              rv.carrying = target.pet;
              rv.carryFromBase = null;
              rv.carryFromSlot = -1;
              rv.aiState = 'FLEE_HOME';
              rv.speechText = 'NICE!! ✨';
              rv.speechTimer = 1.6;
            } else {
              rv.aiState = 'PATROL';
              rv.aiTimer = 2.0;
            }
          }
        }
      } else {
        // PATROL
        rv.enraged = false;
        const reached = steerToPoint(rv, rv.targetX, rv.targetY, baseSpd, dt);
        if (reached || rv.aiTimer <= 0) {
          rv.aiTimer = rand(2.2, 4.4);
          const hasEmpty = rv.base.pedestals.some(s => !s.pet);
          const roll = Math.random();
          if (hasEmpty && G.conveyorPets.length > 0 && roll < 0.42) {
            const candidate = pick(G.conveyorPets);
            rv.aiState = 'BUY_CARPET';
            rv.targetConveyorId = candidate.id;
            rv.aiTimer = 6.5;
          } else if (G.firstHeistDone && hasEmpty && roll < 0.62) {
            // Occasionally raid another unlocked rival base for lively arena chaos!
            const openRivals = G.bases.filter(b => b.id !== 'player' && b !== rv.base && !b.locked && b.pedestals.some(s => !!s.pet));
            if (openRivals.length) {
              const tb = pick(openRivals);
              const si = tb.pedestals.findIndex(s => !!s.pet);
              if (si !== -1) {
                rv.aiState = 'RAID_RIVAL';
                rv.raidTargetBase = tb;
                rv.raidSlotIdx = si;
                rv.aiTimer = 9;
              }
            }
          } else {
            // Patrol near own base or street
            const inBase = Math.random() < 0.55;
            if (inBase) {
              rv.targetX = rv.base.x + rand(80, rv.base.w - 80);
              rv.targetY = rv.base.y + rand(80, rv.base.h - 80);
            } else {
              rv.targetX = clamp(rv.base.doorOut.x + rand(-130, 130), ARENA_PAD + 60, WORLD_W - ARENA_PAD - 60);
              rv.targetY = clamp(rv.base.doorOut.y + rand(-130, 130), ARENA_PAD + 60, WORLD_H - ARENA_PAD - 60);
            }
          }
        }
      }

      resolveArenaAndBases(rv, rv.id, prevX, prevY, false);
    }

    // Keep red thief banner active while thief is actively stealing/fleeing
    if (activeThief && G.alertTimer <= 0.2) {
      showAlert('🚨 THIEF! SLAP ' + activeThief.name + '!', 'thief', 1.2);
    }
  }

  function updateConveyorAndEntities(dt) {
    // Spawn conveyor pets
    G.conveyorSpawnTimer -= dt;
    if (G.conveyorSpawnTimer <= 0) {
      G.conveyorSpawnTimer = 3.35;
      if (G.conveyorPets.length < 9) {
        spawnConveyorPet();
      }
    }

    for (let i = G.conveyorPets.length - 1; i >= 0; i--) {
      const item = G.conveyorPets[i];
      item.y += CONVEYOR.speed * dt;
      item.hopPhase += dt * 7.5;
      if (item.y > CONVEYOR.y + CONVEYOR.h - 14) {
        G.conveyorPets.splice(i, 1);
      }
    }

    // Dropped stolen pets bouncing on ground until recovered or returned to owner's pedestal
    for (let i = G.droppedPets.length - 1; i >= 0; i--) {
      const dp = G.droppedPets[i];
      dp.playerLock = Math.max(0, dp.playerLock - dt);
      dp.reclaimDelay = Math.max(0, dp.reclaimDelay - dt);
      dp.returnTimer -= dt;

      dp.x += dp.vx * dt;
      dp.y += dp.vy * dt;
      dp.vx *= Math.exp(-4.5 * dt);
      dp.vy *= Math.exp(-4.5 * dt);
      dp.z += dp.vz * dt;
      dp.vz -= 1180 * dt;
      if (dp.z <= 0) {
        dp.z = 0;
        if (Math.abs(dp.vz) > 90) {
          dp.vz = -dp.vz * 0.45;
          spawnDust(dp.x, dp.y + 8, 'rgba(254, 240, 138, 0.55)');
        } else {
          dp.vz = 0;
        }
      }
      dp.x = clamp(dp.x, ARENA_PAD + 28, WORLD_W - ARENA_PAD - 28);
      dp.y = clamp(dp.y, ARENA_PAD + 28, WORLD_H - ARENA_PAD - 28);
      const dummy = { x: dp.x, y: dp.y, r: 22 };
      for (const base of G.bases) {
        for (const w of base.walls) resolveCircleRect(dummy, w);
      }
      dp.x = dummy.x;
      dp.y = dummy.y;

      const owner = G.rivals.find(r => r.base === dp.fromBase);
      const ownerReclaimed = owner && owner.stunTimer <= 0 && dp.reclaimDelay <= 0 && dist(owner.x, owner.y, dp.x, dp.y) < 82;
      if (dp.returnTimer <= 0 || ownerReclaimed) {
        G.droppedPets.splice(i, 1);
        const base = dp.fromBase;
        let slotIdx = (dp.fromSlot >= 0 && base.pedestals[dp.fromSlot] && !base.pedestals[dp.fromSlot].pet)
          ? dp.fromSlot
          : base.pedestals.findIndex(s => !s.pet);
        if (slotIdx === -1) slotIdx = base.pedestals.length - 1;
        G.dashingPets.push({
          pet: dp.pet,
          x: dp.x,
          y: dp.y,
          targetBase: base,
          slotIdx,
          isRescue: false,
          isReturn: true,
          speed: 620,
        });
        spawnSparkBurst(dp.x, dp.y, 10, ['#f87171', '#fef08a'], 80, 220);
      }
    }

    // Bought / Rescued / Returned dashing pets flying smoothly to target pedestal
    for (let i = G.dashingPets.length - 1; i >= 0; i--) {
      const dp = G.dashingPets[i];
      const ped = dp.targetBase.pedestals[dp.slotIdx];
      const dx = ped.x - dp.x;
      const dy = ped.y - dp.y;
      const d = Math.hypot(dx, dy);
      if (d < 22) {
        G.dashingPets.splice(i, 1);
        if (dp.isReturn) {
          ped.pet = dp.pet;
          ped.bounce = 1;
          spawnShockwave(ped.x, ped.y, 96, '#f87171', 7);
          spawnPopup(ped.x, ped.y - 42, 'RETURNED!', '#f87171', 1.1);
        } else if (dp.isRescue) {
          ped.pet = dp.pet;
          ped.bounce = 1;
          recomputeCashPerSec();
          spawnShockwave(ped.x, ped.y, 110, '#4ade80', 8);
          spawnPopup(ped.x, ped.y - 44, 'SAVED! 🛡️', '#4ade80', 1.3);
          SFX.drop();
          updateHUD(true);
        } else {
          placePetOnPlayerPedestal(dp.pet, dp.slotIdx, dp.replacedPet, false);
        }
      } else {
        dp.x += (dx / d) * dp.speed * dt;
        dp.y += (dy / d) * dp.speed * dt;
        if (Math.random() < 0.35) {
          spawnDust(dp.x, dp.y + 8, dp.isReturn ? 'rgba(248, 113, 113, 0.7)' : 'rgba(103, 232, 249, 0.7)');
        }
      }
    }
  }

  function updateCoinsAndParticles(dt) {
    const p = G.player;

    if (G.coinComboTimer > 0) {
      G.coinComboTimer -= dt;
      if (G.coinComboTimer <= 0) G.coinCombo = 0;
    }

    for (let i = G.coins.length - 1; i >= 0; i--) {
      const c = G.coins[i];
      c.age += dt;
      c.spin += dt * 13;

      if (c.state === 'arc') {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vx *= Math.exp(-3.2 * dt);
        c.vy *= Math.exp(-3.2 * dt);
        c.z += c.vz * dt;
        c.vz -= 1280 * dt;
        if (c.z <= 0) {
          c.z = 0;
          if (Math.abs(c.vz) > 90) {
            c.vz = -c.vz * 0.48;
          } else {
            c.vz = 0;
          }
        }
        if (c.age >= c.delay) {
          c.state = 'magnet';
        }
      } else {
        const dx = p.x - c.x;
        const dy = (p.y - 10) - c.y;
        const d = Math.hypot(dx, dy);
        const spd = 760 + c.age * 520;
        if (d < 34) {
          G.cash += c.value;
          G.coins.splice(i, 1);

          // Pitch-escalating coin chime!
          if (G.time - G.lastCoinSfx > 0.042) {
            G.lastCoinSfx = G.time;
            SFX.coin(G.coinCombo);
            G.coinCombo = Math.min(PENTATONIC.length - 1, G.coinCombo + 1);
            G.coinComboTimer = 0.55;
            haptic('tap');
            if (ui.cashPill) {
              ui.cashPill.classList.add('pop');
              clearTimeout(ui.cashPill._t);
              ui.cashPill._t = setTimeout(() => ui.cashPill && ui.cashPill.classList.remove('pop'), 85);
            }
          }
          continue;
        }
        c.x += (dx / d) * spd * dt;
        c.y += (dy / d) * spd * dt;
        c.z = lerp(c.z, 18, 1 - Math.exp(-10 * dt));
      }
    }

    // Particles
    for (let i = G.particles.length - 1; i >= 0; i--) {
      const pt = G.particles[i];
      pt.age += dt;
      if (pt.age >= pt.life) {
        G.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind === 'confetti') {
        pt.vy += 420 * dt;
        pt.vx *= Math.exp(-1.5 * dt);
        pt.rot += pt.vrot * dt;
      } else if (pt.kind === 'spark') {
        pt.vx *= Math.exp(-5.5 * dt);
        pt.vy *= Math.exp(-5.5 * dt);
        pt.rot += pt.vrot * dt;
      } else {
        pt.vx *= Math.exp(-4 * dt);
        pt.vy *= Math.exp(-4 * dt);
      }
    }

    // Shockwaves
    for (let i = G.shockwaves.length - 1; i >= 0; i--) {
      const sw = G.shockwaves[i];
      sw.age += dt;
      if (sw.age >= sw.life) {
        G.shockwaves.splice(i, 1);
        continue;
      }
      const t = sw.age / sw.life;
      sw.r = lerp(14, sw.maxR, 1 - Math.pow(1 - t, 3));
    }

    // Floating Popups
    for (let i = G.popups.length - 1; i >= 0; i--) {
      const pop = G.popups[i];
      pop.age += dt;
      if (pop.age >= pop.life) {
        G.popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= Math.exp(-2.6 * dt);
    }
  }

  function updateCamera(dt) {
    const p = G.player;
    const lookX = clamp(p.vx * 0.14, -65, 65);
    const lookY = clamp(p.vy * 0.14, -65, 65);
    // Gentle bias toward conveyor on opening frame so player sees all 3 landmarks immediately
    const introBiasX = !G.firstHeistDone ? 45 : 0;
    const introBiasY = !G.firstHeistDone ? -55 : 0;

    const targetX = clamp(p.x + lookX + introBiasX, VIEW_W * 0.5, WORLD_W - VIEW_W * 0.5);
    const targetY = clamp(p.y + lookY + introBiasY, VIEW_H * 0.5 - 40, WORLD_H - VIEW_H * 0.5 + 80);

    G.camX = lerp(G.camX, targetX, 1 - Math.exp(-8.5 * dt));
    G.camY = lerp(G.camY, targetY, 1 - Math.exp(-8.5 * dt));

    // Spring-damped zoom punch
    const k = 150;
    const damp = 15;
    const force = (1 - G.camZoom) * k - G.camZoomVel * damp;
    G.camZoomVel += force * dt;
    G.camZoom += G.camZoomVel * dt;

    // Screen shake decay
    if (G.shakeMag > 0.1) {
      G.shakeX = (Math.random() * 2 - 1) * G.shakeMag;
      G.shakeY = (Math.random() * 2 - 1) * G.shakeMag;
      G.shakeMag *= Math.exp(-15 * dt);
    } else {
      G.shakeMag = 0;
      G.shakeX = 0;
      G.shakeY = 0;
    }
  }

  function step(dt) {
    G.time += dt;

    // Hit-stop freeze! World pauses while micro-shake vibrates for ultra-crispy impact!
    if (G.hitStop > 0) {
      G.hitStop = Math.max(0, G.hitStop - dt);
      G.shakeX = (Math.random() * 2 - 1) * Math.max(6, G.shakeMag);
      G.shakeY = (Math.random() * 2 - 1) * Math.max(6, G.shakeMag);
      return;
    }

    updatePlayer(dt);
    updateBasesAndEconomy(dt);
    updateRivals(dt);
    updateConveyorAndEntities(dt);
    updateCoinsAndParticles(dt);
    updateCamera(dt);

    // Smooth cash counter roll-up
    G.displayCash = lerp(G.displayCash, G.cash, 1 - Math.exp(-16 * dt));
    if (Math.abs(G.displayCash - G.cash) < 1) G.displayCash = G.cash;

    // Timers for banners & auto-save
    if (G.alertTimer > 0) {
      G.alertTimer -= dt;
      if (G.alertTimer <= 0 && ui.alertBanner) {
        ui.alertBanner.classList.add('hidden');
      }
    }
    if (G.shareToastTimer > 0) {
      G.shareToastTimer -= dt;
      if (G.shareToastTimer <= 0 && ui.heistShareToast) {
        ui.heistShareToast.classList.add('hidden');
      }
    }

    G.saveTimer += dt;
    if (G.saveTimer >= 5.0) {
      G.saveTimer = 0;
      saveStateNow();
    }

    updateHUD(false);
  }

  // ===== STYLIZED PROCEDURAL CANVAS ART =====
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

  function drawBadgePill(c, x, y, text, bg, border, textColor, fontSize) {
    c.save();
    c.font = '900 ' + (fontSize || 15) + 'px Fredoka, Nunito, system-ui, sans-serif';
    const tw = c.measureText(text).width;
    const pw = tw + 18;
    const ph = (fontSize || 15) + 10;
    roundRectPath(c, x - pw * 0.5, y - ph * 0.5, pw, ph, ph * 0.5);
    c.fillStyle = bg;
    c.fill();
    c.lineWidth = 2.5;
    c.strokeStyle = border;
    c.stroke();
    c.fillStyle = textColor || '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, x, y + 0.5);
    c.restore();
  }

  function drawLuckyGod(c, pet, x, y, scale, time, opts) {
    const def = PET_CATALOG[pet.typeId] || PET_CATALOG.duck;
    const rar = RARITIES[def.rarity];
    const s = scale || 1;
    const t = time || G.time;
    const phase = pet.bobPhase || 0;
    const bob = Math.sin(t * 5.2 + phase) * 3.5;
    const spriteImg = getReadySprite(PET_SPRITE_MAP[pet.typeId]);

    c.save();
    c.translate(x, y + bob);
    c.scale(s, s);

    // Crisp ground shadow beneath grounded pets
    if (spriteImg && !(opts && opts.noShadow)) {
      const shS = clamp(1 - bob / 42, 0.78, 1.08);
      c.fillStyle = 'rgba(5, 9, 22, 0.42)';
      c.beginPath();
      c.ellipse(0, 25 - bob * 0.6, 24 * shS, 9.5 * shS, 0, 0, Math.PI * 2);
      c.fill();
    }

    // Radiant glow / rarity aura beneath sprite or high-tier Lucky God
    if (spriteImg || rar.tier >= 3) {
      const pulse = 1 + Math.sin(t * 6 + phase) * 0.08;
      const auraR = (rar.tier >= 5 ? 42 : rar.tier >= 4 ? 38 : 34) * pulse;
      const aura = c.createRadialGradient(0, 4, 4, 0, 4, auraR);
      aura.addColorStop(0, rar.color + '88');
      aura.addColorStop(0.58, rar.glow + '38');
      aura.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = aura;
      c.beginPath();
      c.arc(0, 4, auraR, 0, Math.PI * 2);
      c.fill();
    }

    // Rainbow or Gold mutation aura ring
    if (pet.mutation === 'rainbow') {
      const hue = (t * 160) % 360;
      c.save();
      c.beginPath();
      c.arc(0, 0, (spriteImg ? 36 : 32) + Math.sin(t * 8) * 2.5, 0, Math.PI * 2);
      c.fillStyle = 'hsla(' + hue + ', 95%, 65%, 0.28)';
      c.fill();
      c.lineWidth = 3.5;
      c.strokeStyle = 'hsl(' + ((hue + 60) % 360) + ', 100%, 72%)';
      c.stroke();
      c.restore();
    } else if (pet.mutation === 'gold') {
      c.save();
      c.beginPath();
      c.arc(0, 0, (spriteImg ? 34 : 30) + Math.sin(t * 7) * 2, 0, Math.PI * 2);
      c.fillStyle = 'rgba(251, 191, 36, 0.28)';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = '#fde047';
      c.stroke();
      c.restore();
    }

    if (spriteImg) {
      const breath = Math.sin(t * 5.2 + phase);
      const sx = 1 + breath * 0.045;
      const sy = 1 - breath * 0.045;
      c.save();
      if (opts && opts.flipX) c.scale(opts.flipX, 1);
      c.scale(sx, sy);
      const targetSize = pet.typeId === 'egg_dragon' || pet.typeId === 'dragon' ? 74 : 78;
      drawSpriteFit(c, spriteImg, targetSize, -2);
      c.restore();
    } else {
    const goldTint = pet.mutation === 'gold';
    const rainHue = (t * 150) % 360;
    const rainTint = pet.mutation === 'rainbow';

    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = '#12172b';
    c.lineWidth = 3.2;

    if (pet.typeId === 'egg_dragon') {
      // Glowing Legendary Golden Dragon Egg with golden cracks & peeking crown!
      const grd = c.createRadialGradient(-8, -10, 4, 0, 2, 30);
      grd.addColorStop(0, '#fef9c3');
      grd.addColorStop(0.55, '#fbbf24');
      grd.addColorStop(1, '#b45309');
      c.beginPath();
      c.moveTo(0, -28);
      c.bezierCurveTo(20, -26, 25, 2, 20, 18);
      c.bezierCurveTo(15, 28, -15, 28, -20, 18);
      c.bezierCurveTo(-25, 2, -20, -26, 0, -28);
      c.fillStyle = grd;
      c.fill();
      c.stroke();

      // Glowing emerald dragon-crack across middle
      c.beginPath();
      c.moveTo(-19, -2);
      c.lineTo(-9, -8);
      c.lineTo(0, 2);
      c.lineTo(10, -7);
      c.lineTo(19, 0);
      c.strokeStyle = '#4ade80';
      c.lineWidth = 3.5;
      c.stroke();

      // Cute dragon eyes peeking out of the glowing crack!
      c.fillStyle = '#052e16';
      c.beginPath();
      c.arc(-7, 6, 3.2, 0, Math.PI * 2);
      c.arc(7, 6, 3.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(-8, 5, 1.3, 0, Math.PI * 2);
      c.arc(6, 5, 1.3, 0, Math.PI * 2);
      c.fill();

      // Little dragon crown on top of egg
      c.fillStyle = '#fef08a';
      c.strokeStyle = '#12172b';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-10, -23);
      c.lineTo(-12, -34);
      c.lineTo(-4, -28);
      c.lineTo(0, -37);
      c.lineTo(4, -28);
      c.lineTo(12, -34);
      c.lineTo(10, -23);
      c.closePath();
      c.fill();
      c.stroke();

      // Specular highlight
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.beginPath();
      c.ellipse(-8, -13, 4, 8, -0.35, 0, Math.PI * 2);
      c.fill();
    } else if (pet.typeId === 'duck') {
      // COMMON: Duck Bot
      const bodyCol = rainTint ? 'hsl(' + rainHue + ',95%,62%)' : (goldTint ? '#fde047' : '#facc15');
      // Antenna
      c.beginPath();
      c.moveTo(0, -20);
      c.lineTo(0, -30);
      c.stroke();
      c.fillStyle = '#38bdf8';
      c.beginPath();
      c.arc(0, -32, 4, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Body
      c.fillStyle = bodyCol;
      c.beginPath();
      c.ellipse(0, 7, 21, 16, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Head
      c.beginPath();
      c.arc(0, -10, 15, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Cyber visor
      c.fillStyle = '#0ea5e9';
      roundRectPath(c, -12, -16, 24, 9, 4);
      c.fill();
      c.stroke();
      c.fillStyle = '#bae6fd';
      c.fillRect(-8, -14, 10, 3);
      // Orange bill
      c.fillStyle = '#fb923c';
      c.beginPath();
      c.ellipse(0, -3, 9, 4.5, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Metal wing
      c.fillStyle = '#94a3b8';
      c.beginPath();
      c.ellipse(-16, 7, 6, 9, 0.3, 0, Math.PI * 2);
      c.ellipse(16, 7, 6, 9, -0.3, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else if (pet.typeId === 'frog') {
      // RARE: Cyber Frog
      const bodyCol = rainTint ? 'hsl(' + rainHue + ',90%,58%)' : (goldTint ? '#fbbf24' : '#4ade80');
      // Chubby body
      c.fillStyle = bodyCol;
      c.beginPath();
      c.ellipse(0, 4, 22, 18, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Belly core
      c.fillStyle = '#bbf7d0';
      c.beginPath();
      c.ellipse(0, 10, 13, 9, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#22d3ee';
      c.beginPath();
      c.arc(0, 10, 4.5, 0, Math.PI * 2);
      c.fill();
      // Eye bumps
      c.fillStyle = bodyCol;
      c.beginPath();
      c.arc(-11, -14, 9, 0, Math.PI * 2);
      c.arc(11, -14, 9, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Cyber sunglasses
      c.fillStyle = '#0284c7';
      roundRectPath(c, -19, -18, 16, 10, 3);
      c.fill();
      c.stroke();
      roundRectPath(c, 3, -18, 16, 10, 3);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(-3, -14);
      c.lineTo(3, -14);
      c.stroke();
      // Smile
      c.beginPath();
      c.arc(0, -1, 10, 0.15, Math.PI - 0.15);
      c.stroke();
    } else if (pet.typeId === 'shark') {
      // EPIC: Laser Shark
      const bodyCol = rainTint ? 'hsl(' + rainHue + ',88%,60%)' : (goldTint ? '#f59e0b' : '#6366f1');
      // Dorsal fin
      c.fillStyle = bodyCol;
      c.beginPath();
      c.moveTo(-4, -18);
      c.lineTo(6, -34);
      c.lineTo(13, -15);
      c.closePath();
      c.fill();
      c.stroke();
      // Chunky shark body
      c.beginPath();
      c.ellipse(0, 2, 24, 19, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // White belly
      c.fillStyle = '#e0e7ff';
      c.beginPath();
      c.ellipse(0, 9, 17, 10, 0, 0, Math.PI * 2);
      c.fill();
      // Cheeky toothy grin
      c.fillStyle = '#1e1b4b';
      c.beginPath();
      c.arc(0, 4, 12, 0.05, Math.PI - 0.05);
      c.fill();
      c.fillStyle = '#ffffff';
      for (let tx = -7; tx <= 7; tx += 7) {
        c.beginPath();
        c.moveTo(tx - 3, 4);
        c.lineTo(tx, 10);
        c.lineTo(tx + 3, 4);
        c.fill();
      }
      // Eyes
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(-9, -6, 4.5, 0, Math.PI * 2);
      c.arc(9, -6, 4.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#0f172a';
      c.beginPath();
      c.arc(-8, -6, 2.2, 0, Math.PI * 2);
      c.arc(10, -6, 2.2, 0, Math.PI * 2);
      c.fill();
      // Head Laser Cannon!
      c.fillStyle = '#e879f9';
      roundRectPath(c, -8, -24, 18, 9, 3);
      c.fill();
      c.stroke();
      c.fillStyle = '#fdf4ff';
      c.beginPath();
      c.arc(11, -19.5, 3.8 + Math.sin(t * 14) * 1.2, 0, Math.PI * 2);
      c.fill();
    } else if (pet.typeId === 'dragon') {
      // LEGENDARY: Gold Dragon
      const wingFlap = Math.sin(t * 11) * 5;
      const bodyCol = rainTint ? 'hsl(' + rainHue + ',95%,60%)' : '#fbbf24';
      // Wings
      c.fillStyle = '#f97316';
      c.beginPath();
      c.moveTo(-14, 0);
      c.lineTo(-32, -14 + wingFlap);
      c.lineTo(-24, 10 + wingFlap * 0.5);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(14, 0);
      c.lineTo(32, -14 + wingFlap);
      c.lineTo(24, 10 + wingFlap * 0.5);
      c.closePath();
      c.fill();
      c.stroke();
      // Horns
      c.fillStyle = '#fef08a';
      c.beginPath();
      c.moveTo(-10, -16);
      c.lineTo(-17, -31);
      c.lineTo(-4, -20);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(10, -16);
      c.lineTo(17, -31);
      c.lineTo(4, -20);
      c.closePath();
      c.fill();
      c.stroke();
      // Body + Head
      c.fillStyle = bodyCol;
      c.beginPath();
      c.ellipse(0, 6, 19, 17, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#ef4444';
      c.beginPath();
      c.ellipse(0, 10, 11, 10, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = bodyCol;
      c.beginPath();
      c.arc(0, -9, 15, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Fierce cute eyes
      c.fillStyle = '#10b981';
      c.beginPath();
      c.arc(-6, -10, 4, 0, Math.PI * 2);
      c.arc(6, -10, 4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(-7, -11, 1.5, 0, Math.PI * 2);
      c.arc(5, -11, 1.5, 0, Math.PI * 2);
      c.fill();
    } else if (pet.typeId === 'capybara') {
      // MYTHIC: Rainbow Capybara with tangerine on head!
      const h1 = (t * 130) % 360;
      const grd = c.createLinearGradient(-22, -20, 22, 20);
      grd.addColorStop(0, 'hsl(' + h1 + ', 95%, 68%)');
      grd.addColorStop(0.5, 'hsl(' + ((h1 + 110) % 360) + ', 95%, 68%)');
      grd.addColorStop(1, 'hsl(' + ((h1 + 220) % 360) + ', 95%, 68%)');
      // Floating halo
      c.strokeStyle = '#fef08a';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(0, -34, 15, 4.5, 0, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = '#12172b';
      c.lineWidth = 3.2;
      // Round ears
      c.fillStyle = grd;
      c.beginPath();
      c.arc(-14, -16, 6, 0, Math.PI * 2);
      c.arc(14, -16, 6, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Chunky chill body
      roundRectPath(c, -22, -16, 44, 38, 17);
      c.fillStyle = grd;
      c.fill();
      c.stroke();
      // Snout
      c.fillStyle = 'rgba(255,255,255,0.4)';
      roundRectPath(c, -11, -3, 22, 14, 7);
      c.fill();
      // Chill smug eyes (- -)
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-12, -7);
      c.lineTo(-5, -7);
      c.moveTo(5, -7);
      c.lineTo(12, -7);
      c.stroke();
      // Nose
      c.fillStyle = '#12172b';
      c.beginPath();
      c.ellipse(0, 2, 4, 2.5, 0, 0, Math.PI * 2);
      c.fill();
      // Iconic Orange Tangerine on head!
      c.fillStyle = '#fb923c';
      c.beginPath();
      c.arc(0, -21, 7.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#4ade80';
      c.beginPath();
      c.ellipse(4, -27, 4, 2, -0.5, 0, Math.PI * 2);
      c.fill();
    } else {
      // SECRET: Galaxy Cat
      // Orbiting Saturn Ring (back)
      c.save();
      c.rotate(Math.sin(t * 2.5) * 0.2);
      c.strokeStyle = '#38bdf8';
      c.lineWidth = 3.5;
      c.beginPath();
      c.ellipse(0, 6, 33, 10, 0, Math.PI, Math.PI * 2);
      c.stroke();
      c.restore();

      const grd = c.createRadialGradient(-6, -8, 4, 0, 4, 28);
      grd.addColorStop(0, '#c084fc');
      grd.addColorStop(0.5, '#4338ca');
      grd.addColorStop(1, '#1e1b4b');
      // Cat ears
      c.fillStyle = grd;
      c.beginPath();
      c.moveTo(-16, -8);
      c.lineTo(-19, -29);
      c.lineTo(-3, -17);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(16, -8);
      c.lineTo(19, -29);
      c.lineTo(3, -17);
      c.closePath();
      c.fill();
      c.stroke();
      // Inner neon cyan ears
      c.fillStyle = '#22d3ee';
      c.beginPath();
      c.moveTo(-14, -12);
      c.lineTo(-15, -23);
      c.lineTo(-7, -16);
      c.closePath();
      c.moveTo(14, -12);
      c.lineTo(15, -23);
      c.lineTo(7, -16);
      c.closePath();
      c.fill();
      // Cosmic head & body
      c.fillStyle = grd;
      c.beginPath();
      c.ellipse(0, 4, 22, 20, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Twinkling stars on fur
      c.fillStyle = '#fef08a';
      c.fillRect(-10, 8, 3, 3);
      c.fillRect(8, 11, 2.5, 2.5);
      c.fillRect(0, -10, 3, 3);
      // Glowing cyan cat eyes
      c.fillStyle = '#67e8f9';
      c.beginPath();
      c.arc(-8, -2, 4.5, 0, Math.PI * 2);
      c.arc(8, -2, 4.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(-9, -3, 1.6, 0, Math.PI * 2);
      c.arc(7, -3, 1.6, 0, Math.PI * 2);
      c.fill();
      // Front Saturn ring arc
      c.save();
      c.rotate(Math.sin(t * 2.5) * 0.2);
      c.strokeStyle = '#e879f9';
      c.lineWidth = 3.5;
      c.beginPath();
      c.ellipse(0, 6, 33, 10, 0, 0, Math.PI);
      c.stroke();
      c.restore();
    }
    }

    // Orbiting sparkles for Legendary/Mythic/Secret
    if (rar.tier >= 4) {
      const spCount = rar.tier >= 5 ? 4 : 2;
      for (let i = 0; i < spCount; i++) {
        const a = t * 3.2 + (i * Math.PI * 2) / spCount;
        const sx = Math.cos(a) * 28;
        const sy = Math.sin(a) * 18 - 6;
        c.fillStyle = i % 2 === 0 ? '#fef08a' : rar.color;
        c.beginPath();
        c.arc(sx, sy, 3.2, 0, Math.PI * 2);
        c.fill();
      }
    }

    c.restore();
  }

  function drawCharacter(c, opts) {
    const {
      x, y, color, facing, faceDir, speedRatio, walkCycle, squash, carrying, isPlayer,
      hat, ragdollZ, ragdollAngle, stunned, hitFlash, name, speechText,
      crownAura, slapAnim, slapAngle, slapHitRange,
    } = opts;

    const charSprite = getReadySprite(isPlayer ? 'hero_slap' : 'guard_rival');
    const moveFactor = stunned ? 0 : (typeof speedRatio === 'number' ? speedRatio : 1);
    const bob = stunned ? 0 : Math.abs(Math.sin(walkCycle)) * (charSprite ? 6.5 : 5.5) * moveFactor;
    const tilt = stunned ? ragdollAngle : Math.sin(walkCycle) * 0.08 * moveFactor;
    const walkStretch = stunned ? 0 : Math.sin(walkCycle * 2) * 0.07 * moveFactor;
    const idleBreath = stunned ? 0 : Math.sin(G.time * 4.2 + (isPlayer ? 0 : 1.7)) * 0.025 * (1 - moveFactor);
    const flipX = faceDir || (Math.cos(facing) < -0.05 ? -1 : 1);
    const z = ragdollZ || 0;

    c.save();
    c.translate(x, y);

    // Crisp ground shadow
    const shScale = clamp(1 - z / 280, 0.4, 1);
    c.fillStyle = 'rgba(5, 9, 22, 0.48)';
    c.beginPath();
    c.ellipse(0, 22, (charSprite ? 28 : 24) * shScale, (charSprite ? 12 : 11) * shScale, 0, 0, Math.PI * 2);
    c.fill();

    // Subtle identity/rarity ground aura beneath character sprites
    if (charSprite) {
      c.save();
      const auraCol = isPlayer ? (crownAura ? '#fde047' : '#22d3ee') : (opts.enraged || opts.angry ? '#ef4444' : color);
      const pulse = 1 + Math.sin(G.time * (opts.enraged ? 14 : opts.angry ? 10 : 5)) * (opts.enraged ? 0.12 : 0.07);
      c.globalAlpha = isPlayer ? 0.34 : (opts.enraged ? 0.56 : opts.angry ? 0.42 : 0.28);
      c.fillStyle = auraCol;
      c.beginPath();
      c.ellipse(0, 21, 31 * pulse * shScale, 13 * pulse * shScale, 0, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = opts.enraged ? 0.95 : 0.78;
      c.strokeStyle = auraCol;
      c.lineWidth = opts.enraged ? 4 : 2.6;
      c.beginPath();
      c.ellipse(0, 21, 31 * pulse * shScale, 13 * pulse * shScale, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // Enraged red sprint ring on ground
    if (opts.enraged) {
      c.save();
      const ragePulse = 1 + Math.sin(G.time * 16) * 0.12;
      c.strokeStyle = 'rgba(239, 68, 68, 0.92)';
      c.lineWidth = 4.5;
      c.beginPath();
      c.ellipse(0, 21, 40 * ragePulse * shScale, 17 * ragePulse * shScale, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // Rebirth golden crown aura ring under player!
    if (crownAura) {
      c.save();
      const pulse = 1 + Math.sin(G.time * 6) * 0.08;
      c.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(0, 20, 36 * pulse, 16 * pulse, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // Slap sweep arc + giant comic slap hand!
    if (slapAnim > 0) {
      const pNorm = 1 - slapAnim / 0.24;
      const sweepStart = slapAngle - 1.15;
      const sweepEnd = slapAngle + 1.15;
      const handAng = lerp(sweepStart, sweepEnd, Math.min(1, pNorm * 1.45));
      const arcR = Math.min(130, (slapHitRange || 140) * 0.72);

      c.save();
      c.globalAlpha = clamp(1 - pNorm * 0.85, 0, 1);
      c.strokeStyle = '#fef08a';
      c.lineWidth = 22 * (1 - pNorm * 0.5);
      c.lineCap = 'round';
      c.beginPath();
      c.arc(0, 0, arcR * 0.78, sweepStart, handAng);
      c.stroke();

      c.strokeStyle = '#fb923c';
      c.lineWidth = 9 * (1 - pNorm * 0.5);
      c.beginPath();
      c.arc(0, 0, arcR * 0.86, sweepStart + 0.15, handAng);
      c.stroke();

      // Giant glossy cartoon slap glove!
      const hx = Math.cos(handAng) * arcR;
      const hy = Math.sin(handAng) * arcR;
      c.translate(hx, hy);
      c.rotate(handAng + Math.PI * 0.5);
      const handScale = 1 + (G.slapLv - 1) * 0.09;
      c.scale(handScale, handScale);
      c.fillStyle = '#ffffff';
      c.strokeStyle = '#101528';
      c.lineWidth = 3.5;
      roundRectPath(c, -16, -14, 32, 26, 10);
      c.fill();
      c.stroke();
      // Fingers
      for (let f = -11; f <= 11; f += 7.2) {
        roundRectPath(c, f - 3.5, -26, 7, 15, 3.5);
        c.fill();
        c.stroke();
      }
      c.restore();
    }

    // Body transform (lift for jump/ragdoll + squash & stretch)
    c.save();
    c.translate(0, -bob - z);
    c.rotate(tilt);
    const sx = (squash || 1) + walkStretch + idleBreath;
    const sy = Math.max(0.7, 2 - sx);

    if (charSprite) {
      c.save();
      c.scale(sx * flipX, sy);
      const spriteSize = isPlayer ? 92 : 88;
      if (opts.enraged) {
        c.shadowColor = '#ef4444';
        c.shadowBlur = 22;
        drawSpriteFit(c, charSprite, spriteSize, -12);
        c.shadowBlur = 10;
      }
      drawSpriteFit(c, charSprite, spriteSize, -12);
      c.shadowBlur = 0;
      if (hitFlash > 0) {
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = clamp(hitFlash * 3.5, 0, 0.85);
        drawSpriteFit(c, charSprite, spriteSize, -12);
      }
      c.restore();

      if (isPlayer && crownAura) {
        c.fillStyle = '#fde047';
        c.strokeStyle = '#78350f';
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(-14, -42);
        c.lineTo(-16, -57);
        c.lineTo(-6, -49);
        c.lineTo(0, -60);
        c.lineTo(6, -49);
        c.lineTo(16, -57);
        c.lineTo(14, -42);
        c.closePath();
        c.fill();
        c.stroke();
      }

      if (stunned) {
        for (let i = 0; i < 3; i++) {
          const a = G.time * 9 + (i * Math.PI * 2) / 3;
          c.fillStyle = '#fde047';
          c.beginPath();
          c.arc(Math.cos(a) * 26, -46 + Math.sin(a) * 7, 4.5, 0, Math.PI * 2);
          c.fill();
        }
      }
    } else {
    c.scale(sx, sy);

    // Little swinging feet
    const footOff = stunned ? 0 : Math.sin(walkCycle) * 7;
    c.fillStyle = '#1e293b';
    c.strokeStyle = '#0f172a';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(-10, 18 + footOff * 0.5, 7, 5, 0, 0, Math.PI * 2);
    c.ellipse(10, 18 - footOff * 0.5, 7, 5, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Chunky chibi-bean body
    const bodyColor = hitFlash > 0 ? '#ffffff' : color;
    if (opts.enraged) {
      c.save();
      c.strokeStyle = '#ef4444';
      c.lineWidth = 9;
      c.shadowColor = '#ef4444';
      c.shadowBlur = 16;
      roundRectPath(c, -22, -24, 44, 44, 20);
      c.stroke();
      c.restore();
    }
    c.fillStyle = bodyColor;
    c.strokeStyle = opts.enraged ? '#ef4444' : '#101528';
    c.lineWidth = opts.enraged ? 4.5 : 3.8;
    roundRectPath(c, -22, -24, 44, 44, 20);
    c.fill();
    c.stroke();

    // Glossy 3D highlight crescent
    c.fillStyle = 'rgba(255, 255, 255, 0.34)';
    c.beginPath();
    c.ellipse(-8, -14, 9, 5, -0.4, 0, Math.PI * 2);
    c.fill();

    // Arms (raised overhead when carrying!)
    c.fillStyle = bodyColor;
    c.lineWidth = 3.2;
    if (carrying) {
      c.beginPath();
      c.ellipse(-20, -24, 7, 11, -0.3, 0, Math.PI * 2);
      c.ellipse(20, -24, 7, 11, 0.3, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else {
      c.beginPath();
      c.ellipse(-24, 2 + footOff * 0.4, 6.5, 9, 0.25, 0, Math.PI * 2);
      c.ellipse(24, 2 - footOff * 0.4, 6.5, 9, -0.25, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    // Expressive Face looking in movement direction
    const lookX = Math.cos(facing) * 5.5;
    const lookY = Math.sin(facing) * 3.5;

    if (stunned) {
      // Spiral/X dizzy cartoon eyes!
      c.strokeStyle = '#101528';
      c.lineWidth = 3;
      [-8, 8].forEach(ex => {
        c.beginPath();
        c.moveTo(ex - 4, -8);
        c.lineTo(ex + 4, 0);
        c.moveTo(ex + 4, -8);
        c.lineTo(ex - 4, 0);
        c.stroke();
      });
      c.fillStyle = '#ef4444';
      c.beginPath();
      c.arc(0, 8, 5, 0, Math.PI * 2);
      c.fill();
    } else {
      // Big expressive cartoon eyes
      c.fillStyle = '#ffffff';
      c.strokeStyle = '#101528';
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(-8 + lookX * 0.5, -5 + lookY * 0.4, 6.2, 0, Math.PI * 2);
      c.arc(8 + lookX * 0.5, -5 + lookY * 0.4, 6.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.fillStyle = '#0f172a';
      c.beginPath();
      c.arc(-8 + lookX * 0.85, -5 + lookY * 0.7, 3.1, 0, Math.PI * 2);
      c.arc(8 + lookX * 0.85, -5 + lookY * 0.7, 3.1, 0, Math.PI * 2);
      c.fill();

      // Eye shine
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(-9.2 + lookX * 0.85, -6.5 + lookY * 0.7, 1.3, 0, Math.PI * 2);
      c.arc(6.8 + lookX * 0.85, -6.5 + lookY * 0.7, 1.3, 0, Math.PI * 2);
      c.fill();

      // Angry brows if chasing/raiding, happy grin otherwise
      if (opts.angry) {
        c.strokeStyle = '#101528';
        c.lineWidth = 3.2;
        c.beginPath();
        c.moveTo(-14, -14);
        c.lineTo(-4, -10);
        c.moveTo(14, -14);
        c.lineTo(4, -10);
        c.stroke();
      } else {
        c.strokeStyle = '#101528';
        c.lineWidth = 2.6;
        c.beginPath();
        c.arc(lookX * 0.4, 4 + lookY * 0.3, 5.5, 0.2, Math.PI - 0.2);
        c.stroke();
      }
    }

    // Accessories / Hats
    if (isPlayer) {
      if (crownAura) {
        // Golden Rebirth Crown!
        c.fillStyle = '#fde047';
        c.strokeStyle = '#78350f';
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(-14, -22);
        c.lineTo(-16, -37);
        c.lineTo(-6, -29);
        c.lineTo(0, -40);
        c.lineTo(6, -29);
        c.lineTo(16, -37);
        c.lineTo(14, -22);
        c.closePath();
        c.fill();
        c.stroke();
      } else {
        // Sleek Cyan Arcade Headband
        c.fillStyle = '#fef08a';
        c.strokeStyle = '#101528';
        c.lineWidth = 2.4;
        roundRectPath(c, -21, -21, 42, 7, 3.5);
        c.fill();
        c.stroke();
      }
    } else if (hat === 'propeller') {
      c.fillStyle = '#ef4444';
      c.strokeStyle = '#101528';
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(0, -22, 13, Math.PI, 0);
      c.fill();
      c.stroke();
      const spinW = Math.max(3, Math.abs(Math.cos(G.time * 16)) * 18);
      c.fillStyle = '#fde047';
      c.fillRect(-spinW, -37, spinW * 2, 4);
    } else if (hat === 'chef') {
      c.fillStyle = '#ffffff';
      c.strokeStyle = '#101528';
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(-7, -30, 8, 0, Math.PI * 2);
      c.arc(7, -30, 8, 0, Math.PI * 2);
      c.arc(0, -34, 9, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillRect(-13, -27, 26, 7);
    } else if (hat === 'shades') {
      c.fillStyle = '#0f172a';
      roundRectPath(c, -17, -11, 15, 9, 3);
      c.fill();
      roundRectPath(c, 2, -11, 15, 9, 3);
      c.fill();
      c.fillStyle = '#38bdf8';
      c.fillRect(-14, -9, 5, 3);
      c.fillRect(5, -9, 5, 3);
    } else if (hat === 'crown') {
      c.fillStyle = '#fbbf24';
      c.strokeStyle = '#101528';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-12, -22);
      c.lineTo(-13, -34);
      c.lineTo(-4, -27);
      c.lineTo(0, -36);
      c.lineTo(4, -27);
      c.lineTo(13, -34);
      c.lineTo(12, -22);
      c.closePath();
      c.fill();
      c.stroke();
    }

    // Orbiting dizzy stars when stunned!
    if (stunned) {
      for (let i = 0; i < 3; i++) {
        const a = G.time * 9 + (i * Math.PI * 2) / 3;
        c.fillStyle = '#fde047';
        c.beginPath();
        c.arc(Math.cos(a) * 24, -32 + Math.sin(a) * 7, 4.5, 0, Math.PI * 2);
        c.fill();
      }
    }
    }

    c.restore(); // end body transform

    // Hoisted Lucky God overhead!
    if (carrying) {
      const carryY = charSprite ? -74 - bob - z : -56 - bob - z;
      drawLuckyGod(c, carrying, 0, carryY, 0.94, G.time, { noShadow: true, flipX });
    }

    const headTop = charSprite ? -62 : -46;
    const carryOff = carrying ? (charSprite ? 58 : 44) : 0;

    // Enraged comic indicator
    if (opts.enraged) {
      const rPop = 1 + Math.sin(G.time * 18) * 0.14;
      c.save();
      c.translate(28, headTop + 14 - z - carryOff);
      c.scale(rPop, rPop);
      c.font = '900 22px Fredoka, Nunito, system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('💢', 0, 0);
      c.restore();
    }

    // Name tag (for rivals)
    if (name) {
      drawBadgePill(
        c,
        0,
        headTop - z - carryOff,
        opts.enraged ? '😡 ' + name : name,
        opts.enraged ? 'rgba(153, 27, 27, 0.94)' : 'rgba(15, 23, 49, 0.85)',
        opts.enraged ? '#ef4444' : color,
        '#ffffff',
        12
      );
    }

    // Guard poise pips for tough bases 2-4
    if (opts.poiseActive && opts.maxPoise > 1) {
      const pipY = headTop - 19 - z - carryOff;
      const gap = 15;
      const startX = -((opts.maxPoise - 1) * gap) * 0.5;
      for (let i = 0; i < opts.maxPoise; i++) {
        const filled = i < opts.poise;
        c.fillStyle = filled ? '#38bdf8' : 'rgba(15, 23, 42, 0.85)';
        c.strokeStyle = filled ? '#ffffff' : '#64748b';
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(startX + i * gap, pipY, 5.2, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
    }

    // Speech bubble
    if (speechText) {
      const speechOff = opts.poiseActive ? 39 : 28;
      drawBadgePill(c, 0, headTop - speechOff - z - carryOff, speechText, '#ffffff', '#101528', '#101528', 13);
    }

    c.restore();
  }

  // ===== WORLD RENDERING =====
  function renderFloor(c) {
    // Rich twilight-indigo arcade plaza
    c.fillStyle = '#10172d';
    c.fillRect(0, 0, WORLD_W, WORLD_H);

    // Arena floor slab
    roundRectPath(c, ARENA_PAD, ARENA_PAD, WORLD_W - ARENA_PAD * 2, WORLD_H - ARENA_PAD * 2, 34);
    c.fillStyle = '#182242';
    c.fill();
    c.lineWidth = 8;
    c.strokeStyle = '#33487a';
    c.stroke();

    // Subtle crisp plaza tiles
    c.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    c.lineWidth = 2;
    const step = 80;
    c.beginPath();
    for (let x = ARENA_PAD + step; x < WORLD_W - ARENA_PAD; x += step) {
      c.moveTo(x, ARENA_PAD);
      c.lineTo(x, WORLD_H - ARENA_PAD);
    }
    for (let y = ARENA_PAD + step; y < WORLD_H - ARENA_PAD; y += step) {
      c.moveTo(ARENA_PAD, y);
      c.lineTo(WORLD_W - ARENA_PAD, y);
    }
    c.stroke();

    // Neon center plaza stripes
    c.fillStyle = 'rgba(34, 211, 238, 0.05)';
    c.fillRect(170, 1085, 450, 120);
  }

  function renderConveyor(c) {
    const { x, y, w, h } = CONVEYOR;

    // Soft spotlight aura around Red Carpet
    const glow = c.createLinearGradient(x - 45, 0, x + w + 45, 0);
    glow.addColorStop(0, 'rgba(244, 63, 94, 0)');
    glow.addColorStop(0.5, 'rgba(244, 63, 94, 0.22)');
    glow.addColorStop(1, 'rgba(244, 63, 94, 0)');
    c.fillStyle = glow;
    c.fillRect(x - 45, y - 20, w + 90, h + 40);

    // Gold carpet rail base
    roundRectPath(c, x - 12, y - 10, w + 24, h + 20, 22);
    c.fillStyle = '#b45309';
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = '#fde047';
    c.stroke();

    // Velvet Red Carpet track
    roundRectPath(c, x, y, w, h, 14);
    const vel = c.createLinearGradient(x, y, x + w, y);
    vel.addColorStop(0, '#991b1b');
    vel.addColorStop(0.25, '#dc2626');
    vel.addColorStop(0.5, '#ef4444');
    vel.addColorStop(0.75, '#dc2626');
    vel.addColorStop(1, '#991b1b');
    c.fillStyle = vel;
    c.fill();

    // Scrolling golden chevrons
    c.save();
    roundRectPath(c, x, y, w, h, 14);
    c.clip();
    const offset = (G.time * CONVEYOR.speed) % 64;
    c.strokeStyle = 'rgba(254, 240, 138, 0.36)';
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (let cy = y - 64 + offset; cy < y + h + 64; cy += 64) {
      c.beginPath();
      c.moveTo(x + 28, cy);
      c.lineTo(x + w * 0.5, cy + 26);
      c.lineTo(x + w - 28, cy);
      c.stroke();
    }
    c.restore();

    // Summon Gate Arch at top & Recycle Arch at bottom
    roundRectPath(c, x - 20, y - 34, w + 40, 44, 14);
    c.fillStyle = '#1e1b4b';
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = '#fde047';
    c.stroke();
    c.fillStyle = '#fef08a';
    c.font = '900 18px Fredoka, Nunito, system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('★ LUCKY CARPET ★', x + w * 0.5, y - 12);

    // Draw parading Lucky Gods on the Red Carpet
    for (const item of G.conveyorPets) {
      const def = PET_CATALOG[item.pet.typeId];
      const rar = RARITIES[def.rarity];
      const hop = Math.abs(Math.sin(item.hopPhase)) * 7;

      // Spotlight disc
      c.fillStyle = rar.color;
      c.globalAlpha = 0.24;
      c.beginPath();
      c.ellipse(item.x, item.y + 18, 36, 15, 0, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 1;

      // Vertical rarity light beam for Epic+
      if (rar.tier >= 3) {
        const beam = c.createLinearGradient(item.x, item.y - 120, item.x, item.y + 18);
        beam.addColorStop(0, 'rgba(255,255,255,0)');
        beam.addColorStop(1, rar.glow + '55');
        c.fillStyle = beam;
        c.fillRect(item.x - 24, item.y - 120, 48, 138);
      }

      drawLuckyGod(c, item.pet, item.x, item.y - hop, 0.96, G.time);

      // Buy progress ring if player is standing next to it!
      if (G.player.buyTargetId === item.id && G.player.buyProgress > 0) {
        c.save();
        c.strokeStyle = '#4ade80';
        c.lineWidth = 6;
        c.beginPath();
        c.arc(item.x, item.y, 44, -Math.PI * 0.5, -Math.PI * 0.5 + G.player.buyProgress * Math.PI * 2);
        c.stroke();
        c.restore();
      }

      // Crisp Price & Rate Badges
      const canBuy = G.cash >= item.cost;
      const rateVal = petRate(item.pet, rebirthMult());
      drawBadgePill(
        c,
        item.x,
        item.y + 34,
        fmtMoney(item.cost),
        canBuy ? '#15803d' : '#1e293b',
        canBuy ? '#4ade80' : '#64748b',
        canBuy ? '#ffffff' : '#cbd5e1',
        14
      );
      drawBadgePill(
        c,
        item.x,
        item.y - 44,
        (item.pet.mutation !== 'none' ? MUTATIONS[item.pet.mutation].label + ' ' : '') + '+' + fmtMoney(rateVal) + '/s',
        rar.dark,
        rar.color,
        '#ffffff',
        12
      );
    }
  }

  function renderBases(c) {
    const mult = rebirthMult();

    for (const b of G.bases) {
      // Base outer shadow
      roundRectPath(c, b.x - 4, b.y + 8, b.w + 8, b.h + 8, 28);
      c.fillStyle = 'rgba(5, 8, 20, 0.55)';
      c.fill();

      // Base Floor
      roundRectPath(c, b.x, b.y, b.w, b.h, 24);
      c.fillStyle = b.floor;
      c.fill();

      // Subtle inner floor glow for Player Base
      if (b.id === 'player') {
        const g = c.createRadialGradient(b.x + b.w * 0.5, b.y + b.h * 0.5, 20, b.x + b.w * 0.5, b.y + b.h * 0.5, 280);
        g.addColorStop(0, 'rgba(34, 211, 238, 0.18)');
        g.addColorStop(1, 'rgba(34, 211, 238, 0.02)');
        c.fillStyle = g;
        c.fill();
      }

      // Base Name Floor Watermark
      c.save();
      c.fillStyle = b.color;
      c.globalAlpha = 0.24;
      c.font = '900 32px Fredoka, Nunito, system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(b.name, b.x + b.w * 0.5, b.id === 'player' ? b.y + 82 : b.y + b.h * 0.5);
      c.restore();

      // Solid Neon-Trimmed Walls
      for (const w of b.walls) {
        roundRectPath(c, w.x, w.y, w.w, w.h, 8);
        c.fillStyle = '#1e293b';
        c.fill();
        c.lineWidth = 3.5;
        c.strokeStyle = b.color;
        c.stroke();
      }

      // Player Base Walk-Over LOCK PAD
      if (b.lockPad) {
        const lp = b.lockPad;
        const pulse = 1 + Math.sin(G.time * 5.5) * 0.06;
        c.save();
        c.beginPath();
        c.arc(lp.x, lp.y, lp.r * pulse, 0, Math.PI * 2);
        c.fillStyle = b.locked ? 'rgba(14, 165, 233, 0.35)' : 'rgba(34, 197, 94, 0.32)';
        c.fill();
        c.lineWidth = 4;
        c.strokeStyle = b.locked ? '#38bdf8' : '#4ade80';
        c.stroke();

        // Countdown progress arc when locked
        if (b.locked && b.doorTimer > 0) {
          c.strokeStyle = '#fef08a';
          c.lineWidth = 5;
          c.beginPath();
          c.arc(lp.x, lp.y, lp.r + 5, -Math.PI * 0.5, -Math.PI * 0.5 + (b.doorTimer / 18) * Math.PI * 2);
          c.stroke();
        }

        c.fillStyle = '#ffffff';
        c.font = '900 16px Fredoka, Nunito, system-ui, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(b.locked ? '🔒 ' + Math.ceil(b.doorTimer) + 's' : '🔒 LOCK', lp.x, lp.y);
        c.restore();
      }

      // Pedestals
      for (const ped of b.pedestals) {
        const hasPet = !!ped.pet;
        const rar = hasPet ? RARITIES[PET_CATALOG[ped.pet.typeId].rarity] : null;
        const pScale = 1 + ped.bounce * 0.16;

        // Glowing Rarity Light Pillar shooting up!
        if (hasPet) {
          const beamH = rar.tier >= 4 ? 145 : 95;
          const beamG = c.createLinearGradient(ped.x, ped.y - beamH, ped.x, ped.y);
          beamG.addColorStop(0, 'rgba(255,255,255,0)');
          beamG.addColorStop(1, rar.glow + (rar.tier >= 4 ? '66' : '38'));
          c.fillStyle = beamG;
          c.fillRect(ped.x - 28, ped.y - beamH, 56, beamH);
        }

        // Pedestal plinth (3D cylinder feel)
        c.save();
        c.translate(ped.x, ped.y);
        c.scale(pScale, pScale);
        c.fillStyle = '#0f172a';
        c.beginPath();
        c.ellipse(0, 12, 38, 19, 0, 0, Math.PI * 2);
        c.fill();

        c.fillStyle = hasPet ? rar.dark : '#1e293b';
        c.strokeStyle = hasPet ? rar.color : (b.id === 'player' ? 'rgba(34,211,238,0.45)' : 'rgba(148,163,184,0.35)');
        c.lineWidth = 3.5;
        c.beginPath();
        c.ellipse(0, 4, 36, 17, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        c.fillStyle = hasPet ? rar.color : 'rgba(255,255,255,0.08)';
        c.globalAlpha = hasPet ? 0.32 : 1;
        c.beginPath();
        c.ellipse(0, 2, 26, 11, 0, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;
        c.restore();

        // Physical Coin Pile Pad on Player Pedestals!
        if (b.id === 'player' && ped.cashPile >= 1) {
          const stackH = clamp(Math.floor(Math.log10(ped.cashPile + 1) * 3.5), 2, 11);
          const px = ped.x;
          const py = ped.y + 28;
          for (let k = 0; k < stackH; k++) {
            c.fillStyle = k % 2 === 0 ? '#fbbf24' : '#fde047';
            c.strokeStyle = '#78350f';
            c.lineWidth = 1.8;
            c.beginPath();
            c.ellipse(px, py - k * 4.2, 17, 7.5, 0, 0, Math.PI * 2);
            c.fill();
            c.stroke();
          }
          drawBadgePill(c, px, py + 15, fmtMoney(ped.cashPile), '#14532d', '#4ade80', '#fef08a', 12);
        }

        // Pet on pedestal!
        if (hasPet) {
          drawLuckyGod(c, ped.pet, ped.x, ped.y - 20, 1.04, G.time);
          const rate = petRate(ped.pet, b.id === 'player' ? mult : 1);
          const badgePrefix = ped.pet.mutation !== 'none' ? MUTATIONS[ped.pet.mutation].label + ' ' : '';
          drawBadgePill(
            c,
            ped.x,
            ped.y - 64,
            badgePrefix + '+' + fmtMoney(rate) + '/s',
            rar.dark,
            rar.color,
            '#ffffff',
            13
          );
        }
      }

      // Laser Doorway!
      renderLaserDoor(c, b);
    }
  }

  function renderLaserDoor(c, b) {
    const isH = b.doorSide === 'top' || b.doorSide === 'bottom';
    const x1 = isH ? b.doorMin : (b.doorSide === 'left' ? b.x + 8 : b.x + b.w - 8);
    const y1 = isH ? (b.doorSide === 'top' ? b.y + 8 : b.y + b.h - 8) : b.doorMin;
    const x2 = isH ? b.doorMax : x1;
    const y2 = isH ? y1 : b.doorMax;

    // Pylons at door ends
    const pylonCol = b.locked ? '#ef4444' : '#22c55e';
    [[x1, y1], [x2, y2]].forEach(([px, py]) => {
      c.fillStyle = '#0f172a';
      c.strokeStyle = pylonCol;
      c.lineWidth = 3.5;
      c.beginPath();
      c.arc(px, py, 13, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = pylonCol;
      c.beginPath();
      c.arc(px, py, 5.5, 0, Math.PI * 2);
      c.fill();
    });

    if (b.locked) {
      // Crackling RED laser shield beams!
      c.save();
      c.shadowColor = '#ef4444';
      c.shadowBlur = 18;
      for (let line = -1; line <= 1; line++) {
        c.strokeStyle = line === 0 ? '#ffffff' : '#ef4444';
        c.lineWidth = line === 0 ? 3 : 6;
        c.beginPath();
        const segs = 8;
        for (let s = 0; s <= segs; s++) {
          const t = s / segs;
          const jitter = (s === 0 || s === segs) ? 0 : Math.sin(G.time * 28 + s * 2.1 + line) * 3.5;
          const lx = lerp(x1, x2, t) + (isH ? 0 : line * 5 + jitter);
          const ly = lerp(y1, y2, t) + (isH ? line * 5 + jitter : 0);
          if (s === 0) c.moveTo(lx, ly);
          else c.lineTo(lx, ly);
        }
        c.stroke();
      }
      c.restore();
    } else {
      // Flashing GREEN OPEN laser threshold!
      const pulse = 0.45 + Math.sin(G.time * 7) * 0.3;
      c.save();
      c.strokeStyle = 'rgba(74, 222, 128, ' + pulse + ')';
      c.lineWidth = 5;
      c.setLineDash([12, 10]);
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
      c.restore();
    }

    // Floating Door Status Pill
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const txt = b.id === 'player'
      ? (b.locked ? '🔒 LOCKED ' + Math.ceil(b.doorTimer) + 's' : 'OPEN (STEP LOCK)')
      : (b.locked ? '🔒 LOCKED ' + Math.ceil(b.doorTimer) + 's' : '🟢 OPEN ' + Math.ceil(b.doorTimer) + 's');

    drawBadgePill(
      c,
      mx,
      my,
      txt,
      b.locked ? '#7f1d1d' : '#14532d',
      b.locked ? '#f87171' : '#4ade80',
      '#ffffff',
      13
    );
  }

  function renderWorldGuideArrows(c) {
    const p = G.player;

    // 1. FIRST HEIST GOLDEN WORLD-SPACE ARROW (0.5s instant hook!)
    if (!G.firstHeistDone) {
      let targetX, targetY, label, col, bg;
      if (!p.carrying) {
        const eggPed = G.bases[1].pedestals[0];
        targetX = eggPed.x;
        targetY = eggPed.y;
        label = 'SLAP & STEAL!';
        col = '#fef08a';
        bg = '#b45309';
      } else {
        const homePed = G.bases[0].pedestals[0];
        targetX = homePed.x;
        targetY = homePed.y;
        label = 'BRING HOME!';
        col = '#67e8f9';
        bg = '#0e7490';
      }

      const ang = Math.atan2(targetY - p.y, targetX - p.x);
      const d = dist(p.x, p.y, targetX, targetY);
      const bounce = Math.sin(G.time * 9) * 10;

      if (d > 55) {
        const ax = p.x + Math.cos(ang) * Math.min(d - 42, 108 + bounce);
        const ay = p.y + Math.sin(ang) * Math.min(d - 42, 108 + bounce);

        c.save();
        c.translate(ax, ay);
        c.rotate(ang);
        c.fillStyle = col;
        c.strokeStyle = '#101528';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(28, 0);
        c.lineTo(-14, -20);
        c.lineTo(-5, 0);
        c.lineTo(-14, 20);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();

        drawBadgePill(c, targetX, targetY - 94 + Math.sin(G.time * 7) * 6, label, bg, col, '#ffffff', 16);
      }
    }

    // 2. If carrying any pet later, gentle cyan home beacon
    if (G.firstHeistDone && p.carrying) {
      const home = G.bases[0];
      const ang = Math.atan2(home.doorIn.y - p.y, home.doorIn.x - p.x);
      const d = dist(p.x, p.y, home.doorIn.x, home.doorIn.y);
      if (d > 140) {
        const ax = p.x + Math.cos(ang) * 90;
        const ay = p.y + Math.sin(ang) * 90;
        c.save();
        c.translate(ax, ay);
        c.rotate(ang);
        c.fillStyle = '#22d3ee';
        c.strokeStyle = '#101528';
        c.lineWidth = 3.5;
        c.beginPath();
        c.moveTo(22, 0);
        c.lineTo(-10, -15);
        c.lineTo(-4, 0);
        c.lineTo(-10, 15);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }
    }
  }

  function renderOffscreenIndicators(c) {
    // Pulsing edge-of-screen arrow for active THIEF raiding your base!
    const thief = G.rivals.find(r => (r.aiState === 'RAID_PLAYER' || (r.aiState === 'FLEE_HOME' && r.carryFromBase === G.bases[0])) && r.stunTimer <= 0);
    if (!thief) return;

    const sx = (thief.x - G.camX) * G.camZoom + VIEW_W * 0.5;
    const sy = (thief.y - G.camY) * G.camZoom + VIEW_H * 0.5;
    if (sx > 40 && sx < VIEW_W - 40 && sy > 110 && sy < VIEW_H - 220) return;

    const ang = Math.atan2(sy - VIEW_H * 0.5, sx - VIEW_W * 0.5);
    const ix = clamp(VIEW_W * 0.5 + Math.cos(ang) * 290, 56, VIEW_W - 56);
    const iy = clamp(VIEW_H * 0.5 + Math.sin(ang) * 430, 150, VIEW_H - 245);

    c.save();
    c.translate(ix, iy);
    const pulse = 1 + Math.sin(G.time * 14) * 0.12;
    c.scale(pulse, pulse);
    c.rotate(ang);
    c.fillStyle = '#ef4444';
    c.strokeStyle = '#fef08a';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(26, 0);
    c.lineTo(-14, -18);
    c.lineTo(-6, 0);
    c.lineTo(-14, 18);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();

    drawBadgePill(c, ix, iy + 32, '🚨 THIEF!', '#991b1b', '#fecaca', '#ffffff', 13);
  }

  function renderCoinsAndFX(c) {
    // Shockwaves
    for (const sw of G.shockwaves) {
      const alpha = clamp(1 - sw.age / sw.life, 0, 1);
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = sw.color;
      c.lineWidth = sw.lineW * alpha;
      c.beginPath();
      c.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // Physical Gold Coins with ground shadow & spinning gleam!
    for (const coin of G.coins) {
      const shS = clamp(1 - coin.z / 180, 0.35, 1);
      c.fillStyle = 'rgba(0, 0, 0, 0.35)';
      c.beginPath();
      c.ellipse(coin.x, coin.y + 8, 9 * shS, 4.5 * shS, 0, 0, Math.PI * 2);
      c.fill();

      const w = Math.max(3.5, Math.abs(Math.cos(coin.spin)) * 11);
      c.save();
      c.translate(coin.x, coin.y - coin.z);
      c.fillStyle = '#fbbf24';
      c.strokeStyle = '#78350f';
      c.lineWidth = 2.2;
      c.beginPath();
      c.ellipse(0, 0, w, 11, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#fef9c3';
      c.beginPath();
      c.ellipse(-w * 0.2, -2, w * 0.42, 6, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // Particles
    for (const pt of G.particles) {
      const alpha = clamp(1 - pt.age / pt.life, 0, 1);
      c.save();
      c.globalAlpha = alpha;
      c.translate(pt.x, pt.y);
      if (pt.kind === 'confetti') {
        c.rotate(pt.rot);
        c.fillStyle = pt.color;
        c.fillRect(-pt.w * 0.5, -pt.h * 0.5, pt.w, pt.h);
      } else if (pt.kind === 'spark') {
        c.rotate(pt.rot);
        c.fillStyle = pt.color;
        c.beginPath();
        c.moveTo(0, -pt.size);
        c.lineTo(pt.size * 0.38, 0);
        c.lineTo(0, pt.size);
        c.lineTo(-pt.size * 0.38, 0);
        c.closePath();
        c.fill();
      } else {
        c.fillStyle = pt.color;
        c.beginPath();
        c.arc(0, 0, pt.size * (1.2 - alpha * 0.4), 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    // Bold Comic Popups with elastic pop-in!
    for (const pop of G.popups) {
      const t = pop.age / pop.life;
      const elastic = t < 0.16 ? lerp(0.3, 1.22, t / 0.16) : (t < 0.28 ? lerp(1.22, 1, (t - 0.16) / 0.12) : 1);
      const alpha = t > 0.68 ? clamp(1 - (t - 0.68) / 0.32, 0, 1) : 1;
      c.save();
      c.globalAlpha = alpha;
      c.translate(pop.x, pop.y);
      c.scale(pop.scale * elastic, pop.scale * elastic);
      c.font = '900 28px Fredoka, Nunito, system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 7;
      c.lineJoin = 'round';
      c.strokeStyle = '#0c1224';
      c.strokeText(pop.text, 0, 0);
      c.fillStyle = pop.color;
      c.fillText(pop.text, 0, 0);
      c.restore();
    }
  }

  function renderThumbstick(c) {
    if (!G.stick.active) return;
    const { originX, originY, dx, dy } = G.stick;
    const maxR = 62;
    c.save();
    c.beginPath();
    c.arc(originX, originY, maxR, 0, Math.PI * 2);
    c.fillStyle = 'rgba(15, 23, 49, 0.42)';
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = 'rgba(103, 232, 249, 0.72)';
    c.stroke();

    c.beginPath();
    c.arc(originX + dx * maxR, originY + dy * maxR, 28, 0, Math.PI * 2);
    c.fillStyle = 'rgba(34, 211, 238, 0.85)';
    c.fill();
    c.lineWidth = 3.5;
    c.strokeStyle = '#ffffff';
    c.stroke();
    c.restore();
  }

  function render() {
    if (!ctx) return;
    ctx.save();
    ctx.fillStyle = '#0c1224';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Camera World Transform
    ctx.save();
    ctx.translate(VIEW_W * 0.5 + G.shakeX, VIEW_H * 0.5 + G.shakeY);
    ctx.scale(G.camZoom, G.camZoom);
    ctx.translate(-G.camX, -G.camY);

    renderFloor(ctx);
    renderConveyor(ctx);
    renderBases(ctx);

    // Dropped stolen pets bouncing on ground
    for (const dp of G.droppedPets) {
      const pulse = 1 + Math.sin(G.time * 14) * 0.1;
      const shS = clamp(1 - dp.z / 200, 0.45, 1);
      ctx.save();
      ctx.fillStyle = 'rgba(5, 9, 22, 0.42)';
      ctx.beginPath();
      ctx.ellipse(dp.x, dp.y + 18, 26 * shS, 11 * shS, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dp.playerLock <= 0 ? '#fde047' : '#f87171';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(dp.x, dp.y + 18, 34 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      drawLuckyGod(ctx, dp.pet, dp.x, dp.y - 12 - dp.z, 0.96, G.time * 1.4, { noShadow: true });
    }

    // Dashing bought/rescued/returned pets
    for (const dp of G.dashingPets) {
      drawLuckyGod(ctx, dp.pet, dp.x, dp.y - 16, 0.95, G.time * 1.6, { noShadow: true });
    }

    // Y-Sorted Actors (Player + 4 Rivals)
    const actors = G.rivals.map(rv => ({
      y: rv.y,
      draw: () => drawCharacter(ctx, {
        x: rv.x,
        y: rv.y,
        color: rv.color,
        facing: rv.facing,
        faceDir: rv.faceDir,
        speedRatio: clamp(Math.hypot(rv.vx, rv.vy) / 110, 0, 1),
        walkCycle: rv.walkCycle,
        squash: rv.squash,
        carrying: rv.carrying,
        isPlayer: false,
        hat: rv.hat,
        ragdollZ: rv.ragdollZ,
        ragdollAngle: rv.ragdollAngle,
        stunned: rv.stunTimer > 0 && rv.poise <= 0,
        hitFlash: rv.hitFlash,
        name: rv.name,
        speechText: rv.speechTimer > 0 ? rv.speechText : '',
        angry: rv.aiState === 'CHASE_PLAYER' || rv.aiState === 'RAID_PLAYER',
        enraged: rv.enraged && rv.aiState === 'CHASE_PLAYER' && rv.stunTimer <= 0,
        poise: rv.poise,
        maxPoise: rv.maxPoise,
        poiseActive: rv.maxPoise > 1 && !rv.carrying && rv.stunTimer <= 0 && G.slapLv < rv.breakSlapLv && getCfg().slapPower < 1.75,
      }),
    }));

    const p = G.player;
    actors.push({
      y: p.y,
      draw: () => drawCharacter(ctx, {
        x: p.x,
        y: p.y,
        color: '#22d3ee',
        facing: p.facing,
        faceDir: p.faceDir,
        speedRatio: clamp(Math.hypot(p.vx, p.vy) / 140, 0, 1),
        walkCycle: p.walkCycle,
        squash: p.squash,
        carrying: p.carrying,
        isPlayer: true,
        stunned: p.stunTimer > 0,
        hitFlash: p.hitFlash,
        crownAura: G.rebirths > 0,
        slapAnim: p.slapAnim,
        slapAngle: p.slapAngle,
        slapHitRange: p.slapHitRange,
      }),
    });

    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) a.draw();

    renderWorldGuideArrows(ctx);
    renderCoinsAndFX(ctx);
    ctx.restore(); // end camera world transform

    renderOffscreenIndicators(ctx);
    renderThumbstick(ctx);
    ctx.restore();
  }

  // ===== HUD SYNC =====
  let lastHudTick = 0;

  function updateHUD(force) {
    if (!ui.cashVal) return;
    if (!force && G.time - lastHudTick < 0.08) return;
    lastHudTick = G.time;

    ui.cashVal.textContent = fmtMoney(G.displayCash);
    ui.rateVal.textContent = '+' + fmtMoney(G.cashPerSec) + '/s';

    if (G.rebirths > 0) {
      ui.rebirthBadge.classList.remove('hidden');
      ui.rebirthMult.textContent = 'x' + rebirthMult();
    } else {
      ui.rebirthBadge.classList.add('hidden');
    }

    const home = G.bases[0];
    if (home && home.locked) {
      ui.lockBadge.classList.remove('hidden');
      ui.lockTimer.textContent = Math.ceil(home.doorTimer) + 's';
    } else {
      ui.lockBadge.classList.add('hidden');
    }

    // Carry Banner (suppresses share toast while carrying so they never overlap)
    if (G.player.carrying) {
      const def = PET_CATALOG[G.player.carrying.typeId];
      ui.carryText.textContent = 'CARRYING ' + def.shortName + '!';
      ui.carryBanner.classList.remove('hidden');
      ui.heistShareToast.classList.add('hidden');
    } else {
      ui.carryBanner.classList.add('hidden');
      if (G.shareToastTimer > 0) ui.heistShareToast.classList.remove('hidden');
    }

    // Upgrades
    const sCost = slapCost();
    const spCost = speedCost();
    const rCost = rebirthCost();

    ui.slapLv.textContent = 'LV ' + G.slapLv;
    ui.slapCost.textContent = fmtMoney(sCost);
    ui.upgSlap.classList.toggle('ready', G.cash >= sCost);
    ui.upgSlap.classList.toggle('locked', G.cash < sCost);

    ui.speedLv.textContent = 'LV ' + G.speedLv;
    ui.speedCost.textContent = fmtMoney(spCost);
    ui.upgSpeed.classList.toggle('ready', G.cash >= spCost);
    ui.upgSpeed.classList.toggle('locked', G.cash < spCost);

    const nextMult = rebirthMult() * 2;
    ui.rebirthTitle.textContent = 'REBIRTH x' + nextMult;
    ui.rebirthSub.textContent = 'KEEP x' + nextMult + ' FOREVER';
    ui.rebirthCost.textContent = fmtMoney(rCost);
    ui.rebirthFill.style.width = clamp((G.cash / rCost) * 100, 0, 100).toFixed(1) + '%';
    ui.upgRebirth.classList.toggle('ready', G.cash >= rCost);
    ui.upgRebirth.classList.toggle('locked', G.cash < rCost);

    // SLAP button visual pulse when a rival is in slap range!
    const nearRival = G.rivals.some(rv => rv.stunTimer <= 0.25 && dist(G.player.x, G.player.y, rv.x, rv.y) < playerSlapRange() + 45);
    ui.slapBtn.classList.toggle('target-near', nearRival && G.player.slapCd <= 0);
    ui.slapBtn.classList.toggle('cooldown', G.player.slapCd > 0.05);
  }

  function updateMuteUI() {
    if (ui.muteBtn) {
      ui.muteBtn.textContent = G.muted ? '🔇' : '🔊';
    }
  }

  // ===== 720x1080 MYTHIC HEIST SHARE CARD =====
  function pickShowcasePet() {
    const pBase = G.bases[0];
    let best = G.lastBestHeistPet ? makePet(G.lastBestHeistPet.typeId, G.lastBestHeistPet.mutation) : null;
    let bestVal = best ? petRate(best, 1) : 0;
    if (pBase) {
      for (const ped of pBase.pedestals) {
        if (!ped.pet) continue;
        const r = petRate(ped.pet, 1);
        if (r > bestVal) {
          bestVal = r;
          best = ped.pet;
        }
      }
    }
    return best || makePet('egg_dragon', 'none');
  }

  function generateShareCardCanvas() {
    const cv = document.createElement('canvas');
    cv.width = 720;
    cv.height = 1080;
    const c = cv.getContext('2d');

    // Vibrant Arcade Poster Background
    const bg = c.createRadialGradient(360, 420, 60, 360, 520, 680);
    bg.addColorStop(0, '#312e81');
    bg.addColorStop(0.5, '#171c3d');
    bg.addColorStop(1, '#080c1c');
    c.fillStyle = bg;
    c.fillRect(0, 0, 720, 1080);

    // Golden Sunburst Rays
    c.save();
    c.translate(360, 440);
    for (let i = 0; i < 16; i++) {
      c.rotate((Math.PI * 2) / 16);
      c.fillStyle = i % 2 === 0 ? 'rgba(251, 191, 36, 0.09)' : 'rgba(232, 121, 249, 0.06)';
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(-42, -620);
      c.lineTo(42, -620);
      c.closePath();
      c.fill();
    }
    c.restore();

    // Decorative outer frame
    roundRectPath(c, 22, 22, 676, 1036, 36);
    c.lineWidth = 8;
    c.strokeStyle = '#fbbf24';
    c.stroke();

    // Title Banner
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 54px Fredoka, Nunito, system-ui, sans-serif';
    c.lineWidth = 10;
    c.strokeStyle = '#090d1f';
    c.strokeText('SLAP & STEAL', 360, 96);
    c.fillStyle = '#fef08a';
    c.fillText('SLAP & STEAL', 360, 96);

    c.font = '900 34px Fredoka, Nunito, system-ui, sans-serif';
    c.lineWidth = 7;
    c.strokeText('LUCKY GODS', 360, 146);
    c.fillStyle = '#38bdf8';
    c.fillText('LUCKY GODS', 360, 146);

    // MYTHIC HEIST Ribbon
    drawBadgePill(c, 360, 212, '🔥 MYTHIC HEIST CARD 🔥', '#be185d', '#fef08a', '#ffffff', 24);

    // Hero Pedestal & Showcase Pet
    const heroPet = pickShowcasePet();
    const heroDef = PET_CATALOG[heroPet.typeId];
    const heroRar = RARITIES[heroDef.rarity];

    const beam = c.createLinearGradient(360, 240, 360, 560);
    beam.addColorStop(0, 'rgba(255,255,255,0)');
    beam.addColorStop(1, heroRar.glow + '66');
    c.fillStyle = beam;
    c.fillRect(230, 240, 260, 320);

    // Pedestal base
    c.fillStyle = heroRar.dark;
    c.strokeStyle = heroRar.color;
    c.lineWidth = 6;
    c.beginPath();
    c.ellipse(360, 520, 145, 52, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Draw oversized Hero Lucky God
    drawLuckyGod(c, heroPet, 360, 415, 3.0, 0.8);

    // Hero Pet Label
    const mutTxt = heroPet.mutation !== 'none' ? MUTATIONS[heroPet.mutation].label + ' · ' : '';
    drawBadgePill(c, 360, 576, mutTxt + heroDef.name.toUpperCase(), heroRar.dark, heroRar.color, '#ffffff', 22);

    // Peak $/sec Hero Stat Box
    const peak = Math.max(G.bestCashPerSec, G.cashPerSec);
    roundRectPath(c, 58, 628, 604, 128, 28);
    c.fillStyle = 'rgba(6, 78, 59, 0.85)';
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = '#4ade80';
    c.stroke();

    c.font = '800 22px Fredoka, Nunito, system-ui, sans-serif';
    c.fillStyle = '#a7f3d0';
    c.fillText('PEAK INCOME RATE', 360, 662);

    c.font = '900 62px Fredoka, Nunito, system-ui, sans-serif';
    c.lineWidth = 8;
    c.strokeStyle = '#052e16';
    c.strokeText('+' + fmtMoney(peak) + '/SEC', 360, 718);
    c.fillStyle = '#fef08a';
    c.fillText('+' + fmtMoney(peak) + '/SEC', 360, 718);

    // 3 Stat Tiles
    const stats = [
      { k: 'RIVALS SLAPPED', v: String(G.totalSlaps), col: '#fb923c' },
      { k: 'HEISTS PULLED',  v: String(G.totalHeists), col: '#38bdf8' },
      { k: 'REBIRTH BOOST',  v: '👑 x' + rebirthMult(), col: '#f472b6' },
    ];
    stats.forEach((st, i) => {
      const bx = 58 + i * 206;
      roundRectPath(c, bx, 782, 192, 114, 22);
      c.fillStyle = 'rgba(15, 23, 49, 0.92)';
      c.fill();
      c.lineWidth = 3.5;
      c.strokeStyle = st.col;
      c.stroke();

      c.font = '800 15px Fredoka, Nunito, system-ui, sans-serif';
      c.fillStyle = '#cbd5e1';
      c.fillText(st.k, bx + 96, 816);

      c.font = '900 34px Fredoka, Nunito, system-ui, sans-serif';
      c.fillStyle = st.col;
      c.fillText(st.v, bx + 96, 862);
    });

    // Squad Strip
    const pBase = G.bases[0];
    const squad = pBase ? pBase.pedestals.map(s => s.pet).filter(Boolean) : [];
    for (let i = 0; i < 6; i++) {
      const sx = 110 + i * 100;
      c.fillStyle = 'rgba(15, 23, 49, 0.85)';
      c.strokeStyle = squad[i] ? RARITIES[PET_CATALOG[squad[i].typeId].rarity].color : '#334155';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(sx, 960, 38, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      if (squad[i]) {
        drawLuckyGod(c, squad[i], sx, 962, 0.88, 0.5, { noShadow: true });
      }
    }

    c.font = '800 18px Fredoka, Nunito, system-ui, sans-serif';
    c.fillStyle = '#94a3b8';
    c.fillText('CAN YOU STEAL MORE THAN ME? · ASTROCADE', 360, 1028);

    return cv;
  }

  async function openShareCard() {
    SFX.unlock();
    SFX.upgrade();
    haptic('tap');
    const cardCanvas = generateShareCardCanvas();
    const peak = Math.max(G.bestCashPerSec, G.cashPerSec);
    const heroPet = pickShowcasePet();
    const heroDef = PET_CATALOG[heroPet.typeId];

    try {
      const shareResult = await lib.share?.({
        image: cardCanvas,
        title: ('MYTHIC HEIST · +' + fmtMoney(peak) + '/s').slice(0, 48),
        description: ('Stole ' + heroDef.name + ' & slapped ' + G.totalSlaps + ' rivals in SLAP & STEAL: LUCKY GODS!').slice(0, 120),
        text: ('I hit +' + fmtMoney(peak) + '/sec (x' + rebirthMult() + ' Rebirth) in SLAP & STEAL: LUCKY GODS! Can you raid my base?').slice(0, 140),
      });
      if (shareResult !== undefined || (typeof lib !== 'undefined' && typeof lib.share === 'function')) {
        haptic('success');
        return;
      }
    } catch (_) {}

    // Fallback preview modal
    try {
      ui.sharePreview.src = cardCanvas.toDataURL('image/png');
    } catch (_) {}
    ui.shareModal.classList.remove('hidden');
  }

  async function openLeaderboardModal() {
    SFX.unlock();
    SFX.upgrade();
    haptic('tap');
    submitScoreIfMilestone(true);
    await refreshLeaderboard();

    ui.statBestRate.textContent = fmtMoney(Math.max(G.bestCashPerSec, G.cashPerSec)) + '/s';
    ui.statSlaps.textContent = String(G.totalSlaps);
    ui.statHeists.textContent = String(G.totalHeists);
    ui.statRebirth.textContent = 'x' + rebirthMult();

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
      sc.textContent = '+' + fmtMoney(entry.score) + '/s';
      row.appendChild(rank);
      row.appendChild(name);
      row.appendChild(sc);
      ui.lbList.appendChild(row);
    });

    ui.lbModal.classList.remove('hidden');
  }

  // ===== INPUT BINDINGS =====
  function clientToCanvas(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (VIEW_W / rect.width),
      y: (clientY - rect.top) * (VIEW_H / rect.height),
    };
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - VIEW_W * 0.5) / G.camZoom + G.camX,
      y: (sy - VIEW_H * 0.5) / G.camZoom + G.camY,
    };
  }

  function handleQuickCanvasTap(sx, sy) {
    const w = screenToWorld(sx, sy);

    // 1. Tap a conveyor pet to instant-buy if close enough & affordable!
    if (!G.player.carrying) {
      for (const item of G.conveyorPets) {
        if (dist(w.x, w.y, item.x, item.y) < 58 && dist(G.player.x, G.player.y, item.x, item.y) < 175) {
          if (G.cash >= item.cost) {
            buyConveyorItem(item);
          } else {
            spawnPopup(item.x, item.y - 34, 'NEED ' + fmtMoney(item.cost), '#f87171', 1.0);
            SFX.laserZap();
          }
          return;
        }
      }
    }

    // 2. Tap own occupied pedestal when all 6 slots are full to sell for 60% cash
    const home = G.bases[0];
    const occupiedCount = home.pedestals.filter(s => !!s.pet).length;
    if (occupiedCount === home.pedestals.length) {
      for (const ped of home.pedestals) {
        if (ped.pet && dist(w.x, w.y, ped.x, ped.y) < 46 && dist(G.player.x, G.player.y, ped.x, ped.y) < 180) {
          const val = Math.round(petCost(ped.pet) * 0.6);
          ped.pet = null;
          recomputeCashPerSec();
          spawnCoinFountain(ped.x, ped.y, 16, val, true);
          spawnPopup(ped.x, ped.y - 42, 'SOLD +' + fmtMoney(val), '#38bdf8', 1.15);
          SFX.coin(4);
          saveStateNow();
          updateHUD(true);
          return;
        }
      }
    }
  }

  function bindInputs() {
    const onUserGesture = () => {
      SFX.unlock();
    };
    window.addEventListener('pointerdown', onUserGesture, { passive: true });
    window.addEventListener('keydown', onUserGesture, { passive: true });
    document.addEventListener('visibilitychange', () => {
      syncBgm();
    });

    canvas.addEventListener('pointerdown', (e) => {
      SFX.unlock();
      if (G.stick.active) return;
      const pt = clientToCanvas(e.clientX, e.clientY);
      G.stick.active = true;
      G.stick.pointerId = e.pointerId;
      G.stick.originX = pt.x;
      G.stick.originY = pt.y;
      G.stick.currX = pt.x;
      G.stick.currY = pt.y;
      G.stick.dx = 0;
      G.stick.dy = 0;
      G.stick.downTime = performance.now();
      G.stick.maxDrag = 0;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!G.stick.active || e.pointerId !== G.stick.pointerId) return;
      const pt = clientToCanvas(e.clientX, e.clientY);
      G.stick.currX = pt.x;
      G.stick.currY = pt.y;
      const ox = pt.x - G.stick.originX;
      const oy = pt.y - G.stick.originY;
      const d = Math.hypot(ox, oy);
      if (d > G.stick.maxDrag) G.stick.maxDrag = d;
      const maxR = 62;
      if (d > 4) {
        const clamped = Math.min(d, maxR) / maxR;
        G.stick.dx = (ox / d) * clamped;
        G.stick.dy = (oy / d) * clamped;
      } else {
        G.stick.dx = 0;
        G.stick.dy = 0;
      }
    });

    const endStick = (e) => {
      if (!G.stick.active || e.pointerId !== G.stick.pointerId) return;
      const elapsed = performance.now() - G.stick.downTime;
      const wasTap = elapsed < 220 && G.stick.maxDrag < 18;
      const tapX = G.stick.originX;
      const tapY = G.stick.originY;
      G.stick.active = false;
      G.stick.pointerId = null;
      G.stick.dx = 0;
      G.stick.dy = 0;
      if (wasTap) handleQuickCanvasTap(tapX, tapY);
    };

    canvas.addEventListener('pointerup', endStick);
    canvas.addEventListener('pointercancel', endStick);

    // SLAP! button (triggers immediately on pointerdown for ultra-low-latency mobile arcade feel!)
    ui.slapBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      performPlayerSlap();
    });

    ui.upgSlap.addEventListener('click', buySlapUpgrade);
    ui.upgSpeed.addEventListener('click', buySpeedUpgrade);
    ui.upgRebirth.addEventListener('click', triggerRebirth);

    ui.muteBtn.addEventListener('click', () => {
      SFX.setMuted(!G.muted);
      if (!G.muted) {
        SFX.unlock();
        SFX.coin(4);
      }
      updateMuteUI();
      saveStateNow();
    });

    ui.lbBtn.addEventListener('click', openLeaderboardModal);
    ui.lbClose.addEventListener('click', () => ui.lbModal.classList.add('hidden'));
    ui.lbShareBtn.addEventListener('click', () => {
      ui.lbModal.classList.add('hidden');
      openShareCard();
    });

    ui.shareBtn.addEventListener('click', openShareCard);
    ui.heistShareToast.addEventListener('click', () => {
      ui.heistShareToast.classList.add('hidden');
      openShareCard();
    });
    ui.shareClose.addEventListener('click', () => ui.shareModal.classList.add('hidden'));

    // Desktop keyboard support
    window.addEventListener('keydown', (e) => {
      SFX.unlock();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      G.keys[e.code] = true;
      if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') {
        performPlayerSlap();
      } else if (e.code === 'Digit1') {
        buySlapUpgrade();
      } else if (e.code === 'Digit2') {
        buySpeedUpgrade();
      } else if (e.code === 'Digit3') {
        triggerRebirth();
      } else if (e.code === 'KeyM') {
        SFX.setMuted(!G.muted);
        if (!G.muted) SFX.unlock();
        updateMuteUI();
        saveStateNow();
      }
    });

    window.addEventListener('keyup', (e) => {
      G.keys[e.code] = false;
    });
  }

  // ===== RESPONSIVE 720x1280 FIT =====
  function fitStage() {
    const app = document.getElementById('app');
    if (!app) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (vw === VIEW_W && vh === VIEW_H) {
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
    ctx = canvas.getContext('2d');
    ui = {
      cashPill: $('cash-pill'),
      cashVal: $('cash-val'),
      rateVal: $('rate-val'),
      rebirthBadge: $('rebirth-badge'),
      rebirthMult: $('rebirth-mult'),
      lockBadge: $('lock-badge'),
      lockTimer: $('lock-timer'),
      shareBtn: $('share-btn'),
      lbBtn: $('lb-btn'),
      muteBtn: $('mute-btn'),
      alertBanner: $('alert-banner'),
      alertText: $('alert-text'),
      carryBanner: $('carry-banner'),
      carryText: $('carry-text'),
      heistShareToast: $('heist-share-toast'),
      heistShareText: $('heist-share-text'),
      upgSlap: $('upg-slap'),
      slapLv: $('slap-lv'),
      slapCost: $('slap-cost'),
      upgSpeed: $('upg-speed'),
      speedLv: $('speed-lv'),
      speedCost: $('speed-cost'),
      upgRebirth: $('upg-rebirth'),
      rebirthTitle: $('rebirth-title'),
      rebirthSub: $('rebirth-sub'),
      rebirthCost: $('rebirth-cost'),
      rebirthFill: $('rebirth-fill'),
      slapBtn: $('slap-btn'),
      lbModal: $('lb-modal'),
      lbClose: $('lb-close'),
      lbList: $('lb-list'),
      lbShareBtn: $('lb-share-btn'),
      statBestRate: $('stat-best-rate'),
      statSlaps: $('stat-slaps'),
      statHeists: $('stat-heists'),
      statRebirth: $('stat-rebirth'),
      shareModal: $('share-modal'),
      shareClose: $('share-close'),
      sharePreview: $('share-preview'),
      editBanner: $('edit-banner'),
    };
  }

  // ===== ASTROCADE ENTRYPOINT: run(mode) =====
  async function run(mode) {
    currentMode = mode === 'edit' ? 'edit' : 'play';
    window.mode = currentMode;
    const cfg = getCfg();

    const L = getLib();
    if (L && typeof L.showGameParameters === 'function') {
      L.showGameParameters({
        name: 'SLAP & STEAL: LUCKY GODS',
        params: {
          'Slap Power': {
            key: 'slapPower',
            type: 'slider',
            min: 0.5,
            max: 2.5,
            step: 0.25,
            onChange: (val) => {
              cfg.slapPower = Number(val) || 1;
            },
          },
          'Income Multiplier': {
            key: 'incomeMultiplier',
            type: 'slider',
            min: 0.5,
            max: 5,
            step: 0.5,
            onChange: (val) => {
              cfg.incomeMultiplier = Number(val) || 1;
              recomputeCashPerSec();
              updateHUD(true);
            },
          },
          'Door Open Time (s)': {
            key: 'doorOpenSeconds',
            type: 'slider',
            min: 6,
            max: 24,
            step: 2,
            onChange: (val) => {
              cfg.doorOpenSeconds = Number(val) || 14;
            },
          },
          'Rival Aggression': {
            key: 'rivalAggression',
            type: 'dropdown',
            options: [
              { label: 'Chill', value: 'chill' },
              { label: 'Normal', value: 'normal' },
              { label: 'Chaos', value: 'chaos' },
            ],
            onChange: (val) => {
              cfg.rivalAggression = String(val || 'normal');
            },
          },
        },
      });
    }

    if (!booted) {
      booted = true;
      preloadAssets();
      cacheUI();
      fitStage();
      window.addEventListener('resize', fitStage);

      G.bases = createBases();
      G.rivals = createRivals(G.bases);
      seedInitialConveyor();
      bindInputs();

      if (currentMode !== 'edit') {
        await loadCloudState();
      } else {
        recomputeCashPerSec();
        updateHUD(true);
      }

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
      if (!booted && !getLib()) {
        run('play');
      }
    }, 50);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoBootIfStandalone);
  } else {
    autoBootIfStandalone();
  }
})();
