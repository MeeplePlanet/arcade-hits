(() => {
  'use strict';

  const THREE = window.THREE;

  // ===== CONFIG & GAMEPLAY DATA =====
  const DEFAULT_CONFIG = {
    mineSpeed: 1.0,
    voidDurationSec: 52,
    hazardIntensity: 1.0,
    luckyJackpotRate: 1.0,
  };

  const PICKAXE_TIERS = [
    { lv: 1, name: 'Wood',      breakSec: 0.86, raidDmg: 12, coinMult: 1.00, color: '#b47438', headHex: '#c68642', emissive: '#000000', emInt: 0.0,  metal: 0.08, rough: 0.82, cost: 0 },
    { lv: 2, name: 'Iron',      breakSec: 0.74, raidDmg: 17, coinMult: 1.22, color: '#d8e2ec', headHex: '#e2e8f0', emissive: '#334155', emInt: 0.06, metal: 0.78, rough: 0.28, cost: 180 },
    { lv: 3, name: 'Gold',      breakSec: 0.64, raidDmg: 24, coinMult: 1.48, color: '#facc15', headHex: '#fde047', emissive: '#a16207', emInt: 0.16, metal: 0.88, rough: 0.22, cost: 650 },
    { lv: 4, name: 'Diamond',   breakSec: 0.55, raidDmg: 34, coinMult: 1.82, color: '#22d3ee', headHex: '#67e8f9', emissive: '#0891b2', emInt: 0.42, metal: 0.55, rough: 0.16, cost: 2200 },
    { lv: 5, name: 'Netherite', breakSec: 0.48, raidDmg: 48, coinMult: 2.35, color: '#a855f7', headHex: '#c084fc', emissive: '#7e22ce', emInt: 0.65, metal: 0.82, rough: 0.22, cost: 7500 },
    { lv: 6, name: 'Cosmic',    breakSec: 0.42, raidDmg: 68, coinMult: 3.10, color: '#f472b6', headHex: '#f9a8d4', emissive: '#db2777', emInt: 1.15, metal: 0.72, rough: 0.14, cost: 24000 },
  ];

  const ARMOR_TIERS = [
    { lv: 1, name: 'Leather',   maxHp: 100, dmgRed: 0.00, color: '#a46434', trim: '#78350f', metal: 0.06, rough: 0.86, cost: 0 },
    { lv: 2, name: 'Iron',      maxHp: 135, dmgRed: 0.15, color: '#cbd5e1', trim: '#94a3b8', metal: 0.76, rough: 0.30, cost: 150 },
    { lv: 3, name: 'Gold',      maxHp: 175, dmgRed: 0.26, color: '#facc15', trim: '#d97706', metal: 0.88, rough: 0.22, cost: 550 },
    { lv: 4, name: 'Diamond',   maxHp: 225, dmgRed: 0.36, color: '#22d3ee', trim: '#0284c7', metal: 0.55, rough: 0.18, cost: 1900 },
    { lv: 5, name: 'Netherite', maxHp: 280, dmgRed: 0.46, color: '#6b21a8', trim: '#c084fc', metal: 0.84, rough: 0.25, cost: 6500 },
    { lv: 6, name: 'Cosmic',    maxHp: 350, dmgRed: 0.56, color: '#ec4899', trim: '#67e8f9', metal: 0.75, rough: 0.16, cost: 20000 },
  ];

  const LUCK_TIERS = [
    { lv: 1, name: 'Clover I',   cashMult: 1.00, mythicBonus: 0.00, cost: 0 },
    { lv: 2, name: 'Emerald II', cashMult: 1.32, mythicBonus: 0.08, cost: 200 },
    { lv: 3, name: 'Prism III',  cashMult: 1.72, mythicBonus: 0.15, cost: 750 },
    { lv: 4, name: 'Star IV',    cashMult: 2.20, mythicBonus: 0.22, cost: 2500 },
    { lv: 5, name: 'Mythic V',   cashMult: 2.85, mythicBonus: 0.29, cost: 8500 },
    { lv: 6, name: 'Cosmic VI',  cashMult: 3.70, mythicBonus: 0.37, cost: 26000 },
  ];

  const ROULETTE_PRIZES = {
    cosmic_pick: {
      id: 'cosmic_pick',
      name: 'COSMIC PICKAXE',
      tierClass: 'tier-cosmic',
      tierLabel: 'MYTHIC',
      weight: 18,
      svg: '<svg viewBox="0 0 16 16" width="24" height="24" shape-rendering="crispEdges"><rect x="4" y="2" width="8" height="2" fill="#f472b6"/><rect x="10" y="4" width="4" height="2" fill="#e879f9"/><rect x="12" y="6" width="2" height="4" fill="#38bdf8"/><rect x="8" y="5" width="2" height="2" fill="#fde047"/><rect x="6" y="7" width="2" height="2" fill="#a855f7"/><rect x="4" y="9" width="2" height="2" fill="#7e22ce"/><rect x="2" y="11" width="2" height="3" fill="#581c87"/></svg>',
    },
    dragon_strike: {
      id: 'dragon_strike',
      name: 'ENDER DRAGON',
      tierClass: 'tier-cosmic',
      tierLabel: 'LEGEND',
      weight: 22,
      svg: '<svg viewBox="0 0 16 16" width="24" height="24" shape-rendering="crispEdges"><rect x="2" y="4" width="12" height="6" fill="#1e1b4b"/><rect x="1" y="2" width="3" height="3" fill="#312e81"/><rect x="12" y="2" width="3" height="3" fill="#312e81"/><rect x="4" y="6" width="2" height="2" fill="#e879f9"/><rect x="10" y="6" width="2" height="2" fill="#e879f9"/><rect x="5" y="10" width="6" height="3" fill="#0f172a"/><rect x="6" y="11" width="4" height="1" fill="#c084fc"/></svg>',
    },
    mega_jackpot: {
      id: 'mega_jackpot',
      name: '$2,500 JACKPOT',
      tierClass: 'tier-jackpot',
      tierLabel: 'JACKPOT',
      weight: 20,
      svg: '<svg viewBox="0 0 16 16" width="24" height="24" shape-rendering="crispEdges"><rect x="5" y="2" width="6" height="2" fill="#06b6d4"/><rect x="2" y="4" width="12" height="4" fill="#22d3ee"/><rect x="4" y="8" width="8" height="3" fill="#0891b2"/><rect x="6" y="11" width="4" height="3" fill="#0e7490"/><rect x="4" y="4" width="3" height="2" fill="#ecfeff"/></svg>',
    },
    tnt_rain: {
      id: 'tnt_rain',
      name: 'MEGA TNT RAIN',
      tierClass: 'tier-mythic',
      tierLabel: 'BLAST',
      weight: 22,
      svg: '<svg viewBox="0 0 16 16" width="24" height="24" shape-rendering="crispEdges"><rect x="2" y="2" width="12" height="12" fill="#dc2626"/><rect x="2" y="6" width="12" height="4" fill="#f8fafc"/><rect x="4" y="7" width="2" height="2" fill="#111827"/><rect x="7" y="7" width="2" height="2" fill="#111827"/><rect x="10" y="7" width="2" height="2" fill="#111827"/><rect x="7" y="0" width="2" height="2" fill="#fde047"/></svg>',
    },
    titan_golems: {
      id: 'titan_golems',
      name: 'TITAN GOLEMS',
      tierClass: 'tier-epic',
      tierLabel: 'EPIC',
      weight: 18,
      svg: '<svg viewBox="0 0 16 16" width="24" height="24" shape-rendering="crispEdges"><rect x="4" y="2" width="8" height="6" fill="#e2e8f0"/><rect x="5" y="4" width="2" height="2" fill="#facc15"/><rect x="9" y="4" width="2" height="2" fill="#facc15"/><rect x="2" y="8" width="12" height="6" fill="#cbd5e1"/><rect x="6" y="9" width="4" height="4" fill="#10b981"/></svg>',
    },
  };

  const ROULETTE_POOL = ['titan_golems', 'tnt_rain', 'dragon_strike', 'mega_jackpot', 'cosmic_pick'];

  const QUEST_LIST = [
    { type: 'blocks', target: 5,  label: 'Break 5 Blocks',      reward: 250 },
    { type: 'bridge', target: 4,  label: 'Build 4 Bridge Slabs', reward: 320 },
    { type: 'tnt',    target: 1,  label: 'Punt 1 Live TNT',     reward: 420 },
    { type: 'slash',  target: 2,  label: 'Slash 2 Ambush Mobs', reward: 480 },
    { type: 'bedDmg', target: 60, label: 'Deal 60 Bed Damage',  reward: 600 },
    { type: 'blocks', target: 10, label: 'Trigger Rainbow Block', reward: 750 },
  ];

  // World Spatial Constants (3D Sky Archipelago)
  const HOME_Z = 8.0;
  const BLOCK_POS = { x: 0.0, y: 0.96, z: 7.45 };
  const HERO_HOME_POS = { x: -1.68, y: 0.0, z: 8.15 };
  const BRIDGE_MAX = 8;
  const BRIDGE_Z_START = 3.85;
  const BRIDGE_Z_STEP = 2.4;
  const ENEMY_ISLAND_Z = -18.5;
  const ENEMY_BED_POS = { x: 0.0, y: 0.25, z: -17.1 };

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  const AUDIO_IDS = ['bgm_oneblock', 'sfx_block_pop', 'sfx_jackpot'];

  let booted = false;
  let currentMode = 'play';
  let ui = null;
  let fxCtx = null;
  let viewW = 720;
  let viewH = 1280;
  let fxDpr = 1;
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
        bedHp: 140,
        cashMult: 1,
        voidSec: Math.max(50, baseVoid),
        stoneKey: 'crimsonStone',
        bedColor: '#dc2626',
        brazierColor: '#ff7b24',
        maxDefenders: 1,
        archerCd: 5.4,
        hasWither: false,
      };
    }
    if (t === 2) {
      return {
        tier: 2,
        bedName: 'CRIMSON FORTRESS',
        bedHp: 230,
        cashMult: 2,
        voidSec: Math.max(54, baseVoid + 4),
        stoneKey: 'netherBrick',
        bedColor: '#ea580c',
        brazierColor: '#f59e0b',
        maxDefenders: 2,
        archerCd: 4.8,
        hasWither: false,
      };
    }
    if (t === 3) {
      return {
        tier: 3,
        bedName: 'ENDSTONE VAULT',
        bedHp: 350,
        cashMult: 3.5,
        voidSec: Math.max(58, baseVoid + 8),
        stoneKey: 'endstone',
        bedColor: '#e11d48',
        brazierColor: '#facc15',
        maxDefenders: 2,
        archerCd: 4.2,
        hasWither: false,
      };
    }
    const extra = t - 4;
    return {
      tier: t,
      bedName: t === 4 ? 'OBSIDIAN CITADEL' : `NETHERITE SPIRE ${t}`,
      bedHp: Math.round(500 * Math.pow(1.42, extra)),
      cashMult: Math.round(5 * Math.pow(1.9, extra)),
      voidSec: Math.max(60, baseVoid + 10) + Math.min(15, extra * 2),
      stoneKey: 'obsidianFort',
      bedColor: '#9333ea',
      brazierColor: '#c084fc',
      maxDefenders: 3,
      archerCd: Math.max(3.0, 3.8 - extra * 0.15),
      hasWither: true,
    };
  }

  // ===== BARE ASTROCADE HAPTICS =====
  function hapticLight()  { try { lib.haptics.play('light'); }  catch (_) {} }
  function hapticMedium() { try { lib.haptics.play('medium'); } catch (_) {} }
  function hapticHeavy()  { try { lib.haptics.play('heavy'); }  catch (_) {} }

  // ===== ASTROCADE CDN AUDIO + WEBAUDIO SYNTH =====
  const cdnAudio = Object.create(null);
  let audioInitialized = false;
  let audioUnlocked = false;
  let audioCtx = null;
  let lastCoinSfx = 0;

  function getAssetUrl(id) {
    try { return lib.getAsset(id)?.url || null; } catch (_) { return null; }
  }

  function syncBgmPlayback() {
    const bgm = cdnAudio.bgm_oneblock;
    if (!bgm || bgm.errored) return;
    const shouldPlay = audioUnlocked && state.soundOn && !document.hidden;
    if (shouldPlay) {
      bgm.el.loop = true;
      bgm.el.volume = 0.26;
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
    if (!entry || entry.errored || !entry.pool || !entry.pool.length) return false;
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

  function preloadAudio() {
    if (audioInitialized) return;
    audioInitialized = true;
    for (let i = 0; i < AUDIO_IDS.length; i++) {
      const id = AUDIO_IDS[i];
      const url = getAssetUrl(id);
      if (!url) continue;
      if (id === 'bgm_oneblock') {
        const el = document.createElement('audio');
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        el.loop = true;
        el.volume = 0.26;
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
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.7);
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
      const f = 225 + stage * 80;
      this.tone('square', f, f * 0.62, 0.06, 0.07);
      this.tone('triangle', f * 1.7, f * 1.15, 0.045, 0.045, 0.01);
    },
    blockPop(streak) {
      playCdnSfx('sfx_block_pop', 0.54);
      const idx = clamp(Math.max(0, streak - 1), 0, PENTATONIC.length - 1);
      const freq = PENTATONIC[idx];
      this.tone('sine', freq, freq * 1.04, 0.15, 0.105);
      this.tone('triangle', freq * 1.5, freq * 1.54, 0.11, 0.05, 0.015);
    },
    tntPunt() {
      this.tone('sawtooth', 165, 650, 0.16, 0.125);
      this.tone('sine', 420, 1280, 0.18, 0.085, 0.02);
    },
    explosion() {
      this.tone('sine', 135, 32, 0.4, 0.19);
      this.noise(0.3, 400, 0.17);
    },
    slash() {
      this.tone('triangle', 340, 1140, 0.10, 0.10);
      this.tone('sine', 780, 1560, 0.08, 0.06, 0.015);
    },
    hurt() {
      this.tone('sawtooth', 210, 86, 0.22, 0.12);
      this.tone('square', 140, 72, 0.18, 0.07, 0.03);
    },
    bridgeSnap() {
      this.tone('triangle', 392, 587.33, 0.10, 0.09);
      this.tone('sine', 587.33, 783.99, 0.10, 0.06, 0.04);
    },
    coin(t) {
      if (t - lastCoinSfx < 0.06) return;
      lastCoinSfx = t;
      this.tone('sine', 1318.5, 1760, 0.06, 0.055);
    },
    rouletteTick(p) {
      const f = lerp(390, 1280, clamp(p, 0, 1));
      this.tone('triangle', f, f * 0.88, 0.04, 0.085);
    },
    upgrade() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone('triangle', f, f * 1.03, 0.14, 0.10, i * 0.055));
    },
    jackpot() {
      if (!playCdnSfx('sfx_jackpot', 0.68)) {
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => this.tone('triangle', f, f * 1.02, 0.18, 0.11, i * 0.05));
      }
    },
    dragonRoar() {
      this.tone('sawtooth', 145, 58, 0.55, 0.14);
      this.noise(0.45, 280, 0.14);
    },
    click() {
      this.tone('sine', 560, 700, 0.05, 0.06);
    },
  };

  // ===== GAME STATE =====
  const state = {
    time: 0,
    phase: 'playing', // 'playing' | 'defeat'
    soundOn: true,
    hasInteracted: false,

    cash: 100,
    displayCash: 100,
    cashPunch: 0,
    runWealth: 0,
    bestScore: 0,
    highestTier: 1,

    upgrades: { pickaxe: 1, armor: 1, luck: 1 },
    cosmicBoostTimer: 0,
    usedFreeIronBoost: false,

    islandTier: 1,
    enemyBedHp: 100,
    enemyBedMaxHp: 100,
    enemyBedTrailHp: 100,
    enemyBedFlash: 0,
    enemyBedShake: 0,

    heroHp: 100,
    heroMaxHp: 100,
    heroHurtFlash: 0,
    heroStunTimer: 0,
    heroSwingAnim: 0,
    heroSwingDir: 1,

    voidTimer: 45,
    voidDuration: 45,

    bridgeTiles: 1,
    bridgePops: [0, 0, 0, 0, 0, 0, 0, 0],

    blockHp: 1.0,
    blockCrackStage: 0,
    blockBounce: 0,
    blockFlash: 0,
    isRainbowBlock: false,
    blocksBroken: 0,
    totalBlocksBroken: 0,
    mineCooldown: 0,
    holdingMine: false,
    spaceHeld: false,

    streak: 0,
    streakTimer: 0,

    feverCharge: 0,
    feverTimer: 0,
    feverDuration: 7.0,

    raidCharge: 0,
    raidActive: false,
    raidTimer: 0,
    raidHitAccum: 0,

    tnts: [],
    puntedTnts: [],
    ambushes: [],
    allies: [],
    defenders: [],
    arrows: [],
    fireballs: [],
    dragon: null,
    diamonds: [],
    debris: [],
    shockwaves: [],
    voidWisps: [],

    defenderSpawnTimer: 2.5,
    archerFireTimer: 4.6,

    questIndex: 0,
    questProgress: 0,

    roulette: {
      active: false,
      phase: 'idle',
      elapsed: 0,
      spinDur: 1.5,
      holdDur: 0.85,
      winnerId: null,
      tiles: [],
      winIdx: 24,
      lastTickIdx: -1,
      startPx: 0,
      targetPx: 0,
      offsetPx: 0,
      rewardSummary: '',
    },

    hitStopTimer: 0,
    shake: 0,
    screenFlash: 0,
    screenFlashColor: '#ffffff',

    slashTrails: [],
    floatingTexts: [],
    flyingGems: [],

    pointerDown: false,
    pointerId: null,
    pointerX: 360,
    pointerY: 720,

    globalLeaderboard: [],
    dirtySave: false,
    saveTimer: 0,
    hudDirty: true,
    defeatReason: 'void',
  };

  function getEffectivePickaxeLv() {
    if (state.cosmicBoostTimer > 0) return 6;
    return clamp(state.upgrades.pickaxe, 1, 6);
  }
  function getPickaxeSpec() { return PICKAXE_TIERS[getEffectivePickaxeLv() - 1] || PICKAXE_TIERS[0]; }
  function getArmorSpec()   { return ARMOR_TIERS[clamp(state.upgrades.armor, 1, 6) - 1] || ARMOR_TIERS[0]; }
  function getLuckSpec()    { return LUCK_TIERS[clamp(state.upgrades.luck, 1, 6) - 1] || LUCK_TIERS[0]; }
  function getActiveQuest() { return QUEST_LIST[state.questIndex % QUEST_LIST.length]; }

  // ===== PROCEDURAL PIXEL-ART VOXEL PBR TEXTURES (NearestFilter + Roughness + Bump) =====
  const gfx = {
    renderer: null,
    scene: null,
    camera: null,
    post: null,
    skyMat: null,
    skyDome: null,
    sunLight: null,
    hemiLight: null,
    torchLight: null,
    blockLight: null,
    pbr: Object.create(null),
    mats: Object.create(null),
    geos: Object.create(null),

    homeGroup: null,
    treeCanopy: null,
    torchFlames: [],
    luckyGroup: null,
    luckyMesh: null,
    crackMesh: null,
    luckyRingGroup: null,
    rainbowOrbitGroup: null,

    heroGroup: null,
    heroParts: null,
    pickaxeGroup: null,
    pickHeadMeshes: [],

    bridgeGroup: null,
    bridgeSlabs: [],
    bridgeGuides: [],
    bridgePlankInst: null,
    bridgeCurbInst: null,
    bridgePostInst: null,
    bridgeGuidesInst: null,
    bridgeDirty: true,

    enemyGroup: null,
    enemyStoneMeshes: [],
    enemyStoneInst: null,
    enemyBrazierFlames: [],
    bedGroup: null,
    bedBlanketMesh: null,
    bedHaloGroup: null,

    clouds: [],
    cloudInst: null,
    bgIslets: [],
    bgIsletBatches: [],
    debrisInst: null,
    debrisMats: Object.create(null),
    entityGroup: null,
    fxGroup: null,
    projVec: new THREE.Vector3(),
  };

  const _m4 = new THREE.Matrix4();
  const _vPos = new THREE.Vector3();
  const _vScl = new THREE.Vector3();
  const _qId = new THREE.Quaternion();
  const _qTmp = new THREE.Quaternion();
  const _eTmp = new THREE.Euler();
  const _cTmp = new THREE.Color();
  const DAY_FOG_COL = new THREE.Color('#9cd8ff');
  const STORM_FOG_COL = new THREE.Color('#270d4a');
  const BLOOM_SCALE = 0.35;
  const MAX_DPR = 1.5;
  const perfGuard = { warmup: 10, accumMs: 0, frames: 0, tripped: false };
  const hudCache = Object.create(null);

  function hash2(x, y, seed) {
    let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function makePixelTex(size, drawFn, isSRGB) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    drawFn(g, size);
    const tex = new THREE.CanvasTexture(c);
    if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  function makeVoxelMaterial(size, paintFn, opts) {
    const o = opts || {};
    const cMap = document.createElement('canvas');
    const cRough = document.createElement('canvas');
    const cBump = document.createElement('canvas');
    const cEm = o.hasEmissive ? document.createElement('canvas') : null;
    cMap.width = cRough.width = cBump.width = size;
    cMap.height = cRough.height = cBump.height = size;
    if (cEm) { cEm.width = size; cEm.height = size; }

    const gMap = cMap.getContext('2d');
    const gRough = cRough.getContext('2d');
    const gBump = cBump.getContext('2d');
    const gEm = cEm ? cEm.getContext('2d') : null;
    gMap.imageSmoothingEnabled = gRough.imageSmoothingEnabled = gBump.imageSmoothingEnabled = false;
    if (gEm) gEm.imageSmoothingEnabled = false;

    const setPx = (x, y, color, rough01, bump01, emColor) => {
      gMap.fillStyle = color;
      gMap.fillRect(x, y, 1, 1);
      const rv = clamp(Math.round(rough01 * 255), 0, 255);
      gRough.fillStyle = `rgb(${rv},${rv},${rv})`;
      gRough.fillRect(x, y, 1, 1);
      const bv = clamp(Math.round(bump01 * 255), 0, 255);
      gBump.fillStyle = `rgb(${bv},${bv},${bv})`;
      gBump.fillRect(x, y, 1, 1);
      if (gEm) {
        gEm.fillStyle = emColor || '#000000';
        gEm.fillRect(x, y, 1, 1);
      }
    };

    paintFn(setPx, size, gMap, gRough, gBump, gEm);

    const wrap = (cv, srgb) => {
      const t = new THREE.CanvasTexture(cv);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.NearestFilter;
      t.minFilter = THREE.NearestFilter;
      t.generateMipmaps = false;
      t.needsUpdate = true;
      return t;
    };

    const matOpts = {
      map: wrap(cMap, true),
      roughnessMap: wrap(cRough, false),
      bumpMap: wrap(cBump, false),
      bumpScale: o.bumpScale !== undefined ? o.bumpScale : 0.045,
      roughness: o.roughness !== undefined ? o.roughness : 1.0,
      metalness: o.metalness !== undefined ? o.metalness : 0.04,
      envMapIntensity: o.envMapIntensity !== undefined ? o.envMapIntensity : 0.95,
    };
    if (cEm) {
      matOpts.emissive = new THREE.Color(o.emissive || '#ffffff');
      matOpts.emissiveMap = wrap(cEm, true);
      matOpts.emissiveIntensity = o.emissiveIntensity !== undefined ? o.emissiveIntensity : 1.0;
    }
    return new THREE.MeshStandardMaterial(matOpts);
  }

  function buildVoxelMaterials() {
    const M = gfx.mats;

    // 1. Grass Top (16x16 vibrant BSL sunlit emerald)
    const grassPal = ['#5dc43b', '#6ad146', '#4eb231', '#78dc52', '#479f2d'];
    M.grassTop = makeVoxelMaterial(16, (px, S) => {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2(x, y, 11);
          const col = grassPal[Math.floor(r * grassPal.length)];
          const edge = (x === 0 || y === 0 || x === S - 1 || y === S - 1) ? 0.06 : 0;
          px(x, y, col, 0.78 + r * 0.16, 0.45 + r * 0.45 - edge);
        }
      }
    }, { bumpScale: 0.04, metalness: 0.02, envMapIntensity: 0.85 });

    // 2. Dirt (16x16 warm Minecraft soil with tiny pebbles)
    const dirtPal = ['#865936', '#744b2c', '#986741', '#653f23'];
    M.dirt = makeVoxelMaterial(16, (px, S) => {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2(x, y, 22);
          let col = dirtPal[Math.floor(r * dirtPal.length)];
          let bump = 0.35 + r * 0.5;
          if (hash2(x, y, 29) > 0.91) { col = '#8d9299'; bump = 0.92; }
          px(x, y, col, 0.86 + r * 0.1, bump);
        }
      }
    }, { bumpScale: 0.05, metalness: 0.02, envMapIntensity: 0.75 });

    // 3. Grass Side (16x16 hanging emerald fringe + soil)
    M.grassSide = makeVoxelMaterial(16, (px, S) => {
      const fringe = [4, 5, 3, 6, 4, 5, 4, 6, 3, 5, 4, 5, 6, 4, 3, 5];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2(x, y, 33);
          if (y < fringe[x]) {
            const isLip = y === fringe[x] - 1;
            const col = isLip ? '#43962a' : grassPal[Math.floor(r * grassPal.length)];
            px(x, y, col, 0.76 + r * 0.14, isLip ? 0.85 : 0.72);
          } else {
            let col = dirtPal[Math.floor(r * dirtPal.length)];
            if (y === fringe[x]) col = '#5a371e';
            else if (hash2(x, y, 37) > 0.92) col = '#8a8f97';
            px(x, y, col, 0.88, 0.32 + r * 0.4);
          }
        }
      }
    }, { bumpScale: 0.055, metalness: 0.02, envMapIntensity: 0.8 });

    // Multi-material Grass Block array [right, left, top, bottom, front, back]
    M.grassBlock = [M.grassSide, M.grassSide, M.grassTop, M.dirt, M.grassSide, M.grassSide];

    // 4. Cobblestone (16x16 interlocking stones with mortar crevices)
    M.cobble = makeVoxelMaterial(16, (px, S) => {
      const cols = ['#8f959e', '#7b818a', '#a4aab3', '#6b717a'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const bx = Math.floor((x + ((y >> 2) % 2) * 2) / 4);
          const by = Math.floor(y / 4);
          const lx = (x + ((y >> 2) % 2) * 2) % 4;
          const ly = y % 4;
          const mortar = lx === 0 || ly === 0;
          const r = hash2(bx, by, 44);
          const n = hash2(x, y, 47);
          const col = mortar ? '#4c5159' : cols[Math.floor((r * 0.7 + n * 0.3) * cols.length)];
          px(x, y, col, mortar ? 0.95 : 0.72 + n * 0.16, mortar ? 0.12 : 0.65 + n * 0.3);
        }
      }
    }, { bumpScale: 0.07, metalness: 0.06, envMapIntensity: 0.9 });

    // 5. Diamond Ore (16x16 stone + glowing cyan diamond pixels!)
    M.diamondOre = makeVoxelMaterial(16, (px, S) => {
      const gems = [
        [3,3],[4,3],[3,4],[10,4],[11,4],[11,5],[6,9],[7,9],[7,10],[6,10],[12,11],[13,11],[12,12],[3,12],[4,12],
      ];
      const isGem = (x, y) => gems.some(g => g[0] === x && g[1] === y);
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2(x, y, 51);
          if (isGem(x, y)) {
            const bright = (x + y) % 2 === 0;
            px(x, y, bright ? '#67e8f9' : '#06b6d4', 0.14, 0.98, bright ? '#7ef3ff' : '#22d3ee');
          } else {
            const c = r > 0.65 ? '#858b94' : (r > 0.3 ? '#6f757e' : '#5c616a');
            px(x, y, c, 0.84, 0.4 + r * 0.3, '#000000');
          }
        }
      }
    }, { hasEmissive: true, emissiveIntensity: 1.35, bumpScale: 0.065, metalness: 0.22, envMapIntensity: 1.3 });

    // 6. Obsidian Bedrock (16x16 dark volcanic stone with amethyst specks)
    M.obsidian = makeVoxelMaterial(16, (px, S) => {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2(x, y, 63);
          let col = r > 0.88 ? '#5b21b6' : (r > 0.68 ? '#2e2445' : (r > 0.3 ? '#1c172b' : '#120f1e'));
          px(x, y, col, r > 0.88 ? 0.25 : 0.62, 0.3 + r * 0.6);
        }
      }
    }, { bumpScale: 0.06, metalness: 0.26, envMapIntensity: 1.25 });

    // 7. Oak Log & Oak Leaves & Oak Plank Bridge
    M.oakLog = makeVoxelMaterial(16, (px, S) => {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const colWave = hash2(x, Math.floor(y / 3), 71);
          const n = hash2(x, y, 73);
          const groove = (x % 4 === 0 && n > 0.35);
          const col = groove ? '#4c3219' : (colWave > 0.6 ? '#7a542e' : '#654423');
          px(x, y, col, 0.88, groove ? 0.2 : 0.68 + n * 0.22);
        }
      }
    }, { bumpScale: 0.065, metalness: 0.02, envMapIntensity: 0.7 });

    M.oakLeaves = makeVoxelMaterial(16, (px, S) => {
      const lp = ['#3d962c', '#4db037', '#2e7d21', '#60c443', '#25671b'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2(x, y, 81);
          px(x, y, lp[Math.floor(r * lp.length)], 0.82, 0.3 + r * 0.65);
        }
      }
    }, { bumpScale: 0.07, metalness: 0.02, envMapIntensity: 0.85 });

    M.oakPlank = makeVoxelMaterial(16, (px, S) => {
      const wp = ['#cf9f5d', '#be8c4b', '#dca965', '#ad7d3f'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const plank = Math.floor(y / 4);
          const seamH = (y % 4 === 0);
          const seamV = ((x + plank * 7) % 16 === 0);
          const n = hash2(Math.floor(x / 2), y, 92);
          if (seamH || seamV) {
            px(x, y, '#6e4921', 0.9, 0.16);
          } else {
            const hl = (y % 4 === 1);
            const col = hl ? '#e3b673' : wp[Math.floor(n * wp.length)];
            px(x, y, col, 0.68 + n * 0.14, hl ? 0.84 : 0.56 + n * 0.2);
          }
        }
      }
    }, { bumpScale: 0.055, metalness: 0.04, envMapIntensity: 0.95 });

    // 8. Golden '?' Lucky Block (32x32 metallic gold + glowing crisp pixel '?'!)
    const qGlyph = [
      '  ######  ',
      ' ######## ',
      '###    ###',
      '###    ###',
      '      ### ',
      '     ###  ',
      '    ###   ',
      '    ###   ',
      '          ',
      '    ###   ',
      '    ###   ',
    ];
    function drawQuestionFace(px, S, isRainbow) {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const border = x < 2 || y < 2 || x >= S - 2 || y >= S - 2;
          const innerRim = !border && (x === 2 || y === 2 || x === S - 3 || y === S - 3);
          const rivet = (x === 4 || x === S - 5) && (y === 4 || y === S - 5);
          const n = hash2(x, y, isRainbow ? 115 : 105);

          let col, rough, bump, em = '#000000';
          if (isRainbow) {
            const band = Math.floor(((x + y) / 4)) % 6;
            const rb = ['#f43f5e', '#fb923c', '#facc15', '#34d399', '#38bdf8', '#c084fc'];
            const rbEm = ['#ff4d79', '#ff9b3d', '#ffe047', '#42f5aa', '#4dd8ff', '#d58cff'];
            col = border ? '#fde047' : rb[band];
            rough = border ? 0.16 : 0.22;
            bump = border ? 0.92 : 0.55;
            em = border ? '#fff4a3' : rbEm[band];
          } else {
            if (border) {
              const tl = (x < 2 || y < 2);
              col = tl ? '#fef08a' : '#b45309';
              rough = 0.22;
              bump = 0.92;
              em = tl ? '#664908' : '#1c0f00';
            } else if (innerRim) {
              col = '#d97706';
              rough = 0.32;
              bump = 0.34;
              em = '#261400';
            } else if (rivet) {
              col = '#92400e';
              rough = 0.26;
              bump = 0.98;
            } else {
              col = n > 0.65 ? '#fde047' : (n > 0.28 ? '#facc15' : '#eab308');
              rough = 0.24 + n * 0.1;
              bump = 0.52 + n * 0.14;
              em = '#3a2400';
            }
          }
          px(x, y, col, rough, bump, em);
        }
      }

      // Stamp big 2x-scaled crisp '?' in center with drop shadow
      const ox = 6;
      const oy = 5;
      for (let gy = 0; gy < qGlyph.length; gy++) {
        for (let gx = 0; gx < qGlyph[gy].length; gx++) {
          if (qGlyph[gy][gx] !== '#') continue;
          const sx = ox + gx * 2;
          const sy = oy + gy * 2;
          // Shadow
          for (let dy = 0; dy < 2; dy++) {
            for (let dx = 0; dx < 2; dx++) {
              const pxX = sx + dx + 1;
              const pxY = sy + dy + 1;
              if (pxX < S - 2 && pxY < S - 2) {
                px(pxX, pxY, isRainbow ? '#3b0764' : '#78350f', 0.45, 0.25, '#000000');
              }
            }
          }
        }
      }
      for (let gy = 0; gy < qGlyph.length; gy++) {
        for (let gx = 0; gx < qGlyph[gy].length; gx++) {
          if (qGlyph[gy][gx] !== '#') continue;
          const sx = ox + gx * 2;
          const sy = oy + gy * 2;
          for (let dy = 0; dy < 2; dy++) {
            for (let dx = 0; dx < 2; dx++) {
              px(sx + dx, sy + dy, '#ffffff', 0.12, 0.99, '#fffef0');
            }
          }
        }
      }
    }

    M.luckyGold = makeVoxelMaterial(32, (px, S) => drawQuestionFace(px, S, false), {
      hasEmissive: true,
      emissiveIntensity: 1.05,
      bumpScale: 0.075,
      metalness: 0.68,
      roughness: 1.0,
      envMapIntensity: 1.55,
    });

    M.luckyRainbow = makeVoxelMaterial(32, (px, S) => drawQuestionFace(px, S, true), {
      hasEmissive: true,
      emissiveIntensity: 1.35,
      bumpScale: 0.08,
      metalness: 0.62,
      roughness: 1.0,
      envMapIntensity: 1.65,
    });

    // 9. Block Crack Stage Overlays (stages 1..4)
    M.crackStages = [];
    for (let st = 1; st <= 4; st++) {
      const tex = makePixelTex(16, (g, S) => {
        g.clearRect(0, 0, S, S);
        g.fillStyle = 'rgba(15, 18, 26, 0.88)';
        const rays = st * 3 + 1;
        for (let r = 0; r < rays; r++) {
          let cx = 8;
          let cy = 8;
          const ang = (r / rays) * Math.PI * 2 + st * 0.4;
          const steps = 2 + st * 2;
          for (let k = 0; k < steps; k++) {
            cx += Math.cos(ang + Math.sin(k * 1.9 + r) * 0.45);
            cy += Math.sin(ang + Math.cos(k * 1.7 + r) * 0.45);
            const ix = clamp(Math.round(cx), 0, S - 1);
            const iy = clamp(Math.round(cy), 0, S - 1);
            g.fillRect(ix, iy, 1, 1);
            if (st >= 3 && k < steps - 1) g.fillRect(clamp(ix + 1, 0, S - 1), iy, 1, 1);
          }
        }
      }, true);
      M.crackStages.push(new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }));
    }

    // 10. TNT Block (32x32 glossy crimson sticks + crisp white band + bold 'TNT')
    const tntLetters = [
      '##### ##   # #####',
      '  #   ###  #   #  ',
      '  #   # ## #   #  ',
      '  #   #  ###   #  ',
      '  #   #   ##   #  ',
    ];
    M.tntSide = makeVoxelMaterial(32, (px, S) => {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          if (y >= 11 && y <= 20) {
            const bandShade = (y === 11 || y === 20) ? '#cbd5e1' : '#f8fafc';
            px(x, y, bandShade, 0.42, 0.72, '#222222');
          } else {
            const stick = x % 4;
            const col = stick === 0 ? '#991b1b' : (stick === 1 ? '#ef4444' : (stick === 2 ? '#dc2626' : '#b91c1c'));
            const cap = (y === 0 || y === S - 1);
            px(x, y, cap ? '#7f1d1d' : col, 0.28, stick === 0 ? 0.3 : 0.76, '#2a0505');
          }
        }
      }
      const ox = 7;
      const oy = 13;
      for (let ly = 0; ly < tntLetters.length; ly++) {
        for (let lx = 0; lx < tntLetters[ly].length; lx++) {
          if (tntLetters[ly][lx] === '#') {
            px(ox + lx, oy + ly, '#111827', 0.5, 0.88, '#000000');
          }
        }
      }
    }, { hasEmissive: true, emissiveIntensity: 0.45, bumpScale: 0.055, metalness: 0.14, envMapIntensity: 1.25 });

    M.tntTop = makeVoxelMaterial(16, (px, S) => {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const border = x === 0 || y === 0 || x === S - 1 || y === S - 1;
          const center = x >= 6 && x <= 9 && y >= 6 && y <= 9;
          if (center) px(x, y, '#1e293b', 0.6, 0.85, '#000000');
          else if (border) px(x, y, '#991b1b', 0.35, 0.72, '#1c0505');
          else {
            const grid = (x % 3 === 0 || y % 3 === 0);
            px(x, y, grid ? '#7f1d1d' : '#ef4444', 0.32, grid ? 0.3 : 0.78, '#1a0404');
          }
        }
      }
    }, { hasEmissive: true, emissiveIntensity: 0.4, bumpScale: 0.05, metalness: 0.12 });

    M.tntBlock = [M.tntSide, M.tntSide, M.tntTop, M.tntTop, M.tntSide, M.tntSide];

    // 11. Enemy Fortress Tier Stones (4 distinct authentic Minecraft masonry looks!)
    function makeBrickMat(pal, grout, emCol) {
      return makeVoxelMaterial(16, (px, S) => {
        for (let y = 0; y < S; y++) {
          for (let x = 0; x < S; x++) {
            const row = Math.floor(y / 4);
            const mort = (y % 4 === 0) || ((x + (row % 2) * 4) % 8 === 0);
            const n = hash2(x, y, 141 + pal.length);
            if (mort) {
              px(x, y, grout, 0.92, 0.14, '#000000');
            } else {
              const c = pal[Math.floor(n * pal.length)];
              const em = emCol && n > 0.88 ? emCol : '#000000';
              px(x, y, c, 0.72 + n * 0.16, 0.62 + n * 0.28, em);
            }
          }
        }
      }, { hasEmissive: Boolean(emCol), emissiveIntensity: 1.1, bumpScale: 0.07, metalness: 0.14, envMapIntensity: 1.0 });
    }
    M.crimsonStone = makeBrickMat(['#b91c1c', '#991b1b', '#c53030', '#7f1d1d'], '#450a0a', '#5c1111');
    M.netherBrick  = makeBrickMat(['#7c2d12', '#9a3412', '#642010', '#b45309'], '#2c0d07', '#7a2505');
    M.endstone     = makeBrickMat(['#e5d68a', '#d4c372', '#f1e4a0', '#bfa95a'], '#827136', '#3d330c');
    M.obsidianFort = makeBrickMat(['#3b1d6a', '#4c1d95', '#271447', '#581c87'], '#120826', '#9333ea');

    // 12. Voxel Bed Wool & Pillow
    M.bedBlanket = makeVoxelMaterial(16, (px, S) => {
      const wp = ['#dc2626', '#ef4444', '#b91c1c', '#e11d48'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const weave = ((x + y) & 1) ? 0.08 : 0;
          const n = hash2(x, y, 155);
          px(x, y, wp[Math.floor(n * wp.length)], 0.92, 0.45 + weave + n * 0.25);
        }
      }
    }, { bumpScale: 0.055, metalness: 0.02, envMapIntensity: 0.8 });

    M.bedPillow = makeVoxelMaterial(16, (px, S) => {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const seam = x === 0 || y === 0 || x === S - 1 || y === S - 1;
          const n = hash2(x, y, 161);
          px(x, y, seam ? '#cbd5e1' : (n > 0.5 ? '#ffffff' : '#f1f5f9'), 0.88, seam ? 0.35 : 0.72);
        }
      }
    }, { bumpScale: 0.04, metalness: 0.02, envMapIntensity: 0.9 });

    // 13. Pixel Mob Faces (Hero, Creeper, Skeleton, Wither, Golem)
    M.heroFace = makeVoxelMaterial(16, (px, S) => {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          let c = '#f1b990';
          if (y < 4 || (y < 6 && (x < 2 || x > 13))) c = '#4b2c1a'; // Hair
          else if (y >= 7 && y <= 8 && (x === 4 || x === 5 || x === 10 || x === 11)) c = (x === 5 || x === 10) ? '#2563eb' : '#ffffff';
          else if (y === 11 && x >= 6 && x <= 9) c = '#9a5b3c';
          px(x, y, c, 0.78, 0.55);
        }
      }
    }, { bumpScale: 0.02, metalness: 0.02 });

    M.creeperFace = makeVoxelMaterial(16, (px, S) => {
      const gp = ['#4ade80', '#22c55e', '#16a34a', '#86efac'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const eyeL = x >= 3 && x <= 5 && y >= 4 && y <= 6;
          const eyeR = x >= 10 && x <= 12 && y >= 4 && y <= 6;
          const nose = x >= 6 && x <= 9 && y >= 7 && y <= 10;
          const mouthL = x >= 4 && x <= 5 && y >= 9 && y <= 13;
          const mouthR = x >= 10 && x <= 11 && y >= 9 && y <= 13;
          const mouthM = x >= 6 && x <= 9 && y >= 10 && y <= 11;
          const dark = eyeL || eyeR || nose || mouthL || mouthR || mouthM;
          const n = hash2(x, y, 177);
          px(x, y, dark ? '#0b120e' : gp[Math.floor(n * gp.length)], dark ? 0.5 : 0.82, dark ? 0.2 : 0.65);
        }
      }
    }, { bumpScale: 0.05, metalness: 0.04 });

    M.creeperBody = makeVoxelMaterial(16, (px, S) => {
      const gp = ['#4ade80', '#22c55e', '#16a34a', '#86efac'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const n = hash2(x, y, 179);
          px(x, y, gp[Math.floor(n * gp.length)], 0.82, 0.45 + n * 0.4);
        }
      }
    }, { bumpScale: 0.045, metalness: 0.04 });

    M.skeletonFace = makeVoxelMaterial(16, (px, S) => {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const eye = (y >= 6 && y <= 8) && ((x >= 3 && x <= 5) || (x >= 10 && x <= 12));
          const nose = y === 9 && x >= 7 && x <= 8;
          const mouth = y === 12 && x >= 4 && x <= 11;
          const n = hash2(x, y, 183);
          px(x, y, (eye || nose || mouth) ? '#1f2937' : (n > 0.5 ? '#f1f5f9' : '#cbd5e1'), 0.72, (eye || mouth) ? 0.2 : 0.68);
        }
      }
    }, { bumpScale: 0.04 });

    M.witherFace = makeVoxelMaterial(16, (px, S) => {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const eye = (y >= 6 && y <= 7) && ((x >= 3 && x <= 5) || (x >= 10 && x <= 12));
          const mouth = y === 11 && x >= 4 && x <= 11;
          const n = hash2(x, y, 189);
          px(x, y, eye ? '#e879f9' : (mouth ? '#09090b' : (n > 0.5 ? '#27272a' : '#18181b')), eye ? 0.1 : 0.65, 0.5, eye ? '#f0abfc' : '#000000');
        }
      }
    }, { hasEmissive: true, emissiveIntensity: 1.6, bumpScale: 0.04, metalness: 0.25 });

    M.golemFace = makeVoxelMaterial(16, (px, S) => {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const eye = y === 7 && ((x >= 3 && x <= 5) || (x >= 10 && x <= 12));
          const brow = y === 6 && x >= 2 && x <= 13;
          const nose = x >= 7 && x <= 8 && y >= 7 && y <= 11;
          const n = hash2(x, y, 195);
          let col = n > 0.5 ? '#e2e8f0' : '#cbd5e1';
          let em = '#000000';
          if (eye) { col = '#fef08a'; em = '#fde047'; }
          else if (brow) col = '#64748b';
          else if (nose) col = '#94a3b8';
          px(x, y, col, eye ? 0.15 : 0.45, nose ? 0.92 : 0.6, em);
        }
      }
    }, { hasEmissive: true, emissiveIntensity: 1.4, bumpScale: 0.05, metalness: 0.55 });

    // 14. Contact AO Decal Material
    const aoCanvas = document.createElement('canvas');
    aoCanvas.width = 128;
    aoCanvas.height = 128;
    const gAo = aoCanvas.getContext('2d');
    const rad = gAo.createRadialGradient(64, 64, 12, 64, 64, 62);
    rad.addColorStop(0, 'rgba(10, 18, 36, 0.46)');
    rad.addColorStop(0.62, 'rgba(10, 18, 36, 0.22)');
    rad.addColorStop(1, 'rgba(10, 18, 36, 0.0)');
    gAo.fillStyle = rad;
    gAo.fillRect(0, 0, 128, 128);
    const aoTex = new THREE.CanvasTexture(aoCanvas);
    aoTex.colorSpace = THREE.SRGBColorSpace;
    M.contactAO = new THREE.MeshBasicMaterial({
      map: aoTex,
      transparent: true,
      depthWrite: false,
    });

    // 15. Glowing / Accent Shared Materials
    M.diamondCrystal = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#06b6d4',
      emissiveIntensity: 1.15,
      roughness: 0.12,
      metalness: 0.45,
      envMapIntensity: 1.7,
    });

    M.torchFlame = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#ff9d2e',
      emissiveIntensity: 2.3,
      roughness: 0.2,
    });

    M.cloud = new THREE.MeshStandardMaterial({
      color: '#fffbf2',
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.72,
    });

    M.guideFrame = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });

    M.ironBody = new THREE.MeshStandardMaterial({
      color: '#dce4ee',
      roughness: 0.35,
      metalness: 0.65,
      envMapIntensity: 1.25,
    });

    M.titanBody = new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#b45309',
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.85,
      envMapIntensity: 1.5,
    });

    M.dragonBody = new THREE.MeshStandardMaterial({
      color: '#181426',
      emissive: '#3b0764',
      emissiveIntensity: 0.35,
      roughness: 0.36,
      metalness: 0.48,
      envMapIntensity: 1.2,
    });

    M.dragonWing = new THREE.MeshStandardMaterial({
      color: '#2d2542',
      emissive: '#581c87',
      emissiveIntensity: 0.25,
      roughness: 0.52,
      metalness: 0.22,
    });

    M.dragonGlow = new THREE.MeshStandardMaterial({
      color: '#f0abfc',
      emissive: '#d946ef',
      emissiveIntensity: 2.4,
      roughness: 0.12,
    });

    // Shared Geometries
    gfx.geos.box1 = new THREE.BoxGeometry(1, 1, 1);
    gfx.geos.plane1 = new THREE.PlaneGeometry(1, 1);
    gfx.geos.diamond = new THREE.OctahedronGeometry(0.28, 0);
    gfx.geos.shockRing = new THREE.RingGeometry(0.62, 0.95, 16);
  }

  // ===== BSL-SHADER GOLDEN-HOUR VOXEL SKY DOME =====
  function createSkyDomeMaterial(isEnv) {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uSunDir: { value: new THREE.Vector3(0.11, 0.035, -0.99).normalize() },
        uStorm: { value: 0.0 },
        uFever: { value: 0.0 },
        uTime: { value: 0.0 },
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
        'uniform float uStorm;',
        'uniform float uFever;',
        'uniform float uTime;',
        'varying vec3 vDir;',
        'void main() {',
        '  vec3 d = normalize(vDir);',
        '  // BSL-Shader Golden-Hour Sky Gradient (linear RGB values calibrated for ACES + sRGB!)',
        '  float h = clamp(d.y, -1.0, 1.0);',
        '  vec3 zenithDay  = vec3(0.035, 0.21, 0.68);',
        '  vec3 midDay     = vec3(0.12, 0.44, 0.88);',
        '  vec3 horizGold  = vec3(1.12, 0.68, 0.34);',
        '  vec3 lowSky     = vec3(0.18, 0.52, 0.82);',
        '  vec3 deepAbyss  = vec3(0.08, 0.26, 0.56);',
        '  // Warm golden-apricot band centered near horizon (h ~ -0.02..+0.06)',
        '  float horizBand = exp(-pow((h - 0.02) * 5.2, 2.0));',
        '  vec3 col = h >= 0.0',
        '    ? mix(midDay, zenithDay, smoothstep(0.04, 0.58, h))',
        '    : mix(lowSky, deepAbyss, smoothstep(-0.08, -0.68, h));',
        '  col = mix(col, horizGold, horizBand * 0.78);',
        '  // Subtle sunlit warm glow toward forward horizon (-Z)',
        '  float fwdWarm = pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(0.24, 0.0, -0.96))), 0.0), 3.0);',
        '  col += vec3(0.42, 0.22, 0.06) * fwdWarm * horizBand * (1.0 - uStorm * 0.85);',
        '  // Dramatic Void Storm Twilight Indigo-Purple Tint (<12s)',
        '  vec3 stormZen = vec3(0.03, 0.015, 0.12);',
        '  vec3 stormHor = vec3(0.28, 0.06, 0.42);',
        '  vec3 stormLow = vec3(0.05, 0.02, 0.16);',
        '  vec3 stormCol = h >= 0.0',
        '    ? mix(stormHor, stormZen, smoothstep(0.0, 0.45, h))',
        '    : mix(stormHor, stormLow, smoothstep(0.0, -0.55, h));',
        '  col = mix(col, stormCol, uStorm * 0.90);',
        '  // Huge Blocky Minecraft Golden Sun Disc + Sunlit Corona',
        '  vec3 sDir = normalize(uSunDir);',
        '  vec3 sRight = normalize(cross(vec3(0.0, 1.0, 0.0), sDir));',
        '  vec3 sUp = cross(sDir, sRight);',
        '  float sd = dot(d, sDir);',
        '  float sunGlow = pow(max(sd, 0.0), 9.0);',
        '  col += vec3(1.25, 0.72, 0.26) * sunGlow * (0.65 * (1.0 - uStorm * 0.75));',
        '  if (sd > 0.82) {',
        '    float du = abs(dot(d, sRight));',
        '    float dv = abs(dot(d, sUp));',
        '    float sq = max(du, dv);',
        '    float core = 1.0 - smoothstep(0.068, 0.078, sq);',
        '    float halo = 1.0 - smoothstep(0.072, 0.135, sq);',
        '    vec3 sunCol = mix(vec3(2.2, 1.65, 0.78), vec3(1.2, 0.35, 1.4), uStorm);',
        '    col = mix(col, sunCol * 0.85, halo * 0.46);',
        '    col = mix(col, sunCol * ' + (isEnv ? '1.25' : '1.45') + ', core);',
        '  }',
        '  // Subtle Rainbow Fever Golden-Prism Shimmer',
        '  if (uFever > 0.01) {',
        '    float wave = sin(d.x * 8.0 + d.y * 6.0 + uTime * 3.0) * 0.5 + 0.5;',
        '    vec3 prism = mix(vec3(0.85, 0.62, 0.20), vec3(0.55, 0.28, 0.85), wave);',
        '    col += prism * uFever * 0.22;',
        '  }',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });
  }

  // ===== 2-PASS CINEMATIC HDR BLOOM + ACES FILMIC POST-PROCESSING =====
  function createPostPipeline(renderer) {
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
      const bw = Math.max(2, Math.round(rw * BLOOM_SCALE));
      const bh = Math.max(2, Math.round(rh * BLOOM_SCALE));

      const sceneRT = new THREE.WebGLRenderTarget(rw, rh, {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        depthBuffer: true,
        samples: hasFloatFBO ? 2 : 0,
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

      const compositeMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tScene: { value: sceneRT.texture },
          tBloom: { value: bloomB.texture },
          uExposure: { value: 0.87 },
          uBloomStrength: { value: 0.25 },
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
          '  // Golden-sun / Sky-blue BSL Split-Tone Grading',
          '  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  vec3 skyCool = vec3(0.945, 0.985, 1.052);',
          '  vec3 sunWarm = vec3(1.045, 1.012, 0.948);',
          '  col *= mix(skyCool, sunWarm, smoothstep(0.20, 0.82, luma));',
          '  // Crisp micro-contrast + rich voxel vibrancy',
          '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.14);',
          '  float satL = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  col = clamp(mix(vec3(satL), col, 1.15), 0.0, 1.0);',
          '  vec2 p = vUv * 2.0 - 1.0;',
          '  float vig = 1.0 - 0.10 * smoothstep(0.50, 1.48, dot(p, p));',
          '  col *= vig;',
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

  // ===== 3D VOXEL ARCHIPELAGO BUILDERS =====
  function addVoxelBlock(parent, x, y, z, mat, sx = 1, sy = 1, sz = 1, castShadow = true, receiveShadow = true) {
    const m = new THREE.Mesh(gfx.geos.box1, mat);
    m.position.set(x, y, z);
    if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    parent.add(m);
    return m;
  }

  function buildVoxelInstancedBatch(parent, items, mat, castShadow = true, receiveShadow = true) {
    if (!items.length) return null;
    const inst = new THREE.InstancedMesh(gfx.geos.box1, mat, items.length);
    for (let i = 0; i < items.length; i++) {
      const b = items[i];
      _vPos.set(b[0], b[1], b[2]);
      _vScl.set(b[3], b[4], b[5]);
      _m4.compose(_vPos, _qId, _vScl);
      inst.setMatrixAt(i, _m4);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = castShadow;
    inst.receiveShadow = receiveShadow;
    inst.frustumCulled = false;
    parent.add(inst);
    return inst;
  }

  function addContactAO(parent, x, y, z, sx, sz) {
    const m = new THREE.Mesh(gfx.geos.plane1, gfx.mats.contactAO);
    m.rotation.x = -Math.PI * 0.5;
    m.position.set(x, y, z);
    m.scale.set(sx, sz, 1);
    parent.add(m);
    return m;
  }

  function buildPlayerIsland() {
    const g = new THREE.Group();
    const M = gfx.mats;
    const batches = {
      grassBlock: [],
      dirt: [],
      cobble: [],
      diamondOre: [],
      obsidian: [],
      oakLog: [],
    };
    const pushB = (key, x, y, z, sx = 1, sy = 1, sz = 1) => batches[key].push([x, y, z, sx, sy, sz]);

    // Top grassy platform (y = -0.5 -> top surface at y = 0)
    for (let x = -3; x <= 3; x++) {
      for (let z = 5; z <= 11; z++) {
        const dz = z - HOME_Z;
        if (Math.abs(x) === 3 && Math.abs(dz) === 3) continue;
        pushB('grassBlock', x, -0.5, z);
      }
    }

    // Stepped dirt layer (y = -1.5)
    for (let x = -2; x <= 2; x++) {
      for (let z = 6; z <= 10; z++) {
        const isEdgeOre = (x === 2 && z === 6) || (x === -2 && z === 7);
        pushB(isEdgeOre ? 'diamondOre' : 'dirt', x, -1.5, z);
      }
    }
    pushB('dirt', -3, -1.5, 8);
    pushB('cobble', 3, -1.5, 8);
    pushB('cobble', 0, -1.5, 5);

    // Cobblestone & Diamond Ore core (y = -2.5)
    for (let x = -1; x <= 1; x++) {
      for (let z = 7; z <= 9; z++) {
        const isOre = (x === 1 && z === 7);
        pushB(isOre ? 'diamondOre' : 'cobble', x, -2.5, z);
      }
    }
    pushB('cobble', 0, -2.5, 6);

    // Tapering Obsidian Bedrock Spire
    pushB('obsidian', 0, -3.5, 8);
    pushB('cobble', -1, -3.5, 8, 0.85, 0.8, 0.85);
    pushB('obsidian', 0, -4.35, 8, 0.72, 0.85, 0.72);

    // Pedestal under the Lucky OneBlock
    pushB('obsidian', BLOCK_POS.x, 0.08, BLOCK_POS.z, 2.08, 0.16, 2.08);
    addContactAO(g, BLOCK_POS.x, 0.17, BLOCK_POS.z, 2.35, 2.35);

    // Swaying Voxel Oak Tree trunk & canopy
    const tx = -2.55;
    const tz = 9.75;
    addContactAO(g, tx, 0.015, tz, 2.1, 2.1);
    pushB('oakLog', tx, 0.5, tz, 0.78, 1.0, 0.78);
    pushB('oakLog', tx, 1.5, tz, 0.78, 1.0, 0.78);
    pushB('oakLog', tx, 2.4, tz, 0.78, 0.85, 0.78);

    const canopy = new THREE.Group();
    canopy.position.set(tx, 2.7, tz);
    const leafItems = [];
    for (let cx = -1; cx <= 1; cx++) {
      for (let cz = -1; cz <= 1; cz++) {
        if (Math.abs(cx) === 1 && Math.abs(cz) === 1) {
          leafItems.push([cx * 0.86, 0.35, cz * 0.86, 0.88, 0.82, 0.88]);
        } else {
          leafItems.push([cx * 0.86, 0.45, cz * 0.86, 0.94, 0.94, 0.94]);
        }
      }
    }
    leafItems.push([0, 1.25, 0, 1.55, 0.88, 1.55]);
    leafItems.push([0.15, 1.9, -0.1, 0.92, 0.65, 0.92]);
    buildVoxelInstancedBatch(canopy, leafItems, M.oakLeaves, true, true);
    g.add(canopy);
    gfx.treeCanopy = canopy;

    // 2 Glowing Voxel Torches flanking bridge entrance
    const torchCoords = [[-2.45, 5.55], [2.45, 5.55]];
    gfx.torchFlames = [];
    for (let i = 0; i < torchCoords.length; i++) {
      const [px, pz] = torchCoords[i];
      pushB('oakLog', px, 0.42, pz, 0.22, 0.84, 0.22);
      const flame = new THREE.Mesh(gfx.geos.box1, M.torchFlame);
      flame.position.set(px, 0.96, pz);
      flame.scale.set(0.28, 0.30, 0.28);
      g.add(flame);
      gfx.torchFlames.push(flame);
    }

    // Corner decorative blocks
    pushB('cobble', 2.55, 0.22, 9.75, 0.68, 0.44, 0.68);
    pushB('diamondOre', 2.05, 0.18, 10.15, 0.52, 0.36, 0.52);

    buildVoxelInstancedBatch(g, batches.grassBlock, M.grassBlock, true, true);
    buildVoxelInstancedBatch(g, batches.dirt, M.dirt, true, true);
    buildVoxelInstancedBatch(g, batches.cobble, M.cobble, true, true);
    buildVoxelInstancedBatch(g, batches.diamondOre, M.diamondOre, true, true);
    buildVoxelInstancedBatch(g, batches.obsidian, M.obsidian, true, true);
    buildVoxelInstancedBatch(g, batches.oakLog, M.oakLog, true, true);

    gfx.scene.add(g);
    gfx.homeGroup = g;
  }

  function buildLuckyBlock() {
    const g = new THREE.Group();
    g.position.set(BLOCK_POS.x, BLOCK_POS.y, BLOCK_POS.z);

    // Main 3D Lucky Block Cube
    const cube = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.62, 1.62), gfx.mats.luckyGold);
    cube.castShadow = true;
    cube.receiveShadow = true;
    g.add(cube);
    gfx.luckyMesh = cube;

    // 3D Crack Stage Overlay Shell
    const crack = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.65, 1.65), gfx.mats.crackStages[0]);
    crack.visible = false;
    g.add(crack);
    gfx.crackMesh = crack;

    // Flat XZ Pedestal Halo Ring (rotated via parent Group.rotation.y!)
    const ringGroup = new THREE.Group();
    ringGroup.position.set(BLOCK_POS.x, 0.185, BLOCK_POS.z);
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.06, 1.30, 4), // Blocky diamond/square voxel halo!
      new THREE.MeshBasicMaterial({
        color: '#fde047',
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ringMesh.rotation.x = -Math.PI * 0.5;
    ringGroup.add(ringMesh);
    gfx.scene.add(ringGroup);
    gfx.luckyRingGroup = ringGroup;

    // Orbiting Rainbow Prism Cubes (visible on every 10th Rainbow Block!)
    const orbGroup = new THREE.Group();
    orbGroup.position.set(BLOCK_POS.x, BLOCK_POS.y, BLOCK_POS.z);
    const orbColors = ['#f43f5e', '#facc15', '#38bdf8', '#c084fc'];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const m = new THREE.Mesh(
        gfx.geos.box1,
        new THREE.MeshStandardMaterial({
          color: orbColors[i],
          emissive: orbColors[i],
          emissiveIntensity: 1.9,
          roughness: 0.15,
        })
      );
      m.scale.set(0.24, 0.24, 0.24);
      m.position.set(Math.cos(a) * 1.42, (i % 2 === 0 ? 0.35 : -0.35), Math.sin(a) * 1.42);
      orbGroup.add(m);
    }
    orbGroup.visible = false;
    gfx.scene.add(orbGroup);
    gfx.rainbowOrbitGroup = orbGroup;

    gfx.scene.add(g);
    gfx.luckyGroup = g;
  }

  function buildVoxelHero() {
    const root = new THREE.Group();
    root.position.set(HERO_HOME_POS.x, HERO_HOME_POS.y, HERO_HOME_POS.z);
    root.rotation.y = 1.12; // Angled toward Lucky Block

    addContactAO(root, 0, 0.02, 0, 1.25, 1.25);

    const armorMat = new THREE.MeshStandardMaterial({ color: '#a46434', roughness: 0.82, metalness: 0.1, envMapIntensity: 1.15 });
    const trimMat  = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.65, metalness: 0.25, envMapIntensity: 1.2 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#2b4c7e', roughness: 0.85, metalness: 0.04 });
    const skinMat  = new THREE.MeshStandardMaterial({ color: '#f1b990', roughness: 0.78, metalness: 0.02 });
    const hairMat  = new THREE.MeshStandardMaterial({ color: '#4b2c1a', roughness: 0.88, metalness: 0.02 });
    const bootMat  = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.78, metalness: 0.15 });

    // Articulated Legs
    const legL = new THREE.Group();
    legL.position.set(-0.18, 0.72, 0);
    addVoxelBlock(legL, 0, -0.32, 0, pantsMat, 0.30, 0.52, 0.32, true, true);
    addVoxelBlock(legL, 0, -0.62, 0.02, bootMat, 0.32, 0.20, 0.36, false, true);
    root.add(legL);

    const legR = new THREE.Group();
    legR.position.set(0.18, 0.72, 0);
    addVoxelBlock(legR, 0, -0.32, 0, pantsMat, 0.30, 0.52, 0.32, true, true);
    addVoxelBlock(legR, 0, -0.62, 0.02, bootMat, 0.32, 0.20, 0.36, false, true);
    root.add(legR);

    // Torso + Armor Chestplate
    const torso = new THREE.Group();
    torso.position.set(0, 1.12, 0);
    addVoxelBlock(torso, 0, 0, 0, armorMat, 0.72, 0.78, 0.42, true, true);
    addVoxelBlock(torso, 0, 0.08, 0.22, trimMat, 0.54, 0.38, 0.06, false, true);
    addVoxelBlock(torso, 0, -0.32, 0, trimMat, 0.74, 0.12, 0.45, false, true);
    root.add(torso);

    // Head + Helmet (single-mat head cube + crisp front face plane -> 3 draws vs 12!)
    const head = new THREE.Group();
    head.position.set(0, 1.82, 0);
    addVoxelBlock(head, 0, 0, 0, hairMat, 0.64, 0.64, 0.64, true, true);
    const facePlane = new THREE.Mesh(gfx.geos.plane1, gfx.mats.heroFace);
    facePlane.position.set(0, 0, 0.325);
    facePlane.scale.set(0.64, 0.64, 1);
    head.add(facePlane);
    addVoxelBlock(head, 0, 0.28, 0, armorMat, 0.70, 0.18, 0.70, false, true);
    addVoxelBlock(head, 0, 0.12, -0.32, armorMat, 0.70, 0.38, 0.08, false, true);
    addVoxelBlock(head, 0, 0.24, 0.33, trimMat, 0.46, 0.10, 0.08, false, true);
    root.add(head);

    // Left Arm
    const armL = new THREE.Group();
    armL.position.set(-0.52, 1.40, 0);
    addVoxelBlock(armL, 0, 0.02, 0, armorMat, 0.32, 0.26, 0.36, false, true);
    addVoxelBlock(armL, 0, -0.28, 0, skinMat, 0.26, 0.52, 0.26, true, true);
    root.add(armL);

    // Right Arm + Articulated 3D Voxel Pickaxe
    const armR = new THREE.Group();
    armR.position.set(0.52, 1.40, 0);
    addVoxelBlock(armR, 0, 0.02, 0, armorMat, 0.32, 0.26, 0.36, false, true);
    addVoxelBlock(armR, 0, -0.28, 0, skinMat, 0.26, 0.52, 0.26, true, true);

    const pick = new THREE.Group();
    pick.position.set(0.02, -0.46, 0.22);
    pick.rotation.x = 0.68;

    const handleMat = new THREE.MeshStandardMaterial({ color: '#7c4d25', roughness: 0.85 });
    const pickHeadMat = new THREE.MeshStandardMaterial({
      color: '#c68642',
      emissive: '#000000',
      emissiveIntensity: 0,
      roughness: 0.75,
      metalness: 0.1,
      envMapIntensity: 1.4,
    });

    addVoxelBlock(pick, 0, 0.44, 0, handleMat, 0.13, 1.18, 0.13, false, true);
    const pickInst = buildVoxelInstancedBatch(pick, [
      [0, 1.00, 0, 0.18, 0.20, 0.34],
      [0, 0.96, 0.28, 0.16, 0.18, 0.28],
      [0, 0.80, 0.48, 0.15, 0.24, 0.18],
      [0, 0.96, -0.28, 0.16, 0.18, 0.28],
      [0, 0.80, -0.48, 0.15, 0.24, 0.18],
    ], pickHeadMat, false, true);
    gfx.pickHeadMeshes = [pickInst];
    gfx.pickaxeGroup = pick;

    armR.add(pick);
    root.add(armR);

    gfx.scene.add(root);
    gfx.heroGroup = root;
    gfx.heroParts = { legL, legR, torso, head, armL, armR, armorMat, trimMat, pickHeadMat };
    syncHeroGearVisuals();
  }

  function syncHeroGearVisuals() {
    if (!gfx.heroParts) return;
    const pSpec = getPickaxeSpec();
    const aSpec = getArmorSpec();
    const hp = gfx.heroParts;

    hp.pickHeadMat.color.set(pSpec.headHex);
    hp.pickHeadMat.emissive.set(pSpec.emissive);
    hp.pickHeadMat.emissiveIntensity = pSpec.emInt;
    hp.pickHeadMat.metalness = pSpec.metal;
    hp.pickHeadMat.roughness = pSpec.rough;

    hp.armorMat.color.set(aSpec.color);
    hp.armorMat.metalness = aSpec.metal;
    hp.armorMat.roughness = aSpec.rough;
    hp.trimMat.color.set(aSpec.trim);
    hp.trimMat.metalness = clamp(aSpec.metal + 0.1, 0, 0.95);

    // Sync Hotbar Pickaxe & Armor SVG tint
    if (ui) {
      if (ui.pickSvgHeadA) ui.pickSvgHeadA.setAttribute('fill', pSpec.headHex);
      if (ui.pickSvgHeadB) ui.pickSvgHeadB.setAttribute('fill', pSpec.color);
      if (ui.pickSvgHeadC) ui.pickSvgHeadC.setAttribute('fill', pSpec.color);
      if (ui.armorSvgTop) ui.armorSvgTop.setAttribute('fill', aSpec.color);
      if (ui.armorSvgMid) ui.armorSvgMid.setAttribute('fill', aSpec.trim);
    }
  }

  function syncBridgeInstances() {
    if (!gfx.bridgePlankInst) return;
    let pCount = 0;
    let cCount = 0;
    let oCount = 0;
    let gCount = 0;
    for (let i = 0; i < BRIDGE_MAX; i++) {
      const z = BRIDGE_Z_START - i * BRIDGE_Z_STEP;
      if (i < state.bridgeTiles) {
        const pop = state.bridgePops[i] || 0;
        const u = 1 - pop;
        const sc = pop > 0 ? (1 + Math.sin(u * Math.PI) * 0.24) : 1;
        const baseY = -0.22 + (pop > 0 ? (1 - u) * 1.45 : 0);

        _vPos.set(-0.58 * sc, baseY, z);
        _vScl.set(1.12 * sc, 0.42 * sc, 2.24 * sc);
        _m4.compose(_vPos, _qId, _vScl);
        gfx.bridgePlankInst.setMatrixAt(pCount++, _m4);

        _vPos.set(0.58 * sc, baseY, z);
        _m4.compose(_vPos, _qId, _vScl);
        gfx.bridgePlankInst.setMatrixAt(pCount++, _m4);

        _vPos.set(-1.24 * sc, baseY + 0.16 * sc, z);
        _vScl.set(0.24 * sc, 0.34 * sc, 2.24 * sc);
        _m4.compose(_vPos, _qId, _vScl);
        gfx.bridgeCurbInst.setMatrixAt(cCount++, _m4);

        _vPos.set(1.24 * sc, baseY + 0.16 * sc, z);
        _m4.compose(_vPos, _qId, _vScl);
        gfx.bridgeCurbInst.setMatrixAt(cCount++, _m4);

        if (i % 2 === 1) {
          _vPos.set(-1.24 * sc, baseY + 0.56 * sc, z);
          _vScl.set(0.22 * sc, 0.52 * sc, 0.22 * sc);
          _m4.compose(_vPos, _qId, _vScl);
          gfx.bridgePostInst.setMatrixAt(oCount++, _m4);

          _vPos.set(1.24 * sc, baseY + 0.56 * sc, z);
          _m4.compose(_vPos, _qId, _vScl);
          gfx.bridgePostInst.setMatrixAt(oCount++, _m4);
        }
      } else {
        _vScl.set(2.15, 0.06, 0.14);
        _vPos.set(0, -0.05, z + 0.92);
        _m4.compose(_vPos, _qId, _vScl);
        gfx.bridgeGuidesInst.setMatrixAt(gCount++, _m4);

        _vPos.set(0, -0.05, z - 0.92);
        _m4.compose(_vPos, _qId, _vScl);
        gfx.bridgeGuidesInst.setMatrixAt(gCount++, _m4);

        _vScl.set(0.14, 0.06, 1.98);
        _vPos.set(-1.02, -0.05, z);
        _m4.compose(_vPos, _qId, _vScl);
        gfx.bridgeGuidesInst.setMatrixAt(gCount++, _m4);

        _vPos.set(1.02, -0.05, z);
        _m4.compose(_vPos, _qId, _vScl);
        gfx.bridgeGuidesInst.setMatrixAt(gCount++, _m4);
      }
    }
    gfx.bridgePlankInst.count = pCount;
    gfx.bridgeCurbInst.count = cCount;
    gfx.bridgePostInst.count = oCount;
    gfx.bridgeGuidesInst.count = gCount;
    gfx.bridgePlankInst.instanceMatrix.needsUpdate = true;
    gfx.bridgeCurbInst.instanceMatrix.needsUpdate = true;
    gfx.bridgePostInst.instanceMatrix.needsUpdate = true;
    gfx.bridgeGuidesInst.instanceMatrix.needsUpdate = true;
    gfx.bridgeDirty = false;
  }

  function buildSkyBridge() {
    const g = new THREE.Group();
    const M = gfx.mats;
    gfx.bridgeSlabs = [];
    gfx.bridgeGuides = [];

    const mkInst = (mat, cap, cast, recv) => {
      const im = new THREE.InstancedMesh(gfx.geos.box1, mat, cap);
      im.castShadow = cast;
      im.receiveShadow = recv;
      im.frustumCulled = false;
      im.count = 0;
      g.add(im);
      return im;
    };
    gfx.bridgePlankInst = mkInst(M.oakPlank, BRIDGE_MAX * 2, true, true);
    gfx.bridgeCurbInst = mkInst(M.cobble, BRIDGE_MAX * 2, true, true);
    gfx.bridgePostInst = mkInst(M.oakLog, BRIDGE_MAX, true, true);
    gfx.bridgeGuidesInst = mkInst(M.guideFrame, BRIDGE_MAX * 4, false, false);

    syncBridgeInstances();
    gfx.scene.add(g);
    gfx.bridgeGroup = g;
  }

  function buildEnemyFortress() {
    const g = new THREE.Group();
    const M = gfx.mats;
    gfx.enemyStoneMeshes = [];
    gfx.enemyBrazierFlames = [];
    const stoneItems = [];
    const obsItems = [];

    const addStone = (x, y, z, sx = 1, sy = 1, sz = 1) => stoneItems.push([x, y, z, sx, sy, sz]);

    // Fortress Main Deck (top at y = 0.25)
    for (let x = -3; x <= 3; x++) {
      for (let z = ENEMY_ISLAND_Z - 3; z <= ENEMY_ISLAND_Z + 3; z++) {
        if (Math.abs(x) === 3 && Math.abs(z - ENEMY_ISLAND_Z) === 3) continue;
        addStone(x, -0.25, z, 1, 1, 1);
      }
    }

    // Stepped Rocky Fortress Underside
    for (let x = -2; x <= 2; x++) {
      for (let z = ENEMY_ISLAND_Z - 2; z <= ENEMY_ISLAND_Z + 2; z++) {
        addStone(x, -1.25, z, 1, 1, 1);
      }
    }
    for (let x = -1; x <= 1; x++) {
      for (let z = ENEMY_ISLAND_Z - 1; z <= ENEMY_ISLAND_Z + 1; z++) {
        obsItems.push([x, -2.25, z, 1, 1, 1]);
      }
    }
    obsItems.push([0, -3.25, ENEMY_ISLAND_Z, 1.1, 1.1, 1.1]);

    // Fortress Crenellated Battlement Towers
    const towerXs = [-3, -1.5, 1.5, 3];
    for (let i = 0; i < towerXs.length; i++) {
      const tx = towerXs[i];
      const h = (Math.abs(tx) === 3) ? 2.4 : 1.75;
      addStone(tx, 0.25 + h * 0.5, ENEMY_ISLAND_Z - 2.6, 1.05, h, 1.05);
      addStone(tx, 0.25 + h + 0.22, ENEMY_ISLAND_Z - 2.6, 1.24, 0.34, 1.24);
    }
    addStone(0, 0.92, ENEMY_ISLAND_Z - 2.75, 5.8, 1.35, 0.72);
    addStone(-3.0, 0.78, ENEMY_ISLAND_Z - 0.6, 0.85, 1.05, 1.85);
    addStone( 3.0, 0.78, ENEMY_ISLAND_Z - 0.6, 0.85, 1.05, 1.85);

    // 2 Glowing Fortress Braziers flanking the Enemy Bed
    const brazierPos = [[-2.55, ENEMY_ISLAND_Z + 2.2], [2.55, ENEMY_ISLAND_Z + 2.2]];
    for (let i = 0; i < brazierPos.length; i++) {
      const [bx, bz] = brazierPos[i];
      obsItems.push([bx, 0.65, bz, 0.64, 0.8, 0.64]);
      const fl = new THREE.Mesh(
        gfx.geos.box1,
        new THREE.MeshStandardMaterial({
          color: '#fde047',
          emissive: '#ff6a1a',
          emissiveIntensity: 2.35,
          roughness: 0.2,
        })
      );
      fl.position.set(bx, 1.28, bz);
      fl.scale.set(0.44, 0.52, 0.44);
      g.add(fl);
      gfx.enemyBrazierFlames.push(fl);
    }

    gfx.enemyStoneInst = buildVoxelInstancedBatch(g, stoneItems, M.crimsonStone, true, true);
    buildVoxelInstancedBatch(g, obsItems, M.obsidian, true, true);

    // Iconic Big 3D Red Wool Bed
    const bed = new THREE.Group();
    bed.position.set(ENEMY_BED_POS.x, ENEMY_BED_POS.y, ENEMY_BED_POS.z);
    addContactAO(bed, 0, 0.02, 0, 3.4, 4.1);

    buildVoxelInstancedBatch(bed, [
      [-1.02, 0.22, -1.28, 0.30, 0.44, 0.30],
      [ 1.02, 0.22, -1.28, 0.30, 0.44, 0.30],
      [-1.02, 0.22,  1.28, 0.30, 0.44, 0.30],
      [ 1.02, 0.22,  1.28, 0.30, 0.44, 0.30],
      [0, 0.96, -1.36, 2.48, 0.92, 0.26],
    ], M.oakLog, true, true);
    addVoxelBlock(bed, 0, 0.46, 0, M.oakPlank, 2.38, 0.28, 2.95);
    addVoxelBlock(bed, 0, 0.86, -0.82, M.bedPillow, 2.18, 0.56, 0.86);
    const blanket = addVoxelBlock(bed, 0, 0.88, 0.42, M.bedBlanket, 2.26, 0.62, 1.98);
    gfx.bedBlanketMesh = blanket;

    const bedHalo = new THREE.Group();
    bedHalo.position.set(0, 0.05, 0);
    const haloRing = new THREE.Mesh(
      new THREE.RingGeometry(1.78, 2.04, 4),
      new THREE.MeshBasicMaterial({
        color: '#ef4444',
        transparent: true,
        opacity: 0.56,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    haloRing.rotation.x = -Math.PI * 0.5;
    bedHalo.add(haloRing);
    bed.add(bedHalo);
    gfx.bedHaloGroup = bedHalo;

    g.add(bed);
    gfx.bedGroup = bed;
    gfx.scene.add(g);
    gfx.enemyGroup = g;
  }

  function applyEnemyTierVisuals(spec) {
    const stoneMat = gfx.mats[spec.stoneKey] || gfx.mats.crimsonStone;
    if (gfx.enemyStoneInst) gfx.enemyStoneInst.material = stoneMat;
    if (gfx.bedBlanketMesh) {
      gfx.bedBlanketMesh.material.color.set(spec.tier === 1 ? '#ffffff' : spec.bedColor);
    }
    for (let i = 0; i < gfx.enemyBrazierFlames.length; i++) {
      gfx.enemyBrazierFlames[i].material.emissive.set(spec.brazierColor);
    }
  }

  function buildScenicSkyArchipelago() {
    const M = gfx.mats;
    const isletDefs = [
      { x: -10.5, y: 2.2,  z: -24, s: 1.05, tree: true },
      { x:  10.8, y: 3.4,  z: -27, s: 1.15, tree: true },
      { x: -16.5, y: 6.2,  z: -40, s: 1.55, tree: true },
      { x:  15.2, y: 5.5,  z: -42, s: 1.48, tree: false },
      { x:  -7.8, y: -3.2, z: -6,  s: 0.78, tree: false },
      { x:   8.4, y: -2.4, z: -5,  s: 0.86, tree: true },
      { x:  -5.5, y: 7.4,  z: -52, s: 1.65, tree: true },
      { x:   7.5, y: 1.6,  z: -36, s: 1.10, tree: false },
    ];
    gfx.bgIslets = isletDefs.map((d, i) => ({ x: d.x, baseY: d.y, curY: d.y, z: d.z, s: d.s, phase: i * 1.1 }));
    const matKeys = ['grassBlock', 'dirt', 'cobble', 'oakLog', 'oakLeaves', 'diamondOre'];
    const byKey = Object.create(null);
    for (const k of matKeys) byKey[k] = [];
    for (let i = 0; i < isletDefs.length; i++) {
      const d = isletDefs[i];
      byKey.grassBlock.push({ i, lx: 0, ly: 0, lz: 0, sx: 2.8, sy: 0.85, sz: 2.8 });
      byKey.dirt.push({ i, lx: 0, ly: -0.9, lz: 0, sx: 2.0, sy: 0.95, sz: 2.0 });
      byKey.cobble.push({ i, lx: 0, ly: -1.85, lz: 0, sx: 1.1, sy: 1.0, sz: 1.1 });
      if (d.tree) {
        byKey.oakLog.push({ i, lx: 0.3, ly: 1.1, lz: -0.2, sx: 0.45, sy: 1.35, sz: 0.45 });
        byKey.oakLeaves.push({ i, lx: 0.3, ly: 2.1, lz: -0.2, sx: 1.75, sy: 1.25, sz: 1.75 });
      } else {
        byKey.diamondOre.push({ i, lx: -0.3, ly: 0.8, lz: 0.2, sx: 0.8, sy: 0.8, sz: 0.8 });
      }
    }
    gfx.bgIsletBatches = [];
    for (const k of matKeys) {
      const entries = byKey[k];
      if (!entries.length) continue;
      const inst = new THREE.InstancedMesh(gfx.geos.box1, M[k], entries.length);
      inst.castShadow = false;
      inst.receiveShadow = false;
      inst.frustumCulled = false;
      gfx.scene.add(inst);
      gfx.bgIsletBatches.push({ inst, entries });
    }

    // 18 Volumetric Voxel Clouds batched into 1 single InstancedMesh (54 cubes -> 1 draw!)
    const cloudDefs = [
      { x: -8.5, y: -6.5, z: -12, w: 6.4, d: 3.8 },
      { x:  6.8, y: -7.2, z: -6,  w: 7.2, d: 4.2 },
      { x: -2.0, y: -9.0, z: -24, w: 8.8, d: 4.6 },
      { x: 11.5, y: -6.2, z: -20, w: 6.8, d: 3.6 },
      { x: -13.5,y: -8.0, z: -2,  w: 6.5, d: 3.8 },
      { x:  3.2, y: -8.5, z:  4,  w: 7.6, d: 4.0 },
      { x: -9.2, y: -10.2,z: -32, w: 9.2, d: 4.8 },
      { x:  9.4, y: -9.5, z: -34, w: 8.6, d: 4.4 },
      { x: -18.0,y: -7.5, z: -18, w: 7.4, d: 4.0 },
      { x: 18.5, y: -8.2, z: -14, w: 7.8, d: 4.2 },
      { x: -12.0,y:  4.2, z: -48, w: 9.6, d: 4.2 },
      { x:  14.0,y:  5.8, z: -54, w: 10.2,d: 4.5 },
      { x:  -1.5,y:  8.5, z: -60, w: 11.0,d: 4.6 },
      { x: -16.5,y: 11.2, z: -58, w: 8.8, d: 4.0 },
      { x:  10.2,y: 11.8, z: -64, w: 9.4, d: 4.2 },
      { x: -24.0,y:  2.0, z: -38, w: 8.4, d: 4.0 },
      { x:  24.0,y:  3.2, z: -40, w: 8.6, d: 4.0 },
      { x:   0.0,y: -5.8, z: -14, w: 5.8, d: 3.4 },
    ];
    gfx.clouds = cloudDefs.map(cd => ({
      x: cd.x, y: cd.y, z: cd.z, w: cd.w, d: cd.d,
      speed: randRange(0.35, 0.95),
      wrapX: 34,
    }));
    const cloudInst = new THREE.InstancedMesh(gfx.geos.box1, M.cloud, cloudDefs.length * 3);
    cloudInst.castShadow = false;
    cloudInst.receiveShadow = false;
    cloudInst.frustumCulled = false;
    gfx.scene.add(cloudInst);
    gfx.cloudInst = cloudInst;
    syncScenicSkyInstances(0);
  }

  function syncScenicSkyInstances(t) {
    for (let i = 0; i < gfx.bgIslets.length; i++) {
      const bi = gfx.bgIslets[i];
      bi.curY = bi.baseY + Math.sin(t * 0.75 + bi.phase) * 0.35;
    }
    for (let b = 0; b < gfx.bgIsletBatches.length; b++) {
      const batch = gfx.bgIsletBatches[b];
      const entries = batch.entries;
      for (let j = 0; j < entries.length; j++) {
        const e = entries[j];
        const bi = gfx.bgIslets[e.i];
        _vPos.set(bi.x + e.lx * bi.s, bi.curY + e.ly * bi.s, bi.z + e.lz * bi.s);
        _vScl.set(e.sx * bi.s, e.sy * bi.s, e.sz * bi.s);
        _m4.compose(_vPos, _qId, _vScl);
        batch.inst.setMatrixAt(j, _m4);
      }
      batch.inst.instanceMatrix.needsUpdate = true;
    }
    if (gfx.cloudInst) {
      let idx = 0;
      for (let i = 0; i < gfx.clouds.length; i++) {
        const c = gfx.clouds[i];
        _vPos.set(c.x, c.y, c.z);
        _vScl.set(c.w, 1.05, c.d);
        _m4.compose(_vPos, _qId, _vScl);
        gfx.cloudInst.setMatrixAt(idx++, _m4);

        _vPos.set(c.x + c.w * 0.24, c.y + 0.58, c.z + c.d * 0.12);
        _vScl.set(c.w * 0.54, 0.76, c.d * 0.62);
        _m4.compose(_vPos, _qId, _vScl);
        gfx.cloudInst.setMatrixAt(idx++, _m4);

        _vPos.set(c.x - c.w * 0.26, c.y - 0.18, c.z - c.d * 0.16);
        _vScl.set(c.w * 0.46, 0.68, c.d * 0.56);
        _m4.compose(_vPos, _qId, _vScl);
        gfx.cloudInst.setMatrixAt(idx++, _m4);
      }
      gfx.cloudInst.instanceMatrix.needsUpdate = true;
    }
  }

  // ===== DYNAMIC 3D ENTITY MESH FACTORIES =====
  function createTntMesh() {
    const g = new THREE.Group();
    const sideMat = gfx.mats.tntSide.clone();
    const topMat = gfx.mats.tntTop.clone();
    const cube = new THREE.Mesh(gfx.geos.box1, sideMat);
    cube.scale.set(1.06, 1.06, 1.06);
    cube.castShadow = true;
    g.add(cube);
    const topCap = new THREE.Mesh(gfx.geos.plane1, topMat);
    topCap.rotation.x = -Math.PI * 0.5;
    topCap.position.set(0, 0.535, 0);
    topCap.scale.set(1.06, 1.06, 1);
    g.add(topCap);

    const fuse = new THREE.Mesh(
      gfx.geos.box1,
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#ff7b00', emissiveIntensity: 2.6 })
    );
    fuse.scale.set(0.20, 0.34, 0.20);
    fuse.position.set(0, 0.68, 0);
    g.add(fuse);

    return { group: g, cube, fuse, bodyMats: [sideMat, topMat] };
  }

  function createCreeperMesh() {
    const g = new THREE.Group();
    const M = gfx.mats;
    addContactAO(g, 0, 0.02, 0, 1.15, 1.15);
    const bodyMat = M.creeperBody.clone();
    const faceMat = M.creeperFace.clone();

    const f1 = addVoxelBlock(g, -0.22, 0.24,  0.22, bodyMat, 0.28, 0.48, 0.28, false, true);
    const f2 = addVoxelBlock(g,  0.22, 0.24,  0.22, bodyMat, 0.28, 0.48, 0.28, false, true);
    const f3 = addVoxelBlock(g, -0.22, 0.24, -0.22, bodyMat, 0.28, 0.48, 0.28, false, true);
    const f4 = addVoxelBlock(g,  0.22, 0.24, -0.22, bodyMat, 0.28, 0.48, 0.28, false, true);
    addVoxelBlock(g, 0, 0.90, 0, bodyMat, 0.56, 0.92, 0.38, true, true);
    addVoxelBlock(g, 0, 1.66, 0, bodyMat, 0.62, 0.62, 0.62, false, true);
    const face = new THREE.Mesh(gfx.geos.plane1, faceMat);
    face.position.set(0, 1.66, 0.315);
    face.scale.set(0.62, 0.62, 1);
    g.add(face);

    return { group: g, bodyMat, faceMat, legs: [f1, f2, f3, f4] };
  }

  function createSkeletonMesh(isWither) {
    const g = new THREE.Group();
    const M = gfx.mats;
    addContactAO(g, 0, 0.02, 0, 1.1, 1.1);
    const boneMat = new THREE.MeshStandardMaterial({
      color: isWither ? '#27272a' : '#e2e8f0',
      roughness: isWither ? 0.48 : 0.68,
      metalness: isWither ? 0.35 : 0.08,
    });
    const legL = addVoxelBlock(g, -0.16, 0.38, 0, boneMat, 0.16, 0.76, 0.16, false, true);
    const legR = addVoxelBlock(g,  0.16, 0.38, 0, boneMat, 0.16, 0.76, 0.16, false, true);
    addVoxelBlock(g, 0, 1.06, 0, boneMat, 0.48, 0.68, 0.26, true, true);
    const armL = addVoxelBlock(g, -0.34, 1.14, 0.16, boneMat, 0.15, 0.15, 0.62, false, true);
    const armR = addVoxelBlock(g,  0.34, 1.14, 0.16, boneMat, 0.15, 0.15, 0.62, false, true);
    if (isWither) {
      const swordMat = new THREE.MeshStandardMaterial({ color: '#a855f7', emissive: '#7e22ce', emissiveIntensity: 1.0, metalness: 0.7, roughness: 0.2 });
      addVoxelBlock(g, 0.36, 1.38, 0.48, swordMat, 0.10, 0.92, 0.14, false, true);
    } else {
      addVoxelBlock(g, 0.34, 1.18, 0.52, M.oakLog, 0.10, 0.78, 0.10, false, true);
    }
    const faceMat = isWither ? M.witherFace : M.skeletonFace;
    addVoxelBlock(g, 0, 1.68, 0, boneMat, 0.56, 0.56, 0.56, false, true);
    const face = new THREE.Mesh(gfx.geos.plane1, faceMat);
    face.position.set(0, 1.68, 0.285);
    face.scale.set(0.56, 0.56, 1);
    g.add(face);

    if (isWither) g.scale.setScalar(1.22);
    return { group: g, boneMat, legL, legR, armL, armR };
  }

  function createIronGolemMesh(isTitan) {
    const g = new THREE.Group();
    const M = gfx.mats;
    addContactAO(g, 0, 0.02, 0, isTitan ? 2.2 : 1.7, isTitan ? 2.2 : 1.7);
    const bodyMat = isTitan ? M.titanBody : M.ironBody;
    const plateMat = new THREE.MeshStandardMaterial({
      color: isTitan ? '#ca8a04' : '#7b8794',
      roughness: 0.42,
      metalness: 0.72,
    });
    const vineMat = new THREE.MeshStandardMaterial({ color: isTitan ? '#38bdf8' : '#22c55e', roughness: 0.65 });

    const legL = addVoxelBlock(g, -0.34, 0.48, 0, bodyMat, 0.36, 0.96, 0.42, false, true);
    const legR = addVoxelBlock(g,  0.34, 0.48, 0, bodyMat, 0.36, 0.96, 0.42, false, true);
    addVoxelBlock(g, 0, 1.46, 0, bodyMat, 1.36, 1.08, 0.72, true, true);
    buildVoxelInstancedBatch(g, [
      [0, 1.02, 0, 0.92, 0.28, 0.64],
      [0, 1.88, -0.34, 1.22, 0.22, 0.10],
    ], plateMat, false, true);
    buildVoxelInstancedBatch(g, [
      [-0.36, 1.46, -0.37, 0.28, 0.56, 0.06],
      [ 0.22, 1.60, -0.37, 0.36, 0.28, 0.06],
      [ 0.28, 1.56,  0.37, 0.42, 0.46, 0.06],
    ], vineMat, false, true);
    const armL = new THREE.Group();
    armL.position.set(-0.90, 1.82, 0);
    addVoxelBlock(armL, 0, -0.58, 0, bodyMat, 0.38, 1.34, 0.42, false, true);
    addVoxelBlock(armL, 0, -0.96, 0, plateMat, 0.42, 0.32, 0.46, false, true);
    g.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.90, 1.82, 0);
    addVoxelBlock(armR, 0, -0.58, 0, bodyMat, 0.38, 1.34, 0.42, false, true);
    addVoxelBlock(armR, 0, -0.96, 0, plateMat, 0.42, 0.32, 0.46, false, true);
    g.add(armR);

    addVoxelBlock(g, 0, 2.28, 0.14, bodyMat, 0.64, 0.68, 0.62, false, true);
    const face = new THREE.Mesh(gfx.geos.plane1, M.golemFace);
    face.position.set(0, 2.28, 0.455);
    face.scale.set(0.64, 0.68, 1);
    g.add(face);

    if (isTitan) g.scale.setScalar(1.32);
    else g.scale.setScalar(0.95);
    return { group: g, legL, legR, armL, armR };
  }

  function createEnderDragonMesh() {
    const g = new THREE.Group();
    const M = gfx.mats;

    // Long Obsidian Torso + Spine Ridges
    addVoxelBlock(g, 0, 0, 0, M.dragonBody, 1.6, 1.25, 3.6);
    for (let i = 0; i < 3; i++) {
      addVoxelBlock(g, 0, 0.82, -1.0 + i * 1.0, M.dragonGlow, 0.24, 0.42, 0.42);
    }

    // Neck + Horned Dragon Head + Glowing Magenta Eyes
    const head = new THREE.Group();
    head.position.set(0, 0.35, 2.45);
    addVoxelBlock(head, 0, -0.1, -0.55, M.dragonBody, 0.88, 0.82, 1.25);
    addVoxelBlock(head, 0, 0.06, 0.48, M.dragonBody, 1.12, 0.96, 1.28);
    addVoxelBlock(head, 0, -0.12, 1.32, M.dragonBody, 0.88, 0.56, 0.86); // Snout
    addVoxelBlock(head, -0.44, 0.18, 0.92, M.dragonGlow, 0.28, 0.20, 0.24); // Eye L
    addVoxelBlock(head,  0.44, 0.18, 0.92, M.dragonGlow, 0.28, 0.20, 0.24); // Eye R
    addVoxelBlock(head, -0.34, 0.72, 0.22, M.dragonWing, 0.22, 0.55, 0.24); // Horn L
    addVoxelBlock(head,  0.34, 0.72, 0.22, M.dragonWing, 0.22, 0.55, 0.24); // Horn R
    g.add(head);

    // Articulated Flapping Blocky Wings
    const wingL = new THREE.Group();
    wingL.position.set(-0.82, 0.26, 0.3);
    addVoxelBlock(wingL, -1.75, 0, 0.1, M.dragonBody, 3.5, 0.26, 0.42);
    addVoxelBlock(wingL, -2.05, -0.06, -0.75, M.dragonWing, 3.8, 0.14, 1.65);
    addVoxelBlock(wingL, -4.45, -0.08, -0.45, M.dragonWing, 2.4, 0.12, 1.25);
    g.add(wingL);

    const wingR = new THREE.Group();
    wingR.position.set(0.82, 0.26, 0.3);
    addVoxelBlock(wingR, 1.75, 0, 0.1, M.dragonBody, 3.5, 0.26, 0.42);
    addVoxelBlock(wingR, 2.05, -0.06, -0.75, M.dragonWing, 3.8, 0.14, 1.65);
    addVoxelBlock(wingR, 4.45, -0.08, -0.45, M.dragonWing, 2.4, 0.12, 1.25);
    g.add(wingR);

    // Articulated Spiked Tail
    const tail = new THREE.Group();
    tail.position.set(0, 0.05, -2.0);
    for (let i = 0; i < 4; i++) {
      const sz = 0.76 - i * 0.12;
      addVoxelBlock(tail, 0, 0, -0.45 - i * 0.85, M.dragonBody, sz, sz * 0.85, 0.78);
      addVoxelBlock(tail, 0, sz * 0.55, -0.45 - i * 0.85, M.dragonGlow, 0.16, 0.28, 0.28);
    }
    g.add(tail);

    return { group: g, wingL, wingR, tail, head };
  }

  // ===== INITIALIZE THREE.JS SCENE =====
  function initThreeScene() {
    buildVoxelMaterials();

    const renderer = new THREE.WebGLRenderer({
      canvas: ui.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
    gfx.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#7bc9ff');
    scene.fog = new THREE.FogExp2('#bfe9ff', 0.0048);
    gfx.scene = scene;

    // 1. Golden-Hour BSL Sky Dome + PMREMGenerator IBL (`scene.environment`)
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), createSkyDomeMaterial(true)));
      const envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch (_) {}

    gfx.skyMat = createSkyDomeMaterial(false);
    gfx.skyDome = new THREE.Mesh(new THREE.SphereGeometry(210, 28, 18), gfx.skyMat);
    scene.add(gfx.skyDome);

    const camera = new THREE.PerspectiveCamera(45, viewW / Math.max(1, viewH), 0.5, 280);
    camera.position.set(1.8, 10.6, 22.8);
    camera.lookAt(0, 1.6, -6.5);
    gfx.camera = camera;

    // 2. Crisp Golden-Hour 3-Point Voxel Lighting
    const hemi = new THREE.HemisphereLight('#f0f9ff', '#7aa9d6', 1.12);
    scene.add(hemi);
    gfx.hemiLight = hemi;

    const sun = new THREE.DirectionalLight('#fff2d6', 1.75);
    sun.position.set(17, 29, 15);
    sun.target.position.set(0, 0, -5);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 6;
    sun.shadow.camera.far = 92;
    sun.shadow.camera.left = -22;
    sun.shadow.camera.right = 22;
    sun.shadow.camera.top = 24;
    sun.shadow.camera.bottom = -22;
    sun.shadow.bias = -0.00045;
    sun.shadow.normalBias = 0.032;
    scene.add(sun);
    scene.add(sun.target);
    gfx.sunLight = sun;

    // Cool turquoise sky rim fill
    const rim = new THREE.DirectionalLight('#38bdf8', 0.52);
    rim.position.set(-20, 14, -22);
    scene.add(rim);

    // Home Island Warm Torch & Lucky Block Point Lights
    const torchLight = new THREE.PointLight('#ffaa44', 1.35, 12);
    torchLight.position.set(0, 1.6, 5.8);
    scene.add(torchLight);
    gfx.torchLight = torchLight;

    const blockLight = new THREE.PointLight('#fde047', 1.15, 9);
    blockLight.position.set(BLOCK_POS.x, BLOCK_POS.y + 1.3, BLOCK_POS.z);
    scene.add(blockLight);
    gfx.blockLight = blockLight;

    // 3. Build World Islands, Hero, Sky Bridge, Enemy Fortress, Clouds
    buildPlayerIsland();
    buildLuckyBlock();
    buildVoxelHero();
    buildSkyBridge();
    buildEnemyFortress();
    buildScenicSkyArchipelago();

    gfx.entityGroup = new THREE.Group();
    scene.add(gfx.entityGroup);
    gfx.fxGroup = new THREE.Group();
    scene.add(gfx.fxGroup);

    const debrisMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42 });
    gfx.debrisInst = new THREE.InstancedMesh(gfx.geos.box1, debrisMat, 72);
    gfx.debrisInst.castShadow = false;
    gfx.debrisInst.receiveShadow = false;
    gfx.debrisInst.frustumCulled = false;
    gfx.debrisInst.count = 0;
    gfx.fxGroup.add(gfx.debrisInst);

    // 4. 2-Pass HDR Bloom + ACES Post Pipeline + full shader pre-warm (including instanced color & cracks)
    resizeViewport();
    gfx.post = createPostPipeline(renderer);
    try {
      if (gfx.debrisInst) {
        _cTmp.setHex(0xffffff);
        gfx.debrisInst.setColorAt(0, _cTmp);
        gfx.debrisInst.count = 1;
      }
      if (gfx.crackMesh) gfx.crackMesh.visible = true;
      renderer.compile(scene, camera);
      if (gfx.debrisInst) gfx.debrisInst.count = 0;
      if (gfx.crackMesh) gfx.crackMesh.visible = false;
    } catch (_) {}
  }

  function resizeViewport() {
    viewW = Math.max(320, document.body.clientWidth || window.innerWidth || 720);
    viewH = Math.max(480, document.body.clientHeight || window.innerHeight || 1280);
    fxDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

    if (ui && ui.fxCanvas) {
      ui.fxCanvas.width = Math.round(viewW * fxDpr);
      ui.fxCanvas.height = Math.round(viewH * fxDpr);
    }

    if (gfx.renderer && gfx.camera) {
      gfx.renderer.setPixelRatio(fxDpr);
      gfx.renderer.setSize(viewW, viewH, false);
      const aspect = viewW / Math.max(1, viewH);
      gfx.camera.aspect = aspect;
      gfx.camera.fov = aspect < 0.54 ? 48 : (aspect > 0.85 ? 41 : 45);
      gfx.camera.updateProjectionMatrix();

      if (gfx.post && gfx.post.enabled) {
        const rw = Math.max(2, Math.round(viewW * fxDpr));
        const rh = Math.max(2, Math.round(viewH * fxDpr));
        const bw = Math.max(2, Math.round(rw * BLOOM_SCALE));
        const bh = Math.max(2, Math.round(rh * BLOOM_SCALE));
        gfx.post.sceneRT.setSize(rw, rh);
        gfx.post.bloomA.setSize(bw, bh);
        gfx.post.bloomB.setSize(bw, bh);
        gfx.post.brightBlurHMat.uniforms.uTexel.value.set(1.45 / bw, 0.0);
        gfx.post.blurVMat.uniforms.uTexel.value.set(0.0, 1.45 / bh);
      }
    }
  }

  function worldToScreen(wx, wy, wz) {
    gfx.projVec.set(wx, wy, wz).project(gfx.camera);
    return {
      x: (gfx.projVec.x * 0.5 + 0.5) * viewW,
      y: (-gfx.projVec.y * 0.5 + 0.5) * viewH,
      visible: gfx.projVec.z < 1.0,
    };
  }

  // ===== 3D PARTICLES, SHOCKWAVES, DIAMONDS & FLOATING TEXT =====
  function spawnVoxelDebris(wx, wy, wz, count, colors, speed = 5.5, scale = 0.22) {
    for (let i = 0; i < count; i++) {
      if (state.debris.length >= 72) state.debris.shift();
      const col = colors[i % colors.length];
      const isGlow = col === '#fde047' || col === '#ff7b00' || col === '#38bdf8' || col === '#e879f9';
      const s = scale * randRange(0.65, 1.35);
      const ang = randRange(0, Math.PI * 2);
      const spd = randRange(speed * 0.45, speed * 1.15);
      state.debris.push({
        x: wx + randRange(-0.4, 0.4),
        y: wy + randRange(-0.2, 0.4),
        z: wz + randRange(-0.4, 0.4),
        vx: Math.cos(ang) * spd,
        vy: randRange(speed * 0.65, speed * 1.4),
        vz: Math.sin(ang) * spd,
        rotX: 0,
        rotY: 0,
        rx: randRange(-9, 9),
        ry: randRange(-9, 9),
        baseScale: s,
        col,
        isGlow,
        life: randRange(0.45, 0.92),
        maxLife: 0.92,
      });
    }
  }

  function spawnShockwave(wx, wy, wz, color, maxScale = 4.5, dur = 0.42) {
    const grp = new THREE.Group();
    grp.position.set(wx, wy, wz);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(gfx.geos.shockRing, mat);
    ring.rotation.x = -Math.PI * 0.5;
    grp.add(ring);
    gfx.fxGroup.add(grp);
    state.shockwaves.push({ group: grp, mat, age: 0, dur, maxScale });
  }

  function spawn3DDiamonds(wx, wy, wz, count, totalCash) {
    const perGem = Math.max(1, Math.round(totalCash / Math.max(1, count)));
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(gfx.geos.diamond, gfx.mats.diamondCrystal);
      m.position.set(wx + randRange(-0.3, 0.3), wy + 0.4, wz + randRange(-0.3, 0.3));
      m.castShadow = false;
      gfx.fxGroup.add(m);
      const ang = randRange(0, Math.PI * 2);
      const spd = randRange(2.4, 5.2);
      state.diamonds.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: randRange(4.8, 7.6),
        vz: Math.sin(ang) * spd,
        age: 0,
        collectAt: randRange(0.42, 0.72),
        cashVal: i === count - 1 ? Math.max(1, totalCash - perGem * (count - 1)) : perGem,
      });
    }
  }

  function addFloatingText(wx, wy, wz, text, color = '#ffffff', size = 20) {
    state.floatingTexts.push({
      wx, wy, wz,
      text,
      color,
      size,
      age: 0,
      dur: 0.95,
    });
  }

  function pushToast(text, style = '') {
    if (!ui || !ui.toastStack) return;
    const el = document.createElement('div');
    el.className = `toast-item${style ? ' ' + style : ''}`;
    el.textContent = text;
    ui.toastStack.appendChild(el);
    while (ui.toastStack.children.length > 2) {
      ui.toastStack.removeChild(ui.toastStack.firstChild);
    }
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1850);
  }

  // ===== ECONOMY, QUESTS & PROGRESSION =====
  function grantCash(amount, srcWx, srcWy, srcWz, spawnGems = false) {
    const amt = Math.max(1, Math.round(amount));
    if (spawnGems && srcWx !== undefined) {
      spawn3DDiamonds(srcWx, srcWy, srcWz, clamp(Math.round(amt / 40), 4, 12), amt);
      return;
    }
    state.cash += amt;
    state.runWealth += amt;
    state.cashPunch = 0.22;
    if (state.runWealth > state.bestScore) {
      state.bestScore = state.runWealth;
      try { lib.addPlayerScoreToLeaderboard?.(Math.floor(state.bestScore)); } catch (_) {}
    }
    markSaveDirty(false);
    state.hudDirty = true;
  }

  function advanceQuest(type, delta) {
    const q = getActiveQuest();
    if (!q || q.type !== type) return;
    state.questProgress += delta;
    if (state.questProgress >= q.target) {
      const reward = Math.round(q.reward * getTierSpec(state.islandTier).cashMult);
      grantCash(reward, BLOCK_POS.x, BLOCK_POS.y + 0.8, BLOCK_POS.z, true);
      SFX.upgrade();
      hapticMedium();
      pushToast(`GOAL CLEAR · +${formatMoney(reward)}`, 'cyan');
      state.questIndex++;
      state.questProgress = 0;
    }
    state.hudDirty = true;
  }

  function addBridgeSlabs(count) {
    const added = Math.min(count, BRIDGE_MAX - state.bridgeTiles);
    if (added <= 0) return 0;
    for (let k = 0; k < added; k++) {
      const idx = state.bridgeTiles;
      state.bridgeTiles++;
      state.bridgePops[idx] = 1.0;
      const z = BRIDGE_Z_START - idx * BRIDGE_Z_STEP;
      spawnVoxelDebris(0, 0.2, z, 8, ['#dca965', '#be8c4b', '#a4aab3'], 3.6, 0.18);
    }
    gfx.bridgeDirty = true;
    syncBridgeInstances();
    SFX.bridgeSnap();
    hapticLight();
    state.raidCharge = clamp(state.raidCharge + added * 11, 0, 100);
    advanceQuest('bridge', added);
    addFloatingText(0, 1.4, BRIDGE_Z_START - (state.bridgeTiles - 1) * BRIDGE_Z_STEP, `BRIDGE +${added}`, '#fde047', 22);
    if (state.bridgeTiles >= BRIDGE_MAX) {
      pushToast('SKY BRIDGE COMPLETE · RAID READY!', 'gold');
    }
    state.hudDirty = true;
    return added;
  }

  function removeBridgeSlabs(count) {
    const removed = Math.min(count, Math.max(0, state.bridgeTiles - 1));
    for (let k = 0; k < removed; k++) {
      state.bridgeTiles--;
      const idx = state.bridgeTiles;
      state.bridgePops[idx] = 0;
      const z = BRIDGE_Z_START - idx * BRIDGE_Z_STEP;
      spawnVoxelDebris(0, 0.1, z, 10, ['#be8c4b', '#6e4921', '#ef4444'], 5.2, 0.22);
    }
    if (removed > 0) {
      gfx.bridgeDirty = true;
      syncBridgeInstances();
    }
    state.hudDirty = true;
    return removed;
  }

  // ===== COMBAT: TNT, AMBUSHES, IRON GOLEMS, DEFENDERS, DRAGON, RAID =====
  function spawnLiveTnt() {
    if (state.tnts.length >= 2) return null;
    const slotX = state.tnts.length === 0 ? 1.82 : -1.95;
    const slotZ = state.tnts.length === 0 ? 7.15 : 6.25;
    const meshData = createTntMesh();
    meshData.group.position.set(BLOCK_POS.x, BLOCK_POS.y + 0.6, BLOCK_POS.z);
    gfx.entityGroup.add(meshData.group);

    const tnt = {
      id: Math.random(),
      meshData,
      x: BLOCK_POS.x,
      y: BLOCK_POS.y + 0.6,
      z: BLOCK_POS.z,
      targetX: slotX,
      targetZ: slotZ,
      popT: 0,
      fuse: 1.55,
      maxFuse: 1.55,
      sparkAccum: 0,
    };
    state.tnts.push(tnt);
    SFX.tone('sawtooth', 320, 480, 0.12, 0.08);
    hapticMedium();
    pushToast('LIVE TNT · TAP TO PUNT!', 'danger');
    return tnt;
  }

  function puntTnt(tnt) {
    const idx = state.tnts.indexOf(tnt);
    if (idx === -1) return false;
    state.tnts.splice(idx, 1);

    state.puntedTnts.push({
      meshData: tnt.meshData,
      startX: tnt.x,
      startY: tnt.y,
      startZ: tnt.z,
      targetX: ENEMY_BED_POS.x + randRange(-0.6, 0.6),
      targetY: ENEMY_BED_POS.y + 1.0,
      targetZ: ENEMY_BED_POS.z,
      t: 0,
      dur: 0.56,
      damage: Math.round(state.enemyBedMaxHp * randRange(0.24, 0.34)),
      sparkAccum: 0,
    });

    state.heroSwingAnim = 1.0;
    state.streak = Math.min(5, state.streak + 1);
    state.streakTimer = 5.5;
    state.feverCharge = clamp(state.feverCharge + 18, 0, 100);
    state.raidCharge = clamp(state.raidCharge + 16, 0, 100);
    SFX.tntPunt();
    hapticHeavy();
    addFloatingText(tnt.x, tnt.y + 1.2, tnt.z, 'TNT PUNT!', '#fde047', 24);
    advanceQuest('tnt', 1);
    return true;
  }

  function spawnSkyTntRain(count = 5) {
    for (let i = 0; i < count; i++) {
      const md = createTntMesh();
      const tx = ENEMY_BED_POS.x + randRange(-2.2, 2.2);
      const tz = ENEMY_BED_POS.z + randRange(-1.8, 1.8);
      md.group.position.set(tx, 16 + i * 3.8, tz);
      gfx.entityGroup.add(md.group);
      state.puntedTnts.push({
        meshData: md,
        startX: tx,
        startY: 16 + i * 3.8,
        startZ: tz,
        targetX: tx,
        targetY: ENEMY_BED_POS.y + 0.8,
        targetZ: tz,
        t: -i * 0.18,
        dur: 0.45,
        damage: Math.round(state.enemyBedMaxHp * 0.14),
        sparkAccum: 0,
        isRain: true,
      });
    }
  }

  function spawnAmbushMob(kind) {
    if (state.ambushes.length >= 2) return null;
    const isCreeper = kind ? kind === 'creeper' : Math.random() < 0.62;
    const meshData = isCreeper ? createCreeperMesh() : createSkeletonMesh(false);
    const sx = state.ambushes.length === 0 ? 1.85 : 0.35;
    const sz = state.ambushes.length === 0 ? 8.65 : 9.65;
    meshData.group.position.set(BLOCK_POS.x, BLOCK_POS.y + 0.5, BLOCK_POS.z);
    meshData.group.rotation.y = -1.1;
    gfx.entityGroup.add(meshData.group);

    const mob = {
      id: Math.random(),
      kind: isCreeper ? 'creeper' : 'skeleton',
      meshData,
      x: BLOCK_POS.x,
      y: BLOCK_POS.y + 0.5,
      z: BLOCK_POS.z,
      targetX: sx,
      targetZ: sz,
      popT: 0,
      timer: isCreeper ? 2.2 : 2.5,
      maxTimer: isCreeper ? 2.2 : 2.5,
    };
    state.ambushes.push(mob);
    SFX.tone('sawtooth', 190, 120, 0.14, 0.08);
    hapticMedium();
    pushToast(isCreeper ? 'CREEPER AMBUSH · TAP TO SLASH!' : 'SKELETON AMBUSH · TAP TO SLASH!', 'danger');
    return mob;
  }

  function slashAmbush(mob, screenX, screenY) {
    const idx = state.ambushes.indexOf(mob);
    if (idx === -1) return false;
    state.ambushes.splice(idx, 1);

    const col = mob.kind === 'creeper' ? ['#4ade80', '#22c55e', '#15803d', '#fde047'] : ['#f1f5f9', '#cbd5e1', '#94a3b8'];
    spawnVoxelDebris(mob.x, mob.y + 0.9, mob.z, 18, col, 7.2, 0.24);
    spawnShockwave(mob.x, 0.35, mob.z, '#38bdf8', 3.4, 0.32);
    gfx.entityGroup.remove(mob.meshData.group);

    const pt = worldToScreen(mob.x, mob.y + 0.9, mob.z);
    state.slashTrails.push({
      x: screenX || pt.x,
      y: screenY || pt.y,
      ang: randRange(-0.9, -0.35),
      age: 0,
      dur: 0.28,
    });

    const bounty = Math.round(95 * getTierSpec(state.islandTier).cashMult * getLuckSpec().cashMult);
    grantCash(bounty, mob.x, mob.y + 1.0, mob.z, true);
    state.streak = Math.min(5, state.streak + 1);
    state.streakTimer = 5.5;
    state.feverCharge = clamp(state.feverCharge + 14, 0, 100);
    state.hitStopTimer = 0.04;
    state.shake = Math.max(state.shake, 0.35);
    SFX.slash();
    hapticMedium();
    addFloatingText(mob.x, mob.y + 1.6, mob.z, `SLASH! +${formatMoney(bounty)}`, '#67e8f9', 22);
    advanceQuest('slash', 1);
    return true;
  }

  function spawnAllyGolem(isTitan = false) {
    if (state.allies.length >= 5) return null;
    const meshData = createIronGolemMesh(isTitan);
    const startZ = HOME_Z - 2.6;
    meshData.group.position.set(randRange(-0.55, 0.55), 0.0, startZ);
    meshData.group.rotation.y = Math.PI; // Facing rival fortress (-Z)
    gfx.entityGroup.add(meshData.group);

    const golem = {
      meshData,
      isTitan,
      x: meshData.group.position.x,
      z: startZ,
      hp: isTitan ? 180 : 75,
      speed: isTitan ? 4.4 : 3.6,
      dmg: isTitan ? Math.round(state.enemyBedMaxHp * 0.24) : Math.round(state.enemyBedMaxHp * 0.13),
      atkCd: 0,
      walkT: 0,
    };
    state.allies.push(golem);
    spawnShockwave(golem.x, 0.12, golem.z, isTitan ? '#fde047' : '#34d399', 3.0, 0.35);
    SFX.upgrade();
    hapticMedium();
    addFloatingText(golem.x, 2.5, golem.z, isTitan ? 'TITAN GOLEM!' : 'IRON GOLEM!', isTitan ? '#fde047' : '#a7f3d0', 22);
    return golem;
  }

  function spawnEnemyDefender() {
    const spec = getTierSpec(state.islandTier);
    if (state.defenders.length >= spec.maxDefenders) return;
    const isWither = spec.hasWither && Math.random() < 0.45;
    const meshData = createSkeletonMesh(isWither);
    const dx = randRange(-1.8, 1.8);
    const dz = ENEMY_ISLAND_Z + 1.8;
    meshData.group.position.set(dx, 0.25, dz);
    gfx.entityGroup.add(meshData.group);

    state.defenders.push({
      meshData,
      isWither,
      x: dx,
      z: dz,
      hp: isWither ? 80 : 34,
      patrolDir: Math.random() < 0.5 ? 1 : -1,
      walkT: randRange(0, 6),
    });
  }

  function spawnEnderDragonSwoop() {
    if (state.dragon) {
      gfx.entityGroup.remove(state.dragon.meshData.group);
    }
    const meshData = createEnderDragonMesh();
    meshData.group.position.set(-28, 13, -30);
    gfx.entityGroup.add(meshData.group);
    state.dragon = {
      meshData,
      t: 0,
      dur: 3.1,
      fireIdx: 0,
    };
    SFX.dragonRoar();
    hapticHeavy();
    pushToast('ENDER DRAGON SWOOP!', 'mythic');
  }

  function damageHero(rawDmg) {
    if (state.phase !== 'playing' || state.raidActive) return;
    const armor = getArmorSpec();
    const dmg = Math.max(4, Math.round(rawDmg * (1 - armor.dmgRed)));
    state.heroHp = Math.max(0, state.heroHp - dmg);
    state.heroHurtFlash = 0.35;
    state.shake = Math.max(state.shake, 0.45);
    SFX.hurt();
    hapticHeavy();
    addFloatingText(HERO_HOME_POS.x, 2.3, HERO_HOME_POS.z, `-${dmg} HP`, '#f87171', 21);
    state.hudDirty = true;
    if (state.heroHp <= 0) {
      triggerDefeat('ko');
    }
  }

  function damageEnemyBed(amount, sourceLabel = '') {
    if (state.phase !== 'playing') return;
    const dmg = Math.max(1, Math.round(amount));
    state.enemyBedHp = Math.max(0, state.enemyBedHp - dmg);
    state.enemyBedFlash = 0.26;
    state.enemyBedShake = 0.28;
    state.shake = Math.max(state.shake, 0.42);
    spawnVoxelDebris(ENEMY_BED_POS.x, ENEMY_BED_POS.y + 0.9, ENEMY_BED_POS.z, 14, ['#dc2626', '#ef4444', '#f8fafc', '#be8c4b'], 6.2, 0.24);
    spawnShockwave(ENEMY_BED_POS.x, ENEMY_BED_POS.y + 0.35, ENEMY_BED_POS.z, '#ef4444', 4.6, 0.38);
    addFloatingText(
      ENEMY_BED_POS.x + randRange(-0.8, 0.8),
      ENEMY_BED_POS.y + 2.2,
      ENEMY_BED_POS.z,
      sourceLabel ? `${sourceLabel} -${dmg}` : `BED -${dmg}`,
      '#fde047',
      24
    );
    advanceQuest('bedDmg', dmg);
    state.hudDirty = true;

    if (state.enemyBedHp <= 0) {
      onEnemyBedDestroyed();
    }
  }

  function onEnemyBedDestroyed() {
    const spec = getTierSpec(state.islandTier);
    const bounty = Math.round(520 * spec.cashMult * getLuckSpec().cashMult);
    state.hitStopTimer = 0.085;
    state.shake = 1.1;
    state.screenFlash = 0.45;
    state.screenFlashColor = '#fef08a';
    SFX.jackpot();
    hapticHeavy();

    spawnVoxelDebris(ENEMY_BED_POS.x, ENEMY_BED_POS.y + 1.0, ENEMY_BED_POS.z, 36, ['#ef4444', '#fde047', '#ffffff', '#f97316', '#be8c4b'], 9.5, 0.30);
    spawnShockwave(ENEMY_BED_POS.x, ENEMY_BED_POS.y + 0.4, ENEMY_BED_POS.z, '#fde047', 8.5, 0.62);
    grantCash(bounty, ENEMY_BED_POS.x, ENEMY_BED_POS.y + 1.4, ENEMY_BED_POS.z, true);

    state.islandTier++;
    if (state.islandTier > state.highestTier) state.highestTier = state.islandTier;
    pushToast(`BED DESTROYED! ISLAND ${state.islandTier} · +${formatMoney(bounty)}`, 'gold');

    setupIslandTier(state.islandTier, true);
    markSaveDirty(true);
  }

  function setupIslandTier(tier, keepBridgePartial) {
    const spec = getTierSpec(tier);
    state.islandTier = spec.tier;
    state.enemyBedMaxHp = spec.bedHp;
    state.enemyBedHp = spec.bedHp;
    state.enemyBedTrailHp = spec.bedHp;
    state.voidDuration = spec.voidSec;
    state.voidTimer = spec.voidSec;

    const armor = getArmorSpec();
    state.heroMaxHp = armor.maxHp;
    state.heroHp = armor.maxHp;
    state.heroStunTimer = 0;

    // Reset bridge to 1 (or 2 on tier advancement for momentum)
    const targetSlabs = keepBridgePartial ? 2 : 1;
    state.bridgeTiles = targetSlabs;
    for (let i = 0; i < BRIDGE_MAX; i++) {
      state.bridgePops[i] = 0;
    }
    gfx.bridgeDirty = true;
    syncBridgeInstances();

    // Clear active transient mobs/projectiles
    clearEntities();
    applyEnemyTierVisuals(spec);
    spawnEnemyDefender();
    state.hudDirty = true;
  }

  function clearEntities() {
    for (const t of state.tnts) gfx.entityGroup.remove(t.meshData.group);
    for (const p of state.puntedTnts) gfx.entityGroup.remove(p.meshData.group);
    for (const m of state.ambushes) gfx.entityGroup.remove(m.meshData.group);
    for (const a of state.allies) gfx.entityGroup.remove(a.meshData.group);
    for (const d of state.defenders) gfx.entityGroup.remove(d.meshData.group);
    for (const ar of state.arrows) gfx.entityGroup.remove(ar.mesh);
    for (const fb of state.fireballs) gfx.entityGroup.remove(fb.mesh);
    if (state.dragon) { gfx.entityGroup.remove(state.dragon.meshData.group); state.dragon = null; }
    state.tnts.length = 0;
    state.puntedTnts.length = 0;
    state.ambushes.length = 0;
    state.allies.length = 0;
    state.defenders.length = 0;
    state.arrows.length = 0;
    state.fireballs.length = 0;
  }

  // ===== LUCKY BLOCK MINING & OUTCOME ROLLS =====
  function swingPickaxe() {
    if (state.phase !== 'playing' || state.roulette.active || state.raidActive) return;
    if (state.heroStunTimer > 0) return;

    state.hasInteracted = true;
    const cfg = getCfg();
    const pick = getPickaxeSpec();
    const feverBoost = state.feverTimer > 0 ? 2.35 : 1.0;
    const swingInterval = clamp(0.18 / (cfg.mineSpeed * feverBoost), 0.065, 0.28);
    if (state.mineCooldown > 0) return;
    state.mineCooldown = swingInterval;

    state.heroSwingAnim = 1.0;
    state.heroSwingDir = -state.heroSwingDir;
    state.blockBounce = 1.0;
    state.blockFlash = 0.14;

    const hitsToBreak = state.feverTimer > 0 || state.cosmicBoostTimer > 0 ? 1 : Math.max(2, Math.round(pick.breakSec / 0.24));
    state.blockHp -= 1.0 / hitsToBreak;
    const pct = clamp(1 - state.blockHp, 0, 1);
    state.blockCrackStage = clamp(Math.ceil(pct * 4), 1, 4);

    if (gfx.crackMesh) {
      gfx.crackMesh.visible = state.blockHp > 0.001;
      gfx.crackMesh.material = gfx.mats.crackStages[clamp(state.blockCrackStage - 1, 0, 3)];
    }

    spawnVoxelDebris(
      BLOCK_POS.x, BLOCK_POS.y + 0.3, BLOCK_POS.z,
      5,
      state.isRainbowBlock ? ['#f43f5e', '#facc15', '#38bdf8', '#c084fc'] : ['#fde047', '#f59e0b', '#ffffff'],
      4.4,
      0.16
    );
    SFX.mineHit(state.blockCrackStage);
    hapticLight();

    if (state.blockHp <= 0.001) {
      shatterLuckyBlock();
    }
  }

  function shatterLuckyBlock() {
    state.blocksBroken++;
    state.totalBlocksBroken++;
    state.blockHp = 1.0;
    state.blockCrackStage = 0;
    state.blockBounce = 1.35;
    if (gfx.crackMesh) gfx.crackMesh.visible = false;

    state.streak = Math.min(5, state.streak + 1);
    state.streakTimer = 5.2;
    state.feverCharge = clamp(state.feverCharge + (state.feverTimer > 0 ? 0 : 12), 0, 100);
    state.raidCharge = clamp(state.raidCharge + 13, 0, 100);

    const spec = getTierSpec(state.islandTier);
    const pick = getPickaxeSpec();
    const luck = getLuckSpec();
    const feverMult = state.feverTimer > 0 ? 2.0 : 1.0;
    const baseCash = Math.round(28 * spec.cashMult * pick.coinMult * luck.cashMult * (1 + (state.streak - 1) * 0.14) * feverMult);

    spawnVoxelDebris(
      BLOCK_POS.x, BLOCK_POS.y + 0.2, BLOCK_POS.z,
      16,
      state.isRainbowBlock ? ['#f43f5e', '#facc15', '#34d399', '#38bdf8', '#c084fc'] : ['#fde047', '#facc15', '#d97706', '#ffffff'],
      6.4,
      0.22
    );
    spawnShockwave(BLOCK_POS.x, 0.22, BLOCK_POS.z, state.isRainbowBlock ? '#e879f9' : '#fde047', 3.6, 0.35);
    SFX.blockPop(state.streak);
    hapticMedium();
    advanceQuest('blocks', 1);

    // Fever bonus golden bolt directly at Enemy Bed!
    if (state.feverTimer > 0) {
      damageEnemyBed(Math.round(pick.raidDmg * 0.45), 'FEVER BOLT');
    }

    // Was this the 10th-block Mythic Rainbow Block?
    const wasRainbow = state.isRainbowBlock;
    // Set next block state (every 10th block is Rainbow!)
    state.isRainbowBlock = ((state.blocksBroken + 1) % 10 === 0);
    syncLuckyBlockVisuals();

    if (wasRainbow) {
      grantCash(baseCash * 2, BLOCK_POS.x, BLOCK_POS.y + 0.8, BLOCK_POS.z, true);
      startRainbowRoulette();
      state.hudDirty = true;
      return;
    }

    // Roll dramatic 3D outcome!
    const cfg = getCfg();
    const hazardScale = clamp(cfg.hazardIntensity, 0.5, 2.0);
    const r = Math.random();
    const needBridge = state.bridgeTiles < BRIDGE_MAX;
    const tntChance = state.tnts.length === 0 ? 0.16 * hazardScale : 0;
    const mobChance = state.ambushes.length === 0 ? 0.14 * hazardScale : 0;
    const bridgeChance = needBridge ? 0.26 : 0.0;
    const golemChance = 0.20;

    let acc = 0;
    if (r < (acc += tntChance)) {
      grantCash(baseCash, BLOCK_POS.x, BLOCK_POS.y + 0.6, BLOCK_POS.z, false);
      spawnLiveTnt();
    } else if (r < (acc += mobChance)) {
      grantCash(baseCash, BLOCK_POS.x, BLOCK_POS.y + 0.6, BLOCK_POS.z, false);
      spawnAmbushMob();
    } else if (r < (acc += bridgeChance)) {
      grantCash(baseCash, BLOCK_POS.x, BLOCK_POS.y + 0.6, BLOCK_POS.z, false);
      addBridgeSlabs(2);
    } else if (r < (acc += golemChance)) {
      grantCash(baseCash, BLOCK_POS.x, BLOCK_POS.y + 0.6, BLOCK_POS.z, false);
      spawnAllyGolem(false);
    } else {
      // DIAMOND VEIN!
      const veinAmt = Math.round(baseCash * randRange(2.2, 3.2) * clamp(cfg.luckyJackpotRate, 0.5, 2.5));
      grantCash(veinAmt, BLOCK_POS.x, BLOCK_POS.y + 0.6, BLOCK_POS.z, true);
      addFloatingText(BLOCK_POS.x, BLOCK_POS.y + 1.5, BLOCK_POS.z, `DIAMOND VEIN +${formatMoney(veinAmt)}`, '#67e8f9', 22);
    }

    if (state.isRainbowBlock) {
      pushToast('NEXT BLOCK: MYTHIC RAINBOW BLOCK!', 'mythic');
    }
    state.hudDirty = true;
  }

  function syncLuckyBlockVisuals() {
    if (!gfx.luckyMesh) return;
    gfx.luckyMesh.material = state.isRainbowBlock ? gfx.mats.luckyRainbow : gfx.mats.luckyGold;
    if (gfx.rainbowOrbitGroup) gfx.rainbowOrbitGroup.visible = state.isRainbowBlock;
    if (gfx.blockLight) {
      gfx.blockLight.color.set(state.isRainbowBlock ? '#e879f9' : '#fde047');
      gfx.blockLight.intensity = state.isRainbowBlock ? 2.1 : 1.15;
    }
  }

  // ===== 10TH-BLOCK MYTHIC RAINBOW ROULETTE =====
  function startRainbowRoulette(forcedPrizeId) {
    const r = state.roulette;
    if (r.active) return;

    // Pick winner (weighted + Luck bonus)
    let winnerId = forcedPrizeId && ROULETTE_PRIZES[forcedPrizeId] ? forcedPrizeId : null;
    if (!winnerId) {
      const weights = ROULETTE_POOL.map(id => ROULETTE_PRIZES[id].weight);
      const total = weights.reduce((a, b) => a + b, 0);
      let roll = Math.random() * total;
      winnerId = ROULETTE_POOL[0];
      for (let i = 0; i < ROULETTE_POOL.length; i++) {
        roll -= weights[i];
        if (roll <= 0) { winnerId = ROULETTE_POOL[i]; break; }
      }
    }

    const winIdx = 24;
    const tiles = [];
    for (let i = 0; i < 32; i++) {
      tiles.push(ROULETTE_POOL[(i + Math.floor(Math.random() * ROULETTE_POOL.length)) % ROULETTE_POOL.length]);
    }
    tiles[winIdx] = winnerId;
    // Near-miss drama: flank winner with ultra-high-desire cosmic prizes!
    tiles[winIdx - 1] = winnerId === 'cosmic_pick' ? 'dragon_strike' : 'cosmic_pick';
    tiles[winIdx + 1] = winnerId === 'mega_jackpot' ? 'dragon_strike' : 'mega_jackpot';

    r.active = true;
    r.phase = 'spin';
    r.elapsed = 0;
    r.winnerId = winnerId;
    r.tiles = tiles;
    r.winIdx = winIdx;
    r.lastTickIdx = -1;

    // Build crisp DOM track
    let html = '';
    for (let i = 0; i < tiles.length; i++) {
      const p = ROULETTE_PRIZES[tiles[i]];
      html += `<div class="r-tile ${p.tierClass}" data-ridx="${i}">${p.svg}<span class="r-tier">${p.tierLabel}</span><span class="r-name">${p.name}</span></div>`;
    }
    ui.rouletteTrack.innerHTML = html;
    ui.rouletteSub.textContent = `BLOCK #${Math.max(10, state.blocksBroken)} GRAND SPIN`;
    ui.rouletteResult.textContent = 'SPINNING MYTHIC REEL...';
    ui.rouletteOverlay.classList.remove('hidden');

    const vpW = ui.rouletteViewport.clientWidth || 380;
    const tileStep = 114; // 108px width + 6px gap
    r.startPx = 0;
    r.targetPx = winIdx * tileStep + 54 - vpW * 0.5 + randRange(-10, 10);
    r.offsetPx = 0;
    ui.rouletteTrack.style.transform = 'translateX(0px)';
    SFX.jackpot();
    hapticHeavy();
  }

  function applyRoulettePrize(prizeId) {
    const spec = getTierSpec(state.islandTier);
    const p = ROULETTE_PRIZES[prizeId];
    if (prizeId === 'cosmic_pick') {
      state.cosmicBoostTimer = 14.0;
      syncHeroGearVisuals();
      pushToast('COSMIC PICKAXE ACTIVE (14s)!', 'mythic');
      return 'COSMIC PICKAXE · 3X CASH + 1-HIT BREAK!';
    }
    if (prizeId === 'dragon_strike') {
      spawnEnderDragonSwoop();
      return 'ENDER DRAGON SUMMONED OVER ENEMY BED!';
    }
    if (prizeId === 'mega_jackpot') {
      const amt = Math.round(2500 * spec.cashMult * clamp(getCfg().luckyJackpotRate, 0.5, 2.5));
      grantCash(amt, BLOCK_POS.x, BLOCK_POS.y + 1.0, BLOCK_POS.z, true);
      pushToast(`DIAMOND JACKPOT +${formatMoney(amt)}!`, 'cyan');
      return `WON ${formatMoney(amt)} DIAMOND JACKPOT!`;
    }
    if (prizeId === 'tnt_rain') {
      spawnSkyTntRain(5);
      pushToast('MEGA TNT RAIN ON ENEMY BED!', 'danger');
      return '5 LIVE TNT DROPPING ON ENEMY BED!';
    }
    // titan_golems
    spawnAllyGolem(true);
    spawnAllyGolem(true);
    pushToast('DUAL TITAN GOLEMS DEPLOYED!', 'gold');
    return '2 GOLDEN TITAN GOLEMS MARCHING!';
  }

  // ===== ACTIVE POWERS & UPGRADES =====
  function triggerRaid() {
    if (state.phase !== 'playing' || state.raidActive || state.roulette.active) return;
    const ready = state.raidCharge >= 100 || state.bridgeTiles >= 6;
    if (!ready) return;

    state.raidActive = true;
    state.raidTimer = 3.2;
    state.raidHitAccum = 0;
    state.raidCharge = 0;
    SFX.tntPunt();
    hapticHeavy();
    pushToast('SKY RAID! SMASHING ENEMY BED!', 'danger');
    state.hudDirty = true;
  }

  function triggerFever() {
    if (state.phase !== 'playing' || state.feverTimer > 0 || state.roulette.active) return;
    if (state.feverCharge < 100) return;

    state.feverCharge = 0;
    state.feverTimer = state.feverDuration;
    state.screenFlash = 0.25;
    state.screenFlashColor = '#fde047';
    SFX.jackpot();
    hapticHeavy();
    pushToast('RAINBOW FEVER! 2X CASH + AUTO BOLTS!', 'mythic');
    state.hudDirty = true;
  }

  function buyUpgrade(kind) {
    if (state.phase !== 'playing') return;
    const tiers = kind === 'pickaxe' ? PICKAXE_TIERS : (kind === 'armor' ? ARMOR_TIERS : LUCK_TIERS);
    const curLv = state.upgrades[kind];
    if (curLv >= 6) return;
    const nextSpec = tiers[curLv];
    if (!nextSpec || state.cash < nextSpec.cost) return;

    state.cash -= nextSpec.cost;
    state.upgrades[kind] = curLv + 1;
    if (kind === 'armor') {
      const aSpec = getArmorSpec();
      state.heroMaxHp = aSpec.maxHp;
      state.heroHp = aSpec.maxHp;
    }
    syncHeroGearVisuals();
    spawnShockwave(HERO_HOME_POS.x, 0.14, HERO_HOME_POS.z, '#34d399', 3.2, 0.36);
    SFX.upgrade();
    hapticMedium();
    pushToast(`${kind.toUpperCase()} UPGRADED TO ${nextSpec.name.toUpperCase()}!`, 'gold');
    markSaveDirty(true);
    state.hudDirty = true;
  }

  function triggerDefeat(reason) {
    if (state.phase === 'defeat') return;
    state.phase = 'defeat';
    state.defeatReason = reason;
    state.holdingMine = false;
    state.roulette.active = false;
    ui.rouletteOverlay.classList.add('hidden');

    const pctLeft = Math.max(1, Math.round((state.enemyBedHp / Math.max(1, state.enemyBedMaxHp)) * 100));
    ui.defeatBadge.textContent = reason === 'void' ? 'VOID STORM COLLAPSE' : 'HERO KNOCKED OUT';
    ui.defeatHeadline.textContent = `Bed survived`;
    ui.defeatBedFill.style.width = `${pctLeft}%`;
    ui.defeatBedLbl.textContent = `Bed health · ${pctLeft}%`;

    ui.defeatStats.innerHTML = [
      `<div class="stat-cell"><span class="stat-lbl">ISLAND TIER</span><span class="stat-val">LV ${state.islandTier}</span></div>`,
      `<div class="stat-cell"><span class="stat-lbl">RUN WEALTH</span><span class="stat-val">${formatMoney(state.runWealth)}</span></div>`,
      `<div class="stat-cell"><span class="stat-lbl">BLOCKS MINED</span><span class="stat-val">${state.blocksBroken}</span></div>`,
      `<div class="stat-cell"><span class="stat-lbl">BEST RUN</span><span class="stat-val">${formatMoney(state.bestScore)}</span></div>`,
    ].join('');

    const offerIron = !state.usedFreeIronBoost && state.upgrades.pickaxe < 2;
    ui.retryBoostBtn.textContent = offerIron ? 'Retry with iron pick' : 'Retry island';
    ui.defeatOverlay.classList.remove('hidden');

    SFX.hurt();
    hapticHeavy();
    markSaveDirty(true);
  }

  function retryWithBoost() {
    const offerIron = !state.usedFreeIronBoost && state.upgrades.pickaxe < 2;
    if (offerIron) {
      state.usedFreeIronBoost = true;
      state.upgrades.pickaxe = 2;
      syncHeroGearVisuals();
      pushToast('FREE IRON PICKAXE EQUIPPED!', 'gold');
    }
    state.phase = 'playing';
    ui.defeatOverlay.classList.add('hidden');
    setupIslandTier(state.islandTier, false);
    SFX.upgrade();
    markSaveDirty(true);
  }

  // ===== SIMULATION STEP =====
  function stepSimulation(rawDt) {
    const dt = clamp(rawDt, 0.001, 0.05);
    state.time += dt;

    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
      updateVisualsOnly(dt * 0.25);
      return;
    }

    // Cloud save debounce
    if (state.dirtySave) {
      state.saveTimer -= dt;
      if (state.saveTimer <= 0) {
        state.dirtySave = false;
        saveCloudState();
      }
    }

    // Roulette update
    if (state.roulette.active) {
      stepRoulette(dt);
      updateVisualsOnly(dt);
      return;
    }

    if (state.phase !== 'playing') {
      updateVisualsOnly(dt);
      return;
    }

    // Timers & Cooldowns
    if (state.mineCooldown > 0) state.mineCooldown = Math.max(0, state.mineCooldown - dt);
    if (state.heroStunTimer > 0) state.heroStunTimer = Math.max(0, state.heroStunTimer - dt);
    if (state.heroHurtFlash > 0) state.heroHurtFlash = Math.max(0, state.heroHurtFlash - dt);
    if (state.enemyBedFlash > 0) state.enemyBedFlash = Math.max(0, state.enemyBedFlash - dt);
    if (state.enemyBedShake > 0) state.enemyBedShake = Math.max(0, state.enemyBedShake - dt);
    if (state.blockBounce > 0) state.blockBounce = Math.max(0, state.blockBounce - dt * 4.5);
    if (state.blockFlash > 0) state.blockFlash = Math.max(0, state.blockFlash - dt);
    if (state.heroSwingAnim > 0) state.heroSwingAnim = Math.max(0, state.heroSwingAnim - dt * 5.2);
    if (state.cashPunch > 0) state.cashPunch = Math.max(0, state.cashPunch - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.4);
    if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt * 1.8);

    if (state.cosmicBoostTimer > 0) {
      state.cosmicBoostTimer = Math.max(0, state.cosmicBoostTimer - dt);
      if (state.cosmicBoostTimer === 0) syncHeroGearVisuals();
    }
    if (state.feverTimer > 0) {
      state.feverTimer = Math.max(0, state.feverTimer - dt);
      state.hudDirty = true;
    }
    if (state.streakTimer > 0) {
      state.streakTimer -= dt;
      if (state.streakTimer <= 0) {
        state.streak = 0;
        state.hudDirty = true;
      }
    }

    // Smooth cash display & Bed trail HP
    state.displayCash = lerp(state.displayCash, state.cash, clamp(dt * 12, 0, 1));
    state.enemyBedTrailHp = lerp(state.enemyBedTrailHp, state.enemyBedHp, clamp(dt * 4.5, 0, 1));

    // Hold-to-mine / Spacebar auto-swing
    if (state.holdingMine || state.spaceHeld) {
      swingPickaxe();
    }

    // Rising Void Storm countdown
    state.voidTimer = Math.max(0, state.voidTimer - dt);
    if (state.voidTimer <= 0) {
      triggerDefeat('void');
      return;
    }

    // Hero Raid sequence across the 3D Sky Bridge!
    if (state.raidActive) {
      state.raidTimer -= dt;
      state.raidHitAccum += dt;
      const hitRate = 0.28;
      if (state.raidHitAccum >= hitRate) {
        state.raidHitAccum -= hitRate;
        state.heroSwingAnim = 1.0;
        const pick = getPickaxeSpec();
        SFX.mineHit(3);
        hapticMedium();
        damageEnemyBed(pick.raidDmg, 'RAID');
      }
      if (state.raidTimer <= 0) {
        state.raidActive = false;
        state.hudDirty = true;
      }
    }

    // Live TNT cubes on Home Island
    for (let i = state.tnts.length - 1; i >= 0; i--) {
      const t = state.tnts[i];
      t.popT = Math.min(1, t.popT + dt * 4.2);
      const ease = 1 - Math.pow(1 - t.popT, 3);
      t.x = lerp(BLOCK_POS.x, t.targetX, ease);
      t.z = lerp(BLOCK_POS.z, t.targetZ, ease);
      t.y = 0.56 + Math.sin(t.popT * Math.PI) * 1.4;
      t.fuse -= dt;

      // Sizzling pulse & sparks
      const pulse = 0.5 + 0.5 * Math.sin((1.6 - t.fuse) * 28);
      const sc = 1.0 + pulse * 0.14;
      t.meshData.group.position.set(t.x, t.y, t.z);
      t.meshData.group.scale.setScalar(sc);
      t.meshData.fuse.scale.setScalar(0.18 + pulse * 0.14);
      for (let m = 0; m < t.meshData.bodyMats.length; m++) {
        t.meshData.bodyMats[m].emissiveIntensity = 0.35 + pulse * 1.85;
      }

      t.sparkAccum += dt;
      if (t.sparkAccum > 0.08) {
        t.sparkAccum = 0;
        spawnVoxelDebris(t.x, t.y + 0.72, t.z, 2, ['#fde047', '#ff7b00', '#ffffff'], 2.8, 0.12);
      }

      if (t.fuse <= 0) {
        // Ignored TNT blows up on Home Island!
        gfx.entityGroup.remove(t.meshData.group);
        state.tnts.splice(i, 1);
        SFX.explosion();
        hapticHeavy();
        state.shake = Math.max(state.shake, 0.85);
        state.heroStunTimer = 0.85;
        state.streak = 0;
        spawnVoxelDebris(t.x, t.y + 0.5, t.z, 24, ['#ef4444', '#ff7b00', '#fde047', '#334155'], 7.6, 0.25);
        spawnShockwave(t.x, 0.2, t.z, '#ff6a1a', 5.2, 0.45);
        const lost = removeBridgeSlabs(2);
        damageHero(22);
        pushToast(lost > 0 ? `TNT BLAST! -${lost} BRIDGE SLABS` : 'TNT BLAST! STUNNED!', 'danger');
      }
    }

    // Punted / Rain TNT flying into Enemy Bed
    for (let i = state.puntedTnts.length - 1; i >= 0; i--) {
      const p = state.puntedTnts[i];
      p.t += dt / p.dur;
      if (p.t < 0) continue;
      const u = clamp(p.t, 0, 1);
      const px = lerp(p.startX, p.targetX, u);
      const pz = lerp(p.startZ, p.targetZ, u);
      const arc = p.isRain ? 0 : Math.sin(u * Math.PI) * 8.2;
      const py = lerp(p.startY, p.targetY, u) + arc;
      p.meshData.group.position.set(px, py, pz);
      p.meshData.group.rotation.x += dt * 7;
      p.meshData.group.rotation.z += dt * 5;

      p.sparkAccum += dt;
      if (p.sparkAccum > 0.045) {
        p.sparkAccum = 0;
        spawnVoxelDebris(px, py, pz, 2, ['#fde047', '#ff7b00'], 2.2, 0.14);
      }

      if (u >= 1) {
        gfx.entityGroup.remove(p.meshData.group);
        state.puntedTnts.splice(i, 1);
        state.hitStopTimer = 0.065;
        state.shake = Math.max(state.shake, 0.95);
        state.screenFlash = 0.22;
        state.screenFlashColor = '#ff9d2e';
        SFX.explosion();
        hapticHeavy();
        spawnVoxelDebris(p.targetX, p.targetY + 0.5, p.targetZ, 28, ['#ef4444', '#ff7b00', '#fde047', '#1e293b', '#ffffff'], 9.0, 0.28);
        spawnShockwave(p.targetX, ENEMY_BED_POS.y + 0.3, p.targetZ, '#ff7b00', 6.8, 0.52);
        // Clear defenders near bed!
        for (let d = state.defenders.length - 1; d >= 0; d--) {
          const def = state.defenders[d];
          if (Math.hypot(def.x - p.targetX, def.z - p.targetZ) < 5.5) {
            gfx.entityGroup.remove(def.meshData.group);
            state.defenders.splice(d, 1);
          }
        }
        grantCash(Math.round(140 * getTierSpec(state.islandTier).cashMult), p.targetX, p.targetY + 1, p.targetZ, true);
        damageEnemyBed(p.damage, 'CRATER BLAST');
      }
    }

    // Ambush Creepers & Skeletons on Home Island
    for (let i = state.ambushes.length - 1; i >= 0; i--) {
      const m = state.ambushes[i];
      m.popT = Math.min(1, m.popT + dt * 3.8);
      const ease = 1 - Math.pow(1 - m.popT, 3);
      m.x = lerp(BLOCK_POS.x, m.targetX, ease);
      m.z = lerp(BLOCK_POS.z, m.targetZ, ease);
      m.y = Math.sin(m.popT * Math.PI) * 1.25;
      m.timer -= dt;

      const urg = 1 - clamp(m.timer / m.maxTimer, 0, 1);
      const hissScale = m.kind === 'creeper' ? 1.0 + Math.sin(state.time * 24) * 0.08 * urg + urg * 0.18 : 1.0;
      m.meshData.group.position.set(m.x, m.y, m.z);
      m.meshData.group.scale.set(hissScale, 1.0 + urg * 0.08, hissScale);
      if (m.kind === 'creeper' && m.meshData.bodyMat) {
        const flash = urg > 0.55 && Math.sin(state.time * 32) > 0;
        m.meshData.bodyMat.emissive.set(flash ? '#ffffff' : '#000000');
        m.meshData.bodyMat.emissiveIntensity = flash ? 1.1 : 0;
      }

      if (m.timer <= 0) {
        gfx.entityGroup.remove(m.meshData.group);
        state.ambushes.splice(i, 1);
        state.streak = 0;
        if (m.kind === 'creeper') {
          SFX.explosion();
          spawnVoxelDebris(m.x, 0.9, m.z, 22, ['#4ade80', '#fde047', '#ef4444'], 7.4, 0.25);
          spawnShockwave(m.x, 0.2, m.z, '#4ade80', 4.8, 0.42);
          removeBridgeSlabs(1);
          damageHero(24);
          pushToast('CREEPER DETONATED!', 'danger');
        } else {
          spawnVoxelDebris(m.x, 0.9, m.z, 12, ['#e2e8f0', '#94a3b8'], 5.2, 0.2);
          damageHero(16);
          pushToast('SKELETON AMBUSH HIT!', 'danger');
        }
      }
    }

    // Ally Iron Golems marching across the Sky Bridge!
    for (let i = state.allies.length - 1; i >= 0; i--) {
      const a = state.allies[i];
      a.walkT += dt * 7.5;
      a.atkCd = Math.max(0, a.atkCd - dt);

      // Check close defenders to smash
      let hitDef = null;
      for (let d = 0; d < state.defenders.length; d++) {
        if (Math.abs(state.defenders[d].z - a.z) < 2.2) { hitDef = state.defenders[d]; break; }
      }

      if (hitDef) {
        if (a.atkCd <= 0) {
          a.atkCd = 0.65;
          hitDef.hp -= a.isTitan ? 90 : 42;
          a.meshData.armL.rotation.x = -1.4;
          a.meshData.armR.rotation.x = -1.4;
          SFX.mineHit(3);
          spawnVoxelDebris(hitDef.x, 1.1, hitDef.z, 10, ['#e2e8f0', '#facc15'], 5.5, 0.2);
          if (hitDef.hp <= 0) {
            gfx.entityGroup.remove(hitDef.meshData.group);
            state.defenders.splice(state.defenders.indexOf(hitDef), 1);
          }
        }
      } else if (a.z > ENEMY_BED_POS.z + 2.3) {
        // March forward along bridge (or leap across sky gap!)
        a.z -= a.speed * dt;
        const hopY = a.z < BRIDGE_Z_START - state.bridgeTiles * BRIDGE_Z_STEP ? Math.abs(Math.sin(a.walkT * 0.6)) * 0.85 : 0;
        a.meshData.group.position.set(a.x, hopY + (a.z < -14 ? 0.25 : 0), a.z);
        a.meshData.legL.rotation.x = Math.sin(a.walkT) * 0.55;
        a.meshData.legR.rotation.x = -Math.sin(a.walkT) * 0.55;
        a.meshData.armL.rotation.x = -Math.sin(a.walkT) * 0.48;
        a.meshData.armR.rotation.x = Math.sin(a.walkT) * 0.48;
      } else {
        // Slam Enemy Bed!
        if (a.atkCd <= 0) {
          a.atkCd = 0.85;
          a.hp -= 38;
          SFX.explosion();
          damageEnemyBed(a.dmg, a.isTitan ? 'TITAN SLAM' : 'GOLEM SLAM');
          if (a.hp <= 0) {
            spawnVoxelDebris(a.x, 1.4, a.z, 16, [a.isTitan ? '#fde047' : '#cbd5e1', '#ffffff'], 6.2, 0.24);
            gfx.entityGroup.remove(a.meshData.group);
            state.allies.splice(i, 1);
          }
        }
      }
    }

    // Enemy Defenders Patrol & Archery
    const spec = getTierSpec(state.islandTier);
    state.defenderSpawnTimer -= dt;
    if (state.defenderSpawnTimer <= 0) {
      state.defenderSpawnTimer = 7.5;
      spawnEnemyDefender();
    }
    state.archerFireTimer -= dt * clamp(getCfg().hazardIntensity, 0.5, 2.0);
    if (state.archerFireTimer <= 0 && state.defenders.length > 0) {
      state.archerFireTimer = spec.archerCd;
      const shooter = state.defenders[0];
      const arrowMat = new THREE.MeshStandardMaterial({
        color: shooter.isWither ? '#e879f9' : '#fef08a',
        emissive: shooter.isWither ? '#c084fc' : '#f59e0b',
        emissiveIntensity: 1.6,
      });
      const arrow = new THREE.Mesh(gfx.geos.box1, arrowMat);
      arrow.scale.set(0.14, 0.14, 0.95);
      arrow.position.set(shooter.x, 1.5, shooter.z);
      gfx.entityGroup.add(arrow);
      state.arrows.push({
        mesh: arrow,
        sx: shooter.x,
        sz: shooter.z,
        t: 0,
        dur: 1.15,
        dmg: shooter.isWither ? 14 : 9,
      });
    }

    for (let i = 0; i < state.defenders.length; i++) {
      const d = state.defenders[i];
      d.walkT += dt * 4.5;
      d.x += d.patrolDir * 1.1 * dt;
      if (d.x > 2.2) d.patrolDir = -1;
      if (d.x < -2.2) d.patrolDir = 1;
      d.meshData.group.position.set(d.x, 0.25, d.z);
      d.meshData.legL.rotation.x = Math.sin(d.walkT) * 0.45;
      d.meshData.legR.rotation.x = -Math.sin(d.walkT) * 0.45;
    }

    // Incoming Enemy Arrows
    for (let i = state.arrows.length - 1; i >= 0; i--) {
      const ar = state.arrows[i];
      ar.t += dt / ar.dur;
      const u = clamp(ar.t, 0, 1);
      const ax = lerp(ar.sx, HERO_HOME_POS.x, u);
      const az = lerp(ar.sz, HERO_HOME_POS.z, u);
      const ay = 1.45 + Math.sin(u * Math.PI) * 3.6;
      ar.mesh.position.set(ax, ay, az);
      if (u >= 1) {
        gfx.entityGroup.remove(ar.mesh);
        state.arrows.splice(i, 1);
        damageHero(ar.dmg);
      }
    }

    // 3D Ender Dragon Swoop & Plasma Fireballs!
    if (state.dragon) {
      const dr = state.dragon;
      dr.t += dt / dr.dur;
      const u = clamp(dr.t, 0, 1);
      const dx = lerp(-18, 18, u);
      const dz = ENEMY_BED_POS.z + 3.2 - Math.sin(u * Math.PI) * 3.8;
      const dy = 7.4 - Math.sin(u * Math.PI) * 2.4;
      dr.meshData.group.position.set(dx, dy, dz);
      // Face along flight path
      dr.meshData.group.rotation.y = Math.PI * 0.5 - Math.cos(u * Math.PI) * 0.35;
      dr.meshData.group.rotation.z = -Math.cos(u * Math.PI) * 0.28;
      const flap = Math.sin(state.time * 11.5) * 0.62;
      dr.meshData.wingL.rotation.z = flap;
      dr.meshData.wingR.rotation.z = -flap;
      dr.meshData.tail.rotation.y = Math.sin(state.time * 8) * 0.25;

      // Breathe 4 glowing purple plasma fireballs onto the Enemy Bed!
      const fireMarks = [0.24, 0.38, 0.52, 0.66];
      while (dr.fireIdx < fireMarks.length && u >= fireMarks[dr.fireIdx]) {
        dr.fireIdx++;
        const fb = new THREE.Mesh(gfx.geos.box1, gfx.mats.dragonGlow);
        fb.scale.set(0.75, 0.75, 0.75);
        fb.position.set(dx, dy - 0.8, dz);
        gfx.entityGroup.add(fb);
        state.fireballs.push({
          mesh: fb,
          sx: dx,
          sy: dy - 0.8,
          sz: dz,
          tx: ENEMY_BED_POS.x + randRange(-1.3, 1.3),
          ty: ENEMY_BED_POS.y + 0.8,
          tz: ENEMY_BED_POS.z + randRange(-1.1, 1.1),
          t: 0,
          dur: 0.36,
        });
      }

      if (u >= 1) {
        gfx.entityGroup.remove(dr.meshData.group);
        state.dragon = null;
      }
    }

    for (let i = state.fireballs.length - 1; i >= 0; i--) {
      const fb = state.fireballs[i];
      fb.t += dt / fb.dur;
      const u = clamp(fb.t, 0, 1);
      fb.mesh.position.set(lerp(fb.sx, fb.tx, u), lerp(fb.sy, fb.ty, u), lerp(fb.sz, fb.tz, u));
      fb.mesh.rotation.x += dt * 10;
      fb.mesh.rotation.y += dt * 12;
      if (u >= 1) {
        gfx.entityGroup.remove(fb.mesh);
        state.fireballs.splice(i, 1);
        SFX.explosion();
        spawnVoxelDebris(fb.tx, fb.ty + 0.4, fb.tz, 16, ['#e879f9', '#a855f7', '#fde047'], 7.4, 0.24);
        spawnShockwave(fb.tx, ENEMY_BED_POS.y + 0.35, fb.tz, '#d946ef', 5.8, 0.42);
        damageEnemyBed(Math.round(state.enemyBedMaxHp * 0.16), 'DRAGON BREATH');
      }
    }

    updateVisualsOnly(dt);
  }

  function stepRoulette(dt) {
    const r = state.roulette;
    r.elapsed += dt;
    if (r.phase === 'spin') {
      const u = clamp(r.elapsed / r.spinDur, 0, 1);
      const ease = 1 - Math.pow(1 - u, 4);
      r.offsetPx = lerp(r.startPx, r.targetPx, ease);
      ui.rouletteTrack.style.transform = `translateX(${-r.offsetPx.toFixed(1)}px)`;

      const tileIdx = Math.floor((r.offsetPx + (ui.rouletteViewport.clientWidth || 380) * 0.5) / 114);
      if (tileIdx !== r.lastTickIdx) {
        r.lastTickIdx = tileIdx;
        SFX.rouletteTick(u);
      }

      if (u >= 1) {
        r.phase = 'hold';
        r.elapsed = 0;
        const winEl = ui.rouletteTrack.querySelector(`[data-ridx="${r.winIdx}"]`);
        if (winEl) winEl.classList.add('winner');
        const summary = applyRoulettePrize(r.winnerId);
        ui.rouletteResult.textContent = summary;
        SFX.jackpot();
        hapticHeavy();
      }
    } else if (r.phase === 'hold') {
      if (r.elapsed >= r.holdDur) {
        r.active = false;
        r.phase = 'idle';
        ui.rouletteOverlay.classList.add('hidden');
      }
    }
  }

  function updateVisualsOnly(dt) {
    const t = state.time;

    // 1. Dynamic Sky Dome + Fog Void Storm Shift (<12s)
    const stormAmt = state.voidTimer < 12 ? clamp((12 - state.voidTimer) / 10, 0, 1) : 0;
    const feverAmt = state.feverTimer > 0 ? 1.0 : 0.0;
    if (gfx.skyMat) {
      gfx.skyMat.uniforms.uStorm.value = lerp(gfx.skyMat.uniforms.uStorm.value, stormAmt, clamp(dt * 4, 0, 1));
      gfx.skyMat.uniforms.uFever.value = lerp(gfx.skyMat.uniforms.uFever.value, feverAmt, clamp(dt * 5, 0, 1));
      gfx.skyMat.uniforms.uTime.value = t;
    }
    if (gfx.scene && gfx.scene.fog) {
      gfx.scene.fog.color.copy(DAY_FOG_COL).lerp(STORM_FOG_COL, stormAmt * 0.92);
      gfx.scene.fog.density = lerp(0.0044, 0.0086, stormAmt);
    }

    // 2. Tree Sway, Torch Flicker & Background Floating Islets / Clouds
    if (gfx.treeCanopy) {
      gfx.treeCanopy.rotation.z = Math.sin(t * 1.45) * 0.032;
      gfx.treeCanopy.rotation.x = Math.cos(t * 1.15) * 0.022;
    }
    for (let i = 0; i < gfx.torchFlames.length; i++) {
      const f = gfx.torchFlames[i];
      const fl = 0.88 + Math.sin(t * 14 + i * 2.1) * 0.16;
      f.scale.set(0.26 * fl, 0.30 * (1.05 + Math.cos(t * 18 + i) * 0.14), 0.26 * fl);
    }
    for (let i = 0; i < gfx.enemyBrazierFlames.length; i++) {
      const f = gfx.enemyBrazierFlames[i];
      const fl = 0.9 + Math.sin(t * 12 + i * 3.0) * 0.15;
      f.scale.set(0.44 * fl, 0.54 * fl, 0.44 * fl);
    }
    if (gfx.torchLight) {
      gfx.torchLight.intensity = 1.25 + Math.sin(t * 13) * 0.2;
    }

    for (let i = 0; i < gfx.clouds.length; i++) {
      const c = gfx.clouds[i];
      c.x += c.speed * dt;
      if (c.x > c.wrapX) c.x = -c.wrapX;
    }
    syncScenicSkyInstances(t);

    // 3. Lucky Block Pulse, Squash-Bounce & XZ Halo Spin (Group.rotation.y!)
    if (gfx.luckyGroup) {
      const idleBob = Math.sin(t * 2.8) * 0.06;
      const bounce = state.blockBounce;
      const sx = 1 + bounce * 0.18;
      const sy = 1 - bounce * 0.14;
      gfx.luckyGroup.position.set(BLOCK_POS.x, BLOCK_POS.y + idleBob + bounce * 0.12, BLOCK_POS.z);
      gfx.luckyGroup.scale.set(sx, sy, sx);
      gfx.luckyGroup.rotation.y = Math.sin(t * 0.9) * 0.08 + (state.isRainbowBlock ? t * 0.9 : 0);
    }
    if (gfx.luckyRingGroup) {
      gfx.luckyRingGroup.rotation.y += dt * (state.isRainbowBlock ? 1.8 : 0.65);
    }
    if (gfx.rainbowOrbitGroup && gfx.rainbowOrbitGroup.visible) {
      gfx.rainbowOrbitGroup.rotation.y += dt * 2.2;
    }

    // 4. Bridge Slab Pop-In Spring Animation (instanced)
    let bridgeAnim = gfx.bridgeDirty;
    for (let i = 0; i < BRIDGE_MAX; i++) {
      if (state.bridgePops[i] > 0) {
        state.bridgePops[i] = Math.max(0, state.bridgePops[i] - dt * 3.4);
        bridgeAnim = true;
      }
    }
    if (bridgeAnim) syncBridgeInstances();

    // 5. Articulated 3D Hero Animation (Mining Swing / Raid Dash across Bridge!)
    if (gfx.heroGroup && gfx.heroParts) {
      const hp = gfx.heroParts;
      if (state.raidActive) {
        // Hero dashes cleanly up the Sky Bridge to the Enemy Bed!
        const raidU = clamp((3.2 - state.raidTimer) / 0.45, 0, 1);
        const retU = state.raidTimer < 0.4 ? clamp(state.raidTimer / 0.4, 0, 1) : 1;
        const k = Math.min(raidU, retU);
        const hx = lerp(HERO_HOME_POS.x, 0.0, k);
        const hz = lerp(HERO_HOME_POS.z, ENEMY_BED_POS.z + 2.45, k);
        const hy = (k < 1 ? Math.sin(k * Math.PI) * 2.2 : 0.25);
        gfx.heroGroup.position.set(hx, hy, hz);
        gfx.heroGroup.rotation.y = Math.PI;
        hp.legL.rotation.x = Math.sin(t * 18) * 0.65;
        hp.legR.rotation.x = -Math.sin(t * 18) * 0.65;
      } else {
        gfx.heroGroup.position.set(
          HERO_HOME_POS.x,
          HERO_HOME_POS.y + Math.abs(Math.sin(t * 3.2)) * 0.04,
          HERO_HOME_POS.z
        );
        gfx.heroGroup.rotation.y = 1.12;
        hp.legL.rotation.x = 0;
        hp.legR.rotation.x = 0;
      }
      // Snappy Pickaxe Swing arc
      const sw = state.heroSwingAnim;
      const swingPitch = sw > 0 ? -Math.sin(sw * Math.PI) * 1.75 : Math.sin(t * 2.6) * 0.08;
      hp.armR.rotation.x = -0.35 + swingPitch;
      hp.armL.rotation.x = Math.sin(t * 2.6 + 1) * 0.08;
      hp.torso.rotation.y = sw > 0 ? Math.sin(sw * Math.PI) * 0.28 : 0;
    }

    // 6. Enemy Bed Shake, Flash & Target Halo Rotation (Group.rotation.y!)
    if (gfx.bedGroup) {
      const sh = state.enemyBedShake > 0 ? Math.sin(t * 58) * 0.16 * state.enemyBedShake : 0;
      gfx.bedGroup.position.set(ENEMY_BED_POS.x + sh, ENEMY_BED_POS.y, ENEMY_BED_POS.z);
    }
    if (gfx.bedHaloGroup) {
      gfx.bedHaloGroup.rotation.y += dt * 0.72;
    }
    if (gfx.bedBlanketMesh) {
      gfx.bedBlanketMesh.material.emissive.set(state.enemyBedFlash > 0 ? '#ffffff' : '#000000');
      gfx.bedBlanketMesh.material.emissiveIntensity = state.enemyBedFlash > 0 ? 0.9 : 0;
    }

    // 7. 3D Diamonds Erupting & Collecting
    for (let i = state.diamonds.length - 1; i >= 0; i--) {
      const d = state.diamonds[i];
      d.age += dt;
      d.mesh.rotation.y += dt * 5.2;
      d.mesh.rotation.x += dt * 3.4;

      if (d.age < d.collectAt) {
        d.vy -= 18.0 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        if (d.mesh.position.y < 0.3) {
          d.mesh.position.y = 0.3;
          d.vy = Math.abs(d.vy) * 0.42;
          d.vx *= 0.7;
          d.vz *= 0.7;
        }
      } else {
        // Zip toward top-left cash counter in 2D FX overlay & award cash
        const scr = worldToScreen(d.mesh.position.x, d.mesh.position.y, d.mesh.position.z);
        state.flyingGems.push({
          sx: scr.x,
          sy: scr.y,
          tx: 46,
          ty: 28,
          t: 0,
          dur: 0.36,
          cashVal: d.cashVal,
        });
        gfx.fxGroup.remove(d.mesh);
        state.diamonds.splice(i, 1);
      }
    }

    // 8. 3D Voxel Debris Particles (1 InstancedMesh!)
    let dCount = 0;
    for (let i = state.debris.length - 1; i >= 0; i--) {
      const p = state.debris[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.debris.splice(i, 1);
        continue;
      }
      p.vy -= 19.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rotX += p.rx * dt;
      p.rotY += p.ry * dt;
      if (gfx.debrisInst && dCount < 72) {
        const sc = clamp(p.life / p.maxLife, 0, 1) * p.baseScale;
        _vPos.set(p.x, p.y, p.z);
        _eTmp.set(p.rotX, p.rotY, 0);
        _qTmp.setFromEuler(_eTmp);
        _vScl.set(sc, sc, sc);
        _m4.compose(_vPos, _qTmp, _vScl);
        gfx.debrisInst.setMatrixAt(dCount, _m4);
        _cTmp.set(p.col);
        if (p.isGlow) _cTmp.multiplyScalar(1.45);
        gfx.debrisInst.setColorAt(dCount, _cTmp);
        dCount++;
      }
    }
    if (gfx.debrisInst) {
      gfx.debrisInst.count = dCount;
      if (dCount > 0) {
        gfx.debrisInst.instanceMatrix.needsUpdate = true;
        if (gfx.debrisInst.instanceColor) gfx.debrisInst.instanceColor.needsUpdate = true;
      }
    }

    // 9. 3D Shockwave Rings (spin via Group.rotation.y!)
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.age += dt;
      const u = clamp(sw.age / sw.dur, 0, 1);
      if (u >= 1) {
        gfx.fxGroup.remove(sw.group);
        state.shockwaves.splice(i, 1);
        continue;
      }
      const s = lerp(0.5, sw.maxScale, 1 - Math.pow(1 - u, 3));
      sw.group.scale.set(s, 1, s);
      sw.group.rotation.y += dt * 2.0;
      sw.mat.opacity = (1 - u) * 0.85;
    }

    // 10. 2D Overlay FX timers (Flying Gems, Floating Texts, Slash Trails)
    for (let i = state.flyingGems.length - 1; i >= 0; i--) {
      const fg = state.flyingGems[i];
      fg.t += dt / fg.dur;
      if (fg.t >= 1) {
        grantCash(fg.cashVal);
        SFX.coin(state.time);
        state.flyingGems.splice(i, 1);
      }
    }
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      state.floatingTexts[i].age += dt;
      if (state.floatingTexts[i].age >= state.floatingTexts[i].dur) state.floatingTexts.splice(i, 1);
    }
    for (let i = state.slashTrails.length - 1; i >= 0; i--) {
      state.slashTrails[i].age += dt;
      if (state.slashTrails[i].age >= state.slashTrails[i].dur) state.slashTrails.splice(i, 1);
    }

    // 11. Cinematic Camera Framing + Dynamic Shake & Raid Focus
    if (gfx.camera) {
      const camTargetX = state.raidActive ? 1.4 : 1.85 + Math.sin(t * 0.45) * 0.3;
      const camTargetY = state.raidActive ? 10.0 : (state.dragon ? 11.6 : 10.6);
      const camTargetZ = state.raidActive ? 14.2 : (state.dragon ? 24.4 : 22.8);
      const lookY = state.raidActive ? 0.6 : 1.65;
      const lookZ = state.raidActive ? -12.0 : -6.5;

      const shk = state.shake * 0.48;
      const sx = shk > 0.005 ? (Math.random() - 0.5) * shk : 0;
      const sy = shk > 0.005 ? (Math.random() - 0.5) * shk : 0;

      gfx.camera.position.x = lerp(gfx.camera.position.x, camTargetX, clamp(dt * 4.5, 0, 1)) + sx;
      gfx.camera.position.y = lerp(gfx.camera.position.y, camTargetY, clamp(dt * 4.5, 0, 1)) + sy;
      gfx.camera.position.z = lerp(gfx.camera.position.z, camTargetZ, clamp(dt * 4.5, 0, 1));
      gfx.camera.lookAt(0, lookY, lookZ);
    }
  }

  // ===== RENDERING (2-PASS HDR BLOOM + CRISP 2D DIEGETIC FX) =====
  function renderFrame() {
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
    updateHudDOM();
  }

  function renderFxOverlay() {
    if (!fxCtx) return;
    fxCtx.save();
    fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
    fxCtx.clearRect(0, 0, viewW, viewH);

    // 2. Urgent World-Projected TNT Fuse Callouts ("TAP TO PUNT!")
    for (let i = 0; i < state.tnts.length; i++) {
      const t = state.tnts[i];
      const p = worldToScreen(t.x, t.y + 1.15, t.z);
      if (!p.visible) continue;
      const pct = clamp(t.fuse / t.maxFuse, 0, 1);

      // Fuse countdown ring
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, 26, 0, Math.PI * 2);
      fxCtx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      fxCtx.lineWidth = 6;
      fxCtx.stroke();

      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, 26, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
      fxCtx.strokeStyle = pct < 0.35 ? '#ef4444' : '#fde047';
      fxCtx.lineWidth = 4.5;
      fxCtx.stroke();

      // Squared crisp Minecraft tag
      fxCtx.font = '900 11px "Trebuchet MS", system-ui, sans-serif';
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      const lbl = `PUNT ${t.fuse.toFixed(1)}s`;
      const lw = fxCtx.measureText(lbl).width + 14;
      fxCtx.fillStyle = '#b91c1c';
      fxCtx.fillRect(p.x - lw * 0.5, p.y - 46, lw, 20);
      fxCtx.strokeStyle = '#fef08a';
      fxCtx.lineWidth = 2;
      fxCtx.strokeRect(p.x - lw * 0.5, p.y - 46, lw, 20);
      fxCtx.fillStyle = '#ffffff';
      fxCtx.fillText(lbl, p.x, p.y - 36);
    }

    // 3. Ambush Mob Tap Callouts
    for (let i = 0; i < state.ambushes.length; i++) {
      const m = state.ambushes[i];
      const p = worldToScreen(m.x, m.y + 2.1, m.z);
      if (!p.visible) continue;
      fxCtx.font = '900 11px "Trebuchet MS", system-ui, sans-serif';
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      const lbl = 'TAP TO SLASH!';
      const lw = fxCtx.measureText(lbl).width + 12;
      fxCtx.fillStyle = m.kind === 'creeper' ? '#15803d' : '#334155';
      fxCtx.fillRect(p.x - lw * 0.5, p.y - 11, lw, 20);
      fxCtx.strokeStyle = '#fef08a';
      fxCtx.lineWidth = 2;
      fxCtx.strokeRect(p.x - lw * 0.5, p.y - 11, lw, 20);
      fxCtx.fillStyle = '#ffffff';
      fxCtx.fillText(lbl, p.x, p.y - 1);
    }

    // 4. Crisp Diagonal Slash Trails
    for (let i = 0; i < state.slashTrails.length; i++) {
      const s = state.slashTrails[i];
      const u = clamp(s.age / s.dur, 0, 1);
      fxCtx.save();
      fxCtx.translate(s.x, s.y);
      fxCtx.rotate(s.ang);
      fxCtx.globalAlpha = 1 - u;
      fxCtx.fillStyle = '#67e8f9';
      fxCtx.fillRect(-68 * (0.4 + u * 0.8), -4 * (1 - u), 136 * (0.4 + u * 0.8), 8 * (1 - u));
      fxCtx.fillStyle = '#ffffff';
      fxCtx.fillRect(-52 * (0.4 + u * 0.8), -2 * (1 - u), 104 * (0.4 + u * 0.8), 4 * (1 - u));
      fxCtx.restore();
    }

    // 5. Flying Diamond Gems to Top-Left Cash Counter
    for (let i = 0; i < state.flyingGems.length; i++) {
      const fg = state.flyingGems[i];
      const u = clamp(fg.t, 0, 1);
      const ease = u * u * (3 - 2 * u);
      const gx = lerp(fg.sx, fg.tx, ease);
      const gy = lerp(fg.sy, fg.ty, ease) - Math.sin(u * Math.PI) * 34;
      fxCtx.save();
      fxCtx.translate(gx, gy);
      fxCtx.rotate(Math.PI * 0.25);
      fxCtx.fillStyle = '#22d3ee';
      fxCtx.fillRect(-6, -6, 12, 12);
      fxCtx.strokeStyle = '#ecfeff';
      fxCtx.lineWidth = 2;
      fxCtx.strokeRect(-6, -6, 12, 12);
      fxCtx.restore();
    }

    // 6. Floating Blocky Damage & Cash Popups
    for (let i = 0; i < state.floatingTexts.length; i++) {
      const ft = state.floatingTexts[i];
      const u = clamp(ft.age / ft.dur, 0, 1);
      const p = worldToScreen(ft.wx, ft.wy + u * 1.4, ft.wz);
      if (!p.visible) continue;
      fxCtx.save();
      fxCtx.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1;
      fxCtx.font = `900 ${ft.size}px "Trebuchet MS", system-ui, sans-serif`;
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.fillStyle = '#0f172a';
      fxCtx.fillText(ft.text, p.x + 2, p.y + 2);
      fxCtx.fillStyle = ft.color;
      fxCtx.fillText(ft.text, p.x, p.y);
      fxCtx.restore();
    }

    // 7. Brief Impact Flash & Void Storm Edge Glow
    if (state.screenFlash > 0.01) {
      fxCtx.fillStyle = state.screenFlashColor;
      fxCtx.globalAlpha = state.screenFlash * 0.36;
      fxCtx.fillRect(0, 0, viewW, viewH);
    } else if (state.voidTimer < 12 && state.phase === 'playing') {
      const pulse = 0.09 + 0.07 * Math.sin(state.time * 7.5);
      const g = fxCtx.createRadialGradient(viewW * 0.5, viewH * 0.5, viewW * 0.28, viewW * 0.5, viewH * 0.5, viewH * 0.68);
      g.addColorStop(0, 'rgba(88, 28, 135, 0)');
      g.addColorStop(1, `rgba(126, 34, 206, ${pulse.toFixed(3)})`);
      fxCtx.fillStyle = g;
      fxCtx.fillRect(0, 0, viewW, viewH);
    }

    fxCtx.restore();
  }

  // ===== HUD DOM SYNC (CACHED WRITES) =====
  function setCachedText(key, el, val) {
    if (hudCache[key] !== val) { hudCache[key] = val; el.textContent = val; }
  }
  function setCachedStyle(key, el, prop, val) {
    if (hudCache[key] !== val) { hudCache[key] = val; el.style[prop] = val; }
  }
  function setCachedClass(key, el, cls, flag) {
    const b = Boolean(flag);
    if (hudCache[key] !== b) { hudCache[key] = b; el.classList.toggle(cls, b); }
  }

  function updateHudDOM() {
    if (!ui) return;

    setCachedText('cash', ui.cashVal, formatMoney(state.displayCash));
    setCachedClass('cashPunch', ui.cashFloat, 'punch', state.cashPunch > 0.02);
    setCachedText('island', ui.islandTag, `ISLAND ${state.islandTier}`);
    const hasStreak = state.streak >= 2;
    setCachedClass('streakHid', ui.streakTag, 'hidden', !hasStreak);
    if (hasStreak) setCachedText('streak', ui.streakTag, `x${state.streak}`);

    const bedPct = clamp((state.enemyBedHp / Math.max(1, state.enemyBedMaxHp)) * 100, 0, 100);
    const trailPct = clamp((state.enemyBedTrailHp / Math.max(1, state.enemyBedMaxHp)) * 100, 0, 100);
    setCachedStyle('bedW', ui.bedFill, 'width', `${bedPct.toFixed(1)}%`);
    setCachedStyle('bedTW', ui.bedTrail, 'width', `${trailPct.toFixed(1)}%`);
    setCachedText('bedLbl', ui.bedHpLbl, `BED ${Math.ceil(bedPct)}%`);
    setCachedClass('bedHit', ui.bedBarFrame, 'hit', state.enemyBedFlash > 0.02);

    const secs = Math.ceil(state.voidTimer);
    setCachedText('voidS', ui.voidVal, `${secs}s`);
    setCachedClass('voidUrg', ui.voidBadge, 'urgent', state.voidTimer < 12);

    const q = getActiveQuest();
    const qPct = clamp((state.questProgress / Math.max(1, q.target)) * 100, 0, 100);
    setCachedStyle('goalW', ui.goalFill, 'width', `${qPct.toFixed(0)}%`);
    setCachedText('goalT', ui.goalText, `${q.label} · ${Math.min(state.questProgress, q.target)}/${q.target}`);
    setCachedText('goalR', ui.goalReward, `+${formatMoney(q.reward * getTierSpec(state.islandTier).cashMult)}`);

    const hpPct = clamp((state.heroHp / Math.max(1, state.heroMaxHp)) * 100, 0, 100);
    setCachedStyle('hpW', ui.heroHpFill, 'width', `${hpPct.toFixed(1)}%`);
    setCachedClass('hpLow', ui.heroHpFill, 'low', hpPct < 35);

    syncUpgradeSlot('pick', ui.upgPickBtn, ui.upgPickLv, ui.upgPickCost, state.upgrades.pickaxe, PICKAXE_TIERS);
    syncUpgradeSlot('armor', ui.upgArmorBtn, ui.upgArmorLv, ui.upgArmorCost, state.upgrades.armor, ARMOR_TIERS);
    syncUpgradeSlot('luck', ui.upgLuckBtn, ui.upgLuckLv, ui.upgLuckCost, state.upgrades.luck, LUCK_TIERS);

    const raidReady = !state.raidActive && (state.raidCharge >= 100 || state.bridgeTiles >= 6);
    const raidPct = state.raidActive ? clamp((state.raidTimer / 3.2) * 100, 0, 100) : (raidReady ? 100 : clamp(Math.max(state.raidCharge, (state.bridgeTiles / 6) * 100), 0, 100));
    setCachedStyle('raidH', ui.raidFill, 'height', `${raidPct.toFixed(0)}%`);
    setCachedText('raidV', ui.raidVal, state.raidActive ? 'RAID!' : (raidReady ? 'GO!' : `${Math.floor(raidPct)}%`));
    setCachedClass('raidR', ui.raidBtn, 'ready', raidReady);
    setCachedClass('raidA', ui.raidBtn, 'active', state.raidActive);

    const feverReady = state.feverTimer <= 0 && state.feverCharge >= 100;
    const feverPct = state.feverTimer > 0 ? clamp((state.feverTimer / state.feverDuration) * 100, 0, 100) : clamp(state.feverCharge, 0, 100);
    setCachedStyle('fevH', ui.feverFill, 'height', `${feverPct.toFixed(0)}%`);
    setCachedText('fevV', ui.feverVal, state.feverTimer > 0 ? `${state.feverTimer.toFixed(0)}s` : (feverReady ? 'GO!' : `${Math.floor(feverPct)}%`));
    setCachedClass('fevR', ui.feverBtn, 'ready', feverReady);
    setCachedClass('fevA', ui.feverBtn, 'active', state.feverTimer > 0);
  }

  function syncUpgradeSlot(prefix, btn, lvEl, costEl, lv, tiers) {
    setCachedText(prefix + '_lv', lvEl, lv >= 6 ? 'MAX' : `LV ${lv}`);
    if (lv >= 6) {
      setCachedText(prefix + '_c', costEl, 'MAX');
      setCachedClass(prefix + '_m', btn, 'maxed', true);
      setCachedClass(prefix + '_a', btn, 'affordable', false);
    } else {
      const next = tiers[lv];
      setCachedText(prefix + '_c', costEl, formatMoney(next.cost));
      setCachedClass(prefix + '_m', btn, 'maxed', false);
      setCachedClass(prefix + '_a', btn, 'affordable', state.cash >= next.cost);
    }
  }

  function updateMuteBtn() {
    if (!ui) return;
    ui.soundOnSvg.classList.toggle('hidden', !state.soundOn);
    ui.soundOffSvg.classList.toggle('hidden', state.soundOn);
  }

  // ===== INPUT & HIT-TESTING (GENEROUS MOBILE TAP / SWIPE FOR TNT & MOBS) =====
  function tryTapActionAt(sx, sy) {
    if (state.phase !== 'playing' || state.roulette.active) return false;

    // Priority 1: Live 3D TNT Punt!
    let bestTnt = null;
    let bestDist = 78;
    for (let i = 0; i < state.tnts.length; i++) {
      const t = state.tnts[i];
      const p = worldToScreen(t.x, t.y + 0.4, t.z);
      if (!p.visible) continue;
      const d = Math.hypot(sx - p.x, sy - p.y);
      if (d < bestDist) { bestDist = d; bestTnt = t; }
    }
    if (bestTnt) {
      puntTnt(bestTnt);
      return true;
    }

    // Priority 2: Ambush Creeper / Skeleton Slash!
    let bestMob = null;
    bestDist = 80;
    for (let i = 0; i < state.ambushes.length; i++) {
      const m = state.ambushes[i];
      const p = worldToScreen(m.x, m.y + 0.9, m.z);
      if (!p.visible) continue;
      const d = Math.hypot(sx - p.x, sy - p.y);
      if (d < bestDist) { bestDist = d; bestMob = m; }
    }
    if (bestMob) {
      slashAmbush(bestMob, sx, sy);
      return true;
    }

    return false;
  }

  function bindInputEvents() {
    ui.canvas.addEventListener('pointerdown', e => {
      SFX.unlock();
      state.pointerDown = true;
      state.pointerId = e.pointerId;
      const rect = ui.canvas.getBoundingClientRect();
      const sx = (e.clientX - rect.left) * viewW / Math.max(1, rect.width);
      const sy = (e.clientY - rect.top) * viewH / Math.max(1, rect.height);
      state.pointerX = sx;
      state.pointerY = sy;

      if (!tryTapActionAt(sx, sy)) {
        state.holdingMine = true;
        swingPickaxe();
      }
    });

    window.addEventListener('pointermove', e => {
      if (!state.pointerDown || e.pointerId !== state.pointerId) return;
      const rect = ui.canvas.getBoundingClientRect();
      const sx = (e.clientX - rect.left) * viewW / Math.max(1, rect.width);
      const sy = (e.clientY - rect.top) * viewH / Math.max(1, rect.height);
      // Allow swiping across ambush mobs or live TNT cleanly!
      if (Math.hypot(sx - state.pointerX, sy - state.pointerY) > 12) {
        state.pointerX = sx;
        state.pointerY = sy;
        tryTapActionAt(sx, sy);
      }
    });

    const endPtr = e => {
      if (e.pointerId === state.pointerId || !state.pointerId) {
        state.pointerDown = false;
        state.holdingMine = false;
        state.pointerId = null;
      }
    };
    window.addEventListener('pointerup', endPtr);
    window.addEventListener('pointercancel', endPtr);

    window.addEventListener('keydown', e => {
      if (e.code === 'Space') {
        e.preventDefault();
        SFX.unlock();
        state.spaceHeld = true;
        swingPickaxe();
      } else if (e.code === 'KeyR') {
        SFX.unlock();
        triggerRaid();
      } else if (e.code === 'KeyF') {
        SFX.unlock();
        triggerFever();
      }
    });

    window.addEventListener('keyup', e => {
      if (e.code === 'Space') state.spaceHeld = false;
    });

    ui.upgPickBtn.addEventListener('click', () => { SFX.unlock(); buyUpgrade('pickaxe'); });
    ui.upgArmorBtn.addEventListener('click', () => { SFX.unlock(); buyUpgrade('armor'); });
    ui.upgLuckBtn.addEventListener('click', () => { SFX.unlock(); buyUpgrade('luck'); });
    ui.raidBtn.addEventListener('click', () => { SFX.unlock(); triggerRaid(); });
    ui.feverBtn.addEventListener('click', () => { SFX.unlock(); triggerFever(); });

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

    window.addEventListener('resize', resizeViewport);
    document.addEventListener('visibilitychange', syncBgmPlayback);
  }

  // ===== CLOUD SAVE & GLOBAL LEADERBOARD =====
  function markSaveDirty(immediate) {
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
      syncHeroGearVisuals();
      updateMuteBtn();
      syncBgmPlayback();
    } catch (_) {}
  }

  async function openLeaderboardModal() {
    ui.lbYourBest.textContent = `YOUR BEST RUN: ${formatMoney(state.bestScore)} · MAX ISLAND ${state.highestTier}`;
    ui.lbList.innerHTML = '<div class="lb-empty">LOADING TOP SKYBRAWL CHAMPIONS...</div>';
    ui.lbOverlay.classList.remove('hidden');

    try {
      const res = await lib.getTopNEntriesFromLeaderboard?.(5);
      const entries = Array.isArray(res) ? res : (Array.isArray(res?.entries) ? res.entries : []);
      state.globalLeaderboard = entries.slice(0, 5);
    } catch (_) {}

    if (!state.globalLeaderboard || state.globalLeaderboard.length === 0) {
      ui.lbList.innerHTML = '<div class="lb-empty">SMASH A SKY BED TO CLAIM RANK #1</div>';
      return;
    }

    let html = '';
    for (let i = 0; i < state.globalLeaderboard.length; i++) {
      const e = state.globalLeaderboard[i];
      const name = String(e.username || e.playerName || e.name || `SkyHero #${i + 1}`).slice(0, 18);
      const score = Number(e.score ?? e.value ?? 0);
      const isMe = Boolean(e.isCurrentUser || e.isMe);
      html += `<div class="lb-item${isMe ? ' me' : ''}"><span>#${i + 1} ${name}</span><span>${formatMoney(score)}</span></div>`;
    }
    ui.lbList.innerHTML = html;
  }

  // ===== BOOT & ASTROCADE ENTRYPOINT =====
  function bindDOM() {
    ui = {
      canvas: document.getElementById('gameCanvas'),
      fxCanvas: document.getElementById('fxCanvas'),
      cashFloat: document.getElementById('cashFloat'),
      cashVal: document.getElementById('cashVal'),
      islandTag: document.getElementById('islandTag'),
      streakTag: document.getElementById('streakTag'),
      bedBarFrame: document.getElementById('bedBarFrame'),
      bedTrail: document.getElementById('bedTrail'),
      bedFill: document.getElementById('bedFill'),
      bedHpLbl: document.getElementById('bedHpLbl'),
      voidBadge: document.getElementById('voidBadge'),
      voidVal: document.getElementById('voidVal'),
      goalFill: document.getElementById('goalFill'),
      goalText: document.getElementById('goalText'),
      goalReward: document.getElementById('goalReward'),
      lbBtn: document.getElementById('lbBtn'),
      muteBtn: document.getElementById('muteBtn'),
      soundOnSvg: document.getElementById('soundOnSvg'),
      soundOffSvg: document.getElementById('soundOffSvg'),
      toastStack: document.getElementById('toastStack'),
      heroHpFill: document.getElementById('heroHpFill'),
      upgPickBtn: document.getElementById('upgPickBtn'),
      upgPickLv: document.getElementById('upgPickLv'),
      upgPickCost: document.getElementById('upgPickCost'),
      pickSvgHeadA: document.getElementById('pickSvgHeadA'),
      pickSvgHeadB: document.getElementById('pickSvgHeadB'),
      pickSvgHeadC: document.getElementById('pickSvgHeadC'),
      upgArmorBtn: document.getElementById('upgArmorBtn'),
      upgArmorLv: document.getElementById('upgArmorLv'),
      upgArmorCost: document.getElementById('upgArmorCost'),
      armorSvgTop: document.getElementById('armorSvgTop'),
      armorSvgMid: document.getElementById('armorSvgMid'),
      upgLuckBtn: document.getElementById('upgLuckBtn'),
      upgLuckLv: document.getElementById('upgLuckLv'),
      upgLuckCost: document.getElementById('upgLuckCost'),
      raidBtn: document.getElementById('raidBtn'),
      raidFill: document.getElementById('raidFill'),
      raidVal: document.getElementById('raidVal'),
      feverBtn: document.getElementById('feverBtn'),
      feverFill: document.getElementById('feverFill'),
      feverVal: document.getElementById('feverVal'),
      rouletteOverlay: document.getElementById('rouletteOverlay'),
      rouletteViewport: document.getElementById('rouletteViewport'),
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
    fxCtx = ui.fxCanvas.getContext('2d');
  }

  function frame(ts) {
    const dtMs = lastTs ? (ts - lastTs) : 16.67;
    const rawDt = dtMs / 1000;
    lastTs = ts;
    if (!perfGuard.tripped && gfx.post && gfx.post.enabled && dtMs > 0 && dtMs < 150) {
      if (perfGuard.warmup > 0) {
        perfGuard.warmup--;
      } else {
        perfGuard.accumMs += dtMs;
        perfGuard.frames++;
        if (perfGuard.frames >= 25) {
          if (perfGuard.accumMs / perfGuard.frames > 24) {
            gfx.post.enabled = false;
            perfGuard.tripped = true;
          }
          perfGuard.accumMs = 0;
          perfGuard.frames = 0;
        }
      }
    }
    stepSimulation(rawDt);
    renderFrame();
    requestAnimationFrame(frame);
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
              onChange: val => { cfg.mineSpeed = clamp(Number(val) || 1.0, 0.5, 2.5); },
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
              onChange: val => { cfg.hazardIntensity = clamp(Number(val) || 1.0, 0.5, 2.0); },
            },
            'Lucky Jackpot Rate': {
              key: 'luckyJackpotRate',
              type: 'slider',
              min: 0.5,
              max: 2.5,
              step: 0.1,
              onChange: val => { cfg.luckyJackpotRate = clamp(Number(val) || 1.0, 0.5, 2.5); },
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
      preloadAudio();
      initThreeScene();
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

  // Lightweight inspection & Chrome WebGL verification helpers
  window.__ob3d = {
    getState() {
      return {
        phase: state.phase,
        cash: Math.floor(state.cash),
        islandTier: state.islandTier,
        bedHp: state.enemyBedHp,
        bedMaxHp: state.enemyBedMaxHp,
        heroHp: state.heroHp,
        bridgeTiles: state.bridgeTiles,
        blocksBroken: state.blocksBroken,
        isRainbowBlock: state.isRainbowBlock,
        voidTimer: Number(state.voidTimer.toFixed(1)),
        activeTnts: state.tnts.length,
        activeAmbushes: state.ambushes.length,
        activeAllies: state.allies.length,
        activeDefenders: state.defenders.length,
        rouletteActive: state.roulette.active,
        dragonActive: Boolean(state.dragon),
        raidActive: state.raidActive,
        feverActive: state.feverTimer > 0,
        postEnabled: Boolean(gfx.post && gfx.post.enabled),
        upgrades: Object.assign({}, state.upgrades),
      };
    },
    startPlay() {
      state.phase = 'playing';
      state.hasInteracted = true;
      if (ui) {
        ui.defeatOverlay.classList.add('hidden');
        ui.lbOverlay.classList.add('hidden');
      }
      swingPickaxe();
      return this.getState();
    },
    triggerRainbow(prizeId) {
      state.hasInteracted = true;
      state.isRainbowBlock = true;
      syncLuckyBlockVisuals();
      if (prizeId === 'dragon_now') {
        spawnEnderDragonSwoop();
      } else {
        startRainbowRoulette(prizeId);
      }
      return this.getState();
    },
    spawnLiveTnt() {
      state.hasInteracted = true;
      spawnLiveTnt();
      return this.getState();
    },
    advanceBridge(n = 8, withGolem = true) {
      state.hasInteracted = true;
      const need = Math.max(0, clamp(Math.floor(n), 1, BRIDGE_MAX) - state.bridgeTiles);
      if (need > 0) addBridgeSlabs(need);
      if (withGolem && state.allies.length === 0) spawnAllyGolem(false);
      return this.getState();
    },
    setVoidTimer(sec) {
      state.voidTimer = clamp(Number(sec) || 10, 1, 90);
      return this.getState();
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => { if (!booted && typeof lib === 'undefined') run('play'); }, 50);
    });
  } else {
    setTimeout(() => { if (!booted && typeof lib === 'undefined') run('play'); }, 50);
  }
})();
