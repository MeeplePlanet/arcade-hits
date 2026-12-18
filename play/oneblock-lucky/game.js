(() => {
  'use strict';

  const CANVAS_W = 720;
  const CANVAS_H = 1280;

  const ENEMY_ISLAND = { x: 360, y: 316 };
  const ENEMY_BED = { x: 360, y: 294 };
  const HOME_ISLAND = { x: 360, y: 896 };
  const LUCKY_BLOCK = { x: 360, y: 852, size: 136 };
  const BRIDGE_MAX = 8;
  const BRIDGE_Y_START = 758;
  const BRIDGE_Y_END = 414;
  const CASH_PILL_TARGET = { x: 94, y: 34 };

  const DEFAULT_CONFIG = {
    mineSpeed: 1.0,
    voidDurationSec: 45,
    hazardIntensity: 1.0,
    luckyJackpotRate: 1.0,
  };

  const PICKAXE_TIERS = [
    { lv: 1, name: 'Wood',      breakSec: 0.90, raidDmg: 10, coinMult: 1.00, color: '#d97706', glow: '#fde68a', cost: 0 },
    { lv: 2, name: 'Iron',      breakSec: 0.78, raidDmg: 15, coinMult: 1.18, color: '#e2e8f0', glow: '#f8fafc', cost: 180 },
    { lv: 3, name: 'Gold',      breakSec: 0.68, raidDmg: 22, coinMult: 1.42, color: '#facc15', glow: '#fef08a', cost: 650 },
    { lv: 4, name: 'Diamond',   breakSec: 0.60, raidDmg: 31, coinMult: 1.75, color: '#22d3ee', glow: '#a5f3fc', cost: 2200 },
    { lv: 5, name: 'Netherite', breakSec: 0.56, raidDmg: 44, coinMult: 2.25, color: '#a855f7', glow: '#e9d5ff', cost: 7500 },
    { lv: 6, name: 'Cosmic',    breakSec: 0.55, raidDmg: 64, coinMult: 3.00, color: '#f472b6', glow: '#fbcfe8', cost: 24000 },
  ];

  const ARMOR_TIERS = [
    { lv: 1, name: 'Leather',   maxHp: 100, dmgRed: 0.00, color: '#b45309', cost: 0 },
    { lv: 2, name: 'Iron',      maxHp: 135, dmgRed: 0.15, color: '#cbd5e1', cost: 150 },
    { lv: 3, name: 'Gold',      maxHp: 175, dmgRed: 0.26, color: '#facc15', cost: 550 },
    { lv: 4, name: 'Diamond',   maxHp: 225, dmgRed: 0.36, color: '#22d3ee', cost: 1900 },
    { lv: 5, name: 'Netherite', maxHp: 280, dmgRed: 0.46, color: '#9333ea', cost: 6500 },
    { lv: 6, name: 'Cosmic',    maxHp: 350, dmgRed: 0.56, color: '#f472b6', cost: 20000 },
  ];

  const LUCK_TIERS = [
    { lv: 1, name: 'Clover I',    cashMult: 1.00, mythicBonus: 0.00, cost: 0 },
    { lv: 2, name: 'Emerald II',  cashMult: 1.30, mythicBonus: 0.07, cost: 200 },
    { lv: 3, name: 'Prism III',   cashMult: 1.68, mythicBonus: 0.14, cost: 750 },
    { lv: 4, name: 'Star IV',     cashMult: 2.15, mythicBonus: 0.21, cost: 2500 },
    { lv: 5, name: 'Mythic V',    cashMult: 2.80, mythicBonus: 0.28, cost: 8500 },
    { lv: 6, name: 'Cosmic VI',   cashMult: 3.60, mythicBonus: 0.36, cost: 26000 },
  ];

  const ROULETTE_PRIZES = {
    cosmic_pick: {
      id: 'cosmic_pick',
      icon: '🌌',
      name: 'COSMIC PICKAXE',
      tier: 'cosmic',
      tierLabel: 'MYTHIC',
      weight: 16,
      color: '#e879f9',
    },
    dragon_strike: {
      id: 'dragon_strike',
      icon: '🐉',
      name: 'ENDER DRAGON',
      tier: 'mythic',
      tierLabel: 'LEGEND',
      weight: 22,
      color: '#a855f7',
    },
    mega_jackpot: {
      id: 'mega_jackpot',
      icon: '💎',
      name: '$2,500 JACKPOT',
      tier: 'cosmic',
      tierLabel: 'JACKPOT',
      weight: 20,
      color: '#38bdf8',
    },
    tnt_rain: {
      id: 'tnt_rain',
      icon: '🧨',
      name: 'MEGA TNT RAIN',
      tier: 'mythic',
      tierLabel: 'BLAST',
      weight: 22,
      color: '#f97316',
    },
    titan_golems: {
      id: 'titan_golems',
      icon: '🤖',
      name: 'TITAN GOLEMS',
      tier: 'epic',
      tierLabel: 'EPIC',
      weight: 20,
      color: '#facc15',
    },
  };

  const ROULETTE_POOL = ['titan_golems', 'tnt_rain', 'dragon_strike', 'mega_jackpot', 'cosmic_pick'];

  const SERVER_FLEX_FEED = [
    '🌌 [SERVER] SkyCraft_99 pulled COSMIC PICKAXE from a Rainbow Block!',
    '🛏️ [SERVER] VoxelKing smashed the TIER 4 Obsidian Bed (+$4.8K)!',
    '🧨 [SERVER] Blaze_PvP punted a live TNT straight into the Enemy Bed!',
    '🐉 [SERVER] NovaBlock summoned an ENDER DRAGON STRIKE!',
    '💎 [SERVER] PixelRush hit a $2,500 DIAMOND JACKPOT!',
    '⚡ [SERVER] EnderKid activated RAINBOW FEVER at x5 LUCKY STREAK!',
    '⚔️ [SERVER] CraftyKai solo-raided TIER 3 Endstone Vault!',
  ];

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  const SPRITE_IDS = ['lucky_block', 'hero_pickaxe'];
  const AUDIO_IDS = ['bgm_oneblock', 'sfx_block_pop', 'sfx_jackpot'];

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
    if (typeof cfg.mineSpeed !== 'number' || !isFinite(cfg.mineSpeed)) cfg.mineSpeed = DEFAULT_CONFIG.mineSpeed;
    if (typeof cfg.voidDurationSec !== 'number' || !isFinite(cfg.voidDurationSec)) cfg.voidDurationSec = DEFAULT_CONFIG.voidDurationSec;
    if (typeof cfg.hazardIntensity !== 'number' || !isFinite(cfg.hazardIntensity)) cfg.hazardIntensity = DEFAULT_CONFIG.hazardIntensity;
    if (typeof cfg.luckyJackpotRate !== 'number' || !isFinite(cfg.luckyJackpotRate)) cfg.luckyJackpotRate = DEFAULT_CONFIG.luckyJackpotRate;
    return cfg;
  }

  function getTierSpec(tier) {
    const t = Math.max(1, Math.floor(tier || 1));
    const baseVoid = clamp(getCfg().voidDurationSec, 25, 90);
    if (t === 1) {
      return {
        tier: 1,
        bedName: 'RED WOOL BED',
        bedHp: 100,
        cashMult: 1,
        voidSec: baseVoid,
        islandTop: '#ef4444',
        islandSide: '#991b1b',
        islandDark: '#581c2c',
        bedCloth: '#ef4444',
        bedTrim: '#f8fafc',
        maxDefenders: 1,
        archerCd: 5.4,
        hasWither: false,
      };
    }
    if (t === 2) {
      return {
        tier: 2,
        bedName: 'CRIMSON BRICK BED',
        bedHp: 180,
        cashMult: 2,
        voidSec: baseVoid + 3,
        islandTop: '#dc2626',
        islandSide: '#7f1d1d',
        islandDark: '#450a0a',
        bedCloth: '#f97316',
        bedTrim: '#fde047',
        maxDefenders: 2,
        archerCd: 4.8,
        hasWither: false,
      };
    }
    if (t === 3) {
      return {
        tier: 3,
        bedName: 'ENDSTONE VAULT BED',
        bedHp: 290,
        cashMult: 3.5,
        voidSec: baseVoid + 5,
        islandTop: '#eab308',
        islandSide: '#854d0e',
        islandDark: '#422006',
        bedCloth: '#ec4899',
        bedTrim: '#fef08a',
        maxDefenders: 2,
        archerCd: 4.3,
        hasWither: false,
      };
    }
    if (t === 4) {
      return {
        tier: 4,
        bedName: 'OBSIDIAN CITADEL BED',
        bedHp: 440,
        cashMult: 5,
        voidSec: baseVoid + 7,
        islandTop: '#7e22ce',
        islandSide: '#4c1d95',
        islandDark: '#1e1b4b',
        bedCloth: '#a855f7',
        bedTrim: '#38bdf8',
        maxDefenders: 3,
        archerCd: 3.9,
        hasWither: true,
      };
    }
    const extra = t - 4;
    return {
      tier: t,
      bedName: `NETHERITE SPIRE LV${t}`,
      bedHp: Math.round(440 * Math.pow(1.42, extra)),
      cashMult: Math.round(5 * Math.pow(2, extra)),
      voidSec: baseVoid + 8 + Math.min(12, extra * 2),
      islandTop: '#9333ea',
      islandSide: '#312e81',
      islandDark: '#0f172a',
      bedCloth: '#f43f5e',
      bedTrim: '#fde047',
      maxDefenders: 3,
      archerCd: Math.max(3.0, 3.8 - extra * 0.15),
      hasWither: true,
    };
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
    const entry = sprites[id];
    if (!entry || !entry.loaded) return null;
    const img = entry.img;
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  function syncBgmPlayback() {
    const bgm = cdnAudio.bgm_oneblock;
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
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - entry.lastPlayMs < 70) return true;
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
      if (id === 'bgm_oneblock') {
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

  // ===== WEBAUDIO + CDN HYBRID SFX =====
  let audioCtx = null;
  let lastArriveSound = 0;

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
      g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },

    noise(dur, freq, gainPeak) {
      if (!state.soundOn || document.hidden) return;
      const ac = ensureAudioCtx();
      if (!ac) return;
      try {
        const len = Math.max(1, Math.floor(ac.sampleRate * dur));
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.7);
        }
        const src = ac.createBufferSource();
        src.buffer = buf;
        const filt = ac.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.value = freq;
        const g = ac.createGain();
        g.gain.setValueAtTime(gainPeak, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
        src.connect(filt);
        filt.connect(g);
        g.connect(ac.destination);
        src.start();
      } catch (_) {}
    },

    mineHit(stage) {
      const f = 220 + stage * 85;
      this.tone('square', f, f * 0.62, 0.065, 0.075);
      this.tone('triangle', f * 1.8, f * 1.2, 0.05, 0.05, 0.01);
    },

    blockPop(streak) {
      playCdnSfx('sfx_block_pop', 0.52);
      const idx = clamp(Math.max(0, streak - 1), 0, PENTATONIC.length - 1);
      const freq = PENTATONIC[idx];
      this.tone('sine', freq, freq * 1.04, 0.16, 0.11);
      this.tone('triangle', freq * 1.5, freq * 1.54, 0.12, 0.055, 0.015);
    },

    tntPunt() {
      this.tone('sawtooth', 160, 620, 0.16, 0.13);
      this.tone('sine', 420, 1280, 0.18, 0.09, 0.02);
    },

    explosion() {
      this.tone('sine', 135, 34, 0.38, 0.18);
      this.noise(0.28, 420, 0.16);
    },

    slash() {
      this.tone('triangle', 340, 1120, 0.10, 0.10);
      this.tone('sine', 760, 1520, 0.08, 0.06, 0.015);
    },

    hurt() {
      this.tone('sawtooth', 210, 88, 0.22, 0.12);
      this.tone('square', 140, 72, 0.2, 0.07, 0.04);
    },

    bridgeSnap() {
      this.tone('triangle', 392, 587.33, 0.10, 0.09);
      this.tone('sine', 587.33, 783.99, 0.10, 0.06, 0.04);
    },

    coinArrive(nowSec) {
      if (nowSec - lastArriveSound < 0.065) return;
      lastArriveSound = nowSec;
      this.tone('sine', 1318.5, 1760, 0.06, 0.055);
    },

    rouletteTick(progress) {
      const f = lerp(390, 1280, clamp(progress, 0, 1));
      this.tone('triangle', f, f * 0.88, 0.042, 0.085);
    },

    upgrade() {
      this.tone('triangle', 523.25, 523.25, 0.12, 0.11, 0);
      this.tone('triangle', 659.25, 659.25, 0.12, 0.11, 0.06);
      this.tone('triangle', 783.99, 783.99, 0.14, 0.11, 0.12);
      this.tone('sine', 1046.5, 1174.66, 0.22, 0.11, 0.18);
    },

    jackpot() {
      if (!playCdnSfx('sfx_jackpot', 0.66)) {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
        for (let i = 0; i < notes.length; i++) {
          this.tone('triangle', notes[i], notes[i] * 1.02, 0.19, 0.11, i * 0.05);
        }
      }
    },

    click() {
      this.tone('sine', 540, 680, 0.055, 0.065);
    },
  };

  // ===== GAME STATE =====
  const state = {
    time: 0,
    phase: 'playing', // 'playing' | 'defeat'
    soundOn: true,

    cash: 100,
    displayCash: 100,
    cashPillPunch: 0,
    runWealth: 0,
    bestScore: 0,
    highestTier: 1,

    upgrades: {
      pickaxe: 1,
      armor: 1,
      luck: 1,
    },
    cosmicBoostTimer: 0,
    usedFreeIronBoost: false,

    islandTier: 1,
    enemyBedHp: 100,
    enemyBedMaxHp: 100,
    enemyBedTrailHp: 100,
    enemyBedFlash: 0,

    heroHp: 100,
    heroMaxHp: 100,
    heroHurtFlash: 0,
    heroStunTimer: 0,
    heroSwingAnim: 0,
    heroSwingDir: 1,

    voidTimer: 45,
    voidDuration: 45,

    bridgeTiles: 1,
    bridgePopTimers: [0, 0, 0, 0, 0, 0, 0, 0],

    blockHp: 1.0,
    blockCrackStage: 0,
    blockBounce: 0,
    blockFlash: 0,
    blockTheme: 'gold',
    blocksBroken: 0,
    totalBlocksBroken: 0,
    mineCooldown: 0,
    holdingMine: false,
    spaceHeld: false,

    streak: 0,
    streakTimer: 0,
    streakPop: 0,

    feverCharge: 0,
    feverTimer: 0,
    feverDuration: 7.0,

    raidCharge: 0,
    raidActive: false,
    raidTimer: 0,
    raidHitAccum: 0,
    heroPosY: HOME_ISLAND.y - 34,

    tnts: [],
    puntedTnts: [],
    ambushes: [],
    allies: [],
    defenders: [],
    arrows: [],
    dragon: null,
    enchantedSwords: [],

    defenderSpawnTimer: 2.2,
    archerFireTimer: 4.5,

    questIndex: 0,
    questProgress: 0,
    questTimeLeft: 20,
    questFlashTimer: 0,

    roulette: {
      active: false,
      phase: 'idle',
      elapsed: 0,
      spinDur: 1.5,
      holdDur: 0.9,
      winnerId: null,
      tiles: [],
      winIdx: 25,
      lastTickIdx: -1,
      startPx: 0,
      targetPx: 0,
      offsetPx: 0,
      rewardSummary: '',
    },

    tickerTimer: 8.0,
    tickerIdx: 0,
    tickerText: SERVER_FLEX_FEED[0],
    tickerIsYou: false,
    tickerDirty: true,

    hitStopTimer: 0,
    camZoom: 1.0,
    camFocusX: 360,
    camFocusY: 620,
    shake: 0,
    screenFlash: 0,
    screenFlashColor: '#ffffff',

    slashTrail: [],
    particles: [],
    voxelDebris: [],
    flyingCoins: [],
    floatingTexts: [],
    shockwaves: [],
    clouds: [],
    bgIslands: [],

    pointerDown: false,
    pointerId: null,
    pointerX: 360,
    pointerY: 850,

    globalLeaderboard: [],
    dirtySave: false,
    saveTimer: 0,
    upgDirty: true,
    lastCashStr: '',
    lastAuthCash: -1,
    lastBestStr: '',
    lastTierStr: '',
    defeatReason: 'void',
  };

  // ===== UPGRADE & STAT HELPERS =====
  function getEffectivePickaxeLv() {
    if (state.cosmicBoostTimer > 0) return 6;
    return clamp(state.upgrades.pickaxe, 1, 6);
  }

  function getPickaxeSpec() {
    return PICKAXE_TIERS[getEffectivePickaxeLv() - 1] || PICKAXE_TIERS[0];
  }

  function getArmorSpec() {
    return ARMOR_TIERS[clamp(state.upgrades.armor, 1, 6) - 1] || ARMOR_TIERS[0];
  }

  function getLuckSpec() {
    return LUCK_TIERS[clamp(state.upgrades.luck, 1, 6) - 1] || LUCK_TIERS[0];
  }

  function getStreakMult() {
    if (state.streak >= 10) return 2.25;
    if (state.streak >= 7) return 1.85;
    if (state.streak >= 4) return 1.50;
    if (state.streak >= 2) return 1.25;
    return 1.0;
  }

  function getStreakDisplay() {
    if (state.streak >= 10) return 5;
    if (state.streak >= 7) return 4;
    if (state.streak >= 4) return 3;
    if (state.streak >= 2) return 2;
    return 1;
  }

  function getBridgeTileY(idx) {
    return lerp(BRIDGE_Y_START, BRIDGE_Y_END, idx / (BRIDGE_MAX - 1));
  }

  function isNextBlockRainbow() {
    return (state.blocksBroken + 1) % 10 === 0;
  }

  // ===== AMBIENT VOXEL SKY WORLD =====
  function initSkyWorld() {
    state.clouds.length = 0;
    for (let i = 0; i < 9; i++) {
      state.clouds.push({
        x: randRange(-60, CANVAS_W + 60),
        y: randRange(190, 990),
        w: randRange(96, 185),
        h: randRange(26, 44),
        speed: randRange(8, 22),
        alpha: randRange(0.55, 0.92),
      });
    }
    state.bgIslands.length = 0;
    state.bgIslands.push(
      { x: 96, y: 495, s: 0.72, hasWaterfall: true, phase: 0.4 },
      { x: 632, y: 545, s: 0.66, hasWaterfall: false, phase: 2.1 },
      { x: 84, y: 725, s: 0.56, hasWaterfall: false, phase: 3.7 },
      { x: 642, y: 748, s: 0.62, hasWaterfall: true, phase: 5.0 }
    );
  }

  // ===== FX SPAWNERS =====
  function spawnParticles(x, y, color, count, speedMax, gravity = 320) {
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
        size: randRange(3.5, 7.5),
        life: randRange(0.32, 0.72),
        maxLife: 0.72,
        shape: Math.random() < 0.35 ? 'star' : 'square',
      });
    }
    if (state.particles.length > 260) {
      state.particles.splice(0, state.particles.length - 260);
    }
  }

  function spawnVoxelDebris(x, y, colors, count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = randRange(-Math.PI * 0.92, -Math.PI * 0.08);
      const spd = randRange(130, 390);
      state.voxelDebris.push({
        x: x + randRange(-26, 26),
        y: y + randRange(-22, 22),
        vx: Math.cos(ang) * spd + randRange(-60, 60),
        vy: Math.sin(ang) * spd - randRange(50, 150),
        rot: randRange(0, Math.PI * 2),
        vrot: randRange(-10, 10),
        size: randRange(9, 17),
        color: colors[i % colors.length],
        life: randRange(0.55, 0.95),
        maxLife: 0.95,
      });
    }
    if (state.voxelDebris.length > 90) {
      state.voxelDebris.splice(0, state.voxelDebris.length - 90);
    }
  }

  function spawnFloatingText(x, y, text, color, scale = 1.0) {
    state.floatingTexts.push({
      x: clamp(x, 115, CANVAS_W - 115),
      y,
      text,
      color,
      scale,
      vy: -78 * scale,
      life: 1.15,
      maxLife: 1.15,
    });
    if (state.floatingTexts.length > 28) state.floatingTexts.shift();
  }

  function spawnShockwave(x, y, maxR, color, width = 6) {
    state.shockwaves.push({ x, y, r: 14, maxR, color, width, life: 0.4, maxLife: 0.4 });
  }

  function triggerCashPillPunch() {
    state.cashPillPunch = 0.14;
    if (ui && ui.cashPill) ui.cashPill.classList.add('bump');
  }

  function awardCash(x, y, amount, coinCount = 7, isDiamond = false) {
    const val = Math.max(1, Math.round(amount));
    state.cash += val;
    state.runWealth += val;
    if (state.runWealth > state.bestScore) {
      state.bestScore = state.runWealth;
      try {
        lib.addPlayerScoreToLeaderboard?.(Math.round(state.bestScore));
      } catch (_) {}
    }

    const n = clamp(Math.round(coinCount), 3, 16);
    const perCoin = val / n;
    for (let i = 0; i < n; i++) {
      const side = (i % 2 === 0 ? 1 : -1) * randRange(80, 210);
      const sx = x + randRange(-24, 24);
      const sy = y + randRange(-14, 14);
      const mx = lerp(sx, CASH_PILL_TARGET.x, 0.44) + side;
      const my = lerp(sy, CASH_PILL_TARGET.y, 0.35) - randRange(40, 130);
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
        delay: i * 0.028,
        dur: randRange(0.45, 0.64),
        amount: perCoin,
        size: randRange(7.5, 10.5),
        isDiamond: isDiamond && i % 2 === 0,
        phase: randRange(0, Math.PI * 2),
      });
    }
    if (state.flyingCoins.length > 48) {
      const removed = state.flyingCoins.splice(0, state.flyingCoins.length - 48);
      for (let i = 0; i < removed.length; i++) {
        state.displayCash = Math.min(state.cash, state.displayCash + removed[i].amount);
      }
    }
    markSaveDirty(false);
    return val;
  }

  function showToast(text, cls = 'raid', durSec = 2.2) {
    if (!ui || !ui.bannerStack) return;
    while (ui.bannerStack.children.length >= 2) {
      ui.bannerStack.firstChild.remove();
    }
    const el = document.createElement('div');
    el.className = `toast-banner ${cls}`;
    el.textContent = text;
    ui.bannerStack.appendChild(el);
    setTimeout(() => {
      el.classList.add('fade-out');
      setTimeout(() => { if (el.parentNode) el.remove(); }, 230);
    }, Math.max(800, Math.round(durSec * 1000)));
  }

  function pushServerTicker(text, isYou = false) {
    state.tickerText = text;
    state.tickerIsYou = isYou;
    state.tickerDirty = true;
    state.tickerTimer = isYou ? 14.0 : 12.0;
  }

  // ===== STREAK, FEVER & RAID CHARGE =====
  function bumpStreak() {
    state.streak = Math.min(20, state.streak + 1);
    state.streakTimer = 4.6;
    state.streakPop = 0.35;
  }

  function breakStreak() {
    state.streak = 0;
    state.streakTimer = 0;
  }

  function addFeverCharge(amount) {
    if (state.feverTimer > 0) return;
    const prev = state.feverCharge;
    state.feverCharge = clamp(state.feverCharge + amount, 0, 100);
    if (prev < 100 && state.feverCharge >= 100) {
      SFX.upgrade();
      hapticSuccess();
      showToast('⚡ RAINBOW FEVER READY! TAP TO OVERDRIVE!', 'jackpot', 2.4);
    }
  }

  function addRaidCharge(amount) {
    if (state.raidActive) return;
    const prev = state.raidCharge;
    state.raidCharge = clamp(state.raidCharge + amount, 0, 100);
    if (prev < 100 && state.raidCharge >= 100) {
      SFX.bridgeSnap();
      hapticLight();
      showToast('⚔️ RAID BED READY! TAP TO RUSH!', 'raid', 2.0);
    }
  }

  function activateRainbowFever(freeTrigger = false) {
    if (!freeTrigger && state.feverCharge < 100) return false;
    state.feverCharge = 0;
    state.feverTimer = state.feverDuration;
    state.hitStopTimer = Math.max(state.hitStopTimer, 0.055);
    state.camZoom = 1.07;
    state.camFocusX = LUCKY_BLOCK.x;
    state.camFocusY = LUCKY_BLOCK.y;
    state.shake = Math.max(state.shake, 9);
    state.screenFlash = 0.42;
    state.screenFlashColor = '#fde047';
    SFX.jackpot();
    hapticHeavy();
    spawnShockwave(LUCKY_BLOCK.x, LUCKY_BLOCK.y, 260, '#fde047', 9);
    spawnShockwave(LUCKY_BLOCK.x, LUCKY_BLOCK.y, 180, '#f472b6', 6);
    spawnParticles(LUCKY_BLOCK.x, LUCKY_BLOCK.y, '#fde047', 28, 360, 140);
    spawnFloatingText(360, 742, '⚡ RAINBOW FEVER!! 1-TAP BREAKS!', '#fde047', 1.32);
    pushServerTicker('⚡ [SERVER] YOU unleashed RAINBOW FEVER OVERDRIVE!', true);
    return true;
  }

  function canStartRaid() {
    return state.phase === 'playing' && !state.raidActive && !state.roulette.active && (state.bridgeTiles >= BRIDGE_MAX || state.raidCharge >= 100);
  }

  function triggerRaid() {
    if (!canStartRaid()) return false;
    state.raidActive = true;
    state.raidTimer = 4.2;
    state.raidHitAccum = 0;
    state.raidCharge = 0;
    state.heroStunTimer = 0;
    if (state.bridgeTiles < BRIDGE_MAX) {
      state.bridgeTiles = BRIDGE_MAX;
      for (let i = 0; i < BRIDGE_MAX; i++) state.bridgePopTimers[i] = 0.4;
    }
    spawnAllyGolem(false);
    spawnAllyGolem(false);
    state.camZoom = 1.06;
    state.camFocusX = ENEMY_BED.x;
    state.camFocusY = 470;
    state.shake = Math.max(state.shake, 7);
    SFX.tntPunt();
    hapticMedium();
    showToast('⚔️ BRIDGE RAID! TAP FAST FOR CRIT BED SMASHES!', 'raid', 2.6);
    spawnFloatingText(360, 560, '⚔️ SKY BRIDGE RUSH!!', '#7dd3fc', 1.28);
    return true;
  }

  // ===== MICRO-QUEST ENGINE (20s CYCLING) =====
  function getActiveQuest() {
    const step = state.questIndex % 5;
    const cycle = Math.floor(state.questIndex / 5);
    const mult = Math.pow(1.65, cycle);
    if (step === 0) {
      const target = 5 + cycle * 2;
      const cash = Math.round(250 * mult);
      return {
        type: 'break_block',
        target,
        text: `🎯 BREAK ${target} LUCKY BLOCKS`,
        rewardLabel: `🎁 +${formatMoney(cash)} + FEVER`,
        reward: { cash, fever: 35 },
      };
    }
    if (step === 1) {
      const target = 1 + Math.min(2, cycle);
      const cash = Math.round(400 * mult);
      return {
        type: 'punt_tnt',
        target,
        text: target === 1 ? '🧨 PUNT 1 LIVE TNT' : `🧨 PUNT ${target} LIVE TNTS`,
        rewardLabel: `🎁 +${formatMoney(cash)} + GOLEM`,
        reward: { cash, golem: true },
      };
    }
    if (step === 2) {
      const target = 2 + cycle;
      const cash = Math.round(500 * mult);
      return {
        type: 'slash_mob',
        target,
        text: `💀 SLASH ${target} AMBUSH MOBS`,
        rewardLabel: `🎁 +${formatMoney(cash)} + RAID`,
        reward: { cash, raid: 45 },
      };
    }
    if (step === 3) {
      const target = 1;
      const cash = Math.round(850 * mult);
      return {
        type: 'rainbow_block',
        target,
        text: '🌈 OPEN 1 RAINBOW BLOCK',
        rewardLabel: `🎁 +${formatMoney(cash)} + FEVER`,
        reward: { cash, fever: 50 },
      };
    }
    const target = 1;
    const cash = Math.round(1200 * mult);
    return {
      type: 'smash_bed',
      target,
      text: '🛏️ SMASH RIVAL SKY BED',
      rewardLabel: `🎁 +${formatMoney(cash)} BONUS`,
      reward: { cash, fever: 40 },
    };
  }

  function advanceQuest(eventType, amount = 1) {
    const q = getActiveQuest();
    if (q.type !== eventType) return false;
    state.questProgress += amount;
    if (state.questProgress < q.target) return false;

    const speedBonus = state.questTimeLeft > 0 ? 1.5 : 1.0;
    const payout = Math.round((q.reward.cash || 0) * speedBonus);
    state.questIndex++;
    state.questProgress = 0;
    state.questTimeLeft = 20;
    state.questFlashTimer = 0.85;

    SFX.upgrade();
    hapticSuccess();
    if (payout > 0) {
      awardCash(360, 178, payout, 9, true);
    }
    if (q.reward.fever) addFeverCharge(q.reward.fever);
    if (q.reward.raid) addRaidCharge(q.reward.raid);
    if (q.reward.golem) spawnAllyGolem(true);
    showToast(`🎯 QUEST CLEAR! +${formatMoney(payout)}${speedBonus > 1 ? ' (SPEED ×1.5!)' : ''}`, 'mythic', 2.2);
    markSaveDirty(true);
    return true;
  }

  // ===== ISLAND TIER SETUP & BED DAMAGE =====
  function setupIslandTier(tier, healHero = true) {
    state.islandTier = Math.max(1, Math.floor(tier));
    if (state.islandTier > state.highestTier) state.highestTier = state.islandTier;
    const spec = getTierSpec(state.islandTier);
    state.enemyBedMaxHp = spec.bedHp;
    state.enemyBedHp = spec.bedHp;
    state.enemyBedTrailHp = spec.bedHp;
    state.enemyBedFlash = 0;
    state.voidDuration = spec.voidSec;
    state.voidTimer = spec.voidSec;

    state.bridgeTiles = 1;
    for (let i = 0; i < BRIDGE_MAX; i++) state.bridgePopTimers[i] = i === 0 ? 0.35 : 0;
    state.raidActive = false;
    state.raidTimer = 0;
    state.heroPosY = HOME_ISLAND.y - 34;

    state.tnts.length = 0;
    state.puntedTnts.length = 0;
    state.ambushes.length = 0;
    state.arrows.length = 0;
    state.allies.length = 0;
    state.defenders.length = 0;
    state.enchantedSwords.length = 0;

    const armor = getArmorSpec();
    state.heroMaxHp = armor.maxHp;
    if (healHero) {
      state.heroHp = Math.min(state.heroMaxHp, Math.max(Math.round(state.heroMaxHp * 0.65), state.heroHp + Math.round(state.heroMaxHp * 0.35)));
    } else {
      state.heroHp = state.heroMaxHp;
    }

    spawnDefender(false);
    if (spec.hasWither) spawnDefender(true);
    state.defenderSpawnTimer = 4.2;
    state.archerFireTimer = spec.archerCd;
    state.upgDirty = true;
  }

  function spawnDefender(isWither = false) {
    const spec = getTierSpec(state.islandTier);
    if (state.defenders.length >= spec.maxDefenders + 1) return;
    const slotOffset = (state.defenders.length % 2 === 0 ? -1 : 1) * randRange(44, 108);
    state.defenders.push({
      x: ENEMY_ISLAND.x + slotOffset,
      y: ENEMY_ISLAND.y + randRange(12, 34),
      baseX: ENEMY_ISLAND.x + slotOffset,
      hp: isWither ? Math.round(52 * state.islandTier) : Math.round(24 * state.islandTier),
      maxHp: isWither ? Math.round(52 * state.islandTier) : Math.round(24 * state.islandTier),
      isWither,
      phase: randRange(0, Math.PI * 2),
      hitFlash: 0,
      atkCd: 0.8,
    });
  }

  function spawnAllyGolem(isTitan = false) {
    if (state.allies.length >= 6) return;
    state.allies.push({
      x: HOME_ISLAND.x + randRange(-26, 26),
      y: BRIDGE_Y_START + 22,
      hp: isTitan ? 130 : 65,
      maxHp: isTitan ? 130 : 65,
      dmg: (isTitan ? 24 : 13) + Math.round(getPickaxeSpec().raidDmg * 0.4),
      speed: isTitan ? 138 : 112,
      isTitan,
      atkCd: 0.2,
      hitFlash: 0,
      bobPhase: randRange(0, Math.PI * 2),
    });
  }

  function spawnEnchantedSword() {
    state.enchantedSwords.push({
      x: HOME_ISLAND.x,
      y: LUCKY_BLOCK.y - 26,
      vy: -560,
      rot: 0,
      dmg: Math.round(18 + getPickaxeSpec().raidDmg * 1.15),
      hitIds: new Set(),
      done: false,
    });
    SFX.slash();
  }

  function damageEnemyBed(rawDmg, sourceLabel, heavy = false) {
    if (state.phase !== 'playing' || state.enemyBedHp <= 0) return;
    const dmg = Math.max(1, Math.round(rawDmg));
    state.enemyBedHp = Math.max(0, state.enemyBedHp - dmg);
    state.enemyBedFlash = 0.25;
    spawnParticles(ENEMY_BED.x + randRange(-28, 28), ENEMY_BED.y, '#f87171', heavy ? 18 : 8, heavy ? 280 : 180, 260);
    spawnFloatingText(
      ENEMY_BED.x + randRange(-38, 38),
      ENEMY_BED.y - 36,
      sourceLabel ? `${sourceLabel} -${dmg}` : `-${dmg}`,
      heavy ? '#fde047' : '#fca5a5',
      heavy ? 1.18 : 0.96
    );

    if (state.enemyBedHp <= 0) {
      onEnemyBedDestroyed();
    }
  }

  function onEnemyBedDestroyed() {
    const spec = getTierSpec(state.islandTier);
    const bounty = Math.round(480 * spec.cashMult * getLuckSpec().cashMult * (state.feverTimer > 0 ? 2 : 1));
    state.hitStopTimer = 0.055;
    state.camZoom = 1.09;
    state.camFocusX = ENEMY_BED.x;
    state.camFocusY = ENEMY_BED.y + 40;
    state.shake = 14;
    state.screenFlash = 0.45;
    state.screenFlashColor = '#fde047';

    SFX.explosion();
    SFX.jackpot();
    hapticHeavy();

    spawnShockwave(ENEMY_BED.x, ENEMY_BED.y, 240, '#fde047', 10);
    spawnShockwave(ENEMY_BED.x, ENEMY_BED.y, 165, '#ef4444', 7);
    spawnVoxelDebris(ENEMY_BED.x, ENEMY_BED.y, ['#ef4444', '#ffffff', '#facc15', '#7f1d1d'], 24);
    spawnFloatingText(360, 290, '🛏️ BED DESTROYED!!', '#fde047', 1.48);
    spawnFloatingText(360, 344, `+${formatMoney(bounty)} · TIER ${state.islandTier + 1}!`, '#6ee7b7', 1.22);

    awardCash(ENEMY_BED.x, ENEMY_BED.y, bounty, 14, true);
    addFeverCharge(28);
    advanceQuest('smash_bed', 1);

    const nextTier = state.islandTier + 1;
    pushServerTicker(`🛏️ [SERVER] YOU destroyed TIER ${state.islandTier} ${spec.bedName} (+${formatMoney(bounty)})!`, true);
    showToast(`🏆 ISLAND TIER ${nextTier} UNLOCKED! ${getTierSpec(nextTier).cashMult}× PAYOUTS!`, 'jackpot', 3.0);

    setupIslandTier(nextTier, true);
    markSaveDirty(true);
  }

  function damageHero(rawDmg, reasonText) {
    if (state.phase !== 'playing') return;
    if (state.feverTimer > 0) {
      spawnFloatingText(HOME_ISLAND.x, HOME_ISLAND.y - 90, '✨ FEVER SHIELD!', '#fde047', 1.05);
      return;
    }
    const armor = getArmorSpec();
    const dmg = Math.max(4, Math.round(rawDmg * (1 - armor.dmgRed)));
    state.heroHp = Math.max(0, state.heroHp - dmg);
    state.heroHurtFlash = 0.35;
    state.shake = Math.max(state.shake, 9);
    SFX.hurt();
    hapticError();
    spawnFloatingText(HOME_ISLAND.x, HOME_ISLAND.y - 80, `${reasonText} -${dmg} HP`, '#fb7185', 1.08);
    if (state.heroHp <= 0) {
      triggerDefeat('ko');
    }
  }

  // ===== LUCKY BLOCK MINING & OUTCOMES =====
  function swingPickaxe() {
    if (state.phase !== 'playing' || state.roulette.active) return false;
    if (state.heroStunTimer > 0) {
      spawnFloatingText(LUCKY_BLOCK.x, LUCKY_BLOCK.y - 84, '💫 STUNNED!', '#fca5a5', 0.95);
      return false;
    }

    if (state.raidActive) {
      hitEnemyBedCrit();
      return true;
    }

    if (state.mineCooldown > 0) return false;

    const pick = getPickaxeSpec();
    const cfg = getCfg();
    const speedMult = clamp(cfg.mineSpeed, 0.5, 2.5);
    const fever = state.feverTimer > 0;

    state.heroSwingAnim = 1.0;
    state.heroSwingDir = state.heroSwingDir === 1 ? -1 : 1;
    state.mineCooldown = fever ? 0.13 : clamp((pick.breakSec / 3.1) / speedMult, 0.12, 0.30);

    const dmgPerSwing = fever ? 1.15 : (0.34 + (getEffectivePickaxeLv() - 1) * 0.045) * speedMult;
    state.blockHp = Math.max(0, state.blockHp - dmgPerSwing);
    state.blockBounce = 1.0;
    state.blockFlash = 0.16;

    const prevStage = state.blockCrackStage;
    if (state.blockHp <= 0) {
      state.blockCrackStage = 3;
      shatterLuckyBlock();
    } else {
      state.blockCrackStage = state.blockHp <= 0.38 ? 2 : 1;
      SFX.mineHit(state.blockCrackStage);
      hapticLight();
      spawnParticles(
        LUCKY_BLOCK.x + randRange(-38, 38),
        LUCKY_BLOCK.y + randRange(-32, 22),
        isNextBlockRainbow() ? '#f472b6' : '#facc15',
        prevStage !== state.blockCrackStage ? 9 : 5,
        210,
        360
      );
    }
    return true;
  }

  function hitEnemyBedCrit() {
    if (!state.raidActive || state.mineCooldown > 0) return false;
    state.mineCooldown = 0.16;
    state.heroSwingAnim = 1.0;
    const pick = getPickaxeSpec();
    const critDmg = Math.round(pick.raidDmg * (state.feverTimer > 0 ? 1.75 : 1.15));
    SFX.slash();
    hapticMedium();
    state.shake = Math.max(state.shake, 4.5);
    damageEnemyBed(critDmg, '⚔️ CRIT!', true);
    return true;
  }

  function rollLuckyOutcome() {
    const b = state.blocksBroken;
    // Guided first-5 exciting tutorial-free showcase so players immediately experience the whole loop!
    if (b === 1) return 'diamonds';
    if (b === 2) return 'bridge';
    if (b === 3) return 'tnt';
    if (b === 4) return 'golem';
    if (b === 5) return 'ambush';

    const hazard = clamp(getCfg().hazardIntensity, 0.5, 2.0);
    const luck = getLuckSpec();
    const bridgeNeed = state.bridgeTiles < BRIDGE_MAX ? 24 : 0;
    const tntW = state.tnts.length === 0 ? Math.round(15 * Math.min(1.4, hazard)) : 0;
    const ambushW = state.ambushes.length < 2 ? Math.round(14 * Math.min(1.4, hazard)) : 0;
    const diamondW = Math.round(30 * (1 + luck.mythicBonus * 0.6));
    const golemW = state.bridgeTiles >= 2 ? 20 : 12;

    const total = diamondW + bridgeNeed + golemW + tntW + ambushW;
    let r = Math.random() * total;
    if ((r -= diamondW) < 0) return 'diamonds';
    if ((r -= bridgeNeed) < 0) return 'bridge';
    if ((r -= golemW) < 0) return 'golem';
    if ((r -= tntW) < 0) return 'tnt';
    return 'ambush';
  }

  function shatterLuckyBlock(forcedOutcome = null) {
    state.blocksBroken++;
    state.totalBlocksBroken++;
    state.blockHp = 1.0;
    state.blockCrackStage = 0;
    state.blockBounce = 1.25;
    state.blockFlash = 0.24;

    bumpStreak();
    SFX.blockPop(state.streak);
    hapticMedium();
    advanceQuest('break_block', 1);

    const isRainbow = state.blocksBroken % 10 === 0;
    spawnVoxelDebris(
      LUCKY_BLOCK.x,
      LUCKY_BLOCK.y,
      isRainbow ? ['#f43f5e', '#facc15', '#34d399', '#38bdf8', '#a855f7'] : ['#facc15', '#eab308', '#fef08a', '#b45309'],
      isRainbow ? 20 : 12
    );
    spawnShockwave(LUCKY_BLOCK.x, LUCKY_BLOCK.y, isRainbow ? 195 : 115, isRainbow ? '#f472b6' : '#fde047', isRainbow ? 8 : 5);

    addFeverCharge(isRainbow ? 22 : 11);
    addRaidCharge(12);

    if (isRainbow && !forcedOutcome) {
      state.hitStopTimer = 0.055;
      state.camZoom = 1.07;
      state.camFocusX = LUCKY_BLOCK.x;
      state.camFocusY = LUCKY_BLOCK.y - 60;
      startRainbowRoulette();
      return 'rainbow';
    }

    const outcome = forcedOutcome || rollLuckyOutcome();
    const spec = getTierSpec(state.islandTier);
    const pick = getPickaxeSpec();
    const luck = getLuckSpec();
    const feverMult = state.feverTimer > 0 ? 2.0 : 1.0;
    const totalMult = spec.cashMult * pick.coinMult * luck.cashMult * getStreakMult() * feverMult;

    if (outcome === 'diamonds') {
      const base = randRange(58, 128);
      const val = awardCash(LUCKY_BLOCK.x, LUCKY_BLOCK.y - 24, base * totalMult, state.feverTimer > 0 ? 11 : 7, true);
      spawnParticles(LUCKY_BLOCK.x, LUCKY_BLOCK.y - 16, '#38bdf8', 18, 290, 220);
      spawnFloatingText(LUCKY_BLOCK.x, LUCKY_BLOCK.y - 78, `💎 +${formatMoney(val)}!`, '#38bdf8', 1.24);
    } else if (outcome === 'bridge') {
      const added = Math.min(2, BRIDGE_MAX - state.bridgeTiles);
      for (let k = 0; k < added; k++) {
        state.bridgePopTimers[state.bridgeTiles + k] = 0.55;
      }
      state.bridgeTiles = Math.min(BRIDGE_MAX, state.bridgeTiles + 2);
      const bonus = awardCash(LUCKY_BLOCK.x, LUCKY_BLOCK.y - 16, 38 * totalMult, 4, false);
      addRaidCharge(15);
      SFX.bridgeSnap();
      spawnFloatingText(LUCKY_BLOCK.x, LUCKY_BLOCK.y - 78, `🧱 BRIDGE +${added || 2}! (+${formatMoney(bonus)})`, '#6ee7b7', 1.15);
      if (state.bridgeTiles >= BRIDGE_MAX) {
        SFX.upgrade();
        hapticSuccess();
        showToast('🌉 SKY BRIDGE COMPLETE! TAP ⚔️ RAID BED!', 'raid', 2.6);
      }
    } else if (outcome === 'golem') {
      if (Math.random() < 0.45) {
        spawnEnchantedSword();
        spawnFloatingText(LUCKY_BLOCK.x, LUCKY_BLOCK.y - 78, '⚔️ ENCHANTED SWORD!', '#7dd3fc', 1.2);
      } else {
        spawnAllyGolem(false);
        spawnFloatingText(LUCKY_BLOCK.x, LUCKY_BLOCK.y - 78, '🤖 ALLY GOLEM!', '#e2e8f0', 1.2);
      }
      awardCash(LUCKY_BLOCK.x, LUCKY_BLOCK.y - 10, 32 * totalMult, 4, false);
    } else if (outcome === 'tnt') {
      spawnLiveTnt();
      spawnFloatingText(LUCKY_BLOCK.x, LUCKY_BLOCK.y - 84, '🧨 LIVE TNT! TAP TO PUNT!', '#fb923c', 1.24);
    } else {
      spawnAmbushMob();
      spawnFloatingText(LUCKY_BLOCK.x, LUCKY_BLOCK.y - 84, '💀 AMBUSH! TAP TO SLASH!', '#f87171', 1.22);
    }

    return outcome;
  }

  // ===== LIVE TNT PUNT SKILL HOOK =====
  function spawnLiveTnt() {
    const side = Math.random() < 0.5 ? -1 : 1;
    const tx = HOME_ISLAND.x + side * randRange(108, 152);
    const ty = LUCKY_BLOCK.y + randRange(-26, 20);
    state.tnts.push({
      id: Math.random(),
      x: tx,
      y: ty,
      fuse: 1.4,
      fuseMax: 1.4,
      popAnim: 1.0,
    });
    SFX.tone('sawtooth', 520, 740, 0.12, 0.08);
    hapticLight();
  }

  function puntTnt(idx) {
    const tnt = state.tnts[idx];
    if (!tnt) return false;
    state.tnts.splice(idx, 1);

    state.hitStopTimer = 0.055;
    state.camZoom = 1.07;
    state.camFocusX = tnt.x;
    state.camFocusY = tnt.y - 80;
    state.shake = Math.max(state.shake, 8);
    state.heroSwingAnim = 1.0;

    SFX.tntPunt();
    hapticHeavy();
    spawnShockwave(tnt.x, tnt.y, 130, '#fb923c', 7);
    spawnParticles(tnt.x, tnt.y, '#fde047', 16, 300, 180);
    spawnFloatingText(tnt.x, tnt.y - 54, '🧨 TNT PUNTED!!', '#fde047', 1.32);

    const spec = getTierSpec(state.islandTier);
    const bonus = awardCash(tnt.x, tnt.y, 155 * spec.cashMult * getLuckSpec().cashMult, 7, false);
    bumpStreak();
    addFeverCharge(18);
    addRaidCharge(25);
    advanceQuest('punt_tnt', 1);

    state.puntedTnts.push({
      x0: tnt.x,
      y0: tnt.y,
      cx: lerp(tnt.x, ENEMY_BED.x, 0.5) + (tnt.x < 360 ? -90 : 90),
      cy: 470,
      tx: ENEMY_BED.x,
      ty: ENEMY_BED.y,
      x: tnt.x,
      y: tnt.y,
      t: 0,
      dur: 0.46,
      dmg: Math.round(state.enemyBedMaxHp * 0.30 + getPickaxeSpec().raidDmg * 1.4),
    });

    if (state.islandTier >= 2) {
      pushServerTicker(`🧨 [SERVER] YOU punted a live TNT into Tier ${state.islandTier} Bed (+${formatMoney(bonus)})!`, true);
    }
    return true;
  }

  function detonateTntOnHome(tnt) {
    SFX.explosion();
    hapticError();
    state.shake = Math.max(state.shake, 13);
    state.screenFlash = 0.32;
    state.screenFlashColor = '#ef4444';
    spawnShockwave(tnt.x, tnt.y, 175, '#ef4444', 9);
    spawnVoxelDebris(tnt.x, tnt.y, ['#ef4444', '#f97316', '#facc15', '#78350f'], 18);

    const lostTiles = Math.min(2, state.bridgeTiles);
    if (lostTiles > 0) {
      for (let k = 0; k < lostTiles; k++) {
        const yTile = getBridgeTileY(state.bridgeTiles - 1 - k);
        spawnVoxelDebris(360, yTile, ['#d97706', '#92400e', '#fef08a'], 8);
      }
      state.bridgeTiles = Math.max(0, state.bridgeTiles - lostTiles);
    }

    if (state.feverTimer <= 0) {
      state.heroStunTimer = 0.65;
      breakStreak();
      damageHero(22, '💥 TNT BLAST');
      spawnFloatingText(HOME_ISLAND.x, HOME_ISLAND.y - 122, lostTiles > 0 ? `💥 -${lostTiles} BRIDGE + STUN!` : '💥 TNT STUN!', '#fca5a5', 1.18);
    } else {
      spawnFloatingText(HOME_ISLAND.x, HOME_ISLAND.y - 115, '✨ FEVER BLOCKED TNT!', '#fde047', 1.12);
    }
  }

  // ===== SKELETON / CREEPER AMBUSH HOOK =====
  function spawnAmbushMob(forcedKind = null) {
    const kind = forcedKind || (Math.random() < 0.52 ? 'creeper' : 'skeleton');
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = HOME_ISLAND.x + side * randRange(130, 198);
    const y = LUCKY_BLOCK.y + randRange(-42, 34);
    const intensity = clamp(getCfg().hazardIntensity, 0.5, 2.0);
    const windup = clamp(2.05 / Math.sqrt(intensity), 1.35, 2.6);
    state.ambushes.push({
      id: Math.random(),
      kind,
      x,
      y,
      timer: windup,
      maxTimer: windup,
      popAnim: 1.0,
    });
    SFX.tone('sawtooth', kind === 'creeper' ? 190 : 310, 120, 0.14, 0.08);
    hapticLight();
  }

  function slashAmbush(idx) {
    const mob = state.ambushes[idx];
    if (!mob) return false;
    state.ambushes.splice(idx, 1);

    SFX.slash();
    hapticMedium();
    state.shake = Math.max(state.shake, 5.5);
    spawnShockwave(mob.x, mob.y, 108, '#38bdf8', 6);
    spawnVoxelDebris(
      mob.x,
      mob.y,
      mob.kind === 'creeper' ? ['#22c55e', '#15803d', '#052e16'] : ['#f8fafc', '#cbd5e1', '#475569'],
      14
    );

    const spec = getTierSpec(state.islandTier);
    const bounty = awardCash(mob.x, mob.y, 135 * spec.cashMult * getLuckSpec().cashMult * (state.feverTimer > 0 ? 2 : 1), 6, false);
    bumpStreak();
    addFeverCharge(16);
    addRaidCharge(20);
    advanceQuest('slash_mob', 1);

    spawnFloatingText(mob.x, mob.y - 46, `⚔️ SLASHED! +${formatMoney(bounty)}`, '#6ee7b7', 1.18);
    return true;
  }

  function ambushStrikeHero(mob) {
    const steal = Math.min(Math.floor(state.cash * 0.12), Math.round(170 * state.islandTier));
    if (state.feverTimer <= 0 && steal > 0) {
      state.cash = Math.max(0, state.cash - steal);
      state.displayCash = Math.min(state.displayCash, state.cash);
    }
    breakStreak();
    spawnShockwave(mob.x, mob.y, 130, '#f43f5e', 7);
    spawnVoxelDebris(mob.x, mob.y, ['#ef4444', '#22c55e', '#f8fafc'], 12);
    damageHero(18, mob.kind === 'creeper' ? '💥 CREEPER' : '💀 SKELETON');
    if (steal > 0 && state.feverTimer <= 0) {
      spawnFloatingText(mob.x, mob.y - 44, `-${formatMoney(steal)} STOLEN!`, '#fca5a5', 1.12);
    }
  }

  function deflectArrow(idx) {
    const arrow = state.arrows[idx];
    if (!arrow) return false;
    state.arrows.splice(idx, 1);
    SFX.slash();
    hapticLight();
    spawnParticles(arrow.x, arrow.y, '#7dd3fc', 10, 220, 140);
    const bonus = awardCash(arrow.x, arrow.y, 45 * getTierSpec(state.islandTier).cashMult, 3, false);
    addFeverCharge(10);
    spawnFloatingText(arrow.x, arrow.y - 24, `🛡️ DEFLECT! +${formatMoney(bonus)}`, '#7dd3fc', 1.0);
    return true;
  }

  // ===== 10TH BLOCK MYTHIC RAINBOW ROULETTE (NEAR-MISS STRIP) =====
  function rollRouletteWinnerId() {
    const jackpotRate = clamp(getCfg().luckyJackpotRate, 0.5, 2.5);
    const luck = getLuckSpec();
    const ids = Object.keys(ROULETTE_PRIZES);
    let total = 0;
    const weights = [];
    for (let i = 0; i < ids.length; i++) {
      const p = ROULETTE_PRIZES[ids[i]];
      let w = p.weight;
      if (p.tier === 'cosmic') w *= jackpotRate * (1 + luck.mythicBonus);
      weights.push(w);
      total += w;
    }
    let r = Math.random() * total;
    for (let i = 0; i < ids.length; i++) {
      r -= weights[i];
      if (r <= 0) return ids[i];
    }
    return 'dragon_strike';
  }

  function startRainbowRoulette(forcedWinnerId = null) {
    const winnerId = forcedWinnerId && ROULETTE_PRIZES[forcedWinnerId] ? forcedWinnerId : rollRouletteWinnerId();
    const winIdx = 25;
    const totalTiles = 32;
    const tiles = [];
    for (let i = 0; i < totalTiles; i++) {
      let pick = ROULETTE_POOL[randInt(0, ROULETTE_POOL.length - 1)];
      if (i > 0 && pick === tiles[i - 1]) {
        pick = ROULETTE_POOL[(ROULETTE_POOL.indexOf(pick) + 1) % ROULETTE_POOL.length];
      }
      tiles.push(pick);
    }
    tiles[winIdx] = winnerId;
    // Deliberate high-drama near-miss neighbors right beside the winner!
    tiles[winIdx - 1] = winnerId === 'cosmic_pick' ? 'mega_jackpot' : 'cosmic_pick';
    tiles[winIdx + 1] = winnerId === 'dragon_strike' ? 'mega_jackpot' : 'dragon_strike';

    const stride = 130;
    const viewportHalf = 316;
    const startPx = viewportHalf - (2 * stride + 60);
    const nearMissOffset = winnerId !== 'cosmic_pick' ? randRange(24, 38) : randRange(-14, 14);
    const targetPx = viewportHalf - (winIdx * stride + 60) + nearMissOffset;

    const r = state.roulette;
    r.active = true;
    r.phase = 'spinning';
    r.elapsed = 0;
    r.spinDur = 1.5;
    r.holdDur = 0.9;
    r.winnerId = winnerId;
    r.tiles = tiles;
    r.winIdx = winIdx;
    r.lastTickIdx = 2;
    r.startPx = startPx;
    r.targetPx = targetPx;
    r.offsetPx = startPx;
    r.rewardSummary = '';

    if (ui && ui.rouletteOverlay && ui.rouletteTrack) {
      ui.rouletteTrack.innerHTML = '';
      for (let i = 0; i < tiles.length; i++) {
        const p = ROULETTE_PRIZES[tiles[i]] || ROULETTE_PRIZES.dragon_strike;
        const tile = document.createElement('div');
        tile.className = `roulette-tile tier-${p.tier}`;
        tile.innerHTML =
          `<span class="roulette-tile-tier">${p.tierLabel}</span>` +
          `<span class="roulette-tile-ico">${p.icon}</span>` +
          `<span class="roulette-tile-name">${p.name}</span>`;
        ui.rouletteTrack.appendChild(tile);
      }
      ui.rouletteTrack.style.transform = `translate3d(${startPx.toFixed(1)}px, 0, 0)`;
      if (ui.rouletteSub) ui.rouletteSub.textContent = `BLOCK #${state.blocksBroken} MYTHIC SPIN`;
      if (ui.rouletteResult) {
        ui.rouletteResult.className = 'roulette-result';
        ui.rouletteResult.textContent = '✨ SLOWING PAST COSMIC PICKAXE...';
      }
      if (ui.roulettePanel) ui.roulettePanel.classList.remove('jackpot-hit');
      ui.rouletteOverlay.classList.remove('hidden');
    }

    SFX.click();
    hapticMedium();
    return true;
  }

  function awardRouletteWinner(prizeId) {
    const p = ROULETTE_PRIZES[prizeId] || ROULETTE_PRIZES.mega_jackpot;
    const spec = getTierSpec(state.islandTier);
    const r = state.roulette;

    state.hitStopTimer = 0.055;
    state.camZoom = 1.08;
    state.camFocusX = 360;
    state.camFocusY = 580;
    state.shake = Math.max(state.shake, 11);
    state.screenFlash = 0.4;
    state.screenFlashColor = p.color;

    SFX.jackpot();
    hapticSuccess();
    advanceQuest('rainbow_block', 1);

    if (prizeId === 'cosmic_pick') {
      if (state.upgrades.pickaxe < 6) {
        state.upgrades.pickaxe = Math.min(6, state.upgrades.pickaxe + 1);
        state.upgDirty = true;
      }
      state.cosmicBoostTimer = Math.max(state.cosmicBoostTimer, 14.0);
      const cash = awardCash(360, 560, 850 * spec.cashMult, 12, true);
      r.rewardSummary = `🌌 COSMIC PICKAXE UNLOCKED + ${formatMoney(cash)}!`;
      pushServerTicker(`🌌 [SERVER] YOU pulled COSMIC PICKAXE from Rainbow Block!`, true);
    } else if (prizeId === 'dragon_strike') {
      state.dragon = {
        x: -120,
        y: 350,
        vx: 460,
        struck: false,
        life: 2.2,
      };
      const cash = awardCash(360, 440, 1100 * spec.cashMult, 12, true);
      r.rewardSummary = `🐉 ENDER DRAGON STRIKE! +${formatMoney(cash)}!`;
      pushServerTicker(`🐉 [SERVER] YOU summoned ENDER DRAGON STRIKE on Tier ${state.islandTier}!`, true);
    } else if (prizeId === 'mega_jackpot') {
      const cash = awardCash(360, 540, 2500 * spec.cashMult, 16, true);
      r.rewardSummary = `💎 MEGA JACKPOT WON: +${formatMoney(cash)}!`;
      pushServerTicker(`💎 [SERVER] YOU hit a ${formatMoney(cash)} RAINBOW JACKPOT!`, true);
    } else if (prizeId === 'tnt_rain') {
      for (let i = 0; i < 4; i++) {
        state.puntedTnts.push({
          x0: 180 + i * 120,
          y0: 110 - i * 40,
          cx: 260 + i * 65,
          cy: 160,
          tx: ENEMY_BED.x + randRange(-50, 50),
          ty: ENEMY_BED.y + randRange(-14, 18),
          x: 180 + i * 120,
          y: 110,
          t: -i * 0.14,
          dur: 0.42,
          dmg: Math.round(state.enemyBedMaxHp * 0.13 + 14),
        });
      }
      const cash = awardCash(360, 500, 750 * spec.cashMult, 10, false);
      r.rewardSummary = `🧨 MEGA TNT RAIN ON ENEMY BED + ${formatMoney(cash)}!`;
      pushServerTicker(`🧨 [SERVER] YOU unleashed MEGA TNT RAIN!`, true);
    } else {
      spawnAllyGolem(true);
      spawnAllyGolem(true);
      spawnAllyGolem(true);
      state.bridgeTiles = Math.min(BRIDGE_MAX, state.bridgeTiles + 4);
      addFeverCharge(45);
      const cash = awardCash(360, 540, 680 * spec.cashMult, 10, false);
      r.rewardSummary = `🤖 3 TITAN GOLEMS + BRIDGE +4 + ${formatMoney(cash)}!`;
      pushServerTicker(`🤖 [SERVER] YOU deployed a TITAN GOLEM SQUAD!`, true);
    }

    if (ui && ui.rouletteTrack) {
      const winEl = ui.rouletteTrack.children[r.winIdx];
      if (winEl) winEl.classList.add('winner-locked');
      if (ui.roulettePanel) ui.roulettePanel.classList.add('jackpot-hit');
      if (ui.rouletteResult) {
        ui.rouletteResult.className = 'roulette-result won';
        ui.rouletteResult.textContent = r.rewardSummary;
      }
    }
    markSaveDirty(true);
  }

  function closeRainbowRoulette() {
    const r = state.roulette;
    r.active = false;
    r.phase = 'idle';
    if (ui && ui.rouletteOverlay) ui.rouletteOverlay.classList.add('hidden');
  }

  function updateRoulette(dt) {
    const r = state.roulette;
    if (!r.active) return;

    r.elapsed += dt;
    if (r.phase === 'spinning') {
      const u = clamp(r.elapsed / r.spinDur, 0, 1);
      const ease = 1 - Math.pow(1 - u, 4);
      r.offsetPx = lerp(r.startPx, r.targetPx, ease);

      if (ui && ui.rouletteTrack) {
        ui.rouletteTrack.style.transform = `translate3d(${r.offsetPx.toFixed(1)}px, 0, 0)`;
      }

      const curIdx = Math.floor((316 - r.offsetPx) / 130);
      if (curIdx !== r.lastTickIdx) {
        r.lastTickIdx = curIdx;
        SFX.rouletteTick(u);
        if (u > 0.72) hapticLight();
      }

      if (u >= 1) {
        r.phase = 'holding';
        r.elapsed = 0;
        awardRouletteWinner(r.winnerId);
      }
    } else if (r.phase === 'holding') {
      if (r.elapsed >= r.holdDur) {
        closeRainbowRoulette();
      }
    }
  }

  // ===== UPGRADES =====
  function getUpgradeNextCost(key) {
    const lv = state.upgrades[key] || 1;
    if (lv >= 6) return null;
    if (key === 'pickaxe') return PICKAXE_TIERS[lv].cost;
    if (key === 'armor') return ARMOR_TIERS[lv].cost;
    if (key === 'luck') return LUCK_TIERS[lv].cost;
    return null;
  }

  function buyUpgrade(key) {
    const cost = getUpgradeNextCost(key);
    if (cost === null || state.cash < cost) return false;
    state.cash -= cost;
    state.displayCash = Math.min(state.displayCash, state.cash);
    state.upgrades[key]++;
    state.upgDirty = true;

    SFX.upgrade();
    hapticSuccess();
    spawnShockwave(LUCKY_BLOCK.x, LUCKY_BLOCK.y, 160, '#fde047', 7);
    spawnParticles(LUCKY_BLOCK.x, LUCKY_BLOCK.y, '#fde047', 18, 280, 180);

    if (key === 'pickaxe') {
      const p = getPickaxeSpec();
      showToast(`⛏️ ${p.name.toUpperCase()} PICKAXE EQUIPPED!`, 'mythic', 2.2);
    } else if (key === 'armor') {
      const a = getArmorSpec();
      state.heroMaxHp = a.maxHp;
      state.heroHp = Math.min(state.heroMaxHp, state.heroHp + Math.round(state.heroMaxHp * 0.4));
      showToast(`🛡️ ${a.name.toUpperCase()} ARMOR! MAX HP ${a.maxHp}!`, 'raid', 2.2);
    } else if (key === 'luck') {
      const l = getLuckSpec();
      showToast(`🍀 ${l.name.toUpperCase()}! ${l.cashMult}× LOOT!`, 'jackpot', 2.2);
    }

    markSaveDirty(true);
    return true;
  }

  // ===== NEAR-MISS DEFEAT & COMEBACK BOOST =====
  function triggerDefeat(reason) {
    if (state.phase === 'defeat') return;
    state.phase = 'defeat';
    state.defeatReason = reason;
    state.holdingMine = false;
    state.raidActive = false;

    SFX.hurt();
    hapticError();
    markSaveDirty(true);

    const bedPct = Math.max(1, Math.round((state.enemyBedHp / Math.max(1, state.enemyBedMaxHp)) * 100));
    if (ui && ui.defeatOverlay) {
      if (ui.defeatBadge) {
        ui.defeatBadge.textContent = reason === 'void' ? '🌋 VOID STORM REACHED YOUR ISLAND!' : '💀 KNOCKED OUT BY AMBUSH!';
      }
      if (ui.defeatHeadline) {
        ui.defeatHeadline.textContent = `SO CLOSE! ENEMY BED AT ${bedPct}% HP!`;
      }
      if (ui.defeatBedFill) ui.defeatBedFill.style.width = `${bedPct}%`;
      if (ui.defeatBedLbl) ui.defeatBedLbl.textContent = `🛏️ ${getTierSpec(state.islandTier).bedName}: ${bedPct}% HP LEFT`;
      if (ui.defeatStats) {
        ui.defeatStats.innerHTML =
          `<div class="stat-row"><span>🏝️ Island Tier Reached</span><strong>LV ${state.islandTier}</strong></div>` +
          `<div class="stat-row"><span>⛏️ Lucky Blocks Broken</span><strong>${state.blocksBroken}</strong></div>` +
          `<div class="stat-row"><span>💎 Run Wealth Banked</span><strong>${formatMoney(state.runWealth)}</strong></div>`;
      }
      if (ui.retryBoostBtn) {
        if (state.upgrades.pickaxe === 1 && !state.usedFreeIronBoost) {
          ui.retryBoostBtn.textContent = '🎁 FREE IRON PICKAXE + INSTANT RETRY!';
        } else {
          const boost = 150 * state.islandTier;
          ui.retryBoostBtn.textContent = `🎁 +${formatMoney(boost)} BOOST + INSTANT RETRY!`;
        }
      }
      ui.defeatOverlay.classList.remove('hidden');
    }
  }

  function retryWithBoost() {
    if (ui && ui.defeatOverlay) ui.defeatOverlay.classList.add('hidden');
    state.phase = 'playing';
    state.heroStunTimer = 0;

    if (state.upgrades.pickaxe === 1 && !state.usedFreeIronBoost) {
      state.usedFreeIronBoost = true;
      state.upgrades.pickaxe = 2;
      showToast('🎁 FREE IRON PICKAXE UNLOCKED! SMASH THAT BED!', 'jackpot', 2.6);
    } else {
      const boost = 150 * state.islandTier;
      state.cash += boost;
      state.displayCash = state.cash;
      showToast(`🎁 +${formatMoney(boost)} COMEBACK BOOST!`, 'mythic', 2.4);
    }

    setupIslandTier(state.islandTier, false);
    state.upgDirty = true;
    SFX.upgrade();
    hapticSuccess();
    markSaveDirty(true);
  }

  // ===== SIMULATION STEP =====
  function stepSimulation(rawDt) {
    const dt = clamp(rawDt, 0.001, 0.05);
    state.time += dt;

    // Camera zoom spring & shake decay
    state.camZoom = lerp(state.camZoom, 1.0, Math.min(1, dt * 11));
    state.shake = Math.max(0, state.shake - dt * 28);
    state.screenFlash = Math.max(0, state.screenFlash - dt * 1.8);
    state.blockBounce = Math.max(0, state.blockBounce - dt * 5.2);
    state.blockFlash = Math.max(0, state.blockFlash - dt * 4.5);
    state.enemyBedFlash = Math.max(0, state.enemyBedFlash - dt * 4.2);
    state.heroHurtFlash = Math.max(0, state.heroHurtFlash - dt * 3.2);
    state.heroSwingAnim = Math.max(0, state.heroSwingAnim - dt * 6.8);
    state.questFlashTimer = Math.max(0, state.questFlashTimer - dt);
    state.streakPop = Math.max(0, state.streakPop - dt * 2.2);
    state.enemyBedTrailHp = lerp(state.enemyBedTrailHp, state.enemyBedHp, Math.min(1, dt * 6.5));

    if (state.cashPillPunch > 0) {
      state.cashPillPunch = Math.max(0, state.cashPillPunch - dt);
      if (state.cashPillPunch === 0 && ui && ui.cashPill) ui.cashPill.classList.remove('bump');
    }

    for (let i = 0; i < BRIDGE_MAX; i++) {
      if (state.bridgePopTimers[i] > 0) state.bridgePopTimers[i] = Math.max(0, state.bridgePopTimers[i] - dt * 2.4);
    }

    // Drifting sky clouds
    for (let i = 0; i < state.clouds.length; i++) {
      const c = state.clouds[i];
      c.x += c.speed * dt;
      if (c.x - c.w > CANVAS_W + 40) c.x = -c.w - 30;
    }

    // Hit-stop freeze frame (55ms on big impacts)
    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
      updateVisualEffects(dt * 0.25);
      updateHudDOM();
      return;
    }

    // Roulette updates even while combat pauses
    if (state.roulette.active) {
      updateRoulette(dt);
      updateVisualEffects(dt);
      updateHudDOM();
      return;
    }

    if (state.phase === 'playing') {
      state.mineCooldown = Math.max(0, state.mineCooldown - dt);
      state.heroStunTimer = Math.max(0, state.heroStunTimer - dt);
      state.cosmicBoostTimer = Math.max(0, state.cosmicBoostTimer - dt);

      if (state.streak > 0) {
        state.streakTimer -= dt;
        if (state.streakTimer <= 0) state.streak = 0;
      }

      if (state.feverTimer > 0) {
        state.feverTimer = Math.max(0, state.feverTimer - dt);
      }

      // Hold-to-mine or Spacebar hold
      if ((state.holdingMine || state.spaceHeld) && state.mineCooldown <= 0 && state.heroStunTimer <= 0) {
        swingPickaxe();
      }

      // Micro-Quest 20s speed timer
      state.questTimeLeft -= dt;
      if (state.questTimeLeft <= 0) {
        state.questTimeLeft = 20;
      }

      // Rising Void Storm countdown (pauses briefly during Rainbow Fever!)
      if (state.feverTimer <= 0) {
        state.voidTimer = Math.max(0, state.voidTimer - dt);
        if (state.voidTimer <= 0) {
          triggerDefeat('void');
        }
      }

      // Live TNT fuses
      for (let i = state.tnts.length - 1; i >= 0; i--) {
        const tnt = state.tnts[i];
        tnt.popAnim = Math.max(0, tnt.popAnim - dt * 4.5);
        tnt.fuse -= dt;
        if (Math.random() < 0.45) {
          spawnParticles(tnt.x + 12, tnt.y - 34, '#fde047', 1, 90, 90);
        }
        if (tnt.fuse <= 0) {
          state.tnts.splice(i, 1);
          detonateTntOnHome(tnt);
        }
      }

      // Punted TNT projectiles flying to Rival Bed
      for (let i = state.puntedTnts.length - 1; i >= 0; i--) {
        const p = state.puntedTnts[i];
        p.t += dt / p.dur;
        if (p.t < 0) continue;
        const u = clamp(p.t, 0, 1);
        const inv = 1 - u;
        p.x = inv * inv * p.x0 + 2 * inv * u * p.cx + u * u * p.tx;
        p.y = inv * inv * p.y0 + 2 * inv * u * p.cy + u * u * p.ty;
        if (Math.random() < 0.65) {
          spawnParticles(p.x, p.y, '#fb923c', 1, 80, 50);
        }
        if (u >= 1) {
          state.puntedTnts.splice(i, 1);
          state.hitStopTimer = Math.max(state.hitStopTimer, 0.055);
          state.shake = Math.max(state.shake, 10);
          SFX.explosion();
          hapticHeavy();
          spawnShockwave(p.tx, p.ty, 145, '#f97316', 8);
          spawnVoxelDebris(p.tx, p.ty, ['#ef4444', '#f97316', '#fde047'], 14);
          // Splash damage clears Rival Defenders
          for (let d = state.defenders.length - 1; d >= 0; d--) {
            state.defenders[d].hp -= Math.round(p.dmg * 0.9);
            state.defenders[d].hitFlash = 0.25;
            if (state.defenders[d].hp <= 0) state.defenders.splice(d, 1);
          }
          damageEnemyBed(p.dmg, '💥 TNT!', true);
        }
      }

      // Ambush Mobs (Creeper / Skeleton)
      for (let i = state.ambushes.length - 1; i >= 0; i--) {
        const mob = state.ambushes[i];
        mob.popAnim = Math.max(0, mob.popAnim - dt * 4.5);
        mob.timer -= dt;
        if (mob.timer <= 0) {
          state.ambushes.splice(i, 1);
          ambushStrikeHero(mob);
        }
      }

      // Ender Dragon Strike swoop
      if (state.dragon) {
        const dr = state.dragon;
        dr.x += dr.vx * dt;
        dr.y = 335 + Math.sin(state.time * 9) * 26;
        dr.life -= dt;
        if (Math.random() < 0.7) {
          spawnParticles(dr.x - 42, dr.y, '#c084fc', 2, 140, 40);
        }
        if (!dr.struck && dr.x >= ENEMY_BED.x - 10) {
          dr.struck = true;
          state.hitStopTimer = 0.055;
          state.shake = 13;
          SFX.explosion();
          hapticHeavy();
          spawnShockwave(ENEMY_BED.x, ENEMY_BED.y, 210, '#c084fc', 9);
          state.defenders.length = 0;
          damageEnemyBed(Math.round(state.enemyBedMaxHp * 0.48), '🐉 DRAGON!', true);
        }
        if (dr.life <= 0 || dr.x > CANVAS_W + 160) state.dragon = null;
      }

      // Enchanted Swords slicing straight up the bridge
      for (let i = state.enchantedSwords.length - 1; i >= 0; i--) {
        const sw = state.enchantedSwords[i];
        sw.y += sw.vy * dt;
        sw.rot += dt * 18;
        for (let d = state.defenders.length - 1; d >= 0; d--) {
          const def = state.defenders[d];
          if (!sw.hitIds.has(def) && Math.hypot(def.x - sw.x, def.y - sw.y) < 76) {
            sw.hitIds.add(def);
            def.hp -= sw.dmg;
            def.hitFlash = 0.22;
            spawnParticles(def.x, def.y, '#38bdf8', 8, 200, 180);
            if (def.hp <= 0) state.defenders.splice(d, 1);
          }
        }
        if (sw.y <= ENEMY_BED.y + 24) {
          state.enchantedSwords.splice(i, 1);
          SFX.slash();
          damageEnemyBed(sw.dmg, '⚔️ SWORD!', true);
        }
      }

      // Hero Active Bridge Raid
      if (state.raidActive) {
        state.raidTimer -= dt;
        state.heroPosY = lerp(state.heroPosY, ENEMY_BED.y + 68, Math.min(1, dt * 8.5));
        state.raidHitAccum += dt;
        if (state.raidHitAccum >= 0.36) {
          state.raidHitAccum = 0;
          state.heroSwingAnim = 1.0;
          const pick = getPickaxeSpec();
          SFX.slash();
          hapticLight();
          if (state.defenders.length > 0) {
            const def = state.defenders[0];
            def.hp -= Math.round(pick.raidDmg * 1.4);
            def.hitFlash = 0.2;
            spawnParticles(def.x, def.y, '#fca5a5', 7, 190, 200);
            if (def.hp <= 0) state.defenders.splice(0, 1);
          }
          damageEnemyBed(Math.round(pick.raidDmg * 0.9), '⚔️ RAID', false);
        }
        if (state.raidTimer <= 0) {
          state.raidActive = false;
        }
      } else {
        state.heroPosY = lerp(state.heroPosY, HOME_ISLAND.y - 34, Math.min(1, dt * 9));
      }

      // Allied Golems marching across built Sky Bridge
      const bridgeTopLimit = state.bridgeTiles > 0 ? getBridgeTileY(state.bridgeTiles - 1) - 10 : BRIDGE_Y_START;
      for (let i = state.allies.length - 1; i >= 0; i--) {
        const g = state.allies[i];
        g.bobPhase += dt * 9;
        g.hitFlash = Math.max(0, g.hitFlash - dt * 4);
        g.atkCd = Math.max(0, g.atkCd - dt);

        const targetY = state.bridgeTiles >= BRIDGE_MAX ? ENEMY_BED.y + 52 : Math.max(bridgeTopLimit, ENEMY_BED.y + 52);
        if (g.y > targetY + 4) {
          g.y -= g.speed * dt;
          g.x = lerp(g.x, 360, Math.min(1, dt * 4));
        } else if (g.atkCd <= 0) {
          g.atkCd = 0.72;
          if (state.defenders.length > 0 && Math.abs(g.y - ENEMY_ISLAND.y) < 120) {
            const def = state.defenders[0];
            def.hp -= g.dmg;
            def.hitFlash = 0.2;
            g.hp -= def.isWither ? 18 : 11;
            g.hitFlash = 0.2;
            spawnParticles(def.x, def.y, '#fde047', 6, 170, 200);
            if (def.hp <= 0) state.defenders.splice(0, 1);
          } else if (state.bridgeTiles >= BRIDGE_MAX - 1) {
            damageEnemyBed(g.dmg, g.isTitan ? '🤖 TITAN' : '🤖 GOLEM', false);
            g.hp -= 12;
          } else {
            // Partial bridge: hurl cobblestone at Rival Bed!
            damageEnemyBed(Math.max(4, Math.round(g.dmg * 0.45)), '🪨 STONE', false);
            g.hp -= 9;
          }
        }
        if (g.hp <= 0) {
          spawnVoxelDebris(g.x, g.y, ['#e2e8f0', '#94a3b8', '#facc15'], 8);
          state.allies.splice(i, 1);
        }
      }

      // Enemy Defenders patrolling & Archer firing arrows
      const spec = getTierSpec(state.islandTier);
      state.defenderSpawnTimer -= dt;
      if (state.defenderSpawnTimer <= 0) {
        state.defenderSpawnTimer = 6.2;
        if (state.defenders.length < spec.maxDefenders) {
          spawnDefender(spec.hasWither && state.defenders.length === 0);
        }
      }
      for (let i = 0; i < state.defenders.length; i++) {
        const d = state.defenders[i];
        d.phase += dt * 2.8;
        d.hitFlash = Math.max(0, d.hitFlash - dt * 4);
        d.x = d.baseX + Math.sin(d.phase) * 28;
      }

      state.archerFireTimer -= dt;
      if (state.archerFireTimer <= 0) {
        const intensity = clamp(getCfg().hazardIntensity, 0.5, 2.0);
        state.archerFireTimer = clamp(spec.archerCd / Math.sqrt(intensity), 2.4, 7.5);
        if (state.defenders.length > 0 && state.arrows.length < 2) {
          const shooter = state.defenders[randInt(0, state.defenders.length - 1)];
          const dx = HOME_ISLAND.x - shooter.x;
          const dy = (HOME_ISLAND.y - 42) - shooter.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          const spd = 290 + state.islandTier * 16;
          state.arrows.push({
            x: shooter.x,
            y: shooter.y + 10,
            vx: (dx / dist) * spd,
            vy: (dy / dist) * spd,
          });
        }
      }

      // Enemy Arrows flying down sky bridge
      for (let i = state.arrows.length - 1; i >= 0; i--) {
        const a = state.arrows[i];
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        if (a.y >= HOME_ISLAND.y - 54) {
          state.arrows.splice(i, 1);
          damageHero(10 + state.islandTier * 2, '🏹 ARROW');
        }
      }
    }

    // Server flex ticker rotation
    state.tickerTimer -= dt;
    if (state.tickerTimer <= 0) {
      state.tickerIdx = (state.tickerIdx + 1) % SERVER_FLEX_FEED.length;
      pushServerTicker(SERVER_FLEX_FEED[state.tickerIdx], false);
    }

    // Autosave throttle
    if (state.dirtySave) {
      state.saveTimer -= dt;
      if (state.saveTimer <= 0) {
        state.dirtySave = false;
        saveCloudState();
      }
    }

    updateVisualEffects(dt);
    updateHudDOM();
  }

  function updateVisualEffects(dt) {
    // Flying coins & rolling displayCash
    let pendingCoinCash = 0;
    for (let i = state.flyingCoins.length - 1; i >= 0; i--) {
      const c = state.flyingCoins[i];
      if (c.delay > 0) {
        c.delay -= dt;
        pendingCoinCash += c.amount;
        continue;
      }
      c.t += dt / c.dur;
      const u = clamp(c.t, 0, 1);
      const inv = 1 - u;
      c.x = inv * inv * c.x0 + 2 * inv * u * c.cx + u * u * c.tx;
      c.y = inv * inv * c.y0 + 2 * inv * u * c.cy + u * u * c.ty;
      if (u >= 1) {
        state.displayCash = Math.min(state.cash, state.displayCash + c.amount);
        triggerCashPillPunch();
        SFX.coinArrive(state.time);
        state.flyingCoins.splice(i, 1);
      } else {
        pendingCoinCash += c.amount;
      }
    }

    const targetDisplay = Math.max(0, state.cash - pendingCoinCash);
    if (Math.abs(state.displayCash - targetDisplay) > 0.5) {
      state.displayCash = lerp(state.displayCash, targetDisplay, Math.min(1, dt * 14));
    } else {
      state.displayCash = targetDisplay;
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.voxelDebris.length - 1; i >= 0; i--) {
      const d = state.voxelDebris[i];
      d.life -= dt;
      d.vy += 680 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rot += d.vrot * dt;
      if (d.life <= 0) state.voxelDebris.splice(i, 1);
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= 0.96;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.life -= dt;
      const u = 1 - clamp(sw.life / sw.maxLife, 0, 1);
      sw.r = lerp(14, sw.maxR, 1 - Math.pow(1 - u, 3));
      if (sw.life <= 0) state.shockwaves.splice(i, 1);
    }

    for (let i = state.slashTrail.length - 1; i >= 0; i--) {
      state.slashTrail[i].life -= dt;
      if (state.slashTrail[i].life <= 0) state.slashTrail.splice(i, 1);
    }
  }

  // ===== CANVAS RENDERER (SUNLIT VOXEL SKY ARENA) =====
  function drawRoundedRect(g, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.arcTo(x + w, y, x + w, y + h, rr);
    g.arcTo(x + w, y + h, x, y + h, rr);
    g.arcTo(x, y + h, x, y, rr);
    g.arcTo(x, y, x + w, y, rr);
    g.closePath();
  }

  function drawVoxelBox(g, x, y, w, h, depth, topCol, frontCol, sideCol) {
    // Top face
    g.fillStyle = topCol;
    g.fillRect(x, y, w, h);
    // Front bevel
    g.fillStyle = frontCol;
    g.fillRect(x, y + h, w, depth);
    // Right shade rim
    g.fillStyle = sideCol;
    g.fillRect(x + w - Math.max(4, w * 0.12), y, Math.max(4, w * 0.12), h + depth);
    // Crisp highlight edge
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(x, y, w, 3);
  }

  function drawSkyBackground(g) {
    const voidFrac = 1 - clamp(state.voidTimer / Math.max(1, state.voidDuration), 0, 1);
    const fever = state.feverTimer > 0;

    const grad = g.createLinearGradient(0, 0, 0, CANVAS_H);
    if (fever) {
      grad.addColorStop(0, '#0284c7');
      grad.addColorStop(0.45, '#38bdf8');
      grad.addColorStop(0.8, '#f472b6');
      grad.addColorStop(1, '#f59e0b');
    } else {
      const r1 = Math.round(lerp(12, 46, voidFrac * 0.7));
      const g1 = Math.round(lerp(148, 28, voidFrac * 0.7));
      const b1 = Math.round(lerp(222, 112, voidFrac * 0.5));
      const r2 = Math.round(lerp(56, 88, voidFrac * 0.75));
      const g2 = Math.round(lerp(196, 36, voidFrac * 0.75));
      const b2 = Math.round(lerp(248, 128, voidFrac * 0.6));
      grad.addColorStop(0, `rgb(${r1},${g1},${b1})`);
      grad.addColorStop(0.56, `rgb(${r2},${g2},${b2})`);
      grad.addColorStop(1, voidFrac > 0.65 ? '#3b0764' : '#7dd3fc');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Sunlit volumetric god rays
    g.save();
    g.globalAlpha = fever ? 0.22 : 0.14;
    for (let i = 0; i < 4; i++) {
      g.fillStyle = fever ? (i % 2 === 0 ? '#fde047' : '#f0abfc') : '#fef9c3';
      const x0 = 490 + i * 75;
      g.beginPath();
      g.moveTo(x0, 0);
      g.lineTo(x0 + 62, 0);
      g.lineTo(x0 - 280, CANVAS_H);
      g.lineTo(x0 - 380, CANVAS_H);
      g.closePath();
      g.fill();
    }
    g.restore();

    // Drifting blocky voxel clouds
    for (let i = 0; i < state.clouds.length; i++) {
      const c = state.clouds[i];
      g.save();
      g.globalAlpha = c.alpha;
      drawVoxelBox(g, c.x, c.y, c.w, c.h * 0.62, c.h * 0.38, '#ffffff', '#e0f2fe', '#bae6fd');
      drawVoxelBox(g, c.x + c.w * 0.2, c.y - c.h * 0.36, c.w * 0.52, c.h * 0.42, 6, '#ffffff', '#f0f9ff', '#dbeafe');
      g.restore();
    }

    // Distant floating miniature sky islands
    for (let i = 0; i < state.bgIslands.length; i++) {
      const bi = state.bgIslands[i];
      const bob = Math.sin(state.time * 1.6 + bi.phase) * 6;
      const w = 88 * bi.s;
      const h = 24 * bi.s;
      g.save();
      g.globalAlpha = 0.85;
      drawVoxelBox(g, bi.x - w * 0.5, bi.y + bob, w, h * 0.42, h * 0.72, '#4ade80', '#92400e', '#78350f');
      // Tiny voxel tree
      g.fillStyle = '#78350f';
      g.fillRect(bi.x - 4 * bi.s, bi.y + bob - 22 * bi.s, 8 * bi.s, 22 * bi.s);
      drawVoxelBox(g, bi.x - 16 * bi.s, bi.y + bob - 40 * bi.s, 32 * bi.s, 18 * bi.s, 8 * bi.s, '#22c55e', '#15803d', '#166534');
      if (bi.hasWaterfall) {
        g.fillStyle = 'rgba(56, 189, 248, 0.72)';
        g.fillRect(bi.x + 12 * bi.s, bi.y + bob + 4, 8 * bi.s, 92 * bi.s);
        g.fillStyle = 'rgba(224, 242, 254, 0.8)';
        const foamY = (state.time * 48) % (86 * bi.s);
        g.fillRect(bi.x + 13 * bi.s, bi.y + bob + 6 + foamY, 6 * bi.s, 12 * bi.s);
      }
      g.restore();
    }

    // Rising Void Storm mist climbing from the bottom abyss!
    const voidHeight = 140 + voidFrac * 240;
    const voidTop = CANVAS_H - voidHeight;
    const vg = g.createLinearGradient(0, voidTop, 0, CANVAS_H);
    vg.addColorStop(0, 'rgba(88, 28, 135, 0)');
    vg.addColorStop(0.45, `rgba(126, 34, 206, ${(0.25 + voidFrac * 0.45).toFixed(2)})`);
    vg.addColorStop(1, `rgba(24, 6, 48, ${(0.68 + voidFrac * 0.28).toFixed(2)})`);
    g.fillStyle = vg;
    g.fillRect(0, voidTop, CANVAS_W, voidHeight);

    // Rising Void embers
    g.save();
    for (let i = 0; i < 14; i++) {
      const ex = (i * 57 + state.time * (18 + (i % 4) * 7)) % CANVAS_W;
      const ey = CANVAS_H - ((state.time * (42 + (i % 5) * 16) + i * 43) % (voidHeight + 40));
      g.fillStyle = i % 2 === 0 ? 'rgba(232, 121, 249, 0.65)' : 'rgba(244, 63, 94, 0.55)';
      g.fillRect(ex, ey, 6, 6);
    }
    g.restore();
  }

  function drawEnemyIslandAndBed(g) {
    const spec = getTierSpec(state.islandTier);
    const ix = ENEMY_ISLAND.x;
    const iy = ENEMY_ISLAND.y;

    // Island shadow
    g.fillStyle = 'rgba(15, 23, 42, 0.28)';
    g.beginPath();
    g.ellipse(ix, iy + 68, 152, 28, 0, 0, Math.PI * 2);
    g.fill();

    // Tapered voxel under-island rock
    drawVoxelBox(g, ix - 96, iy + 26, 192, 18, 36, spec.islandSide, spec.islandDark, '#0f172a');
    drawVoxelBox(g, ix - 148, iy - 16, 296, 38, 30, spec.islandTop, spec.islandSide, spec.islandDark);

    // Corner fortress battlements
    drawVoxelBox(g, ix - 142, iy - 42, 34, 22, 18, '#64748b', '#475569', '#334155');
    drawVoxelBox(g, ix + 108, iy - 42, 34, 22, 18, '#64748b', '#475569', '#334155');

    // Rival Sky Bed centerpiece
    const bx = ENEMY_BED.x;
    const by = ENEMY_BED.y;
    const flash = state.enemyBedFlash > 0;

    // Glowing danger aura under bed
    const aura = g.createRadialGradient(bx, by, 10, bx, by, 72);
    aura.addColorStop(0, flash ? 'rgba(255,255,255,0.8)' : 'rgba(239, 68, 68, 0.45)');
    aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
    g.fillStyle = aura;
    g.beginPath();
    g.arc(bx, by, 72, 0, Math.PI * 2);
    g.fill();

    // Wooden bed frame
    drawVoxelBox(g, bx - 46, by - 12, 92, 30, 14, '#92400e', '#78350f', '#451a03');
    // Bed blanket + white pillow (Minecraft bed icon!)
    drawVoxelBox(g, bx - 42, by - 22, 60, 26, 10, flash ? '#ffffff' : spec.bedCloth, '#991b1b', '#7f1d1d');
    drawVoxelBox(g, bx + 16, by - 24, 26, 24, 10, '#ffffff', '#e2e8f0', '#cbd5e1');
    // Trim stripe
    g.fillStyle = spec.bedTrim;
    g.fillRect(bx - 42, by - 22, 60, 5);

    // Glowing Enemy Bed HP Bar cleanly above the bed
    const barW = 264;
    const barH = 26;
    const barX = ix - barW * 0.5;
    const barY = 224;
    const hpPct = clamp(state.enemyBedHp / Math.max(1, state.enemyBedMaxHp), 0, 1);
    const trailPct = clamp(state.enemyBedTrailHp / Math.max(1, state.enemyBedMaxHp), 0, 1);

    g.fillStyle = 'rgba(10, 18, 32, 0.88)';
    drawRoundedRect(g, barX, barY, barW, barH, 10);
    g.fill();
    g.strokeStyle = flash ? '#fef08a' : 'rgba(248, 113, 113, 0.85)';
    g.lineWidth = 2.5;
    g.stroke();

    // White damage trail
    if (trailPct > 0) {
      g.fillStyle = 'rgba(255, 255, 255, 0.65)';
      drawRoundedRect(g, barX + 3, barY + 3, (barW - 6) * trailPct, barH - 6, 7);
      g.fill();
    }
    // Live red HP fill
    if (hpPct > 0) {
      const hg = g.createLinearGradient(barX, barY, barX + barW, barY);
      hg.addColorStop(0, '#ef4444');
      hg.addColorStop(1, '#f97316');
      g.fillStyle = hg;
      drawRoundedRect(g, barX + 3, barY + 3, Math.max(8, (barW - 6) * hpPct), barH - 6, 7);
      g.fill();
    }

    g.fillStyle = '#ffffff';
    g.font = '900 13px Inter, system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(`🛏️ ${spec.bedName} · ${state.enemyBedHp}/${state.enemyBedMaxHp}`, ix, barY + barH * 0.5 + 0.5);
  }

  function drawSkyBridge(g) {
    const complete = state.bridgeTiles >= BRIDGE_MAX;

    for (let i = 0; i < BRIDGE_MAX; i++) {
      const y = getBridgeTileY(i);
      const built = i < state.bridgeTiles;
      const pop = state.bridgePopTimers[i] || 0;
      const scale = 1 + Math.sin(pop * Math.PI) * 0.28;
      const w = 86 * scale;
      const h = 30 * scale;
      const x = 360 - w * 0.5;

      if (built) {
        if (complete) {
          g.save();
          g.globalAlpha = 0.34 + 0.14 * Math.sin(state.time * 7 + i);
          g.fillStyle = '#38bdf8';
          drawRoundedRect(g, x - 8, y - h * 0.5 - 6, w + 16, h + 22, 10);
          g.fill();
          g.restore();
        }
        drawVoxelBox(
          g,
          x,
          y - h * 0.5,
          w,
          h * 0.72,
          12,
          complete ? '#38bdf8' : '#f59e0b',
          complete ? '#0284c7' : '#b45309',
          complete ? '#0369a1' : '#78350f'
        );
        // Plank seams
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.fillRect(x + w * 0.33, y - h * 0.5, 2, h * 0.72);
        g.fillRect(x + w * 0.66, y - h * 0.5, 2, h * 0.72);
      } else {
        // Crisp dashed blueprint slot guiding eye toward Enemy Bed
        g.save();
        g.strokeStyle = 'rgba(255, 255, 255, 0.34)';
        g.fillStyle = 'rgba(15, 23, 42, 0.14)';
        g.lineWidth = 2;
        g.setLineDash([6, 5]);
        drawRoundedRect(g, 360 - 38, y - 12, 76, 24, 6);
        g.fill();
        g.stroke();
        g.restore();
      }
    }

    // Bridge status pill on left side of bridge
    g.save();
    g.fillStyle = complete ? 'rgba(14, 165, 233, 0.92)' : 'rgba(10, 22, 38, 0.78)';
    drawRoundedRect(g, 162, 570, 126, 28, 10);
    g.fill();
    g.strokeStyle = complete ? '#fde047' : 'rgba(255, 255, 255, 0.28)';
    g.lineWidth = 1.8;
    g.stroke();
    g.fillStyle = complete ? '#fef08a' : '#e2e8f0';
    g.font = '900 12px Inter, system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(complete ? '🌉 BRIDGE FULL!' : `🧱 BRIDGE ${state.bridgeTiles}/${BRIDGE_MAX}`, 225, 584);
    g.restore();
  }

  function drawHomeIslandAndOneBlock(g) {
    const ix = HOME_ISLAND.x;
    const iy = HOME_ISLAND.y;

    // Island ground shadow & rocky underside
    drawVoxelBox(g, ix - 110, iy + 52, 220, 20, 42, '#64748b', '#475569', '#334155');
    drawVoxelBox(g, ix - 178, iy + 8, 356, 36, 42, '#92400e', '#78350f', '#451a03');
    // Vibrant Minecraft grass top
    drawVoxelBox(g, ix - 190, iy - 34, 380, 52, 16, '#4ade80', '#22c55e', '#15803d');

    // Flickering voxel torches on island corners
    const torchXs = [ix - 158, ix + 152];
    for (let i = 0; i < torchXs.length; i++) {
      const tx = torchXs[i];
      const ty = iy - 44;
      g.fillStyle = '#78350f';
      g.fillRect(tx, ty, 8, 22);
      g.fillStyle = '#facc15';
      g.fillRect(tx - 1, ty - 7, 10, 9);
      const glow = g.createRadialGradient(tx + 4, ty - 4, 2, tx + 4, ty - 4, 26 + Math.sin(state.time * 12 + i) * 4);
      glow.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
      glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(tx + 4, ty - 4, 30, 0, Math.PI * 2);
      g.fill();
    }

    // Glowing enchanted bedrock pedestal under Lucky OneBlock
    const bx = LUCKY_BLOCK.x;
    const by = LUCKY_BLOCK.y;
    const nextRainbow = isNextBlockRainbow();
    const fever = state.feverTimer > 0;

    drawVoxelBox(g, bx - 78, by + 44, 156, 22, 14, '#334155', '#1e293b', '#0f172a');
    g.strokeStyle = fever || nextRainbow ? '#f472b6' : '#facc15';
    g.lineWidth = 3;
    drawRoundedRect(g, bx - 78, by + 44, 156, 22, 4);
    g.stroke();

    // Pedestal radial glow
    const halo = g.createRadialGradient(bx, by, 16, bx, by, nextRainbow || fever ? 128 : 96);
    if (nextRainbow || fever) {
      halo.addColorStop(0, 'rgba(244, 114, 182, 0.72)');
      halo.addColorStop(0.55, 'rgba(250, 204, 21, 0.34)');
      halo.addColorStop(1, 'rgba(168, 85, 247, 0)');
    } else {
      halo.addColorStop(0, 'rgba(250, 204, 21, 0.52)');
      halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
    }
    g.fillStyle = halo;
    g.beginPath();
    g.arc(bx, by, nextRainbow || fever ? 128 : 96, 0, Math.PI * 2);
    g.fill();

    // Giant ? Lucky OneBlock with squash-and-stretch bounce
    const bounce = Math.sin(state.blockBounce * Math.PI);
    const sx = 1 + bounce * 0.14;
    const sy = 1 - bounce * 0.12;
    const hoverY = Math.sin(state.time * 4.2) * 3.5;

    g.save();
    g.translate(bx, by + hoverY);
    g.scale(sx, sy);

    const sz = LUCKY_BLOCK.size;
    const luckySprite = getLoadedSprite('lucky_block');
    if (luckySprite) {
      g.drawImage(luckySprite, -sz * 0.56, -sz * 0.56, sz * 1.12, sz * 1.12);
      if (nextRainbow || fever) {
        g.save();
        g.globalCompositeOperation = 'source-atop';
        const rg = g.createLinearGradient(-sz * 0.5, -sz * 0.5, sz * 0.5, sz * 0.5);
        rg.addColorStop(0, 'rgba(244, 63, 94, 0.42)');
        rg.addColorStop(0.35, 'rgba(250, 204, 21, 0.38)');
        rg.addColorStop(0.7, 'rgba(56, 189, 248, 0.42)');
        rg.addColorStop(1, 'rgba(168, 85, 247, 0.45)');
        g.fillStyle = rg;
        g.fillRect(-sz * 0.6, -sz * 0.6, sz * 1.2, sz * 1.2);
        g.restore();
      }
    } else {
      // Crisp isometric golden voxel ? block fallback
      drawVoxelBox(
        g,
        -sz * 0.46,
        -sz * 0.46,
        sz * 0.92,
        sz * 0.78,
        sz * 0.20,
        nextRainbow ? '#f472b6' : '#facc15',
        nextRainbow ? '#a855f7' : '#d97706',
        nextRainbow ? '#7e22ce' : '#92400e'
      );
      g.strokeStyle = '#fef08a';
      g.lineWidth = 4;
      g.strokeRect(-sz * 0.46, -sz * 0.46, sz * 0.92, sz * 0.78);
      g.fillStyle = '#ffffff';
      g.font = '900 74px Inter, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('?', 0, -4);
    }

    // White impact flash
    if (state.blockFlash > 0) {
      g.fillStyle = `rgba(255, 255, 255, ${(state.blockFlash * 2.2).toFixed(2)})`;
      drawRoundedRect(g, -sz * 0.46, -sz * 0.46, sz * 0.92, sz * 0.92, 16);
      g.fill();
    }

    // Progressive crisp Minecraft crack overlays (stage 1 -> 2)
    if (state.blockCrackStage >= 1) {
      g.strokeStyle = 'rgba(15, 23, 42, 0.88)';
      g.lineWidth = 4.5;
      g.lineCap = 'square';
      g.beginPath();
      g.moveTo(-18, -32);
      g.lineTo(-4, -10);
      g.lineTo(14, -18);
      g.moveTo(-4, -10);
      g.lineTo(-14, 14);
      g.stroke();
    }
    if (state.blockCrackStage >= 2) {
      g.strokeStyle = 'rgba(15, 23, 42, 0.94)';
      g.lineWidth = 5.5;
      g.beginPath();
      g.moveTo(26, -34);
      g.lineTo(6, 4);
      g.lineTo(28, 26);
      g.moveTo(6, 4);
      g.lineTo(-30, 24);
      g.moveTo(-26, -8);
      g.lineTo(0, 32);
      g.stroke();
    }
    g.restore();

    // 10th-Block Rainbow counter pill cleanly tucked below the pedestal
    const toRainbow = 10 - (state.blocksBroken % 10);
    g.save();
    const pillW = nextRainbow ? 214 : 186;
    const pillX = bx - pillW * 0.5;
    const pillY = by + 76;
    g.fillStyle = nextRainbow ? 'rgba(168, 85, 247, 0.94)' : 'rgba(10, 22, 38, 0.86)';
    drawRoundedRect(g, pillX, pillY, pillW, 28, 11);
    g.fill();
    g.strokeStyle = nextRainbow ? '#fde047' : 'rgba(250, 204, 21, 0.65)';
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = nextRainbow ? '#fef08a' : '#f8fafc';
    g.font = '900 12.5px Inter, system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(
      nextRainbow ? '🌈 RAINBOW MYTHIC BLOCK!!' : `⛏️ TAP BLOCK · 🌈 IN ${toRainbow}`,
      bx,
      pillY + 14.5
    );
    g.restore();

    // Hero HP Bar cleanly below your island (y: 1004..1030, well above bottom dock at y >= 1060)
    const hpW = 248;
    const hpH = 22;
    const hpX = ix - hpW * 0.5;
    const hpY = 1004;
    const hpPct = clamp(state.heroHp / Math.max(1, state.heroMaxHp), 0, 1);

    g.fillStyle = 'rgba(10, 20, 36, 0.88)';
    drawRoundedRect(g, hpX, hpY, hpW, hpH, 9);
    g.fill();
    g.strokeStyle = state.heroHurtFlash > 0 ? '#f43f5e' : 'rgba(52, 211, 153, 0.72)';
    g.lineWidth = 2;
    g.stroke();
    if (hpPct > 0) {
      g.fillStyle = hpPct < 0.3 ? '#ef4444' : '#22c55e';
      drawRoundedRect(g, hpX + 3, hpY + 3, Math.max(8, (hpW - 6) * hpPct), hpH - 6, 6);
      g.fill();
    }
    g.fillStyle = '#ffffff';
    g.font = '900 12px Inter, system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(`❤️ HERO HP ${state.heroHp}/${state.heroMaxHp} · ${getPickaxeSpec().name.toUpperCase()}`, ix, hpY + hpH * 0.5 + 0.5);
  }

  function drawVoxelHeroAndPickaxe(g) {
    const hx = state.raidActive ? 360 + Math.sin(state.time * 14) * 14 : 254;
    const hy = state.raidActive ? state.heroPosY : HOME_ISLAND.y - 34;
    const armor = getArmorSpec();
    const pick = getPickaxeSpec();
    const hurt = state.heroHurtFlash > 0;
    const fever = state.feverTimer > 0;

    g.save();
    g.translate(hx, hy);

    // Invulnerable golden Fever Aura
    if (fever) {
      const aura = g.createRadialGradient(0, -18, 8, 0, -18, 56);
      aura.addColorStop(0, 'rgba(254, 240, 138, 0.7)');
      aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
      g.fillStyle = aura;
      g.beginPath();
      g.arc(0, -18, 56, 0, Math.PI * 2);
      g.fill();
    }

    const bob = Math.sin(state.time * (state.raidActive ? 16 : 5)) * 2.5;
    // Legs
    g.fillStyle = '#1e3a8a';
    g.fillRect(-13, -8, 11, 20);
    g.fillRect(2, -8, 11, 20);
    // Armored Torso
    drawVoxelBox(g, -17, -38 + bob, 34, 28, 6, hurt ? '#ef4444' : armor.color, '#1d4ed8', '#1e3a8a');
    // Voxel Head
    drawVoxelBox(g, -15, -66 + bob, 30, 24, 6, '#fcd34d', '#f59e0b', '#d97706');
    // Helmet band if Armor Lv >= 2
    if (state.upgrades.armor >= 2) {
      g.fillStyle = armor.color;
      g.fillRect(-16, -68 + bob, 32, 9);
    }
    // Eyes
    g.fillStyle = '#0f172a';
    g.fillRect(-9, -56 + bob, 5, 5);
    g.fillRect(5, -56 + bob, 5, 5);

    // Stun stars
    if (state.heroStunTimer > 0) {
      g.fillStyle = '#fde047';
      g.font = '900 18px Inter, system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText('💫', Math.sin(state.time * 12) * 16, -80);
    }

    // Animated CDN hero_pickaxe sprite swinging cleanly into the Lucky OneBlock!
    const swing = Math.sin(state.heroSwingAnim * Math.PI);
    const pivotX = state.raidActive ? 18 : 26;
    const pivotY = -28 + bob;
    const baseAngle = state.raidActive ? -0.8 : -0.55;
    const chopAngle = baseAngle + swing * 1.48;

    g.save();
    g.translate(pivotX, pivotY);
    g.rotate(chopAngle);

    // Glowing chop arc trail
    if (swing > 0.22) {
      g.strokeStyle = fever ? '#fde047' : pick.color;
      g.lineWidth = 7 * swing;
      g.globalAlpha = 0.72 * swing;
      g.beginPath();
      g.arc(0, 0, 68, -1.1, 0.35);
      g.stroke();
      g.globalAlpha = 1;
    }

    const pickSprite = getLoadedSprite('hero_pickaxe');
    if (pickSprite) {
      g.shadowColor = fever ? '#fde047' : pick.color;
      g.shadowBlur = 14;
      g.drawImage(pickSprite, -8, -76, 86, 86);
      g.shadowBlur = 0;
    } else {
      // Crisp pixel-voxel pickaxe fallback
      g.fillStyle = '#78350f';
      g.fillRect(0, -48, 8, 56);
      g.fillStyle = pick.color;
      g.fillRect(-20, -56, 48, 12);
      g.fillRect(-26, -46, 12, 12);
      g.fillRect(22, -46, 12, 12);
    }
    g.restore();
    g.restore();
  }

  function drawCombatEntities(g) {
    // Rival Red Defenders & Armored Wither Knights
    for (let i = 0; i < state.defenders.length; i++) {
      const d = state.defenders[i];
      g.save();
      g.translate(d.x, d.y);
      const bob = Math.sin(d.phase * 2) * 2.5;
      const bodyCol = d.hitFlash > 0 ? '#ffffff' : (d.isWither ? '#1e1b4b' : '#dc2626');
      const headCol = d.hitFlash > 0 ? '#ffffff' : (d.isWither ? '#334155' : '#ef4444');
      drawVoxelBox(g, -13, -30 + bob, 26, 22, 6, bodyCol, '#7f1d1d', '#450a0a');
      drawVoxelBox(g, -11, -52 + bob, 22, 18, 5, headCol, '#991b1b', '#450a0a');
      g.fillStyle = d.isWither ? '#38bdf8' : '#fef08a';
      g.fillRect(-6, -45 + bob, 4, 4);
      g.fillRect(3, -45 + bob, 4, 4);
      // Mini HP bar
      const pct = clamp(d.hp / Math.max(1, d.maxHp), 0, 1);
      g.fillStyle = 'rgba(0,0,0,0.65)';
      g.fillRect(-16, -62, 32, 5);
      g.fillStyle = d.isWither ? '#c084fc' : '#f43f5e';
      g.fillRect(-16, -62, 32 * pct, 5);
      g.restore();
    }

    // Allied Iron / Titan Golems marching up the Sky Bridge
    for (let i = 0; i < state.allies.length; i++) {
      const a = state.allies[i];
      g.save();
      g.translate(a.x, a.y);
      const bob = Math.sin(a.bobPhase) * 3;
      const topC = a.hitFlash > 0 ? '#ffffff' : (a.isTitan ? '#fde047' : '#e2e8f0');
      const sideC = a.isTitan ? '#d97706' : '#94a3b8';
      drawVoxelBox(g, -18, -36 + bob, 36, 26, 8, topC, sideC, '#475569');
      drawVoxelBox(g, -12, -56 + bob, 24, 18, 6, topC, sideC, '#64748b');
      g.fillStyle = a.isTitan ? '#ec4899' : '#22d3ee';
      g.fillRect(-7, -49 + bob, 5, 4);
      g.fillRect(3, -49 + bob, 5, 4);
      g.restore();
    }

    // Spinning Enchanted Swords
    for (let i = 0; i < state.enchantedSwords.length; i++) {
      const sw = state.enchantedSwords[i];
      g.save();
      g.translate(sw.x, sw.y);
      g.rotate(sw.rot);
      g.fillStyle = '#22d3ee';
      g.fillRect(-6, -34, 12, 46);
      g.fillStyle = '#facc15';
      g.fillRect(-16, 10, 32, 7);
      g.fillStyle = '#78350f';
      g.fillRect(-4, 17, 8, 12);
      g.restore();
    }

    // Incoming Enemy Arrows
    for (let i = 0; i < state.arrows.length; i++) {
      const a = state.arrows[i];
      const ang = Math.atan2(a.vy, a.vx);
      g.save();
      g.translate(a.x, a.y);
      g.rotate(ang);
      g.fillStyle = 'rgba(244, 63, 94, 0.35)';
      g.beginPath();
      g.arc(0, 0, 22, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fef08a';
      g.fillRect(-18, -2.5, 32, 5);
      g.fillStyle = '#ef4444';
      g.beginPath();
      g.moveTo(20, 0);
      g.lineTo(10, -7);
      g.lineTo(10, 7);
      g.closePath();
      g.fill();
      g.restore();
    }

    // Live Sizzling TNTs (TAP TO PUNT!)
    for (let i = 0; i < state.tnts.length; i++) {
      const t = state.tnts[i];
      const u = clamp(t.fuse / t.fuseMax, 0, 1);
      const pulse = 0.5 + 0.5 * Math.sin(state.time * (18 + (1 - u) * 26));
      const sc = 1 + Math.sin(t.popAnim * Math.PI) * 0.25 + pulse * 0.08;

      g.save();
      g.translate(t.x, t.y);
      // Urgent countdown danger ring
      g.strokeStyle = 'rgba(248, 113, 113, 0.92)';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(0, 0, 52, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * u);
      g.stroke();

      g.scale(sc, sc);
      drawVoxelBox(g, -26, -26, 52, 42, 12, pulse > 0.65 ? '#ffffff' : '#ef4444', '#b91c1c', '#7f1d1d');
      g.fillStyle = '#ffffff';
      g.fillRect(-26, -12, 52, 16);
      g.fillStyle = '#0f172a';
      g.font = '900 13px Inter, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('TNT', 0, -4);
      g.restore();

      // Bold TAP TO PUNT callout
      g.save();
      g.fillStyle = 'rgba(220, 38, 38, 0.95)';
      drawRoundedRect(g, t.x - 62, t.y - 78, 124, 24, 9);
      g.fill();
      g.strokeStyle = '#fde047';
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = '#fef08a';
      g.font = '900 12px Inter, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(`🧨 TAP PUNT! ${t.fuse.toFixed(1)}s`, t.x, t.y - 65.5);
      g.restore();
    }

    // Punted TNTs soaring toward Enemy Bed
    for (let i = 0; i < state.puntedTnts.length; i++) {
      const p = state.puntedTnts[i];
      if (p.t < 0) continue;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(state.time * 16);
      drawVoxelBox(g, -18, -18, 36, 30, 8, '#f97316', '#dc2626', '#7f1d1d');
      g.fillStyle = '#ffffff';
      g.fillRect(-18, -7, 36, 10);
      g.restore();
    }

    // Skeleton / Creeper Ambushes (TAP TO SLASH!)
    for (let i = 0; i < state.ambushes.length; i++) {
      const m = state.ambushes[i];
      const u = clamp(m.timer / m.maxTimer, 0, 1);
      const sc = 1 + Math.sin(m.popAnim * Math.PI) * 0.24;

      g.save();
      g.translate(m.x, m.y);
      // Red countdown attack ring
      g.strokeStyle = m.kind === 'creeper' ? '#4ade80' : '#f87171';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(0, 0, 50, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * u);
      g.stroke();

      g.scale(sc, sc);
      if (m.kind === 'creeper') {
        drawVoxelBox(g, -22, -26, 44, 42, 10, '#22c55e', '#15803d', '#14532d');
        g.fillStyle = '#052e16';
        g.fillRect(-13, -15, 9, 9);
        g.fillRect(4, -15, 9, 9);
        g.fillRect(-5, -6, 10, 12);
        g.fillRect(-11, 0, 6, 10);
        g.fillRect(5, 0, 6, 10);
      } else {
        drawVoxelBox(g, -20, -26, 40, 38, 10, '#f8fafc', '#cbd5e1', '#64748b');
        g.fillStyle = '#0f172a';
        g.fillRect(-12, -14, 8, 7);
        g.fillRect(4, -14, 8, 7);
        g.fillRect(-8, -2, 16, 6);
      }
      g.restore();

      g.save();
      g.fillStyle = 'rgba(15, 23, 42, 0.92)';
      drawRoundedRect(g, m.x - 62, m.y - 76, 124, 24, 9);
      g.fill();
      g.strokeStyle = '#38bdf8';
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = '#7dd3fc';
      g.font = '900 12px Inter, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(`⚔️ SLASH! ${m.timer.toFixed(1)}s`, m.x, m.y - 63.5);
      g.restore();
    }

    // Swooping Voxel Ender Dragon
    if (state.dragon) {
      const dr = state.dragon;
      const wing = Math.sin(state.time * 18) * 26;
      g.save();
      g.translate(dr.x, dr.y);
      // Wings
      g.fillStyle = '#3b0764';
      g.beginPath();
      g.moveTo(-20, -10);
      g.lineTo(-76, -64 + wing);
      g.lineTo(14, -14);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(-20, 10);
      g.lineTo(-76, 56 - wing);
      g.lineTo(14, 14);
      g.closePath();
      g.fill();
      // Body & Head
      drawVoxelBox(g, -52, -16, 76, 26, 8, '#1e1b4b', '#0f172a', '#020617');
      drawVoxelBox(g, 20, -22, 34, 24, 8, '#312e81', '#1e1b4b', '#0f172a');
      g.fillStyle = '#e879f9';
      g.fillRect(38, -14, 9, 6);
      g.restore();
    }
  }

  function drawEffectsLayer(g) {
    // Shockwave rings
    for (let i = 0; i < state.shockwaves.length; i++) {
      const sw = state.shockwaves[i];
      const alpha = clamp(sw.life / sw.maxLife, 0, 1);
      g.save();
      g.globalAlpha = alpha;
      g.strokeStyle = sw.color;
      g.lineWidth = sw.width * alpha;
      g.beginPath();
      g.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }

    // Tumbling voxel cube shatter debris
    for (let i = 0; i < state.voxelDebris.length; i++) {
      const d = state.voxelDebris[i];
      const alpha = clamp(d.life / d.maxLife, 0, 1);
      g.save();
      g.globalAlpha = alpha;
      g.translate(d.x, d.y);
      g.rotate(d.rot);
      g.fillStyle = d.color;
      g.fillRect(-d.size * 0.5, -d.size * 0.5, d.size, d.size);
      g.fillStyle = 'rgba(255,255,255,0.32)';
      g.fillRect(-d.size * 0.5, -d.size * 0.5, d.size, 3);
      g.restore();
    }

    // Spark particles
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      g.save();
      g.globalAlpha = alpha;
      g.fillStyle = p.color;
      g.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      g.restore();
    }

    // Swipe slash ribbon
    if (state.slashTrail.length >= 2) {
      g.save();
      g.lineCap = 'round';
      for (let i = 1; i < state.slashTrail.length; i++) {
        const a = state.slashTrail[i - 1];
        const b = state.slashTrail[i];
        const alpha = clamp(b.life / 0.16, 0, 1);
        g.strokeStyle = `rgba(125, 211, 252, ${alpha.toFixed(2)})`;
        g.lineWidth = 10 * alpha;
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.stroke();
      }
      g.restore();
    }

    // Flying curved-arc coins & diamonds targeting $CASH pill
    for (let i = 0; i < state.flyingCoins.length; i++) {
      const c = state.flyingCoins[i];
      if (c.delay > 0) continue;
      g.save();
      g.translate(c.x, c.y);
      if (c.isDiamond) {
        g.rotate(Math.PI * 0.25);
        g.fillStyle = '#38bdf8';
        g.fillRect(-c.size * 0.7, -c.size * 0.7, c.size * 1.4, c.size * 1.4);
        g.strokeStyle = '#e0f2fe';
        g.lineWidth = 2;
        g.strokeRect(-c.size * 0.7, -c.size * 0.7, c.size * 1.4, c.size * 1.4);
      } else {
        g.fillStyle = '#facc15';
        g.beginPath();
        g.arc(0, 0, c.size, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#fef08a';
        g.lineWidth = 2.2;
        g.stroke();
      }
      g.restore();
    }

    // Bold floating impact stamps
    for (let i = 0; i < state.floatingTexts.length; i++) {
      const ft = state.floatingTexts[i];
      const alpha = clamp(ft.life / ft.maxLife, 0, 1);
      g.save();
      g.globalAlpha = Math.min(1, alpha * 1.35);
      g.font = `900 ${Math.round(23 * ft.scale)}px Inter, system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 6;
      g.strokeStyle = 'rgba(9, 14, 28, 0.9)';
      g.strokeText(ft.text, ft.x, ft.y);
      g.fillStyle = ft.color;
      g.fillText(ft.text, ft.x, ft.y);
      g.restore();
    }

    if (state.screenFlash > 0) {
      g.save();
      g.globalAlpha = state.screenFlash * 0.55;
      g.fillStyle = state.screenFlashColor;
      g.fillRect(0, 0, CANVAS_W, CANVAS_H);
      g.restore();
    }
  }

  function render() {
    if (!ctx) return;
    const g = ctx;
    g.save();
    g.scale(dpr, dpr);

    // Camera zoom punch & screen shake
    const sx = state.shake > 0 ? randRange(-state.shake, state.shake) : 0;
    const sy = state.shake > 0 ? randRange(-state.shake, state.shake) : 0;
    if (state.camZoom !== 1.0 || state.shake > 0) {
      g.translate(state.camFocusX + sx, state.camFocusY + sy);
      g.scale(state.camZoom, state.camZoom);
      g.translate(-state.camFocusX, -state.camFocusY);
    }

    drawSkyBackground(g);
    drawEnemyIslandAndBed(g);
    drawSkyBridge(g);
    drawHomeIslandAndOneBlock(g);
    drawVoxelHeroAndPickaxe(g);
    drawCombatEntities(g);
    drawEffectsLayer(g);

    g.restore();
  }

  // ===== HUD DOM SYNC =====
  function renderUpgradesDOM() {
    if (!ui || !ui.upgradeRow) return;
    const defs = [
      {
        key: 'pickaxe',
        icon: '⛏️',
        title: 'PICKAXE',
        lv: state.upgrades.pickaxe,
        tier: PICKAXE_TIERS[clamp(state.upgrades.pickaxe, 1, 6) - 1].name,
        desc: `Break ${PICKAXE_TIERS[clamp(state.upgrades.pickaxe, 1, 6) - 1].breakSec.toFixed(2)}s · ${PICKAXE_TIERS[clamp(state.upgrades.pickaxe, 1, 6) - 1].coinMult}×`,
      },
      {
        key: 'armor',
        icon: '🛡️',
        title: 'ARMOR/HP',
        lv: state.upgrades.armor,
        tier: ARMOR_TIERS[clamp(state.upgrades.armor, 1, 6) - 1].name,
        desc: `${ARMOR_TIERS[clamp(state.upgrades.armor, 1, 6) - 1].maxHp} HP · -${Math.round(ARMOR_TIERS[clamp(state.upgrades.armor, 1, 6) - 1].dmgRed * 100)}% dmg`,
      },
      {
        key: 'luck',
        icon: '🍀',
        title: 'LUCK CHARM',
        lv: state.upgrades.luck,
        tier: LUCK_TIERS[clamp(state.upgrades.luck, 1, 6) - 1].name,
        desc: `${LUCK_TIERS[clamp(state.upgrades.luck, 1, 6) - 1].cashMult}× coins & Mythic+`,
      },
    ];

    ui.upgradeRow.innerHTML = '';
    for (let i = 0; i < defs.length; i++) {
      const d = defs[i];
      const cost = getUpgradeNextCost(d.key);
      const maxed = cost === null;
      const canBuy = !maxed && state.cash >= cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'upg-card' + (maxed ? ' maxed' : (canBuy ? ' can-buy' : ''));
      btn.disabled = !canBuy;
      btn.innerHTML =
        `<div class="upg-top"><span class="upg-title">${d.icon} ${d.title}</span><span class="upg-lv">LV${d.lv}/6</span></div>` +
        `<div class="upg-tier">${d.tier.toUpperCase()}</div>` +
        `<div class="upg-desc">${d.desc}</div>` +
        `<div class="upg-cost">${maxed ? 'MAXED' : formatMoney(cost)}</div>`;

      if (canBuy) {
        btn.addEventListener('click', () => {
          SFX.unlock();
          buyUpgrade(d.key);
        });
      }
      ui.upgradeRow.appendChild(btn);
    }
  }

  function updateMuteBtn() {
    if (ui && ui.muteBtn) ui.muteBtn.textContent = state.soundOn ? '🔊' : '🔇';
  }

  function updateHudDOM() {
    if (!ui) return;

    const cashStr = formatMoney(state.displayCash);
    if (cashStr !== state.lastCashStr) {
      state.lastCashStr = cashStr;
      ui.cashVal.textContent = cashStr;
    }
    if (state.lastAuthCash !== Math.floor(state.cash)) {
      state.lastAuthCash = Math.floor(state.cash);
      state.upgDirty = true;
    }

    const tierStr = `LV ${state.islandTier}`;
    if (tierStr !== state.lastTierStr) {
      state.lastTierStr = tierStr;
      ui.islandVal.textContent = tierStr;
    }

    const bestStr = formatMoney(state.bestScore);
    if (bestStr !== state.lastBestStr) {
      state.lastBestStr = bestStr;
      ui.bestVal.textContent = bestStr;
    }

    // Void Storm / Rainbow Fever top status bar
    const spec = getTierSpec(state.islandTier);
    const fever = state.feverTimer > 0;
    const voidSecs = Math.max(0, Math.ceil(state.voidTimer));
    const urgent = !fever && voidSecs <= 12;

    ui.voidBar.className = 'void-bar' + (fever ? ' fever-mode' : (urgent ? ' danger' : ''));
    ui.voidIco.textContent = fever ? '⚡' : '🌋';
    ui.voidTitle.textContent = fever ? 'RAINBOW FEVER OVERDRIVE!' : 'RISING VOID STORM';
    ui.voidSub.textContent = fever
      ? '1-TAP SHATTER · 2× DIAMONDS · GOLDEN SHIELD!'
      : `TIER ${spec.tier} · ${spec.bedName} · ${spec.cashMult}× PAYOUT`;
    ui.voidTimer.textContent = fever ? `⚡ ${state.feverTimer.toFixed(1)}s` : `VOID ${voidSecs}s`;
    ui.voidTimer.classList.toggle('urgent', urgent);

    const barPct = fever
      ? clamp((state.feverTimer / state.feverDuration) * 100, 0, 100)
      : clamp((1 - state.voidTimer / Math.max(1, state.voidDuration)) * 100, 2, 100);
    ui.voidFill.style.width = `${barPct.toFixed(1)}%`;

    const streakDisp = getStreakDisplay();
    if (ui.streakPill) {
      ui.streakPill.classList.toggle('hidden', streakDisp < 2);
      if (streakDisp >= 2) ui.streakPill.textContent = `🔥 x${streakDisp}`;
    }

    // Micro-Quest bar
    const q = getActiveQuest();
    const curProg = Math.min(q.target, state.questProgress);
    ui.questBar.classList.toggle('complete', state.questFlashTimer > 0);
    ui.questText.textContent = q.text;
    ui.questTimer.textContent = `${Math.max(1, Math.ceil(state.questTimeLeft))}s`;
    ui.questProg.textContent = `${curProg}/${q.target}`;
    ui.questReward.textContent = q.rewardLabel;
    ui.questFill.style.width = `${clamp((curProg / Math.max(1, q.target)) * 100, 0, 100).toFixed(1)}%`;

    // Live [SERVER] Flex Ticker
    if (state.tickerDirty && ui.serverTicker && ui.tickerText) {
      state.tickerDirty = false;
      ui.serverTicker.classList.toggle('you-flex', state.tickerIsYou);
      ui.tickerText.textContent = state.tickerText;
      ui.tickerText.classList.remove('flash-in');
      void ui.tickerText.offsetWidth;
      ui.tickerText.classList.add('flash-in');
    }

    // Power Action Buttons (RAID BED + RAINBOW FEVER)
    const raidReady = canStartRaid();
    const raidPct = state.bridgeTiles >= BRIDGE_MAX ? 100 : Math.floor(clamp(state.raidCharge, 0, 100));
    ui.raidBtn.className = 'power-btn raid-btn' + (state.raidActive ? ' active' : (raidReady ? ' ready' : ''));
    ui.raidFill.style.width = `${state.raidActive ? Math.round((state.raidTimer / 4.2) * 100) : raidPct}%`;
    ui.raidText.textContent = state.raidActive
      ? `⚔️ RAIDING! ${state.raidTimer.toFixed(1)}s`
      : (raidReady ? '⚔️ RAID BED NOW!!' : `⚔️ RAID BED · ${raidPct}%`);

    const feverReady = state.feverCharge >= 100 && !fever;
    const feverPct = fever ? Math.round((state.feverTimer / state.feverDuration) * 100) : Math.floor(clamp(state.feverCharge, 0, 100));
    ui.feverBtn.className = 'power-btn fever-btn' + (fever ? ' active' : (feverReady ? ' ready' : ''));
    ui.feverFill.style.width = `${feverPct}%`;
    ui.feverText.textContent = fever
      ? `⚡ FEVER ${state.feverTimer.toFixed(1)}s`
      : (feverReady ? '⚡ RAINBOW FEVER!!' : `⚡ FEVER · ${feverPct}%`);

    if (state.upgDirty) {
      state.upgDirty = false;
      renderUpgradesDOM();
    }
  }

  // ===== INPUT HANDLING (1-THUMB TAP, HOLD, SWIPE, SPACEBAR) =====
  function canvasPoint(ev) {
    const rect = ui.canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W,
      y: ((ev.clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H,
    };
  }

  function tryInteractAt(x, y, isSwipe = false) {
    if (state.phase !== 'playing' || state.roulette.active) return false;

    // 1. Live TNT Punt (highest priority!)
    for (let i = state.tnts.length - 1; i >= 0; i--) {
      if (Math.hypot(x - state.tnts[i].x, y - state.tnts[i].y) <= 92) {
        return puntTnt(i);
      }
    }

    // 2. Ambush Mob Slash
    for (let i = state.ambushes.length - 1; i >= 0; i--) {
      if (Math.hypot(x - state.ambushes[i].x, y - state.ambushes[i].y) <= 92) {
        return slashAmbush(i);
      }
    }

    // 3. Incoming Arrow Deflect
    for (let i = state.arrows.length - 1; i >= 0; i--) {
      if (Math.hypot(x - state.arrows[i].x, y - state.arrows[i].y) <= 64) {
        return deflectArrow(i);
      }
    }

    if (isSwipe) return false;

    // 4. Tap directly on Rival Bed (start Raid if ready or Crit Smash during Raid!)
    if (y >= 200 && y <= 430 && Math.abs(x - ENEMY_BED.x) <= 180) {
      if (state.raidActive) return hitEnemyBedCrit();
      if (canStartRaid()) return triggerRaid();
    }

    // 5. Tap/Hold on or near Lucky OneBlock (generous bottom/mid sky playfield!)
    if (y >= 420 && y <= 1070) {
      state.holdingMine = true;
      return swingPickaxe();
    }
    return false;
  }

  function bindInputEvents() {
    ui.canvas.addEventListener('pointerdown', ev => {
      SFX.unlock();
      const pt = canvasPoint(ev);
      state.pointerDown = true;
      state.pointerId = ev.pointerId;
      state.pointerX = pt.x;
      state.pointerY = pt.y;
      state.slashTrail.push({ x: pt.x, y: pt.y, life: 0.16 });
      try { ui.canvas.setPointerCapture(ev.pointerId); } catch (_) {}
      tryInteractAt(pt.x, pt.y, false);
    });

    ui.canvas.addEventListener('pointermove', ev => {
      if (!state.pointerDown || ev.pointerId !== state.pointerId) return;
      const pt = canvasPoint(ev);
      state.pointerX = pt.x;
      state.pointerY = pt.y;
      state.slashTrail.push({ x: pt.x, y: pt.y, life: 0.16 });
      if (state.slashTrail.length > 18) state.slashTrail.shift();
      tryInteractAt(pt.x, pt.y, true);
    });

    const endPtr = ev => {
      if (state.pointerId !== null && ev.pointerId !== state.pointerId) return;
      state.pointerDown = false;
      state.pointerId = null;
      state.holdingMine = false;
    };
    ui.canvas.addEventListener('pointerup', endPtr);
    ui.canvas.addEventListener('pointercancel', endPtr);

    window.addEventListener('keydown', ev => {
      if (ev.code === 'Space') {
        ev.preventDefault();
        SFX.unlock();
        if (!state.spaceHeld) {
          state.spaceHeld = true;
          swingPickaxe();
        }
      } else if (ev.code === 'KeyR') {
        SFX.unlock();
        triggerRaid();
      } else if (ev.code === 'KeyF') {
        SFX.unlock();
        activateRainbowFever(false);
      }
    });

    window.addEventListener('keyup', ev => {
      if (ev.code === 'Space') state.spaceHeld = false;
    });

    ui.raidBtn.addEventListener('click', () => {
      SFX.unlock();
      triggerRaid();
    });

    ui.feverBtn.addEventListener('click', () => {
      SFX.unlock();
      activateRainbowFever(false);
    });

    ui.muteBtn.addEventListener('click', () => {
      SFX.unlock();
      state.soundOn = !state.soundOn;
      updateMuteBtn();
      syncBgmPlayback();
      markSaveDirty(true);
    });

    ui.lbBtn.addEventListener('click', () => {
      SFX.unlock();
      openLeaderboardModal();
    });

    ui.closeLbBtn.addEventListener('click', () => ui.lbOverlay.classList.add('hidden'));
    ui.closeLbDoneBtn.addEventListener('click', () => ui.lbOverlay.classList.add('hidden'));
    ui.retryBoostBtn.addEventListener('click', () => {
      SFX.unlock();
      retryWithBoost();
    });

    document.addEventListener('visibilitychange', () => {
      syncBgmPlayback();
    });
  }

  // ===== CLOUD SAVE & GLOBAL LEADERBOARD =====
  function markSaveDirty(immediate = false) {
    state.dirtySave = true;
    state.saveTimer = immediate ? 0.35 : Math.min(state.saveTimer || 2.5, 2.5);
  }

  function saveCloudState() {
    try {
      lib.saveUserGameState?.({
        cash: Math.floor(state.cash),
        bestScore: Math.floor(state.bestScore),
        highestTier: state.highestTier,
        islandTier: state.islandTier,
        totalBlocksBroken: state.totalBlocksBroken,
        upgrades: {
          pickaxe: state.upgrades.pickaxe,
          armor: state.upgrades.armor,
          luck: state.upgrades.luck,
        },
        questIndex: state.questIndex,
        soundOn: state.soundOn,
        savedAt: Date.now(),
      });
    } catch (_) {}
  }

  async function loadCloudState() {
    try {
      const res = await lib.getUserGameState?.();
      const d = res?.state && typeof res.state === 'object' ? res.state : (res && typeof res === 'object' ? res : null);
      if (!d) return;

      if (typeof d.cash === 'number' && isFinite(d.cash)) {
        state.cash = Math.max(0, Math.floor(d.cash));
        state.displayCash = state.cash;
      }
      if (typeof d.bestScore === 'number' && isFinite(d.bestScore)) {
        state.bestScore = Math.max(0, Math.floor(d.bestScore));
      }
      if (typeof d.highestTier === 'number' && isFinite(d.highestTier)) {
        state.highestTier = Math.max(1, Math.floor(d.highestTier));
      }
      if (typeof d.totalBlocksBroken === 'number' && isFinite(d.totalBlocksBroken)) {
        state.totalBlocksBroken = Math.max(0, Math.floor(d.totalBlocksBroken));
      }
      if (typeof d.questIndex === 'number' && isFinite(d.questIndex)) {
        state.questIndex = Math.max(0, Math.floor(d.questIndex));
      }
      if (typeof d.soundOn === 'boolean') state.soundOn = d.soundOn;

      if (d.upgrades && typeof d.upgrades === 'object') {
        if (typeof d.upgrades.pickaxe === 'number') state.upgrades.pickaxe = clamp(Math.floor(d.upgrades.pickaxe), 1, 6);
        if (typeof d.upgrades.armor === 'number') state.upgrades.armor = clamp(Math.floor(d.upgrades.armor), 1, 6);
        if (typeof d.upgrades.luck === 'number') state.upgrades.luck = clamp(Math.floor(d.upgrades.luck), 1, 6);
      }

      const armor = getArmorSpec();
      state.heroMaxHp = armor.maxHp;
      state.heroHp = armor.maxHp;
      state.upgDirty = true;
      updateMuteBtn();
      syncBgmPlayback();
    } catch (_) {}
  }

  async function openLeaderboardModal() {
    ui.lbYourBest.textContent = `YOUR BEST RUN: ${formatMoney(state.bestScore)} (MAX TIER ${state.highestTier})`;
    ui.lbList.innerHTML = '<div class="lb-empty">LOADING TOP SKYBRAWL CHAMPIONS...</div>';
    ui.lbOverlay.classList.remove('hidden');

    try {
      const res = await lib.getTopNEntriesFromLeaderboard?.(5);
      const entries = Array.isArray(res) ? res : (Array.isArray(res?.entries) ? res.entries : []);
      state.globalLeaderboard = entries.slice(0, 5);
    } catch (_) {}

    if (!state.globalLeaderboard || state.globalLeaderboard.length === 0) {
      ui.lbList.innerHTML = '<div class="lb-empty">SMASH A SKY BED TO CLAIM #1!</div>';
      return;
    }

    let html = '';
    for (let i = 0; i < state.globalLeaderboard.length; i++) {
      const e = state.globalLeaderboard[i];
      const name = String(e.username || e.playerName || e.name || `SkyHero #${i + 1}`).slice(0, 18);
      const score = Number(e.score ?? e.value ?? 0);
      const isMe = Boolean(e.isCurrentUser || e.isMe);
      const medal = i === 0 ? '👑' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : `#${i + 1}`));
      html += `<div class="lb-item${isMe ? ' me' : ''}"><span>${medal} ${name}</span><span>${formatMoney(score)}</span></div>`;
    }
    ui.lbList.innerHTML = html;
  }

  // ===== BOOT & ASTROCADE ENTRYPOINT =====
  function bindDOM() {
    ui = {
      canvas: document.getElementById('gameCanvas'),
      cashPill: document.getElementById('cashPill'),
      cashVal: document.getElementById('cashVal'),
      islandVal: document.getElementById('islandVal'),
      bestVal: document.getElementById('bestVal'),
      lbBtn: document.getElementById('lbBtn'),
      muteBtn: document.getElementById('muteBtn'),
      voidBar: document.getElementById('voidBar'),
      voidIco: document.getElementById('voidIco'),
      voidTitle: document.getElementById('voidTitle'),
      voidSub: document.getElementById('voidSub'),
      streakPill: document.getElementById('streakPill'),
      voidTimer: document.getElementById('voidTimer'),
      voidFill: document.getElementById('voidFill'),
      questBar: document.getElementById('questBar'),
      questText: document.getElementById('questText'),
      questTimer: document.getElementById('questTimer'),
      questProg: document.getElementById('questProg'),
      questReward: document.getElementById('questReward'),
      questFill: document.getElementById('questFill'),
      serverTicker: document.getElementById('serverTicker'),
      tickerText: document.getElementById('tickerText'),
      bannerStack: document.getElementById('bannerStack'),
      raidBtn: document.getElementById('raidBtn'),
      raidFill: document.getElementById('raidFill'),
      raidText: document.getElementById('raidText'),
      feverBtn: document.getElementById('feverBtn'),
      feverFill: document.getElementById('feverFill'),
      feverText: document.getElementById('feverText'),
      upgradeRow: document.getElementById('upgradeRow'),
      rouletteOverlay: document.getElementById('rouletteOverlay'),
      roulettePanel: document.getElementById('roulettePanel'),
      rouletteSub: document.getElementById('rouletteSub'),
      rouletteTrack: document.getElementById('rouletteTrack'),
      rouletteResult: document.getElementById('rouletteResult'),
      defeatOverlay: document.getElementById('defeatOverlay'),
      defeatBadge: document.getElementById('defeatBadge'),
      defeatHeadline: document.getElementById('defeatHeadline'),
      defeatBedFill: document.getElementById('defeatBedFill'),
      defeatBedLbl: document.getElementById('defeatBedLbl'),
      defeatStats: document.getElementById('defeatStats'),
      retryBoostBtn: document.getElementById('retryBoostBtn'),
      lbOverlay: document.getElementById('lbOverlay'),
      lbYourBest: document.getElementById('lbYourBest'),
      lbList: document.getElementById('lbList'),
      closeLbBtn: document.getElementById('closeLbBtn'),
      closeLbDoneBtn: document.getElementById('closeLbDoneBtn'),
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
          name: 'ONEBLOCK: LUCKY SKYBRAWL',
          params: {
            'Mine Speed': {
              key: 'mineSpeed',
              type: 'slider',
              min: 0.5,
              max: 2.5,
              step: 0.1,
              onChange: val => {
                cfg.mineSpeed = clamp(Number(val) || 1.0, 0.5, 2.5);
              },
            },
            'Void Timer (s)': {
              key: 'voidDurationSec',
              type: 'slider',
              min: 25,
              max: 90,
              step: 5,
              onChange: val => {
                cfg.voidDurationSec = clamp(Math.round(Number(val) || 45), 25, 90);
                state.voidDuration = cfg.voidDurationSec;
                state.voidTimer = Math.min(state.voidTimer, cfg.voidDurationSec);
              },
            },
            'Hazard Intensity': {
              key: 'hazardIntensity',
              type: 'slider',
              min: 0.5,
              max: 2.0,
              step: 0.1,
              onChange: val => {
                cfg.hazardIntensity = clamp(Number(val) || 1.0, 0.5, 2.0);
              },
            },
            'Lucky Jackpot Rate': {
              key: 'luckyJackpotRate',
              type: 'slider',
              min: 0.5,
              max: 2.5,
              step: 0.1,
              onChange: val => {
                cfg.luckyJackpotRate = clamp(Number(val) || 1.0, 0.5, 2.5);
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
        editBanner.textContent = 'EDIT MODE · TUNE MINE SPEED, VOID TIMER, HAZARDS & JACKPOT';
        document.body.appendChild(editBanner);
      }
    } else if (editBanner) {
      editBanner.remove();
    }

    if (!booted) {
      booted = true;
      bindDOM();
      preloadAssets();
      initSkyWorld();
      setupIslandTier(1, false);
      bindInputEvents();
      updateMuteBtn();
      updateHudDOM();
      requestAnimationFrame(frame);
      await loadCloudState();
      updateHudDOM();
    } else {
      updateHudDOM();
    }
  }

  window.run = run;
  window.__oneblockSim = {
    state,
    PICKAXE_TIERS,
    ARMOR_TIERS,
    LUCK_TIERS,
    ROULETTE_PRIZES,
    stepSimulation,
    render,
    swingPickaxe,
    shatterLuckyBlock,
    spawnLiveTnt,
    puntTnt,
    spawnAmbushMob,
    slashAmbush,
    startRainbowRoulette,
    activateRainbowFever,
    triggerRaid,
    damageEnemyBed,
    buyUpgrade,
    retryWithBoost,
    tryInteractAt,
    getActiveQuest,
    getTierSpec,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => { if (!booted && typeof lib === 'undefined') run('play'); }, 50);
    });
  } else {
    setTimeout(() => { if (!booted && typeof lib === 'undefined') run('play'); }, 50);
  }
})();
