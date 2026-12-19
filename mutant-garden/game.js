(() => {
  'use strict';

  const THREE = window.THREE;

  // ===== WORLD & GAMEPLAY CONSTANTS =====
  const GRID_COLS = 3;
  const GRID_ROWS = 3;
  const PLOT_PITCH = 3.05;
  const PLOT_SIZE = 2.48;
  const PLOT_Z_OFFSET = 0.55;
  const SOIL_PLANE_Y = 0.52;
  const CROP_SWIPE_Y = 0.92;

  const SCARECROW_WORLD = { x: -4.45, y: 0, z: -4.85 };
  const SPRINKLER_WORLD = { x: 0.0, y: 0, z: -4.95 };

  const DEFAULT_CONFIG = {
    weatherCycleSec: 22,
    growthSpeed: 1.0,
    blightDifficulty: 1.0,
    shopRestockSec: 45,
  };

  // Crisp 100% inline SVG emblems (ZERO system emojis)
  const WEATHER_SVGS = {
    sunny: '<svg viewBox="0 0 24 24" width="15" height="15"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    thunder: '<svg viewBox="0 0 24 24" width="15" height="15"><path d="M13 2L4.5 13.5H11L10 22l9.5-11.5H13L13 2z" fill="currentColor"/></svg>',
    rainbow: '<svg viewBox="0 0 24 24" width="15" height="15"><path d="M3 18a9 9 0 0 1 18 0" fill="none" stroke="#d94f8a" stroke-width="2.2" stroke-linecap="round"/><path d="M6 18a6 6 0 0 1 12 0" fill="none" stroke="#e09a26" stroke-width="2.2" stroke-linecap="round"/><path d="M9 18a3 3 0 0 1 6 0" fill="none" stroke="#2f9e73" stroke-width="2.2" stroke-linecap="round"/></svg>',
    blood: '<svg viewBox="0 0 24 24" width="15" height="15"><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" fill="currentColor"/></svg>',
    meteor: '<svg viewBox="0 0 24 24" width="15" height="15"><circle cx="9" cy="15" r="4.2" fill="currentColor"/><path d="M12 12l8-8M9 9l5-5M15 15l5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  };

  const SEED_SVGS = {
    carrot: '<svg class="seed-svg" viewBox="0 0 24 24"><path d="M12 4c-1.5 0-2.5 1.8-1.4 3.4M12 4c1.5 0 2.5 1.8 1.4 3.4M12 3v4.5" stroke="#2d8653" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M7.5 8.5c0-1.6 9-1.6 9 0 0 3.6-2.8 10.5-4.5 12.2-1.7-1.7-4.5-8.6-4.5-12.2z" fill="#e87a2e" stroke="#9e4810" stroke-width="1.3"/></svg>',
    tulip: '<svg class="seed-svg" viewBox="0 0 24 24"><path d="M12 21v-7M12 18c-3.5 0-5-2-5-4.5 2.5 0 4.2 1 5 3M12 18c3.5 0 5-2 5-4.5-2.5 0-4.2 1-5 3" stroke="#2d8653" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M7.5 8c0-2.2 1.8-4 4.5-4.5C14.7 4 16.5 5.8 16.5 8c0 3.4-2 5.8-4.5 5.8S7.5 11.4 7.5 8z" fill="#e85d90" stroke="#9e2452" stroke-width="1.3"/></svg>',
    moonberry: '<svg class="seed-svg" viewBox="0 0 24 24"><path d="M8 7c1.6-1.5 3.4-1.5 4 0 .6-1.5 2.4-1.5 4 0" stroke="#2a805c" stroke-width="1.8" stroke-linecap="round" fill="none"/><circle cx="9.2" cy="12.2" r="3.6" fill="#468be6" stroke="#1e4a8f" stroke-width="1.2"/><circle cx="14.8" cy="12.2" r="3.6" fill="#5da6f5" stroke="#1e4a8f" stroke-width="1.2"/><circle cx="12" cy="16.2" r="3.8" fill="#3272cf" stroke="#1e4a8f" stroke-width="1.2"/></svg>',
    starfruit: '<svg class="seed-svg" viewBox="0 0 24 24"><path d="M12 2.5l2.7 6.1 6.6.7-5 4.4 1.5 6.5L12 16.8 6.2 20.2l1.5-6.5-5-4.4 6.6-.7z" fill="#eab324" stroke="#9a6412" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    lotus: '<svg class="seed-svg" viewBox="0 0 24 24"><path d="M12 4.5C9.5 8.5 9.5 13 12 17c2.5-4 2.5-8.5 0-12.5z" fill="#5fd8e8" stroke="#167487" stroke-width="1.2"/><path d="M5.5 10c1 4.2 3.5 7 6.5 7.5C10.5 13.5 8.8 11 5.5 10zM18.5 10c-1 4.2-3.5 7-6.5 7.5 1.5-4 3.2-6.5 6.5-7.5z" fill="#32b8cc" stroke="#167487" stroke-width="1.2"/><ellipse cx="12" cy="18.6" rx="6.5" ry="2" fill="#2d8653"/></svg>',
    dragon: '<svg class="seed-svg" viewBox="0 0 24 24"><path d="M12 3l1.8 3.6 3.8-1.2-1 3.8 3.4 2-3.2 2.4.8 3.8-3.8-1-1.8 3.6-1.8-3.6-3.8 1 .8-3.8-3.2-2.4 3.4-2-1-3.8 3.8 1.2z" fill="#35a866" stroke="#1c613a" stroke-width="1.1"/><circle cx="12" cy="12" r="5.6" fill="#e13c6b" stroke="#8a1a3d" stroke-width="1.3"/></svg>',
    void: '<svg class="seed-svg" viewBox="0 0 24 24"><path d="M12 20v-7M12 16l-4-3M12 15l4-3" stroke="#3f2c59" stroke-width="2.2" stroke-linecap="round"/><polygon points="12,3 16,8 12,13 8,8" fill="#8b5cf6" stroke="#4c1d95" stroke-width="1.2"/><polygon points="6.5,9.5 9,12.5 6.5,15.5 4,12.5" fill="#a78bfa" stroke="#4c1d95" stroke-width="1.1"/><polygon points="17.5,9.5 20,12.5 17.5,15.5 15,12.5" fill="#a78bfa" stroke="#4c1d95" stroke-width="1.1"/></svg>',
    galaxy: '<svg class="seed-svg" viewBox="0 0 24 24"><path d="M12 5.5c.4-1.8 1.4-2.8 2.6-2.8" stroke="#d99726" stroke-width="2" stroke-linecap="round" fill="none"/><ellipse cx="12" cy="13" rx="6.8" ry="5.8" fill="#5b46b8" stroke="#2c1f6e" stroke-width="1.4"/><ellipse cx="12" cy="13" rx="10.2" ry="2.6" transform="rotate(-16 12 13)" fill="none" stroke="#eab324" stroke-width="1.9"/></svg>',
  };

  const UPGRADE_SVGS = {
    scythe: '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M5 19L16 8M16 8c1.5-2.5 4-3.5 5-3.5-1.2 4.5-4.5 7.5-9 7.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    sprinkler: '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M12 20v-7M6 13h12M12 9V5M7 8l2 2M17 8l-2 2M4 10l2 1M20 10l-2 1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    scarecrow: '<svg viewBox="0 0 24 24" width="16" height="16"><circle cx="12" cy="6.5" r="2.8" fill="currentColor"/><path d="M12 9.5V20M8 13h8M9 16.5h6M7 6.5h2M15 6.5h2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  };

  const SEEDS = [
    { id: 'carrot',    name: 'Carrot',         cost: 10,     growSec: 5.0,  baseValue: 25,     tier: 'common', color: '#f97316', glow: '#fed7aa', stockMode: 'infinite' },
    { id: 'tulip',     name: 'Glow Tulip',     cost: 40,     growSec: 6.5,  baseValue: 95,     tier: 'common', color: '#ec4899', glow: '#fbcfe8', stockMode: 'infinite' },
    { id: 'moonberry', name: 'Moon Berry',     cost: 160,    growSec: 8.0,  baseValue: 360,    tier: 'common', color: '#3b82f6', glow: '#bae6fd', stockMode: 'infinite' },
    { id: 'starfruit', name: 'Gold Starfruit', cost: 650,    growSec: 9.5,  baseValue: 1450,   tier: 'rare',   color: '#eab308', glow: '#fef08a', stockMode: 'infinite' },
    { id: 'lotus',     name: 'Crystal Lotus',  cost: 2500,   growSec: 11.0, baseValue: 5800,   tier: 'rare',   color: '#06b6d4', glow: '#a5f3fc', stockMode: 'rare'     },
    { id: 'dragon',    name: 'Dragon Melon',   cost: 9500,   growSec: 12.5, baseValue: 24000,  tier: 'mythic', color: '#f43f5e', glow: '#fda4af', stockMode: 'mythic'   },
    { id: 'void',      name: 'Void Orchard',   cost: 38000,  growSec: 14.0, baseValue: 105000, tier: 'mythic', color: '#8b5cf6', glow: '#ddd6fe', stockMode: 'mythic'   },
    { id: 'galaxy',    name: 'Galaxy Pumpkin', cost: 150000, growSec: 15.5, baseValue: 460000, tier: 'mythic', color: '#6366f1', glow: '#c7d2fe', stockMode: 'mythic'   },
  ];

  const SEED_MAP = Object.create(null);
  for (let i = 0; i < SEEDS.length; i++) SEED_MAP[SEEDS[i].id] = SEEDS[i];

  const MUTATIONS = {
    gold:      { id: 'gold',      label: 'GOLD',      mult: 3,  color: '#f5be35', hex: 0xf5be35, bg: '#b87a12' },
    shocked:   { id: 'shocked',   label: 'SHOCKED',   mult: 12, color: '#38bdf8', hex: 0x38bdf8, bg: '#0c70a8' },
    rainbow:   { id: 'rainbow',   label: 'PRISM',     mult: 18, color: '#f472b6', hex: 0xf472b6, bg: '#b82e78' },
    blood:     { id: 'blood',     label: 'CRIMSON',   mult: 25, color: '#fb5a72', hex: 0xfb5a72, bg: '#a61b34' },
    celestial: { id: 'celestial', label: 'CELESTIAL', mult: 50, color: '#c084fc', hex: 0xc084fc, bg: '#6d28d9' },
  };

  const WEATHERS = {
    sunny: {
      id: 'sunny',
      name: 'SUNNY BLOOM',
      shortName: 'SUNNY',
      bonusText: '1.35x GROWTH · PLANT FAST',
      cssClass: '',
      growthMult: 1.35,
      mutationId: null,
      accent: '#eab308',
      skyZenith: [0.16, 0.44, 0.56],
      skyMid: [0.46, 0.68, 0.68],
      skyHorizon: [0.99, 0.78, 0.58],
      groundBounce: [0.36, 0.48, 0.34],
      sunColor: [1.35, 1.05, 0.68],
      fogColor: [0.76, 0.78, 0.69],
      fogDensity: 0.0085,
      hemiSky: [1.0, 0.94, 0.84],
      hemiGround: [0.32, 0.44, 0.28],
      hemiInt: 1.08,
      dirColor: [1.0, 0.91, 0.76],
      dirInt: 1.62,
      rimColor: [0.55, 0.85, 0.88],
      rimInt: 0.52,
      lanternInt: 2.0,
      moonStr: 0.0,
      rainbowStr: 0.0,
      starStr: 0.12,
      cloudDark: 0.15,
    },
    thunder: {
      id: 'thunder',
      name: 'THUNDERSTORM',
      shortName: 'THUNDER',
      bonusText: 'LIGHTNING GRANTS SHOCKED x12',
      cssClass: 'storm-thunder',
      growthMult: 1.05,
      mutationId: 'shocked',
      accent: '#38bdf8',
      skyZenith: [0.06, 0.09, 0.24],
      skyMid: [0.15, 0.19, 0.38],
      skyHorizon: [0.24, 0.34, 0.52],
      groundBounce: [0.10, 0.20, 0.22],
      sunColor: [0.35, 0.58, 0.95],
      fogColor: [0.17, 0.25, 0.38],
      fogDensity: 0.013,
      hemiSky: [0.48, 0.62, 0.92],
      hemiGround: [0.14, 0.26, 0.26],
      hemiInt: 0.88,
      dirColor: [0.68, 0.84, 1.0],
      dirInt: 1.15,
      rimColor: [0.22, 0.78, 1.0],
      rimInt: 1.05,
      lanternInt: 4.2,
      moonStr: 0.0,
      rainbowStr: 0.0,
      starStr: 0.15,
      cloudDark: 0.82,
    },
    rainbow: {
      id: 'rainbow',
      name: 'RAINBOW RAIN',
      shortName: 'RAINBOW',
      bonusText: 'PRISM RAIN GRANTS PRISM x18',
      cssClass: 'storm-rainbow',
      growthMult: 1.15,
      mutationId: 'rainbow',
      accent: '#f472b6',
      skyZenith: [0.25, 0.34, 0.66],
      skyMid: [0.60, 0.48, 0.74],
      skyHorizon: [0.96, 0.74, 0.82],
      groundBounce: [0.30, 0.48, 0.42],
      sunColor: [1.12, 0.94, 0.98],
      fogColor: [0.68, 0.60, 0.72],
      fogDensity: 0.0095,
      hemiSky: [0.95, 0.86, 1.0],
      hemiGround: [0.28, 0.46, 0.38],
      hemiInt: 1.14,
      dirColor: [1.0, 0.92, 0.96],
      dirInt: 1.44,
      rimColor: [0.96, 0.52, 0.86],
      rimInt: 0.92,
      lanternInt: 2.8,
      moonStr: 0.0,
      rainbowStr: 1.0,
      starStr: 0.15,
      cloudDark: 0.25,
    },
    blood: {
      id: 'blood',
      name: 'BLOOD MOON',
      shortName: 'BLOOD MOON',
      bonusText: 'LUNAR BEAMS GRANT CRIMSON x25',
      cssClass: 'storm-blood',
      growthMult: 1.0,
      mutationId: 'blood',
      accent: '#fb5a72',
      skyZenith: [0.14, 0.04, 0.12],
      skyMid: [0.38, 0.08, 0.16],
      skyHorizon: [0.68, 0.17, 0.24],
      groundBounce: [0.24, 0.12, 0.16],
      sunColor: [1.45, 0.28, 0.36],
      fogColor: [0.38, 0.13, 0.19],
      fogDensity: 0.0125,
      hemiSky: [0.88, 0.44, 0.50],
      hemiGround: [0.22, 0.14, 0.18],
      hemiInt: 0.90,
      dirColor: [1.0, 0.56, 0.58],
      dirInt: 1.24,
      rimColor: [1.0, 0.18, 0.32],
      rimInt: 1.42,
      lanternInt: 4.5,
      moonStr: 1.0,
      rainbowStr: 0.0,
      starStr: 0.72,
      cloudDark: 0.62,
    },
    meteor: {
      id: 'meteor',
      name: 'METEOR SHOWER',
      shortName: 'METEORS',
      bonusText: 'COMETS GRANT CELESTIAL x50',
      cssClass: 'storm-meteor',
      growthMult: 1.0,
      mutationId: 'celestial',
      accent: '#c084fc',
      skyZenith: [0.04, 0.04, 0.18],
      skyMid: [0.12, 0.09, 0.34],
      skyHorizon: [0.26, 0.15, 0.46],
      groundBounce: [0.14, 0.18, 0.28],
      sunColor: [0.95, 0.68, 1.35],
      fogColor: [0.22, 0.17, 0.38],
      fogDensity: 0.0115,
      hemiSky: [0.64, 0.56, 0.98],
      hemiGround: [0.18, 0.22, 0.32],
      hemiInt: 0.95,
      dirColor: [0.88, 0.78, 1.0],
      dirInt: 1.22,
      rimColor: [0.82, 0.44, 1.0],
      rimInt: 1.35,
      lanternInt: 4.6,
      moonStr: 0.0,
      rainbowStr: 0.0,
      starStr: 1.0,
      cloudDark: 0.42,
    },
  };

  const STORM_ORDER = ['thunder', 'rainbow', 'blood', 'meteor'];
  const SCARECROW_ZAP_CDS = [9999, 11.0, 8.5, 6.5, 5.0];
  const SCARECROW_SLOW = [0, 0.18, 0.32, 0.46, 0.60];

  const UPGRADES = [
    {
      key: 'scythe',
      name: 'GOLD SCYTHE',
      maxLv: 5,
      costs: [350, 1800, 9000, 42000],
      desc: lv => `+${15 * (lv - 1)}% value & Gold luck`,
    },
    {
      key: 'sprinkler',
      name: 'MEGA SPRINKLER',
      maxLv: 5,
      costs: [300, 1600, 8000, 38000],
      desc: lv => `+${20 * (lv - 1)}% speed & Giant odds`,
    },
    {
      key: 'scarecrow',
      name: 'TESLA WARD',
      maxLv: 5,
      costs: [400, 2000, 10000, 46000],
      desc: lv => lv === 1 ? 'Unlock auto-zap & slow pests' : `Zap ${SCARECROW_ZAP_CDS[lv - 1]}s · -${Math.round(SCARECROW_SLOW[lv - 1] * 100)}% spoil`,
    },
  ];

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
  const COMBO_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  const CRATE_REWARDS = [
    { id: 'starfruit', weight: 34 },
    { id: 'lotus',     weight: 28 },
    { id: 'dragon',    weight: 20 },
    { id: 'galaxy',    weight: 18 },
  ];
  const CRATE_STRIP_POOL = ['carrot', 'starfruit', 'lotus', 'dragon', 'galaxy', 'void'];
  const AUDIO_IDS = ['bgm_garden', 'sfx_mutate', 'sfx_jackpot'];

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
    if (typeof cfg.weatherCycleSec !== 'number' || !isFinite(cfg.weatherCycleSec)) cfg.weatherCycleSec = DEFAULT_CONFIG.weatherCycleSec;
    if (typeof cfg.growthSpeed !== 'number' || !isFinite(cfg.growthSpeed)) cfg.growthSpeed = DEFAULT_CONFIG.growthSpeed;
    if (typeof cfg.blightDifficulty !== 'number' || !isFinite(cfg.blightDifficulty)) cfg.blightDifficulty = DEFAULT_CONFIG.blightDifficulty;
    if (typeof cfg.shopRestockSec !== 'number' || !isFinite(cfg.shopRestockSec)) cfg.shopRestockSec = DEFAULT_CONFIG.shopRestockSec;
    return cfg;
  }

  // ===== BARE ASTROCADE HAPTICS (STRICTLY light / medium / heavy) =====
  function hapticLight()  { try { lib.haptics.play('light'); }  catch (_) {} }
  function hapticMedium() { try { lib.haptics.play('medium'); } catch (_) {} }
  function hapticHeavy()  { try { lib.haptics.play('heavy'); }  catch (_) {} }

  // ===== ASTROCADE CDN AUDIO (bgm_garden, sfx_mutate, sfx_jackpot) =====
  const cdnAudio = Object.create(null);
  let assetsInitialized = false;
  let audioUnlocked = false;

  function getAssetUrl(id) {
    try { return lib.getAsset(id)?.url || null; } catch (_) { return null; }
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

  // ===== WEBAUDIO + CDN HYBRID SFX =====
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
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
        const src = ac.createBufferSource();
        src.buffer = buf;
        const filt = ac.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.value = 1150;
        const g = ac.createGain();
        g.gain.setValueAtTime(0.15, ac.currentTime);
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
    const wx = (col - 1) * PLOT_PITCH;
    const wz = (row - 1) * PLOT_PITCH + PLOT_Z_OFFSET;
    return {
      index,
      row,
      col,
      wx,
      wz,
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
      visualSeedId: null,
      visualMutSig: '',
      visualPestType: null,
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
    activeTab: 'seeds',
    trayCollapsed: false,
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
    lightningFlash: 0,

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

    hasHarvestedOnce: false,
    harvestCombo: 0,
    harvestComboTimer: 0,
    comboPop: 0,
    hitStopTimer: 0,
    camZoom: 1.0,
    camFocusX: 0,
    camFocusZ: PLOT_Z_OFFSET,
    shake: 0,
    screenFlash: 0,
    screenFlashColor: '#ffffff',

    // 3D & 2D dynamic FX pools
    scythePoints: [],
    scytheActiveTime: 0,
    coins3d: [],
    particles3d: [],
    bolts3d: [],
    meteors3d: [],
    shockwaves3d: [],
    rain3d: [],
    fireflies3d: [],
    flyingCoins: [],
    floatingTexts: [],

    pointerDown: false,
    pointerId: null,
    pointerWorldX: 0,
    pointerWorldZ: 0,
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
    lastWeatherKey: '',
  };

  // ===== 3D GRAPHICS STATE =====
  const gfx = {
    renderer: null,
    scene: null,
    camera: null,
    post: null,
    postEnabled: false,
    skyDomeMat: null,
    weatherEnvMaps: Object.create(null),
    activeEnvWeather: '',
    hemiLight: null,
    sunLight: null,
    rimLight: null,
    lanternLights: [],
    lanternCores: [],
    curWeatherBlend: {
      skyZenith: WEATHERS.sunny.skyZenith.slice(),
      skyMid: WEATHERS.sunny.skyMid.slice(),
      skyHorizon: WEATHERS.sunny.skyHorizon.slice(),
      groundBounce: WEATHERS.sunny.groundBounce.slice(),
      sunColor: WEATHERS.sunny.sunColor.slice(),
      fogColor: WEATHERS.sunny.fogColor.slice(),
      fogDensity: WEATHERS.sunny.fogDensity,
      hemiSky: WEATHERS.sunny.hemiSky.slice(),
      hemiGround: WEATHERS.sunny.hemiGround.slice(),
      hemiInt: WEATHERS.sunny.hemiInt,
      dirColor: WEATHERS.sunny.dirColor.slice(),
      dirInt: WEATHERS.sunny.dirInt,
      rimColor: WEATHERS.sunny.rimColor.slice(),
      rimInt: WEATHERS.sunny.rimInt,
      lanternInt: WEATHERS.sunny.lanternInt,
      moonStr: 0,
      rainbowStr: 0,
      starStr: 0.12,
      cloudDark: 0.15,
    },
    textures: null,
    geos: null,
    mats: null,
    plotVisuals: [],
    sprinklerObj: null,
    scarecrowObj: null,
    scytheObj: null,
    scytheRibbonSegs: [],
    bloodMoonObj: null,
    rainbowArchObj: null,
    stormCloudsGroup: null,
    sunOrbObj: null,
    fountainWaterGroup: null,
    instCoins: null,
    instSparks: null,
    instRain: null,
    instFireflies: null,
    fx3dGroup: null,
  };

  const TMP_VEC3 = new THREE.Vector3();
  const TMP_VEC3_B = new THREE.Vector3();
  const TMP_VEC3_C = new THREE.Vector3();
  const TMP_MAT4 = new THREE.Matrix4();
  const TMP_QUAT = new THREE.Quaternion();
  const TMP_SCALE = new THREE.Vector3();
  const TMP_COLOR = new THREE.Color();
  const TMP_EULER = new THREE.Euler();
  const BLOOM_SCALE = 0.35;
  const MAX_DPR = 1.5;
  const perfGuard = { warmup: 10, accumMs: 0, frames: 0, tripped: false };
  const hudCache = Object.create(null);
  const UP_AXIS = new THREE.Vector3(0, 1, 0);

  // ===== ECONOMY & UPGRADE HELPERS =====
  function getScytheWorldRadius() {
    return 1.38 + (state.upgrades.scythe - 1) * 0.24;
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
    if (Math.random() < giantChance) return Number(randRange(1.85, 2.85).toFixed(2));
    const lo = 0.85 + (lv - 1) * 0.08;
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
    if (chosen && isSeedInStock(chosen.id) && state.cash >= getSeedEffectiveCost(chosen.id)) return chosen.id;
    for (let i = SEEDS.length - 1; i >= 0; i--) {
      const s = SEEDS[i];
      if (isSeedInStock(s.id) && state.cash >= getSeedEffectiveCost(s.id)) return s.id;
    }
    return 'carrot';
  }

  function hasAffordableUpgrade() {
    for (let i = 0; i < UPGRADES.length; i++) {
      const u = UPGRADES[i];
      const lv = state.upgrades[u.key] || 1;
      if (lv < u.maxLv && state.cash >= u.costs[lv - 1]) return true;
    }
    return false;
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
        showToast(`SHOP RESTOCK · ${highlight} AVAILABLE`, 'mythic', 2.8);
      } else {
        showToast('SEED SHOP RESTOCKED', 'storm', 1.9);
      }
    }
  }

  // ===== PROCEDURAL PBR CANVASTEXTURES =====
  function makeCanvas(size) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  }

  function finishTex(canvas, repeatX, repeatY, isColor, maxAniso) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, maxAniso || 4);
    tex.needsUpdate = true;
    return tex;
  }

  function createFlagstonePBR(maxAniso) {
    const sz = 512;
    const cAlb = makeCanvas(sz);
    const cBump = makeCanvas(sz);
    const cRough = makeCanvas(sz);
    const gA = cAlb.getContext('2d');
    const gB = cBump.getContext('2d');
    const gR = cRough.getContext('2d');

    // Warm mossy mortar background
    gA.fillStyle = '#536450';
    gA.fillRect(0, 0, sz, sz);
    gB.fillStyle = '#242424';
    gB.fillRect(0, 0, sz, sz);
    gR.fillStyle = '#e8e8e8';
    gR.fillRect(0, 0, sz, sz);

    const rows = 4;
    const rowH = sz / rows;
    const palette = ['#cfc6b0', '#c5baa2', '#d7ceb8', '#bdb39d', '#cbc0a8'];
    let seed = 1337;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    for (let r = 0; r < rows; r++) {
      const cols = 4;
      const offset = (r % 2) * (sz / (cols * 2));
      const colW = sz / cols;
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset + 5;
        const y = r * rowH + 5;
        const w = colW - 10;
        const h = rowH - 10;

        gA.fillStyle = palette[Math.floor(rnd() * palette.length)];
        gA.beginPath();
        gA.roundRect(x, y, w, h, 10);
        gA.fill();

        // Warm limestone mottling
        for (let k = 0; k < 24; k++) {
          const sx = x + rnd() * w;
          const sy = y + rnd() * h;
          const sr = 4 + rnd() * 14;
          gA.fillStyle = rnd() > 0.5 ? 'rgba(255,250,235,0.14)' : 'rgba(85,78,62,0.12)';
          gA.beginPath();
          gA.arc(sx, sy, sr, 0, Math.PI * 2);
          gA.fill();
        }

        // Raised stone bump
        gB.fillStyle = '#d4d4d4';
        gB.beginPath();
        gB.roundRect(x, y, w, h, 10);
        gB.fill();
        gB.strokeStyle = '#707070';
        gB.lineWidth = 4;
        gB.stroke();

        // Smooth limestone surface roughness
        const roughShade = Math.round(135 + rnd() * 48);
        gR.fillStyle = `rgb(${roughShade},${roughShade},${roughShade})`;
        gR.beginPath();
        gR.roundRect(x, y, w, h, 10);
        gR.fill();
      }
    }

    // Subtle mossy flecks along seams
    for (let i = 0; i < 90; i++) {
      const mx = rnd() * sz;
      const my = Math.floor(rnd() * rows) * rowH + (rnd() - 0.5) * 10;
      gA.fillStyle = 'rgba(72, 114, 68, 0.45)';
      gA.beginPath();
      gA.arc(mx, my, 2.5 + rnd() * 5.5, 0, Math.PI * 2);
      gA.fill();
    }

    return {
      map: finishTex(cAlb, 4, 4, true, maxAniso),
      bumpMap: finishTex(cBump, 4, 4, false, maxAniso),
      roughnessMap: finishTex(cRough, 4, 4, false, maxAniso),
    };
  }

  function createCedarWoodPBR(maxAniso) {
    const sz = 256;
    const cAlb = makeCanvas(sz);
    const cBump = makeCanvas(sz);
    const cRough = makeCanvas(sz);
    const gA = cAlb.getContext('2d');
    const gB = cBump.getContext('2d');
    const gR = cRough.getContext('2d');

    gA.fillStyle = '#8b5632';
    gA.fillRect(0, 0, sz, sz);
    gB.fillStyle = '#9a9a9a';
    gB.fillRect(0, 0, sz, sz);
    gR.fillStyle = '#b8b8b8';
    gR.fillRect(0, 0, sz, sz);

    const planks = 4;
    const ph = sz / planks;
    let seed = 4201;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    for (let p = 0; p < planks; p++) {
      const y0 = p * ph;
      const tone = ['#8f5833', '#7e4b2a', '#996039', '#84502e'][p % 4];
      gA.fillStyle = tone;
      gA.fillRect(0, y0 + 2, sz, ph - 4);

      for (let i = 0; i < 32; i++) {
        const gy = y0 + 4 + rnd() * (ph - 8);
        gA.strokeStyle = rnd() > 0.5 ? 'rgba(54,28,12,0.22)' : 'rgba(220,160,104,0.16)';
        gA.lineWidth = 1 + rnd() * 2;
        gA.beginPath();
        gA.moveTo(0, gy);
        gA.bezierCurveTo(sz * 0.33, gy + (rnd() - 0.5) * 6, sz * 0.66, gy + (rnd() - 0.5) * 6, sz, gy);
        gA.stroke();

        gB.strokeStyle = rnd() > 0.5 ? '#c6c6c6' : '#6c6c6c';
        gB.lineWidth = 1.4;
        gB.beginPath();
        gB.moveTo(0, gy);
        gB.lineTo(sz, gy);
        gB.stroke();
      }

      // Plank bevel seam
      gA.fillStyle = '#4a2914';
      gA.fillRect(0, y0, sz, 3);
      gB.fillStyle = '#1d1d1d';
      gB.fillRect(0, y0, sz, 3);
      gR.fillStyle = '#ededed';
      gR.fillRect(0, y0, sz, 3);
    }

    return {
      map: finishTex(cAlb, 1, 1, true, maxAniso),
      bumpMap: finishTex(cBump, 1, 1, false, maxAniso),
      roughnessMap: finishTex(cRough, 1, 1, false, maxAniso),
    };
  }

  function createTilledSoilPBR(maxAniso) {
    const sz = 256;
    const cAlb = makeCanvas(sz);
    const cBump = makeCanvas(sz);
    const cRough = makeCanvas(sz);
    const gA = cAlb.getContext('2d');
    const gB = cBump.getContext('2d');
    const gR = cRough.getContext('2d');

    gA.fillStyle = '#3f281a';
    gA.fillRect(0, 0, sz, sz);
    gB.fillStyle = '#707070';
    gB.fillRect(0, 0, sz, sz);
    gR.fillStyle = '#c8c8c8';
    gR.fillRect(0, 0, sz, sz);

    // Parallel tilled soil ridges (high-contrast tactile loam furrows)
    const ridges = 6;
    const rh = sz / ridges;
    for (let i = 0; i < ridges; i++) {
      const gradA = gA.createLinearGradient(0, i * rh, 0, (i + 1) * rh);
      gradA.addColorStop(0, '#2a170c');
      gradA.addColorStop(0.25, '#5b3922');
      gradA.addColorStop(0.5, '#7a5034');
      gradA.addColorStop(0.75, '#5b3922');
      gradA.addColorStop(1, '#2a170c');
      gA.fillStyle = gradA;
      gA.fillRect(0, i * rh, sz, rh);

      const gradB = gB.createLinearGradient(0, i * rh, 0, (i + 1) * rh);
      gradB.addColorStop(0, '#101010');
      gradB.addColorStop(0.5, '#f6f6f6');
      gradB.addColorStop(1, '#101010');
      gB.fillStyle = gradB;
      gB.fillRect(0, i * rh, sz, rh);

      const gradR = gR.createLinearGradient(0, i * rh, 0, (i + 1) * rh);
      gradR.addColorStop(0, '#727272');
      gradR.addColorStop(0.5, '#e2e2e2');
      gradR.addColorStop(1, '#727272');
      gR.fillStyle = gradR;
      gR.fillRect(0, i * rh, sz, rh);
    }

    let seed = 8191;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 420; i++) {
      const px = rnd() * sz;
      const py = rnd() * sz;
      const pr = 1 + rnd() * 3.4;
      gA.fillStyle = rnd() > 0.35 ? 'rgba(32,18,10,0.42)' : 'rgba(130,94,64,0.34)';
      gA.beginPath();
      gA.arc(px, py, pr, 0, Math.PI * 2);
      gA.fill();
      gB.fillStyle = rnd() > 0.5 ? '#ffffff' : '#222222';
      gB.beginPath();
      gB.arc(px, py, pr * 0.85, 0, Math.PI * 2);
      gB.fill();
    }

    return {
      map: finishTex(cAlb, 1, 1, true, maxAniso),
      bumpMap: finishTex(cBump, 1, 1, false, maxAniso),
      roughnessMap: finishTex(cRough, 1, 1, false, maxAniso),
    };
  }

  function createMeadowGrassPBR(maxAniso) {
    const sz = 256;
    const cAlb = makeCanvas(sz);
    const cBump = makeCanvas(sz);
    const gA = cAlb.getContext('2d');
    const gB = cBump.getContext('2d');

    gA.fillStyle = '#4c7a4e';
    gA.fillRect(0, 0, sz, sz);
    gB.fillStyle = '#808080';
    gB.fillRect(0, 0, sz, sz);

    let seed = 9973;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 540; i++) {
      const x = rnd() * sz;
      const y = rnd() * sz;
      const r = 4 + rnd() * 14;
      gA.fillStyle = rnd() > 0.5 ? 'rgba(98, 146, 86, 0.22)' : 'rgba(46, 84, 54, 0.22)';
      gA.beginPath();
      gA.arc(x, y, r, 0, Math.PI * 2);
      gA.fill();
    }
    for (let i = 0; i < 240; i++) {
      const x = rnd() * sz;
      const y = rnd() * sz;
      gA.strokeStyle = rnd() > 0.4 ? '#6fa062' : '#3a6540';
      gA.lineWidth = 1.6;
      gA.beginPath();
      gA.moveTo(x, y);
      gA.lineTo(x + (rnd() - 0.5) * 5, y - 4 - rnd() * 6);
      gA.stroke();

      gB.fillStyle = rnd() > 0.5 ? '#c8c8c8' : '#585858';
      gB.fillRect(x, y, 2, 5);
    }

    return {
      map: finishTex(cAlb, 12, 12, true, maxAniso),
      bumpMap: finishTex(cBump, 12, 12, false, maxAniso),
    };
  }

  function createGreenhouseGlassPBR(maxAniso) {
    const sz = 256;
    const cAlb = makeCanvas(sz);
    const cEmi = makeCanvas(sz);
    const gA = cAlb.getContext('2d');
    const gE = cEmi.getContext('2d');

    gA.fillStyle = '#8fc3c7';
    gA.fillRect(0, 0, sz, sz);
    gE.fillStyle = '#000000';
    gE.fillRect(0, 0, sz, sz);

    const cols = 4;
    const rows = 3;
    const cw = sz / cols;
    const ch = sz / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw + 6;
        const y = r * ch + 6;
        const w = cw - 12;
        const h = ch - 12;

        const gradA = gA.createLinearGradient(x, y, x, y + h);
        gradA.addColorStop(0, '#c8ecec');
        gradA.addColorStop(1, '#ffe7ad');
        gA.fillStyle = gradA;
        gA.fillRect(x, y, w, h);

        const gradE = gE.createRadialGradient(x + w * 0.5, y + h * 0.65, 4, x + w * 0.5, y + h * 0.5, w * 0.8);
        gradE.addColorStop(0, '#ffda85');
        gradE.addColorStop(1, '#40280c');
        gE.fillStyle = gradE;
        gE.fillRect(x, y, w, h);
      }
    }

    // Wrought-iron mullions
    gA.strokeStyle = '#253532';
    gA.lineWidth = 8;
    for (let c = 0; c <= cols; c++) {
      gA.beginPath(); gA.moveTo(c * cw, 0); gA.lineTo(c * cw, sz); gA.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      gA.beginPath(); gA.moveTo(0, r * ch); gA.lineTo(sz, r * ch); gA.stroke();
    }

    return {
      map: finishTex(cAlb, 1, 1, true, maxAniso),
      emissiveMap: finishTex(cEmi, 1, 1, true, maxAniso),
    };
  }

  function createContactAOTexture() {
    const sz = 128;
    const c = makeCanvas(sz);
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(sz * 0.5, sz * 0.5, sz * 0.08, sz * 0.5, sz * 0.5, sz * 0.5);
    grad.addColorStop(0, 'rgba(12, 22, 16, 0.58)');
    grad.addColorStop(0.55, 'rgba(12, 22, 16, 0.28)');
    grad.addColorStop(1, 'rgba(12, 22, 16, 0.0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, sz, sz);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function initSharedAssets(maxAniso) {
    const flagstone = createFlagstonePBR(maxAniso);
    const cedar = createCedarWoodPBR(maxAniso);
    const soil = createTilledSoilPBR(maxAniso);
    const grass = createMeadowGrassPBR(maxAniso);
    const glass = createGreenhouseGlassPBR(maxAniso);
    const contactAO = createContactAOTexture();
    gfx.textures = { flagstone, cedar, soil, grass, glass, contactAO };

    gfx.geos = {
      box: new THREE.BoxGeometry(1, 1, 1),
      sphere: new THREE.SphereGeometry(0.5, 10, 8),
      sphereLow: new THREE.SphereGeometry(0.5, 8, 6),
      cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
      cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
      cone: new THREE.ConeGeometry(0.5, 1, 10),
      cone5: new THREE.ConeGeometry(0.5, 1, 5),
      torus: new THREE.TorusGeometry(0.5, 0.08, 8, 20),
      torusThin: new THREE.TorusGeometry(0.5, 0.045, 6, 20),
      octa: new THREE.OctahedronGeometry(0.5, 0),
      dodeca: new THREE.DodecahedronGeometry(0.5, 0),
      plane: new THREE.PlaneGeometry(1, 1),
      circle: new THREE.CircleGeometry(0.5, 18),
      ring: new THREE.RingGeometry(0.38, 0.5, 24),
      coin: new THREE.CylinderGeometry(0.22, 0.22, 0.06, 10),
      galaxyRing: new THREE.TorusGeometry(1.04, 0.052, 6, 28),
    };

    const std = (color, roughness, metalness, extra) => new THREE.MeshStandardMaterial(Object.assign({
      color,
      roughness,
      metalness,
      envMapIntensity: 1.05,
    }, extra || {}));

    gfx.mats = {
      flagstone: std('#e4dcc9', 0.72, 0.04, { map: flagstone.map, bumpMap: flagstone.bumpMap, bumpScale: 0.06, roughnessMap: flagstone.roughnessMap }),
      stoneTrim: std('#bfb6a0', 0.78, 0.05),
      stoneDark: std('#767b74', 0.82, 0.08),
      cedar: std('#c88a5a', 0.72, 0.06, { map: cedar.map, bumpMap: cedar.bumpMap, bumpScale: 0.045, roughnessMap: cedar.roughnessMap }),
      cedarDark: std('#5c3922', 0.78, 0.06, { map: cedar.map }),
      soil: std('#8a6248', 0.88, 0.02, { map: soil.map, bumpMap: soil.bumpMap, bumpScale: 0.14, roughnessMap: soil.roughnessMap }),
      soilWilted: std('#453d38', 0.95, 0.02, { map: soil.map, bumpMap: soil.bumpMap, bumpScale: 0.07 }),
      grass: std('#78a66e', 0.88, 0.02, { map: grass.map, bumpMap: grass.bumpMap, bumpScale: 0.04 }),
      foliageDark: std('#2c5e42', 0.78, 0.02),
      foliageMid: std('#428252', 0.72, 0.02),
      foliageLight: std('#69ab68', 0.68, 0.02),
      iron: std('#263230', 0.38, 0.78, { envMapIntensity: 1.3 }),
      brass: std('#d9a043', 0.24, 0.86, { envMapIntensity: 1.45 }),
      copper: std('#c97744', 0.28, 0.84, { envMapIntensity: 1.35 }),
      goldHDR: std('#facc15', 0.16, 0.90, { emissive: '#d97706', emissiveIntensity: 0.75, envMapIntensity: 1.6 }),
      terracotta: std('#c86842', 0.76, 0.04),
      straw: std('#dfc17a', 0.88, 0.02),
      glassHouse: std('#c7e9e8', 0.16, 0.18, {
        map: glass.map,
        emissive: '#ffcf70',
        emissiveMap: glass.emissiveMap,
        emissiveIntensity: 1.15,
        envMapIntensity: 1.4,
      }),
      water: std('#46c2d6', 0.12, 0.22, { emissive: '#166e85', emissiveIntensity: 0.45, envMapIntensity: 1.6, transparent: true, opacity: 0.88 }),
      contactAO: new THREE.MeshBasicMaterial({ map: contactAO, transparent: true, depthWrite: false, opacity: 0.85 }),
      contactAOBatch: new THREE.MeshBasicMaterial({ map: contactAO, transparent: true, depthWrite: false, opacity: 0.62 }),
      mutCrystalInst: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.16,
        metalness: 0.35,
        envMapIntensity: 1.5,
        flatShading: true,
      }),
      // Crop materials
      carrotRoot: std('#f97316', 0.48, 0.04),
      carrotLeaf: std('#2ea85a', 0.62, 0.02),
      tulipStem: std('#248a4e', 0.56, 0.02),
      tulipPetal: std('#f472b6', 0.34, 0.06, { emissive: '#db2777', emissiveIntensity: 0.52 }),
      tulipCore: std('#fef08a', 0.2, 0.1, { emissive: '#facc15', emissiveIntensity: 1.85 }),
      moonBerry: std('#388bff', 0.14, 0.15, { emissive: '#2563eb', emissiveIntensity: 0.72, envMapIntensity: 1.5, transparent: true, opacity: 0.92 }),
      starGold: std('#fde047', 0.14, 0.92, { emissive: '#eab308', emissiveIntensity: 0.78, envMapIntensity: 1.7 }),
      lotusCrystal: std('#5eead4', 0.10, 0.18, { emissive: '#06b6d4', emissiveIntensity: 0.88, envMapIntensity: 1.7, transparent: true, opacity: 0.88, flatShading: true }),
      dragonBody: std('#e11d68', 0.32, 0.08, { emissive: '#be123c', emissiveIntensity: 0.58 }),
      dragonScale: std('#34d399', 0.38, 0.08, { emissive: '#059669', emissiveIntensity: 0.48 }),
      voidWood: std('#2d1b46', 0.68, 0.16),
      voidCrystal: std('#a855f7', 0.12, 0.25, { emissive: '#9333ea', emissiveIntensity: 1.25, envMapIntensity: 1.6, flatShading: true }),
      galaxyBody: std('#4338ca', 0.26, 0.35, { emissive: '#4f46e5', emissiveIntensity: 0.75, envMapIntensity: 1.5 }),
      galaxyRing: std('#fde047', 0.18, 0.90, { emissive: '#e59918', emissiveIntensity: 0.92, envMapIntensity: 1.65 }),
      // Pest materials
      locustBody: std('#84cc16', 0.36, 0.22, { emissive: '#3f6212', emissiveIntensity: 0.38 }),
      locustWing: std('#d9f99d', 0.25, 0.05, { transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
      pestEye: std('#ef4444', 0.2, 0.1, { emissive: '#ff2222', emissiveIntensity: 2.2 }),
      frostBody: std('#7dd3fc', 0.22, 0.25, { emissive: '#0284c7', emissiveIntensity: 0.82 }),
      frostWing: std('#e0f2fe', 0.18, 0.12, { emissive: '#38bdf8', emissiveIntensity: 0.75, transparent: true, opacity: 0.84, side: THREE.DoubleSide }),
      // Instanced FX materials
      instCoin: std('#fbbf24', 0.14, 0.90, { emissive: '#d97706', emissiveIntensity: 0.62, envMapIntensity: 1.6 }),
      instSpark: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      instRain: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.62 }),
      instFirefly: new THREE.MeshBasicMaterial({ color: '#fff3a8', blending: THREE.AdditiveBlending, transparent: true, opacity: 0.92, depthWrite: false }),
    };
  }

  // ===== BOTANICAL TWILIGHT-TO-STORM SKY DOME SHADER =====
  function createBotanicalSkyDomeMaterial(isEnvMap) {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uIsEnv: { value: isEnvMap ? 1.0 : 0.0 },
        uSkyZenith: { value: new THREE.Color().setRGB(...WEATHERS.sunny.skyZenith) },
        uSkyMid: { value: new THREE.Color().setRGB(...WEATHERS.sunny.skyMid) },
        uSkyHorizon: { value: new THREE.Color().setRGB(...WEATHERS.sunny.skyHorizon) },
        uGroundBounce: { value: new THREE.Color().setRGB(...WEATHERS.sunny.groundBounce) },
        uSunColor: { value: new THREE.Color().setRGB(...WEATHERS.sunny.sunColor) },
        uMoonStrength: { value: 0.0 },
        uRainbowStrength: { value: 0.0 },
        uStarStrength: { value: 0.12 },
        uCloudDarkness: { value: 0.15 },
        uLightningFlash: { value: 0.0 },
      },
      vertexShader: [
        'varying vec3 vDir;',
        'void main() {',
        '  vDir = normalize(position);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform float uIsEnv;',
        'uniform vec3 uSkyZenith;',
        'uniform vec3 uSkyMid;',
        'uniform vec3 uSkyHorizon;',
        'uniform vec3 uGroundBounce;',
        'uniform vec3 uSunColor;',
        'uniform float uMoonStrength;',
        'uniform float uRainbowStrength;',
        'uniform float uStarStrength;',
        'uniform float uCloudDarkness;',
        'uniform float uLightningFlash;',
        'varying vec3 vDir;',
        'float hash(vec2 p) {',
        '  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);',
        '}',
        'float noise(vec2 p) {',
        '  vec2 i = floor(p);',
        '  vec2 f = fract(p);',
        '  f = f * f * (3.0 - 2.0 * f);',
        '  float a = hash(i);',
        '  float b = hash(i + vec2(1.0, 0.0));',
        '  float c = hash(i + vec2(0.0, 1.0));',
        '  float d = hash(i + vec2(1.0, 1.0));',
        '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
        '}',
        'float fbm(vec2 p) {',
        '  float v = 0.0;',
        '  float a = 0.5;',
        '  for (int i = 0; i < 3; i++) {',
        '    v += a * noise(p);',
        '    p = p * 2.06 + vec2(13.1, 7.7);',
        '    a *= 0.5;',
        '  }',
        '  return v;',
        '}',
        'void main() {',
        '  vec3 d = normalize(vDir);',
        '  float h = clamp(d.y, -1.0, 1.0);',
        '  vec3 sky = mix(uSkyHorizon, uSkyMid, smoothstep(-0.20, -0.05, h));',
        '  sky = mix(sky, uSkyZenith, smoothstep(-0.07, 0.12, h));',
        '  vec3 col = mix(uGroundBounce, sky, smoothstep(-0.32, -0.17, h));',
        '  vec2 cloudUv = vec2(d.x / (abs(d.z) + 0.55), (d.y + 0.14) * 2.5) * 2.6 + vec2(uTime * 0.018, 0.0);',
        '  float cl = fbm(cloudUv);',
        '  float cloudMask = smoothstep(0.42, 0.78, cl) * smoothstep(-0.22, -0.06, h) * smoothstep(0.32, 0.02, h);',
        '  vec3 cloudLight = mix(uSkyHorizon * 1.12, vec3(0.12, 0.14, 0.28), uCloudDarkness);',
        '  col = mix(col, cloudLight, cloudMask * 0.66);',
        '  vec3 sunDir = normalize(vec3(0.12, -0.02, -0.99));',
        '  float sunDot = max(dot(d, sunDir), 0.0);',
        '  col += uSunColor * pow(sunDot, 10.0) * (0.45 + uIsEnv * 0.25);',
        '  if (uMoonStrength > 0.01) {',
        '    vec3 moonDir = normalize(vec3(-0.04, -0.04, -0.99));',
        '    float md = max(dot(d, moonDir), 0.0);',
        '    col += vec3(1.5, 0.20, 0.34) * pow(md, 10.0) * 0.78 * uMoonStrength;',
        '  }',
        '  if (uRainbowStrength > 0.01) {',
        '    vec2 rp = vec2(d.x, d.y + 0.16);',
        '    float rad = length(rp);',
        '    float band = (rad - 0.17) / 0.06;',
        '    if (band > 0.0 && band < 1.0 && d.z < -0.2) {',
        '      vec3 rb = 0.55 + 0.45 * cos(6.28318 * (band * 0.85 + vec3(0.0, 0.33, 0.67)));',
        '      float arcMask = sin(band * 3.14159) * smoothstep(-0.18, -0.05, d.y);',
        '      col += rb * arcMask * 0.72 * uRainbowStrength;',
        '    }',
        '  }',
        '  if (uStarStrength > 0.02 && h > -0.18) {',
        '    vec2 stUv = vec2(atan(d.x, -d.z), h) * 135.0;',
        '    vec2 starCell = floor(stUv);',
        '    vec2 starFrac = fract(stUv) - 0.5;',
        '    float st = hash(starCell);',
        '    if (st > 0.962) {',
        '      float rDot = smoothstep(0.26, 0.04, length(starFrac));',
        '      float tw = 0.55 + 0.45 * sin(uTime * 4.5 + st * 120.0);',
        '      col += vec3(1.35, 1.25, 1.65) * rDot * tw * uStarStrength * smoothstep(-0.18, -0.02, h);',
        '    }',
        '  }',
        '  col += vec3(0.75, 0.88, 1.35) * uLightningFlash * (0.28 + cloudMask * 0.72);',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });
  }

  function setSkyMaterialToWeather(mat, w) {
    mat.uniforms.uSkyZenith.value.setRGB(...w.skyZenith);
    mat.uniforms.uSkyMid.value.setRGB(...w.skyMid);
    mat.uniforms.uSkyHorizon.value.setRGB(...w.skyHorizon);
    mat.uniforms.uGroundBounce.value.setRGB(...w.groundBounce);
    mat.uniforms.uSunColor.value.setRGB(...w.sunColor);
    mat.uniforms.uMoonStrength.value = w.moonStr;
    mat.uniforms.uRainbowStrength.value = w.rainbowStr;
    mat.uniforms.uStarStrength.value = w.starStr;
    mat.uniforms.uCloudDarkness.value = w.cloudDark;
  }

  // ===== 2-PASS HDR BLOOM + ACES FILMIC POST-PROCESSING =====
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
          '  float thr = 0.96;',
          '  float knee = 0.36;',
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
          uExposure: { value: 0.86 },
          uBloomStrength: { value: 0.28 },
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
          '  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  vec3 coolTwilight = vec3(0.94, 0.97, 1.06);',
          '  vec3 warmAmber    = vec3(1.06, 1.01, 0.93);',
          '  col *= mix(coolTwilight, warmAmber, smoothstep(0.18, 0.82, luma));',
          '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.14);',
          '  float satLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  col = clamp(mix(vec3(satLuma), col, 1.12), 0.0, 1.0);',
          '  vec2 p = vUv * 2.0 - 1.0;',
          '  float vig = 1.0 - 0.13 * smoothstep(0.48, 1.48, dot(p, p));',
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

  // ===== 3D BUILDER HELPERS =====
  function addPart(parent, geo, mat, sx, sy, sz, px, py, pz, castShadow, rx, ry, rz) {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(px, py, pz);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    if (castShadow) {
      m.castShadow = true;
      m.receiveShadow = true;
    } else {
      m.receiveShadow = true;
    }
    parent.add(m);
    return m;
  }

  function addContactAO(parent, sx, sz, px, py, pz, opacity = 0.72) {
    const mat = opacity === 0.72 ? gfx.mats.contactAO : new THREE.MeshBasicMaterial({
      map: gfx.textures.contactAO,
      transparent: true,
      depthWrite: false,
      opacity,
    });
    const m = new THREE.Mesh(gfx.geos.plane, mat);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(sx, sz, 1);
    m.position.set(px, py, pz);
    parent.add(m);
    return m;
  }

  function createFlatXZRing(innerScale, outerScale, colorHex, opacity = 0.85, additive = false) {
    const g = new THREE.Group();
    const matOpts = {
      color: colorHex,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    };
    if (additive) matOpts.blending = THREE.AdditiveBlending;
    const mat = new THREE.MeshBasicMaterial(matOpts);
    const geo = new THREE.RingGeometry(innerScale, outerScale, 24);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    g.add(mesh);
    g.userData.mat = mat;
    return g;
  }

  function createInstBatcher() {
    const map = new Map();
    return {
      add(geo, mat, sx, sy, sz, px, py, pz, castShadow, rx = 0, ry = 0, rz = 0, receiveShadow = true) {
        let byGeo = map.get(geo);
        if (!byGeo) { byGeo = new Map(); map.set(geo, byGeo); }
        const k = (castShadow ? 2 : 0) | (receiveShadow ? 1 : 0);
        let byMat = byGeo.get(mat);
        if (!byMat) { byMat = [null, null, null, null]; byGeo.set(mat, byMat); }
        let list = byMat[k];
        if (!list) { list = []; byMat[k] = list; }
        list.push([sx, sy, sz, px, py, pz, rx, ry, rz]);
      },
      flush(parent) {
        for (const [geo, byMat] of map.entries()) {
          for (const [mat, buckets] of byMat.entries()) {
            for (let k = 0; k < 4; k++) {
              const list = buckets[k];
              if (!list || !list.length) continue;
              const cast = Boolean(k & 2);
              const recv = Boolean(k & 1);
              const im = new THREE.InstancedMesh(geo, mat, list.length);
              for (let i = 0; i < list.length; i++) {
                const it = list[i];
                TMP_VEC3.set(it[3], it[4], it[5]);
                TMP_EULER.set(it[6], it[7], it[8]);
                TMP_QUAT.setFromEuler(TMP_EULER);
                TMP_SCALE.set(it[0], it[1], it[2]);
                TMP_MAT4.compose(TMP_VEC3, TMP_QUAT, TMP_SCALE);
                im.setMatrixAt(i, TMP_MAT4);
              }
              im.instanceMatrix.needsUpdate = true;
              im.castShadow = cast;
              im.receiveShadow = recv;
              im.frustumCulled = false;
              parent.add(im);
            }
          }
        }
      },
    };
  }

  // ===== 3D BOTANICAL CONSERVATORY WORLD (INSTANCED STATIC BATCHING) =====
  function buildGardenWorld(parent, worldBatch) {
    const G = gfx.geos;
    const M = gfx.mats;
    const B = worldBatch;
    const pushAO = (sx, sz, px, py, pz) => B.add(G.plane, M.contactAOBatch, sx, sz, 1, px, py, pz, false, -Math.PI / 2, 0, 0, false);

    // 1. Lush botanical rolling meadow plane
    const meadow = new THREE.Mesh(new THREE.CircleGeometry(46, 24), M.grass);
    meadow.rotation.x = -Math.PI / 2;
    meadow.position.set(0, -0.42, -4);
    meadow.receiveShadow = true;
    parent.add(meadow);

    // Distant rolling botanical hill mounds (no shadow casting)
    const hillSpecs = [
      [-17, -20, 12, 3.6, 8, M.foliageDark],
      [18, -22, 14, 4.2, 9, M.foliageDark],
      [0, -24, 15, 2.8, 7, M.foliageMid],
      [-23, -10, 10, 3.0, 9, M.foliageMid],
      [23, -10, 10, 3.2, 9, M.foliageMid],
    ];
    for (let i = 0; i < hillSpecs.length; i++) {
      const [hx, hz, sx, sy, sz, mat] = hillSpecs[i];
      B.add(G.sphere, mat, sx * 2, sy * 2, sz * 2, hx, -0.5, hz, false, 0, 0, 0, false);
    }

    // 2. Stepped Limestone Courtyard Terrace (2 tiers)
    B.add(G.box, M.stoneTrim, 13.8, 0.36, 13.6, 0, -0.24, 0.25, false);
    B.add(G.box, M.flagstone, 12.6, 0.26, 12.4, 0, -0.04, 0.25, false);
    B.add(G.box, M.stoneTrim, 5.2, 0.16, 1.2, 0, -0.20, 6.75, false);
    B.add(G.box, M.flagstone, 4.6, 0.14, 0.9, 0, -0.32, 7.55, false);

    // 3. Wooden Cedar Perimeter Fence (batched into shared world InstancedMeshes!)
    const buildFenceRun = (x1, z1, x2, z2, posts) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      const mx = (x1 + x2) * 0.5;
      const mz = (z1 + z2) * 0.5;

      B.add(G.box, M.cedar, 0.14, 0.14, len, mx, 0.52, mz, true, 0, ang, 0);
      B.add(G.box, M.cedar, 0.14, 0.14, len, mx, 1.02, mz, true, 0, ang, 0);

      for (let i = 0; i <= posts; i++) {
        const t = i / posts;
        const px = lerp(x1, x2, t);
        const pz = lerp(z1, z2, t);
        B.add(G.box, M.cedarDark, 0.24, 1.32, 0.24, px, 0.66, pz, true);
        B.add(G.cone, M.copper, 0.32, 0.18, 0.32, px, 1.38, pz, false, 0, Math.PI * 0.25, 0);
        pushAO(0.8, 0.8, px, 0.095, pz);
      }
    };
    buildFenceRun(-5.8, -5.8, 5.8, -5.8, 6);
    buildFenceRun(-5.9, -5.8, -5.9, 5.2, 5);
    buildFenceRun(5.9, -5.8, 5.9, 5.2, 5);

    // 4. Four Glowing Wrought-Iron Greenhouse Lanterns (shared glowing material + batched parts!)
    const lanternCoreMat = new THREE.MeshStandardMaterial({
      color: '#fff4c2',
      emissive: '#ffae34',
      emissiveIntensity: 2.3,
      roughness: 0.2,
      metalness: 0.05,
    });
    gfx.lanternCores.push(lanternCoreMat);
    const lanternCoords = [
      [-5.35, -5.15, true],
      [5.35, -5.15, true],
      [-5.55, 4.35, false],
      [5.55, 4.35, false],
    ];
    for (let i = 0; i < lanternCoords.length; i++) {
      const [lx, lz, hasLight] = lanternCoords[i];
      const ly = 0.08;
      const dirX = lx < 0 ? 1 : -1;
      pushAO(1.3, 1.3, lx, 0.10, lz);
      B.add(G.box, M.stoneTrim, 0.56, 0.34, 0.56, lx, ly + 0.17, lz, true);
      B.add(G.cyl, M.iron, 0.13, 2.35, 0.13, lx, ly + 1.48, lz, true);
      B.add(G.box, M.iron, 0.62, 0.09, 0.09, lx + dirX * 0.26, ly + 2.62, lz, false);
      B.add(G.cone, M.iron, 0.54, 0.28, 0.54, lx + dirX * 0.52, ly + 2.48, lz, false);
      B.add(G.cyl6, lanternCoreMat, 0.32, 0.44, 0.32, lx + dirX * 0.52, ly + 2.15, lz, false, 0, 0, 0, false);
      B.add(G.cyl6, M.iron, 0.38, 0.08, 0.38, lx + dirX * 0.52, ly + 1.92, lz, false);

      if (hasLight) {
        const pt = new THREE.PointLight('#ffbe66', 2.0, 16, 1.5);
        pt.position.set(lx + dirX * 0.52, 2.25, lz);
        parent.add(pt);
        gfx.lanternLights.push(pt);
      }
    }

    // 5. Cozy Arched Botanical Glasshouse Conservatory (back-right, locally batched!)
    const gh = new THREE.Group();
    gh.position.set(4.35, -0.35, -10.8);
    gh.rotation.y = -0.26;
    pushAO(7.6, 6.2, 4.35, -0.38, -10.8);
    const ghB = createInstBatcher();
    ghB.add(G.box, M.stoneTrim, 5.6, 1.15, 4.2, 0, 0.58, 0, false);
    ghB.add(G.box, M.glassHouse, 5.2, 2.45, 3.85, 0, 2.35, 0, false);
    for (const cx of [-2.65, 0, 2.65]) {
      for (const cz of [-1.96, 1.96]) {
        ghB.add(G.box, M.iron, 0.18, 2.6, 0.18, cx, 2.35, cz, false);
      }
    }
    ghB.add(G.box, M.glassHouse, 5.35, 0.16, 2.55, 0, 4.22, -0.96, false, -0.58, 0, 0);
    ghB.add(G.box, M.glassHouse, 5.35, 0.16, 2.55, 0, 4.22, 0.96, false, 0.58, 0, 0);
    ghB.add(G.box, M.iron, 5.55, 0.22, 0.22, 0, 4.94, 0, false);
    ghB.add(G.box, M.iron, 5.55, 0.16, 0.16, 0, 3.55, 2.02, false);
    ghB.add(G.box, M.iron, 5.55, 0.16, 0.16, 0, 3.55, -2.02, false);
    ghB.add(G.cone, M.copper, 0.24, 0.55, 0.24, -2.55, 5.30, 0, false);
    ghB.add(G.cone, M.copper, 0.24, 0.55, 0.24, 2.55, 5.30, 0, false);
    ghB.add(G.cyl, M.terracotta, 0.52, 0.55, 0.52, -1.8, 0.28, 2.45, false);
    ghB.add(G.sphere, M.foliageLight, 0.78, 0.68, 0.78, -1.8, 0.78, 2.45, false);
    ghB.add(G.cyl, M.terracotta, 0.52, 0.55, 0.52, 1.8, 0.28, 2.45, false);
    ghB.add(G.sphere, M.foliageLight, 0.78, 0.68, 0.78, 1.8, 0.78, 2.45, false);
    ghB.flush(gh);
    parent.add(gh);

    // 6. Stone Garden Fountain & Cozy Potting Shed Silhouette (back-left)
    const fnt = new THREE.Group();
    fnt.position.set(-4.35, -0.35, -9.6);
    pushAO(4.6, 4.6, -4.35, -0.38, -9.6);
    const fntB = createInstBatcher();
    fntB.add(G.cyl, M.stoneTrim, 3.2, 0.65, 3.2, 0, 0.34, 0, false);
    fntB.add(G.cyl, M.stoneDark, 2.6, 0.55, 2.6, 0, 0.44, 0, false);
    fntB.add(G.cyl, M.stoneTrim, 0.62, 1.65, 0.62, 0, 1.35, 0, false);
    fntB.add(G.cyl, M.stoneTrim, 1.55, 0.32, 1.55, 0, 2.15, 0, false);
    fntB.add(G.cyl, M.water, 1.28, 0.08, 1.28, 0, 2.32, 0, false);
    fntB.add(G.sphere, M.copper, 0.42, 0.48, 0.42, 0, 2.68, 0, false);
    fntB.flush(fnt);
    const waterSpin = new THREE.Group();
    waterSpin.position.set(0, 0.74, 0);
    const waterDisc = new THREE.Mesh(G.circle, M.water);
    waterDisc.rotation.x = -Math.PI / 2;
    waterDisc.scale.set(2.55, 2.55, 1);
    waterSpin.add(waterDisc);
    const rippleRing = createFlatXZRing(0.55, 0.66, 0xcffafe, 0.55, true);
    rippleRing.position.y = 0.03;
    waterSpin.add(rippleRing);
    fnt.add(waterSpin);
    gfx.fountainWaterGroup = waterSpin;
    parent.add(fnt);

    // Potting shed silhouette tucked behind fountain
    const shed = new THREE.Group();
    shed.position.set(-7.8, -0.38, -13.0);
    shed.rotation.y = 0.35;
    addPart(shed, G.box, M.cedarDark, 3.4, 2.4, 2.8, 0, 1.2, 0, false);
    addPart(shed, G.cone, M.stoneDark, 4.6, 1.55, 4.2, 0, 3.15, 0, false, 0, Math.PI * 0.25, 0);
    const winMat = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 1.5 });
    addPart(shed, G.box, winMat, 0.9, 0.85, 0.08, 0, 1.45, 1.42, false);
    parent.add(shed);

    // 7. Botanical Trees, Cypresses & Flowering Shrubs Framing Courtyard (batched, no shadow!)
    const shrubClusters = [
      [-7.4, -5.8, 1.35], [-7.9, -2.0, 1.15], [-7.5, 2.8, 1.25],
      [7.4, -5.6, 1.30],  [7.8, -1.6, 1.10],  [7.6, 3.0, 1.25],
      [-1.8, -9.2, 1.05], [0.8, -10.4, 1.25], [8.2, -9.4, 1.45],
    ];
    for (let i = 0; i < shrubClusters.length; i++) {
      const [sx, sz, sc] = shrubClusters[i];
      const sy = -0.35;
      if (i % 2 === 0) {
        B.add(G.cyl, M.cedarDark, 0.34 * sc, 1.2 * sc, 0.34 * sc, sx, sy + 0.6 * sc, sz, false);
        B.add(G.cone, M.foliageDark, 1.65 * sc, 2.8 * sc, 1.65 * sc, sx, sy + 2.35 * sc, sz, false);
        B.add(G.cone, M.foliageMid, 1.25 * sc, 2.2 * sc, 1.25 * sc, sx, sy + 3.35 * sc, sz, false);
      } else {
        B.add(G.sphere, M.foliageDark, 1.75 * sc, 1.3 * sc, 1.65 * sc, sx, sy + 0.65 * sc, sz, false);
        B.add(G.sphere, M.foliageMid, 1.3 * sc, 1.15 * sc, 1.3 * sc, sx + 0.55 * sc, sy + 0.85 * sc, sz + 0.35 * sc, false);
        B.add(G.sphere, M.foliageLight, 1.05 * sc, 0.9 * sc, 1.05 * sc, sx - 0.45 * sc, sy + 0.95 * sc, sz - 0.25 * sc, false);
      }
    }

    // 8. 3D Weather Celestial Spectacle Props in the Upper Skyline
    const sunOrb = new THREE.Group();
    sunOrb.position.set(2.8, 6.4, -34);
    const sunCore = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: '#fff3c4' }));
    sunCore.scale.set(2.6, 2.6, 2.6);
    sunOrb.add(sunCore);
    const sunHalo = new THREE.Mesh(G.circle, new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    sunHalo.scale.set(9.5, 9.5, 1);
    sunOrb.add(sunHalo);
    parent.add(sunOrb);
    gfx.sunOrbObj = sunOrb;

    const bloodMoon = new THREE.Group();
    bloodMoon.position.set(-1.1, 6.2, -33);
    const bmMat = new THREE.MeshStandardMaterial({
      color: '#fda4af',
      emissive: '#e11d48',
      emissiveIntensity: 2.35,
      roughness: 0.72,
      metalness: 0.05,
    });
    const bmSphere = new THREE.Mesh(G.sphere, bmMat);
    bmSphere.scale.set(4.9, 4.9, 4.9);
    bloodMoon.add(bmSphere);
    const bmHalo = new THREE.Mesh(G.circle, new THREE.MeshBasicMaterial({
      color: '#ff2b55',
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    bmHalo.scale.set(12.2, 12.2, 1);
    bloodMoon.add(bmHalo);
    bloodMoon.visible = false;
    parent.add(bloodMoon);
    gfx.bloodMoonObj = bloodMoon;

    const rainbowArch = new THREE.Group();
    rainbowArch.position.set(0, -0.4, -22);
    const rbColors = [0xf43f5e, 0xf97316, 0xfacc15, 0x34d399, 0x38bdf8, 0xa855f7];
    const rbMats = [];
    for (let i = 0; i < rbColors.length; i++) {
      const r = 8.9 - i * 0.34;
      const geo = new THREE.TorusGeometry(r, 0.19, 6, 28, Math.PI);
      const mat = new THREE.MeshBasicMaterial({
        color: rbColors[i],
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      rbMats.push(mat);
      rainbowArch.add(new THREE.Mesh(geo, mat));
    }
    rainbowArch.userData.mats = rbMats;
    rainbowArch.visible = false;
    parent.add(rainbowArch);
    gfx.rainbowArchObj = rainbowArch;

    const clouds = new THREE.Group();
    clouds.position.set(0, 7.6, -24);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: '#344162',
      emissive: '#1e2845',
      emissiveIntensity: 0.45,
      roughness: 0.95,
      metalness: 0.02,
      transparent: true,
      opacity: 0.92,
    });
    const puffSpecs = [
      [-8.5, 0.5, 0, 5.5, 2.4, 3.2], [-4.2, 1.2, -1, 6.2, 2.8, 3.6], [0.4, 0.8, 0.4, 6.8, 2.7, 3.5],
      [5.2, 1.1, -0.8, 6.0, 2.6, 3.4], [9.0, 0.4, 0.2, 5.2, 2.3, 3.0],
    ];
    const cloudB = createInstBatcher();
    for (let i = 0; i < puffSpecs.length; i++) {
      const [cx, cy, cz, sx, sy, sz] = puffSpecs[i];
      cloudB.add(G.sphereLow, cloudMat, sx, sy, sz, cx, cy, cz, false, 0, 0, 0, false);
    }
    cloudB.flush(clouds);
    clouds.userData.mat = cloudMat;
    clouds.visible = false;
    parent.add(clouds);
    gfx.stormCloudsGroup = clouds;
  }

  // ===== 9 RAISED CEDAR SOIL PLOTS (STATIC WOOD/BRASS BATCHED INTO INSTANCED MESHES!) =====
  function buildGardenPlots(parent, worldBatch) {
    const G = gfx.geos;
    const M = gfx.mats;
    const B = worldBatch;
    gfx.plotVisuals = [];

    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      const root = new THREE.Group();
      root.position.set(p.wx, 0.09, p.wz);

      B.add(G.plane, M.contactAOBatch, PLOT_SIZE + 0.65, PLOT_SIZE + 0.65, 1, p.wx, 0.098, p.wz, false, -Math.PI / 2, 0, 0, false);

      const half = PLOT_SIZE * 0.5;
      const wallH = 0.44;
      const thick = 0.18;
      const wy = 0.09 + wallH * 0.5;
      B.add(G.box, M.cedar, PLOT_SIZE, wallH, thick, p.wx, wy, p.wz - half, true);
      B.add(G.box, M.cedar, PLOT_SIZE, wallH, thick, p.wx, wy, p.wz + half, true);
      B.add(G.box, M.cedar, thick, wallH, PLOT_SIZE, p.wx - half, wy, p.wz, true);
      B.add(G.box, M.cedar, thick, wallH, PLOT_SIZE, p.wx + half, wy, p.wz, true);

      for (const cx of [-half, half]) {
        for (const cz of [-half, half]) {
          B.add(G.box, M.cedarDark, 0.26, wallH + 0.08, 0.26, p.wx + cx, 0.09 + (wallH + 0.08) * 0.5, p.wz + cz, true);
          B.add(G.box, M.brass, 0.20, 0.05, 0.20, p.wx + cx, 0.09 + wallH + 0.10, p.wz + cz, false);
        }
      }

      const soilMesh = addPart(root, G.box, M.soil, PLOT_SIZE - 0.18, 0.36, PLOT_SIZE - 0.18, 0, 0.20, 0, false);

      const cropAO = addContactAO(root, 1.65, 1.65, 0, 0.39, 0, 0.62);
      cropAO.visible = false;

      const auraRing = createFlatXZRing(0.84, 1.06, 0x6ee7b7, 0.78, true);
      auraRing.position.y = 0.41;
      auraRing.visible = false;
      root.add(auraRing);

      const dangerRing = createFlatXZRing(0.95, 1.14, 0xef4444, 0.90, true);
      dangerRing.position.y = 0.42;
      dangerRing.visible = false;
      root.add(dangerRing);

      const cropAnchor = new THREE.Group();
      cropAnchor.position.set(0, 0.38, 0);
      root.add(cropAnchor);

      const mutAnchor = new THREE.Group();
      mutAnchor.position.set(0, 0.44, 0);
      root.add(mutAnchor);

      const pestAnchor = new THREE.Group();
      pestAnchor.position.set(0, 1.65, 0);
      pestAnchor.visible = false;
      root.add(pestAnchor);

      parent.add(root);
      gfx.plotVisuals.push({
        root,
        soilMesh,
        cropAO,
        auraRing,
        dangerRing,
        cropAnchor,
        mutAnchor,
        pestAnchor,
      });
    }
  }

  // ===== 8 ESCALATING MULTI-PART 3D GROWING CROP SCULPTURES (INSTANCED SUB-MESHES) =====
  function buildRadialInstanced(parent, geo, mat, transforms, castShadow = false) {
    const im = new THREE.InstancedMesh(geo, mat, transforms.length);
    for (let i = 0; i < transforms.length; i++) {
      im.setMatrixAt(i, transforms[i]);
    }
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = castShadow;
    im.receiveShadow = true;
    im.frustumCulled = false;
    parent.add(im);
    return im;
  }

  function makeComposedMat(px, py, pz, rx, ry, rz, sx, sy, sz) {
    const m = new THREE.Matrix4();
    TMP_VEC3.set(px, py, pz);
    TMP_EULER.set(rx, ry, rz);
    TMP_QUAT.setFromEuler(TMP_EULER);
    TMP_SCALE.set(sx, sy, sz);
    m.compose(TMP_VEC3, TMP_QUAT, TMP_SCALE);
    return m;
  }

  function makeRadialMat(pivotY, rotY, lx, ly, lz, lrx, lry, lrz, sx, sy, sz) {
    const pMat = makeComposedMat(0, pivotY, 0, 0, rotY, 0, 1, 1, 1);
    const cMat = makeComposedMat(lx, ly, lz, lrx, lry, lrz, sx, sy, sz);
    return pMat.multiply(cMat);
  }

  function buildCropMesh(seedId) {
    const G = gfx.geos;
    const M = gfx.mats;
    const g = new THREE.Group();

    if (seedId === 'carrot') {
      addPart(g, G.cone, M.carrotRoot, 0.72, 1.25, 0.72, 0, 0.42, 0, true, Math.PI, 0, 0);
      addPart(g, G.sphere, M.carrotRoot, 0.72, 0.42, 0.72, 0, 0.94, 0, false);
      const fronds = [];
      for (let i = 0; i < 5; i++) {
        fronds.push(makeRadialMat(1.02, (i / 5) * Math.PI * 2, 0.22, 0.36, 0, 0, 0, -0.45, 0.26, 0.85, 0.14));
      }
      buildRadialInstanced(g, G.cone, M.carrotLeaf, fronds, false);
      addPart(g, G.cone, M.foliageLight, 0.24, 0.95, 0.24, 0, 1.48, 0, false);
    } else if (seedId === 'tulip') {
      addPart(g, G.cyl, M.tulipStem, 0.14, 1.15, 0.14, 0, 0.56, 0, true);
      buildRadialInstanced(g, G.cone, M.foliageLight, [
        makeComposedMat(-0.34, 0.52, 0, 0, 0, 0.55, 0.34, 0.88, 0.12),
        makeComposedMat(0.34, 0.52, 0, 0, 0, -0.55, 0.34, 0.88, 0.12),
      ], false);
      const petals = [];
      for (let i = 0; i < 6; i++) {
        petals.push(makeRadialMat(1.12, (i / 6) * Math.PI * 2, 0.24, 0.32, 0, 0, 0, -0.32, 0.42, 0.78, 0.24));
      }
      buildRadialInstanced(g, G.sphere, M.tulipPetal, petals, false);
      addPart(g, G.sphere, M.tulipCore, 0.34, 0.42, 0.34, 0, 1.34, 0, false);
    } else if (seedId === 'moonberry') {
      addPart(g, G.cyl, M.foliageDark, 0.18, 0.65, 0.18, 0, 0.32, 0, true);
      const leaves = [];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        leaves.push(makeComposedMat(Math.cos(a) * 0.42, 0.56, Math.sin(a) * 0.42, 0, -a, 0, 0.72, 0.32, 0.44));
      }
      buildRadialInstanced(g, G.sphere, M.foliageMid, leaves, false);
      const berryPts = [
        [0, 1.18, 0, 0.54],
        [-0.38, 0.92, 0.22, 0.44],
        [0.38, 0.92, 0.22, 0.44],
        [0, 0.92, -0.36, 0.46],
        [-0.28, 1.34, -0.18, 0.36],
        [0.28, 1.34, -0.18, 0.36],
        [0, 1.46, 0.14, 0.34],
      ];
      buildRadialInstanced(g, G.sphere, M.moonBerry, berryPts.map(([bx, by, bz, bs]) => makeComposedMat(bx, by, bz, 0, 0, 0, bs, bs, bs)), false);
    } else if (seedId === 'starfruit') {
      const calyx = [];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        calyx.push(makeComposedMat(Math.cos(a) * 0.36, 0.18, Math.sin(a) * 0.36, 0, -a, 1.15, 0.30, 0.56, 0.14));
      }
      buildRadialInstanced(g, G.cone, M.foliageMid, calyx, false);
      const starTilt = new THREE.Group();
      starTilt.position.set(0, 1.06, 0);
      starTilt.rotation.x = -0.32;
      const starSpin = new THREE.Group();
      addPart(starSpin, G.dodeca, M.starGold, 0.72, 0.72, 0.52, 0, 0, 0, true);
      const rays = [];
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const rMat = makeComposedMat(0, 0, 0, 0, 0, ang, 1, 1, 1);
        rMat.multiply(makeComposedMat(0, 0.54, 0, 0, 0, 0, 0.48, 0.74, 0.46));
        rays.push(rMat);
      }
      buildRadialInstanced(starSpin, G.cone5, M.starGold, rays, false);
      starTilt.add(starSpin);
      g.userData.starWobble = starSpin;
      g.add(starTilt);
    } else if (seedId === 'lotus') {
      const pad = new THREE.Mesh(G.cyl, M.foliageMid);
      pad.scale.set(1.55, 0.10, 1.55);
      pad.position.set(0, 0.08, 0);
      pad.receiveShadow = true;
      g.add(pad);
      const crystalSpin = new THREE.Group();
      crystalSpin.position.set(0, 0.22, 0);
      const petals = [];
      for (let i = 0; i < 8; i++) {
        petals.push(makeRadialMat(0, (i / 8) * Math.PI * 2, 0.54, 0.42, 0, 0, 0, -0.78, 0.44, 1.05, 0.24));
      }
      for (let i = 0; i < 6; i++) {
        petals.push(makeRadialMat(0, (i / 6) * Math.PI * 2 + 0.3, 0.28, 0.66, 0, 0, 0, -0.32, 0.34, 0.88, 0.20));
      }
      buildRadialInstanced(crystalSpin, G.octa, M.lotusCrystal, petals, false);
      addPart(crystalSpin, G.octa, M.tulipCore, 0.42, 0.52, 0.42, 0, 0.78, 0, false);
      g.userData.spinPart = crystalSpin;
      g.add(crystalSpin);
    } else if (seedId === 'dragon') {
      addPart(g, G.torus, M.foliageDark, 1.1, 1.1, 1.1, 0, 0.14, 0, false, Math.PI / 2, 0, 0);
      addPart(g, G.sphere, M.dragonBody, 1.16, 1.28, 1.16, 0, 0.86, 0, true);
      const scales = [];
      for (let i = 0; i < 10; i++) {
        const rowY = i % 2 === 0 ? 0.62 : 1.06;
        scales.push(makeRadialMat(rowY, (i / 10) * Math.PI * 2, 0.62, 0.18, 0, 0, 0, -0.82, 0.34, 0.72, 0.16));
      }
      for (let i = 0; i < 5; i++) {
        scales.push(makeRadialMat(1.48, (i / 5) * Math.PI * 2, 0.18, 0.26, 0, 0, 0, -0.35, 0.26, 0.68, 0.16));
      }
      buildRadialInstanced(g, G.cone, M.dragonScale, scales, false);
    } else if (seedId === 'void') {
      buildRadialInstanced(g, G.cyl, M.voidWood, [
        makeComposedMat(0, 0.46, 0, 0, 0, 0.12, 0.32, 0.92, 0.32),
        makeComposedMat(-0.32, 0.86, 0.12, 0.2, 0, 0.68, 0.18, 0.72, 0.18),
        makeComposedMat(0.34, 0.92, -0.14, -0.2, 0, -0.62, 0.18, 0.72, 0.18),
      ], true);
      const orbit = new THREE.Group();
      orbit.position.set(0, 1.24, 0);
      const crystals = [makeComposedMat(0, 0.08, 0, 0, 0, 0, 0.58, 0.74, 0.58)];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = 0.68;
        const yOff = (i % 2 === 0 ? 0.18 : -0.16);
        crystals.push(makeComposedMat(Math.cos(a) * r, yOff, Math.sin(a) * r, 0.3, a, 0.2, 0.32, 0.52, 0.32));
      }
      buildRadialInstanced(orbit, G.octa, M.voidCrystal, crystals, false);
      g.userData.spinPart = orbit;
      g.add(orbit);
    } else if (seedId === 'galaxy') {
      const lobes = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        lobes.push(makeComposedMat(Math.cos(a) * 0.36, 0.72, Math.sin(a) * 0.36, 0, 0, 0, 0.62, 1.12, 0.62));
      }
      buildRadialInstanced(g, G.sphere, M.galaxyBody, lobes, true);
      addPart(g, G.sphere, M.tulipCore, 0.38, 0.28, 0.38, 0, 1.24, 0, false);
      addPart(g, G.cyl, M.galaxyRing, 0.16, 0.45, 0.16, 0.06, 1.44, 0, false, 0, 0, -0.25);

      const saturnTilt = new THREE.Group();
      saturnTilt.position.set(0, 0.86, 0);
      saturnTilt.rotation.set(0.28, 0, -0.26);
      const saturnSpin = new THREE.Group();
      const ringMesh = new THREE.Mesh(G.galaxyRing, M.galaxyRing);
      ringMesh.rotation.x = Math.PI / 2;
      saturnSpin.add(ringMesh);
      const dustRing = createFlatXZRing(0.84, 0.96, 0xfef08a, 0.45, true);
      saturnSpin.add(dustRing);
      addPart(saturnSpin, G.sphere, M.tulipCore, 0.16, 0.16, 0.16, 1.04, 0, 0, false);
      addPart(saturnSpin, G.sphere, M.lotusCrystal, 0.13, 0.13, 0.13, -1.04, 0, 0, false);
      saturnTilt.add(saturnSpin);
      g.userData.spinPart = saturnSpin;
      g.add(saturnTilt);
    }

    return g;
  }

  function buildMutationVisuals(mutations) {
    const G = gfx.geos;
    const g = new THREE.Group();
    if (!mutations || mutations.length === 0) return g;

    const topId = mutations[mutations.length - 1];
    const topMut = MUTATIONS[topId] || MUTATIONS.gold;

    // Single InstancedMesh for all orbiting mutation crystals (no shadow, 1 draw!)
    const count = Math.min(8, 3 + mutations.length * 2);
    const im = new THREE.InstancedMesh(G.octa, gfx.mats.mutCrystalInst, count);
    im.castShadow = false;
    im.receiveShadow = false;
    im.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      const mDef = MUTATIONS[mutations[i % mutations.length]] || topMut;
      const a = (i / count) * Math.PI * 2;
      const rad = 0.88 + (i % 2) * 0.16;
      const y = 0.48 + (i % 3) * 0.34;
      TMP_VEC3.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
      TMP_EULER.set(0.3, a, 0.25);
      TMP_QUAT.setFromEuler(TMP_EULER);
      TMP_SCALE.set(0.22, 0.36, 0.22);
      TMP_MAT4.compose(TMP_VEC3, TMP_QUAT, TMP_SCALE);
      im.setMatrixAt(i, TMP_MAT4);
      TMP_COLOR.setHex(mDef.hex).multiplyScalar(1.55);
      im.setColorAt(i, TMP_COLOR);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    g.add(im);

    if (mutations.includes('celestial') || mutations.includes('blood') || mutations.includes('rainbow')) {
      const halo = createFlatXZRing(0.95, 1.08, topMut.hex, 0.72, true);
      halo.position.y = 0.85;
      g.add(halo);
    }

    return g;
  }

  function buildPestMesh(pestType) {
    const G = gfx.geos;
    const M = gfx.mats;
    const g = new THREE.Group();

    const isFrost = pestType === 'frost';
    const bodyMat = isFrost ? M.frostBody : M.locustBody;
    const wingMat = isFrost ? M.frostWing : M.locustWing;

    // Segmented bug thorax + abdomen + head + glowing red eyes
    buildRadialInstanced(g, G.sphere, bodyMat, [
      makeComposedMat(0, 0, 0, 0, 0, 0, 0.44, 0.34, 0.68),
      makeComposedMat(0, -0.04, -0.44, 0, 0, 0, 0.34, 0.28, 0.46),
      makeComposedMat(0, 0.06, 0.40, 0, 0, 0, 0.32, 0.28, 0.32),
    ], false);
    buildRadialInstanced(g, G.sphere, M.pestEye, [
      makeComposedMat(-0.11, 0.12, 0.52, 0, 0, 0, 0.11, 0.11, 0.11),
      makeComposedMat( 0.11, 0.12, 0.52, 0, 0, 0, 0.11, 0.11, 0.11),
    ], false);

    // Articulated flapping left & right wings
    const leftWing = new THREE.Group();
    leftWing.position.set(-0.18, 0.12, 0.05);
    addPart(leftWing, G.plane, wingMat, isFrost ? 0.92 : 0.76, isFrost ? 0.56 : 0.32, 1, isFrost ? -0.46 : -0.38, 0, 0, false, -Math.PI / 2, 0, 0);
    g.add(leftWing);

    const rightWing = new THREE.Group();
    rightWing.position.set(0.18, 0.12, 0.05);
    addPart(rightWing, G.plane, wingMat, isFrost ? 0.92 : 0.76, isFrost ? 0.56 : 0.32, 1, isFrost ? 0.46 : 0.38, 0, 0, false, -Math.PI / 2, 0, 0);
    g.add(rightWing);

    g.userData.leftWing = leftWing;
    g.userData.rightWing = rightWing;
    return g;
  }

  // ===== 3D UPGRADE STRUCTURES (BRASS MEGA SPRINKLER & TESLA SCARECROW TOWER) =====
  function buildSprinkler3D(parent) {
    const G = gfx.geos;
    const M = gfx.mats;
    const root = new THREE.Group();
    root.position.set(SPRINKLER_WORLD.x, 0.09, SPRINKLER_WORLD.z);
    addContactAO(parent, 1.85, 1.85, SPRINKLER_WORLD.x, 0.10, SPRINKLER_WORLD.z, 0.62);

    addPart(root, G.cyl, M.stoneTrim, 1.15, 0.42, 1.15, 0, 0.21, 0, false);
    addPart(root, G.cyl, M.brass, 0.28, 1.25, 0.28, 0, 0.92, 0, true);
    addPart(root, G.torus, M.copper, 0.42, 0.42, 0.42, 0, 0.56, 0, false, Math.PI / 2, 0, 0);

    const rotor = new THREE.Group();
    rotor.position.set(0, 1.56, 0);
    addPart(rotor, G.sphere, M.brass, 0.42, 0.36, 0.42, 0, 0, 0, false);
    addPart(rotor, G.cyl, M.brass, 0.11, 1.48, 0.11, 0, 0.04, 0, false, 0, 0, Math.PI / 2);
    buildRadialInstanced(rotor, G.cone, M.copper, [
      makeComposedMat(-0.78, 0.08, 0, 0, 0, Math.PI * 0.38, 0.22, 0.28, 0.22),
      makeComposedMat( 0.78, 0.08, 0, 0, 0, -Math.PI * 0.38, 0.22, 0.28, 0.22),
    ], false);

    const extraArm = new THREE.Group();
    addPart(extraArm, G.cyl, M.goldHDR, 0.11, 1.58, 0.11, 0, 0.04, 0, false, Math.PI / 2, 0, 0);
    addPart(extraArm, G.octa, M.lotusCrystal, 0.34, 0.48, 0.34, 0, 0.38, 0, false);
    extraArm.visible = false;
    rotor.add(extraArm);

    root.add(rotor);
    parent.add(root);
    gfx.sprinklerObj = { root, rotor, extraArm };
  }

  function buildTeslaScarecrow3D(parent) {
    const G = gfx.geos;
    const M = gfx.mats;
    const root = new THREE.Group();
    root.position.set(SCARECROW_WORLD.x, 0.09, SCARECROW_WORLD.z);
    addContactAO(parent, 1.85, 1.85, SCARECROW_WORLD.x, 0.10, SCARECROW_WORLD.z, 0.62);

    addPart(root, G.cyl, M.stoneTrim, 1.22, 0.38, 1.22, 0, 0.19, 0, false);
    addPart(root, G.cyl, M.cedarDark, 0.24, 2.25, 0.24, 0, 1.32, 0, true);
    addPart(root, G.box, M.cedar, 1.65, 0.16, 0.16, 0, 1.62, 0, false);

    const lv1Group = new THREE.Group();
    addPart(lv1Group, G.cyl, M.terracotta, 0.62, 0.85, 0.52, 0, 1.48, 0, false);
    addPart(lv1Group, G.sphere, M.carrotRoot, 0.56, 0.52, 0.56, 0, 2.22, 0, false);
    addPart(lv1Group, G.cyl, M.straw, 1.15, 0.09, 1.15, 0, 2.48, 0, false);
    addPart(lv1Group, G.cone, M.straw, 0.68, 0.58, 0.68, 0, 2.76, 0, false);
    root.add(lv1Group);

    const teslaGroup = new THREE.Group();
    addPart(teslaGroup, G.cyl, M.iron, 0.48, 1.65, 0.48, 0, 1.20, 0, false);
    const coils = [];
    for (let i = 0; i < 3; i++) {
      const c = addPart(teslaGroup, G.torus, M.copper, 0.96 - i * 0.14, 0.96 - i * 0.14, 0.96 - i * 0.14, 0, 1.55 + i * 0.36, 0, false, Math.PI / 2, 0, 0);
      coils.push(c);
    }
    const orbMat = new THREE.MeshStandardMaterial({
      color: '#f5d0fe',
      emissive: '#c026d3',
      emissiveIntensity: 2.35,
      roughness: 0.12,
      metalness: 0.2,
    });
    const orb = addPart(teslaGroup, G.sphere, orbMat, 0.62, 0.62, 0.62, 0, 2.86, 0, false);
    const haloRing = createFlatXZRing(0.56, 0.72, 0xe879f9, 0.78, true);
    haloRing.position.y = 2.86;
    teslaGroup.add(haloRing);
    teslaGroup.visible = false;
    root.add(teslaGroup);

    parent.add(root);
    gfx.scarecrowObj = { root, lv1Group, teslaGroup, coils, orb, orbMat, haloRing };
  }

  // ===== 3D GOLDEN SCYTHE + LUMINOUS SLASH RIBBON =====
  function buildGoldenScythe3D(parent) {
    const G = gfx.geos;
    const M = gfx.mats;
    const scythe = new THREE.Group();
    // Wooden handle + brass pommel + curved metallic golden crescent blade
    addPart(scythe, G.cyl, M.cedarDark, 0.10, 1.65, 0.10, 0, 0, 0, false, 0, 0, 0.75);
    addPart(scythe, G.torus, M.goldHDR, 1.22, 1.22, 0.55, 0.48, 0.42, 0, false, Math.PI / 2, 0, 0.25);
    scythe.visible = false;
    parent.add(scythe);
    gfx.scytheObj = scythe;

    // 14 volumetric golden slash ribbon segments
    gfx.scytheRibbonSegs = [];
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfef08a : 0xf59e0b,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const m = new THREE.Mesh(G.box, mat);
      m.visible = false;
      parent.add(m);
      gfx.scytheRibbonSegs.push({ mesh: m, mat });
    }
  }

  // ===== INSTANCED 3D FX POOLS (COINS, SPARKS, RAIN, FIREFLIES) =====
  const MAX_COINS3D = 64;
  const MAX_SPARKS3D = 180;
  const MAX_RAIN3D = 96;
  const MAX_FIREFLIES = 28;

  function initInstancedPools(parent) {
    const G = gfx.geos;
    const M = gfx.mats;

    gfx.instCoins = new THREE.InstancedMesh(G.coin, M.instCoin, MAX_COINS3D);
    gfx.instCoins.castShadow = false;
    gfx.instCoins.receiveShadow = false;
    gfx.instCoins.frustumCulled = false;
    gfx.instCoins.count = 0;
    parent.add(gfx.instCoins);

    gfx.instSparks = new THREE.InstancedMesh(G.octa, M.instSpark, MAX_SPARKS3D);
    gfx.instSparks.castShadow = false;
    gfx.instSparks.receiveShadow = false;
    gfx.instSparks.frustumCulled = false;
    gfx.instSparks.count = 0;
    parent.add(gfx.instSparks);

    gfx.instRain = new THREE.InstancedMesh(G.box, M.instRain, MAX_RAIN3D);
    gfx.instRain.castShadow = false;
    gfx.instRain.receiveShadow = false;
    gfx.instRain.frustumCulled = false;
    gfx.instRain.count = 0;
    parent.add(gfx.instRain);

    gfx.instFireflies = new THREE.InstancedMesh(G.sphereLow, M.instFirefly, MAX_FIREFLIES);
    gfx.instFireflies.castShadow = false;
    gfx.instFireflies.receiveShadow = false;
    gfx.instFireflies.frustumCulled = false;
    gfx.instFireflies.count = 0;
    parent.add(gfx.instFireflies);

    // Pre-seed ambient 3D fireflies & rain streaks
    state.fireflies3d.length = 0;
    for (let i = 0; i < MAX_FIREFLIES; i++) {
      state.fireflies3d.push({
        x: randRange(-7.2, 7.2),
        y: randRange(0.8, 4.4),
        z: randRange(-8.5, 5.5),
        phase: randRange(0, Math.PI * 2),
        speed: randRange(0.7, 1.5),
      });
    }
    state.rain3d.length = 0;
    for (let i = 0; i < MAX_RAIN3D; i++) {
      state.rain3d.push({
        x: randRange(-10, 10),
        y: randRange(0.5, 16),
        z: randRange(-12, 8),
        speed: randRange(16, 24),
        hueIdx: i % 6,
      });
    }
  }

  // ===== 3D VOLUMETRIC FX SPAWNERS =====
  function spawnParticles3D(wx, wy, wz, colorHex, count, speedMax = 4.6, gravity = 9.5) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = randRange(speedMax * 0.25, speedMax);
      state.particles3d.push({
        x: wx + randRange(-0.35, 0.35),
        y: wy + randRange(0, 0.45),
        z: wz + randRange(-0.35, 0.35),
        vx: Math.cos(a) * spd,
        vy: randRange(2.2, speedMax * 1.15),
        vz: Math.sin(a) * spd,
        gravity,
        color: colorHex,
        size: randRange(0.11, 0.24),
        life: randRange(0.38, 0.78),
        maxLife: 0.78,
        spin: randRange(0, Math.PI * 2),
      });
    }
    if (state.particles3d.length > MAX_SPARKS3D) {
      state.particles3d.splice(0, state.particles3d.length - MAX_SPARKS3D);
    }
  }

  function spawnCoins3D(wx, wy, wz, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = randRange(1.4, 3.8);
      state.coins3d.push({
        x: wx + randRange(-0.25, 0.25),
        y: wy + 0.35,
        z: wz + randRange(-0.25, 0.25),
        vx: Math.cos(a) * spd,
        vy: randRange(4.8, 7.6),
        vz: Math.sin(a) * spd,
        spin: randRange(0, Math.PI * 2),
        life: randRange(0.62, 0.95),
        maxLife: 0.95,
      });
    }
    if (state.coins3d.length > MAX_COINS3D) {
      state.coins3d.splice(0, state.coins3d.length - MAX_COINS3D);
    }
  }

  function spawnShockwave3D(wx, wy, wz, maxScale, colorHex) {
    if (!gfx.fx3dGroup) return;
    const ring = createFlatXZRing(0.74, 1.0, colorHex, 0.92, true);
    ring.position.set(wx, wy, wz);
    ring.scale.set(0.25, 1, 0.25);
    gfx.fx3dGroup.add(ring);
    state.shockwaves3d.push({ group: ring, maxScale, life: 0.44, maxLife: 0.44 });
  }

  function orientSegmentBetween(mesh, a, b, thickness) {
    TMP_VEC3_C.subVectors(b, a);
    const len = TMP_VEC3_C.length();
    if (len < 0.001) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    mesh.position.addVectors(a, b).multiplyScalar(0.5);
    TMP_VEC3_C.divideScalar(len);
    TMP_QUAT.setFromUnitVectors(UP_AXIS, TMP_VEC3_C);
    mesh.quaternion.copy(TMP_QUAT);
    mesh.scale.set(thickness, len, thickness);
  }

  function spawnLightningBolt3D(x1, y1, z1, x2, y2, z2, colorHex) {
    if (!gfx.fx3dGroup) return;
    const segs = 7;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const jitter = (i === 0 || i === segs) ? 0 : 0.72;
      pts.push(new THREE.Vector3(
        lerp(x1, x2, t) + randRange(-jitter, jitter),
        lerp(y1, y2, t) + randRange(-jitter * 0.3, jitter * 0.3),
        lerp(z1, z2, t) + randRange(-jitter, jitter)
      ));
    }

    const group = new THREE.Group();
    const outerMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    for (let i = 0; i < segs; i++) {
      const outer = new THREE.Mesh(gfx.geos.cyl6, outerMat);
      orientSegmentBetween(outer, pts[i], pts[i + 1], 0.24);
      group.add(outer);

      const core = new THREE.Mesh(gfx.geos.cyl6, coreMat);
      orientSegmentBetween(core, pts[i], pts[i + 1], 0.10);
      group.add(core);
    }

    gfx.fx3dGroup.add(group);
    state.bolts3d.push({ group, outerMat, coreMat, life: 0.36, maxLife: 0.36 });
  }

  function spawnMeteor3D(targetPlot) {
    if (!gfx.fx3dGroup || !targetPlot) return;
    const start = new THREE.Vector3(targetPlot.wx - 8.5, 14.5, targetPlot.wz - 11.0);
    const end = new THREE.Vector3(targetPlot.wx, 0.72, targetPlot.wz);

    const group = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const fireMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const head = new THREE.Mesh(gfx.geos.dodeca, coreMat);
    head.scale.set(0.75, 0.75, 0.75);
    group.add(head);

    const tail = new THREE.Mesh(gfx.geos.cone, fireMat);
    tail.scale.set(0.85, 3.8, 0.85);
    group.add(tail);

    const dir = new THREE.Vector3().subVectors(start, end).normalize();
    TMP_QUAT.setFromUnitVectors(UP_AXIS, dir);
    tail.quaternion.copy(TMP_QUAT);
    tail.position.copy(dir).multiplyScalar(1.85);

    group.position.copy(start);
    gfx.fx3dGroup.add(group);

    state.meteors3d.push({
      group,
      coreMat,
      fireMat,
      start,
      end,
      life: 0.34,
      maxLife: 0.34,
    });
  }

  // ===== 2D OVERLAY PROJECTION HELPERS =====
  function worldToScreen(wx, wy, wz) {
    if (!gfx.camera) return { x: viewW * 0.5, y: viewH * 0.5, visible: true };
    TMP_VEC3.set(wx, wy, wz).project(gfx.camera);
    return {
      x: (TMP_VEC3.x * 0.5 + 0.5) * viewW,
      y: (-TMP_VEC3.y * 0.5 + 0.5) * viewH,
      visible: TMP_VEC3.z >= -1 && TMP_VEC3.z <= 1,
    };
  }

  function clientToWorldPlane(clientX, clientY, planeY) {
    if (!ui?.canvas || !gfx.camera) return null;
    const rect = ui.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;

    const origin = TMP_VEC3.copy(gfx.camera.position);
    const pt = TMP_VEC3_B.set(ndcX, ndcY, 0.5).unproject(gfx.camera);
    const dir = pt.sub(origin).normalize();
    if (Math.abs(dir.y) < 1e-5) return null;
    const t = (planeY - origin.y) / dir.y;
    if (t <= 0) return null;
    return {
      x: origin.x + dir.x * t,
      z: origin.z + dir.z * t,
    };
  }

  function spawnFloatingTextWorld(wx, wy, wz, text, color, scale = 1.0) {
    const sc = worldToScreen(wx, wy, wz);
    state.floatingTexts.push({
      x: sc.x,
      y: sc.y,
      text,
      color,
      scale,
      vy: -68 * scale,
      life: 1.15,
      maxLife: 1.15,
    });
    if (state.floatingTexts.length > 26) state.floatingTexts.shift();
  }

  function getCashPillScreenTarget() {
    if (ui?.cashPill && ui?.canvas) {
      const cRect = ui.canvas.getBoundingClientRect();
      const pRect = ui.cashPill.getBoundingClientRect();
      if (cRect.width > 0 && cRect.height > 0 && pRect.width > 0) {
        return {
          x: ((pRect.left + pRect.width * 0.3 - cRect.left) / cRect.width) * viewW,
          y: ((pRect.top + pRect.height * 0.5 - cRect.top) / cRect.height) * viewH,
        };
      }
    }
    return { x: 76, y: 28 };
  }

  function triggerCashPillPunch() {
    state.cashPillPunch = 0.16;
    if (ui?.cashPill) ui.cashPill.classList.add('bump');
  }

  function spawnFlyingCoinsWorld(wx, wy, wz, totalAmount, count = 7) {
    const start = worldToScreen(wx, wy, wz);
    const target = getCashPillScreenTarget();
    const n = clamp(Math.round(count), 3, 15);
    const perCoin = totalAmount > 0 ? totalAmount / n : 0;
    for (let i = 0; i < n; i++) {
      const side = (i % 2 === 0 ? 1 : -1) * randRange(65, 175);
      const sx = start.x + randRange(-18, 18);
      const sy = start.y + randRange(-12, 12);
      const mx = lerp(sx, target.x, 0.45) + side;
      const my = lerp(sy, target.y, 0.35) - randRange(35, 110);
      state.flyingCoins.push({
        x0: sx, y0: sy, cx: mx, cy: my, tx: target.x, ty: target.y,
        x: sx, y: sy, t: 0, delay: i * 0.032, dur: randRange(0.46, 0.64),
        amount: perCoin, size: randRange(7.5, 10), phase: randRange(0, Math.PI * 2),
      });
    }
    if (state.flyingCoins.length > 48) {
      const removed = state.flyingCoins.splice(0, state.flyingCoins.length - 48);
      for (let i = 0; i < removed.length; i++) {
        state.displayCash = Math.min(state.cash, state.displayCash + removed[i].amount);
      }
    }
  }

  // ===== STORM CHARGE & MICRO-GOAL ENGINE =====
  function addStormCharge(amount) {
    const prev = state.stormCharge;
    state.stormCharge = clamp(state.stormCharge + amount, 0, 100);
    if (prev < 100 && state.stormCharge >= 100) {
      SFX.upgrade();
      hapticHeavy();
      showToast('Storm ready • Tap to summon', 'storm', 2.6);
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
    return true;
  }

  function getActiveQuest() {
    const step = state.questIndex % 5;
    const cycle = Math.floor(state.questIndex / 5);
    if (step === 0) {
      const target = 3 + cycle * 2;
      const cash = cycle > 0 ? cycle * 1200 : 0;
      return {
        type: 'harvest',
        target,
        text: `Harvest ${target} Crops`,
        rewardLabel: cash > 0 ? `CRATE + ${formatMoney(cash)}` : 'FREE CRATE',
        reward: { crate: true, cash },
      };
    }
    if (step === 1) {
      const target = 1 + cycle;
      const cash = cycle === 0 ? 600 : 600 * (cycle + 1) * 2;
      return {
        type: 'mutated_harvest',
        target,
        text: target === 1 ? 'Harvest 1 Mutated Crop' : `Harvest ${target} Mutated`,
        rewardLabel: `CRATE + ${formatMoney(cash)}`,
        reward: { crate: true, cash },
      };
    }
    if (step === 2) {
      const target = 1 + Math.min(3, cycle);
      return {
        type: 'swat',
        target,
        text: target === 1 ? 'Swat 1 Blight Pest' : `Swat ${target} Blight Pests`,
        rewardLabel: cycle > 0 ? 'RAINBOW + CRATE' : 'RAINBOW RAIN',
        reward: { weather: 'rainbow', crate: cycle > 0 },
      };
    }
    if (step === 3) {
      const target = Math.min(5, 3 + cycle);
      const cash = Math.round(1500 * Math.pow(2, cycle));
      return {
        type: 'combo',
        target,
        text: `Reach ${target}x Harvest Combo`,
        rewardLabel: `CRATE + ${formatMoney(cash)}`,
        reward: { crate: true, cash },
      };
    }
    const target = Math.round(15000 * Math.pow(2.5, cycle));
    return {
      type: 'single_value',
      target,
      text: `Bank ${formatMoney(target)} Crop`,
      rewardLabel: cycle > 0 ? 'METEORS + CRATE' : 'METEOR SHOWER',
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
    hapticHeavy();

    let triggeredCrate = false;
    if (q.reward.cash && q.reward.cash > 0) {
      state.cash += q.reward.cash;
      spawnFlyingCoinsWorld(0, 2.0, 0, q.reward.cash, 9);
      showToast(`GOAL COMPLETE · +${formatMoney(q.reward.cash)}`, 'mythic', 2.2);
    }
    if (q.reward.weather) triggerWeather(q.reward.weather, true);
    if (q.reward.crate) {
      queueMysteryCrate('GOAL REWARD CRATE');
      triggeredCrate = true;
    }
    markSaveDirty(true);
    return triggeredCrate;
  }

  // ===== 1.7s MYSTERY SEED CRATE NEAR-MISS ROULETTE =====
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

  function queueMysteryCrate(reason = 'MYSTERY SEED CRATE', forcedWinnerId = null) {
    if (state.crate.active) {
      if (state.crateQueue.length < 3) state.crateQueue.push({ reason, forcedWinnerId });
      return false;
    }
    return startMysteryCrate(reason, forcedWinnerId);
  }

  function startMysteryCrate(reason = 'MYSTERY SEED CRATE', forcedWinnerId = null) {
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
    const vpWidth = ui?.crateViewport?.clientWidth || Math.min(616, viewW - 44);
    const viewportHalf = vpWidth * 0.5;
    const startPx = viewportHalf - (2 * stride + 60);
    const nearMissBias = winnerId !== 'galaxy' ? randRange(22, 36) : randRange(-12, 12);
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
    c.viewportHalf = viewportHalf;
    c.startPx = startPx;
    c.targetPx = targetPx;
    c.offsetPx = startPx;
    c.rewardSummary = '';

    if (ui?.crateOverlay && ui?.crateTrack) {
      ui.crateTrack.innerHTML = '';
      for (let i = 0; i < tiles.length; i++) {
        const s = SEED_MAP[tiles[i]] || SEEDS[0];
        const tierCls = s.id === 'galaxy' ? 'tier-galaxy' : (s.tier === 'mythic' ? 'tier-mythic' : (s.tier === 'rare' ? 'tier-rare' : ''));
        const tile = document.createElement('div');
        tile.className = `crate-tile ${tierCls}`;
        const tierText = s.id === 'galaxy' ? 'JACKPOT' : s.tier.toUpperCase();
        tile.innerHTML =
          `<span class="crate-tile-tier">${tierText}</span>` +
          `<span class="crate-tile-ico">${SEED_SVGS[s.id] || ''}</span>` +
          `<span class="crate-tile-name">${s.name}</span>`;
        ui.crateTrack.appendChild(tile);
      }
      ui.crateTrack.style.transform = `translate3d(${startPx.toFixed(1)}px, 0, 0)`;
      if (ui.crateSub) ui.crateSub.textContent = reason;
      if (ui.crateResult) {
        ui.crateResult.className = 'crate-result';
        ui.crateResult.textContent = 'ROLLING PAST GALAXY PUMPKIN...';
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
    hapticHeavy();
    state.shake = Math.max(state.shake, seedId === 'galaxy' ? 0.55 : 0.34);
    state.screenFlash = Math.max(state.screenFlash, 0.34);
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
      p.popAnim = 0.72;
      p.flashAnim = 0.75;
      p.flashColor = '#fde047';
      spawnShockwave3D(p.wx, 0.56, p.wz, 2.3, new THREE.Color(seed.color).getHex());
      spawnParticles3D(p.wx, 0.9, p.wz, new THREE.Color(seed.color).getHex(), 26, 5.2, 8.5);
      spawnFloatingTextWorld(p.wx, 2.1, p.wz, `FREE ${seed.name.toUpperCase()}!`, '#fde047', 1.24);
      c.rewardSummary = `WON ${seed.name.toUpperCase()} · AUTO-PLANTED FREE`;
    } else {
      state.freeSeeds[seedId] = (state.freeSeeds[seedId] || 0) + 1;
      state.selectedSeedId = seedId;
      state.spotlightSeedId = seedId;
      state.spotlightTimer = 8.0;
      state.shopDirty = true;
      c.rewardSummary = `WON +1 FREE ${seed.name.toUpperCase()} IN SEED TRAY`;
      showToast(`+1 FREE ${seed.name.toUpperCase()} READY TO PLANT`, 'jackpot', 2.8);
    }

    if (ui?.crateTrack) {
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
    if (ui?.crateOverlay) ui.crateOverlay.classList.add('hidden');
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
      const curIdx = Math.floor(((c.viewportHalf || 308) - c.offsetPx) / 130);
      if (curIdx !== c.lastTickIdx) {
        c.lastTickIdx = curIdx;
        SFX.crateTick(u);
        if (u > 0.62) hapticLight();
      }
      if (ui?.crateTrack) ui.crateTrack.style.transform = `translate3d(${c.offsetPx.toFixed(1)}px, 0, 0)`;
      if (u >= 1) {
        c.phase = 'reveal';
        c.elapsed = 0;
        awardCrateWinner(c.winnerId);
      }
    } else if (c.phase === 'reveal') {
      if (c.elapsed >= c.holdDur) closeMysteryCrate();
    }
  }

  function showToast(text, style = 'storm', durationSec = 2.4, sharePayload = null) {
    if (!ui?.bannerStack) return;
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
      btn.textContent = 'SHARE';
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
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 250);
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
      if (state.spotlightSeedId === seedId && state.freeSeeds[seedId] === 0) state.spotlightSeedId = null;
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
    plot.popAnim = 0.42;

    SFX.plant();
    hapticLight();
    spawnParticles3D(plot.wx, 0.55, plot.wz, 0x8b5a2b, 8, 2.8, 11);
    spawnParticles3D(plot.wx, 0.72, plot.wz, 0x4ade80, 6, 3.0, 8);

    if (!isCrateAutoPlant) {
      if (usingFreeCredit) {
        spawnFloatingTextWorld(plot.wx, 1.5, plot.wz, `FREE ${seed.name.toUpperCase()}`, '#fde047', 1.0);
      } else if (cost === 0 && seedId === 'carrot') {
        spawnFloatingTextWorld(plot.wx, 1.5, plot.wz, 'FREE CARROT', '#6ee7b7', 0.95);
      } else {
        spawnFloatingTextWorld(plot.wx, 1.4, plot.wz, `-${formatMoney(cost)}`, '#fef08a', 0.92);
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
        if (m < lowestMult) { lowestMult = m; lowestIdx = i; }
      }
      if (MUTATIONS[mutationId].mult <= lowestMult) return false;
      plot.mutations.splice(lowestIdx, 1);
    }

    plot.mutations.push(mutationId);
    const mut = MUTATIONS[mutationId];
    plot.popAnim = 0.65;
    plot.flashAnim = 0.65;
    plot.flashColor = mut.color;

    SFX.mutate();
    if (mutationId === 'celestial' || mutationId === 'blood') hapticHeavy();
    else hapticMedium();

    state.shake = Math.max(state.shake, mutationId === 'celestial' ? 0.52 : 0.34);
    state.screenFlash = Math.max(state.screenFlash, 0.36);
    state.screenFlashColor = mut.color;

    spawnShockwave3D(plot.wx, 0.56, plot.wz, 2.35, mut.hex);
    spawnShockwave3D(plot.wx, 0.62, plot.wz, 1.55, 0xffffff);
    spawnParticles3D(plot.wx, 1.0, plot.wz, mut.hex, 24, 5.4, 7.5);
    spawnFloatingTextWorld(plot.wx, 2.25, plot.wz, `${mut.label} x${mut.mult}!`, mut.color, 1.32);

    markSaveDirty(false);
    return true;
  }

  function swatPlot(idx, byTesla = false) {
    const plot = state.plots[idx];
    if (!plot || !plot.pest) return false;

    const pest = plot.pest;
    plot.pest = null;
    plot.swatLockTimer = byTesla ? 0.15 : 0.45;
    plot.popAnim = 0.38;
    plot.flashAnim = 0.34;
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
      spawnLightningBolt3D(SCARECROW_WORLD.x, 2.95, SCARECROW_WORLD.z, plot.wx, 1.55, plot.wz, 0xe879f9);
      SFX.teslaZap();
      hapticLight();
      spawnFloatingTextWorld(plot.wx, 2.2, plot.wz, bounty > 0 ? `ZAPPED +${formatMoney(bounty)}` : 'ZAPPED', '#e879f9', 1.06);
    } else {
      SFX.swat();
      hapticMedium();
      state.shake = Math.max(state.shake, 0.28);
      spawnFloatingTextWorld(plot.wx, 2.25, plot.wz, bounty > 0 ? `SWATTED +${formatMoney(bounty)}` : 'SWATTED', '#4ade80', 1.18);
    }

    const splatHex = pest.type === 'frost' ? 0x38bdf8 : 0xa3e635;
    spawnShockwave3D(plot.wx, 1.15, plot.wz, 1.75, splatHex);
    spawnParticles3D(plot.wx, 1.45, plot.wz, splatHex, 18, 4.8, 9.5);
    if (bounty > 0) {
      spawnCoins3D(plot.wx, 1.1, plot.wz, 5);
      spawnFlyingCoinsWorld(plot.wx, 1.4, plot.wz, bounty, 5);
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
    hapticHeavy();
    state.shake = Math.max(state.shake, 0.40);
    spawnParticles3D(plot.wx, 0.9, plot.wz, 0x78716c, 14, 3.6, 10);
    spawnParticles3D(plot.wx, 0.9, plot.wz, 0xef4444, 10, 4.0, 9);
    spawnFloatingTextWorld(plot.wx, 1.9, plot.wz, reasonText || 'SPOILED · $0', '#f87171', 1.15);
    showToast(reasonText === 'OVERRIPE' ? 'CROP WITHERED · HARVEST SOONER' : 'CROP SPOILED · SWIPE PESTS FASTER', 'blight', 2.4);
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
    const ringHex = topMut ? topMut.hex : (isGiant ? 0xfde047 : 0x6ee7b7);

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

    // 55ms hit-stop & subtle 3D camera zoom punch on Giant / Mutated jackpots
    if (isMutated || isGiant) {
      state.hitStopTimer = 0.055;
      state.camZoom = 1.075;
      state.camFocusX = lerp(0, plot.wx, 0.35);
      state.camFocusZ = lerp(PLOT_Z_OFFSET, plot.wz, 0.35);
    }

    if (isMega) {
      SFX.jackpot();
      hapticHeavy();
      state.shake = Math.max(state.shake, isCelestial ? 0.55 : 0.32);
      state.screenFlash = Math.max(state.screenFlash, isCelestial ? 0.34 : 0.20);
      state.screenFlashColor = isCelestial ? '#e879f9' : (topMut ? topMut.color : '#fde047');
    } else {
      hapticLight();
    }

    spawnCoins3D(plot.wx, 0.85, plot.wz, isCelestial ? 18 : (isMega ? 11 : 6));
    spawnFlyingCoinsWorld(plot.wx, 1.3, plot.wz, value, isCelestial ? 14 : (isMega ? 10 : 6));
    spawnParticles3D(plot.wx, 0.95, plot.wz, new THREE.Color(seed ? seed.color : '#fde047').getHex(), isMega ? 24 : 12, isMega ? 5.6 : 3.8, 9.5);
    spawnShockwave3D(plot.wx, 0.55, plot.wz, isMega ? 2.4 : 1.55, ringHex);
    if (isMutated || isGiant) spawnShockwave3D(plot.wx, 0.62, plot.wz, 1.65, 0xffffff);

    const comboTag = state.harvestCombo >= 2 ? ` · ${state.harvestCombo}x` : '';
    spawnFloatingTextWorld(plot.wx, 1.9, plot.wz, `+${formatMoney(value)}${comboTag}`, isMega ? '#fde047' : '#a7f3d0', isMega ? 1.34 : 1.08);
    if (isTitanic) {
      spawnFloatingTextWorld(plot.wx, 2.55, plot.wz, `${snapshot.weight.toFixed(1)}x TITANIC!`, '#fef08a', 1.28);
    } else if (isGiant) {
      spawnFloatingTextWorld(plot.wx, 2.50, plot.wz, `${snapshot.weight.toFixed(1)}x GIANT!`, '#fde047', 1.18);
    }

    if (state.harvestCombo === 5) {
      showToast('x5 HARVEST FRENZY · 2.0x VALUE BOOST', 'jackpot', 2.4);
    }

    let beatRecord = false;
    if (value > state.bestCropValue) {
      state.bestCropValue = value;
      state.bestCropInfo = snapshot;
      beatRecord = true;
      try { lib.addPlayerScoreToLeaderboard?.(Math.round(state.bestCropValue)); } catch (_) {}
    }

    if (isCelestial || (isMutated && value >= 5000)) {
      const label = snapshot.mutations.includes('celestial') ? 'CELESTIAL JACKPOT' : 'MEGA MUTANT HARVEST';
      showToast(`${label} · ${formatMoney(value)}`, 'jackpot', 3.5, snapshot);
    } else if (beatRecord && value >= 1000) {
      showToast(`NEW RECORD CROP · ${formatMoney(value)}`, 'jackpot', 3.0, snapshot);
    }

    addStormCharge(isMutated || isGiant ? 22 : 14);

    let questCrate = false;
    if (advanceQuest('harvest', 1)) questCrate = true;
    if (isMutated && advanceQuest('mutated_harvest', 1)) questCrate = true;
    if (advanceQuest('combo', state.harvestCombo)) questCrate = true;
    if (advanceQuest('single_value', value)) questCrate = true;

    const goldenDropChance = snapshot.mutations.includes('gold') ? 0.16 : 0.10;
    if (!questCrate && state.totalHarvested >= 4 && Math.random() < goldenDropChance) {
      queueMysteryCrate('GOLDEN HARVEST CRATE DROP');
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
    hapticHeavy();
    state.screenFlash = Math.max(state.screenFlash, 0.22);
    state.screenFlashColor = '#fde047';

    if (key === 'scarecrow') {
      state.scarecrowZapCd = Math.min(state.scarecrowZapCd, SCARECROW_ZAP_CDS[state.upgrades.scarecrow - 1]);
      spawnShockwave3D(SCARECROW_WORLD.x, 0.55, SCARECROW_WORLD.z, 2.5, 0xc084fc);
      spawnParticles3D(SCARECROW_WORLD.x, 2.2, SCARECROW_WORLD.z, 0xe879f9, 20, 4.5, 6);
    } else if (key === 'sprinkler') {
      spawnShockwave3D(SPRINKLER_WORLD.x, 0.55, SPRINKLER_WORLD.z, 2.6, 0x38bdf8);
      spawnParticles3D(SPRINKLER_WORLD.x, 1.5, SPRINKLER_WORLD.z, 0x7dd3fc, 20, 4.5, 7);
    }

    showToast(`${def.name} LV ${lv + 1}`, 'mythic', 2.2);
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
            spawnFloatingTextWorld(p.wx, 2.0, p.wz, 'UNSTABLE', '#fbbf24', 1.02);
          } else if (p.cyclesSurvived >= 3 && p.overripeTimer <= 0) {
            p.overripeTimer = 6.0;
            spawnFloatingTextWorld(p.wx, 2.1, p.wz, 'WITHERING', '#f87171', 1.12);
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

    // Swap baked PMREM environment map to match active weather reflections
    if (gfx.scene && gfx.weatherEnvMaps[weatherId] && gfx.activeEnvWeather !== weatherId) {
      gfx.scene.environment = gfx.weatherEnvMaps[weatherId];
      gfx.activeEnvWeather = weatherId;
    }

    const w = WEATHERS[weatherId] || WEATHERS.sunny;
    if (isStorm) {
      SFX.thunderCrack();
      hapticHeavy();
      state.shake = Math.max(state.shake, fromMegaStorm ? 0.52 : 0.38);
      state.screenFlash = Math.max(state.screenFlash, 0.44);
      state.screenFlashColor = w.accent;
      state.lightningFlash = weatherId === 'thunder' ? 1.0 : 0.5;
      showToast(`${fromMegaStorm ? 'MEGA ' : ''}${w.name} · ${w.bonusText}`, 'storm', 2.9);

      const strikeCount = (fromMegaStorm || weatherId === 'meteor') ? 3 : 2;
      for (let k = 0; k < strikeCount; k++) {
        state.pendingStrikes.push({ delay: 0.14 + k * 0.42 });
      }
    } else {
      showToast('SUNNY BLOOM · 1.35x GROWTH', 'mythic', 2.0);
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
      state.lightningFlash = 1.0;
      spawnLightningBolt3D(target.wx + randRange(-2.5, 2.5), 13.5, target.wz - 3.5, target.wx, 0.8, target.wz, 0x7dd3fc);
    } else if (state.weatherId === 'meteor') {
      spawnMeteor3D(target);
    } else if (state.weatherId === 'blood') {
      spawnLightningBolt3D(target.wx, 14.0, target.wz - 1.5, target.wx, 0.8, target.wz, 0xfb5a72);
    } else {
      spawnLightningBolt3D(target.wx, 14.0, target.wz - 1.5, target.wx, 0.8, target.wz, 0xf472b6);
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
      if (p.ripe || (p.mutations.length > 0 && p.growProgress >= 0.7)) eligible.push(p);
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
      let baseDur = 3.6;
      if (mult >= 50) baseDur = 2.45;
      else if (mult >= 12) baseDur = 2.85;
      else if (mult >= 3) baseDur = 3.2;

      const duration = Math.max(1.4, (baseDur / diff) * (1 + scareSlow));
      const pestType = (state.weatherId === 'rainbow' || state.weatherId === 'meteor' || Math.random() < 0.42) ? 'frost' : 'locust';
      p.pest = {
        type: pestType,
        spoilProgress: 0,
        duration,
        age: 0,
        seedPhase: Math.random() * Math.PI * 2,
      };
      spawnShockwave3D(p.wx, 0.65, p.wz, 1.9, 0xef4444);
      spawned++;
    }

    if (spawned > 0) {
      hapticMedium();
      showToast(spawned > 1 ? `${spawned}x BLIGHT SWARM · SWIPE TO SWAT` : 'BLIGHT PEST · SWIPE TO SWAT', 'blight', 2.3);
    }
    return spawned;
  }

  function initStarterGarden() {
    for (let i = 0; i < state.plots.length; i++) state.plots[i] = createPlot(i);

    const setupStarter = (idx, seedId, weight, mutations) => {
      const p = state.plots[idx];
      p.seedId = seedId;
      p.plantedAt = Date.now() - 12000;
      p.growProgress = 1;
      p.ripe = true;
      p.weight = weight;
      p.mutations = mutations.slice();
      p.popAnim = 0.45;
    };

    setupStarter(3, 'carrot', 1.35, []);
    setupStarter(4, 'starfruit', 2.15, []);
    setupStarter(5, 'moonberry', 1.55, []);
    setupStarter(1, 'tulip', 1.25, []);

    state.cash = 120;
    state.displayCash = 120;
    state.selectedSeedId = 'carrot';
    state.weatherId = 'sunny';
    state.nextStormIdx = 0;
    state.weatherDuration = 7.0;
    state.weatherTimer = 7.0;
    state.blightSpawnTimer = 5.4;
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

  // ===== SIMULATION LOOP =====
  function stepSimulation(rawDt) {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    const cfg = getCfg();
    state.time += dt;

    updateMysteryCrate(dt);

    if (state.cashPillPunch > 0) {
      state.cashPillPunch = Math.max(0, state.cashPillPunch - dt);
      if (state.cashPillPunch === 0 && ui?.cashPill) ui.cashPill.classList.remove('bump');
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

    state.camZoom = lerp(state.camZoom, 1.0, Math.min(1, dt * 10));
    if (Math.abs(state.camZoom - 1.0) < 0.001) state.camZoom = 1.0;
    state.camFocusX = lerp(state.camFocusX, 0, Math.min(1, dt * 4));
    state.camFocusZ = lerp(state.camFocusZ, PLOT_Z_OFFSET, Math.min(1, dt * 4));

    if (state.comboPop > 0) state.comboPop = Math.max(0, state.comboPop - dt * 5.2);
    if (state.harvestComboTimer > 0) {
      state.harvestComboTimer = Math.max(0, state.harvestComboTimer - dt);
      if (state.harvestComboTimer === 0) state.harvestCombo = 0;
    }

    state.sprinklerAngle += dt * (1.9 + (state.upgrades.sprinkler - 1) * 1.45);
    if (state.lightningFlash > 0) state.lightningFlash = Math.max(0, state.lightningFlash - dt * 3.4);

    // Smooth weather lighting interpolation
    const wDef = WEATHERS[state.weatherId] || WEATHERS.sunny;
    const blend = Math.min(1, dt * 2.6);
    const cur = gfx.curWeatherBlend;
    const lerpVec = (a, b) => { for (let c = 0; c < 3; c++) a[c] = lerp(a[c], b[c], blend); };
    lerpVec(cur.skyZenith, wDef.skyZenith);
    lerpVec(cur.skyMid, wDef.skyMid);
    lerpVec(cur.skyHorizon, wDef.skyHorizon);
    lerpVec(cur.groundBounce, wDef.groundBounce);
    lerpVec(cur.sunColor, wDef.sunColor);
    lerpVec(cur.fogColor, wDef.fogColor);
    lerpVec(cur.hemiSky, wDef.hemiSky);
    lerpVec(cur.hemiGround, wDef.hemiGround);
    lerpVec(cur.dirColor, wDef.dirColor);
    lerpVec(cur.rimColor, wDef.rimColor);
    cur.fogDensity = lerp(cur.fogDensity, wDef.fogDensity, blend);
    cur.hemiInt = lerp(cur.hemiInt, wDef.hemiInt, blend);
    cur.dirInt = lerp(cur.dirInt, wDef.dirInt, blend);
    cur.rimInt = lerp(cur.rimInt, wDef.rimInt, blend);
    cur.lanternInt = lerp(cur.lanternInt, wDef.lanternInt, blend);
    cur.moonStr = lerp(cur.moonStr, wDef.moonStr, blend);
    cur.rainbowStr = lerp(cur.rainbowStr, wDef.rainbowStr, blend);
    cur.starStr = lerp(cur.starStr, wDef.starStr, blend);
    cur.cloudDark = lerp(cur.cloudDark, wDef.cloudDark, blend);

    // Weather countdown + 3s pre-storm anticipation (3..2..1)
    state.weatherTimer -= dt;
    if (state.weatherId === 'sunny' && state.weatherTimer > 0 && state.weatherTimer <= 3.0) {
      const secLeft = Math.ceil(state.weatherTimer);
      if (secLeft >= 1 && secLeft <= 3 && secLeft !== state.lastAnticipationSec) {
        state.lastAnticipationSec = secLeft;
        SFX.stormAnticipation(secLeft);
        hapticLight();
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

    for (let i = state.pendingStrikes.length - 1; i >= 0; i--) {
      state.pendingStrikes[i].delay -= dt;
      if (state.pendingStrikes[i].delay <= 0) {
        state.pendingStrikes.splice(i, 1);
        triggerStormStrike();
      }
    }

    if (state.weatherId !== 'sunny') {
      state.stormStrikeTimer -= dt;
      if (state.stormStrikeTimer <= 0) {
        triggerStormStrike();
        state.stormStrikeTimer = randRange(2.1, 2.9);
      }
    }

    if (state.postStormSurgeTimer > 0) state.postStormSurgeTimer = Math.max(0, state.postStormSurgeTimer - dt);

    state.shopRestockTimer -= dt;
    if (state.shopRestockTimer <= 0) rollShopStock(false);

    // Update 9 plots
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
          p.popAnim = 0.55;
          p.flashAnim = 0.38;
          p.flashColor = '#fef08a';
          spawnParticles3D(p.wx, 1.0, p.wz, new THREE.Color(seed.glow).getHex(), 10, 3.4, 7.5);
          if (Math.random() < getScytheGoldChance() && !p.mutations.includes('gold')) {
            applyMutationToPlot(p, 'gold');
          }
        }
      }

      if (p.ripe && p.overripeTimer > 0) {
        p.overripeTimer -= dt;
        if (p.overripeTimer <= 0) {
          spoilPlot(i, 'OVERRIPE');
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
          spoilPlot(i, 'SPOILED · $0');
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

    // Blight spawning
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

    // Brass Sprinkler water spray droplets arcing into garden
    const sprayRate = state.upgrades.sprinkler >= 2 ? (8 + state.upgrades.sprinkler * 4) : 4;
    if (Math.random() < dt * sprayRate) {
      const a = state.sprinklerAngle;
      for (const side of [-1, 1]) {
        const ang = a + (side < 0 ? Math.PI : 0);
        state.particles3d.push({
          x: SPRINKLER_WORLD.x + Math.cos(ang) * 0.78,
          y: 1.68,
          z: SPRINKLER_WORLD.z + Math.sin(ang) * 0.78,
          vx: Math.cos(ang) * randRange(2.4, 4.4),
          vy: randRange(1.8, 3.2),
          vz: Math.sin(ang) * randRange(2.4, 4.4) + 1.8,
          gravity: 9.8,
          color: 0x7dd3fc,
          size: randRange(0.08, 0.14),
          life: 0.52,
          maxLife: 0.52,
          spin: 0,
        });
      }
    }

    // Update 3D particles & coins
    for (let i = state.particles3d.length - 1; i >= 0; i--) {
      const pt = state.particles3d[i];
      pt.life -= dt;
      if (pt.life <= 0) { state.particles3d.splice(i, 1); continue; }
      pt.vy -= pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      pt.spin += dt * 7;
      if (pt.y < 0.14) { pt.y = 0.14; pt.vy *= -0.35; pt.vx *= 0.6; pt.vz *= 0.6; }
    }

    for (let i = state.coins3d.length - 1; i >= 0; i--) {
      const c = state.coins3d[i];
      c.life -= dt;
      if (c.life <= 0) { state.coins3d.splice(i, 1); continue; }
      c.vy -= 14.5 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.spin += dt * 11;
      if (c.y < 0.25) { c.y = 0.25; c.vy *= -0.45; c.vx *= 0.72; c.vz *= 0.72; }
    }

    // Update 3D shockwaves (spinning on rotation.y!)
    for (let i = state.shockwaves3d.length - 1; i >= 0; i--) {
      const sw = state.shockwaves3d[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        if (gfx.fx3dGroup) gfx.fx3dGroup.remove(sw.group);
        state.shockwaves3d.splice(i, 1);
        continue;
      }
      const prog = 1 - sw.life / sw.maxLife;
      const sc = lerp(0.3, sw.maxScale, 1 - Math.pow(1 - prog, 3));
      sw.group.scale.set(sc, 1, sc);
      sw.group.rotation.y += dt * 2.4;
      sw.group.userData.mat.opacity = (1 - prog) * 0.9;
    }

    // Update 3D lightning bolts
    for (let i = state.bolts3d.length - 1; i >= 0; i--) {
      const b = state.bolts3d[i];
      b.life -= dt;
      if (b.life <= 0) {
        if (gfx.fx3dGroup) gfx.fx3dGroup.remove(b.group);
        state.bolts3d.splice(i, 1);
        continue;
      }
      const a = b.life / b.maxLife;
      b.outerMat.opacity = a * 0.9;
      b.coreMat.opacity = a;
    }

    // Update 3D fiery meteors
    for (let i = state.meteors3d.length - 1; i >= 0; i--) {
      const m = state.meteors3d[i];
      m.life -= dt;
      if (m.life <= 0) {
        if (gfx.fx3dGroup) gfx.fx3dGroup.remove(m.group);
        state.meteors3d.splice(i, 1);
        continue;
      }
      const prog = 1 - m.life / m.maxLife;
      m.group.position.lerpVectors(m.start, m.end, prog);
      m.fireMat.opacity = (1 - prog * 0.4) * 0.92;
    }

    // Update 3D scythe ribbon trail
    if (state.scytheActiveTime > 0) state.scytheActiveTime = Math.max(0, state.scytheActiveTime - dt);
    for (let i = state.scythePoints.length - 1; i >= 0; i--) {
      state.scythePoints[i].life -= dt;
      if (state.scythePoints[i].life <= 0) state.scythePoints.splice(i, 1);
    }

    // Update 3D rain streaks
    if (state.weatherId === 'thunder' || state.weatherId === 'rainbow') {
      for (let i = 0; i < state.rain3d.length; i++) {
        const r = state.rain3d[i];
        r.y -= r.speed * dt;
        r.x -= r.speed * 0.14 * dt;
        if (r.y < 0.2) {
          r.y = randRange(12, 18);
          r.x = randRange(-9, 12);
          r.z = randRange(-10, 7);
        }
      }
    }

    // Update 2D floating callouts & flying coins into top-left cash pill
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) { state.floatingTexts.splice(i, 1); continue; }
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.28, dt);
    }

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
        state.flyingCoins.splice(i, 1);
        continue;
      }
      const u = fc.t * fc.t * (3 - 2 * fc.t);
      const inv = 1 - u;
      fc.x = inv * inv * fc.x0 + 2 * inv * u * fc.cx + u * u * fc.tx;
      fc.y = inv * inv * fc.y0 + 2 * inv * u * fc.cy + u * u * fc.ty;
      pendingAirCash += fc.amount;
    }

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

    state.shake *= Math.pow(0.0018, dt);
    if (state.shake < 0.01) state.shake = 0;
    if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt * 1.9);

    if (state.dirtySave) {
      state.saveTimer -= dt;
      if (state.saveTimer <= 0) {
        state.dirtySave = false;
        saveCloudState();
      }
    }

    state.hudAccum += dt;
    if (state.hudAccum >= 0.1) {
      state.hudAccum = 0;
      updateHudDOM(activePestCount);
    }
  }

  // ===== SYNC 3D SCENE VISUALS & RENDER =====
  function sync3DScene() {
    if (!gfx.scene || !gfx.camera) return;
    const t = state.time;
    const cur = gfx.curWeatherBlend;

    // 1. Update Sky Dome Shader + Lights + Fog
    if (gfx.skyDomeMat) {
      gfx.skyDomeMat.uniforms.uTime.value = t;
      gfx.skyDomeMat.uniforms.uSkyZenith.value.setRGB(...cur.skyZenith);
      gfx.skyDomeMat.uniforms.uSkyMid.value.setRGB(...cur.skyMid);
      gfx.skyDomeMat.uniforms.uSkyHorizon.value.setRGB(...cur.skyHorizon);
      gfx.skyDomeMat.uniforms.uGroundBounce.value.setRGB(...cur.groundBounce);
      gfx.skyDomeMat.uniforms.uSunColor.value.setRGB(...cur.sunColor);
      gfx.skyDomeMat.uniforms.uMoonStrength.value = cur.moonStr;
      gfx.skyDomeMat.uniforms.uRainbowStrength.value = cur.rainbowStr;
      gfx.skyDomeMat.uniforms.uStarStrength.value = cur.starStr;
      gfx.skyDomeMat.uniforms.uCloudDarkness.value = cur.cloudDark;
      gfx.skyDomeMat.uniforms.uLightningFlash.value = state.lightningFlash;
    }

    if (gfx.scene.fog) {
      gfx.scene.fog.color.setRGB(...cur.fogColor);
      gfx.scene.fog.density = cur.fogDensity;
    }
    if (gfx.hemiLight) {
      gfx.hemiLight.color.setRGB(...cur.hemiSky);
      gfx.hemiLight.groundColor.setRGB(...cur.hemiGround);
      gfx.hemiLight.intensity = cur.hemiInt;
    }
    if (gfx.sunLight) {
      gfx.sunLight.color.setRGB(...cur.dirColor);
      gfx.sunLight.intensity = cur.dirInt + state.lightningFlash * 1.4;
    }
    if (gfx.rimLight) {
      gfx.rimLight.color.setRGB(...cur.rimColor);
      gfx.rimLight.intensity = cur.rimInt;
    }
    const flicker = 0.92 + 0.08 * Math.sin(t * 6.5) + 0.04 * Math.sin(t * 14.3);
    for (let i = 0; i < gfx.lanternLights.length; i++) {
      gfx.lanternLights[i].intensity = cur.lanternInt * flicker;
    }
    for (let i = 0; i < gfx.lanternCores.length; i++) {
      gfx.lanternCores[i].emissiveIntensity = (1.8 + cur.lanternInt * 0.25) * flicker;
    }

    // 2. Weather Skyline 3D Props
    if (gfx.sunOrbObj) {
      const sunVis = clamp(1 - cur.cloudDark * 1.3 - cur.moonStr - cur.starStr * 0.8, 0, 1);
      gfx.sunOrbObj.visible = sunVis > 0.04;
      gfx.sunOrbObj.position.y = lerp(3.6, 6.4, sunVis);
    }
    if (gfx.bloodMoonObj) {
      gfx.bloodMoonObj.visible = cur.moonStr > 0.03;
      gfx.bloodMoonObj.position.y = lerp(2.5, 6.2, cur.moonStr);
      const pulse = 1 + Math.sin(t * 2.2) * 0.035;
      gfx.bloodMoonObj.scale.set(pulse, pulse, pulse);
    }
    if (gfx.rainbowArchObj) {
      gfx.rainbowArchObj.visible = cur.rainbowStr > 0.03;
      const mats = gfx.rainbowArchObj.userData.mats;
      for (let i = 0; i < mats.length; i++) {
        mats[i].opacity = cur.rainbowStr * (0.64 + 0.12 * Math.sin(t * 2.6 + i * 0.5));
      }
    }
    if (gfx.stormCloudsGroup) {
      gfx.stormCloudsGroup.visible = cur.cloudDark > 0.32;
      gfx.stormCloudsGroup.position.x = Math.sin(t * 0.35) * 1.2;
      gfx.stormCloudsGroup.userData.mat.emissiveIntensity = 0.35 + state.lightningFlash * 2.2;
    }
    if (gfx.fountainWaterGroup) {
      gfx.fountainWaterGroup.rotation.y = t * 0.7;
    }

    // 3. Sprinkler & Tesla Scarecrow 3D Upgrades
    if (gfx.sprinklerObj) {
      gfx.sprinklerObj.rotor.rotation.y = state.sprinklerAngle;
      gfx.sprinklerObj.extraArm.visible = state.upgrades.sprinkler >= 2;
      const sScale = 1 + (state.upgrades.sprinkler - 1) * 0.07;
      gfx.sprinklerObj.rotor.scale.set(sScale, sScale, sScale);
    }
    if (gfx.scarecrowObj) {
      const isTesla = state.upgrades.scarecrow >= 2;
      gfx.scarecrowObj.lv1Group.visible = !isTesla;
      gfx.scarecrowObj.teslaGroup.visible = isTesla;
      if (isTesla) {
        const readyGlow = state.scarecrowZapCd <= 0.15 ? 3.0 : 1.7;
        gfx.scarecrowObj.orbMat.emissiveIntensity = readyGlow + Math.sin(t * 7) * 0.4;
        gfx.scarecrowObj.haloRing.rotation.y = t * 2.4;
        const lv = state.upgrades.scarecrow;
        for (let i = 0; i < gfx.scarecrowObj.coils.length; i++) {
          gfx.scarecrowObj.coils[i].visible = i < Math.min(3, lv - 1);
        }
      }
    }

    // 4. Sync 9 Plots (3D Crops, Growth Squash-Bounce, Giant Scale, Mutation Crystals, Pests)
    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      const vis = gfx.plotVisuals[i];
      if (!vis) continue;

      vis.soilMesh.material = p.wiltedTimer > 0 ? gfx.mats.soilWilted : gfx.mats.soil;

      // Rebuild crop 3D geometry only when seedId changes
      if (p.visualSeedId !== p.seedId) {
        p.visualSeedId = p.seedId;
        while (vis.cropAnchor.children.length > 0) vis.cropAnchor.remove(vis.cropAnchor.children[0]);
        if (p.seedId) {
          vis.cropAnchor.add(buildCropMesh(p.seedId));
        }
      }

      // Rebuild mutation crystal orbit only when mutation set changes
      const mutSig = p.mutations.join(',');
      if (p.visualMutSig !== mutSig) {
        p.visualMutSig = mutSig;
        while (vis.mutAnchor.children.length > 0) vis.mutAnchor.remove(vis.mutAnchor.children[0]);
        if (p.mutations.length > 0) {
          vis.mutAnchor.add(buildMutationVisuals(p.mutations));
        }
      }

      // Rebuild pest 3D mesh only when pest presence/type changes
      const pestType = p.pest ? p.pest.type : null;
      if (p.visualPestType !== pestType) {
        p.visualPestType = pestType;
        while (vis.pestAnchor.children.length > 0) vis.pestAnchor.remove(vis.pestAnchor.children[0]);
        if (pestType) {
          vis.pestAnchor.add(buildPestMesh(pestType));
        }
      }

      if (p.seedId) {
        vis.cropAO.visible = true;
        const growEase = 0.24 + 0.76 * (1 - Math.pow(1 - clamp(p.growProgress, 0, 1), 2.1));
        const giantFactor = p.weight >= 1.5 ? lerp(1.12, 1.62, clamp((p.weight - 1.5) / 1.4, 0, 1)) : lerp(0.88, 1.08, clamp((p.weight - 0.8) / 0.7, 0, 1));
        const baseScale = growEase * giantFactor;
        const bounce = p.popAnim > 0 ? Math.sin(p.popAnim * Math.PI * 3.5) * 0.22 * p.popAnim : 0;
        const sx = baseScale * (1 - bounce * 0.45);
        const sy = baseScale * (1 + bounce);
        const sz = sx;

        vis.cropAnchor.scale.set(sx, sy, sz);
        // Gentle botanical breeze sway
        const windAmp = state.weatherId === 'sunny' ? 0.045 : 0.095;
        vis.cropAnchor.rotation.z = Math.sin(t * 2.5 + i * 1.1) * windAmp;
        vis.cropAnchor.rotation.x = Math.cos(t * 2.1 + i * 0.7) * windAmp * 0.7;

        const aoSc = clamp(1.35 * baseScale, 0.7, 2.25);
        vis.cropAO.scale.set(aoSc, aoSc, 1);

        // Spin hero inner parts (Crystal Lotus, Void Orchard, Galaxy Saturn Ring) on rotation.y!
        const cropRoot = vis.cropAnchor.children[0];
        if (cropRoot?.userData?.spinPart) {
          cropRoot.userData.spinPart.rotation.y = t * (p.seedId === 'galaxy' ? 1.4 : 0.95) + i;
        }
        if (cropRoot?.userData?.starWobble) {
          cropRoot.userData.starWobble.rotation.y = Math.sin(t * 1.8 + i) * 0.35;
        }

        // Mutation aura crystals orbit strictly on rotation.y
        vis.mutAnchor.visible = p.mutations.length > 0;
        if (vis.mutAnchor.visible) {
          vis.mutAnchor.rotation.y = t * 1.65 + i;
          const ms = clamp(baseScale * 0.92, 0.65, 1.48);
          vis.mutAnchor.scale.set(ms, ms, ms);
        }

        // Ground XZ aura ring (spins strictly on rotation.y!)
        const showAura = p.ripe || p.mutations.length > 0;
        vis.auraRing.visible = showAura;
        if (showAura) {
          const topMut = p.mutations.length > 0 ? MUTATIONS[p.mutations[p.mutations.length - 1]] : null;
          let ringHex = topMut ? topMut.hex : (p.weight >= 1.8 ? 0xfde047 : 0x6ee7b7);
          if (p.mutations.includes('rainbow')) {
            TMP_COLOR.setHSL((t * 0.45 + i * 0.1) % 1, 0.85, 0.65);
            ringHex = TMP_COLOR.getHex();
          }
          vis.auraRing.userData.mat.color.setHex(ringHex);
          vis.auraRing.userData.mat.opacity = 0.52 + 0.25 * Math.sin(t * 4.5 + i);
          vis.auraRing.rotation.y = t * 1.3 + i;
        }
      } else {
        vis.cropAO.visible = false;
        vis.auraRing.visible = false;
        vis.mutAnchor.visible = false;
      }

      // 3D Pest orbiting + wing flap + danger ring
      if (p.pest) {
        vis.pestAnchor.visible = true;
        vis.dangerRing.visible = true;
        const ang = t * 5.2 + p.pest.seedPhase;
        const orbitR = 0.56;
        vis.pestAnchor.position.set(Math.cos(ang) * orbitR, 1.75 + Math.sin(t * 7.5 + i) * 0.16, Math.sin(ang) * orbitR);
        vis.pestAnchor.rotation.y = -ang;
        const bug = vis.pestAnchor.children[0];
        if (bug?.userData?.leftWing) {
          const flap = Math.sin(t * 38 + i) * 0.62;
          bug.userData.leftWing.rotation.z = flap;
          bug.userData.rightWing.rotation.z = -flap;
        }
        vis.dangerRing.rotation.y = -t * 3.2;
        const warnPulse = 0.95 + 0.12 * Math.sin(t * 11);
        vis.dangerRing.scale.set(warnPulse, 1, warnPulse);
      } else {
        vis.pestAnchor.visible = false;
        vis.dangerRing.visible = false;
      }
    }

    // 5. 3D Golden Scythe & Volumetric Ribbon Slash
    if (gfx.scytheObj) {
      if (state.scytheActiveTime > 0 && state.scythePoints.length > 0) {
        const head = state.scythePoints[state.scythePoints.length - 1];
        gfx.scytheObj.visible = true;
        gfx.scytheObj.position.set(head.x, CROP_SWIPE_Y + 0.35, head.z);
        gfx.scytheObj.rotation.y = t * 14;
      } else {
        gfx.scytheObj.visible = false;
      }
    }
    const pts = state.scythePoints;
    for (let i = 0; i < gfx.scytheRibbonSegs.length; i++) {
      const seg = gfx.scytheRibbonSegs[i];
      if (i < pts.length - 1) {
        const a = pts[i];
        const b = pts[i + 1];
        TMP_VEC3.set(a.x, CROP_SWIPE_Y + 0.2, a.z);
        TMP_VEC3_B.set(b.x, CROP_SWIPE_Y + 0.2, b.z);
        const frac = (i + 1) / pts.length;
        const thick = 0.08 + frac * 0.24 * (1 + (state.upgrades.scythe - 1) * 0.14);
        orientSegmentBetween(seg.mesh, TMP_VEC3, TMP_VEC3_B, thick);
        seg.mat.opacity = clamp((a.life / 0.24) * 0.88, 0, 0.9);
      } else {
        seg.mesh.visible = false;
      }
    }

    // 6. Update InstancedMesh Pools (Coins, Sparks, Rain, Fireflies)
    if (gfx.instCoins) {
      const n = Math.min(state.coins3d.length, MAX_COINS3D);
      gfx.instCoins.count = n;
      for (let i = 0; i < n; i++) {
        const c = state.coins3d[i];
        const sc = clamp(c.life / 0.25, 0, 1);
        TMP_VEC3.set(c.x, c.y, c.z);
        TMP_EULER.set(Math.PI * 0.5, c.spin, 0);
        TMP_QUAT.setFromEuler(TMP_EULER);
        TMP_SCALE.set(sc, sc, sc);
        TMP_MAT4.compose(TMP_VEC3, TMP_QUAT, TMP_SCALE);
        gfx.instCoins.setMatrixAt(i, TMP_MAT4);
      }
      gfx.instCoins.instanceMatrix.needsUpdate = true;
    }

    if (gfx.instSparks) {
      const n = Math.min(state.particles3d.length, MAX_SPARKS3D);
      gfx.instSparks.count = n;
      for (let i = 0; i < n; i++) {
        const pt = state.particles3d[i];
        const sc = pt.size * clamp(pt.life / (pt.maxLife * 0.5), 0.1, 1);
        TMP_VEC3.set(pt.x, pt.y, pt.z);
        TMP_EULER.set(pt.spin, pt.spin * 0.7, 0);
        TMP_QUAT.setFromEuler(TMP_EULER);
        TMP_SCALE.set(sc, sc, sc);
        TMP_MAT4.compose(TMP_VEC3, TMP_QUAT, TMP_SCALE);
        gfx.instSparks.setMatrixAt(i, TMP_MAT4);
        TMP_COLOR.setHex(pt.color);
        gfx.instSparks.setColorAt(i, TMP_COLOR);
      }
      gfx.instSparks.instanceMatrix.needsUpdate = true;
      if (gfx.instSparks.instanceColor) gfx.instSparks.instanceColor.needsUpdate = true;
    }

    if (gfx.instRain) {
      const showRain = state.weatherId === 'thunder' || state.weatherId === 'rainbow';
      const n = showRain ? MAX_RAIN3D : 0;
      gfx.instRain.count = n;
      const rainbowHexes = [0xf472b6, 0xfbbf24, 0x34d399, 0x38bdf8, 0xa78bfa, 0xfb7185];
      if (n > 0) {
        TMP_EULER.set(0, 0, -0.14);
        TMP_QUAT.setFromEuler(TMP_EULER);
        for (let i = 0; i < n; i++) {
          const r = state.rain3d[i];
          TMP_VEC3.set(r.x, r.y, r.z);
          TMP_SCALE.set(0.04, 1.05, 0.04);
          TMP_MAT4.compose(TMP_VEC3, TMP_QUAT, TMP_SCALE);
          gfx.instRain.setMatrixAt(i, TMP_MAT4);
          TMP_COLOR.setHex(state.weatherId === 'rainbow' ? rainbowHexes[r.hueIdx] : 0xbae6fd);
          gfx.instRain.setColorAt(i, TMP_COLOR);
        }
        gfx.instRain.instanceMatrix.needsUpdate = true;
        if (gfx.instRain.instanceColor) gfx.instRain.instanceColor.needsUpdate = true;
      }
    }

    if (gfx.instFireflies) {
      gfx.instFireflies.count = MAX_FIREFLIES;
      TMP_QUAT.set(0, 0, 0, 1);
      for (let i = 0; i < MAX_FIREFLIES; i++) {
        const f = state.fireflies3d[i];
        const fx = f.x + Math.sin(t * f.speed + f.phase) * 0.9;
        const fy = f.y + Math.cos(t * f.speed * 0.8 + f.phase) * 0.45;
        const fz = f.z + Math.sin(t * f.speed * 0.6 + f.phase * 1.4) * 0.7;
        const pulse = 0.09 + 0.07 * Math.sin(t * 3.8 + f.phase);
        TMP_VEC3.set(fx, fy, fz);
        TMP_SCALE.set(pulse, pulse, pulse);
        TMP_MAT4.compose(TMP_VEC3, TMP_QUAT, TMP_SCALE);
        gfx.instFireflies.setMatrixAt(i, TMP_MAT4);
      }
      gfx.instFireflies.instanceMatrix.needsUpdate = true;
    }

    // 7. Camera Framing + Subtle Breathing + Zoom Punch + Shake
    const aspect = viewW / Math.max(1, viewH);
    const isPortrait = aspect < 0.85;
    const baseY = isPortrait ? 11.0 : 10.6;
    const baseZ = isPortrait ? 17.6 : 15.8;
    const lookY = isPortrait ? 1.75 : 1.0;
    const lookZ = isPortrait ? -1.6 : -0.6;

    const zoomInv = 1 / state.camZoom;
    const shX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const shY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 0.7 : 0;
    const swayX = Math.sin(t * 0.35) * 0.14;

    gfx.camera.position.set(
      lerp(state.camFocusX, 0, zoomInv) + swayX + shX,
      baseY * zoomInv + shY,
      lerp(state.camFocusZ, baseZ, zoomInv)
    );
    gfx.camera.lookAt(state.camFocusX * (1 - zoomInv) * 0.6, lookY, lookZ);
  }

  function renderFrame() {
    if (!gfx.renderer || !gfx.scene || !gfx.camera) return;
    sync3DScene();

    const post = gfx.post;
    if (post && post.enabled) {
      gfx.renderer.setRenderTarget(post.sceneRT);
      gfx.renderer.render(gfx.scene, gfx.camera);

      gfx.renderer.setRenderTarget(post.bloomA);
      gfx.renderer.render(post.sceneBright, post.postCam);

      gfx.renderer.setRenderTarget(post.bloomB);
      gfx.renderer.render(post.sceneBlurV, post.postCam);

      gfx.renderer.setRenderTarget(null);
      gfx.renderer.render(post.sceneComp, post.postCam);
    } else {
      gfx.renderer.setRenderTarget(null);
      gfx.renderer.render(gfx.scene, gfx.camera);
    }

    render2DOverlay();
  }

  // ===== CRISP 2D WORLD-PROJECTED HUD OVERLAY (BADGES, COINS, CALLOUTS, ANTICIPATION) =====
  function drawPill(g, cx, cy, text, bg, textColor, borderColor, fontSize = 11) {
    g.font = `900 ${fontSize}px ui-rounded, -apple-system, BlinkMacSystemFont, sans-serif`;
    const tw = g.measureText(text).width;
    const padX = 7;
    const w = tw + padX * 2;
    const h = fontSize + 7;
    const x = cx - w * 0.5;
    const y = cy - h * 0.5;
    g.beginPath();
    g.roundRect(x, y, w, h, h * 0.5);
    g.fillStyle = bg;
    g.fill();
    if (borderColor) {
      g.strokeStyle = borderColor;
      g.lineWidth = 1.4;
      g.stroke();
    }
    g.fillStyle = textColor;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, cx, cy + 0.5);
  }

  function render2DOverlay() {
    if (!fxCtx) return;
    fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
    fxCtx.clearRect(0, 0, viewW, viewH);

    // Subtle weather/impact flash
    if (state.screenFlash > 0.01) {
      fxCtx.save();
      fxCtx.globalAlpha = state.screenFlash * 0.38;
      fxCtx.fillStyle = state.screenFlashColor;
      fxCtx.fillRect(0, 0, viewW, viewH);
      fxCtx.restore();
    }

    // World-projected plot status chips (growth bar, ripe value/mutation chip, pest danger bar)
    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      if (!p.seedId) continue;

      const basePos = worldToScreen(p.wx, 0.52, p.wz + 0.85);
      const topPos = worldToScreen(p.wx, 2.05, p.wz);
      if (!basePos.visible) continue;

      if (p.pest) {
        const barW = 64;
        const barH = 7;
        const bx = topPos.x - barW * 0.5;
        const by = topPos.y - 16;
        fxCtx.fillStyle = 'rgba(253, 249, 240, 0.92)';
        fxCtx.beginPath();
        fxCtx.roundRect(bx - 2, by - 2, barW + 4, barH + 4, 6);
        fxCtx.fill();
        fxCtx.fillStyle = '#e5d8c8';
        fxCtx.fillRect(bx, by, barW, barH);
        fxCtx.fillStyle = p.pest.type === 'frost' ? '#0284c7' : '#dc2626';
        fxCtx.fillRect(bx, by, barW * clamp(1 - p.pest.spoilProgress, 0, 1), barH);
        drawPill(fxCtx, topPos.x, by - 11, 'SWIPE PEST', '#b83344', '#fdf9f0', '#ffffff', 10);
      } else if (!p.ripe) {
        const bw = 54;
        const bh = 6;
        const bx = basePos.x - bw * 0.5;
        const by = basePos.y - 4;
        fxCtx.fillStyle = 'rgba(253, 249, 240, 0.88)';
        fxCtx.beginPath();
        fxCtx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 5);
        fxCtx.fill();
        fxCtx.fillStyle = '#2c7a52';
        fxCtx.beginPath();
        fxCtx.roundRect(bx, by, bw * clamp(p.growProgress, 0.05, 1), bh, 3);
        fxCtx.fill();
      } else {
        const val = getPlotValue(p);
        const topMut = p.mutations.length > 0 ? MUTATIONS[p.mutations[p.mutations.length - 1]] : null;
        const tagBg = topMut ? topMut.bg : 'rgba(253, 249, 240, 0.92)';
        const tagFg = topMut ? '#ffffff' : '#1f3a2e';
        const tagBorder = topMut ? '#ffffff' : 'rgba(198, 118, 44, 0.55)';
        drawPill(fxCtx, basePos.x, basePos.y + 2, formatMoney(val), tagBg, tagFg, tagBorder, 11);

        if (topMut) {
          const multTotal = getMutationMultiplier(p.mutations);
          drawPill(fxCtx, topPos.x, topPos.y - 6, `${topMut.label} x${multTotal}`, topMut.bg, '#ffffff', '#fff7d6', 10);
        } else if (p.weight >= 1.8) {
          drawPill(fxCtx, topPos.x, topPos.y - 6, `${p.weight.toFixed(1)}x GIANT`, '#c6762c', '#ffffff', '#fef08a', 10);
        }
      }
    }

    // Active Harvest Combo Badge
    if (state.harvestCombo >= 2 && state.harvestComboTimer > 0) {
      const sc = 1 + state.comboPop * 0.28;
      fxCtx.save();
      fxCtx.translate(viewW * 0.5, Math.max(158, viewH * 0.17));
      fxCtx.scale(sc, sc);
      drawPill(fxCtx, 0, 0, `${state.harvestCombo}x COMBO · ${getComboMultiplier(state.harvestCombo).toFixed(2)}x VALUE`, '#1f3a2e', '#f6dc96', '#d99726', 13);
      fxCtx.restore();
    }

    // 3-Second Pre-Storm Anticipation Countdown (3..2..1)
    if (state.weatherId === 'sunny' && state.weatherTimer > 0 && state.weatherTimer <= 3.0) {
      const sec = Math.ceil(state.weatherTimer);
      const nextStorm = WEATHERS[STORM_ORDER[state.nextStormIdx % STORM_ORDER.length]];
      const frac = state.weatherTimer - Math.floor(state.weatherTimer);
      const pop = 1 + frac * 0.22;
      fxCtx.save();
      fxCtx.translate(viewW * 0.5, viewH * 0.28);
      fxCtx.scale(pop, pop);
      drawPill(fxCtx, 0, 0, `${nextStorm.name} IN ${sec}`, 'rgba(253, 249, 240, 0.95)', '#1f3a2e', nextStorm.accent, 14);
      fxCtx.restore();
    }

    // Crisp Flying Gold Coins arcing smoothly to top-left $CASH counter
    for (let i = 0; i < state.flyingCoins.length; i++) {
      const fc = state.flyingCoins[i];
      if (fc.delay > 0) continue;
      const squeeze = 0.36 + Math.abs(Math.cos(state.time * 14 + fc.phase)) * 0.64;
      fxCtx.save();
      fxCtx.translate(fc.x, fc.y);
      fxCtx.scale(squeeze, 1);
      fxCtx.fillStyle = '#9a6412';
      fxCtx.beginPath();
      fxCtx.arc(0, 1.8, fc.size, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.fillStyle = '#f3c95b';
      fxCtx.strokeStyle = '#fff9d6';
      fxCtx.lineWidth = 1.8;
      fxCtx.beginPath();
      fxCtx.arc(0, 0, fc.size, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.stroke();
      fxCtx.restore();
    }

    // Crisp Floating Callouts
    for (let i = 0; i < state.floatingTexts.length; i++) {
      const ft = state.floatingTexts[i];
      const alpha = clamp(ft.life / (ft.maxLife * 0.45), 0, 1);
      const pop = 1 + Math.max(0, 1 - (ft.maxLife - ft.life) * 7) * 0.22;
      fxCtx.save();
      fxCtx.globalAlpha = alpha;
      fxCtx.translate(ft.x, ft.y);
      fxCtx.scale(ft.scale * pop, ft.scale * pop);
      fxCtx.font = '900 18px ui-rounded, -apple-system, BlinkMacSystemFont, sans-serif';
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.lineWidth = 4.5;
      fxCtx.lineJoin = 'round';
      fxCtx.strokeStyle = 'rgba(26, 44, 34, 0.92)';
      fxCtx.strokeText(ft.text, 0, 0);
      fxCtx.fillStyle = ft.color;
      fxCtx.fillText(ft.text, 0, 0);
      fxCtx.restore();
    }
  }

  // ===== INPUT & 3D RAYCAST INTERACTION =====
  function findClosestPlot(wx, wz, radius) {
    let best = -1;
    let bestD2 = radius * radius;
    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      const dx = wx - p.wx;
      const dz = wz - p.wz;
      const d2 = dx * dx + dz * dz;
      if (d2 <= bestD2) {
        bestD2 = d2;
        best = i;
      }
    }
    return best;
  }

  function addScythePoint(wx, wz) {
    state.scytheActiveTime = 0.22;
    const pts = state.scythePoints;
    if (pts.length > 0) {
      const last = pts[pts.length - 1];
      if (Math.hypot(wx - last.x, wz - last.z) < 0.22) return;
    }
    pts.push({ x: wx, z: wz, life: 0.24 });
    if (pts.length > 15) pts.shift();
  }

  function interactAtWorld(wx, wz, isMove) {
    const r = getScytheWorldRadius();
    let hitAny = false;
    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      const dist = Math.hypot(wx - p.wx, wz - p.wz);
      if (dist > r) continue;

      if (p.pest) {
        swatPlot(i, false);
        hitAny = true;
        continue;
      }
      if (state.strokeMode === 'plant') {
        if (!p.seedId && p.wiltedTimer <= 0) {
          if (plantPlot(i)) hitAny = true;
        }
      } else {
        if (p.seedId && p.ripe && !state.strokeHarvested.has(i)) {
          const v = harvestPlot(i);
          if (v > 0) {
            state.strokeHarvested.add(i);
            hitAny = true;
          }
        } else if (!isMove && !p.seedId && p.wiltedTimer <= 0) {
          if (plantPlot(i)) hitAny = true;
        }
      }
    }
    return hitAny;
  }

  function bindInputEvents() {
    ui.canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      SFX.unlock();
      if (state.crate.active) return;

      const hit = clientToWorldPlane(e.clientX, e.clientY, CROP_SWIPE_Y);
      if (!hit) return;

      state.pointerDown = true;
      state.pointerId = e.pointerId;
      state.pointerWorldX = hit.x;
      state.pointerWorldZ = hit.z;
      state.strokeHarvested.clear();

      const idx = findClosestPlot(hit.x, hit.z, 1.55);
      if (idx >= 0) {
        const p = state.plots[idx];
        if (p.pest) {
          state.strokeMode = 'harvest';
          swatPlot(idx, false);
        } else if (p.seedId && p.ripe) {
          state.strokeMode = 'harvest';
          if (harvestPlot(idx) > 0) state.strokeHarvested.add(idx);
        } else if (!p.seedId && p.wiltedTimer <= 0) {
          state.strokeMode = 'plant';
          plantPlot(idx);
        } else {
          state.strokeMode = 'harvest';
        }
      } else {
        state.strokeMode = 'harvest';
      }

      addScythePoint(hit.x, hit.z);
      try { ui.canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    ui.canvas.addEventListener('pointermove', e => {
      if (!state.pointerDown || e.pointerId !== state.pointerId) return;
      const hit = clientToWorldPlane(e.clientX, e.clientY, CROP_SWIPE_Y);
      if (!hit) return;

      // Interpolate along fast swipes so no plot is ever skipped
      const dx = hit.x - state.pointerWorldX;
      const dz = hit.z - state.pointerWorldZ;
      const dist = Math.hypot(dx, dz);
      const steps = Math.max(1, Math.min(8, Math.ceil(dist / 0.55)));
      for (let s = 1; s <= steps; s++) {
        const sx = lerp(state.pointerWorldX, hit.x, s / steps);
        const sz = lerp(state.pointerWorldZ, hit.z, s / steps);
        interactAtWorld(sx, sz, true);
      }
      addScythePoint(hit.x, hit.z);
      state.pointerWorldX = hit.x;
      state.pointerWorldZ = hit.z;
    });

    const endPointer = e => {
      if (state.pointerId !== null && e.pointerId === state.pointerId) {
        state.pointerDown = false;
        state.pointerId = null;
        state.strokeHarvested.clear();
      }
    };
    ui.canvas.addEventListener('pointerup', endPointer);
    ui.canvas.addEventListener('pointercancel', endPointer);

    // Top Buttons
    ui.lbBtn.addEventListener('click', e => {
      e.stopPropagation();
      SFX.unlock();
      SFX.click();
      openLeaderboardModal();
    });
    ui.shareHudBtn.addEventListener('click', e => {
      e.stopPropagation();
      SFX.unlock();
      SFX.click();
      openShareFlow(null);
    });
    ui.muteBtn.addEventListener('click', e => {
      e.stopPropagation();
      SFX.unlock();
      state.soundOn = !state.soundOn;
      updateMuteBtn();
      syncBgmPlayback();
      if (state.soundOn) SFX.click();
      markSaveDirty(false);
    });

    // Storm Charge Button
    ui.stormChargeBtn.addEventListener('click', e => {
      e.stopPropagation();
      SFX.unlock();
      if (!triggerMegaStorm()) {
        SFX.click();
        hapticLight();
      }
    });

    // Bottom Botanical Tray Tabs & Collapse
    ui.tabSeedsBtn.addEventListener('click', e => {
      e.stopPropagation();
      SFX.unlock();
      SFX.click();
      setActiveTrayTab('seeds');
    });
    ui.tabUpgradesBtn.addEventListener('click', e => {
      e.stopPropagation();
      SFX.unlock();
      SFX.click();
      setActiveTrayTab('upgrades');
    });
    ui.trayToggleBtn.addEventListener('click', e => {
      e.stopPropagation();
      SFX.unlock();
      SFX.click();
      state.trayCollapsed = !state.trayCollapsed;
      ui.trayCard.classList.toggle('collapsed', state.trayCollapsed);
    });

    // Modals
    ui.welcomeClaimBtn.addEventListener('click', () => {
      SFX.unlock();
      SFX.jackpot();
      hapticMedium();
      ui.welcomeOverlay.classList.add('hidden');
    });
    const closeLb = () => { SFX.click(); ui.lbOverlay.classList.add('hidden'); };
    ui.closeLbBtn.addEventListener('click', closeLb);
    ui.closeLbDoneBtn.addEventListener('click', closeLb);

    const closeShare = () => { SFX.click(); ui.shareOverlay.classList.add('hidden'); };
    ui.closeShareBtn.addEventListener('click', closeShare);
    ui.closeShareDoneBtn.addEventListener('click', closeShare);

    document.addEventListener('visibilitychange', () => syncBgmPlayback());
    window.addEventListener('resize', resizeViewport);
    window.addEventListener('orientationchange', resizeViewport);
  }

  function setActiveTrayTab(tab) {
    state.activeTab = tab;
    if (state.trayCollapsed) {
      state.trayCollapsed = false;
      ui.trayCard.classList.remove('collapsed');
    }
    const isSeeds = tab === 'seeds';
    ui.tabSeedsBtn.classList.toggle('active', isSeeds);
    ui.tabSeedsBtn.setAttribute('aria-selected', isSeeds ? 'true' : 'false');
    ui.tabUpgradesBtn.classList.toggle('active', !isSeeds);
    ui.tabUpgradesBtn.setAttribute('aria-selected', !isSeeds ? 'true' : 'false');
    ui.seedGrid.classList.toggle('hidden', !isSeeds);
    ui.upgradeRow.classList.toggle('hidden', isSeeds);
    if (isSeeds) renderSeedShopDOM();
    else renderUpgradesDOM();
  }

  // ===== HUD DOM RENDERING =====
  function updateMuteBtn() {
    if (!ui?.muteBtn) return;
    ui.muteBtn.classList.toggle('muted', !state.soundOn);
    ui.muteIconOn.classList.toggle('hidden', !state.soundOn);
    ui.muteIconOff.classList.toggle('hidden', state.soundOn);
  }

  function renderSeedShopDOM() {
    if (!ui?.seedGrid) return;
    ui.seedGrid.innerHTML = '';
    for (let i = 0; i < SEEDS.length; i++) {
      const s = SEEDS[i];
      const freeCount = state.freeSeeds[s.id] || 0;
      const stock = s.stockMode === 'infinite' ? 999 : (state.seedStock[s.id] || 0);
      const inStock = freeCount > 0 || stock > 0;
      const cost = getSeedEffectiveCost(s.id);
      const canAfford = inStock && state.cash >= cost;
      const selected = state.selectedSeedId === s.id;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seed-card';
      if (s.tier === 'rare') btn.classList.add('tier-rare');
      if (s.tier === 'mythic') btn.classList.add('tier-mythic');
      if (selected) btn.classList.add('selected');
      if (state.spotlightSeedId === s.id) btn.classList.add('spotlight');
      if (!inStock) btn.classList.add('out-of-stock');
      else if (!canAfford) btn.classList.add('unaffordable');

      let badgeHtml = '';
      if (freeCount > 0) {
        badgeHtml = `<span class="seed-badge free-credit">FREE x${freeCount}</span>`;
      } else if (s.stockMode !== 'infinite') {
        badgeHtml = stock > 0
          ? `<span class="seed-badge">${stock} LEFT</span>`
          : `<span class="seed-badge sold">OUT</span>`;
      }

      const costText = freeCount > 0 ? 'FREE' : (cost === 0 ? 'FREE' : formatMoney(cost));
      btn.innerHTML =
        badgeHtml +
        `<div class="seed-top">${SEED_SVGS[s.id] || ''}<span class="seed-name">${s.name}</span></div>` +
        `<span class="seed-cost${cost === 0 ? ' free' : ''}">${costText}</span>`;

      btn.addEventListener('click', e => {
        e.stopPropagation();
        SFX.unlock();
        selectSeed(s.id);
      });
      ui.seedGrid.appendChild(btn);
    }
  }

  function renderUpgradesDOM() {
    if (!ui?.upgradeRow) return;
    ui.upgradeRow.innerHTML = '';
    for (let i = 0; i < UPGRADES.length; i++) {
      const u = UPGRADES[i];
      const lv = state.upgrades[u.key] || 1;
      const maxed = lv >= u.maxLv;
      const cost = maxed ? 0 : u.costs[lv - 1];
      const canAfford = !maxed && state.cash >= cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `upg-card${maxed ? ' maxed' : (canAfford ? ' affordable' : ' locked')}`;

      let pips = '';
      for (let p = 1; p <= u.maxLv; p++) {
        pips += `<span class="upg-pip${p <= lv ? ' on' : ''}"></span>`;
      }

      btn.innerHTML =
        `<div class="upg-head">` +
          `<span class="upg-ico">${UPGRADE_SVGS[u.key] || ''}</span>` +
          `<div class="upg-title-wrap"><div class="upg-name">${u.name}</div><div class="upg-pips">${pips}</div></div>` +
        `</div>` +
        `<div class="upg-desc">${u.desc(lv)}</div>` +
        `<div class="upg-price">${maxed ? 'MAXED' : formatMoney(cost)}</div>`;

      btn.addEventListener('click', e => {
        e.stopPropagation();
        SFX.unlock();
        if (!buyUpgrade(u.key)) {
          SFX.click();
          hapticLight();
        }
      });
      ui.upgradeRow.appendChild(btn);
    }
  }

  function setCachedText(k, el, val) {
    if (hudCache[k] !== val) { hudCache[k] = val; el.textContent = val; }
  }
  function setCachedStyle(k, el, prop, val) {
    if (hudCache[k] !== val) { hudCache[k] = val; el.style[prop] = val; }
  }
  function setCachedClass(k, el, cls, flag) {
    const b = Boolean(flag);
    if (hudCache[k] !== b) { hudCache[k] = b; el.classList.toggle(cls, b); }
  }

  function updateHudDOM(activePestCount) {
    if (!ui) return;

    const cashStr = formatMoney(state.displayCash);
    if (cashStr !== state.lastCashStr) {
      state.lastCashStr = cashStr;
      ui.cashVal.textContent = cashStr;
    }

    const authCash = Math.floor(state.cash);
    if (authCash !== state.lastAuthCash) {
      state.lastAuthCash = authCash;
      state.shopDirty = true;
      state.upgDirty = true;
    }

    const bestStr = formatMoney(state.bestCropValue);
    if (bestStr !== state.lastBestStr) {
      state.lastBestStr = bestStr;
      ui.bestVal.textContent = bestStr;
    }

    const w = WEATHERS[state.weatherId] || WEATHERS.sunny;
    if (state.lastWeatherKey !== w.id) {
      state.lastWeatherKey = w.id;
      ui.weatherBar.className = `weather-pill ${w.cssClass}`.trim();
      ui.weatherIco.innerHTML = WEATHER_SVGS[w.id] || '';
      ui.weatherName.textContent = w.name;
      ui.weatherBonus.textContent = w.bonusText;
    }

    const secs = Math.max(1, Math.ceil(state.weatherTimer));
    if (state.weatherId === 'sunny') {
      const nextW = WEATHERS[STORM_ORDER[state.nextStormIdx % STORM_ORDER.length]];
      setCachedText('wNext', ui.weatherNext, `${nextW.shortName} IN ${secs}s`);
      setCachedClass('wUrg', ui.weatherNext, 'urgent', secs <= 3);
    } else {
      setCachedText('wNext', ui.weatherNext, `${secs}s LEFT`);
      setCachedClass('wUrg', ui.weatherNext, 'urgent', false);
    }
    const wPct = clamp((state.weatherTimer / Math.max(1, state.weatherDuration)) * 100, 0, 100);
    setCachedStyle('wFill', ui.weatherFill, 'width', `${wPct.toFixed(1)}%`);

    const q = getActiveQuest();
    const curProg = Math.min(state.questProgress, q.target);
    setCachedClass('qFlash', ui.questBar, 'flash', state.questFlashTimer > 0);
    setCachedText('qText', ui.questText, q.text);
    const progStr = q.type === 'single_value'
      ? `${formatMoney(curProg)}/${formatMoney(q.target)}`
      : (q.type === 'combo' ? `${curProg}x/${q.target}x` : `${curProg}/${q.target}`);
    setCachedText('qProg', ui.questProg, progStr);
    setCachedText('qRew', ui.questReward, q.rewardLabel);
    setCachedStyle('qFill', ui.questFill, 'width', `${clamp((curProg / Math.max(1, q.target)) * 100, 0, 100).toFixed(1)}%`);

    const charge = Math.floor(clamp(state.stormCharge, 0, 100));
    const ready = charge >= 100;
    setCachedClass('scRdy', ui.stormChargeBtn, 'ready', ready);
    setCachedStyle('scW', ui.stormChargeFill, 'width', `${charge}%`);
    setCachedText('scTxt', ui.stormChargeText, ready
      ? 'TRIGGER MEGA STORM · RAINBOW OR METEORS'
      : `STORM CHARGE ${charge}%`);

    const restockSecs = Math.max(1, Math.ceil(state.shopRestockTimer));
    setCachedText('rst', ui.restockPill, `RESTOCK ${restockSecs}s`);
    setCachedClass('rstS', ui.restockPill, 'soon', restockSecs <= 8);

    let blightTxt = 'SAFE';
    let blightCls = 'blight-badge';
    if (activePestCount > 0) {
      blightTxt = `${activePestCount} PEST${activePestCount > 1 ? 'S' : ''}`;
      blightCls = 'blight-badge danger';
    } else if (state.upgrades.scarecrow >= 2) {
      blightTxt = state.scarecrowZapCd <= 0.15 ? 'TESLA READY' : `ZAP ${Math.ceil(state.scarecrowZapCd)}s`;
    }
    setCachedText('blTxt', ui.blightStatus, blightTxt);
    if (hudCache.blCls !== blightCls) { hudCache.blCls = blightCls; ui.blightStatus.className = blightCls; }

    setCachedClass('upgDot', ui.upgDot, 'hidden', !hasAffordableUpgrade());

    if (state.shopDirty) {
      state.shopDirty = false;
      if (state.activeTab === 'seeds') renderSeedShopDOM();
    }
    if (state.upgDirty) {
      state.upgDirty = false;
      if (state.activeTab === 'upgrades') renderUpgradesDOM();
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
    if (!ui?.welcomeOverlay) return;
    const mins = Math.max(1, Math.round(summary.elapsedSec / 60));
    ui.welcomeSub.textContent = `${mins >= 60 ? `${(mins / 60).toFixed(1)}h` : `${mins}m`} away`;

    const rows = [];
    rows.push(`<div class="welcome-row"><span>Crops Ripened Offline</span><strong>+${summary.ripenedCount} RIPE</strong></div>`);
    if (summary.offlineMutation) {
      const om = summary.offlineMutation;
      rows.push(`<div class="welcome-row"><span>Offline Storm Bonus</span><strong>${om.seedName} · ${om.mut.label} x${om.mut.mult} (${formatMoney(om.value)})</strong></div>`);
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
          const p = state.plots[i];
          p.seedId = null;
          p.growProgress = 0;
          p.ripe = false;
          p.weight = 1.0;
          p.mutations = [];
          p.cyclesSurvived = 0;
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
        }
        if (hasAny && typeof d.savedAt === 'number') {
          const elapsedSec = (Date.now() - d.savedAt) / 1000;
          if (elapsedSec >= 30) {
            const summary = applyOfflineProgress(elapsedSec);
            if (summary.ripenedCount > 0 || summary.offlineMutation) showWelcomeBackModal(summary);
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
    ui.lbList.innerHTML = '<div class="lb-empty">LOADING TOP BOTANISTS...</div>';
    ui.lbOverlay.classList.remove('hidden');

    try {
      const res = await lib.getTopNEntriesFromLeaderboard?.(5);
      const entries = Array.isArray(res) ? res : (Array.isArray(res?.entries) ? res.entries : []);
      state.globalLeaderboard = entries.slice(0, 5);
    } catch (_) {}

    if (!state.globalLeaderboard || state.globalLeaderboard.length === 0) {
      ui.lbList.innerHTML = '<div class="lb-empty">HARVEST A MUTANT CROP TO CLAIM #1</div>';
      return;
    }

    let html = '';
    for (let i = 0; i < state.globalLeaderboard.length; i++) {
      const e = state.globalLeaderboard[i];
      const name = String(e.username || e.playerName || e.name || `Botanist #${i + 1}`).slice(0, 18);
      const score = Number(e.score ?? e.value ?? 0);
      const isMe = Boolean(e.isCurrentUser || e.isMe);
      html += `<div class="lb-item${isMe ? ' me' : ''}"><span>#${i + 1} · ${name}</span><span>${formatMoney(score)}</span></div>`;
    }
    ui.lbList.innerHTML = html;
  }

  // ===== 720x1080 BOTANICAL HARVEST SHARE CARD =====
  function getBestCurrentPlotSnapshot() {
    if (state.bestCropInfo && state.bestCropInfo.value > 0) return state.bestCropInfo;
    let best = null;
    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      if (!p.seedId) continue;
      const v = getPlotValue(p);
      if (!best || v > best.value) {
        best = { seedId: p.seedId, weight: p.weight, mutations: p.mutations.slice(), value: v };
      }
    }
    return best || { seedId: 'starfruit', weight: 2.15, mutations: ['shocked'], value: 18500 };
  }

  function generateShareCardDataUrl(snapshot) {
    const snap = snapshot || getBestCurrentPlotSnapshot();
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1080;
    const g = c.getContext('2d');
    const seed = SEED_MAP[snap.seedId] || SEEDS[3];
    const muts = snap.mutations || [];
    const topMut = muts.length > 0 ? MUTATIONS[muts[muts.length - 1]] : null;

    // Warm botanical cream parchment background
    g.fillStyle = '#fdf9f0';
    g.fillRect(0, 0, 720, 1080);

    // Botanical frame border
    g.strokeStyle = '#1f3a2e';
    g.lineWidth = 6;
    g.beginPath();
    g.roundRect(24, 24, 672, 1032, 32);
    g.stroke();
    g.strokeStyle = topMut ? topMut.color : '#c6762c';
    g.lineWidth = 2.5;
    g.beginPath();
    g.roundRect(38, 38, 644, 1004, 24);
    g.stroke();

    // Header
    g.fillStyle = '#1f3a2e';
    g.font = '800 22px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('CONSERVATORY SPECIMEN LOG', 360, 96);

    const headline = muts.includes('celestial') ? 'CELESTIAL HARVEST'
      : (muts.includes('blood') ? 'BLOOD MOON HARVEST'
      : (muts.includes('rainbow') ? 'PRISM HARVEST'
      : (muts.includes('shocked') ? 'STORM HARVEST' : 'PRIZE HARVEST')));
    g.fillStyle = topMut ? topMut.bg : '#c6762c';
    g.font = '900 46px Georgia, serif';
    g.fillText(headline, 360, 158);

    // Live WebGL Conservatory Snapshot embedded inside rounded botanical frame
    if (ui?.canvas && ui.canvas.width > 0 && ui.canvas.height > 0) {
      g.save();
      g.beginPath();
      g.roundRect(72, 200, 576, 470, 26);
      g.clip();
      try {
        renderFrame();
        const sw = ui.canvas.width;
        const sh = ui.canvas.height;
        const srcY = sh * 0.14;
        const srcH = sh * 0.66;
        g.drawImage(ui.canvas, 0, srcY, sw, srcH, 72, 200, 576, 470);
      } catch (_) {}
      g.restore();
      g.strokeStyle = '#1f3a2e';
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(72, 200, 576, 470, 26);
      g.stroke();
    }

    // Specimen Name & Weight
    g.fillStyle = '#1f3a2e';
    g.font = '900 32px ui-rounded, -apple-system, sans-serif';
    g.fillText(`${seed.name.toUpperCase()} · ${Number(snap.weight || 1).toFixed(2)}x`, 360, 728);

    // Mutation Chips
    if (muts.length > 0) {
      const chipW = 190;
      const gap = 14;
      const rowW = muts.length * chipW + (muts.length - 1) * gap;
      let mx = 360 - rowW * 0.5;
      for (let i = 0; i < muts.length; i++) {
        const m = MUTATIONS[muts[i]];
        if (!m) continue;
        g.fillStyle = m.bg;
        g.beginPath();
        g.roundRect(mx, 756, chipW, 46, 23);
        g.fill();
        g.fillStyle = '#fdf9f0';
        g.font = '900 19px ui-rounded, -apple-system, sans-serif';
        g.fillText(`${m.label} x${m.mult}`, mx + chipW * 0.5, 785);
        mx += chipW + gap;
      }
    }

    // Value Banner
    g.fillStyle = '#1f3a2e';
    g.beginPath();
    g.roundRect(96, 826, 528, 114, 24);
    g.fill();
    g.fillStyle = '#f6dc96';
    g.font = '900 68px ui-rounded, -apple-system, sans-serif';
    g.fillText(formatMoney(snap.value), 360, 906);

    g.fillStyle = '#496556';
    g.font = '800 22px Georgia, serif';
    g.fillText('MUTANT GARDEN: STORM HARVEST', 360, 996);

    return c.toDataURL('image/png');
  }

  async function openShareFlow(snapshot) {
    const snap = snapshot || getBestCurrentPlotSnapshot();
    const seed = SEED_MAP[snap.seedId] || SEEDS[3];
    const dataUrl = generateShareCardDataUrl(snap);
    const title = `MUTANT GARDEN · ${formatMoney(snap.value)} ${seed.name}`.slice(0, 50);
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
      hapticMedium();
      showToast('HARVEST CARD SHARED', 'mythic', 2.2);
      return;
    }

    if (ui?.sharePreviewImg && ui?.shareOverlay) {
      ui.sharePreviewImg.src = dataUrl;
      ui.shareStatus.textContent = `${seed.name.toUpperCase()} · ${formatMoney(snap.value)}`;
      ui.shareOverlay.classList.remove('hidden');
    }
  }

  // ===== 3D SCENE INIT & CRITICAL RESIZE VIEWPORT =====
  function resizeViewport() {
    if (!ui?.canvas || !gfx.renderer || !gfx.camera) return;
    viewW = Math.max(320, Math.round(document.body.clientWidth || window.innerWidth || 720));
    viewH = Math.max(480, Math.round(document.body.clientHeight || window.innerHeight || 1280));
    fxDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

    gfx.renderer.setPixelRatio(fxDpr);
    gfx.renderer.setSize(viewW, viewH, false);

    const aspect = viewW / Math.max(1, viewH);
    gfx.camera.aspect = aspect;
    gfx.camera.fov = aspect < 0.72 ? clamp(48 * (0.5625 / aspect), 44, 56) : 40;
    gfx.camera.updateProjectionMatrix();

    ui.fxCanvas.width = Math.round(viewW * fxDpr);
    ui.fxCanvas.height = Math.round(viewH * fxDpr);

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

  function initThreeScene() {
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
    gfx.renderer = renderer;

    const maxAniso = renderer.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
    initSharedAssets(maxAniso);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#273b36');
    scene.fog = new THREE.FogExp2('#c2c7b0', WEATHERS.sunny.fogDensity);
    gfx.scene = scene;

    // 1. Pre-bake PMREMGenerator IBL Environment Maps for all 5 dynamic weather skies
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      const envMat = createBotanicalSkyDomeMaterial(true);
      envScene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 20, 14), envMat));
      const weatherKeys = Object.keys(WEATHERS);
      for (let i = 0; i < weatherKeys.length; i++) {
        const key = weatherKeys[i];
        setSkyMaterialToWeather(envMat, WEATHERS[key]);
        const envRT = pmrem.fromScene(envScene, 0.04);
        gfx.weatherEnvMaps[key] = envRT.texture;
      }
      scene.environment = gfx.weatherEnvMaps.sunny;
      gfx.activeEnvWeather = 'sunny';
      pmrem.dispose();
    } catch (_) {}

    // Live Procedural Botanical Twilight-to-Storm Sky Dome
    gfx.skyDomeMat = createBotanicalSkyDomeMaterial(false);
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(180, 20, 14), gfx.skyDomeMat);
    scene.add(skyDome);

    const camera = new THREE.PerspectiveCamera(48, 720 / 1280, 0.5, 280);
    gfx.camera = camera;

    // 2. 3-Point Botanical Lighting + 1024x1024 PCFSoftShadowMap
    const hemi = new THREE.HemisphereLight('#fff0d6', '#527047', 1.08);
    scene.add(hemi);
    gfx.hemiLight = hemi;

    const sun = new THREE.DirectionalLight('#ffe8c2', 1.62);
    sun.position.set(14, 24, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 6;
    sun.shadow.camera.far = 64;
    sun.shadow.camera.left = -13;
    sun.shadow.camera.right = 13;
    sun.shadow.camera.top = 13;
    sun.shadow.camera.bottom = -13;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.028;
    scene.add(sun);
    gfx.sunLight = sun;

    const rim = new THREE.DirectionalLight('#8cd9e0', 0.52);
    rim.position.set(-14, 14, -18);
    scene.add(rim);
    gfx.rimLight = rim;

    // 3. Build Conservatory World, 9 Raised Cedar Beds (instanced), Upgrades, Scythe & FX Pools
    const worldGroup = new THREE.Group();
    const fxGroup = new THREE.Group();
    scene.add(worldGroup);
    scene.add(fxGroup);
    gfx.fx3dGroup = fxGroup;

    const worldBatch = createInstBatcher();
    buildGardenWorld(worldGroup, worldBatch);
    buildGardenPlots(worldGroup, worldBatch);
    worldBatch.flush(worldGroup);
    buildSprinkler3D(worldGroup);
    buildTeslaScarecrow3D(worldGroup);
    buildGoldenScythe3D(fxGroup);
    initInstancedPools(fxGroup);

    resizeViewport();
    gfx.post = initPostProcessing(renderer);
    gfx.postEnabled = Boolean(gfx.post && gfx.post.enabled);
    try {
      TMP_COLOR.setHex(0xffffff);
      if (gfx.instSparks) { gfx.instSparks.setColorAt(0, TMP_COLOR); gfx.instSparks.count = 1; }
      if (gfx.instRain) { gfx.instRain.setColorAt(0, TMP_COLOR); gfx.instRain.count = 1; }
      if (gfx.instCoins) gfx.instCoins.count = 1;
      if (gfx.instFireflies) gfx.instFireflies.count = 1;
      const warmMut = new THREE.InstancedMesh(gfx.geos.octa, gfx.mats.mutCrystalInst, 1);
      warmMut.setColorAt(0, TMP_COLOR);
      scene.add(warmMut);
      renderer.compile(scene, camera);
      scene.remove(warmMut);
      if (gfx.instSparks) gfx.instSparks.count = 0;
      if (gfx.instRain) gfx.instRain.count = 0;
      if (gfx.instCoins) gfx.instCoins.count = 0;
      if (gfx.instFireflies) gfx.instFireflies.count = 0;
    } catch (_) {}
  }

  // ===== BOOT & ASTROCADE ENTRYPOINT =====
  function bindDOM() {
    ui = {
      canvas: document.getElementById('gameCanvas'),
      fxCanvas: document.getElementById('fxCanvas'),
      cashPill: document.getElementById('cashPill'),
      cashVal: document.getElementById('cashVal'),
      bestVal: document.getElementById('bestVal'),
      lbBtn: document.getElementById('lbBtn'),
      shareHudBtn: document.getElementById('shareHudBtn'),
      muteBtn: document.getElementById('muteBtn'),
      muteIconOn: document.getElementById('muteIconOn'),
      muteIconOff: document.getElementById('muteIconOff'),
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
      stormChargeBtn: document.getElementById('stormChargeBtn'),
      stormChargeFill: document.getElementById('stormChargeFill'),
      stormChargeText: document.getElementById('stormChargeText'),
      trayCard: document.getElementById('trayCard'),
      tabSeedsBtn: document.getElementById('tabSeedsBtn'),
      tabUpgradesBtn: document.getElementById('tabUpgradesBtn'),
      upgDot: document.getElementById('upgDot'),
      trayToggleBtn: document.getElementById('trayToggleBtn'),
      blightStatus: document.getElementById('blightStatus'),
      restockPill: document.getElementById('restockPill'),
      seedGrid: document.getElementById('seedGrid'),
      upgradeRow: document.getElementById('upgradeRow'),
      crateOverlay: document.getElementById('crateOverlay'),
      cratePanel: document.getElementById('cratePanel'),
      crateViewport: document.getElementById('crateViewport'),
      crateSub: document.getElementById('crateSub'),
      crateTrack: document.getElementById('crateTrack'),
      crateResult: document.getElementById('crateResult'),
      bannerStack: document.getElementById('bannerStack'),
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
            gfx.postEnabled = false;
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
          name: 'MUTANT GARDEN: STORM HARVEST',
          params: {
            'Weather Cycle (s)': {
              key: 'weatherCycleSec',
              type: 'slider',
              min: 10,
              max: 45,
              step: 1,
              onChange: val => { cfg.weatherCycleSec = clamp(Math.round(Number(val) || 22), 10, 45); },
            },
            'Growth Speed': {
              key: 'growthSpeed',
              type: 'slider',
              min: 0.5,
              max: 3.0,
              step: 0.1,
              onChange: val => { cfg.growthSpeed = clamp(Number(val) || 1.0, 0.5, 3.0); },
            },
            'Blight Difficulty': {
              key: 'blightDifficulty',
              type: 'slider',
              min: 0.5,
              max: 2.5,
              step: 0.1,
              onChange: val => { cfg.blightDifficulty = clamp(Number(val) || 1.0, 0.5, 2.5); },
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
      initStarterGarden();
      initThreeScene();
      bindInputEvents();
      updateMuteBtn();
      renderSeedShopDOM();
      updateHudDOM(0);
      requestAnimationFrame(frame);
      await loadCloudState();
      updateHudDOM(0);
    } else {
      updateHudDOM(0);
    }
  }

  // ===== VERIFICATION & AUTOMATION HOOKS =====
  function plantDemoCrops() {
    const demoSpecs = [
      { id: 'carrot',    w: 1.45, muts: [] },
      { id: 'tulip',     w: 1.50, muts: ['gold'] },
      { id: 'moonberry', w: 1.65, muts: ['shocked'] },
      { id: 'starfruit', w: 2.25, muts: ['gold'] },
      { id: 'galaxy',    w: 2.55, muts: ['celestial'] },
      { id: 'dragon',    w: 2.35, muts: ['blood'] },
      { id: 'lotus',     w: 1.95, muts: ['rainbow'] },
      { id: 'void',      w: 2.15, muts: ['celestial'] },
      { id: 'dragon',    w: 1.85, muts: ['shocked'] },
    ];
    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      const spec = demoSpecs[i];
      p.seedId = spec.id;
      p.growProgress = 1;
      p.ripe = true;
      p.weight = spec.w;
      p.mutations = spec.muts.slice();
      p.pest = null;
      p.wiltedTimer = 0;
      p.popAnim = 0.5;
    }
    state.upgrades.sprinkler = 3;
    state.upgrades.scarecrow = 3;
    state.upgrades.scythe = 3;
    state.stormCharge = 100;
    state.hasHarvestedOnce = true;
    state.shopDirty = true;
    state.upgDirty = true;
    updateHudDOM(0);
    renderFrame();
    return true;
  }

  window.run = run;
  window.__mg3d = {
    getState() {
      return {
        cash: state.cash,
        displayCash: state.displayCash,
        weatherId: state.weatherId,
        weatherTimer: Number(state.weatherTimer.toFixed(2)),
        postEnabled: gfx.postEnabled,
        canvasWidth: ui?.canvas?.width || 0,
        canvasHeight: ui?.canvas?.height || 0,
        viewW,
        viewH,
        upgrades: Object.assign({}, state.upgrades),
        stormCharge: state.stormCharge,
        crateActive: state.crate.active,
        questIndex: state.questIndex,
        bestCropValue: state.bestCropValue,
        activePests: state.plots.filter(p => Boolean(p.pest)).length,
        plots: state.plots.map(p => ({
          index: p.index,
          seedId: p.seedId,
          ripe: p.ripe,
          weight: p.weight,
          mutations: p.mutations.slice(),
          hasPest: Boolean(p.pest),
        })),
      };
    },
    triggerStorm(weatherId = 'thunder') {
      const id = WEATHERS[weatherId] ? weatherId : 'thunder';
      triggerWeather(id, true);
      if (id !== 'sunny') triggerStormStrike();
      // Snap weather visuals partway for crisp immediate preview
      const wDef = WEATHERS[id];
      Object.assign(gfx.curWeatherBlend, {
        skyZenith: wDef.skyZenith.slice(),
        skyMid: wDef.skyMid.slice(),
        skyHorizon: wDef.skyHorizon.slice(),
        groundBounce: wDef.groundBounce.slice(),
        sunColor: wDef.sunColor.slice(),
        fogColor: wDef.fogColor.slice(),
        fogDensity: wDef.fogDensity,
        hemiSky: wDef.hemiSky.slice(),
        hemiGround: wDef.hemiGround.slice(),
        hemiInt: wDef.hemiInt,
        dirColor: wDef.dirColor.slice(),
        dirInt: wDef.dirInt,
        rimColor: wDef.rimColor.slice(),
        rimInt: wDef.rimInt,
        lanternInt: wDef.lanternInt,
        moonStr: wDef.moonStr,
        rainbowStr: wDef.rainbowStr,
        starStr: wDef.starStr,
        cloudDark: wDef.cloudDark,
      });
      updateHudDOM(state.plots.filter(p => Boolean(p.pest)).length);
      renderFrame();
      return id;
    },
    spawnBlight(count = 2) {
      const n = spawnBlightWave(count);
      updateHudDOM(state.plots.filter(p => Boolean(p.pest)).length);
      renderFrame();
      return n;
    },
    openCrate(forcedSeedId = null) {
      const ok = startMysteryCrate('MYSTERY SEED CRATE', forcedSeedId);
      renderFrame();
      return ok;
    },
    plantDemoCrops,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => { if (!booted && typeof lib === 'undefined') run('play'); }, 50);
    });
  } else {
    setTimeout(() => { if (!booted && typeof lib === 'undefined') run('play'); }, 50);
  }
})();
