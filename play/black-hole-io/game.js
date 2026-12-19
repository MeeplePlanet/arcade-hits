(() => {
  'use strict';

  const THREE = window.THREE;

  // ===== WORLD & GAMEPLAY CONSTANTS =====
  const WORLD = 140;
  const HALF_WORLD = WORLD * 0.5; // 70
  const OUTER_ROAD = 4.0;
  const BLOCK_SIZE = 21.2;
  const ROAD_W = 6.5;
  const BLOCK_STRIDE = BLOCK_SIZE + ROAD_W; // 27.7 -> 4 + 5*21.2 + 4*6.5 + 4 = 140
  const ROAD_CENTERS = [-41.55, -13.85, 13.85, 41.55];
  const RING_CIRC = 2 * Math.PI * 42; // 263.8938
  const MAX_HOLE_R = 9.4;
  const COMBO_WINDOW = 2.6;
  const FRENZY_DURATION = 6.0;

  const DEFAULT_CONFIG = {
    matchSeconds: 45,
    bossSeconds: 14,
    botCount: 5,
    moveSpeed: 1.0,
    propDensity: 'high',
  };

  // Tight, explosive LV 1 -> LV 6 growth curve synced 1:1 to city prop tiers
  const LEVELS = [
    { lv: 1, minR: 1.60, name: 'TINY',     unlock: 'EAT CONES & BENCHES',    color: '#38bdf8' },
    { lv: 2, minR: 2.15, name: 'STREET',   unlock: 'NOW EAT TREES & LAMPS!', color: '#34d399' },
    { lv: 3, minR: 2.90, name: 'CRUISER',  unlock: 'NOW EAT CARS & BUSES!',  color: '#facc15' },
    { lv: 4, minR: 3.95, name: 'DISTRICT', unlock: 'NOW EAT HOUSES & TANKS!', color: '#fb923c' },
    { lv: 5, minR: 5.25, name: 'SKYLINE',  unlock: 'NOW EAT SKYSCRAPERS!',   color: '#f472b6' },
    { lv: 6, minR: 6.90, name: 'TITAN',    unlock: 'MAX LV · BOSS READY!',   color: '#a855f7' },
  ];

  // Escalating Multi-City World Tour definitions (crisp finite stages -> Boss -> Next City!)
  const CITY_PRESETS = [
    {
      level: 1,
      cityShort: 'SUBURBS',
      cityTitle: 'SUNNY SUBURBS',
      matchSeconds: 45,
      bossSeconds: 14,
      cashMult: 1.0,
      rivalSpeedMult: 1.0,
      rivalStartMin: 1.60,
      rivalStartMax: 1.85,
      densityMult: 1.0,
      extraCarsPerRoad: 0,
      extraSkyscrapers: 0,
      extraVaults: 0,
      extraTanks: 0,
      bossName: 'CRIMSON MECH',
      bossHp: 6100,
      chipGrad: 'linear-gradient(135deg, #7c3aed, #2563eb)',
      skyBg: '#8ecae6',
      fogColor: '#cdeeff',
      horizon: [0.95, 0.90, 0.80],
      midSky: [0.54, 0.80, 0.96],
      zenith: [0.22, 0.56, 0.88],
      skyGround: [0.46, 0.72, 0.68],
      skirtColor: '#9eddd3',
      groundTint: '#ffffff',
      sunColor: '#fff6e5',
      bossPrimary: '#dc2626',
      bossTrim: '#fbbf24',
      bossCore: '#22d3ee',
      bossVisor: '#fde047',
    },
    {
      level: 2,
      cityShort: 'HARBOR',
      cityTitle: 'HARBOR METROPOLIS',
      bossHp: 7800,
      matchSeconds: 50,
      bossSeconds: 15,
      cashMult: 1.8,
      rivalSpeedMult: 1.08,
      rivalStartMin: 1.85,
      rivalStartMax: 2.25,
      densityMult: 1.12,
      extraCarsPerRoad: 1,
      extraSkyscrapers: 3,
      extraVaults: 2,
      extraTanks: 1,
      bossName: 'COBALT TWIN-CANNON',
      chipGrad: 'linear-gradient(135deg, #0284c7, #2563eb)',
      skyBg: '#67b7f7',
      fogColor: '#bae6fd',
      horizon: [0.85, 0.95, 0.99],
      midSky: [0.36, 0.74, 0.96],
      zenith: [0.12, 0.42, 0.82],
      skyGround: [0.22, 0.66, 0.82],
      skirtColor: '#38bdf8',
      groundTint: '#f2f8ff',
      sunColor: '#fffbeb',
      bossPrimary: '#2563eb',
      bossTrim: '#38bdf8',
      bossCore: '#fb923c',
      bossVisor: '#7dd3fc',
    },
    {
      level: 3,
      cityShort: 'CITADEL',
      cityTitle: 'GOLDEN CITADEL',
      matchSeconds: 55,
      bossSeconds: 16,
      cashMult: 2.8,
      rivalSpeedMult: 1.15,
      rivalStartMin: 2.05,
      rivalStartMax: 2.55,
      densityMult: 1.20,
      extraCarsPerRoad: 1,
      extraSkyscrapers: 5,
      extraVaults: 4,
      extraTanks: 3,
      bossName: 'GOLDEN TITAN',
      bossHp: 9500,
      chipGrad: 'linear-gradient(135deg, #d97706, #f59e0b)',
      skyBg: '#f6bd60',
      fogColor: '#fde68a',
      horizon: [1.0, 0.86, 0.64],
      midSky: [0.86, 0.74, 0.56],
      zenith: [0.28, 0.48, 0.78],
      skyGround: [0.68, 0.72, 0.58],
      skirtColor: '#76d7c4',
      groundTint: '#fff8ec',
      sunColor: '#ffedd5',
      bossPrimary: '#eab308',
      bossTrim: '#1e293b',
      bossCore: '#f43f5e',
      bossVisor: '#fef08a',
    },
  ];

  const LAST_CITY = CITY_PRESETS.length;
  const ENDLESS_TOUR_SHORTS = ['MEGA TOUR', 'SKY EMPIRE', 'SOLAR CITY', 'NEO CAPITAL', 'TITAN BAY'];

  function getCityDef(rawLevel) {
    const lv = Math.max(1, Math.floor(rawLevel || 1));
    if (lv <= CITY_PRESETS.length) return CITY_PRESETS[lv - 1];
    const extra = lv - LAST_CITY - 1;
    const shortName = ENDLESS_TOUR_SHORTS[extra % ENDLESS_TOUR_SHORTS.length];
    return {
      level: lv,
      cityShort: shortName,
      cityTitle: extra === 0 ? 'MEGA WORLD TOUR' : `${shortName} · TOUR ${lv}`,
      matchSeconds: Math.min(65, 58 + extra * 2),
      bossSeconds: 16,
      bossHp: Math.min(12800, 10000 + extra * 350),
      cashMult: Number((3.8 + extra * 1.1).toFixed(1)),
      rivalSpeedMult: Math.min(1.42, 1.22 + extra * 0.04),
      rivalStartMin: Math.min(3.1, 2.25 + extra * 0.12),
      rivalStartMax: Math.min(3.8, 2.85 + extra * 0.15),
      densityMult: 1.25,
      extraCarsPerRoad: 2,
      extraSkyscrapers: 6,
      extraVaults: 5,
      extraTanks: 4,
      bossName: extra === 0 ? 'MEGA EMPEROR' : `MEGA EMPEROR MK-${extra + 1}`,
      chipGrad: 'linear-gradient(135deg, #9333ea, #ec4899)',
      skyBg: '#7aa7e8',
      fogColor: '#ddd6fe',
      horizon: [0.98, 0.80, 0.88],
      midSky: [0.54, 0.64, 0.95],
      zenith: [0.22, 0.28, 0.68],
      skyGround: [0.46, 0.62, 0.78],
      skirtColor: '#67e8f9',
      groundTint: '#f7f5ff',
      sunColor: '#fef3c7',
      bossPrimary: '#7c3aed',
      bossTrim: '#fbbf24',
      bossCore: '#22d3ee',
      bossVisor: '#f472b6',
    };
  }

  const RIVAL_SPECS = [
    { name: 'Nova', color: '#ec4899', glow: '#f9a8d4', style: 'greedy', speedMult: 0.99 },
    { name: 'Kai',  color: '#3b82f6', glow: '#93c5fd', style: 'hunter', speedMult: 1.01 },
    { name: 'Luna', color: '#10b981', glow: '#6ee7b7', style: 'steady', speedMult: 0.96 },
    { name: 'Milo', color: '#f59e0b', glow: '#fde68a', style: 'greedy', speedMult: 0.98 },
    { name: 'Rex',  color: '#ef4444', glow: '#fca5a5', style: 'hunter', speedMult: 1.02 },
    { name: 'Zed',  color: '#06b6d4', glow: '#67e8f9', style: 'steady', speedMult: 0.97 },
  ];

  const UPGRADE_DEFS = [
    {
      key: 'startSizeLv',
      name: 'SIZE',
      theme: 'theme-size',
      maxLv: 8,
      costs: [140, 340, 720, 1400, 2600, 4200, 6500],
      svg: '<svg class="upg-svg" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="10" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="14" cy="14" r="5" fill="currentColor"/></svg>',
    },
    {
      key: 'speedLv',
      name: 'SPEED',
      theme: 'theme-speed',
      maxLv: 8,
      costs: [140, 340, 720, 1400, 2600, 4200, 6500],
      svg: '<svg class="upg-svg" viewBox="0 0 28 28" aria-hidden="true"><path d="M16 3L6 15.5h7L12 25l10-12.5h-7L16 3z" fill="currentColor"/></svg>',
    },
    {
      key: 'magnetLv',
      name: 'MAGNET',
      theme: 'theme-magnet',
      maxLv: 8,
      costs: [140, 340, 720, 1400, 2600, 4200, 6500],
      svg: '<svg class="upg-svg" viewBox="0 0 28 28" aria-hidden="true"><path d="M7 6v8a7 7 0 0 0 14 0V6h-4v8a3 3 0 0 1-6 0V6H7z" fill="currentColor"/></svg>',
    },
  ];

  // Prop stats matched 1:1 to LV 1 -> LV 6 progression (every tier unlocks immediately on level-up!)
  const PROP_CATALOG = {
    // Tier 1 (LV 1, r >= 1.60)
    cone:       { tier: 1, reqR: 0.90, footprint: 0.55, mass: 0.52, score: 8,   cash: 7,   frenzy: 5,  bossDmg: 42,  label: 'Cone' },
    hydrant:    { tier: 1, reqR: 1.00, footprint: 0.55, mass: 0.62, score: 10,  cash: 8,   frenzy: 5,  bossDmg: 46,  label: 'Hydrant' },
    trashcan:   { tier: 1, reqR: 1.10, footprint: 0.65, mass: 0.72, score: 12,  cash: 9,   frenzy: 5,  bossDmg: 50,  label: 'Bin' },
    bush:       { tier: 1, reqR: 1.20, footprint: 0.95, mass: 0.88, score: 14,  cash: 10,  frenzy: 6,  bossDmg: 56,  label: 'Bush' },
    bench:      { tier: 1, reqR: 1.32, footprint: 1.05, mass: 1.05, score: 16,  cash: 12,  frenzy: 6,  bossDmg: 62,  label: 'Bench' },
    timeclock:  { tier: 1, reqR: 1.30, footprint: 1.25, mass: 5.20, score: 140, cash: 140, frenzy: 32, bossDmg: 240, isPowerCore: true, label: 'Growth Core' },
    // Tier 2 (LV 2, r >= 2.15)
    planter:    { tier: 2, reqR: 1.80, footprint: 1.15, mass: 1.45, score: 24,  cash: 18,  frenzy: 7,  bossDmg: 82,  label: 'Planter' },
    lamp:       { tier: 2, reqR: 1.88, footprint: 0.85, mass: 1.65, score: 26,  cash: 20,  frenzy: 7,  bossDmg: 88,  label: 'Lamp' },
    umbrella:   { tier: 2, reqR: 1.96, footprint: 1.35, mass: 1.90, score: 30,  cash: 24,  frenzy: 8,  bossDmg: 96,  label: 'Umbrella' },
    scooter:    { tier: 2, reqR: 2.02, footprint: 1.15, mass: 2.10, score: 34,  cash: 26,  frenzy: 8,  bossDmg: 108, label: 'Scooter' },
    tree:       { tier: 2, reqR: 2.08, footprint: 1.55, mass: 2.50, score: 40,  cash: 30,  frenzy: 9,  bossDmg: 120, label: 'Tree' },
    minivault:  { tier: 2, reqR: 2.02, footprint: 1.25, mass: 2.40, score: 56,  cash: 95,  frenzy: 18, bossDmg: 155, isVault: true, label: 'Vault' },
    // Tier 3 (LV 3, r >= 2.90)
    taxi:       { tier: 3, reqR: 2.55, footprint: 1.95, mass: 4.4,  score: 68,  cash: 52,  frenzy: 11, bossDmg: 185, isCar: true, label: 'Taxi' },
    icecream:   { tier: 3, reqR: 2.66, footprint: 2.05, mass: 5.0,  score: 78,  cash: 60,  frenzy: 12, bossDmg: 210, isCar: true, label: 'Ice Cream Van' },
    firetruck:  { tier: 3, reqR: 2.75, footprint: 2.45, mass: 5.8,  score: 92,  cash: 72,  frenzy: 13, bossDmg: 245, isCar: true, label: 'Fire Truck' },
    fountain:   { tier: 3, reqR: 2.78, footprint: 2.50, mass: 6.0,  score: 96,  cash: 78,  frenzy: 14, bossDmg: 240, label: 'Fountain' },
    bus:        { tier: 3, reqR: 2.86, footprint: 2.75, mass: 6.8,  score: 108, cash: 85,  frenzy: 14, bossDmg: 275, isCar: true, label: 'City Bus' },
    // Tier 4 (LV 4, r >= 3.95)
    townhouse:  { tier: 4, reqR: 3.55, footprint: 3.30, mass: 11.0, score: 175, cash: 135, frenzy: 16, bossDmg: 400, label: 'Townhouse' },
    burger:     { tier: 4, reqR: 3.68, footprint: 3.50, mass: 12.5, score: 205, cash: 160, frenzy: 18, bossDmg: 455, label: 'Burger Shop' },
    tank:       { tier: 4, reqR: 3.80, footprint: 3.10, mass: 13.8, score: 230, cash: 185, frenzy: 19, bossDmg: 540, isCar: true, label: 'Tank' },
    vaultchest: { tier: 4, reqR: 3.88, footprint: 2.90, mass: 14.5, score: 290, cash: 340, frenzy: 34, bossDmg: 530, isVault: true, label: 'Gold Vault' },
    // Tier 5 (LV 5+, r >= 5.25)
    skyscraper: { tier: 5, reqR: 4.80, footprint: 4.50, mass: 25.0, score: 460, cash: 360, frenzy: 24, bossDmg: 840, isSkyscraper: true, label: 'Skyscraper' },
    clocktower: { tier: 5, reqR: 5.10, footprint: 4.10, mass: 29.0, score: 540, cash: 420, frenzy: 26, bossDmg: 960, isSkyscraper: true, label: 'Clock Tower' },
  };

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

  const GOALS = [
    {
      build(loop, lv) {
        const target = Math.min(LEVELS.length, Math.max(2, lv + 1));
        return { kind: 'level', target, cash: 150 + target * 50, label: `Reach LV ${target}` };
      },
    },
    {
      build(loop) {
        const target = 3 + loop;
        return { kind: 'cars', target, cash: 250 + loop * 80, label: `Swallow ${target} Cars` };
      },
    },
    {
      build(loop) {
        const target = 1 + (loop >= 2 ? 1 : 0);
        return { kind: 'rival', target, cash: 300 + loop * 100, label: `Devour ${target} Rival${target > 1 ? 's' : ''}` };
      },
    },
    {
      build(loop) {
        const target = Math.min(12, 6 + loop * 2);
        return { kind: 'combo', target, cash: 240 + loop * 75, label: `Hit ×${target} Combo` };
      },
    },
    {
      build(loop) {
        const target = 1 + loop;
        return { kind: 'skyscraper', target, cash: 450 + loop * 150, label: `Swallow ${target} Tower${target > 1 ? 's' : ''}` };
      },
    },
  ];

  // ===== CLOUD STATE =====
  const cloudState = {
    bankCash: 0,
    bestScore: 0,
    bestRadius: 1.65,
    bossKills: 0,
    cityLevel: 1,
    campaignCity: 1,
    citiesCleared: 0,
    startSizeLv: 1,
    speedLv: 1,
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
  function rand(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }
  function pick(arr) {
    return arr[(Math.random() * arr.length) | 0];
  }

  function getCfg() {
    const cfg = window.gameConfig || (window.gameConfig = Object.assign({}, DEFAULT_CONFIG));
    if (typeof cfg.matchSeconds !== 'number') {
      cfg.matchSeconds = typeof cfg.roundDuration === 'number' ? cfg.roundDuration : DEFAULT_CONFIG.matchSeconds;
    }
    if (typeof cfg.bossSeconds !== 'number') {
      cfg.bossSeconds = typeof cfg.bossDuration === 'number' ? cfg.bossDuration : DEFAULT_CONFIG.bossSeconds;
    }
    if (typeof cfg.botCount !== 'number') cfg.botCount = DEFAULT_CONFIG.botCount;
    if (typeof cfg.moveSpeed !== 'number') {
      cfg.moveSpeed = typeof cfg.gameSpeed === 'number' ? cfg.gameSpeed : DEFAULT_CONFIG.moveSpeed;
    }
    if (!cfg.propDensity) cfg.propDensity = DEFAULT_CONFIG.propDensity;
    return cfg;
  }

  function getStartRadius(lv) {
    return 1.65 + (clamp(lv, 1, 8) - 1) * 0.24;
  }

  function getLevelIndex(r) {
    for (let i = LEVELS.length - 1; i >= 0; i--) {
      if (r >= LEVELS[i].minR) return i;
    }
    return 0;
  }

  // ===== ASTROCADE CDN AUDIO & BARE HAPTICS =====
  const AUDIO_IDS = ['bgm_blackhole', 'sfx_swallow', 'sfx_jackpot'];
  const cdnAudio = Object.create(null);
  let audioInitialized = false;
  let audioUnlocked = false;
  let levelPaused = false;

  function getAssetUrl(id) {
    try {
      return lib.getAsset(id)?.url || null;
    } catch (_) {
      return null;
    }
  }

  function syncBgm() {
    const bgm = cdnAudio.bgm_blackhole;
    if (!bgm || bgm.errored) return;
    const play = audioUnlocked && cloudState.soundOn && !document.hidden && !levelPaused;
    if (play) {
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

  function playCdnSfx(id, vol, minGapMs) {
    if (!cloudState.soundOn || document.hidden) return false;
    const entry = cdnAudio[id];
    if (!entry || entry.errored || !entry.pool || !entry.pool.length) return false;
    if (!entry.ready && !entry.pool.some(a => a.readyState >= 2)) return false;
    const now = performance.now();
    if (now - entry.lastMs < (minGapMs || 85)) return true;
    entry.lastMs = now;
    const el = entry.pool[entry.idx % entry.pool.length];
    entry.idx++;
    try {
      el.pause();
      el.currentTime = 0;
      el.volume = vol;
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
      const url = getAssetUrl(id);
      if (!url) continue;
      if (id === 'bgm_blackhole') {
        const el = document.createElement('audio');
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        el.loop = true;
        el.volume = 0.26;
        const entry = { el, ready: false, errored: false };
        const onReady = () => { entry.ready = true; syncBgm(); };
        el.addEventListener('canplay', onReady);
        el.addEventListener('loadeddata', onReady);
        el.addEventListener('error', () => { entry.errored = true; });
        el.src = url;
        try { el.load(); } catch (_) {}
        cdnAudio[id] = entry;
      } else {
        const pool = [];
        const entry = { pool, idx: 0, ready: false, errored: false, lastMs: 0 };
        for (let k = 0; k < 3; k++) {
          const el = document.createElement('audio');
          el.preload = 'auto';
          el.crossOrigin = 'anonymous';
          el.addEventListener('canplay', () => { entry.ready = true; });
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

  let lastHapticT = 0;
  function hapticLight(t) {
    if (typeof t === 'number' && t - lastHapticT < 0.08) return;
    if (typeof t === 'number') lastHapticT = t;
    try { lib.haptics.play('light'); } catch (_) {}
  }
  function hapticMedium() {
    try { lib.haptics.play('medium'); } catch (_) {}
  }
  function hapticHeavy() {
    try { lib.haptics.play('heavy'); } catch (_) {}
  }

  // Hybrid Web Audio + CDN SFX Synthesizer
  const SFX = (() => {
    let ac = null;
    let lastCoinMs = 0;

    function ctx() {
      if (!cloudState.soundOn || document.hidden || levelPaused) return null;
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          try { ac = new AC(); } catch (_) { return null; }
        }
      }
      if (ac && ac.state === 'suspended') {
        try { ac.resume(); } catch (_) {}
      }
      return ac;
    }

    function tone(freq, dur, type, vol, freqEnd, delay) {
      const a = ctx();
      if (!a) return;
      const t0 = a.currentTime + (delay || 0);
      const osc = a.createOscillator();
      const g = a.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(a.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    return {
      pauseForLevel(paused) {
        levelPaused = paused;
        syncBgm();
        if (paused) {
          for (const id of AUDIO_IDS) cdnAudio[id]?.pool?.forEach(el => el.pause());
          if (ac?.state === 'running') ac.suspend().catch(() => {});
        } else if (!document.hidden && cloudState.soundOn && ac?.state === 'suspended') {
          ac.resume().catch(() => {});
        }
      },
      unlock() {
        audioUnlocked = true;
        ctx();
        syncBgm();
      },
      swallow(tier, combo) {
        const note = PENTATONIC[Math.min(PENTATONIC.length - 1, Math.max(0, combo - 1))];
        tone(note, 0.14, 'triangle', 0.11, note * 1.16);
        tone(175 - tier * 18, 0.16, 'sine', 0.10 + tier * 0.014, 62);
        if (tier >= 3) {
          playCdnSfx('sfx_swallow', tier >= 4 ? 0.42 : 0.28, 120);
        }
      },
      coin() {
        const now = performance.now();
        if (now - lastCoinMs < 48) return;
        lastCoinMs = now;
        tone(1240, 0.075, 'sine', 0.065, 1680);
      },
      levelUp() {
        playCdnSfx('sfx_jackpot', 0.36, 150);
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.24, 'triangle', 0.12, f * 1.04, i * 0.06));
      },
      frenzy() {
        playCdnSfx('sfx_jackpot', 0.38, 150);
        tone(220, 0.36, 'sawtooth', 0.09, 680);
        tone(440, 0.32, 'triangle', 0.1, 880, 0.05);
      },
      devourRival() {
        playCdnSfx('sfx_swallow', 0.5, 90);
        tone(150, 0.28, 'sawtooth', 0.13, 46);
        tone(659.25, 0.22, 'triangle', 0.12, 987.77, 0.07);
      },
      goalClear() {
        playCdnSfx('sfx_jackpot', 0.32, 120);
        [659.25, 880, 1174.66].forEach((f, i) => tone(f, 0.18, 'triangle', 0.1, f * 1.02, i * 0.055));
      },
      bossLaunch(idx) {
        const f = PENTATONIC[idx % PENTATONIC.length] * 0.65;
        tone(f, 0.12, 'triangle', 0.09, f * 1.6);
      },
      bossHit(combo) {
        const note = PENTATONIC[combo % PENTATONIC.length];
        tone(110, 0.16, 'sine', 0.18, 38);
        tone(note, 0.13, 'triangle', 0.11, note * 1.12);
      },
      bossKo() {
        playCdnSfx('sfx_jackpot', 0.55, 100);
        tone(92, 0.5, 'sawtooth', 0.16, 28);
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => tone(f, 0.32, 'triangle', 0.13, f * 1.04, 0.08 + i * 0.065));
      },
      click() {
        tone(760, 0.055, 'sine', 0.07, 940);
      },
    };
  })();

  // ===== PROCEDURAL 3D TEXTURE FACTORY (HIGH-RES SUNLIT PASTEL DIORAMA) =====
  const texCache = Object.create(null);

  function makeCanvasTex(w, h, drawFn, repeatX, repeatY) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    tex.needsUpdate = true;
    return tex;
  }

  function makeLinearCanvasTex(w, h, drawFn, maxAniso) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (maxAniso) tex.anisotropy = Math.min(8, maxAniso);
    tex.needsUpdate = true;
    return tex;
  }

  function createContactAOTexture() {
    return makeCanvasTex(256, 256, (g, W, H) => {
      g.clearRect(0, 0, W, H);
      const rad = g.createRadialGradient(W * 0.5, H * 0.5, W * 0.14, W * 0.5, H * 0.5, W * 0.49);
      rad.addColorStop(0, 'rgba(15, 23, 42, 0.52)');
      rad.addColorStop(0.58, 'rgba(15, 23, 42, 0.28)');
      rad.addColorStop(0.84, 'rgba(15, 23, 42, 0.09)');
      rad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      g.fillStyle = rad;
      g.fillRect(0, 0, W, H);
    });
  }

  function createCityGroundPBR(maxAniso) {
    function rrect(g, x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    }

    // 1. Albedo + Baked Contact AO Map (1024x1024 sRGB, fast zero-shadowBlur contact AO)
    const map = makeCanvasTex(1024, 1024, (g, W, H) => {
      const S = W / WORLD;
      const toPx = v => (v + HALF_WORLD) * S;

      // Warm charcoal-slate asphalt base
      g.fillStyle = '#475265';
      g.fillRect(0, 0, W, H);

      // Subtle tire-wear & sunlit aggregate variation along roads
      for (let i = 0; i < 2400; i++) {
        const x = (i * 7919) % W;
        const y = (i * 104729) % H;
        g.fillStyle = (i & 1) ? 'rgba(255,255,255,0.038)' : 'rgba(15,23,42,0.06)';
        g.fillRect(x, y, 2, 2);
      }

      // Dashed crisp white centerlines
      g.strokeStyle = 'rgba(248, 250, 252, 0.85)';
      g.lineWidth = Math.max(2, 0.34 * S);
      g.setLineDash([1.6 * S, 1.5 * S]);
      for (let i = 0; i < ROAD_CENTERS.length; i++) {
        const p = toPx(ROAD_CENTERS[i]);
        g.beginPath(); g.moveTo(0, p); g.lineTo(W, p); g.stroke();
        g.beginPath(); g.moveTo(p, 0); g.lineTo(p, H); g.stroke();
      }
      g.setLineDash([]);

      // Crisp zebra crosswalks at every 4-way intersection
      g.fillStyle = 'rgba(248, 250, 252, 0.92)';
      const halfR = ROAD_W * 0.5;
      for (let ix = 0; ix < ROAD_CENTERS.length; ix++) {
        for (let iz = 0; iz < ROAD_CENTERS.length; iz++) {
          const cx = ROAD_CENTERS[ix];
          const cz = ROAD_CENTERS[iz];
          for (let s = -2; s <= 2; s++) {
            const off = s * 1.05;
            g.fillRect(toPx(cx + off - 0.28), toPx(cz - halfR - 2.1), 0.56 * S, 1.65 * S);
            g.fillRect(toPx(cx + off - 0.28), toPx(cz + halfR + 0.45), 0.56 * S, 1.65 * S);
            g.fillRect(toPx(cx - halfR - 2.1), toPx(cz + off - 0.28), 1.65 * S, 0.56 * S);
            g.fillRect(toPx(cx + halfR + 0.45), toPx(cz + off - 0.28), 1.65 * S, 0.56 * S);
          }
        }
      }

      // 5x5 Sunlit City Blocks with Baked Curb Contact AO
      for (let bx = 0; bx < 5; bx++) {
        for (let bz = 0; bz < 5; bz++) {
          const x0 = -HALF_WORLD + OUTER_ROAD + bx * BLOCK_STRIDE;
          const z0 = -HALF_WORLD + OUTER_ROAD + bz * BLOCK_STRIDE;
          const px = toPx(x0);
          const pz = toPx(z0);
          const bw = BLOCK_SIZE * S;
          const cr = 1.6 * S;

          // Fast multi-layer soft Contact AO gutter shadow hugging every sidewalk curb (zero shadowBlur stall)
          g.fillStyle = 'rgba(10, 18, 34, 0.14)';
          rrect(g, px - 2, pz - 1, bw + 8, bw + 9, cr + 3);
          g.fill();
          g.fillStyle = 'rgba(10, 18, 34, 0.24)';
          rrect(g, px, pz + 1, bw + 4, bw + 5, cr + 1.5);
          g.fill();

          // Warm stone sidewalk outer curb bevel
          g.fillStyle = '#d8e1ec';
          rrect(g, px, pz, bw, bw, cr);
          g.fill();

          // Warm sunlit stone sidewalk deck
          const curb = 0.44 * S;
          g.fillStyle = '#eef3f8';
          rrect(g, px + curb, pz + curb, bw - curb * 2, bw - curb * 2, cr * 0.85);
          g.fill();

          // Chamfered stone paver lines
          g.save();
          rrect(g, px + curb, pz + curb, bw - curb * 2, bw - curb * 2, cr * 0.85);
          g.clip();
          g.strokeStyle = 'rgba(148, 163, 184, 0.28)';
          g.lineWidth = 1.5;
          const tileStep = 2.65 * S;
          for (let t = tileStep; t < bw; t += tileStep) {
            g.beginPath(); g.moveTo(px + t, pz); g.lineTo(px + t, pz + bw); g.stroke();
            g.beginPath(); g.moveTo(px, pz + t); g.lineTo(px + bw, pz + t); g.stroke();
          }
          g.restore();

          const pad = 2.05 * S;
          const ix = px + pad;
          const iz = pz + pad;
          const iw = bw - pad * 2;
          const ir = 1.0 * S;

          const isCenterPark = (bx === 2 && bz === 2);
          const isPocketPark = (bx === 1 && bz === 1) || (bx === 3 && bz === 1) || (bx === 1 && bz === 3) || (bx === 3 && bz === 3);
          const isDowntown = (bx === 2 && (bz === 1 || bz === 3)) || (bz === 2 && (bx === 1 || bx === 3));

          // Soft inner curb AO ring around block interior
          g.fillStyle = 'rgba(15, 23, 42, 0.14)';
          rrect(g, ix - 3, iz - 3, iw + 6, iw + 6, ir + 2);
          g.fill();

          if (isCenterPark || isPocketPark) {
            const grad = g.createLinearGradient(ix, iz, ix + iw, iz + iw);
            grad.addColorStop(0, '#52e0c4');
            grad.addColorStop(0.5, '#34d399');
            grad.addColorStop(1, '#4ade80');
            g.fillStyle = grad;
            rrect(g, ix, iz, iw, iw, ir);
            g.fill();

            g.save();
            rrect(g, ix, iz, iw, iw, ir);
            g.clip();
            g.fillStyle = 'rgba(255, 255, 255, 0.085)';
            const sw = iw / 8;
            for (let k = 0; k < 8; k += 2) g.fillRect(ix + k * sw, iz, sw, iw);

            const pathW = (isCenterPark ? 2.5 : 1.8) * S;
            g.fillStyle = '#e7dec8';
            g.fillRect(ix + iw * 0.5 - pathW * 0.5, iz, pathW, iw);
            g.fillRect(ix, iz + iw * 0.5 - pathW * 0.5, iw, pathW);

            if (isCenterPark) {
              const rOuter = 4.9 * S;
              const rInner = 4.2 * S;
              g.fillStyle = '#d6c9ac';
              g.beginPath(); g.arc(ix + iw * 0.5, iz + iw * 0.5, rOuter, 0, Math.PI * 2); g.fill();
              g.fillStyle = '#efe7d6';
              g.beginPath(); g.arc(ix + iw * 0.5, iz + iw * 0.5, rInner, 0, Math.PI * 2); g.fill();
              g.strokeStyle = 'rgba(180, 155, 118, 0.48)';
              g.lineWidth = 2.5;
              g.beginPath(); g.arc(ix + iw * 0.5, iz + iw * 0.5, rInner * 0.72, 0, Math.PI * 2); g.stroke();
            } else {
              g.fillStyle = '#efe7d6';
              g.beginPath(); g.arc(ix + iw * 0.5, iz + iw * 0.5, 2.3 * S, 0, Math.PI * 2); g.fill();
            }
            g.restore();
          } else if (isDowntown) {
            g.fillStyle = '#dce4ee';
            rrect(g, ix, iz, iw, iw, ir);
            g.fill();
            g.fillStyle = '#f5f8fc';
            rrect(g, ix + 0.5 * S, iz + 0.5 * S, iw - 1.0 * S, iw - 1.0 * S, ir * 0.7);
            g.fill();
            g.strokeStyle = 'rgba(148, 163, 184, 0.38)';
            g.lineWidth = 2;
            rrect(g, ix + 1.4 * S, iz + 1.4 * S, iw - 2.8 * S, iw - 2.8 * S, ir * 0.5);
            g.stroke();
          } else {
            const lawnGrad = g.createLinearGradient(ix, iz, ix + iw, iz + iw);
            lawnGrad.addColorStop(0, '#7ce8a4');
            lawnGrad.addColorStop(1, '#52e0c4');
            g.fillStyle = lawnGrad;
            rrect(g, ix, iz, iw, iw, ir);
            g.fill();

            g.fillStyle = '#f4eee2';
            const patioPad = 1.1 * S;
            if ((bx + bz) % 2 === 0) {
              rrect(g, ix + patioPad, iz + patioPad, iw * 0.56, iw - patioPad * 2, ir * 0.6);
            } else {
              rrect(g, ix + patioPad, iz + patioPad, iw - patioPad * 2, iw * 0.56, ir * 0.6);
            }
            g.fill();
          }
        }
      }
    });
    map.minFilter = THREE.LinearMipmapLinearFilter;
    if (maxAniso) map.anisotropy = Math.min(8, maxAniso);

    // 2. Procedural PBR Roughness Map (512x512 linear)
    const roughnessMap = makeLinearCanvasTex(512, 512, (g, W, H) => {
      const S = W / WORLD;
      const toPx = v => (v + HALF_WORLD) * S;

      // Asphalt base roughness ~0.68
      g.fillStyle = 'rgb(174, 174, 174)';
      g.fillRect(0, 0, W, H);

      // Subtle glossy tire-polished sheen ribbons & organic rain-sheen patches along avenues
      for (let i = 0; i < ROAD_CENTERS.length; i++) {
        const p = toPx(ROAD_CENTERS[i]);
        g.fillStyle = 'rgba(108, 108, 108, 0.55)';
        g.fillRect(0, p - 1.75 * S, W, 0.9 * S);
        g.fillRect(0, p + 0.85 * S, W, 0.9 * S);
        g.fillRect(p - 1.75 * S, 0, 0.9 * S, H);
        g.fillRect(p + 0.85 * S, 0, 0.9 * S, H);
      }
      for (let k = 0; k < 20; k++) {
        const px = ((k * 3571) % W);
        const py = ((k * 6133) % H);
        const rad = 10 + (k % 5) * 5;
        const rg = g.createRadialGradient(px, py, 1, px, py, rad);
        rg.addColorStop(0, 'rgba(84, 84, 84, 0.52)');
        rg.addColorStop(1, 'rgba(174, 174, 174, 0)');
        g.fillStyle = rg;
        g.beginPath(); g.arc(px, py, rad, 0, Math.PI * 2); g.fill();
      }

      // Blocks: matte warm stone sidewalks + velvety matte parks
      for (let bx = 0; bx < 5; bx++) {
        for (let bz = 0; bz < 5; bz++) {
          const x0 = -HALF_WORLD + OUTER_ROAD + bx * BLOCK_STRIDE;
          const z0 = -HALF_WORLD + OUTER_ROAD + bz * BLOCK_STRIDE;
          const px = toPx(x0);
          const pz = toPx(z0);
          const bw = BLOCK_SIZE * S;
          const cr = 1.6 * S;

          // Matte sidewalk stone (~0.85)
          g.fillStyle = 'rgb(218, 218, 218)';
          rrect(g, px, pz, bw, bw, cr);
          g.fill();

          // Rougher mortar joints (~0.96)
          g.save();
          rrect(g, px, pz, bw, bw, cr);
          g.clip();
          g.strokeStyle = 'rgb(246, 246, 246)';
          g.lineWidth = 1.2;
          const tileStep = 2.65 * S;
          for (let t = tileStep; t < bw; t += tileStep) {
            g.beginPath(); g.moveTo(px + t, pz); g.lineTo(px + t, pz + bw); g.stroke();
            g.beginPath(); g.moveTo(px, pz + t); g.lineTo(px + bw, pz + t); g.stroke();
          }
          g.restore();

          // Inner block turf / courtyard roughness
          const pad = 2.05 * S;
          const isDowntown = (bx === 2 && (bz === 1 || bz === 3)) || (bz === 2 && (bx === 1 || bx === 3));
          g.fillStyle = isDowntown ? 'rgb(198, 198, 198)' : 'rgb(242, 242, 242)';
          rrect(g, px + pad, pz + pad, bw - pad * 2, bw - pad * 2, 1.0 * S);
          g.fill();
        }
      }
    }, maxAniso);

    // 3. Procedural PBR Bump Map (512x512 linear)
    const bumpMap = makeLinearCanvasTex(512, 512, (g, W, H) => {
      const S = W / WORLD;
      const toPx = v => (v + HALF_WORLD) * S;

      // Asphalt base height
      g.fillStyle = 'rgb(112, 112, 112)';
      g.fillRect(0, 0, W, H);

      // Asphalt fine aggregate micro-grain
      for (let i = 0; i < 2200; i++) {
        const x = (i * 4999) % W;
        const y = (i * 7823) % H;
        g.fillStyle = (i & 1) ? 'rgb(138, 138, 138)' : 'rgb(88, 88, 88)';
        g.fillRect(x, y, 2, 2);
      }

      // Raised sidewalk slabs & recessed stone seams
      for (let bx = 0; bx < 5; bx++) {
        for (let bz = 0; bz < 5; bz++) {
          const x0 = -HALF_WORLD + OUTER_ROAD + bx * BLOCK_STRIDE;
          const z0 = -HALF_WORLD + OUTER_ROAD + bz * BLOCK_STRIDE;
          const px = toPx(x0);
          const pz = toPx(z0);
          const bw = BLOCK_SIZE * S;
          const cr = 1.6 * S;

          // Raised sidewalk bevel
          g.fillStyle = 'rgb(214, 214, 214)';
          rrect(g, px, pz, bw, bw, cr);
          g.fill();

          // Recessed stone tile grooves
          g.save();
          rrect(g, px, pz, bw, bw, cr);
          g.clip();
          g.strokeStyle = 'rgb(84, 84, 84)';
          g.lineWidth = 1.5;
          const tileStep = 2.65 * S;
          for (let t = tileStep; t < bw; t += tileStep) {
            g.beginPath(); g.moveTo(px + t, pz); g.lineTo(px + t, pz + bw); g.stroke();
            g.beginPath(); g.moveTo(px, pz + t); g.lineTo(px + bw, pz + t); g.stroke();
          }
          g.restore();

          // Slightly recessed grass bed inside sidewalk frame
          const pad = 2.05 * S;
          g.fillStyle = 'rgb(172, 172, 172)';
          rrect(g, px + pad, pz + pad, bw - pad * 2, bw - pad * 2, 1.0 * S);
          g.fill();
        }
      }
    }, maxAniso);

    return { map, roughnessMap, bumpMap };
  }

  function createFacadePBRMaps() {
    const roughnessMap = makeLinearCanvasTex(256, 256, (g, W, H) => {
      g.scale(0.5, 0.5);
      g.fillStyle = 'rgb(225, 225, 225)';
      g.fillRect(0, 0, 512, 512);

      const floorH = 92;
      for (let f = 0; f < 4; f++) {
        const fy = 18 + f * floorH;
        g.fillStyle = 'rgb(194, 194, 194)';
        g.fillRect(0, fy + floorH - 12, 512, 8);
        for (let c = 0; c < 4; c++) {
          const wx = 34 + c * 114;
          const wy = fy + 10;
          g.fillStyle = 'rgb(22, 22, 22)';
          g.fillRect(wx, wy, 76, 62);
          g.fillStyle = 'rgb(205, 205, 205)';
          g.fillRect(wx + 36, wy, 4, 62);
          g.fillRect(wx, wy + 33, 76, 3);
        }
      }
      const gy = 392;
      g.fillStyle = 'rgb(24, 24, 24)';
      g.fillRect(46, gy + 36, 130, 84);
      g.fillRect(336, gy + 36, 130, 84);
      g.fillRect(216, gy + 44, 80, 56);
    }, 4);

    const bumpMap = makeLinearCanvasTex(256, 256, (g, W, H) => {
      g.scale(0.5, 0.5);
      g.fillStyle = 'rgb(142, 142, 142)';
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 800; i++) {
        const x = (i * 3187) % 512;
        const y = (i * 5419) % 512;
        g.fillStyle = (i & 1) ? 'rgb(154,154,154)' : 'rgb(130,130,130)';
        g.fillRect(x, y, 3, 3);
      }

      g.fillStyle = 'rgb(218, 218, 218)';
      g.fillRect(0, 0, 18, 512);
      g.fillRect(512 - 18, 0, 18, 512);

      const floorH = 92;
      for (let f = 0; f < 4; f++) {
        const fy = 18 + f * floorH;
        g.fillStyle = 'rgb(240, 240, 240)';
        g.fillRect(0, fy + floorH - 12, 512, 8);
        for (let c = 0; c < 4; c++) {
          const wx = 34 + c * 114;
          const wy = fy + 10;
          g.fillStyle = 'rgb(208, 208, 208)';
          g.fillRect(wx - 5, wy - 5, 86, 73);
          g.fillStyle = 'rgb(36, 36, 36)';
          g.fillRect(wx, wy, 76, 62);
          g.fillStyle = 'rgb(165, 165, 165)';
          g.fillRect(wx + 36, wy, 4, 62);
          g.fillRect(wx, wy + 33, 76, 3);
        }
      }
      const gy = 392;
      g.fillStyle = 'rgb(42, 42, 42)';
      g.fillRect(46, gy + 36, 130, 84);
      g.fillRect(336, gy + 36, 130, 84);
      g.fillRect(216, gy + 44, 80, 56);
    }, 4);

    return { roughnessMap, bumpMap };
  }

  function createFacadeTexture(theme) {
    const palettes = {
      coral:    { base: '#ff9688', top: '#ffb5a8', trim: '#fff7ed', winTop: '#7dd3fc', winBot: '#bae6fd', awningA: '#f43f5e', awningB: '#ffffff' },
      teal:     { base: '#48cae4', top: '#90e0ef', trim: '#f0fdfa', winTop: '#38bdf8', winBot: '#e0f2fe', awningA: '#0d9488', awningB: '#ffffff' },
      butter:   { base: '#ffd166', top: '#ffe49e', trim: '#fffbeb', winTop: '#60a5fa', winBot: '#dbeafe', awningA: '#f97316', awningB: '#fff7ed' },
      lavender: { base: '#b794f4', top: '#d6bcfa', trim: '#faf5ff', winTop: '#7dd3fc', winBot: '#e0f2fe', awningA: '#7c3aed', awningB: '#ffffff' },
      mint:     { base: '#a7f3d0', top: '#d1fae5', trim: '#ffffff', winTop: '#38bdf8', winBot: '#e0f2fe', awningA: '#10b981', awningB: '#ffffff' },
    };
    const p = palettes[theme] || palettes.coral;
    return makeCanvasTex(512, 512, (g, W, H) => {
      // Wall gradient
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, p.top);
      bg.addColorStop(1, p.base);
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      // Subtle vertical pilasters
      g.fillStyle = 'rgba(255,255,255,0.14)';
      g.fillRect(0, 0, 18, H);
      g.fillRect(W - 18, 0, 18, H);

      // 4 upper window floors + ground shopfront
      const floors = 4;
      const cols = 4;
      const floorH = 92;
      for (let f = 0; f < floors; f++) {
        const fy = 18 + f * floorH;
        // Floor cornice ledge
        g.fillStyle = p.trim;
        g.fillRect(0, fy + floorH - 12, W, 8);
        g.fillStyle = 'rgba(15,23,42,0.10)';
        g.fillRect(0, fy + floorH - 4, W, 4);

        for (let c = 0; c < cols; c++) {
          const wx = 34 + c * 114;
          const wy = fy + 10;
          const ww = 76;
          const wh = 62;

          // Recessed crisp cream window frame
          g.fillStyle = p.trim;
          g.fillRect(wx - 5, wy - 5, ww + 10, wh + 11);

          // Sky-reflecting glass
          const wg = g.createLinearGradient(wx, wy, wx + ww, wy + wh);
          wg.addColorStop(0, p.winTop);
          wg.addColorStop(0.55, p.winBot);
          wg.addColorStop(1, '#93c5fd');
          g.fillStyle = wg;
          g.fillRect(wx, wy, ww, wh);

          // Diagonal sun reflection stripe
          g.fillStyle = 'rgba(255, 255, 255, 0.45)';
          g.beginPath();
          g.moveTo(wx + 8, wy);
          g.lineTo(wx + 30, wy);
          g.lineTo(wx + 8, wy + 34);
          g.closePath();
          g.fill();

          // Mullion bar
          g.fillStyle = 'rgba(255,255,255,0.75)';
          g.fillRect(wx + ww * 0.5 - 2, wy, 4, wh);
          g.fillRect(wx, wy + wh * 0.54, ww, 3);
        }
      }

      // Ground floor base + striped awning + inviting glass entrance
      const gy = 392;
      g.fillStyle = 'rgba(15, 23, 42, 0.08)';
      g.fillRect(0, gy, W, H - gy);

      // Door & showcase windows
      g.fillStyle = p.trim;
      g.fillRect(36, gy + 26, W - 72, 94);
      g.fillStyle = '#38bdf8';
      g.fillRect(46, gy + 36, 130, 84);
      g.fillRect(336, gy + 36, 130, 84);
      g.fillStyle = '#1e293b';
      g.fillRect(204, gy + 34, 104, 86);
      g.fillStyle = '#7dd3fc';
      g.fillRect(216, gy + 44, 80, 56);

      // Crisp striped awning bar
      const stripes = 12;
      const sw = (W - 44) / stripes;
      for (let i = 0; i < stripes; i++) {
        g.fillStyle = (i % 2 === 0) ? p.awningA : p.awningB;
        g.fillRect(22 + i * sw, gy + 6, sw + 1, 24);
      }
    });
  }

  function createConeTexture() {
    return makeCanvasTex(128, 128, (g, W, H) => {
      g.fillStyle = '#ff6b2c';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffffff';
      g.fillRect(0, 34, W, 20);
      g.fillRect(0, 74, W, 18);
    });
  }

  function createStripedAwningTexture(c1, c2) {
    return makeCanvasTex(256, 128, (g, W, H) => {
      const n = 8;
      const sw = W / n;
      for (let i = 0; i < n; i++) {
        g.fillStyle = (i % 2 === 0) ? c1 : c2;
        g.fillRect(i * sw, 0, sw + 1, H);
      }
    });
  }

  function createClockFaceTexture() {
    return makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = '#fffbeb';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#334155';
      g.lineWidth = 14;
      g.beginPath(); g.arc(128, 128, 110, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.strokeStyle = '#1e293b';
        g.lineWidth = (i % 3 === 0) ? 8 : 4;
        g.beginPath();
        g.moveTo(128 + Math.cos(a) * 84, 128 + Math.sin(a) * 84);
        g.lineTo(128 + Math.cos(a) * 98, 128 + Math.sin(a) * 98);
        g.stroke();
      }
      // Hands
      g.strokeStyle = '#0f172a';
      g.lineWidth = 10;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 62); g.stroke();
      g.lineWidth = 7;
      g.beginPath(); g.moveTo(128, 128); g.lineTo(176, 146); g.stroke();
      g.fillStyle = '#f59e0b';
      g.beginPath(); g.arc(128, 128, 10, 0, Math.PI * 2); g.fill();
    });
  }

  function createHelipadTexture() {
    return makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = '#475569';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#facc15';
      g.lineWidth = 14;
      g.beginPath(); g.arc(128, 128, 92, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#ffffff';
      g.fillRect(86, 72, 22, 112);
      g.fillRect(148, 72, 22, 112);
      g.fillRect(86, 117, 84, 22);
    });
  }

  function createVortexTexture() {
    return makeCanvasTex(512, 512, (g, W, H) => {
      const cx = W * 0.5;
      const cy = H * 0.5;
      g.clearRect(0, 0, W, H);
      // Soft outer halo ring
      const rad = g.createRadialGradient(cx, cy, W * 0.2, cx, cy, W * 0.49);
      rad.addColorStop(0, 'rgba(0,0,0,0)');
      rad.addColorStop(0.62, 'rgba(124,58,237,0.18)');
      rad.addColorStop(0.86, 'rgba(56,189,248,0.68)');
      rad.addColorStop(1, 'rgba(56,189,248,0)');
      g.fillStyle = rad;
      g.beginPath(); g.arc(cx, cy, W * 0.49, 0, Math.PI * 2); g.fill();

      // Subtle spiral arms
      g.lineCap = 'round';
      for (let arm = 0; arm < 4; arm++) {
        const baseA = (arm * Math.PI) * 0.5;
        g.strokeStyle = arm % 2 === 0 ? 'rgba(167,139,250,0.58)' : 'rgba(56,189,248,0.55)';
        g.lineWidth = 10;
        g.beginPath();
        for (let t = 0; t <= 24; t++) {
          const f = t / 24;
          const r = W * (0.14 + f * 0.31);
          const a = baseA + f * 2.15;
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          if (t === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
      }
    });
  }

  // ===== SHARED GEOMETRIES & MATERIALS (60 FPS PERFORMANCE) =====
  let GEO = null;
  let MAT = null;

  function initSharedAssets() {
    if (GEO) return;

    texCache.coral = createFacadeTexture('coral');
    texCache.teal = createFacadeTexture('teal');
    texCache.butter = createFacadeTexture('butter');
    texCache.lavender = createFacadeTexture('lavender');
    texCache.mint = createFacadeTexture('mint');
    const facadePBR = createFacadePBRMaps();
    texCache.facadeRoughness = facadePBR.roughnessMap;
    texCache.facadeBump = facadePBR.bumpMap;
    texCache.contactAO = createContactAOTexture();
    texCache.cone = createConeTexture();
    texCache.awningCoral = createStripedAwningTexture('#ff6b6b', '#ffffff');
    texCache.awningTeal = createStripedAwningTexture('#14b8a6', '#ffffff');
    texCache.clockFace = createClockFaceTexture();
    texCache.helipad = createHelipadTexture();
    texCache.vortex = createVortexTexture();

    GEO = {
      box: new THREE.BoxGeometry(1, 1, 1),
      aoPlane: new THREE.PlaneGeometry(1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
      cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
      cylTaper: new THREE.CylinderGeometry(0.62, 1, 1, 12),
      cone: new THREE.ConeGeometry(1, 1, 14),
      cone4: new THREE.ConeGeometry(1, 1, 4),
      cone8: new THREE.ConeGeometry(1, 1, 8),
      sphere: new THREE.SphereGeometry(1, 14, 12),
      sphereLow: new THREE.SphereGeometry(1, 10, 8),
      dodeca: new THREE.DodecahedronGeometry(1, 0),
      octa: new THREE.OctahedronGeometry(1, 0),
      wheel: new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12),
      coin: new THREE.CylinderGeometry(0.32, 0.32, 0.1, 14),
      ringShock: new THREE.TorusGeometry(1, 0.12, 10, 40),
      holeAbyss: new THREE.CircleGeometry(1, 48),
      holeVortex: new THREE.CircleGeometry(0.98, 48),
      holeRim: new THREE.TorusGeometry(1.0, 0.088, 16, 48),
      holeRimOuter: new THREE.TorusGeometry(1.08, 0.032, 12, 48),
      holeAura: new THREE.RingGeometry(1.08, 1.44, 44),
    };
    GEO.aoPlane.rotateX(-Math.PI * 0.5);
    GEO.wheel.rotateZ(Math.PI * 0.5);
    GEO.coin.rotateX(Math.PI * 0.5);
    GEO.holeAbyss.rotateX(-Math.PI * 0.5);
    GEO.holeVortex.rotateX(-Math.PI * 0.5);
    GEO.holeRim.rotateX(-Math.PI * 0.5);
    GEO.holeRimOuter.rotateX(-Math.PI * 0.5);
    GEO.holeAura.rotateX(-Math.PI * 0.5);
    GEO.ringShock.rotateX(-Math.PI * 0.5);

    const std = (color, roughness, metalness, extra) => new THREE.MeshStandardMaterial(Object.assign({
      color,
      roughness: roughness ?? 0.55,
      metalness: metalness ?? 0.08,
      envMapIntensity: 1.0,
    }, extra || {}));

    const makeFacadeMat = map => new THREE.MeshStandardMaterial({
      map,
      roughnessMap: texCache.facadeRoughness,
      bumpMap: texCache.facadeBump,
      bumpScale: 0.14,
      roughness: 1.0,
      metalness: 0.16,
      envMapIntensity: 1.25,
    });

    MAT = {
      contactAO: new THREE.MeshBasicMaterial({
        map: texCache.contactAO,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      }),
      darkSlate: std('#334155', 0.62, 0.18, { envMapIntensity: 0.95 }),
      charcoal: std('#1e293b', 0.48, 0.26, { envMapIntensity: 1.05 }),
      tire: std('#1f2937', 0.85, 0.04, { envMapIntensity: 0.6 }),
      cream: std('#fefce8', 0.48, 0.05, { envMapIntensity: 0.95 }),
      stone: std('#e7e0d2', 0.78, 0.04, { envMapIntensity: 0.78 }),
      white: std('#ffffff', 0.36, 0.08, { envMapIntensity: 1.05 }),
      silver: std('#cbd5e1', 0.22, 0.76, { envMapIntensity: 1.35 }),
      glassDark: std('#1e3a5f', 0.1, 0.42, { envMapIntensity: 1.4 }),
      glassSky: std('#7dd3fc', 0.1, 0.32, { envMapIntensity: 1.4 }),
      water: std('#38bdf8', 0.08, 0.24, { emissive: '#0284c7', emissiveIntensity: 0.26, envMapIntensity: 1.45 }),

      coneStripe: new THREE.MeshStandardMaterial({ map: texCache.cone, roughness: 0.42, metalness: 0.06, envMapIntensity: 0.95 }),
      cherryRed: std('#ef4444', 0.24, 0.3, { envMapIntensity: 1.25 }),
      brass: std('#fbbf24', 0.2, 0.82, { envMapIntensity: 1.4 }),
      gold: std('#fbbf24', 0.18, 0.85, { emissive: '#f59e0b', emissiveIntensity: 0.52, envMapIntensity: 1.45 }),
      crystalViolet: std('#a855f7', 0.12, 0.28, { emissive: '#a855f7', emissiveIntensity: 1.35, envMapIntensity: 1.4 }),
      crystalCyan: std('#22d3ee', 0.12, 0.28, { emissive: '#06b6d4', emissiveIntensity: 1.45, envMapIntensity: 1.4 }),

      emerald: std('#10b981', 0.74, 0.03, { envMapIntensity: 0.75 }),
      mintLeaf: std('#34d399', 0.72, 0.03, { envMapIntensity: 0.75 }),
      limeLeaf: std('#4ade80', 0.72, 0.03, { envMapIntensity: 0.75 }),
      trunk: std('#925937', 0.86, 0.02, { envMapIntensity: 0.6 }),
      wood: std('#d99b52', 0.7, 0.04, { envMapIntensity: 0.75 }),
      tealBin: std('#0d9488', 0.34, 0.26, { envMapIntensity: 1.15 }),
      flowerPink: std('#fb7185', 0.48, 0.04, { envMapIntensity: 0.85 }),
      flowerYellow: std('#fde047', 0.48, 0.04, { envMapIntensity: 0.85 }),

      // HDR emissives (>1.0) bloom cleanly via bright-extract pass!
      bulbGlow: std('#fef3c7', 0.18, 0.05, { emissive: '#fde68a', emissiveIntensity: 1.65 }),
      awningCoral: new THREE.MeshStandardMaterial({ map: texCache.awningCoral, roughness: 0.56, metalness: 0.04, envMapIntensity: 0.85 }),
      awningTeal: new THREE.MeshStandardMaterial({ map: texCache.awningTeal, roughness: 0.56, metalness: 0.04, envMapIntensity: 0.85 }),

      // Lacquered glossy toy vehicle paint with crisp sky IBL reflections!
      taxiYellow: std('#facc15', 0.22, 0.35, { envMapIntensity: 1.35 }),
      icePink: std('#f472b6', 0.24, 0.32, { envMapIntensity: 1.3 }),
      waffle: std('#eab308', 0.72, 0.04, { envMapIntensity: 0.7 }),
      fireRed: std('#dc2626', 0.22, 0.35, { envMapIntensity: 1.35 }),
      beaconBlue: std('#3b82f6', 0.16, 0.2, { emissive: '#3b82f6', emissiveIntensity: 1.85 }),
      beaconRed: std('#ef4444', 0.16, 0.2, { emissive: '#ef4444', emissiveIntensity: 1.85 }),
      busTeal: std('#14b8a6', 0.22, 0.35, { envMapIntensity: 1.35 }),
      scooterMint: std('#5eead4', 0.22, 0.34, { envMapIntensity: 1.3 }),
      scooterCoral: std('#fb7185', 0.22, 0.34, { envMapIntensity: 1.3 }),

      roofTerra: std('#e07a5f', 0.66, 0.05, { envMapIntensity: 0.8 }),
      roofMint: std('#2dd4bf', 0.56, 0.08, { envMapIntensity: 0.9 }),
      roofSlate: std('#475569', 0.52, 0.18, { envMapIntensity: 1.0 }),
      roofLavender: std('#8b5cf6', 0.52, 0.12, { envMapIntensity: 0.95 }),

      bunGold: std('#f59e0b', 0.52, 0.05, { envMapIntensity: 0.85 }),
      patty: std('#78350f', 0.78, 0.04, { envMapIntensity: 0.65 }),
      cheese: std('#fde047', 0.42, 0.06, { envMapIntensity: 0.9 }),
      lettuce: std('#22c55e', 0.62, 0.04, { envMapIntensity: 0.75 }),
      tankSage: std('#4d7c5f', 0.46, 0.34, { envMapIntensity: 1.15 }),
      tankDark: std('#365341', 0.52, 0.38, { envMapIntensity: 1.1 }),

      facades: [
        makeFacadeMat(texCache.coral),
        makeFacadeMat(texCache.teal),
        makeFacadeMat(texCache.butter),
        makeFacadeMat(texCache.lavender),
        makeFacadeMat(texCache.mint),
      ],
      clockFace: new THREE.MeshStandardMaterial({ map: texCache.clockFace, roughness: 0.34, metalness: 0.08, envMapIntensity: 1.1 }),
      helipad: new THREE.MeshStandardMaterial({ map: texCache.helipad, roughness: 0.66, metalness: 0.12, envMapIntensity: 0.9 }),

      holeAbyss: new THREE.MeshBasicMaterial({ color: 0x04060e }),
      timeHalo: new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
      bossCrimson: std('#dc2626', 0.24, 0.48, { envMapIntensity: 1.35 }),
      bossDark: std('#1e293b', 0.34, 0.62, { envMapIntensity: 1.25 }),
      bossGold: std('#fbbf24', 0.18, 0.85, { emissive: '#d97706', emissiveIntensity: 0.32, envMapIntensity: 1.45 }),
      bossCore: std('#22d3ee', 0.12, 0.2, { emissive: '#22d3ee', emissiveIntensity: 2.35 }),
      bossVisor: std('#fde047', 0.12, 0.2, { emissive: '#fde047', emissiveIntensity: 2.2 }),
      bossFlash: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      bossShield: std('#fbbf24', 0.12, 0.72, { emissive: '#f97316', emissiveIntensity: 1.45, envMapIntensity: 1.4 }),
    };
  }

  // Helper to attach scaled & positioned child mesh quickly (used by articulated Mech Boss)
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

  // ===== PER-MATERIAL GEOMETRY MERGER + PROP TEMPLATE CACHE + OBJECT POOL =====
  const propTemplateCache = Object.create(null);
  const propPool = Object.create(null);

  const _m4 = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _scl = new THREE.Vector3();
  const _eul = new THREE.Euler();
  const _quat = new THREE.Quaternion();
  const _v3 = new THREE.Vector3();

  function mergeGeoEntries(entries) {
    let totalVerts = 0;
    let totalIndices = 0;
    for (let i = 0; i < entries.length; i++) {
      const g = entries[i].geo;
      totalVerts += g.attributes.position.count;
      totalIndices += g.index ? g.index.count : g.attributes.position.count;
    }

    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);
    const indices = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

    let vOff = 0;
    let iOff = 0;
    for (let e = 0; e < entries.length; e++) {
      const it = entries[e];
      _pos.set(it.px, it.py, it.pz);
      _scl.set(it.sx, it.sy, it.sz);
      _eul.set(it.rx, it.ry, it.rz);
      _quat.setFromEuler(_eul);
      _m4.compose(_pos, _quat, _scl);
      const invSx = it.sx !== 0 ? 1 / it.sx : 1;
      const invSy = it.sy !== 0 ? 1 / it.sy : 1;
      const invSz = it.sz !== 0 ? 1 / it.sz : 1;

      const g = it.geo;
      const pAttr = g.attributes.position;
      const nAttr = g.attributes.normal;
      const uAttr = g.attributes.uv;
      const cnt = pAttr.count;

      for (let k = 0; k < cnt; k++) {
        _v3.fromBufferAttribute(pAttr, k).applyMatrix4(_m4);
        const p3 = (vOff + k) * 3;
        positions[p3] = _v3.x;
        positions[p3 + 1] = _v3.y;
        positions[p3 + 2] = _v3.z;

        if (nAttr) {
          _v3.set(
            nAttr.getX(k) * invSx,
            nAttr.getY(k) * invSy,
            nAttr.getZ(k) * invSz
          ).applyQuaternion(_quat).normalize();
          normals[p3] = _v3.x;
          normals[p3 + 1] = _v3.y;
          normals[p3 + 2] = _v3.z;
        } else {
          normals[p3 + 1] = 1;
        }

        const u2 = (vOff + k) * 2;
        if (uAttr) {
          uvs[u2] = uAttr.getX(k);
          uvs[u2 + 1] = uAttr.getY(k);
        }
      }

      if (g.index) {
        const idxArr = g.index.array;
        for (let k = 0; k < idxArr.length; k++) {
          indices[iOff++] = idxArr[k] + vOff;
        }
      } else {
        for (let k = 0; k < cnt; k++) {
          indices[iOff++] = vOff + k;
        }
      }
      vOff += cnt;
    }

    const BaseGeo = Object.getPrototypeOf(GEO.box.constructor);
    const FloatAttr = GEO.box.attributes.position.constructor;
    const BaseAttr = Object.getPrototypeOf(FloatAttr);
    const merged = new BaseGeo();
    merged.setAttribute('position', new FloatAttr(positions, 3));
    merged.setAttribute('normal', new FloatAttr(normals, 3));
    merged.setAttribute('uv', new FloatAttr(uvs, 2));
    merged.setIndex(new BaseAttr(indices, 1));
    merged.computeBoundingSphere();
    return merged;
  }

  function getPropTemplate(type, variantIdx) {
    const vi = ((variantIdx | 0) % 6 + 6) % 6;
    const key = `${type}_${vi}`;
    if (propTemplateCache[key]) return propTemplateCache[key];

    const tier = PROP_CATALOG[type] ? PROP_CATALOG[type].tier : 1;
    // Shadow budget: ONLY Tier 3+ medium/large props cast shadows (Tier 1 & 2 castShadow = false!)
    const allowShadow = tier >= 3;

    const rawParts = [];
    let gemSpec = null;
    let isTimeClock = false;

    const push = (geo, mat, sx, sy, sz, px, py, pz, castShadow, rx, ry, rz) => {
      rawParts.push({
        geo,
        mat,
        sx,
        sy,
        sz,
        px: px || 0,
        py: py || 0,
        pz: pz || 0,
        castShadow: allowShadow && !!castShadow,
        rx: rx || 0,
        ry: ry || 0,
        rz: rz || 0,
      });
    };

    switch (type) {
      case 'cone': {
        push(GEO.box, MAT.darkSlate, 0.72, 0.12, 0.72, 0, 0.06, 0, false);
        push(GEO.cone, MAT.coneStripe, 0.34, 1.05, 0.34, 0, 0.62, 0, false);
        break;
      }
      case 'hydrant': {
        push(GEO.cyl, MAT.cherryRed, 0.28, 0.85, 0.28, 0, 0.44, 0, false);
        push(GEO.cyl, MAT.cherryRed, 0.34, 0.12, 0.34, 0, 0.82, 0, false);
        push(GEO.sphereLow, MAT.cherryRed, 0.27, 0.22, 0.27, 0, 0.92, 0, false);
        push(GEO.cyl, MAT.brass, 0.11, 0.72, 0.11, 0, 0.56, 0, false, 0, 0, Math.PI * 0.5);
        push(GEO.cyl, MAT.brass, 0.1, 0.16, 0.1, 0, 1.12, 0, false);
        break;
      }
      case 'trashcan': {
        push(GEO.cyl, MAT.tealBin, 0.36, 0.86, 0.36, 0, 0.43, 0, false);
        push(GEO.sphereLow, MAT.silver, 0.37, 0.34, 0.37, 0, 0.86, 0, false);
        push(GEO.box, MAT.charcoal, 0.24, 0.14, 0.12, 0, 0.94, 0.33, false);
        break;
      }
      case 'bush': {
        const m1 = vi % 2 === 0 ? MAT.emerald : MAT.mintLeaf;
        const m2 = vi % 2 === 0 ? MAT.mintLeaf : MAT.limeLeaf;
        push(GEO.dodeca, m1, 0.66, 0.56, 0.62, 0, 0.48, 0, false);
        push(GEO.dodeca, m2, 0.52, 0.46, 0.50, 0.46, 0.38, 0.14, false);
        push(GEO.dodeca, m2, 0.48, 0.42, 0.48, -0.44, 0.36, -0.1, false);
        const fl = vi % 2 === 0 ? MAT.flowerPink : MAT.flowerYellow;
        push(GEO.sphereLow, fl, 0.14, 0.14, 0.14, 0.18, 0.84, 0.28, false);
        push(GEO.sphereLow, fl, 0.12, 0.12, 0.12, -0.26, 0.72, 0.26, false);
        break;
      }
      case 'bench': {
        push(GEO.box, MAT.wood, 1.85, 0.12, 0.56, 0, 0.52, 0, false);
        push(GEO.box, MAT.wood, 1.85, 0.36, 0.1, 0, 0.84, -0.24, false, -0.16, 0, 0);
        push(GEO.box, MAT.darkSlate, 0.12, 0.52, 0.52, -0.72, 0.26, 0, false);
        push(GEO.box, MAT.darkSlate, 0.12, 0.52, 0.52, 0.72, 0.26, 0, false);
        break;
      }
      case 'timeclock': {
        isTimeClock = true;
        // Pedestal ring base on street
        push(GEO.cyl8, MAT.gold, 1.05, 0.16, 1.05, 0, 0.08, 0, false);
        break;
      }
      case 'planter': {
        push(GEO.box, MAT.stone, 1.9, 0.56, 0.92, 0, 0.28, 0, false);
        push(GEO.box, MAT.emerald, 1.65, 0.36, 0.68, 0, 0.62, 0, false);
        push(GEO.sphereLow, MAT.flowerPink, 0.22, 0.22, 0.22, -0.52, 0.88, 0.06, false);
        push(GEO.sphereLow, MAT.flowerYellow, 0.22, 0.22, 0.22, 0.0, 0.92, -0.05, false);
        push(GEO.sphereLow, MAT.flowerPink, 0.22, 0.22, 0.22, 0.52, 0.88, 0.08, false);
        break;
      }
      case 'lamp': {
        push(GEO.cyl, MAT.darkSlate, 0.26, 0.32, 0.26, 0, 0.16, 0, false);
        push(GEO.cylTaper, MAT.darkSlate, 0.12, 3.6, 0.12, 0, 2.0, 0, false);
        push(GEO.box, MAT.darkSlate, 0.9, 0.12, 0.12, 0.38, 3.74, 0, false);
        push(GEO.sphereLow, MAT.bulbGlow, 0.32, 0.32, 0.32, 0.78, 3.55, 0, false);
        break;
      }
      case 'umbrella': {
        push(GEO.cyl, MAT.white, 0.75, 0.1, 0.75, 0, 0.85, 0, false);
        push(GEO.cyl, MAT.silver, 0.07, 2.3, 0.07, 0, 1.15, 0, false);
        const aMat = vi % 2 === 0 ? MAT.awningCoral : MAT.awningTeal;
        push(GEO.cone8, aMat, 1.5, 0.65, 1.5, 0, 2.38, 0, false);
        push(GEO.sphereLow, MAT.white, 0.14, 0.14, 0.14, 0, 2.74, 0, false);
        break;
      }
      case 'scooter': {
        const bodyMat = vi % 2 === 0 ? MAT.scooterMint : MAT.scooterCoral;
        push(GEO.box, bodyMat, 0.64, 0.42, 1.55, 0, 0.56, 0, false);
        push(GEO.box, bodyMat, 0.56, 0.74, 0.24, 0, 0.94, 0.58, false, -0.18, 0, 0);
        push(GEO.box, MAT.charcoal, 0.52, 0.18, 0.62, 0, 0.84, -0.14, false);
        push(GEO.box, MAT.cream, 0.54, 0.46, 0.52, 0, 1.04, -0.66, false);
        push(GEO.box, MAT.silver, 0.78, 0.08, 0.08, 0, 1.3, 0.56, false);
        push(GEO.wheel, MAT.tire, 0.85, 0.85, 0.85, 0, 0.31, 0.56, false);
        push(GEO.wheel, MAT.tire, 0.85, 0.85, 0.85, 0, 0.31, -0.56, false);
        break;
      }
      case 'tree': {
        push(GEO.cylTaper, MAT.trunk, 0.38, 1.85, 0.38, 0, 0.92, 0, false);
        const c1 = vi % 2 === 0 ? MAT.emerald : MAT.mintLeaf;
        const c2 = vi % 2 === 0 ? MAT.limeLeaf : MAT.emerald;
        push(GEO.sphere, c1, 1.18, 1.05, 1.18, 0, 2.38, 0, false);
        push(GEO.sphere, c2, 0.92, 0.85, 0.92, 0.68, 2.02, 0.34, false);
        push(GEO.sphere, c2, 0.88, 0.82, 0.88, -0.64, 2.08, -0.28, false);
        push(GEO.sphere, MAT.limeLeaf, 0.72, 0.68, 0.72, 0.12, 3.16, -0.1, false);
        break;
      }
      case 'minivault': {
        push(GEO.box, MAT.gold, 1.55, 1.05, 1.15, 0, 0.52, 0, false);
        push(GEO.box, MAT.charcoal, 1.62, 0.16, 1.22, 0, 0.76, 0, false);
        gemSpec = { mat: MAT.crystalViolet, sx: 0.42, sy: 0.56, sz: 0.42, py: 1.48 };
        break;
      }
      case 'taxi': {
        push(GEO.box, MAT.taxiYellow, 1.62, 0.62, 3.35, 0, 0.62, 0, true);
        push(GEO.box, MAT.taxiYellow, 1.44, 0.58, 1.65, 0, 1.18, -0.1, true);
        push(GEO.box, MAT.glassDark, 1.48, 0.42, 1.42, 0, 1.18, -0.1, false);
        push(GEO.box, MAT.white, 0.58, 0.22, 0.34, 0, 1.56, -0.08, false);
        push(GEO.box, MAT.bulbGlow, 0.32, 0.2, 0.1, -0.5, 0.64, 1.66, false);
        push(GEO.box, MAT.bulbGlow, 0.32, 0.2, 0.1, 0.5, 0.64, 1.66, false);
        push(GEO.wheel, MAT.tire, 1, 1, 1, -0.82, 0.36, 1.02, false);
        push(GEO.wheel, MAT.tire, 1, 1, 1, 0.82, 0.36, 1.02, false);
        push(GEO.wheel, MAT.tire, 1, 1, 1, -0.82, 0.36, -1.02, false);
        push(GEO.wheel, MAT.tire, 1, 1, 1, 0.82, 0.36, -1.02, false);
        break;
      }
      case 'icecream': {
        push(GEO.box, MAT.cream, 1.72, 1.38, 3.45, 0, 1.02, 0, true);
        push(GEO.box, MAT.icePink, 1.76, 0.56, 3.48, 0, 0.64, 0, false);
        push(GEO.box, MAT.glassSky, 1.52, 0.54, 0.12, 0, 1.24, 1.72, false);
        push(GEO.box, MAT.awningCoral, 0.14, 0.28, 1.4, 0.9, 1.45, -0.2, false, 0, 0, -0.35);
        push(GEO.cone, MAT.waffle, 0.42, 0.95, 0.42, 0, 2.02, -0.25, false, Math.PI, 0, 0.14);
        push(GEO.sphere, MAT.icePink, 0.5, 0.48, 0.5, -0.06, 2.58, -0.25, false);
        push(GEO.sphere, MAT.white, 0.34, 0.32, 0.34, -0.08, 2.98, -0.25, false);
        push(GEO.wheel, MAT.tire, 1.05, 1.05, 1.05, -0.88, 0.38, 1.08, false);
        push(GEO.wheel, MAT.tire, 1.05, 1.05, 1.05, 0.88, 0.38, 1.08, false);
        push(GEO.wheel, MAT.tire, 1.05, 1.05, 1.05, -0.88, 0.38, -1.08, false);
        push(GEO.wheel, MAT.tire, 1.05, 1.05, 1.05, 0.88, 0.38, -1.08, false);
        break;
      }
      case 'firetruck': {
        push(GEO.box, MAT.fireRed, 1.9, 1.38, 4.45, 0, 1.08, 0, true);
        push(GEO.box, MAT.white, 1.94, 0.22, 4.48, 0, 0.86, 0, false);
        push(GEO.box, MAT.glassDark, 1.66, 0.52, 0.12, 0, 1.32, 2.22, false);
        push(GEO.box, MAT.silver, 1.98, 0.24, 0.22, 0, 0.56, 2.24, false);
        push(GEO.box, MAT.white, 0.72, 0.22, 3.0, 0, 1.92, -0.45, false, 0.12, 0, 0);
        push(GEO.box, MAT.beaconRed, 0.34, 0.22, 0.26, -0.45, 1.88, 1.55, false);
        push(GEO.box, MAT.beaconBlue, 0.34, 0.22, 0.26, 0.45, 1.88, 1.55, false);
        for (const wz of [1.45, -0.55, -1.52]) {
          push(GEO.wheel, MAT.tire, 1.15, 1.15, 1.15, -0.98, 0.42, wz, false);
          push(GEO.wheel, MAT.tire, 1.15, 1.15, 1.15, 0.98, 0.42, wz, false);
        }
        break;
      }
      case 'bus': {
        push(GEO.box, MAT.busTeal, 1.95, 1.66, 5.2, 0, 1.24, 0, true);
        push(GEO.box, MAT.cream, 1.98, 0.34, 5.22, 0, 1.92, 0, false);
        push(GEO.box, MAT.glassDark, 2.0, 0.62, 4.4, 0, 1.44, 0.15, false);
        push(GEO.box, MAT.white, 0.9, 0.2, 0.9, 0, 2.18, 0.6, false);
        push(GEO.box, MAT.white, 0.9, 0.2, 0.9, 0, 2.18, -0.9, false);
        for (const wz of [1.65, -1.65]) {
          push(GEO.wheel, MAT.tire, 1.18, 1.18, 1.18, -1.0, 0.42, wz, false);
          push(GEO.wheel, MAT.tire, 1.18, 1.18, 1.18, 1.0, 0.42, wz, false);
        }
        break;
      }
      case 'fountain': {
        push(GEO.cyl8, MAT.stone, 2.55, 0.62, 2.55, 0, 0.31, 0, true);
        push(GEO.cyl8, MAT.water, 2.25, 0.14, 2.25, 0, 0.62, 0, false);
        push(GEO.cyl8, MAT.stone, 0.65, 1.4, 0.65, 0, 1.15, 0, true);
        push(GEO.cyl8, MAT.stone, 1.25, 0.34, 1.25, 0, 1.85, 0, true);
        push(GEO.sphere, MAT.water, 0.46, 0.66, 0.46, 0, 2.38, 0, false);
        break;
      }
      case 'townhouse': {
        const facMat = MAT.facades[vi % MAT.facades.length];
        const roofMat = [MAT.roofTerra, MAT.roofMint, MAT.roofLavender, MAT.roofSlate][vi % 4];
        const h = 4.4 + (vi % 3) * 0.6;
        push(GEO.box, facMat, 4.6, h, 4.2, 0, h * 0.5, 0, true);
        push(GEO.cone4, roofMat, 3.65, 2.1, 3.65, 0, h + 1.02, 0, true, 0, Math.PI * 0.25, 0);
        push(GEO.box, MAT.stone, 0.62, 1.4, 0.62, 1.15, h + 1.15, -0.7, false);
        push(GEO.box, vi % 2 === 0 ? MAT.awningCoral : MAT.awningTeal, 3.2, 0.24, 0.9, 0, 1.45, 2.32, false, 0.28, 0, 0);
        break;
      }
      case 'burger': {
        push(GEO.box, MAT.facades[0], 4.8, 3.6, 4.4, 0, 1.8, 0, true);
        push(GEO.box, MAT.cream, 5.1, 0.34, 4.7, 0, 3.74, 0, false);
        push(GEO.box, MAT.awningCoral, 4.0, 0.28, 1.0, 0, 1.5, 2.45, false, 0.28, 0, 0);
        const by = 4.2;
        push(GEO.cyl, MAT.bunGold, 1.48, 0.38, 1.48, 0, by, 0, true);
        push(GEO.cyl, MAT.patty, 1.56, 0.36, 1.56, 0, by + 0.38, 0, false);
        push(GEO.box, MAT.cheese, 2.4, 0.12, 2.4, 0, by + 0.6, 0, false, 0, 0.4, 0);
        push(GEO.cyl8, MAT.lettuce, 1.62, 0.16, 1.62, 0, by + 0.72, 0, false);
        push(GEO.sphere, MAT.bunGold, 1.48, 0.85, 1.48, 0, by + 0.92, 0, true);
        break;
      }
      case 'tank': {
        push(GEO.box, MAT.tankSage, 2.8, 0.95, 4.2, 0, 0.82, 0, true);
        push(GEO.box, MAT.charcoal, 0.65, 0.84, 4.5, -1.55, 0.46, 0, true);
        push(GEO.box, MAT.charcoal, 0.65, 0.84, 4.5, 1.55, 0.46, 0, true);
        push(GEO.cyl8, MAT.tankDark, 1.25, 0.78, 1.25, 0, 1.64, -0.25, true);
        push(GEO.cyl, MAT.tankDark, 0.2, 2.75, 0.2, 0, 1.72, 1.55, false, Math.PI * 0.5, 0, 0);
        push(GEO.cyl, MAT.charcoal, 0.28, 0.38, 0.28, 0, 1.72, 2.88, false, Math.PI * 0.5, 0, 0);
        break;
      }
      case 'vaultchest': {
        push(GEO.box, MAT.gold, 3.6, 2.5, 2.8, 0, 1.25, 0, true);
        push(GEO.box, MAT.charcoal, 3.74, 0.28, 2.94, 0, 1.82, 0, false);
        push(GEO.box, MAT.charcoal, 0.42, 2.56, 2.94, -1.1, 1.25, 0, false);
        push(GEO.box, MAT.charcoal, 0.42, 2.56, 2.94, 1.1, 1.25, 0, false);
        gemSpec = { mat: MAT.crystalCyan, sx: 0.9, sy: 1.25, sz: 0.9, py: 3.45 };
        break;
      }
      case 'skyscraper': {
        const facMat = MAT.facades[vi % MAT.facades.length];
        const h1 = 8.4 + (vi % 3) * 1.4;
        const h2 = 4.2 + (vi % 2) * 1.2;
        push(GEO.box, facMat, 6.4, h1, 6.4, 0, h1 * 0.5, 0, true);
        push(GEO.box, MAT.white, 6.75, 0.36, 6.75, 0, h1 + 0.14, 0, false);
        push(GEO.box, facMat, 4.7, h2, 4.7, 0, h1 + h2 * 0.5 + 0.2, 0, true);
        push(GEO.box, MAT.white, 5.0, 0.32, 5.0, 0, h1 + h2 + 0.34, 0, false);

        const topY = h1 + h2 + 0.5;
        if (vi % 3 === 0) {
          push(GEO.box, MAT.helipad, 3.8, 0.18, 3.8, 0, topY + 0.08, 0, false);
        } else if (vi % 3 === 1) {
          push(GEO.box, facMat, 2.8, 2.0, 2.8, 0, topY + 1.0, 0, true);
          push(GEO.cylTaper, MAT.silver, 0.22, 3.2, 0.22, 0, topY + 3.4, 0, false);
          push(GEO.sphereLow, MAT.beaconRed, 0.26, 0.26, 0.26, 0, topY + 5.05, 0, false);
        } else {
          push(GEO.cyl, MAT.wood, 0.85, 1.35, 0.85, -0.95, topY + 1.2, -0.7, false);
          push(GEO.cone, MAT.roofSlate, 0.96, 0.65, 0.96, -0.95, topY + 2.2, -0.7, false);
          push(GEO.box, MAT.silver, 1.25, 0.75, 1.25, 1.0, topY + 0.4, 0.8, false);
        }
        break;
      }
      case 'clocktower': {
        push(GEO.box, MAT.facades[2], 5.0, 9.6, 5.0, 0, 4.8, 0, true);
        push(GEO.box, MAT.stone, 5.45, 0.45, 5.45, 0, 9.75, 0, false);
        push(GEO.box, MAT.cream, 4.3, 3.6, 4.3, 0, 11.75, 0, true);
        push(GEO.box, MAT.clockFace, 2.8, 2.8, 0.14, 0, 11.8, 2.18, false);
        push(GEO.box, MAT.clockFace, 2.8, 2.8, 0.14, 0, 11.8, -2.18, false);
        push(GEO.box, MAT.clockFace, 0.14, 2.8, 2.8, 2.18, 11.8, 0, false);
        push(GEO.box, MAT.clockFace, 0.14, 2.8, 2.8, -2.18, 11.8, 0, false);
        push(GEO.cone4, MAT.roofSlate, 3.25, 4.2, 3.25, 0, 15.65, 0, true, 0, Math.PI * 0.25, 0);
        push(GEO.sphereLow, MAT.gold, 0.46, 0.46, 0.46, 0, 17.85, 0, false);
        break;
      }
    }

    // Group static parts by material -> single merged BufferGeometry per material!
    const matMap = new Map();
    for (let i = 0; i < rawParts.length; i++) {
      const rp = rawParts[i];
      let bucket = matMap.get(rp.mat);
      if (!bucket) {
        bucket = { mat: rp.mat, castShadow: false, entries: [] };
        matMap.set(rp.mat, bucket);
      }
      if (rp.castShadow) bucket.castShadow = true;
      bucket.entries.push(rp);
    }

    const meshes = [];
    matMap.forEach(bucket => {
      meshes.push({
        geo: mergeGeoEntries(bucket.entries),
        mat: bucket.mat,
        castShadow: bucket.castShadow,
      });
    });

    // Time clock spinning sub-geometries (merged once)
    let clockGoldGeo = null;
    let clockFaceGeo = null;
    if (isTimeClock) {
      clockGoldGeo = mergeGeoEntries([
        { geo: GEO.cyl, sx: 1.05, sy: 0.44, sz: 1.05, px: 0, py: 0, pz: 0, rx: Math.PI * 0.5, ry: 0, rz: 0 },
        { geo: GEO.sphereLow, sx: 0.34, sy: 0.30, sz: 0.30, px: -0.78, py: 0.88, pz: 0, rx: 0, ry: 0, rz: 0.45 },
        { geo: GEO.sphereLow, sx: 0.34, sy: 0.30, sz: 0.30, px: 0.78, py: 0.88, pz: 0, rx: 0, ry: 0, rz: -0.45 },
        { geo: GEO.cyl8, sx: 0.14, sy: 0.35, sz: 0.14, px: 0, py: 1.15, pz: 0, rx: 0, ry: 0, rz: 0 },
      ]);
      clockFaceGeo = mergeGeoEntries([
        { geo: GEO.cyl, sx: 0.88, sy: 0.48, sz: 0.88, px: 0, py: 0, pz: 0, rx: Math.PI * 0.5, ry: 0, rz: 0 },
      ]);
    }

    // Contact AO only on Tier 4 & 5 large buildings/tanks to stay well under draw budget
    const aoSizes = {
      townhouse: [6.1, 5.7],
      burger: [6.3, 5.9],
      tank: [4.6, 5.6],
      vaultchest: [4.9, 4.1],
      skyscraper: [8.4, 8.4],
      clocktower: [6.8, 6.8],
    };

    const tpl = {
      key,
      meshes,
      gemSpec,
      isTimeClock,
      clockGoldGeo,
      clockFaceGeo,
      aoDim: aoSizes[type] || null,
    };
    propTemplateCache[key] = tpl;
    return tpl;
  }

  function buildPropMesh(type, variantIdx) {
    const tpl = getPropTemplate(type, variantIdx);
    const g = new THREE.Group();
    g.userData.poolKey = tpl.key;

    for (let i = 0; i < tpl.meshes.length; i++) {
      const spec = tpl.meshes[i];
      const m = new THREE.Mesh(spec.geo, spec.mat);
      m.castShadow = spec.castShadow;
      m.receiveShadow = true;
      g.add(m);
    }

    if (tpl.gemSpec) {
      const gs = tpl.gemSpec;
      const gem = new THREE.Mesh(GEO.octa, gs.mat);
      gem.scale.set(gs.sx, gs.sy, gs.sz);
      gem.position.set(0, gs.py, 0);
      gem.castShadow = false;
      gem.receiveShadow = false;
      g.add(gem);
      g.userData.gem = gem;
    }

    if (tpl.isTimeClock) {
      const clockSpin = new THREE.Group();
      clockSpin.position.set(0, 1.45, 0);
      const body = new THREE.Mesh(tpl.clockGoldGeo, MAT.gold);
      body.castShadow = false;
      body.receiveShadow = false;
      clockSpin.add(body);
      const dial = new THREE.Mesh(tpl.clockFaceGeo, MAT.clockFace);
      dial.castShadow = false;
      dial.receiveShadow = false;
      clockSpin.add(dial);
      g.add(clockSpin);
      g.userData.clockSpin = clockSpin;

      // Glowing XZ halo ring (pre-rotated flat on XZ, spins around rotation.y)
      const halo = new THREE.Mesh(GEO.holeRimOuter, MAT.timeHalo);
      halo.position.set(0, 0.14, 0);
      halo.scale.set(1.42, 1, 1.42);
      halo.castShadow = false;
      halo.receiveShadow = false;
      g.add(halo);
      g.userData.clockHalo = halo;
    }

    if (tpl.aoDim) {
      const ao = new THREE.Mesh(GEO.aoPlane, MAT.contactAO);
      ao.scale.set(tpl.aoDim[0], 1, tpl.aoDim[1]);
      ao.position.y = 0.022;
      ao.renderOrder = 1;
      ao.castShadow = false;
      g.add(ao);
    }

    return g;
  }

  function acquirePropMesh(type, variantIdx) {
    const vi = ((variantIdx | 0) % 6 + 6) % 6;
    const key = `${type}_${vi}`;
    const bucket = propPool[key];
    if (bucket && bucket.length > 0) {
      const m = bucket.pop();
      m.visible = true;
      m.scale.set(1, 1, 1);
      m.rotation.set(0, 0, 0);
      m.position.set(0, 0, 0);
      return m;
    }
    return buildPropMesh(type, vi);
  }

  function releasePropMesh(mesh) {
    if (!mesh) return;
    if (mesh.parent) mesh.parent.remove(mesh);
    mesh.visible = false;
    const key = mesh.userData && mesh.userData.poolKey;
    if (!key) return;
    let bucket = propPool[key];
    if (!bucket) bucket = propPool[key] = [];
    if (bucket.length < 48) bucket.push(mesh);
  }

  // ===== 3D BLACK HOLE BUILDER =====
  function buildHoleMesh(isPlayer, primaryHex, glowHex) {
    const group = new THREE.Group();

    // Pitch-black abyss disc (writes depth at y=0.045 -> naturally clips sinking 3D buildings!)
    const abyss = new THREE.Mesh(GEO.holeAbyss, MAT.holeAbyss);
    abyss.position.y = 0.045;
    abyss.renderOrder = 2;
    group.add(abyss);

    // Subtle glowing vortex swirl disc
    const vortexMat = new THREE.MeshBasicMaterial({
      map: texCache.vortex,
      color: isPlayer ? 0xffffff : glowHex,
      transparent: true,
      opacity: isPlayer ? 0.85 : 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const vortex = new THREE.Mesh(GEO.holeVortex, vortexMat);
    vortex.position.y = 0.06;
    vortex.renderOrder = 3;
    group.add(vortex);

    // Sleek glossy metallic beveled 3D Torus Rim (catches PMREM sky reflections + HDR bloom!)
    const rimMat = new THREE.MeshStandardMaterial({
      color: primaryHex,
      emissive: glowHex,
      emissiveIntensity: isPlayer ? 1.32 : 1.05,
      roughness: 0.16,
      metalness: 0.56,
      envMapIntensity: 1.35,
    });
    const rim = new THREE.Mesh(GEO.holeRim, rimMat);
    rim.position.y = 0.075;
    group.add(rim);

    // Thin outer luminous neon lip
    const outerMat = new THREE.MeshBasicMaterial({
      color: glowHex,
      transparent: true,
      opacity: 0.88,
    });
    const outerRim = new THREE.Mesh(GEO.holeRimOuter, outerMat);
    outerRim.position.y = 0.068;
    group.add(outerRim);

    // Soft subtle gravity aura ring on street
    const auraMat = new THREE.MeshBasicMaterial({
      color: glowHex,
      transparent: true,
      opacity: isPlayer ? 0.22 : 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const aura = new THREE.Mesh(GEO.holeAura, auraMat);
    aura.position.y = 0.032;
    group.add(aura);

    return { group, vortex, vortexMat, rimMat, outerMat, aura, auraMat };
  }

  // ===== ARTICULATED 3D GIANT CRIMSON-GOLD MECH BOSS =====
  function buildMechBoss() {
    const root = new THREE.Group();
    const hitMeshes = [];

    function track(mesh) {
      mesh.userData.origMat = mesh.material;
      hitMeshes.push(mesh);
      return mesh;
    }

    // Left & Right Articulated Legs
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-2.9, 0, 0);
    track(addPart(leftLeg, GEO.box, MAT.bossDark, 2.4, 1.1, 3.6, 0, 0.55, 0.45, true));
    track(addPart(leftLeg, GEO.box, MAT.bossGold, 2.5, 0.32, 3.7, 0, 0.22, 0.45, false));
    track(addPart(leftLeg, GEO.box, MAT.bossCrimson, 1.9, 3.6, 2.1, 0, 2.8, 0, true));
    track(addPart(leftLeg, GEO.box, MAT.bossGold, 2.05, 0.85, 2.25, 0, 4.55, 0.25, true));
    track(addPart(leftLeg, GEO.box, MAT.bossDark, 1.75, 2.6, 1.85, 0, 5.9, 0, true));
    root.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(2.9, 0, 0);
    track(addPart(rightLeg, GEO.box, MAT.bossDark, 2.4, 1.1, 3.6, 0, 0.55, 0.45, true));
    track(addPart(rightLeg, GEO.box, MAT.bossGold, 2.5, 0.32, 3.7, 0, 0.22, 0.45, false));
    track(addPart(rightLeg, GEO.box, MAT.bossCrimson, 1.9, 3.6, 2.1, 0, 2.8, 0, true));
    track(addPart(rightLeg, GEO.box, MAT.bossGold, 2.05, 0.85, 2.25, 0, 4.55, 0.25, true));
    track(addPart(rightLeg, GEO.box, MAT.bossDark, 1.75, 2.6, 1.85, 0, 5.9, 0, true));
    root.add(rightLeg);

    // Upper Torso Group (breathes & recoils on hit)
    const torso = new THREE.Group();
    torso.position.set(0, 7.2, 0);
    root.add(torso);

    // Pelvis & armored chest
    track(addPart(torso, GEO.box, MAT.bossDark, 6.2, 1.7, 3.6, 0, 0.4, 0, true));
    track(addPart(torso, GEO.box, MAT.bossGold, 2.0, 1.35, 3.85, 0, 0.4, 0.2, false));
    track(addPart(torso, GEO.box, MAT.bossCrimson, 7.6, 5.2, 4.6, 0, 3.6, 0, true));
    track(addPart(torso, GEO.box, MAT.bossGold, 7.9, 0.65, 4.85, 0, 5.7, 0, false));
    track(addPart(torso, GEO.box, MAT.bossDark, 5.4, 3.6, 0.7, 0, 3.6, 2.15, false));

    // Glowing Cyan Reactor Core
    const core = addPart(torso, GEO.sphere, MAT.bossCore, 1.32, 1.32, 0.9, 0, 3.6, 2.38, false);
    track(addPart(torso, GEO.holeRim, MAT.bossGold, 1.42, 1.42, 1.42, 0, 3.6, 2.55, false, Math.PI * 0.5, 0, 0));

    // Broad Shoulder Pauldrons
    track(addPart(torso, GEO.box, MAT.bossCrimson, 3.2, 2.8, 3.6, -5.2, 5.4, 0, true, 0, 0, 0.16));
    track(addPart(torso, GEO.box, MAT.bossGold, 3.4, 0.55, 3.8, -5.2, 6.65, 0, false, 0, 0, 0.16));
    track(addPart(torso, GEO.box, MAT.bossCrimson, 3.2, 2.8, 3.6, 5.2, 5.4, 0, true, 0, 0, -0.16));
    track(addPart(torso, GEO.box, MAT.bossGold, 3.4, 0.55, 3.8, 5.2, 6.65, 0, false, 0, 0, -0.16));

    // Dual Articulated Cannon Arms
    const leftArm = new THREE.Group();
    leftArm.position.set(-5.6, 3.9, 0.3);
    track(addPart(leftArm, GEO.box, MAT.bossDark, 1.7, 3.2, 1.7, 0, -1.2, 0, true));
    track(addPart(leftArm, GEO.box, MAT.bossCrimson, 2.1, 2.1, 3.8, 0, -2.5, 1.4, true));
    track(addPart(leftArm, GEO.cyl, MAT.bossDark, 0.42, 2.2, 0.42, -0.45, -2.5, 3.8, true, Math.PI * 0.5, 0, 0));
    track(addPart(leftArm, GEO.cyl, MAT.bossDark, 0.42, 2.2, 0.42, 0.45, -2.5, 3.8, true, Math.PI * 0.5, 0, 0));
    torso.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(5.6, 3.9, 0.3);
    track(addPart(rightArm, GEO.box, MAT.bossDark, 1.7, 3.2, 1.7, 0, -1.2, 0, true));
    track(addPart(rightArm, GEO.box, MAT.bossCrimson, 2.1, 2.1, 3.8, 0, -2.5, 1.4, true));
    track(addPart(rightArm, GEO.cyl, MAT.bossDark, 0.42, 2.2, 0.42, -0.45, -2.5, 3.8, true, Math.PI * 0.5, 0, 0));
    track(addPart(rightArm, GEO.cyl, MAT.bossDark, 0.42, 2.2, 0.42, 0.45, -2.5, 3.8, true, Math.PI * 0.5, 0, 0));
    torso.add(rightArm);

    // Armored Mech Head + Glowing Yellow Visor + Crest
    const head = new THREE.Group();
    head.position.set(0, 6.6, 0.2);
    track(addPart(head, GEO.box, MAT.bossCrimson, 3.2, 2.5, 3.0, 0, 1.25, 0, true));
    track(addPart(head, GEO.box, MAT.bossGold, 0.55, 1.4, 3.3, 0, 2.75, 0, true));
    track(addPart(head, GEO.box, MAT.bossGold, 0.35, 1.6, 0.35, -1.75, 2.2, 0, false, 0, 0, 0.25));
    track(addPart(head, GEO.box, MAT.bossGold, 0.35, 1.6, 0.35, 1.75, 2.2, 0, false, 0, 0, -0.25));
    addPart(head, GEO.box, MAT.bossVisor, 2.6, 0.72, 0.28, 0, 1.38, 1.48, false);
    torso.add(head);

    return { root, torso, leftLeg, rightLeg, leftArm, rightArm, head, core, hitMeshes };
  }

  // ===== PROCEDURAL SKY DOME SHADER & PMREM IBL + CINEMATIC 2-PASS POST =====
  function createSkyDomeMaterial(isEnvMap) {
    const sunDir = new THREE.Vector3(30, 56, 26).normalize();
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uSunDir: { value: sunDir },
        uIsEnv: { value: isEnvMap ? 1.0 : 0.0 },
        uHorizon: { value: new THREE.Vector3(0.95, 0.90, 0.80) },
        uMidSky: { value: new THREE.Vector3(0.54, 0.80, 0.96) },
        uZenith: { value: new THREE.Vector3(0.22, 0.56, 0.88) },
        uGround: { value: new THREE.Vector3(0.46, 0.72, 0.68) },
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
        'uniform vec3 uHorizon;',
        'uniform vec3 uMidSky;',
        'uniform vec3 uZenith;',
        'uniform vec3 uGround;',
        'varying vec3 vDir;',
        'void main() {',
        '  vec3 d = normalize(vDir);',
        '  float h = clamp(d.y, -1.0, 1.0);',
        '  vec3 sky = mix(uHorizon, uMidSky, smoothstep(0.0, 0.34, max(h, 0.0)));',
        '  sky = mix(sky, uZenith, smoothstep(0.26, 0.92, max(h, 0.0)));',
        '  vec3 col = mix(uGround, sky, smoothstep(-0.18, 0.06, h));',
        '  float sunDot = max(dot(d, uSunDir), 0.0);',
        '  col += vec3(1.0, 0.92, 0.74) * pow(sunDot, 10.0) * (0.28 + uIsEnv * 0.22);',
        '  col += vec3(1.15, 1.06, 0.88) * smoothstep(0.992, 0.999, sunDot) * (0.55 + uIsEnv * 0.65);',
        '  if (uIsEnv > 0.5) {',
        '    vec3 fillDir = normalize(vec3(-0.6, 0.45, -0.65));',
        '    col += vec3(0.68, 0.62, 0.95) * pow(max(dot(d, fillDir), 0.0), 4.0) * 0.32;',
        '  }',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });
  }

  // ===== THREE.JS SCENE SETUP =====
  const gfx = {
    renderer: null,
    scene: null,
    camera: null,
    skyDome: null,
    skyMat: null,
    sunLight: null,
    outerSkirt: null,
    ground: null,
    worldGroup: null,
    propsGroup: null,
    holesGroup: null,
    fx3dGroup: null,
    bossObj: null,
    post: null,
    compiledOnce: false,
    camPos: new THREE.Vector3(0, 22, 18),
    camLook: new THREE.Vector3(0, 0, 0),
    tmpV: new THREE.Vector3(),
  };

  // Adaptive FPS Watchdog: automatically drops post-processing if rolling 25-frame avg > 24ms
  const perfWatch = {
    frameCount: 0,
    samples: [],
    maxSamples: 25,
    tripped: false,
  };

  function applyCityTheme(cityDef) {
    if (!gfx.scene || !cityDef) return;
    gfx.scene.background.set(cityDef.skyBg);
    if (gfx.scene.fog) gfx.scene.fog.color.set(cityDef.fogColor);
    if (gfx.skyMat && gfx.skyMat.uniforms) {
      gfx.skyMat.uniforms.uHorizon.value.set(cityDef.horizon[0], cityDef.horizon[1], cityDef.horizon[2]);
      gfx.skyMat.uniforms.uMidSky.value.set(cityDef.midSky[0], cityDef.midSky[1], cityDef.midSky[2]);
      gfx.skyMat.uniforms.uZenith.value.set(cityDef.zenith[0], cityDef.zenith[1], cityDef.zenith[2]);
      gfx.skyMat.uniforms.uGround.value.set(cityDef.skyGround[0], cityDef.skyGround[1], cityDef.skyGround[2]);
    }
    if (gfx.sunLight) gfx.sunLight.color.set(cityDef.sunColor);
    if (gfx.outerSkirt) gfx.outerSkirt.material.color.set(cityDef.skirtColor);
    if (gfx.ground) gfx.ground.material.color.set(cityDef.groundTint);
    if (MAT) {
      MAT.bossCrimson.color.set(cityDef.bossPrimary);
      MAT.bossGold.color.set(cityDef.bossTrim);
      MAT.bossCore.color.set(cityDef.bossCore);
      MAT.bossCore.emissive.set(cityDef.bossCore);
      MAT.bossVisor.color.set(cityDef.bossVisor);
      MAT.bossVisor.emissive.set(cityDef.bossVisor);
    }
    const stage = cityDef.level <= LAST_CITY
      ? `CITY ${cityDef.level}/${LAST_CITY}`
      : `ENDLESS ${cityDef.level - LAST_CITY}`;
    if (ui && ui.cityChip) {
      ui.cityChip.textContent = stage;
      ui.cityChip.style.background = cityDef.chipGrad;
    }
    if (ui && ui.startCityPill) {
      ui.startCityPill.textContent = cityDef.cityTitle;
    }
    if (ui && ui.bossHudTitle) {
      ui.bossHudTitle.textContent = cityDef.bossName;
    }
  }

  function initPostProcessing(renderer) {
    try {
      const gl = renderer.getContext();
      if (!gl) return null;
      const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
      const hasFloatFBO = !!(isWebGL2 && gl.getExtension('EXT_color_buffer_float'));
      const hasHalfFloatFBO = !!(hasFloatFBO || gl.getExtension('EXT_color_buffer_half_float'));
      const rtType = hasHalfFloatFBO ? THREE.HalfFloatType : THREE.UnsignedByteType;

      const dpr = renderer.getPixelRatio();
      const rw = Math.max(2, Math.round(viewW * dpr));
      const rh = Math.max(2, Math.round(viewH * dpr));
      // 0.35x Bloom FBO resolution, zero MSAA samples for locked 60 FPS
      const bw = Math.max(2, Math.round(rw * 0.35));
      const bh = Math.max(2, Math.round(rh * 0.35));

      const sceneRT = new THREE.WebGLRenderTarget(rw, rh, {
        type: rtType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        depthBuffer: true,
        samples: 0,
      });
      const bloomOpts = {
        type: rtType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        depthBuffer: false,
        samples: 0,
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
          uTexel: { value: new THREE.Vector2(1.4 / bw, 0.0) },
        },
        vertexShader: passVert,
        fragmentShader: [
          'uniform sampler2D tInput;',
          'uniform vec2 uTexel;',
          'varying vec2 vUv;',
          'vec3 softBright(vec3 c) {',
          '  float br = max(c.r, max(c.g, c.b));',
          '  float thr = 1.02;',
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

      // Pass 2: Vertical separable Gaussian blur
      const blurVMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tInput: { value: bloomA.texture },
          uTexel: { value: new THREE.Vector2(0.0, 1.4 / bh) },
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

      // Pass 3: Energy-Conserving Bloom Composite + ACES Filmic + Split-Tone Color Grade + Airy Vignette
      const compositeMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tScene: { value: sceneRT.texture },
          tBloom: { value: bloomB.texture },
          uExposure: { value: 0.86 },
          uBloomStrength: { value: 0.24 },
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
          '  vec3 coolTint = vec3(0.955, 0.985, 1.045);',
          '  vec3 warmTint = vec3(1.032, 1.008, 0.962);',
          '  col *= mix(coolTint, warmTint, smoothstep(0.18, 0.82, luma));',
          '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.14);',
          '  float satLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  col = clamp(mix(vec3(satLuma), col, 1.14), 0.0, 1.0);',
          '  vec2 p = vUv * 2.0 - 1.0;',
          '  float vig = 1.0 - 0.11 * smoothstep(0.45, 1.42, dot(p, p));',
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
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    gfx.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#8ecae6');
    scene.fog = new THREE.FogExp2('#cdeeff', 0.0046);
    gfx.scene = scene;

    // 1. Procedural Sky Dome + PMREMGenerator IBL (built ONCE at init!)
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      const envDome = new THREE.Mesh(
        new THREE.SphereGeometry(20, 20, 12),
        createSkyDomeMaterial(true)
      );
      envScene.add(envDome);
      const envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch (_) {}

    const skyMat = createSkyDomeMaterial(false);
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(235, 24, 14),
      skyMat
    );
    scene.add(skyDome);
    gfx.skyDome = skyDome;
    gfx.skyMat = skyMat;

    const camera = new THREE.PerspectiveCamera(44, viewW / Math.max(1, viewH), 0.5, 320);
    gfx.camera = camera;

    // Studio 3-Point Sunlit Lighting with crisp 1024x1024 PCFSoftShadowMap
    const hemi = new THREE.HemisphereLight('#f0f9ff', '#9fb4d6', 0.92);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff6e5', 1.65);
    sun.position.set(30, 56, 26);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 155;
    sun.shadow.camera.left = -26;
    sun.shadow.camera.right = 26;
    sun.shadow.camera.top = 26;
    sun.shadow.camera.bottom = -26;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.035;
    scene.add(sun);
    scene.add(sun.target);
    gfx.sunLight = sun;

    const rim = new THREE.DirectionalLight('#c4b5fd', 0.45);
    rim.position.set(-32, 26, -34);
    scene.add(rim);

    // Diorama Ground & Sunlit Island Perimeter
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);
    gfx.worldGroup = worldGroup;

    const outerSkirt = new THREE.Mesh(
      new THREE.PlaneGeometry(460, 460),
      new THREE.MeshStandardMaterial({ color: '#9eddd3', roughness: 0.55, metalness: 0.08, envMapIntensity: 0.9 })
    );
    outerSkirt.rotation.x = -Math.PI * 0.5;
    outerSkirt.position.y = -0.35;
    worldGroup.add(outerSkirt);
    gfx.outerSkirt = outerSkirt;

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(WORLD + 2.4, 0.7, WORLD + 2.4),
      new THREE.MeshStandardMaterial({ color: '#e9e2d4', roughness: 0.78, metalness: 0.04, envMapIntensity: 0.8 })
    );
    plinth.position.y = -0.36;
    plinth.receiveShadow = true;
    worldGroup.add(plinth);

    // 2. Shared Procedural PBR 140x140 City Ground (built ONCE, tinted per city!)
    const maxAniso = renderer.capabilities && renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
    const groundPBR = createCityGroundPBR(maxAniso);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD, WORLD),
      new THREE.MeshStandardMaterial({
        map: groundPBR.map,
        roughnessMap: groundPBR.roughnessMap,
        bumpMap: groundPBR.bumpMap,
        bumpScale: 0.085,
        roughness: 1.0,
        metalness: 0.08,
        envMapIntensity: 0.92,
      })
    );
    ground.rotation.x = -Math.PI * 0.5;
    ground.position.y = 0;
    ground.receiveShadow = true;
    worldGroup.add(ground);
    gfx.ground = ground;

    // Dynamic layer groups
    gfx.propsGroup = new THREE.Group();
    gfx.holesGroup = new THREE.Group();
    gfx.fx3dGroup = new THREE.Group();
    scene.add(gfx.propsGroup);
    scene.add(gfx.holesGroup);
    scene.add(gfx.fx3dGroup);

    // Pre-build 3D Mech Boss (hidden until Phase 2)
    gfx.bossObj = buildMechBoss();
    gfx.bossObj.root.visible = false;
    scene.add(gfx.bossObj.root);

    // 3. Lightweight 2-Pass Cinematic Post-Processing (0.35x Bloom + ACES + Split-Tone + Vignette)
    gfx.post = initPostProcessing(renderer);

    handleResize();
  }

  function precompileSceneOnce() {
    if (gfx.compiledOnce || !gfx.renderer || !gfx.scene || !gfx.camera) return;
    gfx.compiledOnce = true;
    try {
      // Reveal all props & Boss briefly so every material + shadow pipeline compiles ONCE at init
      const prevVis = new Array(state.props.length);
      for (let i = 0; i < state.props.length; i++) {
        prevVis[i] = state.props[i].mesh.visible;
        state.props[i].mesh.visible = true;
      }
      const prevBossVis = gfx.bossObj ? gfx.bossObj.root.visible : false;
      if (gfx.bossObj) gfx.bossObj.root.visible = true;

      // Pre-warm pooled FX & Boss overlay materials so mid-run spawns never trigger shader compiles
      const warmCoin = new THREE.Mesh(GEO.coin, MAT.gold);
      warmCoin.castShadow = false;
      warmCoin.receiveShadow = false;
      warmCoin.position.set(0, -40, 0);
      const warmDebris = new THREE.Mesh(GEO.box, MAT.bossShield);
      warmDebris.castShadow = false;
      warmDebris.receiveShadow = false;
      warmDebris.position.set(0, -40, 0);
      const warmFlash = new THREE.Mesh(GEO.box, MAT.bossFlash);
      warmFlash.castShadow = false;
      warmFlash.receiveShadow = false;
      warmFlash.position.set(0, -40, 0);
      const warmShockMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9, depthWrite: false });
      const warmShock = new THREE.Mesh(GEO.ringShock, warmShockMat);
      warmShock.castShadow = false;
      warmShock.receiveShadow = false;
      warmShock.position.set(0, -40, 0);
      gfx.fx3dGroup.add(warmCoin, warmDebris, warmFlash, warmShock);

      gfx.renderer.compile(gfx.scene, gfx.camera);
      if (gfx.post && gfx.post.enabled) {
        gfx.renderer.compile(gfx.post.sceneBright, gfx.post.postCam);
        gfx.renderer.compile(gfx.post.sceneBlurV, gfx.post.postCam);
        gfx.renderer.compile(gfx.post.sceneComp, gfx.post.postCam);
      }
      // Execute 1 warmup render so GPU pipelines + shadow map shaders are 100% resident before Frame 1
      renderFrame();

      gfx.fx3dGroup.remove(warmCoin, warmDebris, warmFlash, warmShock);
      warmCoin.visible = false;
      warmDebris.visible = false;
      warmShock.visible = false;
      coinPool.push(warmCoin);
      debrisPool.push(warmDebris);
      shockPool.push({ mesh: warmShock, mat: warmShockMat });

      for (let i = 0; i < state.props.length; i++) {
        state.props[i].mesh.visible = prevVis[i];
      }
      if (gfx.bossObj) gfx.bossObj.root.visible = prevBossVis;
    } catch (_) {}
  }

  function handleResize() {
    const rect = ui.canvas.getBoundingClientRect();
    viewW = Math.round(rect.width) || window.innerWidth || 720;
    viewH = Math.round(rect.height) || window.innerHeight || 1280;
    fxDpr = Math.min(window.devicePixelRatio || 1, 1.5);

    if (gfx.renderer && gfx.camera) {
      gfx.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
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
        gfx.post.brightBlurHMat.uniforms.uTexel.value.set(1.4 / bw, 0.0);
        gfx.post.blurVMat.uniforms.uTexel.value.set(0.0, 1.4 / bh);
      }
    }
    if (ui && ui.fxCanvas) {
      ui.fxCanvas.width = Math.round(viewW * fxDpr);
      ui.fxCanvas.height = Math.round(viewH * fxDpr);
    }
  }

  // ===== GAME STATE =====
  const state = {
    phase: 'PLAYING', // PLAYING | BOSS | RESULT
    hasInteracted: false,
    activeCityLevel: 1,
    nextCityToPlay: 1,
    replayCityNum: 1,
    runTime: 0,
    timeLeft: DEFAULT_CONFIG.matchSeconds,
    bossTimeLeft: DEFAULT_CONFIG.bossSeconds,
    timeBonusFlash: 0,
    hitStop: 0,
    shake: 0,
    camPunch: 0,
    camHeight: 22,
    camDist: 16,

    player: null,
    rivals: [],
    props: [],
    nextPropId: 1,

    // 3D particles & projectiles
    coins3d: [],
    shocks3d: [],
    debris3d: [],
    bossShots: [],

    // 2D FX overlay lists
    flyingCoins: [],
    popTexts: [],

    // Run stats & loops
    runCash: 0,
    swallowedCount: 0,
    carsSwallowed: 0,
    rivalsDevoured: 0,
    skyscrapersSwallowed: 0,
    peakRadius: 1.65,
    peakLevel: 1,
    combo: 0,
    comboTimer: 0,
    maxCombo: 0,

    frenzyCharge: 0,
    frenzyTimer: 0,

    revengeTarget: null,
    respawnTimer: 0,

    goalIndex: 0,
    goalLoop: 0,
    goal: null,
    goalClearFlash: 0,

    ammoInventory: [], // { type, variant, dmg, label }
    boss: {
      active: false,
      x: 0,
      z: -14,
      hp: 3600,
      maxHp: 3600,
      flash: 0,
      recoil: 0,
      fireCooldown: 0,
      hits: 0,
      ko: false,
      armorTriggered: false,
      armorTimer: 0,
      enraged: false,
      stompShockTimer: 0,
      transitionT: 0,
      burstPhase: 0,
    },

    // Input
    pointerDown: false,
    pointerId: null,
    originX: 0,
    originY: 0,
    curX: 0,
    curY: 0,
    joyX: 0,
    joyZ: 0,
    keys: Object.create(null),

    // Misc
    hudAccum: 0,
    respawnPropTimer: 0,
    globalLeaderboard: [],
    lastScore: 0,
    lastRank: 1,
  };

  // Dirty-checked HUD cache so DOM is never touched unless text/style actually changed
  const hudCache = {
    timer: '',
    timerUrgent: false,
    timerBonus: false,
    cash: '',
    lvText: '',
    lvPct: '',
    goalText: '',
    goalPct: '',
    lbHtml: '',
    frenzyPct: '',
    frenzyDash: '',
    frenzyActive: false,
    frenzyReady: false,
    bossPct: '',
    bossWidth: '',
    bossHint: '',
    bossEnraged: false,
    respawnSub: '',
  };

  function resetHudCache() {
    for (const k in hudCache) {
      hudCache[k] = typeof hudCache[k] === 'boolean' ? false : '';
    }
  }

  // ===== POOLED 3D FX & HOLES (ZERO GC CHURN / ZERO SHADER STALLS) =====
  const coinPool = [];
  const debrisPool = [];
  const shockPool = [];
  const holeMeshPool = { player: null, rivals: [] };

  function recycleActiveFx3d() {
    for (let i = state.coins3d.length - 1; i >= 0; i--) {
      const m = state.coins3d[i].mesh;
      if (m.parent) m.parent.remove(m);
      m.visible = false;
      coinPool.push(m);
    }
    state.coins3d.length = 0;

    for (let i = state.debris3d.length - 1; i >= 0; i--) {
      const m = state.debris3d[i].mesh;
      if (m.parent) m.parent.remove(m);
      m.visible = false;
      debrisPool.push(m);
    }
    state.debris3d.length = 0;

    for (let i = state.shocks3d.length - 1; i >= 0; i--) {
      const s = state.shocks3d[i];
      if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
      s.mesh.visible = false;
      shockPool.push({ mesh: s.mesh, mat: s.mat });
    }
    state.shocks3d.length = 0;

    for (let i = state.bossShots.length - 1; i >= 0; i--) {
      releasePropMesh(state.bossShots[i].mesh);
    }
    state.bossShots.length = 0;
  }

  // ===== CITY SPAWNING (POOLED, CITY-SCALED & DISTANCE-CULLED) =====
  function spawnProp(type, x, z, rotY, opts) {
    const def = PROP_CATALOG[type];
    if (!def) return null;
    const variant = (opts && typeof opts.variant === 'number') ? (((opts.variant | 0) % 6 + 6) % 6) : ((Math.random() * 6) | 0);
    const mesh = acquirePropMesh(type, variant);
    mesh.position.set(x, 0, z);
    mesh.rotation.set(0, rotY || 0, 0);
    gfx.propsGroup.add(mesh);

    const p = {
      id: state.nextPropId++,
      type,
      variant,
      tier: def.tier,
      reqR: def.reqR,
      footprint: def.footprint,
      mass: def.mass,
      score: def.score,
      cash: def.cash,
      frenzy: def.frenzy,
      bossDmg: def.bossDmg,
      isCar: !!def.isCar,
      isVault: !!def.isVault,
      isSkyscraper: !!def.isSkyscraper,
      isPowerCore: !!def.isPowerCore,
      label: def.label,
      x,
      z,
      y: 0,
      rotY: rotY || 0,
      mesh,
      // Traffic fields
      moving: !!(opts && opts.moving),
      axis: (opts && opts.axis) || 'x',
      dir: (opts && opts.dir) || 1,
      speed: (opts && opts.speed) || 0,
      laneCoord: (opts && opts.laneCoord) || 0,
      // Collapse-into-hole state
      swallowing: false,
      swallowT: 0,
      swallowBy: null,
      tiltAxisX: 1,
      tiltAxisZ: 0,
      startX: x,
      startZ: z,
      dead: false,
    };
    state.props.push(p);
    return p;
  }

  function cullPropsToRadius(focusX, focusZ, displayR) {
    const cullR = Math.max(46, displayR * 12);
    const cullR2 = cullR * cullR;
    for (let i = 0; i < state.props.length; i++) {
      const p = state.props[i];
      if (p.dead) continue;
      const dx = p.x - focusX;
      const dz = p.z - focusZ;
      const inView = p.swallowing || ((dx * dx + dz * dz) < cullR2);
      if (p.mesh.visible !== inView) p.mesh.visible = inView;
    }
  }

  function buildCityLayout(cityDef) {
    // Recycle all existing prop meshes back to pool cleanly (ZERO mesh rebuild freeze!)
    for (let i = state.props.length - 1; i >= 0; i--) {
      releasePropMesh(state.props[i].mesh);
    }
    state.props.length = 0;

    const cfg = getCfg();
    const baseDensity = cfg.propDensity === 'insane' ? 1.25 : (cfg.propDensity === 'normal' ? 0.78 : 1.0);
    const densityMult = clamp(baseDensity * (cityDef ? cityDef.densityMult : 1.0), 0.75, 1.35);
    const occupied = [];

    function canPlace(x, z, radius) {
      if (Math.abs(x) > HALF_WORLD - 3.5 || Math.abs(z) > HALF_WORLD - 3.5) return false;
      for (let i = 0; i < occupied.length; i++) {
        const o = occupied[i];
        const dx = x - o.x;
        const dz = z - o.z;
        const minD = radius + o.r;
        if (dx * dx + dz * dz < minD * minD) return false;
      }
      occupied.push({ x, z, r: radius });
      return true;
    }

    // Reserve central spawn circle around (0, 6.2) so player starts cleanly with edible Tier 1 toys right next to them!
    occupied.push({ x: 0, z: 6.2, r: 2.3 });

    // 1. Center Park Fountain
    if (canPlace(0, 0, 3.0)) {
      spawnProp('fountain', 0, 0, 0, { variant: 0 });
    }

    // Growth cores give mass, money and charge without extending the round.
    const clockAnchors = [
      [-28 + rand(-4, 4), -14 + rand(-4, 4)],
      [28 + rand(-4, 4), -14 + rand(-4, 4)],
      [rand(-6, 6), 34 + rand(-4, 4)],
    ];
    for (let i = 0; i < clockAnchors.length; i++) {
      const [tx, tz] = clockAnchors[i];
      if (canPlace(tx, tz, 2.0)) {
        spawnProp('timeclock', tx, tz, 0, { variant: 0 });
      }
    }

    // 2. Populate every 5x5 city block according to its architectural district & City World Tour level
    let extraSkyLeft = cityDef ? cityDef.extraSkyscrapers : 0;
    let extraVaultLeft = cityDef ? cityDef.extraVaults : 0;
    let extraTankLeft = cityDef ? cityDef.extraTanks : 0;

    for (let bx = 0; bx < 5; bx++) {
      for (let bz = 0; bz < 5; bz++) {
        const cx = -HALF_WORLD + OUTER_ROAD + bx * BLOCK_STRIDE + BLOCK_SIZE * 0.5;
        const cz = -HALF_WORLD + OUTER_ROAD + bz * BLOCK_STRIDE + BLOCK_SIZE * 0.5;
        const isCenterPark = (bx === 2 && bz === 2);
        const isPocketPark = (bx === 1 && bz === 1) || (bx === 3 && bz === 1) || (bx === 1 && bz === 3) || (bx === 3 && bz === 3);
        const isDowntown = (bx === 2 && (bz === 1 || bz === 3)) || (bz === 2 && (bx === 1 || bx === 3));

        // Sidewalk street furniture around each block edge (Tier 1 & Tier 2)
        const edge = BLOCK_SIZE * 0.5 - 1.15;
        const corners = [
          [cx - edge, cz - edge],
          [cx + edge, cz - edge],
          [cx - edge, cz + edge],
          [cx + edge, cz + edge],
        ];
        for (let k = 0; k < corners.length; k++) {
          const [px, pz] = corners[k];
          const r = Math.random();
          const t = r < 0.34 ? 'lamp' : (r < 0.62 ? 'hydrant' : (r < 0.84 ? 'trashcan' : 'cone'));
          if (canPlace(px, pz, 1.1)) {
            spawnProp(t, px, pz, k * Math.PI * 0.5);
          }
        }

        // Mid-edge benches, cones, scooters, planters
        const mids = [
          [cx, cz - edge, 0],
          [cx, cz + edge, Math.PI],
          [cx - edge, cz, Math.PI * 0.5],
          [cx + edge, cz, -Math.PI * 0.5],
        ];
        for (let k = 0; k < mids.length; k++) {
          if (Math.random() > 0.72 * densityMult) continue;
          const [mx, mz, rot] = mids[k];
          const t = pick(['bench', 'cone', 'scooter', 'planter', 'bush']);
          if (canPlace(mx, mz, 1.35)) {
            spawnProp(t, mx, mz, rot);
          }
        }

        // Inner block heroes
        if (isCenterPark) {
          for (let a = 0; a < 8; a++) {
            const ang = (a / 8) * Math.PI * 2 + 0.25;
            const px = cx + Math.cos(ang) * 5.2;
            const pz = cz + Math.sin(ang) * 5.2;
            const t = (a % 2 === 0) ? 'bench' : 'bush';
            if (canPlace(px, pz, 1.3)) spawnProp(t, px, pz, -ang + Math.PI * 0.5);
          }
          for (let a = 0; a < 4; a++) {
            const ang = (a / 4) * Math.PI * 2 + Math.PI * 0.25;
            const px = cx + Math.cos(ang) * 7.6;
            const pz = cz + Math.sin(ang) * 7.6;
            if (canPlace(px, pz, 1.8)) spawnProp('tree', px, pz, rand(0, Math.PI * 2));
          }
          const starterRing = [
            [-2.4, 5.2, 'cone'], [2.4, 5.4, 'cone'], [-1.4, 8.2, 'hydrant'],
            [1.6, 8.4, 'bush'], [-3.6, 7.2, 'trashcan'], [3.5, 7.1, 'cone'],
          ];
          for (const [sx, sz, st] of starterRing) {
            if (canPlace(sx, sz, 0.85)) spawnProp(st, sx, sz, rand(0, Math.PI * 2));
          }
        } else if (isPocketPark) {
          const special = ((bx === 1 && bz === 1) || (bx === 3 && bz === 3) || extraVaultLeft > 0) ? 'vaultchest' : 'minivault';
          if (special === 'vaultchest' && !((bx === 1 && bz === 1) || (bx === 3 && bz === 3))) extraVaultLeft--;
          if (canPlace(cx, cz, 2.2)) spawnProp(special, cx, cz, Math.PI * 0.25);

          const offsets = [[-5.2, -5.0], [5.2, -5.0], [-5.2, 5.0], [5.2, 5.0]];
          for (let i = 0; i < offsets.length; i++) {
            const [ox, oz] = offsets[i];
            const t = i % 2 === 0 ? 'tree' : 'umbrella';
            if (canPlace(cx + ox, cz + oz, 1.85)) spawnProp(t, cx + ox, cz + oz, rand(0, 6.28));
          }
          for (let i = 0; i < Math.round(5 * densityMult); i++) {
            const px = cx + rand(-7.2, 7.2);
            const pz = cz + rand(-7.2, 7.2);
            const t = pick(['bush', 'cone', 'bench', 'planter', 'hydrant']);
            if (canPlace(px, pz, 1.2)) spawnProp(t, px, pz, rand(0, 6.28));
          }
        } else if (isDowntown) {
          const hero = (bx === 2 && bz === 1) ? 'clocktower' : 'skyscraper';
          if (canPlace(cx - 2.6, cz - 1.5, 4.1)) {
            spawnProp(hero, cx - 2.6, cz - 1.5, ((bx + bz) % 4) * Math.PI * 0.5, { variant: bx * 3 + bz });
          }
          if (canPlace(cx + 4.4, cz + 2.8, 3.6)) {
            spawnProp('skyscraper', cx + 4.4, cz + 2.8, ((bx + bz + 1) % 4) * Math.PI * 0.5, { variant: bx + bz * 2 + 1 });
          }
          if (canPlace(cx + 4.2, cz - 5.2, 2.8)) {
            spawnProp('tank', cx + 4.2, cz - 5.2, rand(0, 6.28));
          }
          if (extraVaultLeft > 0 && canPlace(cx - 4.4, cz + 5.2, 2.4)) {
            extraVaultLeft--;
            spawnProp('vaultchest', cx - 4.4, cz + 5.2, rand(0, 6.28));
          }
          for (let i = 0; i < Math.round(4 * densityMult); i++) {
            const px = cx + rand(-7.5, 7.5);
            const pz = cz + rand(-7.5, 7.5);
            if (canPlace(px, pz, 1.2)) spawnProp(pick(['cone', 'planter', 'umbrella', 'scooter']), px, pz, rand(0, 6.28));
          }
        } else {
          const isOuterCorner = (bx === 0 || bx === 4) && (bz === 0 || bz === 4);
          if (isOuterCorner) {
            if (canPlace(cx, cz, 4.1)) {
              spawnProp(bx === bz ? 'clocktower' : 'skyscraper', cx, cz, 0, { variant: bx + bz });
            }
            if (extraTankLeft > 0 && canPlace(cx + 5.2, cz - 5.2, 2.8)) {
              extraTankLeft--;
              spawnProp('tank', cx + 5.2, cz - 5.2, rand(0, 6.28));
            }
          } else if (extraSkyLeft > 0 && ((bx + bz) % 2 === 1)) {
            extraSkyLeft--;
            if (canPlace(cx, cz, 4.1)) {
              spawnProp('skyscraper', cx, cz, ((bx + bz) % 4) * Math.PI * 0.5, { variant: bx * 2 + bz });
            }
            if (extraVaultLeft > 0 && canPlace(cx - 5.2, cz + 5.2, 2.4)) {
              extraVaultLeft--;
              spawnProp('vaultchest', cx - 5.2, cz + 5.2, rand(0, 6.28));
            }
          } else {
            const slots = [
              [cx - 4.4, cz - 4.2, (bx + bz) % 3 === 0 ? 'burger' : 'townhouse'],
              [cx + 4.4, cz - 4.2, 'townhouse'],
              [cx - 4.4, cz + 4.2, 'townhouse'],
              [cx + 4.4, cz + 4.2, (bx + bz) % 2 === 0 ? 'burger' : 'tank'],
            ];
            for (let i = 0; i < slots.length; i++) {
              const [sx, sz, st] = slots[i];
              if (canPlace(sx, sz, 3.1)) {
                spawnProp(st, sx, sz, (i % 4) * Math.PI * 0.5, { variant: bx * 5 + bz + i });
              }
            }
          }
          for (let i = 0; i < Math.round(5 * densityMult); i++) {
            const px = cx + rand(-7.6, 7.6);
            const pz = cz + rand(-7.6, 7.6);
            const t = pick(['tree', 'bush', 'cone', 'umbrella', 'scooter', 'bench', 'hydrant', 'minivault']);
            if (canPlace(px, pz, 1.3)) spawnProp(t, px, pz, rand(0, 6.28));
          }
        }
      }
    }

    // 3. Cruising 3D Traffic Vehicles on all 4 horizontal + 4 vertical avenues!
    const vehicleTypes = ['taxi', 'taxi', 'icecream', 'firetruck', 'bus'];
    const carsPerRoad = Math.min(5, Math.max(2, Math.round(3 * baseDensity) + (cityDef ? cityDef.extraCarsPerRoad : 0)));
    for (let r = 0; r < ROAD_CENTERS.length; r++) {
      const roadPos = ROAD_CENTERS[r];
      for (let k = 0; k < carsPerRoad; k++) {
        const dir = (k % 2 === 0) ? 1 : -1;
        const laneZ = roadPos + dir * 1.45;
        const startX = -56 + (k + 0.4) * (112 / carsPerRoad) + rand(-4, 4);
        const vType = vehicleTypes[(r + k) % vehicleTypes.length];
        spawnProp(vType, startX, laneZ, dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, {
          moving: true,
          axis: 'x',
          dir,
          laneCoord: laneZ,
          speed: vType === 'taxi' ? 7.4 : (vType === 'bus' ? 5.2 : 6.2),
        });
      }
      for (let k = 0; k < carsPerRoad; k++) {
        const dir = (k % 2 === 0) ? 1 : -1;
        const laneX = roadPos - dir * 1.45;
        const startZ = -56 + (k + 0.5) * (112 / carsPerRoad) + rand(-4, 4);
        const vType = vehicleTypes[(r * 2 + k + 1) % vehicleTypes.length];
        spawnProp(vType, laneX, startZ, dir > 0 ? 0 : Math.PI, {
          moving: true,
          axis: 'z',
          dir,
          laneCoord: laneX,
          speed: vType === 'taxi' ? 7.2 : (vType === 'bus' ? 5.0 : 6.0),
        });
      }
    }
  }

  // ===== HOLES (REUSED POOLED MESHES: PLAYER + SMART 3D RIVALS) =====
  function getPooledHoleMesh(isPlayer, rivalIdx, primaryHex, glowHex) {
    let meshObj;
    if (isPlayer) {
      if (!holeMeshPool.player) {
        holeMeshPool.player = buildHoleMesh(true, primaryHex, glowHex);
        gfx.holesGroup.add(holeMeshPool.player.group);
      }
      meshObj = holeMeshPool.player;
    } else {
      if (!holeMeshPool.rivals[rivalIdx]) {
        holeMeshPool.rivals[rivalIdx] = buildHoleMesh(false, primaryHex, glowHex);
        gfx.holesGroup.add(holeMeshPool.rivals[rivalIdx].group);
      }
      meshObj = holeMeshPool.rivals[rivalIdx];
    }
    meshObj.rimMat.color.set(primaryHex);
    meshObj.rimMat.emissive.set(glowHex);
    meshObj.outerMat.color.set(glowHex);
    meshObj.auraMat.color.set(glowHex);
    if (!isPlayer) meshObj.vortexMat.color.set(glowHex);
    meshObj.group.visible = true;
    return meshObj;
  }

  function createHoleEntity(opts, rivalIdx) {
    const meshObj = getPooledHoleMesh(opts.isPlayer, rivalIdx, opts.color, opts.glow);
    meshObj.group.position.set(opts.x, 0, opts.z);
    meshObj.group.scale.set(opts.r, 1, opts.r);

    return {
      id: opts.id,
      name: opts.name,
      isPlayer: !!opts.isPlayer,
      color: opts.color,
      glow: opts.glow,
      style: opts.style || 'greedy',
      speedMult: opts.speedMult || 1.0,
      x: opts.x,
      z: opts.z,
      vx: 0,
      vz: 0,
      r: opts.r,
      displayR: opts.r,
      score: 0,
      levelIdx: getLevelIndex(opts.r),
      alive: true,
      respawnTimer: 0,
      invuln: opts.isPlayer ? 2.0 : 0.8,
      spin: 0,
      aiTimer: rand(0.1, 0.5),
      aiTx: opts.x,
      aiTz: opts.z,
      meshObj,
    };
  }

  let lvPopTimer = 0;
  function growHoleArea(hole, massGain) {
    // Crisp LV 1 -> LV 6 progression over 45-60s City stage (visible growth every swallow!)
    const area = hole.r * hole.r;
    const growthScale = hole.isPlayer ? 0.68 : 0.36;
    const nextR = Math.min(MAX_HOLE_R, Math.sqrt(area + massGain * growthScale));
    hole.r = nextR;

    const newLvIdx = getLevelIndex(hole.r);
    if (newLvIdx > hole.levelIdx) {
      hole.levelIdx = newLvIdx;
      if (hole.isPlayer) {
        const lv = LEVELS[newLvIdx];
        state.peakLevel = Math.max(state.peakLevel, lv.lv);
        spawn3dShockwave(hole.x, hole.z, hole.r * 1.1, lv.color);
        state.camPunch = Math.min(1.0, state.camPunch + 0.55);
        showToast(`LV ${lv.lv} · ${lv.unlock}`, 'accent');
        if (ui.lvPill) {
          ui.lvPill.classList.add('level-pop');
          clearTimeout(lvPopTimer);
          lvPopTimer = setTimeout(() => ui.lvPill && ui.lvPill.classList.remove('level-pop'), 240);
        }
        if (newLvIdx === LEVELS.length - 1 && state.phase === 'PLAYING' && ui.bossReadyBtn) {
          ui.bossReadyBtn.classList.remove('hidden');
        }
        SFX.levelUp();
        hapticHeavy();
        checkGoalProgress();
      }
    }
    if (hole.isPlayer) {
      state.peakRadius = Math.max(state.peakRadius, hole.r);
    }
  }

  // ===== POOLED 3D EFFECTS: SPINNING COINS, SHOCKWAVES & BOSS DEBRIS (castShadow = false) =====
  function spawn3dCoinBurst(x, z, count, spread) {
    for (let i = 0; i < count; i++) {
      if (state.coins3d.length > 42) break;
      let m = coinPool.pop();
      if (!m) {
        m = new THREE.Mesh(GEO.coin, MAT.gold);
        m.castShadow = false;
        m.receiveShadow = false;
      }
      m.visible = true;
      m.scale.set(1, 1, 1);
      m.position.set(x + rand(-spread, spread), 0.65, z + rand(-spread, spread));
      gfx.fx3dGroup.add(m);
      const a = rand(0, Math.PI * 2);
      const spd = rand(2.5, 6.2);
      state.coins3d.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: rand(7.5, 13.5),
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: rand(0.55, 0.85),
      });
    }
  }

  function spawn3dShockwave(x, z, startR, colorHex) {
    if (state.shocks3d.length >= 12) return;
    let slot = shockPool.pop();
    if (!slot) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex || '#38bdf8',
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const m = new THREE.Mesh(GEO.ringShock, mat);
      m.castShadow = false;
      m.receiveShadow = false;
      slot = { mesh: m, mat };
    } else {
      slot.mat.color.set(colorHex || '#38bdf8');
      slot.mat.opacity = 0.9;
    }
    slot.mesh.visible = true;
    slot.mesh.position.set(x, 0.25, z);
    slot.mesh.scale.set(startR, 1, startR);
    gfx.fx3dGroup.add(slot.mesh);
    state.shocks3d.push({ mesh: slot.mesh, mat: slot.mat, startR, endR: startR * 3.1 + 3.5, life: 0, maxLife: 0.52 });
  }

  function spawn3dDebris(x, y, z, count, colors) {
    const mats = colors || [MAT.bossCrimson, MAT.bossGold, MAT.bossCore];
    for (let i = 0; i < count; i++) {
      if (state.debris3d.length > 56) break;
      let m = debrisPool.pop();
      const mat = mats[i % mats.length];
      if (!m) {
        m = new THREE.Mesh(GEO.box, mat);
        m.castShadow = false;
        m.receiveShadow = false;
      } else {
        m.material = mat;
      }
      m.visible = true;
      const sz = rand(0.32, 0.78);
      m.scale.set(sz, sz, sz);
      m.position.set(x + rand(-1.4, 1.4), y + rand(-1.2, 1.2), z + rand(-1.2, 1.2));
      gfx.fx3dGroup.add(m);
      state.debris3d.push({
        mesh: m,
        vx: rand(-11, 11),
        vy: rand(4, 15),
        vz: rand(-7, 13),
        rx: rand(-8, 8),
        ry: rand(-8, 8),
        life: 0,
        maxLife: rand(0.65, 1.15),
      });
    }
  }

  // Project 3D world coordinate to 2D FX canvas coordinate
  function projectToScreen(wx, wy, wz) {
    gfx.tmpV.set(wx, wy, wz);
    gfx.tmpV.project(gfx.camera);
    const inFront = gfx.tmpV.z < 1.0;
    const sx = (gfx.tmpV.x * 0.5 + 0.5) * viewW;
    const sy = (-gfx.tmpV.y * 0.5 + 0.5) * viewH;
    return { x: sx, y: sy, inFront };
  }

  function spawnPopText(wx, wy, wz, text, color, scale) {
    const p = projectToScreen(wx, wy, wz);
    if (!p.inFront) return;
    state.popTexts.push({
      x: p.x + rand(-14, 14),
      y: p.y,
      text,
      color: color || '#ffffff',
      scale: scale || 1,
      life: 0,
      maxLife: 0.85,
    });
  }

  function awardCash(amount, wx, wy, wz) {
    const mult = state.frenzyTimer > 0 ? 2 : 1;
    const total = Math.max(1, Math.round(amount * mult));
    state.runCash += total;

    const p = projectToScreen(wx, wy, wz);
    const targetX = 54;
    const targetY = 34;
    const nCoins = clamp(Math.ceil(total / 35), 1, 5);
    const perCoin = total / nCoins;

    for (let i = 0; i < nCoins; i++) {
      state.flyingCoins.push({
        x0: p.x + rand(-16, 16),
        y0: p.y + rand(-10, 10),
        cx: lerp(p.x, targetX, 0.4) + rand(-65, 65),
        cy: Math.min(p.y, targetY) - rand(35, 95),
        x1: targetX,
        y1: targetY,
        t: -i * 0.055,
        dur: 0.52,
        val: perCoin,
      });
    }
    return total;
  }

  let cashPopTimer = 0;
  function popCashCounter() {
    if (!ui.cashFloat) return;
    ui.cashFloat.classList.add('pop');
    clearTimeout(cashPopTimer);
    cashPopTimer = setTimeout(() => ui.cashFloat && ui.cashFloat.classList.remove('pop'), 130);
  }

  function showToast(text, style) {
    if (!ui.toastSlot) return;
    ui.toastSlot.innerHTML = '';
    const el = document.createElement('div');
    el.className = 'toast-chip' + (style ? ' ' + style : '');
    el.textContent = text;
    ui.toastSlot.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1550);
  }

  // ===== MICRO-GOAL SYSTEM (1 SUBTLE FLOATING GOAL PILL) =====
  function assignNextGoal() {
    const tpl = GOALS[state.goalIndex % GOALS.length];
    const curLv = state.player ? LEVELS[state.player.levelIdx].lv : 1;
    const g = tpl.build(state.goalLoop, curLv);
    g.startCars = state.carsSwallowed;
    g.startRivals = state.rivalsDevoured;
    g.startSky = state.skyscrapersSwallowed;
    state.goal = g;
    hudCache.goalText = '';
    hudCache.goalPct = '';
    updateGoalUI();
  }

  function getGoalProgress() {
    const g = state.goal;
    if (!g) return { cur: 0, target: 1, frac: 0 };
    let cur = 0;
    if (g.kind === 'level') {
      cur = state.player ? LEVELS[state.player.levelIdx].lv : 1;
      const prevMin = LEVELS[Math.max(0, g.target - 2)].minR;
      const nextMin = LEVELS[Math.min(LEVELS.length - 1, g.target - 1)].minR;
      const r = state.player ? state.player.r : 1.65;
      const frac = cur >= g.target ? 1 : clamp((r - prevMin) / Math.max(0.1, nextMin - prevMin), 0, 0.99);
      return { cur, target: g.target, frac };
    }
    if (g.kind === 'cars') cur = state.carsSwallowed - g.startCars;
    else if (g.kind === 'rival') cur = state.rivalsDevoured - g.startRivals;
    else if (g.kind === 'combo') cur = state.combo;
    else if (g.kind === 'skyscraper') cur = state.skyscrapersSwallowed - g.startSky;
    return { cur: Math.min(g.target, cur), target: g.target, frac: clamp(cur / Math.max(1, g.target), 0, 1) };
  }

  function checkGoalProgress() {
    if (!state.goal || state.phase !== 'PLAYING' || state.goalClearFlash > 0) return;
    const pr = getGoalProgress();
    if (pr.frac >= 1) {
      const cityDef = getCityDef(state.activeCityLevel);
      const reward = Math.round(state.goal.cash * cityDef.cashMult);
      state.goalClearFlash = 0.95;
      if (ui.goalPill) ui.goalPill.classList.add('cleared');
      if (ui.goalCheck) ui.goalCheck.classList.remove('hidden');
      if (ui.goalText) ui.goalText.textContent = `${state.goal.label} · +$${reward}!`;
      if (ui.goalPillFill) ui.goalPillFill.style.width = '100%';
      if (state.player) {
        awardCash(reward, state.player.x, 1.5, state.player.z);
        spawn3dCoinBurst(state.player.x, state.player.z, 6, 1.0);
        addFrenzyCharge(16);
      }
      SFX.goalClear();
      hapticMedium();
    } else {
      updateGoalUI();
    }
  }

  function updateGoalUI() {
    if (!ui.goalPill || !state.goal || state.goalClearFlash > 0) return;
    const g = state.goal;
    const pr = getGoalProgress();
    if (ui.goalCheck) ui.goalCheck.classList.add('hidden');
    ui.goalPill.classList.remove('cleared');
    const pctStr = `${Math.round(pr.frac * 100)}%`;
    if (ui.goalPillFill && hudCache.goalPct !== pctStr) {
      hudCache.goalPct = pctStr;
      ui.goalPillFill.style.width = pctStr;
    }
    const stat = g.kind === 'level' ? pctStr : `${pr.cur}/${pr.target}`;
    const cityDef = getCityDef(state.activeCityLevel);
    const reward = Math.round(g.cash * cityDef.cashMult);
    const txt = `${g.label} · ${stat} → +$${reward}`;
    if (ui.goalText && hudCache.goalText !== txt) {
      hudCache.goalText = txt;
      ui.goalText.textContent = txt;
    }
  }

  // ===== FRENZY ABILITY =====
  function addFrenzyCharge(amount) {
    if (state.frenzyTimer > 0) return;
    const prev = state.frenzyCharge;
    state.frenzyCharge = Math.min(100, state.frenzyCharge + amount);
    if (prev < 100 && state.frenzyCharge >= 100) {
      showToast('FRENZY READY!', 'gold');
      hapticMedium();
    }
    updateFrenzyUI();
  }

  function activateFrenzy() {
    if (state.phase === 'RESULT') return false;
    if (state.frenzyCharge < 100 || state.frenzyTimer > 0) return false;
    state.frenzyCharge = 0;
    state.frenzyTimer = FRENZY_DURATION;
    if (state.player) {
      spawn3dShockwave(state.player.x, state.player.z, state.player.r * 1.15, '#fbbf24');
      state.camPunch = 0.65;
    }
    showToast('FRENZY 2× COINS!', 'gold');
    SFX.frenzy();
    hapticHeavy();
    updateFrenzyUI();
    return true;
  }

  function updateFrenzyUI() {
    if (!ui || !ui.frenzyBtn) return;
    const active = state.frenzyTimer > 0;
    const ready = !active && state.frenzyCharge >= 100;
    const frac = active ? clamp(state.frenzyTimer / FRENZY_DURATION, 0, 1) : clamp(state.frenzyCharge / 100, 0, 1);

    if (hudCache.frenzyActive !== active) {
      hudCache.frenzyActive = active;
      ui.frenzyBtn.classList.toggle('active', active);
      if (ui.frenzyMult) ui.frenzyMult.classList.toggle('hidden', !active);
    }
    if (hudCache.frenzyReady !== ready) {
      hudCache.frenzyReady = ready;
      ui.frenzyBtn.classList.toggle('ready', ready);
    }
    const dash = (RING_CIRC * (1 - frac)).toFixed(1);
    if (ui.frenzyRingArc && hudCache.frenzyDash !== dash) {
      hudCache.frenzyDash = dash;
      ui.frenzyRingArc.style.strokeDashoffset = dash;
    }
    const pctTxt = active ? `${state.frenzyTimer.toFixed(1)}s` : (ready ? 'GO!' : `${Math.floor(state.frenzyCharge)}%`);
    if (ui.frenzyPct && hudCache.frenzyPct !== pctTxt) {
      hudCache.frenzyPct = pctTxt;
      ui.frenzyPct.textContent = pctTxt;
    }
  }

  // ===== START / RESET RUN (ZERO TEXTURE/PMREM REGEN, POOLED MESHES!) =====
  function startNewRun(immediatePlay, overrideCityLevel) {
    const cfg = getCfg();
    const targetCity = Math.max(1, Math.floor(overrideCityLevel || cloudState.campaignCity));
    state.activeCityLevel = targetCity;
    state.nextCityToPlay = targetCity;
    state.replayCityNum = targetCity;
    const cityDef = getCityDef(targetCity);

    recycleActiveFx3d();
    state.flyingCoins.length = 0;
    state.popTexts.length = 0;

    // Hide any extra pooled rival holes if botCount decreased
    for (let i = 0; i < holeMeshPool.rivals.length; i++) {
      if (holeMeshPool.rivals[i]) holeMeshPool.rivals[i].group.visible = false;
    }

    state.phase = 'PLAYING';
    state.hasInteracted = !!immediatePlay;
    state.runTime = 0;
    lastHapticT = -1;
    const cfgDelta = cfg.matchSeconds !== DEFAULT_CONFIG.matchSeconds ? (cfg.matchSeconds - DEFAULT_CONFIG.matchSeconds) : 0;
    state.timeLeft = clamp(cityDef.matchSeconds + cfgDelta, 30, 150);
    state.bossTimeLeft = cityDef.bossSeconds;
    state.timeBonusFlash = 0;
    state.hitStop = 0;
    state.shake = 0;
    state.camPunch = 0;

    state.runCash = 0;
    state.swallowedCount = 0;
    state.carsSwallowed = 0;
    state.rivalsDevoured = 0;
    state.skyscrapersSwallowed = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.maxCombo = 0;
    state.frenzyCharge = 0;
    state.frenzyTimer = 0;
    state.revengeTarget = null;
    state.respawnTimer = 0;
    state.ammoInventory.length = 0;
    state.goalIndex = 0;
    state.goalLoop = 0;
    state.goalClearFlash = 0;

    state.boss.active = false;
    state.boss.maxHp = state.boss.hp = cityDef.bossHp;
    state.boss.ko = false;
    state.boss.hits = 0;
    state.boss.flash = 0;
    state.boss.recoil = 0;
    state.boss.armorTriggered = false;
    state.boss.armorTimer = 0;
    state.boss.enraged = false;
    state.boss.stompShockTimer = 0;
    state.boss.transitionT = 0;
    if (gfx.bossObj) {
      gfx.bossObj.root.visible = false;
      gfx.bossObj.lastMatMode = 0;
      for (let i = 0; i < gfx.bossObj.hitMeshes.length; i++) {
        const hm = gfx.bossObj.hitMeshes[i];
        hm.material = hm.userData.origMat;
      }
    }

    applyCityTheme(cityDef);
    buildCityLayout(cityDef);

    // Create/Reuse Player Hole
    const startR = getStartRadius(cloudState.startSizeLv);
    state.player = createHoleEntity({
      id: 'player',
      name: 'YOU',
      isPlayer: true,
      color: '#7c3aed',
      glow: '#22d3ee',
      x: 0,
      z: 6.2,
      r: startR,
    }, -1);
    state.peakRadius = startR;
    state.peakLevel = LEVELS[state.player.levelIdx].lv;

    // Create/Reuse AI Rivals (escalating speed & starting size per City!)
    state.rivals.length = 0;
    const nBots = clamp(Math.round(cfg.botCount), 3, 6);
    const botSpots = [
      [-30, -28], [30, -28], [-32, 26], [32, 26], [0, -40], [42, 0],
    ];
    for (let i = 0; i < nBots; i++) {
      const spec = RIVAL_SPECS[i % RIVAL_SPECS.length];
      const [bx, bz] = botSpots[i % botSpots.length];
      const style = (targetCity >= 4 && i % 2 === 0) ? 'hunter' : spec.style;
      state.rivals.push(createHoleEntity({
        id: 'bot_' + i,
        name: spec.name,
        isPlayer: false,
        color: spec.color,
        glow: spec.glow,
        style,
        speedMult: spec.speedMult * cityDef.rivalSpeedMult,
        x: bx,
        z: bz,
        r: rand(cityDef.rivalStartMin, cityDef.rivalStartMax),
      }, i));
    }

    // Immediate distance culling so Frame 1 submits only viewport-radius props!
    cullPropsToRadius(state.player.x, state.player.z, state.player.displayR);

    // Snap camera right to opening angle
    state.camHeight = 21;
    state.camDist = 15;
    gfx.camPos.set(state.player.x, state.camHeight, state.player.z + state.camDist);
    gfx.camLook.set(state.player.x, 0, state.player.z);

    // UI resets
    resetHudCache();
    if (ui.resultOverlay) ui.resultOverlay.classList.add('hidden');
    if (ui.shareOverlay) ui.shareOverlay.classList.add('hidden');
    if (ui.lbModal) ui.lbModal.classList.add('hidden');
    if (ui.bossHud) {
      ui.bossHud.classList.add('hidden');
      ui.bossHud.classList.remove('enraged');
    }
    if (ui.respawnPill) ui.respawnPill.classList.add('hidden');
    if (ui.comboPill) ui.comboPill.classList.add('hidden');
    if (ui.goalPill) ui.goalPill.classList.remove('hidden');
    if (ui.bossReadyBtn) ui.bossReadyBtn.classList.add('hidden');
    if (ui.lbPill) ui.lbPill.classList.remove('hidden');
    if (ui.frenzyBtn) ui.frenzyBtn.classList.remove('hidden');
    if (ui.startOverlay) {
      ui.startOverlay.classList.toggle('dismissed', state.hasInteracted);
    }
    ui.endlessBtn.classList.toggle('hidden', cloudState.citiesCleared < LAST_CITY || immediatePlay);
    ui.endlessBtn.textContent = `PLAY ENDLESS · STAGE ${Math.max(1, cloudState.cityLevel - LAST_CITY)}`;

    assignNextGoal();
    updateHudUI();
    updateFrenzyUI();

    if (immediatePlay && targetCity > 1) {
      showToast(`CITY ${cityDef.level} · ${cityDef.cityTitle} (${cityDef.cashMult}× CASH)`, 'accent');
    }
  }

  // ===== SWALLOW LOGIC & REAL 3D COLLAPSE-INTO-HOLE PHYSICS =====
  function beginPropSwallow(prop, hole) {
    prop.swallowing = true;
    prop.swallowT = 0;
    prop.swallowBy = hole;
    prop.moving = false;
    prop.startX = prop.x;
    prop.startZ = prop.z;
    prop.mesh.visible = true;
    const dx = hole.x - prop.x;
    const dz = hole.z - prop.z;
    const d = Math.hypot(dx, dz) || 1;
    // Perpendicular horizontal axis so prop pitches/tips directly INTO the pit!
    prop.tiltAxisX = -dz / d;
    prop.tiltAxisZ = dx / d;

    // Immediate score, growth & dopamine feedback!
    hole.score += prop.score;
    growHoleArea(hole, prop.mass);

    if (hole.isPlayer) {
      const cityDef = getCityDef(state.activeCityLevel);
      state.swallowedCount++;
      if (prop.isCar) state.carsSwallowed++;
      if (prop.isSkyscraper) state.skyscrapersSwallowed++;

      state.combo++;
      state.comboTimer = COMBO_WINDOW;
      state.maxCombo = Math.max(state.maxCombo, state.combo);

      const scaledCash = Math.round(prop.cash * cityDef.cashMult);
      const cashEarned = awardCash(scaledCash, prop.x, 1.0, prop.z);
      addFrenzyCharge(prop.frenzy);

      // Record in swallowed ammo inventory for Phase 2 3D Mech Boss!
      state.ammoInventory.push({
        type: prop.type,
        variant: prop.variant,
        dmg: prop.bossDmg,
        tier: prop.tier,
        label: prop.label,
      });

      if (prop.isPowerCore) {
        spawnPopText(prop.x, 2.4, prop.z, 'SIZE SURGE!', '#fde047', 1.38);
        showToast(`GROWTH CORE! +$${cashEarned}`, 'gold');
        spawn3dShockwave(hole.x, hole.z, hole.r * 1.15, '#fde047');
        spawn3dCoinBurst(hole.x, hole.z, 8, Math.min(1.8, hole.r * 0.5));
        state.camPunch = Math.min(1.0, state.camPunch + 0.45);
        SFX.goalClear();
        hapticHeavy();
      } else {
        const coinBurst = prop.isVault ? 7 : Math.min(5, 1 + prop.tier);
        spawn3dCoinBurst(hole.x, hole.z, coinBurst, Math.min(1.6, hole.r * 0.45));
        spawnPopText(
          prop.x,
          1.6 + prop.tier * 0.6,
          prop.z,
          prop.isVault ? `+$${cashEarned} VAULT!` : `+${prop.score}`,
          prop.isVault ? '#fbbf24' : (prop.tier >= 4 ? '#f472b6' : '#ffffff'),
          prop.tier >= 4 ? 1.25 : 1.0
        );

        if (prop.tier >= 4) {
          state.shake = Math.min(1.0, state.shake + (prop.tier === 5 ? 0.55 : 0.32));
          state.camPunch = Math.min(1.0, state.camPunch + 0.25);
          hapticMedium();
        } else {
          hapticLight(state.runTime);
        }
        SFX.swallow(prop.tier, state.combo);
      }

      checkGoalProgress();
      updateComboUI();
    }
  }

  function devourHole(predator, victim) {
    if (!victim.alive || victim.invuln > 0) return;

    const bonusScore = Math.max(120, Math.round(victim.r * 55));
    predator.score += bonusScore;
    growHoleArea(predator, victim.r * victim.r * 0.72);

    victim.alive = false;
    victim.respawnTimer = 2.5;
    victim.meshObj.group.visible = false;

    if (predator.isPlayer) {
      const cityDef = getCityDef(state.activeCityLevel);
      state.rivalsDevoured++;
      const isRevenge = state.revengeTarget === victim.name;
      if (isRevenge) state.revengeTarget = null;
      const baseReward = isRevenge ? 500 : 250;
      const reward = awardCash(Math.round(baseReward * cityDef.cashMult), victim.x, 1.5, victim.z);
      addFrenzyCharge(38);

      // Rival Devour grants heavy Boss ammo + huge growth & cash (zero timer inflation!)
      for (let k = 0; k < 2; k++) {
        state.ammoInventory.push({ type: 'tank', variant: k, dmg: PROP_CATALOG.tank.bossDmg, tier: 4, label: 'Rival Core' });
      }

      state.hitStop = 0.065;
      state.camPunch = 0.85;
      state.shake = 0.72;
      spawn3dShockwave(victim.x, victim.z, predator.r * 1.15, isRevenge ? '#fbbf24' : '#22d3ee');
      spawn3dCoinBurst(victim.x, victim.z, 9, 1.4);
      showToast(
        isRevenge ? `2× REVENGE! +$${reward}` : `DEVOURED ${victim.name.toUpperCase()}! +$${reward}`,
        isRevenge ? 'gold' : 'accent'
      );
      SFX.devourRival();
      hapticHeavy();
      checkGoalProgress();
    } else if (victim.isPlayer) {
      state.revengeTarget = predator.name;
      state.respawnTimer = 2.5;
      state.shake = 0.7;
      spawn3dShockwave(victim.x, victim.z, predator.r * 1.1, '#ef4444');
      if (ui.respawnHead) ui.respawnHead.textContent = `SWALLOWED BY ${predator.name.toUpperCase()}`;
      if (ui.respawnPill) ui.respawnPill.classList.remove('hidden');
      SFX.devourRival();
      hapticHeavy();
    }
  }

  function respawnHole(h) {
    h.alive = true;
    h.invuln = 2.2;
    h.r = Math.max(getStartRadius(h.isPlayer ? cloudState.startSizeLv : 1), h.r * 0.84);
    h.displayR = h.r;
    h.levelIdx = getLevelIndex(h.r);

    // Find a safe spot far from larger rivals
    let bestX = rand(-46, 46);
    let bestZ = rand(-46, 46);
    let bestMinD = -1;
    for (let tries = 0; tries < 10; tries++) {
      const tx = rand(-52, 52);
      const tz = rand(-52, 52);
      let minD = 999;
      const others = h.isPlayer ? state.rivals : [state.player, ...state.rivals];
      for (let i = 0; i < others.length; i++) {
        const o = others[i];
        if (!o || o === h || !o.alive) continue;
        minD = Math.min(minD, Math.hypot(tx - o.x, tz - o.z));
      }
      if (minD > bestMinD) {
        bestMinD = minD;
        bestX = tx;
        bestZ = tz;
      }
    }
    h.x = bestX;
    h.z = bestZ;
    h.meshObj.group.position.set(h.x, 0, h.z);
    h.meshObj.group.visible = true;
    spawn3dShockwave(h.x, h.z, h.r, h.glow);

    if (h.isPlayer && ui.respawnPill) {
      ui.respawnPill.classList.add('hidden');
      if (state.revengeTarget) {
        showToast(`2× REVENGE TARGET: ${state.revengeTarget.toUpperCase()}`, 'coral');
      }
    }
  }

  // Each city has a fixed target. Collecting better ammo must always help.
  function enterBossPhase() {
    if (state.phase !== 'PLAYING') return;
    const cityDef = getCityDef(state.activeCityLevel);
    state.phase = 'BOSS';
    state.bossTimeLeft = cityDef.bossSeconds;
    state.boss.active = true;
    state.boss.ko = false;
    state.boss.transitionT = 0;
    state.boss.hits = 0;
    state.boss.flash = 0;
    state.boss.recoil = 0;
    state.boss.fireCooldown = 0.16;
    state.boss.armorTriggered = false;
    state.boss.armorTimer = 0;
    state.boss.enraged = false;
    state.boss.stompShockTimer = 0;

    // Ensure player is alive & positioned facing the Mech Boss
    if (state.player) {
      state.player.alive = true;
      state.player.meshObj.group.visible = true;
      state.player.x = 0;
      state.player.z = 16;
      state.player.r = Math.max(state.player.r, 3.8);
      state.player.displayR = state.player.r;
      state.player.meshObj.group.position.set(0, 0, 16);
    }

    // Hide AI rivals & clear nearby arena props + distant cull for crisp boss silhouette & high FPS
    for (let i = 0; i < state.rivals.length; i++) {
      state.rivals[i].meshObj.group.visible = false;
    }
    for (let i = 0; i < state.props.length; i++) {
      const p = state.props[i];
      if (p.dead) continue;
      const inArena = Math.abs(p.x) < 24 && p.z > -32 && p.z < 30;
      const farAway = (p.x * p.x + p.z * p.z) > 64 * 64;
      p.mesh.visible = !inArena && !farAway;
    }

    state.ammoInventory.sort((a, b) => a.dmg - b.dmg);
    state.boss.maxHp = state.boss.hp = cityDef.bossHp;

    // Reveal 3D Giant Mech Boss at (0, 0, -14) with fresh materials
    gfx.bossObj.root.visible = true;
    gfx.bossObj.lastMatMode = 0;
    gfx.bossObj.root.position.set(0, 0, -14);
    gfx.bossObj.root.rotation.set(0, 0, 0);
    gfx.bossObj.root.scale.set(1, 1, 1);
    for (let i = 0; i < gfx.bossObj.hitMeshes.length; i++) {
      const hm = gfx.bossObj.hitMeshes[i];
      hm.material = hm.userData.origMat;
    }

    // Switch HUD cleanly to Boss Bar
    if (ui.goalPill) ui.goalPill.classList.add('hidden');
    if (ui.bossReadyBtn) ui.bossReadyBtn.classList.add('hidden');
    if (ui.lbPill) ui.lbPill.classList.add('hidden');
    if (ui.comboPill) ui.comboPill.classList.add('hidden');
    if (ui.respawnPill) ui.respawnPill.classList.add('hidden');
    if (ui.bossHud) {
      ui.bossHud.classList.remove('hidden');
      ui.bossHud.classList.remove('enraged');
    }
    if (ui.bossHudTitle) ui.bossHudTitle.textContent = cityDef.bossName;
    hudCache.bossPct = '';
    hudCache.bossWidth = '';
    hudCache.bossHint = '';
    hudCache.bossEnraged = false;
    updateBossUI();

    showToast(`${cityDef.bossName} · HOLD TO FIRE!`, 'coral');
    SFX.levelUp();
    hapticHeavy();
  }

  function fireBossAmmo() {
    if (state.phase !== 'BOSS' || state.boss.ko) return false;
    const item = state.ammoInventory.pop() ||
      { type: 'cone', variant: 0, dmg: 0, tier: 1, label: 'Reserve' };
    const mesh = acquirePropMesh(item.type, item.variant);
    const scaleBoost = item.tier >= 5 ? 0.52 : (item.tier >= 4 ? 0.68 : 1.0);
    mesh.scale.setScalar(scaleBoost);

    const sx = state.player.x + rand(-1.4, 1.4);
    const sz = state.player.z + rand(-0.6, 0.6);
    mesh.position.set(sx, 0.5, sz);
    gfx.fx3dGroup.add(mesh);

    const tx = rand(-3.4, 3.4);
    const ty = rand(6.2, 11.4);
    const tz = state.boss.z + 1.8;

    state.bossShots.push({
      mesh,
      sx, sy: 0.4, sz,
      tx, ty, tz,
      peakY: Math.max(13.5, ty + rand(4.5, 8.5)),
      t: 0,
      dur: rand(0.42, 0.54),
      rx: rand(-10, 10),
      ry: rand(-10, 10),
      rz: rand(-8, 8),
      dmg: (65 + item.dmg) * (state.frenzyTimer > 0 ? 1.4 : 1.0),
      tier: item.tier,
      label: item.label,
    });

    SFX.bossLaunch(state.boss.hits);
    hapticLight(state.runTime);
    updateBossUI();
    return true;
  }

  function onBossImpact(shot) {
    if (state.boss.ko) return;
    const cityDef = getCityDef(state.activeCityLevel);
    // Cap single-shot damage so Boss delivers a dramatic 7-11s multi-volley fight!
    const maxShotDmg = Math.max(115, Math.round(state.boss.maxHp * 0.068));
    let effDmg = Math.min(shot.dmg, maxShotDmg);
    if (state.boss.armorTimer > 0) {
      effDmg = Math.max(35, Math.round(effDmg * 0.62));
    }

    state.boss.hp = Math.max(0, state.boss.hp - effDmg);
    state.boss.hits++;
    state.boss.flash = 0.08;
    state.boss.recoil = Math.min(1.0, state.boss.recoil + (shot.tier >= 4 ? 0.6 : 0.32));

    state.shake = Math.min(1.0, state.shake + (shot.tier >= 4 ? 0.42 : 0.2));
    state.camPunch = Math.min(1.0, state.camPunch + 0.16);

    const dmgInt = Math.round(effDmg);
    if (state.player) state.player.score += Math.round(effDmg * 0.45);

    spawn3dDebris(shot.tx, shot.ty, shot.tz, shot.tier >= 4 ? 7 : 4);
    spawn3dCoinBurst(shot.tx, shot.tz + 2, shot.tier >= 4 ? 3 : 2, 2.2);
    awardCash(Math.max(12, Math.round(effDmg * 0.14 * cityDef.cashMult)), shot.tx, shot.ty, shot.tz);
    spawnPopText(
      shot.tx,
      shot.ty + 1.4,
      shot.tz,
      state.boss.armorTimer > 0 ? `-${dmgInt} ARMOR` : `-${dmgInt}`,
      state.boss.armorTimer > 0 ? '#fb923c' : (shot.tier >= 4 ? '#fbbf24' : '#ffffff'),
      shot.tier >= 4 ? 1.2 : 1.0
    );

    SFX.bossHit(state.boss.hits);
    if (shot.tier >= 4) hapticMedium();

    // 50% HP Boss Armor Phase: radial 3D shockwave + faster enraged stomp!
    if (!state.boss.armorTriggered && state.boss.hp > 0 && state.boss.hp <= state.boss.maxHp * 0.5) {
      state.boss.armorTriggered = true;
      state.boss.enraged = true;
      state.boss.armorTimer = 2.0;
      state.boss.stompShockTimer = 1.6;
      spawn3dShockwave(0, state.boss.z, 3.6, '#f97316');
      spawn3dShockwave(0, state.boss.z, 1.8, '#fde047');
      state.shake = 0.9;
      state.camPunch = 0.72;
      showToast('BOSS ARMOR OVERDRIVE!', 'coral');
      SFX.frenzy();
      hapticHeavy();
    }

    updateBossUI();

    if (state.boss.hp <= 0) {
      state.boss.ko = true;
      state.boss.armorTimer = 0;
      cloudState.bossKills++;
      const koCash = Math.round(500 * cityDef.cashMult);
      if (state.player) state.player.score += 1200 * state.activeCityLevel;
      awardCash(koCash, 0, 9, state.boss.z);
      spawn3dDebris(0, 9, state.boss.z, 28, [MAT.bossCrimson, MAT.bossGold, MAT.bossCore, MAT.gold]);
      spawn3dShockwave(0, state.boss.z, 4.0, '#fbbf24');
      spawn3dCoinBurst(0, state.boss.z, 16, 4.5);
      state.shake = 1.0;
      state.camPunch = 1.0;
      showToast(`${cityDef.bossName} DESTROYED! +$${koCash}`, 'gold');
      SFX.bossKo();
      hapticHeavy();

      setTimeout(() => {
        if (state.phase === 'BOSS') finishMatch();
      }, 1350);
    }
  }

  function updateBossUI() {
    if (!ui.bossHud) return;
    const pct = Math.ceil((state.boss.hp / Math.max(1, state.boss.maxHp)) * 100);
    const pctTxt = state.boss.armorTimer > 0 ? `ARMOR · ${pct}%` : `${pct}% HP`;
    if (ui.bossHpPct && hudCache.bossPct !== pctTxt) {
      hudCache.bossPct = pctTxt;
      ui.bossHpPct.textContent = pctTxt;
    }
    const wStr = `${pct}%`;
    if (ui.bossHpFill && hudCache.bossWidth !== wStr) {
      hudCache.bossWidth = wStr;
      ui.bossHpFill.style.width = wStr;
    }
    if (hudCache.bossEnraged !== state.boss.enraged) {
      hudCache.bossEnraged = state.boss.enraged;
      ui.bossHud.classList.toggle('enraged', state.boss.enraged);
    }
    const hint = state.boss.ko
      ? 'BOSS DESTROYED!'
      : (state.boss.armorTimer > 0
        ? `ARMOR SHIELD ACTIVE · ${state.ammoInventory.length} AMMO`
        : `HOLD TO FIRE FASTER · ${state.ammoInventory.length || 'RESERVE'} AMMO`);
    if (ui.bossAmmoHint && hudCache.bossHint !== hint) {
      hudCache.bossHint = hint;
      ui.bossAmmoHint.textContent = hint;
    }
  }

  // ===== SIMULATION STEP =====
  function getSortedLeaderboard() {
    const list = [];
    if (state.player) list.push(state.player);
    for (let i = 0; i < state.rivals.length; i++) list.push(state.rivals[i]);
    list.sort((a, b) => (b.score - a.score) || (b.r - a.r));
    return list;
  }

  function stepSimulation(dt) {
    const cfg = getCfg();
    const gameSpd = cfg.moveSpeed;

    if (state.hitStop > 0) {
      state.hitStop = Math.max(0, state.hitStop - dt);
      return;
    }

    state.runTime += dt;
    state.shake = Math.max(0, state.shake - dt * 2.4);
    state.camPunch = Math.max(0, state.camPunch - dt * 3.2);
    if (state.timeBonusFlash > 0) state.timeBonusFlash = Math.max(0, state.timeBonusFlash - dt);

    // Goal clear flash timer -> advance to next goal
    if (state.goalClearFlash > 0) {
      state.goalClearFlash -= dt;
      if (state.goalClearFlash <= 0) {
        state.goalIndex++;
        if (state.goalIndex % GOALS.length === 0) state.goalLoop++;
        assignNextGoal();
      }
    }

    // Frenzy timer
    if (state.frenzyTimer > 0) {
      state.frenzyTimer = Math.max(0, state.frenzyTimer - dt);
      updateFrenzyUI();
    }

    // Combo decay
    if (state.combo > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        if (ui.comboPill) ui.comboPill.classList.add('hidden');
      } else if (ui.comboLineFill) {
        ui.comboLineFill.style.width = `${clamp(state.comboTimer / COMBO_WINDOW, 0, 1) * 100}%`;
      }
    }

    // Update 3D effects (always alive even on Result screen)
    update3dEffects(dt);
    update2dFxLists(dt);

    if (state.phase === 'PLAYING') {
      if (state.hasInteracted) {
        state.timeLeft -= dt;
        if (state.timeLeft <= 0) {
          state.timeLeft = 0;
          enterBossPhase();
          return;
        }
      }

      // Respawn player timer
      if (state.player && !state.player.alive) {
        state.respawnTimer -= dt;
        const rTxt = `Respawning in ${Math.max(0, state.respawnTimer).toFixed(1)}s · 2× Revenge Active`;
        if (ui.respawnSub && hudCache.respawnSub !== rTxt) {
          hudCache.respawnSub = rTxt;
          ui.respawnSub.textContent = rTxt;
        }
        if (state.respawnTimer <= 0) {
          respawnHole(state.player);
        }
      }

      // Update Player movement
      updatePlayerMovement(dt, gameSpd);

      // Update AI Rivals
      if (state.hasInteracted) {
        updateRivals(dt, gameSpd);
      }

      // Update Traffic & Prop Swallowing / Pull Physics
      updatePropsAndTraffic(dt, gameSpd);

      // Hole vs Hole devour collisions
      if (state.hasInteracted) {
        checkHoleCollisions();
      }

      // Replenish small/medium props lightly so the city always stays rich & juicy
      state.respawnPropTimer += dt;
      if (state.respawnPropTimer >= 2.2) {
        state.respawnPropTimer = 0;
        replenishCityProps();
      }

      // Update Hole Meshes
      syncHoleMeshes(dt);
    } else if (state.phase === 'BOSS') {
      stepBossPhase(dt);
      syncHoleMeshes(dt);
    }

    updateCameraAndSun(dt);

    // Throttled HUD updates
    state.hudAccum += dt;
    if (state.hudAccum >= 0.1) {
      state.hudAccum = 0;
      updateHudUI();
    }
  }

  function updatePlayerMovement(dt, gameSpd) {
    const p = state.player;
    if (!p || !p.alive) return;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

    let dx = state.joyX;
    let dz = state.joyZ;

    // Keyboard WASD / Arrows
    const kx = (state.keys.ArrowRight || state.keys.KeyD ? 1 : 0) - (state.keys.ArrowLeft || state.keys.KeyA ? 1 : 0);
    const kz = (state.keys.ArrowDown || state.keys.KeyS ? 1 : 0) - (state.keys.ArrowUp || state.keys.KeyW ? 1 : 0);
    if (kx !== 0 || kz !== 0) {
      const kl = Math.hypot(kx, kz) || 1;
      dx = kx / kl;
      dz = kz / kl;
    }

    const speedUpgrade = 1 + (cloudState.speedLv - 1) * 0.08;
    const frenzyBoost = state.frenzyTimer > 0 ? 1.35 : 1.0;
    const sizeScale = 1 + (p.r - 1.65) * 0.055;
    const maxSpd = 14.5 * gameSpd * speedUpgrade * frenzyBoost * sizeScale;

    p.vx = lerp(p.vx, dx * maxSpd, Math.min(1, dt * 13));
    p.vz = lerp(p.vz, dz * maxSpd, Math.min(1, dt * 13));

    const limit = HALF_WORLD - Math.min(p.r * 0.72, 6.5) - 1.5;
    p.x = clamp(p.x + p.vx * dt, -limit, limit);
    p.z = clamp(p.z + p.vz * dt, -limit, limit);
  }

  function updateRivals(dt, gameSpd) {
    for (let i = 0; i < state.rivals.length; i++) {
      const bot = state.rivals[i];
      if (!bot.alive) {
        bot.respawnTimer -= dt;
        if (bot.respawnTimer <= 0) respawnHole(bot);
        continue;
      }
      if (bot.invuln > 0) bot.invuln = Math.max(0, bot.invuln - dt);

      bot.aiTimer -= dt;
      if (bot.aiTimer <= 0) {
        bot.aiTimer = rand(0.32, 0.65);

        // 1. Check threat / prey among other holes
        let threat = null;
        let prey = null;
        let bestPreyD = 28;
        const allHoles = [state.player, ...state.rivals];
        for (let k = 0; k < allHoles.length; k++) {
          const o = allHoles[k];
          if (!o || o === bot || !o.alive || o.invuln > 0) continue;
          const d = Math.hypot(o.x - bot.x, o.z - bot.z);
          if (o.r > bot.r * 1.15 && d < 22) {
            threat = o;
            break;
          }
          if (bot.style === 'hunter' && bot.r > o.r * 1.18 && d < bestPreyD) {
            bestPreyD = d;
            prey = o;
          }
        }

        if (threat) {
          const ang = Math.atan2(bot.z - threat.z, bot.x - threat.x);
          bot.aiTx = clamp(bot.x + Math.cos(ang) * 26, -HALF_WORLD + 8, HALF_WORLD - 8);
          bot.aiTz = clamp(bot.z + Math.sin(ang) * 26, -HALF_WORLD + 8, HALF_WORLD - 8);
        } else if (prey) {
          bot.aiTx = prey.x;
          bot.aiTz = prey.z;
        } else {
          // Pick best nearby edible prop
          let bestProp = null;
          let bestVal = -1;
          for (let j = 0; j < state.props.length; j += 2) {
            const pr = state.props[j];
            if (pr.dead || pr.swallowing || pr.reqR > bot.r * 0.96) continue;
            const d = Math.hypot(pr.x - bot.x, pr.z - bot.z);
            if (d > 42) continue;
            const val = (pr.score + 10) / (d + 4);
            if (val > bestVal) {
              bestVal = val;
              bestProp = pr;
            }
          }
          if (bestProp) {
            bot.aiTx = bestProp.x;
            bot.aiTz = bestProp.z;
          } else {
            bot.aiTx = rand(-52, 52);
            bot.aiTz = rand(-52, 52);
          }
        }
      }

      const dx = bot.aiTx - bot.x;
      const dz = bot.aiTz - bot.z;
      const dist = Math.hypot(dx, dz);
      const spd = 11.4 * gameSpd * bot.speedMult * (1 + (bot.r - 1.65) * 0.042);
      if (dist > 0.6) {
        bot.vx = lerp(bot.vx, (dx / dist) * spd, Math.min(1, dt * 8));
        bot.vz = lerp(bot.vz, (dz / dist) * spd, Math.min(1, dt * 8));
      }

      const limit = HALF_WORLD - Math.min(bot.r * 0.7, 6.0) - 2.0;
      bot.x = clamp(bot.x + bot.vx * dt, -limit, limit);
      bot.z = clamp(bot.z + bot.vz * dt, -limit, limit);
    }
  }

  function updatePropsAndTraffic(dt, gameSpd) {
    const magnetUpgrade = 1 + (cloudState.magnetLv - 1) * 0.22;
    const playerFrenzy = state.frenzyTimer > 0;
    const activeHoles = [];
    if (state.hasInteracted && state.player && state.player.alive) activeHoles.push(state.player);
    if (state.hasInteracted) {
      for (let i = 0; i < state.rivals.length; i++) {
        if (state.rivals[i].alive) activeHoles.push(state.rivals[i]);
      }
    }

    // Camera-radius distance culling so only props inside the viewport are submitted to WebGL!
    const focusX = state.player ? state.player.x : 0;
    const focusZ = state.player ? state.player.z : 0;
    const cullR = Math.max(46, (state.player ? state.player.displayR : 1.65) * 12);
    const cullR2 = cullR * cullR;

    for (let i = state.props.length - 1; i >= 0; i--) {
      const p = state.props[i];
      if (p.dead) continue;

      // 1. REAL 3D COLLAPSE-INTO-HOLE ANIMATION!
      if (p.swallowing) {
        p.swallowT += dt / 0.34;
        const t = Math.min(1, p.swallowT);
        const hole = p.swallowBy;
        const hx = hole ? hole.x : p.startX;
        const hz = hole ? hole.z : p.startZ;

        const spiralEase = 1 - Math.pow(1 - Math.min(1, t * 1.45), 2);
        const angle = t * 2.6;
        const radOff = (1 - spiralEase) * Math.hypot(p.startX - hx, p.startZ - hz);
        const baseA = Math.atan2(p.startZ - hz, p.startX - hx) + angle;
        p.x = hx + Math.cos(baseA) * radOff;
        p.z = hz + Math.sin(baseA) * radOff;
        p.y = -12.0 * t * t;

        const tilt = 0.87 * Math.sin(t * Math.PI * 0.55);
        p.mesh.visible = true;
        p.mesh.position.set(p.x, p.y, p.z);
        p.mesh.rotation.set(p.tiltAxisX * tilt, p.rotY + t * 1.8, p.tiltAxisZ * tilt);

        const sc = t < 0.32 ? 1.0 : Math.max(0.02, 1.0 - (t - 0.32) / 0.68);
        p.mesh.scale.setScalar(sc);

        if (t >= 1) {
          p.dead = true;
          releasePropMesh(p.mesh);
          state.props.splice(i, 1);
        }
        continue;
      }

      // 2. Cruising 3D Traffic on Roads
      if (p.moving) {
        const step = p.speed * gameSpd * dt * p.dir;
        if (p.axis === 'x') {
          p.x += step;
          if (p.x > HALF_WORLD - 5) p.x = -HALF_WORLD + 5;
          if (p.x < -HALF_WORLD + 5) p.x = HALF_WORLD - 5;
        } else {
          p.z += step;
          if (p.z > HALF_WORLD - 5) p.z = -HALF_WORLD + 5;
          if (p.z < -HALF_WORLD + 5) p.z = HALF_WORLD - 5;
        }
      }

      // Distance culling check
      const cdx = p.x - focusX;
      const cdz = p.z - focusZ;
      const inView = (cdx * cdx + cdz * cdz) < cullR2;
      if (p.mesh.visible !== inView) p.mesh.visible = inView;
      if (inView) {
        if (p.moving) p.mesh.position.set(p.x, 0, p.z);
        // Floating crystal spin on visible vaults
        if (p.isVault && p.mesh.userData && p.mesh.userData.gem) {
          p.mesh.userData.gem.rotation.y += dt * 2.4;
        }
        // Spinning 3D Golden Growth Core + XZ halo ring (rotation.y!)
        if (p.isPowerCore && p.mesh.userData) {
          if (p.mesh.userData.clockSpin) {
            p.mesh.userData.clockSpin.rotation.y += dt * 2.2;
            p.mesh.userData.clockSpin.position.y = 1.45 + Math.sin(state.runTime * 3.4 + p.id) * 0.22;
          }
          if (p.mesh.userData.clockHalo) {
            p.mesh.userData.clockHalo.rotation.y -= dt * 2.6;
          }
        }
      }

      // 3. Magnetic Gravity Pull & Swallow Check against active holes
      for (let h = 0; h < activeHoles.length; h++) {
        const hole = activeHoles[h];
        if (hole.r < p.reqR) continue;
        // Rivals don't steal player's Golden Growth Cores
        if (p.isPowerCore && !hole.isPlayer) continue;

        const dx = hole.x - p.x;
        const dz = hole.z - p.z;
        const distSq = dx * dx + dz * dz;

        const swallowDist = hole.r * (p.tier === 1 ? 0.98 : 0.90);
        if (distSq <= swallowDist * swallowDist) {
          beginPropSwallow(p, hole);
          break;
        }

        const pullMult = hole.isPlayer
          ? (playerFrenzy ? 2.55 : 1.48) * magnetUpgrade
          : 1.28;
        const pullR = hole.r * pullMult;
        if (distSq < pullR * pullR) {
          const dist = Math.sqrt(distSq) || 1;
          const pullStrength = (1 - dist / pullR) * (hole.isPlayer && playerFrenzy ? 17.5 : 8.2) * (hole.isPlayer ? magnetUpgrade : 1.0);
          p.x += (dx / dist) * pullStrength * dt;
          p.z += (dz / dist) * pullStrength * dt;
          if (inView) {
            p.mesh.position.set(p.x, 0, p.z);
            const lean = (1 - dist / pullR) * 0.24;
            p.mesh.rotation.set((-dz / dist) * lean, p.rotY, (dx / dist) * lean);
          }
        } else if (inView && !p.moving && (p.mesh.rotation.x !== 0 || p.mesh.rotation.z !== 0)) {
          p.mesh.rotation.x *= 0.85;
          p.mesh.rotation.z *= 0.85;
        }
      }
    }
  }

  function checkHoleCollisions() {
    const all = [];
    if (state.player && state.player.alive) all.push(state.player);
    for (let i = 0; i < state.rivals.length; i++) {
      if (state.rivals[i].alive) all.push(state.rivals[i]);
    }

    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i];
        const b = all[j];
        if (!a.alive || !b.alive) continue;
        const d = Math.hypot(a.x - b.x, a.z - b.z);
        if (a.r >= b.r * 1.14 && d < a.r * 0.78) {
          devourHole(a, b);
        } else if (b.r >= a.r * 1.14 && d < b.r * 0.78) {
          devourHole(b, a);
        }
      }
    }
  }

  function replenishCityProps() {
    if (state.props.length >= 165) return;
    const pLv = state.player ? LEVELS[state.player.levelIdx].lv : 1;
    const pool = pLv >= 4
      ? ['tree', 'taxi', 'firetruck', 'bus', 'townhouse', 'burger', 'tank', 'vaultchest']
      : (pLv >= 2
        ? ['bench', 'tree', 'scooter', 'umbrella', 'minivault', 'taxi', 'icecream']
        : ['cone', 'hydrant', 'bush', 'bench', 'tree', 'scooter', 'umbrella', 'minivault']);
    for (let k = 0; k < 5; k++) {
      const rx = rand(-56, 56);
      const rz = rand(-56, 56);
      if (state.player && Math.hypot(rx - state.player.x, rz - state.player.z) < 18) continue;
      spawnProp(pick(pool), rx, rz, rand(0, Math.PI * 2));
    }
    // Also spawn a fresh cruising taxi if road vehicles are running low
    const cars = state.props.filter(p => p.moving).length;
    if (cars < 14) {
      const roadPos = pick(ROAD_CENTERS);
      const dir = Math.random() < 0.5 ? 1 : -1;
      const vType = pick(['taxi', 'icecream', 'firetruck', 'bus']);
      spawnProp(vType, dir > 0 ? -HALF_WORLD + 6 : HALF_WORLD - 6, roadPos + dir * 1.45, dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, {
        moving: true,
        axis: 'x',
        dir,
        laneCoord: roadPos + dir * 1.45,
        speed: 6.5,
      });
    }
  }

  function syncHoleMeshes(dt) {
    const all = state.player ? [state.player, ...state.rivals] : state.rivals;
    for (let i = 0; i < all.length; i++) {
      const h = all[i];
      if (!h || !h.meshObj) continue;
      h.displayR = lerp(h.displayR, h.r, Math.min(1, dt * 8.5));
      const m = h.meshObj;
      m.group.position.set(h.x, 0, h.z);
      m.group.scale.set(h.displayR, 1, h.displayR);

      const isPlayerFrenzy = h.isPlayer && state.frenzyTimer > 0;
      h.spin += dt * (isPlayerFrenzy ? 4.8 : 1.7);
      m.vortex.rotation.y = h.spin;

      if (h.isPlayer) {
        if (isPlayerFrenzy) {
          m.rimMat.emissive.set('#fbbf24');
          m.rimMat.emissiveIntensity = 2.05;
          m.outerMat.color.set('#fde047');
          m.auraMat.color.set('#fbbf24');
          m.auraMat.opacity = 0.42 + Math.sin(state.runTime * 14) * 0.1;
          m.aura.scale.setScalar(1.38 + Math.sin(state.runTime * 10) * 0.08);
        } else {
          m.rimMat.emissive.set('#38bdf8');
          m.rimMat.emissiveIntensity = 1.32;
          m.outerMat.color.set('#22d3ee');
          m.auraMat.color.set('#38bdf8');
          m.auraMat.opacity = 0.22;
          m.aura.scale.setScalar(1.0 + Math.sin(state.runTime * 4) * 0.04);
        }
      }
    }
  }

  function stepBossPhase(dt) {
    const b = state.boss;
    b.transitionT = Math.min(1, b.transitionT + dt * 1.35);

    if (!b.ko) {
      state.bossTimeLeft -= dt;
      if (state.bossTimeLeft <= 0) {
        state.bossTimeLeft = 0;
        finishMatch();
        return;
      }

      if (b.armorTimer > 0) {
        b.armorTimer = Math.max(0, b.armorTimer - dt);
        if (b.armorTimer === 0) updateBossUI();
      }

      if (b.enraged) {
        b.stompShockTimer -= dt;
        if (b.stompShockTimer <= 0) {
          b.stompShockTimer = 2.1;
          spawn3dShockwave(0, b.z, 2.2, '#f97316');
          state.shake = Math.max(state.shake, 0.28);
        }
      }

      // Auto-fire baseline (0.34s) + Hold/Tap/Space Turbo (0.13s) so Boss bombardment never stalls!
      b.fireCooldown -= dt;
      const turbo = state.pointerDown || state.keys.Space;
      if (b.fireCooldown <= 0) {
        fireBossAmmo();
        b.fireCooldown += turbo
          ? (state.frenzyTimer > 0 ? 0.11 : 0.14)
          : 0.34;
      }
    }

    // Animate 3D Articulated Mech Boss (speeds up stomp in enraged 50% Armor Phase!)
    const bo = gfx.bossObj;
    const t = state.runTime;
    if (b.ko) {
      bo.root.position.y = lerp(bo.root.position.y, -4.5, dt * 3.5);
      bo.root.rotation.x = lerp(bo.root.rotation.x, -0.75, dt * 3.2);
      bo.root.rotation.z = lerp(bo.root.rotation.z, 0.28, dt * 3.2);
    } else {
      const stompRate = b.enraged ? 7.4 : 4.2;
      const stomp = Math.sin(t * stompRate);
      b.recoil = Math.max(0, b.recoil - dt * 4.2);
      bo.root.position.set(0, Math.abs(stomp) * (b.enraged ? 0.52 : 0.35), b.z - b.recoil * 2.2);
      bo.torso.position.y = 7.2 + Math.sin(t * (b.enraged ? 5.2 : 3.0)) * 0.25;
      bo.torso.rotation.x = -b.recoil * 0.24;
      bo.leftLeg.position.y = Math.max(0, stomp) * (b.enraged ? 0.85 : 0.55);
      bo.rightLeg.position.y = Math.max(0, -stomp) * (b.enraged ? 0.85 : 0.55);
      bo.leftArm.rotation.x = -0.25 + Math.sin(t * (b.enraged ? 6.4 : 3.8)) * 0.22 - b.recoil * 0.35;
      bo.rightArm.rotation.x = -0.25 - Math.sin(t * (b.enraged ? 6.4 : 3.8)) * 0.22 - b.recoil * 0.35;
      bo.head.rotation.y = Math.sin(t * (b.enraged ? 3.8 : 2.1)) * 0.18;
      const corePulse = 1.0 + Math.sin(t * (b.enraged ? 14.0 : 8.0)) * (b.enraged ? 0.18 : 0.1);
      bo.core.scale.set(1.32 * corePulse, 1.32 * corePulse, 0.9);
    }

    // Hit white flash OR golden Armor Shield glow swap
    const prevFlash = b.flash > 0;
    if (b.flash > 0) b.flash = Math.max(0, b.flash - dt);
    const useFlash = b.flash > 0;
    const useShield = !useFlash && b.armorTimer > 0 && ((t * 10) | 0) % 2 === 0;
    if (prevFlash || b.armorTimer > 0 || bo.lastMatMode) {
      const mode = useFlash ? 1 : (useShield ? 2 : 0);
      if (bo.lastMatMode !== mode) {
        bo.lastMatMode = mode;
        for (let i = 0; i < bo.hitMeshes.length; i++) {
          const m = bo.hitMeshes[i];
          m.material = mode === 1 ? MAT.bossFlash : (mode === 2 ? MAT.bossShield : m.userData.origMat);
        }
      }
    }

    // Update parabolic spinning 3D projectiles
    for (let i = state.bossShots.length - 1; i >= 0; i--) {
      const s = state.bossShots[i];
      s.t += dt / s.dur;
      const u = Math.min(1, s.t);
      const x = lerp(s.sx, s.tx, u);
      const z = lerp(s.sz, s.tz, u);
      const arc = 4 * u * (1 - u) * (s.peakY - lerp(s.sy, s.ty, u));
      const y = lerp(s.sy, s.ty, u) + arc;
      s.mesh.position.set(x, y, z);
      s.mesh.rotation.x += s.rx * dt;
      s.mesh.rotation.y += s.ry * dt;
      s.mesh.rotation.z += s.rz * dt;

      if (u >= 1) {
        releasePropMesh(s.mesh);
        state.bossShots.splice(i, 1);
        onBossImpact(s);
      }
    }
  }

  function update3dEffects(dt) {
    // Pooled spinning 3D gold coins
    for (let i = state.coins3d.length - 1; i >= 0; i--) {
      const c = state.coins3d[i];
      c.life += dt;
      c.vy -= 26 * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.mesh.rotation.y += 11 * dt;
      const remain = 1 - c.life / c.maxLife;
      if (remain <= 0 || c.mesh.position.y < -0.5) {
        if (c.mesh.parent) c.mesh.parent.remove(c.mesh);
        c.mesh.visible = false;
        coinPool.push(c.mesh);
        state.coins3d.splice(i, 1);
      } else {
        c.mesh.scale.setScalar(Math.min(1, remain * 2.4));
      }
    }

    // Pooled expanding 3D shockwave toruses (zero material dispose!)
    for (let i = state.shocks3d.length - 1; i >= 0; i--) {
      const s = state.shocks3d[i];
      s.life += dt;
      const t = s.life / s.maxLife;
      if (t >= 1) {
        if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
        s.mesh.visible = false;
        shockPool.push({ mesh: s.mesh, mat: s.mat });
        state.shocks3d.splice(i, 1);
      } else {
        const ease = 1 - Math.pow(1 - t, 3);
        const rad = lerp(s.startR, s.endR, ease);
        s.mesh.scale.set(rad, 1, rad);
        s.mat.opacity = (1 - t) * 0.85;
      }
    }

    // Pooled 3D Mech Boss debris cubes
    for (let i = state.debris3d.length - 1; i >= 0; i--) {
      const d = state.debris3d[i];
      d.life += dt;
      d.vy -= 28 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      if (d.mesh.position.y < 0.25) {
        d.mesh.position.y = 0.25;
        d.vy = Math.abs(d.vy) * 0.45;
        d.vx *= 0.72;
        d.vz *= 0.72;
      }
      d.mesh.rotation.x += d.rx * dt;
      d.mesh.rotation.y += d.ry * dt;
      const remain = 1 - d.life / d.maxLife;
      if (remain <= 0) {
        if (d.mesh.parent) d.mesh.parent.remove(d.mesh);
        d.mesh.visible = false;
        debrisPool.push(d.mesh);
        state.debris3d.splice(i, 1);
      } else if (remain < 0.3) {
        d.mesh.scale.multiplyScalar(0.92);
      }
    }
  }

  function update2dFxLists(dt) {
    // Curved flying HUD coins
    for (let i = state.flyingCoins.length - 1; i >= 0; i--) {
      const c = state.flyingCoins[i];
      c.t += dt / c.dur;
      if (c.t >= 1) {
        state.flyingCoins.splice(i, 1);
        popCashCounter();
        SFX.coin();
      }
    }
    // Floating score pop texts
    for (let i = state.popTexts.length - 1; i >= 0; i--) {
      const p = state.popTexts[i];
      p.life += dt;
      p.y -= 56 * dt;
      if (p.life >= p.maxLife) {
        state.popTexts.splice(i, 1);
      }
    }
  }

  function updateCameraAndSun(dt) {
    const p = state.player;
    if (!p) return;

    let targetCamX, targetCamY, targetCamZ;
    let targetLookX, targetLookY, targetLookZ;

    if (state.phase === 'BOSS') {
      // Dramatic lower hero showdown camera framing foreground Black Hole + towering 3D Mech Boss!
      targetCamX = Math.sin(state.runTime * 0.4) * 1.4;
      targetCamY = 17.5;
      targetCamZ = 34.5;
      targetLookX = 0;
      targetLookY = 5.4;
      targetLookZ = -4.5;
    } else {
      // Dynamic Oblique Perspective Camera: heroic framing so LV 1 -> LV 6 growth looks MASSIVE!
      const growT = clamp((p.displayR - 1.6) / (MAX_HOLE_R - 1.6), 0, 1);
      const wantH = lerp(21, 46, Math.pow(growT, 0.82)) - state.camPunch * 2.2;
      const wantD = lerp(15, 32, Math.pow(growT, 0.82)) - state.camPunch * 1.5;
      state.camHeight = lerp(state.camHeight, wantH, Math.min(1, dt * 4.5));
      state.camDist = lerp(state.camDist, wantD, Math.min(1, dt * 4.5));

      if (!state.hasInteracted) {
        // Gentle live city showcase orbit before first touch/drag!
        const ang = Math.sin(state.runTime * 0.35) * 0.38;
        targetCamX = p.x + Math.sin(ang) * state.camDist;
        targetCamY = state.camHeight + 1.5;
        targetCamZ = p.z + Math.cos(ang) * state.camDist;
      } else {
        targetCamX = p.x;
        targetCamY = state.camHeight;
        targetCamZ = p.z + state.camDist;
      }
      targetLookX = p.x;
      targetLookY = 0;
      targetLookZ = p.z - 1.2;
    }

    const smooth = Math.min(1, dt * (state.phase === 'BOSS' ? 3.8 : 7.5));
    gfx.camPos.x = lerp(gfx.camPos.x, targetCamX, smooth);
    gfx.camPos.y = lerp(gfx.camPos.y, targetCamY, smooth);
    gfx.camPos.z = lerp(gfx.camPos.z, targetCamZ, smooth);
    gfx.camLook.x = lerp(gfx.camLook.x, targetLookX, smooth);
    gfx.camLook.y = lerp(gfx.camLook.y, targetLookY, smooth);
    gfx.camLook.z = lerp(gfx.camLook.z, targetLookZ, smooth);

    const shakeMag = state.shake * state.shake * 0.85;
    gfx.camera.position.set(
      gfx.camPos.x + (Math.random() - 0.5) * shakeMag,
      gfx.camPos.y + (Math.random() - 0.5) * shakeMag * 0.6,
      gfx.camPos.z + (Math.random() - 0.5) * shakeMag
    );
    gfx.camera.lookAt(gfx.camLook);
    if (gfx.skyDome) gfx.skyDome.position.copy(gfx.camera.position);

    // Keep crisp 1024x1024 soft shadow camera tightly centered on player (or Boss arena)!
    const scx = state.phase === 'BOSS' ? 0 : p.x;
    const scz = state.phase === 'BOSS' ? 0 : p.z;
    const shadowHalf = state.phase === 'BOSS' ? 28 : lerp(22, 48, clamp((p.displayR - 1.6) / 13, 0, 1));
    const sun = gfx.sunLight;
    sun.position.set(scx + 30, 56, scz + 26);
    sun.target.position.set(scx, 0, scz);
    if (Math.abs(sun.shadow.camera.right - shadowHalf) > 1.5) {
      sun.shadow.camera.left = -shadowHalf;
      sun.shadow.camera.right = shadowHalf;
      sun.shadow.camera.top = shadowHalf;
      sun.shadow.camera.bottom = -shadowHalf;
      sun.shadow.camera.updateProjectionMatrix();
    }
  }

  // ===== RENDERING (CINEMATIC 2-PASS HDR BLOOM + SPLIT-TONE + FX OVERLAY) =====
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
  }

  function renderFxOverlay() {
    if (!fxCtx) return;
    fxCtx.save();
    fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
    fxCtx.clearRect(0, 0, viewW, viewH);

    // 1. Clean Rival Badges & Directional Edge Indicators (ONLY close EATABLE or DANGER!)
    if (state.phase === 'PLAYING' && state.player) {
      const pad = 28;
      for (let i = 0; i < state.rivals.length; i++) {
        const rv = state.rivals[i];
        if (!rv.alive) continue;
        const dist = Math.hypot(rv.x - state.player.x, rv.z - state.player.z);
        const eatable = state.player.r >= rv.r * 1.14;
        const danger = rv.r >= state.player.r * 1.14;
        const isRevenge = state.revengeTarget === rv.name;

        const scr = projectToScreen(rv.x, 0.4, rv.z);
        const onScreen = scr.inFront && scr.x > 20 && scr.x < viewW - 20 && scr.y > 70 && scr.y < viewH - 40;

        if (onScreen) {
          // Subtle crisp frosted name pill floating above rival hole
          const label = isRevenge ? `2× ${rv.name}` : rv.name;
          fxCtx.font = '800 12px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
          const tw = fxCtx.measureText(label).width;
          const bw = tw + 18;
          const bh = 22;
          const bx = scr.x - bw * 0.5;
          const by = scr.y - Math.max(26, rv.displayR * 5.2);

          fxCtx.fillStyle = isRevenge ? 'rgba(251, 191, 36, 0.94)'
            : (eatable ? 'rgba(16, 185, 129, 0.9)' : (danger ? 'rgba(239, 68, 68, 0.9)' : 'rgba(255, 255, 255, 0.84)'));
          drawRoundedRect(fxCtx, bx, by, bw, bh, 11);
          fxCtx.fill();

          fxCtx.fillStyle = (eatable || danger || isRevenge) ? '#ffffff' : '#0f172a';
          fxCtx.textAlign = 'center';
          fxCtx.textBaseline = 'middle';
          fxCtx.fillText(label, scr.x, by + bh * 0.5 + 0.5);
        } else if ((eatable || danger || isRevenge) && dist < 56) {
          // Clean screen-edge arrow ONLY when close EATABLE (mint/gold) or DANGER (coral)
          const dx = (scr.inFront ? scr.x : viewW - scr.x) - viewW * 0.5;
          const dy = (scr.inFront ? scr.y : viewH - scr.y) - viewH * 0.5;
          const ang = Math.atan2(dy, dx);
          const edgeX = clamp(viewW * 0.5 + Math.cos(ang) * (viewW * 0.5 - pad), pad, viewW - pad);
          const edgeY = clamp(viewH * 0.5 + Math.sin(ang) * (viewH * 0.5 - pad), 110, viewH - 96);

          fxCtx.save();
          fxCtx.translate(edgeX, edgeY);
          fxCtx.rotate(ang);
          fxCtx.fillStyle = isRevenge ? '#f59e0b' : (eatable ? '#10b981' : '#ff5a5f');
          fxCtx.strokeStyle = '#ffffff';
          fxCtx.lineWidth = 2.5;
          fxCtx.beginPath();
          fxCtx.moveTo(13, 0);
          fxCtx.lineTo(-9, -8);
          fxCtx.lineTo(-5, 0);
          fxCtx.lineTo(-9, 8);
          fxCtx.closePath();
          fxCtx.fill();
          fxCtx.stroke();
          fxCtx.restore();
        }
      }

      // Subtle floating SIZE+ badge above visible Golden Growth Cores
      for (let i = 0; i < state.props.length; i++) {
        const pr = state.props[i];
        if (!pr.isPowerCore || pr.dead || pr.swallowing || !pr.mesh.visible) continue;
        const scr = projectToScreen(pr.x, 3.0, pr.z);
        if (scr.inFront && scr.x > 24 && scr.x < viewW - 24 && scr.y > 76 && scr.y < viewH - 40) {
          const bw = 48;
          const bh = 20;
          const bx = scr.x - bw * 0.5;
          const by = scr.y - 16;
          fxCtx.fillStyle = 'rgba(245, 158, 11, 0.94)';
          drawRoundedRect(fxCtx, bx, by, bw, bh, 10);
          fxCtx.fill();
          fxCtx.fillStyle = '#ffffff';
          fxCtx.font = '900 11px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
          fxCtx.textAlign = 'center';
          fxCtx.textBaseline = 'middle';
          fxCtx.fillText('SIZE+', scr.x, by + bh * 0.5 + 0.5);
        }
      }
    }

    // 2. Curved Flying Gold Coins -> Top-Left Cash Counter
    for (let i = 0; i < state.flyingCoins.length; i++) {
      const c = state.flyingCoins[i];
      if (c.t < 0) continue;
      const u = clamp(c.t, 0, 1);
      const inv = 1 - u;
      const x = inv * inv * c.x0 + 2 * inv * u * c.cx + u * u * c.x1;
      const y = inv * inv * c.y0 + 2 * inv * u * c.cy + u * u * c.y1;
      const rad = lerp(10.5, 7.5, u);

      fxCtx.fillStyle = '#fbbf24';
      fxCtx.strokeStyle = '#fffbeb';
      fxCtx.lineWidth = 2;
      fxCtx.beginPath();
      fxCtx.arc(x, y, rad, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.stroke();
    }

    // 3. Crisp Floating Score Pops
    for (let i = 0; i < state.popTexts.length; i++) {
      const p = state.popTexts[i];
      const u = p.life / p.maxLife;
      const alpha = u < 0.7 ? 1 : (1 - u) / 0.3;
      const popScale = u < 0.14 ? lerp(0.65, 1.15, u / 0.14) : lerp(1.15, 0.96, (u - 0.14) / 0.86);
      fxCtx.save();
      fxCtx.globalAlpha = clamp(alpha, 0, 1);
      fxCtx.translate(p.x, p.y);
      fxCtx.scale(popScale * p.scale, popScale * p.scale);
      fxCtx.font = '900 18px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.lineWidth = 4;
      fxCtx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
      fxCtx.strokeText(p.text, 0, 0);
      fxCtx.fillStyle = p.color;
      fxCtx.fillText(p.text, 0, 0);
      fxCtx.restore();
    }

    // 4. Subtle Airy Frosted Joystick Ring ONLY while dragging in Phase 1
    if (state.phase === 'PLAYING' && state.pointerDown && state.hasInteracted) {
      fxCtx.save();
      fxCtx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
      fxCtx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      fxCtx.lineWidth = 2.5;
      fxCtx.beginPath();
      fxCtx.arc(state.originX, state.originY, 44, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.stroke();

      fxCtx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      fxCtx.beginPath();
      fxCtx.arc(state.originX + state.joyX * 34, state.originY + state.joyZ * 34, 15, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }

    fxCtx.restore();
  }

  function drawRoundedRect(ctx2d, x, y, w, h, r) {
    ctx2d.beginPath();
    ctx2d.moveTo(x + r, y);
    ctx2d.arcTo(x + w, y, x + w, y + h, r);
    ctx2d.arcTo(x + w, y + h, x, y + h, r);
    ctx2d.arcTo(x, y + h, x, y, r);
    ctx2d.arcTo(x, y, x + w, y, r);
    ctx2d.closePath();
  }

  // ===== HUD UPDATES =====
  function formatTime(secs) {
    const s = Math.max(0, Math.ceil(secs));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem < 10 ? '0' : ''}${rem}`;
  }

  let comboPopTimer = 0;
  function updateComboUI() {
    if (!ui.comboPill) return;
    if (state.combo >= 2 && state.phase === 'PLAYING') {
      ui.comboPill.classList.remove('hidden');
      if (ui.comboVal) ui.comboVal.textContent = `×${state.combo} COMBO`;
      ui.comboPill.classList.add('pop');
      clearTimeout(comboPopTimer);
      comboPopTimer = setTimeout(() => ui.comboPill && ui.comboPill.classList.remove('pop'), 130);
    }
  }

  function updateHudUI() {
    if (!ui || !state.player) return;

    // Top-Center Timer (dirty-checked!)
    const rem = state.phase === 'BOSS' ? state.bossTimeLeft : state.timeLeft;
    if (ui.timerDisplay) {
      const tStr = formatTime(rem);
      if (hudCache.timer !== tStr) {
        hudCache.timer = tStr;
        ui.timerDisplay.textContent = tStr;
      }
      const isUrgent = rem <= 10 && rem > 0;
      if (hudCache.timerUrgent !== isUrgent) {
        hudCache.timerUrgent = isUrgent;
        ui.timerDisplay.classList.toggle('urgent', isUrgent);
      }
      const isBonus = state.timeBonusFlash > 0;
      if (hudCache.timerBonus !== isBonus) {
        hudCache.timerBonus = isBonus;
        ui.timerDisplay.classList.toggle('time-bonus', isBonus);
      }
    }

    // Top-Left Cash (dirty-checked!)
    if (ui.cashVal) {
      const cStr = `$${state.runCash.toLocaleString()}`;
      if (hudCache.cash !== cStr) {
        hudCache.cash = cStr;
        ui.cashVal.textContent = cStr;
      }
    }

    // Top-Center Slender Level Bar (dirty-checked!)
    const p = state.player;
    const lv = LEVELS[p.levelIdx];
    const nextLv = LEVELS[p.levelIdx + 1];
    let pct = 100;
    if (nextLv) {
      pct = clamp(((p.r - lv.minR) / Math.max(0.1, nextLv.minR - lv.minR)) * 100, 6, 100);
    }
    const pctStr = `${pct.toFixed(1)}%`;
    if (ui.lvPillFill && hudCache.lvPct !== pctStr) {
      hudCache.lvPct = pctStr;
      ui.lvPillFill.style.width = pctStr;
    }
    const lvStr = nextLv ? `LV ${lv.lv}/${LEVELS.length} · ${(p.r * 2).toFixed(1)}m` : `MAX LV · ${(p.r * 2).toFixed(1)}m`;
    if (ui.lvPillText && hudCache.lvText !== lvStr) {
      hudCache.lvText = lvStr;
      ui.lvPillText.textContent = lvStr;
    }
    if (ui.bossReadyBtn) {
      const showBossBtn = state.phase === 'PLAYING' && !nextLv && state.timeLeft > 3;
      ui.bossReadyBtn.classList.toggle('hidden', !showBossBtn);
    }

    // Micro-Goal update
    if (state.phase === 'PLAYING') updateGoalUI();

    // Top-Right Compact Top-3 Leaderboard Pill (dirty-checked!)
    if (ui.liveLbRows && !ui.lbModal.classList.contains('hidden') && state.phase === 'PLAYING') {
      const sorted = getSortedLeaderboard();
      const top3 = sorted.slice(0, 3);
      let html = '';
      for (let i = 0; i < top3.length; i++) {
        const h = top3[i];
        html += `<div class="lb-row${h.isPlayer ? ' me' : ''}">
          <span class="lb-row-left"><span class="lb-dot" style="background:${h.color}"></span>#${i + 1} ${h.name}</span>
          <span>${Math.round(h.score)}</span>
        </div>`;
      }
      if (hudCache.lbHtml !== html) {
        hudCache.lbHtml = html;
        ui.liveLbRows.innerHTML = html;
      }
    }
  }

  function updateSoundUI() {
    if (!ui.soundOnIcon || !ui.soundOffIcon) return;
    ui.soundOnIcon.classList.toggle('hidden', !cloudState.soundOn);
    ui.soundOffIcon.classList.toggle('hidden', cloudState.soundOn);
  }

  // ===== MATCH FINISH, PERSISTENCE & RESULT CARD =====
  async function finishMatch() {
    if (state.phase === 'RESULT') return;
    state.phase = 'RESULT';
    state.pointerDown = false;
    state.joyX = 0;
    state.joyZ = 0;

    if (ui.bossHud) ui.bossHud.classList.add('hidden');
    if (ui.bossReadyBtn) ui.bossReadyBtn.classList.add('hidden');
    if (ui.goalPill) ui.goalPill.classList.add('hidden');
    if (ui.comboPill) ui.comboPill.classList.add('hidden');
    if (ui.respawnPill) ui.respawnPill.classList.add('hidden');
    if (ui.frenzyBtn) ui.frenzyBtn.classList.add('hidden');

    const sorted = getSortedLeaderboard();
    const rankIdx = sorted.findIndex(h => h.isPlayer);
    const rankNum = rankIdx >= 0 ? rankIdx + 1 : 1;
    const score = state.player ? Math.round(state.player.score) : 0;
    const bossPct = Math.ceil((state.boss.hp / Math.max(1, state.boss.maxHp)) * 100);

    state.lastScore = score;
    state.lastRank = rankNum;

    const playedCity = state.activeCityLevel;
    const playedDef = getCityDef(playedCity);

    // Always bank 100% of earned coins, even on loss/near-miss!
    cloudState.bankCash += state.runCash;
    if (score > cloudState.bestScore) cloudState.bestScore = score;
    if (state.peakRadius > cloudState.bestRadius) cloudState.bestRadius = Number(state.peakRadius.toFixed(2));

    const endless = playedCity > LAST_CITY;
    const finale = state.boss.ko && playedCity === LAST_CITY;
    // The campaign checkpoint and the highest unlocked endless stage are independent.
    if (state.boss.ko) {
      cloudState.cityLevel = Math.max(cloudState.cityLevel, playedCity + 1);
      cloudState.citiesCleared = Math.max(cloudState.citiesCleared, playedCity);
      state.nextCityToPlay = finale ? 1 : playedCity + 1;
      state.replayCityNum = finale ? cloudState.cityLevel : playedCity;
      if (!endless) cloudState.campaignCity = state.nextCityToPlay;
    } else {
      state.nextCityToPlay = playedCity;
      state.replayCityNum = playedCity;
    }
    saveCloudState();

    const nextDef = getCityDef(state.nextCityToPlay);

    ui.tourMap.closest('.result-card').classList.toggle('finale', finale);
    ui.tourMap.classList.toggle('hidden', endless);
    for (let i = 0; i < ui.tourMap.children.length; i++) {
      const node = ui.tourMap.children[i];
      const cleared = i < playedCity - 1 || (i === playedCity - 1 && state.boss.ko);
      node.classList.toggle('clear', cleared);
      node.classList.toggle('current', !cleared && i === playedCity - 1);
    }
    const stage = endless ? `ENDLESS ${playedCity - LAST_CITY}` : `CITY ${playedCity}/${LAST_CITY}`;
    if (ui.resBadge) {
      ui.resBadge.textContent = finale ? '★  ALL CITIES CLEARED  ★' : `${stage} · RANK #${rankNum}`;
      ui.resBadge.classList.toggle('win', state.boss.ko || rankNum === 1);
    }
    if (ui.resHeading) {
      ui.resHeading.textContent = finale ? 'TOUR COMPLETE!' :
        state.boss.ko ? `${playedDef.cityShort} CLEARED!` : 'TIME UP!';
    }
    if (ui.resNearMiss) {
      if (state.boss.ko) {
        ui.resNearMiss.textContent = finale
          ? 'GOLDEN TITAN DEFEATED · ENDLESS UNLOCKED'
          : `NEXT · ${nextDef.cityTitle} · ${nextDef.cashMult}× CASH`;
        ui.resNearMiss.classList.add('next-city');
        ui.resNearMiss.classList.remove('hidden');
      } else {
        ui.resNearMiss.textContent = `BOSS AT ${bossPct}% · EAT CARS & HOLD TO FIRE`;
        ui.resNearMiss.classList.remove('next-city');
        ui.resNearMiss.classList.remove('hidden');
      }
    }

    if (ui.playAgainBtn) {
      ui.playAgainBtn.classList.toggle('next-cta', state.boss.ko);
    }
    if (ui.playAgainLabel) {
      ui.playAgainLabel.textContent = finale ? 'REPLAY TOUR · CITY 1' :
        endless ? `${state.boss.ko ? 'NEXT' : 'RETRY'} · ENDLESS ${nextDef.level - LAST_CITY}` :
        state.boss.ko ? `NEXT · CITY ${nextDef.level} · ${nextDef.cityShort} →` :
        `RETRY CITY ${playedCity} · ${playedDef.cityShort}`;
    }
    if (ui.replayCityBtn) {
      ui.replayCityBtn.textContent = finale ? 'PLAY ENDLESS →' :
        endless ? 'BACK TO CAMPAIGN' : `REPLAY CITY ${playedCity}`;
      if (endless) state.replayCityNum = cloudState.campaignCity;
      ui.replayCityBtn.classList.toggle('hidden', !state.boss.ko && !endless);
    }

    if (ui.resPeakSize) ui.resPeakSize.textContent = `${(state.peakRadius * 2).toFixed(1)}m`;
    if (ui.resSwallowed) ui.resSwallowed.textContent = String(state.swallowedCount);
    if (ui.resCash) ui.resCash.textContent = `+$${state.runCash.toLocaleString()}`;
    if (ui.resScore) ui.resScore.textContent = score.toLocaleString();
    if (ui.resBank) ui.resBank.textContent = `$${cloudState.bankCash.toLocaleString()}`;
    if (ui.resBestScore) ui.resBestScore.textContent = `BEST ${cloudState.bestScore.toLocaleString()}`;
    if (ui.shareNote) ui.shareNote.textContent = '';

    renderUpgradeCards();
    if (ui.resultOverlay) {
      ui.resultOverlay.classList.remove('hidden');
      ui.resultOverlay.firstElementChild.scrollTop = 0;
    }

    // Submit score & refresh Global Leaderboard asynchronously
    try {
      if (score > 0) {
        await window.lib?.addPlayerScoreToLeaderboard?.(score);
      }
    } catch (_) {}
    await refreshGlobalLeaderboard();
  }

  async function loadCloudState() {
    try {
      const res = await window.lib?.getUserGameState?.();
      const d = res?.state && typeof res.state === 'object' ? res.state : (res && typeof res === 'object' ? res : null);
      if (d) {
        if (typeof d.bankCash === 'number') cloudState.bankCash = Math.max(0, Math.floor(d.bankCash));
        if (typeof d.bestScore === 'number') cloudState.bestScore = Math.max(0, Math.floor(d.bestScore));
        if (typeof d.bestRadius === 'number') cloudState.bestRadius = Math.max(1.65, d.bestRadius);
        if (typeof d.bossKills === 'number') cloudState.bossKills = Math.max(0, Math.floor(d.bossKills));
        if (typeof d.cityLevel === 'number') cloudState.cityLevel = Math.max(1, Math.floor(d.cityLevel));
        if (typeof d.citiesCleared === 'number') cloudState.citiesCleared = Math.max(0, Math.floor(d.citiesCleared));
        cloudState.citiesCleared = Math.max(cloudState.citiesCleared, cloudState.cityLevel - 1);
        cloudState.cityLevel = Math.max(cloudState.cityLevel, cloudState.citiesCleared + 1);
        cloudState.campaignCity = typeof d.campaignCity === 'number'
          ? clamp(Math.floor(d.campaignCity), 1, Math.min(LAST_CITY, cloudState.cityLevel))
          : cloudState.cityLevel > LAST_CITY ? 1 : cloudState.cityLevel;
        if (typeof d.startSizeLv === 'number') cloudState.startSizeLv = clamp(Math.floor(d.startSizeLv), 1, 8);
        if (typeof d.speedLv === 'number') cloudState.speedLv = clamp(Math.floor(d.speedLv), 1, 8);
        if (typeof d.magnetLv === 'number') cloudState.magnetLv = clamp(Math.floor(d.magnetLv), 1, 8);
        if (typeof d.soundOn === 'boolean') cloudState.soundOn = d.soundOn;
      }
    } catch (_) {}
    await refreshGlobalLeaderboard();
    updateSoundUI();
    syncBgm();
  }

  function saveCloudState() {
    try {
      window.lib?.saveUserGameState?.({
        bankCash: cloudState.bankCash,
        bestScore: cloudState.bestScore,
        bestRadius: cloudState.bestRadius,
        bossKills: cloudState.bossKills,
        cityLevel: cloudState.cityLevel,
        campaignCity: cloudState.campaignCity,
        citiesCleared: cloudState.citiesCleared,
        startSizeLv: cloudState.startSizeLv,
        speedLv: cloudState.speedLv,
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
      empty.className = 'modal-lb-row';
      empty.innerHTML = '<span>Finish a run to rank!</span><span>—</span>';
      ui.modalLbList.appendChild(empty);
      return;
    }
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const name = e.username || e.playerName || e.name || `Player ${i + 1}`;
      const sc = typeof e.score === 'number' ? Math.round(e.score) : 0;
      const row = document.createElement('div');
      row.className = 'modal-lb-row' + (i === 0 ? ' top1' : '');
      const left = document.createElement('span');
      left.textContent = `#${i + 1} ${name}`;
      const right = document.createElement('span');
      right.textContent = sc.toLocaleString();
      row.appendChild(left);
      row.appendChild(right);
      ui.modalLbList.appendChild(row);
    }
  }

  function buyUpgrade(key) {
    const def = UPGRADE_DEFS.find(u => u.key === key);
    if (!def) return false;
    const lv = cloudState[key] || 1;
    if (lv >= def.maxLv) return false;
    const cost = def.costs[lv - 1];
    if (cloudState.bankCash < cost) return false;
    cloudState.bankCash -= cost;
    cloudState[key] = lv + 1;
    saveCloudState();
    SFX.goalClear();
    hapticMedium();
    if (ui.resBank) ui.resBank.textContent = `$${cloudState.bankCash.toLocaleString()}`;
    renderUpgradeCards();
    return true;
  }

  function renderUpgradeCards() {
    if (!ui || !ui.upgradeGrid) return;
    ui.upgradeGrid.innerHTML = '';
    for (let i = 0; i < UPGRADE_DEFS.length; i++) {
      const u = UPGRADE_DEFS[i];
      const lv = cloudState[u.key] || 1;
      const isMax = lv >= u.maxLv;
      const cost = isMax ? 0 : u.costs[lv - 1];
      const canBuy = !isMax && cloudState.bankCash >= cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `upg-card ${u.theme}` + (isMax ? ' maxed' : (canBuy ? ' can-buy' : ''));
      btn.disabled = !canBuy;
      btn.innerHTML = `${u.svg}<span class="upg-name">${u.name}</span><span class="upg-lv">LV ${lv}/${u.maxLv}</span><span class="upg-price">${isMax ? 'MAX' : '$' + cost.toLocaleString()}</span>`;
      if (canBuy) {
        btn.addEventListener('click', () => buyUpgrade(u.key));
      }
      ui.upgradeGrid.appendChild(btn);
    }
  }

  // ===== SHARE CARD GENERATOR (720×1080 SUNLIT DIORAMA CARD) =====
  function generateShareCard() {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1080;
    const g = c.getContext('2d');

    // Sunlit pastel sky backdrop
    const bg = g.createLinearGradient(0, 0, 0, 1080);
    bg.addColorStop(0, '#8ecae6');
    bg.addColorStop(0.5, '#c8ebff');
    bg.addColorStop(1, '#e0f2fe');
    g.fillStyle = bg;
    g.fillRect(0, 0, 720, 1080);

    // Snapshot of the live 3D WebGL canvas (render fresh frame since preserveDrawingBuffer is false)
    g.save();
    drawRoundedRect(g, 48, 180, 624, 520, 32);
    g.clip();
    try {
      renderFrame();
      const src = ui.canvas;
      const sAspect = src.width / Math.max(1, src.height);
      const dAspect = 624 / 520;
      let sx = 0, sy = 0, sw = src.width, sh = src.height;
      if (sAspect > dAspect) {
        sw = src.height * dAspect;
        sx = (src.width - sw) * 0.5;
      } else {
        sh = src.width / dAspect;
        sy = (src.height - sh) * 0.5;
      }
      g.drawImage(src, sx, sy, sw, sh, 48, 180, 624, 520);
    } catch (_) {}
    g.restore();

    g.strokeStyle = '#ffffff';
    g.lineWidth = 6;
    drawRoundedRect(g, 48, 180, 624, 520, 32);
    g.stroke();

    // Title Header
    g.textAlign = 'center';
    g.fillStyle = '#0f172a';
    g.font = '900 48px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
    g.fillText('BLACK HOLE.io', 360, 86);
    g.fillStyle = '#7c3aed';
    g.font = '900 22px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
    g.fillText('CITY SWALLOW · 3D DIORAMA', 360, 128);

    // Frosted Stats Card
    g.fillStyle = 'rgba(255, 255, 255, 0.94)';
    drawRoundedRect(g, 48, 736, 624, 286, 32);
    g.fill();

    g.fillStyle = '#0f172a';
    g.font = '900 38px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
    g.fillText(state.boss.ko ? 'MECH BOSS DESTROYED!' : `#${state.lastRank} CITY RANK`, 360, 804);

    const stats = [
      ['PEAK SIZE', `${(state.peakRadius * 2).toFixed(1)}m`],
      ['SWALLOWED', `${state.swallowedCount}`],
      ['SCORE', `${state.lastScore.toLocaleString()}`],
    ];
    for (let i = 0; i < stats.length; i++) {
      const cx = 152 + i * 208;
      g.fillStyle = '#64748b';
      g.font = '800 18px ui-rounded, system-ui, sans-serif';
      g.fillText(stats[i][0], cx, 882);
      g.fillStyle = '#7c3aed';
      g.font = '900 34px ui-rounded, system-ui, sans-serif';
      g.fillText(stats[i][1], cx, 932);
    }

    return c.toDataURL('image/png');
  }

  // ===== INPUT HANDLING (ZERO-FRICTION FRAME-1 DRAG!) =====
  function dismissStartOverlay() {
    if (state.hasInteracted) return;
    state.hasInteracted = true;
    if (ui.startOverlay) ui.startOverlay.classList.add('dismissed');
  }

  function bindInputs() {
    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', syncBgm);

    ui.canvas.addEventListener('pointerdown', e => {
      SFX.unlock();
      if (state.phase === 'RESULT') return;
      dismissStartOverlay();

      state.pointerDown = true;
      state.pointerId = e.pointerId;
      state.originX = e.clientX;
      state.originY = e.clientY;
      state.curX = e.clientX;
      state.curY = e.clientY;
      state.joyX = 0;
      state.joyZ = 0;

      if (state.phase === 'BOSS' && state.boss.fireCooldown <= 0) {
        fireBossAmmo();
        state.boss.fireCooldown = 0.12;
      }
      try { ui.canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    ui.canvas.addEventListener('pointermove', e => {
      if (!state.pointerDown || e.pointerId !== state.pointerId) return;
      state.curX = e.clientX;
      state.curY = e.clientY;
      const dx = state.curX - state.originX;
      const dy = state.curY - state.originY;
      const d = Math.hypot(dx, dy);
      const maxR = 46;
      if (d > 3) {
        const mag = Math.min(1, d / maxR);
        state.joyX = (dx / d) * mag;
        state.joyZ = (dy / d) * mag;
        // Gently follow thumb if dragged far for responsive mobile feel
        if (d > maxR * 1.45) {
          state.originX = lerp(state.originX, state.curX - (dx / d) * maxR, 0.35);
          state.originY = lerp(state.originY, state.curY - (dy / d) * maxR, 0.35);
        }
      }
    });

    const releasePointer = e => {
      if (state.pointerId !== null && e.pointerId !== state.pointerId) return;
      state.pointerDown = false;
      state.pointerId = null;
      state.joyX = 0;
      state.joyZ = 0;
    };
    ui.canvas.addEventListener('pointerup', releasePointer);
    ui.canvas.addEventListener('pointercancel', releasePointer);

    // Bottom-right FRENZY Button
    ui.frenzyBtn.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
      SFX.unlock();
      dismissStartOverlay();
      activateFrenzy();
    });

    // Keyboard controls
    window.addEventListener('keydown', e => {
      if (window.platformBridge?.transitionPending) return;
      state.keys[e.code] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        SFX.unlock();
        dismissStartOverlay();
      }
      if (e.code === 'Space') {
        SFX.unlock();
        if (state.phase === 'PLAYING') {
          e.preventDefault();
          dismissStartOverlay();
          activateFrenzy();
        } else if (state.phase === 'BOSS') {
          e.preventDefault();
          if (state.frenzyCharge >= 100 && state.frenzyTimer <= 0) activateFrenzy();
        } else if (state.phase === 'RESULT' && !e.repeat && ui.shareOverlay.classList.contains('hidden')) {
          e.preventDefault();
          ui.playAgainBtn.click();
        }
      }
    });
    window.addEventListener('keyup', e => {
      state.keys[e.code] = false;
    });

    // Early Boss Showdown button (appears once player hits MAX LV 6!)
    if (ui.bossReadyBtn) {
      ui.bossReadyBtn.addEventListener('click', e => {
        e.stopPropagation();
        SFX.unlock();
        SFX.click();
        hapticHeavy();
        if (state.phase === 'PLAYING') enterBossPhase();
      });
    }

    // Sound Toggle
    ui.soundBtn.addEventListener('click', e => {
      e.stopPropagation();
      cloudState.soundOn = !cloudState.soundOn;
      updateSoundUI();
      syncBgm();
      saveCloudState();
      if (cloudState.soundOn) SFX.click();
    });

    // Global Leaderboard Modal
    ui.trophyBtn.addEventListener('click', e => {
      e.stopPropagation();
      SFX.unlock();
      SFX.click();
      renderLbModal();
      ui.lbModal.classList.remove('hidden');
      updateHudUI();
      refreshGlobalLeaderboard();
    });
    ui.closeLbModalBtn.addEventListener('click', () => {
      SFX.click();
      ui.lbModal.classList.add('hidden');
    });
    ui.lbModal.addEventListener('click', e => {
      if (e.target === ui.lbModal) ui.lbModal.classList.add('hidden');
    });

    ui.endlessBtn.addEventListener('click', () => {
      if (state.hasInteracted || cloudState.citiesCleared < LAST_CITY) return;
      SFX.unlock();
      startNewRun(true, cloudState.cityLevel);
    });

    // Primary Next City / Retry CTA
    ui.playAgainBtn.addEventListener('click', () => {
      if (state.phase !== 'RESULT') return;
      SFX.unlock();
      SFX.click();
      hapticLight();
      const advance = () => startNewRun(true, state.nextCityToPlay);
      if (state.boss.ko && state.nextCityToPlay > state.activeCityLevel && window.platformBridge?.nextLevel) {
        window.platformBridge.nextLevel('next-city', advance, SFX.pauseForLevel, cloudState.soundOn);
      } else advance();
    });

    // Replay a city or explicitly switch between the campaign and endless mode.
    if (ui.replayCityBtn) {
      ui.replayCityBtn.addEventListener('click', () => {
        if (state.phase !== 'RESULT') return;
        SFX.unlock();
        SFX.click();
        hapticLight();
        startNewRun(true, state.replayCityNum);
      });
    }

    // Share Result Card
    ui.shareBtn.addEventListener('click', async () => {
      SFX.unlock();
      SFX.click();
      const dataUrl = generateShareCard();
      try {
        if (typeof lib !== 'undefined' && typeof lib.share === 'function') {
          await lib.share?.({
            image: dataUrl,
            title: `BLACK HOLE.io · ${(state.peakRadius * 2).toFixed(1)}m TITAN!`.slice(0, 48),
            description: `${state.swallowedCount} Swallowed · ${state.lastScore.toLocaleString()} PTS!`,
            text: `I swallowed ${state.swallowedCount} city objects and reached ${(state.peakRadius * 2).toFixed(1)}m in BLACK HOLE.io: CITY SWALLOW!`,
          });
          if (ui.shareNote) ui.shareNote.textContent = 'Shared!';
          hapticMedium();
          return;
        }
      } catch (_) {
        if (ui.shareNote) ui.shareNote.textContent = 'Share cancelled';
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

  // ===== MAIN LOOP + ADAPTIVE FPS WATCHDOG =====
  let lastFrameMs = 0;
  function frame(nowMs) {
    if (levelPaused) {
      lastFrameMs = 0;
      requestAnimationFrame(frame);
      return;
    }
    if (!lastFrameMs) lastFrameMs = nowMs;
    const rawMs = nowMs - lastFrameMs;
    const dt = Math.min(0.05, Math.max(0.001, rawMs / 1000));
    lastFrameMs = nowMs;

    // Adaptive FPS Watchdog: if rolling avg frame time > 24ms for 25 frames, disable bloom post-pass!
    perfWatch.frameCount++;
    if (
      perfWatch.frameCount > 10 &&
      gfx.post &&
      gfx.post.enabled &&
      !perfWatch.tripped &&
      !document.hidden &&
      rawMs > 0 &&
      rawMs < 200
    ) {
      perfWatch.samples.push(rawMs);
      if (perfWatch.samples.length > perfWatch.maxSamples) perfWatch.samples.shift();
      if (perfWatch.samples.length === perfWatch.maxSamples) {
        let sum = 0;
        for (let i = 0; i < perfWatch.samples.length; i++) sum += perfWatch.samples[i];
        if (sum / perfWatch.maxSamples > 24) {
          gfx.post.enabled = false;
          perfWatch.tripped = true;
        }
      }
    }

    stepSimulation(dt);
    renderFrame();
    requestAnimationFrame(frame);
  }

  // ===== DOM BINDING & ASTROCADE ENTRYPOINT =====
  function bindDOM() {
    ui = {
      canvas: document.getElementById('gameCanvas'),
      fxCanvas: document.getElementById('fxCanvas'),
      cashFloat: document.getElementById('cashFloat'),
      cashVal: document.getElementById('cashVal'),
      frenzyMult: document.getElementById('frenzyMult'),
      timerDisplay: document.getElementById('timerDisplay'),
      cityChip: document.getElementById('cityChip'),
      lvPill: document.getElementById('lvPill'),
      lvPillFill: document.getElementById('lvPillFill'),
      lvPillText: document.getElementById('lvPillText'),
      bossReadyBtn: document.getElementById('bossReadyBtn'),
      goalPill: document.getElementById('goalPill'),
      goalPillFill: document.getElementById('goalPillFill'),
      goalCheck: document.getElementById('goalCheck'),
      goalText: document.getElementById('goalText'),
      comboPill: document.getElementById('comboPill'),
      comboVal: document.getElementById('comboVal'),
      comboLineFill: document.getElementById('comboLineFill'),
      bossHud: document.getElementById('bossHud'),
      bossHudTitle: document.getElementById('bossHudTitle'),
      bossHpPct: document.getElementById('bossHpPct'),
      bossHpFill: document.getElementById('bossHpFill'),
      bossAmmoHint: document.getElementById('bossAmmoHint'),
      trophyBtn: document.getElementById('trophyBtn'),
      soundBtn: document.getElementById('soundBtn'),
      soundOnIcon: document.getElementById('soundOnIcon'),
      soundOffIcon: document.getElementById('soundOffIcon'),
      lbPill: document.getElementById('lbPill'),
      liveLbRows: document.getElementById('liveLbRows'),
      toastSlot: document.getElementById('toastSlot'),
      respawnPill: document.getElementById('respawnPill'),
      respawnHead: document.getElementById('respawnHead'),
      respawnSub: document.getElementById('respawnSub'),
      frenzyBtn: document.getElementById('frenzyBtn'),
      frenzyRingArc: document.getElementById('frenzyRingArc'),
      frenzyPct: document.getElementById('frenzyPct'),
      startOverlay: document.getElementById('startOverlay'),
      startCityPill: document.getElementById('startCityPill'),
      endlessBtn: document.getElementById('endlessBtn'),
      lbModal: document.getElementById('lbModal'),
      modalLbList: document.getElementById('modalLbList'),
      closeLbModalBtn: document.getElementById('closeLbModalBtn'),
      resultOverlay: document.getElementById('resultOverlay'),
      tourMap: document.getElementById('tourMap'),
      resBadge: document.getElementById('resBadge'),
      resHeading: document.getElementById('resHeading'),
      resNearMiss: document.getElementById('resNearMiss'),
      resPeakSize: document.getElementById('resPeakSize'),
      resSwallowed: document.getElementById('resSwallowed'),
      resCash: document.getElementById('resCash'),
      resScore: document.getElementById('resScore'),
      resBank: document.getElementById('resBank'),
      resBestScore: document.getElementById('resBestScore'),
      upgradeGrid: document.getElementById('upgradeGrid'),
      playAgainBtn: document.getElementById('playAgainBtn'),
      playAgainLabel: document.getElementById('playAgainLabel'),
      replayCityBtn: document.getElementById('replayCityBtn'),
      shareBtn: document.getElementById('shareBtn'),
      shareNote: document.getElementById('shareNote'),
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
        name: 'BLACK HOLE.io: CITY SWALLOW',
        params: {
          'Match Seconds': {
            key: 'matchSeconds',
            type: 'slider',
            min: 30,
            max: 90,
            step: 5,
            onChange: val => {
              cfg.matchSeconds = clamp(Number(val) || 45, 30, 90);
              if (booted) startNewRun(false);
            },
          },
          'Rival Holes': {
            key: 'botCount',
            type: 'slider',
            min: 3,
            max: 6,
            step: 1,
            onChange: val => {
              cfg.botCount = clamp(Number(val) || 5, 3, 6);
              if (booted) startNewRun(false);
            },
          },
          'Move Speed': {
            key: 'moveSpeed',
            type: 'slider',
            min: 0.75,
            max: 1.4,
            step: 0.05,
            onChange: val => {
              cfg.moveSpeed = Number(val) || 1.0;
            },
          },
          'Prop Density': {
            key: 'propDensity',
            type: 'dropdown',
            options: [
              { label: 'Normal', value: 'normal' },
              { label: 'High (Default)', value: 'high' },
              { label: 'Insane', value: 'insane' },
            ],
            onChange: val => {
              cfg.propDensity = String(val || 'high');
              if (booted) startNewRun(false);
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
        editBanner.textContent = 'EDIT MODE · TUNE MATCH TIMER, RIVALS, SPEED & CITY DENSITY';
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
      bindInputs();
      startNewRun(false);
      precompileSceneOnce();
      requestAnimationFrame(frame);

      await loadCloudState();
      if (cloudState.cityLevel > 1 && !state.hasInteracted) {
        startNewRun(false, cloudState.campaignCity);
      } else if (cloudState.startSizeLv > 1 && state.player && state.swallowedCount === 0) {
        const upgR = getStartRadius(cloudState.startSizeLv);
        state.player.r = Math.max(state.player.r, upgR);
        state.player.displayR = state.player.r;
        state.player.levelIdx = getLevelIndex(state.player.r);
        state.peakRadius = Math.max(state.peakRadius, state.player.r);
        updateHudUI();
      }
    } else {
      updateHudUI();
      updateFrenzyUI();
    }
  }

  window.run = run;

  // Clean read/inspection hook for automated visual verification
  window.__bh3d = {
    getState() {
      let visibleProps = 0;
      let timeClocksRemaining = 0;
      for (let i = 0; i < state.props.length; i++) {
        const pr = state.props[i];
        if (pr.dead) continue;
        if (pr.mesh && pr.mesh.visible) visibleProps++;
        if (pr.isPowerCore && !pr.swallowing) timeClocksRemaining++;
      }
      const cityDef = getCityDef(state.activeCityLevel);
      return {
        phase: state.phase,
        hasInteracted: state.hasInteracted,
        cityLevel: cloudState.cityLevel,
        activeCityLevel: state.activeCityLevel,
        cityName: cityDef.cityTitle,
        timeLeft: state.timeLeft,
        bossTimeLeft: state.bossTimeLeft,
        propCount: state.props.length,
        visibleProps,
        timeClocksRemaining,
        playerR: state.player ? state.player.r : 0,
        playerLv: state.player ? LEVELS[state.player.levelIdx].lv : 1,
        score: state.player ? state.player.score : 0,
        runCash: state.runCash,
        swallowedCount: state.swallowedCount,
        ammoCount: state.ammoInventory.length,
        bossHp: state.boss.hp,
        bossMaxHp: state.boss.maxHp,
        bossKo: state.boss.ko,
        bossArmorPhase: state.boss.enraged,
        bossHits: state.boss.hits,
        frenzyCharge: state.frenzyCharge,
        postEnabled: !!(gfx.post && gfx.post.enabled),
        hasEnvMap: !!(gfx.scene && gfx.scene.environment),
        pixelRatio: gfx.renderer ? gfx.renderer.getPixelRatio() : 1,
        shadowMapSize: gfx.sunLight ? gfx.sunLight.shadow.mapSize.width : 0,
      };
    },
    startPlay() {
      dismissStartOverlay();
    },
    startNewRun(immediate, cityLv) {
      startNewRun(immediate, cityLv);
    },
    setPlayerRadius(r) {
      if (!state.player) return;
      dismissStartOverlay();
      state.player.r = clamp(r, 1.6, MAX_HOLE_R);
      state.player.displayR = state.player.r;
      state.player.levelIdx = getLevelIndex(state.player.r);
      state.peakRadius = Math.max(state.peakRadius, state.player.r);
      updateHudUI();
    },
    triggerFrenzy() {
      dismissStartOverlay();
      state.frenzyCharge = 100;
      activateFrenzy();
    },
    enterBoss() {
      dismissStartOverlay();
      enterBossPhase();
    },
    fireBossVolley(n) {
      const cnt = n || 5;
      for (let i = 0; i < cnt; i++) fireBossAmmo();
    },
    triggerResult() {
      state.runCash = Math.max(state.runCash, 680);
      state.swallowedCount = Math.max(state.swallowedCount, 42);
      state.boss.hp = Math.round(state.boss.maxHp * 0.08);
      finishMatch();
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
