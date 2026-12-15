(() => {
  'use strict';

  // ===== CONSTANTS & TUNING =====
  const CANVAS_W = 720;
  const CANVAS_H = 1280;
  const WORLD_W = 2800;
  const WORLD_H = 2800;
  const ARENA_PAD = 92;
  const RING_CIRC = 2 * Math.PI * 59; // 370.708
  const GOLDEN_ANGLE = 2.399963229728653;
  const PLAYER_ID = 1;
  const BERSERK_DURATION = 1.65;
  const BERSERK_WIPE_REFUND = 2.5;
  const MAX_PLAYER_BODIES = 90;
  const MAX_BOT_BODIES = 65;
  const MAX_APEX_ARMY = 96;

  const DEFAULT_CONFIG = {
    rivalSquads: 8,
    gameSpeed: 1.0,
    chestFrequency: 'high',
    berserkCooldown: 8.5,
  };

  const ERAS = [
    { minUnits: 0,  name: 'CAVEMAN',       icon: '🪓', scale: 1.00, dmg: 1.00, aura: '#fbbf24', glow: 'rgba(251, 191, 36, 0.48)',  crown: '#f59e0b', badgeBg: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)' },
    { minUnits: 14, name: 'KNIGHT',        icon: '⚔️', scale: 1.12, dmg: 1.18, aura: '#fde047', glow: 'rgba(253, 224, 71, 0.58)',  crown: '#facc15', badgeBg: 'linear-gradient(135deg, #fde047 0%, #f59e0b 100%)' },
    { minUnits: 25, name: 'CYBORG',        icon: '🤖', scale: 1.24, dmg: 1.38, aura: '#38bdf8', glow: 'rgba(56, 189, 248, 0.66)',  crown: '#22d3ee', badgeBg: 'linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)' },
    { minUnits: 40, name: 'MECHA TITAN',   icon: '🦾', scale: 1.36, dmg: 1.60, aura: '#fb923c', glow: 'rgba(251, 146, 60, 0.72)',  crown: '#f97316', badgeBg: 'linear-gradient(135deg, #fb923c 0%, #dc2626 100%)' },
    { minUnits: 60, name: 'LASER EMPEROR', icon: '⚡', scale: 1.48, dmg: 1.85, aura: '#c084fc', glow: 'rgba(192, 132, 252, 0.78)', crown: '#e879f9', badgeBg: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)' },
    { minUnits: 85, name: 'GALAXY GOD',    icon: '🌟', scale: 1.62, dmg: 2.15, aura: '#fef08a', glow: 'rgba(254, 240, 138, 0.92)', crown: '#ffffff', badgeBg: 'linear-gradient(135deg, #fde047 0%, #ec4899 55%, #38bdf8 100%)' },
  ];

  const RIVAL_SPECS = [
    { name: 'Red Scout', color: '#ef4444', dark: '#991b1b', light: '#fca5a5', ring: 'rgba(239, 68, 68, 0.85)' },
    { name: 'Cobalt',    color: '#3b82f6', dark: '#1e40af', light: '#93c5fd', ring: 'rgba(59, 130, 246, 0.85)' },
    { name: 'Viper',     color: '#10b981', dark: '#065f46', light: '#6ee7b7', ring: 'rgba(16, 185, 129, 0.85)' },
    { name: 'Fuchsia',   color: '#ec4899', dark: '#9d174d', light: '#f9a8d4', ring: 'rgba(236, 72, 153, 0.85)' },
    { name: 'Blaze',     color: '#f97316', dark: '#9a3412', light: '#fdba74', ring: 'rgba(249, 115, 22, 0.85)' },
    { name: 'Phantom',   color: '#8b5cf6', dark: '#5b21b6', light: '#c4b5fd', ring: 'rgba(139, 92, 246, 0.85)' },
    { name: 'Frost',     color: '#06b6d4', dark: '#155e75', light: '#67e8f9', ring: 'rgba(6, 182, 212, 0.85)' },
    { name: 'Volt',      color: '#84cc16', dark: '#3f6212', light: '#bef264', ring: 'rgba(132, 204, 22, 0.85)' },
    { name: 'Crimson',   color: '#f43f5e', dark: '#881337', light: '#fda4af', ring: 'rgba(244, 63, 94, 0.85)' },
    { name: 'Titan',     color: '#d97706', dark: '#78350f', light: '#fcd34d', ring: 'rgba(217, 119, 6, 0.85)' },
  ];

  const COIN_MULTS = [1.0, 1.25, 1.5, 1.8, 2.2];

  const UPGRADE_DEFS = [
    {
      key: 'startSquadLv',
      name: 'START SQUAD',
      icon: '🛡️',
      maxLv: 5,
      costs: [400, 900, 1800, 3400],
      desc: lv => `Start with ${6 + (lv - 1) * 3} units`,
    },
    {
      key: 'magnetLv',
      name: 'MAGNET RANGE',
      icon: '🧲',
      maxLv: 5,
      costs: [400, 900, 1800, 3400],
      desc: lv => `Pull ${145 + (lv - 1) * 40}px`,
    },
    {
      key: 'coinValueLv',
      name: 'COIN VALUE',
      icon: '🪙',
      maxLv: 5,
      costs: [400, 900, 1800, 3400],
      desc: lv => `Gold +${Math.round((COIN_MULTS[lv - 1] - 1) * 100)}%`,
    },
  ];

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0];

  // ===== PERSISTENT CLOUD STATE =====
  const cloudState = {
    bankGold: 0,
    bestScore: 0,
    bestArmy: 0,
    totalCrushes: 0,
    startSquadLv: 1,
    magnetLv: 1,
    coinValueLv: 1,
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
    if (typeof cfg.rivalSquads !== 'number') cfg.rivalSquads = DEFAULT_CONFIG.rivalSquads;
    if (typeof cfg.gameSpeed !== 'number') cfg.gameSpeed = DEFAULT_CONFIG.gameSpeed;
    if (!cfg.chestFrequency) cfg.chestFrequency = DEFAULT_CONFIG.chestFrequency;
    if (typeof cfg.berserkCooldown !== 'number') cfg.berserkCooldown = DEFAULT_CONFIG.berserkCooldown;
    return cfg;
  }

  // ===== ASTROCADE CDN ASSETS (SPRITES & AUDIO VIA BARE lib.getAsset) =====
  const SPRITE_IDS = ['hero_knight', 'enemy_red'];
  const AUDIO_IDS = ['bgm_swarm', 'sfx_evolve', 'sfx_jackpot'];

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
    const bgm = cdnAudio.bgm_swarm;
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
    if (nowMs - entry.lastPlayMs < 85) return true;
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
      if (id === 'bgm_swarm') {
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

  // ===== BARE ASTROCADE HAPTICS =====
  let lastCoinHapticTime = 0;
  function hapticTap() { try { lib.haptics.play('tap'); } catch (_) {} }
  function hapticThud() { try { lib.haptics.play('thud'); } catch (_) {} }
  function hapticSuccess() { try { lib.haptics.play('success'); } catch (_) {} }
  function hapticWarning() { try { lib.haptics.play('warning'); } catch (_) {} }
  function hapticError() { try { lib.haptics.play('error'); } catch (_) {} }

  function hapticCoinTap(now) {
    if (now - lastCoinHapticTime < 0.08) return;
    lastCoinHapticTime = now;
    hapticTap();
  }

  // ===== HYBRID CDN + PROCEDURAL WEBAUDIO SFX =====
  const SFX = (() => {
    let ac = null;
    let coinStep = 0;
    let lastCoinTime = 0;
    let lastCoinPlay = 0;
    let lastClashPlay = 0;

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
      flt.frequency.value = cutoff || 1400;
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
      coin(now) {
        if (now - lastCoinPlay < 0.042) return;
        lastCoinPlay = now;
        if (now - lastCoinTime > 0.72) coinStep = 0;
        lastCoinTime = now;
        const freq = PENTATONIC[coinStep % PENTATONIC.length];
        coinStep = Math.min(PENTATONIC.length - 1, coinStep + 1);
        tone(freq, 0.11, 'triangle', 0.12, freq * 1.18, 0);
        tone(freq * 2, 0.07, 'sine', 0.05, freq * 2.12, 0.015);
      },
      recruit() {
        tone(440, 0.09, 'triangle', 0.11, 784, 0);
        tone(659.25, 0.10, 'sine', 0.08, 1046.5, 0.03);
      },
      clash(now) {
        if (now - lastClashPlay < 0.065) return;
        lastClashPlay = now;
        tone(210 + Math.random() * 60, 0.07, 'sawtooth', 0.08, 75, 0);
        noise(0.055, 0.09, 1700, 0);
      },
      berserk() {
        tone(160, 0.24, 'sawtooth', 0.16, 680, 0);
        tone(330, 0.28, 'triangle', 0.14, 990, 0.05);
        noise(0.18, 0.14, 900, 0);
      },
      clutch() {
        tone(320, 0.18, 'square', 0.13, 140, 0);
        tone(520, 0.15, 'triangle', 0.11, 880, 0.06);
      },
      jackpot() {
        if (!playCdnSfx('sfx_jackpot', 0.72)) {
          const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
          for (let i = 0; i < notes.length; i++) {
            tone(notes[i], 0.18, 'triangle', 0.14, notes[i] * 1.04, i * 0.045);
          }
          tone(110, 0.24, 'sawtooth', 0.16, 48, 0);
          noise(0.14, 0.14, 1500, 0);
        }
      },
      evolve() {
        if (!playCdnSfx('sfx_evolve', 0.78)) {
          const chord = [392.0, 523.25, 659.25, 783.99, 1046.5];
          for (let i = 0; i < chord.length; i++) {
            tone(chord[i], 0.34, 'triangle', 0.14, chord[i] * 1.06, i * 0.055);
          }
          noise(0.22, 0.12, 2400, 0.02);
        }
      },
      upgrade() {
        tone(523.25, 0.12, 'triangle', 0.13, 659.25, 0);
        tone(783.99, 0.16, 'triangle', 0.13, 1046.5, 0.06);
      },
      click() {
        tone(680, 0.055, 'sine', 0.08, 860, 0);
      },
      death() {
        tone(280, 0.32, 'sawtooth', 0.16, 70, 0);
        tone(190, 0.38, 'triangle', 0.14, 48, 0.1);
        noise(0.26, 0.15, 700, 0);
      },
    };
  })();

  // ===== UTILITY MATH =====
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function randRange(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  function getEraIndex(armyCount) {
    let idx = 0;
    for (let i = ERAS.length - 1; i >= 0; i--) {
      if (armyCount >= ERAS[i].minUnits) {
        idx = i;
        break;
      }
    }
    return idx;
  }

  function getSquadRadius(armyCount) {
    return clamp(40 + Math.sqrt(Math.max(1, armyCount)) * 16.2, 46, 215);
  }

  function getSquadPower(squad) {
    const era = ERAS[squad.eraIdx] || ERAS[0];
    const berserkMult = squad.berserkTimer > 0 ? 1.30 : 1.0;
    return Math.max(1, squad.armyCount) * era.dmg * berserkMult;
  }

  function getPlayerMagnetRange() {
    return 145 + (cloudState.magnetLv - 1) * 40;
  }

  function getCoinMultiplier() {
    return COIN_MULTS[clamp(cloudState.coinValueLv - 1, 0, COIN_MULTS.length - 1)];
  }

  function getStartSquadSize() {
    return 6 + (cloudState.startSquadLv - 1) * 3;
  }

  function formatMoney(n) {
    return '$' + Math.floor(n).toLocaleString();
  }

  // ===== GAME STATE =====
  const state = {
    phase: 'PLAYING',
    time: 0,
    runTime: 0,
    hitStopTimer: 0,
    slowMoTimer: 0,
    deathDelayTimer: 0,
    screenFlash: 0,
    screenFlashColor: '#ffffff',
    dangerVignette: 0,

    // Camera
    camX: WORLD_W * 0.5,
    camY: WORLD_H * 0.5,
    camZoom: 1.02,
    shake: 0,
    zoomPop: 0,

    // Entities
    squads: [],
    player: null,
    neutrals: [],
    gems: [],
    chests: [],
    coins: [],
    ragdolls: [],
    particles: [],
    shockwaves: [],
    lightningBolts: [],
    slashArcs: [],
    floatingTexts: [],

    // Timers & Counters
    nextSquadUid: 2,
    nextRivalSpecIdx: 0,
    chestSpawnTimer: 10.0,
    respawnQueue: [],
    runGold: 0,
    peakArmy: 6,
    peakEraIdx: 0,
    crushes: 0,
    crushStreak: 0,
    crushStreakTimer: 0,
    playerXp: 0,
    deathCause: '',
    globalLeaderboard: [],
    hasSteered: false,

    // Input
    keys: Object.create(null),
    pointerActive: false,
    pointerId: null,
    joyOriginX: 0,
    joyOriginY: 0,
    joyCurrX: 0,
    joyCurrY: 0,
    steerDx: 0,
    steerDy: 0,
    steerMag: 0,

    // HUD throttle
    hudAccum: 0,
    mmAccum: 0,
    lastGoldUi: -1,
    lastArmyUi: -1,
  };

  // ===== SQUAD & MINION FACTORIES =====
  function createMinion(ownerX, ownerY, slotIdx, instantPop) {
    const angle = slotIdx * GOLDEN_ANGLE;
    const r = 26 + Math.sqrt(slotIdx + 1) * 18.2;
    return {
      x: ownerX + Math.cos(angle) * r,
      y: ownerY + Math.sin(angle) * r,
      vx: 0,
      vy: 0,
      phase: Math.random() * Math.PI * 2,
      popScale: instantPop ? 0.25 : 1.0,
      lungeT: 0,
      hitFlash: 0,
    };
  }

  function createSquad(opts) {
    const armyCount = Math.max(1, opts.armyCount || 6);
    const eraIdx = getEraIndex(armyCount);
    const maxBodies = opts.isPlayer ? MAX_PLAYER_BODIES : MAX_BOT_BODIES;
    const bodyCount = Math.min(armyCount, maxBodies);
    const minions = [];
    for (let i = 0; i < bodyCount; i++) {
      minions.push(createMinion(opts.x, opts.y, i, false));
    }
    return {
      id: opts.id,
      isPlayer: Boolean(opts.isPlayer),
      name: opts.name || 'YOU',
      color: opts.color || '#fbbf24',
      darkColor: opts.darkColor || '#b45309',
      lightColor: opts.lightColor || '#fef08a',
      ringColor: opts.ringColor || 'rgba(56, 189, 248, 0.9)',
      x: opts.x,
      y: opts.y,
      vx: 0,
      vy: 0,
      knockVx: 0,
      knockVy: 0,
      angle: opts.angle !== undefined ? opts.angle : -Math.PI / 2,
      targetAngle: opts.angle !== undefined ? opts.angle : -Math.PI / 2,
      moveMag: 0,
      armyCount,
      minions,
      eraIdx,
      alive: true,
      hitFlash: 0,
      berserkTimer: 0,
      berserkCd: 0,
      clutchGraceTimer: 0,
      clutchPulseCd: 0,
      combatAccum: 0,
      aiTimer: randRange(0.05, 0.22),
      aiTargetX: opts.x,
      aiTargetY: opts.y,
      aiWanderAngle: randRange(0, Math.PI * 2),
      aiIsStarterScout: Boolean(opts.isStarterScout),
      isApex: Boolean(opts.isApex),
      aiState: 'roam',
      aiXp: 0,
      apexRecruitTimer: randRange(1.4, 2.2),
      trailTimer: 0,
      afterimages: [],
    };
  }

  function addUnitsToSquad(squad, count, fromX, fromY) {
    if (!squad || !squad.alive || count <= 0) return;
    const prevEra = squad.eraIdx;
    squad.armyCount += count;
    const maxBodies = squad.isPlayer ? MAX_PLAYER_BODIES : MAX_BOT_BODIES;
    for (let i = 0; i < count; i++) {
      if (squad.minions.length < maxBodies) {
        const m = createMinion(
          fromX !== undefined ? fromX : squad.x + randRange(-30, 30),
          fromY !== undefined ? fromY : squad.y + randRange(-30, 30),
          squad.minions.length,
          true
        );
        squad.minions.push(m);
      }
    }

    const nextEra = getEraIndex(squad.armyCount);
    if (nextEra > prevEra) {
      squad.eraIdx = nextEra;
      triggerEraEvolution(squad, nextEra);
    }

    if (squad.isPlayer) {
      if (squad.armyCount > state.peakArmy) state.peakArmy = squad.armyCount;
      if (squad.eraIdx > state.peakEraIdx) state.peakEraIdx = squad.eraIdx;
    }
  }

  function shedOuterMinion(squad, awayFromX, awayFromY, dropLoot) {
    if (!squad || !squad.alive || squad.armyCount <= 0) return false;
    squad.armyCount = Math.max(0, squad.armyCount - 1);
    squad.eraIdx = getEraIndex(squad.armyCount);

    let rx = squad.x;
    let ry = squad.y;
    if (squad.minions.length > 0) {
      // Pick the outermost minion facing/closest to attacker so clashes visibly chew outer rim first
      let bestIdx = squad.minions.length - 1;
      let bestScore = -Infinity;
      for (let i = 0; i < squad.minions.length; i++) {
        const m = squad.minions[i];
        const distLeader = Math.hypot(m.x - squad.x, m.y - squad.y);
        const distAttacker = Math.hypot(m.x - awayFromX, m.y - awayFromY);
        const score = distLeader * 1.1 - distAttacker * 0.65;
        if (score > bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
      if (squad.minions.length > squad.armyCount) {
        const removed = squad.minions.splice(bestIdx, 1)[0];
        rx = removed.x;
        ry = removed.y;
      } else {
        const outer = squad.minions[bestIdx];
        rx = outer.x;
        ry = outer.y;
      }
    }

    // Launch flying ragdoll!
    const dx = rx - awayFromX;
    const dy = ry - awayFromY;
    const d = Math.hypot(dx, dy) || 1;
    const spd = randRange(340, 560);
    spawnRagdoll(
      rx,
      ry,
      (dx / d) * spd + randRange(-90, 90),
      (dy / d) * spd + randRange(-90, 90),
      randRange(260, 420),
      squad.isPlayer,
      squad.color,
      false
    );

    if (dropLoot) {
      spawnCoinsFountain(rx, ry, 2, 12, 180);
    }
    spawnBurstParticles(rx, ry, squad.lightColor, 5, 190);
    return true;
  }

  // ===== VISUAL JUICE & FX SPAWNERS =====
  function spawnRagdoll(x, y, vx, vy, vz, isHero, color, isLeader) {
    if (state.ragdolls.length > 75) state.ragdolls.shift();
    state.ragdolls.push({
      x,
      y,
      z: isLeader ? 18 : 10,
      vx,
      vy,
      vz,
      angle: randRange(0, Math.PI * 2),
      rotSpeed: (Math.random() < 0.5 ? -1 : 1) * randRange(11, 20),
      isHero,
      color,
      isLeader,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  function spawnCoinsFountain(x, y, count, valueEach, spreadSpeed) {
    const mult = getCoinMultiplier();
    const val = Math.max(5, Math.round(valueEach * mult));
    const cap = 160;
    for (let i = 0; i < count; i++) {
      if (state.coins.length >= cap) {
        // Merge excess coin value directly so big fountains never lose gold
        const c = state.coins[i % state.coins.length];
        if (c) c.value += val;
        continue;
      }
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + randRange(-0.35, 0.35);
      const spd = randRange(spreadSpeed * 0.45, spreadSpeed * 1.15);
      state.coins.push({
        x: x + randRange(-12, 12),
        y: y + randRange(-12, 12),
        z: randRange(10, 26),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: randRange(240, 460),
        value: val,
        spin: randRange(0, Math.PI * 2),
        life: 11.0,
        age: 0,
        magnetized: false,
      });
    }
  }

  function spawnBurstParticles(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      if (state.particles.length > 220) state.particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = randRange(speed * 0.3, speed);
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: randRange(3.5, 8.5),
        color,
        life: randRange(0.24, 0.52),
        maxLife: 0.52,
        shape: Math.random() < 0.35 ? 'star' : 'circle',
      });
    }
  }

  function spawnShockwave(x, y, maxR, color, width) {
    state.shockwaves.push({
      x,
      y,
      r: 18,
      maxR,
      color,
      width: width || 7,
      life: 0.44,
      maxLife: 0.44,
    });
  }

  function spawnLightningStrike(x, y, color) {
    for (let b = 0; b < 4; b++) {
      const pts = [];
      let cx = x + randRange(-95, 95);
      let cy = y - randRange(260, 360);
      pts.push({ x: cx, y: cy });
      const steps = 6;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const tx = lerp(cx, x, t) + (s < steps ? randRange(-28, 28) : 0);
        const ty = lerp(cy, y, t);
        pts.push({ x: tx, y: ty });
      }
      state.lightningBolts.push({
        pts,
        color: b === 0 ? '#ffffff' : color,
        life: 0.36,
        maxLife: 0.36,
      });
    }
  }

  function spawnSlashArc(x, y, angle, color) {
    if (state.slashArcs.length > 42) state.slashArcs.shift();
    state.slashArcs.push({
      x,
      y,
      angle,
      r: randRange(18, 34),
      color,
      life: 0.16,
      maxLife: 0.16,
    });
  }

  function spawnFloatingText(x, y, text, color, scale) {
    if (state.floatingTexts.length > 36) state.floatingTexts.shift();
    state.floatingTexts.push({
      x,
      y,
      vy: -78,
      text,
      color: color || '#fef08a',
      scale: scale || 1.0,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  function showBanner(text, kind) {
    if (!ui || !ui.bannerStack) return;
    const el = document.createElement('div');
    el.className = 'swarm-banner ' + (kind || 'crush');
    el.textContent = text;
    ui.bannerStack.appendChild(el);
    while (ui.bannerStack.children.length > 3) {
      ui.bannerStack.removeChild(ui.bannerStack.firstChild);
    }
    setTimeout(() => {
      el.classList.add('fade-out');
      setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 280);
    }, 1550);
  }

  // ===== ERA EVOLUTION EVENT =====
  function triggerEraEvolution(squad, eraIdx) {
    const era = ERAS[eraIdx] || ERAS[0];
    spawnLightningStrike(squad.x, squad.y, era.aura);
    spawnShockwave(squad.x, squad.y, 240 + eraIdx * 24, era.aura, 11);
    spawnShockwave(squad.x, squad.y, 175 + eraIdx * 18, '#ffffff', 6);
    spawnBurstParticles(squad.x, squad.y, era.aura, 28, 340);

    if (squad.isPlayer) {
      state.screenFlash = 0.42;
      state.screenFlashColor = era.aura;
      state.shake = Math.max(state.shake, 16);
      state.zoomPop = 0.09;
      SFX.evolve();
      hapticSuccess();
      showBanner(`${era.icon} EVOLVED: ${era.name}!`, 'evo');
      spawnFloatingText(squad.x, squad.y - 72, `${era.icon} ${era.name}!`, era.aura, 1.45);
      if (ui && ui.armyPill) {
        ui.armyPill.classList.add('pop');
        setTimeout(() => { if (ui && ui.armyPill) ui.armyPill.classList.remove('pop'); }, 220);
      }
    }
  }

  // ===== NEUTRALS, XP GEMS & GOLDEN BOSS CHESTS =====
  function spawnNeutralRecruit(x, y, converted) {
    if (state.neutrals.length >= 64) return;
    state.neutrals.push({
      x: clamp(x, ARENA_PAD + 30, WORLD_W - ARENA_PAD - 30),
      y: clamp(y, ARENA_PAD + 30, WORLD_H - ARENA_PAD - 30),
      vx: converted ? randRange(-140, 140) : 0,
      vy: converted ? randRange(-140, 140) : 0,
      phase: Math.random() * Math.PI * 2,
      wanderAngle: Math.random() * Math.PI * 2,
      convertedGrace: converted ? 0.12 : 0,
    });
  }

  function spawnXpGem(x, y, value) {
    if (state.gems.length >= 96) return;
    state.gems.push({
      x: clamp(x, ARENA_PAD + 24, WORLD_W - ARENA_PAD - 24),
      y: clamp(y, ARENA_PAD + 24, WORLD_H - ARENA_PAD - 24),
      vx: 0,
      vy: 0,
      value: value || 1,
      phase: Math.random() * Math.PI * 2,
      magnetized: false,
    });
  }

  function spawnBossChest(nearPlayer) {
    if (state.chests.length >= 2) return;
    let cx = randRange(ARENA_PAD + 220, WORLD_W - ARENA_PAD - 220);
    let cy = randRange(ARENA_PAD + 220, WORLD_H - ARENA_PAD - 220);
    if (nearPlayer && state.player) {
      const ang = randRange(-Math.PI * 0.85, -Math.PI * 0.15);
      const dist = randRange(480, 620);
      cx = clamp(state.player.x + Math.cos(ang) * dist, ARENA_PAD + 180, WORLD_W - ARENA_PAD - 180);
      cy = clamp(state.player.y + Math.sin(ang) * dist, ARENA_PAD + 180, WORLD_H - ARENA_PAD - 180);
    }
    state.chests.push({
      x: cx,
      y: cy,
      hp: 100,
      maxHp: 100,
      hitFlash: 0,
      pulse: 0,
      life: 48,
    });
    spawnShockwave(cx, cy, 180, '#fde047', 8);
    showBanner('👑 GOLDEN BOSS CHEST SPAWNED!', 'chest');
    hapticTap();
  }

  function crackBossChest(chest, squad) {
    const idx = state.chests.indexOf(chest);
    if (idx !== -1) state.chests.splice(idx, 1);

    // Massive coin fountain: 60 physical spinning gold coins!
    const coinVal = 20;
    const totalShown = Math.round(60 * coinVal * getCoinMultiplier());
    spawnCoinsFountain(chest.x, chest.y, 60, coinVal, 340);
    spawnShockwave(chest.x, chest.y, 260, '#fde047', 12);
    spawnShockwave(chest.x, chest.y, 170, '#ffffff', 6);
    spawnBurstParticles(chest.x, chest.y, '#fef08a', 32, 360);

    // +8 Instant Recruits!
    if (squad && squad.alive) {
      addUnitsToSquad(squad, 8, chest.x, chest.y);
      if (squad.isPlayer) {
        state.hitStopTimer = 0.06;
        state.shake = Math.max(state.shake, 18);
        state.screenFlash = 0.34;
        state.screenFlashColor = '#fef08a';
        SFX.jackpot();
        hapticSuccess();
        showBanner(`👑 BOSS CHEST! +8 UNITS +${formatMoney(totalShown)}`, 'chest');
        spawnFloatingText(chest.x, chest.y - 40, `+8 UNITS!`, '#67e8f9', 1.4);
        spawnFloatingText(chest.x, chest.y - 82, `+${formatMoney(totalShown)}`, '#fde047', 1.5);
      }
    }
  }

  function maintainWorldPickups() {
    // Keep neutral recruit clusters plentiful across the arena
    while (state.neutrals.length < 32) {
      const cx = randRange(ARENA_PAD + 120, WORLD_W - ARENA_PAD - 120);
      const cy = randRange(ARENA_PAD + 120, WORLD_H - ARENA_PAD - 120);
      const clusterSize = Math.floor(randRange(2, 5));
      for (let i = 0; i < clusterSize && state.neutrals.length < 36; i++) {
        spawnNeutralRecruit(cx + randRange(-58, 58), cy + randRange(-58, 58), false);
      }
    }

    // Keep glowing Golden XP Gems plentiful
    while (state.gems.length < 64) {
      const gx = randRange(ARENA_PAD + 90, WORLD_W - ARENA_PAD - 90);
      const gy = randRange(ARENA_PAD + 90, WORLD_H - ARENA_PAD - 90);
      const cluster = Math.floor(randRange(2, 5));
      for (let i = 0; i < cluster && state.gems.length < 70; i++) {
        spawnXpGem(gx + randRange(-70, 70), gy + randRange(-70, 70), 1);
      }
    }
  }

  // ===== SPAWN RIVAL SQUAD & APEX MANAGEMENT =====
  function getDesiredApexCount(totalRivals) {
    return totalRivals >= 5 ? 2 : 1;
  }

  function spawnRivalSquad(opts) {
    const spec = RIVAL_SPECS[opts.specIdx % RIVAL_SPECS.length];
    const id = state.nextSquadUid++;
    const sq = createSquad({
      id,
      isPlayer: false,
      name: opts.name || spec.name,
      color: spec.color,
      darkColor: spec.dark,
      lightColor: spec.light,
      ringColor: spec.ring,
      x: opts.x,
      y: opts.y,
      angle: opts.angle !== undefined ? opts.angle : randRange(0, Math.PI * 2),
      armyCount: opts.armyCount,
      isStarterScout: opts.isStarterScout,
      isApex: opts.isApex,
    });
    state.squads.push(sq);
    return sq;
  }

  function maintainApexRivals(dt) {
    const p = state.player;
    if (!p || !p.alive) return;
    const cfg = getCfg();
    const targetRivals = clamp(Math.round(cfg.rivalSquads), 4, 10);
    const desiredApex = getDesiredApexCount(targetRivals);

    const liveApex = [];
    for (let i = 0; i < state.squads.length; i++) {
      const sq = state.squads[i];
      if (!sq.isPlayer && sq.alive && sq.isApex) liveApex.push(sq);
    }

    let queuedApex = 0;
    for (let i = 0; i < state.respawnQueue.length; i++) {
      if (state.respawnQueue[i].wasApex) queuedApex++;
    }

    // Ensure at least 1-2 live Apex Rivals remain active in the arena
    while (liveApex.length === 0 || liveApex.length + queuedApex < desiredApex) {
      let bestCandidate = null;
      let bestScore = -Infinity;
      for (let i = 0; i < state.squads.length; i++) {
        const sq = state.squads[i];
        if (sq.isPlayer || !sq.alive || sq.isApex || sq.aiIsStarterScout) continue;
        const d = Math.hypot(sq.x - p.x, sq.y - p.y);
        const score = sq.armyCount * 10 + Math.min(d, 900) * 0.15;
        if (score > bestScore) {
          bestScore = score;
          bestCandidate = sq;
        }
      }
      if (!bestCandidate) break;
      bestCandidate.isApex = true;
      bestCandidate.apexRecruitTimer = randRange(0.9, 1.6);
      liveApex.push(bestCandidate);
    }

    const pPow = getSquadPower(p);
    const anyStrongerApex = liveApex.some(sq => getSquadPower(sq) > pPow);
    const targetLo = clamp(Math.round(p.armyCount * 0.95), 14, MAX_APEX_ARMY);
    const targetHi = clamp(Math.round(p.armyCount * 1.35), 18, MAX_APEX_ARMY);

    for (let i = 0; i < liveApex.length; i++) {
      const sq = liveApex[i];
      sq.apexRecruitTimer -= dt;
      if (sq.apexRecruitTimer > 0) continue;
      sq.apexRecruitTimer = randRange(1.4, 2.2);

      if (state.runTime < 4.5 || sq.armyCount >= targetHi) continue;

      // Never add off-screen recruits while actively clashing with the player
      const distToPlayer = Math.hypot(sq.x - p.x, sq.y - p.y);
      const clashSafeDist = getSquadRadius(sq.armyCount) + getSquadRadius(p.armyCount) + 150;
      if (distToPlayer < clashSafeDist) continue;

      if (sq.armyCount < targetLo) {
        const gap = targetLo - sq.armyCount;
        const gain = Math.min(targetHi - sq.armyCount, clamp(Math.ceil(gap * 0.38), 1, 4));
        if (gain > 0) addUnitsToSquad(sq, gain);
      } else if ((!anyStrongerApex && sq.armyCount <= p.armyCount + 2) || (distToPlayer > 720 && Math.random() < 0.5)) {
        const gain = Math.min(targetHi - sq.armyCount, !anyStrongerApex ? 2 : 1);
        if (gain > 0) addUnitsToSquad(sq, gain);
      }
    }
  }

  function findSafeRespawnPoint(minDistFromPlayer) {
    const px = state.player ? state.player.x : WORLD_W * 0.5;
    const py = state.player ? state.player.y : WORLD_H * 0.5;
    for (let attempt = 0; attempt < 20; attempt++) {
      const x = randRange(ARENA_PAD + 160, WORLD_W - ARENA_PAD - 160);
      const y = randRange(ARENA_PAD + 160, WORLD_H - ARENA_PAD - 160);
      if (Math.hypot(x - px, y - py) >= minDistFromPlayer) {
        return { x, y };
      }
    }
    return {
      x: clamp(px + (px < WORLD_W * 0.5 ? 760 : -760), ARENA_PAD + 160, WORLD_W - ARENA_PAD - 160),
      y: clamp(py + (py < WORLD_H * 0.5 ? 760 : -760), ARENA_PAD + 160, WORLD_H - ARENA_PAD - 160),
    };
  }

  // ===== RUN INITIALIZATION (0.5s INSTANT PLAY CHOREOGRAPHY!) =====
  function startNewRun() {
    const cfg = getCfg();
    state.phase = 'PLAYING';
    state.runTime = 0;
    state.hitStopTimer = 0;
    state.slowMoTimer = 0;
    state.deathDelayTimer = 0;
    state.screenFlash = 0;
    state.dangerVignette = 0;
    state.shake = 0;
    state.zoomPop = 0;
    state.squads = [];
    state.neutrals = [];
    state.gems = [];
    state.chests = [];
    state.coins = [];
    state.ragdolls = [];
    state.particles = [];
    state.shockwaves = [];
    state.lightningBolts = [];
    state.slashArcs = [];
    state.floatingTexts = [];
    state.respawnQueue = [];
    state.nextSquadUid = 2;
    state.nextRivalSpecIdx = 1;
    state.runGold = 0;
    state.crushes = 0;
    state.crushStreak = 0;
    state.crushStreakTimer = 0;
    state.playerXp = 0;
    state.deathCause = '';
    state.hasSteered = false;
    state.pointerActive = false;
    state.pointerId = null;
    state.steerDx = 0;
    state.steerDy = 0;
    state.steerMag = 0;
    state.lastGoldUi = -1;
    state.lastArmyUi = -1;

    const chestCadence = cfg.chestFrequency === 'insane' ? 8.0 : (cfg.chestFrequency === 'normal' ? 16.0 : 10.5);
    state.chestSpawnTimer = chestCadence;

    // 1. Spawn Player Golden Cyber-Knight + starter squad at center
    const startX = WORLD_W * 0.5;
    const startY = WORLD_H * 0.5 + 80;
    const startUnits = getStartSquadSize();
    state.player = createSquad({
      id: PLAYER_ID,
      isPlayer: true,
      name: 'YOU',
      color: '#fbbf24',
      darkColor: '#b45309',
      lightColor: '#fef08a',
      ringColor: 'rgba(56, 189, 248, 0.92)',
      x: startX,
      y: startY,
      angle: -Math.PI / 2,
      armyCount: startUnits,
    });
    state.squads.push(state.player);
    state.peakArmy = startUnits;
    state.peakEraIdx = state.player.eraIdx;

    state.camX = startX;
    state.camY = startY - 90;
    state.camZoom = 1.04;

    // 2. SCRIPTED 2-SECOND OPENING: Glowing Golden XP Gems + 7 Neutral Recruits straight ahead!
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      const gx = startX + Math.sin(t * Math.PI * 1.5) * 42;
      const gy = startY - 125 - t * 205;
      spawnXpGem(gx, gy, 1);
    }
    const recruitOffsets = [
      [0, -255], [-46, -280], [46, -280],
      [-26, -322], [26, -322], [-66, -315], [66, -315],
    ];
    for (let i = 0; i < recruitOffsets.length; i++) {
      spawnNeutralRecruit(startX + recruitOffsets[i][0], startY + recruitOffsets[i][1], false);
    }

    // 3. SCRIPTED 3-UNIT RED RIVAL SQUAD right behind the recruit cluster -> instant dopamine crush!
    spawnRivalSquad({
      specIdx: 0,
      name: 'Red Scout',
      x: startX + 14,
      y: startY - 475,
      angle: Math.PI * 0.15,
      armyCount: 3,
      isStarterScout: true,
    });

    // 4. Spawn remaining colorful rival squads around the arena (keep direct north opening lane safe from apex bosses!)
    const totalRivals = clamp(Math.round(cfg.rivalSquads), 4, 10);
    const desiredApex = getDesiredApexCount(totalRivals);
    const preySizes = [5, 7, 10, 13, 8, 11, 14, 9, 12];
    const apexSlotA = totalRivals - 1;
    const apexSlotB = desiredApex >= 2 ? Math.max(2, Math.floor(totalRivals * 0.55)) : -1;
    let preyIdx = 0;
    for (let i = 1; i < totalRivals; i++) {
      const isApex = i === apexSlotA || i === apexSlotB;
      // Spread rivals across an arc avoiding the immediate straight-north opening lane (-PI/2)
      const frac = (i - 0.5) / Math.max(1, totalRivals - 1);
      const ringAng = -Math.PI * 0.18 + frac * (Math.PI * 1.52) + randRange(-0.12, 0.12);
      let desiredSize;
      if (isApex) {
        const apexBase = i === apexSlotA
          ? Math.max(20, Math.round(startUnits * randRange(1.15, 1.35)))
          : Math.max(15, Math.round(startUnits * randRange(0.98, 1.22)));
        desiredSize = clamp(apexBase, 15, MAX_APEX_ARMY);
      } else {
        desiredSize = preySizes[preyIdx++ % preySizes.length];
      }
      const dist = isApex ? randRange(1020, 1220) : randRange(700, 1040);
      const rx = clamp(startX + Math.cos(ringAng) * dist, ARENA_PAD + 160, WORLD_W - ARENA_PAD - 160);
      const ry = clamp(startY + Math.sin(ringAng) * dist, ARENA_PAD + 160, WORLD_H - ARENA_PAD - 160);
      spawnRivalSquad({
        specIdx: state.nextRivalSpecIdx++,
        x: rx,
        y: ry,
        armyCount: desiredSize,
        isApex,
      });
    }

    // Populate the rest of the colosseum with gems and neutral recruit squads
    maintainWorldPickups();

    if (ui) {
      ui.resultOverlay.classList.add('hidden');
      ui.shareOverlay.classList.add('hidden');
      ui.shareStatus.textContent = '';
      ui.steerHint.classList.remove('hide');
      ui.bannerStack.innerHTML = '';
      updateHudUI();
      updateBerserkButtonUI();
      updateStatusStripUI();
    }
  }

  // ===== BERSERK MAGNET ABILITY (GIANT 132x132px BUTTON) =====
  function activateBerserkMagnet() {
    if (state.phase !== 'PLAYING' || !state.player || !state.player.alive) return;
    const p = state.player;
    if (p.berserkTimer > 0 || p.berserkCd > 0) return;

    SFX.unlock();
    const cfg = getCfg();
    p.berserkTimer = BERSERK_DURATION;
    p.berserkCd = Math.max(2.5, cfg.berserkCooldown);

    // Massive golden knockback shockwave blasting bigger enemies away!
    const blastRadius = getSquadRadius(p.armyCount) + 270;
    for (let i = 0; i < state.squads.length; i++) {
      const sq = state.squads[i];
      if (!sq.alive || sq.isPlayer) continue;
      const dx = sq.x - p.x;
      const dy = sq.y - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < blastRadius + getSquadRadius(sq.armyCount)) {
        const push = 760 * (1 - clamp(dist / (blastRadius + 160), 0, 0.7));
        sq.knockVx += (dx / dist) * push;
        sq.knockVy += (dy / dist) * push;
        sq.hitFlash = 0.25;
        spawnBurstParticles(sq.x, sq.y, '#fde047', 10, 260);
      }
    }

    spawnShockwave(p.x, p.y, blastRadius, '#fde047', 12);
    spawnShockwave(p.x, p.y, blastRadius * 0.65, '#38bdf8', 7);
    spawnBurstParticles(p.x, p.y, '#fef08a', 26, 320);
    state.shake = Math.max(state.shake, 11);
    state.zoomPop = 0.06;

    SFX.berserk();
    hapticThud();
    showBanner('🧲⚡ BERSERK MAGNET!', 'berserk');
    spawnFloatingText(p.x, p.y - 68, 'BERSERK MAGNET!', '#38bdf8', 1.3);
    updateBerserkButtonUI();
  }

  // ===== MOVEMENT & FLOCKING =====
  function updateSquadMovement(sq, dt) {
    if (!sq.alive) return;
    const cfg = getCfg();
    const speedScale = cfg.gameSpeed;

    // Timers
    if (sq.hitFlash > 0) sq.hitFlash = Math.max(0, sq.hitFlash - dt);
    if (sq.clutchGraceTimer > 0) sq.clutchGraceTimer = Math.max(0, sq.clutchGraceTimer - dt);
    if (sq.clutchPulseCd > 0) sq.clutchPulseCd = Math.max(0, sq.clutchPulseCd - dt);
    if (sq.berserkTimer > 0) {
      sq.berserkTimer = Math.max(0, sq.berserkTimer - dt);
      sq.trailTimer -= dt;
      if (sq.trailTimer <= 0) {
        sq.trailTimer = 0.055;
        sq.afterimages.push({ x: sq.x, y: sq.y, life: 0.28, maxLife: 0.28 });
        if (sq.afterimages.length > 8) sq.afterimages.shift();
      }
    } else if (sq.berserkCd > 0) {
      sq.berserkCd = Math.max(0, sq.berserkCd - dt);
    }

    for (let i = sq.afterimages.length - 1; i >= 0; i--) {
      sq.afterimages[i].life -= dt;
      if (sq.afterimages[i].life <= 0) sq.afterimages.splice(i, 1);
    }

    // Leader base speed scales gracefully with army size so small squads stay nimble
    const sizePenalty = clamp(1 - Math.sqrt(sq.armyCount) * 0.018, 0.78, 1.0);
    const berserkBoost = sq.berserkTimer > 0 ? 1.42 : 1.0;
    let rawBaseSpeed = 338;
    if (!sq.isPlayer) {
      if (sq.aiIsStarterScout) rawBaseSpeed = 128;
      else if (sq.aiState === 'chase') rawBaseSpeed = 318; // ~94% of player base speed
      else if (sq.aiState === 'flee') rawBaseSpeed = 268;
      else rawBaseSpeed = sq.isApex ? 300 : 282;
    }
    const baseSpeed = rawBaseSpeed * sizePenalty * berserkBoost * speedScale;

    let desiredVx = 0;
    let desiredVy = 0;
    if (sq.isPlayer) {
      if (state.steerMag > 0.05) {
        desiredVx = state.steerDx * baseSpeed * state.steerMag;
        desiredVy = state.steerDy * baseSpeed * state.steerMag;
        sq.angle = Math.atan2(state.steerDy, state.steerDx);
      } else if (!state.hasSteered && state.runTime < 2.2) {
        // Gentle inviting opening glide toward the starter XP gems & recruits ahead
        desiredVx = 0;
        desiredVy = -baseSpeed * 0.36;
        sq.angle = -Math.PI / 2;
      }
    } else {
      desiredVx = Math.cos(sq.targetAngle) * baseSpeed * sq.moveMag;
      desiredVy = Math.sin(sq.targetAngle) * baseSpeed * sq.moveMag;
      if (sq.moveMag > 0.1) {
        let diff = sq.targetAngle - sq.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        sq.angle += diff * Math.min(1, dt * 8.5);
      }
    }

    const accel = sq.isPlayer ? 14 : (sq.isApex ? 10.5 : 9.2);
    sq.vx = lerp(sq.vx, desiredVx, Math.min(1, dt * accel));
    sq.vy = lerp(sq.vy, desiredVy, Math.min(1, dt * accel));

    // Apply knockback decay
    sq.x += (sq.vx + sq.knockVx) * dt;
    sq.y += (sq.vy + sq.knockVy) * dt;
    const knockDecay = Math.pow(0.008, dt);
    sq.knockVx *= knockDecay;
    sq.knockVy *= knockDecay;

    // Clamp to colosseum arena walls smoothly
    const margin = ARENA_PAD + 28;
    if (sq.x < margin) { sq.x = margin; sq.vx = Math.max(0, sq.vx); sq.knockVx = Math.max(0, sq.knockVx); }
    if (sq.x > WORLD_W - margin) { sq.x = WORLD_W - margin; sq.vx = Math.min(0, sq.vx); sq.knockVx = Math.min(0, sq.knockVx); }
    if (sq.y < margin) { sq.y = margin; sq.vy = Math.max(0, sq.vy); sq.knockVy = Math.max(0, sq.knockVy); }
    if (sq.y > WORLD_H - margin) { sq.y = WORLD_H - margin; sq.vy = Math.min(0, sq.vy); sq.knockVy = Math.min(0, sq.knockVy); }

    // Update bouncy Fibonacci formation minions
    const moveSpd = Math.hypot(sq.vx, sq.vy);
    const orbitSpin = state.time * 0.38;
    const spacing = sq.armyCount > 45 ? 16.5 : 18.2;
    for (let i = 0; i < sq.minions.length; i++) {
      const m = sq.minions[i];
      if (m.popScale < 1) m.popScale = Math.min(1, m.popScale + dt * 5.2);
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
      if (m.lungeT > 0) m.lungeT = Math.max(0, m.lungeT - dt * 4.5);

      const ang = i * GOLDEN_ANGLE + orbitSpin * (i % 2 === 0 ? 1 : -0.6);
      const rad = 30 + Math.sqrt(i + 1) * spacing;
      const slotX = sq.x + Math.cos(ang) * rad;
      const slotY = sq.y + Math.sin(ang) * rad;

      const dx = slotX - m.x;
      const dy = slotY - m.y;
      m.vx = lerp(m.vx, dx * 9.5, Math.min(1, dt * 11));
      m.vy = lerp(m.vy, dy * 9.5, Math.min(1, dt * 11));
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      // Keep inside arena
      m.x = clamp(m.x, ARENA_PAD + 14, WORLD_W - ARENA_PAD - 14);
      m.y = clamp(m.y, ARENA_PAD + 14, WORLD_H - ARENA_PAD - 14);

      m.phase += dt * (7.5 + moveSpd * 0.025);
    }
  }

  // ===== RIVAL AI =====
  function updateRivalAI(sq, dt) {
    if (!sq.alive || sq.isPlayer) return;
    sq.aiTimer -= dt;
    if (sq.aiTimer > 0) return;
    sq.aiTimer = randRange(0.18, 0.30);

    // Starter Red Scout drifts calmly near the opening lane for a crisp 2-second crush!
    if (sq.aiIsStarterScout && state.runTime < 8.5) {
      sq.aiState = 'roam';
      sq.targetAngle = Math.sin(state.runTime * 0.9) * 0.45;
      sq.moveMag = 0.55;
      return;
    }
    sq.aiIsStarterScout = false;

    const myPower = getSquadPower(sq);
    let fleeX = 0;
    let fleeY = 0;
    let fleeing = false;
    let bestPrey = null;
    let bestPreyScore = -Infinity;

    for (let i = 0; i < state.squads.length; i++) {
      const other = state.squads[i];
      if (!other.alive || other.id === sq.id) continue;
      const dx = other.x - sq.x;
      const dy = other.y - sq.y;
      const dist = Math.hypot(dx, dy) || 1;
      const otherPower = getSquadPower(other);

      // Flee bigger threats or berserk player pushing back
      const berserkDanger = other.isPlayer && other.berserkTimer > 0 && dist < 390 && (!sq.isApex || otherPower >= myPower * 0.9);
      const danger = otherPower > myPower * 1.16 || berserkDanger;
      if (danger && dist < 460) {
        const weight = (460 - dist) / 460;
        fleeX -= (dx / dist) * weight;
        fleeY -= (dy / dist) * weight;
        fleeing = true;
      } else if (sq.isApex && other.isPlayer && myPower > otherPower) {
        // Apex Rivals actively hunt the player whenever stronger (after brief opening lane grace)
        const huntRange = state.runTime < 7.5 ? 520 : 1420;
        if (dist < huntRange) {
          const score = 1900 - dist + (myPower - otherPower) * 8;
          if (score > bestPreyScore) {
            bestPreyScore = score;
            bestPrey = other;
          }
        }
      } else if (otherPower < myPower * (sq.isApex ? 0.92 : 0.85) && dist < (sq.isApex ? 760 : 580)) {
        const score = (sq.isApex ? 760 : 580) - dist + (myPower - otherPower) * 4;
        if (score > bestPreyScore) {
          bestPreyScore = score;
          bestPrey = other;
        }
      }
    }

    if (fleeing) {
      // Steer away from walls while fleeing
      if (sq.x < 340) fleeX += 0.9;
      if (sq.x > WORLD_W - 340) fleeX -= 0.9;
      if (sq.y < 340) fleeY += 0.9;
      if (sq.y > WORLD_H - 340) fleeY -= 0.9;
      sq.aiState = 'flee';
      sq.targetAngle = Math.atan2(fleeY, fleeX);
      sq.moveMag = 1.0;
      return;
    }

    if (bestPrey) {
      const leadT = sq.isApex && bestPrey.isPlayer ? 0.26 : 0.12;
      const aimX = clamp(bestPrey.x + bestPrey.vx * leadT, ARENA_PAD + 40, WORLD_W - ARENA_PAD - 40);
      const aimY = clamp(bestPrey.y + bestPrey.vy * leadT, ARENA_PAD + 40, WORLD_H - ARENA_PAD - 40);
      sq.aiState = 'chase';
      sq.targetAngle = Math.atan2(aimY - sq.y, aimX - sq.x);
      sq.moveMag = 1.0;
      return;
    }

    // Seek nearby Boss Chest if strong enough
    if (sq.armyCount >= 11 && state.chests.length > 0) {
      let nearestChest = null;
      let nearestD = sq.isApex ? 940 : 540;
      for (let i = 0; i < state.chests.length; i++) {
        const d = Math.hypot(state.chests[i].x - sq.x, state.chests[i].y - sq.y);
        if (d < nearestD) {
          nearestD = d;
          nearestChest = state.chests[i];
        }
      }
      if (nearestChest) {
        sq.aiState = 'chest';
        sq.targetAngle = Math.atan2(nearestChest.y - sq.y, nearestChest.x - sq.x);
        sq.moveMag = 0.95;
        return;
      }
    }

    // Seek nearest neutral recruit
    let bestTarget = null;
    let bestDist = sq.isApex ? 840 : 480;
    for (let i = 0; i < state.neutrals.length; i++) {
      const n = state.neutrals[i];
      const d = Math.hypot(n.x - sq.x, n.y - sq.y);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = n;
      }
    }

    if (!bestTarget) {
      bestDist = sq.isApex ? 680 : 480;
      for (let i = 0; i < state.gems.length; i++) {
        const g = state.gems[i];
        const d = Math.hypot(g.x - sq.x, g.y - sq.y);
        if (d < bestDist) {
          bestDist = d;
          bestTarget = g;
        }
      }
    }

    if (bestTarget) {
      sq.aiState = 'recruit';
      sq.targetAngle = Math.atan2(bestTarget.y - sq.y, bestTarget.x - sq.x);
      sq.moveMag = sq.isApex ? 0.96 : 0.88;
    } else if (sq.isApex && state.runTime >= 7.5 && state.player && state.player.alive && myPower > getSquadPower(state.player)) {
      // Stalk toward player from across the colosseum when stronger
      sq.aiState = 'chase';
      sq.targetAngle = Math.atan2(state.player.y - sq.y, state.player.x - sq.x);
      sq.moveMag = 0.96;
    } else {
      // Patrol gently inward from borders
      sq.aiState = 'roam';
      sq.aiWanderAngle += randRange(-0.55, 0.55);
      if (sq.x < 340 || sq.x > WORLD_W - 340 || sq.y < 340 || sq.y > WORLD_H - 340) {
        sq.aiWanderAngle = Math.atan2(WORLD_H * 0.5 - sq.y, WORLD_W * 0.5 - sq.x) + randRange(-0.4, 0.4);
      }
      sq.targetAngle = sq.aiWanderAngle;
      sq.moveMag = 0.78;
    }
  }

  // ===== PICKUPS, MAGNETISM & BOSS CHESTS =====
  function updatePickupsAndChests(dt) {
    const p = state.player;
    const baseMagnet = getPlayerMagnetRange();
    const playerMagnet = p && p.alive ? (p.berserkTimer > 0 ? baseMagnet * 2.35 : baseMagnet) : 145;

    // 1. Neutral Recruits (bob + magnetize into nearby squads!)
    for (let i = state.neutrals.length - 1; i >= 0; i--) {
      const n = state.neutrals[i];
      n.phase += dt * 7.2;
      if (n.convertedGrace > 0) n.convertedGrace = Math.max(0, n.convertedGrace - dt);

      n.x += n.vx * dt;
      n.y += n.vy * dt;
      n.vx *= Math.pow(0.06, dt);
      n.vy *= Math.pow(0.06, dt);
      n.x = clamp(n.x, ARENA_PAD + 24, WORLD_W - ARENA_PAD - 24);
      n.y = clamp(n.y, ARENA_PAD + 24, WORLD_H - ARENA_PAD - 24);

      let bestSq = null;
      let bestDist = Infinity;
      for (let s = 0; s < state.squads.length; s++) {
        const sq = state.squads[s];
        if (!sq.alive) continue;
        const dist = Math.hypot(sq.x - n.x, sq.y - n.y);
        const pullR = sq.isPlayer
          ? Math.max(playerMagnet, getSquadRadius(sq.armyCount) + 65)
          : (getSquadRadius(sq.armyCount) + (sq.isApex ? 105 : 46));
        if (dist < pullR && dist < bestDist) {
          bestDist = dist;
          bestSq = sq;
        }
      }

      if (bestSq && n.convertedGrace <= 0) {
        const captureR = Math.max(46, getSquadRadius(bestSq.armyCount) * 0.78);
        if (bestDist <= captureR) {
          state.neutrals.splice(i, 1);
          if (bestSq.isPlayer || bestSq.armyCount < (bestSq.isApex ? MAX_APEX_ARMY : 72)) {
            addUnitsToSquad(bestSq, 1, n.x, n.y);
          }
          if (bestSq.isPlayer) {
            SFX.recruit();
            hapticTap();
            spawnBurstParticles(n.x, n.y, '#67e8f9', 6, 150);
            spawnFloatingText(n.x, n.y - 14, '+1', '#67e8f9', 0.92);
          }
          continue;
        }
        // Smooth magnetic suction toward squad!
        const dx = bestSq.x - n.x;
        const dy = bestSq.y - n.y;
        const pullSpd = bestSq.isPlayer && bestSq.berserkTimer > 0 ? 740 : (bestSq.isApex ? 560 : 410);
        n.x += (dx / (bestDist || 1)) * pullSpd * dt;
        n.y += (dy / (bestDist || 1)) * pullSpd * dt;
      }
    }

    // 2. Golden XP Gems
    for (let i = state.gems.length - 1; i >= 0; i--) {
      const g = state.gems[i];
      g.phase += dt * 5.2;

      let collector = null;
      let bestDist = Infinity;
      for (let s = 0; s < state.squads.length; s++) {
        const sq = state.squads[s];
        if (!sq.alive) continue;
        const dist = Math.hypot(sq.x - g.x, sq.y - g.y);
        const pullR = sq.isPlayer
          ? Math.max(playerMagnet, getSquadRadius(sq.armyCount) + 75)
          : (getSquadRadius(sq.armyCount) + (sq.isApex ? 95 : 38));
        if (dist < pullR && dist < bestDist) {
          bestDist = dist;
          collector = sq;
        }
      }

      if (collector) {
        const grabR = Math.max(38, getSquadRadius(collector.armyCount) * 0.65);
        if (bestDist <= grabR) {
          state.gems.splice(i, 1);
          if (collector.isPlayer) {
            state.playerXp += g.value;
            const goldGain = Math.round(15 * getCoinMultiplier());
            state.runGold += goldGain;
            SFX.coin(state.time);
            hapticCoinTap(state.time);
            spawnBurstParticles(g.x, g.y, '#fde047', 4, 125);
            if (state.playerXp >= 5) {
              state.playerXp -= 5;
              addUnitsToSquad(collector, 1, g.x, g.y);
              spawnFloatingText(collector.x, collector.y - 44, '+1 XP UNIT!', '#fef08a', 0.96);
            }
          } else {
            collector.aiXp = (collector.aiXp || 0) + g.value;
            const xpReq = collector.isApex ? 2 : 4;
            if (collector.aiXp >= xpReq) {
              collector.aiXp -= xpReq;
              if (collector.armyCount < (collector.isApex ? MAX_APEX_ARMY : 72)) {
                addUnitsToSquad(collector, 1, g.x, g.y);
              }
            }
          }
          continue;
        }
        const dx = collector.x - g.x;
        const dy = collector.y - g.y;
        const pullSpd = collector.isPlayer && collector.berserkTimer > 0 ? 820 : (collector.isApex ? 600 : 480);
        g.x += (dx / (bestDist || 1)) * pullSpd * dt;
        g.y += (dy / (bestDist || 1)) * pullSpd * dt;
      }
    }

    // 3. Timed Golden Boss Chests
    const cfg = getCfg();
    state.chestSpawnTimer -= dt;
    if (state.chestSpawnTimer <= 0) {
      const interval = cfg.chestFrequency === 'insane' ? 11.5 : (cfg.chestFrequency === 'normal' ? 22.0 : 16.0);
      state.chestSpawnTimer = interval;
      spawnBossChest(state.runTime < 15);
    }

    for (let i = state.chests.length - 1; i >= 0; i--) {
      const ch = state.chests[i];
      ch.pulse += dt * 4.5;
      ch.life -= dt;
      if (ch.hitFlash > 0) ch.hitFlash = Math.max(0, ch.hitFlash - dt);
      if (ch.life <= 0) {
        state.chests.splice(i, 1);
        continue;
      }

      for (let s = 0; s < state.squads.length; s++) {
        const sq = state.squads[s];
        if (!sq.alive) continue;
        const dist = Math.hypot(sq.x - ch.x, sq.y - ch.y);
        const reach = getSquadRadius(sq.armyCount) + 46;
        if (dist < reach) {
          const dps = 38 + Math.sqrt(sq.armyCount) * 24 * (ERAS[sq.eraIdx]?.dmg || 1) * (sq.berserkTimer > 0 ? 2.4 : 1.0);
          ch.hp -= dps * dt;
          ch.hitFlash = 0.12;
          if (Math.random() < dt * 16) {
            spawnSlashArc(ch.x + randRange(-26, 26), ch.y + randRange(-26, 26), randRange(0, Math.PI * 2), '#fef08a');
            spawnBurstParticles(ch.x, ch.y, '#fde047', 2, 170);
            if (sq.isPlayer) {
              SFX.clash(state.time);
              hapticTap();
            }
          }
          if (ch.hp <= 0) {
            crackBossChest(ch, sq);
            break;
          }
        }
      }
    }

    maintainWorldPickups();
  }

  // ===== SQUAD VS SQUAD COMBAT (MINION-FIRST SHEDDING & SWARM CRUSH!) =====
  function handleSquadWiped(loser, winner) {
    if (!loser.alive) return;
    loser.alive = false;

    // Launch rival leader + any remaining minions flying as ragdolls!
    spawnRagdoll(
      loser.x,
      loser.y,
      (loser.x - winner.x) * 3.4 + randRange(-140, 140),
      (loser.y - winner.y) * 3.4 + randRange(-140, 140),
      440,
      loser.isPlayer,
      loser.color,
      true
    );
    for (let i = 0; i < Math.min(loser.minions.length, 8); i++) {
      const m = loser.minions[i];
      spawnRagdoll(
        m.x,
        m.y,
        randRange(-440, 440),
        randRange(-440, 440),
        randRange(280, 460),
        loser.isPlayer,
        loser.color,
        false
      );
    }
    loser.minions.length = 0;

    if (loser.isPlayer) {
      // Player fell — smooth dramatic slow-mo into Result & Upgrades screen
      state.phase = 'DYING';
      state.deathDelayTimer = 0.85;
      state.slowMoTimer = 0.65;
      state.shake = 22;
      state.screenFlash = 0.45;
      state.screenFlashColor = '#ef4444';
      state.deathCause = winner ? `Overwhelmed by ${winner.name} (${winner.armyCount} units)` : 'Fallen in battle';
      SFX.death();
      hapticError();
      return;
    }

    // Queue rival respawn so the 8-squad arena stays vibrant
    state.respawnQueue.push({
      timer: randRange(3.2, 5.2),
      specIdx: state.nextRivalSpecIdx++,
      wasApex: Boolean(loser.isApex),
    });

    if (winner && winner.isPlayer) {
      // INSTANT DOPAMINE PAYOFF: 60ms hit-stop, 40 spinning gold coins + recruit conversions + tactical Berserk CD refund
      state.crushes++;
      state.crushStreak = state.crushStreakTimer > 0 ? state.crushStreak + 1 : 1;
      state.crushStreakTimer = 6.5;

      state.hitStopTimer = 0.06; // 60ms tactile hit-stop!
      state.shake = Math.max(state.shake, 19);
      state.zoomPop = 0.085;
      state.screenFlash = 0.34;
      state.screenFlashColor = '#fef08a';

      // Refund -2.5s off BERSERK MAGNET cooldown on squad wipe
      const prevCd = winner.berserkCd;
      if (prevCd > 0) {
        winner.berserkCd = Math.max(0, prevCd - BERSERK_WIPE_REFUND);
      }

      // 40 physical spinning gold coins guaranteed >= $650 payout (scales with streak, Apex bounty & Coin Value upgrade)
      const coinCount = 40;
      const apexBonus = loser.isApex ? 220 : 0;
      const basePerCoin = Math.ceil((650 + apexBonus + Math.min(4, state.crushStreak - 1) * 140) / coinCount);
      const totalPayout = Math.round(coinCount * basePerCoin * getCoinMultiplier());
      spawnCoinsFountain(loser.x, loser.y, coinCount, basePerCoin, 335);

      // Convert 2-5 defeated rivals into instant bouncy recruits!
      const conversions = (state.crushes === 1 ? 3 : clamp(2 + Math.floor(winner.eraIdx * 0.5), 2, 4)) + (loser.isApex ? 1 : 0);
      for (let c = 0; c < conversions; c++) {
        spawnNeutralRecruit(loser.x + randRange(-55, 55), loser.y + randRange(-55, 55), true);
      }

      spawnShockwave(loser.x, loser.y, 235, '#fde047', 11);
      spawnShockwave(loser.x, loser.y, 165, loser.color, 7);
      spawnBurstParticles(loser.x, loser.y, '#fef08a', 28, 360);
      spawnBurstParticles(loser.x, loser.y, loser.lightColor, 18, 300);

      SFX.jackpot();
      hapticSuccess();

      const streakLabel = loser.isApex
        ? '👑 APEX CRUSHED!'
        : (state.crushStreak >= 3 ? `🔥 ${state.crushStreak}x RAMPAGE!` : (state.crushStreak === 2 ? '💥 DOUBLE CRUSH!' : '💥 SWARM CRUSH!'));
      showBanner(`${streakLabel} +${formatMoney(totalPayout)}`, 'crush');
      spawnFloatingText(loser.x, loser.y - 44, `${loser.isApex ? 'APEX CRUSH!' : 'SWARM CRUSH!'} +${formatMoney(totalPayout)}`, '#fde047', 1.42);
      if (prevCd > 0) {
        const cdText = winner.berserkCd <= 0 ? '⚡ BERSERK READY!' : `⚡ -${BERSERK_WIPE_REFUND.toFixed(1)}s BERSERK`;
        spawnFloatingText(winner.x, winner.y - 74, cdText, '#67e8f9', 1.05);
      }
      updateBerserkButtonUI();
    } else {
      // Rival vs Rival wipe drops real coins & gems for player to scavenge!
      spawnCoinsFountain(loser.x, loser.y, 14, 16, 230);
      spawnShockwave(loser.x, loser.y, 160, loser.color, 7);
      spawnBurstParticles(loser.x, loser.y, loser.lightColor, 16, 260);
      if (winner && winner.alive) {
        const cap = winner.isApex ? MAX_APEX_ARMY : 72;
        const gain = Math.min(Math.max(0, cap - winner.armyCount), winner.isApex ? 5 : 2);
        if (gain > 0) addUnitsToSquad(winner, gain, loser.x, loser.y);
      }
    }
  }

  function resolveSquadCombat(dt) {
    for (let i = 0; i < state.squads.length; i++) {
      const a = state.squads[i];
      if (!a.alive) continue;

      for (let j = i + 1; j < state.squads.length; j++) {
        const b = state.squads[j];
        if (!b.alive) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        const radA = getSquadRadius(a.armyCount);
        const radB = getSquadRadius(b.armyCount);
        const engageDist = radA + radB + 14;

        if (dist >= engageDist) continue;

        const nx = dx / dist;
        const ny = dy / dist;

        // Berserk Magnet Knockback Shield: blast bigger enemies away continuously!
        if (a.isPlayer && a.berserkTimer > 0 && b.armyCount > a.armyCount * 0.9) {
          b.knockVx += nx * 460 * dt * 6;
          b.knockVy += ny * 460 * dt * 6;
          if (Math.random() < dt * 14) {
            spawnBurstParticles((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, '#38bdf8', 3, 210);
          }
          continue;
        }
        if (b.isPlayer && b.berserkTimer > 0 && a.armyCount > b.armyCount * 0.9) {
          a.knockVx -= nx * 460 * dt * 6;
          a.knockVy -= ny * 460 * dt * 6;
          if (Math.random() < dt * 14) {
            spawnBurstParticles((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, '#38bdf8', 3, 210);
          }
          continue;
        }

        // Soft physical body separation so squads clash crisply at the frontline
        const overlap = engageDist - dist;
        if (overlap > 12) {
          const push = Math.min(overlap * 1.4, 90) * dt;
          a.x -= nx * push * 0.5;
          a.y -= ny * push * 0.5;
          b.x += nx * push * 0.5;
          b.y += ny * push * 0.5;
        }

        const powA = getSquadPower(a);
        const powB = getSquadPower(b);
        const ratioAtoB = powA / Math.max(1, powB);
        const ratioBtoA = powB / Math.max(1, powA);

        // Frontline slash FX at midpoint
        const midX = a.x + nx * (radA * 0.72);
        const midY = a.y + ny * (radA * 0.72);
        if (Math.random() < dt * 22) {
          spawnSlashArc(midX + randRange(-24, 24), midY + randRange(-24, 24), Math.atan2(ny, nx) + randRange(-0.9, 0.9), '#ffffff');
          if (a.isPlayer || b.isPlayer) {
            SFX.clash(state.time);
          }
        }

        // Calculate damage rates (units shed per second)
        // Overwhelming advantage (>2.1x) deals fast crushing blows with ZERO self-losses!
        let dmgToB = (3.4 + Math.sqrt(powA) * 1.75) * clamp(ratioAtoB, 0.45, 3.2);
        let dmgToA = (3.4 + Math.sqrt(powB) * 1.75) * clamp(ratioBtoA, 0.45, 3.2);

        if (ratioAtoB >= 2.1 || (a.isPlayer && a.berserkTimer > 0)) dmgToA = 0;
        if (ratioBtoA >= 2.1 || (b.isPlayer && b.berserkTimer > 0)) dmgToB = 0;

        // Starter Red Scout melts ultra-fast when player slams into it!
        if (a.isPlayer && b.aiIsStarterScout && b.armyCount <= 6 && a.armyCount >= 6) {
          dmgToB *= 2.8;
          dmgToA = 0;
        } else if (b.isPlayer && a.aiIsStarterScout && a.armyCount <= 6 && b.armyCount >= 6) {
          dmgToA *= 2.8;
          dmgToB = 0;
        }

        // Cap player minion-shedding rate so giant bosses visibly peel outer minions (zero cheap 1-frame wipes!)
        if (a.isPlayer) dmgToA = Math.min(dmgToA, 14);
        if (b.isPlayer) dmgToB = Math.min(dmgToB, 14);

        // Player clutch grace frames prevent cheap 1-frame wipes!
        if (a.isPlayer && a.clutchGraceTimer > 0) dmgToA = 0;
        if (b.isPlayer && b.clutchGraceTimer > 0) dmgToB = 0;

        b.combatAccum += dmgToB * dt;
        a.combatAccum += dmgToA * dt;

        // Shed B's outer minions first
        while (b.combatAccum >= 1 && b.alive) {
          b.combatAccum -= 1;
          b.hitFlash = 0.14;
          if (b.isPlayer) {
            handlePlayerHit(b, a);
            b.combatAccum = Math.min(b.combatAccum, 0.5);
            break;
          } else {
            shedOuterMinion(b, a.x, a.y, a.isPlayer);
            if (a.isPlayer) {
              hapticTap();
              state.shake = Math.max(state.shake, 5.5);
            }
            if (b.armyCount <= 0) {
              handleSquadWiped(b, a);
              break;
            }
          }
        }

        // Shed A's outer minions first
        while (a.combatAccum >= 1 && a.alive && b.alive) {
          a.combatAccum -= 1;
          a.hitFlash = 0.14;
          if (a.isPlayer) {
            handlePlayerHit(a, b);
            a.combatAccum = Math.min(a.combatAccum, 0.5);
            break;
          } else {
            shedOuterMinion(a, b.x, b.y, b.isPlayer);
            if (b.isPlayer) {
              hapticTap();
              state.shake = Math.max(state.shake, 5.5);
            }
            if (a.armyCount <= 0) {
              handleSquadWiped(a, b);
              break;
            }
          }
        }
      }
    }

    // Prune wiped rivals
    for (let i = state.squads.length - 1; i >= 0; i--) {
      if (!state.squads[i].alive && !state.squads[i].isPlayer) {
        state.squads.splice(i, 1);
      }
    }
  }

  // Anti-rage-quit minion-first player hit handler
  function handlePlayerHit(player, attacker) {
    if (!player.alive) return;
    if (player.armyCount > 0) {
      shedOuterMinion(player, attacker.x, attacker.y, false);
      state.shake = Math.max(state.shake, 7);
      state.dangerVignette = Math.min(1, state.dangerVignette + 0.32);
      hapticWarning();

      // When dropping to 2 units under pressure, trigger a clutch knockback warning window!
      if (player.armyCount <= 2 && player.armyCount > 0 && player.clutchPulseCd <= 0) {
        player.clutchGraceTimer = 0.55;
        player.clutchPulseCd = 4.5;
        const dx = attacker.x - player.x;
        const dy = attacker.y - player.y;
        const dist = Math.hypot(dx, dy) || 1;
        attacker.knockVx += (dx / dist) * 520;
        attacker.knockVy += (dy / dist) * 520;
        spawnShockwave(player.x, player.y, 175, '#38bdf8', 9);
        SFX.clutch();
        showBanner('⚠️ LOW SWARM! HIT BERSERK!', 'warn');
        spawnFloatingText(player.x, player.y - 54, 'CLUTCH PUSH!', '#38bdf8', 1.2);
      }
    } else {
      // Only dies when ALL minions are shed and leader takes the final blow
      handleSquadWiped(player, attacker);
    }
  }

  // ===== COINS, RAGDOLLS, PARTICLES & RESPAWNS =====
  function updateFXAndRespawns(dt) {
    // Respawn queue for lively 8-squad arena with 1-2 dynamic Apex Rivals
    const cfg = getCfg();
    const targetRivals = clamp(Math.round(cfg.rivalSquads), 4, 10);
    const desiredApex = getDesiredApexCount(targetRivals);
    for (let i = state.respawnQueue.length - 1; i >= 0; i--) {
      state.respawnQueue[i].timer -= dt;
      if (state.respawnQueue[i].timer <= 0) {
        const entry = state.respawnQueue.splice(i, 1)[0];
        const liveRivals = state.squads.filter(s => !s.isPlayer && s.alive).length;
        if (liveRivals < targetRivals) {
          const liveApex = state.squads.filter(s => !s.isPlayer && s.alive && s.isApex).length;
          const spawnAsApex = liveApex < desiredApex;
          const pt = findSafeRespawnPoint(spawnAsApex ? 840 : 680);
          const pCount = state.player ? state.player.armyCount : 10;
          let count;
          if (spawnAsApex) {
            const hasBiggerApex = state.squads.some(s => !s.isPlayer && s.alive && s.isApex && s.armyCount > pCount);
            const mult = hasBiggerApex ? randRange(0.95, 1.26) : randRange(1.08, 1.35);
            count = clamp(Math.round(pCount * mult), 14, MAX_APEX_ARMY);
          } else {
            // Mix of crushable prey and skirmishers so player always has juicy targets
            const roll = Math.random();
            if (roll < 0.62) count = clamp(Math.round(pCount * randRange(0.35, 0.70)), 4, 58);
            else count = clamp(Math.round(pCount * randRange(0.72, 0.96)), 6, 72);
          }
          spawnRivalSquad({
            specIdx: entry.specIdx,
            x: pt.x,
            y: pt.y,
            armyCount: count,
            isApex: spawnAsApex,
          });
        }
      }
    }

    if (state.crushStreakTimer > 0) {
      state.crushStreakTimer = Math.max(0, state.crushStreakTimer - dt);
      if (state.crushStreakTimer === 0) state.crushStreak = 0;
    }

    // Physical spinning gold coins with magnetic suction!
    const p = state.player;
    const coinMagR = p && p.alive ? (p.berserkTimer > 0 ? getPlayerMagnetRange() * 2.8 : getPlayerMagnetRange() * 1.65) : 180;
    for (let i = state.coins.length - 1; i >= 0; i--) {
      const c = state.coins[i];
      c.age += dt;
      c.life -= dt;
      c.spin += dt * 13.5;
      if (c.life <= 0) {
        state.coins.splice(i, 1);
        continue;
      }

      // Parabolic bounce physics
      if (c.z > 0 || c.vz > 0) {
        c.vz -= 1280 * dt;
        c.z += c.vz * dt;
        if (c.z <= 0) {
          c.z = 0;
          if (Math.abs(c.vz) > 95) {
            c.vz = -c.vz * 0.44;
          } else {
            c.vz = 0;
          }
        }
      }

      if (p && p.alive && c.age > 0.22) {
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < coinMagR || c.magnetized) {
          c.magnetized = true;
          const pull = p.berserkTimer > 0 ? 1150 : 880;
          c.vx = lerp(c.vx, (dx / dist) * pull, Math.min(1, dt * 14));
          c.vy = lerp(c.vy, (dy / dist) * pull, Math.min(1, dt * 14));
        }
        if (dist < 42) {
          state.coins.splice(i, 1);
          state.runGold += c.value;
          SFX.coin(state.time);
          hapticCoinTap(state.time);
          if (ui && ui.goldPill && state.coins.length % 4 === 0) {
            ui.goldPill.classList.add('bump');
            setTimeout(() => { if (ui && ui.goldPill) ui.goldPill.classList.remove('bump'); }, 110);
          }
          continue;
        }
      }

      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (!c.magnetized) {
        const drag = Math.pow(0.08, dt);
        c.vx *= drag;
        c.vy *= drag;
      }
      c.x = clamp(c.x, ARENA_PAD + 16, WORLD_W - ARENA_PAD - 16);
      c.y = clamp(c.y, ARENA_PAD + 16, WORLD_H - ARENA_PAD - 16);
    }

    // Ragdoll flying units
    for (let i = state.ragdolls.length - 1; i >= 0; i--) {
      const r = state.ragdolls[i];
      r.life -= dt;
      if (r.life <= 0) {
        state.ragdolls.splice(i, 1);
        continue;
      }
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.vz -= 1100 * dt;
      r.z += r.vz * dt;
      if (r.z < 0) {
        r.z = 0;
        r.vz = -r.vz * 0.42;
        r.vx *= 0.72;
        r.vy *= 0.72;
        spawnBurstParticles(r.x, r.y, '#ffffff', 2, 95);
      }
      r.angle += r.rotSpeed * dt;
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
      pt.vx *= Math.pow(0.12, dt);
      pt.vy *= Math.pow(0.12, dt);
    }

    // Shockwaves
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        state.shockwaves.splice(i, 1);
        continue;
      }
      const prog = 1 - sw.life / sw.maxLife;
      sw.r = lerp(18, sw.maxR, 1 - Math.pow(1 - prog, 3));
    }

    // Lightning bolts
    for (let i = state.lightningBolts.length - 1; i >= 0; i--) {
      state.lightningBolts[i].life -= dt;
      if (state.lightningBolts[i].life <= 0) state.lightningBolts.splice(i, 1);
    }

    // Slash arcs
    for (let i = state.slashArcs.length - 1; i >= 0; i--) {
      state.slashArcs[i].life -= dt;
      if (state.slashArcs[i].life <= 0) state.slashArcs.splice(i, 1);
    }

    // Floating texts
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        state.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.35, dt);
    }

    // Camera smooth tracking & dynamic zoom out as swarm grows huge
    if (p) {
      const lookAheadX = p.vx * 0.22;
      const lookAheadY = p.vy * 0.22;
      state.camX = lerp(state.camX, p.x + lookAheadX, Math.min(1, dt * 6.5));
      state.camY = lerp(state.camY, p.y + lookAheadY, Math.min(1, dt * 6.5));

      const targetZoom = clamp(1.06 - Math.sqrt(Math.max(1, p.armyCount)) * 0.036, 0.72, 1.04);
      state.camZoom = lerp(state.camZoom, targetZoom, Math.min(1, dt * 2.6));
    }

    state.shake *= Math.pow(0.002, dt);
    if (state.shake < 0.2) state.shake = 0;
    state.zoomPop *= Math.pow(0.004, dt);
    if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt * 1.8);
    if (state.dangerVignette > 0) state.dangerVignette = Math.max(0, state.dangerVignette - dt * 0.9);
  }

  // ===== HUD, UPGRADES, CLOUD SAVE & GLOBAL LEADERBOARD =====
  function computeRunScore() {
    return Math.floor(state.peakArmy * 120 + state.crushes * 850 + state.runGold * 0.45);
  }

  function updateHudUI() {
    if (!ui || !state.player) return;
    const p = state.player;
    const era = ERAS[p.eraIdx] || ERAS[0];
    const nextEra = ERAS[p.eraIdx + 1] || null;

    ui.eraBadge.textContent = `${era.icon} ${era.name}`;
    ui.eraBadge.style.background = era.badgeBg;
    ui.eraBadge.style.color = p.eraIdx >= 2 && p.eraIdx <= 4 ? '#ffffff' : '#1c1917';

    if (nextEra) {
      ui.eraNext.textContent = `NEXT: ${nextEra.minUnits}`;
      const span = Math.max(1, nextEra.minUnits - era.minUnits);
      const pct = clamp(((p.armyCount - era.minUnits) / span) * 100, 6, 100);
      ui.eraBarFill.style.width = `${pct.toFixed(1)}%`;
    } else {
      ui.eraNext.textContent = 'MAX TIER!';
      ui.eraBarFill.style.width = '100%';
    }

    if (state.lastArmyUi !== p.armyCount) {
      state.lastArmyUi = p.armyCount;
      ui.armyVal.textContent = String(p.armyCount);
    }

    const gInt = Math.floor(state.runGold);
    if (state.lastGoldUi !== gInt) {
      state.lastGoldUi = gInt;
      ui.goldVal.textContent = gInt.toLocaleString();
    }

    if (state.crushStreak >= 2) {
      ui.streakTag.classList.remove('hidden');
      ui.streakTag.textContent = `${state.crushStreak}x`;
    } else {
      ui.streakTag.classList.add('hidden');
    }

    if (state.crushes > 0) {
      ui.crushesPill.classList.remove('hidden');
      ui.crushesVal.textContent = String(state.crushes);
    } else {
      ui.crushesPill.classList.add('hidden');
    }

    if (state.hasSteered || state.runTime > 4.2) {
      ui.steerHint.classList.add('hide');
    }

    // Live Top-5 Army Leaderboard
    const sorted = state.squads
      .filter(s => s.alive)
      .sort((a, b) => b.armyCount - a.armyCount)
      .slice(0, 5);
    let html = '';
    for (let i = 0; i < sorted.length; i++) {
      const sq = sorted[i];
      const crown = i === 0 ? '👑 ' : `${i + 1}. `;
      html += `<div class="lb-row${sq.isPlayer ? ' is-player' : ''}">` +
        `<div class="lb-row-left">` +
        `<span class="lb-dot" style="background:${sq.color}"></span>` +
        `<span class="lb-name">${crown}${sq.name}</span>` +
        `</div>` +
        `<span>${sq.armyCount}</span>` +
        `</div>`;
    }
    ui.liveLbRows.innerHTML = html;
  }

  function updateBerserkButtonUI() {
    if (!ui || !state.player) return;
    const p = state.player;
    const cfg = getCfg();
    const maxCd = Math.max(2.5, cfg.berserkCooldown);

    if (p.berserkTimer > 0) {
      ui.berserkBtn.className = 'berserk-btn active';
      ui.berserkLbl.textContent = 'VORTEX';
      ui.berserkSub.textContent = `${p.berserkTimer.toFixed(1)}s`;
      const frac = clamp(p.berserkTimer / BERSERK_DURATION, 0, 1);
      ui.berserkRingFg.style.strokeDashoffset = (RING_CIRC * (1 - frac)).toFixed(1);
    } else if (p.berserkCd > 0) {
      ui.berserkBtn.className = 'berserk-btn cooling';
      ui.berserkLbl.textContent = `${p.berserkCd.toFixed(1)}s`;
      ui.berserkSub.textContent = `WIPE -${BERSERK_WIPE_REFUND.toFixed(1)}s`;
      const frac = clamp(1 - p.berserkCd / maxCd, 0, 1);
      ui.berserkRingFg.style.strokeDashoffset = (RING_CIRC * (1 - frac)).toFixed(1);
    } else {
      ui.berserkBtn.className = 'berserk-btn ready';
      ui.berserkLbl.textContent = 'BERSERK';
      ui.berserkSub.textContent = 'MAGNET';
      ui.berserkRingFg.style.strokeDashoffset = '0';
    }
  }

  function updateStatusStripUI() {
    if (!ui || !state.player) return;
    const chips = [];
    if (state.player.berserkTimer > 0) {
      chips.push(`<div class="status-chip">🧲 VORTEX ${state.player.berserkTimer.toFixed(1)}s</div>`);
    }
    if (state.chests.length > 0) {
      chips.push(`<div class="status-chip gold">👑 BOSS CHEST LIVE!</div>`);
    }
    ui.statusStrip.innerHTML = chips.join('');
  }

  function updateMuteButton() {
    if (!ui || !ui.muteBtn) return;
    ui.muteBtn.textContent = cloudState.soundOn ? '🔊' : '🔇';
  }

  async function showResultScreen() {
    state.phase = 'RESULT';
    const score = computeRunScore();
    const earned = Math.floor(state.runGold);
    cloudState.bankGold += earned;
    cloudState.totalCrushes += state.crushes;
    if (score > cloudState.bestScore) cloudState.bestScore = score;
    if (state.peakArmy > cloudState.bestArmy) cloudState.bestArmy = state.peakArmy;

    saveCloudState();

    // Submit score to Astrocade Global Leaderboard
    try {
      if (score > 0) {
        await lib.addPlayerScoreToLeaderboard?.(score);
      }
    } catch (_) {}
    await refreshGlobalLeaderboard();

    const era = ERAS[state.peakEraIdx] || ERAS[0];
    ui.resEraPill.textContent = `${era.icon} ${era.name}`;
    ui.resTitle.textContent = state.peakArmy >= 60 ? 'SWARM LEGEND!' : (state.crushes >= 3 ? 'CRUSHING RUN!' : 'SWARM FALLEN!');
    ui.resCause.textContent = state.deathCause || 'Epic battle!';
    ui.resPeakArmy.textContent = String(state.peakArmy);
    ui.resCrushes.textContent = String(state.crushes);
    ui.resGold.textContent = `+${formatMoney(earned)}`;
    ui.resScore.textContent = score.toLocaleString();
    ui.resBestScore.textContent = `🏆 BEST: ${cloudState.bestScore.toLocaleString()}`;
    ui.resBankGold.textContent = `🪙 BANK: ${formatMoney(cloudState.bankGold)}`;
    ui.shareStatus.textContent = '';

    renderUpgradeCards();
    renderGlobalLeaderboard();
    ui.resultOverlay.classList.remove('hidden');
  }

  // ===== CLOUD PERSISTENCE (BARE lib) =====
  async function loadCloudAndLeaderboard() {
    try {
      const res = await lib.getUserGameState?.();
      const d = res?.state && typeof res.state === 'object' ? res.state : (res && typeof res === 'object' ? res : null);
      if (d) {
        if (typeof d.bankGold === 'number') cloudState.bankGold = Math.max(0, Math.floor(d.bankGold));
        if (typeof d.bestScore === 'number') cloudState.bestScore = Math.max(0, Math.floor(d.bestScore));
        if (typeof d.bestArmy === 'number') cloudState.bestArmy = Math.max(0, Math.floor(d.bestArmy));
        if (typeof d.totalCrushes === 'number') cloudState.totalCrushes = Math.max(0, Math.floor(d.totalCrushes));
        if (typeof d.startSquadLv === 'number') cloudState.startSquadLv = clamp(Math.floor(d.startSquadLv), 1, 5);
        if (typeof d.magnetLv === 'number') cloudState.magnetLv = clamp(Math.floor(d.magnetLv), 1, 5);
        if (typeof d.coinValueLv === 'number') cloudState.coinValueLv = clamp(Math.floor(d.coinValueLv), 1, 5);
        if (typeof d.soundOn === 'boolean') cloudState.soundOn = d.soundOn;
      }
    } catch (_) {}
    await refreshGlobalLeaderboard();
    updateMuteButton();
    syncBgmPlayback();
  }

  function saveCloudState() {
    try {
      lib.saveUserGameState?.({
        bankGold: cloudState.bankGold,
        bestScore: cloudState.bestScore,
        bestArmy: cloudState.bestArmy,
        totalCrushes: cloudState.totalCrushes,
        startSquadLv: cloudState.startSquadLv,
        magnetLv: cloudState.magnetLv,
        coinValueLv: cloudState.coinValueLv,
        soundOn: cloudState.soundOn,
      });
    } catch (_) {}
  }

  async function refreshGlobalLeaderboard() {
    try {
      const res = await lib.getTopNEntriesFromLeaderboard?.(5);
      const entries = Array.isArray(res) ? res : (Array.isArray(res?.entries) ? res.entries : []);
      state.globalLeaderboard = entries.slice(0, 5);
    } catch (_) {}
  }

  function renderUpgradeCards() {
    if (!ui || !ui.upgradeGrid) return;
    ui.upgradeGrid.innerHTML = '';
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
      btn.innerHTML =
        `<span class="upg-ico">${def.icon}</span>` +
        `<span class="upg-name">${def.name}</span>` +
        `<span class="upg-lv">LV ${lv}/${def.maxLv}</span>` +
        `<span class="upg-desc">${def.desc(lv)}</span>` +
        `<span class="upg-cost">${maxed ? 'MAXED' : formatMoney(cost)}</span>`;

      if (canBuy) {
        btn.addEventListener('click', () => {
          if (cloudState.bankGold < cost || cloudState[def.key] >= def.maxLv) return;
          cloudState.bankGold -= cost;
          cloudState[def.key]++;
          SFX.unlock();
          SFX.upgrade();
          hapticSuccess();
          saveCloudState();
          ui.resBankGold.textContent = `🪙 BANK: ${formatMoney(cloudState.bankGold)}`;
          renderUpgradeCards();
        });
      }
      ui.upgradeGrid.appendChild(btn);
    }
  }

  function renderGlobalLeaderboard() {
    if (!ui || !ui.globalLbList) return;
    if (!state.globalLeaderboard || state.globalLeaderboard.length === 0) {
      ui.globalLbList.innerHTML = '<div class="glb-empty">PLAY TO CLAIM THE #1 SWARM THRONE!</div>';
      return;
    }
    let html = '';
    for (let i = 0; i < state.globalLeaderboard.length; i++) {
      const e = state.globalLeaderboard[i];
      const name = String(e.username || e.playerName || e.name || `Knight #${i + 1}`).slice(0, 16);
      const val = Number(e.score ?? e.value ?? 0);
      const isMe = Boolean(e.isCurrentUser || e.isMe);
      html += `<div class="glb-row${isMe ? ' me' : ''}">` +
        `<span>#${i + 1} ${name}</span>` +
        `<span>${val.toLocaleString()}</span>` +
        `</div>`;
    }
    ui.globalLbList.innerHTML = html;
  }

  // ===== 720x1080 "SWARM GOD" SHARE CARD GENERATOR =====
  function generateShareCardDataUrl() {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1080;
    const g = c.getContext('2d');
    const era = ERAS[state.peakEraIdx] || ERAS[0];
    const score = computeRunScore();

    // Royal sunburst background
    const bg = g.createRadialGradient(360, 360, 40, 360, 480, 760);
    bg.addColorStop(0, '#1e3a8a');
    bg.addColorStop(0.55, '#0f172a');
    bg.addColorStop(1, '#020617');
    g.fillStyle = bg;
    g.fillRect(0, 0, 720, 1080);

    // Sunburst rays
    g.save();
    g.translate(360, 390);
    for (let i = 0; i < 16; i++) {
      g.rotate((Math.PI * 2) / 16);
      g.fillStyle = i % 2 === 0 ? 'rgba(251, 191, 36, 0.08)' : 'rgba(56, 189, 248, 0.05)';
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(-42, -560);
      g.lineTo(42, -560);
      g.closePath();
      g.fill();
    }
    g.restore();

    // Gold outer frame
    g.strokeStyle = '#fbbf24';
    g.lineWidth = 8;
    g.strokeRect(20, 20, 680, 1040);

    // Header
    g.textAlign = 'center';
    g.fillStyle = '#fef08a';
    g.font = '900 58px Inter, system-ui, sans-serif';
    g.fillText('SWARM KING.io', 360, 108);

    g.fillStyle = '#38bdf8';
    g.font = '900 24px Inter, system-ui, sans-serif';
    g.fillText('SWARM GOD BATTLE RECORD', 360, 148);

    // Era Badge Pill
    g.fillStyle = era.aura;
    roundRectPath(g, 165, 174, 390, 56, 28);
    g.fill();
    g.fillStyle = '#0f172a';
    g.font = '900 28px Inter, system-ui, sans-serif';
    g.fillText(`${era.icon} ${era.name}`, 360, 212);

    // Center Hero Showcase
    const glow = g.createRadialGradient(360, 415, 20, 360, 415, 195);
    glow.addColorStop(0, era.glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(360, 415, 195, 0, Math.PI * 2);
    g.fill();

    // Mini orbiting warriors around hero
    const heroImg = getLoadedSprite('hero_knight');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const mx = 360 + Math.cos(a) * 140;
      const my = 420 + Math.sin(a) * 100;
      g.fillStyle = 'rgba(56, 189, 248, 0.32)';
      g.beginPath();
      g.arc(mx, my, 28, 0, Math.PI * 2);
      g.fill();
      if (heroImg) {
        g.drawImage(heroImg, mx - 24, my - 24, 48, 48);
      } else {
        drawProceduralKnight(g, mx, my, 20, '#fbbf24', '#38bdf8', false);
      }
    }

    if (heroImg) {
      g.drawImage(heroImg, 360 - 94, 415 - 94, 188, 188);
    } else {
      drawProceduralKnight(g, 360, 415, 76, '#fbbf24', era.aura, true);
    }

    // 4 Stat Boxes
    const stats = [
      { lbl: 'PEAK ARMY', val: String(state.peakArmy), col: '#fde047' },
      { lbl: 'SQUADS CRUSHED', val: String(state.crushes), col: '#fca5a5' },
      { lbl: 'GOLD LOOTED', val: formatMoney(state.runGold), col: '#fbbf24' },
      { lbl: 'GLOBAL SCORE', val: score.toLocaleString(), col: '#7dd3fc' },
    ];
    for (let i = 0; i < stats.length; i++) {
      const colIdx = i % 2;
      const rowIdx = Math.floor(i / 2);
      const bx = 56 + colIdx * 314;
      const by = 626 + rowIdx * 158;
      g.fillStyle = 'rgba(15, 23, 42, 0.86)';
      g.strokeStyle = 'rgba(251, 191, 36, 0.5)';
      g.lineWidth = 3;
      roundRectPath(g, bx, by, 294, 136, 22);
      g.fill();
      g.stroke();

      g.fillStyle = '#94a3b8';
      g.font = '800 20px Inter, system-ui, sans-serif';
      g.fillText(stats[i].lbl, bx + 147, by + 44);
      g.fillStyle = stats[i].col;
      g.font = '900 46px Inter, system-ui, sans-serif';
      g.fillText(stats[i].val, bx + 147, by + 104);
    }

    // Footer CTA
    g.fillStyle = 'rgba(251, 191, 36, 0.16)';
    roundRectPath(g, 56, 956, 608, 72, 20);
    g.fill();
    g.fillStyle = '#fef08a';
    g.font = '900 26px Inter, system-ui, sans-serif';
    g.fillText('CAN YOU BEAT MY SWARM? · ASTROCADE', 360, 1002);

    return c.toDataURL('image/png');
  }

  function roundRectPath(g, x, y, w, h, r) {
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

  // ===== RENDERING ENGINE (BRIGHT 60FPS VIBRANT COLOSSEUM!) =====
  function drawProceduralKnight(g, x, y, r, bodyCol, accentCol, isLeader) {
    g.save();
    g.translate(x, y);

    // Body armor sphere
    const grad = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.12, 0, 0, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.28, bodyCol);
    grad.addColorStop(1, '#78350f');
    g.fillStyle = grad;
    g.strokeStyle = '#0f172a';
    g.lineWidth = Math.max(2, r * 0.12);
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Cyber visor
    g.fillStyle = accentCol;
    roundRectPath(g, -r * 0.56, -r * 0.34, r * 1.12, r * 0.36, r * 0.18);
    g.fill();
    g.strokeStyle = '#0f172a';
    g.lineWidth = Math.max(1.5, r * 0.08);
    g.stroke();

    // Leader crown crest
    if (isLeader) {
      g.fillStyle = '#fef08a';
      g.beginPath();
      g.moveTo(-r * 0.52, -r * 0.72);
      g.lineTo(-r * 0.35, -r * 1.28);
      g.lineTo(0, -r * 0.94);
      g.lineTo(r * 0.35, -r * 1.28);
      g.lineTo(r * 0.52, -r * 0.72);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.restore();
  }

  function drawProceduralRival(g, x, y, r, color, darkColor, isLeader) {
    g.save();
    g.translate(x, y);
    const grad = g.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.1, 0, 0, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.22, color);
    grad.addColorStop(1, darkColor);
    g.fillStyle = grad;
    g.strokeStyle = '#0f172a';
    g.lineWidth = Math.max(2, r * 0.12);
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Fierce eyes
    g.fillStyle = '#fef08a';
    g.beginPath();
    g.arc(-r * 0.28, -r * 0.12, r * 0.18, 0, Math.PI * 2);
    g.arc(r * 0.28, -r * 0.12, r * 0.18, 0, Math.PI * 2);
    g.fill();

    // Horns for leader
    if (isLeader) {
      g.fillStyle = '#f8fafc';
      g.beginPath();
      g.moveTo(-r * 0.55, -r * 0.6);
      g.lineTo(-r * 0.92, -r * 1.15);
      g.lineTo(-r * 0.18, -r * 0.85);
      g.closePath();
      g.fill();
      g.stroke();

      g.beginPath();
      g.moveTo(r * 0.55, -r * 0.6);
      g.lineTo(r * 0.92, -r * 1.15);
      g.lineTo(r * 0.18, -r * 0.85);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.restore();
  }

  function drawArenaFloor(viewLeft, viewTop, viewRight, viewBottom) {
    // Rich outer border stone
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(viewLeft - 60, viewTop - 60, viewRight - viewLeft + 120, viewBottom - viewTop + 120);

    // Bright sunlit emerald meadow arena floor
    const x0 = Math.max(ARENA_PAD, Math.floor(viewLeft / 120) * 120);
    const y0 = Math.max(ARENA_PAD, Math.floor(viewTop / 120) * 120);
    const x1 = Math.min(WORLD_W - ARENA_PAD, viewRight + 120);
    const y1 = Math.min(WORLD_H - ARENA_PAD, viewBottom + 120);

    ctx.fillStyle = '#22c55e';
    ctx.fillRect(ARENA_PAD, ARENA_PAD, WORLD_W - ARENA_PAD * 2, WORLD_H - ARENA_PAD * 2);

    // Crisp checkerboard grass tiles for high-speed motion readability!
    const tile = 120;
    for (let tx = Math.floor(x0 / tile) * tile; tx < x1; tx += tile) {
      for (let ty = Math.floor(y0 / tile) * tile; ty < y1; ty += tile) {
        if (tx < ARENA_PAD || ty < ARENA_PAD || tx >= WORLD_W - ARENA_PAD || ty >= WORLD_H - ARENA_PAD) continue;
        const even = ((Math.round(tx / tile) + Math.round(ty / tile)) & 1) === 0;
        ctx.fillStyle = even ? '#34d374' : '#26c466';
        const w = Math.min(tile, WORLD_W - ARENA_PAD - tx);
        const h = Math.min(tile, WORLD_H - ARENA_PAD - ty);
        ctx.fillRect(tx, ty, w, h);
      }
    }

    // Center royal golden-stone colosseum rings & cross pathways
    const cx = WORLD_W * 0.5;
    const cy = WORLD_H * 0.5;
    ctx.save();
    ctx.strokeStyle = 'rgba(254, 249, 195, 0.34)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 240, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 560, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ARENA_PAD, cy);
    ctx.lineTo(WORLD_W - ARENA_PAD, cy);
    ctx.moveTo(cx, ARENA_PAD);
    ctx.lineTo(cx, WORLD_H - ARENA_PAD);
    ctx.stroke();
    ctx.restore();

    // 3D beveled fortress boundary walls
    ctx.save();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 12;
    ctx.strokeRect(ARENA_PAD, ARENA_PAD, WORLD_W - ARENA_PAD * 2, WORLD_H - ARENA_PAD * 2);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.strokeRect(ARENA_PAD - 8, ARENA_PAD - 8, WORLD_W - (ARENA_PAD - 8) * 2, WORLD_H - (ARENA_PAD - 8) * 2);
    ctx.restore();
  }

  function drawXpGems(viewLeft, viewTop, viewRight, viewBottom) {
    for (let i = 0; i < state.gems.length; i++) {
      const g = state.gems[i];
      if (g.x < viewLeft - 30 || g.x > viewRight + 30 || g.y < viewTop - 30 || g.y > viewBottom + 30) continue;
      const bob = Math.sin(g.phase) * 4.5;
      const pulse = 1 + Math.sin(g.phase * 1.4) * 0.12;

      // Shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath();
      ctx.ellipse(g.x, g.y + 11, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Golden diamond gem
      ctx.save();
      ctx.translate(g.x, g.y + bob);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(11, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-11, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner facet highlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(5, -1);
      ctx.lineTo(0, 4);
      ctx.lineTo(-5, -1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawNeutralRecruits(viewLeft, viewTop, viewRight, viewBottom) {
    const heroImg = getLoadedSprite('hero_knight');
    for (let i = 0; i < state.neutrals.length; i++) {
      const n = state.neutrals[i];
      if (n.x < viewLeft - 45 || n.x > viewRight + 45 || n.y < viewTop - 45 || n.y > viewBottom + 45) continue;
      const hop = Math.abs(Math.sin(n.phase)) * 7;

      // Glowing recruit ring
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fillStyle = 'rgba(103, 232, 249, 0.28)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(n.x, n.y + 4, 18 + Math.sin(n.phase * 0.7) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
      ctx.beginPath();
      ctx.ellipse(n.x, n.y + 13, 12, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (heroImg) {
        ctx.globalAlpha = 0.92;
        ctx.drawImage(heroImg, n.x - 19, n.y - 21 - hop, 38, 38);
      } else {
        drawProceduralKnight(ctx, n.x, n.y - hop, 14, '#e0f2fe', '#38bdf8', false);
      }

      // Crisp +1 beacon
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.font = '900 12px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('+1', n.x, n.y - 22 - hop);
      ctx.fillText('+1', n.x, n.y - 22 - hop);
      ctx.restore();
    }
  }

  function drawBossChests(viewLeft, viewTop, viewRight, viewBottom) {
    for (let i = 0; i < state.chests.length; i++) {
      const ch = state.chests[i];
      if (ch.x < viewLeft - 90 || ch.x > viewRight + 90 || ch.y < viewTop - 90 || ch.y > viewBottom + 90) continue;
      const pulse = 1 + Math.sin(ch.pulse) * 0.06;
      const shakeX = ch.hitFlash > 0 ? randRange(-5, 5) : 0;

      ctx.save();
      ctx.translate(ch.x + shakeX, ch.y);

      // Golden beacon aura
      const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, 74);
      aura.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
      aura.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI * 2);
      ctx.fill();

      // Drop shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 26, 38, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(pulse, pulse);

      // 3D Golden Chest body
      ctx.fillStyle = ch.hitFlash > 0 ? '#ffffff' : '#f59e0b';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 4;
      roundRectPath(ctx, -34, -22, 68, 46, 10);
      ctx.fill();
      ctx.stroke();

      // Lid trim
      ctx.fillStyle = '#fde047';
      roundRectPath(ctx, -36, -28, 72, 20, 8);
      ctx.fill();
      ctx.stroke();

      // Gold clasp
      ctx.fillStyle = '#fef9c3';
      roundRectPath(ctx, -9, -14, 18, 22, 5);
      ctx.fill();
      ctx.stroke();

      // Crown icon
      ctx.font = '900 22px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('👑', 0, -34);

      // HP Bar
      const hpFrac = clamp(ch.hp / ch.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      roundRectPath(ctx, -38, 32, 76, 10, 5);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      roundRectPath(ctx, -36, 34, 72 * hpFrac, 6, 3);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawSquad(sq, viewLeft, viewTop, viewRight, viewBottom) {
    if (!sq.alive) return;
    const rad = getSquadRadius(sq.armyCount);
    if (sq.x + rad + 80 < viewLeft || sq.x - rad - 80 > viewRight || sq.y + rad + 80 < viewTop || sq.y - rad - 80 > viewBottom) {
      return;
    }

    const era = ERAS[sq.eraIdx] || ERAS[0];
    const heroImg = getLoadedSprite('hero_knight');
    const enemyImg = getLoadedSprite('enemy_red');

    // 1. Berserk Magnet Golden Vortex Rings!
    if (sq.berserkTimer > 0) {
      const vortexR = getPlayerMagnetRange() * 2.1;
      ctx.save();
      ctx.translate(sq.x, sq.y);
      const vGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, vortexR);
      vGrad.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
      vGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.16)');
      vGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = vGrad;
      ctx.beginPath();
      ctx.arc(0, 0, vortexR, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(state.time * 5.2);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
      ctx.lineWidth = 4;
      ctx.setLineDash([28, 22]);
      ctx.beginPath();
      ctx.arc(0, 0, vortexR * 0.65, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(-state.time * 8.5);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, rad + 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Soft team territory ring + pulsing crimson DANGER ring when rival power > player power
    const p = state.player;
    const isDangerThreat = !sq.isPlayer && p && p.alive && getSquadPower(sq) > getSquadPower(p);
    const dangerPulse = isDangerThreat ? (0.5 + 0.5 * Math.sin(state.time * 8.0 + sq.id)) : 0;

    ctx.save();
    if (isDangerThreat) {
      ctx.fillStyle = `rgba(220, 38, 38, ${(0.12 + dangerPulse * 0.10).toFixed(3)})`;
      ctx.strokeStyle = `rgba(239, 68, 68, ${(0.72 + dangerPulse * 0.28).toFixed(3)})`;
      ctx.lineWidth = 3.8 + dangerPulse * 2.2;
      ctx.beginPath();
      ctx.arc(sq.x, sq.y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pulsing outer crimson danger halo
      ctx.strokeStyle = `rgba(244, 63, 94, ${(0.42 + dangerPulse * 0.52).toFixed(3)})`;
      ctx.lineWidth = 4.2 + dangerPulse * 3.0;
      ctx.beginPath();
      ctx.arc(sq.x, sq.y, rad + 8 + dangerPulse * 11, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating dashed predator warning ring
      ctx.translate(sq.x, sq.y);
      ctx.rotate(state.time * 1.45 * (sq.id % 2 === 0 ? 1 : -1));
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 3;
      ctx.setLineDash([18, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, rad + 18 + dangerPulse * 6, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = sq.isPlayer ? era.aura : sq.ringColor;
      ctx.fillStyle = sq.isPlayer ? 'rgba(56, 189, 248, 0.12)' : 'rgba(15, 23, 42, 0.10)';
      ctx.lineWidth = sq.isPlayer ? 3.5 : (sq.isApex ? 3.2 : 2.5);
      ctx.beginPath();
      ctx.arc(sq.x, sq.y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // 3. Speed afterimages during Berserk
    for (let i = 0; i < sq.afterimages.length; i++) {
      const af = sq.afterimages[i];
      ctx.save();
      ctx.globalAlpha = (af.life / af.maxLife) * 0.32;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(af.x, af.y, 30 * era.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Draw bouncy mini-warriors
    const miniSize = sq.isPlayer ? 42 : 38;
    for (let i = 0; i < sq.minions.length; i++) {
      const m = sq.minions[i];
      const hop = Math.abs(Math.sin(m.phase)) * 6.5;
      const sx = m.popScale * (1 + Math.cos(m.phase * 2) * 0.06);
      const sy = m.popScale * (1 - Math.cos(m.phase * 2) * 0.06);

      // Drop shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath();
      ctx.ellipse(m.x, m.y + 13, 12 * m.popScale, 5.5 * m.popScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Team-colored aura ring beneath minion (bright cyan for player mini-warriors, team ring for rivals)
      ctx.fillStyle = sq.isPlayer ? 'rgba(56, 189, 248, 0.34)' : sq.ringColor;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y + 10, 14 * m.popScale, 7 * m.popScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(m.x, m.y - hop);
      ctx.scale(sx, sy);
      if (sq.isPlayer) {
        if (heroImg) {
          ctx.drawImage(heroImg, -miniSize * 0.5, -miniSize * 0.56, miniSize, miniSize);
        } else {
          drawProceduralKnight(ctx, 0, 0, 15, '#fbbf24', '#38bdf8', false);
        }
      } else {
        if (enemyImg) {
          ctx.drawImage(enemyImg, -miniSize * 0.5, -miniSize * 0.56, miniSize, miniSize);
        } else {
          drawProceduralRival(ctx, 0, 0, 14, sq.color, sq.darkColor, false);
        }
      }
      ctx.restore();
    }

    // 5. Draw Squad Leader (scaled by Era with glowing crown aura!)
    const leaderHop = Math.abs(Math.sin(state.time * 8.5 + sq.id)) * 5.5;
    const leaderScale = era.scale * (sq.isPlayer ? 1.08 : 0.96);
    const leaderSpriteSize = 72 * leaderScale;

    // Era glow halo
    ctx.save();
    const lGlow = ctx.createRadialGradient(sq.x, sq.y, 10, sq.x, sq.y, 44 * leaderScale);
    lGlow.addColorStop(0, sq.isPlayer ? era.glow : sq.ringColor);
    lGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lGlow;
    ctx.beginPath();
    ctx.arc(sq.x, sq.y, 44 * leaderScale, 0, Math.PI * 2);
    ctx.fill();

    // Leader shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.beginPath();
    ctx.ellipse(sq.x, sq.y + 24 * leaderScale, 24 * leaderScale, 10 * leaderScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Leader base team ring
    ctx.strokeStyle = sq.isPlayer ? era.aura : sq.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(sq.x, sq.y + 18 * leaderScale, 26 * leaderScale, 12 * leaderScale, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Orbiting stars for Laser Emperor & Galaxy God!
    if (sq.eraIdx >= 4) {
      const orbCount = sq.eraIdx === 5 ? 5 : 3;
      for (let k = 0; k < orbCount; k++) {
        const oa = state.time * 3.4 + (k / orbCount) * Math.PI * 2;
        const ox = sq.x + Math.cos(oa) * (38 * leaderScale);
        const oy = sq.y + Math.sin(oa) * (20 * leaderScale) - leaderHop;
        ctx.fillStyle = sq.eraIdx === 5 ? `hsl(${(state.time * 180 + k * 72) % 360}, 95%, 68%)` : '#e879f9';
        ctx.beginPath();
        ctx.arc(ox, oy, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.translate(sq.x, sq.y - leaderHop);
    if (sq.hitFlash > 0) ctx.filter = 'brightness(1.8)';
    if (sq.isPlayer) {
      if (heroImg) {
        ctx.drawImage(heroImg, -leaderSpriteSize * 0.5, -leaderSpriteSize * 0.58, leaderSpriteSize, leaderSpriteSize);
      } else {
        drawProceduralKnight(ctx, 0, 0, 28 * leaderScale, '#fbbf24', era.aura, true);
      }
    } else {
      if (enemyImg) {
        ctx.drawImage(enemyImg, -leaderSpriteSize * 0.5, -leaderSpriteSize * 0.58, leaderSpriteSize, leaderSpriteSize);
      } else {
        drawProceduralRival(ctx, 0, 0, 26 * leaderScale, sq.color, sq.darkColor, true);
      }
    }
    ctx.filter = 'none';

    // Golden Crown above evolved player or Apex Predator leader
    if ((sq.isPlayer && sq.eraIdx >= 1) || (!sq.isPlayer && sq.isApex)) {
      ctx.font = `900 ${Math.round(24 * Math.min(1.35, leaderScale))}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('👑', 0, -leaderSpriteSize * 0.54);
    }
    ctx.restore();

    // 6. Floating Army Count & Tactical Readability Badge
    drawSquadBadge(sq, leaderSpriteSize, era);
  }

  function drawSquadBadge(sq, leaderSpriteSize, era) {
    const p = state.player;
    const hasCrown = (sq.isPlayer && sq.eraIdx >= 1) || (!sq.isPlayer && sq.isApex);
    const bx = sq.x;
    const by = sq.y - leaderSpriteSize * 0.65 - (hasCrown ? 26 : 12);

    let dangerTag = '';
    let isDanger = false;
    let borderCol = sq.isPlayer ? '#fef08a' : sq.color;
    if (!sq.isPlayer && p && p.alive) {
      const pPow = getSquadPower(p);
      const rPow = getSquadPower(sq);
      if (rPow > pPow) {
        isDanger = true;
        dangerTag = '☠️ ';
        borderCol = '#ef4444';
      } else if (rPow < pPow * 0.85) {
        dangerTag = '⚔️ ';
        borderCol = '#4ade80';
      }
    }

    const label = sq.isPlayer ? `${era.icon} ${sq.armyCount}` : `${dangerTag}${sq.name} · ${sq.armyCount}`;
    ctx.save();
    ctx.font = '900 15px Inter, system-ui, sans-serif';
    const textW = ctx.measureText(label).width;
    const pillW = Math.max(66, textW + 22);
    const pillH = 26;

    ctx.fillStyle = isDanger ? 'rgba(69, 10, 10, 0.92)' : (sq.isPlayer ? 'rgba(15, 23, 42, 0.90)' : 'rgba(15, 23, 42, 0.84)');
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = isDanger ? 3 : 2.5;
    roundRectPath(ctx, bx - pillW * 0.5, by - pillH * 0.5, pillW, pillH, 13);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = sq.isPlayer ? '#fef08a' : (isDanger ? '#fecaca' : '#f8fafc');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx, by + 1);

    // Pulsing crimson DANGER banner above stronger rivals
    if (isDanger) {
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 8.5 + sq.id);
      const dScale = 1 + pulse * 0.08;
      const dText = '☠️ DANGER';
      ctx.translate(bx, by - 27);
      ctx.scale(dScale, dScale);
      ctx.font = '900 13px Inter, system-ui, sans-serif';
      const dw = Math.max(92, ctx.measureText(dText).width + 18);
      const dh = 22;
      ctx.fillStyle = `rgba(220, 38, 38, ${(0.84 + pulse * 0.16).toFixed(3)})`;
      ctx.strokeStyle = '#fecaca';
      ctx.lineWidth = 2;
      roundRectPath(ctx, -dw * 0.5, -dh * 0.5, dw, dh, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(dText, 0, 1);
    }
    ctx.restore();
  }

  function drawCoins(viewLeft, viewTop, viewRight, viewBottom) {
    for (let i = 0; i < state.coins.length; i++) {
      const c = state.coins[i];
      if (c.x < viewLeft - 24 || c.x > viewRight + 24 || c.y < viewTop - 24 || c.y > viewBottom + 24) continue;
      const flip = Math.max(0.22, Math.abs(Math.cos(c.spin)));

      // Ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + 8, 9, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Spinning 3D gold coin
      ctx.save();
      ctx.translate(c.x, c.y - c.z);
      ctx.scale(flip, 1);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(-2, -2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawRagdolls() {
    const heroImg = getLoadedSprite('hero_knight');
    const enemyImg = getLoadedSprite('enemy_red');
    for (let i = 0; i < state.ragdolls.length; i++) {
      const r = state.ragdolls[i];
      const alpha = clamp(r.life / r.maxLife, 0, 1);
      const sz = r.isLeader ? 58 : 34;

      ctx.save();
      ctx.globalAlpha = alpha;
      // Ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.ellipse(r.x, r.y + 10, sz * 0.32, sz * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(r.x, r.y - r.z);
      ctx.rotate(r.angle);
      if (r.isHero && heroImg) {
        ctx.drawImage(heroImg, -sz * 0.5, -sz * 0.5, sz, sz);
      } else if (!r.isHero && enemyImg) {
        ctx.drawImage(enemyImg, -sz * 0.5, -sz * 0.5, sz, sz);
      } else {
        ctx.fillStyle = r.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, sz * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawFXOverlaysWorld() {
    // Shockwaves
    for (let i = 0; i < state.shockwaves.length; i++) {
      const sw = state.shockwaves[i];
      const alpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha * 0.88;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.width * alpha;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Slash arcs
    for (let i = 0; i < state.slashArcs.length; i++) {
      const s = state.slashArcs[i];
      const alpha = clamp(s.life / s.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 4.5 * alpha;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, s.r, -0.85, 0.85);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      const alpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Evolution Lightning Bolts!
    for (let i = 0; i < state.lightningBolts.length; i++) {
      const b = state.lightningBolts[i];
      const alpha = clamp(b.life / b.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 6 * alpha;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let k = 0; k < b.pts.length; k++) {
        if (k === 0) ctx.moveTo(b.pts[k].x, b.pts[k].y);
        else ctx.lineTo(b.pts[k].x, b.pts[k].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Floating combat & jackpot texts
    for (let i = 0; i < state.floatingTexts.length; i++) {
      const ft = state.floatingTexts[i];
      const alpha = clamp(ft.life / ft.maxLife, 0, 1);
      const pop = ft.life > ft.maxLife * 0.82 ? 1.2 : 1.0;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ft.x, ft.y);
      ctx.scale(ft.scale * pop, ft.scale * pop);
      ctx.font = '900 24px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#0f172a';
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }
  }

  // ===== SCREEN-SPACE DIRECTIONAL ARROWS (BOSS CHESTS + OFF-SCREEN APEX WARNINGS) =====
  function drawEdgeIndicators() {
    if (!state.player || !state.player.alive) return;
    const p = state.player;
    const halfW = (CANVAS_W * 0.5) / state.camZoom;
    const halfH = (CANVAS_H * 0.5) / state.camZoom;

    const targets = [];
    for (let i = 0; i < state.chests.length; i++) {
      targets.push({ x: state.chests[i].x, y: state.chests[i].y, kind: 'chest', icon: '👑', color: '#fde047' });
    }
    // Also warn about any stronger rival approaching just off-screen (NO cheap off-screen death!)
    const pPow = getSquadPower(p);
    for (let i = 0; i < state.squads.length; i++) {
      const sq = state.squads[i];
      if (!sq.alive || sq.isPlayer) continue;
      if (getSquadPower(sq) > pPow) {
        const d = Math.hypot(sq.x - p.x, sq.y - p.y);
        if (d < (sq.isApex ? 1200 : 880)) {
          targets.push({ x: sq.x, y: sq.y, kind: 'danger', icon: '☠️', color: '#ef4444' });
        }
      }
    }

    for (let i = 0; i < targets.length; i++) {
      const t = targets[i];
      const dx = t.x - state.camX;
      const dy = t.y - state.camY;
      if (Math.abs(dx) < halfW - 36 && Math.abs(dy) < halfH - 46) continue;

      const ang = Math.atan2(dy, dx);
      const padX = 52;
      const padTop = 185;
      const padBot = 205;
      const maxX = CANVAS_W * 0.5 - padX;
      const maxY = CANVAS_H * 0.5 - (dy < 0 ? padTop : padBot);
      const scale = Math.min(maxX / (Math.abs(Math.cos(ang)) || 0.001), maxY / (Math.abs(Math.sin(ang)) || 0.001));
      const px = clamp(CANVAS_W * 0.5 + Math.cos(ang) * scale, padX, CANVAS_W - padX);
      const py = clamp(CANVAS_H * 0.5 + Math.sin(ang) * scale, padTop, CANVAS_H - padBot);
      const pulse = 1 + Math.sin(state.time * 8 + i) * 0.1;

      ctx.save();
      ctx.translate(px, py);
      ctx.scale(pulse, pulse);

      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = t.color;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(29, 0);
      ctx.lineTo(12, -11);
      ctx.lineTo(12, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '900 18px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.icon, 0, 1);
      ctx.restore();
    }
  }

  function drawFloatingJoystick() {
    if (!state.pointerActive || state.phase !== 'PLAYING') return;
    const dx = state.joyCurrX - state.joyOriginX;
    const dy = state.joyCurrY - state.joyOriginY;
    const dist = Math.hypot(dx, dy);
    const maxR = 66;
    const knobX = state.joyOriginX + (dist > maxR ? (dx / dist) * maxR : dx);
    const knobY = state.joyOriginY + (dist > maxR ? (dy / dist) * maxR : dy);

    ctx.save();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.52)';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(state.joyOriginX, state.joyOriginY, maxR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(knobX, knobY, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawMinimap() {
    if (!mmCtx) return;
    const mw = 116;
    const mh = 116;
    mmCtx.clearRect(0, 0, mw, mh);
    mmCtx.fillStyle = '#0f291e';
    mmCtx.fillRect(0, 0, mw, mh);

    mmCtx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    mmCtx.lineWidth = 2;
    mmCtx.strokeRect(2, 2, mw - 4, mh - 4);

    // Boss chests
    for (let i = 0; i < state.chests.length; i++) {
      const ch = state.chests[i];
      const mx = (ch.x / WORLD_W) * mw;
      const my = (ch.y / WORLD_H) * mh;
      mmCtx.fillStyle = '#fde047';
      mmCtx.beginPath();
      mmCtx.arc(mx, my, 4.5, 0, Math.PI * 2);
      mmCtx.fill();
    }

    // Squads
    const pPow = state.player ? getSquadPower(state.player) : 1;
    for (let i = 0; i < state.squads.length; i++) {
      const sq = state.squads[i];
      if (!sq.alive) continue;
      const mx = (sq.x / WORLD_W) * mw;
      const my = (sq.y / WORLD_H) * mh;
      const r = clamp(2.8 + Math.sqrt(sq.armyCount) * 0.52, 3, 7.5);
      if (sq.isPlayer) {
        mmCtx.fillStyle = '#fef08a';
        mmCtx.strokeStyle = '#0f172a';
        mmCtx.lineWidth = 1.5;
        mmCtx.beginPath();
        mmCtx.arc(mx, my, Math.max(4.5, r), 0, Math.PI * 2);
        mmCtx.fill();
        mmCtx.stroke();
      } else {
        const isThreat = getSquadPower(sq) > pPow;
        if (isThreat) {
          const pRing = 1.6 + Math.sin(state.time * 8 + sq.id) * 1.2;
          mmCtx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
          mmCtx.lineWidth = 1.5;
          mmCtx.beginPath();
          mmCtx.arc(mx, my, r + pRing, 0, Math.PI * 2);
          mmCtx.stroke();
        }
        mmCtx.fillStyle = isThreat ? '#ef4444' : sq.color;
        mmCtx.beginPath();
        mmCtx.arc(mx, my, isThreat ? Math.max(r, 4.2) : r, 0, Math.PI * 2);
        mmCtx.fill();
      }
    }
  }

  function render() {
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const shakeX = state.shake > 0 ? randRange(-state.shake, state.shake) : 0;
    const shakeY = state.shake > 0 ? randRange(-state.shake, state.shake) : 0;
    const zoom = state.camZoom + state.zoomPop;

    ctx.save();
    ctx.translate(CANVAS_W * 0.5 + shakeX, CANVAS_H * 0.5 + shakeY);
    ctx.scale(zoom, zoom);
    ctx.translate(-state.camX, -state.camY);

    const halfW = (CANVAS_W * 0.5) / zoom + 60;
    const halfH = (CANVAS_H * 0.5) / zoom + 60;
    const viewLeft = state.camX - halfW;
    const viewRight = state.camX + halfW;
    const viewTop = state.camY - halfH;
    const viewBottom = state.camY + halfH;

    drawArenaFloor(viewLeft, viewTop, viewRight, viewBottom);
    drawXpGems(viewLeft, viewTop, viewRight, viewBottom);
    drawNeutralRecruits(viewLeft, viewTop, viewRight, viewBottom);
    drawBossChests(viewLeft, viewTop, viewRight, viewBottom);
    drawCoins(viewLeft, viewTop, viewRight, viewBottom);

    // Sort squads by Y for clean visual layering
    const renderSquads = state.squads.filter(s => s.alive).sort((a, b) => a.y - b.y);
    for (let i = 0; i < renderSquads.length; i++) {
      drawSquad(renderSquads[i], viewLeft, viewTop, viewRight, viewBottom);
    }

    drawRagdolls();
    drawFXOverlaysWorld();
    ctx.restore();

    // Screen-space directional indicators, joystick, flash & danger vignette
    drawEdgeIndicators();
    drawFloatingJoystick();

    if (state.dangerVignette > 0.01) {
      const vg = ctx.createRadialGradient(CANVAS_W * 0.5, CANVAS_H * 0.5, 260, CANVAS_W * 0.5, CANVAS_H * 0.5, 760);
      vg.addColorStop(0, 'rgba(239, 68, 68, 0)');
      vg.addColorStop(1, `rgba(239, 68, 68, ${(state.dangerVignette * 0.52).toFixed(3)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    if (state.screenFlash > 0.01) {
      ctx.fillStyle = state.screenFlashColor;
      ctx.globalAlpha = Math.min(0.45, state.screenFlash);
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  // ===== INPUT HANDLING (1-THUMB 360 ANALOG + WASD / ARROWS / MOUSE) =====
  function updateKeyboardSteering() {
    if (state.pointerActive || state.phase !== 'PLAYING') return;
    let kx = 0;
    let ky = 0;
    if (state.keys['ArrowLeft'] || state.keys['KeyA']) kx -= 1;
    if (state.keys['ArrowRight'] || state.keys['KeyD']) kx += 1;
    if (state.keys['ArrowUp'] || state.keys['KeyW']) ky -= 1;
    if (state.keys['ArrowDown'] || state.keys['KeyS']) ky += 1;
    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      state.steerDx = kx / len;
      state.steerDy = ky / len;
      state.steerMag = 1.0;
      state.hasSteered = true;
    } else {
      state.steerMag = 0;
    }
  }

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
      if (dist > 6) {
        state.steerDx = dx / dist;
        state.steerDy = dy / dist;
        state.steerMag = clamp(dist / 36, 0.25, 1.0);
        state.hasSteered = true;
        // Floating joystick follows gently beyond 70px so rapid U-turns are instant!
        if (dist > 70) {
          const pull = dist - 70;
          state.joyOriginX += (dx / dist) * pull;
          state.joyOriginY += (dy / dist) * pull;
        }
      } else {
        state.steerMag = 0;
      }
    });

    const releasePointer = e => {
      if (state.pointerId !== null && e.pointerId === state.pointerId) {
        state.pointerActive = false;
        state.pointerId = null;
        state.steerMag = 0;
      }
    };
    ui.canvas.addEventListener('pointerup', releasePointer);
    ui.canvas.addEventListener('pointercancel', releasePointer);

    // Giant 132x132px BERSERK MAGNET button (zero-latency pointerdown)
    ui.berserkBtn.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
      activateBerserkMagnet();
    });

    // Keyboard controls
    window.addEventListener('keydown', e => {
      state.keys[e.code] = true;
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (state.phase === 'PLAYING') {
          e.preventDefault();
          activateBerserkMagnet();
        } else if (state.phase === 'RESULT') {
          e.preventDefault();
          startNewRun();
        }
      }
    });
    window.addEventListener('keyup', e => {
      state.keys[e.code] = false;
    });

    // Mute toggle
    ui.muteBtn.addEventListener('click', e => {
      e.stopPropagation();
      cloudState.soundOn = !cloudState.soundOn;
      updateMuteButton();
      SFX.setSoundEnabled(cloudState.soundOn);
      saveCloudState();
      if (cloudState.soundOn) SFX.click();
    });

    // 0.3s Instant Replay
    ui.playAgainBtn.addEventListener('click', () => {
      SFX.unlock();
      SFX.click();
      hapticTap();
      startNewRun();
    });

    // 720x1080 "SWARM GOD" Share Card via bare lib.share?.(...)
    ui.shareBtn.addEventListener('click', async () => {
      SFX.unlock();
      SFX.click();
      const dataUrl = generateShareCardDataUrl();
      const era = ERAS[state.peakEraIdx] || ERAS[0];
      let shared = false;
      try {
        if (typeof lib !== 'undefined' && typeof lib.share === 'function') {
          await lib.share?.({
            image: dataUrl,
            title: `SWARM KING.io · ${state.peakArmy} ARMY ${era.name}!`.slice(0, 48),
            description: `${era.name} · ${state.crushes} Squads Crushed · ${formatMoney(state.runGold)} Looted!`,
            text: `I evolved into ${era.name} with a ${state.peakArmy}-warrior army and crushed ${state.crushes} rivals in SWARM KING.io!`,
          });
          shared = true;
        }
      } catch (_) {
        ui.shareStatus.textContent = 'SHARE CANCELLED';
        return;
      }
      if (shared) {
        ui.shareStatus.textContent = '✓ SWARM GOD CARD SHARED!';
        hapticSuccess();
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

  // ===== MAIN SIMULATION LOOP (dt <= 0.05) =====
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
      updateKeyboardSteering();

      for (let i = 0; i < state.squads.length; i++) {
        const sq = state.squads[i];
        if (!sq.alive) continue;
        if (!sq.isPlayer) updateRivalAI(sq, simDt);
        updateSquadMovement(sq, simDt);
      }

      updatePickupsAndChests(simDt);
      resolveSquadCombat(simDt);
      maintainApexRivals(simDt);
    } else if (state.phase === 'DYING') {
      state.deathDelayTimer -= dt;
      if (state.deathDelayTimer <= 0) {
        showResultScreen();
      }
    }

    updateFXAndRespawns(simDt);

    // Throttled DOM HUD updates (12Hz)
    state.hudAccum += dt;
    if (state.hudAccum >= 0.08) {
      state.hudAccum = 0;
      updateHudUI();
      updateBerserkButtonUI();
      updateStatusStripUI();
    }

    // Minimap updates (8Hz)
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
      armyPill: document.getElementById('armyPill'),
      eraBadge: document.getElementById('eraBadge'),
      eraNext: document.getElementById('eraNext'),
      armyVal: document.getElementById('armyVal'),
      eraBarFill: document.getElementById('eraBarFill'),
      goldPill: document.getElementById('goldPill'),
      goldVal: document.getElementById('goldVal'),
      streakTag: document.getElementById('streakTag'),
      liveLbRows: document.getElementById('liveLbRows'),
      muteBtn: document.getElementById('muteBtn'),
      crushesPill: document.getElementById('crushesPill'),
      crushesVal: document.getElementById('crushesVal'),
      bannerStack: document.getElementById('bannerStack'),
      steerHint: document.getElementById('steerHint'),
      statusStrip: document.getElementById('statusStrip'),
      berserkBtn: document.getElementById('berserkBtn'),
      berserkRingFg: document.getElementById('berserkRingFg'),
      berserkLbl: document.getElementById('berserkLbl'),
      berserkSub: document.getElementById('berserkSub'),
      resultOverlay: document.getElementById('resultOverlay'),
      resEraPill: document.getElementById('resEraPill'),
      resTitle: document.getElementById('resTitle'),
      resCause: document.getElementById('resCause'),
      resPeakArmy: document.getElementById('resPeakArmy'),
      resCrushes: document.getElementById('resCrushes'),
      resGold: document.getElementById('resGold'),
      resScore: document.getElementById('resScore'),
      resBestScore: document.getElementById('resBestScore'),
      resBankGold: document.getElementById('resBankGold'),
      upgradeGrid: document.getElementById('upgradeGrid'),
      globalLbList: document.getElementById('globalLbList'),
      playAgainBtn: document.getElementById('playAgainBtn'),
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

    try {
      lib.showGameParameters?.({
        name: 'SWARM KING.io',
        params: {
          'Rival Squads': {
            key: 'rivalSquads',
            type: 'slider',
            min: 4,
            max: 10,
            step: 1,
            onChange: val => {
              cfg.rivalSquads = clamp(Math.round(Number(val) || 8), 4, 10);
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
          'Boss Chest Rate': {
            key: 'chestFrequency',
            type: 'dropdown',
            options: [
              { label: 'Normal', value: 'normal' },
              { label: 'High (Default)', value: 'high' },
              { label: 'Insane', value: 'insane' },
            ],
            onChange: val => {
              cfg.chestFrequency = String(val || 'high');
            },
          },
          'Berserk Magnet CD (s)': {
            key: 'berserkCooldown',
            type: 'slider',
            min: 5.0,
            max: 12.0,
            step: 0.5,
            onChange: val => {
              cfg.berserkCooldown = Number(val) || 8.5;
              if (ui) updateBerserkButtonUI();
            },
          },
        },
      });
    } catch (_) {}

    let editBanner = document.getElementById('astrocadeEditBanner');
    if (currentMode === 'edit') {
      if (!editBanner) {
        editBanner = document.createElement('div');
        editBanner.id = 'astrocadeEditBanner';
        editBanner.textContent = 'EDIT MODE · TUNE RIVAL SQUADS, SPEED, CHESTS & BERSERK CD';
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
      // Apply cloud-unlocked Start Squad bonus cleanly if loaded right at boot
      if (cloudState.startSquadLv > 1 && state.runTime < 0.8 && state.player && state.player.alive) {
        const bonus = getStartSquadSize() - state.player.armyCount;
        if (bonus > 0) addUnitsToSquad(state.player, bonus);
        updateHudUI();
      }
    } else {
      updateHudUI();
      updateBerserkButtonUI();
    }
  }

  window.run = run;
  window.__swarmKingSim = {
    state,
    stepSimulation,
    render,
    activateBerserkMagnet,
    startNewRun,
    generateShareCardDataUrl,
    spawnBossChest,
    addUnitsToSquad,
    getSquadPower,
  };

  // Standalone browser fallback when Astrocade host is absent
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => { if (!booted && typeof lib === 'undefined') run('play'); }, 50);
    });
  } else {
    setTimeout(() => { if (!booted && typeof lib === 'undefined') run('play'); }, 50);
  }
})();
