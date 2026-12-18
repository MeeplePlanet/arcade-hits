(() => {
  'use strict';

  // ===== CONSTANTS & TUNING =====
  const CANVAS_W = 720;
  const CANVAS_H = 1280;
  const WORLD = 2400;
  const BLOCK_SIZE = 392;
  const ROAD_W = 88;
  const OUTER_ROAD = 44;
  const BLOCK_STRIDE = BLOCK_SIZE + ROAD_W; // 480 -> 44 + 5*392 + 4*88 + 44 = 2400
  const RING_CIRC = 2 * Math.PI * 59; // 370.708
  const HUD_CASH_X = 86;
  const HUD_CASH_Y = 148;
  const COMBO_WINDOW = 2.6;
  const FRENZY_DURATION = 6.0;
  const QUEST_DURATION = 20.0;
  const MAX_HOLE_R = 178;

  const DEFAULT_CONFIG = {
    botCount: 6,
    roundDuration: 65,
    bossDuration: 15,
    gameSpeed: 1.0,
    propDensity: 'high',
  };

  const LEVELS = [
    { lv: 1, minR: 24,  name: 'TINY',    unlock: 'CONES & HYDRANTS',   color: '#38bdf8' },
    { lv: 2, minR: 36,  name: 'GROWING', unlock: 'TREES & SCOOTERS!',  color: '#34d399' },
    { lv: 3, minR: 52,  name: 'HUNGRY',  unlock: 'CARS & FIRE TRUCKS!', color: '#facc15' },
    { lv: 4, minR: 74,  name: 'MONSTER', unlock: 'HOUSES & TANKS!',    color: '#fb923c' },
    { lv: 5, minR: 102, name: 'TITAN',   unlock: 'SKYSCRAPERS!!',      color: '#e879f9' },
  ];

  const RIVAL_SPECS = [
    { name: 'Vortex_X', color: '#ef4444', rim: '#fca5a5', style: 'hunter', speedMult: 1.02 },
    { name: 'Nova',     color: '#ec4899', rim: '#f9a8d4', style: 'greedy', speedMult: 1.00 },
    { name: 'Abyss',    color: '#3b82f6', rim: '#93c5fd', style: 'steady', speedMult: 0.96 },
    { name: 'Chomp',    color: '#22c55e', rim: '#86efac', style: 'greedy', speedMult: 0.98 },
    { name: 'Kronos',   color: '#f59e0b', rim: '#fde68a', style: 'vault',  speedMult: 0.97 },
    { name: 'Zed',      color: '#06b6d4', rim: '#67e8f9', style: 'hunter', speedMult: 0.99 },
  ];

  const UPGRADE_DEFS = [
    {
      key: 'startSizeLv',
      name: 'START SIZE',
      icon: '🕳️',
      maxLv: 5,
      costs: [250, 650, 1400, 2800],
      desc: lv => `${(getStartRadius(lv) * 0.1).toFixed(1)}m Start`,
    },
    {
      key: 'speedLv',
      name: 'MOVE SPEED',
      icon: '⚡',
      maxLv: 5,
      costs: [250, 650, 1400, 2800],
      desc: lv => `+${(lv - 1) * 8}% Speed`,
    },
    {
      key: 'magnetLv',
      name: 'MAGNET PULL',
      icon: '🧲',
      maxLv: 5,
      costs: [250, 650, 1400, 2800],
      desc: lv => `+${(lv - 1) * 22}% Pull`,
    },
  ];

  const PROP_CATALOG = {
    // Tier 1 (LV 1, r >= 24)
    cone:       { tier: 1, reqR: 14, w: 18, h: 18, extrude: 14, mass: 30,   score: 6,   cash: 5,   frenzy: 4,  bossDmg: 32,  label: 'Cone' },
    hydrant:    { tier: 1, reqR: 16, w: 18, h: 18, extrude: 16, mass: 36,   score: 8,   cash: 6,   frenzy: 4,  bossDmg: 36,  label: 'Hydrant' },
    trashcan:   { tier: 1, reqR: 18, w: 22, h: 22, extrude: 18, mass: 44,   score: 9,   cash: 7,   frenzy: 5,  bossDmg: 42,  label: 'Bin' },
    bush:       { tier: 1, reqR: 19, w: 28, h: 24, extrude: 14, mass: 50,   score: 10,  cash: 7,   frenzy: 5,  bossDmg: 44,  label: 'Bush' },
    bench:      { tier: 1, reqR: 21, w: 34, h: 16, extrude: 13, mass: 58,   score: 12,  cash: 9,   frenzy: 5,  bossDmg: 50,  label: 'Bench' },
    // Tier 2 (LV 2, r >= 36)
    mailbox:    { tier: 2, reqR: 28, w: 24, h: 24, extrude: 24, mass: 90,   score: 18,  cash: 14,  frenzy: 6,  bossDmg: 68,  label: 'Mailbox' },
    streetlight:{ tier: 2, reqR: 30, w: 20, h: 20, extrude: 42, mass: 105,  score: 20,  cash: 16,  frenzy: 6,  bossDmg: 74,  label: 'Lamp' },
    scooter:    { tier: 2, reqR: 31, w: 34, h: 18, extrude: 16, mass: 125,  score: 24,  cash: 18,  frenzy: 7,  bossDmg: 82,  label: 'Scooter' },
    tree:       { tier: 2, reqR: 33, w: 42, h: 42, extrude: 38, mass: 145,  score: 28,  cash: 20,  frenzy: 7,  bossDmg: 88,  label: 'Tree' },
    stall:      { tier: 2, reqR: 35, w: 50, h: 36, extrude: 26, mass: 175,  score: 34,  cash: 28,  frenzy: 8,  bossDmg: 98,  label: 'Market' },
    minivault:  { tier: 2, reqR: 34, w: 40, h: 34, extrude: 24, mass: 165,  score: 48,  cash: 80,  frenzy: 18, bossDmg: 120, isVault: true, label: 'Coin Vault' },
    // Tier 3 (LV 3, r >= 52)
    taxi:       { tier: 3, reqR: 44, w: 62, h: 32, extrude: 22, mass: 300,  score: 52,  cash: 42,  frenzy: 10, bossDmg: 135, isCar: true, label: 'Taxi' },
    van:        { tier: 3, reqR: 46, w: 68, h: 34, extrude: 26, mass: 350,  score: 60,  cash: 48,  frenzy: 10, bossDmg: 150, isCar: true, label: 'Van' },
    firetruck:  { tier: 3, reqR: 48, w: 80, h: 36, extrude: 28, mass: 420,  score: 74,  cash: 60,  frenzy: 12, bossDmg: 185, isCar: true, label: 'Fire Truck' },
    fountain:   { tier: 3, reqR: 49, w: 68, h: 68, extrude: 24, mass: 450,  score: 76,  cash: 64,  frenzy: 12, bossDmg: 170, label: 'Fountain' },
    bus:        { tier: 3, reqR: 51, w: 92, h: 38, extrude: 30, mass: 500,  score: 88,  cash: 72,  frenzy: 13, bossDmg: 210, isCar: true, label: 'City Bus' },
    // Tier 4 (LV 4, r >= 74)
    billboard:  { tier: 4, reqR: 64, w: 88, h: 36, extrude: 56, mass: 780,  score: 125, cash: 96,  frenzy: 14, bossDmg: 280, label: 'Billboard' },
    house:      { tier: 4, reqR: 67, w: 94, h: 84, extrude: 52, mass: 920,  score: 145, cash: 115, frenzy: 15, bossDmg: 320, label: 'House' },
    burger:     { tier: 4, reqR: 69, w: 100,h: 84, extrude: 56, mass: 1020, score: 165, cash: 135, frenzy: 16, bossDmg: 350, label: 'Burger Shop' },
    tank:       { tier: 4, reqR: 71, w: 96, h: 64, extrude: 34, mass: 1150, score: 190, cash: 160, frenzy: 18, bossDmg: 430, isCar: true, label: 'Tank' },
    vaultchest: { tier: 4, reqR: 72, w: 84, h: 68, extrude: 46, mass: 1250, score: 240, cash: 280, frenzy: 34, bossDmg: 410, isVault: true, label: 'Mega Vault' },
    // Tier 5 (LV 5, r >= 102)
    skyscraper: { tier: 5, reqR: 90, w: 126,h: 126,extrude: 118,mass: 2300, score: 360, cash: 260, frenzy: 22, bossDmg: 640, isSkyscraper: true, label: 'Skyscraper' },
    clocktower: { tier: 5, reqR: 94, w: 112,h: 112,extrude: 138,mass: 2650, score: 420, cash: 310, frenzy: 24, bossDmg: 720, isSkyscraper: true, label: 'Clock Tower' },
    stadium:    { tier: 5, reqR: 100,w: 164,h: 136,extrude: 64, mass: 3200, score: 520, cash: 400, frenzy: 28, bossDmg: 860, isSkyscraper: true, label: 'Stadium' },
  };

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

  const QUEST_TEMPLATES = [
    {
      id: 'reach_lv2',
      build(loop, curLv) {
        const target = Math.min(5, Math.max(2, curLv + 1));
        const cash = 150 + target * 50;
        return { kind: 'level', target, cash, sizeBoost: 240, label: `REACH LV ${target}` };
      },
    },
    {
      id: 'swallow_cars',
      build(loop) {
        const target = 3 + loop;
        const cash = 220 + loop * 90;
        return { kind: 'cars', target, cash, sizeBoost: 360, label: `SWALLOW ${target} CARS` };
      },
    },
    {
      id: 'eat_rival',
      build(loop) {
        const target = 1 + (loop >= 2 ? 1 : 0);
        const cash = 280 + loop * 100;
        return { kind: 'rival', target, cash, sizeBoost: 480, label: `EAT ${target} RIVAL HOLE${target > 1 ? 'S' : ''}` };
      },
    },
    {
      id: 'reach_combo',
      build(loop) {
        const target = Math.min(10, 6 + loop * 2);
        const cash = 240 + loop * 80;
        return { kind: 'combo', target, cash, sizeBoost: 340, label: `REACH x${target} COMBO` };
      },
    },
    {
      id: 'swallow_sky',
      build(loop) {
        const target = 1 + loop;
        const cash = 420 + loop * 150;
        return { kind: 'skyscraper', target, cash, sizeBoost: 720, label: `SWALLOW ${target === 1 ? 'A SKYSCRAPER' : target + ' SKYSCRAPERS'}` };
      },
    },
  ];

  // ===== PERSISTENT CLOUD STATE =====
  const cloudState = {
    bankCash: 0,
    bestScore: 0,
    bestRadius: 24,
    bossKills: 0,
    startSizeLv: 1,
    speedLv: 1,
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
    if (typeof cfg.roundDuration !== 'number') cfg.roundDuration = DEFAULT_CONFIG.roundDuration;
    if (typeof cfg.bossDuration !== 'number') cfg.bossDuration = DEFAULT_CONFIG.bossDuration;
    if (typeof cfg.gameSpeed !== 'number') cfg.gameSpeed = DEFAULT_CONFIG.gameSpeed;
    if (!cfg.propDensity) cfg.propDensity = DEFAULT_CONFIG.propDensity;
    return cfg;
  }

  function getStartRadius(lv) {
    return 24 + (Math.max(1, Math.min(5, lv)) - 1) * 2.5;
  }

  function getLevelForRadius(r) {
    let idx = 0;
    for (let i = LEVELS.length - 1; i >= 0; i--) {
      if (r >= LEVELS[i].minR) {
        idx = i;
        break;
      }
    }
    return idx;
  }

  // ===== ASTROCADE CDN ASSETS =====
  const SPRITE_IDS = ['vortex_core', 'boss_mech'];
  const AUDIO_IDS = ['bgm_blackhole', 'sfx_swallow', 'sfx_jackpot'];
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
    const bgm = cdnAudio.bgm_blackhole;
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

  function playCdnSfx(id, volume, minGapMs) {
    if (!cloudState.soundOn || document.hidden) return false;
    const entry = cdnAudio[id];
    if (!entry || entry.errored || !entry.pool || entry.pool.length === 0) return false;
    const loaded = entry.ready || entry.pool.some(el => el.readyState >= 2);
    if (!loaded) return false;
    const nowMs = performance.now();
    if (nowMs - entry.lastPlayMs < (minGapMs || 85)) return true;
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
      img.onerror = () => {
        entry.loaded = false;
      };
      img.src = url;
      sprites[id] = entry;
    }

    for (let i = 0; i < AUDIO_IDS.length; i++) {
      const id = AUDIO_IDS[i];
      const url = getAssetUrl(id);
      if (!url) continue;
      if (id === 'bgm_blackhole') {
        const el = document.createElement('audio');
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        el.loop = true;
        el.volume = 0.28;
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
        for (let k = 0; k < 3; k++) {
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

  // ===== BARE HAPTICS & HYBRID AUDIO =====
  let lastLightHaptic = 0;
  function hapticLight(now) {
    if (typeof now === 'number' && now - lastLightHaptic < 0.08) return;
    if (typeof now === 'number') lastLightHaptic = now;
    try { lib.haptics.play('light'); } catch (_) {}
  }
  function hapticMedium() {
    try { lib.haptics.play('medium'); } catch (_) {}
  }
  function hapticHeavy() {
    try { lib.haptics.play('heavy'); } catch (_) {}
  }

  const SFX = (() => {
    let ac = null;
    let lastCoinMs = 0;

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

    return {
      unlock() {
        audioUnlocked = true;
        ensure();
        syncBgmPlayback();
      },
      setSoundEnabled() {
        syncBgmPlayback();
      },
      syncVisibility() {
        syncBgmPlayback();
      },
      click() {
        tone(660, 0.06, 'triangle', 0.1, 880);
      },
      swallow(comboCount, tier) {
        const note = PENTATONIC[Math.min(PENTATONIC.length - 1, Math.max(0, comboCount - 1))];
        const vol = Math.min(0.45, 0.24 + tier * 0.04);
        playCdnSfx('sfx_swallow', vol, tier >= 3 ? 65 : 100);
        // Rising pentatonic pop chime
        tone(note, 0.13, 'triangle', 0.11, note * 1.18);
        if (tier >= 3) {
          tone(130 - tier * 10, 0.16, 'sine', 0.14, 52);
        }
      },
      levelUp() {
        playCdnSfx('sfx_jackpot', 0.42, 220);
        tone(523.25, 0.12, 'triangle', 0.13, 659.25, 0);
        tone(659.25, 0.12, 'triangle', 0.13, 783.99, 0.07);
        tone(1046.5, 0.28, 'sine', 0.16, 1318.5, 0.14);
      },
      devourRival() {
        playCdnSfx('sfx_jackpot', 0.52, 160);
        tone(180, 0.22, 'sawtooth', 0.16, 55, 0);
        tone(783.99, 0.16, 'triangle', 0.14, 1046.5, 0.06);
        tone(1174.66, 0.26, 'sine', 0.16, 1567.98, 0.14);
      },
      frenzyStart() {
        playCdnSfx('sfx_jackpot', 0.46, 180);
        tone(220, 0.34, 'sawtooth', 0.14, 880, 0);
        tone(440, 0.32, 'triangle', 0.12, 1320, 0.08);
      },
      coinArrive() {
        const now = performance.now();
        if (now - lastCoinMs < 65) return;
        lastCoinMs = now;
        tone(1318.5, 0.075, 'sine', 0.08, 1760);
      },
      questClear() {
        playCdnSfx('sfx_jackpot', 0.44, 180);
        tone(659.25, 0.11, 'triangle', 0.13, 880, 0);
        tone(880, 0.18, 'triangle', 0.14, 1318.5, 0.08);
      },
      bossIntro() {
        tone(110, 0.45, 'sawtooth', 0.18, 52, 0);
        tone(440, 0.22, 'square', 0.1, 220, 0.1);
        tone(440, 0.22, 'square', 0.1, 220, 0.36);
      },
      fireAmmo(tier) {
        tone(260 + tier * 40, 0.08, 'triangle', 0.09, 520 + tier * 55);
      },
      bossHit(tier, crit) {
        const note = PENTATONIC[Math.min(PENTATONIC.length - 1, tier + (crit ? 3 : 0))];
        tone(crit ? 96 : 140, 0.14, 'sawtooth', crit ? 0.16 : 0.11, 44);
        tone(note, 0.11, 'triangle', 0.1, note * 1.15);
      },
      bossKO() {
        playCdnSfx('sfx_jackpot', 0.65, 100);
        tone(140, 0.45, 'sawtooth', 0.2, 36, 0);
        tone(523.25, 0.16, 'triangle', 0.15, 783.99, 0.08);
        tone(783.99, 0.18, 'triangle', 0.15, 1046.5, 0.18);
        tone(1046.5, 0.4, 'sine', 0.18, 1567.98, 0.3);
      },
      swallowedByRival() {
        tone(340, 0.32, 'sawtooth', 0.15, 65);
      },
      countdownTick(urgent) {
        tone(urgent ? 880 : 620, 0.08, 'square', 0.08, urgent ? 990 : 620);
      },
    };
  })();

  // ===== GAME STATE =====
  let nextPropId = 1;
  let nextHoleId = 1;

  const state = {
    phase: 'PLAYING', // PLAYING | BOSS_INTRO | BOSS | BOSS_WIN | RESULT
    time: 0,
    phaseTimer: 65,
    bossIntroTimer: 0,
    bossWinTimer: 0,
    lastCountdownSec: -1,

    player: null,
    rivals: [],
    props: [],
    blocks: [],
    particles: [],
    rings: [],
    floatTexts: [],
    flyingCoins: [],
    hudSparks: [],
    bossProjectiles: [],
    bossWaves: [],

    // Camera
    camX: WORLD * 0.5,
    camY: WORLD * 0.5,
    camZoom: 1.22,
    zoomPunch: 0,
    shake: 0,
    hitStopTimer: 0,

    // Juice & Progression
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    frenzyCharge: 0,
    frenzyTimer: 0,
    runCash: 0,
    displayCash: 0,
    cashBumpTimer: 0,
    sizeBumpTimer: 0,

    // Stats & Ammo Hoard
    swallowedCount: 0,
    carsSwallowed: 0,
    skyscrapersSwallowed: 0,
    rivalsDevoured: 0,
    peakRadius: 24,
    peakLevel: 1,
    ammoQueue: [],
    revengeTarget: null,
    lastKiller: null,
    timesSwallowed: 0,

    // Micro-Quest
    questIdx: 0,
    questLoop: 0,
    activeQuest: null,
    questTimer: QUEST_DURATION,
    questStartVal: 0,
    questClearedFlash: 0,
    questsCompleted: 0,

    // Boss Throwdown State
    boss: {
      x: CANVAS_W * 0.5,
      y: 340,
      hp: 4500,
      maxHp: 4500,
      hitFlash: 0,
      recoilY: 0,
      recoilX: 0,
      attackTimer: 2.6,
      defeated: false,
      dodgeBonusTimer: 0,
      shotsFired: 0,
      damageDealt: 0,
    },
    bossFireCooldown: 0,
    bossHolding: false,

    // Input
    pointerActive: false,
    pointerId: null,
    joyOriginX: 0,
    joyOriginY: 0,
    joyCurrX: 0,
    joyCurrY: 0,
    hasSteered: false,
    keys: Object.create(null),

    // Timers & UI
    hudAccum: 0,
    mmAccum: 0,
    respawnPropTimer: 0,
    tickerTimer: 0,
    globalLeaderboard: [],
    lastRank: 1,
    lastGapPts: 0,
    lastScore: 0,
  };

  // ===== UTILITY HELPERS =====
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function randRange(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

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

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function worldToScreen(wx, wy) {
    return {
      x: CANVAS_W * 0.5 + (wx - state.camX) * state.camZoom,
      y: CANVAS_H * 0.5 + (wy - state.camY) * state.camZoom,
    };
  }

  // ===== CITY GENERATION =====
  function buildCityBlocks() {
    state.blocks = [];
    for (let gy = 0; gy < 5; gy++) {
      for (let gx = 0; gx < 5; gx++) {
        const x = OUTER_ROAD + gx * BLOCK_STRIDE;
        const y = OUTER_ROAD + gy * BLOCK_STRIDE;
        const isCenter = gx === 2 && gy === 2;
        const isCorner = (gx === 0 || gx === 4) && (gy === 0 || gy === 4);
        const isPark = isCenter || (gx === 1 && gy === 1) || (gx === 3 && gy === 3);
        const isDowntown = isCorner || (gx === 2 && (gy === 0 || gy === 4)) || (gy === 2 && (gx === 0 || gx === 4));
        const theme = isPark ? 'park' : (isDowntown ? 'downtown' : 'midtown');
        state.blocks.push({ gx, gy, x, y, w: BLOCK_SIZE, h: BLOCK_SIZE, theme, isCenter, isCorner });
      }
    }
  }

  function createProp(kind, x, y, opts) {
    const spec = PROP_CATALOG[kind];
    if (!spec) return null;
    const palettes = {
      house: ['#f472b6', '#38bdf8', '#fb923c', '#a78bfa', '#34d399'],
      skyscraper: ['#38bdf8', '#c084fc', '#f472b6', '#2dd4bf', '#fbbf24'],
      scooter: ['#2dd4bf', '#f472b6', '#facc15', '#38bdf8'],
      stall: ['#ef4444', '#06b6d4', '#f59e0b', '#a855f7'],
      van: ['#f8fafc', '#7dd3fc', '#fde68a', '#c4b5fd'],
      billboard: ['#ec4899', '#06b6d4', '#a855f7', '#f59e0b'],
    };
    const color = (opts && opts.color) || (palettes[kind] ? pick(palettes[kind]) : '#ffffff');
    return {
      id: nextPropId++,
      kind,
      tier: spec.tier,
      reqR: spec.reqR,
      x: clamp(x, 26, WORLD - 26),
      y: clamp(y, 26, WORLD - 26),
      w: spec.w,
      h: spec.h,
      extrude: spec.extrude,
      mass: spec.mass,
      score: spec.score,
      cash: spec.cash,
      frenzy: spec.frenzy,
      bossDmg: spec.bossDmg,
      isCar: Boolean(spec.isCar),
      isVault: Boolean(spec.isVault),
      isSkyscraper: Boolean(spec.isSkyscraper),
      label: spec.label,
      color,
      rot: (opts && typeof opts.rot === 'number') ? opts.rot : 0,
      vx: (opts && opts.vx) || 0,
      vy: (opts && opts.vy) || 0,
      moving: Boolean(opts && opts.moving),
      suckingBy: null,
      suckProgress: 0,
      tilt: 0,
      wobble: 0,
      bumpTimer: 0,
      phase: Math.random() * Math.PI * 2,
      eaten: false,
    };
  }

  function populateCityProps() {
    state.props = [];
    const cfg = getCfg();
    const densityMult = cfg.propDensity === 'normal' ? 0.8 : (cfg.propDensity === 'insane' ? 1.25 : 1.0);

    // Dense starter ring of Tier 1 props immediately surrounding spawn (1200, 1200) for instant 0.5s joy!
    const starterKinds = ['cone', 'hydrant', 'bush', 'trashcan', 'bench'];
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + randRange(-0.1, 0.1);
      const dist = i < 7 ? randRange(58, 108) : randRange(118, 185);
      const p = createProp(starterKinds[i % starterKinds.length], WORLD * 0.5 + Math.cos(ang) * dist, WORLD * 0.5 + Math.sin(ang) * dist);
      if (p) state.props.push(p);
    }

    // Populate every city block by district theme
    for (let i = 0; i < state.blocks.length; i++) {
      const b = state.blocks[i];
      const cx = b.x + b.w * 0.5;
      const cy = b.y + b.h * 0.5;

      // Sidewalk rim Tier 1 & Tier 2 props on all blocks
      const rimCount = Math.round(7 * densityMult);
      for (let k = 0; k < rimCount; k++) {
        const side = k % 4;
        let px = b.x + randRange(24, b.w - 24);
        let py = b.y + randRange(24, b.h - 24);
        if (side === 0) py = b.y + 18;
        else if (side === 1) py = b.y + b.h - 18;
        else if (side === 2) px = b.x + 18;
        else px = b.x + b.w - 18;
        const kind = k % 3 === 0
          ? pick(['streetlight', 'mailbox', 'scooter', 'tree'])
          : pick(['cone', 'hydrant', 'trashcan', 'bench', 'bush']);
        if (b.isCenter && Math.hypot(px - WORLD * 0.5, py - WORLD * 0.5) < 52) continue;
        state.props.push(createProp(kind, px, py));
      }

      if (b.theme === 'park') {
        if (!b.isCenter) {
          state.props.push(createProp('fountain', cx, cy));
        } else {
          state.props.push(createProp('minivault', cx + 132, cy - 118));
          state.props.push(createProp('minivault', cx - 132, cy + 118));
        }
        const treeSpots = [
          [b.x + 76, b.y + 78], [b.x + b.w - 76, b.y + 78],
          [b.x + 76, b.y + b.h - 78], [b.x + b.w - 76, b.y + b.h - 78],
        ];
        for (let t = 0; t < treeSpots.length; t++) {
          state.props.push(createProp('tree', treeSpots[t][0], treeSpots[t][1]));
          state.props.push(createProp(pick(['bush', 'bench', 'cone']), treeSpots[t][0] + randRange(-42, 42), treeSpots[t][1] + randRange(-42, 42)));
        }
        if (!b.isCenter) {
          state.props.push(createProp('stall', cx - 95, cy + 10));
          state.props.push(createProp('stall', cx + 95, cy - 10));
        }
      } else if (b.theme === 'midtown') {
        // Houses, burger shops, stalls, tanks, billboards, and parked cars
        const slots = [
          [b.x + 102, b.y + 102],
          [b.x + b.w - 102, b.y + 102],
          [b.x + 102, b.y + b.h - 102],
          [b.x + b.w - 102, b.y + b.h - 102],
        ];
        for (let s = 0; s < slots.length; s++) {
          const r = Math.random();
          let kind = 'house';
          if (s === 0 && (b.gx + b.gy) % 2 === 0) kind = 'burger';
          else if (s === 1 && r < 0.38) kind = 'tank';
          else if (s === 2 && r < 0.45) kind = 'billboard';
          else if (s === 3 && r < 0.35) kind = 'stall';
          state.props.push(createProp(kind, slots[s][0], slots[s][1]));
        }
        state.props.push(createProp(pick(['minivault', 'fountain', 'stall', 'scooter']), cx, cy));
      } else {
        // Downtown skyline: Skyscrapers, Clock Towers, Stadiums & Mega Golden Vaults!
        if (b.isCorner) {
          state.props.push(createProp(b.gx === 0 && b.gy === 0 ? 'stadium' : 'skyscraper', cx - 64, cy - 56));
          state.props.push(createProp(b.gx === 4 && b.gy === 4 ? 'stadium' : 'clocktower', cx + 74, cy + 68));
          state.props.push(createProp('vaultchest', cx + 78, cy - 76));
          state.props.push(createProp('tank', cx - 80, cy + 84));
        } else {
          state.props.push(createProp('skyscraper', cx - 72, cy - 62));
          state.props.push(createProp(Math.random() < 0.5 ? 'skyscraper' : 'clocktower', cx + 76, cy + 62));
          state.props.push(createProp(Math.random() < 0.5 ? 'burger' : 'billboard', cx + 78, cy - 72));
          state.props.push(createProp('house', cx - 76, cy + 78));
        }
      }
    }

    // Spawn lively cruising & parked traffic along the 4 horizontal & 4 vertical avenues!
    const roadCenters = [];
    for (let i = 0; i < 4; i++) {
      roadCenters.push(OUTER_ROAD + (i + 1) * BLOCK_SIZE + i * ROAD_W + ROAD_W * 0.5);
    }
    const carKinds = ['taxi', 'van', 'firetruck', 'bus', 'taxi'];
    const trafficCount = Math.round(34 * densityMult);
    for (let i = 0; i < trafficCount; i++) {
      const horiz = i % 2 === 0;
      const lane = pick(roadCenters);
      const dir = Math.random() < 0.5 ? 1 : -1;
      const offset = dir * 18;
      const speed = randRange(52, 92) * dir;
      const kind = carKinds[i % carKinds.length];
      if (horiz) {
        state.props.push(createProp(kind, randRange(120, WORLD - 120), lane + offset, {
          vx: speed, vy: 0, rot: dir > 0 ? 0 : Math.PI, moving: true,
        }));
      } else {
        state.props.push(createProp(kind, lane + offset, randRange(120, WORLD - 120), {
          vx: 0, vy: speed, rot: dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, moving: true,
        }));
      }
    }
  }

  // ===== HOLES (PLAYER + 6 SMART AI RIVALS) =====
  function createHole(opts) {
    const startR = opts.r || 24;
    return {
      id: nextHoleId++,
      isPlayer: Boolean(opts.isPlayer),
      name: opts.name,
      color: opts.color,
      rim: opts.rim,
      style: opts.style || 'greedy',
      speedMult: opts.speedMult || 1.0,
      x: opts.x,
      y: opts.y,
      r: startR,
      displayR: startR,
      angle: opts.angle || 0,
      vx: 0,
      vy: 0,
      moving: false,
      score: 0,
      levelIdx: getLevelForRadius(startR),
      alive: true,
      respawnTimer: 0,
      invulnTimer: opts.isPlayer ? 2.0 : 1.0,
      swallowPulse: 0,
      aiTimer: 0,
      aiTargetX: opts.x,
      aiTargetY: opts.y,
    };
  }

  function initRunHoles() {
    nextHoleId = 1;
    const startR = getStartRadius(cloudState.startSizeLv);
    state.player = createHole({
      isPlayer: true,
      name: 'YOU',
      color: '#a855f7',
      rim: '#38bdf8',
      x: WORLD * 0.5,
      y: WORLD * 0.5,
      r: startR,
      angle: -Math.PI * 0.5,
    });
    state.peakRadius = startR;
    state.peakLevel = state.player.levelIdx + 1;

    const cfg = getCfg();
    const count = clamp(Math.round(cfg.botCount), 3, RIVAL_SPECS.length);
    state.rivals = [];
    const ringDist = 660;
    for (let i = 0; i < count; i++) {
      const spec = RIVAL_SPECS[i];
      const ang = (i / count) * Math.PI * 2 + 0.35;
      const rx = clamp(WORLD * 0.5 + Math.cos(ang) * ringDist + randRange(-140, 140), 160, WORLD - 160);
      const ry = clamp(WORLD * 0.5 + Math.sin(ang) * ringDist + randRange(-140, 140), 160, WORLD - 160);
      // Slight initial size variety so some rivals are immediate threats & some are bounties
      const rivalR = i === 0 ? 27 : (i === 1 ? 25 : randRange(22, 24.5));
      state.rivals.push(createHole({
        isPlayer: false,
        name: spec.name,
        color: spec.color,
        rim: spec.rim,
        style: spec.style,
        speedMult: spec.speedMult,
        x: rx,
        y: ry,
        r: rivalR,
        angle: randRange(0, Math.PI * 2),
      }));
    }
  }

  // ===== BANNERS, SERVER TICKER & MICRO-QUESTS =====
  function pushBanner(text, kind) {
    if (!ui?.bannerStack) return;
    const el = document.createElement('div');
    el.className = `game-banner ${kind || 'gold'}`;
    el.textContent = text;
    ui.bannerStack.appendChild(el);
    while (ui.bannerStack.children.length > 2) {
      ui.bannerStack.removeChild(ui.bannerStack.firstChild);
    }
    setTimeout(() => {
      el.classList.add('fade-out');
      setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 280);
    }, 1550);
  }

  function pushServerTicker(msg, tone) {
    if (!ui?.serverTicker || !ui?.serverTickerText) return;
    ui.serverTickerText.textContent = `[SERVER] ${msg}`;
    ui.serverTicker.classList.remove('gold', 'danger', 'tick-pop');
    if (tone === 'gold') ui.serverTicker.classList.add('gold');
    else if (tone === 'danger') ui.serverTicker.classList.add('danger');
    void ui.serverTicker.offsetWidth;
    ui.serverTicker.classList.add('tick-pop');
  }

  function getQuestMetric(kind) {
    if (kind === 'level') return state.player ? state.player.levelIdx + 1 : 1;
    if (kind === 'cars') return state.carsSwallowed;
    if (kind === 'rival') return state.rivalsDevoured;
    if (kind === 'combo') return state.combo;
    if (kind === 'skyscraper') return state.skyscrapersSwallowed;
    return 0;
  }

  function assignNextQuest() {
    const tpl = QUEST_TEMPLATES[state.questIdx % QUEST_TEMPLATES.length];
    const curLv = state.player ? state.player.levelIdx + 1 : 1;
    const q = tpl.build(state.questLoop, curLv);
    state.activeQuest = q;
    state.questTimer = QUEST_DURATION;
    state.questStartVal = (q.kind === 'level' || q.kind === 'combo') ? 0 : getQuestMetric(q.kind);
    state.questIdx++;
    if (state.questIdx % QUEST_TEMPLATES.length === 0) state.questLoop++;
    updateQuestUI();
  }

  function checkQuestProgress(dt) {
    if (state.phase !== 'PLAYING' || !state.activeQuest) return;
    if (state.questClearedFlash > 0) {
      state.questClearedFlash = Math.max(0, state.questClearedFlash - dt);
      if (state.questClearedFlash <= 0) {
        if (ui?.questBar) ui.questBar.classList.remove('cleared');
        assignNextQuest();
      }
      return;
    }

    state.questTimer -= dt;
    const q = state.activeQuest;
    const val = (q.kind === 'level' || q.kind === 'combo')
      ? getQuestMetric(q.kind)
      : Math.max(0, getQuestMetric(q.kind) - state.questStartVal);

    if (val >= q.target) {
      // Quest completed! Instant flying coins + size surge!
      state.questsCompleted++;
      state.questClearedFlash = 1.1;
      if (ui?.questBar) ui.questBar.classList.add('cleared');
      if (state.player) {
        growHoleArea(state.player, q.sizeBoost, true);
        const pt = worldToScreen(state.player.x, state.player.y);
        awardCashWithFlyingCoins(q.cash, pt.x, pt.y, 8);
      } else {
        awardCashWithFlyingCoins(q.cash, CANVAS_W * 0.5, 220, 8);
      }
      addFrenzyCharge(24);
      pushBanner(`🎯 QUEST CLEAR! +$${q.cash} + SIZE SURGE!`, 'gold');
      pushServerTicker(`Quest cleared: ${q.label}!`, 'gold');
      SFX.questClear();
      hapticMedium();
      return;
    }

    if (state.questTimer <= 0) {
      assignNextQuest();
    }
  }

  function updateQuestUI() {
    if (!ui?.questBar || !ui?.questText || !ui?.questProgress) return;
    if (state.phase !== 'PLAYING' || !state.activeQuest) {
      ui.questBar.classList.add('hidden');
      return;
    }
    ui.questBar.classList.remove('hidden');
    const q = state.activeQuest;
    if (state.questClearedFlash > 0) {
      ui.questProgress.style.width = '100%';
      ui.questText.textContent = `✅ CLEARED! +$${q.cash} + SIZE SURGE!`;
      return;
    }
    const cur = (q.kind === 'level' || q.kind === 'combo')
      ? getQuestMetric(q.kind)
      : Math.max(0, getQuestMetric(q.kind) - state.questStartVal);
    const pct = clamp((cur / Math.max(1, q.target)) * 100, 0, 100);
    ui.questProgress.style.width = `${pct.toFixed(0)}%`;
    const progTxt = (q.kind === 'level' || q.kind === 'combo') ? '' : ` (${Math.min(cur, q.target)}/${q.target})`;
    ui.questText.textContent = `🎯 ${q.label}${progTxt} · ${Math.ceil(state.questTimer)}s → +$${q.cash}`;
  }

  // ===== JUICE FX: PARTICLES, RINGS, FLOAT TEXTS, FLYING COINS =====
  function spawnParticles(x, y, color, count, speedMax, sizeMax) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = randRange(40, speedMax || 220);
      const life = randRange(0.28, 0.62);
      state.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        size: randRange(3, sizeMax || 8),
        life,
        maxLife: life,
      });
    }
  }

  function spawnRing(x, y, maxR, color, lineW) {
    state.rings.push({ x, y, r: 8, maxR, color, lineW: lineW || 5, age: 0, dur: 0.42 });
  }

  function spawnFloatText(x, y, text, color, size, screenSpace) {
    state.floatTexts.push({
      x, y,
      vy: screenSpace ? -72 : -62,
      text,
      color: color || '#fef08a',
      size: size || 22,
      age: 0,
      dur: 0.88,
      screenSpace: Boolean(screenSpace),
    });
  }

  function awardCashWithFlyingCoins(amount, sx, sy, coinCount) {
    const mult = state.frenzyTimer > 0 ? 2 : 1;
    const total = Math.max(1, Math.round(amount * mult));
    state.runCash += total;
    const count = clamp(coinCount || Math.ceil(total / 35), 1, 14);
    const valPerCoin = total / count;
    for (let i = 0; i < count; i++) {
      const spreadX = randRange(-68, 68);
      const spreadY = randRange(-48, 48);
      state.flyingCoins.push({
        sx: clamp(sx + spreadX * 0.35, 36, CANVAS_W - 36),
        sy: clamp(sy + spreadY * 0.35, 80, CANVAS_H - 80),
        cx: clamp((sx + HUD_CASH_X) * 0.5 + randRange(-140, 140), 40, CANVAS_W - 40),
        cy: clamp((sy + HUD_CASH_Y) * 0.5 + randRange(-130, 80), 40, CANVAS_H - 120),
        tx: HUD_CASH_X,
        ty: HUD_CASH_Y,
        age: -i * 0.032,
        dur: randRange(0.42, 0.58),
        val: valPerCoin,
        size: randRange(9, 13),
        spin: Math.random() * Math.PI * 2,
      });
    }
  }

  function triggerCashPillBump() {
    state.cashBumpTimer = 0.16;
    if (ui?.cashPill) {
      ui.cashPill.classList.remove('bump');
      void ui.cashPill.offsetWidth;
      ui.cashPill.classList.add('bump');
    }
    for (let i = 0; i < 4; i++) {
      const ang = Math.random() * Math.PI * 2;
      state.hudSparks.push({
        x: HUD_CASH_X + randRange(-18, 22),
        y: HUD_CASH_Y + randRange(-10, 10),
        vx: Math.cos(ang) * randRange(45, 115),
        vy: Math.sin(ang) * randRange(45, 115),
        size: randRange(4, 7),
        life: 0.32,
        maxLife: 0.32,
      });
    }
  }

  // ===== GROWTH, COMBO & FRENZY SUCTION =====
  function growHoleArea(hole, massAdded, isPlayerBonus) {
    const oldLv = hole.levelIdx;
    const growthMult = hole.isPlayer ? 1.0 : 0.88;
    const area = hole.r * hole.r + massAdded * growthMult;
    hole.r = Math.min(MAX_HOLE_R, Math.sqrt(area));
    hole.swallowPulse = 1.0;
    hole.levelIdx = getLevelForRadius(hole.r);

    if (hole.isPlayer) {
      if (hole.r > state.peakRadius) state.peakRadius = hole.r;
      if (hole.levelIdx + 1 > state.peakLevel) state.peakLevel = hole.levelIdx + 1;
      if (hole.levelIdx > oldLv) {
        const lvInfo = LEVELS[hole.levelIdx];
        state.zoomPunch = 0.11;
        state.shake = Math.max(state.shake, 11);
        state.sizeBumpTimer = 0.24;
        if (ui?.sizePill) {
          ui.sizePill.classList.remove('pop');
          void ui.sizePill.offsetWidth;
          ui.sizePill.classList.add('pop');
        }
        spawnRing(hole.x, hole.y, hole.r * 3.1, '#fde047', 8);
        spawnRing(hole.x, hole.y, hole.r * 2.2, '#38bdf8', 5);
        spawnParticles(hole.x, hole.y, '#fde047', 24, 300, 9);
        pushBanner(`⬆ LV ${lvInfo.lv} ${lvInfo.name}! ${lvInfo.unlock}`, 'evo');
        pushServerTicker(`YOU reached LV ${lvInfo.lv} (${lvInfo.name})!`, 'gold');
        const pt = worldToScreen(hole.x, hole.y);
        awardCashWithFlyingCoins(50 * lvInfo.lv, pt.x, pt.y, 7);
        SFX.levelUp();
        hapticHeavy();
      } else if (isPlayerBonus && ui?.sizePill) {
        ui.sizePill.classList.add('pop');
        state.sizeBumpTimer = 0.16;
      }
    } else if (hole.levelIdx > oldLv && hole.levelIdx >= 2) {
      pushServerTicker(`${hole.name} reached LV ${hole.levelIdx + 1}!`);
    }
  }

  function registerSwallowCombo(tier) {
    state.combo++;
    state.comboTimer = COMBO_WINDOW;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    SFX.swallow(state.combo, tier);
    if (tier >= 4) hapticHeavy();
    else if (tier >= 3) hapticMedium();
    else hapticLight(state.time);
  }

  function addFrenzyCharge(amount) {
    if (state.frenzyTimer > 0) return;
    const prev = state.frenzyCharge;
    state.frenzyCharge = Math.min(100, state.frenzyCharge + amount);
    if (prev < 100 && state.frenzyCharge >= 100) {
      pushBanner('🔥 FRENZY SUCTION READY! TAP 🌀!', 'frenzy');
      hapticMedium();
    }
  }

  function activateFrenzySuction() {
    if (state.phase !== 'PLAYING' && state.phase !== 'BOSS') return false;
    if (state.frenzyTimer > 0 || state.frenzyCharge < 100) return false;
    SFX.unlock();
    state.frenzyCharge = 0;
    state.frenzyTimer = FRENZY_DURATION;
    state.shake = Math.max(state.shake, 12);
    state.zoomPunch = 0.08;
    if (state.phase === 'PLAYING' && state.player) {
      spawnRing(state.player.x, state.player.y, state.player.r * 3.8, '#fde047', 9);
      spawnRing(state.player.x, state.player.y, state.player.r * 2.8, '#ec4899', 6);
      spawnParticles(state.player.x, state.player.y, '#fde047', 26, 340, 9);
      pushBanner('🌀 FRENZY SUCTION!! 2× COINS + MEGA PULL!', 'frenzy');
    } else {
      spawnRing(state.player ? state.player.x : CANVAS_W * 0.5, 980, 220, '#fde047', 9);
      pushBanner('🔥 HYPER BARRAGE!! 2× RAPID FIRE!', 'frenzy');
    }
    pushServerTicker('YOU triggered FRENZY SUCTION!', 'gold');
    SFX.frenzyStart();
    hapticHeavy();
    updateFrenzyButtonUI();
    return true;
  }

  // ===== PROP SWALLOWING & RIVAL DEVOURING =====
  function finishPropSwallow(hole, prop) {
    prop.eaten = true;
    hole.score += prop.score;
    growHoleArea(hole, prop.mass, false);

    if (hole.isPlayer) {
      state.swallowedCount++;
      if (prop.isCar) state.carsSwallowed++;
      if (prop.isSkyscraper) state.skyscrapersSwallowed++;

      // Store prop in Ammo Hoard for Boss Throwdown!
      state.ammoQueue.push({
        kind: prop.kind,
        tier: prop.tier,
        bossDmg: prop.bossDmg,
        color: prop.color,
        w: prop.w,
        h: prop.h,
        label: prop.label,
      });

      registerSwallowCombo(prop.tier);
      addFrenzyCharge(prop.frenzy);

      const pt = worldToScreen(hole.x, hole.y);
      const comboBonus = state.combo >= 4 ? Math.min(2.0, 1 + (state.combo - 3) * 0.1) : 1;
      const cashGain = Math.round(prop.cash * comboBonus);
      if (prop.tier >= 2 || prop.isVault || state.combo % 3 === 0) {
        awardCashWithFlyingCoins(cashGain, pt.x, pt.y, prop.isVault ? 9 : Math.min(7, prop.tier + 1));
      } else {
        const mult = state.frenzyTimer > 0 ? 2 : 1;
        state.runCash += Math.round(cashGain * mult);
      }

      const burstColor = prop.isVault ? '#fde047' : (prop.tier >= 4 ? '#e879f9' : '#67e8f9');
      spawnParticles(hole.x, hole.y, burstColor, 6 + prop.tier * 4, 150 + prop.tier * 36, 5 + prop.tier);
      spawnRing(hole.x, hole.y, hole.r * (1.45 + prop.tier * 0.14), burstColor, 3 + prop.tier * 0.8);

      if (prop.isVault) {
        state.shake = Math.max(state.shake, 10);
        SFX.levelUp();
        pushBanner(`💰 ${prop.label.toUpperCase()} SWALLOWED! +$${cashGain}`, 'gold');
        pushServerTicker(`YOU cracked a ${prop.label}!`, 'gold');
      } else if (prop.isSkyscraper) {
        state.shake = Math.max(state.shake, 12);
        state.zoomPunch = Math.max(state.zoomPunch, 0.06);
        spawnFloatText(hole.x, hole.y - hole.r, `🏙️ ${prop.label.toUpperCase()}! +${prop.score}`, '#f0abfc', 26, false);
        pushServerTicker(`YOU swallowed a ${prop.label}!!`, 'gold');
      } else if (prop.tier >= 3) {
        state.shake = Math.max(state.shake, 6);
        spawnFloatText(hole.x, hole.y - hole.r, `+${prop.score} ${prop.label}`, '#fde047', 22, false);
      } else {
        spawnFloatText(hole.x, hole.y - hole.r * 0.9, `+${prop.score}`, '#e0f2fe', 17, false);
      }
    } else {
      spawnParticles(hole.x, hole.y, hole.rim, 5, 110, 5);
    }
  }

  function devourHole(predator, prey) {
    if (!predator.alive || !prey.alive || prey.invulnTimer > 0) return;

    const gainedArea = prey.r * prey.r * 0.36;
    const scoreGain = Math.max(120, Math.round(prey.r * 4.5));
    predator.score += scoreGain;
    growHoleArea(predator, gainedArea, true);

    if (predator.isPlayer) {
      state.rivalsDevoured++;
      state.hitStopTimer = 0.065; // Exact 65ms hit-stop!
      state.zoomPunch = 0.12;
      state.shake = Math.max(state.shake, 16);

      // Absorb bonus ammo from rival
      state.ammoQueue.push({
        kind: prey.r >= 68 ? 'tank' : 'firetruck',
        tier: prey.r >= 68 ? 4 : 3,
        bossDmg: Math.round(180 + prey.r * 3),
        color: prey.color,
        w: 64,
        h: 40,
        label: prey.name,
      });

      const isRevenge = Boolean(state.revengeTarget && prey.name === state.revengeTarget);
      const bountyCash = isRevenge ? 400 : 200;
      if (isRevenge) state.revengeTarget = null;

      const pt = worldToScreen(prey.x, prey.y);
      awardCashWithFlyingCoins(bountyCash, pt.x, pt.y, isRevenge ? 12 : 8);
      addFrenzyCharge(35);
      registerSwallowCombo(5);

      spawnRing(prey.x, prey.y, predator.r * 3.4, '#fde047', 9);
      spawnRing(prey.x, prey.y, predator.r * 2.4, prey.color, 6);
      spawnParticles(prey.x, prey.y, '#fde047', 28, 360, 10);
      spawnParticles(prey.x, prey.y, prey.color, 18, 280, 8);

      pushBanner(
        isRevenge
          ? `⚔️ 2× REVENGE!! DEVOURED ${prey.name.toUpperCase()}! +$${bountyCash}`
          : `DEVOURED ${prey.name.toUpperCase()}!! +$${bountyCash}`,
        isRevenge ? 'gold' : 'kill'
      );
      pushServerTicker(`YOU DEVOURED ${prey.name}!!`, 'gold');
      SFX.devourRival();
      hapticHeavy();

      // Respawn rival after 4s
      prey.alive = false;
      prey.respawnTimer = 4.0;
    } else if (prey.isPlayer) {
      // Bigger rival swallowed the player -> 2.5s respawn + 2x REVENGE TARGET locked!
      state.timesSwallowed++;
      state.lastKiller = predator.name;
      state.revengeTarget = predator.name;
      state.hitStopTimer = 0.065;
      state.shake = Math.max(state.shake, 18);
      state.combo = 0;
      state.comboTimer = 0;
      spawnRing(prey.x, prey.y, predator.r * 2.8, '#ef4444', 8);
      spawnParticles(prey.x, prey.y, '#ef4444', 24, 320, 9);
      pushServerTicker(`${predator.name} swallowed YOU!`, 'danger');
      SFX.swallowedByRival();
      hapticHeavy();

      prey.alive = false;
      prey.respawnTimer = 2.5;
      if (ui?.respawnStrip && ui?.respawnTitle && ui?.respawnSub) {
        ui.respawnTitle.textContent = `SWALLOWED BY ${predator.name.toUpperCase()}!`;
        ui.respawnSub.textContent = `RESPAWNING IN 2.5s · ⚔️ 2× REVENGE LOCKED!`;
        ui.respawnStrip.classList.remove('hidden');
      }
    } else {
      // Rival ate Rival
      spawnRing(prey.x, prey.y, predator.r * 2.2, predator.color, 5);
      pushServerTicker(`${predator.name} devoured ${prey.name}!`);
      prey.alive = false;
      prey.respawnTimer = 4.5;
    }
  }

  function respawnHoleSafely(hole) {
    let bestX = WORLD * 0.5;
    let bestY = WORLD * 0.5;
    let bestMinDist = -1;
    const allHoles = [state.player, ...state.rivals];

    for (let attempt = 0; attempt < 18; attempt++) {
      const tx = randRange(220, WORLD - 220);
      const ty = randRange(220, WORLD - 220);
      let minDist = 99999;
      for (let i = 0; i < allHoles.length; i++) {
        const other = allHoles[i];
        if (!other || other === hole || !other.alive) continue;
        const d = Math.hypot(tx - other.x, ty - other.y);
        if (d < minDist) minDist = d;
      }
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        bestX = tx;
        bestY = ty;
      }
    }

    hole.x = bestX;
    hole.y = bestY;
    hole.alive = true;
    hole.respawnTimer = 0;
    hole.invulnTimer = hole.isPlayer ? 2.6 : 1.8;

    if (hole.isPlayer) {
      // Keep progress with only a gentle 10% radius setback so respawn feels empowering!
      hole.r = Math.max(getStartRadius(cloudState.startSizeLv), hole.r * 0.90);
      hole.displayR = hole.r;
      hole.levelIdx = getLevelForRadius(hole.r);
      if (ui?.respawnStrip) ui.respawnStrip.classList.add('hidden');
      pushBanner(`⚔️ 2× REVENGE ON ${state.revengeTarget || 'RIVALS'}!`, 'kill');
      spawnRing(hole.x, hole.y, hole.r * 2.8, '#38bdf8', 7);
      hapticMedium();
    } else {
      const pR = state.player ? state.player.r : 36;
      hole.r = clamp(pR * randRange(0.62, 0.85), 24, 96);
      hole.displayR = hole.r;
      hole.levelIdx = getLevelForRadius(hole.r);
    }
  }

  // ===== SIMULATION: PHASE 1 CITY RAMPAGE =====
  function getHoleSpeed(hole) {
    const cfg = getCfg();
    // Bigger holes move slightly slower relative to world, compensated by camera zoom-out
    const base = 248 * Math.pow(24 / Math.max(24, hole.r), 0.16) * cfg.gameSpeed;
    if (hole.isPlayer) {
      const upgMult = 1 + (cloudState.speedLv - 1) * 0.08;
      const frenzyMult = state.frenzyTimer > 0 ? 1.35 : 1.0;
      return base * upgMult * frenzyMult;
    }
    return base * 0.86 * hole.speedMult;
  }

  function updatePlayerSteering(dt) {
    const p = state.player;
    if (!p || !p.alive) return;

    let dirX = 0;
    let dirY = 0;
    let wantsMove = false;

    if (state.pointerActive) {
      const dx = state.joyCurrX - state.joyOriginX;
      const dy = state.joyCurrY - state.joyOriginY;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        dirX = dx / dist;
        dirY = dy / dist;
        p.angle = Math.atan2(dirY, dirX);
        wantsMove = true;
        state.hasSteered = true;
      }
    } else {
      let kx = 0;
      let ky = 0;
      if (state.keys['ArrowLeft'] || state.keys['KeyA']) kx -= 1;
      if (state.keys['ArrowRight'] || state.keys['KeyD']) kx += 1;
      if (state.keys['ArrowUp'] || state.keys['KeyW']) ky -= 1;
      if (state.keys['ArrowDown'] || state.keys['KeyS']) ky += 1;
      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        dirX = kx / len;
        dirY = ky / len;
        p.angle = Math.atan2(dirY, dirX);
        wantsMove = true;
        state.hasSteered = true;
      }
    }

    const spd = getHoleSpeed(p);
    if (wantsMove) {
      const targetVx = dirX * spd;
      const targetVy = dirY * spd;
      const k = 1 - Math.exp(-14 * dt);
      p.vx += (targetVx - p.vx) * k;
      p.vy += (targetVy - p.vy) * k;
      p.moving = true;
    } else {
      const damp = Math.exp(-10 * dt);
      p.vx *= damp;
      p.vy *= damp;
      p.moving = Math.hypot(p.vx, p.vy) > 15;
    }

    p.x = clamp(p.x + p.vx * dt, p.r + 12, WORLD - p.r - 12);
    p.y = clamp(p.y + p.vy * dt, p.r + 12, WORLD - p.r - 12);
    p.displayR += (p.r - p.displayR) * (1 - Math.exp(-10 * dt));
    p.swallowPulse = Math.max(0, p.swallowPulse - dt * 4.5);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  }

  function updateRivalAI(bot, dt) {
    if (!bot.alive) {
      bot.respawnTimer -= dt;
      if (bot.respawnTimer <= 0) respawnHoleSafely(bot);
      return;
    }
    if (bot.invulnTimer > 0) bot.invulnTimer = Math.max(0, bot.invulnTimer - dt);
    bot.displayR += (bot.r - bot.displayR) * (1 - Math.exp(-9 * dt));
    bot.swallowPulse = Math.max(0, bot.swallowPulse - dt * 4.2);

    bot.aiTimer -= dt;
    if (bot.aiTimer <= 0) {
      bot.aiTimer = randRange(0.28, 0.52);

      // 1. Check nearby threat (bigger hole) to flee
      let threat = null;
      let threatDist = 340;
      const allHoles = [state.player, ...state.rivals];
      for (let i = 0; i < allHoles.length; i++) {
        const other = allHoles[i];
        if (!other || other === bot || !other.alive) continue;
        const d = Math.hypot(other.x - bot.x, other.y - bot.y);
        if (other.r > bot.r * 1.12 && d < threatDist) {
          threat = other;
          threatDist = d;
        }
      }

      if (threat) {
        const ang = Math.atan2(bot.y - threat.y, bot.x - threat.x) + randRange(-0.25, 0.25);
        bot.aiTargetX = clamp(bot.x + Math.cos(ang) * 320, 100, WORLD - 100);
        bot.aiTargetY = clamp(bot.y + Math.sin(ang) * 320, 100, WORLD - 100);
      } else {
        // 2. Check huntable smaller hole
        let prey = null;
        let preyDist = bot.style === 'hunter' ? 480 : 320;
        for (let i = 0; i < allHoles.length; i++) {
          const other = allHoles[i];
          if (!other || other === bot || !other.alive || other.invulnTimer > 0) continue;
          if (bot.r > other.r * 1.14) {
            const d = Math.hypot(other.x - bot.x, other.y - bot.y);
            if (d < preyDist) {
              prey = other;
              preyDist = d;
            }
          }
        }

        if (prey) {
          bot.aiTargetX = prey.x;
          bot.aiTargetY = prey.y;
        } else {
          // 3. Pick best nearby edible prop
          let bestProp = null;
          let bestScore = -1;
          for (let i = 0; i < state.props.length; i++) {
            const pr = state.props[i];
            if (pr.eaten || pr.suckingBy || pr.reqR > bot.r) continue;
            const d = Math.hypot(pr.x - bot.x, pr.y - bot.y);
            if (d > 680) continue;
            const val = (pr.mass * (pr.isVault && bot.style === 'vault' ? 2.2 : 1)) / (d + 70);
            if (val > bestScore) {
              bestScore = val;
              bestProp = pr;
            }
          }
          if (bestProp) {
            bot.aiTargetX = bestProp.x;
            bot.aiTargetY = bestProp.y;
          } else {
            bot.aiTargetX = randRange(180, WORLD - 180);
            bot.aiTargetY = randRange(180, WORLD - 180);
          }
        }
      }
    }

    const dx = bot.aiTargetX - bot.x;
    const dy = bot.aiTargetY - bot.y;
    const dist = Math.hypot(dx, dy);
    const spd = getHoleSpeed(bot);
    if (dist > 8) {
      bot.angle = Math.atan2(dy, dx);
      bot.vx = (dx / dist) * spd;
      bot.vy = (dy / dist) * spd;
      bot.x = clamp(bot.x + bot.vx * dt, bot.r + 12, WORLD - bot.r - 12);
      bot.y = clamp(bot.y + bot.vy * dt, bot.r + 12, WORLD - bot.r - 12);
    }
  }

  function updatePropsAndSuction(dt) {
    const allHoles = [state.player, ...state.rivals];
    const magnetUpMult = 1 + (cloudState.magnetLv - 1) * 0.22;

    for (let i = state.props.length - 1; i >= 0; i--) {
      const pr = state.props[i];
      if (pr.eaten) {
        state.props.splice(i, 1);
        continue;
      }

      if (pr.bumpTimer > 0) pr.bumpTimer = Math.max(0, pr.bumpTimer - dt);

      // Already spiraling into a black hole mouth!
      if (pr.suckingBy) {
        const hole = pr.suckingBy;
        if (!hole.alive) {
          pr.suckingBy = null;
          pr.suckProgress = 0;
          continue;
        }
        pr.suckProgress += dt * 4.4;
        const pullK = 1 - Math.exp(-14 * dt);
        // Spiral tangential swirl as it falls inward
        const dx = hole.x - pr.x;
        const dy = hole.y - pr.y;
        const swirl = (1 - pr.suckProgress) * 180;
        const dist = Math.hypot(dx, dy) || 1;
        pr.x += dx * pullK + (-dy / dist) * swirl * dt;
        pr.y += dy * pullK + (dx / dist) * swirl * dt;
        pr.tilt += dt * 11;
        if (pr.suckProgress >= 1) {
          finishPropSwallow(hole, pr);
          state.props.splice(i, 1);
        }
        continue;
      }

      // Move cruising road vehicles smoothly
      if (pr.moving) {
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        if (pr.x < 40) pr.x = WORLD - 40;
        else if (pr.x > WORLD - 40) pr.x = 40;
        if (pr.y < 40) pr.y = WORLD - 40;
        else if (pr.y > WORLD - 40) pr.y = 40;
      }

      // Check suction/pull against every living hole
      for (let h = 0; h < allHoles.length; h++) {
        const hole = allHoles[h];
        if (!hole || !hole.alive) continue;
        const dx = hole.x - pr.x;
        const dy = hole.y - pr.y;
        const dist = Math.hypot(dx, dy);

        if (pr.reqR <= hole.r) {
          const isFrenzy = hole.isPlayer && state.frenzyTimer > 0;
          const pullRange = hole.r * (hole.isPlayer ? (isFrenzy ? 2.45 : 1.38 * magnetUpMult) : 1.15);
          const swallowRange = hole.r * (isFrenzy ? 1.15 : 0.94);

          if (dist < swallowRange) {
            pr.suckingBy = hole;
            pr.suckProgress = 0.05;
            pr.moving = false;
            break;
          } else if (dist < pullRange) {
            const strength = (1 - dist / pullRange) * (isFrenzy ? 620 : 280 * magnetUpMult);
            const inv = 1 / (dist || 1);
            pr.x += dx * inv * strength * dt;
            pr.y += dy * inv * strength * dt;
            pr.wobble += dt * 18;
          }
        } else if (hole.isPlayer && dist < hole.r + Math.max(pr.w, pr.h) * 0.42) {
          // Slightly too big: gentle shake affordance!
          pr.bumpTimer = 0.25;
        }
      }
    }

    // Keep city lively with periodic fresh traffic & mini-vault drops
    state.respawnPropTimer += dt;
    if (state.respawnPropTimer >= 5.5) {
      state.respawnPropTimer = 0;
      if (state.props.length < 185) {
        for (let k = 0; k < 8; k++) {
          const kind = pick(['cone', 'hydrant', 'bush', 'tree', 'scooter', 'taxi', 'van', 'stall']);
          const px = randRange(120, WORLD - 120);
          const py = randRange(120, WORLD - 120);
          if (state.player && Math.hypot(px - state.player.x, py - state.player.y) < 420) continue;
          state.props.push(createProp(kind, px, py));
        }
      }
      // Bonus golden vault drop
      const vaultCount = state.props.filter(p => p.isVault && !p.eaten).length;
      if (vaultCount < 4) {
        const isBig = state.player && state.player.r >= 64;
        const vx = randRange(260, WORLD - 260);
        const vy = randRange(260, WORLD - 260);
        state.props.push(createProp(isBig ? 'vaultchest' : 'minivault', vx, vy));
        pushServerTicker('Golden Coin Vault dropped!', 'gold');
      }
    }
  }

  function resolveHoleVsHole() {
    const allHoles = [state.player, ...state.rivals];
    for (let i = 0; i < allHoles.length; i++) {
      const a = allHoles[i];
      if (!a || !a.alive) continue;
      for (let j = i + 1; j < allHoles.length; j++) {
        const b = allHoles[j];
        if (!b || !b.alive) continue;
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (a.r >= b.r * 1.10 && dist < a.r * 0.72) {
          devourHole(a, b);
        } else if (b.r >= a.r * 1.10 && dist < b.r * 0.72) {
          devourHole(b, a);
        }
      }
    }
  }

  // ===== PHASE 2: 15-SECOND GIANT MECH BOSS THROWDOWN =====
  function enterBossThrowdown() {
    const cfg = getCfg();
    state.phase = 'BOSS_INTRO';
    state.bossIntroTimer = 1.35;
    state.phaseTimer = Math.max(8, cfg.bossDuration);
    state.pointerActive = false;
    state.bossHolding = false;
    state.bossProjectiles = [];
    state.bossWaves = [];
    state.particles = [];
    state.rings = [];
    if (ui?.respawnStrip) ui.respawnStrip.classList.add('hidden');
    if (ui?.questBar) ui.questBar.classList.add('hidden');

    if (state.player) {
      state.player.alive = true;
      state.player.respawnTimer = 0;
      state.player.x = CANVAS_W * 0.5;
      state.player.y = 975;
      state.player.vx = 0;
      state.player.vy = 0;
    }

    // Sort ammo from smallest to biggest so Cars -> Tanks -> Skyscrapers fire as a roaring crescendo!
    state.ammoQueue.sort((a, b) => a.tier - b.tier);

    // Calibrate Boss HP so an active run deals thrilling lethal damage or exciting near-miss!
    let totalHoardDmg = 0;
    for (let i = 0; i < state.ammoQueue.length; i++) {
      totalHoardDmg += state.ammoQueue[i].bossDmg;
    }
    const bossMaxHp = Math.max(3600, Math.round(Math.max(4200, totalHoardDmg * 0.92)));
    state.boss = {
      x: CANVAS_W * 0.5,
      y: 355,
      hp: bossMaxHp,
      maxHp: bossMaxHp,
      hitFlash: 0,
      recoilY: 0,
      recoilX: 0,
      attackTimer: 2.4,
      defeated: false,
      dodgeBonusTimer: 0,
      shotsFired: 0,
      damageDealt: 0,
    };

    if (ui?.bossHudBar) ui.bossHudBar.classList.remove('hidden');
    if (ui?.minimapWrap) ui.minimapWrap.classList.add('hidden');
    if (ui?.steerHint && ui?.steerHintText) {
      ui.steerHint.classList.remove('hide');
      ui.steerHint.classList.add('boss-mode');
      ui.steerHintText.textContent = 'HOLD / TAP ANYWHERE TO LAUNCH YOUR CITY AMMO!!';
    }

    pushBanner('🤖 GIANT MECH BOSS THROWDOWN!!', 'boss');
    pushServerTicker('BOSS ARENA! LAUNCH YOUR SWALLOWED CITY!', 'danger');
    state.shake = 18;
    SFX.bossIntro();
    hapticHeavy();
    updateBossHudUI();
  }

  function fireBossAmmoShot() {
    if (state.phase !== 'BOSS' || !state.player) return;
    let ammo = null;
    if (state.ammoQueue.length > 0) {
      ammo = state.ammoQueue.shift();
    } else {
      // Plasma city debris fallback so tapping NEVER feels dead even after spending whole hoard!
      ammo = {
        kind: 'taxi',
        tier: 2,
        bossDmg: 68,
        color: '#38bdf8',
        w: 38,
        h: 22,
        label: 'Plasma Debris',
        isFallback: true,
      };
    }

    const isHyper = state.frenzyTimer > 0 || state.boss.dodgeBonusTimer > 0;
    const dmg = Math.round(ammo.bossDmg * (isHyper ? 1.65 : 1.0));
    const startX = state.player.x + randRange(-24, 24);
    const startY = state.player.y - 36;
    const aimX = state.boss.x + randRange(-74, 74);
    const aimY = state.boss.y + randRange(-40, 48);
    const dx = aimX - startX;
    const dy = aimY - startY;
    const dist = Math.hypot(dx, dy) || 1;
    const spd = 1120 + ammo.tier * 65;

    state.bossProjectiles.push({
      x: startX,
      y: startY,
      vx: (dx / dist) * spd,
      vy: (dy / dist) * spd,
      rot: Math.random() * Math.PI * 2,
      vrot: randRange(-14, 14),
      ammo,
      dmg,
      isCrit: ammo.tier >= 4 || isHyper,
      flaming: isHyper,
    });

    state.boss.shotsFired++;
    state.player.swallowPulse = 1.0;
    SFX.fireAmmo(ammo.tier);
    hapticLight(state.time);
  }

  function updateBossPhase(dt) {
    if (state.phase === 'BOSS_INTRO') {
      state.bossIntroTimer -= dt;
      if (state.bossIntroTimer <= 0) {
        state.phase = 'BOSS';
        pushBanner('🚀 FIRE EVERYTHING YOU SWALLOWED!!', 'frenzy');
      }
      return;
    }

    if (state.phase === 'BOSS_WIN') {
      state.bossWinTimer -= dt;
      if (state.bossWinTimer <= 0) {
        finishMatch();
      }
      return;
    }

    // Active BOSS Throwdown (15s)
    state.phaseTimer = Math.max(0, state.phaseTimer - dt);
    const b = state.boss;
    const p = state.player;
    b.hitFlash = Math.max(0, b.hitFlash - dt * 6);
    b.recoilY *= Math.exp(-16 * dt);
    b.recoilX *= Math.exp(-16 * dt);
    if (b.dodgeBonusTimer > 0) b.dodgeBonusTimer = Math.max(0, b.dodgeBonusTimer - dt);
    b.x = CANVAS_W * 0.5 + Math.sin(state.time * 1.8) * 105;

    // Player horizontal slide during Boss fight (drag or A/D / Arrows)
    if (p) {
      p.swallowPulse = Math.max(0, p.swallowPulse - dt * 5);
      if (state.pointerActive) {
        const tx = clamp(state.joyCurrX, 90, CANVAS_W - 90);
        p.x += (tx - p.x) * (1 - Math.exp(-14 * dt));
      } else {
        let kx = 0;
        if (state.keys['ArrowLeft'] || state.keys['KeyA']) kx -= 1;
        if (state.keys['ArrowRight'] || state.keys['KeyD']) kx += 1;
        if (kx !== 0) p.x = clamp(p.x + kx * 440 * dt, 90, CANVAS_W - 90);
      }
      p.y = 975;
    }

    // Auto-rapid-fire while holding / tapping / pressing Space!
    state.bossFireCooldown = Math.max(0, state.bossFireCooldown - dt);
    const firePressed = state.bossHolding || state.pointerActive || Boolean(state.keys['Space']);
    if (firePressed && state.bossFireCooldown <= 0) {
      const rate = state.frenzyTimer > 0 ? 0.065 : 0.105;
      state.bossFireCooldown = rate;
      fireBossAmmoShot();
    }

    // Boss shockwave ring attack (dodgeable by sliding left/right for 2x bonus!)
    b.attackTimer -= dt;
    if (b.attackTimer <= 0) {
      b.attackTimer = 3.2;
      state.bossWaves.push({
        x: p ? clamp(p.x + randRange(-40, 40), 120, CANVAS_W - 120) : CANVAS_W * 0.5,
        y: b.y + 85,
        vy: 390,
        r: 44,
        resolved: false,
      });
    }

    for (let i = state.bossWaves.length - 1; i >= 0; i--) {
      const w = state.bossWaves[i];
      w.y += w.vy * dt;
      if (!w.resolved && p && w.y >= p.y - 34) {
        w.resolved = true;
        if (Math.abs(w.x - p.x) < 78) {
          state.shake = Math.max(state.shake, 9);
          spawnFloatText(p.x, p.y - 54, '⚡ ZAPPED!', '#fca5a5', 22, true);
        } else {
          b.dodgeBonusTimer = 2.5;
          spawnFloatText(p.x, p.y - 54, '✨ DODGE! 1.6× VOLLEY!', '#67e8f9', 22, true);
          awardCashWithFlyingCoins(45, p.x, p.y - 30, 3);
        }
      }
      if (w.y > CANVAS_H + 60) state.bossWaves.splice(i, 1);
    }

    // Update flying ammo projectiles slamming into the Mech Boss!
    for (let i = state.bossProjectiles.length - 1; i >= 0; i--) {
      const proj = state.bossProjectiles[i];
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.rot += proj.vrot * dt;

      const dist = Math.hypot(proj.x - b.x, proj.y - b.y);
      if (dist < 138 || proj.y < b.y + 30) {
        b.hp = Math.max(0, b.hp - proj.dmg);
        b.damageDealt += proj.dmg;
        b.hitFlash = 1.0;
        b.recoilY = -16 - proj.ammo.tier * 3;
        b.recoilX = randRange(-10, 10);
        state.shake = Math.max(state.shake, proj.isCrit ? 10 : 5);
        addFrenzyCharge(proj.ammo.tier >= 4 ? 7 : 3.5);

        const impactColor = proj.isCrit ? '#fde047' : '#38bdf8';
        spawnParticles(proj.x, proj.y, impactColor, proj.isCrit ? 12 : 6, 260, proj.isCrit ? 9 : 6);
        spawnRing(proj.x, proj.y, 44 + proj.ammo.tier * 16, impactColor, 4);
        spawnFloatText(
          proj.x + randRange(-26, 26),
          proj.y - 16,
          proj.isCrit ? `CRIT -${proj.dmg}!!` : `-${proj.dmg}`,
          proj.isCrit ? '#fde047' : '#ffffff',
          proj.isCrit ? 26 : 19,
          true
        );

        // Coin shower on Boss hits!
        const hitCash = Math.max(8, Math.round(proj.dmg * 0.14));
        awardCashWithFlyingCoins(hitCash, proj.x, proj.y, proj.isCrit ? 4 : 2);
        if (state.player) state.player.score += Math.round(proj.dmg * 0.35);

        SFX.bossHit(proj.ammo.tier, proj.isCrit);
        if (proj.isCrit) hapticMedium();
        state.bossProjectiles.splice(i, 1);

        // CHECK BOSS KO!!
        if (b.hp <= 0 && !b.defeated) {
          b.defeated = true;
          state.phase = 'BOSS_WIN';
          state.bossWinTimer = 1.75;
          state.hitStopTimer = 0.12;
          state.shake = 24;
          if (state.player) state.player.score += 1200;
          awardCashWithFlyingCoins(1000, b.x, b.y, 14);
          spawnRing(b.x, b.y, 380, '#fde047', 12);
          spawnRing(b.x, b.y, 280, '#ef4444', 9);
          spawnRing(b.x, b.y, 210, '#38bdf8', 7);
          spawnParticles(b.x, b.y, '#fde047', 42, 460, 12);
          spawnParticles(b.x, b.y, '#ef4444', 32, 400, 11);
          pushBanner('💰 $JACKPOT!! MECH BOSS DESTROYED!! +$1,000', 'gold');
          pushServerTicker('GIANT MECH OBLITERATED!! $JACKPOT!', 'gold');
          SFX.bossKO();
          hapticHeavy();
          updateBossHudUI();
          return;
        }
      } else if (proj.y < -120) {
        state.bossProjectiles.splice(i, 1);
      }
    }

    if (state.phaseTimer <= 0 && !b.defeated) {
      finishMatch();
    }
  }

  // ===== SHARED FX & CAMERA UPDATE =====
  function updateEffectsAndCamera(dt) {
    // Combo decay
    if (state.comboTimer > 0) {
      state.comboTimer = Math.max(0, state.comboTimer - dt);
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // Frenzy Suction timer
    if (state.frenzyTimer > 0) {
      state.frenzyTimer = Math.max(0, state.frenzyTimer - dt);
    }

    // Smooth rolling cash counter
    if (state.displayCash < state.runCash) {
      const diff = state.runCash - state.displayCash;
      state.displayCash += Math.max(diff * Math.min(1, dt * 11), Math.min(diff, 40 * dt));
      if (state.runCash - state.displayCash < 0.8) state.displayCash = state.runCash;
    }

    if (state.cashBumpTimer > 0) {
      state.cashBumpTimer -= dt;
      if (state.cashBumpTimer <= 0 && ui?.cashPill) ui.cashPill.classList.remove('bump');
    }
    if (state.sizeBumpTimer > 0) {
      state.sizeBumpTimer -= dt;
      if (state.sizeBumpTimer <= 0 && ui?.sizePill) ui.sizePill.classList.remove('pop');
    }

    // Dynamic camera zoom-out as player grows!
    if (state.phase === 'PLAYING' && state.player) {
      const p = state.player;
      const followK = 1 - Math.exp(-8.5 * dt);
      state.camX += (p.x - state.camX) * followK;
      state.camY += (p.y - state.camY) * followK;

      const baseZoom = clamp(1.26 * Math.pow(24 / Math.max(24, p.r), 0.50), 0.46, 1.32);
      state.zoomPunch *= Math.exp(-9 * dt);
      const targetZoom = baseZoom + state.zoomPunch;
      state.camZoom += (targetZoom - state.camZoom) * (1 - Math.exp(-5.0 * dt));
    }

    state.shake *= Math.exp(-12 * dt);
    if (state.shake < 0.15) state.shake = 0;

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.exp(-4.5 * dt);
      pt.vy *= Math.exp(-4.5 * dt);
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    // Shockwave rings
    for (let i = state.rings.length - 1; i >= 0; i--) {
      const rg = state.rings[i];
      rg.age += dt;
      rg.r = 8 + (rg.maxR - 8) * Math.min(1, rg.age / rg.dur);
      if (rg.age >= rg.dur) state.rings.splice(i, 1);
    }

    // Float texts
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const ft = state.floatTexts[i];
      ft.age += dt;
      ft.y += ft.vy * dt;
      if (ft.age >= ft.dur) state.floatTexts.splice(i, 1);
    }

    // Curved flying coins -> Cash Pill bounce!
    for (let i = state.flyingCoins.length - 1; i >= 0; i--) {
      const fc = state.flyingCoins[i];
      fc.age += dt;
      if (fc.age >= fc.dur) {
        state.flyingCoins.splice(i, 1);
        triggerCashPillBump();
        SFX.coinArrive();
      }
    }

    // HUD sparks around Cash Pill
    for (let i = state.hudSparks.length - 1; i >= 0; i--) {
      const sp = state.hudSparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt;
      if (sp.life <= 0) state.hudSparks.splice(i, 1);
    }
  }

  // ===== MATCH START & RESULT SCREEN =====
  function startNewRun() {
    const cfg = getCfg();
    state.phase = 'PLAYING';
    state.phaseTimer = Math.max(20, cfg.roundDuration);
    state.lastCountdownSec = -1;
    state.bossIntroTimer = 0;
    state.bossWinTimer = 0;

    state.particles = [];
    state.rings = [];
    state.floatTexts = [];
    state.flyingCoins = [];
    state.hudSparks = [];
    state.bossProjectiles = [];
    state.bossWaves = [];

    state.combo = 0;
    state.comboTimer = 0;
    state.bestCombo = 0;
    state.frenzyCharge = 0;
    state.frenzyTimer = 0;
    state.runCash = 0;
    state.displayCash = 0;
    state.swallowedCount = 0;
    state.carsSwallowed = 0;
    state.skyscrapersSwallowed = 0;
    state.rivalsDevoured = 0;
    state.ammoQueue = [];
    state.timesSwallowed = 0;
    state.lastKiller = null;
    state.hitStopTimer = 0;
    state.shake = 0;
    state.zoomPunch = 0;
    state.hasSteered = false;
    state.pointerActive = false;
    state.bossHolding = false;

    buildCityBlocks();
    populateCityProps();
    initRunHoles();

    state.camX = state.player.x;
    state.camY = state.player.y;
    state.camZoom = 1.24;

    state.questIdx = 0;
    state.questLoop = 0;
    state.questsCompleted = 0;
    state.questClearedFlash = 0;
    assignNextQuest();

    if (ui) {
      ui.resultOverlay.classList.add('hidden');
      ui.shareOverlay.classList.add('hidden');
      ui.respawnStrip.classList.add('hidden');
      ui.bossHudBar.classList.add('hidden');
      ui.minimapWrap.classList.remove('hidden');
      ui.questBar.classList.remove('hidden', 'cleared');
      ui.steerHint.classList.remove('hide', 'boss-mode');
      ui.steerHintText.textContent = 'DRAG TO STEER · SWALLOW THE CITY!';
      ui.shareStatus.textContent = '';
    }

    pushServerTicker(
      state.revengeTarget
        ? `⚔️ 2× REVENGE TARGET: ${state.revengeTarget} IS IN THE CITY!`
        : 'CITY SWALLOW LIVE! EAT CONES → SKYSCRAPERS!',
      state.revengeTarget ? 'danger' : 'gold'
    );
    updateHudUI();
    updateFrenzyButtonUI();
  }

  function getSortedLeaderboard() {
    const list = [];
    if (state.player) list.push(state.player);
    for (let i = 0; i < state.rivals.length; i++) list.push(state.rivals[i]);
    list.sort((a, b) => (b.score - a.score) || (b.r - a.r));
    return list;
  }

  async function finishMatch() {
    if (state.phase === 'RESULT') return;
    state.phase = 'RESULT';
    state.pointerActive = false;
    state.bossHolding = false;
    state.displayCash = state.runCash;

    if (ui?.bossHudBar) ui.bossHudBar.classList.add('hidden');
    if (ui?.questBar) ui.questBar.classList.add('hidden');
    if (ui?.respawnStrip) ui.respawnStrip.classList.add('hidden');

    const sorted = getSortedLeaderboard();
    const myIdx = sorted.findIndex(h => h.isPlayer);
    const rankNum = myIdx >= 0 ? myIdx + 1 : sorted.length;
    const myScore = state.player ? Math.round(state.player.score) : 0;
    const leader = sorted[0];
    const above = myIdx > 0 ? sorted[myIdx - 1] : null;
    const gapPts = above ? Math.max(1, Math.round(above.score - myScore)) : 0;
    state.lastRank = rankNum;
    state.lastGapPts = gapPts;
    state.lastScore = myScore;

    // Persist cash & best records to Astrocade Cloud State!
    cloudState.bankCash += state.runCash;
    if (myScore > cloudState.bestScore) cloudState.bestScore = myScore;
    if (state.peakRadius > cloudState.bestRadius) cloudState.bestRadius = Math.round(state.peakRadius);
    if (state.boss.defeated) cloudState.bossKills++;
    saveCloudState();

    // Build Near-Miss Hook + Revenge Target!
    const bossHpPct = Math.ceil((state.boss.hp / Math.max(1, state.boss.maxHp)) * 100);
    let nearMissText = '';
    if (state.boss.defeated) {
      nearMissText = `👑 MECH BOSS OBLITERATED! #${rankNum} IN THE CITY!`;
    } else if (bossHpPct <= 35) {
      nearMissText = `🔥 BOSS SURVIVED AT ${bossHpPct}% HP! EAT 1 MORE SKYSCRAPER!`;
    } else if (rankNum === 2) {
      nearMissText = `🔥 #2 — ONLY ${gapPts.toLocaleString()} PTS FROM #1 (${leader.name})!`;
    } else if (rankNum === 1) {
      nearMissText = `🏆 #1 IN CITY · BOSS SURVIVED AT ${bossHpPct}% HP!`;
    } else {
      nearMissText = `🔥 #${rankNum} — ONLY ${gapPts.toLocaleString()} PTS FROM #${rankNum - 1}!`;
    }

    // Lock revenge onto killer OR #1 rival who edged you out!
    const revengeRival = state.lastKiller || (rankNum > 1 && leader && !leader.isPlayer ? leader.name : null);
    state.revengeTarget = revengeRival;

    if (ui) {
      const lvInfo = LEVELS[Math.min(LEVELS.length - 1, Math.max(0, state.peakLevel - 1))];
      ui.resRankPill.textContent = state.boss.defeated
        ? `🏆 #${rankNum} · MECH SLAYER`
        : `🕳️ #${rankNum} · LV ${lvInfo.lv} ${lvInfo.name}`;
      ui.resTitle.textContent = state.boss.defeated ? 'JACKPOT VICTORY!' : 'CITY SWALLOW COMPLETE!';
      ui.resSub.textContent = `Peak LV ${state.peakLevel} · ${state.swallowedCount} Swallowed · ${state.rivalsDevoured} Rivals Devoured`;
      ui.nearMissStrip.textContent = nearMissText;

      if (revengeRival) {
        ui.revengeCard.classList.remove('hidden');
        ui.revengeText.textContent = `⚔️ 2× REVENGE TARGET LOCKED ON ${revengeRival.toUpperCase()}!`;
        ui.playAgainBtn.classList.add('revenge');
        ui.playAgainLbl.textContent = `⚔️ 2× REVENGE ON ${revengeRival.toUpperCase()}!`;
      } else {
        ui.revengeCard.classList.add('hidden');
        ui.playAgainBtn.classList.remove('revenge');
        ui.playAgainLbl.textContent = '⚡ PLAY AGAIN';
      }

      ui.resPeakSize.textContent = `${(state.peakRadius * 0.1).toFixed(1)}m`;
      ui.resSwallowed.textContent = state.swallowedCount.toLocaleString();
      ui.resCash.textContent = `+$${state.runCash.toLocaleString()}`;
      ui.resScore.textContent = myScore.toLocaleString();
      ui.resBestScore.textContent = `🏆 BEST: ${cloudState.bestScore.toLocaleString()}`;
      ui.resBankCash.textContent = `🪙 BANK: $${cloudState.bankCash.toLocaleString()}`;

      renderUpgradeCards();
      renderGlobalLeaderboard();
      ui.resultOverlay.classList.remove('hidden');
    }

    // Submit score & refresh Global Leaderboard asynchronously without delaying Result Card!
    try {
      if (myScore > 0) {
        await window.lib?.addPlayerScoreToLeaderboard?.(myScore);
      }
    } catch (_) {}
    await refreshGlobalLeaderboard();
    renderGlobalLeaderboard();
  }

  // ===== CLOUD SAVE, UPGRADES & GLOBAL LEADERBOARD =====
  async function loadCloudAndLeaderboard() {
    try {
      const res = await window.lib?.getUserGameState?.();
      const d = res?.state && typeof res.state === 'object' ? res.state : (res && typeof res === 'object' ? res : null);
      if (d) {
        if (typeof d.bankCash === 'number') cloudState.bankCash = Math.max(0, Math.floor(d.bankCash));
        if (typeof d.bestScore === 'number') cloudState.bestScore = Math.max(0, Math.floor(d.bestScore));
        if (typeof d.bestRadius === 'number') cloudState.bestRadius = Math.max(24, Math.floor(d.bestRadius));
        if (typeof d.bossKills === 'number') cloudState.bossKills = Math.max(0, Math.floor(d.bossKills));
        if (typeof d.startSizeLv === 'number') cloudState.startSizeLv = clamp(Math.floor(d.startSizeLv), 1, 5);
        if (typeof d.speedLv === 'number') cloudState.speedLv = clamp(Math.floor(d.speedLv), 1, 5);
        if (typeof d.magnetLv === 'number') cloudState.magnetLv = clamp(Math.floor(d.magnetLv), 1, 5);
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
        bankCash: cloudState.bankCash,
        bestScore: cloudState.bestScore,
        bestRadius: cloudState.bestRadius,
        bossKills: cloudState.bossKills,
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
  }

  function buyUpgrade(key) {
    const def = UPGRADE_DEFS.find(u => u.key === key);
    if (!def) return false;
    const curLv = cloudState[key] || 1;
    if (curLv >= def.maxLv) return false;
    const cost = def.costs[curLv - 1];
    if (cloudState.bankCash < cost) return false;
    cloudState.bankCash -= cost;
    cloudState[key] = curLv + 1;
    saveCloudState();
    SFX.questClear();
    hapticMedium();
    if (ui?.resBankCash) ui.resBankCash.textContent = `🪙 BANK: $${cloudState.bankCash.toLocaleString()}`;
    renderUpgradeCards();
    return true;
  }

  function renderUpgradeCards() {
    if (!ui?.upgradeGrid) return;
    ui.upgradeGrid.innerHTML = '';
    for (let i = 0; i < UPGRADE_DEFS.length; i++) {
      const u = UPGRADE_DEFS[i];
      const lv = cloudState[u.key] || 1;
      const isMax = lv >= u.maxLv;
      const cost = isMax ? 0 : u.costs[lv - 1];
      const canBuy = !isMax && cloudState.bankCash >= cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'upg-btn' + (isMax ? ' maxed' : (canBuy ? ' can-buy' : ''));
      btn.disabled = !canBuy;
      btn.innerHTML = `
        <span class="upg-ico">${u.icon}</span>
        <span class="upg-name">${u.name}</span>
        <span class="upg-lv">LV ${lv}/${u.maxLv}</span>
        <span class="upg-desc">${u.desc(lv)}</span>
        <span class="upg-cost">${isMax ? 'MAXED' : '$' + cost.toLocaleString()}</span>
      `;
      if (canBuy) {
        btn.addEventListener('click', () => buyUpgrade(u.key));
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
      div.textContent = `PERSONAL BEST: ${cloudState.bestScore.toLocaleString()} PTS · ${(cloudState.bestRadius * 0.1).toFixed(1)}m PEAK`;
      ui.globalLbList.appendChild(div);
      return;
    }
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const name = e.username || e.playerName || e.name || `Void #${i + 1}`;
      const score = Number(e.score || 0);
      const row = document.createElement('div');
      row.className = 'glb-row' + (e.isCurrentPlayer ? ' me' : '');
      row.innerHTML = `<span>#${i + 1} ${escapeHtml(String(name).slice(0, 16))}</span><span>${Math.round(score).toLocaleString()} PTS</span>`;
      ui.globalLbList.appendChild(row);
    }
  }

  // ===== HUD DOM UPDATES (THROTTLED 12Hz) =====
  function updateMuteButton() {
    if (ui?.muteBtn) ui.muteBtn.textContent = cloudState.soundOn ? '🔊' : '🔇';
  }

  function updateFrenzyButtonUI() {
    if (!ui?.frenzyBtn) return;
    const isActive = state.frenzyTimer > 0;
    const isReady = !isActive && state.frenzyCharge >= 100;
    ui.frenzyBtn.classList.remove('charging', 'ready', 'active');
    if (isActive) {
      ui.frenzyBtn.classList.add('active');
      ui.frenzyLbl.textContent = state.phase === 'BOSS' ? 'HYPER!' : 'ACTIVE!';
      ui.frenzySub.textContent = `${state.frenzyTimer.toFixed(1)}s`;
      const frac = state.frenzyTimer / FRENZY_DURATION;
      ui.frenzyRingFg.style.strokeDashoffset = (RING_CIRC * (1 - frac)).toFixed(1);
    } else if (isReady) {
      ui.frenzyBtn.classList.add('ready');
      ui.frenzyLbl.textContent = 'FRENZY!';
      ui.frenzySub.textContent = 'TAP!';
      ui.frenzyRingFg.style.strokeDashoffset = '0';
    } else {
      ui.frenzyBtn.classList.add('charging');
      ui.frenzyLbl.textContent = 'FRENZY';
      ui.frenzySub.textContent = `${Math.floor(state.frenzyCharge)}%`;
      const frac = state.frenzyCharge / 100;
      ui.frenzyRingFg.style.strokeDashoffset = (RING_CIRC * (1 - frac)).toFixed(1);
    }
  }

  function updateBossHudUI() {
    if (!ui?.bossHudBar) return;
    const pct = clamp((state.boss.hp / Math.max(1, state.boss.maxHp)) * 100, 0, 100);
    ui.bossHpFill.style.width = `${pct.toFixed(1)}%`;
    ui.bossHpPct.textContent = `${Math.ceil(pct)}% HP`;
    ui.bossAmmoSub.textContent = state.ammoQueue.length > 0
      ? `📦 ${state.ammoQueue.length} CITY OBJECTS LOADED · HOLD/TAP TO FIRE!`
      : '⚡ PLASMA DEBRIS OVERLOAD · KEEP TAPPING!';
  }

  function updateHudUI() {
    if (!ui || !state.player) return;
    const p = state.player;
    const lvInfo = LEVELS[p.levelIdx];
    const nextLv = LEVELS[p.levelIdx + 1];

    ui.lvBadge.textContent = `LV ${lvInfo.lv} · ${lvInfo.name}`;
    ui.ammoChip.textContent = `📦 ${state.ammoQueue.length}`;
    ui.sizeVal.textContent = `${(p.r * 0.1).toFixed(1)}m`;

    if (nextLv) {
      const span = nextLv.minR - lvInfo.minR;
      const pct = clamp(((p.r - lvInfo.minR) / span) * 100, 0, 100);
      ui.lvBarFill.style.width = `${pct.toFixed(0)}%`;
      ui.sizeLbl.textContent = `NEXT LV ${nextLv.lv}`;
    } else {
      ui.lvBarFill.style.width = '100%';
      ui.sizeLbl.textContent = 'MAX TITAN!';
    }

    // Frenzy Suction gauge
    const isFrenzy = state.frenzyTimer > 0;
    const isReady = !isFrenzy && state.frenzyCharge >= 100;
    ui.frenzyGaugeWrap.classList.toggle('active', isFrenzy);
    ui.frenzyGaugeWrap.classList.toggle('ready', isReady);
    if (isFrenzy) {
      ui.frenzyGaugeFill.style.width = `${clamp((state.frenzyTimer / FRENZY_DURATION) * 100, 0, 100).toFixed(0)}%`;
      ui.frenzyGaugeLbl.textContent = `🌀 FRENZY ${state.frenzyTimer.toFixed(1)}s · 2×`;
    } else if (isReady) {
      ui.frenzyGaugeFill.style.width = '100%';
      ui.frenzyGaugeLbl.textContent = '🔥 FRENZY READY! TAP 🌀';
    } else {
      ui.frenzyGaugeFill.style.width = `${Math.floor(state.frenzyCharge)}%`;
      ui.frenzyGaugeLbl.textContent = `🔥 FRENZY ${Math.floor(state.frenzyCharge)}%`;
    }

    // Rolling Cash Pill
    ui.cashVal.textContent = `$${Math.round(state.displayCash).toLocaleString()}`;
    ui.cashPill.classList.toggle('frenzy', isFrenzy);
    ui.frenzyTag.classList.toggle('hidden', !isFrenzy);

    // Phase Timer Pill
    const secs = Math.ceil(state.phaseTimer);
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    ui.timerVal.textContent = `${mins}:${rem < 10 ? '0' : ''}${rem}`;
    const isBoss = state.phase === 'BOSS' || state.phase === 'BOSS_INTRO' || state.phase === 'BOSS_WIN';
    ui.timerIco.textContent = isBoss ? '🤖' : '⏱';
    ui.phaseTimerPill.classList.toggle('boss', isBoss);
    ui.phaseTimerPill.classList.toggle('urgent', !isBoss && secs <= 10);

    // Swallow Combo Badge
    if (state.combo >= 2 && state.comboTimer > 0 && state.phase === 'PLAYING') {
      ui.comboBadge.classList.remove('hidden');
      const isMega = state.combo >= 8;
      ui.comboBadge.classList.toggle('mega', isMega);
      ui.comboText.textContent = isMega ? `🔥 x${state.combo} MEGA FEAST!` : `⚡ x${state.combo} SWALLOW!`;
      ui.comboBarFill.style.width = `${clamp((state.comboTimer / COMBO_WINDOW) * 100, 0, 100).toFixed(0)}%`;
    } else {
      ui.comboBadge.classList.add('hidden');
    }

    // Respawn countdown text
    if (!p.alive && state.phase === 'PLAYING' && ui.respawnSub) {
      ui.respawnSub.textContent = `RESPAWNING IN ${Math.max(0, p.respawnTimer).toFixed(1)}s · ⚔️ 2× REVENGE LOCKED!`;
    }

    // Gesture hint fade once steering
    if (state.phase === 'PLAYING' && state.hasSteered) {
      ui.steerHint.classList.add('hide');
    }

    // Top-5 Live Mini Leaderboard
    const sorted = getSortedLeaderboard().slice(0, 5);
    let html = '';
    for (let i = 0; i < sorted.length; i++) {
      const h = sorted[i];
      const cls = h.isPlayer ? 'lb-row is-player' : 'lb-row';
      html += `<div class="${cls}"><span class="lb-row-left"><span class="lb-dot" style="background:${h.color};color:${h.color}"></span><span class="lb-name">#${i + 1} ${escapeHtml(h.name)}</span></span><span>${Math.round(h.score)}</span></div>`;
    }
    ui.liveLbRows.innerHTML = html;

    if (state.phase === 'PLAYING') {
      updateQuestUI();
    } else if (isBoss) {
      updateBossHudUI();
    }
  }

  // ===== 2.5D EXTRUDED CITY & ENTITY RENDERING =====
  function drawSpriteFit(img, maxDim) {
    const aspect = (img.naturalWidth || 1) / (img.naturalHeight || 1);
    const dw = aspect >= 1 ? maxDim : maxDim * aspect;
    const dh = aspect >= 1 ? maxDim / aspect : maxDim;
    ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh);
  }

  function drawCityGround() {
    // Vibrant asphalt road base
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, WORLD, WORLD);

    // Subtle city boundary neon border
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, WORLD - 20, WORLD - 20);

    // Dashed road lane markings along avenues
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
    ctx.lineWidth = 4;
    ctx.setLineDash([24, 22]);
    for (let i = 0; i < 4; i++) {
      const rc = OUTER_ROAD + (i + 1) * BLOCK_SIZE + i * ROAD_W + ROAD_W * 0.5;
      ctx.beginPath();
      ctx.moveTo(24, rc);
      ctx.lineTo(WORLD - 24, rc);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(rc, 24);
      ctx.lineTo(rc, WORLD - 24);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Zebra crosswalks at intersections
    ctx.fillStyle = 'rgba(241, 245, 249, 0.58)';
    for (let iy = 0; iy < 4; iy++) {
      const ry = OUTER_ROAD + (iy + 1) * BLOCK_SIZE + iy * ROAD_W + ROAD_W * 0.5;
      for (let ix = 0; ix < 4; ix++) {
        const rx = OUTER_ROAD + (ix + 1) * BLOCK_SIZE + ix * ROAD_W + ROAD_W * 0.5;
        for (let s = -24; s <= 24; s += 12) {
          ctx.fillRect(rx - 52, ry + s - 3, 14, 6);
          ctx.fillRect(rx + 38, ry + s - 3, 14, 6);
          ctx.fillRect(rx + s - 3, ry - 52, 6, 14);
          ctx.fillRect(rx + s - 3, ry + 38, 6, 14);
        }
      }
    }
    ctx.restore();

    // City Blocks (raised sidewalks, parks, neon downtown plazas)
    for (let i = 0; i < state.blocks.length; i++) {
      const b = state.blocks[i];
      // Curb bevel shadow
      ctx.fillStyle = '#1e293b';
      roundRectPath(ctx, b.x + 4, b.y + 6, b.w, b.h, 16);
      ctx.fill();

      // Sidewalk outer slab
      ctx.fillStyle = b.theme === 'downtown' ? '#cbd5e1' : '#e2e8f0';
      roundRectPath(ctx, b.x, b.y, b.w, b.h, 16);
      ctx.fill();

      // Inner district surface
      if (b.theme === 'park') {
        ctx.fillStyle = '#4ade80';
        roundRectPath(ctx, b.x + 22, b.y + 22, b.w - 44, b.h - 44, 14);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(b.x + b.w * 0.5, b.y + b.h * 0.5, 118, 0, Math.PI * 2);
        ctx.fill();
        if (b.isCenter) {
          // Central Plaza decorative dark slate stone circle for crisp black-hole contrast
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.arc(b.x + b.w * 0.5, b.y + b.h * 0.5, 68, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      } else if (b.theme === 'downtown') {
        ctx.fillStyle = '#94a3b8';
        roundRectPath(ctx, b.x + 20, b.y + 20, b.w - 40, b.h - 40, 12);
        ctx.fill();
        if (b.isCorner) {
          // Golden vault plaza pad accent
          ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
          ctx.beginPath();
          ctx.arc(b.x + b.w * 0.5 + 78, b.y + b.h * 0.5 - 76, 48, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = '#cbd5e1';
        roundRectPath(ctx, b.x + 20, b.y + 20, b.w - 40, b.h - 40, 12);
        ctx.fill();
        // Suburban lawn strips
        ctx.fillStyle = '#86efac';
        ctx.fillRect(b.x + 30, b.y + 30, b.w - 60, b.h - 60);
      }
    }
  }

  function drawBlackHole(hole, now) {
    if (!hole || !hole.alive) return;
    const r = hole.displayR * (1 + hole.swallowPulse * 0.08);
    const isFrenzy = hole.isPlayer && state.frenzyTimer > 0;
    const isRevenge = !hole.isPlayer && state.revengeTarget && hole.name === state.revengeTarget;
    const isDanger = !hole.isPlayer && state.player && state.player.alive && hole.r > state.player.r * 1.10;
    const isEatable = !hole.isPlayer && state.player && state.player.alive && state.player.r > hole.r * 1.10;
    const vortexImg = getLoadedSprite('vortex_core');

    ctx.save();
    ctx.translate(hole.x, hole.y);

    // Frenzy wide magnetic gravitational pull aura!
    if (isFrenzy) {
      const pullR = r * 2.35;
      const g = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, pullR);
      g.addColorStop(0, 'rgba(250, 204, 21, 0.42)');
      g.addColorStop(0.5, 'rgba(192, 38, 211, 0.24)');
      g.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, pullR, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(now * 3.8);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.75, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Danger / Eatable / Revenge tactical ring around rivals
    if (isRevenge || isDanger || isEatable) {
      const ringPulse = 1 + 0.07 * Math.sin(now * 8);
      ctx.strokeStyle = isRevenge ? '#fde047' : (isDanger ? '#ef4444' : '#4ade80');
      ctx.lineWidth = isRevenge ? 5 : 4;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, (r + 12) * ringPulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Outer event horizon glow
    const og = ctx.createRadialGradient(0, 0, r * 0.65, 0, 0, r * 1.48);
    og.addColorStop(0, isFrenzy ? 'rgba(250, 204, 21, 0.85)' : (hole.isPlayer ? 'rgba(168, 85, 247, 0.75)' : hole.color));
    og.addColorStop(0.6, hole.isPlayer ? 'rgba(56, 189, 248, 0.32)' : 'rgba(15, 23, 42, 0.2)');
    og.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.48, 0, Math.PI * 2);
    ctx.fill();

    // Abyss black center
    ctx.fillStyle = '#050814';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Rotating CDN vortex_core sprite for player (and glowing swirling rim for all)
    if (vortexImg && hole.isPlayer) {
      ctx.save();
      ctx.rotate(now * (isFrenzy ? 4.4 : 2.1));
      drawSpriteFit(vortexImg, r * 2.85);
      ctx.restore();
      // Deep event-horizon black pupil in center
      ctx.fillStyle = '#040610';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Crisp swirling vortex bands fallback / rival styling
      ctx.save();
      ctx.rotate(now * (hole.isPlayer ? 2.6 : -2.0));
      ctx.strokeStyle = hole.rim;
      ctx.lineWidth = Math.max(3, r * 0.12);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 1.45);
      ctx.stroke();
      ctx.strokeStyle = hole.color;
      ctx.lineWidth = Math.max(2.5, r * 0.08);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, Math.PI * 0.6, Math.PI * 1.9);
      ctx.stroke();
      ctx.restore();
    }

    // Crisp rim outline
    ctx.strokeStyle = isFrenzy ? '#fde047' : (hole.isPlayer ? '#67e8f9' : hole.color);
    ctx.lineWidth = Math.max(3.5, r * 0.09);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Invulnerability respawn shield bubble
    if (hole.invulnTimer > 0) {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.88)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Nameplate & status tag
    const fontSize = clamp(Math.round(13 / Math.max(0.5, state.camZoom)), 12, 26);
    ctx.font = `900 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(8, 12, 28, 0.88)';
    const label = hole.isPlayer ? `YOU · LV ${hole.levelIdx + 1}` : hole.name;
    ctx.strokeText(label, 0, r + fontSize + 6);
    ctx.fillStyle = hole.isPlayer ? '#fef08a' : '#ffffff';
    ctx.fillText(label, 0, r + fontSize + 6);

    if (!hole.isPlayer && (isRevenge || isEatable || isDanger)) {
      const tag = isRevenge ? '⚔️ 2× REVENGE' : (isEatable ? '🎯 EATABLE' : '⚠️ DANGER');
      const tagColor = isRevenge ? '#fde047' : (isEatable ? '#4ade80' : '#fca5a5');
      ctx.strokeText(tag, 0, -r - 10);
      ctx.fillStyle = tagColor;
      ctx.fillText(tag, 0, -r - 10);
    }

    ctx.restore();
  }

  function draw25DProp(pr, now) {
    const scale = pr.suckingBy ? Math.max(0.08, 1 - pr.suckProgress * 0.92) : 1;
    const wobble = pr.bumpTimer > 0 ? Math.sin(now * 52) * 3.5 : (pr.wobble ? Math.sin(pr.wobble) * 2.5 : 0);
    const w = pr.w;
    const h = pr.h;
    const ex = pr.extrude;

    ctx.save();
    ctx.translate(pr.x + wobble, pr.y);
    if (pr.suckingBy) {
      ctx.rotate(pr.tilt);
      ctx.scale(scale, scale * (1 - pr.suckProgress * 0.25));
      ctx.globalAlpha = Math.max(0.18, 1 - pr.suckProgress * 0.72);
    } else if (pr.rot) {
      ctx.rotate(pr.rot);
    }

    // Ground drop shadow (offset down-right for crisp daylight 2.5D pop!)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(5, 6, w * 0.54, h * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Draw iconic 2.5D extruded silhouette by prop kind
    switch (pr.kind) {
      case 'cone': {
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(-9, -6, 18, 12);
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(-7, 2);
        ctx.lineTo(0, -16);
        ctx.lineTo(7, 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-4, -8, 8, 3.5);
        break;
      }
      case 'hydrant': {
        ctx.fillStyle = '#b91c1c';
        roundRectPath(ctx, -7, -14, 14, 18, 5);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-10, -10, 20, 5);
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(0, -14, 6, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'trashcan': {
        ctx.fillStyle = '#475569';
        roundRectPath(ctx, -9, -14, 18, 18, 4);
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.ellipse(0, -14, 10, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-4, -17, 8, 3);
        break;
      }
      case 'bush': {
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(-6, -4, 10, 0, Math.PI * 2);
        ctx.arc(6, -3, 10, 0, Math.PI * 2);
        ctx.arc(0, -10, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(-3, -11, 7, 0, Math.PI * 2);
        ctx.arc(5, -7, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.arc(-4, -10, 2.3, 0, Math.PI * 2);
        ctx.arc(5, -6, 2.3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'bench': {
        ctx.fillStyle = '#334155';
        ctx.fillRect(-15, -4, 4, 10);
        ctx.fillRect(11, -4, 4, 10);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(-17, -10, 34, 10);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-17, -14, 34, 5);
        break;
      }
      case 'mailbox': {
        ctx.fillStyle = '#1d4ed8';
        roundRectPath(ctx, -10, -22, 20, 24, 6);
        ctx.fill();
        ctx.fillStyle = '#3b82f6';
        roundRectPath(ctx, -10, -26, 20, 12, 6);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-6, -18, 12, 3);
        break;
      }
      case 'streetlight': {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(-3, -38, 6, 40);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-3, -40, 16, 5);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(11, -35, 6.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'scooter': {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-14, -4, 8, 8);
        ctx.fillRect(8, -4, 8, 8);
        ctx.fillStyle = pr.color;
        roundRectPath(ctx, -15, -13, 30, 13, 6);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(6, -18, 4, 12);
        break;
      }
      case 'tree': {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-5, -16, 10, 20);
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(0, -24, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(-5, -31, 15, 0, Math.PI * 2);
        ctx.arc(8, -28, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#86efac';
        ctx.beginPath();
        ctx.arc(-4, -35, 8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'stall': {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-22, -16, 44, 22);
        ctx.fillStyle = pr.color;
        roundRectPath(ctx, -25, -28, 50, 18, 5);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        for (let sx = -20; sx <= 14; sx += 12) {
          ctx.fillRect(sx, -28, 6, 18);
        }
        break;
      }
      case 'minivault':
      case 'vaultchest': {
        const big = pr.kind === 'vaultchest';
        const bw = big ? 76 : 38;
        const bh = big ? 48 : 26;
        const pulse = 1 + 0.08 * Math.sin(now * 7 + pr.phase);
        ctx.scale(pulse, pulse);
        // Golden aura ring
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)';
        ctx.lineWidth = big ? 4 : 3;
        ctx.beginPath();
        ctx.arc(0, -8, bw * 0.65, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#92400e';
        roundRectPath(ctx, -bw * 0.5, -bh * 0.5, bw, bh, 8);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        roundRectPath(ctx, -bw * 0.5, -bh * 0.85, bw, bh * 0.65, 8);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-bw * 0.34, -bh * 0.85, bw * 0.14, bh * 1.15);
        ctx.fillRect(bw * 0.2, -bh * 0.85, bw * 0.14, bh * 1.15);
        ctx.fillStyle = '#ffffff';
        roundRectPath(ctx, -7, -bh * 0.35, 14, 14, 4);
        ctx.fill();
        break;
      }
      case 'taxi':
      case 'van':
      case 'firetruck':
      case 'bus': {
        const bodyCol = pr.kind === 'taxi' ? '#facc15' : (pr.kind === 'firetruck' ? '#ef4444' : (pr.kind === 'bus' ? '#38bdf8' : pr.color));
        const darkCol = pr.kind === 'taxi' ? '#ca8a04' : (pr.kind === 'firetruck' ? '#991b1b' : (pr.kind === 'bus' ? '#0284c7' : '#64748b'));
        // Extruded chassis side
        ctx.fillStyle = darkCol;
        roundRectPath(ctx, -w * 0.5, -h * 0.5 + 4, w, h, 8);
        ctx.fill();
        // Top roof
        ctx.fillStyle = bodyCol;
        roundRectPath(ctx, -w * 0.5, -h * 0.5 - 8, w, h, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Windshield
        ctx.fillStyle = '#1e293b';
        roundRectPath(ctx, w * 0.12, -h * 0.36 - 8, w * 0.22, h * 0.72, 4);
        ctx.fill();
        if (pr.kind === 'firetruck') {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(-w * 0.42, -5 - 8, w * 0.48, 10);
          ctx.fillStyle = Math.sin(now * 16) > 0 ? '#38bdf8' : '#fef08a';
          ctx.fillRect(w * 0.04, -12 - 8, 6, 8);
        } else if (pr.kind === 'taxi') {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-6, -6 - 8, 12, 12);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(-4, -4 - 8, 8, 8);
        } else if (pr.kind === 'bus') {
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(-w * 0.34, -8 - 8, 18, 16);
          ctx.fillRect(-w * 0.05, -8 - 8, 18, 16);
        }
        break;
      }
      case 'fountain': {
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, -4, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(0, -10, 10 + Math.sin(now * 7) * 2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'billboard': {
        ctx.fillStyle = '#475569';
        ctx.fillRect(-28, -32, 8, 36);
        ctx.fillRect(20, -32, 8, 36);
        ctx.fillStyle = '#0f172a';
        roundRectPath(ctx, -44, -62, 88, 36, 7);
        ctx.fill();
        ctx.fillStyle = pr.color;
        roundRectPath(ctx, -40, -58, 80, 28, 5);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-30, -48, 38, 8);
        break;
      }
      case 'house': {
        // Side walls
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-42, -32, 84, 52);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-42, -52, 84, 34);
        // Pitched colorful roof
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.moveTo(-48, -42);
        ctx.lineTo(0, -76);
        ctx.lineTo(48, -42);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Glowing windows
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-26, -16, 16, 14);
        ctx.fillRect(10, -16, 16, 14);
        break;
      }
      case 'burger': {
        ctx.fillStyle = '#e2e8f0';
        roundRectPath(ctx, -46, -42, 92, 62, 8);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-48, -48, 96, 16);
        ctx.fillStyle = '#f8fafc';
        for (let sx = -40; sx <= 36; sx += 16) ctx.fillRect(sx, -48, 8, 16);
        // Giant 3D Burger Roof Mascot!
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, -58, 22, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(-23, -58, 46, 5);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-22, -53, 44, 6);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-22, -47, 44, 6);
        break;
      }
      case 'tank': {
        ctx.fillStyle = '#1e293b';
        roundRectPath(ctx, -44, -26, 88, 14, 5);
        ctx.fill();
        roundRectPath(ctx, -44, 12, 88, 14, 5);
        ctx.fill();
        ctx.fillStyle = '#4d7c0f';
        roundRectPath(ctx, -38, -22, 76, 44, 8);
        ctx.fill();
        ctx.fillStyle = '#65a30d';
        roundRectPath(ctx, -20, -26, 40, 34, 9);
        ctx.fill();
        ctx.fillStyle = '#365314';
        ctx.fillRect(14, -14, 38, 10);
        break;
      }
      case 'skyscraper': {
        // Tall 2.5D extruded neon glass tower
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-54, -ex, 108, ex + 44);
        ctx.fillStyle = pr.color;
        ctx.globalAlpha = 0.86;
        ctx.fillRect(-54, -ex, 108, ex + 44);
        ctx.globalAlpha = 1;
        // Glowing neon window grid
        ctx.fillStyle = 'rgba(254, 249, 195, 0.82)';
        for (let wy = -ex + 18; wy < 28; wy += 18) {
          for (let wx = -42; wx <= 28; wx += 22) {
            ctx.fillRect(wx, wy, 14, 9);
          }
        }
        // Rooftop slab + Helipad H
        ctx.fillStyle = '#f8fafc';
        roundRectPath(ctx, -56, -ex - 30, 112, 46, 8);
        ctx.fill();
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(0, -ex - 7, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.font = '900 18px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('H', 0, -ex - 6);
        break;
      }
      case 'clocktower': {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-38, -ex, 76, ex + 36);
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(-38, -ex, 38, ex + 36);
        // Pointed cyan spire
        ctx.fillStyle = '#06b6d4';
        ctx.beginPath();
        ctx.moveTo(-42, -ex);
        ctx.lineTo(0, -ex - 54);
        ctx.lineTo(42, -ex);
        ctx.closePath();
        ctx.fill();
        // Golden clock face
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, -ex + 32, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -ex + 32);
        ctx.lineTo(0, -ex + 18);
        ctx.moveTo(0, -ex + 32);
        ctx.lineTo(12, -ex + 32);
        ctx.stroke();
        break;
      }
      case 'stadium': {
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.ellipse(0, -14, 78, 56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(0, -18, 54, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -52);
        ctx.lineTo(0, 16);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -18, 12, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      default: {
        ctx.fillStyle = pr.color;
        ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
      }
    }

    ctx.restore();
  }

  function drawRivalEdgeArrows(now) {
    if (state.phase !== 'PLAYING' || !state.player || !state.player.alive) return;
    const p = state.player;
    const padX = 68;
    const padTop = 226;
    const padBot = 208;

    for (let i = 0; i < state.rivals.length; i++) {
      const r = state.rivals[i];
      if (!r.alive) continue;
      const isDanger = r.r > p.r * 1.10;
      const isEatable = p.r > r.r * 1.10;
      const isRevenge = Boolean(state.revengeTarget && r.name === state.revengeTarget);
      if (!isDanger && !isEatable && !isRevenge) continue;

      const worldDist = Math.hypot(r.x - p.x, r.y - p.y);
      if (isDanger && worldDist > 780) continue;

      const pt = worldToScreen(r.x, r.y);
      const onScreen = pt.x > 46 && pt.x < CANVAS_W - 46 && pt.y > 195 && pt.y < CANVAS_H - 175;
      if (onScreen) continue;

      const ang = Math.atan2(pt.y - CANVAS_H * 0.5, pt.x - CANVAS_W * 0.5);
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      const rx = (CANVAS_W * 0.5 - padX) / (Math.abs(dx) || 0.0001);
      const ry = (dy < 0 ? (CANVAS_H * 0.5 - padTop) : (CANVAS_H * 0.5 - padBot)) / (Math.abs(dy) || 0.0001);
      const t = Math.min(rx, ry);
      const px = CANVAS_W * 0.5 + dx * t;
      const py = CANVAS_H * 0.5 + dy * t;
      const pulse = 1 + 0.08 * Math.sin(now * 9 + i);

      ctx.save();
      ctx.translate(px, py);
      ctx.scale(pulse, pulse);

      const accent = isRevenge ? '#fde047' : (isDanger ? '#ef4444' : '#4ade80');
      const bg = isDanger ? 'rgba(153, 27, 27, 0.94)' : 'rgba(12, 18, 36, 0.92)';
      const label = isRevenge ? '⚔️ 2× REVENGE' : (isDanger ? '⚠️ DANGER' : '🎯 EATABLE +$200');
      const pillW = isDanger ? 104 : 134;

      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = accent;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pillW * 0.5 + 14, 0);
      ctx.lineTo(pillW * 0.5 - 2, -10);
      ctx.lineTo(pillW * 0.5 - 2, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = bg;
      roundRectPath(ctx, -pillW * 0.5, -15, pillW, 30, 15);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.font = '900 11.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isDanger ? '#ffffff' : '#fef08a';
      ctx.fillText(label, 0, 1);
      ctx.restore();
    }
  }

  function drawBossArena(now) {
    // Dramatic Neon-Dusk Showdown Arena Background
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, '#1e1038');
    bg.addColorStop(0.55, '#131633');
    bg.addColorStop(1, '#090d1f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Perspective glowing neon floor grid
    ctx.save();
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.24)';
    ctx.lineWidth = 2;
    for (let y = 420; y <= CANVAS_H; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_W, y);
      ctx.stroke();
    }
    for (let x = -180; x <= CANVAS_W + 180; x += 90) {
      ctx.beginPath();
      ctx.moveTo(CANVAS_W * 0.5 + (x - CANVAS_W * 0.5) * 0.4, 420);
      ctx.lineTo(x, CANVAS_H);
      ctx.stroke();
    }
    ctx.restore();

    // Spotlight radial behind Giant Mech Boss
    const b = state.boss;
    const spot = ctx.createRadialGradient(b.x, b.y, 20, b.x, b.y, 280);
    spot.addColorStop(0, 'rgba(239, 68, 68, 0.45)');
    spot.addColorStop(0.55, 'rgba(168, 85, 247, 0.22)');
    spot.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 280, 0, Math.PI * 2);
    ctx.fill();

    // Draw GIANT MECH BOSS (boss_mech CDN sprite + procedural fallback!)
    if (!b.defeated) {
      const mechImg = getLoadedSprite('boss_mech');
      const stomp = Math.sin(now * 4.5) * 8;
      ctx.save();
      ctx.translate(b.x + b.recoilX, b.y + b.recoilY + stomp);

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 148, 128, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      if (mechImg) {
        drawSpriteFit(mechImg, 310);
      } else {
        // Procedural crimson-gold giant mech fallback
        ctx.fillStyle = '#991b1b';
        roundRectPath(ctx, -84, -96, 168, 178, 22);
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        roundRectPath(ctx, -96, -78, 192, 92, 18);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-70, -56, 140, 16);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, -18, 26, 0, Math.PI * 2);
        ctx.fill();
        // Glowing visor eyes
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-38, -110, 76, 22);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-26, -104, 18, 10);
        ctx.fillRect(8, -104, 18, 10);
      }

      if (b.hitFlash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(b.hitFlash * 0.55).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(0, 0, 142, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Draw Boss dodgeable energy waves
    for (let i = 0; i < state.bossWaves.length; i++) {
      const w = state.bossWaves[i];
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, w.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
      ctx.fill();
      ctx.font = '900 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('⚡ DODGE!', 0, 5);
      ctx.restore();
    }

    // Draw Player Black Hole Launcher at bottom
    if (state.player) {
      const p = state.player;
      const r = 64 + p.swallowPulse * 9;
      const isFrenzy = state.frenzyTimer > 0;
      const vortexImg = getLoadedSprite('vortex_core');
      ctx.save();
      ctx.translate(p.x, p.y);
      const aura = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.9);
      aura.addColorStop(0, isFrenzy ? 'rgba(250, 204, 21, 0.72)' : 'rgba(168, 85, 247, 0.65)');
      aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#050814';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      if (vortexImg) {
        ctx.save();
        ctx.rotate(now * (isFrenzy ? 6.0 : 3.2));
        drawSpriteFit(vortexImg, r * 2.55);
        ctx.restore();
      }
      ctx.strokeStyle = isFrenzy ? '#fde047' : '#38bdf8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw Rapid-Fired Spinning City Props (Cars, Tanks, Skyscrapers!)
    for (let i = 0; i < state.bossProjectiles.length; i++) {
      const proj = state.bossProjectiles[i];
      ctx.save();
      ctx.translate(proj.x, proj.y);
      if (proj.flaming) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
        ctx.beginPath();
        ctx.arc(0, 0, 28 + proj.ammo.tier * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.rotate(proj.rot);
      const pw = clamp(proj.ammo.w * 0.62, 20, 68);
      const ph = clamp(proj.ammo.h * 0.62, 16, 54);
      ctx.fillStyle = proj.ammo.color || '#fde047';
      roundRectPath(ctx, -pw * 0.5, -ph * 0.5, pw, ph, 6);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    // Boss arena shockwave rings & particles
    for (let i = 0; i < state.rings.length; i++) {
      const rg = state.rings[i];
      const a = Math.max(0, 1 - rg.age / rg.dur);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = rg.lineW * a;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawFlyingCoinsAndHudFX(now) {
    // Screen-space float texts
    for (let i = 0; i < state.floatTexts.length; i++) {
      const ft = state.floatTexts[i];
      if (!ft.screenSpace) continue;
      const a = Math.max(0, 1 - ft.age / ft.dur);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 ${ft.size}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(8, 12, 28, 0.88)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // Curved quadratic-Bezier flying gold coins
    for (let i = 0; i < state.flyingCoins.length; i++) {
      const fc = state.flyingCoins[i];
      if (fc.age < 0) continue;
      const u = Math.min(1, fc.age / fc.dur);
      const t = u * u * (3 - 2 * u);
      const omt = 1 - t;
      const x = omt * omt * fc.sx + 2 * omt * t * fc.cx + t * t * fc.tx;
      const y = omt * omt * fc.sy + 2 * omt * t * fc.cy + t * t * fc.ty;
      const spinW = Math.max(0.28, Math.abs(Math.cos(fc.spin + now * 8)));
      const s = 0.85 + 0.35 * Math.sin(u * Math.PI);

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(spinW * s, s);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.36)';
      ctx.beginPath();
      ctx.arc(0, 0, fc.size + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(0, 0, fc.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, fc.size * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Cash Pill arrive sparks
    for (let i = 0; i < state.hudSparks.length; i++) {
      const sp = state.hudSparks[i];
      const a = Math.max(0, sp.life / sp.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating virtual joystick indicator during active drag in Phase 1
    if (state.phase === 'PLAYING' && state.pointerActive) {
      ctx.save();
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.38)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(state.joyOriginX, state.joyOriginY, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(103, 232, 249, 0.55)';
      ctx.beginPath();
      ctx.arc(state.joyCurrX, state.joyCurrY, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function render() {
    if (!ctx) return;
    const now = state.time;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Camera shake offset
    const sx = state.shake > 0 ? randRange(-state.shake, state.shake) : 0;
    const sy = state.shake > 0 ? randRange(-state.shake, state.shake) : 0;

    if (state.phase === 'BOSS_INTRO' || state.phase === 'BOSS' || state.phase === 'BOSS_WIN') {
      ctx.save();
      ctx.translate(sx, sy);
      drawBossArena(now);
      ctx.restore();
      drawFlyingCoinsAndHudFX(now);
      ctx.restore();
      return;
    }

    // Phase 1 City World View
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.save();
    ctx.translate(CANVAS_W * 0.5 + sx, CANVAS_H * 0.5 + sy);
    ctx.scale(state.camZoom, state.camZoom);
    ctx.translate(-state.camX, -state.camY);

    drawCityGround();

    // Draw all black holes on ground plane
    for (let i = 0; i < state.rivals.length; i++) drawBlackHole(state.rivals[i], now);
    drawBlackHole(state.player, now);

    // Cull and depth-sort visible city props by Y
    const viewHalfW = (CANVAS_W * 0.5) / state.camZoom + 190;
    const viewHalfH = (CANVAS_H * 0.5) / state.camZoom + 220;
    const visible = [];
    for (let i = 0; i < state.props.length; i++) {
      const pr = state.props[i];
      if (pr.eaten) continue;
      if (Math.abs(pr.x - state.camX) > viewHalfW || Math.abs(pr.y - state.camY) > viewHalfH) continue;
      visible.push(pr);
    }
    visible.sort((a, b) => a.y - b.y);
    for (let i = 0; i < visible.length; i++) {
      draw25DProp(visible[i], now);
    }

    // World shockwave rings
    for (let i = 0; i < state.rings.length; i++) {
      const rg = state.rings[i];
      const a = Math.max(0, 1 - rg.age / rg.dur);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = rg.lineW * a;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // World particles
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // World floating score texts
    for (let i = 0; i < state.floatTexts.length; i++) {
      const ft = state.floatTexts[i];
      if (ft.screenSpace) continue;
      const a = Math.max(0, 1 - ft.age / ft.dur);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 ${ft.size}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(8, 12, 28, 0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();

    // Screen-space edge arrows & flying coins
    drawRivalEdgeArrows(now);
    drawFlyingCoinsAndHudFX(now);

    ctx.restore();
  }

  function drawMinimap() {
    if (!mmCtx || state.phase !== 'PLAYING') return;
    const S = 116;
    const scale = S / WORLD;
    mmCtx.fillStyle = '#0f172a';
    mmCtx.fillRect(0, 0, S, S);

    // City blocks
    for (let i = 0; i < state.blocks.length; i++) {
      const b = state.blocks[i];
      mmCtx.fillStyle = b.theme === 'park' ? '#166534' : '#334155';
      mmCtx.fillRect(b.x * scale, b.y * scale, b.w * scale, b.h * scale);
    }

    // Golden vaults on minimap
    mmCtx.fillStyle = '#fde047';
    for (let i = 0; i < state.props.length; i++) {
      const pr = state.props[i];
      if (!pr.isVault || pr.eaten) continue;
      mmCtx.beginPath();
      mmCtx.arc(pr.x * scale, pr.y * scale, 2.8, 0, Math.PI * 2);
      mmCtx.fill();
    }

    // Rivals (red if bigger/danger, green if eatable, cyan otherwise)
    const p = state.player;
    for (let i = 0; i < state.rivals.length; i++) {
      const r = state.rivals[i];
      if (!r.alive) continue;
      const isDanger = p && r.r > p.r * 1.10;
      const isEatable = p && p.r > r.r * 1.10;
      mmCtx.fillStyle = isDanger ? '#ef4444' : (isEatable ? '#4ade80' : r.color);
      mmCtx.beginPath();
      mmCtx.arc(r.x * scale, r.y * scale, clamp(r.r * scale + 2.2, 3, 6.5), 0, Math.PI * 2);
      mmCtx.fill();
    }

    // Player pulsing marker
    if (p && p.alive) {
      mmCtx.fillStyle = '#ffffff';
      mmCtx.beginPath();
      mmCtx.arc(p.x * scale, p.y * scale, clamp(p.r * scale + 2.8, 4, 7.5), 0, Math.PI * 2);
      mmCtx.fill();
      mmCtx.strokeStyle = '#38bdf8';
      mmCtx.lineWidth = 1.8;
      mmCtx.stroke();
    }
  }

  // ===== 720x1080 SHARE CARD GENERATOR =====
  function generateShareCardDataUrl() {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1080;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 1080);
    bg.addColorStop(0, '#1e1038');
    bg.addColorStop(0.5, '#0f172a');
    bg.addColorStop(1, '#090d1f');
    g.fillStyle = bg;
    g.fillRect(0, 0, 720, 1080);

    // Decorative event horizon glow
    const rad = g.createRadialGradient(360, 420, 30, 360, 420, 290);
    rad.addColorStop(0, 'rgba(168, 85, 247, 0.55)');
    rad.addColorStop(0.6, 'rgba(6, 182, 212, 0.22)');
    rad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    g.fillStyle = rad;
    g.fillRect(0, 0, 720, 1080);

    g.textAlign = 'center';
    g.fillStyle = '#fde047';
    g.font = '900 54px Inter, system-ui, sans-serif';
    g.fillText('BLACK HOLE.io', 360, 130);
    g.fillStyle = '#67e8f9';
    g.font = '900 28px Inter, system-ui, sans-serif';
    g.fillText('CITY SWALLOW', 360, 174);

    // Black hole emblem
    g.fillStyle = '#050814';
    g.beginPath();
    g.arc(360, 420, 128, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#a855f7';
    g.lineWidth = 14;
    g.stroke();

    g.fillStyle = '#ffffff';
    g.font = '900 62px Inter, system-ui, sans-serif';
    g.fillText(`${(state.peakRadius * 0.1).toFixed(1)}m`, 360, 428);
    g.fillStyle = '#67e8f9';
    g.font = '900 24px Inter, system-ui, sans-serif';
    g.fillText(`LV ${state.peakLevel} · #${state.lastRank} IN CITY`, 360, 474);

    g.fillStyle = '#fde047';
    g.font = '900 34px Inter, system-ui, sans-serif';
    g.fillText(state.boss.defeated ? '🤖 GIANT MECH DESTROYED!!' : `SCORE: ${state.lastScore.toLocaleString()} PTS`, 360, 670);

    g.fillStyle = '#e2e8f0';
    g.font = '800 26px Inter, system-ui, sans-serif';
    g.fillText(`${state.swallowedCount} Objects Swallowed · ${state.rivalsDevoured} Rivals Devoured`, 360, 738);
    g.fillStyle = '#fde047';
    g.fillText(`+$${state.runCash.toLocaleString()} CASH EARNED`, 360, 796);

    g.fillStyle = '#94a3b8';
    g.font = '800 22px Inter, system-ui, sans-serif';
    g.fillText('CAN YOU SWALLOW MORE OF THE CITY?', 360, 972);

    return c.toDataURL('image/png');
  }

  // ===== MAIN SIMULATION STEP (dt <= 0.05) =====
  function stepSimulation(rawDt) {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    state.time += dt;

    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
      state.shake *= Math.exp(-10 * dt);
      return;
    }

    if (state.phase === 'PLAYING') {
      state.phaseTimer = Math.max(0, state.phaseTimer - dt);

      // Final 5-second Boss warning countdown!
      const secLeft = Math.ceil(state.phaseTimer);
      if (secLeft <= 5 && secLeft > 0 && secLeft !== state.lastCountdownSec) {
        state.lastCountdownSec = secLeft;
        SFX.countdownTick(secLeft <= 3);
        if (secLeft === 5) {
          pushBanner('⚠️ GIANT MECH INCOMING IN 5s!!', 'boss');
          pushServerTicker('GIANT MECH ARRIVING IN 5s!!', 'danger');
        }
      }

      if (state.player) {
        if (state.player.alive) {
          updatePlayerSteering(dt);
        } else {
          state.player.respawnTimer -= dt;
          if (state.player.respawnTimer <= 0) {
            respawnHoleSafely(state.player);
          }
        }
      }

      for (let i = 0; i < state.rivals.length; i++) {
        updateRivalAI(state.rivals[i], dt);
      }

      updatePropsAndSuction(dt);
      resolveHoleVsHole();
      checkQuestProgress(dt);

      if (state.phaseTimer <= 0) {
        enterBossThrowdown();
      }
    } else if (state.phase === 'BOSS_INTRO' || state.phase === 'BOSS' || state.phase === 'BOSS_WIN') {
      updateBossPhase(dt);
    }

    updateEffectsAndCamera(dt);

    // Throttled 12Hz DOM HUD updates
    state.hudAccum += dt;
    if (state.hudAccum >= 0.08) {
      state.hudAccum = 0;
      updateHudUI();
      updateFrenzyButtonUI();
    }

    // 8Hz Minimap update
    state.mmAccum += dt;
    if (state.mmAccum >= 0.125) {
      state.mmAccum = 0;
      drawMinimap();
    }
  }

  let lastTs = 0;
  function frame(ts) {
    const rawDt = lastTs ? (ts - lastTs) / 1000 : 1 / 60;
    lastTs = ts;
    stepSimulation(rawDt);
    render();
    requestAnimationFrame(frame);
  }

  // ===== INPUT EVENTS =====
  function toCanvasCoords(clientX, clientY) {
    const rect = ui.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / (rect.width || CANVAS_W)) * CANVAS_W,
      y: ((clientY - rect.top) / (rect.height || CANVAS_H)) * CANVAS_H,
    };
  }

  function bindInputEvents() {
    const unlockFromGesture = e => {
      if (e && e.target && ui.muteBtn && (e.target === ui.muteBtn || ui.muteBtn.contains(e.target))) return;
      SFX.unlock();
    };
    window.addEventListener('pointerdown', unlockFromGesture, { passive: true });
    window.addEventListener('keydown', unlockFromGesture, { passive: true });
    document.addEventListener('visibilitychange', () => SFX.syncVisibility());

    ui.canvas.addEventListener('pointerdown', e => {
      SFX.unlock();
      const pt = toCanvasCoords(e.clientX, e.clientY);
      if (state.phase === 'PLAYING') {
        state.pointerActive = true;
        state.pointerId = e.pointerId;
        state.joyOriginX = pt.x;
        state.joyOriginY = pt.y;
        state.joyCurrX = pt.x;
        state.joyCurrY = pt.y;
        try { ui.canvas.setPointerCapture(e.pointerId); } catch (_) {}
      } else if (state.phase === 'BOSS') {
        state.pointerActive = true;
        state.pointerId = e.pointerId;
        state.joyCurrX = pt.x;
        state.joyCurrY = pt.y;
        state.bossHolding = true;
        fireBossAmmoShot();
        state.bossFireCooldown = state.frenzyTimer > 0 ? 0.065 : 0.105;
        try { ui.canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    ui.canvas.addEventListener('pointermove', e => {
      if (!state.pointerActive || e.pointerId !== state.pointerId) return;
      const pt = toCanvasCoords(e.clientX, e.clientY);
      state.joyCurrX = pt.x;
      state.joyCurrY = pt.y;
      if (state.phase === 'PLAYING') {
        const dx = pt.x - state.joyOriginX;
        const dy = pt.y - state.joyOriginY;
        const dist = Math.hypot(dx, dy);
        if (dist > 64) {
          const pull = dist - 64;
          state.joyOriginX += (dx / dist) * pull;
          state.joyOriginY += (dy / dist) * pull;
        }
      }
    });

    const releasePointer = e => {
      if (state.pointerId !== null && e.pointerId === state.pointerId) {
        state.pointerActive = false;
        state.pointerId = null;
        state.bossHolding = false;
      }
    };
    ui.canvas.addEventListener('pointerup', releasePointer);
    ui.canvas.addEventListener('pointercancel', releasePointer);

    // Bottom-right FRENZY SUCTION button
    ui.frenzyBtn.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
      activateFrenzySuction();
    });

    // Keyboard controls
    window.addEventListener('keydown', e => {
      state.keys[e.code] = true;
      if (e.code === 'Space') {
        if (state.phase === 'PLAYING') {
          e.preventDefault();
          activateFrenzySuction();
        } else if (state.phase === 'BOSS') {
          e.preventDefault();
          if (state.frenzyCharge >= 100 && state.frenzyTimer <= 0) {
            activateFrenzySuction();
          }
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

    // 1-Tap Play Again / 2x Revenge
    ui.playAgainBtn.addEventListener('click', () => {
      SFX.unlock();
      SFX.click();
      hapticLight();
      startNewRun();
    });

    // Share Card button
    ui.shareBtn.addEventListener('click', async () => {
      SFX.unlock();
      SFX.click();
      const dataUrl = generateShareCardDataUrl();
      let shared = false;
      try {
        if (typeof lib !== 'undefined' && typeof lib.share === 'function') {
          await lib.share?.({
            image: dataUrl,
            title: `BLACK HOLE.io · ${(state.peakRadius * 0.1).toFixed(1)}m TITAN!`.slice(0, 48),
            description: `LV ${state.peakLevel} · ${state.swallowedCount} Swallowed · ${state.lastScore.toLocaleString()} PTS!`,
            text: `I swallowed ${state.swallowedCount} city objects and grew to ${(state.peakRadius * 0.1).toFixed(1)}m in BLACK HOLE.io: CITY SWALLOW!`,
          });
          shared = true;
        }
      } catch (_) {
        ui.shareStatus.textContent = 'SHARE CANCELLED';
        return;
      }
      if (shared) {
        ui.shareStatus.textContent = '✓ SHARE CARD POSTED!';
        hapticMedium();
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

  // ===== DOM BIND & ASTROCADE ENTRYPOINT: run(mode) =====
  function bindDOM() {
    ui = {
      canvas: document.getElementById('gameCanvas'),
      minimapCanvas: document.getElementById('minimapCanvas'),
      minimapWrap: document.getElementById('minimapWrap'),
      sizePill: document.getElementById('sizePill'),
      lvBadge: document.getElementById('lvBadge'),
      ammoChip: document.getElementById('ammoChip'),
      sizeVal: document.getElementById('sizeVal'),
      sizeLbl: document.getElementById('sizeLbl'),
      lvBarFill: document.getElementById('lvBarFill'),
      frenzyGaugeWrap: document.getElementById('frenzyGaugeWrap'),
      frenzyGaugeFill: document.getElementById('frenzyGaugeFill'),
      frenzyGaugeLbl: document.getElementById('frenzyGaugeLbl'),
      cashPill: document.getElementById('cashPill'),
      cashVal: document.getElementById('cashVal'),
      frenzyTag: document.getElementById('frenzyTag'),
      liveLbRows: document.getElementById('liveLbRows'),
      muteBtn: document.getElementById('muteBtn'),
      phaseTimerPill: document.getElementById('phaseTimerPill'),
      timerIco: document.getElementById('timerIco'),
      timerVal: document.getElementById('timerVal'),
      serverTicker: document.getElementById('serverTicker'),
      serverTickerText: document.getElementById('serverTickerText'),
      comboBadge: document.getElementById('comboBadge'),
      comboText: document.getElementById('comboText'),
      comboBarFill: document.getElementById('comboBarFill'),
      questBar: document.getElementById('questBar'),
      questProgress: document.getElementById('questProgress'),
      questText: document.getElementById('questText'),
      bossHudBar: document.getElementById('bossHudBar'),
      bossHpPct: document.getElementById('bossHpPct'),
      bossHpFill: document.getElementById('bossHpFill'),
      bossAmmoSub: document.getElementById('bossAmmoSub'),
      bannerStack: document.getElementById('bannerStack'),
      respawnStrip: document.getElementById('respawnStrip'),
      respawnTitle: document.getElementById('respawnTitle'),
      respawnSub: document.getElementById('respawnSub'),
      steerHint: document.getElementById('steerHint'),
      steerHintText: document.getElementById('steerHintText'),
      frenzyBtn: document.getElementById('frenzyBtn'),
      frenzyRingFg: document.getElementById('frenzyRingFg'),
      frenzyLbl: document.getElementById('frenzyLbl'),
      frenzySub: document.getElementById('frenzySub'),
      resultOverlay: document.getElementById('resultOverlay'),
      resRankPill: document.getElementById('resRankPill'),
      resTitle: document.getElementById('resTitle'),
      resSub: document.getElementById('resSub'),
      nearMissStrip: document.getElementById('nearMissStrip'),
      revengeCard: document.getElementById('revengeCard'),
      revengeText: document.getElementById('revengeText'),
      resPeakSize: document.getElementById('resPeakSize'),
      resSwallowed: document.getElementById('resSwallowed'),
      resCash: document.getElementById('resCash'),
      resScore: document.getElementById('resScore'),
      resBestScore: document.getElementById('resBestScore'),
      resBankCash: document.getElementById('resBankCash'),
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
        name: 'BLACK HOLE.io: CITY SWALLOW',
        params: {
          'Rival Holes': {
            key: 'botCount',
            type: 'slider',
            min: 3,
            max: 6,
            step: 1,
            onChange: val => {
              cfg.botCount = clamp(Number(val) || 6, 3, 6);
              if (booted) startNewRun();
            },
          },
          'City Phase (s)': {
            key: 'roundDuration',
            type: 'slider',
            min: 30,
            max: 90,
            step: 5,
            onChange: val => {
              cfg.roundDuration = clamp(Number(val) || 65, 30, 90);
              if (booted) startNewRun();
            },
          },
          'Boss Phase (s)': {
            key: 'bossDuration',
            type: 'slider',
            min: 10,
            max: 25,
            step: 1,
            onChange: val => {
              cfg.bossDuration = clamp(Number(val) || 15, 10, 25);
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
          'City Prop Density': {
            key: 'propDensity',
            type: 'dropdown',
            options: [
              { label: 'Normal', value: 'normal' },
              { label: 'High (Default)', value: 'high' },
              { label: 'Insane', value: 'insane' },
            ],
            onChange: val => {
              cfg.propDensity = String(val || 'high');
              if (booted) startNewRun();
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
        editBanner.textContent = 'EDIT MODE · TUNE RIVALS, TIMERS, SPEED & CITY DENSITY';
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
      startNewRun();
      requestAnimationFrame(frame);
      await loadCloudAndLeaderboard();
      // Apply saved Starting Size upgrade if run just started
      if (cloudState.startSizeLv > 1 && state.player && state.swallowedCount === 0) {
        const upgR = getStartRadius(cloudState.startSizeLv);
        state.player.r = Math.max(state.player.r, upgR);
        state.player.displayR = state.player.r;
        state.player.levelIdx = getLevelForRadius(state.player.r);
        state.peakRadius = Math.max(state.peakRadius, state.player.r);
        updateHudUI();
      }
    } else {
      updateHudUI();
      updateFrenzyButtonUI();
    }
  }

  window.run = run;
  window.__blackHoleEngine = {
    WORLD,
    LEVELS,
    PROP_CATALOG,
    state,
    cloudState,
    startNewRun,
    stepSimulation,
    render,
    drawMinimap,
    activateFrenzySuction,
    enterBossThrowdown,
    fireBossAmmoShot,
    devourHole,
    finishMatch,
    buyUpgrade,
    growHoleArea,
    addFrenzyCharge,
    awardCashWithFlyingCoins,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => { if (!booted && !window.lib) run('play'); }, 50);
    });
  } else {
    setTimeout(() => { if (!booted && !window.lib) run('play'); }, 50);
  }
})();
