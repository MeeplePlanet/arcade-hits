(() => {
  'use strict';

  // ===== CONSTANTS & LAYOUT (720x1280 PORTRAIT) =====
  const CANVAS_W = 720;
  const CANVAS_H = 1280;

  const LANE_LEFT = 68;
  const LANE_RIGHT = 652;
  const LANE_W = LANE_RIGHT - LANE_LEFT; // 584
  const LANE_TOP = 230;
  const LANE_BOTTOM = 1070;

  const FORTRESS_Y = 255;
  const FORTRESS_IMPACT_Y = 298;
  const DEFENSE_LINE_Y = 1030;
  const CANNON_Y = 1055;
  const CANNON_MIN_X = LANE_LEFT + 46;
  const CANNON_MAX_X = LANE_RIGHT - 46;

  const MAX_BLUE_UNITS = 220;
  const MAX_RED_UNITS = 150;
  const MAX_SHIELDS = 3;
  const MAX_OVERCHARGE_SHIELDS = 4;

  const HUD_COIN_TARGET_X = 88;
  const HUD_COIN_TARGET_Y = 34;

  const PENTATONIC_CHIMES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C5..C6
  const ROULETTE_SEGMENTS = [1.5, 2.0, 3.0, 5.0, 3.0, 2.0, 1.5];

  const DEFAULT_CONFIG = {
    fireRateMultiplier: 1.0,
    enemyWaveSpeed: 1.0,
    startingGateLuck: 1.0,
    fortressHpScale: 1.0,
  };

  const UPGRADE_DEFS = [
    {
      key: 'fireRateLv',
      name: 'FIRE RATE',
      icon: '🔥',
      maxLv: 6,
      costs: [140, 280, 520, 920, 1550],
      desc: lv => `${(4.4 + (lv - 1) * 1.15).toFixed(1)} shots/s`,
    },
    {
      key: 'titanPowerLv',
      name: 'TITAN POWER',
      icon: '⚡',
      maxLv: 6,
      costs: [160, 320, 600, 1050, 1750],
      desc: lv => `${24 + (lv - 1) * 12} Slam DMG`,
    },
    {
      key: 'gateLuckLv',
      name: 'GATE LUCK',
      icon: '🍀',
      maxLv: 6,
      costs: [150, 310, 580, 980, 1650],
      desc: lv => `+${(lv - 1) * 18}% Gate Power`,
    },
  ];

  const SERVER_FEED_TEMPLATES = [
    '🔥 [SERVER] Alex_07 crushed Stage 12 Fortress with 420x Swarm!',
    '⚡ [SERVER] Luna_99 unleashed Golden Titan on Stage 9 Boss Citadel!',
    '🏰 [SERVER] KaiRush shattered Stage 6 Fortress in 19.4s!',
    '💥 [SERVER] ZaraGG chained x3 → x5 Gate Surge (+285 Troops)!',
    '👑 [SERVER] MaxTitan hit 5.0× Jackpot Roulette on Stage 15!',
    '🔥 [SERVER] BlazeKing broke Stage 18 Boss with 610x Swarm!',
    '⚡ [SERVER] Niko_X survived at 1 Shield & smashed Stage 7!',
  ];

  const MICRO_QUEST_TYPES = [
    {
      id: 'multiply',
      build(loop) {
        const target = 30 + loop * 25;
        const reward = 250 + loop * 140;
        return {
          id: 'multiply',
          target,
          reward,
          label: p => `🎯 MULTIPLY ${target} TROOPS (${Math.min(p, target)}/${target}) → 🎁 +$${reward}`,
        };
      },
    },
    {
      id: 'titan',
      build(loop) {
        const target = 1;
        const reward = 350 + loop * 160;
        return {
          id: 'titan',
          target,
          reward,
          label: p => `🎯 LAUNCH GOLDEN TITAN (${Math.min(p, target)}/${target}) → 🎁 +$${reward}`,
        };
      },
    },
    {
      id: 'fortress',
      build(loop) {
        const target = 1;
        const reward = 420 + loop * 180;
        return {
          id: 'fortress',
          target,
          reward,
          label: p => `🎯 SMASH 1 FORTRESS (${Math.min(p, target)}/${target}) → 🎁 +$${reward}`,
        };
      },
    },
    {
      id: 'combo',
      build(loop) {
        const target = 5;
        const reward = 500 + loop * 200;
        return {
          id: 'combo',
          target,
          reward,
          label: p => `🎯 REACH ${target}× GATE COMBO (${Math.min(p, target)}/${target}) → 🎁 +$${reward}`,
        };
      },
    },
    {
      id: 'boss',
      build(loop) {
        const target = 1;
        const reward = 900 + loop * 300;
        return {
          id: 'boss',
          target,
          reward,
          label: p => `🎯 BREACH BOSS STAGE (${Math.min(p, target)}/${target}) → 🎁 +$${reward}`,
        };
      },
    },
  ];

  // ===== CLOUD STATE =====
  const cloudState = {
    cash: 0,
    bestStage: 1,
    bestScore: 0,
    fireRateLv: 1,
    titanPowerLv: 1,
    gateLuckLv: 1,
    soundOn: true,
  };

  let booted = false;
  let currentMode = 'play';
  let ui = null;
  let ctx = null;
  let dpr = 1;

  function getCfg() {
    const cfg = window.gameConfig || (window.gameConfig = Object.assign({}, DEFAULT_CONFIG));
    if (typeof cfg.fireRateMultiplier !== 'number') cfg.fireRateMultiplier = DEFAULT_CONFIG.fireRateMultiplier;
    if (typeof cfg.enemyWaveSpeed !== 'number') cfg.enemyWaveSpeed = DEFAULT_CONFIG.enemyWaveSpeed;
    if (typeof cfg.startingGateLuck !== 'number') cfg.startingGateLuck = DEFAULT_CONFIG.startingGateLuck;
    if (typeof cfg.fortressHpScale !== 'number') cfg.fortressHpScale = DEFAULT_CONFIG.fortressHpScale;
    return cfg;
  }

  // ===== BARE HAPTICS (STRICT ASTROCADE COMPLIANCE) =====
  let lastLightHapticTime = 0;
  function hapticLight(now) {
    if (typeof now === 'number') {
      if (now - lastLightHapticTime < 0.085) return;
      lastLightHapticTime = now;
    }
    try { lib.haptics.play('light'); } catch (_) {}
  }

  function hapticMedium() {
    try { lib.haptics.play('medium'); } catch (_) {}
  }

  function hapticHeavy() {
    try { lib.haptics.play('heavy'); } catch (_) {}
  }

  // ===== ASTROCADE CDN ASSETS (SPRITES & AUDIO VIA lib.getAsset) =====
  const SPRITE_IDS = ['cannon_hero', 'titan_hero'];
  const AUDIO_IDS = ['bgm_gaterush', 'sfx_gate_burst', 'sfx_jackpot'];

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
    const bgm = cdnAudio.bgm_gaterush;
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
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - entry.lastPlayMs < 110) return true;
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

    for (let i = 0; i < AUDIO_IDS.length; i++) {
      const id = AUDIO_IDS[i];
      const url = getAstrocadeAssetUrl(id);
      if (!url) continue;
      if (id === 'bgm_gaterush') {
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
        const poolSize = id === 'sfx_gate_burst' ? 3 : 2;
        const pool = [];
        const entry = { pool, cursor: 0, url, ready: false, errored: false, lastPlayMs: 0 };
        for (let k = 0; k < poolSize; k++) {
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

  // ===== HYBRID WEB AUDIO + CDN SOUND ENGINE =====
  const SFX = (() => {
    let ac = null;
    let lastShotMs = 0;
    let lastGateMs = 0;
    let lastClashMs = 0;
    let lastFortMs = 0;
    let lastCoinMs = 0;
    let lastHeartMs = 0;
    let gatePitchStep = 0;
    let lastGateComboMs = 0;

    function nowMs() {
      return typeof performance !== 'undefined' ? performance.now() : Date.now();
    }

    function ensureAc() {
      if (!cloudState.soundOn || document.hidden) return null;
      if (!ac) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        try { ac = new Ctor(); } catch (_) { return null; }
      }
      if (ac.state === 'suspended') {
        try { ac.resume().catch(() => {}); } catch (_) {}
      }
      return ac;
    }

    function tone(freq, dur, type, gainVal, endFreq, delay) {
      const ctxA = ensureAc();
      if (!ctxA) return;
      const t0 = ctxA.currentTime + (delay || 0);
      const osc = ctxA.createOscillator();
      const g = ctxA.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainVal || 0.1, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(ctxA.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    function noise(dur, gainVal, filterFreq, delay) {
      const ctxA = ensureAc();
      if (!ctxA) return;
      const sampleLen = Math.max(1, Math.floor(ctxA.sampleRate * dur));
      const buf = ctxA.createBuffer(1, sampleLen, ctxA.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < sampleLen; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / sampleLen);
      }
      const src = ctxA.createBufferSource();
      src.buffer = buf;
      const flt = ctxA.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = filterFreq || 900;
      const g = ctxA.createGain();
      const t0 = ctxA.currentTime + (delay || 0);
      g.gain.setValueAtTime(gainVal || 0.12, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(ctxA.destination);
      src.start(t0);
    }

    return {
      unlock() {
        audioUnlocked = true;
        ensureAc();
        syncBgmPlayback();
      },
      setSoundEnabled(on) {
        cloudState.soundOn = Boolean(on);
        syncBgmPlayback();
      },
      syncVisibility() {
        syncBgmPlayback();
      },
      cannonShot(rapid) {
        const ms = nowMs();
        if (ms - lastShotMs < (rapid ? 62 : 95)) return;
        lastShotMs = ms;
        const base = rapid ? 260 : 210;
        tone(base, 0.06, 'triangle', 0.055, base * 0.45, 0);
      },
      gatePop(isBigSurge) {
        const ms = nowMs();
        if (ms - lastGateComboMs > 900) gatePitchStep = 0;
        lastGateComboMs = ms;
        if (ms - lastGateMs < 55) return;
        lastGateMs = ms;
        const f = PENTATONIC_CHIMES[gatePitchStep % PENTATONIC_CHIMES.length];
        gatePitchStep++;
        tone(f, 0.11, 'sine', 0.10, f * 1.18, 0);
        tone(f * 1.5, 0.08, 'triangle', 0.05, f * 1.62, 0.018);
        if (isBigSurge) {
          playCdnSfx('sfx_gate_burst', 0.52);
        }
      },
      gateHazard() {
        tone(190, 0.12, 'sawtooth', 0.09, 92, 0);
      },
      clashTick() {
        const ms = nowMs();
        if (ms - lastClashMs < 58) return;
        lastClashMs = ms;
        tone(340 + Math.random() * 140, 0.045, 'square', 0.032, 180, 0);
      },
      bruteClang() {
        tone(680, 0.09, 'triangle', 0.08, 420, 0);
        noise(0.06, 0.07, 1600, 0);
      },
      fortressHit() {
        const ms = nowMs();
        if (ms - lastFortMs < 72) return;
        lastFortMs = ms;
        tone(140, 0.075, 'triangle', 0.075, 68, 0);
      },
      titanLaunch() {
        playCdnSfx('sfx_gate_burst', 0.72);
        tone(110, 0.42, 'sawtooth', 0.13, 55, 0);
        const fanfare = [523.25, 659.25, 783.99, 1046.5];
        for (let i = 0; i < fanfare.length; i++) {
          tone(fanfare[i], 0.28, 'triangle', 0.11, fanfare[i] * 1.03, i * 0.048);
        }
        noise(0.22, 0.14, 1100, 0.02);
      },
      titanSlam() {
        tone(95, 0.24, 'sawtooth', 0.14, 38, 0);
        noise(0.18, 0.15, 750, 0);
        tone(523.25, 0.12, 'triangle', 0.08, 783.99, 0.03);
      },
      heartbeat() {
        const ms = nowMs();
        if (ms - lastHeartMs < 620) return;
        lastHeartMs = ms;
        // 65Hz double heartbeat pulse for close-breach tension!
        tone(65, 0.11, 'sine', 0.16, 48, 0);
        tone(65, 0.13, 'sine', 0.13, 44, 0.16);
      },
      shieldBreach() {
        tone(220, 0.28, 'sawtooth', 0.15, 66, 0);
        noise(0.22, 0.18, 1200, 0);
      },
      jackpot() {
        playCdnSfx('sfx_jackpot', 0.78);
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
        for (let i = 0; i < notes.length; i++) {
          tone(notes[i], 0.22, 'triangle', 0.10, notes[i] * 1.03, i * 0.06);
        }
      },
      coinArrive() {
        const ms = nowMs();
        if (ms - lastCoinMs < 36) return;
        lastCoinMs = ms;
        const f = 1318.5 + Math.random() * 280;
        tone(f, 0.055, 'sine', 0.055, f * 1.15, 0);
      },
      rouletteTick(mult) {
        const f = 520 + mult * 115;
        tone(f, 0.04, 'triangle', 0.075, f * 1.08, 0);
      },
      questClear() {
        const notes = [587.33, 783.99, 987.77, 1174.66];
        for (let i = 0; i < notes.length; i++) {
          tone(notes[i], 0.16, 'triangle', 0.11, notes[i] * 1.04, i * 0.055);
        }
      },
      buy() {
        tone(659.25, 0.08, 'triangle', 0.11, 880, 0);
        tone(987.77, 0.16, 'sine', 0.13, 1318.51, 0.07);
      },
      click() {
        tone(740, 0.045, 'triangle', 0.06, 920, 0);
      },
      defeat() {
        tone(220, 0.34, 'sawtooth', 0.14, 72, 0);
        tone(155, 0.42, 'triangle', 0.15, 48, 0.07);
        noise(0.25, 0.14, 650, 0.02);
      },
    };
  })();

  // ===== GAME STATE =====
  const state = {
    phase: 'PLAYING', // PLAYING | VICTORY_CELEB | VICTORY_MODAL | DEFEAT_CELEB | DEFEAT_MODAL
    time: 0,
    stageTime: 0,
    stage: 1,
    isBossStage: false,
    score: 0,
    shields: MAX_SHIELDS,
    shieldInvulnTimer: 0,
    furyBoostActive: false,

    // Camera & Juice
    hitStopTimer: 0,
    slowMoTimer: 0,
    celebTimer: 0,
    shake: 0,
    flashAlpha: 0,
    flashColor: '#ffffff',
    camZoom: 1.0,
    camZoomPunch: 0,
    camZoomVel: 0,
    dangerPulse: 0,

    // Cannon
    cannonX: CANVAS_W * 0.5,
    cannonTargetX: CANVAS_W * 0.5,
    cannonRecoil: 0,
    cannonWheelAngle: 0,
    fireAccum: 0,
    shotCounter: 0,
    isHoldingFire: false,
    hasMovedCannon: false,
    muzzleFlash: 0,

    // Fortress
    fortress: {
      hp: 60,
      maxHp: 60,
      displayHp: 60,
      hitFlash: 0,
      shakeX: 0,
      doorFlash: [0, 0, 0],
      waveTimer: 1.2,
      waveCount: 0,
      ramTimer: 11.5,
      bossShotTimer: 6.5,
      name: 'CRIMSON OUTPOST',
      collapsed: false,
    },

    // Entities
    blueUnits: [],
    redUnits: [],
    titans: [],
    gates: [],
    barriers: [],
    mortarWarnings: [],
    bricks: [],
    particles: [],
    shockwaves: [],
    popups: [],
    flyingCoins: [],
    hudSparks: [],

    // Swarm & Economy
    activeSwarmPower: 0,
    peakSwarmPower: 0,
    stageLoot: 0,
    displayCash: 0,
    cashPillScale: 1.0,

    // Titan Overdrive
    titanCharge: 0,
    titanReadyNotified: false,

    // Gate Combo
    gateCombo: 0,
    gateComboTimer: 0,
    gateSurgeCount: 0,
    gateSurgeTimer: 0,
    lastSurgeX: 360,
    lastSurgeY: 640,

    // Roulette (1.5s near-miss spin on victory)
    rouletteActive: false,
    rouletteLocked: false,
    rouletteElapsed: 0,
    roulettePos: 0.5, // 0..1 across track
    rouletteDir: 1,
    rouletteMult: 3.0,
    rouletteLastSeg: -1,
    rouletteBaseLoot: 0,

    // Micro-Quest (cycling 20s)
    questIdx: 0,
    questLoop: 0,
    questProgress: 0,
    questTimer: 20.0,
    questFlashTimer: 0,
    activeQuest: null,

    // Live [SERVER] Raid Ticker
    tickerIdx: 0,
    tickerTimer: 6.5,
    tickerIsYouTimer: 0,
    tickerText: SERVER_FEED_TEMPLATES[0],

    // Input
    pointerActive: false,
    pointerId: null,
    keys: Object.create(null),

    // Background ambience
    clouds: [],
    hudAccum: 0,
    globalLeaderboard: [],
  };

  // Spatial hash buckets for 60fps O(N) clash resolution (12 x 18 grid)
  const HASH_COLS = 12;
  const HASH_ROWS = 18;
  const HASH_CELL_W = LANE_W / HASH_COLS;
  const HASH_CELL_H = (LANE_BOTTOM - LANE_TOP) / HASH_ROWS;
  const redHashBuckets = Array.from({ length: HASH_COLS * HASH_ROWS }, () => []);

  function hashIdxFor(x, y) {
    let cx = Math.floor((x - LANE_LEFT) / HASH_CELL_W);
    let cy = Math.floor((y - LANE_TOP) / HASH_CELL_H);
    if (cx < 0) cx = 0; else if (cx >= HASH_COLS) cx = HASH_COLS - 1;
    if (cy < 0) cy = 0; else if (cy >= HASH_ROWS) cy = HASH_ROWS - 1;
    return cy * HASH_COLS + cx;
  }

  // ===== UTILITY HELPERS =====
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function randRange(lo, hi) {
    return lo + Math.random() * (hi - lo);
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

  function initClouds() {
    state.clouds = [];
    for (let i = 0; i < 8; i++) {
      state.clouds.push({
        x: Math.random() * CANVAS_W,
        y: 120 + Math.random() * 980,
        w: 90 + Math.random() * 110,
        h: 30 + Math.random() * 24,
        speed: 10 + Math.random() * 16,
        alpha: 0.25 + Math.random() * 0.25,
      });
    }
  }

  // ===== POPUPS, BANNERS, PARTICLES & FLYING COINS =====
  function pushBanner(text, kind) {
    if (!ui?.bannerStack) return;
    while (ui.bannerStack.children.length >= 2) {
      ui.bannerStack.removeChild(ui.bannerStack.firstChild);
    }
    const el = document.createElement('div');
    el.className = `raid-banner ${kind || 'gold'}`;
    el.textContent = text;
    ui.bannerStack.appendChild(el);
    setTimeout(() => {
      el.classList.add('fade-out');
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, 1700);
  }

  function spawnPopup(x, y, text, color, scale) {
    if (state.popups.length > 26) state.popups.shift();
    state.popups.push({
      x: clamp(x, 80, CANVAS_W - 80),
      y,
      vy: -68,
      text,
      color: color || '#fef08a',
      scale: scale || 1.0,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  function spawnShockwave(x, y, maxR, color, lineWidth) {
    if (state.shockwaves.length > 14) state.shockwaves.shift();
    state.shockwaves.push({
      x,
      y,
      r: 14,
      maxR: maxR || 120,
      color: color || '#fde047',
      lineWidth: lineWidth || 7,
      life: 0.42,
      maxLife: 0.42,
    });
  }

  function spawnBurstParticles(x, y, color, count, speedMin, speedMax, sizeMin, sizeMax) {
    for (let i = 0; i < count; i++) {
      if (state.particles.length >= 190) state.particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = randRange(speedMin || 60, speedMax || 220);
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        size: randRange(sizeMin || 3, sizeMax || 7),
        color,
        life: randRange(0.24, 0.55),
        maxLife: 0.55,
        gravity: 340,
      });
    }
  }

  function grantCashImmediate(amount) {
    const val = Math.max(0, Math.round(amount));
    if (val <= 0) return;
    cloudState.cash += val;
    state.stageLoot += val;
    state.score += val * 2;
  }

  function spawnFlyingCoins(sx, sy, totalCash, coinCount) {
    const amount = Math.max(1, Math.round(totalCash));
    cloudState.cash += amount;
    state.stageLoot += amount;
    state.score += amount * 2;

    const count = clamp(coinCount || Math.round(amount / 18), 4, 24);
    const perCoin = amount / count;
    for (let i = 0; i < count; i++) {
      const spreadX = randRange(-62, 62);
      const spreadY = randRange(-38, 38);
      const ctrlX = (sx + HUD_COIN_TARGET_X) * 0.5 + randRange(-140, 140);
      const ctrlY = Math.min(sy, HUD_COIN_TARGET_Y) - randRange(40, 150);
      state.flyingCoins.push({
        sx: sx + spreadX,
        sy: sy + spreadY,
        cx: ctrlX,
        cy: ctrlY,
        tx: HUD_COIN_TARGET_X,
        ty: HUD_COIN_TARGET_Y,
        age: -i * 0.032,
        dur: randRange(0.52, 0.72),
        value: perCoin,
        spin: Math.random() * Math.PI * 2,
        size: randRange(9.5, 12.5),
      });
    }
  }

  function setServerTicker(text, isYou) {
    state.tickerText = text;
    if (isYou) {
      state.tickerIsYouTimer = 8.0;
    }
    if (ui?.serverTicker && ui?.serverTickerText) {
      ui.serverTickerText.textContent = text;
      ui.serverTicker.classList.toggle('is-you', Boolean(isYou));
      ui.serverTicker.classList.remove('tick-pop');
      // Retrigger bounce animation cleanly
      void ui.serverTicker.offsetWidth;
      ui.serverTicker.classList.add('tick-pop');
    }
  }

  // ===== CYCLING 20s MICRO-QUEST SYSTEM =====
  function startMicroQuest(idx) {
    const wrapped = idx % MICRO_QUEST_TYPES.length;
    if (idx > 0 && wrapped === 0) state.questLoop++;
    state.questIdx = wrapped;
    state.questProgress = 0;
    state.questTimer = 20.0;
    state.activeQuest = MICRO_QUEST_TYPES[wrapped].build(state.questLoop);
    updateQuestBarUI();
  }

  function advanceMicroQuest(id, delta, isAbsolute) {
    if (!state.activeQuest || state.activeQuest.id !== id) return;
    if (isAbsolute) {
      state.questProgress = Math.max(state.questProgress, delta);
    } else {
      state.questProgress += delta;
    }
    if (state.questProgress >= state.activeQuest.target) {
      const reward = state.activeQuest.reward;
      state.questFlashTimer = 0.75;
      SFX.questClear();
      hapticMedium();
      pushBanner(`🎯 QUEST CLEAR! +$${reward}`, 'gold');
      spawnFlyingCoins(CANVAS_W * 0.5, 195, reward, 12);
      startMicroQuest(state.questIdx + 1);
      saveCloudState();
    } else {
      updateQuestBarUI();
    }
  }

  function updateQuestBarUI() {
    if (!ui?.questBar || !state.activeQuest) return;
    const pct = clamp((state.questProgress / Math.max(1, state.activeQuest.target)) * 100, 0, 100);
    ui.questProgress.style.width = `${pct.toFixed(1)}%`;
    ui.questText.textContent = state.activeQuest.label(Math.floor(state.questProgress));
    ui.questTimer.textContent = `${Math.ceil(Math.max(0, state.questTimer))}s`;
    ui.questBar.classList.toggle('cleared', state.questFlashTimer > 0);
  }

  // ===== STAGE & GATE BUILDER =====
  function getStageName(stageNum, isBoss) {
    if (stageNum === 1) return 'CRIMSON OUTPOST';
    if (stageNum === 2) return 'IRON BASTION';
    if (isBoss) return `BOSS CITADEL ${Math.ceil(stageNum / 3)}`;
    const pool = ['SCARLET KEEP', 'OBSIDIAN GATE', 'DREAD STRONGHOLD', 'WARLORD FORT', 'CRIMSON CITADEL'];
    return pool[(stageNum - 1) % pool.length];
  }

  function makeGate(id, kind, value, x, y, w, vx, minX, maxX) {
    return {
      id,
      kind, // 'mult' | 'add' | 'minus' | 'div'
      value,
      remaining: kind === 'minus' ? value : 0,
      x,
      y,
      w,
      h: 44,
      vx: vx || 0,
      minX: minX || (LANE_LEFT + w * 0.5 + 10),
      maxX: maxX || (LANE_RIGHT - w * 0.5 - 10),
      cooldown: 0,
      maxCooldown: 1.1,
      flash: 0,
      scalePunch: 0,
      broken: false,
    };
  }

  function buildStageLayout(stageNum) {
    const cfg = getCfg();
    const luckFactor = (1 + (cloudState.gateLuckLv - 1) * 0.18) * clamp(cfg.startingGateLuck, 0.6, 1.8);
    const widthBonus = clamp((luckFactor - 1) * 28, -14, 34);
    const addBonus = Math.round((cloudState.gateLuckLv - 1) * 5 + (cfg.startingGateLuck - 1) * 10);
    const gates = [];
    const barriers = [];
    let gid = 1;

    if (stageNum === 1) {
      // Stage 1: Easy 18s dopamine hook — generous x3 / x5 & +15 burst!
      gates.push(makeGate(gid++, 'mult', 3, 455, 765, 198 + widthBonus, 78, LANE_LEFT + 115, LANE_RIGHT - 115));
      gates.push(makeGate(gid++, 'add', Math.max(12, 15 + addBonus), 215, 765, 168 + widthBonus * 0.7, 0));
      gates.push(makeGate(gid++, 'mult', 5, 360, 515, 188 + widthBonus, 112, LANE_LEFT + 110, LANE_RIGHT - 110));
    } else if (stageNum === 2) {
      // Stage 2: Moving gates + red destructible -10 shield gate + moving steel barrier!
      gates.push(makeGate(gid++, 'mult', luckFactor >= 1.28 ? 3 : 2, 230, 800, 174 + widthBonus, 95, LANE_LEFT + 100, 355));
      gates.push(makeGate(gid++, 'add', Math.max(15, 20 + addBonus), 495, 800, 166 + widthBonus * 0.6, -88, 365, LANE_RIGHT - 100));
      gates.push(makeGate(gid++, 'minus', 10, 235, 595, 162, 68, LANE_LEFT + 98, LANE_RIGHT - 98));
      gates.push(makeGate(gid++, 'mult', 3, 465, 480, 178 + widthBonus, -125, LANE_LEFT + 104, LANE_RIGHT - 104));
      barriers.push({
        x: 360,
        y: 675,
        w: 136,
        h: 22,
        vx: 118,
        minX: LANE_LEFT + 82,
        maxX: LANE_RIGHT - 82,
        spiked: false,
        hitFlash: 0,
      });
    } else {
      // Stage 3+: Dual moving barriers, red hazard (-10 / ÷2), high-reward x3 / x5 / +30!
      const isBoss = stageNum % 3 === 0;
      const spdScale = Math.min(1.55, 1 + (stageNum - 3) * 0.08);
      const topMult = isBoss || luckFactor >= 1.18 ? 5 : 3;
      const lowMult = stageNum >= 4 && luckFactor >= 1.22 ? 3 : 2;

      gates.push(makeGate(gid++, 'mult', lowMult, 215, 825, 168 + widthBonus, 102 * spdScale, LANE_LEFT + 96, LANE_RIGHT - 96));
      gates.push(makeGate(gid++, 'add', Math.max(20, 25 + addBonus + (stageNum >= 5 ? 5 : 0)), 505, 825, 160 + widthBonus * 0.6, -92 * spdScale, LANE_LEFT + 96, LANE_RIGHT - 96));

      // Mid-lane hazard gate paired with reward gate
      if (isBoss || stageNum % 2 === 1) {
        gates.push(makeGate(gid++, 'div', 2, 235, 615, 152, 95 * spdScale, LANE_LEFT + 94, 360));
        gates.push(makeGate(gid++, 'mult', 3, 495, 615, 156 + widthBonus * 0.6, -95 * spdScale, 360, LANE_RIGHT - 94));
      } else {
        gates.push(makeGate(gid++, 'minus', 12 + stageNum * 2, 360, 615, 168, 118 * spdScale, LANE_LEFT + 98, LANE_RIGHT - 98));
      }

      // Upper jackpot gate
      gates.push(makeGate(gid++, 'mult', topMult, 360, 455, 168 + widthBonus, 134 * spdScale, LANE_LEFT + 98, LANE_RIGHT - 98));

      // Dual moving barriers (with crimson spikes on Boss / Stage 4+)
      barriers.push({
        x: 220,
        y: 710,
        w: 126,
        h: 22,
        vx: 112 * spdScale,
        minX: LANE_LEFT + 76,
        maxX: LANE_RIGHT - 76,
        spiked: stageNum >= 4 || isBoss,
        hitFlash: 0,
      });
      barriers.push({
        x: 500,
        y: 530,
        w: 124,
        h: 22,
        vx: -128 * spdScale,
        minX: LANE_LEFT + 76,
        maxX: LANE_RIGHT - 76,
        spiked: isBoss,
        hitFlash: 0,
      });
    }

    state.gates = gates;
    state.barriers = barriers;
  }

  function setupStage(stageNum, opts) {
    const options = opts || {};
    const cfg = getCfg();
    state.stage = Math.max(1, Math.floor(stageNum));
    state.isBossStage = state.stage % 3 === 0;
    state.phase = 'PLAYING';
    state.stageTime = 0;
    state.hitStopTimer = 0;
    state.slowMoTimer = 0;
    state.celebTimer = 0;
    state.shake = 0;
    state.flashAlpha = 0;
    state.camZoom = 1.0;
    state.camZoomPunch = 0;
    state.camZoomVel = 0;
    state.dangerPulse = 0;
    state.shieldInvulnTimer = 0;

    state.furyBoostActive = Boolean(options.furyBoost);
    if (options.resetShields || state.shields <= 0) {
      state.shields = MAX_SHIELDS;
    }

    // Clear entities
    state.blueUnits = [];
    state.redUnits = [];
    state.titans = [];
    state.mortarWarnings = [];
    state.bricks = [];
    state.particles = [];
    state.shockwaves = [];
    state.popups = [];
    state.activeSwarmPower = 0;
    state.peakSwarmPower = 0;
    state.stageLoot = 0;
    state.gateCombo = 0;
    state.gateComboTimer = 0;
    state.gateSurgeCount = 0;
    state.gateSurgeTimer = 0;

    // Titan gauge starts at 35% if Fury Boost retry is active, else preserves partial charge or starts 18% on Stage 1
    if (state.furyBoostActive) {
      state.titanCharge = Math.max(state.titanCharge, 38);
      pushBanner('🔥 +25% FREE FURY BOOST ACTIVE!', 'gold');
    } else if (state.stage === 1 && !options.keepCharge) {
      state.titanCharge = 22;
    }
    state.titanReadyNotified = state.titanCharge >= 100;

    // Cannon centered cleanly
    state.cannonX = CANVAS_W * 0.5;
    state.cannonTargetX = CANVAS_W * 0.5;
    state.fireAccum = 0.14;
    state.cannonRecoil = 0;
    state.muzzleFlash = 0;

    // Escalating Fortress HP: Stage 1 = 60, Stage 2 = 120, Stage 3 = 215, Stage 4+ smooth curve
    let baseHp;
    if (state.stage === 1) baseHp = 60;
    else if (state.stage === 2) baseHp = 120;
    else if (state.stage === 3) baseHp = 215;
    else baseHp = Math.round(215 * Math.pow(1.36, state.stage - 3));
    const maxHp = Math.max(30, Math.round(baseHp * clamp(cfg.fortressHpScale, 0.5, 2.0)));

    state.fortress = {
      hp: maxHp,
      maxHp,
      displayHp: maxHp,
      hitFlash: 0,
      shakeX: 0,
      doorFlash: [0, 0, 0],
      waveTimer: state.stage === 1 ? 1.45 : 1.05,
      waveCount: 0,
      ramTimer: state.stage === 1 ? 999 : (state.stage === 2 ? 10.5 : 8.5),
      bossShotTimer: state.isBossStage ? 5.6 : 999,
      name: getStageName(state.stage, state.isBossStage),
      collapsed: false,
    };

    buildStageLayout(state.stage);

    if (!state.activeQuest) {
      startMicroQuest(0);
    }

    if (ui) {
      ui.victoryOverlay.classList.add('hidden');
      ui.defeatOverlay.classList.add('hidden');
      ui.leaderboardOverlay.classList.add('hidden');
    }

    if (state.isBossStage) {
      pushBanner(`⚠️ BOSS CITADEL · STAGE ${state.stage}!`, 'danger');
    } else if (state.stage > 1 && !state.furyBoostActive) {
      pushBanner(`⚔️ STAGE ${state.stage}: ${state.fortress.name}`, 'cyan');
    }

    // Immediate opening starter burst so frame 1 is alive with action!
    spawnFriendlyPower(state.cannonX, CANNON_Y - 46, 3, 0);
    updateHudUI();
    updateTitanButtonUI();
  }

  // ===== FRIENDLY SWARM + 220 VISUAL CAP -> SUPER KNIGHTS =====
  function createBlueUnit(x, y, power, passedMask, isSuper) {
    const superFlag = Boolean(isSuper || power >= 5);
    return {
      x: clamp(x, LANE_LEFT + 14, LANE_RIGHT - 14),
      y,
      prevY: y,
      vx: randRange(-18, 18),
      vy: -(278 + randRange(-14, 18)),
      power,
      hp: power,
      isSuper: superFlag,
      r: superFlag ? 14.5 : 8.5,
      passedMask: passedMask || 0,
      phase: Math.random() * Math.PI * 2,
      spawnPop: 1.0,
    };
  }

  function condenseKnightsIntoSuper() {
    // Merge 5 normal knights into 1 Super Knight (power 5) to free 4 visual slots cleanly!
    const normals = [];
    for (let i = state.blueUnits.length - 1; i >= 0 && normals.length < 5; i--) {
      if (!state.blueUnits[i].isSuper && state.blueUnits[i].power === 1) {
        normals.push(i);
      }
    }
    if (normals.length < 5) return false;
    let sumX = 0;
    let sumY = 0;
    let mask = 0;
    for (let k = 0; k < 5; k++) {
      const idx = normals[k];
      const u = state.blueUnits[idx];
      sumX += u.x;
      sumY += u.y;
      mask |= u.passedMask;
      state.blueUnits.splice(idx, 1);
    }
    const sk = createBlueUnit(sumX / 5, sumY / 5, 5, mask, true);
    state.blueUnits.push(sk);
    return true;
  }

  function spawnFriendlyPower(originX, originY, totalPower, passedMask) {
    let rem = Math.max(1, Math.round(totalPower));
    const mask = passedMask || 0;

    // If bulk burst is huge or near cap, pack overflow into Super Knights (5x power) immediately!
    while (rem > 0) {
      const freeSlots = MAX_BLUE_UNITS - state.blueUnits.length;

      if (freeSlots <= 0) {
        // First try condensing 5 normal knights into 1 Super Knight
        if (condenseKnightsIntoSuper()) continue;
        // Otherwise stack directly onto the nearest Super Knight (up to 30x power per Super Knight!)
        let bestSk = null;
        let bestDist = Infinity;
        for (let i = 0; i < state.blueUnits.length; i++) {
          const u = state.blueUnits[i];
          if (u.isSuper && u.power < 30) {
            const d = Math.abs(u.x - originX) + Math.abs(u.y - originY);
            if (d < bestDist) {
              bestDist = d;
              bestSk = u;
            }
          }
        }
        if (bestSk) {
          const add = Math.min(rem, 30 - bestSk.power);
          bestSk.power += add;
          bestSk.hp += add;
          bestSk.spawnPop = 1.0;
          rem -= add;
          continue;
        }
        // Fallback: upgrade any blue unit in place
        if (state.blueUnits.length > 0) {
          const u = state.blueUnits[Math.floor(Math.random() * state.blueUnits.length)];
          u.isSuper = true;
          u.r = 14.5;
          u.power += rem;
          u.hp += rem;
          u.spawnPop = 1.0;
        }
        break;
      }

      if ((freeSlots < rem || rem >= 18) && rem >= 5) {
        const chunk = Math.min(rem, freeSlots <= 8 ? 10 : 5);
        const u = createBlueUnit(
          originX + randRange(-26, 26),
          originY + randRange(-12, 12),
          chunk,
          mask,
          true
        );
        state.blueUnits.push(u);
        rem -= chunk;
      } else {
        const u = createBlueUnit(
          originX + randRange(-22, 22),
          originY + randRange(-10, 10),
          1,
          mask,
          false
        );
        state.blueUnits.push(u);
        rem -= 1;
      }
    }
  }

  // ===== ENEMY SPAWNING (SOLDIERS, ARMORED BRUTES, BOSS SIEGE RAMS) =====
  function spawnRedEnemy(kind, x, y) {
    if (state.redUnits.length >= MAX_RED_UNITS && kind === 'soldier') return;
    const cfg = getCfg();
    const spdMult = clamp(cfg.enemyWaveSpeed, 0.6, 1.8) * (1 + Math.min(0.45, (state.stage - 1) * 0.045));

    if (kind === 'ram') {
      const ramHp = 18 + Math.max(0, state.stage - 2) * 7 + (state.isBossStage ? 8 : 0);
      state.redUnits.push({
        kind: 'ram',
        x: clamp(x, LANE_LEFT + 38, LANE_RIGHT - 38),
        y: y || (FORTRESS_IMPACT_Y + 12),
        vx: 0,
        vy: 66 * spdMult,
        hp: ramHp,
        maxHp: ramHp,
        power: 6,
        r: 25,
        hitFlash: 0,
        phase: Math.random() * Math.PI * 2,
      });
      pushBanner('⚠️ BOSS SIEGE RAM INCOMING!', 'danger');
      SFX.bruteClang();
      hapticMedium();
      return;
    }

    if (kind === 'brute') {
      state.redUnits.push({
        kind: 'brute',
        x: clamp(x, LANE_LEFT + 24, LANE_RIGHT - 24),
        y: y || (FORTRESS_IMPACT_Y + 8),
        vx: randRange(-14, 14),
        vy: 96 * spdMult,
        hp: 4,
        maxHp: 4,
        power: 3,
        r: 16,
        hitFlash: 0,
        phase: Math.random() * Math.PI * 2,
      });
      return;
    }

    // Standard Red Soldier
    state.redUnits.push({
      kind: 'soldier',
      x: clamp(x, LANE_LEFT + 16, LANE_RIGHT - 16),
      y: y || (FORTRESS_IMPACT_Y + 4),
      vx: randRange(-22, 22),
      vy: (126 + randRange(-10, 12)) * spdMult,
      hp: 1,
      maxHp: 1,
      power: 1,
      r: 9.5,
      hitFlash: 0,
      phase: Math.random() * Math.PI * 2,
    });
  }

  function spawnEnemyWave() {
    const f = state.fortress;
    f.waveCount++;
    const doors = [200, 360, 520];
    const doorIdx = f.waveCount % 3;
    const doorX = doors[doorIdx];
    f.doorFlash[doorIdx] = 1.0;

    const count = state.stage === 1
      ? Math.min(6, 3 + Math.floor(f.waveCount / 2))
      : Math.min(13, 4 + state.stage + Math.floor(f.waveCount / 2));

    for (let i = 0; i < count; i++) {
      spawnRedEnemy('soldier', doorX + randRange(-44, 44), FORTRESS_IMPACT_Y + randRange(-4, 18));
    }

    // Spawn Armored Red Brutes (4 HP) — 1 early on Stage 1 wave 3, regular on Stage 2+
    const bruteCount = state.stage === 1
      ? (f.waveCount % 3 === 0 ? 1 : 0)
      : (f.waveCount % 2 === 0 ? Math.min(3, 1 + Math.floor(state.stage / 3)) : 0);

    for (let b = 0; b < bruteCount; b++) {
      const bDoor = doors[(doorIdx + b + 1) % 3];
      f.doorFlash[(doorIdx + b + 1) % 3] = 1.0;
      spawnRedEnemy('brute', bDoor + randRange(-24, 24), FORTRESS_IMPACT_Y + 12);
    }
  }

  // ===== GOLDEN TITAN CHAMPION (ACTIVE ULTIMATE) =====
  function addTitanCharge(amount) {
    if (state.phase !== 'PLAYING') return;
    const mult = 1 + (cloudState.titanPowerLv - 1) * 0.14;
    state.titanCharge = Math.min(100, state.titanCharge + amount * mult);
    if (state.titanCharge >= 100 && !state.titanReadyNotified) {
      state.titanReadyNotified = true;
      pushBanner('⚡ GOLDEN TITAN READY! [TAP / SPACE]', 'gold');
      hapticMedium();
      updateTitanButtonUI();
    }
  }

  function launchTitan() {
    if (state.phase !== 'PLAYING' || state.titanCharge < 100) return false;
    SFX.unlock();
    state.titanCharge = cloudState.titanPowerLv >= 5 ? 12 : 0;
    state.titanReadyNotified = false;

    // 65ms hit-stop + camera zoom punch + shockwave!
    state.hitStopTimer = 0.065;
    state.camZoomPunch = 0.088;
    state.shake = Math.max(state.shake, 16);
    state.flashAlpha = 0.36;
    state.flashColor = '#fde047';

    const slamDmg = 24 + (cloudState.titanPowerLv - 1) * 12;
    const hp = 32 + (cloudState.titanPowerLv - 1) * 12;

    state.titans.push({
      x: state.cannonX,
      y: CANNON_Y - 46,
      prevY: CANNON_Y - 46,
      vy: -148,
      hp,
      maxHp: hp,
      slamDmg,
      slamRadius: 118 + (cloudState.titanPowerLv - 1) * 10,
      slamCd: 0.25,
      slamAnim: 0,
      passedMask: 0,
      buffed: false,
      r: 34,
      age: 0,
    });

    spawnShockwave(state.cannonX, CANNON_Y - 30, 175, '#fde047', 10);
    spawnBurstParticles(state.cannonX, CANNON_Y - 30, '#fef08a', 26, 90, 320, 4, 9);
    spawnPopup(state.cannonX, CANNON_Y - 96, '⚡ GOLDEN TITAN!!', '#fef08a', 1.38);
    pushBanner('⚡ GOLDEN TITAN UNLEASHED!', 'gold');
    SFX.titanLaunch();
    hapticHeavy();

    advanceMicroQuest('titan', 1, false);
    updateTitanButtonUI();
    return true;
  }

  function performTitanSlam(titan, atFortress) {
    titan.slamAnim = 1.0;
    state.shake = Math.max(state.shake, atFortress ? 15 : 11);
    state.camZoomPunch = Math.max(state.camZoomPunch, 0.042);
    SFX.titanSlam();
    hapticHeavy();

    const dmg = Math.round(titan.slamDmg * (titan.buffed ? 1.4 : 1.0));
    const rad = titan.slamRadius * (titan.buffed ? 1.18 : 1.0);
    spawnShockwave(titan.x, titan.y - 16, rad, '#fde047', 9);
    spawnBurstParticles(titan.x, titan.y - 16, '#fbbf24', 18, 80, 280, 4, 8);
    spawnPopup(titan.x, titan.y - 58, `TITAN SLAM!! -${dmg}`, '#fef08a', 1.24);

    // AoE bulldoze enemies
    for (let i = state.redUnits.length - 1; i >= 0; i--) {
      const e = state.redUnits[i];
      const d = Math.hypot(e.x - titan.x, e.y - titan.y);
      if (d <= rad) {
        e.hp -= dmg;
        e.hitFlash = 1.0;
        if (e.hp <= 0) {
          onEnemyKilled(e);
          state.redUnits.splice(i, 1);
        } else {
          e.y = Math.max(FORTRESS_IMPACT_Y + 8, e.y - 26);
        }
      }
    }

    if (atFortress) {
      damageFortress(dmg, titan.x, true);
      titan.hp -= Math.max(6, Math.round(titan.maxHp * 0.24));
    }
  }

  // ===== GATE CROSSING & COMBO ENGINE =====
  function registerGateCombo(addedTroops, x, y, tag) {
    state.gateCombo = Math.min(20, state.gateCombo + 1);
    state.gateComboTimer = 3.2;
    state.gateSurgeCount += addedTroops;
    state.gateSurgeTimer = 0.36;
    state.lastSurgeX = x;
    state.lastSurgeY = y;

    addTitanCharge(Math.min(18, 1.4 + addedTroops * 0.42));
    advanceMicroQuest('multiply', addedTroops, false);
    advanceMicroQuest('combo', state.gateCombo, true);

    if (tag) {
      spawnPopup(x, y - 34, tag, '#7dd3fc', 1.22);
    }
  }

  function processUnitGateCross(u, gate) {
    const bit = 1 << (gate.id & 30);
    if (u.passedMask & bit) return false;
    u.passedMask |= bit;

    if (gate.kind === 'mult') {
      const extra = (gate.value - 1) * u.power;
      gate.flash = 1.0;
      gate.scalePunch = 0.24;
      spawnFriendlyPower(u.x, gate.y - 8, extra, u.passedMask);
      const isBig = gate.value >= 5 || extra >= 8;
      SFX.gatePop(isBig);
      hapticLight(state.time);
      spawnBurstParticles(u.x, gate.y, gate.value >= 5 ? '#fde047' : '#38bdf8', isBig ? 9 : 4, 45, 165, 2.5, 5.5);
      registerGateCombo(extra, gate.x, gate.y, gate.value >= 5 && state.gateSurgeTimer <= 0.05 ? `×${gate.value} SURGE!` : null);
      return false;
    }

    if (gate.kind === 'add') {
      if (gate.cooldown <= 0) {
        gate.cooldown = gate.maxCooldown;
        gate.flash = 1.0;
        gate.scalePunch = 0.28;
        spawnFriendlyPower(gate.x, gate.y - 10, gate.value, u.passedMask);
        SFX.gatePop(true);
        hapticMedium();
        spawnShockwave(gate.x, gate.y, 82, '#34d399', 6);
        spawnBurstParticles(gate.x, gate.y, '#6ee7b7', 14, 60, 210, 3, 6.5);
        registerGateCombo(gate.value, gate.x, gate.y, `+${gate.value} SURGE!`);
      }
      return false;
    }

    if (gate.kind === 'minus') {
      if (gate.broken) return false;
      const absorb = Math.min(gate.remaining, u.power);
      gate.remaining -= absorb;
      gate.flash = 1.0;
      gate.scalePunch = 0.16;
      u.power -= absorb;
      u.hp -= absorb;
      SFX.gateHazard();
      spawnBurstParticles(u.x, gate.y, '#f87171', 5, 40, 140, 2.5, 5);
      if (gate.remaining <= 0) {
        gate.broken = true;
        spawnShockwave(gate.x, gate.y, 90, '#38bdf8', 7);
        spawnBurstParticles(gate.x, gate.y, '#fde047', 16, 70, 220, 3.5, 7);
        spawnPopup(gate.x, gate.y - 26, 'GATE SHATTERED! +6!', '#4ade80', 1.2);
        spawnFriendlyPower(gate.x, gate.y - 8, 6, u.passedMask);
        spawnFlyingCoins(gate.x, gate.y, 30, 4);
        hapticMedium();
      }
      return u.power <= 0;
    }

    if (gate.kind === 'div') {
      gate.flash = 1.0;
      gate.scalePunch = 0.14;
      SFX.gateHazard();
      spawnBurstParticles(u.x, gate.y, '#ef4444', 4, 40, 130, 2.5, 4.5);
      if (u.power <= 1) {
        return Math.random() < 0.55;
      }
      u.power = Math.max(1, Math.floor(u.power / 2));
      u.hp = Math.min(u.hp, u.power);
      return false;
    }

    return false;
  }

  // ===== COMBAT, FORTRESS DAMAGE & BREACH =====
  function onEnemyKilled(e) {
    const color = e.kind === 'ram' ? '#fb923c' : (e.kind === 'brute' ? '#f43f5e' : '#ef4444');
    spawnBurstParticles(e.x, e.y, color, e.kind === 'ram' ? 20 : (e.kind === 'brute' ? 11 : 5), 50, 210, 3, 7);
    if (e.kind === 'ram') {
      state.hitStopTimer = Math.max(state.hitStopTimer, 0.042);
      state.shake = Math.max(state.shake, 13);
      spawnShockwave(e.x, e.y, 110, '#fb923c', 8);
      spawnPopup(e.x, e.y - 24, 'SIEGE RAM SMASHED! +$65', '#fde047', 1.22);
      spawnFlyingCoins(e.x, e.y, 65, 7);
      addTitanCharge(18);
      SFX.jackpot();
      hapticHeavy();
    } else if (e.kind === 'brute') {
      spawnPopup(e.x, e.y - 16, '+$18', '#fde047', 0.96);
      spawnFlyingCoins(e.x, e.y, 18, 3);
      addTitanCharge(6);
      SFX.bruteClang();
      hapticLight(state.time);
    } else {
      state.score += 5;
      addTitanCharge(0.8);
      SFX.clashTick();
    }
  }

  function spawnFortressBrick(x, y, count) {
    for (let i = 0; i < count; i++) {
      if (state.bricks.length >= 65) state.bricks.shift();
      state.bricks.push({
        x: x + randRange(-60, 60),
        y: y + randRange(-25, 25),
        vx: randRange(-190, 190),
        vy: randRange(-270, -70),
        w: randRange(14, 26),
        h: randRange(10, 16),
        rot: randRange(0, Math.PI * 2),
        vRot: randRange(-9, 9),
        color: Math.random() < 0.65 ? '#b91c1c' : (Math.random() < 0.5 ? '#7f1d1d' : '#94a3b8'),
        life: randRange(0.8, 1.45),
        maxLife: 1.45,
      });
    }
  }

  function damageFortress(amount, hitX, isTitan) {
    if (state.phase !== 'PLAYING' || state.fortress.collapsed) return;
    const f = state.fortress;
    f.hp = Math.max(0, f.hp - amount);
    f.hitFlash = 1.0;
    f.shakeX = (Math.random() < 0.5 ? -1 : 1) * (isTitan ? 11 : 4.5);
    state.score += Math.round(amount * 8);

    spawnBurstParticles(hitX, FORTRESS_IMPACT_Y, isTitan ? '#fde047' : '#38bdf8', isTitan ? 14 : 4, 45, 190, 2.5, 6);
    if (isTitan || amount >= 4 || Math.random() < 0.28) {
      spawnFortressBrick(hitX, FORTRESS_Y + 18, isTitan ? 6 : 1);
    }
    if (!isTitan) SFX.fortressHit();

    if (f.hp <= 0) {
      triggerVictory();
    }
  }

  function triggerDefenseBreach(enemy) {
    if (state.phase !== 'PLAYING') return;
    if (state.shieldInvulnTimer > 0) return;

    state.shields = Math.max(0, state.shields - 1);
    state.shieldInvulnTimer = 1.25;
    state.shake = 18;
    state.flashAlpha = 0.45;
    state.flashColor = '#ef4444';
    SFX.shieldBreach();
    hapticHeavy();

    spawnShockwave(enemy.x, DEFENSE_LINE_Y, 175, '#ef4444', 10);
    spawnBurstParticles(enemy.x, DEFENSE_LINE_Y, '#fca5a5', 22, 80, 290, 4, 8);

    // Vaporize enemies within 165px so a clustered wave never double-drains shields unfairly
    for (let i = state.redUnits.length - 1; i >= 0; i--) {
      const e = state.redUnits[i];
      if (e.y >= DEFENSE_LINE_Y - 165) {
        spawnBurstParticles(e.x, e.y, '#ef4444', 6, 40, 140, 3, 5);
        state.redUnits.splice(i, 1);
      }
    }

    if (state.shields <= 0) {
      triggerDefeat();
    } else {
      pushBanner(`🛡️ LINE BREACHED! ${state.shields} SHIELD${state.shields === 1 ? '' : 'S'} LEFT!`, 'danger');
      spawnPopup(enemy.x, DEFENSE_LINE_Y - 40, 'SHIELD -1!', '#fca5a5', 1.3);
      updateHudUI();
    }
  }

  // ===== VICTORY, ROULETTE & NEAR-MISS DEFEAT =====
  function triggerVictory() {
    if (state.phase !== 'PLAYING') return;
    state.phase = 'VICTORY_CELEB';
    state.fortress.collapsed = true;
    state.fortress.hp = 0;
    state.slowMoTimer = 0.55;
    state.hitStopTimer = 0.045;
    state.celebTimer = 1.35;
    state.shake = 24;
    state.camZoomPunch = 0.09;
    state.flashAlpha = 0.46;
    state.flashColor = '#fef08a';

    // Massive brick shatter explosion!
    spawnFortressBrick(CANVAS_W * 0.5, FORTRESS_Y, 42);
    spawnShockwave(CANVAS_W * 0.5, FORTRESS_Y, 260, '#fde047', 12);
    spawnShockwave(CANVAS_W * 0.5, FORTRESS_Y, 190, '#f97316', 9);
    spawnBurstParticles(CANVAS_W * 0.5, FORTRESS_Y, '#fde047', 45, 90, 390, 4, 10);
    spawnBurstParticles(CANVAS_W * 0.5, FORTRESS_Y, '#ef4444', 32, 80, 340, 4, 9);
    spawnPopup(CANVAS_W * 0.5, FORTRESS_Y + 45, '🏰 FORTRESS SHATTERED!!', '#fef08a', 1.48);

    // Clear surviving red enemies in celebration
    for (let i = 0; i < state.redUnits.length; i++) {
      spawnBurstParticles(state.redUnits[i].x, state.redUnits[i].y, '#f97316', 5, 40, 140, 3, 5);
    }
    state.redUnits = [];
    state.mortarWarnings = [];

    const baseLoot = Math.round((135 + state.stage * 85) * (state.isBossStage ? 2.15 : 1.0));
    state.rouletteBaseLoot = baseLoot;
    spawnFlyingCoins(CANVAS_W * 0.5, FORTRESS_Y + 12, baseLoot, 22);

    SFX.jackpot();
    hapticHeavy();

    // Update Best Stage & Score
    if (state.stage + 1 > cloudState.bestStage) {
      cloudState.bestStage = state.stage + 1;
    }
    state.score += state.stage * 500 + state.peakSwarmPower * 4;
    if (state.score > cloudState.bestScore) {
      cloudState.bestScore = state.score;
    }

    // Highlight YOUR clear in gold in [SERVER] live ticker!
    const swarmDisplay = Math.max(12, state.peakSwarmPower);
    setServerTicker(`👑 [SERVER] YOU crushed Stage ${state.stage} Fortress with ${swarmDisplay}x Swarm!`, true);

    advanceMicroQuest('fortress', 1, false);
    if (state.isBossStage) {
      advanceMicroQuest('boss', 1, false);
    }

    saveCloudState();
    submitScoreToLeaderboard(state.score);
  }

  function openVictoryModal() {
    state.phase = 'VICTORY_MODAL';
    state.rouletteActive = true;
    state.rouletteLocked = false;
    state.rouletteElapsed = 0;
    state.roulettePos = 0.08;
    state.rouletteDir = 1;
    state.rouletteLastSeg = -1;
    state.rouletteMult = getRouletteMultAt(state.roulettePos);

    if (ui) {
      ui.vicStageBadge.textContent = state.isBossStage
        ? `👑 BOSS STAGE ${state.stage} CONQUERED!`
        : `🏰 STAGE ${state.stage} SHATTERED!`;
      ui.vicTitle.textContent = state.isBossStage ? 'BOSS CITADEL CRUSHED!' : 'FORTRESS CRUSHED!';
      ui.vicSub.textContent = `Peak Swarm ${state.peakSwarmPower} · ${state.fortress.name} Demolished!`;
      ui.vicLootVal.textContent = `+$${state.stageLoot.toLocaleString()}`;
      ui.vicSwarmVal.textContent = `${state.peakSwarmPower}x`;
      ui.vicCashVal.textContent = `$${cloudState.cash.toLocaleString()}`;
      ui.nextRaidBtn.textContent = `⚔️ NEXT RAID (STAGE ${state.stage + 1})`;

      ui.rouletteBox.classList.remove('locked');
      ui.rouletteLockBtn.disabled = false;
      ui.rouletteLockBtn.textContent = '🎰 LOCK BONUS NOW!';
      updateRouletteUI();
      renderShop(ui.vicUpgradeGrid, ui.vicShieldBtn, ui.vicShopCash);
      ui.victoryOverlay.classList.remove('hidden');
    }
  }

  function getRouletteSegIdx(pos) {
    // 7 segments with narrow glowing 5x center
    const edges = [0.145, 0.29, 0.435, 0.565, 0.71, 0.855, 1.01];
    for (let i = 0; i < edges.length; i++) {
      if (pos < edges[i]) return i;
    }
    return 6;
  }

  function getRouletteMultAt(pos) {
    return ROULETTE_SEGMENTS[getRouletteSegIdx(pos)];
  }

  function updateRouletteUI() {
    if (!ui) return;
    ui.rouletteNeedle.style.left = `${(state.roulettePos * 100).toFixed(2)}%`;
    const extra = Math.round(state.rouletteBaseLoot * (state.rouletteMult - 1));
    ui.rouletteMult.textContent = `${state.rouletteMult.toFixed(1)}× (+$${extra})`;
  }

  function lockRouletteBonus() {
    if (!state.rouletteActive || state.rouletteLocked) return;
    state.rouletteActive = false;
    state.rouletteLocked = true;

    const mult = getRouletteMultAt(state.roulettePos);
    state.rouletteMult = mult;
    const bonus = Math.max(25, Math.round(state.rouletteBaseLoot * (mult - 1)));
    spawnFlyingCoins(CANVAS_W * 0.5, 560, bonus, mult >= 3 ? 18 : 10);
    SFX.jackpot();
    hapticHeavy();

    if (ui) {
      ui.rouletteBox.classList.add('locked');
      ui.rouletteLockBtn.disabled = true;
      ui.rouletteLockBtn.textContent = `🎉 LOCKED ${mult.toFixed(1)}× BONUS (+$${bonus})!`;
      ui.vicLootVal.textContent = `+$${state.stageLoot.toLocaleString()}`;
      ui.vicCashVal.textContent = `$${cloudState.cash.toLocaleString()}`;
      renderShop(ui.vicUpgradeGrid, ui.vicShieldBtn, ui.vicShopCash);
    }
    saveCloudState();
  }

  function triggerDefeat() {
    if (state.phase !== 'PLAYING') return;
    state.phase = 'DEFEAT_CELEB';
    state.slowMoTimer = 0.42;
    state.celebTimer = 0.9;
    state.shake = 22;
    state.flashAlpha = 0.5;
    state.flashColor = '#dc2626';
    SFX.defeat();
    hapticHeavy();

    if (state.score > cloudState.bestScore) {
      cloudState.bestScore = state.score;
    }
    saveCloudState();
    submitScoreToLeaderboard(state.score);
  }

  function openDefeatModal() {
    state.phase = 'DEFEAT_MODAL';
    const remPct = clamp(Math.ceil((state.fortress.hp / Math.max(1, state.fortress.maxHp)) * 100), 1, 100);
    if (ui) {
      ui.defStageBadge.textContent = `💥 STAGE ${state.stage} BREACHED`;
      ui.nmHeadline.textContent = `🔥 SO CLOSE! FORTRESS AT ${remPct}% HP!`;
      ui.nmHpFill.style.width = `${remPct}%`;
      ui.defLootVal.textContent = `+$${state.stageLoot.toLocaleString()}`;
      ui.defSwarmVal.textContent = `${state.peakSwarmPower}x`;
      ui.defCashVal.textContent = `$${cloudState.cash.toLocaleString()}`;
      renderShop(ui.defUpgradeGrid, ui.defShieldBtn, ui.defShopCash);
      ui.defeatOverlay.classList.remove('hidden');
    }
  }

  // ===== UPGRADE SHOP (3 CORE CARDS + SHIELD REPAIR) =====
  function getShieldRepairCost() {
    if (state.shields < MAX_SHIELDS) return 90 + (state.stage - 1) * 20;
    return 180 + (state.stage - 1) * 35; // Overcharge +1 Shield up to 4
  }

  function renderShop(gridEl, shieldBtnEl, cashLabelEl) {
    if (!gridEl) return;
    if (cashLabelEl) cashLabelEl.textContent = `🪙 $${cloudState.cash.toLocaleString()}`;
    if (ui?.vicCashVal) ui.vicCashVal.textContent = `$${cloudState.cash.toLocaleString()}`;
    if (ui?.defCashVal) ui.defCashVal.textContent = `$${cloudState.cash.toLocaleString()}`;

    gridEl.innerHTML = '';
    for (let i = 0; i < UPGRADE_DEFS.length; i++) {
      const def = UPGRADE_DEFS[i];
      const lv = cloudState[def.key] || 1;
      const isMax = lv >= def.maxLv;
      const cost = isMax ? 0 : def.costs[lv - 1];
      const canBuy = !isMax && cloudState.cash >= cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `upg-card${isMax ? ' maxed' : ''}${canBuy ? ' can-buy' : ''}`;
      btn.disabled = !canBuy;
      btn.innerHTML = `
        <span class="upg-ico">${def.icon}</span>
        <span class="upg-name">${def.name}</span>
        <span class="upg-lv">LV ${lv}/${def.maxLv}</span>
        <span class="upg-desc">${def.desc(lv)}</span>
        <span class="upg-cost">${isMax ? 'MAXED' : `$${cost}`}</span>
      `;
      btn.addEventListener('click', () => {
        if (isMax || cloudState.cash < cost) return;
        cloudState.cash -= cost;
        state.displayCash = Math.min(state.displayCash, cloudState.cash);
        cloudState[def.key]++;
        SFX.unlock();
        SFX.buy();
        hapticMedium();
        saveCloudState();
        renderShop(gridEl, shieldBtnEl, cashLabelEl);
        updateHudUI();
      });
      gridEl.appendChild(btn);
    }

    if (shieldBtnEl) {
      const needRepair = state.shields < MAX_SHIELDS;
      const canOvercharge = state.shields >= MAX_SHIELDS && state.shields < MAX_OVERCHARGE_SHIELDS;
      const cost = getShieldRepairCost();
      const canBuyShield = (needRepair || canOvercharge) && cloudState.cash >= cost;
      shieldBtnEl.className = `shield-repair-bar${canBuyShield ? ' can-buy' : ''}`;
      shieldBtnEl.disabled = !canBuyShield;

      if (needRepair) {
        shieldBtnEl.innerHTML = `
          <span>🛡️ SHIELD REPAIR (${state.shields}/${MAX_SHIELDS} → FULL)</span>
          <span class="shield-cost-pill">$${cost}</span>
        `;
      } else if (canOvercharge) {
        shieldBtnEl.innerHTML = `
          <span>🛡️ SHIELD REPAIR / +1 OVERCHARGE (${state.shields}/${MAX_OVERCHARGE_SHIELDS})</span>
          <span class="shield-cost-pill">$${cost}</span>
        `;
      } else {
        shieldBtnEl.innerHTML = `
          <span>🛡️ SHIELDS OVERCHARGED (${state.shields}/${MAX_OVERCHARGE_SHIELDS})</span>
          <span class="shield-cost-pill">MAX</span>
        `;
      }

      shieldBtnEl.onclick = () => {
        if (!canBuyShield) return;
        cloudState.cash -= cost;
        state.displayCash = Math.min(state.displayCash, cloudState.cash);
        if (state.shields < MAX_SHIELDS) {
          state.shields = MAX_SHIELDS;
        } else if (state.shields < MAX_OVERCHARGE_SHIELDS) {
          state.shields++;
        }
        SFX.unlock();
        SFX.buy();
        hapticMedium();
        saveCloudState();
        renderShop(gridEl, shieldBtnEl, cashLabelEl);
        updateHudUI();
      };
    }
  }

  // ===== CLOUD SAVE & GLOBAL LEADERBOARD =====
  async function loadCloudAndLeaderboard() {
    try {
      const res = await window.lib?.getUserGameState?.();
      const d = res?.state && typeof res.state === 'object' ? res.state : (res && typeof res === 'object' ? res : null);
      if (d) {
        if (typeof d.cash === 'number') cloudState.cash = Math.max(0, Math.floor(d.cash));
        if (typeof d.bestStage === 'number') cloudState.bestStage = Math.max(1, Math.floor(d.bestStage));
        if (typeof d.bestScore === 'number') cloudState.bestScore = Math.max(0, Math.floor(d.bestScore));
        if (typeof d.fireRateLv === 'number') cloudState.fireRateLv = clamp(Math.floor(d.fireRateLv), 1, 6);
        if (typeof d.titanPowerLv === 'number') cloudState.titanPowerLv = clamp(Math.floor(d.titanPowerLv), 1, 6);
        if (typeof d.gateLuckLv === 'number') cloudState.gateLuckLv = clamp(Math.floor(d.gateLuckLv), 1, 6);
        if (typeof d.soundOn === 'boolean') cloudState.soundOn = d.soundOn;
      }
      state.displayCash = cloudState.cash;
    } catch (_) {}
    await refreshGlobalLeaderboard();
    updateMuteButton();
    updateHudUI();
    syncBgmPlayback();
  }

  function saveCloudState() {
    try {
      window.lib?.saveUserGameState?.({
        cash: cloudState.cash,
        bestStage: cloudState.bestStage,
        bestScore: cloudState.bestScore,
        fireRateLv: cloudState.fireRateLv,
        titanPowerLv: cloudState.titanPowerLv,
        gateLuckLv: cloudState.gateLuckLv,
        soundOn: cloudState.soundOn,
      });
    } catch (_) {}
  }

  async function submitScoreToLeaderboard(score) {
    try {
      if (score > 0) {
        await window.lib?.addPlayerScoreToLeaderboard?.(Math.floor(score));
      }
    } catch (_) {}
    await refreshGlobalLeaderboard();
  }

  async function refreshGlobalLeaderboard() {
    try {
      const res = await window.lib?.getTopNEntriesFromLeaderboard?.(5);
      const entries = Array.isArray(res) ? res : (Array.isArray(res?.entries) ? res.entries : []);
      state.globalLeaderboard = entries.slice(0, 5);
    } catch (_) {}
  }

  function renderLeaderboardModal() {
    if (!ui?.globalLbList) return;
    ui.lbMyBest.textContent = `YOUR BEST: STAGE ${cloudState.bestStage} · SCORE ${cloudState.bestScore.toLocaleString()}`;
    ui.globalLbList.innerHTML = '';

    const entries = state.globalLeaderboard;
    if (!entries || entries.length === 0) {
      const fallback = [
        { name: 'Alex_07', score: 18450 },
        { name: 'Luna_99', score: 14200 },
        { name: 'KaiRush', score: 9850 },
        { name: 'YOU', score: Math.max(cloudState.bestScore, state.score), isMe: true },
      ].sort((a, b) => b.score - a.score);
      for (let i = 0; i < fallback.length; i++) {
        const e = fallback[i];
        const row = document.createElement('div');
        row.className = `lb-row${e.isMe ? ' me' : ''}`;
        row.innerHTML = `<span>#${i + 1} ${e.name}</span><span>${e.score.toLocaleString()}</span>`;
        ui.globalLbList.appendChild(row);
      }
      return;
    }

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const name = e.username || e.playerName || e.name || `Raider ${i + 1}`;
      const score = Number(e.score || 0);
      const isMe = Boolean(e.isCurrentUser || e.isMe);
      const row = document.createElement('div');
      row.className = `lb-row${isMe ? ' me' : ''}`;
      row.innerHTML = `<span>#${i + 1} ${name}</span><span>${score.toLocaleString()}</span>`;
      ui.globalLbList.appendChild(row);
    }
  }

  // ===== SIMULATION TICK (60FPS, dt <= 0.05) =====
  function handleKeyboardInput(dt) {
    if (state.phase !== 'PLAYING') return;
    let dir = 0;
    if (state.keys['ArrowLeft'] || state.keys['KeyA']) dir -= 1;
    if (state.keys['ArrowRight'] || state.keys['KeyD']) dir += 1;
    if (dir !== 0) {
      state.cannonTargetX = clamp(state.cannonTargetX + dir * 480 * dt, CANNON_MIN_X, CANNON_MAX_X);
      state.hasMovedCannon = true;
    }
    const keyRapid = Boolean(state.keys['ArrowUp'] || state.keys['KeyW'] || state.keys['ShiftLeft'] || state.keys['ShiftRight']);
    state.isHoldingFire = state.pointerActive || keyRapid;
  }

  function updateCannon(simDt) {
    const prevX = state.cannonX;
    const lerpT = 1 - Math.exp(-20 * simDt);
    state.cannonX = clamp(state.cannonX + (state.cannonTargetX - state.cannonX) * lerpT, CANNON_MIN_X, CANNON_MAX_X);
    state.cannonWheelAngle += (state.cannonX - prevX) * 0.09;
    state.cannonRecoil = Math.max(0, state.cannonRecoil - simDt * 7.5);
    state.muzzleFlash = Math.max(0, state.muzzleFlash - simDt * 12);

    const cfg = getCfg();
    const baseRate = (4.4 + (cloudState.fireRateLv - 1) * 1.15) * clamp(cfg.fireRateMultiplier, 0.5, 2.2);
    const rapidMult = state.isHoldingFire ? 2.0 : 1.0;
    const furyMult = state.furyBoostActive ? 1.25 : 1.0;
    const rate = baseRate * rapidMult * furyMult;
    const interval = 1 / Math.max(1, rate);

    state.fireAccum += simDt;
    let shots = 0;
    while (state.fireAccum >= interval && shots < 4) {
      state.fireAccum -= interval;
      shots++;
      state.shotCounter++;
      state.cannonRecoil = 1.0;
      state.muzzleFlash = 1.0;

      // Twin-shot bonus cadence at higher Fire Rate upgrades or Fury Boost
      const twin = (cloudState.fireRateLv >= 3 && state.shotCounter % 4 === 0) || (state.furyBoostActive && state.shotCounter % 5 === 0);
      if (twin) {
        spawnFriendlyPower(state.cannonX - 16, CANNON_Y - 42, 1, 0);
        spawnFriendlyPower(state.cannonX + 16, CANNON_Y - 42, 1, 0);
      } else {
        spawnFriendlyPower(state.cannonX, CANNON_Y - 44, 1, 0);
      }
      addTitanCharge(0.65);
      SFX.cannonShot(state.isHoldingFire);
    }
  }

  function updateGatesAndBarriers(simDt) {
    for (let i = 0; i < state.gates.length; i++) {
      const g = state.gates[i];
      if (g.broken) continue;
      if (g.vx !== 0) {
        g.x += g.vx * simDt;
        if (g.x < g.minX) {
          g.x = g.minX;
          g.vx = Math.abs(g.vx);
        } else if (g.x > g.maxX) {
          g.x = g.maxX;
          g.vx = -Math.abs(g.vx);
        }
      }
      if (g.cooldown > 0) g.cooldown = Math.max(0, g.cooldown - simDt);
      if (g.flash > 0) g.flash = Math.max(0, g.flash - simDt * 4.5);
      if (g.scalePunch > 0) g.scalePunch = Math.max(0, g.scalePunch - simDt * 2.2);
    }

    for (let i = 0; i < state.barriers.length; i++) {
      const b = state.barriers[i];
      if (b.vx !== 0) {
        b.x += b.vx * simDt;
        if (b.x < b.minX) {
          b.x = b.minX;
          b.vx = Math.abs(b.vx);
        } else if (b.x > b.maxX) {
          b.x = b.maxX;
          b.vx = -Math.abs(b.vx);
        }
      }
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - simDt * 5);
    }
  }

  function updateFortressSpawners(simDt) {
    const f = state.fortress;
    if (f.collapsed) return;

    f.hitFlash = Math.max(0, f.hitFlash - simDt * 6);
    f.shakeX *= Math.pow(0.001, simDt);
    f.displayHp += (f.hp - f.displayHp) * Math.min(1, simDt * 12);
    for (let d = 0; d < 3; d++) {
      f.doorFlash[d] = Math.max(0, f.doorFlash[d] - simDt * 2.5);
    }

    const cfg = getCfg();
    const speedFactor = clamp(cfg.enemyWaveSpeed, 0.6, 1.8);
    f.waveTimer -= simDt * speedFactor;
    if (f.waveTimer <= 0) {
      spawnEnemyWave();
      const baseCd = state.stage === 1 ? 3.15 : Math.max(1.75, 2.85 - (state.stage - 2) * 0.14);
      f.waveTimer = baseCd;
    }

    // Timed Boss Siege Rams on Stage 2+
    if (state.stage >= 2) {
      f.ramTimer -= simDt * speedFactor;
      if (f.ramTimer <= 0) {
        const ramX = randRange(LANE_LEFT + 95, LANE_RIGHT - 95);
        f.doorFlash[1] = 1.0;
        spawnRedEnemy('ram', ramX, FORTRESS_IMPACT_Y + 14);
        f.ramTimer = Math.max(8.0, 12.5 - state.stage * 0.45);
      }
    }

    // Stage 3+ Boss Cannon telegraphed mortar strikes
    if (state.isBossStage) {
      f.bossShotTimer -= simDt;
      if (f.bossShotTimer <= 0) {
        f.bossShotTimer = Math.max(4.8, 7.2 - state.stage * 0.2);
        const tx = clamp(state.cannonX + randRange(-110, 110), LANE_LEFT + 70, LANE_RIGHT - 70);
        const ty = randRange(540, 860);
        state.mortarWarnings.push({
          x: tx,
          y: ty,
          r: 68,
          timer: 1.35,
          maxTimer: 1.35,
        });
      }
    }

    // Resolve mortar warnings
    for (let i = state.mortarWarnings.length - 1; i >= 0; i--) {
      const m = state.mortarWarnings[i];
      m.timer -= simDt;
      if (m.timer <= 0) {
        spawnShockwave(m.x, m.y, m.r * 1.25, '#ef4444', 8);
        spawnBurstParticles(m.x, m.y, '#f97316', 16, 60, 220, 3.5, 7);
        state.shake = Math.max(state.shake, 9);
        SFX.gateHazard();
        for (let j = state.blueUnits.length - 1; j >= 0; j--) {
          const u = state.blueUnits[j];
          if (Math.hypot(u.x - m.x, u.y - m.y) <= m.r) {
            u.hp -= 2;
            u.power = Math.min(u.power, u.hp);
            if (u.hp <= 0) state.blueUnits.splice(j, 1);
          }
        }
        state.mortarWarnings.splice(i, 1);
      }
    }
  }

  function updateUnitsAndClashes(simDt) {
    // 1. Rebuild red enemy spatial hash
    for (let i = 0; i < redHashBuckets.length; i++) {
      redHashBuckets[i].length = 0;
    }

    let closestEnemyY = 0;
    for (let i = state.redUnits.length - 1; i >= 0; i--) {
      const e = state.redUnits[i];
      e.hitFlash = Math.max(0, e.hitFlash - simDt * 6);
      e.phase += simDt * 9;

      // Slight weave toward cannon X once past mid-lane
      const pull = e.kind === 'ram' ? 24 : 36;
      if (e.y > 520) {
        const dx = state.cannonX - e.x;
        e.vx += clamp(dx * 0.35, -pull, pull) * simDt;
      }
      e.vx *= Math.pow(0.18, simDt);
      e.x = clamp(e.x + e.vx * simDt, LANE_LEFT + e.r + 4, LANE_RIGHT - e.r - 4);
      e.y += e.vy * simDt;

      if (e.y > closestEnemyY) closestEnemyY = e.y;

      if (e.y >= DEFENSE_LINE_Y) {
        state.redUnits.splice(i, 1);
        triggerDefenseBreach(e);
        if (state.phase !== 'PLAYING') return;
        continue;
      }

      redHashBuckets[hashIdxFor(e.x, e.y)].push(i);
    }

    // Breach proximity danger pulse + 65Hz heartbeat!
    if (closestEnemyY > 835 && state.phase === 'PLAYING') {
      const urgency = clamp((closestEnemyY - 835) / (DEFENSE_LINE_Y - 835), 0, 1);
      state.dangerPulse = Math.max(state.dangerPulse, urgency);
      if (urgency > 0.22) SFX.heartbeat();
    } else {
      state.dangerPulse = Math.max(0, state.dangerPulse - simDt * 2.5);
    }

    // 2. Update Golden Titans
    for (let t = state.titans.length - 1; t >= 0; t--) {
      const titan = state.titans[t];
      titan.age += simDt;
      titan.prevY = titan.y;
      titan.slamAnim = Math.max(0, titan.slamAnim - simDt * 3.8);
      titan.slamCd = Math.max(0, titan.slamCd - simDt);

      const atFortress = titan.y <= FORTRESS_IMPACT_Y + 34;
      if (!atFortress) {
        // Gently funnel toward fortress center near top
        if (titan.y < 460) {
          titan.x += (CANVAS_W * 0.5 - titan.x) * Math.min(1, simDt * 2.2);
        }
        titan.y += titan.vy * simDt;

        // Titan passing positive gate gets SUPER BUFFED!
        for (let gIdx = 0; gIdx < state.gates.length; gIdx++) {
          const g = state.gates[gIdx];
          if (g.broken || (g.kind !== 'mult' && g.kind !== 'add')) continue;
          const bit = 1 << (g.id & 30);
          if ((titan.passedMask & bit) === 0 && titan.prevY > g.y && titan.y <= g.y && Math.abs(titan.x - g.x) <= g.w * 0.5 + 18) {
            titan.passedMask |= bit;
            titan.buffed = true;
            g.flash = 1.0;
            g.scalePunch = 0.28;
            SFX.gatePop(true);
            spawnShockwave(titan.x, g.y, 120, '#fde047', 8);
            spawnPopup(titan.x, g.y - 40, '⚡ TITAN SUPERCHARGED!', '#fef08a', 1.25);
          }
        }

        // Check nearby enemies for Hammer Slam
        let enemyInRange = false;
        for (let ei = 0; ei < state.redUnits.length; ei++) {
          const e = state.redUnits[ei];
          if (Math.hypot(e.x - titan.x, e.y - titan.y) <= titan.slamRadius * 0.85) {
            enemyInRange = true;
            break;
          }
        }
        if (enemyInRange && titan.slamCd <= 0) {
          performTitanSlam(titan, false);
          titan.slamCd = 0.56;
        }
      } else {
        titan.y = FORTRESS_IMPACT_Y + 34;
        if (titan.slamCd <= 0) {
          performTitanSlam(titan, true);
          titan.slamCd = 0.48;
          if (state.phase !== 'PLAYING') return;
        }
      }

      if (titan.hp <= 0) {
        spawnBurstParticles(titan.x, titan.y, '#fde047', 22, 60, 240, 4, 8);
        state.titans.splice(t, 1);
      }
    }

    // 3. Update Blue Units + Gate Crossing + Barrier Collision + O(N) Clash
    let swarmPowerSum = 0;
    for (let i = state.blueUnits.length - 1; i >= 0; i--) {
      const u = state.blueUnits[i];
      u.prevY = u.y;
      u.phase += simDt * 13;
      if (u.spawnPop > 0) u.spawnPop = Math.max(0, u.spawnPop - simDt * 5);

      // Gentle steering toward fortress near top or nearby red enemy
      if (u.y < 395) {
        u.vx += clamp((CANVAS_W * 0.5 - u.x) * 2.2, -160, 160) * simDt;
      }

      u.x += u.vx * simDt;
      u.y += u.vy * simDt;
      u.vx *= Math.pow(0.14, simDt);

      // Keep inside bridge rails
      if (u.x < LANE_LEFT + u.r + 3) {
        u.x = LANE_LEFT + u.r + 3;
        u.vx = Math.abs(u.vx) * 0.5;
      } else if (u.x > LANE_RIGHT - u.r - 3) {
        u.x = LANE_RIGHT - u.r - 3;
        u.vx = -Math.abs(u.vx) * 0.5;
      }

      // Check Moving Barriers
      let dead = false;
      for (let bi = 0; bi < state.barriers.length; bi++) {
        const b = state.barriers[bi];
        const halfW = b.w * 0.5 + u.r;
        const halfH = b.h * 0.5 + u.r;
        if (Math.abs(u.x - b.x) < halfW && Math.abs(u.y - b.y) < halfH) {
          b.hitFlash = 0.7;
          if (b.spiked) {
            u.hp -= 1;
            u.power = Math.min(u.power, u.hp);
            spawnBurstParticles(u.x, u.y, '#f87171', 3, 40, 120, 2, 4);
            if (u.hp <= 0) {
              dead = true;
              break;
            }
          }
          // Slide around nearest edge
          if (u.x < b.x) u.x = b.x - halfW - 1;
          else u.x = b.x + halfW + 1;
          u.y = Math.max(u.y, b.y + halfH * 0.4);
        }
      }
      if (dead) {
        state.blueUnits.splice(i, 1);
        continue;
      }

      // Check Multiplier / Hazard Gates
      for (let gi = 0; gi < state.gates.length; gi++) {
        const g = state.gates[gi];
        if (g.broken) continue;
        if (u.prevY >= g.y && u.y < g.y && Math.abs(u.x - g.x) <= g.w * 0.5 + 4) {
          if (processUnitGateCross(u, g)) {
            dead = true;
            break;
          }
        }
      }
      if (dead) {
        state.blueUnits.splice(i, 1);
        continue;
      }

      // Check Fortress Impact
      if (u.y <= FORTRESS_IMPACT_Y) {
        const dmg = u.power;
        state.blueUnits.splice(i, 1);
        damageFortress(dmg, u.x, false);
        if (state.phase !== 'PLAYING') return;
        continue;
      }

      // Spatial Hash Enemy Clash
      const cx = clamp(Math.floor((u.x - LANE_LEFT) / HASH_CELL_W), 0, HASH_COLS - 1);
      const cy = clamp(Math.floor((u.y - LANE_TOP) / HASH_CELL_H), 0, HASH_ROWS - 1);
      let collided = false;
      for (let oy = -1; oy <= 1 && !collided; oy++) {
        const ny = cy + oy;
        if (ny < 0 || ny >= HASH_ROWS) continue;
        for (let ox = -1; ox <= 1 && !collided; ox++) {
          const nx = cx + ox;
          if (nx < 0 || nx >= HASH_COLS) continue;
          const bucket = redHashBuckets[ny * HASH_COLS + nx];
          for (let k = 0; k < bucket.length; k++) {
            const eIdx = bucket[k];
            const e = state.redUnits[eIdx];
            if (!e || e.hp <= 0) continue;
            const dx = e.x - u.x;
            const dy = e.y - u.y;
            const distSq = dx * dx + dy * dy;
            const hitR = u.r + e.r + 2;
            if (distSq <= hitR * hitR) {
              const trade = Math.min(u.power, e.hp);
              e.hp -= trade;
              e.hitFlash = 1.0;
              u.power -= trade;
              u.hp -= trade;
              spawnBurstParticles((u.x + e.x) * 0.5, (u.y + e.y) * 0.5, '#93c5fd', 3, 40, 130, 2, 4.5);
              if (e.hp <= 0) {
                onEnemyKilled(e);
              }
              if (u.power <= 0) {
                collided = true;
                break;
              }
            } else if (distSq < 4900) {
              // Gentle homing toward nearby enemies
              u.vx += clamp(dx * 3.5, -130, 130) * simDt;
            }
          }
        }
      }

      if (u.power <= 0) {
        state.blueUnits.splice(i, 1);
        continue;
      }

      swarmPowerSum += u.power;
    }

    // Purge dead enemies cleanly
    for (let i = state.redUnits.length - 1; i >= 0; i--) {
      if (state.redUnits[i].hp <= 0) {
        state.redUnits.splice(i, 1);
      }
    }

    state.activeSwarmPower = swarmPowerSum;
    if (swarmPowerSum > state.peakSwarmPower) {
      state.peakSwarmPower = swarmPowerSum;
    }
  }

  function updateFxAndTimers(dt, simDt) {
    // Camera spring zoom & shake
    const k = 140;
    const damp = 14;
    const force = -k * state.camZoomPunch - damp * state.camZoomVel;
    state.camZoomVel += force * dt;
    state.camZoomPunch += state.camZoomVel * dt;
    state.camZoom = 1.0 + state.camZoomPunch;

    state.shake *= Math.pow(0.002, dt);
    if (state.shake < 0.25) state.shake = 0;
    state.flashAlpha = Math.max(0, state.flashAlpha - dt * 2.2);

    if (state.shieldInvulnTimer > 0) {
      state.shieldInvulnTimer = Math.max(0, state.shieldInvulnTimer - dt);
    }

    // Gate Surge floating stamp aggregator
    if (state.gateSurgeTimer > 0) {
      state.gateSurgeTimer -= dt;
      if (state.gateSurgeTimer <= 0 && state.gateSurgeCount >= 4) {
        spawnPopup(state.lastSurgeX, state.lastSurgeY - 22, `+${state.gateSurgeCount}!`, '#7dd3fc', state.gateSurgeCount >= 25 ? 1.32 : 1.08);
        state.gateSurgeCount = 0;
      }
    }

    if (state.gateComboTimer > 0) {
      state.gateComboTimer -= dt;
      if (state.gateComboTimer <= 0) state.gateCombo = 0;
    }

    // 20s Cycling Micro-Quest countdown
    if (state.questFlashTimer > 0) {
      state.questFlashTimer = Math.max(0, state.questFlashTimer - dt);
    }
    if (state.phase === 'PLAYING' && state.activeQuest) {
      state.questTimer -= dt;
      if (state.questTimer <= 0) {
        startMicroQuest(state.questIdx + 1);
      }
    }

    // [SERVER] Live Raid Ticker rotation
    if (state.tickerIsYouTimer > 0) {
      state.tickerIsYouTimer -= dt;
      if (state.tickerIsYouTimer <= 0) {
        state.tickerIdx = (state.tickerIdx + 1) % SERVER_FEED_TEMPLATES.length;
        setServerTicker(SERVER_FEED_TEMPLATES[state.tickerIdx], false);
      }
    } else {
      state.tickerTimer -= dt;
      if (state.tickerTimer <= 0) {
        state.tickerTimer = 6.5;
        state.tickerIdx = (state.tickerIdx + 1) % SERVER_FEED_TEMPLATES.length;
        setServerTicker(SERVER_FEED_TEMPLATES[state.tickerIdx], false);
      }
    }

    // Clouds drift
    for (let i = 0; i < state.clouds.length; i++) {
      const c = state.clouds[i];
      c.x += c.speed * dt;
      if (c.x - c.w > CANVAS_W) c.x = -c.w;
    }

    // Tumbling Fortress Bricks
    for (let i = state.bricks.length - 1; i >= 0; i--) {
      const br = state.bricks[i];
      br.life -= dt;
      br.vy += 680 * dt;
      br.x += br.vx * dt;
      br.y += br.vy * dt;
      br.rot += br.vRot * dt;
      if (br.life <= 0) state.bricks.splice(i, 1);
    }

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= simDt;
      p.vy += p.gravity * simDt;
      p.x += p.vx * simDt;
      p.y += p.vy * simDt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    // Shockwaves
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.life -= dt;
      const u = 1 - Math.max(0, sw.life / sw.maxLife);
      sw.r = 14 + (sw.maxR - 14) * (1 - Math.pow(1 - u, 3));
      if (sw.life <= 0) state.shockwaves.splice(i, 1);
    }

    // Floating Popups
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      pop.vy *= Math.pow(0.18, dt);
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    // Flying Coins arcing into top-left $CASH pill (rolling displayCash + scale(1.26) bounce!)
    for (let i = state.flyingCoins.length - 1; i >= 0; i--) {
      const fc = state.flyingCoins[i];
      fc.age += dt;
      if (fc.age >= fc.dur) {
        state.displayCash = Math.min(cloudState.cash, state.displayCash + fc.value);
        state.cashPillScale = 1.26;
        SFX.coinArrive();
        hapticLight(state.time);
        for (let k = 0; k < 4; k++) {
          if (state.hudSparks.length < 36) {
            const ang = Math.random() * Math.PI * 2;
            const spd = randRange(35, 115);
            state.hudSparks.push({
              x: HUD_COIN_TARGET_X,
              y: HUD_COIN_TARGET_Y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              size: randRange(3, 5.5),
              life: 0.28,
              maxLife: 0.28,
            });
          }
        }
        state.flyingCoins.splice(i, 1);
      }
    }

    // Smoothly catch up rolling displayCash
    if (state.flyingCoins.length === 0 && Math.abs(cloudState.cash - state.displayCash) > 0.5) {
      state.displayCash += (cloudState.cash - state.displayCash) * Math.min(1, dt * 14);
      if (Math.abs(cloudState.cash - state.displayCash) < 0.8) state.displayCash = cloudState.cash;
    }

    // Spring back cashPillScale from 1.26 -> 1.0
    if (state.cashPillScale > 1.001) {
      state.cashPillScale += (1.0 - state.cashPillScale) * Math.min(1, dt * 16);
    } else {
      state.cashPillScale = 1.0;
    }

    // HUD Sparks
    for (let i = state.hudSparks.length - 1; i >= 0; i--) {
      const sp = state.hudSparks[i];
      sp.life -= dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.life <= 0) state.hudSparks.splice(i, 1);
    }

    // Victory 1.5s Near-Miss Roulette Needle
    if (state.phase === 'VICTORY_MODAL' && state.rouletteActive && !state.rouletteLocked) {
      state.rouletteElapsed += dt;
      const speed = state.rouletteElapsed > 1.05 ? 1.15 : 2.15;
      state.roulettePos += state.rouletteDir * speed * dt;
      if (state.roulettePos >= 0.96) {
        state.roulettePos = 0.96;
        state.rouletteDir = -1;
      } else if (state.roulettePos <= 0.04) {
        state.roulettePos = 0.04;
        state.rouletteDir = 1;
      }
      const seg = getRouletteSegIdx(state.roulettePos);
      state.rouletteMult = ROULETTE_SEGMENTS[seg];
      if (seg !== state.rouletteLastSeg) {
        state.rouletteLastSeg = seg;
        SFX.rouletteTick(state.rouletteMult);
      }
      updateRouletteUI();
      if (state.rouletteElapsed >= 1.5) {
        lockRouletteBonus();
      }
    }
  }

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
      simDt = dt * 0.35;
    }

    if (state.phase === 'PLAYING') {
      state.stageTime += simDt;
      handleKeyboardInput(dt);
      updateCannon(simDt);
      updateGatesAndBarriers(simDt);
      updateFortressSpawners(simDt);
      updateUnitsAndClashes(simDt);
    } else if (state.phase === 'VICTORY_CELEB') {
      state.celebTimer -= dt;
      if (state.celebTimer <= 0) {
        openVictoryModal();
      }
    } else if (state.phase === 'DEFEAT_CELEB') {
      state.celebTimer -= dt;
      if (state.celebTimer <= 0) {
        openDefeatModal();
      }
    }

    updateFxAndTimers(dt, simDt);

    // Throttled DOM HUD updates (15Hz) + instant pill bounce transform
    if (ui?.cashPill) {
      ui.cashPill.style.transform = `scale(${state.cashPillScale.toFixed(3)})`;
      ui.cashPill.classList.toggle('pop', state.cashPillScale > 1.06);
      ui.cashVal.textContent = `$${Math.round(state.displayCash).toLocaleString()}`;
    }

    state.hudAccum += dt;
    if (state.hudAccum >= 0.065) {
      state.hudAccum = 0;
      updateHudUI();
      updateTitanButtonUI();
    }
  }

  // ===== HUD DOM SYNC =====
  function updateMuteButton() {
    if (!ui?.muteBtn) return;
    ui.muteBtn.textContent = cloudState.soundOn ? '🔊' : '🔇';
  }

  function updateHudUI() {
    if (!ui) return;
    ui.stageLbl.textContent = `STAGE ${state.stage}`;
    ui.bossTag.classList.toggle('hidden', !state.isBossStage);
    ui.bestVal.textContent = `STG ${cloudState.bestStage}`;

    let sIcons = '';
    for (let i = 0; i < Math.max(0, state.shields); i++) sIcons += '🛡️';
    if (!sIcons) sIcons = '💔';
    ui.shieldIcons.textContent = sIcons;
    ui.shieldPill.classList.toggle('danger', state.shields <= 1);

    ui.swarmVal.textContent = String(state.activeSwarmPower);
    ui.rapidChip.classList.toggle('active', state.isHoldingFire && state.phase === 'PLAYING');
    ui.furyChip.classList.toggle('hidden', !state.furyBoostActive);
    ui.slideHint.classList.toggle('faded', state.hasMovedCannon);

    if (state.gateCombo >= 2 && state.gateComboTimer > 0) {
      ui.comboPill.classList.remove('hidden');
      ui.comboPill.classList.toggle('mega', state.gateCombo >= 5);
      ui.comboText.textContent = `⚡ ${state.gateCombo}× GATE COMBO!`;
    } else {
      ui.comboPill.classList.add('hidden');
    }

    updateQuestBarUI();
  }

  function updateTitanButtonUI() {
    if (!ui?.titanBtn) return;
    const pct = Math.floor(clamp(state.titanCharge, 0, 100));
    const ready = pct >= 100 && state.phase === 'PLAYING';
    ui.titanBtn.classList.toggle('ready', ready);
    ui.titanFill.style.width = `${pct}%`;
    if (ready) {
      ui.titanTitle.textContent = '⚡ LAUNCH TITAN!';
      ui.titanSub.textContent = 'READY · [SPACE]';
    } else {
      ui.titanTitle.textContent = '⚡ GOLDEN TITAN';
      ui.titanSub.textContent = `${pct}% CHARGING`;
    }
  }

  // ===== CANVAS RENDERING (SUNLIT ROYAL-BLUE / STONE BRIDGE) =====
  function drawBackgroundAndBridge(now) {
    // Sunlit azure sky & shimmering canyon waters
    const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bgGrad.addColorStop(0, '#0284c7');
    bgGrad.addColorStop(0.28, '#38bdf8');
    bgGrad.addColorStop(0.68, '#0ea5e9');
    bgGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Sunlit diagonal rays
    ctx.save();
    ctx.fillStyle = 'rgba(254, 249, 195, 0.08)';
    for (let i = 0; i < 4; i++) {
      const rx = 60 + i * 210 + Math.sin(now * 0.4 + i) * 20;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 85, 0);
      ctx.lineTo(rx - 150, CANVAS_H);
      ctx.lineTo(rx - 235, CANVAS_H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Sparkling water ripples flanking the bridge
    ctx.save();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.25)';
    for (let i = 0; i < 16; i++) {
      const y = ((i * 84 + now * 26) % CANVAS_H);
      const leftX = 12 + (i % 3) * 14;
      const rightX = CANVAS_W - 44 + (i % 3) * 10;
      roundRectPath(ctx, leftX, y, 26, 4, 2);
      ctx.fill();
      roundRectPath(ctx, rightX, (y + 42) % CANVAS_H, 26, 4, 2);
      ctx.fill();
    }
    ctx.restore();

    // Drifting sunlit clouds
    for (let i = 0; i < state.clouds.length; i++) {
      const cl = state.clouds[i];
      ctx.save();
      ctx.globalAlpha = cl.alpha;
      ctx.fillStyle = '#f0f9ff';
      roundRectPath(ctx, cl.x, cl.y, cl.w, cl.h, cl.h * 0.5);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cl.x + cl.w * 0.34, cl.y, cl.h * 0.6, 0, Math.PI * 2);
      ctx.arc(cl.x + cl.w * 0.62, cl.y + 3, cl.h * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Elevated Bridge Drop Shadow
    ctx.fillStyle = 'rgba(7, 25, 58, 0.38)';
    roundRectPath(ctx, LANE_LEFT - 14, LANE_TOP + 12, LANE_W + 28, LANE_BOTTOM - LANE_TOP + 26, 20);
    ctx.fill();

    // Bridge Outer Stone Deck
    const deckGrad = ctx.createLinearGradient(LANE_LEFT, LANE_TOP, LANE_RIGHT, LANE_TOP);
    deckGrad.addColorStop(0, '#cbd5e1');
    deckGrad.addColorStop(0.14, '#e2e8f0');
    deckGrad.addColorStop(0.5, '#f1f5f9');
    deckGrad.addColorStop(0.86, '#e2e8f0');
    deckGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = deckGrad;
    roundRectPath(ctx, LANE_LEFT, LANE_TOP, LANE_W, LANE_BOTTOM - LANE_TOP + 14, 16);
    ctx.fill();

    // Stone Paving Grid Blocks
    ctx.save();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
    ctx.lineWidth = 2;
    for (let y = LANE_TOP + 48; y < LANE_BOTTOM; y += 52) {
      ctx.beginPath();
      ctx.moveTo(LANE_LEFT + 6, y);
      ctx.lineTo(LANE_RIGHT - 6, y);
      ctx.stroke();
    }
    ctx.restore();

    // Royal-Blue Center Carpet Runner
    const runnerW = 248;
    const runnerX = CANVAS_W * 0.5 - runnerW * 0.5;
    const runGrad = ctx.createLinearGradient(runnerX, LANE_TOP, runnerX + runnerW, LANE_TOP);
    runGrad.addColorStop(0, '#1d4ed8');
    runGrad.addColorStop(0.12, '#2563eb');
    runGrad.addColorStop(0.5, '#3b82f6');
    runGrad.addColorStop(0.88, '#2563eb');
    runGrad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = runGrad;
    ctx.fillRect(runnerX, LANE_TOP + 40, runnerW, LANE_BOTTOM - LANE_TOP - 44);

    // Gold trim along royal-blue carpet
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(runnerX - 4, LANE_TOP + 40, 5, LANE_BOTTOM - LANE_TOP - 44);
    ctx.fillRect(runnerX + runnerW - 1, LANE_TOP + 40, 5, LANE_BOTTOM - LANE_TOP - 44);

    // Subtle upward directional energy chevrons on runner
    ctx.save();
    ctx.strokeStyle = 'rgba(191, 219, 254, 0.24)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const scrollOff = (now * 62) % 88;
    for (let cy = LANE_BOTTOM - 40 - scrollOff; cy > LANE_TOP + 75; cy -= 88) {
      ctx.beginPath();
      ctx.moveTo(CANVAS_W * 0.5 - 42, cy + 16);
      ctx.lineTo(CANVAS_W * 0.5, cy);
      ctx.lineTo(CANVAS_W * 0.5 + 42, cy + 16);
      ctx.stroke();
    }
    ctx.restore();

    // Glowing Royal-Blue & Gold Side Rails
    drawBridgeRail(LANE_LEFT - 12, now);
    drawBridgeRail(LANE_RIGHT - 2, now);

    // Defense Line Barrier at y=1030
    const danger = state.dangerPulse;
    const lineGrad = ctx.createLinearGradient(LANE_LEFT, DEFENSE_LINE_Y, LANE_RIGHT, DEFENSE_LINE_Y);
    if (danger > 0.2) {
      lineGrad.addColorStop(0, 'rgba(239, 68, 68, 0.25)');
      lineGrad.addColorStop(0.5, `rgba(248, 113, 113, ${0.7 + 0.3 * Math.sin(now * 16)})`);
      lineGrad.addColorStop(1, 'rgba(239, 68, 68, 0.25)');
    } else {
      lineGrad.addColorStop(0, 'rgba(56, 189, 248, 0.3)');
      lineGrad.addColorStop(0.5, 'rgba(250, 204, 21, 0.85)');
      lineGrad.addColorStop(1, 'rgba(56, 189, 248, 0.3)');
    }
    ctx.fillStyle = lineGrad;
    ctx.fillRect(LANE_LEFT + 6, DEFENSE_LINE_Y - 3, LANE_W - 12, 6);

    // Cannon Horizontal Slide Track Bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    roundRectPath(ctx, CANNON_MIN_X - 20, CANNON_Y + 6, (CANNON_MAX_X - CANNON_MIN_X) + 40, 14, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawBridgeRail(rx, now) {
    const railH = LANE_BOTTOM - LANE_TOP + 24;
    ctx.fillStyle = '#1e3a8a';
    roundRectPath(ctx, rx, LANE_TOP - 4, 14, railH, 7);
    ctx.fill();

    // Glowing cyan energy strip inside rail
    const pulse = 0.65 + 0.35 * Math.sin(now * 4.5);
    ctx.fillStyle = `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
    roundRectPath(ctx, rx + 4, LANE_TOP + 4, 6, railH - 16, 3);
    ctx.fill();

    // Golden rail pylons
    for (let py = LANE_TOP + 12; py <= LANE_BOTTOM + 8; py += 116) {
      ctx.fillStyle = '#f59e0b';
      roundRectPath(ctx, rx - 3, py - 8, 20, 16, 5);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(rx + 1, py - 5, 12, 5);
    }
  }

  function drawFortress(now) {
    const f = state.fortress;
    const fx = CANVAS_W * 0.5 + f.shakeX;
    const hpRatio = clamp(f.hp / Math.max(1, f.maxHp), 0, 1);

    ctx.save();
    ctx.translate(fx, FORTRESS_Y);

    if (f.collapsed) {
      // Smoking rubble foundation after fortress collapse!
      ctx.fillStyle = '#334155';
      roundRectPath(ctx, -270, -14, 540, 56, 12);
      ctx.fill();
      ctx.fillStyle = '#7f1d1d';
      for (let i = -220; i <= 200; i += 44) {
        roundRectPath(ctx, i, -4 + ((i * 7) % 14), 32, 22, 5);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Fortress Main Crimson Stone Keep
    const w = 556;
    const h = 82;
    const flash = f.hitFlash > 0.15;

    // Shadow under keep
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    roundRectPath(ctx, -w * 0.5, -24, w, h + 22, 16);
    ctx.fill();

    // Main stone body
    const wallGrad = ctx.createLinearGradient(0, -34, 0, 52);
    wallGrad.addColorStop(0, flash ? '#ffffff' : (state.isBossStage ? '#991b1b' : '#b91c1c'));
    wallGrad.addColorStop(0.55, flash ? '#fecaca' : '#7f1d1d');
    wallGrad.addColorStop(1, '#450a0a');
    ctx.fillStyle = wallGrad;
    roundRectPath(ctx, -w * 0.5, -36, w, h, 14);
    ctx.fill();

    ctx.strokeStyle = state.isBossStage ? '#fde047' : '#fca5a5';
    ctx.lineWidth = state.isBossStage ? 3.5 : 2.5;
    ctx.stroke();

    // Animated Stone Brick Courses (cracks grow as HP drops!)
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.lineWidth = 2;
    for (let row = -18; row <= 24; row += 18) {
      ctx.beginPath();
      ctx.moveTo(-w * 0.5 + 8, row);
      ctx.lineTo(w * 0.5 - 8, row);
      ctx.stroke();
    }

    // Crenellations / Battlements along top
    ctx.fillStyle = flash ? '#fef2f2' : (state.isBossStage ? '#7f1d1d' : '#991b1b');
    for (let bx = -256; bx <= 228; bx += 52) {
      roundRectPath(ctx, bx, -48, 32, 20, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 3 Spawner Arched Doors (left, center, right)
    const doorOffsets = [-160, 0, 160];
    for (let d = 0; d < 3; d++) {
      const dx = doorOffsets[d];
      const glow = f.doorFlash[d];
      ctx.fillStyle = glow > 0.1 ? `rgba(251, 146, 60, ${0.45 + glow * 0.55})` : '#1c0a0a';
      ctx.beginPath();
      ctx.arc(dx, 20, 22, Math.PI, 0);
      ctx.lineTo(dx + 22, 46);
      ctx.lineTo(dx - 22, 46);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = glow > 0.1 ? '#fde047' : '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Damage cracks across walls when HP < 75%
    if (hpRatio < 0.75) {
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 3;
      const crackCount = hpRatio < 0.35 ? 4 : 2;
      for (let c = 0; c < crackCount; c++) {
        const cx = -180 + c * 120;
        ctx.beginPath();
        ctx.moveTo(cx, -24);
        ctx.lineTo(cx + 12, -4);
        ctx.lineTo(cx - 8, 12);
        ctx.lineTo(cx + 14, 30);
        ctx.stroke();
      }
    }

    // Boss Mounted Cannon Turret on Stage 3+
    if (state.isBossStage) {
      ctx.save();
      ctx.translate(0, -14);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      roundRectPath(ctx, -9, 6, 18, 28, 4);
      ctx.fill();
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Fluttering Crimson Flags on Towers
    const wave = Math.sin(now * 8) * 5;
    for (const side of [-252, 252]) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(side, -36);
      ctx.lineTo(side, -66);
      ctx.stroke();

      ctx.fillStyle = state.isBossStage ? '#f59e0b' : '#ef4444';
      ctx.beginPath();
      ctx.moveTo(side, -66);
      ctx.lineTo(side + 28, -59 + wave);
      ctx.lineTo(side, -51);
      ctx.closePath();
      ctx.fill();
    }

    // Destructible Fortress HP Bar (cleanly at y = FORTRESS_Y - 22 => y ~ 233, well below y=210 HUD!)
    const barW = 340;
    const barH = 26;
    const barX = -barW * 0.5;
    const barY = -30;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    roundRectPath(ctx, barX - 3, barY - 3, barW + 6, barH + 6, 12);
    ctx.fill();

    // White damage lag trail
    const trailRatio = clamp(f.displayHp / Math.max(1, f.maxHp), 0, 1);
    ctx.fillStyle = '#fef08a';
    roundRectPath(ctx, barX, barY, barW * trailRatio, barH, 9);
    ctx.fill();

    // Live Crimson-Orange HP fill
    const hpGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    hpGrad.addColorStop(0, '#ef4444');
    hpGrad.addColorStop(0.6, '#f97316');
    hpGrad.addColorStop(1, '#fbbf24');
    ctx.fillStyle = hpGrad;
    roundRectPath(ctx, barX, barY, barW * hpRatio, barH, 9);
    ctx.fill();

    // Specular highlight bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    roundRectPath(ctx, barX + 3, barY + 2, Math.max(0, barW * hpRatio - 6), 8, 4);
    ctx.fill();

    ctx.font = '900 15px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
    const hpTxt = `${f.name} · ${Math.ceil(f.hp)} / ${f.maxHp}`;
    ctx.strokeText(hpTxt, 0, barY + barH * 0.5 + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(hpTxt, 0, barY + barH * 0.5 + 1);

    ctx.restore();
  }

  function drawGatesAndBarriers(now) {
    // 1. Moving Barriers
    for (let i = 0; i < state.barriers.length; i++) {
      const b = state.barriers[i];
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      roundRectPath(ctx, -b.w * 0.5, -b.h * 0.5 + 5, b.w, b.h, 8);
      ctx.fill();

      const grad = ctx.createLinearGradient(0, -b.h * 0.5, 0, b.h * 0.5);
      grad.addColorStop(0, b.hitFlash > 0.1 ? '#ffffff' : (b.spiked ? '#ef4444' : '#64748b'));
      grad.addColorStop(1, b.spiked ? '#7f1d1d' : '#1e293b');
      ctx.fillStyle = grad;
      roundRectPath(ctx, -b.w * 0.5, -b.h * 0.5, b.w, b.h, 8);
      ctx.fill();
      ctx.strokeStyle = b.spiked ? '#fde047' : '#cbd5e1';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Spikes on bottom face if spiked
      if (b.spiked) {
        ctx.fillStyle = '#fef08a';
        for (let sx = -b.w * 0.42; sx <= b.w * 0.42; sx += 18) {
          ctx.beginPath();
          ctx.moveTo(sx - 6, b.h * 0.5);
          ctx.lineTo(sx, b.h * 0.5 + 10);
          ctx.lineTo(sx + 6, b.h * 0.5);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 2. Multiplier & Hazard Gates
    for (let i = 0; i < state.gates.length; i++) {
      const g = state.gates[i];
      if (g.broken) continue;

      const isMult = g.kind === 'mult';
      const isAdd = g.kind === 'add';
      const isHazard = g.kind === 'minus' || g.kind === 'div';
      const isJackpot = isMult && g.value >= 5;
      const sc = 1 + g.scalePunch;

      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.scale(sc, sc);

      const hw = g.w * 0.5;
      const hh = g.h * 0.5;

      // Glowing Energy Field Curtain
      let fillTop, fillBot, borderCol, label;
      if (isJackpot) {
        fillTop = 'rgba(250, 204, 21, 0.88)';
        fillBot = 'rgba(14, 165, 233, 0.82)';
        borderCol = '#fef08a';
        label = `×${g.value}`;
      } else if (isMult) {
        fillTop = 'rgba(56, 189, 248, 0.86)';
        fillBot = 'rgba(37, 99, 235, 0.84)';
        borderCol = '#bae6fd';
        label = `×${g.value}`;
      } else if (isAdd) {
        const ready = g.cooldown <= 0;
        fillTop = ready ? 'rgba(52, 211, 153, 0.88)' : 'rgba(16, 185, 129, 0.45)';
        fillBot = ready ? 'rgba(5, 150, 105, 0.84)' : 'rgba(6, 95, 70, 0.45)';
        borderCol = ready ? '#a7f3d0' : '#34d399';
        label = `+${g.value}`;
      } else if (g.kind === 'minus') {
        fillTop = 'rgba(239, 68, 68, 0.88)';
        fillBot = 'rgba(153, 27, 27, 0.88)';
        borderCol = '#fecaca';
        label = `-${g.remaining}`;
      } else {
        fillTop = 'rgba(244, 63, 94, 0.88)';
        fillBot = 'rgba(136, 19, 55, 0.88)';
        borderCol = '#fda4af';
        label = `÷${g.value}`;
      }

      // Soft outer glow halo
      ctx.fillStyle = isHazard ? 'rgba(239, 68, 68, 0.24)' : (isJackpot ? 'rgba(250, 204, 21, 0.34)' : 'rgba(56, 189, 248, 0.28)');
      roundRectPath(ctx, -hw - 6, -hh - 6, g.w + 12, g.h + 12, 16);
      ctx.fill();

      const grad = ctx.createLinearGradient(0, -hh, 0, hh);
      grad.addColorStop(0, g.flash > 0.25 ? '#ffffff' : fillTop);
      grad.addColorStop(1, g.flash > 0.25 ? '#fef08a' : fillBot);
      ctx.fillStyle = grad;
      roundRectPath(ctx, -hw, -hh, g.w, g.h, 11);
      ctx.fill();

      // Glossy diagonal specular sweep
      ctx.save();
      roundRectPath(ctx, -hw, -hh, g.w, g.h, 11);
      ctx.clip();
      const sweep = ((now * 140 + g.id * 70) % (g.w + 120)) - hw - 60;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.moveTo(sweep, -hh);
      ctx.lineTo(sweep + 28, -hh);
      ctx.lineTo(sweep + 8, hh);
      ctx.lineTo(sweep - 20, hh);
      ctx.closePath();
      ctx.fill();

      // Recharge bar on +N burst gates
      if (isAdd && g.cooldown > 0) {
        const pct = 1 - g.cooldown / g.maxCooldown;
        ctx.fillStyle = 'rgba(254, 240, 138, 0.82)';
        ctx.fillRect(-hw, hh - 6, g.w * pct, 6);
      }
      ctx.restore();

      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 3;
      roundRectPath(ctx, -hw, -hh, g.w, g.h, 11);
      ctx.stroke();

      // Chunky 3D Gate Side Posts
      for (const sx of [-hw, hw]) {
        ctx.fillStyle = isHazard ? '#450a0a' : '#0f172a';
        roundRectPath(ctx, sx - 8, -hh - 5, 16, g.h + 10, 6);
        ctx.fill();
        ctx.fillStyle = isHazard ? '#f87171' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(sx, -hh - 2, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bold High-Contrast Multiplier Text
      ctx.font = '900 28px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeText(label, 0, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, 0, 1);

      ctx.restore();
    }
  }

  function drawMortarWarnings(now) {
    for (let i = 0; i < state.mortarWarnings.length; i++) {
      const m = state.mortarWarnings[i];
      const u = 1 - clamp(m.timer / m.maxTimer, 0, 1);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.fillStyle = `rgba(239, 68, 68, ${(0.16 + u * 0.34).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, 0, m.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, m.r * u, 0, Math.PI * 2);
      ctx.stroke();

      // Falling mortar shell silhouette
      const dropY = (1 - u) * -280;
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.arc(0, dropY, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(0, dropY - 5, 5 + Math.sin(now * 24) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawUnits(now) {
    // 1. Glossy Blue Mini-Knights & Super Knights
    for (let i = 0; i < state.blueUnits.length; i++) {
      const u = state.blueUnits[i];
      const bob = Math.abs(Math.sin(u.phase)) * (u.isSuper ? 4.5 : 3);
      const pop = 1 + u.spawnPop * 0.25;
      const r = u.r * pop;

      // Ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath();
      ctx.ellipse(u.x, u.y + r * 0.6, r * 0.85, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      const cy = u.y - bob;

      if (u.isSuper) {
        // Super Knight glowing gold-cyan aura!
        ctx.fillStyle = 'rgba(250, 204, 21, 0.36)';
        ctx.beginPath();
        ctx.arc(u.x, cy, r + 6 + Math.sin(now * 10 + u.phase) * 2, 0, Math.PI * 2);
        ctx.fill();

        const g = ctx.createRadialGradient(u.x - r * 0.3, cy - r * 0.35, 2, u.x, cy, r);
        g.addColorStop(0, '#e0f2fe');
        g.addColorStop(0.45, '#38bdf8');
        g.addColorStop(1, '#1d4ed8');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(u.x, cy, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Golden Crown / Helmet Crest
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(u.x - 8, cy - r + 2);
        ctx.lineTo(u.x - 10, cy - r - 8);
        ctx.lineTo(u.x - 3, cy - r - 2);
        ctx.lineTo(u.x, cy - r - 10);
        ctx.lineTo(u.x + 3, cy - r - 2);
        ctx.lineTo(u.x + 10, cy - r - 8);
        ctx.lineTo(u.x + 8, cy - r + 2);
        ctx.closePath();
        ctx.fill();

        // Power badge (5x / 10x / ...)
        ctx.font = '900 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#0f172a';
        ctx.strokeText(`${u.power}×`, u.x, cy + 1);
        ctx.fillStyle = '#fef08a';
        ctx.fillText(`${u.power}×`, u.x, cy + 1);
      } else {
        // Glossy Blue Mini-Knight
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.arc(u.x, cy + 1.5, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(u.x, cy, r * 0.92, 0, Math.PI * 2);
        ctx.fill();

        // Glossy specular shine
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.arc(u.x - r * 0.28, cy - r * 0.3, r * 0.28, 0, Math.PI * 2);
        ctx.fill();

        // Cute white knight visor glint
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(u.x - 4, cy - 2.5, 8, 3);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(u.x - 2.5, cy - 1.8, 2, 1.6);
        ctx.fillRect(u.x + 0.5, cy - 1.8, 2, 1.6);
      }
    }

    // 2. Red Soldiers, Armored Red Brutes & Boss Siege Rams
    for (let i = 0; i < state.redUnits.length; i++) {
      const e = state.redUnits[i];
      const bob = Math.abs(Math.sin(e.phase)) * (e.kind === 'ram' ? 2 : 3.5);
      const cy = e.y - bob;

      // Shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + e.r * 0.62, e.r * 0.9, e.r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      if (e.kind === 'ram') {
        // Armored Boss Siege Ram
        ctx.save();
        ctx.translate(e.x, cy);
        // Warning glow ring
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.75)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, e.r + 7 + Math.sin(now * 12) * 2.5, 0, Math.PI * 2);
        ctx.stroke();

        // Wheels
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-e.r - 4, -12, 8, 24);
        ctx.fillRect(e.r - 4, -12, 8, 24);

        // Armored Ram Body
        ctx.fillStyle = e.hitFlash > 0.2 ? '#ffffff' : '#7f1d1d';
        roundRectPath(ctx, -20, -24, 40, 48, 10);
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Spiked Battering Prow pointing down
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(-14, 20);
        ctx.lineTo(0, 34);
        ctx.lineTo(14, 20);
        ctx.closePath();
        ctx.fill();

        // Mini HP bar above Ram
        const pct = clamp(e.hp / e.maxHp, 0, 1);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        roundRectPath(ctx, -26, -36, 52, 8, 4);
        ctx.fill();
        ctx.fillStyle = '#fb923c';
        roundRectPath(ctx, -25, -35, 50 * pct, 6, 3);
        ctx.fill();
        ctx.restore();
      } else if (e.kind === 'brute') {
        // Armored Red Brute (4 HP)
        ctx.fillStyle = e.hitFlash > 0.2 ? '#ffffff' : '#991b1b';
        ctx.beginPath();
        ctx.arc(e.x, cy, e.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Horns
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(e.x - 10, cy - 8);
        ctx.lineTo(e.x - 17, cy - 18);
        ctx.lineTo(e.x - 4, cy - 12);
        ctx.moveTo(e.x + 10, cy - 8);
        ctx.lineTo(e.x + 17, cy - 18);
        ctx.lineTo(e.x + 4, cy - 12);
        ctx.fill();

        // Angry eyes
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(e.x - 7, cy - 1, 5, 3);
        ctx.fillRect(e.x + 2, cy - 1, 5, 3);

        // Mini 4-pip HP bar
        const pct = clamp(e.hp / e.maxHp, 0, 1);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(e.x - 15, cy - e.r - 9, 30, 5);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(e.x - 14, cy - e.r - 8, 28 * pct, 3);
      } else {
        // Red Soldier
        ctx.fillStyle = '#991b1b';
        ctx.beginPath();
        ctx.arc(e.x, cy + 1.5, e.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = e.hitFlash > 0.2 ? '#ffffff' : '#ef4444';
        ctx.beginPath();
        ctx.arc(e.x, cy, e.r * 0.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.arc(e.x - 2.5, cy - 2.5, 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fef08a';
        ctx.fillRect(e.x - 4, cy + 0.5, 2.5, 2);
        ctx.fillRect(e.x + 1.5, cy + 0.5, 2.5, 2);
      }
    }

    // 3. Golden Titan Champions (titan_hero CDN sprite + procedural fallback!)
    const titanImg = getLoadedSprite('titan_hero');
    for (let i = 0; i < state.titans.length; i++) {
      const t = state.titans[i];
      const stride = Math.sin(t.age * 11) * 4;
      const slamScale = 1 + t.slamAnim * 0.24;

      ctx.save();
      ctx.translate(t.x, t.y + stride);

      // Radiant Golden Aura Ring
      const auraR = 46 + Math.sin(now * 10) * 5 + (t.buffed ? 10 : 0);
      const auraGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, auraR);
      auraGrad.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
      auraGrad.addColorStop(0.6, 'rgba(245, 158, 11, 0.32)');
      auraGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 32, 34, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.scale(slamScale, slamScale);
      if (titanImg) {
        const aspect = titanImg.naturalWidth / Math.max(1, titanImg.naturalHeight);
        const targetH = 104;
        const targetW = targetH * aspect;
        ctx.drawImage(titanImg, -targetW * 0.5, -targetH * 0.56, targetW, targetH);
      } else {
        // Procedural Golden Titan Champion fallback
        ctx.fillStyle = '#b45309';
        roundRectPath(ctx, -26, -34, 52, 64, 16);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        roundRectPath(ctx, -23, -38, 46, 58, 14);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3.5;
        ctx.stroke();
        // Hammer
        ctx.fillStyle = '#fde047';
        roundRectPath(ctx, 20, -44, 24, 18, 5);
        ctx.fill();
      }
      ctx.restore();

      // Titan HP bar
      const pct = clamp(t.hp / t.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      roundRectPath(ctx, -34, -64, 68, 9, 4);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      roundRectPath(ctx, -33, -63, 66 * pct, 7, 3);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawCannon(now) {
    const cannonImg = getLoadedSprite('cannon_hero');
    const recoilY = state.cannonRecoil * 10;
    const stretchX = 1 + state.cannonRecoil * 0.11;
    const stretchY = 1 - state.cannonRecoil * 0.10;

    ctx.save();
    ctx.translate(state.cannonX, CANNON_Y + recoilY);

    // Fury or Rapid-Fire Aura Ring
    if (state.furyBoostActive || state.isHoldingFire) {
      const col = state.furyBoostActive ? 'rgba(249, 115, 22, 0.42)' : 'rgba(56, 189, 248, 0.34)';
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, -4, 54 + Math.sin(now * 16) * 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Muzzle Flash Burst
    if (state.muzzleFlash > 0.05) {
      const mr = 22 + state.muzzleFlash * 18;
      const mg = ctx.createRadialGradient(0, -52, 2, 0, -52, mr);
      mg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      mg.addColorStop(0.5, state.furyBoostActive ? 'rgba(251, 146, 60, 0.78)' : 'rgba(56, 189, 248, 0.78)');
      mg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(0, -52, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Drop Shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 26, 46, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(stretchX, stretchY);

    if (cannonImg) {
      const aspect = cannonImg.naturalWidth / Math.max(1, cannonImg.naturalHeight);
      const targetH = 112;
      const targetW = targetH * aspect;
      ctx.drawImage(cannonImg, -targetW * 0.5, -targetH * 0.56, targetW, targetH);
    } else {
      // Procedural Blue/Gold Mega Cannon fallback (pointing UP)
      // Side wheels
      ctx.fillStyle = '#0f172a';
      roundRectPath(ctx, -44, -8, 16, 36, 6);
      ctx.fill();
      roundRectPath(ctx, 28, -8, 16, 36, 6);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Cannon barrel pointing UP
      const barrelGrad = ctx.createLinearGradient(-28, 0, 28, 0);
      barrelGrad.addColorStop(0, '#1d4ed8');
      barrelGrad.addColorStop(0.45, '#38bdf8');
      barrelGrad.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = barrelGrad;
      roundRectPath(ctx, -26, -52, 52, 74, 16);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Gold muzzle collar
      ctx.fillStyle = '#facc15';
      roundRectPath(ctx, -30, -54, 60, 14, 6);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawWorldFx(now) {
    // Shockwaves
    for (let i = 0; i < state.shockwaves.length; i++) {
      const sw = state.shockwaves[i];
      const alpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth * alpha;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Tumbling Fortress Bricks
    for (let i = 0; i < state.bricks.length; i++) {
      const br = state.bricks[i];
      const alpha = clamp(br.life / br.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(br.x, br.y);
      ctx.rotate(br.rot);
      ctx.fillStyle = br.color;
      ctx.fillRect(-br.w * 0.5, -br.h * 0.5, br.w, br.h);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-br.w * 0.5, -br.h * 0.5, br.w, br.h);
      ctx.restore();
    }

    // Burst Particles
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating Stamps (+45!, ×5 SURGE!, TITAN SLAM!!)
    for (let i = 0; i < state.popups.length; i++) {
      const pop = state.popups[i];
      const u = clamp(pop.life / pop.maxLife, 0, 1);
      const scale = pop.scale * (u > 0.8 ? 1 + (u - 0.8) * 1.4 : 1);
      ctx.save();
      ctx.globalAlpha = Math.min(1, u * 1.6);
      ctx.translate(pop.x, pop.y);
      ctx.scale(scale, scale);
      ctx.font = '900 24px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }
  }

  function drawScreenOverlaysAndCoins(now) {
    // Pulsing Red Breach Warning Vignette when enemies are near cannon line!
    if (state.dangerPulse > 0.05) {
      const pulse = (0.45 + 0.55 * Math.abs(Math.sin(now * 9))) * state.dangerPulse;
      const vGrad = ctx.createRadialGradient(CANVAS_W * 0.5, CANVAS_H * 0.58, 220, CANVAS_W * 0.5, CANVAS_H * 0.58, 690);
      vGrad.addColorStop(0, 'rgba(220, 38, 38, 0)');
      vGrad.addColorStop(1, `rgba(220, 38, 38, ${(pulse * 0.58).toFixed(3)})`);
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    // Impact Screen Flash
    if (state.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = state.flashAlpha;
      ctx.fillStyle = state.flashColor;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.restore();
    }

    // Curved Flying Gold Coins arcing into top-left $CASH pill
    for (let i = 0; i < state.flyingCoins.length; i++) {
      const fc = state.flyingCoins[i];
      if (fc.age < 0) continue;
      const u = clamp(fc.age / fc.dur, 0, 1);
      const t = u * u * (3 - 2 * u);
      const omt = 1 - t;
      const x = omt * omt * fc.sx + 2 * omt * t * fc.cx + t * t * fc.tx;
      const y = omt * omt * fc.sy + 2 * omt * t * fc.cy + t * t * fc.ty;
      const spinW = Math.max(0.32, Math.abs(Math.cos(fc.spin + now * 8)));
      const s = 0.88 + 0.34 * Math.sin(u * Math.PI);

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(spinW * s, s);

      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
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
      ctx.fillRect(-2, -fc.size * 0.45, 3, fc.size * 0.45);
      ctx.restore();
    }

    // HUD Coin Arrival Sparks
    for (let i = 0; i < state.hudSparks.length; i++) {
      const sp = state.hudSparks[i];
      const alpha = clamp(sp.life / sp.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function render() {
    if (!ctx) return;
    const now = state.time;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Camera zoom punch & damped shake centered on battlefield
    const sx = state.shake > 0 ? (Math.random() * 2 - 1) * state.shake : 0;
    const sy = state.shake > 0 ? (Math.random() * 2 - 1) * state.shake : 0;
    ctx.save();
    ctx.translate(CANVAS_W * 0.5 + sx, CANVAS_H * 0.52 + sy);
    ctx.scale(state.camZoom, state.camZoom);
    ctx.translate(-CANVAS_W * 0.5, -CANVAS_H * 0.52);

    drawBackgroundAndBridge(now);
    drawFortress(now);
    drawMortarWarnings(now);
    drawGatesAndBarriers(now);
    drawUnits(now);
    drawCannon(now);
    drawWorldFx(now);

    ctx.restore();

    drawScreenOverlaysAndCoins(now);
    ctx.restore();
  }

  // ===== INPUT HANDLING (1-THUMB DRAG + MOUSE + A/D/ARROWS + SPACE) =====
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
      if (state.phase !== 'PLAYING') return;
      SFX.unlock();
      const pt = toCanvasCoords(e.clientX, e.clientY);
      state.pointerActive = true;
      state.pointerId = e.pointerId;
      state.isHoldingFire = true;
      state.cannonTargetX = clamp(pt.x, CANNON_MIN_X, CANNON_MAX_X);
      state.hasMovedCannon = true;
      try { ui.canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    ui.canvas.addEventListener('pointermove', e => {
      if (state.phase !== 'PLAYING') return;
      const pt = toCanvasCoords(e.clientX, e.clientY);
      if (state.pointerActive && e.pointerId === state.pointerId) {
        state.cannonTargetX = clamp(pt.x, CANNON_MIN_X, CANNON_MAX_X);
        state.hasMovedCannon = true;
      } else if (e.pointerType === 'mouse' && !state.pointerActive) {
        // Desktop hover slide support!
        state.cannonTargetX = clamp(pt.x, CANNON_MIN_X, CANNON_MAX_X);
        state.hasMovedCannon = true;
      }
    });

    const releasePointer = e => {
      if (state.pointerId !== null && e.pointerId === state.pointerId) {
        state.pointerActive = false;
        state.pointerId = null;
        state.isHoldingFire = false;
      }
    };
    ui.canvas.addEventListener('pointerup', releasePointer);
    ui.canvas.addEventListener('pointercancel', releasePointer);

    // Golden Titan Ultimate Button (zero latency pointerdown)
    ui.titanBtn.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
      SFX.unlock();
      launchTitan();
    });

    // Keyboard Controls
    window.addEventListener('keydown', e => {
      state.keys[e.code] = true;
      if (e.code === 'Space') {
        if (state.phase === 'PLAYING') {
          e.preventDefault();
          launchTitan();
        } else if (state.phase === 'VICTORY_MODAL') {
          e.preventDefault();
          if (state.rouletteActive && !state.rouletteLocked) {
            lockRouletteBonus();
          } else {
            setupStage(state.stage + 1, { keepCharge: true });
          }
        } else if (state.phase === 'DEFEAT_MODAL') {
          e.preventDefault();
          setupStage(state.stage, { furyBoost: true, resetShields: true });
        }
      }
    });
    window.addEventListener('keyup', e => {
      state.keys[e.code] = false;
    });

    // Sound Toggle
    ui.muteBtn.addEventListener('click', e => {
      e.stopPropagation();
      cloudState.soundOn = !cloudState.soundOn;
      updateMuteButton();
      SFX.setSoundEnabled(cloudState.soundOn);
      saveCloudState();
      if (cloudState.soundOn) SFX.click();
    });

    // Leaderboard Modal
    ui.lbBtn.addEventListener('click', async e => {
      e.stopPropagation();
      SFX.unlock();
      SFX.click();
      await refreshGlobalLeaderboard();
      renderLeaderboardModal();
      ui.leaderboardOverlay.classList.remove('hidden');
    });

    const closeLb = () => {
      SFX.click();
      ui.leaderboardOverlay.classList.add('hidden');
    };
    ui.closeLbBtn.addEventListener('click', closeLb);
    ui.closeLbDoneBtn.addEventListener('click', closeLb);

    // Victory Roulette & Next Raid CTA
    ui.rouletteLockBtn.addEventListener('click', () => {
      SFX.unlock();
      lockRouletteBonus();
    });

    ui.nextRaidBtn.addEventListener('click', () => {
      SFX.unlock();
      if (state.rouletteActive && !state.rouletteLocked) lockRouletteBonus();
      SFX.click();
      hapticMedium();
      setupStage(state.stage + 1, { keepCharge: true });
    });

    // Near-Miss Defeat +25% Free Fury Retry CTA
    ui.furyRetryBtn.addEventListener('click', () => {
      SFX.unlock();
      SFX.click();
      hapticMedium();
      setupStage(state.stage, { furyBoost: true, resetShields: true });
    });
  }

  // ===== MAIN LOOP =====
  let lastTs = 0;
  function frame(ts) {
    const rawDt = lastTs ? (ts - lastTs) / 1000 : 1 / 60;
    lastTs = ts;
    stepSimulation(rawDt);
    render();
    requestAnimationFrame(frame);
  }

  // ===== DOM BIND & ASTROCADE ENTRYPOINT: run(mode) =====
  function bindDOM() {
    ui = {
      canvas: document.getElementById('gameCanvas'),
      cashPill: document.getElementById('cashPill'),
      cashVal: document.getElementById('cashVal'),
      stagePill: document.getElementById('stagePill'),
      stageLbl: document.getElementById('stageLbl'),
      bossTag: document.getElementById('bossTag'),
      bestVal: document.getElementById('bestVal'),
      shieldPill: document.getElementById('shieldPill'),
      shieldIcons: document.getElementById('shieldIcons'),
      lbBtn: document.getElementById('lbBtn'),
      muteBtn: document.getElementById('muteBtn'),
      questBar: document.getElementById('questBar'),
      questProgress: document.getElementById('questProgress'),
      questText: document.getElementById('questText'),
      questTimer: document.getElementById('questTimer'),
      serverTicker: document.getElementById('serverTicker'),
      serverTickerText: document.getElementById('serverTickerText'),
      comboPill: document.getElementById('comboPill'),
      comboText: document.getElementById('comboText'),
      bannerStack: document.getElementById('bannerStack'),
      swarmVal: document.getElementById('swarmVal'),
      rapidChip: document.getElementById('rapidChip'),
      furyChip: document.getElementById('furyChip'),
      slideHint: document.getElementById('slideHint'),
      titanBtn: document.getElementById('titanBtn'),
      titanFill: document.getElementById('titanFill'),
      titanTitle: document.getElementById('titanTitle'),
      titanSub: document.getElementById('titanSub'),
      victoryOverlay: document.getElementById('victoryOverlay'),
      vicStageBadge: document.getElementById('vicStageBadge'),
      vicTitle: document.getElementById('vicTitle'),
      vicSub: document.getElementById('vicSub'),
      vicLootVal: document.getElementById('vicLootVal'),
      vicSwarmVal: document.getElementById('vicSwarmVal'),
      vicCashVal: document.getElementById('vicCashVal'),
      rouletteBox: document.getElementById('rouletteBox'),
      rouletteMult: document.getElementById('rouletteMult'),
      rouletteNeedle: document.getElementById('rouletteNeedle'),
      rouletteLockBtn: document.getElementById('rouletteLockBtn'),
      vicShopCash: document.getElementById('vicShopCash'),
      vicUpgradeGrid: document.getElementById('vicUpgradeGrid'),
      vicShieldBtn: document.getElementById('vicShieldBtn'),
      nextRaidBtn: document.getElementById('nextRaidBtn'),
      defeatOverlay: document.getElementById('defeatOverlay'),
      defStageBadge: document.getElementById('defStageBadge'),
      nmHeadline: document.getElementById('nmHeadline'),
      nmHpFill: document.getElementById('nmHpFill'),
      defLootVal: document.getElementById('defLootVal'),
      defSwarmVal: document.getElementById('defSwarmVal'),
      defCashVal: document.getElementById('defCashVal'),
      defShopCash: document.getElementById('defShopCash'),
      defUpgradeGrid: document.getElementById('defUpgradeGrid'),
      defShieldBtn: document.getElementById('defShieldBtn'),
      furyRetryBtn: document.getElementById('furyRetryBtn'),
      leaderboardOverlay: document.getElementById('leaderboardOverlay'),
      lbMyBest: document.getElementById('lbMyBest'),
      globalLbList: document.getElementById('globalLbList'),
      closeLbBtn: document.getElementById('closeLbBtn'),
      closeLbDoneBtn: document.getElementById('closeLbDoneBtn'),
    };

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    ui.canvas.width = Math.round(CANVAS_W * dpr);
    ui.canvas.height = Math.round(CANVAS_H * dpr);
    ctx = ui.canvas.getContext('2d');
  }

  async function run(mode) {
    currentMode = mode === 'edit' ? 'edit' : 'play';
    window.mode = currentMode;
    const cfg = getCfg();

    if (typeof window.lib?.showGameParameters === 'function') {
      window.lib.showGameParameters({
        name: 'GATE RUSH: MOB CANNON',
        params: {
          'Fire Rate Multiplier': {
            key: 'fireRateMultiplier',
            type: 'slider',
            min: 0.6,
            max: 2.0,
            step: 0.1,
            onChange: val => {
              cfg.fireRateMultiplier = Number(val) || 1.0;
            },
          },
          'Enemy Wave Speed': {
            key: 'enemyWaveSpeed',
            type: 'slider',
            min: 0.6,
            max: 1.6,
            step: 0.1,
            onChange: val => {
              cfg.enemyWaveSpeed = Number(val) || 1.0;
            },
          },
          'Starting Gate Luck': {
            key: 'startingGateLuck',
            type: 'slider',
            min: 0.7,
            max: 1.6,
            step: 0.1,
            onChange: val => {
              cfg.startingGateLuck = Number(val) || 1.0;
              if (booted && state.phase === 'PLAYING') buildStageLayout(state.stage);
            },
          },
          'Fortress HP Scale': {
            key: 'fortressHpScale',
            type: 'slider',
            min: 0.5,
            max: 1.8,
            step: 0.1,
            onChange: val => {
              cfg.fortressHpScale = Number(val) || 1.0;
              if (booted) setupStage(state.stage, { keepCharge: true });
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
        editBanner.textContent = 'EDIT MODE · TUNE FIRE RATE, WAVE SPEED, GATE LUCK & FORTRESS HP';
        document.body.appendChild(editBanner);
      }
    } else if (editBanner) {
      editBanner.remove();
    }

    if (!booted) {
      booted = true;
      bindDOM();
      initClouds();
      preloadAstrocadeAssets();
      bindInputEvents();
      setupStage(1, { resetShields: true });
      requestAnimationFrame(frame);
      await loadCloudAndLeaderboard();
    } else {
      updateHudUI();
      updateTitanButtonUI();
    }
  }

  window.run = run;
  window.__gateRushEngine = {
    state,
    cloudState,
    MAX_BLUE_UNITS,
    setupStage,
    stepSimulation,
    render,
    spawnFriendlyPower,
    spawnRedEnemy,
    launchTitan,
    damageFortress,
    triggerDefenseBreach,
    lockRouletteBonus,
    advanceMicroQuest,
    buildStageLayout,
    sprites,
    cdnAudio,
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
