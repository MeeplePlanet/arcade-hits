(() => {
  'use strict';

  const CANVAS_W = 720;
  const CANVAS_H = 1280;

  const GRID_COLS = 3;
  const GRID_ROWS = 3;
  const PLOT_W = 186;
  const PLOT_H = 164;
  const PLOT_GAP_X = 20;
  const PLOT_GAP_Y = 22;
  const GRID_X0 = Math.round((CANVAS_W - (GRID_COLS * PLOT_W + (GRID_COLS - 1) * PLOT_GAP_X)) / 2);
  const GRID_Y0 = 308;

  const SCARECROW_POS = { x: 112, y: 244 };
  const SPRINKLER_POS = { x: 360, y: 576 };

  const DEFAULT_CONFIG = {
    weatherCycleSec: 22,
    growthSpeed: 1.0,
    blightDifficulty: 1.0,
    shopRestockSec: 45,
  };

  const SEEDS = [
    { id: 'carrot',    name: 'Carrot',         icon: '🥕', cost: 10,     growSec: 5.0,  baseValue: 25,     tier: 'common', color: '#fb923c', glow: '#fdba74', spriteId: null,          stockMode: 'infinite' },
    { id: 'tulip',     name: 'Glow Tulip',     icon: '🌷', cost: 40,     growSec: 6.5,  baseValue: 95,     tier: 'common', color: '#f472b6', glow: '#fbcfe8', spriteId: null,          stockMode: 'infinite' },
    { id: 'moonberry', name: 'Moon Berry',     icon: '🫐', cost: 160,    growSec: 8.0,  baseValue: 360,    tier: 'common', color: '#60a5fa', glow: '#bfdbfe', spriteId: null,          stockMode: 'infinite' },
    { id: 'starfruit', name: 'Gold Starfruit', icon: '⭐', cost: 650,    growSec: 9.5,  baseValue: 1450,   tier: 'rare',   color: '#facc15', glow: '#fef08a', spriteId: null,          stockMode: 'infinite' },
    { id: 'lotus',     name: 'Crystal Lotus',  icon: '🪷', cost: 2500,   growSec: 11.0, baseValue: 5800,   tier: 'rare',   color: '#22d3ee', glow: '#a5f3fc', spriteId: null,          stockMode: 'rare'     },
    { id: 'dragon',    name: 'Dragon Melon',   icon: '🍉', cost: 9500,   growSec: 12.5, baseValue: 24000,  tier: 'mythic', color: '#f43f5e', glow: '#fda4af', spriteId: 'crop_dragon', stockMode: 'mythic'   },
    { id: 'void',      name: 'Void Orchard',   icon: '🍇', cost: 38000,  growSec: 14.0, baseValue: 105000, tier: 'mythic', color: '#a855f7', glow: '#e9d5ff', spriteId: null,          stockMode: 'mythic'   },
    { id: 'galaxy',    name: 'Galaxy Pumpkin', icon: '🎃', cost: 150000, growSec: 15.5, baseValue: 460000, tier: 'mythic', color: '#818cf8', glow: '#c7d2fe', spriteId: 'crop_galaxy', stockMode: 'mythic'   },
  ];

  const SEED_MAP = Object.create(null);
  for (let i = 0; i < SEEDS.length; i++) SEED_MAP[SEEDS[i].id] = SEEDS[i];

  const MUTATIONS = {
    gold:      { id: 'gold',      label: 'GOLD',      mult: 3,  icon: '✨', color: '#facc15', bg: 'rgba(202, 138, 4, 0.92)'  },
    shocked:   { id: 'shocked',   label: 'SHOCKED',   mult: 12, icon: '⚡', color: '#38bdf8', bg: 'rgba(2, 132, 199, 0.92)'  },
    rainbow:   { id: 'rainbow',   label: 'RAINBOW',   mult: 18, icon: '🌈', color: '#f472b6', bg: 'rgba(219, 39, 119, 0.92)' },
    blood:     { id: 'blood',     label: 'BLOOD',     mult: 25, icon: '🌙', color: '#fb7185', bg: 'rgba(190, 18, 60, 0.94)'  },
    celestial: { id: 'celestial', label: 'CELESTIAL', mult: 50, icon: '☄️', color: '#c084fc', bg: 'rgba(126, 34, 206, 0.95)' },
  };

  const WEATHERS = {
    sunny: {
      id: 'sunny',
      name: 'SUNNY BLOOM',
      icon: '☀️',
      bonusText: '1.35x GROWTH · PLANT FAST!',
      cssClass: '',
      growthMult: 1.35,
      mutationId: null,
      skyTop: [24, 114, 178],
      skyBot: [110, 204, 186],
      meadowTop: [46, 138, 76],
      meadowBot: [25, 86, 52],
      accent: '#fbbf24',
    },
    thunder: {
      id: 'thunder',
      name: 'THUNDERSTORM',
      icon: '⚡',
      bonusText: 'STRIKES GRANT SHOCKED ×12!',
      cssClass: 'storm-thunder',
      growthMult: 1.05,
      mutationId: 'shocked',
      skyTop: [14, 24, 52],
      skyBot: [34, 68, 108],
      meadowTop: [24, 78, 68],
      meadowBot: [14, 48, 46],
      accent: '#38bdf8',
    },
    rainbow: {
      id: 'rainbow',
      name: 'RAINBOW RAIN',
      icon: '🌈',
      bonusText: 'PRISM DROPS GRANT RAINBOW ×18!',
      cssClass: 'storm-rainbow',
      growthMult: 1.15,
      mutationId: 'rainbow',
      skyTop: [46, 32, 98],
      skyBot: [118, 68, 148],
      meadowTop: [38, 116, 94],
      meadowBot: [22, 66, 62],
      accent: '#f472b6',
    },
    blood: {
      id: 'blood',
      name: 'BLOOD MOON',
      icon: '🌙',
      bonusText: 'LUNAR BEAMS GRANT BLOOD ×25!',
      cssClass: 'storm-blood',
      growthMult: 1.0,
      mutationId: 'blood',
      skyTop: [54, 10, 26],
      skyBot: [116, 26, 44],
      meadowTop: [52, 34, 46],
      meadowBot: [28, 18, 28],
      accent: '#fb7185',
    },
    meteor: {
      id: 'meteor',
      name: 'METEOR SHOWER',
      icon: '☄️',
      bonusText: 'COMETS GRANT CELESTIAL ×50!',
      cssClass: 'storm-meteor',
      growthMult: 1.0,
      mutationId: 'celestial',
      skyTop: [18, 12, 54],
      skyBot: [68, 28, 116],
      meadowTop: [32, 56, 86],
      meadowBot: [16, 30, 52],
      accent: '#c084fc',
    },
  };

  const STORM_ORDER = ['thunder', 'rainbow', 'blood', 'meteor'];

  const UPGRADES = [
    {
      key: 'scythe',
      icon: '⚔️',
      name: 'GOLD SCYTHE',
      maxLv: 5,
      costs: [350, 1800, 9000, 42000],
      desc: lv => `Wide swipe +${15 * (lv - 1)}% val & Gold luck`,
    },
    {
      key: 'sprinkler',
      icon: '💧',
      name: 'MEGA SPRINKLER',
      maxLv: 5,
      costs: [300, 1600, 8000, 38000],
      desc: lv => `+${20 * (lv - 1)}% grow & Giant weight`,
    },
    {
      key: 'scarecrow',
      icon: '🗼',
      name: 'TESLA WARD',
      maxLv: 5,
      costs: [400, 2000, 10000, 46000],
      desc: lv => lv === 1 ? 'Unlock auto-zap & slow Blight' : `Zap ${SCARECROW_ZAP_CDS[lv - 1]}s · -${Math.round(SCARECROW_SLOW[lv - 1] * 100)}% spoil`,
    },
  ];

  const SCARECROW_ZAP_CDS = [9999, 11.0, 8.5, 6.5, 5.0];
  const SCARECROW_SLOW = [0, 0.18, 0.32, 0.46, 0.60];
  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
  const COMBO_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  const CASH_PILL_TARGET = { x: 92, y: 38 };

  const CRATE_REWARDS = [
    { id: 'starfruit', weight: 34 },
    { id: 'lotus',     weight: 28 },
    { id: 'dragon',    weight: 20 },
    { id: 'galaxy',    weight: 18 },
  ];
  const CRATE_STRIP_POOL = ['carrot', 'starfruit', 'lotus', 'dragon', 'galaxy', 'void'];

  const SERVER_FLEX_FEED = [
    '☄️ [SERVER] Kai_99 harvested a CELESTIAL Galaxy Pumpkin ($2.40M)!',
    '⚡ [SERVER] LunaBloom harvested a SHOCKED Dragon Melon ($420K)!',
    '🌌 [SERVER] PixelFarmer pulled a GALAXY PUMPKIN from a Mystery Crate!',
    '🌙 [SERVER] Nova_77 banked a 2.7x TITANIC Void Orchard ($1.80M)!',
    '🌟 [SERVER] Mochi_X hit x5 HARVEST FRENZY! ($95K)',
    '🌈 [SERVER] AstroKid harvested a RAINBOW Crystal Lotus ($260K)!',
    '🔥 [SERVER] Vex_Storm summoned a MEGA METEOR SHOWER!',
    '⚖️ [SERVER] ZaraPlots harvested a 2.6x TITANIC Dragon Melon ($780K)!',
  ];

  const SPRITE_IDS = ['crop_dragon', 'crop_galaxy'];
  const AUDIO_IDS = ['bgm_garden', 'sfx_mutate', 'sfx_jackpot'];

  let booted = false;
  let currentMode = 'play';
  let ui = null;
  let ctx = null;
  let dpr = 1;
  let lastTs = 0;

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function randRange(a, b) { return a + Math.random() * (b - a); }
  function randInt(a, b) { return Math.floor(randRange(a, b + 1)); }

  function formatMoney(n) {
    const val = Math.max(0, Math.round(Number(n) || 0));
    if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
    if (val >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
    if (val >= 1e4) return `$${(val / 1e3).toFixed(1)}K`;
    if (val >= 1e3) return `$${(val / 1e3).toFixed(2)}K`;
    return `$${val.toLocaleString()}`;
  }

  function getCfg() {
    const cfg = window.gameConfig || (window.gameConfig = Object.assign({}, DEFAULT_CONFIG));
    if (typeof cfg.weatherCycleSec !== 'number' || !isFinite(cfg.weatherCycleSec)) cfg.weatherCycleSec = DEFAULT_CONFIG.weatherCycleSec;
    if (typeof cfg.growthSpeed !== 'number' || !isFinite(cfg.growthSpeed)) cfg.growthSpeed = DEFAULT_CONFIG.growthSpeed;
    if (typeof cfg.blightDifficulty !== 'number' || !isFinite(cfg.blightDifficulty)) cfg.blightDifficulty = DEFAULT_CONFIG.blightDifficulty;
    if (typeof cfg.shopRestockSec !== 'number' || !isFinite(cfg.shopRestockSec)) cfg.shopRestockSec = DEFAULT_CONFIG.shopRestockSec;
    return cfg;
  }

  // ===== BARE ASTROCADE HAPTICS =====
  function hapticLight()   { try { lib.haptics.play('light'); }   catch (_) {} }
  function hapticMedium()  { try { lib.haptics.play('medium'); }  catch (_) {} }
  function hapticHeavy()   { try { lib.haptics.play('heavy'); }   catch (_) {} }
  function hapticSuccess() { try { lib.haptics.play('success'); } catch (_) {} }
  function hapticError()   { try { lib.haptics.play('error'); }   catch (_) {} }

  // ===== ASTROCADE CDN ASSETS =====
  const sprites = Object.create(null);
  const cdnAudio = Object.create(null);
  let assetsInitialized = false;
  let audioUnlocked = false;

  function getAssetUrl(id) {
    try {
      return lib.getAsset(id)?.url || null;
    } catch (_) {
      return null;
    }
  }

  function getLoadedSprite(id) {
    if (!id) return null;
    const entry = sprites[id];
    if (!entry || !entry.loaded) return null;
    const img = entry.img;
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  function syncBgmPlayback() {
    const bgm = cdnAudio.bgm_garden;
    if (!bgm || bgm.errored) return;
    const shouldPlay = audioUnlocked && state.soundOn && !document.hidden;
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
    if (!state.soundOn || document.hidden) return false;
    const entry = cdnAudio[id];
    if (!entry || entry.errored || !entry.pool || entry.pool.length === 0) return false;
    const ready = entry.ready || entry.pool.some(el => el.readyState >= 2);
    if (!ready) return false;
    const now = performance.now();
    if (now - entry.lastPlayMs < 75) return true;
    entry.lastPlayMs = now;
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

  function preloadAssets() {
    if (assetsInitialized) return;
    assetsInitialized = true;

    for (let i = 0; i < SPRITE_IDS.length; i++) {
      const id = SPRITE_IDS[i];
      const url = getAssetUrl(id);
      if (!url) continue;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const entry = { img, loaded: false };
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) entry.loaded = true;
      };
      img.onerror = () => { entry.loaded = false; };
      img.src = url;
      sprites[id] = entry;
    }

    for (let i = 0; i < AUDIO_IDS.length; i++) {
      const id = AUDIO_IDS[i];
      const url = getAssetUrl(id);
      if (!url) continue;
      if (id === 'bgm_garden') {
        const el = document.createElement('audio');
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        el.loop = true;
        el.volume = 0.28;
        const entry = { el, ready: false, errored: false };
        const onReady = () => { entry.ready = true; syncBgmPlayback(); };
        el.addEventListener('canplay', onReady);
        el.addEventListener('canplaythrough', onReady);
        el.addEventListener('loadeddata', onReady);
        el.addEventListener('error', () => { entry.errored = true; });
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

  // ===== PROCEDURAL WEBAUDIO + CDN HYBRID SFX =====
  let audioCtx = null;
  let coinStep = 0;
  let lastCoinSoundTime = 0;
  let lastArriveSoundTime = 0;

  function ensureAudioCtx() {
    if (audioCtx) return audioCtx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { audioCtx = new AC(); } catch (_) { return null; }
    return audioCtx;
  }

  const SFX = {
    unlock() {
      audioUnlocked = true;
      const ac = ensureAudioCtx();
      if (ac && ac.state === 'suspended') {
        try { ac.resume(); } catch (_) {}
      }
      syncBgmPlayback();
    },

    tone(type, freq, endFreq, dur, gainPeak, delay = 0) {
      if (!state.soundOn || document.hidden) return;
      const ac = ensureAudioCtx();
      if (!ac) return;
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },

    slash() {
      this.tone('triangle', 320, 980, 0.11, 0.08);
      this.tone('sine', 680, 1420, 0.08, 0.05, 0.02);
    },

    plant() {
      this.tone('sine', 210, 440, 0.11, 0.11);
      this.tone('triangle', 440, 560, 0.07, 0.06, 0.04);
    },

    coin(nowSec) {
      if (nowSec - lastCoinSoundTime > 0.75) coinStep = 0;
      lastCoinSoundTime = nowSec;
      const freq = PENTATONIC[coinStep % PENTATONIC.length];
      coinStep++;
      this.tone('sine', freq, freq * 1.03, 0.15, 0.11);
      this.tone('triangle', freq * 2, freq * 2.02, 0.10, 0.045, 0.015);
    },

    comboCoin(stepIdx) {
      const idx = clamp(stepIdx, 0, COMBO_SCALE.length - 1);
      const freq = COMBO_SCALE[idx];
      this.tone('sine', freq, freq * 1.04, 0.18, 0.13);
      this.tone('triangle', freq * 1.5, freq * 1.52, 0.12, 0.06, 0.015);
      if (idx >= 4) {
        this.tone('sine', freq * 2, freq * 2.04, 0.22, 0.075, 0.04);
      }
    },

    coinArrive(nowSec) {
      if (nowSec - lastArriveSoundTime < 0.065) return;
      lastArriveSoundTime = nowSec;
      this.tone('sine', 1318.5, 1760, 0.065, 0.055);
    },

    crateTick(progress) {
      const f = lerp(380, 1240, clamp(progress, 0, 1));
      this.tone('triangle', f, f * 0.88, 0.045, 0.09);
      this.tone('sine', f * 1.5, f * 1.4, 0.03, 0.04, 0.005);
    },

    stormAnticipation(secLeft) {
      const base = secLeft === 1 ? 659.25 : (secLeft === 2 ? 523.25 : 440.0);
      this.tone('sawtooth', 68, 96, 0.32, 0.055);
      this.tone('sine', base, base * 1.08, 0.14, 0.08);
    },

    thunderCrack() {
      if (!state.soundOn || document.hidden) return;
      this.tone('sine', 118, 36, 0.44, 0.16);
      this.tone('sawtooth', 86, 38, 0.34, 0.08, 0.03);
      const ac = ensureAudioCtx();
      if (!ac) return;
      try {
        const len = Math.floor(ac.sampleRate * 0.22);
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
        }
        const src = ac.createBufferSource();
        src.buffer = buf;
        const filt = ac.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.value = 1150;
        const g = ac.createGain();
        g.gain.setValueAtTime(0.16, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.22);
        src.connect(filt);
        filt.connect(g);
        g.connect(ac.destination);
        src.start();
      } catch (_) {}
    },

    swat() {
      this.tone('sawtooth', 320, 95, 0.11, 0.13);
      this.tone('sine', 640, 1040, 0.12, 0.09, 0.04);
    },

    teslaZap() {
      this.tone('sawtooth', 980, 260, 0.14, 0.09);
      this.tone('square', 1480, 720, 0.10, 0.05, 0.02);
    },

    spoil() {
      this.tone('sawtooth', 220, 98, 0.28, 0.12);
      this.tone('square', 165, 82, 0.25, 0.07, 0.07);
    },

    upgrade() {
      this.tone('triangle', 523.25, 523.25, 0.14, 0.12, 0);
      this.tone('triangle', 659.25, 659.25, 0.14, 0.12, 0.07);
      this.tone('triangle', 783.99, 783.99, 0.16, 0.12, 0.14);
      this.tone('sine', 1046.5, 1174.66, 0.24, 0.12, 0.21);
    },

    mutate() {
      if (!playCdnSfx('sfx_mutate', 0.62)) {
        this.tone('sawtooth', 420, 1680, 0.16, 0.11);
        this.tone('sine', 880, 1760, 0.22, 0.10, 0.05);
        this.tone('triangle', 1320, 2093, 0.24, 0.09, 0.11);
      }
    },

    jackpot() {
      if (!playCdnSfx('sfx_jackpot', 0.68)) {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
        for (let i = 0; i < notes.length; i++) {
          this.tone('triangle', notes[i], notes[i] * 1.02, 0.20, 0.11, i * 0.055);
        }
      }
    },

    click() {
      this.tone('sine', 520, 660, 0.06, 0.07);
    },
  };

  // ===== GAME STATE =====
  function createPlot(index) {
    const row = Math.floor(index / GRID_COLS);
    const col = index % GRID_COLS;
    const x = GRID_X0 + col * (PLOT_W + PLOT_GAP_X);
    const y = GRID_Y0 + row * (PLOT_H + PLOT_GAP_Y);
    return {
      index,
      row,
      col,
      x,
      y,
      cx: x + PLOT_W * 0.5,
      cy: y + PLOT_H * 0.5,
      seedId: null,
      plantedAt: 0,
      growProgress: 0,
      ripe: false,
      weight: 1.0,
      mutations: [],
      cyclesSurvived: 0,
      overripeTimer: 0,
      pest: null,
      bountyCount: 0,
      swatLockTimer: 0,
      wiltedTimer: 0,
      popAnim: 0,
      flashAnim: 0,
      flashColor: '#ffffff',
    };
  }

  const state = {
    time: 0,
    cash: 120,
    displayCash: 120,
    cashPillPunch: 0,
    bestCropValue: 0,
    bestCropInfo: null,
    totalHarvested: 0,
    totalSwats: 0,
    soundOn: true,
    selectedSeedId: 'carrot',
    upgrades: { scythe: 1, sprinkler: 1, scarecrow: 1 },
    seedStock: Object.create(null),
    freeSeeds: Object.create(null),
    spotlightSeedId: null,
    spotlightTimer: 0,
    shopRestockTimer: 45,
    plots: Array.from({ length: 9 }, (_, i) => createPlot(i)),

    weatherId: 'sunny',
    weatherTimer: 7.0,
    weatherDuration: 7.0,
    nextStormIdx: 0,
    stormStrikeTimer: 1.0,
    postStormSurgeTimer: 0,
    blightSpawnTimer: 4.5,
    scarecrowZapCd: 4.0,
    sprinklerAngle: 0,
    lastAnticipationSec: 0,
    pendingStrikes: [],

    stormCharge: 0,
    megaStormCount: 0,

    questIndex: 0,
    questProgress: 0,
    questFlashTimer: 0,

    crate: {
      active: false,
      phase: 'idle',
      elapsed: 0,
      spinDur: 1.7,
      holdDur: 0.95,
      winnerId: null,
      tiles: [],
      winIdx: 26,
      lastTickIdx: -1,
      offsetPx: 0,
      startPx: 0,
      targetPx: 0,
      rewardSummary: '',
    },
    crateQueue: [],

    tickerTimer: 7.5,
    tickerIdx: 0,
    tickerText: SERVER_FLEX_FEED[0],
    tickerIsYou: false,
    tickerDirty: true,

    skyRgbTop: [24, 114, 178],
    skyRgbBot: [110, 204, 186],
    meadowRgbTop: [46, 138, 76],
    meadowRgbBot: [25, 86, 52],

    hasHarvestedOnce: false,
    harvestCombo: 0,
    harvestComboTimer: 0,
    comboPop: 0,
    hitStopTimer: 0,
    camZoom: 1.0,
    camFocusX: 360,
    camFocusY: 576,
    shake: 0,
    screenFlash: 0,
    screenFlashColor: '#ffffff',

    scytheTrail: [],
    particles: [],
    flyingCoins: [],
    floatingTexts: [],
    bolts: [],
    meteors: [],
    rainDrops: [],
    windStreaks: [],
    fireflies: [],
    shockwaves: [],

    pointerDown: false,
    pointerId: null,
    pointerX: 0,
    pointerY: 0,
    strokeMode: 'harvest',
    strokeHarvested: new Set(),

    globalLeaderboard: [],
    dirtySave: false,
    saveTimer: 0,
    hudAccum: 0,
    shopDirty: true,
    upgDirty: true,
    lastCashStr: '',
    lastAuthCash: -1,
    lastBestStr: '',
  };

  // ===== ECONOMY & UPGRADE HELPERS =====
  function getScytheRadius() {
    return 48 + (state.upgrades.scythe - 1) * 16;
  }

  function getScytheGoldChance() {
    return 0.10 + (state.upgrades.scythe - 1) * 0.15;
  }

  function getScytheValueMult() {
    return 1 + (state.upgrades.scythe - 1) * 0.15;
  }

  function getGrowthRateMult() {
    const cfg = getCfg();
    const weather = WEATHERS[state.weatherId] || WEATHERS.sunny;
    const sprinklerMult = 1 + (state.upgrades.sprinkler - 1) * 0.20;
    return Math.max(0.25, cfg.growthSpeed) * weather.growthMult * sprinklerMult;
  }

  function rollCropWeight() {
    const lv = state.upgrades.sprinkler;
    const giantChance = 0.16 + (lv - 1) * 0.065;
    if (Math.random() < giantChance) {
      return Number(randRange(1.85, 2.80).toFixed(2));
    }
    const lo = 0.80 + (lv - 1) * 0.08;
    const hi = 1.55 + (lv - 1) * 0.12;
    return Number(randRange(lo, Math.min(2.2, hi)).toFixed(2));
  }

  function getMutationMultiplier(mutations) {
    let mult = 1;
    if (!mutations || mutations.length === 0) return mult;
    for (let i = 0; i < mutations.length; i++) {
      const m = MUTATIONS[mutations[i]];
      if (m) mult *= m.mult;
    }
    return mult;
  }

  function getPlotValue(plot) {
    if (!plot || !plot.seedId) return 0;
    const seed = SEED_MAP[plot.seedId];
    if (!seed) return 0;
    return Math.max(1, Math.round(seed.baseValue * plot.weight * getMutationMultiplier(plot.mutations) * getScytheValueMult()));
  }

  function isSeedInStock(seedId) {
    const seed = SEED_MAP[seedId];
    if (!seed) return false;
    if ((state.freeSeeds[seedId] || 0) > 0) return true;
    if (seed.stockMode === 'infinite') return true;
    return (state.seedStock[seedId] || 0) > 0;
  }

  function getSeedEffectiveCost(seedId) {
    const seed = SEED_MAP[seedId];
    if (!seed) return 0;
    if ((state.freeSeeds[seedId] || 0) > 0) return 0;
    if (seedId === 'carrot' && state.cash < seed.cost) return 0;
    return seed.cost;
  }

  function getComboMultiplier(combo) {
    if (combo >= 5) return 2.0;
    if (combo === 4) return 1.75;
    if (combo === 3) return 1.5;
    if (combo === 2) return 1.25;
    return 1.0;
  }

  function resolvePlantableSeedId() {
    const chosen = SEED_MAP[state.selectedSeedId];
    if (chosen && isSeedInStock(chosen.id) && state.cash >= getSeedEffectiveCost(chosen.id)) {
      return chosen.id;
    }
    for (let i = SEEDS.length - 1; i >= 0; i--) {
      const s = SEEDS[i];
      if (isSeedInStock(s.id) && state.cash >= getSeedEffectiveCost(s.id)) {
        return s.id;
      }
    }
    return 'carrot';
  }

  function rollShopStock(initial) {
    const droppedMythics = [];
    for (let i = 0; i < SEEDS.length; i++) {
      const s = SEEDS[i];
      if (s.stockMode === 'infinite') {
        state.seedStock[s.id] = 999;
      } else if (s.stockMode === 'rare') {
        state.seedStock[s.id] = randInt(4, 6);
      } else if (s.id === 'dragon') {
        state.seedStock[s.id] = initial ? 2 : (Math.random() < 0.82 ? randInt(1, 3) : 0);
        if (state.seedStock[s.id] > 0) droppedMythics.push(s.name);
      } else if (s.id === 'void') {
        state.seedStock[s.id] = initial ? 1 : (Math.random() < 0.68 ? randInt(1, 2) : 0);
        if (state.seedStock[s.id] > 0) droppedMythics.push(s.name);
      } else if (s.id === 'galaxy') {
        state.seedStock[s.id] = initial ? (Math.random() < 0.55 ? 1 : 0) : (Math.random() < 0.55 ? randInt(1, 2) : 0);
        if (state.seedStock[s.id] > 0) droppedMythics.push(s.name);
      }
    }
    const cfg = getCfg();
    state.shopRestockTimer = Math.max(10, cfg.shopRestockSec);
    state.shopDirty = true;

    if (!initial) {
      SFX.coin(state.time);
      hapticLight();
      if (droppedMythics.length > 0) {
        const highlight = droppedMythics[droppedMythics.length - 1].toUpperCase();
        showToast(`🔥 SHOP RESTOCK! ${highlight} IN STOCK!`, 'mythic', 3.0);
      } else {
        showToast('🔄 SEED SHOP RESTOCKED!', 'storm', 2.0);
      }
    }
  }

  function initStarterGarden() {
    for (let i = 0; i < state.plots.length; i++) {
      state.plots[i] = createPlot(i);
    }

    const setupStarter = (idx, seedId, weight, mutations) => {
      const p = state.plots[idx];
      p.seedId = seedId;
      p.plantedAt = Date.now() - 12000;
      p.growProgress = 1;
      p.ripe = true;
      p.weight = weight;
      p.mutations = mutations.slice();
      p.popAnim = 0.35;
    };

    setupStarter(3, 'carrot', 1.30, []);
    setupStarter(4, 'starfruit', 2.15, []);
    setupStarter(5, 'moonberry', 1.50, []);

    state.cash = 120;
    state.displayCash = 120;
    state.selectedSeedId = 'carrot';
    state.weatherId = 'sunny';
    state.nextStormIdx = 0;
    state.weatherDuration = 7.0;
    state.weatherTimer = 7.0;
    state.blightSpawnTimer = 5.2;
    state.stormCharge = 0;
    state.megaStormCount = 0;
    state.questIndex = 0;
    state.questProgress = 0;
    state.freeSeeds = Object.create(null);
    state.flyingCoins.length = 0;
    state.pendingStrikes.length = 0;
    state.crateQueue.length = 0;
    state.crate.active = false;
    state.crate.phase = 'idle';
    rollShopStock(true);
  }

  function initAmbientEntities() {
    state.fireflies.length = 0;
    for (let i = 0; i < 22; i++) {
      state.fireflies.push({
        x: randRange(24, CANVAS_W - 24),
        y: randRange(150, 840),
        vx: randRange(-14, 14),
        vy: randRange(-10, 10),
        phase: randRange(0, Math.PI * 2),
        size: randRange(2.2, 4.4),
      });
    }
    state.rainDrops.length = 0;
    for (let i = 0; i < 65; i++) {
      state.rainDrops.push({
        x: randRange(0, CANVAS_W),
        y: randRange(0, 880),
        speed: randRange(520, 820),
        len: randRange(16, 30),
        hue: randInt(0, 360),
      });
    }
    state.windStreaks.length = 0;
    for (let i = 0; i < 26; i++) {
      state.windStreaks.push({
        x: randRange(0, CANVAS_W),
        y: randRange(110, 850),
        len: randRange(64, 148),
        speed: randRange(640, 1180),
        alpha: randRange(0.22, 0.56),
      });
    }
  }

  // ===== FX SPAWNERS =====
  function spawnParticles(x, y, color, count, speedMax, gravity = 280) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = randRange(speedMax * 0.25, speedMax);
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - randRange(40, 140),
        gravity,
        color,
        size: randRange(3.2, 7.2),
        life: randRange(0.35, 0.78),
        maxLife: 0.78,
        shape: Math.random() < 0.35 ? 'star' : 'circle',
      });
    }
    if (state.particles.length > 260) {
      state.particles.splice(0, state.particles.length - 260);
    }
  }

  function spawnCoinBurst(x, y, count) {
    for (let i = 0; i < count; i++) {
      const ang = randRange(-Math.PI * 0.85, -Math.PI * 0.15);
      const spd = randRange(150, 360);
      state.particles.push({
        x: x + randRange(-16, 16),
        y: y + randRange(-10, 10),
        vx: Math.cos(ang) * spd + randRange(-60, 60),
        vy: Math.sin(ang) * spd - randRange(40, 120),
        gravity: 680,
        color: '#fde047',
        size: randRange(6.5, 9.5),
        life: randRange(0.55, 0.95),
        maxLife: 0.95,
        shape: 'coin',
      });
    }
  }

  function spawnFloatingText(x, y, text, color, scale = 1.0) {
    state.floatingTexts.push({
      x,
      y,
      text,
      color,
      scale,
      vy: -74 * scale,
      life: 1.15,
      maxLife: 1.15,
    });
    if (state.floatingTexts.length > 28) state.floatingTexts.shift();
  }

  function spawnShockwave(x, y, maxR, color, width = 6) {
    state.shockwaves.push({ x, y, r: 14, maxR, color, width, life: 0.42, maxLife: 0.42 });
  }

  function triggerCashPillPunch() {
    state.cashPillPunch = 0.14;
    if (ui && ui.cashPill) {
      ui.cashPill.classList.add('bump');
    }
  }

  function spawnFlyingCoins(x, y, totalAmount, count = 7) {
    const n = clamp(Math.round(count), 3, 16);
    const perCoin = totalAmount > 0 ? totalAmount / n : 0;
    for (let i = 0; i < n; i++) {
      const side = (i % 2 === 0 ? 1 : -1) * randRange(95, 225);
      const sx = x + randRange(-24, 24);
      const sy = y + randRange(-14, 14);
      const mx = lerp(sx, CASH_PILL_TARGET.x, 0.45) + side;
      const my = lerp(sy, CASH_PILL_TARGET.y, 0.35) - randRange(40, 140);
      state.flyingCoins.push({
        x0: sx,
        y0: sy,
        cx: mx,
        cy: my,
        tx: CASH_PILL_TARGET.x,
        ty: CASH_PILL_TARGET.y,
        x: sx,
        y: sy,
        t: 0,
        delay: i * 0.032,
        dur: randRange(0.46, 0.66),
        amount: perCoin,
        size: randRange(7.5, 10.5),
        phase: randRange(0, Math.PI * 2),
      });
    }
    if (state.flyingCoins.length > 48) {
      const removed = state.flyingCoins.splice(0, state.flyingCoins.length - 48);
      for (let i = 0; i < removed.length; i++) {
        state.displayCash = Math.min(state.cash, state.displayCash + removed[i].amount);
      }
    }
  }

  function pushServerTicker(text, isYou = false) {
    state.tickerText = text;
    state.tickerIsYou = isYou;
    state.tickerDirty = true;
    state.tickerTimer = isYou ? 15.5 : 16.0;
  }

  function addStormCharge(amount) {
    const prev = state.stormCharge;
    state.stormCharge = clamp(state.stormCharge + amount, 0, 100);
    if (prev < 100 && state.stormCharge >= 100) {
      SFX.upgrade();
      hapticSuccess();
      showToast('⚡ STORM CHARGE 100%! TAP TO TRIGGER MEGA STORM!', 'storm', 2.6);
    }
  }

  function triggerMegaStorm() {
    if (state.stormCharge < 100) return false;
    state.stormCharge = 0;
    let stormId = state.megaStormCount % 2 === 0 ? 'meteor' : 'rainbow';
    if (state.weatherId === 'meteor') stormId = 'rainbow';
    else if (state.weatherId === 'rainbow') stormId = 'meteor';
    state.megaStormCount++;
    triggerWeather(stormId, true);
    const w = WEATHERS[stormId];
    pushServerTicker(`${w.icon} [SERVER] YOU triggered a MEGA ${w.name}!`, true);
    return true;
  }

  // ===== MICRO-QUEST ENGINE =====
  function getActiveQuest() {
    const step = state.questIndex % 5;
    const cycle = Math.floor(state.questIndex / 5);
    if (step === 0) {
      const target = 3 + cycle * 2;
      const cash = cycle > 0 ? cycle * 1200 : 0;
      return {
        type: 'harvest',
        target,
        text: `🎯 HARVEST ${target} CROPS`,
        rewardLabel: cash > 0 ? `🎁 CRATE + ${formatMoney(cash)}!` : '🎁 FREE MYSTERY CRATE!',
        reward: { crate: true, cash },
      };
    }
    if (step === 1) {
      const target = 1 + cycle;
      const cash = cycle === 0 ? 600 : 600 * (cycle + 1) * 2;
      return {
        type: 'mutated_harvest',
        target,
        text: target === 1 ? '🎯 HARVEST 1 MUTATED CROP' : `🎯 HARVEST ${target} MUTATED`,
        rewardLabel: `🎁 CRATE + ${formatMoney(cash)}!`,
        reward: { crate: true, cash },
      };
    }
    if (step === 2) {
      const target = 1 + Math.min(3, cycle);
      return {
        type: 'swat',
        target,
        text: target === 1 ? '🎯 SWAT 1 BLIGHT PEST' : `🎯 SWAT ${target} BLIGHT PESTS`,
        rewardLabel: cycle > 0 ? '🌈 RAIN + 🎁 CRATE!' : '🌈 INSTANT RAINBOW RAIN!',
        reward: { weather: 'rainbow', crate: cycle > 0 },
      };
    }
    if (step === 3) {
      const target = Math.min(5, 3 + cycle);
      const cash = Math.round(1500 * Math.pow(2, cycle));
      return {
        type: 'combo',
        target,
        text: `🎯 REACH ${target}x HARVEST COMBO`,
        rewardLabel: `🎁 CRATE + ${formatMoney(cash)}!`,
        reward: { crate: true, cash },
      };
    }
    const target = Math.round(15000 * Math.pow(2.5, cycle));
    return {
      type: 'single_value',
      target,
      text: `🎯 BANK ${formatMoney(target)} SINGLE HARVEST`,
      rewardLabel: cycle > 0 ? '☄️ METEOR + 🎁 CRATE!' : '☄️ SUMMON METEOR SHOWER!',
      reward: { weather: 'meteor', crate: cycle > 0 },
    };
  }

  function advanceQuest(eventType, amount) {
    const q = getActiveQuest();
    if (q.type !== eventType) return false;
    if (eventType === 'combo' || eventType === 'single_value') {
      state.questProgress = Math.max(state.questProgress, amount);
    } else {
      state.questProgress += amount;
    }
    if (state.questProgress < q.target) return false;

    state.questIndex++;
    state.questProgress = 0;
    state.questFlashTimer = 0.75;
    SFX.upgrade();
    hapticSuccess();

    let triggeredCrate = false;
    if (q.reward.cash && q.reward.cash > 0) {
      state.cash += q.reward.cash;
      spawnFlyingCoins(360, 175, q.reward.cash, 9);
      showToast(`🎯 GOAL COMPLETE! +${formatMoney(q.reward.cash)}!`, 'mythic', 2.2);
    }
    if (q.reward.weather) {
      triggerWeather(q.reward.weather, true);
    }
    if (q.reward.crate) {
      queueMysteryCrate('🎯 QUEST REWARD CRATE!');
      triggeredCrate = true;
    }
    markSaveDirty(true);
    return triggeredCrate;
  }

  // ===== ROBLOX NEAR-MISS MYSTERY SEED CRATE ROULETTE =====
  function rollCrateWinnerId() {
    let total = 0;
    for (let i = 0; i < CRATE_REWARDS.length; i++) total += CRATE_REWARDS[i].weight;
    let r = Math.random() * total;
    for (let i = 0; i < CRATE_REWARDS.length; i++) {
      r -= CRATE_REWARDS[i].weight;
      if (r <= 0) return CRATE_REWARDS[i].id;
    }
    return 'dragon';
  }

  function queueMysteryCrate(reason = '🎁 MYSTERY SEED CRATE!', forcedWinnerId = null) {
    if (state.crate.active) {
      if (state.crateQueue.length < 3) state.crateQueue.push({ reason, forcedWinnerId });
      return false;
    }
    return startMysteryCrate(reason, forcedWinnerId);
  }

  function startMysteryCrate(reason = '🎁 MYSTERY SEED CRATE!', forcedWinnerId = null) {
    const winnerId = forcedWinnerId && SEED_MAP[forcedWinnerId] ? forcedWinnerId : rollCrateWinnerId();
    const winIdx = 26;
    const totalTiles = 34;
    const tiles = [];
    for (let i = 0; i < totalTiles; i++) {
      let pick = CRATE_STRIP_POOL[randInt(0, CRATE_STRIP_POOL.length - 1)];
      if (i > 0 && pick === tiles[i - 1]) {
        pick = CRATE_STRIP_POOL[(CRATE_STRIP_POOL.indexOf(pick) + 1) % CRATE_STRIP_POOL.length];
      }
      tiles.push(pick);
    }
    tiles[winIdx] = winnerId;
    if (winnerId !== 'galaxy') {
      tiles[winIdx - 1] = 'galaxy';
      tiles[winIdx + 1] = winnerId === 'dragon' ? 'void' : 'dragon';
    } else {
      tiles[winIdx - 1] = 'dragon';
      tiles[winIdx + 1] = 'void';
    }

    const stride = 130;
    const viewportHalf = 316;
    const startPx = viewportHalf - (2 * stride + 60);
    const nearMissBias = winnerId !== 'galaxy' ? randRange(24, 38) : randRange(-14, 14);
    const targetPx = viewportHalf - (winIdx * stride + 60) + nearMissBias;

    const c = state.crate;
    c.active = true;
    c.phase = 'spinning';
    c.elapsed = 0;
    c.spinDur = 1.7;
    c.holdDur = 0.95;
    c.winnerId = winnerId;
    c.tiles = tiles;
    c.winIdx = winIdx;
    c.lastTickIdx = 2;
    c.startPx = startPx;
    c.targetPx = targetPx;
    c.offsetPx = startPx;
    c.rewardSummary = '';

    if (ui && ui.crateOverlay && ui.crateTrack) {
      ui.crateTrack.innerHTML = '';
      for (let i = 0; i < tiles.length; i++) {
        const s = SEED_MAP[tiles[i]] || SEEDS[0];
        const tierCls = s.id === 'galaxy' ? 'tier-galaxy' : (s.tier === 'mythic' ? 'tier-mythic' : (s.tier === 'rare' ? 'tier-rare' : ''));
        const tile = document.createElement('div');
        tile.className = `crate-tile ${tierCls}`;
        tile.dataset.idx = String(i);
        const tierText = s.id === 'galaxy' ? 'JACKPOT' : s.tier.toUpperCase();
        tile.innerHTML =
          `<span class="crate-tile-tier">${tierText}</span>` +
          `<span class="crate-tile-ico">${s.icon}</span>` +
          `<span class="crate-tile-name">${s.name}</span>`;
        ui.crateTrack.appendChild(tile);
      }
      ui.crateTrack.style.transform = `translate3d(${startPx.toFixed(1)}px, 0, 0)`;
      if (ui.crateSub) ui.crateSub.textContent = reason;
      if (ui.crateResult) {
        ui.crateResult.className = 'crate-result';
        ui.crateResult.textContent = '✨ ROLLING PAST GALAXY PUMPKIN...';
      }
      if (ui.cratePanel) ui.cratePanel.classList.remove('jackpot-hit');
      ui.crateOverlay.classList.remove('hidden');
    }

    SFX.click();
    hapticMedium();
    return true;
  }

  function awardCrateWinner(seedId) {
    const seed = SEED_MAP[seedId] || SEEDS[3];
    const c = state.crate;

    SFX.jackpot();
    hapticSuccess();
    state.shake = Math.max(state.shake, seedId === 'galaxy' ? 11 : 6.5);
    state.screenFlash = Math.max(state.screenFlash, 0.36);
    state.screenFlashColor = seed.color;

    const plotOrder = [4, 3, 5, 1, 7, 0, 2, 6, 8];
    let emptyIdx = -1;
    for (let i = 0; i < plotOrder.length; i++) {
      const p = state.plots[plotOrder[i]];
      if (p && !p.seedId && p.wiltedTimer <= 0) {
        emptyIdx = plotOrder[i];
        break;
      }
    }

    if (emptyIdx >= 0) {
      plantPlot(emptyIdx, seedId, true);
      const p = state.plots[emptyIdx];
      p.popAnim = 0.7;
      p.flashAnim = 0.75;
      p.flashColor = '#fde047';
      spawnShockwave(p.cx, p.cy, 138, seed.color, 7);
      spawnShockwave(p.cx, p.cy, 84, '#ffffff', 5);
      spawnParticles(p.cx, p.cy, seed.color, 26, 290, 160);
      spawnFloatingText(p.cx, p.cy - 54, `🎁 FREE ${seed.name.toUpperCase()}!`, '#fde047', 1.24);
      c.rewardSummary = `🎉 WON ${seed.icon} ${seed.name.toUpperCase()} — AUTO-PLANTED FREE!`;
    } else {
      state.freeSeeds[seedId] = (state.freeSeeds[seedId] || 0) + 1;
      state.selectedSeedId = seedId;
      state.spotlightSeedId = seedId;
      state.spotlightTimer = 8.0;
      state.shopDirty = true;
      c.rewardSummary = `🎉 WON +1 FREE ${seed.icon} ${seed.name.toUpperCase()} IN SHOP!`;
      showToast(`🎁 +1 FREE ${seed.icon} ${seed.name.toUpperCase()} READY TO PLANT!`, 'jackpot', 2.8);
    }

    pushServerTicker(`🎁 [SERVER] YOU pulled a ${seed.icon} ${seed.name.toUpperCase()} from a Mystery Crate!`, true);

    if (ui && ui.crateTrack) {
      const winEl = ui.crateTrack.children[c.winIdx];
      if (winEl) winEl.classList.add('winner-locked');
      if (ui.cratePanel) ui.cratePanel.classList.add('jackpot-hit');
      if (ui.crateResult) {
        ui.crateResult.className = 'crate-result won';
        ui.crateResult.textContent = c.rewardSummary;
      }
    }
    markSaveDirty(true);
  }

  function closeMysteryCrate() {
    const c = state.crate;
    c.active = false;
    c.phase = 'idle';
    if (ui && ui.crateOverlay) {
      ui.crateOverlay.classList.add('hidden');
    }
    if (state.crateQueue.length > 0) {
      const next = state.crateQueue.shift();
      startMysteryCrate(next.reason, next.forcedWinnerId);
    }
  }

  function updateMysteryCrate(dt) {
    const c = state.crate;
    if (!c.active) return;
    c.elapsed += dt;
    if (c.phase === 'spinning') {
      const u = clamp(c.elapsed / c.spinDur, 0, 1);
      const eased = 1 - Math.pow(1 - u, 3.8);
      c.offsetPx = lerp(c.startPx, c.targetPx, eased);
      const curIdx = Math.floor((316 - c.offsetPx) / 130);
      if (curIdx !== c.lastTickIdx) {
        c.lastTickIdx = curIdx;
        SFX.crateTick(u);
        if (u > 0.62) hapticLight();
      }
      if (ui && ui.crateTrack) {
        ui.crateTrack.style.transform = `translate3d(${c.offsetPx.toFixed(1)}px, 0, 0)`;
      }
      if (u >= 1) {
        c.phase = 'reveal';
        c.elapsed = 0;
        awardCrateWinner(c.winnerId);
      }
    } else if (c.phase === 'reveal') {
      if (c.elapsed >= c.holdDur) {
        closeMysteryCrate();
      }
    }
  }

  function spawnLightningBolt(x1, y1, x2, y2, color) {
    const pts = [{ x: x1, y: y1 }];
    const segs = 7;
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      pts.push({
        x: lerp(x1, x2, t) + randRange(-26, 26),
        y: lerp(y1, y2, t) + randRange(-8, 8),
      });
    }
    pts.push({ x: x2, y: y2 });
    state.bolts.push({ pts, color, life: 0.34, maxLife: 0.34 });
  }

  function showToast(text, style = 'storm', durationSec = 2.4, sharePayload = null) {
    if (!ui || !ui.bannerStack) return;
    while (ui.bannerStack.children.length >= 2) {
      ui.bannerStack.removeChild(ui.bannerStack.firstChild);
    }
    const el = document.createElement('div');
    el.className = `toast-banner ${style}`;
    const span = document.createElement('span');
    span.textContent = text;
    el.appendChild(span);

    if (sharePayload) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-share-btn';
      btn.textContent = '📸 SHARE';
      btn.addEventListener('click', e => {
        e.stopPropagation();
        SFX.unlock();
        SFX.click();
        openShareFlow(sharePayload);
      });
      el.appendChild(btn);
    }

    ui.bannerStack.appendChild(el);
    setTimeout(() => {
      el.classList.add('fade-out');
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, Math.round(durationSec * 1000));
  }

  // ===== CORE GAMEPLAY ACTIONS =====
  function plantPlot(idx, forcedSeedId = null, isCrateAutoPlant = false) {
    const plot = state.plots[idx];
    if (!plot || plot.seedId || plot.wiltedTimer > 0) return false;

    const seedId = forcedSeedId || resolvePlantableSeedId();
    const seed = SEED_MAP[seedId];
    if (!seed) return false;

    const usingFreeCredit = !isCrateAutoPlant && (state.freeSeeds[seedId] || 0) > 0;
    let cost = 0;
    if (!isCrateAutoPlant && !usingFreeCredit) {
      if (!isSeedInStock(seedId)) return false;
      cost = getSeedEffectiveCost(seedId);
      if (state.cash < cost) return false;
      state.cash -= cost;
      if (seed.stockMode !== 'infinite') {
        state.seedStock[seedId] = Math.max(0, (state.seedStock[seedId] || 0) - 1);
      }
    } else if (usingFreeCredit) {
      state.freeSeeds[seedId] = Math.max(0, (state.freeSeeds[seedId] || 0) - 1);
      if (state.spotlightSeedId === seedId && state.freeSeeds[seedId] === 0) {
        state.spotlightSeedId = null;
      }
    }

    plot.seedId = seedId;
    plot.plantedAt = Date.now();
    plot.growProgress = 0;
    plot.ripe = false;
    plot.weight = rollCropWeight();
    plot.mutations = [];
    plot.cyclesSurvived = 0;
    plot.overripeTimer = 0;
    plot.pest = null;
    plot.bountyCount = 0;
    plot.swatLockTimer = 0;
    plot.popAnim = 0.35;

    SFX.plant();
    hapticLight();
    spawnParticles(plot.cx, plot.cy + 14, '#a16207', 8, 120, 360);
    spawnParticles(plot.cx, plot.cy, '#4ade80', 6, 110, 180);

    if (!isCrateAutoPlant) {
      if (usingFreeCredit) {
        spawnFloatingText(plot.cx, plot.cy - 26, `🎁 FREE ${seed.icon}!`, '#fde047', 1.02);
      } else if (cost === 0 && seedId === 'carrot') {
        spawnFloatingText(plot.cx, plot.cy - 26, '🌱 FREE CARROT!', '#6ee7b7', 0.95);
      } else {
        spawnFloatingText(plot.cx, plot.cy - 24, `${seed.icon} -${formatMoney(cost)}`, '#fef08a', 0.9);
      }
    }

    state.shopDirty = true;
    state.upgDirty = true;
    markSaveDirty(true);
    return true;
  }

  function applyMutationToPlot(plot, mutationId) {
    if (!plot || !plot.seedId || !MUTATIONS[mutationId]) return false;
    if (plot.mutations.includes(mutationId)) return false;

    if (plot.mutations.length >= 3) {
      let lowestIdx = 0;
      let lowestMult = getMutationMultiplier([plot.mutations[0]]);
      for (let i = 1; i < plot.mutations.length; i++) {
        const m = getMutationMultiplier([plot.mutations[i]]);
        if (m < lowestMult) {
          lowestMult = m;
          lowestIdx = i;
        }
      }
      if (MUTATIONS[mutationId].mult <= lowestMult) return false;
      plot.mutations.splice(lowestIdx, 1);
    }

    plot.mutations.push(mutationId);
    const mut = MUTATIONS[mutationId];
    plot.popAnim = 0.6;
    plot.flashAnim = 0.6;
    plot.flashColor = mut.color;

    SFX.mutate();
    if (mutationId === 'celestial' || mutationId === 'blood') {
      hapticHeavy();
    } else {
      hapticMedium();
    }

    state.shake = Math.max(state.shake, mutationId === 'celestial' ? 12 : 7.5);
    state.screenFlash = Math.max(state.screenFlash, 0.42);
    state.screenFlashColor = mut.color;

    spawnShockwave(plot.cx, plot.cy, 128, mut.color, 7);
    spawnShockwave(plot.cx, plot.cy, 76, '#ffffff', 5);
    spawnParticles(plot.cx, plot.cy, mut.color, 24, 280, 120);
    spawnFloatingText(plot.cx, plot.cy - 54, `${mut.icon} ${mut.label} ×${mut.mult}!!`, mut.color, 1.38);

    markSaveDirty(false);
    return true;
  }

  function swatPlot(idx, byTesla = false) {
    const plot = state.plots[idx];
    if (!plot || !plot.pest) return false;

    const pest = plot.pest;
    plot.pest = null;
    plot.swatLockTimer = byTesla ? 0.15 : 0.48;
    plot.popAnim = 0.35;
    plot.flashAnim = 0.32;
    plot.flashColor = byTesla ? '#c084fc' : '#4ade80';

    const cropVal = getPlotValue(plot);
    let bounty = 0;
    if (plot.bountyCount < 3) {
      bounty = Math.max(15, Math.min(25000, Math.round(cropVal * 0.06)));
      plot.bountyCount++;
      state.cash += bounty;
    }
    state.totalSwats++;

    if (byTesla) {
      spawnLightningBolt(SCARECROW_POS.x, SCARECROW_POS.y - 36, plot.cx, plot.cy - 12, '#e879f9');
      SFX.teslaZap();
      hapticLight();
      spawnFloatingText(plot.cx, plot.cy - 44, bounty > 0 ? `🗼 ZAPPED! +${formatMoney(bounty)}` : '🗼 ZAPPED!', '#e879f9', 1.05);
    } else {
      SFX.swat();
      hapticMedium();
      state.shake = Math.max(state.shake, 5.5);
      spawnFloatingText(plot.cx, plot.cy - 46, bounty > 0 ? `💥 SWATTED! +${formatMoney(bounty)}` : '💥 SWATTED!', '#4ade80', 1.18);
    }

    const splatColor = pest.type === 'frost' ? '#38bdf8' : '#a3e635';
    spawnShockwave(plot.cx, plot.cy, 88, splatColor, 5);
    spawnParticles(plot.cx, plot.cy, splatColor, 18, 240, 200);
    if (bounty > 0) {
      spawnCoinBurst(plot.cx, plot.cy - 10, 5);
      spawnFlyingCoins(plot.cx, plot.cy - 10, bounty, 5);
    }

    addStormCharge(byTesla ? 8 : 18);
    advanceQuest('swat', 1);

    state.shopDirty = true;
    state.upgDirty = true;
    markSaveDirty(false);
    return true;
  }

  function spoilPlot(idx, reasonText) {
    const plot = state.plots[idx];
    if (!plot || !plot.seedId) return;

    plot.seedId = null;
    plot.growProgress = 0;
    plot.ripe = false;
    plot.weight = 1.0;
    plot.mutations = [];
    plot.cyclesSurvived = 0;
    plot.overripeTimer = 0;
    plot.pest = null;
    plot.bountyCount = 0;
    plot.wiltedTimer = 1.45;
    plot.flashAnim = 0.5;
    plot.flashColor = '#ef4444';

    SFX.spoil();
    hapticError();
    state.shake = Math.max(state.shake, 8);
    spawnParticles(plot.cx, plot.cy, '#78716c', 16, 170, 260);
    spawnParticles(plot.cx, plot.cy, '#ef4444', 10, 190, 220);
    spawnFloatingText(plot.cx, plot.cy - 34, reasonText || '🥀 SPOILED! $0', '#f87171', 1.15);
    showToast(`🥀 CROP LOST! ${reasonText === '🥀 OVERRIPE!' ? 'HARVEST UNSTABLE CROPS!' : 'SWIPE PESTS FASTER!'}`, 'blight', 2.4);
    markSaveDirty(true);
  }

  function harvestPlot(idx) {
    const plot = state.plots[idx];
    if (!plot || !plot.seedId || !plot.ripe) return 0;
    if (plot.pest) {
      swatPlot(idx, false);
      return 0;
    }
    if (plot.swatLockTimer > 0) return 0;

    if (state.harvestComboTimer > 0) state.harvestCombo++;
    else state.harvestCombo = 1;
    state.harvestComboTimer = 4.5;
    state.comboPop = 1.0;

    const seed = SEED_MAP[plot.seedId];
    const comboMult = getComboMultiplier(state.harvestCombo);
    const value = Math.max(1, Math.round(getPlotValue(plot) * comboMult));
    const snapshot = {
      seedId: plot.seedId,
      weight: plot.weight,
      mutations: plot.mutations.slice(),
      value,
    };

    state.cash += value;
    state.totalHarvested++;
    state.hasHarvestedOnce = true;

    const isMutated = snapshot.mutations.length > 0;
    const isGiant = snapshot.weight >= 1.8;
    const isTitanic = snapshot.weight >= 2.3;
    const isMega = value >= 500 || isMutated || isGiant;
    const isCelestial = snapshot.mutations.includes('celestial') || value >= 25000;
    const topMut = isMutated ? MUTATIONS[snapshot.mutations[snapshot.mutations.length - 1]] : null;
    const ringColor = topMut ? topMut.color : (isGiant ? '#fde047' : '#6ee7b7');

    plot.seedId = null;
    plot.growProgress = 0;
    plot.ripe = false;
    plot.weight = 1.0;
    plot.mutations = [];
    plot.cyclesSurvived = 0;
    plot.overripeTimer = 0;
    plot.pest = null;
    plot.bountyCount = 0;
    plot.popAnim = 0.45;
    plot.flashAnim = 0.5;
    plot.flashColor = isMega ? '#fde047' : '#6ee7b7';

    SFX.slash();
    SFX.comboCoin(state.harvestCombo - 1);
    if (isMutated || isGiant) {
      state.hitStopTimer = 0.055;
      state.camZoom = 1.07;
      state.camFocusX = lerp(360, plot.cx, 0.45);
      state.camFocusY = lerp(576, plot.cy, 0.45);
    }

    if (isMega) {
      SFX.jackpot();
      hapticSuccess();
      state.shake = Math.max(state.shake, isCelestial ? 12 : 7);
      state.screenFlash = Math.max(state.screenFlash, isCelestial ? 0.38 : 0.22);
      state.screenFlashColor = isCelestial ? '#e879f9' : ringColor;
    } else {
      hapticLight();
    }

    spawnCoinBurst(plot.cx, plot.cy - 14, isCelestial ? 22 : (isMega ? 14 : 7));
    spawnFlyingCoins(plot.cx, plot.cy - 14, value, isCelestial ? 14 : (isMega ? 10 : 6));
    spawnParticles(plot.cx, plot.cy, seed ? seed.color : '#fde047', isMega ? 24 : 12, isMega ? 290 : 180, 220);
    spawnShockwave(plot.cx, plot.cy, isMega ? 136 : 78, ringColor, isMega ? 7 : 4);
    if (isMutated || isGiant) {
      spawnShockwave(plot.cx, plot.cy, 86, '#ffffff', 5);
    }

    const comboTag = state.harvestCombo >= 2 ? ` · ${state.harvestCombo}x!` : '!';
    spawnFloatingText(plot.cx, plot.cy - 42, `+${formatMoney(value)}${comboTag}`, isMega ? '#fde047' : '#a7f3d0', isMega ? 1.35 : 1.08);
    if (isTitanic) {
      spawnFloatingText(plot.cx, plot.cy - 78, `⚖️ ${snapshot.weight.toFixed(1)}x TITANIC!!`, '#fef08a', 1.32);
    } else if (isGiant) {
      spawnFloatingText(plot.cx, plot.cy - 74, `⚖️ ${snapshot.weight.toFixed(1)}x GIANT!!`, '#fde047', 1.18);
    }

    if (state.harvestCombo === 5) {
      showToast('🌟 x5 HARVEST FRENZY! 2.0x VALUE BOOST!', 'jackpot', 2.4);
    }

    let beatRecord = false;
    if (value > state.bestCropValue) {
      state.bestCropValue = value;
      state.bestCropInfo = snapshot;
      beatRecord = true;
      try {
        lib.addPlayerScoreToLeaderboard?.(Math.round(state.bestCropValue));
      } catch (_) {}
    }

    if (isCelestial || (isMutated && value >= 5000)) {
      const label = snapshot.mutations.includes('celestial') ? '☄️ CELESTIAL JACKPOT!' : '⚡ MEGA MUTANT HARVEST!';
      showToast(`${label} ${formatMoney(value)}!`, 'jackpot', 3.6, snapshot);
    } else if (beatRecord && value >= 1000) {
      showToast(`🏆 NEW RECORD CROP! ${formatMoney(value)}!`, 'jackpot', 3.2, snapshot);
    }

    if (isMutated || isGiant || value >= 300 || state.harvestCombo >= 5) {
      const prefix = topMut ? topMut.label + ' ' : (isTitanic ? `${snapshot.weight.toFixed(1)}x TITANIC ` : (isGiant ? `${snapshot.weight.toFixed(1)}x GIANT ` : ''));
      const leadIco = topMut ? topMut.icon : (isGiant ? '⚖️' : '🔥');
      pushServerTicker(`${leadIco} [SERVER] YOU harvested a ${prefix}${seed ? seed.name : 'Crop'} (${formatMoney(value)})!`, true);
    }

    addStormCharge(isMutated || isGiant ? 22 : 14);

    let questCrate = false;
    if (advanceQuest('harvest', 1)) questCrate = true;
    if (isMutated && advanceQuest('mutated_harvest', 1)) questCrate = true;
    if (advanceQuest('combo', state.harvestCombo)) questCrate = true;
    if (advanceQuest('single_value', value)) questCrate = true;

    const goldenDropChance = snapshot.mutations.includes('gold') ? 0.16 : 0.10;
    if (!questCrate && state.totalHarvested >= 4 && Math.random() < goldenDropChance) {
      queueMysteryCrate('✨ GOLDEN HARVEST CRATE DROP!');
    }

    state.shopDirty = true;
    state.upgDirty = true;
    markSaveDirty(true);
    return value;
  }

  function buyUpgrade(key) {
    const def = UPGRADES.find(u => u.key === key);
    if (!def) return false;
    const lv = state.upgrades[key] || 1;
    if (lv >= def.maxLv) return false;
    const cost = def.costs[lv - 1];
    if (state.cash < cost) return false;

    state.cash -= cost;
    state.upgrades[key] = lv + 1;
    SFX.upgrade();
    hapticSuccess();
    state.screenFlash = Math.max(state.screenFlash, 0.22);
    state.screenFlashColor = '#fde047';

    if (key === 'scarecrow') {
      state.scarecrowZapCd = Math.min(state.scarecrowZapCd, SCARECROW_ZAP_CDS[state.upgrades.scarecrow - 1]);
      spawnShockwave(SCARECROW_POS.x, SCARECROW_POS.y, 110, '#c084fc', 6);
    } else if (key === 'sprinkler') {
      spawnShockwave(SPRINKLER_POS.x, SPRINKLER_POS.y, 130, '#38bdf8', 6);
    }

    showToast(`${def.icon} ${def.name} LV ${lv + 1}!`, 'mythic', 2.2);
    state.shopDirty = true;
    state.upgDirty = true;
    markSaveDirty(true);
    return true;
  }

  function selectSeed(seedId) {
    if (!SEED_MAP[seedId]) return;
    state.selectedSeedId = seedId;
    SFX.click();
    hapticLight();
    state.shopDirty = true;
  }

  // ===== WEATHER & BLIGHT SYSTEMS =====
  function triggerWeather(weatherId, fromMegaStorm = false) {
    const cfg = getCfg();
    const cycle = Math.max(10, cfg.weatherCycleSec);
    const prevWasStorm = state.weatherId !== 'sunny';

    if (prevWasStorm && weatherId === 'sunny') {
      state.postStormSurgeTimer = 6.0;
      for (let i = 0; i < state.plots.length; i++) {
        const p = state.plots[i];
        if (p.seedId && p.ripe) {
          p.cyclesSurvived++;
          if (p.cyclesSurvived === 2) {
            spawnFloatingText(p.cx, p.cy - 44, '⚠️ UNSTABLE!', '#fbbf24', 1.05);
          } else if (p.cyclesSurvived >= 3 && p.overripeTimer <= 0) {
            p.overripeTimer = 6.0;
            spawnFloatingText(p.cx, p.cy - 46, '⚠️ WITHERING!', '#f87171', 1.12);
          }
        }
      }
    }

    state.weatherId = weatherId;
    state.lastAnticipationSec = 0;
    const isStorm = weatherId !== 'sunny';
    const dur = isStorm ? Math.max(6, cycle * 0.52) : Math.max(5, cycle * 0.48);
    state.weatherDuration = dur;
    state.weatherTimer = dur;
    state.stormStrikeTimer = isStorm ? 2.2 : 99;

    const w = WEATHERS[weatherId] || WEATHERS.sunny;
    if (isStorm) {
      SFX.thunderCrack();
      hapticHeavy();
      state.shake = Math.max(state.shake, fromMegaStorm ? 11 : 8.5);
      state.screenFlash = Math.max(state.screenFlash, 0.54);
      state.screenFlashColor = w.accent;
      showToast(`${fromMegaStorm ? '⚡ MEGA ' : ''}${w.icon} ${w.name}! ${w.bonusText}`, 'storm', 2.9);

      const strikeCount = (fromMegaStorm || weatherId === 'meteor') ? 3 : 2;
      for (let k = 0; k < strikeCount; k++) {
        state.pendingStrikes.push({ delay: 0.14 + k * 0.42 });
      }
    } else {
      showToast('☀️ SUNNY BLOOM! 1.35x FAST GROWTH!', 'mythic', 2.0);
    }
  }

  function triggerStormStrike() {
    const w = WEATHERS[state.weatherId];
    if (!w || !w.mutationId) return false;

    const ripeCandidates = [];
    const growingCandidates = [];
    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      if (!p.seedId || p.mutations.includes(w.mutationId)) continue;
      if (p.ripe) ripeCandidates.push(p);
      else growingCandidates.push(p);
    }

    let target = null;
    if (ripeCandidates.length > 0 && (growingCandidates.length === 0 || Math.random() < 0.72)) {
      target = ripeCandidates[randInt(0, ripeCandidates.length - 1)];
    } else if (growingCandidates.length > 0) {
      target = growingCandidates[randInt(0, growingCandidates.length - 1)];
    }

    if (!target) return false;

    if (state.weatherId === 'thunder') {
      spawnLightningBolt(target.cx + randRange(-70, 70), 90, target.cx, target.cy - 10, '#7dd3fc');
    } else if (state.weatherId === 'meteor') {
      state.meteors.push({
        x: target.cx - 190,
        y: 80,
        tx: target.cx,
        ty: target.cy,
        life: 0.32,
        maxLife: 0.32,
      });
    } else {
      spawnLightningBolt(target.cx, 120, target.cx, target.cy - 10, w.accent);
    }

    return applyMutationToPlot(target, w.mutationId);
  }

  function spawnBlightWave(forceCount = 0) {
    const cfg = getCfg();
    const diff = clamp(cfg.blightDifficulty, 0.4, 3.0);
    const eligible = [];
    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      if (!p.seedId || p.pest) continue;
      if (p.ripe || (p.mutations.length > 0 && p.growProgress >= 0.7)) {
        eligible.push(p);
      }
    }
    if (eligible.length === 0) return 0;

    eligible.sort((a, b) => getPlotValue(b) - getPlotValue(a));

    let count = forceCount > 0 ? forceCount : 1;
    if (forceCount <= 0) {
      const mutatedCount = eligible.filter(p => p.mutations.length > 0).length;
      if (eligible.length >= 4 && (mutatedCount >= 2 || state.weatherId !== 'sunny')) {
        count = Math.random() < 0.52 ? 2 : 1;
      }
      if (eligible.length >= 6 && mutatedCount >= 3 && Math.random() < 0.28) {
        count = 3;
      }
    }
    count = Math.min(count, eligible.length);

    const scareSlow = SCARECROW_SLOW[state.upgrades.scarecrow - 1] || 0;
    let spawned = 0;
    for (let i = 0; i < count; i++) {
      const p = eligible[i];
      const mult = getMutationMultiplier(p.mutations);
      let baseDur = 3.45;
      if (mult >= 50) baseDur = 2.35;
      else if (mult >= 12) baseDur = 2.75;
      else if (mult >= 3) baseDur = 3.05;

      const duration = Math.max(1.4, (baseDur / diff) * (1 + scareSlow));
      const pestType = (state.weatherId === 'rainbow' || state.weatherId === 'meteor' || Math.random() < 0.42) ? 'frost' : 'locust';
      p.pest = {
        type: pestType,
        spoilProgress: 0,
        duration,
        age: 0,
        seedPhase: Math.random() * Math.PI * 2,
      };
      spawnShockwave(p.cx, p.cy, 80, '#ef4444', 5);
      spawned++;
    }

    if (spawned > 0) {
      hapticMedium();
      showToast(
        spawned > 1 ? `🐛 ${spawned}x BLIGHT SWARM! SWIPE TO SWAT!` : '🐛 BLIGHT ATTACK! SWIPE TO SWAT!',
        'blight',
        2.3
      );
    }
    return spawned;
  }

  // ===== SIMULATION LOOP =====
  function stepSimulation(rawDt) {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    const cfg = getCfg();
    state.time += dt;

    updateMysteryCrate(dt);

    if (state.cashPillPunch > 0) {
      state.cashPillPunch = Math.max(0, state.cashPillPunch - dt);
      if (state.cashPillPunch === 0 && ui && ui.cashPill) {
        ui.cashPill.classList.remove('bump');
      }
    }
    if (state.questFlashTimer > 0) state.questFlashTimer = Math.max(0, state.questFlashTimer - dt);
    if (state.spotlightTimer > 0) {
      state.spotlightTimer = Math.max(0, state.spotlightTimer - dt);
      if (state.spotlightTimer === 0) {
        state.spotlightSeedId = null;
        state.shopDirty = true;
      }
    }

    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
      return;
    }

    state.camZoom = lerp(state.camZoom, 1.0, Math.min(1, dt * 11));
    if (Math.abs(state.camZoom - 1.0) < 0.001) state.camZoom = 1.0;
    if (state.comboPop > 0) state.comboPop = Math.max(0, state.comboPop - dt * 5.2);

    if (state.harvestComboTimer > 0) {
      state.harvestComboTimer = Math.max(0, state.harvestComboTimer - dt);
      if (state.harvestComboTimer === 0) state.harvestCombo = 0;
    }

    state.sprinklerAngle += dt * (1.8 + (state.upgrades.sprinkler - 1) * 1.4);

    // Smooth sky & meadow color interpolation
    const wDef = WEATHERS[state.weatherId] || WEATHERS.sunny;
    const blend = Math.min(1, dt * 2.4);
    for (let c = 0; c < 3; c++) {
      state.skyRgbTop[c] = lerp(state.skyRgbTop[c], wDef.skyTop[c], blend);
      state.skyRgbBot[c] = lerp(state.skyRgbBot[c], wDef.skyBot[c], blend);
      state.meadowRgbTop[c] = lerp(state.meadowRgbTop[c], wDef.meadowTop[c], blend);
      state.meadowRgbBot[c] = lerp(state.meadowRgbBot[c], wDef.meadowBot[c], blend);
    }

    // Weather cycle & final 3-second anticipation
    state.weatherTimer -= dt;
    if (state.weatherId === 'sunny' && state.weatherTimer > 0 && state.weatherTimer <= 3.0) {
      const secLeft = Math.ceil(state.weatherTimer);
      if (secLeft >= 1 && secLeft <= 3 && secLeft !== state.lastAnticipationSec) {
        state.lastAnticipationSec = secLeft;
        SFX.stormAnticipation(secLeft);
        hapticLight();
      }
      const windIntensity = 1 + (3.0 - state.weatherTimer) * 0.6;
      for (let i = 0; i < state.windStreaks.length; i++) {
        const ws = state.windStreaks[i];
        ws.x -= ws.speed * windIntensity * dt;
        ws.y += ws.speed * 0.14 * dt;
        if (ws.x + ws.len < -20 || ws.y > 870) {
          ws.x = CANVAS_W + randRange(10, 140);
          ws.y = randRange(100, 810);
        }
      }
    }

    if (state.weatherTimer <= 0) {
      if (state.weatherId === 'sunny') {
        const nextStorm = STORM_ORDER[state.nextStormIdx % STORM_ORDER.length];
        state.nextStormIdx = (state.nextStormIdx + 1) % STORM_ORDER.length;
        triggerWeather(nextStorm, false);
      } else {
        triggerWeather('sunny', false);
      }
    }

    // Staggered storm opening beams
    for (let i = state.pendingStrikes.length - 1; i >= 0; i--) {
      state.pendingStrikes[i].delay -= dt;
      if (state.pendingStrikes[i].delay <= 0) {
        state.pendingStrikes.splice(i, 1);
        triggerStormStrike();
      }
    }

    // Active storm strikes
    if (state.weatherId !== 'sunny') {
      state.stormStrikeTimer -= dt;
      if (state.stormStrikeTimer <= 0) {
        triggerStormStrike();
        state.stormStrikeTimer = randRange(2.1, 2.9);
      }
    }

    // Live [SERVER] flex ticker rotation
    state.tickerTimer -= dt;
    if (state.tickerTimer <= 0) {
      state.tickerIdx = (state.tickerIdx + 1) % SERVER_FLEX_FEED.length;
      pushServerTicker(SERVER_FLEX_FEED[state.tickerIdx], false);
    }

    if (state.postStormSurgeTimer > 0) {
      state.postStormSurgeTimer = Math.max(0, state.postStormSurgeTimer - dt);
    }

    // Rotating Seed Shop restock timer
    state.shopRestockTimer -= dt;
    if (state.shopRestockTimer <= 0) {
      rollShopStock(false);
    }

    // Update all 9 plots
    const growthMult = getGrowthRateMult();
    let eligibleForBlight = 0;
    let activePestCount = 0;
    let mostUrgentPestPlot = null;

    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      if (p.popAnim > 0) p.popAnim = Math.max(0, p.popAnim - dt * 2.2);
      if (p.flashAnim > 0) p.flashAnim = Math.max(0, p.flashAnim - dt * 2.0);
      if (p.swatLockTimer > 0) p.swatLockTimer = Math.max(0, p.swatLockTimer - dt);
      if (p.wiltedTimer > 0) p.wiltedTimer = Math.max(0, p.wiltedTimer - dt);

      if (!p.seedId) continue;
      const seed = SEED_MAP[p.seedId];
      if (!seed) continue;

      if (!p.ripe) {
        p.growProgress += (dt * growthMult) / seed.growSec;
        if (p.growProgress >= 1) {
          p.growProgress = 1;
          p.ripe = true;
          p.popAnim = 0.5;
          p.flashAnim = 0.35;
          p.flashColor = '#fef08a';
          spawnParticles(p.cx, p.cy - 10, seed.glow, 10, 140, 100);
          if (Math.random() < getScytheGoldChance() && !p.mutations.includes('gold')) {
            applyMutationToPlot(p, 'gold');
          }
        }
      }

      if (p.ripe && p.overripeTimer > 0) {
        p.overripeTimer -= dt;
        if (p.overripeTimer <= 0) {
          spoilPlot(i, '🥀 OVERRIPE!');
          continue;
        }
      }

      if (p.pest) {
        activePestCount++;
        p.pest.age += dt;
        p.pest.spoilProgress += dt / p.pest.duration;
        if (!mostUrgentPestPlot || p.pest.spoilProgress > mostUrgentPestPlot.pest.spoilProgress) {
          mostUrgentPestPlot = p;
        }
        if (p.pest.spoilProgress >= 1) {
          spoilPlot(i, '🥀 SPOILED! $0');
          continue;
        }
      } else if (p.ripe || (p.mutations.length > 0 && p.growProgress >= 0.7)) {
        eligibleForBlight++;
      }
    }

    // Tesla Scarecrow auto-zap
    const zapMaxCd = SCARECROW_ZAP_CDS[state.upgrades.scarecrow - 1];
    if (state.upgrades.scarecrow >= 2) {
      if (state.scarecrowZapCd > 0) state.scarecrowZapCd = Math.max(0, state.scarecrowZapCd - dt);
      if (state.scarecrowZapCd <= 0 && mostUrgentPestPlot && mostUrgentPestPlot.pest.age >= 0.45) {
        swatPlot(mostUrgentPestPlot.index, true);
        state.scarecrowZapCd = zapMaxCd;
      }
    }

    // Blight wave spawning
    if (eligibleForBlight > 0 && state.time > 3.5) {
      const surge = (state.weatherId !== 'sunny' || state.postStormSurgeTimer > 0) ? 1.65 : 1.0;
      const hoardMult = 1 + Math.max(0, eligibleForBlight - 1) * 0.24;
      const diff = clamp(cfg.blightDifficulty, 0.4, 3.0);
      state.blightSpawnTimer -= dt * surge * hoardMult * diff;
      if (state.blightSpawnTimer <= 0) {
        spawnBlightWave(0);
        state.blightSpawnTimer = randRange(5.6, 7.8);
      }
    }

    // Sprinkler mist droplets when upgraded
    if (state.upgrades.sprinkler >= 2 && Math.random() < dt * (4 + state.upgrades.sprinkler * 2)) {
      const a = state.sprinklerAngle;
      state.particles.push({
        x: SPRINKLER_POS.x + Math.cos(a) * 14,
        y: SPRINKLER_POS.y + Math.sin(a) * 14,
        vx: Math.cos(a) * randRange(95, 165),
        vy: Math.sin(a) * randRange(95, 165) - 30,
        gravity: 160,
        color: '#7dd3fc',
        size: randRange(2.4, 4.2),
        life: 0.45,
        maxLife: 0.45,
        shape: 'circle',
      });
    }

    // Ambient fireflies & weather rain
    for (let i = 0; i < state.fireflies.length; i++) {
      const f = state.fireflies[i];
      f.phase += dt * 2.6;
      f.x += (f.vx + Math.sin(f.phase) * 12) * dt;
      f.y += (f.vy + Math.cos(f.phase * 0.8) * 9) * dt;
      if (f.x < 16) f.x = CANVAS_W - 16;
      if (f.x > CANVAS_W - 16) f.x = 16;
      if (f.y < 140) f.y = 840;
      if (f.y > 845) f.y = 145;
    }

    if (state.weatherId === 'thunder' || state.weatherId === 'rainbow') {
      for (let i = 0; i < state.rainDrops.length; i++) {
        const r = state.rainDrops[i];
        r.x -= r.speed * 0.16 * dt;
        r.y += r.speed * dt;
        if (r.y > 880) {
          r.y = randRange(-40, 20);
          r.x = randRange(0, CANVAS_W + 90);
        }
      }
    }

    // FX lifetimes
    for (let i = state.scytheTrail.length - 1; i >= 0; i--) {
      state.scytheTrail[i].life -= dt;
      if (state.scytheTrail[i].life <= 0) state.scytheTrail.splice(i, 1);
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { state.particles.splice(i, 1); continue; }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) { state.floatingTexts.splice(i, 1); continue; }
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.28, dt);
    }

    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) { state.shockwaves.splice(i, 1); continue; }
      const prog = 1 - sw.life / sw.maxLife;
      sw.r = lerp(16, sw.maxR, 1 - Math.pow(1 - prog, 3));
    }

    for (let i = state.bolts.length - 1; i >= 0; i--) {
      state.bolts[i].life -= dt;
      if (state.bolts[i].life <= 0) state.bolts.splice(i, 1);
    }

    for (let i = state.meteors.length - 1; i >= 0; i--) {
      state.meteors[i].life -= dt;
      if (state.meteors[i].life <= 0) state.meteors.splice(i, 1);
    }

    // Physical flying coins arching to top-left $CASH pill
    let pendingAirCash = 0;
    for (let i = state.flyingCoins.length - 1; i >= 0; i--) {
      const fc = state.flyingCoins[i];
      if (fc.delay > 0) {
        fc.delay -= dt;
        pendingAirCash += fc.amount;
        continue;
      }
      fc.t += dt / fc.dur;
      if (fc.t >= 1) {
        state.displayCash = Math.min(state.cash, state.displayCash + fc.amount);
        triggerCashPillPunch();
        SFX.coinArrive(state.time);
        spawnParticles(fc.tx, fc.ty, '#fde047', 3, 95, 120);
        state.flyingCoins.splice(i, 1);
        continue;
      }
      const u = fc.t * fc.t * (3 - 2 * fc.t);
      const inv = 1 - u;
      fc.x = inv * inv * fc.x0 + 2 * inv * u * fc.cx + u * u * fc.tx;
      fc.y = inv * inv * fc.y0 + 2 * inv * u * fc.cy + u * u * fc.ty;
      pendingAirCash += fc.amount;
    }

    // Smooth rolling displayCash convergence
    const rollTarget = Math.max(0, state.cash - pendingAirCash);
    if (state.displayCash > state.cash) {
      state.displayCash = lerp(state.displayCash, state.cash, Math.min(1, dt * 22));
      if (Math.abs(state.displayCash - state.cash) < 1) state.displayCash = state.cash;
    } else if (state.displayCash < rollTarget) {
      state.displayCash = lerp(state.displayCash, rollTarget, Math.min(1, dt * 14));
      if (Math.abs(rollTarget - state.displayCash) < 1) state.displayCash = rollTarget;
    }
    if (state.flyingCoins.length === 0 && Math.abs(state.cash - state.displayCash) < 1.5) {
      state.displayCash = state.cash;
    }

    state.shake *= Math.pow(0.002, dt);
    if (state.shake < 0.2) state.shake = 0;
    if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt * 1.8);

    // Debounced cloud save
    if (state.dirtySave) {
      state.saveTimer -= dt;
      if (state.saveTimer <= 0) {
        state.dirtySave = false;
        saveCloudState();
      }
    }

    // Throttled HUD updates
    state.hudAccum += dt;
    if (state.hudAccum >= 0.1) {
      state.hudAccum = 0;
      updateHudDOM(activePestCount);
    }
  }

  // ===== CANVAS 2D RENDERER =====
  function rgbCss(arr, alpha = 1) {
    const r = Math.round(arr[0]);
    const g = Math.round(arr[1]);
    const b = Math.round(arr[2]);
    return alpha < 1 ? `rgba(${r},${g},${b},${alpha})` : `rgb(${r},${g},${b})`;
  }

  function drawRoundedRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  }

  function drawScenery(g) {
    // Sky panorama
    const skyGrad = g.createLinearGradient(0, 0, 0, 320);
    skyGrad.addColorStop(0, rgbCss(state.skyRgbTop));
    skyGrad.addColorStop(1, rgbCss(state.skyRgbBot));
    g.fillStyle = skyGrad;
    g.fillRect(0, 0, CANVAS_W, 330);

    // Celestial body by weather
    if (state.weatherId === 'sunny') {
      const sunGrad = g.createRadialGradient(585, 205, 8, 585, 205, 92);
      sunGrad.addColorStop(0, 'rgba(254, 249, 195, 0.96)');
      sunGrad.addColorStop(0.35, 'rgba(251, 191, 36, 0.42)');
      sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      g.fillStyle = sunGrad;
      g.beginPath();
      g.arc(585, 205, 92, 0, Math.PI * 2);
      g.fill();
    } else if (state.weatherId === 'blood') {
      const mGrad = g.createRadialGradient(575, 205, 10, 575, 205, 96);
      mGrad.addColorStop(0, '#fecdd3');
      mGrad.addColorStop(0.28, '#e11d48');
      mGrad.addColorStop(0.6, 'rgba(190, 18, 60, 0.35)');
      mGrad.addColorStop(1, 'rgba(190, 18, 60, 0)');
      g.fillStyle = mGrad;
      g.beginPath();
      g.arc(575, 205, 96, 0, Math.PI * 2);
      g.fill();
    } else if (state.weatherId === 'rainbow') {
      const colors = ['#f43f5e', '#f59e0b', '#facc15', '#34d399', '#38bdf8', '#a855f7'];
      g.save();
      g.globalAlpha = 0.42;
      for (let i = 0; i < colors.length; i++) {
        g.strokeStyle = colors[i];
        g.lineWidth = 8;
        g.beginPath();
        g.arc(360, 318, 286 - i * 9, Math.PI * 1.05, Math.PI * 1.95);
        g.stroke();
      }
      g.restore();
    } else if (state.weatherId === 'meteor') {
      g.fillStyle = 'rgba(248, 250, 252, 0.72)';
      for (let i = 0; i < 24; i++) {
        const sx = (i * 97 + 41) % CANVAS_W;
        const sy = 152 + ((i * 53) % 120);
        const tw = 0.4 + 0.6 * Math.sin(state.time * 4 + i);
        g.globalAlpha = tw;
        g.beginPath();
        g.arc(sx, sy, (i % 3 === 0) ? 2.4 : 1.4, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }

    // Rolling hills silhouette
    g.fillStyle = state.weatherId === 'sunny' ? 'rgba(26, 98, 72, 0.75)' : 'rgba(15, 34, 48, 0.75)';
    g.beginPath();
    g.moveTo(0, 280);
    g.quadraticCurveTo(180, 224, 370, 266);
    g.quadraticCurveTo(560, 298, 720, 240);
    g.lineTo(720, 320);
    g.lineTo(0, 320);
    g.closePath();
    g.fill();

    // Cozy greenhouse silhouette on right-back
    g.save();
    g.translate(544, 214);
    g.fillStyle = 'rgba(15, 38, 54, 0.78)';
    g.strokeStyle = 'rgba(167, 243, 208, 0.45)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 62);
    g.lineTo(0, 24);
    g.lineTo(64, 0);
    g.lineTo(128, 24);
    g.lineTo(128, 62);
    g.closePath();
    g.fill();
    g.stroke();
    // Warm greenhouse glow inside
    g.fillStyle = 'rgba(253, 224, 71, 0.28)';
    g.fillRect(14, 28, 28, 30);
    g.fillRect(50, 28, 28, 30);
    g.fillRect(86, 28, 28, 30);
    g.restore();

    // Lush garden meadow ground
    const meadowGrad = g.createLinearGradient(0, 265, 0, CANVAS_H);
    meadowGrad.addColorStop(0, rgbCss(state.meadowRgbTop));
    meadowGrad.addColorStop(0.55, rgbCss(state.meadowRgbBot));
    meadowGrad.addColorStop(1, '#09151d');
    g.fillStyle = meadowGrad;
    g.fillRect(0, 265, CANVAS_W, CANVAS_H - 265);

    // Subtle meadow grass tufts
    g.fillStyle = 'rgba(134, 239, 172, 0.14)';
    for (let i = 0; i < 24; i++) {
      const gx = 28 + (i * 113) % 664;
      const gy = 294 + (i * 79) % 555;
      g.beginPath();
      g.ellipse(gx, gy, 16, 5, 0, 0, Math.PI * 2);
      g.fill();
    }

    // Wooden fence behind the 3x3 garden
    g.fillStyle = '#5c3a21';
    g.fillRect(28, 272, CANVAS_W - 56, 7);
    g.fillRect(28, 286, CANVAS_W - 56, 7);
    for (let fx = 38; fx <= CANVAS_W - 44; fx += 44) {
      g.fillStyle = '#7c4d2b';
      drawRoundedRect(g, fx, 258, 12, 42, 4);
      g.fill();
      g.fillStyle = '#a16207';
      g.fillRect(fx + 2, 260, 3, 38);
    }

    // Cozy warm lantern on right fence post
    const lanX = 638;
    const lanY = 250;
    const lanPulse = 0.88 + 0.12 * Math.sin(state.time * 4.5);
    const lanGlow = g.createRadialGradient(lanX, lanY, 4, lanX, lanY, 54 * lanPulse);
    lanGlow.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
    lanGlow.addColorStop(0.45, 'rgba(251, 191, 36, 0.25)');
    lanGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    g.fillStyle = lanGlow;
    g.beginPath();
    g.arc(lanX, lanY, 54 * lanPulse, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#334155';
    drawRoundedRect(g, lanX - 10, lanY - 12, 20, 24, 5);
    g.fill();
    g.fillStyle = '#fef08a';
    drawRoundedRect(g, lanX - 6, lanY - 7, 12, 14, 3);
    g.fill();

    // Tesla Scarecrow on left fence
    drawTeslaScarecrow(g);
  }

  function drawTeslaScarecrow(g) {
    const lv = state.upgrades.scarecrow;
    const { x, y } = SCARECROW_POS;
    g.save();
    g.translate(x, y);

    // Pole & crossbar
    g.fillStyle = '#6b4423';
    g.fillRect(-5, -24, 10, 62);
    g.fillRect(-26, -8, 52, 8);

    // Straw/coat torso
    g.fillStyle = lv >= 2 ? '#4c1d95' : '#b45309';
    drawRoundedRect(g, -14, -10, 28, 28, 7);
    g.fill();

    // Head / Tesla orb
    if (lv >= 2) {
      const glowR = 26 + lv * 4;
      const tGlow = g.createRadialGradient(0, -28, 3, 0, -28, glowR);
      tGlow.addColorStop(0, 'rgba(232, 121, 249, 0.95)');
      tGlow.addColorStop(0.5, 'rgba(168, 85, 247, 0.35)');
      tGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
      g.fillStyle = tGlow;
      g.beginPath();
      g.arc(0, -28, glowR, 0, Math.PI * 2);
      g.fill();

      // Copper coils
      g.strokeStyle = '#fbbf24';
      g.lineWidth = 3;
      for (let r = 0; r < Math.min(3, lv - 1); r++) {
        g.beginPath();
        g.ellipse(0, -14 - r * 5, 11 - r * 1.5, 3.5, 0, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = '#f0abfc';
      g.beginPath();
      g.arc(0, -30, 10, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(-3, -33, 3.5, 0, Math.PI * 2);
      g.fill();
    } else {
      // Cozy pumpkin-head wood scarecrow
      g.fillStyle = '#f59e0b';
      g.beginPath();
      g.arc(0, -24, 12, 0, Math.PI * 2);
      g.fill();
      // Hat
      g.fillStyle = '#451a03';
      g.beginPath();
      g.moveTo(-18, -32);
      g.lineTo(18, -32);
      g.lineTo(0, -48);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  function drawCropArt(g, seedId, radius, t, allowSprite = true) {
    const seed = SEED_MAP[seedId];
    if (!seed) return;

    const spriteImg = allowSprite && seed.spriteId ? getLoadedSprite(seed.spriteId) : null;
    if (spriteImg) {
      const size = radius * 2.25;
      g.save();
      // Rainbow/nebula aura behind CDN sprite
      const aura = g.createRadialGradient(0, 0, size * 0.14, 0, 0, size * 0.62);
      aura.addColorStop(0, seed.id === 'galaxy' ? 'rgba(192, 132, 252, 0.72)' : 'rgba(251, 113, 133, 0.62)');
      aura.addColorStop(0.65, seed.id === 'galaxy' ? 'rgba(56, 189, 248, 0.28)' : 'rgba(250, 204, 21, 0.25)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = aura;
      g.beginPath();
      g.arc(0, 0, size * 0.62, 0, Math.PI * 2);
      g.fill();
      g.drawImage(spriteImg, -size * 0.5, -size * 0.5, size, size);
      g.restore();
      return;
    }

    g.save();
    if (seedId === 'carrot') {
      // Leafy plume
      g.fillStyle = '#22c55e';
      for (let i = -1; i <= 1; i++) {
        g.beginPath();
        g.ellipse(i * radius * 0.25, -radius * 0.68, radius * 0.17, radius * 0.42, i * 0.35, 0, Math.PI * 2);
        g.fill();
      }
      // Juicy tapered orange root
      const grad = g.createLinearGradient(-radius * 0.5, -radius * 0.4, radius * 0.5, radius * 0.8);
      grad.addColorStop(0, '#fed7aa');
      grad.addColorStop(0.35, '#fb923c');
      grad.addColorStop(1, '#c2410c');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(-radius * 0.46, -radius * 0.36);
      g.quadraticCurveTo(0, -radius * 0.58, radius * 0.46, -radius * 0.36);
      g.quadraticCurveTo(radius * 0.34, radius * 0.38, 0, radius * 0.82);
      g.quadraticCurveTo(-radius * 0.34, radius * 0.38, -radius * 0.46, -radius * 0.36);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.45)';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(-radius * 0.16, -radius * 0.1);
      g.lineTo(radius * 0.16, -radius * 0.1);
      g.moveTo(-radius * 0.12, radius * 0.18);
      g.lineTo(radius * 0.12, radius * 0.18);
      g.stroke();
    } else if (seedId === 'tulip') {
      // Stem + leaves
      g.strokeStyle = '#16a34a';
      g.lineWidth = radius * 0.18;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(0, radius * 0.78);
      g.lineTo(0, 0);
      g.stroke();
      g.fillStyle = '#4ade80';
      g.beginPath();
      g.ellipse(-radius * 0.34, radius * 0.34, radius * 0.18, radius * 0.42, -0.55, 0, Math.PI * 2);
      g.ellipse(radius * 0.34, radius * 0.34, radius * 0.18, radius * 0.42, 0.55, 0, Math.PI * 2);
      g.fill();
      // Glowing tulip petals
      const pg = g.createRadialGradient(0, -radius * 0.25, radius * 0.08, 0, -radius * 0.2, radius * 0.7);
      pg.addColorStop(0, '#fdf2f8');
      pg.addColorStop(0.5, '#f472b6');
      pg.addColorStop(1, '#be185d');
      g.fillStyle = pg;
      for (let i = -1; i <= 1; i++) {
        g.beginPath();
        g.ellipse(i * radius * 0.24, -radius * 0.25, radius * 0.34, radius * 0.52, i * 0.24, 0, Math.PI * 2);
        g.fill();
      }
    } else if (seedId === 'moonberry') {
      // Leaf crown
      g.fillStyle = '#10b981';
      g.beginPath();
      g.ellipse(-radius * 0.35, -radius * 0.56, radius * 0.32, radius * 0.16, -0.35, 0, Math.PI * 2);
      g.ellipse(radius * 0.35, -radius * 0.56, radius * 0.32, radius * 0.16, 0.35, 0, Math.PI * 2);
      g.fill();
      // Cluster of luminous indigo-cyan berries
      const pts = [
        [-0.36, -0.08, 0.38],
        [0.36, -0.08, 0.38],
        [0, 0.32, 0.42],
        [0, -0.22, 0.44],
      ];
      for (let i = 0; i < pts.length; i++) {
        const bx = pts[i][0] * radius;
        const by = pts[i][1] * radius;
        const br = pts[i][2] * radius;
        const bg = g.createRadialGradient(bx - br * 0.3, by - br * 0.3, br * 0.1, bx, by, br);
        bg.addColorStop(0, '#e0f2fe');
        bg.addColorStop(0.45, '#3b82f6');
        bg.addColorStop(1, '#1e3a8a');
        g.fillStyle = bg;
        g.beginPath();
        g.arc(bx, by, br, 0, Math.PI * 2);
        g.fill();
      }
    } else if (seedId === 'starfruit') {
      const rot = Math.sin(t * 2.2) * 0.08;
      g.rotate(rot);
      const sg = g.createRadialGradient(-radius * 0.18, -radius * 0.2, radius * 0.1, 0, 0, radius);
      sg.addColorStop(0, '#fef9c3');
      sg.addColorStop(0.45, '#facc15');
      sg.addColorStop(1, '#ca8a04');
      g.fillStyle = sg;
      g.strokeStyle = '#fef08a';
      g.lineWidth = 3;
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? radius * 0.94 : radius * 0.46;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.68)';
      g.beginPath();
      g.arc(-radius * 0.16, -radius * 0.18, radius * 0.18, 0, Math.PI * 2);
      g.fill();
    } else if (seedId === 'lotus') {
      // Crystal lotus petals
      for (let layer = 0; layer < 2; layer++) {
        const count = layer === 0 ? 7 : 5;
        const pLen = layer === 0 ? radius * 0.92 : radius * 0.66;
        const pWid = layer === 0 ? radius * 0.34 : radius * 0.25;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + layer * 0.4 + t * 0.15;
          g.save();
          g.rotate(ang);
          const lg = g.createLinearGradient(0, 0, 0, -pLen);
          lg.addColorStop(0, layer === 0 ? '#0891b2' : '#e0f2fe');
          lg.addColorStop(1, layer === 0 ? '#67e8f9' : '#ffffff');
          g.fillStyle = lg;
          g.beginPath();
          g.moveTo(0, 0);
          g.quadraticCurveTo(-pWid, -pLen * 0.55, 0, -pLen);
          g.quadraticCurveTo(pWid, -pLen * 0.55, 0, 0);
          g.fill();
          g.restore();
        }
      }
      g.fillStyle = '#fef08a';
      g.beginPath();
      g.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
      g.fill();
    } else if (seedId === 'dragon') {
      // Procedural fallback for Dragon Melon
      g.fillStyle = '#10b981';
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        g.save();
        g.rotate(ang);
        g.beginPath();
        g.moveTo(-radius * 0.18, -radius * 0.65);
        g.lineTo(0, -radius * 1.05);
        g.lineTo(radius * 0.18, -radius * 0.65);
        g.closePath();
        g.fill();
        g.restore();
      }
      const dg = g.createRadialGradient(-radius * 0.25, -radius * 0.25, radius * 0.1, 0, 0, radius * 0.85);
      dg.addColorStop(0, '#fecdd3');
      dg.addColorStop(0.5, '#f43f5e');
      dg.addColorStop(1, '#881337');
      g.fillStyle = dg;
      g.beginPath();
      g.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(254, 240, 138, 0.7)';
      g.lineWidth = 2.5;
      g.stroke();
    } else if (seedId === 'void') {
      // Orbiting dark-matter rings + luminous void orb tree
      g.strokeStyle = '#c084fc';
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(0, 0, radius * 0.96, radius * 0.36, t * 1.4, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = '#38bdf8';
      g.beginPath();
      g.ellipse(0, 0, radius * 0.92, radius * 0.34, -t * 1.1 + 1.1, 0, Math.PI * 2);
      g.stroke();
      const vg = g.createRadialGradient(-radius * 0.2, -radius * 0.2, radius * 0.05, 0, 0, radius * 0.68);
      vg.addColorStop(0, '#f5d0fe');
      vg.addColorStop(0.45, '#7e22ce');
      vg.addColorStop(1, '#1e1b4b');
      g.fillStyle = vg;
      g.beginPath();
      g.arc(0, 0, radius * 0.66, 0, Math.PI * 2);
      g.fill();
    } else if (seedId === 'galaxy') {
      // Procedural fallback for Galaxy Pumpkin
      const gg = g.createRadialGradient(-radius * 0.2, -radius * 0.2, radius * 0.08, 0, 0, radius * 0.95);
      gg.addColorStop(0, '#e0e7ff');
      gg.addColorStop(0.45, '#6366f1');
      gg.addColorStop(0.8, '#4c1d95');
      gg.addColorStop(1, '#0f172a');
      g.fillStyle = gg;
      g.beginPath();
      g.ellipse(-radius * 0.32, 0, radius * 0.44, radius * 0.66, 0, 0, Math.PI * 2);
      g.ellipse(radius * 0.32, 0, radius * 0.44, radius * 0.66, 0, 0, Math.PI * 2);
      g.ellipse(0, 0, radius * 0.52, radius * 0.72, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fbbf24';
      g.beginPath();
      g.moveTo(-radius * 0.12, -radius * 0.62);
      g.quadraticCurveTo(radius * 0.05, -radius * 1.0, radius * 0.28, -radius * 0.92);
      g.lineTo(radius * 0.12, -radius * 0.62);
      g.closePath();
      g.fill();
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) {
        const a = t * 1.8 + (i * Math.PI) / 3;
        g.beginPath();
        g.arc(Math.cos(a) * radius * 0.35, Math.sin(a) * radius * 0.25, 2.6, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
  }

  function drawBlightPest(g, plot) {
    const pest = plot.pest;
    if (!pest) return;
    const t = state.time * 6 + pest.seedPhase;
    const dangerPulse = 0.55 + 0.45 * Math.sin(state.time * 16);

    // Pulsing red hazard ring
    g.save();
    g.strokeStyle = `rgba(239, 68, 68, ${0.55 + dangerPulse * 0.45})`;
    g.lineWidth = 5;
    drawRoundedRect(g, plot.x + 3, plot.y + 3, PLOT_W - 6, PLOT_H - 6, 20);
    g.stroke();

    // Animated pest body
    const px = plot.cx + Math.sin(t * 0.8) * 18;
    const py = plot.cy - 14 + Math.cos(t * 1.1) * 9;
    g.translate(px, py);

    if (pest.type === 'locust') {
      // Buzzing wings
      g.fillStyle = 'rgba(254, 202, 202, 0.72)';
      const flap = Math.sin(state.time * 42) * 0.4;
      g.beginPath();
      g.ellipse(-14, -8, 16, 7, -0.4 + flap, 0, Math.PI * 2);
      g.ellipse(14, -8, 16, 7, 0.4 - flap, 0, Math.PI * 2);
      g.fill();
      // Locust body
      g.fillStyle = '#4c1d95';
      g.strokeStyle = '#a3e635';
      g.lineWidth = 2.5;
      g.beginPath();
      g.ellipse(0, 2, 16, 11, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      // Glowing red eyes
      g.fillStyle = '#ef4444';
      g.beginPath();
      g.arc(-6, -1, 3.6, 0, Math.PI * 2);
      g.arc(6, -1, 3.6, 0, Math.PI * 2);
      g.fill();
    } else {
      // Swirling Frost Spore Cloud
      const fg = g.createRadialGradient(0, 0, 4, 0, 0, 32);
      fg.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
      fg.addColorStop(0.55, 'rgba(56, 189, 248, 0.78)');
      fg.addColorStop(1, 'rgba(139, 92, 246, 0)');
      g.fillStyle = fg;
      g.beginPath();
      g.arc(0, 0, 32, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2.5;
      for (let k = 0; k < 6; k++) {
        const ang = state.time * 2.5 + (k * Math.PI) / 3;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(ang) * 18, Math.sin(ang) * 18);
        g.stroke();
      }
    }
    g.restore();

    // Spoil countdown bar & urgent callout
    const remain = clamp(1 - pest.spoilProgress, 0, 1);
    const barW = PLOT_W - 26;
    const barX = plot.x + 13;
    const barY = plot.y + PLOT_H - 18;
    g.fillStyle = 'rgba(15, 23, 42, 0.88)';
    drawRoundedRect(g, barX, barY, barW, 10, 5);
    g.fill();
    g.fillStyle = remain < 0.35 ? '#ef4444' : '#f97316';
    drawRoundedRect(g, barX, barY, Math.max(4, barW * remain), 10, 5);
    g.fill();

    g.save();
    g.fillStyle = '#dc2626';
    drawRoundedRect(g, plot.cx - 72, plot.y + 8, 144, 24, 10);
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = '900 12px Inter, system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('SWIPE TO SWAT!', plot.cx, plot.y + 20);
    g.restore();
  }

  function drawPlot(g, plot) {
    const { x, y, cx, cy } = plot;
    const isWet = state.weatherId === 'thunder' || state.weatherId === 'rainbow' || state.upgrades.sprinkler >= 2;

    // Raised timber frame
    g.save();
    g.fillStyle = 'rgba(0, 0, 0, 0.34)';
    drawRoundedRect(g, x + 3, y + 8, PLOT_W, PLOT_H, 22);
    g.fill();

    const frameGrad = g.createLinearGradient(x, y, x, y + PLOT_H);
    frameGrad.addColorStop(0, '#92572e');
    frameGrad.addColorStop(1, '#583219');
    g.fillStyle = frameGrad;
    drawRoundedRect(g, x, y, PLOT_W, PLOT_H, 22);
    g.fill();

    // Soil bed
    const soilGrad = g.createLinearGradient(x + 9, y + 9, x + 9, y + PLOT_H - 9);
    soilGrad.addColorStop(0, isWet ? '#422514' : '#5e371f');
    soilGrad.addColorStop(1, isWet ? '#2b160b' : '#3e2212');
    g.fillStyle = soilGrad;
    drawRoundedRect(g, x + 9, y + 9, PLOT_W - 18, PLOT_H - 18, 15);
    g.fill();

    // Soil furrows
    g.strokeStyle = 'rgba(0, 0, 0, 0.24)';
    g.lineWidth = 3;
    for (let r = 0; r < 3; r++) {
      const fy = y + 40 + r * 38;
      g.beginPath();
      g.moveTo(x + 22, fy);
      g.lineTo(x + PLOT_W - 22, fy);
      g.stroke();
    }

    if (plot.flashAnim > 0) {
      g.fillStyle = plot.flashColor;
      g.globalAlpha = clamp(plot.flashAnim * 0.65, 0, 0.45);
      drawRoundedRect(g, x + 6, y + 6, PLOT_W - 12, PLOT_H - 12, 16);
      g.fill();
      g.globalAlpha = 1;
    }

    // Wilted mulch state
    if (plot.wiltedTimer > 0 && !plot.seedId) {
      g.fillStyle = 'rgba(239, 68, 68, 0.22)';
      drawRoundedRect(g, x + 9, y + 9, PLOT_W - 18, PLOT_H - 18, 15);
      g.fill();
      g.font = '32px Inter, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('🥀', cx, cy - 6);
      g.fillStyle = '#fca5a5';
      g.font = '900 13px Inter, system-ui, sans-serif';
      g.fillText('SPOILED', cx, cy + 28);
      g.restore();
      return;
    }

    // Empty soil cue
    if (!plot.seedId) {
      const seed = SEED_MAP[resolvePlantableSeedId()] || SEEDS[0];
      const pulse = 0.45 + 0.25 * Math.sin(state.time * 3.5 + plot.index);
      g.strokeStyle = `rgba(167, 243, 208, ${pulse})`;
      g.lineWidth = 2;
      g.setLineDash([6, 6]);
      drawRoundedRect(g, x + 22, y + 22, PLOT_W - 44, PLOT_H - 44, 14);
      g.stroke();
      g.setLineDash([]);

      g.fillStyle = 'rgba(226, 232, 240, 0.72)';
      g.font = '900 13px Inter, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(`+ PLANT ${seed.icon}`, cx, cy);
      g.restore();
      return;
    }

    const seed = SEED_MAP[plot.seedId];
    const weightScale = 0.78 + ((clamp(plot.weight, 0.8, 2.8) - 0.8) / 2.0) * 0.56;
    const popScale = 1 + Math.sin(plot.popAnim * Math.PI) * 0.22;

    if (!plot.ripe) {
      // Growing sprout -> bud
      const prog = clamp(plot.growProgress, 0.05, 1);
      const r = 14 + prog * 28 * weightScale;
      g.save();
      g.translate(cx, cy + 12 - prog * 10);
      g.scale(popScale, popScale);
      if (prog < 0.45) {
        g.fillStyle = '#4ade80';
        g.beginPath();
        g.ellipse(-10, -8, 12, 6, -0.45, 0, Math.PI * 2);
        g.ellipse(10, -8, 12, 6, 0.45, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#16a34a';
        g.fillRect(-3, -6, 6, 16);
      } else {
        g.globalAlpha = 0.75 + prog * 0.25;
        drawCropArt(g, plot.seedId, r, state.time, true);
      }
      g.restore();

      // Growth bar
      const remSec = Math.max(0.1, ((1 - prog) * seed.growSec) / getGrowthRateMult());
      const barW = PLOT_W - 30;
      const barX = x + 15;
      const barY = y + PLOT_H - 22;
      g.fillStyle = 'rgba(15, 23, 42, 0.84)';
      drawRoundedRect(g, barX, barY, barW, 12, 6);
      g.fill();
      g.fillStyle = '#34d399';
      drawRoundedRect(g, barX, barY, Math.max(6, barW * prog), 12, 6);
      g.fill();

      g.fillStyle = '#e2e8f0';
      g.font = '900 12px Inter, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(`${remSec.toFixed(1)}s`, cx, barY - 10);

      // Show mutation badges even while growing
      if (plot.mutations.length > 0) {
        drawMutationBadges(g, plot);
      }
    } else {
      // Ripe & sparkling crop
      const bob = Math.sin(state.time * 4.2 + plot.index * 1.1) * 4;
      const squash = 1 + Math.sin(state.time * 4.2 + plot.index * 1.1) * 0.04;
      const hasMut = plot.mutations.length > 0;
      const topMut = hasMut ? MUTATIONS[plot.mutations[plot.mutations.length - 1]] : null;

      // Glowing sparkle halo
      const haloColor = topMut ? topMut.color : '#fde047';
      const haloR = (46 + (hasMut ? 14 : 0)) * Math.min(1.25, weightScale);
      const halo = g.createRadialGradient(cx, cy + bob, 6, cx, cy + bob, haloR);
      halo.addColorStop(0, haloColor);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      g.save();
      g.globalAlpha = 0.42 + 0.18 * Math.sin(state.time * 5 + plot.index);
      g.fillStyle = halo;
      g.beginPath();
      g.arc(cx, cy + bob, haloR, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // Orbiting electric/prismatic sparkle ring for mutated crops
      if (hasMut) {
        g.save();
        g.strokeStyle = topMut.color;
        g.lineWidth = 2.6;
        g.globalAlpha = 0.78;
        g.beginPath();
        g.ellipse(cx, cy + bob + 4, 52 * Math.min(1.2, weightScale), 24, Math.sin(state.time * 2 + plot.index) * 0.2, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      }

      // Draw crop art scaled by Giant Weight
      g.save();
      g.translate(cx, cy + 4 + bob);
      g.scale(popScale * squash, popScale / squash);
      drawCropArt(g, plot.seedId, 38 * weightScale, state.time, true);
      g.restore();

      // Twinkling corner sparkles
      for (let s = 0; s < 3; s++) {
        const ang = state.time * 2.2 + plot.index + (s * Math.PI * 2) / 3;
        const sx = cx + Math.cos(ang) * 46;
        const sy = cy + Math.sin(ang) * 34;
        const sr = 2.6 + Math.sin(state.time * 7 + s * 2) * 1.4;
        g.fillStyle = s === 0 ? '#ffffff' : haloColor;
        g.beginPath();
        g.arc(sx, sy, Math.max(1, sr), 0, Math.PI * 2);
        g.fill();
      }

      // Live value tag at top of plot (unless pest badge occupies top)
      if (!plot.pest) {
        const valText = formatMoney(getPlotValue(plot));
        const pillW = Math.max(82, valText.length * 10 + 22);
        g.fillStyle = hasMut ? 'rgba(15, 23, 42, 0.92)' : 'rgba(15, 23, 42, 0.84)';
        drawRoundedRect(g, cx - pillW * 0.5, y + 6, pillW, 25, 11);
        g.fill();
        g.strokeStyle = hasMut ? topMut.color : '#fde047';
        g.lineWidth = 2;
        g.stroke();
        g.fillStyle = hasMut ? '#ffffff' : '#fef08a';
        g.font = '900 15px Inter, system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(valText, cx, y + 19);
      }

      // Giant weight or Unstable overripe warning
      if (!plot.pest) {
        if (plot.overripeTimer > 0) {
          g.fillStyle = 'rgba(220, 38, 38, 0.92)';
          drawRoundedRect(g, cx - 68, y + PLOT_H - 25, 136, 20, 8);
          g.fill();
          g.fillStyle = '#ffffff';
          g.font = '900 11px Inter, system-ui, sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(`⚠️ WITHER ${plot.overripeTimer.toFixed(1)}s`, cx, y + PLOT_H - 15);
        } else if (plot.cyclesSurvived >= 2) {
          const blink = 0.65 + 0.35 * Math.sin(state.time * 10);
          g.fillStyle = `rgba(217, 119, 6, ${blink})`;
          drawRoundedRect(g, cx - 54, y + PLOT_H - 24, 108, 19, 8);
          g.fill();
          g.fillStyle = '#fffbeb';
          g.font = '900 11px Inter, system-ui, sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('⚠️ UNSTABLE!', cx, y + PLOT_H - 14);
        } else if (plot.weight >= 1.8) {
          g.fillStyle = 'rgba(234, 179, 8, 0.9)';
          drawRoundedRect(g, cx - 48, y + PLOT_H - 24, 96, 19, 8);
          g.fill();
          g.fillStyle = '#1c1917';
          g.font = '900 11px Inter, system-ui, sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(`GIANT ${plot.weight.toFixed(1)}x`, cx, y + PLOT_H - 14);
        }
      }

      if (plot.mutations.length > 0) {
        drawMutationBadges(g, plot);
      }
    }

    // Active Blight pest overlay
    if (plot.pest) {
      drawBlightPest(g, plot);
    }

    g.restore();
  }

  function drawMutationBadges(g, plot) {
    const tags = plot.mutations;
    const totalW = tags.length * 52 + (tags.length - 1) * 4;
    let sx = plot.cx - totalW * 0.5;
    const by = plot.y + 34;
    for (let i = 0; i < tags.length; i++) {
      const m = MUTATIONS[tags[i]];
      if (!m) continue;
      g.fillStyle = m.bg;
      drawRoundedRect(g, sx, by, 52, 18, 7);
      g.fill();
      g.fillStyle = '#ffffff';
      g.font = '900 10px Inter, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(`${m.icon}×${m.mult}`, sx + 26, by + 9.5);
      sx += 56;
    }
  }

  function drawSprinkler(g) {
    if (state.upgrades.sprinkler < 2) return;
    const { x, y } = SPRINKLER_POS;
    g.save();
    g.translate(x, y);
    g.fillStyle = '#0ea5e9';
    g.beginPath();
    g.arc(0, 0, 11, 0, Math.PI * 2);
    g.fill();
    g.rotate(state.sprinklerAngle);
    g.strokeStyle = '#e0f2fe';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-16, 0);
    g.lineTo(16, 0);
    g.moveTo(0, -16);
    g.lineTo(0, 16);
    g.stroke();
    g.restore();
  }

  function drawInstantHookCue(g) {
    if (state.hasHarvestedOnce) return;
    const hasStarterRipe = state.plots.some(p => p.ripe);
    if (!hasStarterRipe) return;

    const cycle = (state.time * 0.95) % 1;
    const ease = cycle < 0.8 ? (cycle / 0.8) : 1;
    const x1 = 112;
    const x2 = 608;
    const cx = lerp(x1, x2, ease);
    const cy = 576 + Math.sin(ease * Math.PI) * -32;
    const alpha = cycle < 0.8 ? Math.sin((cycle / 0.8) * Math.PI) : 0;

    g.save();
    // Glowing golden arc path
    g.strokeStyle = `rgba(254, 240, 138, ${0.42 + alpha * 0.45})`;
    g.lineWidth = 8;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x1, 576);
    g.quadraticCurveTo(360, 520, cx, cy);
    g.stroke();

    // Animated scythe + hand icon
    g.globalAlpha = Math.max(0.35, alpha);
    g.font = '38px Inter, system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('⚔️', cx, cy - 6);

    // Bold pill prompt
    g.globalAlpha = 0.96;
    g.fillStyle = 'rgba(10, 22, 34, 0.9)';
    drawRoundedRect(g, 210, 660, 300, 38, 19);
    g.fill();
    g.strokeStyle = '#fde047';
    g.lineWidth = 2.5;
    g.stroke();
    g.fillStyle = '#fef08a';
    g.font = '900 17px Inter, system-ui, sans-serif';
    g.fillText('⚔️ SWIPE TO HARVEST!', 360, 680);
    g.restore();
  }

  function drawWeatherOverlays(g) {
    // Fireflies
    for (let i = 0; i < state.fireflies.length; i++) {
      const f = state.fireflies[i];
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(f.phase));
      g.fillStyle = state.weatherId === 'blood'
        ? `rgba(251, 113, 133, ${glow * 0.75})`
        : `rgba(254, 240, 138, ${glow * 0.7})`;
      g.beginPath();
      g.arc(f.x, f.y, f.size, 0, Math.PI * 2);
      g.fill();
    }

    // Dramatic 3-second storm anticipation wind & darkening clouds
    if (state.weatherId === 'sunny' && state.weatherTimer > 0 && state.weatherTimer <= 3.0) {
      const intensity = clamp((3.0 - state.weatherTimer) / 3.0, 0.1, 1);
      const upcoming = WEATHERS[STORM_ORDER[state.nextStormIdx % STORM_ORDER.length]];
      g.save();
      const darkGrad = g.createLinearGradient(0, 120, 0, 440);
      darkGrad.addColorStop(0, `rgba(10, 16, 36, ${0.46 * intensity})`);
      darkGrad.addColorStop(1, 'rgba(10, 16, 36, 0)');
      g.fillStyle = darkGrad;
      g.fillRect(0, 120, CANVAS_W, 320);

      g.lineWidth = 2.4;
      g.lineCap = 'round';
      for (let i = 0; i < state.windStreaks.length; i++) {
        const ws = state.windStreaks[i];
        g.strokeStyle = `rgba(224, 242, 254, ${ws.alpha * (0.4 + 0.6 * intensity)})`;
        g.beginPath();
        g.moveTo(ws.x, ws.y);
        g.lineTo(ws.x + ws.len, ws.y - ws.len * 0.14);
        g.stroke();
      }

      const secLeft = Math.max(1, Math.ceil(state.weatherTimer));
      const pulse = 1 + (state.weatherTimer % 1) * 0.14;
      g.translate(360, 244);
      g.scale(pulse, pulse);
      g.fillStyle = 'rgba(12, 18, 36, 0.88)';
      drawRoundedRect(g, -172, -20, 344, 40, 20);
      g.fill();
      g.strokeStyle = upcoming ? upcoming.accent : '#38bdf8';
      g.lineWidth = 2.5;
      g.stroke();
      g.fillStyle = '#ffffff';
      g.font = '900 17px Inter, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(`${upcoming ? upcoming.icon : '⚡'} INCOMING ${secLeft}..`, 0, 1);
      g.restore();
    }

    // Rain / Rainbow Rain streaks
    if (state.weatherId === 'thunder' || state.weatherId === 'rainbow') {
      g.save();
      g.lineWidth = state.weatherId === 'rainbow' ? 2.8 : 2;
      for (let i = 0; i < state.rainDrops.length; i++) {
        const r = state.rainDrops[i];
        g.strokeStyle = state.weatherId === 'rainbow'
          ? `hsla(${(r.hue + state.time * 120) % 360}, 92%, 72%, 0.65)`
          : 'rgba(186, 230, 253, 0.45)';
        g.beginPath();
        g.moveTo(r.x, r.y);
        g.lineTo(r.x - r.len * 0.16, r.y + r.len);
        g.stroke();
      }
      g.restore();
    }

    // Meteors
    for (let i = 0; i < state.meteors.length; i++) {
      const m = state.meteors[i];
      const prog = 1 - m.life / m.maxLife;
      const mx = lerp(m.x, m.tx, prog);
      const my = lerp(m.y, m.ty, prog);
      g.save();
      const grad = g.createLinearGradient(mx - 65, my - 50, mx, my);
      grad.addColorStop(0, 'rgba(192, 132, 252, 0)');
      grad.addColorStop(1, '#fef08a');
      g.strokeStyle = grad;
      g.lineWidth = 10;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(mx - 65, my - 50);
      g.lineTo(mx, my);
      g.stroke();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(mx, my, 9, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // Lightning & Tesla bolts
    for (let i = 0; i < state.bolts.length; i++) {
      const b = state.bolts[i];
      const a = clamp(b.life / b.maxLife, 0, 1);
      g.save();
      g.globalAlpha = a;
      g.strokeStyle = b.color;
      g.lineWidth = 9;
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.beginPath();
      for (let k = 0; k < b.pts.length; k++) {
        if (k === 0) g.moveTo(b.pts[k].x, b.pts[k].y);
        else g.lineTo(b.pts[k].x, b.pts[k].y);
      }
      g.stroke();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 3.5;
      g.stroke();
      g.restore();
    }
  }

  function drawScytheTrailAndFX(g) {
    // Shockwaves
    for (let i = 0; i < state.shockwaves.length; i++) {
      const sw = state.shockwaves[i];
      const a = clamp(sw.life / sw.maxLife, 0, 1);
      g.save();
      g.globalAlpha = a * 0.85;
      g.strokeStyle = sw.color;
      g.lineWidth = sw.width * a;
      g.beginPath();
      g.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }

    // Particles & coins
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      g.save();
      g.globalAlpha = a;
      if (pt.shape === 'coin') {
        g.fillStyle = '#facc15';
        g.strokeStyle = '#fef9c3';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(pt.x, pt.y, pt.size, pt.size * (0.45 + 0.55 * Math.abs(Math.sin(state.time * 16 + i))), 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      } else {
        g.fillStyle = pt.color;
        g.beginPath();
        g.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }

    // Glowing Golden Scythe Swipe Ribbon
    if (state.scytheTrail.length >= 2) {
      const widthBase = 10 + (state.upgrades.scythe - 1) * 3;
      g.save();
      g.lineCap = 'round';
      for (let i = 1; i < state.scytheTrail.length; i++) {
        const p0 = state.scytheTrail[i - 1];
        const p1 = state.scytheTrail[i];
        const frac = clamp(p1.life / 0.24, 0, 1);
        g.strokeStyle = `rgba(250, 204, 21, ${frac * 0.85})`;
        g.lineWidth = widthBase * frac;
        g.beginPath();
        g.moveTo(p0.x, p0.y);
        g.lineTo(p1.x, p1.y);
        g.stroke();

        g.strokeStyle = `rgba(255, 255, 255, ${frac * 0.9})`;
        g.lineWidth = widthBase * 0.38 * frac;
        g.stroke();
      }
      const head = state.scytheTrail[state.scytheTrail.length - 1];
      if (head && head.life > 0.1) {
        g.fillStyle = '#fef9c3';
        g.beginPath();
        g.arc(head.x, head.y, 9, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }

    // Floating value & status popups
    for (let i = 0; i < state.floatingTexts.length; i++) {
      const ft = state.floatingTexts[i];
      const a = clamp(ft.life / ft.maxLife, 0, 1);
      g.save();
      g.globalAlpha = Math.min(1, a * 1.4);
      const sz = Math.round(22 * ft.scale);
      g.font = `900 ${sz}px Inter, system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 5;
      g.strokeStyle = 'rgba(10, 18, 30, 0.88)';
      g.strokeText(ft.text, ft.x, ft.y);
      g.fillStyle = ft.color;
      g.fillText(ft.text, ft.x, ft.y);
      g.restore();
    }

    // Physical flying coins arching directly to top-left $CASH pill
    for (let i = 0; i < state.flyingCoins.length; i++) {
      const fc = state.flyingCoins[i];
      if (fc.delay > 0) continue;
      g.save();
      const spin = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 22 + fc.phase));
      const glow = g.createRadialGradient(fc.x, fc.y, 1, fc.x, fc.y, fc.size * 2.1);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
      glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(fc.x, fc.y, fc.size * 2.1, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = '#facc15';
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2.2;
      g.beginPath();
      g.ellipse(fc.x, fc.y, fc.size, fc.size * spin, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();
    }

    // Harvest Chain Combo HUD badge
    if (state.harvestCombo >= 2 && state.harvestComboTimer > 0) {
      const isFrenzy = state.harvestCombo >= 5;
      const mult = getComboMultiplier(state.harvestCombo);
      const pop = 1 + state.comboPop * 0.24;
      const label = isFrenzy
        ? `🌟 x${state.harvestCombo} HARVEST FRENZY! (${mult.toFixed(1)}x)`
        : `🔥 x${state.harvestCombo} COMBO! (${mult.toFixed(2).replace(/0$/, '')}x)`;
      const bw = isFrenzy ? 344 : 254;
      const bh = 38;
      g.save();
      g.translate(360, 276);
      g.scale(pop, pop);
      const bgGrad = g.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
      if (isFrenzy) {
        bgGrad.addColorStop(0, 'rgba(234, 88, 12, 0.94)');
        bgGrad.addColorStop(0.5, 'rgba(219, 39, 119, 0.96)');
        bgGrad.addColorStop(1, 'rgba(124, 58, 237, 0.94)');
      } else {
        bgGrad.addColorStop(0, 'rgba(15, 23, 42, 0.92)');
        bgGrad.addColorStop(1, 'rgba(30, 41, 59, 0.94)');
      }
      g.fillStyle = bgGrad;
      drawRoundedRect(g, -bw * 0.5, -bh * 0.5, bw, bh, 19);
      g.fill();
      g.strokeStyle = isFrenzy ? '#fef08a' : '#fbbf24';
      g.lineWidth = 2.5;
      g.stroke();

      g.fillStyle = isFrenzy ? '#ffffff' : '#fef08a';
      g.font = '900 15px Inter, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label, 0, -2);

      const barW = bw - 32;
      const frac = clamp(state.harvestComboTimer / 4.5, 0, 1);
      g.fillStyle = 'rgba(255, 255, 255, 0.22)';
      drawRoundedRect(g, -barW * 0.5, 10, barW, 4, 2);
      g.fill();
      g.fillStyle = isFrenzy ? '#fef08a' : '#34d399';
      drawRoundedRect(g, -barW * 0.5, 10, Math.max(4, barW * frac), 4, 2);
      g.fill();
      g.restore();
    }

    // Screen flash
    if (state.screenFlash > 0) {
      g.save();
      g.fillStyle = state.screenFlashColor;
      g.globalAlpha = clamp(state.screenFlash * 0.45, 0, 0.35);
      g.fillRect(0, 0, CANVAS_W, CANVAS_H);
      g.restore();
    }
  }

  function render() {
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);

    if (state.camZoom > 1.001) {
      ctx.translate(state.camFocusX, state.camFocusY);
      ctx.scale(state.camZoom, state.camZoom);
      ctx.translate(-state.camFocusX, -state.camFocusY);
    }

    if (state.shake > 0.2) {
      ctx.translate(randRange(-state.shake, state.shake), randRange(-state.shake, state.shake));
    }

    drawScenery(ctx);
    for (let i = 0; i < state.plots.length; i++) {
      drawPlot(ctx, state.plots[i]);
    }
    drawSprinkler(ctx);
    drawInstantHookCue(ctx);
    drawWeatherOverlays(ctx);
    drawScytheTrailAndFX(ctx);

    ctx.restore();
  }

  // ===== INPUT: 1-THUMB SWIPE SCYTHE & TAP-TO-PLANT =====
  function canvasCoordsFromEvent(e) {
    const rect = ui.canvas.getBoundingClientRect();
    const sx = CANVAS_W / (rect.width || CANVAS_W);
    const sy = CANVAS_H / (rect.height || CANVAS_H);
    return {
      x: (e.clientX - rect.left) * sx,
      y: (e.clientY - rect.top) * sy,
    };
  }

  function findPlotAtPoint(x, y, pad = 6) {
    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      if (x >= p.x - pad && x <= p.x + PLOT_W + pad && y >= p.y - pad && y <= p.y + PLOT_H + pad) {
        return i;
      }
    }
    return -1;
  }

  function distPointToSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 0.0001) return Math.hypot(px - x1, py - y1);
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function swipeSegment(x1, y1, x2, y2) {
    const sweepR = getScytheRadius() + 52;
    let acted = 0;
    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      const d = distPointToSeg(p.cx, p.cy, x1, y1, x2, y2);
      if (d > sweepR) continue;

      if (p.pest) {
        if (swatPlot(i, false)) {
          state.strokeHarvested.add(i);
          acted++;
        }
      } else if (p.ripe && p.swatLockTimer <= 0) {
        if (harvestPlot(i) > 0) {
          state.strokeHarvested.add(i);
          acted++;
        }
      } else if (state.strokeMode === 'plant' && !p.seedId && p.wiltedTimer <= 0 && !state.strokeHarvested.has(i)) {
        if (plantPlot(i)) acted++;
      }
    }
    return acted;
  }

  function tapPlot(idx) {
    const p = state.plots[idx];
    if (!p) return false;
    if (p.pest) {
      state.strokeMode = 'harvest';
      state.strokeHarvested.add(idx);
      return swatPlot(idx, false);
    }
    if (p.ripe) {
      state.strokeMode = 'harvest';
      state.strokeHarvested.add(idx);
      state.scytheTrail.push({ x: p.cx - 46, y: p.cy + 16, life: 0.22 });
      state.scytheTrail.push({ x: p.cx + 46, y: p.cy - 18, life: 0.24 });
      return harvestPlot(idx) > 0;
    }
    if (p.wiltedTimer > 0 && !p.seedId) {
      p.wiltedTimer = 0;
      hapticLight();
      return true;
    }
    if (!p.seedId) {
      state.strokeMode = 'plant';
      return plantPlot(idx);
    }
    // Growing plot tap feedback
    p.popAnim = 0.25;
    hapticLight();
    const seed = SEED_MAP[p.seedId];
    const rem = Math.max(0.1, ((1 - p.growProgress) * seed.growSec) / getGrowthRateMult());
    spawnFloatingText(p.cx, p.cy - 28, `🌱 ${rem.toFixed(1)}s`, '#a7f3d0', 0.9);
    return true;
  }

  function bindInputEvents() {
    ui.canvas.addEventListener('pointerdown', e => {
      SFX.unlock();
      const pt = canvasCoordsFromEvent(e);
      state.pointerDown = true;
      state.pointerId = e.pointerId;
      state.pointerX = pt.x;
      state.pointerY = pt.y;
      state.strokeMode = 'harvest';
      state.strokeHarvested.clear();
      try { ui.canvas.setPointerCapture(e.pointerId); } catch (_) {}

      const hitIdx = findPlotAtPoint(pt.x, pt.y, 8);
      if (hitIdx >= 0) {
        tapPlot(hitIdx);
      } else {
        state.scytheTrail.push({ x: pt.x, y: pt.y, life: 0.22 });
      }
    });

    ui.canvas.addEventListener('pointermove', e => {
      if (!state.pointerDown || e.pointerId !== state.pointerId) return;
      const pt = canvasCoordsFromEvent(e);
      const dist = Math.hypot(pt.x - state.pointerX, pt.y - state.pointerY);
      if (dist < 4) return;

      state.scytheTrail.push({ x: pt.x, y: pt.y, life: 0.24 });
      if (state.scytheTrail.length > 26) state.scytheTrail.shift();

      swipeSegment(state.pointerX, state.pointerY, pt.x, pt.y);
      state.pointerX = pt.x;
      state.pointerY = pt.y;
    });

    const endPointer = e => {
      if (state.pointerId !== e.pointerId) return;
      state.pointerDown = false;
      state.pointerId = null;
      state.strokeHarvested.clear();
    };
    ui.canvas.addEventListener('pointerup', endPointer);
    ui.canvas.addEventListener('pointercancel', endPointer);

    ui.muteBtn.addEventListener('click', () => {
      SFX.unlock();
      state.soundOn = !state.soundOn;
      updateMuteBtn();
      syncBgmPlayback();
      markSaveDirty(false);
    });

    ui.lbBtn.addEventListener('click', async () => {
      SFX.unlock();
      SFX.click();
      hapticLight();
      await openLeaderboardModal();
    });

    ui.shareHudBtn.addEventListener('click', () => {
      SFX.unlock();
      SFX.click();
      hapticLight();
      openShareFlow(state.bestCropInfo || getBestCurrentPlotSnapshot());
    });

    ui.welcomeClaimBtn.addEventListener('click', () => {
      SFX.unlock();
      SFX.jackpot();
      hapticSuccess();
      ui.welcomeOverlay.classList.add('hidden');
    });

    const closeLb = () => { SFX.click(); ui.lbOverlay.classList.add('hidden'); };
    ui.closeLbBtn.addEventListener('click', closeLb);
    ui.closeLbDoneBtn.addEventListener('click', closeLb);

    const closeShare = () => { SFX.click(); ui.shareOverlay.classList.add('hidden'); };
    ui.closeShareBtn.addEventListener('click', closeShare);
    ui.closeShareDoneBtn.addEventListener('click', closeShare);

    if (ui.stormChargeBtn) {
      ui.stormChargeBtn.addEventListener('click', () => {
        SFX.unlock();
        if (state.stormCharge >= 100) {
          triggerMegaStorm();
        } else {
          SFX.click();
          hapticLight();
          showToast(`⚡ STORM CHARGE ${Math.floor(state.stormCharge)}% — HARVEST & SWAT TO FILL!`, 'storm', 1.8);
        }
      });
    }

    if (ui.crateOverlay) {
      ui.crateOverlay.addEventListener('click', () => {
        if (state.crate.active && state.crate.phase === 'reveal') {
          SFX.click();
          closeMysteryCrate();
        }
      });
    }

    document.addEventListener('visibilitychange', () => {
      syncBgmPlayback();
      if (document.hidden) saveCloudState();
    });
  }

  function getBestCurrentPlotSnapshot() {
    let best = null;
    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      if (!p.seedId) continue;
      const val = getPlotValue(p);
      if (!best || val > best.value) {
        best = { seedId: p.seedId, weight: p.weight, mutations: p.mutations.slice(), value: val };
      }
    }
    return best || { seedId: 'starfruit', weight: 2.15, mutations: ['shocked'], value: Math.max(1450, state.bestCropValue) };
  }

  // ===== HUD, SHOP & UPGRADE DOM =====
  function updateMuteBtn() {
    if (!ui || !ui.muteBtn) return;
    ui.muteBtn.textContent = state.soundOn ? '🔊' : '🔇';
  }

  function renderSeedShopDOM() {
    if (!ui || !ui.seedGrid) return;
    const effSelected = resolvePlantableSeedId();
    const selSeed = SEED_MAP[effSelected];
    if (ui.selectedHint && selSeed) {
      ui.selectedHint.textContent = `EQUIPPED: ${selSeed.icon} ${selSeed.name.toUpperCase()}`;
    }

    ui.seedGrid.innerHTML = '';
    for (let i = 0; i < SEEDS.length; i++) {
      const s = SEEDS[i];
      const freeCount = state.freeSeeds[s.id] || 0;
      const stock = s.stockMode === 'infinite' ? 999 : (state.seedStock[s.id] || 0);
      const soldOut = freeCount <= 0 && stock <= 0;
      const effCost = getSeedEffectiveCost(s.id);
      const canAfford = !soldOut && state.cash >= effCost;
      const isSelected = state.selectedSeedId === s.id;
      const isMythicLive = s.tier === 'mythic' && !soldOut;
      const isSpotlight = freeCount > 0 || state.spotlightSeedId === s.id;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seed-card' +
        (isSelected ? ' selected' : '') +
        (isMythicLive ? ' mythic-live' : '') +
        (isSpotlight ? ' free-spotlight' : '') +
        (soldOut ? ' sold-out' : (!canAfford ? ' unaffordable' : ''));

      let stockLabel = '∞';
      let stockClass = 'seed-stock';
      if (freeCount > 0) {
        stockLabel = `🎁 FREE x${freeCount}`;
        stockClass = 'seed-stock free-tag';
      } else if (s.stockMode !== 'infinite') {
        if (soldOut) {
          stockLabel = 'SOLD OUT';
          stockClass = 'seed-stock out';
        } else {
          stockLabel = `${stock} LEFT!`;
          stockClass = 'seed-stock limited';
        }
      }

      const costText = effCost === 0 ? 'FREE' : formatMoney(effCost);
      const costClass = effCost === 0 ? 'seed-cost free' : 'seed-cost';

      btn.innerHTML =
        `<div class="seed-top"><span class="seed-ico">${s.icon}</span><span class="${stockClass}">${stockLabel}</span></div>` +
        `<div class="seed-name">${s.name}</div>` +
        `<div class="seed-foot"><span class="${costClass}">${costText}</span><span class="seed-time">${s.growSec}s</span></div>`;

      btn.addEventListener('click', () => {
        SFX.unlock();
        selectSeed(s.id);
      });
      ui.seedGrid.appendChild(btn);
    }
  }

  function renderUpgradesDOM() {
    if (!ui || !ui.upgradeRow) return;
    ui.upgradeRow.innerHTML = '';
    for (let i = 0; i < UPGRADES.length; i++) {
      const def = UPGRADES[i];
      const lv = state.upgrades[def.key] || 1;
      const maxed = lv >= def.maxLv;
      const cost = maxed ? 0 : def.costs[lv - 1];
      const canBuy = !maxed && state.cash >= cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'upg-card' + (maxed ? ' maxed' : (canBuy ? ' can-buy' : ''));
      btn.disabled = !canBuy;
      btn.innerHTML =
        `<div class="upg-top"><span class="upg-title">${def.icon} ${def.name}</span><span class="upg-lv">LV${lv}/${def.maxLv}</span></div>` +
        `<div class="upg-desc">${def.desc(lv)}</div>` +
        `<div class="upg-cost">${maxed ? 'MAXED' : formatMoney(cost)}</div>`;

      if (canBuy) {
        btn.addEventListener('click', () => {
          SFX.unlock();
          buyUpgrade(def.key);
        });
      }
      ui.upgradeRow.appendChild(btn);
    }
  }

  function updateHudDOM(activePestCount) {
    if (!ui) return;

    const cashStr = formatMoney(state.displayCash);
    if (cashStr !== state.lastCashStr) {
      state.lastCashStr = cashStr;
      ui.cashVal.textContent = cashStr;
    }
    if (state.lastAuthCash !== Math.floor(state.cash)) {
      state.lastAuthCash = Math.floor(state.cash);
      state.shopDirty = true;
      state.upgDirty = true;
    }

    const bestStr = formatMoney(state.bestCropValue);
    if (bestStr !== state.lastBestStr) {
      state.lastBestStr = bestStr;
      ui.bestVal.textContent = bestStr;
    }

    const w = WEATHERS[state.weatherId] || WEATHERS.sunny;
    ui.weatherBar.className = 'weather-bar' + (w.cssClass ? ` ${w.cssClass}` : '');
    ui.weatherIco.textContent = w.icon;
    ui.weatherName.textContent = w.name;
    ui.weatherBonus.textContent = w.bonusText;

    const secsLeft = Math.max(1, Math.ceil(state.weatherTimer));
    if (state.weatherId === 'sunny') {
      const upcoming = WEATHERS[STORM_ORDER[state.nextStormIdx % STORM_ORDER.length]];
      if (state.weatherTimer <= 3.0) {
        ui.weatherNext.textContent = `${upcoming.icon} INCOMING ${secsLeft}..`;
      } else {
        ui.weatherNext.textContent = `${upcoming.icon} ${upcoming.name} IN ${secsLeft}s!`;
      }
      ui.weatherNext.classList.toggle('urgent', secsLeft <= 5);
    } else {
      ui.weatherNext.textContent = `ACTIVE · ${secsLeft}s LEFT`;
      ui.weatherNext.classList.add('urgent');
    }

    const pct = clamp((1 - state.weatherTimer / Math.max(1, state.weatherDuration)) * 100, 3, 100);
    ui.weatherFill.style.width = `${pct.toFixed(1)}%`;

    // Micro-Quest Bar
    if (ui.questBar) {
      const q = getActiveQuest();
      ui.questBar.classList.toggle('complete', state.questFlashTimer > 0);
      ui.questText.textContent = q.text;
      const curProg = Math.min(q.target, state.questProgress);
      ui.questProg.textContent = q.type === 'single_value'
        ? `${formatMoney(curProg)}/${formatMoney(q.target)}`
        : (q.type === 'combo' ? `${curProg}x/${q.target}x` : `${curProg}/${q.target}`);
      ui.questReward.textContent = q.rewardLabel;
      const qPct = clamp((curProg / Math.max(1, q.target)) * 100, 0, 100);
      ui.questFill.style.width = `${qPct.toFixed(1)}%`;
    }

    // Live [SERVER] Flex Ticker
    if (state.tickerDirty && ui.serverTicker && ui.tickerText) {
      state.tickerDirty = false;
      ui.serverTicker.classList.toggle('you-flex', state.tickerIsYou);
      ui.tickerText.textContent = state.tickerText;
      ui.tickerText.classList.remove('flash-in');
      void ui.tickerText.offsetWidth;
      ui.tickerText.classList.add('flash-in');
    }

    // Storm Charge Bar / Mega Storm Trigger Button
    if (ui.stormChargeBtn && ui.stormChargeFill && ui.stormChargeText) {
      const charge = Math.floor(clamp(state.stormCharge, 0, 100));
      const ready = charge >= 100;
      ui.stormChargeBtn.classList.toggle('ready', ready);
      ui.stormChargeFill.style.width = `${charge}%`;
      ui.stormChargeText.textContent = ready
        ? '⚡ TRIGGER MEGA STORM! (RAINBOW / METEOR)'
        : `⚡ STORM CHARGE ${charge}% · HARVEST & SWAT TO FILL`;
    }

    const restockSecs = Math.max(1, Math.ceil(state.shopRestockTimer));
    ui.restockPill.textContent = `🔄 RESTOCK ${restockSecs}s`;
    ui.restockPill.classList.toggle('soon', restockSecs <= 8);

    if (activePestCount > 0) {
      ui.blightStatus.textContent = `🐛 ${activePestCount} PEST${activePestCount > 1 ? 'S' : ''} · SWIPE!`;
      ui.blightStatus.className = 'blight-status danger';
    } else if (state.upgrades.scarecrow >= 2) {
      ui.blightStatus.textContent = `🗼 ZAP READY ${state.scarecrowZapCd <= 0.1 ? 'NOW' : `${state.scarecrowZapCd.toFixed(0)}s`}`;
      ui.blightStatus.className = 'blight-status';
    } else {
      ui.blightStatus.textContent = '🛡️ GARDEN SAFE';
      ui.blightStatus.className = 'blight-status';
    }

    if (state.shopDirty) {
      state.shopDirty = false;
      renderSeedShopDOM();
    }
    if (state.upgDirty) {
      state.upgDirty = false;
      renderUpgradesDOM();
    }
  }

  // ===== CLOUD SAVE, OFFLINE GROWTH & LEADERBOARD =====
  function markSaveDirty(immediate = false) {
    state.dirtySave = true;
    state.saveTimer = immediate ? 0.35 : Math.min(state.saveTimer || 2.5, 2.5);
  }

  function saveCloudState() {
    try {
      lib.saveUserGameState?.({
        cash: Math.floor(state.cash),
        bestCropValue: Math.floor(state.bestCropValue),
        bestCropInfo: state.bestCropInfo,
        totalHarvested: state.totalHarvested,
        totalSwats: state.totalSwats,
        upgrades: {
          scythe: state.upgrades.scythe,
          sprinkler: state.upgrades.sprinkler,
          scarecrow: state.upgrades.scarecrow,
        },
        selectedSeedId: state.selectedSeedId,
        seedStock: Object.assign({}, state.seedStock),
        freeSeeds: Object.assign({}, state.freeSeeds),
        questIndex: state.questIndex,
        questProgress: state.questProgress,
        stormCharge: Math.floor(state.stormCharge),
        plots: state.plots.map(p => p.seedId ? {
          seedId: p.seedId,
          plantedAt: p.plantedAt,
          growProgress: Number(p.growProgress.toFixed(3)),
          ripe: p.ripe,
          weight: p.weight,
          mutations: p.mutations.slice(),
          cyclesSurvived: p.cyclesSurvived,
        } : null),
        soundOn: state.soundOn,
        savedAt: Date.now(),
      });
    } catch (_) {}
  }

  function applyOfflineProgress(elapsedSec) {
    const summary = { elapsedSec, ripenedCount: 0, offlineMutation: null };
    if (elapsedSec < 30) return summary;

    const growMult = Math.max(0.25, getCfg().growthSpeed) * (1 + (state.upgrades.sprinkler - 1) * 0.20);
    const candidates = [];

    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      if (!p.seedId) continue;
      const seed = SEED_MAP[p.seedId];
      if (!seed) continue;

      if (!p.ripe) {
        p.growProgress = clamp(p.growProgress + (elapsedSec * growMult) / seed.growSec, 0, 1);
        if (p.growProgress >= 1) {
          p.ripe = true;
          summary.ripenedCount++;
          if (Math.random() < getScytheGoldChance() && !p.mutations.includes('gold')) {
            p.mutations.push('gold');
          }
        }
      }
      candidates.push(p);
    }

    // Roll up to 1 offline Storm mutation bonus
    if (candidates.length > 0) {
      const mutPool = elapsedSec >= 300 ? ['shocked', 'rainbow', 'blood'] : ['shocked', 'rainbow'];
      const chosenMut = mutPool[randInt(0, mutPool.length - 1)];
      const target = candidates[randInt(0, candidates.length - 1)];
      if (!target.mutations.includes(chosenMut) && target.mutations.length < 3) {
        target.mutations.push(chosenMut);
        summary.offlineMutation = {
          seedName: SEED_MAP[target.seedId].name,
          mut: MUTATIONS[chosenMut],
          value: getPlotValue(target),
        };
      }
    }

    return summary;
  }

  function showWelcomeBackModal(summary) {
    if (!ui || !ui.welcomeOverlay) return;
    const mins = Math.max(1, Math.round(summary.elapsedSec / 60));
    ui.welcomeSub.textContent = `You were away for ${mins >= 60 ? `${(mins / 60).toFixed(1)}h` : `${mins}m`} — your crops grew!`;

    const rows = [];
    rows.push(`<div class="welcome-row"><span>🌱 Crops Ripened Offline</span><strong>+${summary.ripenedCount} RIPE</strong></div>`);
    if (summary.offlineMutation) {
      const om = summary.offlineMutation;
      rows.push(`<div class="welcome-row"><span>${om.mut.icon} Offline Storm Bonus</span><strong>${om.seedName} · ${om.mut.label} ×${om.mut.mult} (${formatMoney(om.value)})</strong></div>`);
    }
    ui.welcomeStats.innerHTML = rows.join('');
    ui.welcomeOverlay.classList.remove('hidden');
  }

  async function loadCloudState() {
    try {
      const res = await lib.getUserGameState?.();
      const d = res?.state && typeof res.state === 'object' ? res.state : (res && typeof res === 'object' ? res : null);
      if (!d || typeof d.cash !== 'number') return;

      state.cash = Math.max(0, Math.floor(d.cash));
      state.displayCash = state.cash;
      if (typeof d.bestCropValue === 'number') state.bestCropValue = Math.max(0, Math.floor(d.bestCropValue));
      if (typeof d.questIndex === 'number') state.questIndex = Math.max(0, Math.floor(d.questIndex));
      if (typeof d.questProgress === 'number') state.questProgress = Math.max(0, Math.floor(d.questProgress));
      if (typeof d.stormCharge === 'number') state.stormCharge = clamp(Math.floor(d.stormCharge), 0, 100);
      if (d.freeSeeds && typeof d.freeSeeds === 'object') {
        for (let i = 0; i < SEEDS.length; i++) {
          const id = SEEDS[i].id;
          if (typeof d.freeSeeds[id] === 'number' && d.freeSeeds[id] > 0) {
            state.freeSeeds[id] = clamp(Math.floor(d.freeSeeds[id]), 0, 20);
          }
        }
      }
      if (d.bestCropInfo && typeof d.bestCropInfo === 'object') state.bestCropInfo = d.bestCropInfo;
      if (typeof d.totalHarvested === 'number') {
        state.totalHarvested = Math.max(0, Math.floor(d.totalHarvested));
        if (state.totalHarvested > 0) state.hasHarvestedOnce = true;
      }
      if (typeof d.totalSwats === 'number') state.totalSwats = Math.max(0, Math.floor(d.totalSwats));
      if (typeof d.soundOn === 'boolean') state.soundOn = d.soundOn;
      if (typeof d.selectedSeedId === 'string' && SEED_MAP[d.selectedSeedId]) state.selectedSeedId = d.selectedSeedId;

      if (d.upgrades && typeof d.upgrades === 'object') {
        if (typeof d.upgrades.scythe === 'number') state.upgrades.scythe = clamp(Math.floor(d.upgrades.scythe), 1, 5);
        if (typeof d.upgrades.sprinkler === 'number') state.upgrades.sprinkler = clamp(Math.floor(d.upgrades.sprinkler), 1, 5);
        if (typeof d.upgrades.scarecrow === 'number') state.upgrades.scarecrow = clamp(Math.floor(d.upgrades.scarecrow), 1, 5);
      }

      if (d.seedStock && typeof d.seedStock === 'object') {
        for (let i = 0; i < SEEDS.length; i++) {
          const s = SEEDS[i];
          if (typeof d.seedStock[s.id] === 'number') {
            state.seedStock[s.id] = s.stockMode === 'infinite' ? 999 : clamp(Math.floor(d.seedStock[s.id]), 0, 10);
          }
        }
      }

      if (Array.isArray(d.plots) && d.plots.length === 9) {
        let hasAny = false;
        for (let i = 0; i < 9; i++) {
          const saved = d.plots[i];
          const p = createPlot(i);
          if (saved && saved.seedId && SEED_MAP[saved.seedId]) {
            p.seedId = saved.seedId;
            p.plantedAt = typeof saved.plantedAt === 'number' ? saved.plantedAt : Date.now();
            p.growProgress = clamp(Number(saved.growProgress) || 0, 0, 1);
            p.ripe = Boolean(saved.ripe) || p.growProgress >= 1;
            p.weight = clamp(Number(saved.weight) || 1.0, 0.8, 3.0);
            p.mutations = Array.isArray(saved.mutations) ? saved.mutations.filter(m => Boolean(MUTATIONS[m])).slice(0, 3) : [];
            p.cyclesSurvived = clamp(Number(saved.cyclesSurvived) || 0, 0, 2);
            hasAny = true;
          }
          state.plots[i] = p;
        }
        if (hasAny && typeof d.savedAt === 'number') {
          const elapsedSec = (Date.now() - d.savedAt) / 1000;
          if (elapsedSec >= 30) {
            const summary = applyOfflineProgress(elapsedSec);
            if (summary.ripenedCount > 0 || summary.offlineMutation) {
              showWelcomeBackModal(summary);
            }
          }
        }
      }

      state.shopDirty = true;
      state.upgDirty = true;
      updateMuteBtn();
      syncBgmPlayback();
    } catch (_) {}
  }

  async function openLeaderboardModal() {
    ui.lbYourBest.textContent = `YOUR BIGGEST CROP: ${formatMoney(state.bestCropValue)}`;
    ui.lbList.innerHTML = '<div class="lb-empty">LOADING TOP STORM FARMERS...</div>';
    ui.lbOverlay.classList.remove('hidden');

    try {
      const res = await lib.getTopNEntriesFromLeaderboard?.(5);
      const entries = Array.isArray(res) ? res : (Array.isArray(res?.entries) ? res.entries : []);
      state.globalLeaderboard = entries.slice(0, 5);
    } catch (_) {}

    if (!state.globalLeaderboard || state.globalLeaderboard.length === 0) {
      ui.lbList.innerHTML = '<div class="lb-empty">HARVEST A MUTANT CROP TO CLAIM #1!</div>';
      return;
    }

    let html = '';
    for (let i = 0; i < state.globalLeaderboard.length; i++) {
      const e = state.globalLeaderboard[i];
      const name = String(e.username || e.playerName || e.name || `Farmer #${i + 1}`).slice(0, 18);
      const score = Number(e.score ?? e.value ?? 0);
      const isMe = Boolean(e.isCurrentUser || e.isMe);
      const medal = i === 0 ? '👑' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : `#${i + 1}`));
      html += `<div class="lb-item${isMe ? ' me' : ''}"><span>${medal} ${name}</span><span>${formatMoney(score)}</span></div>`;
    }
    ui.lbList.innerHTML = html;
  }

  // ===== 720x1080 VIRAL HARVEST SHARE CARD =====
  function drawShareCardCanvas(snapshot, allowSprite) {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1080;
    const g = c.getContext('2d');
    const seed = SEED_MAP[snapshot.seedId] || SEEDS[3];
    const muts = snapshot.mutations || [];
    const topMut = muts.length > 0 ? MUTATIONS[muts[muts.length - 1]] : null;

    // Cosmic storm-garden gradient
    const bg = g.createRadialGradient(360, 440, 40, 360, 540, 740);
    bg.addColorStop(0, topMut ? topMut.color : '#0ea5e9');
    bg.addColorStop(0.35, '#1e1b4b');
    bg.addColorStop(1, '#070d19');
    g.fillStyle = bg;
    g.fillRect(0, 0, 720, 1080);

    // Sunburst rays
    g.save();
    g.translate(360, 450);
    g.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let i = 0; i < 16; i++) {
      g.rotate((Math.PI * 2) / 16);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(-28, -520);
      g.lineTo(28, -520);
      g.closePath();
      g.fill();
    }
    g.restore();

    // Outer metallic frame
    g.strokeStyle = topMut ? topMut.color : '#fde047';
    g.lineWidth = 8;
    drawRoundedRect(g, 24, 24, 672, 1032, 34);
    g.stroke();

    // Headline banner
    const headline = muts.includes('celestial')
      ? '☄️ CELESTIAL HARVEST!'
      : (muts.includes('blood') ? '🌙 BLOOD MOON HARVEST!'
      : (muts.includes('rainbow') ? '🌈 RAINBOW JACKPOT!'
      : (muts.includes('shocked') ? '⚡ STORM HARVEST!' : '🏆 GIANT HARVEST!')));

    g.fillStyle = '#fef08a';
    g.font = '900 44px Inter, system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(headline, 360, 108);

    g.fillStyle = '#e2e8f0';
    g.font = '900 28px Inter, system-ui, sans-serif';
    g.fillText(`${seed.name.toUpperCase()} · ${Number(snapshot.weight || 1).toFixed(2)}x WEIGHT`, 360, 168);

    // Hero crop showcase
    g.save();
    g.translate(360, 460);
    const halo = g.createRadialGradient(0, 0, 30, 0, 0, 220);
    halo.addColorStop(0, topMut ? topMut.color : '#fde047');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 0.55;
    g.fillStyle = halo;
    g.beginPath();
    g.arc(0, 0, 220, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
    drawCropArt(g, seed.id, 155, 1.2, allowSprite);
    g.restore();

    // Mutation badges row
    if (muts.length > 0) {
      const chipW = 196;
      const gap = 14;
      const rowW = muts.length * chipW + (muts.length - 1) * gap;
      let mx = 360 - rowW * 0.5;
      for (let i = 0; i < muts.length; i++) {
        const m = MUTATIONS[muts[i]];
        if (!m) continue;
        g.fillStyle = m.bg;
        drawRoundedRect(g, mx, 690, chipW, 52, 16);
        g.fill();
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2.5;
        g.stroke();
        g.fillStyle = '#ffffff';
        g.font = '900 22px Inter, system-ui, sans-serif';
        g.fillText(`${m.icon} ${m.label} ×${m.mult}`, mx + chipW * 0.5, 717);
        mx += chipW + gap;
      }
    }

    // Value banner
    g.fillStyle = 'rgba(15, 23, 42, 0.84)';
    drawRoundedRect(g, 84, 774, 552, 124, 26);
    g.fill();
    g.strokeStyle = '#fde047';
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = '#fde047';
    g.font = '900 72px Inter, system-ui, sans-serif';
    g.fillText(formatMoney(snapshot.value), 360, 838);

    // Footer title
    g.fillStyle = '#a7f3d0';
    g.font = '900 28px Inter, system-ui, sans-serif';
    g.fillText('MUTANT GARDEN: STORM HARVEST', 360, 968);
    g.fillStyle = '#94a3b8';
    g.font = '800 18px Inter, system-ui, sans-serif';
    g.fillText('CAN YOU SURVIVE THE METEOR SHOWER?', 360, 1006);

    return c;
  }

  function generateShareCardDataUrl(snapshot) {
    const snap = snapshot || getBestCurrentPlotSnapshot();
    try {
      return drawShareCardCanvas(snap, true).toDataURL('image/png');
    } catch (_) {
      return drawShareCardCanvas(snap, false).toDataURL('image/png');
    }
  }

  async function openShareFlow(snapshot) {
    const snap = snapshot || getBestCurrentPlotSnapshot();
    const seed = SEED_MAP[snap.seedId] || SEEDS[3];
    const dataUrl = generateShareCardDataUrl(snap);
    const title = `MUTANT GARDEN · ${formatMoney(snap.value)} ${seed.name}!`.slice(0, 50);
    const mutNames = (snap.mutations || []).map(id => MUTATIONS[id]?.label).filter(Boolean).join(' + ');
    const text = `I harvested a ${mutNames ? `${mutNames} ` : ''}${seed.name} worth ${formatMoney(snap.value)} in MUTANT GARDEN: STORM HARVEST!`;

    let shared = false;
    try {
      if (lib.share) {
        await lib.share({ title, text, image: dataUrl });
        shared = true;
      }
    } catch (_) {}

    if (shared) {
      hapticSuccess();
      showToast('📸 HARVEST CARD SHARED!', 'mythic', 2.2);
      return;
    }

    if (ui && ui.sharePreviewImg && ui.shareOverlay) {
      ui.sharePreviewImg.src = dataUrl;
      ui.shareStatus.textContent = `${seed.name.toUpperCase()} · ${formatMoney(snap.value)}`;
      ui.shareOverlay.classList.remove('hidden');
    }
  }

  // ===== BOOT & ASTROCADE ENTRYPOINT =====
  function bindDOM() {
    ui = {
      canvas: document.getElementById('gameCanvas'),
      cashPill: document.getElementById('cashPill'),
      cashVal: document.getElementById('cashVal'),
      bestVal: document.getElementById('bestVal'),
      lbBtn: document.getElementById('lbBtn'),
      shareHudBtn: document.getElementById('shareHudBtn'),
      muteBtn: document.getElementById('muteBtn'),
      weatherBar: document.getElementById('weatherBar'),
      weatherIco: document.getElementById('weatherIco'),
      weatherName: document.getElementById('weatherName'),
      weatherBonus: document.getElementById('weatherBonus'),
      weatherNext: document.getElementById('weatherNext'),
      weatherFill: document.getElementById('weatherFill'),
      questBar: document.getElementById('questBar'),
      questText: document.getElementById('questText'),
      questProg: document.getElementById('questProg'),
      questReward: document.getElementById('questReward'),
      questFill: document.getElementById('questFill'),
      serverTicker: document.getElementById('serverTicker'),
      tickerText: document.getElementById('tickerText'),
      stormChargeBtn: document.getElementById('stormChargeBtn'),
      stormChargeFill: document.getElementById('stormChargeFill'),
      stormChargeText: document.getElementById('stormChargeText'),
      crateOverlay: document.getElementById('crateOverlay'),
      cratePanel: document.getElementById('cratePanel'),
      crateSub: document.getElementById('crateSub'),
      crateTrack: document.getElementById('crateTrack'),
      crateResult: document.getElementById('crateResult'),
      bannerStack: document.getElementById('bannerStack'),
      selectedHint: document.getElementById('selectedHint'),
      restockPill: document.getElementById('restockPill'),
      seedGrid: document.getElementById('seedGrid'),
      blightStatus: document.getElementById('blightStatus'),
      upgradeRow: document.getElementById('upgradeRow'),
      welcomeOverlay: document.getElementById('welcomeOverlay'),
      welcomeSub: document.getElementById('welcomeSub'),
      welcomeStats: document.getElementById('welcomeStats'),
      welcomeClaimBtn: document.getElementById('welcomeClaimBtn'),
      lbOverlay: document.getElementById('lbOverlay'),
      lbYourBest: document.getElementById('lbYourBest'),
      lbList: document.getElementById('lbList'),
      closeLbBtn: document.getElementById('closeLbBtn'),
      closeLbDoneBtn: document.getElementById('closeLbDoneBtn'),
      shareOverlay: document.getElementById('shareOverlay'),
      sharePreviewImg: document.getElementById('sharePreviewImg'),
      shareStatus: document.getElementById('shareStatus'),
      closeShareBtn: document.getElementById('closeShareBtn'),
      closeShareDoneBtn: document.getElementById('closeShareDoneBtn'),
    };

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    ui.canvas.width = Math.round(CANVAS_W * dpr);
    ui.canvas.height = Math.round(CANVAS_H * dpr);
    ctx = ui.canvas.getContext('2d');
  }

  function frame(ts) {
    const rawDt = lastTs ? (ts - lastTs) / 1000 : 1 / 60;
    lastTs = ts;
    stepSimulation(rawDt);
    render();
    requestAnimationFrame(frame);
  }

  async function run(mode) {
    currentMode = mode === 'edit' ? 'edit' : 'play';
    window.mode = currentMode;
    const cfg = getCfg();

    if (currentMode === 'edit') {
      try {
        lib.showGameParameters?.({
          name: 'MUTANT GARDEN: STORM HARVEST',
          params: {
            'Weather Cycle (s)': {
              key: 'weatherCycleSec',
              type: 'slider',
              min: 10,
              max: 45,
              step: 1,
              onChange: val => {
                cfg.weatherCycleSec = clamp(Math.round(Number(val) || 22), 10, 45);
              },
            },
            'Growth Speed': {
              key: 'growthSpeed',
              type: 'slider',
              min: 0.5,
              max: 3.0,
              step: 0.1,
              onChange: val => {
                cfg.growthSpeed = clamp(Number(val) || 1.0, 0.5, 3.0);
              },
            },
            'Blight Difficulty': {
              key: 'blightDifficulty',
              type: 'slider',
              min: 0.5,
              max: 2.5,
              step: 0.1,
              onChange: val => {
                cfg.blightDifficulty = clamp(Number(val) || 1.0, 0.5, 2.5);
              },
            },
            'Shop Restock (s)': {
              key: 'shopRestockSec',
              type: 'slider',
              min: 15,
              max: 90,
              step: 5,
              onChange: val => {
                cfg.shopRestockSec = clamp(Math.round(Number(val) || 45), 15, 90);
                state.shopRestockTimer = Math.min(state.shopRestockTimer, cfg.shopRestockSec);
              },
            },
          },
        });
      } catch (_) {}
    }

    let editBanner = document.getElementById('astrocadeEditBanner');
    if (currentMode === 'edit') {
      if (!editBanner) {
        editBanner = document.createElement('div');
        editBanner.id = 'astrocadeEditBanner';
        editBanner.textContent = 'EDIT MODE · TUNE WEATHER, GROWTH, BLIGHT & SHOP RESTOCK';
        document.body.appendChild(editBanner);
      }
    } else if (editBanner) {
      editBanner.remove();
    }

    if (!booted) {
      booted = true;
      bindDOM();
      preloadAssets();
      initAmbientEntities();
      initStarterGarden();
      bindInputEvents();
      updateMuteBtn();
      updateHudDOM(0);
      requestAnimationFrame(frame);
      await loadCloudState();
      updateHudDOM(0);
    } else {
      updateHudDOM(0);
    }
  }

  window.run = run;
  window.__mutantGardenSim = {
    state,
    SEEDS,
    WEATHERS,
    UPGRADES,
    stepSimulation,
    render,
    swipeSegment,
    tapPlot,
    plantPlot,
    harvestPlot,
    swatPlot,
    buyUpgrade,
    selectSeed,
    triggerWeather,
    triggerStormStrike,
    triggerMegaStorm,
    startMysteryCrate,
    queueMysteryCrate,
    getActiveQuest,
    getComboMultiplier,
    spawnBlightWave,
    applyOfflineProgress,
    getPlotValue,
    generateShareCardDataUrl,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => { if (!booted && typeof lib === 'undefined') run('play'); }, 50);
    });
  } else {
    setTimeout(() => { if (!booted && typeof lib === 'undefined') run('play'); }, 50);
  }
})();
