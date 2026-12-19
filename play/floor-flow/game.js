(() => {
  'use strict';

  const THREE = window.THREE;

  // ===== WORLD & ELEVATOR ARENA CONSTANTS =====
  const ARENA_SIZE = 24;
  const ARENA_HALF = ARENA_SIZE * 0.5; // 12
  const PLAY_BOUND = ARENA_HALF - 1.35; // 10.65
  const DASH_RING_CIRC = 2 * Math.PI * 44; // 276.46

  const PLAYER_RADIUS = 0.58;
  const BASE_MOVE_SPEED = 11.4;
  const BASE_DASH_CD = 2.65;
  const DASH_DURATION = 0.25;
  const DASH_SPEED = 31.0;
  const COMBO_WINDOW = 4.6;
  const GOAL_DURATION = 20.0;

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  const DEFAULT_CONFIG = {
    enemySpeed: 1.0,
    fireRateMult: 1.0,
    ascentSpeedMult: 1.0,
    startingCash: 0,
  };

  const BOSS_NAMES = [
    'SHOGUN-V WARDEN',
    'KAGUTSUCHI CORE',
    'AMATERASU TITAN',
    'RAIJU OVERLORD',
  ];

  const RANKS = [
    { minScore: 0,     name: 'METRO COURIER' },
    { minScore: 900,   name: 'SKYLINE RUNNER' },
    { minScore: 2400,  name: 'GLASS PHANTOM' },
    { minScore: 5200,  name: 'PENTHOUSE ACE' },
    { minScore: 9500,  name: 'TOWER ARCHITECT' },
    { minScore: 16000, name: 'SHIBUYA LEGEND' },
  ];

  // 6 Synergy Relics for Between-Floor 3-Card Draft
  const RELIC_DEFS = [
    {
      id: 'chain',
      name: 'CHAIN LIGHTNING',
      short: 'CHAIN',
      accent: 'cyan',
      desc: 'Bolts arc high-voltage cyan lightning to +2 nearby hostiles for 65% damage.',
      svg: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M13 2L4.5 13H11l-1 9 9.5-11.5H13L13 2z" fill="#06b6d4" stroke="#0f172a" stroke-width="1.5" stroke-linejoin="miter"/></svg>',
    },
    {
      id: 'ricochet',
      name: 'RICOCHET PRISM',
      short: 'PRISM',
      accent: 'amber',
      desc: 'Energy bolts ricochet +2× off tempered glass walls & foes with +20% damage per bounce.',
      svg: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 18l6-11 4 7 6-9" fill="none" stroke="#0f172a" stroke-width="2.2" stroke-linecap="square"/><path d="M16 5h4v4" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="square"/></svg>',
    },
    {
      id: 'blades',
      name: 'ORBITING BLADES',
      short: 'BLADE',
      accent: 'cyan',
      desc: 'Deploy +2 spinning titanium-cyan plasma glaives slicing enemies & vaporizing enemy shots.',
      svg: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="7.5" fill="none" stroke="#06b6d4" stroke-width="2" stroke-dasharray="6 4"/><polygon points="12,3 15,8 12,10 9,8" fill="#0f172a"/><polygon points="12,21 9,16 12,14 15,16" fill="#f59e0b"/></svg>',
    },
    {
      id: 'shockdash',
      name: 'SHOCKWAVE DASH',
      short: 'SHOCK',
      accent: 'amber',
      desc: 'Dash unleashes an expanding cyan-gold shockwave clearing shots & blasting foes (-20% CD).',
      svg: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="8.5" fill="none" stroke="#f59e0b" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="#06b6d4"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3" stroke="#0f172a" stroke-width="2" stroke-linecap="square"/></svg>',
    },
    {
      id: 'turret',
      name: 'OVERDRIVE TURRET',
      short: 'TURRET',
      accent: 'cyan',
      desc: 'Summon or overclock a hovering autonomous twin-cannon drone firing amber-cyan bursts.',
      svg: '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="6" y="7" width="12" height="10" rx="2" fill="none" stroke="#0f172a" stroke-width="2"/><path d="M9 7V3M15 7V3M4 12h2M18 12h2" stroke="#06b6d4" stroke-width="2.2" stroke-linecap="square"/><circle cx="12" cy="12" r="2.2" fill="#f59e0b"/></svg>',
    },
    {
      id: 'vamp',
      name: 'VAMP SHIELD',
      short: 'AEGIS',
      accent: 'amber',
      desc: 'Heal +1 HP, gain a rechargeable Aegis shield every floor, and restore +1 HP per 14 shatters.',
      svg: '<svg viewBox="0 0 24 24" width="22" height="22"><polygon points="12,2.5 20,6.5 18,16 12,21.5 6,16 4,6.5" fill="none" stroke="#0f172a" stroke-width="2"/><polygon points="12,6.5 16,12 12,17.5 8,12" fill="#f59e0b"/></svg>',
    },
  ];

  // Persistent Cloud Upgrades
  const UPGRADE_DEFS = [
    {
      key: 'maxHpLv',
      name: 'MAX HP',
      maxLv: 5,
      costs: [280, 620, 1200, 2100],
      desc: lv => `${3 + lv} HP Bars`,
    },
    {
      key: 'firepowerLv',
      name: 'FIREPOWER',
      maxLv: 5,
      costs: [320, 720, 1350, 2350],
      desc: lv => `+${(lv - 1) * 22}% Bolt DMG`,
    },
    {
      key: 'speedLv',
      name: 'MOVE SPEED',
      maxLv: 5,
      costs: [260, 580, 1150, 2000],
      desc: lv => `+${(lv - 1) * 10}% Glide`,
    },
  ];

  // Cycling 20s Micro-Goals
  const MICRO_GOAL_BUILDERS = [
    loop => {
      const target = 4 + loop * 2;
      const reward = 180 + loop * 70;
      return { type: 'kill', target, reward, progress: 0, timeLeft: GOAL_DURATION, label: `SHATTER ${target} HOSTILES → +$${reward}` };
    },
    loop => {
      const target = Math.min(8, 3 + loop);
      const reward = 220 + loop * 80;
      return { type: 'flow', target, reward, progress: 0, timeLeft: GOAL_DURATION, label: `HIT ×${target} FLOW STATE → +$${reward}` };
    },
    loop => {
      const target = 2 + Math.min(3, loop);
      const reward = 190 + loop * 70;
      return { type: 'dash', target, reward, progress: 0, timeLeft: GOAL_DURATION, label: `TACTICAL DASH ${target}× → +$${reward}` };
    },
    loop => {
      const target = 140 + loop * 100;
      const reward = 200 + loop * 80;
      return { type: 'cash', target, reward, progress: 0, timeLeft: GOAL_DURATION, label: `COLLECT $${target} CREDITS → +$${reward}` };
    },
    loop => {
      const target = 1;
      const reward = 260 + loop * 90;
      return { type: 'floor', target, reward, progress: 0, timeLeft: GOAL_DURATION, label: `CLEAR FLOOR FAST → +$${reward}` };
    },
  ];

  const FALLBACK_LB = [
    { name: 'KAZE // SHIBUYA', score: 14200 },
    { name: 'MIRROR-09',       score: 10850 },
    { name: 'GINZA.ARC',       score: 7940 },
    { name: 'SKYLINE-X',       score: 4820 },
    { name: 'ROPPONGI-04',     score: 2650 },
  ];

  // ===== PERSISTENT CLOUD STATE =====
  const cloudState = {
    bankCash: 0,
    bestScore: 0,
    bestFloor: 1,
    totalKills: 0,
    maxHpLv: 1,
    firepowerLv: 1,
    speedLv: 1,
    soundOn: true,
  };

  let booted = false;
  let currentMode = 'play';
  let ui = null;
  let fxCtx = null;
  let viewW = 720;
  let viewH = 1280;
  let fxDpr = 1;

  // ===== MATH & UTILS =====
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function rand(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }
  function dist2D(ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    return Math.sqrt(dx * dx + dz * dz);
  }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  function lerpAngle(cur, target, t) {
    return wrapAngle(cur + wrapAngle(target - cur) * t);
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }
  function formatFloor(n) {
    return 'FL ' + String(Math.max(1, Math.floor(n))).padStart(2, '0');
  }
  function getRankForScore(score) {
    let r = RANKS[0];
    for (let i = 0; i < RANKS.length; i++) {
      if (score >= RANKS[i].minScore) r = RANKS[i];
    }
    return r;
  }
  function getCfg() {
    const cfg = window.gameConfig || (window.gameConfig = Object.assign({}, DEFAULT_CONFIG));
    if (typeof cfg.enemySpeed !== 'number') cfg.enemySpeed = DEFAULT_CONFIG.enemySpeed;
    if (typeof cfg.fireRateMult !== 'number') cfg.fireRateMult = DEFAULT_CONFIG.fireRateMult;
    if (typeof cfg.ascentSpeedMult !== 'number') cfg.ascentSpeedMult = DEFAULT_CONFIG.ascentSpeedMult;
    if (typeof cfg.startingCash !== 'number') cfg.startingCash = DEFAULT_CONFIG.startingCash;
    return cfg;
  }

  function getMaxHp() {
    return 3 + cloudState.maxHpLv;
  }
  function getPlayerSpeed() {
    return BASE_MOVE_SPEED * (1 + (cloudState.speedLv - 1) * 0.10);
  }
  function getDashCooldown() {
    const speedRed = Math.pow(0.91, cloudState.speedLv - 1);
    const relicRed = Math.pow(0.80, state.relics.shockdash || 0);
    return clamp(BASE_DASH_CD * speedRed * relicRed, 0.95, BASE_DASH_CD);
  }
  function getBoltDamage() {
    const upg = 1 + (cloudState.firepowerLv - 1) * 0.22;
    const flowBonus = 1 + Math.max(0, state.combo - 1) * 0.06;
    return Math.round(24 * upg * flowBonus);
  }
  function getFireInterval() {
    const cfg = getCfg();
    const upg = 1 + (cloudState.firepowerLv - 1) * 0.08;
    const flowBoost = 1 + Math.max(0, state.combo - 1) * 0.045;
    return clamp(0.25 / (upg * flowBoost * cfg.fireRateMult), 0.10, 0.34);
  }

  // ===== BARE HAPTICS (STRICT ASTROCADE COMPLIANCE) =====
  let lastLightHapticAt = 0;
  function hapticLight(now) {
    if (typeof now === 'number') {
      if (now - lastLightHapticAt < 0.085) return;
      lastLightHapticAt = now;
    }
    try { lib.haptics.play('light'); } catch (_) {}
  }
  function hapticMedium() {
    try { lib.haptics.play('medium'); } catch (_) {}
  }
  function hapticHeavy() {
    try { lib.haptics.play('heavy'); } catch (_) {}
  }

  // ===== ASTROCADE CDN BGM AUDIO (bgm_1, bgm_2, bgm_3 from asset_map.json) =====
  const BGM_IDS = ['bgm_1', 'bgm_2', 'bgm_3'];
  const bgmTracks = Object.create(null);
  let activeBgmId = 'bgm_1';
  let bgmPreloaded = false;
  let audioUnlocked = false;

  function getAstrocadeAssetUrl(id) {
    try {
      return lib.getAsset(id)?.url || null;
    } catch (_) {
      return null;
    }
  }

  function pickBgmForFloor(floor) {
    if (floor % 5 === 0) return 'bgm_2';
    if (floor >= 6) return 'bgm_3';
    return 'bgm_1';
  }

  function syncBgmPlayback() {
    const targetId = activeBgmId;
    const shouldPlay = audioUnlocked && cloudState.soundOn && !document.hidden;
    for (let i = 0; i < BGM_IDS.length; i++) {
      const id = BGM_IDS[i];
      const track = bgmTracks[id];
      if (!track || track.errored) continue;
      if (shouldPlay && id === targetId) {
        track.el.loop = true;
        track.el.volume = 0.28;
        if (track.el.paused) {
          const p = track.el.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } else if (!track.el.paused) {
        try { track.el.pause(); } catch (_) {}
      }
    }
  }

  function setActiveBgm(id) {
    if (BGM_IDS.indexOf(id) === -1) return;
    if (activeBgmId === id) {
      syncBgmPlayback();
      return;
    }
    activeBgmId = id;
    syncBgmPlayback();
  }

  function preloadAstrocadeBgm() {
    if (bgmPreloaded) return;
    bgmPreloaded = true;
    for (let i = 0; i < BGM_IDS.length; i++) {
      const id = BGM_IDS[i];
      const url = getAstrocadeAssetUrl(id);
      if (!url) continue;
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
      bgmTracks[id] = entry;
    }
  }

  // ===== PROCEDURAL WEB AUDIO SYNTH SFX (BOLTS, PENTATONIC FLOW, SHATTER, TURBINE ASCENT) =====
  const SFX = {
    ctx: null,
    master: null,
    lastShotMs: 0,
    lastCoinMs: 0,

    ensure() {
      if (!cloudState.soundOn) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = 0.40;
          this.master.connect(this.ctx.destination);
        } catch (_) {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    unlock() {
      audioUnlocked = true;
      this.ensure();
      preloadAstrocadeBgm();
      syncBgmPlayback();
    },

    setMuted(muted) {
      cloudState.soundOn = !muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(muted ? 0.0001 : 0.40, this.ctx.currentTime, 0.03);
      }
      syncBgmPlayback();
    },

    shot(isTurret) {
      const nowMs = performance.now();
      if (nowMs - this.lastShotMs < 55) return;
      this.lastShotMs = nowMs;
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const t = ctx.currentTime;

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isTurret ? 940 : 820, t);
      osc.frequency.exponentialRampToValueAtTime(isTurret ? 260 : 210, t + 0.065);
      g.gain.setValueAtTime(isTurret ? 0.11 : 0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.08);
    },

    dash(hasShockwave) {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const t = ctx.currentTime;

      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      filt.type = 'bandpass';
      filt.Q.value = 2.2;
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(580, t + 0.16);
      filt.frequency.setValueAtTime(340, t);
      filt.frequency.exponentialRampToValueAtTime(2200, t + 0.16);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(hasShockwave ? 0.28 : 0.20, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.24);

      if (hasShockwave) {
        const sub = ctx.createOscillator();
        const sg = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(150, t);
        sub.frequency.exponentialRampToValueAtTime(42, t + 0.22);
        sg.gain.setValueAtTime(0.30, t);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        sub.connect(sg);
        sg.connect(this.master);
        sub.start(t);
        sub.stop(t + 0.25);
      }
    },

    shatter(comboLevel, isBoss) {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const t = ctx.currentTime;

      // Sub impact punch
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(isBoss ? 120 : 185, t);
      sub.frequency.exponentialRampToValueAtTime(36, t + (isBoss ? 0.36 : 0.16));
      sg.gain.setValueAtTime(isBoss ? 0.36 : 0.22, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + (isBoss ? 0.38 : 0.18));
      sub.connect(sg);
      sg.connect(this.master);
      sub.start(t);
      sub.stop(t + (isBoss ? 0.40 : 0.20));

      // Rising pentatonic flow chime!
      const idx = clamp((comboLevel || 1) - 1, 0, PENTATONIC.length - 1);
      const baseFreq = PENTATONIC[idx];
      const notes = isBoss ? [baseFreq, baseFreq * 1.25, baseFreq * 1.5] : [baseFreq, baseFreq * 1.5];
      for (let i = 0; i < notes.length; i++) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[i], t + i * 0.035);
        g.gain.setValueAtTime(0.001, t + i * 0.035);
        g.gain.linearRampToValueAtTime(isBoss ? 0.20 : 0.15, t + i * 0.035 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.035 + (isBoss ? 0.34 : 0.22));
        osc.connect(g);
        g.connect(this.master);
        osc.start(t + i * 0.035);
        osc.stop(t + i * 0.035 + 0.38);
      }
    },

    zap() {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1420, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.06);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.075);
    },

    coin() {
      const nowMs = performance.now();
      if (nowMs - this.lastCoinMs < 48) return;
      this.lastCoinMs = nowMs;
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1174.66, t);
      osc.frequency.setValueAtTime(1567.98, t + 0.045);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.15);
    },

    elevatorAscend() {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const t = ctx.currentTime;

      // Smooth Tokyo elevator turbine whoosh
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      filt.type = 'lowpass';
      osc.frequency.setValueAtTime(88, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.95);
      filt.frequency.setValueAtTime(240, t);
      filt.frequency.exponentialRampToValueAtTime(1100, t + 0.95);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 1.18);

      // Japanese elevator arrival ding-dong!
      const ding = [1046.5, 1318.51];
      for (let i = 0; i < ding.length; i++) {
        const c = ctx.createOscillator();
        const cg = ctx.createGain();
        c.type = 'sine';
        c.frequency.setValueAtTime(ding[i], t + 0.12 + i * 0.16);
        cg.gain.setValueAtTime(0.001, t + 0.12 + i * 0.16);
        cg.gain.linearRampToValueAtTime(0.18, t + 0.13 + i * 0.16);
        cg.gain.exponentialRampToValueAtTime(0.001, t + 0.52 + i * 0.16);
        c.connect(cg);
        cg.connect(this.master);
        c.start(t + 0.12 + i * 0.16);
        c.stop(t + 0.56 + i * 0.16);
      }
    },

    hitPlayer(aegisBreak) {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = aegisBreak ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(aegisBreak ? 520 : 190, t);
      osc.frequency.exponentialRampToValueAtTime(aegisBreak ? 140 : 48, t + 0.24);
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.28);
    },

    telegraphWarn() {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, t);
      osc.frequency.exponentialRampToValueAtTime(980, t + 0.14);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.17);
    },

    click() {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(620, t + 0.045);
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.06);
    },
  };

  // ===== PROCEDURAL PBR TEXTURES (BRUSHED TITANIUM DECK, TOKYO SKYSCRAPER CURTAIN WALL, CONTACT AO) =====
  function makeTitaniumDeckMaps() {
    const size = 512;

    const cAlb = document.createElement('canvas');
    cAlb.width = size; cAlb.height = size;
    const gA = cAlb.getContext('2d');

    const cRough = document.createElement('canvas');
    cRough.width = size; cRough.height = size;
    const gR = cRough.getContext('2d');

    const cBump = document.createElement('canvas');
    cBump.width = size; cBump.height = size;
    const gB = cBump.getContext('2d');

    // Brushed architectural titanium base (rich gunmetal-silver contrast for platinum runner & neon trim)
    gA.fillStyle = '#bcc8d8';
    gA.fillRect(0, 0, size, size);
    gR.fillStyle = '#5a5a5a';
    gR.fillRect(0, 0, size, size);
    gB.fillStyle = '#868686';
    gB.fillRect(0, 0, size, size);

    // Subtle directional brushed metal grain
    for (let y = 0; y < size; y += 2) {
      const shade = 184 + ((y * 17) % 18) - 9;
      gA.fillStyle = `rgba(${shade},${shade + 7},${shade + 16},0.38)`;
      gA.fillRect(0, y, size, 1);
      const rVal = 78 + ((y * 23) % 34);
      gR.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      gR.fillRect(0, y, size, 1);
    }

    // 4x4 architectural elevator floor panels
    const step = size / 4;
    for (let gx = 0; gx < 4; gx++) {
      for (let gy = 0; gy < 4; gy++) {
        const px = gx * step;
        const py = gy * step;
        const alt = (gx + gy) % 2 === 0;
        gA.fillStyle = alt ? 'rgba(224, 233, 244, 0.44)' : 'rgba(156, 173, 195, 0.36)';
        gA.fillRect(px + 4, py + 4, step - 8, step - 8);

        gR.fillStyle = alt ? '#464646' : '#6c6c6c';
        gR.fillRect(px + 5, py + 5, step - 10, step - 10);

        // Beveled titanium joints
        gA.strokeStyle = '#62758f';
        gA.lineWidth = 3;
        gA.strokeRect(px + 1.5, py + 1.5, step - 3, step - 3);

        gB.strokeStyle = '#2d2d2d';
        gB.lineWidth = 4;
        gB.strokeRect(px + 1.5, py + 1.5, step - 3, step - 3);

        // Corner precision rivets
        gA.fillStyle = '#64748b';
        const rOff = 11;
        gA.fillRect(px + rOff, py + rOff, 3, 3);
        gA.fillRect(px + step - rOff - 3, py + rOff, 3, 3);
        gA.fillRect(px + rOff, py + step - rOff - 3, 3, 3);
        gA.fillRect(px + step - rOff - 3, py + step - rOff - 3, 3, 3);
      }
    }

    // Subtle inlaid cyan hairline precision grid accent
    gA.strokeStyle = 'rgba(6, 182, 212, 0.25)';
    gA.lineWidth = 2;
    gA.beginPath();
    gA.moveTo(size * 0.5, 0); gA.lineTo(size * 0.5, size);
    gA.moveTo(0, size * 0.5); gA.lineTo(size, size * 0.5);
    gA.stroke();

    const map = new THREE.CanvasTexture(cAlb);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 3);

    const roughnessMap = new THREE.CanvasTexture(cRough);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(3, 3);

    const bumpMap = new THREE.CanvasTexture(cBump);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(3, 3);

    return { map, roughnessMap, bumpMap };
  }

  function makeSkyscraperFacadeMaps() {
    const w = 256;
    const h = 512;

    const cAlb = document.createElement('canvas');
    cAlb.width = w; cAlb.height = h;
    const gA = cAlb.getContext('2d');

    const cEmi = document.createElement('canvas');
    cEmi.width = w; cEmi.height = h;
    const gE = cEmi.getContext('2d');

    // Deep dusk architectural steel-glass curtain wall
    gA.fillStyle = '#1b2c44';
    gA.fillRect(0, 0, w, h);
    gE.fillStyle = '#000000';
    gE.fillRect(0, 0, w, h);

    // Subtle reflective vertical mullions
    const cols = 8;
    const rows = 24;
    const cw = w / cols;
    const rh = h / rows;

    let seed = 1337;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let r = 0; r < rows; r++) {
      const floorLitBias = nextRand() > 0.35 ? 0.58 : 0.16;
      const isMechanicalFloor = r % 8 === 0;
      for (let c = 0; c < cols; c++) {
        const x = c * cw + 3;
        const y = r * rh + 4;
        const ww = cw - 6;
        const wh = rh - 8;

        if (isMechanicalFloor) {
          gA.fillStyle = '#132033';
          gA.fillRect(x, y, ww, wh);
          continue;
        }

        const roll = nextRand();
        if (roll < floorLitBias) {
          const paletteRoll = nextRand();
          let winCol = '#ffd296';
          let emiCol = '#ffbe70';
          if (paletteRoll < 0.24) {
            winCol = '#b8f3ff';
            emiCol = '#4adbf5';
          } else if (paletteRoll < 0.45) {
            winCol = '#fff1d6';
            emiCol = '#ffdba0';
          }
          gA.fillStyle = winCol;
          gA.fillRect(x, y, ww, wh);
          gE.fillStyle = emiCol;
          gE.fillRect(x, y, ww, wh);
        } else {
          // Dusk sky reflection on unlit glass pane
          gA.fillStyle = roll < 0.78 ? '#274060' : '#315075';
          gA.fillRect(x, y, ww, wh);
        }
      }
      // Horizontal floor slab spandrel
      gA.fillStyle = '#111d2e';
      gA.fillRect(0, r * rh, w, 3);
    }

    const map = new THREE.CanvasTexture(cAlb);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;

    const emissiveMap = new THREE.CanvasTexture(cEmi);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.wrapS = THREE.RepeatWrapping;
    emissiveMap.wrapT = THREE.RepeatWrapping;

    return { map, emissiveMap };
  }

  function makeContactAoTexture() {
    const s = 128;
    const c = document.createElement('canvas');
    c.width = s; c.height = s;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(s * 0.5, s * 0.5, s * 0.08, s * 0.5, s * 0.5, s * 0.5);
    grad.addColorStop(0.0, 'rgba(15, 23, 42, 0.56)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.24)');
    grad.addColorStop(1.0, 'rgba(15, 23, 42, 0.0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ===== TOKYO COBALT-DUSK SKYLINE SKY DOME SHADER =====
  function createTokyoDuskSkyMaterial() {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uFlow: { value: 0 },
      },
      vertexShader: [
        'varying vec3 vWorldDir;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorldDir = normalize(position);',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform float uFlow;',
        'varying vec3 vWorldDir;',
        'void main() {',
        '  vec3 d = normalize(vWorldDir);',
        '  float h = clamp(d.y, -1.0, 1.0);',
        '  vec3 abyssCity = vec3(0.09, 0.14, 0.24);',
        '  vec3 horizonAmber = vec3(1.00, 0.71, 0.44);',
        '  vec3 duskRose = vec3(0.62, 0.45, 0.56);',
        '  vec3 midCobalt = vec3(0.18, 0.30, 0.48);',
        '  vec3 zenithCobalt = vec3(0.09, 0.18, 0.34);',
        '  vec3 col;',
        '  if (h < 0.0) {',
        '    float t = smoothstep(-0.42, 0.0, h);',
        '    col = mix(abyssCity, horizonAmber * 0.82, t);',
        '  } else if (h < 0.16) {',
        '    col = mix(horizonAmber, duskRose, smoothstep(0.0, 0.16, h));',
        '  } else if (h < 0.44) {',
        '    col = mix(duskRose, midCobalt, smoothstep(0.16, 0.44, h));',
        '  } else {',
        '    col = mix(midCobalt, zenithCobalt, smoothstep(0.44, 0.92, h));',
        '  }',
        '  // Warm Tokyo sunset glow along back-west skyline',
        '  vec3 sunDir = normalize(vec3(-0.42, 0.08, -0.90));',
        '  float sunDot = max(dot(d, sunDir), 0.0);',
        '  col += vec3(1.15, 0.64, 0.28) * pow(sunDot, 10.0) * 0.58;',
        '  col += vec3(1.35, 0.96, 0.68) * pow(sunDot, 72.0) * 0.75;',
        '  // Subtle metropolitan cyan-amber horizon shimmer',
        '  float band = exp(-abs(h - 0.015) * 16.0);',
        '  col += vec3(0.95, 0.62, 0.35) * band * 0.22;',
        '  // Electric-cyan penthouse flow aura tint near zenith during Flow State',
        '  col += vec3(0.02, 0.24, 0.32) * smoothstep(0.25, 0.88, h) * uFlow * 0.35;',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });
  }

  // ===== 2-PASS HDR BLOOM + ACES FILMIC + DUSK-COBALT / WARM-AMBER SPLIT-TONE POST-PROCESSING =====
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
        samples: hasFloatFBO ? 4 : 0,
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

      // Pass 1: Selective HDR bright extract + horizontal separable Gaussian blur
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
          '  float thr = 1.18;',
          '  float knee = 0.28;',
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

      // Composite: HDR Bloom + ACES Filmic (0.88) + Dusk-Cobalt / Warm-Amber Split-Tone
      const compositeMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tScene: { value: sceneRT.texture },
          tBloom: { value: bloomB.texture },
          uExposure: { value: 0.88 },
          uBloomStrength: { value: 0.30 },
          uAscent: { value: 0.0 },
          uDamageFlash: { value: 0.0 },
        },
        vertexShader: passVert,
        fragmentShader: [
          'uniform sampler2D tScene;',
          'uniform sampler2D tBloom;',
          'uniform float uExposure;',
          'uniform float uBloomStrength;',
          'uniform float uAscent;',
          'uniform float uDamageFlash;',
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
          '  vec2 p = vUv * 2.0 - 1.0;',
          '  float rad2 = dot(p, p);',
          '  vec2 caOff = p * (0.0022 * uAscent * smoothstep(0.20, 1.15, rad2));',
          '  vec3 hdr;',
          '  hdr.r = texture2D(tScene, vUv + caOff).r;',
          '  hdr.g = texture2D(tScene, vUv).g;',
          '  hdr.b = texture2D(tScene, vUv - caOff).b;',
          '  vec3 bloom = texture2D(tBloom, vUv).rgb;',
          '  vec3 col = hdr + bloom * uBloomStrength;',
          '  col = acesFilm(col * uExposure);',
          '  // Dusk-cobalt cool shadows + Tokyo warm-amber highlights split-tone',
          '  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  vec3 shadowCobalt = vec3(0.92, 0.965, 1.055);',
          '  vec3 highlightAmber = vec3(1.045, 1.004, 0.945);',
          '  col *= mix(shadowCobalt, highlightAmber, smoothstep(0.18, 0.82, luma));',
          '  // Gentle S-curve micro-contrast & vibrancy',
          '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.10);',
          '  float satL = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  col = clamp(mix(vec3(satL), col, 1.12), 0.0, 1.0);',
          '  // Airy dusk vignette + damage edge flash',
          '  float vig = 1.0 - mix(0.10, 0.22, uAscent) * smoothstep(0.45, 1.52, rad2);',
          '  col *= vig;',
          '  col = mix(col, vec3(0.96, 0.18, 0.16), uDamageFlash * smoothstep(0.22, 1.32, rad2) * 0.60);',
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
        brightBlurHMat,
        blurVMat,
        compositeMat,
        sceneBright,
        sceneBlurV,
        sceneComp,
      };
    } catch (_) {
      return null;
    }
  }

  // ===== SHARED 3D GEOMETRIES & MATERIALS =====
  const assets = {
    geo: {},
    mat: {},
    tex: {},
  };

  const gfx = {
    renderer: null,
    scene: null,
    camera: null,
    post: null,
    skyMat: null,
    keyLight: null,
    flashLight: null,
    elevatorGroup: null,
    skylineGroup: null,
    shaftGantries: [],
    gantryInst: null,
    skylineTowers: [],
    skylineInst: null,
    speedLines: [],
    speedLineInst: null,
    trimMeshes: [],
    entitiesGroup: null,
    bulletsGroup: null,
    bulletInst: null,
    sparkInst: null,
    coinInst: null,
    ringPool: [],
    ghostPool: [],
    fxGroup: null,
    playerMesh: null,
    turretCompanion: null,
    orbitBladesGroup: null,
    orbitBladeMeshes: [],
    aegisRingMesh: null,
    aimLineMesh: null,
    tmpMat4: new THREE.Matrix4(),
    tmpPos: new THREE.Vector3(),
    tmpQuat: new THREE.Quaternion(),
    tmpEuler: new THREE.Euler(),
    tmpScale: new THREE.Vector3(),
    tmpColor: new THREE.Color(),
  };

  function composeMat4(px, py, pz, rx, ry, rz, sx, sy, sz) {
    gfx.tmpPos.set(px, py, pz);
    gfx.tmpEuler.set(rx, ry, rz);
    gfx.tmpQuat.setFromEuler(gfx.tmpEuler);
    gfx.tmpScale.set(sx, sy, sz);
    gfx.tmpMat4.compose(gfx.tmpPos, gfx.tmpQuat, gfx.tmpScale);
    return gfx.tmpMat4;
  }

  function initSharedAssets() {
    const deckMaps = makeTitaniumDeckMaps();
    const facadeMaps = makeSkyscraperFacadeMaps();
    const aoTex = makeContactAoTexture();

    assets.tex.deck = deckMaps;
    assets.tex.facade = facadeMaps;
    assets.tex.ao = aoTex;

    // Shared 3D geometries — note: ALL flat XZ rings/discs rotateX(-PI/2) ONCE on geometry so meshes spin strictly on rotation.y!
    const xzRing = new THREE.RingGeometry(0.90, 1.0, 20);
    xzRing.rotateX(-Math.PI / 2);

    const xzFloorRing = new THREE.RingGeometry(0.955, 1.0, 24);
    xzFloorRing.rotateX(-Math.PI / 2);

    const xzDisc = new THREE.CircleGeometry(1.0, 14);
    xzDisc.rotateX(-Math.PI / 2);

    const xzHexRing = new THREE.RingGeometry(0.92, 1.0, 6);
    xzHexRing.rotateX(-Math.PI / 2);

    const xzPlane = new THREE.PlaneGeometry(1, 1);
    xzPlane.rotateX(-Math.PI / 2);

    const xzRotorRing = new THREE.TorusGeometry(0.42, 0.055, 6, 12);
    xzRotorRing.rotateX(Math.PI / 2);

    const xzHalo = new THREE.TorusGeometry(1.55, 0.08, 6, 18);
    xzHalo.rotateX(Math.PI / 2);

    assets.geo = {
      box: new THREE.BoxGeometry(1, 1, 1),
      sphere: new THREE.SphereGeometry(0.5, 8, 6),
      cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
      hexCyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
      octa: new THREE.OctahedronGeometry(0.5, 0),
      dodeca: new THREE.DodecahedronGeometry(0.5, 0),
      cone: new THREE.ConeGeometry(0.5, 1, 6),
      xzRing,
      xzFloorRing,
      xzDisc,
      xzHexRing,
      xzPlane,
      xzRotorRing,
      xzHalo,
    };

    assets.mat = {
      // Elevator Architecture
      titaniumDeck: new THREE.MeshStandardMaterial({
        map: deckMaps.map,
        roughnessMap: deckMaps.roughnessMap,
        bumpMap: deckMaps.bumpMap,
        bumpScale: 0.04,
        metalness: 0.42,
        roughness: 0.34,
        envMapIntensity: 1.15,
      }),
      titaniumFrame: new THREE.MeshStandardMaterial({
        color: '#b8c7da',
        metalness: 0.72,
        roughness: 0.26,
        envMapIntensity: 1.3,
      }),
      darkSteel: new THREE.MeshStandardMaterial({
        color: '#293548',
        metalness: 0.65,
        roughness: 0.38,
        envMapIntensity: 1.0,
      }),
      temperedGlass: new THREE.MeshStandardMaterial({
        color: '#93e5ff',
        metalness: 0.15,
        roughness: 0.08,
        transparent: true,
        opacity: 0.26,
        envMapIntensity: 1.5,
        depthWrite: false,
      }),
      trimCyan: new THREE.MeshStandardMaterial({
        color: '#06b6d4',
        emissive: new THREE.Color('#22d3ee'),
        emissiveIntensity: 1.75,
        roughness: 0.2,
        metalness: 0.1,
      }),
      trimAmber: new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: new THREE.Color('#fbbf24'),
        emissiveIntensity: 1.65,
        roughness: 0.2,
        metalness: 0.1,
      }),

      // Tokyo Skyscrapers
      towerFacade: new THREE.MeshStandardMaterial({
        map: facadeMaps.map,
        emissiveMap: facadeMaps.emissiveMap,
        emissive: new THREE.Color('#ffe0b2'),
        emissiveIntensity: 1.35,
        metalness: 0.55,
        roughness: 0.28,
        envMapIntensity: 0.9,
      }),
      towerDark: new THREE.MeshStandardMaterial({
        color: '#1e2f48',
        metalness: 0.5,
        roughness: 0.45,
      }),
      beaconRed: new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.4, 0.35, 0.28),
      }),
      beaconCyan: new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.25, 1.9, 2.2),
      }),
      speedLineCyan: new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.35, 1.85, 2.25),
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      speedLineAmber: new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.1, 1.45, 0.4),
        transparent: true,
        opacity: 0.60,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),

      // Contact AO
      contactAo: new THREE.MeshBasicMaterial({
        map: aoTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      }),

      // Player Runner (Mirror's Edge Platinum-White + Dark Titanium + Electric Cyan)
      playerArmor: new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        metalness: 0.25,
        roughness: 0.22,
        envMapIntensity: 1.3,
      }),
      playerSuit: new THREE.MeshStandardMaterial({
        color: '#1e293b',
        metalness: 0.48,
        roughness: 0.38,
      }),
      playerVisor: new THREE.MeshStandardMaterial({
        color: '#06b6d4',
        emissive: new THREE.Color('#22d3ee'),
        emissiveIntensity: 2.3,
        roughness: 0.1,
      }),
      playerAccentAmber: new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: new THREE.Color('#fbbf24'),
        emissiveIntensity: 1.4,
        roughness: 0.25,
      }),

      // Enemy Materials
      droneBrass: new THREE.MeshStandardMaterial({
        color: '#b45309',
        metalness: 0.72,
        roughness: 0.28,
        envMapIntensity: 1.25,
      }),
      droneCrimson: new THREE.MeshStandardMaterial({
        color: '#dc2626',
        metalness: 0.38,
        roughness: 0.30,
        envMapIntensity: 1.15,
      }),
      enforcerSlate: new THREE.MeshStandardMaterial({
        color: '#334155',
        metalness: 0.68,
        roughness: 0.32,
        envMapIntensity: 1.15,
      }),
      enforcerShield: new THREE.MeshStandardMaterial({
        color: '#1e293b',
        metalness: 0.78,
        roughness: 0.24,
        envMapIntensity: 1.35,
      }),
      turretObsidian: new THREE.MeshStandardMaterial({
        color: '#1f2937',
        metalness: 0.75,
        roughness: 0.22,
        envMapIntensity: 1.35,
      }),
      bossArmor: new THREE.MeshStandardMaterial({
        color: '#991b1b',
        metalness: 0.62,
        roughness: 0.26,
        envMapIntensity: 1.35,
      }),
      enemyCoreRed: new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: new THREE.Color('#ff3b30'),
        emissiveIntensity: 2.4,
        roughness: 0.15,
      }),
      enemyCoreAmber: new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: new THREE.Color('#ffb020'),
        emissiveIntensity: 2.2,
        roughness: 0.15,
      }),
      hitFlash: new THREE.MeshStandardMaterial({
        color: '#ffe4b5',
        emissive: new THREE.Color('#f59e0b'),
        emissiveIntensity: 1.35,
        roughness: 0.2,
      }),

      // Projectiles, Coins, Blades, Telegraphs
      playerBolt: new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.35, 2.15, 2.55),
      }),
      playerBoltGold: new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.45, 1.85, 0.45),
      }),
      enemyBolt: new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.55, 0.38, 0.26),
      }),
      enemyBoltAmber: new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.55, 1.35, 0.18),
      }),
      coinGold: new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: new THREE.Color('#f59e0b'),
        emissiveIntensity: 1.45,
        metalness: 0.85,
        roughness: 0.18,
        envMapIntensity: 1.5,
      }),
      bladeGlow: new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.30, 2.20, 2.45),
      }),
      aegisRing: new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.1, 1.75, 0.45),
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      aimLine: new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.2, 1.4, 1.65),
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      telegraphLaser: new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.6, 0.22, 0.20),
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      telegraphAmber: new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.4, 1.45, 0.18),
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      ghostAfterimage: new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.45, 1.95, 2.35),
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    };
  }

  // ===== BUILD THE SIGNATURE 3D RISING GLASS ELEVATOR ARENA & TOKYO SKYLINE =====
  function buildElevatorArena() {
    const g = new THREE.Group();
    const trimMeshes = [];

    // 1. Main Brushed-Titanium 24x24 Elevator Deck
    const deck = new THREE.Mesh(assets.geo.box, assets.mat.titaniumDeck);
    deck.scale.set(ARENA_SIZE, 0.6, ARENA_SIZE);
    deck.position.set(0, -0.3, 0);
    deck.receiveShadow = true;
    g.add(deck);

    // Undercarriage structural titanium sub-frame & chamfered corner stabilizer pods
    const subDeck = new THREE.Mesh(assets.geo.box, assets.mat.darkSteel);
    subDeck.scale.set(ARENA_SIZE + 0.9, 0.75, ARENA_SIZE + 0.9);
    subDeck.position.set(0, -0.92, 0);
    g.add(subDeck);

    const underCrossA = new THREE.Mesh(assets.geo.box, assets.mat.titaniumFrame);
    underCrossA.scale.set(ARENA_SIZE + 1.8, 0.35, 1.6);
    underCrossA.position.set(0, -1.45, 0);
    g.add(underCrossA);

    const underCrossB = new THREE.Mesh(assets.geo.box, assets.mat.titaniumFrame);
    underCrossB.scale.set(1.6, 0.35, ARENA_SIZE + 1.8);
    underCrossB.position.set(0, -1.45, 0);
    g.add(underCrossB);

    // 2. Center Octagonal Architectural Floor Inlay (Crisp hairline Cyan + Amber Trim Rings — flat XZ, spins on rotation.y!)
    const centerOuter = new THREE.Mesh(assets.geo.xzFloorRing, assets.mat.trimCyan);
    centerOuter.scale.set(4.1, 1, 4.1);
    centerOuter.position.set(0, 0.025, 0);
    g.add(centerOuter);
    trimMeshes.push(centerOuter);

    const centerInner = new THREE.Mesh(assets.geo.xzHexRing, assets.mat.trimAmber);
    centerInner.scale.set(2.45, 1, 2.45);
    centerInner.position.set(0, 0.028, 0);
    g.add(centerInner);
    trimMeshes.push(centerInner);
    gfx.centerHexTrim = centerInner;

    // 3. Perimeter Glowing Architectural Trim Strips (Amber + Cyan inlaid along deck border)
    const borderOff = ARENA_HALF - 0.35;
    const stripCoords = [
      { x: 0, z: -borderOff, sx: ARENA_SIZE - 1.2, sz: 0.16, mat: assets.mat.trimCyan },
      { x: 0, z: borderOff,  sx: ARENA_SIZE - 1.2, sz: 0.16, mat: assets.mat.trimCyan },
      { x: -borderOff, z: 0, sx: 0.16, sz: ARENA_SIZE - 1.2, mat: assets.mat.trimAmber },
      { x: borderOff,  z: 0, sx: 0.16, sz: ARENA_SIZE - 1.2, mat: assets.mat.trimAmber },
    ];
    for (let i = 0; i < stripCoords.length; i++) {
      const sc = stripCoords[i];
      const m = new THREE.Mesh(assets.geo.box, sc.mat);
      m.scale.set(sc.sx, 0.06, sc.sz);
      m.position.set(sc.x, 0.02, sc.z);
      g.add(m);
      trimMeshes.push(m);
    }

    // 4. Chamfered Corner Titanium Pylons & Anti-Grav Thruster Collars
    const corners = [
      [-ARENA_HALF, -ARENA_HALF],
      [ARENA_HALF, -ARENA_HALF],
      [-ARENA_HALF, ARENA_HALF],
      [ARENA_HALF, ARENA_HALF],
    ];
    for (let i = 0; i < corners.length; i++) {
      const [cx, cz] = corners[i];
      const pylon = new THREE.Mesh(assets.geo.box, assets.mat.titaniumFrame);
      pylon.scale.set(1.25, 2.1, 1.25);
      pylon.position.set(cx, 0.45, cz);
      pylon.rotation.y = Math.PI * 0.25;
      pylon.castShadow = true;
      pylon.receiveShadow = true;
      g.add(pylon);

      const cap = new THREE.Mesh(assets.geo.box, assets.mat.trimAmber);
      cap.scale.set(0.92, 0.14, 0.92);
      cap.position.set(cx, 1.54, cz);
      cap.rotation.y = Math.PI * 0.25;
      g.add(cap);

      // Contact AO under pylon base
      const ao = new THREE.Mesh(assets.geo.xzDisc, assets.mat.contactAo);
      ao.scale.set(1.35, 1, 1.35);
      ao.position.set(cx * 0.96, 0.015, cz * 0.96);
      g.add(ao);

      // Under-corner cyan thruster glow
      const thruster = new THREE.Mesh(assets.geo.cyl, assets.mat.trimCyan);
      thruster.scale.set(1.1, 0.45, 1.1);
      thruster.position.set(cx, -1.25, cz);
      g.add(thruster);
    }

    // 5. Tempered-Glass Safety Balustrades (North, East, West full architectural height; South sleek low glass so camera view stays 100% crisp)
    const sides = [
      { x: 0, z: -ARENA_HALF, w: ARENA_SIZE - 1.4, h: 1.55, d: 0.10, rotY: 0 },
      { x: -ARENA_HALF, z: 0, w: ARENA_SIZE - 1.4, h: 1.45, d: 0.10, rotY: Math.PI * 0.5 },
      { x: ARENA_HALF, z: 0,  w: ARENA_SIZE - 1.4, h: 1.45, d: 0.10, rotY: Math.PI * 0.5 },
      { x: 0, z: ARENA_HALF,  w: ARENA_SIZE - 1.4, h: 0.55, d: 0.10, rotY: 0 },
    ];
    for (let i = 0; i < sides.length; i++) {
      const s = sides[i];
      const pane = new THREE.Mesh(assets.geo.box, assets.mat.temperedGlass);
      pane.scale.set(s.w, s.h, s.d);
      pane.position.set(s.x, s.h * 0.5 + 0.06, s.z);
      pane.rotation.y = s.rotY;
      g.add(pane);

      // Brushed-titanium top handrail
      const rail = new THREE.Mesh(assets.geo.box, assets.mat.titaniumFrame);
      rail.scale.set(s.w + 0.2, 0.10, 0.18);
      rail.position.set(s.x, s.h + 0.10, s.z);
      rail.rotation.y = s.rotY;
      rail.castShadow = true;
      g.add(rail);

      // Intermediate vertical stanchion posts
      for (let p = -1; p <= 1; p++) {
        const post = new THREE.Mesh(assets.geo.box, assets.mat.darkSteel);
        post.scale.set(0.18, s.h + 0.14, 0.22);
        const offset = p * 5.6;
        if (s.rotY === 0) post.position.set(offset, (s.h + 0.14) * 0.5, s.z);
        else post.position.set(s.x, (s.h + 0.14) * 0.5, offset);
        g.add(post);
      }
    }

    // 6. Exterior Vertical Steel Elevator Guide Rails (batched into 2 InstancedMeshes)
    const railColumns = [
      [-ARENA_HALF - 1.35, -3.2],
      [-ARENA_HALF - 1.35, 3.2],
      [ARENA_HALF + 1.35, -3.2],
      [ARENA_HALF + 1.35, 3.2],
      [-9.8, -ARENA_HALF - 1.35],
      [9.8, -ARENA_HALF - 1.35],
    ];
    const railBeamInst = new THREE.InstancedMesh(assets.geo.box, assets.mat.darkSteel, railColumns.length);
    const railStripInst = new THREE.InstancedMesh(assets.geo.box, assets.mat.trimCyan, railColumns.length);
    for (let i = 0; i < railColumns.length; i++) {
      const [rx, rz] = railColumns[i];
      railBeamInst.setMatrixAt(i, composeMat4(rx, 0, rz, 0, 0, 0, 0.42, 220, 0.42));
      railStripInst.setMatrixAt(i, composeMat4(rx * 0.97, 0, rz * 0.97, 0, 0, 0, 0.08, 220, 0.08));
    }
    railBeamInst.instanceMatrix.needsUpdate = true;
    railStripInst.instanceMatrix.needsUpdate = true;
    g.add(railBeamInst);
    g.add(railStripInst);

    // 7. Streaming Elevator Shaft Gantry Collars (batched into 3 InstancedMeshes: 50 draws -> 3!)
    gfx.shaftGantries = [];
    for (let i = 0; i < 10; i++) {
      gfx.shaftGantries.push({ y: -42 + i * 11 });
    }
    const gSideInst = new THREE.InstancedMesh(assets.geo.box, assets.mat.titaniumFrame, 20);
    const gBackInst = new THREE.InstancedMesh(assets.geo.box, assets.mat.darkSteel, 10);
    const gIndInst = new THREE.InstancedMesh(assets.geo.box, assets.mat.trimAmber, 20);
    gSideInst.frustumCulled = false;
    gBackInst.frustumCulled = false;
    gIndInst.frustumCulled = false;
    g.add(gSideInst);
    g.add(gBackInst);
    g.add(gIndInst);
    gfx.gantryInst = { side: gSideInst, back: gBackInst, ind: gIndInst };

    gfx.trimMeshes = trimMeshes;
    return g;
  }

  function buildTokyoSkyline() {
    const g = new THREE.Group();
    gfx.skylineTowers = [];
    gfx.speedLines = [];

    // Curated metropolitan Tokyo tower rings positioned outside the elevator shaft & camera frustum
    const towerSpecs = [
      // Left-flank close skyscrapers (vertigo parallax!)
      { x: -24, z: -8,  w: 8.5, d: 9.0,  h: 92, y0: -20, accent: 'cyan' },
      { x: -26, z: 9,   w: 9.2, d: 8.4,  h: 86, y0: -18, accent: 'amber' },
      { x: -35, z: -24, w: 12,  d: 11,   h: 112, y0: -26, accent: 'amber' },
      { x: -40, z: 2,   w: 11,  d: 12,   h: 100, y0: -22, accent: 'cyan' },
      { x: -23, z: -26, w: 8.2, d: 8.8,  h: 95, y0: -24, accent: 'cyan' },

      // Right-flank close skyscrapers
      { x: 24,  z: -6,  w: 8.6, d: 9.2,  h: 96, y0: -22, accent: 'amber' },
      { x: 26,  z: 10,  w: 9.0, d: 8.4,  h: 84, y0: -18, accent: 'cyan' },
      { x: 35,  z: -22, w: 12,  d: 11.5, h: 116, y0: -28, accent: 'cyan' },
      { x: 40,  z: 4,   w: 11.5, d: 12,  h: 102, y0: -24, accent: 'amber' },
      { x: 23,  z: -27, w: 8.4, d: 8.4,  h: 94, y0: -20, accent: 'amber' },

      // Back horizon Tokyo skyline canyon (framed open at center so warm sunset-amber horizon & Tokyo Tower shine through!)
      { x: -19, z: -36, w: 10,  d: 9.5,  h: 98,  y0: -26, accent: 'cyan' },
      { x: 19,  z: -36, w: 10,  d: 9.5,  h: 102, y0: -28, accent: 'amber' },
      { x: -32, z: -48, w: 13,  d: 12,   h: 112, y0: -34, accent: 'amber' },
      { x: 32,  z: -48, w: 13,  d: 12,   h: 114, y0: -34, accent: 'cyan' },
      { x: -50, z: -42, w: 15,  d: 14,   h: 120, y0: -36, accent: 'amber' },
      { x: 50,  z: -42, w: 15,  d: 14,   h: 118, y0: -36, accent: 'cyan' },
      { x: -21, z: -66, w: 14,  d: 13,   h: 112, y0: -40, accent: 'amber' },
      { x: 21,  z: -66, w: 14,  d: 13,   h: 116, y0: -42, accent: 'cyan' },
      { x: -42, z: -68, w: 16,  d: 15,   h: 124, y0: -38, accent: 'cyan' },
      { x: 42,  z: -68, w: 16,  d: 15,   h: 126, y0: -38, accent: 'amber' },
      { x: 6,   z: -84, w: 11,  d: 10,   h: 72,  y0: -42, accent: 'amber' },
    ];

    let finCyanCount = 0, finAmberCount = 0, bRedCount = 0, bCyanCount = 0;
    for (let i = 0; i < towerSpecs.length; i++) {
      const s = towerSpecs[i];
      const initialY = ((s.y0 + i * 17) % 60) - 54;
      const isCyan = s.accent === 'cyan';
      const isRedBeacon = i % 2 === 0;
      gfx.skylineTowers.push({
        x: s.x,
        y: initialY,
        z: s.z,
        w: s.w,
        h: s.h,
        d: s.d,
        finX: s.x < 0 ? s.w * 0.52 : -s.w * 0.52,
        finZ: s.d * 0.45,
        isCyan,
        finIdx: isCyan ? finCyanCount++ : finAmberCount++,
        isRedBeacon,
        beaconIdx: isRedBeacon ? bRedCount++ : bCyanCount++,
        parallax: Math.abs(s.z) > 45 ? 0.52 : 0.92,
      });
    }

    const mkSkyInst = (geo, mat, count) => {
      const im = new THREE.InstancedMesh(geo, mat, Math.max(1, count));
      im.frustumCulled = false;
      im.castShadow = false;
      im.receiveShadow = false;
      g.add(im);
      return im;
    };
    gfx.skylineInst = {
      body: mkSkyInst(assets.geo.box, assets.mat.towerFacade, towerSpecs.length),
      crown: mkSkyInst(assets.geo.box, assets.mat.towerDark, towerSpecs.length),
      finCyan: mkSkyInst(assets.geo.box, assets.mat.trimCyan, finCyanCount),
      finAmber: mkSkyInst(assets.geo.box, assets.mat.trimAmber, finAmberCount),
      spire: mkSkyInst(assets.geo.cyl, assets.mat.titaniumFrame, towerSpecs.length),
      beaconRed: mkSkyInst(assets.geo.sphere, assets.mat.beaconRed, bRedCount),
      beaconCyan: mkSkyInst(assets.geo.sphere, assets.mat.beaconCyan, bCyanCount),
    };

    // Distant Iconic Tokyo Lattice Spire Silhouette in far north-west sunset
    const tokyoSpire = new THREE.Group();
    const sBase = new THREE.Mesh(assets.geo.cone, assets.mat.towerDark);
    sBase.scale.set(16, 68, 16);
    sBase.position.y = 0;
    tokyoSpire.add(sBase);

    const obsDeck = new THREE.Mesh(assets.geo.box, assets.mat.trimAmber);
    obsDeck.scale.set(9.5, 2.6, 9.5);
    obsDeck.position.y = 14;
    tokyoSpire.add(obsDeck);

    const topNeedle = new THREE.Mesh(assets.geo.cyl, assets.mat.trimAmber);
    topNeedle.scale.set(0.8, 28, 0.8);
    topNeedle.position.y = 44;
    tokyoSpire.add(topNeedle);

    tokyoSpire.position.set(-6, -12, -88);
    g.add(tokyoSpire);
    gfx.tokyoSpire = tokyoSpire;

    // Vertical Kinetic Wind/Speed Streak Lines (batched into 2 InstancedMeshes: 24 draws -> 2!)
    for (let i = 0; i < 24; i++) {
      const side = i % 3;
      let lx = 0;
      let lz = 0;
      if (side === 0) {
        lx = -ARENA_HALF - rand(2.2, 8.5);
        lz = rand(-14, 11);
      } else if (side === 1) {
        lx = ARENA_HALF + rand(2.2, 8.5);
        lz = rand(-14, 11);
      } else {
        lx = rand(-16, 16);
        lz = -ARENA_HALF - rand(2.5, 10.5);
      }
      gfx.speedLines.push({
        x: lx,
        y: rand(-30, 35),
        z: lz,
        baseLen: rand(3.2, 8.5),
        speedMul: rand(1.1, 1.9),
        isCyan: i % 2 === 0,
        idx: i >> 1,
      });
    }
    gfx.speedLineInst = {
      cyan: mkSkyInst(assets.geo.box, assets.mat.speedLineCyan, 12),
      amber: mkSkyInst(assets.geo.box, assets.mat.speedLineAmber, 12),
    };

    return g;
  }

  // ===== MULTI-PART ARTICULATED 3D PLAYER & ENEMY MODELS =====
  function buildPlayerMesh() {
    const root = new THREE.Group();

    // Ground Contact AO decal
    const ao = new THREE.Mesh(assets.geo.xzDisc, assets.mat.contactAo);
    ao.scale.set(0.95, 1, 0.95);
    ao.position.y = 0.025;
    root.add(ao);

    // Kinetic hover-boot ring (flat XZ, spins on rotation.y)
    const bootRing = new THREE.Mesh(assets.geo.xzRing, assets.mat.trimCyan);
    bootRing.scale.set(0.62, 1, 0.62);
    bootRing.position.y = 0.06;
    root.add(bootRing);

    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.12;
    root.add(bodyPivot);

    // Articulated parkour legs
    const legL = new THREE.Mesh(assets.geo.box, assets.mat.playerSuit);
    legL.scale.set(0.22, 0.62, 0.24);
    legL.position.set(-0.18, 0.34, 0);
    legL.castShadow = true;
    bodyPivot.add(legL);

    const legR = new THREE.Mesh(assets.geo.box, assets.mat.playerSuit);
    legR.scale.set(0.22, 0.62, 0.24);
    legR.position.set(0.18, 0.34, 0);
    legR.castShadow = true;
    bodyPivot.add(legR);

    // Platinum-white Mirror's Edge runner armored torso
    const torso = new THREE.Mesh(assets.geo.box, assets.mat.playerArmor);
    torso.scale.set(0.68, 0.72, 0.44);
    torso.position.set(0, 0.96, 0);
    torso.castShadow = true;
    bodyPivot.add(torso);

    // Spine cyan energy thruster pack
    const spine = new THREE.Mesh(assets.geo.box, assets.mat.playerVisor);
    spine.scale.set(0.18, 0.56, 0.16);
    spine.position.set(0, 0.98, -0.25);
    bodyPivot.add(spine);

    // Sculpted angular shoulder pauldrons
    const shL = new THREE.Mesh(assets.geo.box, assets.mat.playerArmor);
    shL.scale.set(0.28, 0.26, 0.38);
    shL.position.set(-0.46, 1.18, 0.02);
    shL.castShadow = true;
    bodyPivot.add(shL);

    const shR = new THREE.Mesh(assets.geo.box, assets.mat.playerArmor);
    shR.scale.set(0.28, 0.26, 0.38);
    shR.position.set(0.46, 1.18, 0.02);
    shR.castShadow = true;
    bodyPivot.add(shR);

    // Amber transit stripe on chest
    const chestBar = new THREE.Mesh(assets.geo.box, assets.mat.playerAccentAmber);
    chestBar.scale.set(0.48, 0.11, 0.47);
    chestBar.position.set(0, 1.04, 0.01);
    bodyPivot.add(chestBar);

    // Sleek cyber-helmet + glowing cyan visor
    const head = new THREE.Mesh(assets.geo.box, assets.mat.playerArmor);
    head.scale.set(0.46, 0.42, 0.48);
    head.position.set(0, 1.54, 0.02);
    head.castShadow = true;
    bodyPivot.add(head);

    const visor = new THREE.Mesh(assets.geo.box, assets.mat.playerVisor);
    visor.scale.set(0.42, 0.14, 0.12);
    visor.position.set(0, 1.54, 0.24);
    bodyPivot.add(visor);

    // Dual floating wrist pulse-blasters
    const gunL = new THREE.Mesh(assets.geo.box, assets.mat.darkSteel);
    gunL.scale.set(0.15, 0.16, 0.56);
    gunL.position.set(-0.48, 0.94, 0.36);
    gunL.castShadow = true;
    bodyPivot.add(gunL);

    const gunR = new THREE.Mesh(assets.geo.box, assets.mat.darkSteel);
    gunR.scale.set(0.15, 0.16, 0.56);
    gunR.position.set(0.48, 0.94, 0.36);
    gunR.castShadow = true;
    bodyPivot.add(gunR);

    const tipL = new THREE.Mesh(assets.geo.box, assets.mat.playerVisor);
    tipL.scale.set(0.11, 0.11, 0.14);
    tipL.position.set(-0.48, 0.94, 0.66);
    bodyPivot.add(tipL);

    const tipR = new THREE.Mesh(assets.geo.box, assets.mat.playerVisor);
    tipR.scale.set(0.11, 0.11, 0.14);
    tipR.position.set(0.48, 0.94, 0.66);
    bodyPivot.add(tipR);

    // Aegis Hex Shield Ring (flat XZ, spins on rotation.y)
    const aegis = new THREE.Mesh(assets.geo.xzHexRing, assets.mat.aegisRing);
    aegis.scale.set(1.22, 1, 1.22);
    aegis.position.y = 0.85;
    aegis.visible = false;
    root.add(aegis);
    gfx.aegisRingMesh = aegis;

    root.userData = { bodyPivot, bootRing, legL, legR, gunL, gunR };
    return root;
  }

  function buildTurretCompanionMesh() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(assets.geo.octa, assets.mat.playerArmor);
    core.scale.set(0.62, 0.52, 0.62);
    core.castShadow = true;
    g.add(core);

    const halo = new THREE.Mesh(assets.geo.xzRotorRing, assets.mat.trimAmber);
    halo.scale.set(0.92, 1, 0.92);
    g.add(halo);

    const barL = new THREE.Mesh(assets.geo.box, assets.mat.darkSteel);
    barL.scale.set(0.10, 0.10, 0.55);
    barL.position.set(-0.20, 0, 0.30);
    g.add(barL);

    const barR = new THREE.Mesh(assets.geo.box, assets.mat.darkSteel);
    barR.scale.set(0.10, 0.10, 0.55);
    barR.position.set(0.20, 0, 0.30);
    g.add(barR);

    const eye = new THREE.Mesh(assets.geo.sphere, assets.mat.playerVisor);
    eye.scale.set(0.22, 0.22, 0.22);
    eye.position.set(0, 0.08, 0.28);
    g.add(eye);

    g.userData = { halo };
    g.visible = false;
    return g;
  }

  function buildEnemyMesh(type) {
    const root = new THREE.Group();
    const flashTargets = [];

    // Ground Contact AO decal
    const ao = new THREE.Mesh(assets.geo.xzDisc, assets.mat.contactAo);
    const aoScale = type === 'boss' ? 2.55 : (type === 'enforcer' ? 1.28 : 0.98);
    ao.scale.set(aoScale, 1, aoScale);
    ao.position.y = 0.024;
    root.add(ao);

    const body = new THREE.Group();
    root.add(body);

    if (type === 'drone') {
      // Hovering Brass-Red Security Drone
      body.position.y = 1.25;

      const hull = new THREE.Mesh(assets.geo.octa, assets.mat.droneCrimson);
      hull.scale.set(0.95, 0.72, 1.05);
      hull.castShadow = true;
      body.add(hull);
      flashTargets.push({ mesh: hull, origMat: assets.mat.droneCrimson });

      const cowling = new THREE.Mesh(assets.geo.box, assets.mat.droneBrass);
      cowling.scale.set(1.12, 0.24, 0.72);
      cowling.position.y = 0.14;
      cowling.castShadow = true;
      body.add(cowling);
      flashTargets.push({ mesh: cowling, origMat: assets.mat.droneBrass });

      const eye = new THREE.Mesh(assets.geo.sphere, assets.mat.enemyCoreRed);
      eye.scale.set(0.32, 0.32, 0.22);
      eye.position.set(0, -0.02, 0.48);
      body.add(eye);

      // Twin spinning horizontal ducted rotors (XZ torus rings rotating strictly on rotation.y!)
      const rotorL = new THREE.Mesh(assets.geo.xzRotorRing, assets.mat.droneBrass);
      rotorL.position.set(-0.74, 0.22, 0);
      body.add(rotorL);

      const rotorR = new THREE.Mesh(assets.geo.xzRotorRing, assets.mat.droneBrass);
      rotorR.position.set(0.74, 0.22, 0);
      body.add(rotorR);

      const bladeL = new THREE.Mesh(assets.geo.box, assets.mat.enemyCoreAmber);
      bladeL.scale.set(0.66, 0.04, 0.10);
      rotorL.add(bladeL);

      const bladeR = new THREE.Mesh(assets.geo.box, assets.mat.enemyCoreAmber);
      bladeR.scale.set(0.66, 0.04, 0.10);
      rotorR.add(bladeR);

      root.userData = { body, spinY: [rotorL, rotorR], flashTargets };
    } else if (type === 'enforcer') {
      // Heavy Shielded Enforcer (charger with ballistic riot shield + laser line telegraph)
      body.position.y = 0.08;

      const legs = new THREE.Mesh(assets.geo.box, assets.mat.darkSteel);
      legs.scale.set(0.92, 0.65, 0.68);
      legs.position.y = 0.35;
      legs.castShadow = true;
      body.add(legs);

      const torso = new THREE.Mesh(assets.geo.box, assets.mat.enforcerSlate);
      torso.scale.set(1.18, 0.92, 0.84);
      torso.position.y = 1.05;
      torso.castShadow = true;
      body.add(torso);
      flashTargets.push({ mesh: torso, origMat: assets.mat.enforcerSlate });

      const head = new THREE.Mesh(assets.geo.box, assets.mat.droneBrass);
      head.scale.set(0.56, 0.38, 0.56);
      head.position.set(0, 1.66, 0.05);
      head.castShadow = true;
      body.add(head);
      flashTargets.push({ mesh: head, origMat: assets.mat.droneBrass });

      const visor = new THREE.Mesh(assets.geo.box, assets.mat.enemyCoreRed);
      visor.scale.set(0.46, 0.12, 0.14);
      visor.position.set(0, 1.66, 0.30);
      body.add(visor);

      // Heavy angled frontal ballistic shield
      const shield = new THREE.Mesh(assets.geo.box, assets.mat.enforcerShield);
      shield.scale.set(1.42, 1.38, 0.18);
      shield.position.set(0, 0.94, 0.62);
      shield.castShadow = true;
      body.add(shield);
      flashTargets.push({ mesh: shield, origMat: assets.mat.enforcerShield });

      const hazard = new THREE.Mesh(assets.geo.box, assets.mat.enemyCoreRed);
      hazard.scale.set(1.12, 0.16, 0.22);
      hazard.position.set(0, 1.12, 0.65);
      body.add(hazard);

      const thrusterL = new THREE.Mesh(assets.geo.cyl, assets.mat.enemyCoreAmber);
      thrusterL.scale.set(0.28, 0.42, 0.28);
      thrusterL.position.set(-0.46, 1.12, -0.52);
      body.add(thrusterL);

      const thrusterR = new THREE.Mesh(assets.geo.cyl, assets.mat.enemyCoreAmber);
      thrusterR.scale.set(0.28, 0.42, 0.28);
      thrusterR.position.set(0.46, 1.12, -0.52);
      body.add(thrusterR);

      // Flat XZ charge telegraph laser line (hidden until charging; rotates strictly on root.rotation.y!)
      const laser = new THREE.Mesh(assets.geo.xzPlane, assets.mat.telegraphLaser);
      laser.scale.set(0.32, 1, 12.0);
      laser.position.set(0, 0.08, 6.4);
      laser.visible = false;
      root.add(laser);

      root.userData = { body, laser, spinY: [], flashTargets };
    } else if (type === 'turret') {
      // Orbiting Laser Turret
      body.position.y = 0.72;

      const baseRing = new THREE.Mesh(assets.geo.xzHexRing, assets.mat.enemyCoreAmber);
      baseRing.scale.set(0.85, 1, 0.85);
      baseRing.position.y = -0.64;
      body.add(baseRing);

      const pylon = new THREE.Mesh(assets.geo.hexCyl, assets.mat.turretObsidian);
      pylon.scale.set(0.84, 1.15, 0.84);
      pylon.castShadow = true;
      body.add(pylon);
      flashTargets.push({ mesh: pylon, origMat: assets.mat.turretObsidian });

      const emitter = new THREE.Mesh(assets.geo.cone, assets.mat.droneBrass);
      emitter.scale.set(0.74, 0.88, 0.74);
      emitter.position.y = 0.92;
      emitter.castShadow = true;
      body.add(emitter);
      flashTargets.push({ mesh: emitter, origMat: assets.mat.droneBrass });

      const prism = new THREE.Mesh(assets.geo.octa, assets.mat.enemyCoreAmber);
      prism.scale.set(0.48, 0.48, 0.48);
      prism.position.y = 1.48;
      body.add(prism);

      const laser = new THREE.Mesh(assets.geo.xzPlane, assets.mat.telegraphAmber);
      laser.scale.set(0.18, 1, 14.0);
      laser.position.set(0, 0.09, 7.2);
      laser.visible = false;
      root.add(laser);

      root.userData = { body, laser, spinY: [baseRing, prism], flashTargets };
    } else {
      // Floor 5/10/15 Boss Mech ("SHOGUN-V WARDEN")
      body.position.y = 0.16;

      const skirt = new THREE.Mesh(assets.geo.hexCyl, assets.mat.darkSteel);
      skirt.scale.set(2.35, 0.95, 2.35);
      skirt.position.y = 0.58;
      skirt.castShadow = true;
      body.add(skirt);
      flashTargets.push({ mesh: skirt, origMat: assets.mat.darkSteel });

      const chassis = new THREE.Mesh(assets.geo.box, assets.mat.bossArmor);
      chassis.scale.set(2.35, 1.65, 1.75);
      chassis.position.y = 1.85;
      chassis.castShadow = true;
      body.add(chassis);
      flashTargets.push({ mesh: chassis, origMat: assets.mat.bossArmor });

      const core = new THREE.Mesh(assets.geo.octa, assets.mat.enemyCoreAmber);
      core.scale.set(0.92, 0.92, 0.65);
      core.position.set(0, 1.88, 0.92);
      body.add(core);

      const crown = new THREE.Mesh(assets.geo.box, assets.mat.droneBrass);
      crown.scale.set(1.25, 0.68, 1.15);
      crown.position.y = 3.02;
      crown.castShadow = true;
      body.add(crown);
      flashTargets.push({ mesh: crown, origMat: assets.mat.droneBrass });

      const visor = new THREE.Mesh(assets.geo.box, assets.mat.enemyCoreRed);
      visor.scale.set(0.98, 0.22, 0.22);
      visor.position.set(0, 3.02, 0.56);
      body.add(visor);

      // Dual articulated shoulder cannon pods
      const podL = new THREE.Mesh(assets.geo.box, assets.mat.enforcerSlate);
      podL.scale.set(0.86, 0.92, 1.48);
      podL.position.set(-1.72, 2.35, 0.28);
      podL.castShadow = true;
      body.add(podL);
      flashTargets.push({ mesh: podL, origMat: assets.mat.enforcerSlate });

      const podR = new THREE.Mesh(assets.geo.box, assets.mat.enforcerSlate);
      podR.scale.set(0.86, 0.92, 1.48);
      podR.position.set(1.72, 2.35, 0.28);
      podR.castShadow = true;
      body.add(podR);
      flashTargets.push({ mesh: podR, origMat: assets.mat.enforcerSlate });

      const muzzleL = new THREE.Mesh(assets.geo.cyl, assets.mat.enemyCoreRed);
      muzzleL.scale.set(0.36, 0.32, 0.36);
      muzzleL.position.set(-1.72, 2.35, 1.06);
      body.add(muzzleL);

      const muzzleR = new THREE.Mesh(assets.geo.cyl, assets.mat.enemyCoreRed);
      muzzleR.scale.set(0.36, 0.32, 0.36);
      muzzleR.position.set(1.72, 2.35, 1.06);
      body.add(muzzleR);

      // Spinning stabilizer halo ring (flat XZ, spins strictly on rotation.y!)
      const halo = new THREE.Mesh(assets.geo.xzHalo, assets.mat.trimAmber);
      halo.position.y = 3.45;
      body.add(halo);

      // Boss dual laser telegraph lanes
      const laser = new THREE.Mesh(assets.geo.xzPlane, assets.mat.telegraphLaser);
      laser.scale.set(0.65, 1, 18.0);
      laser.position.set(0, 0.10, 9.5);
      laser.visible = false;
      root.add(laser);

      root.userData = { body, laser, spinY: [halo, core], flashTargets };
    }

    return root;
  }

  // ===== LIVE GAMEPLAY STATE =====
  const state = {
    phase: 'START', // START | PLAYING | ASCENDING | PERK | OVER
    started: false,
    time: 0,
    floor: 1,
    floorTotalEnemies: 4,
    ascentTimer: 0,
    ascentVel: 3.2,
    ascentVisual: 0,

    cash: 0,
    runCashEarned: 0,
    score: 0,
    kills: 0,
    killsSinceVampHeal: 0,
    combo: 1,
    maxCombo: 1,
    comboTimer: 0,

    hitStopTimer: 0,
    camZoom: 0,
    shake: 0,
    damageFlash: 0,
    cashPopTimer: 0,

    player: {
      x: 0,
      z: 5.5,
      vx: 0,
      vz: 0,
      angle: Math.PI,
      hp: 4,
      maxHp: 4,
      aegis: false,
      invuln: 0,
      fireCd: 0,
      gunSide: 1,
      dashCd: 0,
      dashTimer: 0,
      dashDirX: 0,
      dashDirZ: -1,
      ghostSpawnAcc: 0,
      turretAngle: 0,
      turretFireCd: 0,
      bladesAngle: 0,
      runCycle: 0,
    },

    relics: Object.create(null),
    enemies: [],
    bullets: [],
    sparks: [],
    coins3d: [],
    rings: [],
    ghosts: [],
    lightningArcs: [],
    hudCoins: [],
    floatTexts: [],

    activeGoal: null,
    goalIdx: 0,
    goalLoop: 0,

    // Near-miss context captured at death
    defeatBossPct: null,
    defeatRemaining: 0,

    // Input state
    keys: Object.create(null),
    pointerActive: false,
    pointerId: null,
    joyOriginX: 0,
    joyOriginY: 0,
    joyDx: 0,
    joyDy: 0,
    joyMoved: false,

    globalLeaderboard: FALLBACK_LB.slice(),
    lastHudSync: 0,
  };

  // ===== 3D SCENE INITIALIZATION =====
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
    renderer.toneMappingExposure = 0.90;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    gfx.renderer = renderer;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#4b6789', 0.004);
    gfx.scene = scene;

    // Sky Dome + PMREM IBL Baking
    const skyMat = createTokyoDuskSkyMaterial();
    gfx.skyMat = skyMat;
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(220, 28, 20), skyMat);
    scene.add(skyDome);

    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      const envSky = new THREE.Mesh(new THREE.SphereGeometry(40, 20, 14), createTokyoDuskSkyMaterial());
      envScene.add(envSky);

      const warmPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(18, 10),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.45, 0.85), side: THREE.DoubleSide })
      );
      warmPanel.position.set(-14, 6, -20);
      warmPanel.lookAt(0, 0, 0);
      envScene.add(warmPanel);

      const cyanPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 8),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.85, 2.2), side: THREE.DoubleSide })
      );
      cyanPanel.position.set(16, 10, 12);
      cyanPanel.lookAt(0, 0, 0);
      envScene.add(cyanPanel);

      const envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch (_) {}

    // 3-Point Architectural Dusk Lighting + 1024x1024 Soft Shadows
    const hemi = new THREE.HemisphereLight('#a5d8ff', '#475569', 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff0d9', 1.6);
    keyLight.position.set(-13, 24, 11);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 64;
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight);
    gfx.keyLight = keyLight;

    const rimLight = new THREE.DirectionalLight('#22d3ee', 0.78);
    rimLight.position.set(16, 12, -16);
    scene.add(rimLight);

    const flashLight = new THREE.PointLight('#22d3ee', 0, 18, 2);
    flashLight.position.set(0, 2.8, 0);
    scene.add(flashLight);
    gfx.flashLight = flashLight;

    // Camera framed for dramatic vertical Tokyo skyscraper penthouse + dusk horizon view
    const camera = new THREE.PerspectiveCamera(48, 720 / 1280, 0.4, 340);
    camera.position.set(0, 17.6, 24.4);
    camera.lookAt(0, 1.4, -4.2);
    gfx.camera = camera;

    // Build Elevator Arena & Tokyo Skyline
    gfx.skylineGroup = buildTokyoSkyline();
    scene.add(gfx.skylineGroup);

    gfx.elevatorGroup = buildElevatorArena();
    scene.add(gfx.elevatorGroup);

    gfx.entitiesGroup = new THREE.Group();
    gfx.bulletsGroup = new THREE.Group();
    gfx.fxGroup = new THREE.Group();
    scene.add(gfx.entitiesGroup);
    scene.add(gfx.bulletsGroup);
    scene.add(gfx.fxGroup);

    // Player, Companion Turret, Orbiting Blades & Subtle Aim Guide
    gfx.playerMesh = buildPlayerMesh();
    gfx.entitiesGroup.add(gfx.playerMesh);

    gfx.turretCompanion = buildTurretCompanionMesh();
    gfx.entitiesGroup.add(gfx.turretCompanion);

    gfx.orbitBladesGroup = new THREE.Group();
    gfx.entitiesGroup.add(gfx.orbitBladesGroup);

    gfx.aimLineMesh = new THREE.Mesh(assets.geo.xzPlane, assets.mat.aimLine);
    gfx.aimLineMesh.scale.set(0.08, 1, 1);
    gfx.aimLineMesh.visible = false;
    gfx.fxGroup.add(gfx.aimLineMesh);

    // Pre-allocated InstancedMesh & Object Pools (ZERO mid-combat allocations or dispose spikes!)
    const mkDynInst = (parent, geo, mat, maxCount) => {
      const im = new THREE.InstancedMesh(geo, mat, maxCount);
      im.count = 0;
      im.frustumCulled = false;
      im.castShadow = false;
      im.receiveShadow = false;
      parent.add(im);
      return im;
    };
    gfx.bulletInst = {
      pBolt: mkDynInst(gfx.bulletsGroup, assets.geo.box, assets.mat.playerBolt, 64),
      pGold: mkDynInst(gfx.bulletsGroup, assets.geo.box, assets.mat.playerBoltGold, 64),
      eBolt: mkDynInst(gfx.bulletsGroup, assets.geo.sphere, assets.mat.enemyBolt, 128),
      eAmber: mkDynInst(gfx.bulletsGroup, assets.geo.sphere, assets.mat.enemyBoltAmber, 128),
    };
    const sparkMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    gfx.sparkInst = mkDynInst(gfx.fxGroup, assets.geo.octa, sparkMat, 160);
    gfx.coinInst = mkDynInst(gfx.fxGroup, assets.geo.hexCyl, assets.mat.coinGold, 48);

    gfx.ringPool = [];
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(assets.geo.xzRing, mat);
      mesh.visible = false;
      gfx.fxGroup.add(mesh);
      gfx.ringPool.push({ mesh, mat, inUse: false });
    }

    gfx.ghostPool = [];
    for (let i = 0; i < 10; i++) {
      const gg = new THREE.Group();
      const mat = assets.mat.ghostAfterimage.clone();
      const torso = new THREE.Mesh(assets.geo.box, mat);
      torso.scale.set(0.68, 0.84, 0.42);
      torso.position.y = 0.98;
      gg.add(torso);
      const head = new THREE.Mesh(assets.geo.box, mat);
      head.scale.set(0.44, 0.40, 0.44);
      head.position.y = 1.56;
      gg.add(head);
      gg.visible = false;
      gfx.fxGroup.add(gg);
      gfx.ghostPool.push({ group: gg, mat, inUse: false });
    }

    resizeViewport();
    gfx.post = initPostProcessing(renderer);
    try { renderer.compile(scene, camera); } catch (_) {}
  }

  // ===== CRITICAL VIEWPORT RESIZE RULE (clientWidth / clientHeight) =====
  function resizeViewport() {
    const w = Math.max(240, document.body.clientWidth || window.innerWidth || 720);
    const h = Math.max(320, document.body.clientHeight || window.innerHeight || 1280);
    viewW = w;
    viewH = h;
    fxDpr = Math.min(window.devicePixelRatio || 1, 1.5);

    if (ui && ui.fxCanvas) {
      ui.fxCanvas.width = Math.round(w * fxDpr);
      ui.fxCanvas.height = Math.round(h * fxDpr);
    }

    if (gfx.renderer && gfx.camera) {
      gfx.renderer.setPixelRatio(fxDpr);
      gfx.renderer.setSize(w, h, false);
      gfx.camera.aspect = w / h;
      gfx.camera.updateProjectionMatrix();

      if (gfx.post && gfx.post.enabled) {
        const rw = Math.max(2, Math.round(w * fxDpr));
        const rh = Math.max(2, Math.round(h * fxDpr));
        const bw = Math.max(2, Math.round(rw * 0.35));
        const bh = Math.max(2, Math.round(rh * 0.35));
        gfx.post.sceneRT.setSize(rw, rh);
        gfx.post.bloomA.setSize(bw, bh);
        gfx.post.bloomB.setSize(bw, bh);
        gfx.post.brightBlurHMat.uniforms.uTexel.value.set(1.45 / bw, 0.0);
        gfx.post.blurVMat.uniforms.uTexel.value.set(0.0, 1.45 / bh);
      }
    }
  }

  // ===== 3D FX HELPERS (POOLED — ZERO MID-COMBAT MESH/MATERIAL ALLOCATION!) =====
  function spawnRingFX(x, z, colorHex, startR, endR, duration) {
    let slot = null;
    for (let i = 0; i < gfx.ringPool.length; i++) {
      if (!gfx.ringPool[i].inUse) { slot = gfx.ringPool[i]; break; }
    }
    if (!slot) return;
    slot.inUse = true;
    slot.mat.color.set(colorHex).multiplyScalar(1.85);
    slot.mat.opacity = 0.90;
    slot.mesh.position.set(x, 0.07, z);
    slot.mesh.scale.set(startR, 1, startR);
    slot.mesh.visible = true;
    state.rings.push({
      slot,
      mesh: slot.mesh,
      mat: slot.mat,
      startR,
      endR,
      age: 0,
      duration,
      spinRate: rand(2.2, 4.4) * (Math.random() < 0.5 ? 1 : -1),
    });
  }

  function spawnSparkShatter(x, y, z, colorHex, count, isBoss) {
    const cMain = new THREE.Color(colorHex).multiplyScalar(1.75);
    const palette = [
      [cMain.r, cMain.g, cMain.b],
      [1.82, 1.38, 0.26],
      [0.23, 1.45, 1.64],
    ];
    for (let i = 0; i < count; i++) {
      if (state.sparks.length >= 160) break;
      const col = palette[i % palette.length];
      const ang = Math.random() * Math.PI * 2;
      const spd = isBoss ? rand(5.5, 16.5) : rand(4.0, 12.5);
      const sz = isBoss ? rand(0.22, 0.50) : rand(0.14, 0.34);
      state.sparks.push({
        x: x + rand(-0.35, 0.35),
        y: y + rand(0.2, 0.9),
        z: z + rand(-0.35, 0.35),
        vx: Math.cos(ang) * spd,
        vy: rand(4.5, isBoss ? 12.5 : 9.2),
        vz: Math.sin(ang) * spd,
        rotX: 0,
        rotY: 0,
        rx: rand(-10, 10),
        ry: rand(-10, 10),
        size: sz,
        r: col[0],
        g: col[1],
        b: col[2],
        life: rand(0.42, 0.88),
        maxLife: 0.88,
      });
    }
  }

  function spawnDashGhost(x, z, angle) {
    let slot = null;
    for (let i = 0; i < gfx.ghostPool.length; i++) {
      if (!gfx.ghostPool[i].inUse) { slot = gfx.ghostPool[i]; break; }
    }
    if (!slot) return;
    slot.inUse = true;
    slot.mat.opacity = 0.52;
    slot.group.position.set(x, 0.08, z);
    slot.group.rotation.y = angle;
    slot.group.visible = true;
    state.ghosts.push({ slot, group: slot.group, mat: slot.mat, age: 0, duration: 0.28 });
  }

  function spawnLightningArc(x1, y1, z1, x2, y2, z2) {
    state.lightningArcs.push({
      x1, y1, z1, x2, y2, z2,
      age: 0,
      duration: 0.19,
      seed: Math.random() * 100,
    });
  }

  function spawnCoin3D(x, z, value) {
    if (state.coins3d.length >= 44) {
      awardCash(value, false);
      return;
    }
    const ang = Math.random() * Math.PI * 2;
    const spd = rand(2.2, 5.2);
    state.coins3d.push({
      x,
      y: 0.72,
      z,
      vx: Math.cos(ang) * spd,
      vy: rand(4.2, 6.8),
      vz: Math.sin(ang) * spd,
      rotY: rand(0, 6.28),
      value,
      age: 0,
    });
  }

  function launchHudCoinArc(worldX, worldY, worldZ, amount) {
    const pt = projectWorldToScreen(worldX, worldY, worldZ);
    const sx = pt ? pt.x : viewW * 0.5;
    const sy = pt ? pt.y : viewH * 0.5;
    const targetX = 56;
    const targetY = 74;
    state.hudCoins.push({
      sx,
      sy,
      cx: (sx + targetX) * 0.5 + rand(-60, 60),
      cy: Math.min(sy, targetY) - rand(45, 95),
      tx: targetX,
      ty: targetY,
      t: 0,
      duration: rand(0.34, 0.46),
      amount,
    });
  }

  function pushFloatText(x, y, z, text, color, scale) {
    state.floatTexts.push({
      x,
      y,
      z,
      text,
      color: color || '#0f172a',
      scale: scale || 1.0,
      age: 0,
      duration: 0.85,
    });
  }

  function showToast(text, tone) {
    if (!ui || !ui.toastSlot) return;
    const el = document.createElement('div');
    el.className = tone === 'amber' ? 'metro-toast amber' : 'metro-toast';
    el.textContent = text;
    ui.toastSlot.appendChild(el);
    while (ui.toastSlot.children.length > 2) {
      ui.toastSlot.removeChild(ui.toastSlot.firstChild);
    }
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1750);
  }

  function triggerFlashLight(x, z, hex, intensity) {
    if (!gfx.flashLight) return;
    gfx.flashLight.position.set(x, 2.5, z);
    gfx.flashLight.color.set(hex);
    gfx.flashLight.intensity = intensity;
  }

  // ===== ORBITING BLADES SYNC =====
  function rebuildOrbitBlades() {
    while (gfx.orbitBladesGroup.children.length) {
      gfx.orbitBladesGroup.remove(gfx.orbitBladesGroup.children[0]);
    }
    gfx.orbitBladeMeshes = [];
    const stacks = state.relics.blades || 0;
    if (stacks <= 0) return;
    const count = Math.min(6, 1 + stacks);
    for (let i = 0; i < count; i++) {
      const holder = new THREE.Group();
      const blade = new THREE.Mesh(assets.geo.box, assets.mat.bladeGlow);
      blade.scale.set(0.16, 0.08, 1.05);
      holder.add(blade);

      const core = new THREE.Mesh(assets.geo.octa, assets.mat.trimAmber);
      core.scale.set(0.28, 0.14, 0.28);
      holder.add(core);

      gfx.orbitBladesGroup.add(holder);
      gfx.orbitBladeMeshes.push(holder);
    }
  }

  // ===== MICRO-GOALS (CYCLING EVERY 20s) =====
  function spawnNextMicroGoal() {
    const builder = MICRO_GOAL_BUILDERS[state.goalIdx % MICRO_GOAL_BUILDERS.length];
    state.activeGoal = builder(state.goalLoop);
    state.goalIdx++;
    if (state.goalIdx % MICRO_GOAL_BUILDERS.length === 0) state.goalLoop++;
  }

  function advanceMicroGoal(type, amount, isAbsolute) {
    const g = state.activeGoal;
    if (!g || g.type !== type) return;
    if (isAbsolute) g.progress = Math.max(g.progress, amount);
    else g.progress += amount;

    if (g.progress >= g.target) {
      const bonus = g.reward;
      awardCash(bonus, true);
      state.score += bonus * 2;
      showToast(`GOAL CLEAR · +$${bonus}`, 'amber');
      SFX.coin();
      hapticMedium();
      spawnNextMicroGoal();
    }
  }

  function awardCash(amount, popHud) {
    const val = Math.max(0, Math.round(amount));
    if (val <= 0) return;
    state.cash += val;
    state.runCashEarned += val;
    cloudState.bankCash += val;
    advanceMicroGoal('cash', val, false);
    if (popHud && ui && ui.cashRow) {
      ui.cashRow.classList.remove('pop');
      void ui.cashRow.offsetWidth;
      ui.cashRow.classList.add('pop');
      state.cashPopTimer = 0.22;
    }
  }

  // ===== SPAWNING ENEMIES & FLOORS =====
  function spawnEnemy(type, x, z) {
    const fl = state.floor;
    const scaleHp = 1 + (fl - 1) * 0.20;
    const isBoss = type === 'boss';

    let maxHp = 48 * scaleHp;
    let radius = 0.82;
    let speed = 3.8;
    let cashVal = 35 + fl * 6;
    let scoreVal = 120 + fl * 20;

    if (type === 'enforcer') {
      maxHp = 86 * scaleHp;
      radius = 1.05;
      speed = 2.85;
      cashVal = 55 + fl * 8;
      scoreVal = 190 + fl * 25;
    } else if (type === 'turret') {
      maxHp = 64 * scaleHp;
      radius = 0.88;
      speed = 1.9;
      cashVal = 50 + fl * 8;
      scoreVal = 175 + fl * 25;
    } else if (isBoss) {
      maxHp = (520 + fl * 135);
      radius = 1.95;
      speed = 2.55;
      cashVal = 260 + fl * 35;
      scoreVal = 1200 + fl * 180;
    }

    const mesh = buildEnemyMesh(type);
    mesh.position.set(x, 8.5, z);
    gfx.entitiesGroup.add(mesh);

    // Landing beacon ring on deck (spins strictly on rotation.y)
    spawnRingFX(x, z, isBoss ? '#f59e0b' : '#ef4444', 0.5, isBoss ? 3.2 : 1.7, 0.55);

    const enemy = {
      id: Math.random(),
      type,
      isBoss,
      bossName: isBoss ? BOSS_NAMES[(Math.floor(fl / 5) - 1) % BOSS_NAMES.length] : '',
      x,
      z,
      vx: 0,
      vz: 0,
      angle: Math.atan2(state.player.x - x, state.player.z - z),
      hp: Math.round(maxHp),
      maxHp: Math.round(maxHp),
      radius,
      speed,
      cashVal,
      scoreVal,
      mesh,
      spawnAnim: 0,
      hitFlash: 0,
      aiState: 'idle',
      aiTimer: rand(0.65, 1.45),
      chargeDirX: 0,
      chargeDirZ: 1,
      patternIdx: 0,
      orbitDir: Math.random() < 0.5 ? 1 : -1,
    };
    state.enemies.push(enemy);
    return enemy;
  }

  function spawnFloorWave(floorNum) {
    clearDynamicCombatEntities(false);
    state.floor = floorNum;
    setActiveBgm(pickBgmForFloor(floorNum));

    // Regenerate Aegis shield each floor if player owns VAMP SHIELD
    if ((state.relics.vamp || 0) > 0) {
      state.player.aegis = true;
    }

    const isBossFloor = floorNum % 5 === 0;
    if (isBossFloor) {
      spawnEnemy('boss', 0, -5.6);
      const escorts = Math.min(3, 1 + Math.floor(floorNum / 5));
      for (let i = 0; i < escorts; i++) {
        const ex = (i - (escorts - 1) * 0.5) * 6.5;
        spawnEnemy(i % 2 === 0 ? 'drone' : 'turret', ex, -8.2);
      }
      state.floorTotalEnemies = state.enemies.length;
      showToast(`BOSS FLOOR ${String(floorNum).padStart(2, '0')} · ${BOSS_NAMES[(Math.floor(floorNum / 5) - 1) % BOSS_NAMES.length]}`, 'amber');
    } else {
      const count = clamp(3 + Math.floor(floorNum * 1.15), 4, 11);
      for (let i = 0; i < count; i++) {
        let type = 'drone';
        if (floorNum >= 2 && i % 3 === 1) type = 'enforcer';
        else if (floorNum >= 3 && i % 4 === 2) type = 'turret';

        // Spawn along north & flank perimeter safely away from runner
        let ex = 0;
        let ez = 0;
        for (let tries = 0; tries < 10; tries++) {
          const arc = rand(-Math.PI * 0.85, -Math.PI * 0.15);
          const dist = rand(6.2, 9.8);
          ex = clamp(Math.cos(arc) * dist, -PLAY_BOUND + 1, PLAY_BOUND - 1);
          ez = clamp(Math.sin(arc) * dist - 1.5, -PLAY_BOUND + 1, 2.5);
          if (dist2D(ex, ez, state.player.x, state.player.z) > 5.2) break;
        }
        spawnEnemy(type, ex, ez);
      }
      state.floorTotalEnemies = state.enemies.length;
    }

    updateHudUI();
  }

  function clearDynamicCombatEntities(clearCoins) {
    while (state.enemies.length) {
      gfx.entitiesGroup.remove(state.enemies.pop().mesh);
    }
    state.bullets.length = 0;
    if (clearCoins) {
      state.coins3d.length = 0;
    }
  }

  // ===== PROJECTILES (POOLED INSTANCED — ZERO MESH CHURN!) =====
  function spawnBullet(opts) {
    const isPlayer = opts.owner === 'player';
    state.bullets.push({
      owner: opts.owner,
      kind: isPlayer ? (opts.gold ? 1 : 0) : (opts.amber ? 3 : 2),
      scale: isPlayer ? 1.0 : (opts.big ? 0.56 : 0.40),
      rotY: Math.atan2(opts.vx, opts.vz),
      x: opts.x,
      z: opts.z,
      vx: opts.vx,
      vz: opts.vz,
      damage: opts.damage || 24,
      bouncesLeft: opts.bouncesLeft || 0,
      radius: isPlayer ? 0.36 : (opts.big ? 0.44 : 0.34),
      life: isPlayer ? 1.85 : 3.6,
      hitIds: Object.create(null),
    });
  }

  function firePlayerBolt(targetEnemy) {
    const p = state.player;
    let aimAngle = p.angle;
    if (targetEnemy) {
      aimAngle = Math.atan2(targetEnemy.x - p.x, targetEnemy.z - p.z);
      p.angle = aimAngle;
    }

    p.gunSide = -p.gunSide;
    const rightX = Math.cos(aimAngle);
    const rightZ = -Math.sin(aimAngle);
    const fwdX = Math.sin(aimAngle);
    const fwdZ = Math.cos(aimAngle);

    const mx = p.x + fwdX * 0.72 + rightX * (0.42 * p.gunSide);
    const mz = p.z + fwdZ * 0.72 + rightZ * (0.42 * p.gunSide);
    const speed = 34.0;
    const bounces = (state.relics.ricochet || 0) * 2;
    const dmg = getBoltDamage();

    spawnBullet({
      owner: 'player',
      x: mx,
      z: mz,
      vx: fwdX * speed,
      vz: fwdZ * speed,
      damage: dmg,
      bouncesLeft: bounces,
      gold: state.combo >= 4,
    });

    SFX.shot(false);
    triggerFlashLight(mx, mz, state.combo >= 4 ? '#fbbf24' : '#22d3ee', 2.4);
  }

  function fireTurretBolt(tx, tz, targetEnemy) {
    if (!targetEnemy) return;
    const a = Math.atan2(targetEnemy.x - tx, targetEnemy.z - tz);
    const speed = 32.0;
    const stacks = state.relics.turret || 1;
    spawnBullet({
      owner: 'player',
      x: tx,
      z: tz,
      vx: Math.sin(a) * speed,
      vz: Math.cos(a) * speed,
      damage: Math.round(getBoltDamage() * (0.55 + stacks * 0.15)),
      bouncesLeft: state.relics.ricochet ? 1 : 0,
      gold: true,
    });
    SFX.shot(true);
  }

  // ===== DAMAGE, CHAIN LIGHTNING & KILLS =====
  function damageEnemy(enemy, amount, allowChain) {
    if (!enemy || enemy.hp <= 0) return;
    enemy.hp -= amount;
    enemy.hitFlash = 0.085;
    applyEnemyFlash(enemy, true);

    if (allowChain && (state.relics.chain || 0) > 0) {
      const chains = 1 + state.relics.chain;
      const chainDmg = Math.round(amount * (0.55 + state.relics.chain * 0.15));
      let prev = enemy;
      const visited = new Set([enemy]);
      for (let c = 0; c < chains; c++) {
        let best = null;
        let bestD = 8.5;
        for (let i = 0; i < state.enemies.length; i++) {
          const cand = state.enemies[i];
          if (cand.hp <= 0 || visited.has(cand)) continue;
          const d = dist2D(prev.x, prev.z, cand.x, cand.z);
          if (d < bestD) {
            bestD = d;
            best = cand;
          }
        }
        if (!best) break;
        visited.add(best);
        spawnLightningArc(prev.x, 1.25, prev.z, best.x, 1.25, best.z);
        SFX.zap();
        damageEnemy(best, chainDmg, false);
        prev = best;
      }
    }

    if (enemy.hp <= 0) {
      killEnemy(enemy);
    } else {
      hapticLight(state.time);
    }
  }

  function applyEnemyFlash(enemy, on) {
    const list = enemy.mesh && enemy.mesh.userData && enemy.mesh.userData.flashTargets;
    if (!list) return;
    for (let i = 0; i < list.length; i++) {
      list[i].mesh.material = on ? assets.mat.hitFlash : list[i].origMat;
    }
  }

  function killEnemy(enemy) {
    const idx = state.enemies.indexOf(enemy);
    if (idx !== -1) state.enemies.splice(idx, 1);
    gfx.entitiesGroup.remove(enemy.mesh);

    // 65ms Tactile Hit-Stop + camZoom punch + 3D Spark Shatter!
    state.hitStopTimer = enemy.isBoss ? 0.11 : 0.065;
    state.camZoom = Math.min(1.6, state.camZoom + (enemy.isBoss ? 1.35 : 0.65));
    state.shake = Math.max(state.shake, enemy.isBoss ? 0.72 : 0.28);

    // Escalate Combo Flow State (x2..x8 FLOW STATE!)
    state.combo = Math.min(8, state.comboTimer > 0 ? state.combo + 1 : 2);
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    state.comboTimer = COMBO_WINDOW;

    state.kills++;
    cloudState.totalKills++;
    const mult = state.combo;
    const pts = enemy.scoreVal * mult;
    state.score += pts;

    // Vamp Shield kill-heal synergy
    if ((state.relics.vamp || 0) > 0) {
      state.killsSinceVampHeal++;
      if (state.killsSinceVampHeal >= 14) {
        state.killsSinceVampHeal = 0;
        if (state.player.hp < state.player.maxHp) {
          state.player.hp++;
          pushFloatText(state.player.x, 2.3, state.player.z, '+1 VAMP HP', '#0891b2', 1.1);
        }
      }
    }

    const sparkCol = enemy.isBoss ? '#f59e0b' : (enemy.type === 'drone' ? '#ef4444' : '#fbbf24');
    spawnSparkShatter(enemy.x, 1.1, enemy.z, sparkCol, enemy.isBoss ? 32 : 16, enemy.isBoss);
    spawnRingFX(enemy.x, enemy.z, enemy.isBoss ? '#f59e0b' : '#22d3ee', 0.6, enemy.isBoss ? 6.5 : 3.2, 0.45);
    triggerFlashLight(enemy.x, enemy.z, enemy.isBoss ? '#fbbf24' : '#22d3ee', enemy.isBoss ? 7.5 : 4.2);

    // Drop gleaming 3D coins
    const coinDrops = enemy.isBoss ? 8 : (enemy.type === 'enforcer' ? 3 : 2);
    const perCoin = Math.max(10, Math.round(enemy.cashVal / coinDrops));
    for (let c = 0; c < coinDrops; c++) {
      spawnCoin3D(enemy.x, enemy.z, perCoin);
    }

    if (state.combo >= 4) {
      pushFloatText(enemy.x, 2.2, enemy.z, `×${state.combo} FLOW!`, '#f59e0b', 1.15);
    } else {
      pushFloatText(enemy.x, 2.0, enemy.z, `+${pts}`, '#0f172a', 0.95);
    }

    SFX.shatter(state.combo, enemy.isBoss);
    if (enemy.isBoss) hapticHeavy();
    else hapticMedium();

    advanceMicroGoal('kill', 1, false);
    advanceMicroGoal('flow', state.combo, true);

    // Check Floor Clear -> Trigger Signature Tokyo Elevator Ascent!
    if (state.phase === 'PLAYING' && state.enemies.length === 0) {
      beginFloorAscent();
    }
  }

  function hurtPlayer(damageSourceX, damageSourceZ) {
    const p = state.player;
    if (p.invuln > 0 || p.dashTimer > 0 || state.phase !== 'PLAYING') return;

    if (p.aegis) {
      p.aegis = false;
      p.invuln = 0.85;
      state.shake = 0.38;
      spawnRingFX(p.x, p.z, '#fbbf24', 0.8, 4.4, 0.42);
      pushFloatText(p.x, 2.2, p.z, 'AEGIS BLOCK!', '#d97706', 1.15);
      SFX.hitPlayer(true);
      hapticMedium();
      updateHudUI();
      return;
    }

    p.hp = Math.max(0, p.hp - 1);
    p.invuln = 1.05;
    state.damageFlash = 1.0;
    state.shake = 0.56;
    state.combo = 1;
    state.comboTimer = 0;
    spawnRingFX(p.x, p.z, '#ef4444', 0.6, 3.6, 0.35);
    pushFloatText(p.x, 2.2, p.z, '-1 HP', '#dc2626', 1.1);
    SFX.hitPlayer(false);
    hapticHeavy();

    if (typeof damageSourceX === 'number') {
      const ka = Math.atan2(p.x - damageSourceX, p.z - damageSourceZ);
      p.x = clamp(p.x + Math.sin(ka) * 1.1, -PLAY_BOUND, PLAY_BOUND);
      p.z = clamp(p.z + Math.cos(ka) * 1.1, -PLAY_BOUND, PLAY_BOUND);
    }

    updateHudUI();

    if (p.hp <= 0) {
      triggerDefeat();
    }
  }

  // ===== TACTICAL DASH (I-FRAMES + GHOST TRAIL + SHOCKWAVE DASH RELIC) =====
  function triggerDash() {
    if (state.phase !== 'PLAYING') return;
    const p = state.player;
    if (p.dashCd > 0 || p.dashTimer > 0) return;

    let dx = 0;
    let dz = 0;
    if (state.pointerActive && state.joyMoved) {
      dx = state.joyDx;
      dz = state.joyDy;
    } else {
      if (state.keys.KeyA || state.keys.ArrowLeft) dx -= 1;
      if (state.keys.KeyD || state.keys.ArrowRight) dx += 1;
      if (state.keys.KeyW || state.keys.ArrowUp) dz -= 1;
      if (state.keys.KeyS || state.keys.ArrowDown) dz += 1;
    }
    const len = Math.hypot(dx, dz);
    if (len > 0.12) {
      dx /= len;
      dz /= len;
    } else {
      dx = Math.sin(p.angle);
      dz = Math.cos(p.angle);
    }

    p.dashDirX = dx;
    p.dashDirZ = dz;
    p.dashTimer = DASH_DURATION;
    p.dashCd = getDashCooldown();
    p.invuln = Math.max(p.invuln, DASH_DURATION + 0.08);
    p.ghostSpawnAcc = 0;

    state.camZoom = Math.min(1.4, state.camZoom + 0.55);
    spawnDashGhost(p.x, p.z, p.angle);
    spawnRingFX(p.x, p.z, '#22d3ee', 0.65, 3.3, 0.34);

    const shockStacks = state.relics.shockdash || 0;
    SFX.dash(shockStacks > 0);
    hapticMedium();
    advanceMicroGoal('dash', 1, false);

    if (shockStacks > 0) {
      const blastR = 4.6 + shockStacks * 1.15;
      const blastDmg = Math.round(getBoltDamage() * (1.5 + shockStacks * 0.65));
      spawnRingFX(p.x, p.z, '#fbbf24', 0.9, blastR, 0.42);
      triggerFlashLight(p.x, p.z, '#fbbf24', 5.2);
      state.shake = Math.max(state.shake, 0.34);

      // Vaporize nearby enemy bullets
      for (let i = state.bullets.length - 1; i >= 0; i--) {
        const b = state.bullets[i];
        if (b.owner !== 'enemy') continue;
        if (dist2D(p.x, p.z, b.x, b.z) <= blastR) {
          state.bullets.splice(i, 1);
          spawnSparkShatter(b.x, 1.0, b.z, '#22d3ee', 3, false);
        }
      }
      // Blast nearby enemies
      const snapshot = state.enemies.slice();
      for (let i = 0; i < snapshot.length; i++) {
        const e = snapshot[i];
        if (e.hp > 0 && dist2D(p.x, p.z, e.x, e.z) <= blastR + e.radius) {
          damageEnemy(e, blastDmg, true);
        }
      }
    }

    updateDashButtonUI();
  }

  // ===== FLOOR CLEAR -> RISING GLASS ELEVATOR ASCENT -> 3-CARD RELIC DRAFT =====
  function beginFloorAscent() {
    // Clear stray enemy bullets safely
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      if (state.bullets[i].owner === 'enemy') {
        state.bullets.splice(i, 1);
      }
    }

    // Pull remaining 3D coins immediately into HUD arc
    while (state.coins3d.length) {
      const c = state.coins3d.pop();
      launchHudCoinArc(c.x, c.y, c.z, c.value);
    }

    advanceMicroGoal('floor', 1, false);

    const clearBonus = 90 + state.floor * 30;
    awardCash(clearBonus, true);
    state.score += 250 + state.floor * 75;
    cloudState.bestFloor = Math.max(cloudState.bestFloor, state.floor + 1);
    if (state.score > cloudState.bestScore) cloudState.bestScore = state.score;
    saveCloudState();

    state.phase = 'ASCENDING';
    state.ascentTimer = 1.45;
    state.camZoom = 0.85;
    state.shake = 0.22;

    spawnRingFX(0, 0, '#22d3ee', 2.2, 11.8, 0.78);
    spawnRingFX(0, 0, '#fbbf24', 1.2, 9.6, 0.68);
    SFX.elevatorAscend();
    hapticMedium();
    showToast(`${formatFloor(state.floor)} CLEARED · ASCENDING TO ${formatFloor(state.floor + 1)}`, 'cyan');
    updateHudUI();
  }

  function openPerkDraftModal() {
    state.phase = 'PERK';
    state.pointerActive = false;
    state.joyMoved = false;

    const clearBonus = 90 + state.floor * 30;
    ui.perkEyebrow.textContent = `${formatFloor(state.floor)} CLEARED · ASCENDING TO ${formatFloor(state.floor + 1)}`;
    ui.perkBonusBadge.textContent = `+$${clearBonus} CLEAR`;

    // Pick 3 distinct Synergy Relics
    const pool = RELIC_DEFS.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    const choices = pool.slice(0, 3);

    ui.perkGrid.innerHTML = '';
    for (let i = 0; i < choices.length; i++) {
      const r = choices[i];
      const curLv = state.relics[r.id] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = r.accent === 'amber' ? 'perk-card amber-line' : 'perk-card';
      btn.innerHTML =
        `<div class="perk-ico-box">${r.svg}</div>` +
        `<div class="perk-body">` +
          `<div class="perk-name-row">` +
            `<span class="perk-name">${r.name}</span>` +
            `<span class="perk-lv">${curLv > 0 ? 'LV ' + (curLv + 1) : 'NEW'}</span>` +
          `</div>` +
          `<div class="perk-desc">${r.desc}</div>` +
        `</div>`;
      btn.addEventListener('click', () => selectPerk(r.id));
      ui.perkGrid.appendChild(btn);
    }

    ui.perkOverlay.classList.remove('hidden');
  }

  function selectPerk(relicId) {
    SFX.unlock();
    SFX.click();
    hapticMedium();

    state.relics[relicId] = (state.relics[relicId] || 0) + 1;

    if (relicId === 'blades') {
      rebuildOrbitBlades();
    } else if (relicId === 'turret') {
      gfx.turretCompanion.visible = true;
    } else if (relicId === 'vamp') {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 1);
      state.player.aegis = true;
    }

    const def = RELIC_DEFS.find(d => d.id === relicId);
    if (def) showToast(`${def.name} EQUIPPED`, def.accent === 'amber' ? 'amber' : 'cyan');

    ui.perkOverlay.classList.add('hidden');
    state.phase = 'PLAYING';
    state.player.invuln = 0.65;
    spawnFloorWave(state.floor + 1);
  }

  // ===== DEFEAT & NEAR-MISS SCREEN =====
  function triggerDefeat() {
    state.phase = 'OVER';
    state.pointerActive = false;
    state.joyMoved = false;

    const boss = state.enemies.find(e => e.isBoss);
    state.defeatBossPct = boss ? Math.max(1, Math.round((boss.hp / boss.maxHp) * 100)) : null;
    state.defeatRemaining = state.enemies.length;

    if (state.score > cloudState.bestScore) cloudState.bestScore = state.score;
    if (state.floor > cloudState.bestFloor) cloudState.bestFloor = state.floor;
    saveCloudState();
    submitScoreToLeaderboard(state.score);

    const rank = getRankForScore(state.score);
    ui.resRankTag.textContent = rank.name;
    ui.resBankVal.textContent = `$${cloudState.bankCash.toLocaleString()}`;

    if (state.defeatBossPct !== null) {
      ui.resTitle.textContent = `Boss at ${state.defeatBossPct}%`;
      ui.resNearMiss.textContent = `${boss.bossName} survived`;
    } else if (state.defeatRemaining <= 2) {
      ui.resTitle.textContent = `${state.defeatRemaining} left`;
      ui.resNearMiss.textContent = `Eliminate all enemies to ascend`;
    } else {
      const pct = clamp(Math.round(((state.floorTotalEnemies - state.defeatRemaining) / Math.max(1, state.floorTotalEnemies)) * 100), 5, 95);
      ui.resTitle.textContent = `Floor ${state.floor} · ${pct}% clear`;
      ui.resNearMiss.textContent = `Max flow ×${state.maxCombo}`;
    }

    ui.resFloor.textContent = formatFloor(state.floor);
    ui.resScore.textContent = state.score.toLocaleString();
    ui.resFlow.textContent = `×${state.maxCombo}`;
    ui.resKills.textContent = String(state.kills);
    ui.resBestVal.textContent = cloudState.bestScore.toLocaleString();
    ui.resEarnedVal.textContent = `+$${state.runCashEarned.toLocaleString()}`;
    ui.shareBtnLbl.textContent = 'Share';

    renderUpgradesGrid();
    ui.resultOverlay.classList.remove('hidden');
  }

  function renderUpgradesGrid() {
    if (!ui || !ui.upgradeGrid) return;
    ui.resBankVal.textContent = `$${cloudState.bankCash.toLocaleString()}`;
    ui.upgradeGrid.innerHTML = '';

    for (let i = 0; i < UPGRADE_DEFS.length; i++) {
      const u = UPGRADE_DEFS[i];
      const lv = cloudState[u.key] || 1;
      const maxed = lv >= u.maxLv;
      const cost = maxed ? 0 : u.costs[lv - 1];
      const canAfford = !maxed && cloudState.bankCash >= cost;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'upg-card' + (maxed ? ' maxed' : (!canAfford ? ' cant-afford' : ''));
      card.innerHTML =
        `<div class="upg-top">` +
          `<span class="upg-name">${u.name}</span>` +
          `<span class="upg-lv">LV ${lv}</span>` +
        `</div>` +
        `<div class="upg-desc">${u.desc(lv)}</div>` +
        `<div class="upg-cost">${maxed ? 'MAX' : '$' + cost}</div>`;

      if (canAfford) {
        card.addEventListener('click', () => {
          SFX.unlock();
          SFX.coin();
          hapticMedium();
          cloudState.bankCash -= cost;
          cloudState[u.key] = lv + 1;
          saveCloudState();
          renderUpgradesGrid();
        });
      }
      ui.upgradeGrid.appendChild(card);
    }
  }

  // ===== START / RESET RUN =====
  function startNewRun(immediatePlay) {
    const cfg = getCfg();
    clearDynamicCombatEntities(true);

    state.sparks.length = 0;
    while (state.rings.length) {
      const r = state.rings.pop();
      if (r.slot) { r.slot.mesh.visible = false; r.slot.inUse = false; }
    }
    while (state.ghosts.length) {
      const g = state.ghosts.pop();
      if (g.slot) { g.slot.group.visible = false; g.slot.inUse = false; }
    }
    state.lightningArcs.length = 0;
    state.hudCoins.length = 0;
    state.floatTexts.length = 0;

    state.floor = 1;
    state.ascentTimer = 0;
    state.ascentVel = 3.6;
    state.ascentVisual = 0;
    state.cash = Math.max(0, Math.round(cfg.startingCash || 0));
    state.runCashEarned = 0;
    state.score = 0;
    state.kills = 0;
    state.killsSinceVampHeal = 0;
    state.combo = 1;
    state.maxCombo = 1;
    state.comboTimer = 0;
    state.hitStopTimer = 0;
    state.camZoom = 0;
    state.shake = 0;
    state.damageFlash = 0;

    state.relics = Object.create(null);
    rebuildOrbitBlades();
    gfx.turretCompanion.visible = false;

    const p = state.player;
    p.x = 0;
    p.z = 5.4;
    p.vx = 0;
    p.vz = 0;
    p.angle = Math.PI;
    p.maxHp = getMaxHp();
    p.hp = p.maxHp;
    p.aegis = false;
    p.invuln = immediatePlay ? 0.5 : 0;
    p.fireCd = 0.25;
    p.dashCd = 0;
    p.dashTimer = 0;

    state.goalIdx = 0;
    state.goalLoop = 0;
    spawnNextMicroGoal();

    ui.perkOverlay.classList.add('hidden');
    ui.resultOverlay.classList.add('hidden');
    ui.lbModal.classList.add('hidden');
    ui.shareOverlay.classList.add('hidden');

    if (immediatePlay) {
      state.started = true;
      state.phase = 'PLAYING';
      ui.startOverlay.classList.add('hidden');
    } else {
      state.started = false;
      state.phase = 'START';
      ui.startOverlay.classList.remove('hidden');
    }

    spawnFloorWave(1);
    updateHudUI();
    updateDashButtonUI();
  }

  function dismissStartOverlay() {
    if (state.phase === 'START') {
      state.started = true;
      state.phase = 'PLAYING';
      ui.startOverlay.classList.add('hidden');
      SFX.unlock();
      SFX.click();
      hapticLight();
    }
  }

  // ===== CLOUD STORAGE, LEADERBOARD & HIGH-DPI TOKYO METRO SHARE CARD =====
  async function loadCloudAndLeaderboard() {
    try {
      const res = await window.lib?.getUserGameState?.();
      const s = res && (res.state || res);
      if (s && typeof s === 'object') {
        if (typeof s.bankCash === 'number') cloudState.bankCash = Math.max(0, Math.floor(s.bankCash));
        if (typeof s.bestScore === 'number') cloudState.bestScore = Math.max(0, Math.floor(s.bestScore));
        if (typeof s.bestFloor === 'number') cloudState.bestFloor = Math.max(1, Math.floor(s.bestFloor));
        if (typeof s.totalKills === 'number') cloudState.totalKills = Math.max(0, Math.floor(s.totalKills));
        if (typeof s.maxHpLv === 'number') cloudState.maxHpLv = clamp(Math.floor(s.maxHpLv), 1, 5);
        if (typeof s.firepowerLv === 'number') cloudState.firepowerLv = clamp(Math.floor(s.firepowerLv), 1, 5);
        if (typeof s.speedLv === 'number') cloudState.speedLv = clamp(Math.floor(s.speedLv), 1, 5);
        if (typeof s.soundOn === 'boolean') {
          cloudState.soundOn = s.soundOn;
          syncSoundIcon();
        }
      }
    } catch (_) {}
    await refreshGlobalLeaderboard();
  }

  function saveCloudState() {
    try {
      window.lib?.saveUserGameState?.({
        bankCash: cloudState.bankCash,
        bestScore: cloudState.bestScore,
        bestFloor: cloudState.bestFloor,
        totalKills: cloudState.totalKills,
        maxHpLv: cloudState.maxHpLv,
        firepowerLv: cloudState.firepowerLv,
        speedLv: cloudState.speedLv,
        soundOn: cloudState.soundOn,
      });
    } catch (_) {}
  }

  async function submitScoreToLeaderboard(score) {
    try {
      if (score > 0) await window.lib?.addPlayerScoreToLeaderboard?.(Math.floor(score));
    } catch (_) {}
    await refreshGlobalLeaderboard();
  }

  async function refreshGlobalLeaderboard() {
    try {
      const res = await window.lib?.getTopNEntriesFromLeaderboard?.(5);
      const list = Array.isArray(res) ? res : (res && Array.isArray(res.entries) ? res.entries : null);
      if (list && list.length > 0) {
        state.globalLeaderboard = list.slice(0, 5).map((e, idx) => ({
          name: e.username || e.playerName || e.name || `RUNNER 0${idx + 1}`,
          score: Number(e.score || 0),
          isMe: !!e.isCurrentPlayer,
        }));
      }
    } catch (_) {}
    renderLbModal();
  }

  function renderLbModal() {
    if (!ui || !ui.modalLbList) return;
    const rows = state.globalLeaderboard.slice();
    if (cloudState.bestScore > 0 && !rows.some(r => r.isMe)) {
      rows.push({ name: 'YOU (BEST)', score: cloudState.bestScore, isMe: true });
      rows.sort((a, b) => b.score - a.score);
    }
    const top = rows.slice(0, 5);
    ui.modalLbList.innerHTML = '';
    for (let i = 0; i < top.length; i++) {
      const item = top[i];
      const div = document.createElement('div');
      div.className = item.isMe ? 'lb-row me' : 'lb-row';
      div.innerHTML =
        `<span class="lb-rank">0${i + 1}</span>` +
        `<span class="lb-name">${escapeHtml(item.name)}</span>` +
        `<span class="lb-score">${Number(item.score || 0).toLocaleString()}</span>`;
      ui.modalLbList.appendChild(div);
    }
  }

  function generateShareCardDataUrl() {
    const W = 720;
    const H = 900;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');

    // Dusk-cobalt Tokyo skyline gradient backdrop
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#142947');
    bg.addColorStop(0.55, '#2b4a73');
    bg.addColorStop(1, '#e8a265');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Subtle skyline silhouette bars
    g.fillStyle = 'rgba(15, 23, 42, 0.35)';
    const bld = [
      [30, 520, 72, 380], [116, 460, 84, 440], [218, 560, 68, 340],
      [430, 500, 88, 400], [534, 430, 76, 470], [624, 540, 74, 360],
    ];
    for (let i = 0; i < bld.length; i++) {
      g.fillRect(bld[i][0], bld[i][1], bld[i][2], bld[i][3]);
    }

    // Frosted platinum-white architectural flight log card
    g.fillStyle = 'rgba(248, 250, 252, 0.95)';
    g.fillRect(46, 56, W - 92, H - 112);

    // Cyan-amber transit top bar
    const topGrad = g.createLinearGradient(46, 0, W - 46, 0);
    topGrad.addColorStop(0, '#06b6d4');
    topGrad.addColorStop(0.6, '#0891b2');
    topGrad.addColorStop(1, '#f59e0b');
    g.fillStyle = topGrad;
    g.fillRect(46, 56, W - 92, 12);

    g.fillStyle = '#0891b2';
    g.font = '900 18px "Inter", sans-serif';
    g.fillText('TOKYO PENTHOUSE SHAFT // T-01 FLIGHT LOG', 82, 118);

    g.fillStyle = '#0f172a';
    g.font = '900 58px "Inter", sans-serif';
    g.fillText('FLOOR FLOW', 82, 184);

    // Huge Floor & Rank callout
    const rank = getRankForScore(state.score);
    g.fillStyle = '#f59e0b';
    g.fillRect(82, 214, 10, 84);

    g.fillStyle = '#0f172a';
    g.font = '900 52px "Inter", sans-serif';
    g.fillText(formatFloor(state.floor), 110, 266);

    g.fillStyle = '#475569';
    g.font = '800 22px "Inter", sans-serif';
    g.fillText(rank.name, 110, 298);

    // Live 3D viewport thumbnail snapshot inside card!
    try {
      if (ui && ui.canvas) {
        renderFrame();
        g.save();
        g.strokeStyle = '#0f172a';
        g.lineWidth = 3;
        g.drawImage(ui.canvas, 82, 326, W - 164, 270);
        g.strokeRect(82, 326, W - 164, 270);
        g.restore();
      }
    } catch (_) {}

    // 4-Stat Metric Row
    const stats = [
      ['SCORE', state.score.toLocaleString()],
      ['MAX FLOW', `×${state.maxCombo}`],
      ['SHATTERS', String(state.kills)],
      ['BEST', cloudState.bestScore.toLocaleString()],
    ];
    const cellW = (W - 164 - 24) / 4;
    for (let i = 0; i < stats.length; i++) {
      const sx = 82 + i * (cellW + 8);
      g.fillStyle = '#f1f5f9';
      g.fillRect(sx, 624, cellW, 106);
      g.fillStyle = '#06b6d4';
      g.fillRect(sx, 624, cellW, 4);
      g.fillStyle = '#64748b';
      g.font = '800 15px "Inter", sans-serif';
      g.fillText(stats[i][0], sx + 14, 658);
      g.fillStyle = '#0f172a';
      g.font = '900 28px "Inter", sans-serif';
      g.fillText(stats[i][1], sx + 14, 704);
    }

    // Active relics footer
    const relicKeys = Object.keys(state.relics);
    g.fillStyle = '#475569';
    g.font = '800 17px "Inter", sans-serif';
    const relicLine = relicKeys.length
      ? 'SYNERGIES: ' + relicKeys.map(k => {
          const d = RELIC_DEFS.find(x => x.id === k);
          return d ? `${d.short} ×${state.relics[k]}` : k;
        }).join(' · ')
      : 'SYNERGIES: PURE RUNNER BUILD';
    g.fillText(relicLine, 82, 774);

    g.fillStyle = '#0891b2';
    g.font = '900 16px "Inter", sans-serif';
    g.fillText('CAN YOU SURVIVE THE PENTHOUSE ASCENT?', 82, 814);

    return c.toDataURL('image/png');
  }

  // ===== HUD & UI SYNC =====
  function syncSoundIcon() {
    if (!ui) return;
    ui.soundOnSvg.classList.toggle('hidden', !cloudState.soundOn);
    ui.soundOffSvg.classList.toggle('hidden', cloudState.soundOn);
  }

  const hudCache = {
    floorVal: '',
    ascending: null,
    floorStatus: '',
    hpSig: '',
    cash: '',
    comboVis: null,
    comboTxt: '',
    comboMax: null,
    relicVis: null,
    goalLbl: '',
    goalTimer: '',
    goalW: '',
    bossVis: null,
    bossName: '',
    bossPct: '',
    dashReady: null,
    dashOff: '',
    dashSub: '',
  };

  function updateHudUI() {
    if (!ui) return;
    const flStr = 'FLOOR ' + state.floor;
    if (flStr !== hudCache.floorVal) { hudCache.floorVal = flStr; ui.floorVal.textContent = flStr; }

    const isAsc = state.phase === 'ASCENDING';
    if (isAsc !== hudCache.ascending) {
      hudCache.ascending = isAsc;
      ui.floorBadge.classList.toggle('ascending', isAsc);
    }
    const statusStr = isAsc ? 'ASCENDING' : `${String(state.enemies.length).padStart(2, '0')} LEFT`;
    if (statusStr !== hudCache.floorStatus) { hudCache.floorStatus = statusStr; ui.floorStatus.textContent = statusStr; }

    // Segmented HP Bar (cached!)
    const p = state.player;
    const hpSig = `${p.hp}/${p.maxHp}/${p.aegis ? 1 : 0}`;
    if (hpSig !== hudCache.hpSig) {
      hudCache.hpSig = hpSig;
      const totalSegs = p.maxHp + (p.aegis ? 1 : 0);
      if (ui.hpRow.childElementCount !== totalSegs) {
        ui.hpRow.innerHTML = '';
        for (let i = 0; i < p.maxHp; i++) {
          const seg = document.createElement('span');
          seg.className = 'hp-seg';
          ui.hpRow.appendChild(seg);
        }
        if (p.aegis) {
          const aSeg = document.createElement('span');
          aSeg.className = 'hp-seg aegis';
          ui.hpRow.appendChild(aSeg);
        }
      }
      const lowHp = p.hp <= 1;
      for (let i = 0; i < p.maxHp; i++) {
        const seg = ui.hpRow.children[i];
        if (!seg) continue;
        seg.className = 'hp-seg' + (i < p.hp ? (lowHp ? ' low' : ' full') : '');
      }
    }

    const cashStr = `$${state.cash.toLocaleString()}`;
    if (cashStr !== hudCache.cash) { hudCache.cash = cashStr; ui.cashVal.textContent = cashStr; }

    const showCombo = state.combo >= 2 && state.comboTimer > 0;
    if (showCombo !== hudCache.comboVis) { hudCache.comboVis = showCombo; ui.comboPill.classList.toggle('hidden', !showCombo); }
    if (showCombo) {
      const cTxt = state.combo >= 6 ? `×${state.combo} FLOW STATE` : `×${state.combo} FLOW`;
      if (cTxt !== hudCache.comboTxt) { hudCache.comboTxt = cTxt; ui.comboPill.textContent = cTxt; }
      const cMax = state.combo >= 5;
      if (cMax !== hudCache.comboMax) { hudCache.comboMax = cMax; ui.comboPill.classList.toggle('flow-max', cMax); }
    }

    // Active Relic Pips
    const rKeys = Object.keys(state.relics);
    const hasRelics = rKeys.length > 0;
    if (hasRelics !== hudCache.relicVis) {
      hudCache.relicVis = hasRelics;
      ui.relicStrip.classList.toggle('hidden', !hasRelics);
      if (!hasRelics) ui.relicStrip.dataset.sig = '';
    }
    if (hasRelics) {
      const sig = rKeys.map(k => `${k}:${state.relics[k]}`).join(',');
      if (ui.relicStrip.dataset.sig !== sig) {
        ui.relicStrip.dataset.sig = sig;
        ui.relicStrip.innerHTML = '';
        for (let i = 0; i < rKeys.length; i++) {
          const def = RELIC_DEFS.find(d => d.id === rKeys[i]);
          if (!def) continue;
          const pip = document.createElement('span');
          pip.className = 'relic-pip';
          pip.innerHTML = `${def.short} <span>×${state.relics[rKeys[i]]}</span>`;
          ui.relicStrip.appendChild(pip);
        }
      }
    }

    // Cycling 20s Micro-Goal
    const g = state.activeGoal;
    if (g) {
      if (g.label !== hudCache.goalLbl) { hudCache.goalLbl = g.label; ui.goalText.textContent = g.label.split(' →')[0]; }
      const tStr = `${Math.ceil(Math.max(0, g.timeLeft))}s`;
      if (tStr !== hudCache.goalTimer) { hudCache.goalTimer = tStr; ui.goalTimer.textContent = tStr; }
      const pct = clamp((g.progress / Math.max(1, g.target)) * 100, 0, 100);
      const wStr = `${pct.toFixed(1)}%`;
      if (wStr !== hudCache.goalW) { hudCache.goalW = wStr; ui.goalFill.style.width = wStr; }
    }

    // Boss Bar
    const boss = state.enemies.find(e => e.isBoss);
    const hasBoss = Boolean(boss);
    if (hasBoss !== hudCache.bossVis) { hudCache.bossVis = hasBoss; ui.bossStrip.classList.toggle('hidden', !hasBoss); }
    if (boss) {
      if (boss.bossName !== hudCache.bossName) { hudCache.bossName = boss.bossName; ui.bossName.textContent = boss.bossName; }
      const bp = `${clamp(Math.round((boss.hp / boss.maxHp) * 100), 0, 100)}%`;
      if (bp !== hudCache.bossPct) {
        hudCache.bossPct = bp;
        ui.bossHpPct.textContent = bp;
        ui.bossFill.style.width = bp;
      }
    }
  }

  function updateDashButtonUI() {
    if (!ui || !ui.dashBtn) return;
    const cd = state.player.dashCd;
    const maxCd = getDashCooldown();
    const ready = cd <= 0.01;
    if (ready !== hudCache.dashReady) {
      hudCache.dashReady = ready;
      ui.dashBtn.classList.toggle('ready', ready);
      ui.dashBtn.classList.toggle('cooling', !ready);
    }
    const frac = ready ? 1 : clamp(1 - cd / maxCd, 0, 1);
    const offStr = (DASH_RING_CIRC * (1 - frac)).toFixed(2);
    if (offStr !== hudCache.dashOff) { hudCache.dashOff = offStr; ui.dashRingArc.style.strokeDashoffset = offStr; }
    const subStr = ready ? 'READY' : `${cd.toFixed(1)}s`;
    if (subStr !== hudCache.dashSub) { hudCache.dashSub = subStr; ui.dashSub.textContent = subStr; }
  }

  // ===== INPUT BINDINGS (1-THUMB DRAG + WASD + SPACE/DASH BUTTON) =====
  function bindInputEvents() {
    window.addEventListener('resize', resizeViewport);
    document.addEventListener('visibilitychange', syncBgmPlayback);

    window.addEventListener('keydown', e => {
      state.keys[e.code] = true;
      if (state.phase === 'START' && (
        e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD' ||
        e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight' ||
        e.code === 'Space' || e.code === 'Enter'
      )) {
        dismissStartOverlay();
      }
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault();
        SFX.unlock();
        triggerDash();
      }
    });

    window.addEventListener('keyup', e => {
      state.keys[e.code] = false;
    });

    const onPointerDown = e => {
      if (e.target && e.target.closest && e.target.closest('button, .metro-panel')) return;
      SFX.unlock();
      if (state.phase === 'START') dismissStartOverlay();
      if (state.phase !== 'PLAYING' && state.phase !== 'ASCENDING') return;

      state.pointerActive = true;
      state.pointerId = e.pointerId;
      state.joyOriginX = e.clientX;
      state.joyOriginY = e.clientY;
      state.joyDx = 0;
      state.joyDy = 0;
      state.joyMoved = false;
    };

    const onPointerMove = e => {
      if (!state.pointerActive || e.pointerId !== state.pointerId) return;
      const dx = e.clientX - state.joyOriginX;
      const dy = e.clientY - state.joyOriginY;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        state.joyMoved = true;
        const clamped = Math.min(dist, 54) / 54;
        state.joyDx = (dx / dist) * clamped;
        state.joyDy = (dy / dist) * clamped;
      } else {
        state.joyDx = 0;
        state.joyDy = 0;
      }
    };

    const onPointerUp = e => {
      if (state.pointerActive && e.pointerId === state.pointerId) {
        state.pointerActive = false;
        state.joyMoved = false;
        state.joyDx = 0;
        state.joyDy = 0;
      }
    };

    ui.canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    ui.startCtaBtn.addEventListener('click', () => {
      SFX.unlock();
      dismissStartOverlay();
    });

    ui.dashBtn.addEventListener('pointerdown', e => {
      e.stopPropagation();
      SFX.unlock();
      if (state.phase === 'START') dismissStartOverlay();
      triggerDash();
    });

    ui.soundBtn.addEventListener('click', () => {
      SFX.unlock();
      SFX.setMuted(cloudState.soundOn);
      syncSoundIcon();
      saveCloudState();
      if (cloudState.soundOn) SFX.click();
    });

    ui.trophyBtn.addEventListener('click', async () => {
      SFX.unlock();
      SFX.click();
      hapticLight();
      ui.lbModal.classList.remove('hidden');
      await refreshGlobalLeaderboard();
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
      const rank = getRankForScore(state.score);
      try {
        if (typeof lib !== 'undefined' && typeof lib.share === 'function') {
          await lib.share({
            image: dataUrl,
            title: `FLOOR FLOW · ${formatFloor(state.floor)}`.slice(0, 48),
            description: `${rank.name} · Score ${state.score.toLocaleString()} · ×${state.maxCombo} Flow`,
            text: `I ascended to ${formatFloor(state.floor)} as ${rank.name} with ×${state.maxCombo} Flow State in FLOOR FLOW!`,
          });
          ui.shareBtnLbl.textContent = 'SHARED';
          hapticMedium();
          return;
        }
      } catch (_) {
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
  function stepSimulation(rawDt) {
    const dt = clamp(rawDt, 0.001, 0.05);
    state.time += dt;

    if (state.damageFlash > 0) state.damageFlash = Math.max(0, state.damageFlash - dt * 3.0);
    if (state.shake > 0) state.shake *= Math.pow(0.015, dt);
    if (state.camZoom > 0) state.camZoom *= Math.pow(0.02, dt);
    if (gfx.flashLight && gfx.flashLight.intensity > 0.02) {
      gfx.flashLight.intensity *= Math.pow(0.003, dt);
    }

    if (state.cashPopTimer > 0) {
      state.cashPopTimer -= dt;
      if (state.cashPopTimer <= 0 && ui) ui.cashRow.classList.remove('pop');
    }

    // 1. Animate Rising Tokyo Skyline & Shaft Gantries continuously (surges vertically during Floor Ascent!)
    const cfg = getCfg();
    const targetAscentVel = (state.phase === 'ASCENDING' ? 88.0 : (state.phase === 'START' ? 8.5 : 3.8)) * cfg.ascentSpeedMult;
    state.ascentVel = lerp(state.ascentVel, targetAscentVel, clamp(dt * 4.5, 0, 1));
    const targetAscentVis = state.phase === 'ASCENDING' ? 1.0 : 0.0;
    state.ascentVisual = lerp(state.ascentVisual, targetAscentVis, clamp(dt * 4.8, 0, 1));

    const dy = state.ascentVel * dt;
    if (gfx.gantryInst) {
      for (let i = 0; i < gfx.shaftGantries.length; i++) {
        const g = gfx.shaftGantries[i];
        g.y -= dy;
        if (g.y < -52) g.y += 110;
        const y = g.y;
        gfx.gantryInst.side.setMatrixAt(i * 2,     composeMat4(-ARENA_HALF - 1.45, y, 0, 0, 0, 0, 0.65, 0.48, 12.0));
        gfx.gantryInst.side.setMatrixAt(i * 2 + 1, composeMat4(ARENA_HALF + 1.45,  y, 0, 0, 0, 0, 0.65, 0.48, 12.0));
        gfx.gantryInst.back.setMatrixAt(i,         composeMat4(0, y, -ARENA_HALF - 1.35, 0, 0, 0, 20.0, 0.28, 0.36));
        gfx.gantryInst.ind.setMatrixAt(i * 2,      composeMat4(-ARENA_HALF - 1.08, y, 0, 0, 0, 0, 0.14, 0.16, 4.2));
        gfx.gantryInst.ind.setMatrixAt(i * 2 + 1,  composeMat4(ARENA_HALF + 1.08,  y, 0, 0, 0, 0, 0.14, 0.16, 4.2));
      }
      gfx.gantryInst.side.instanceMatrix.needsUpdate = true;
      gfx.gantryInst.back.instanceMatrix.needsUpdate = true;
      gfx.gantryInst.ind.instanceMatrix.needsUpdate = true;
    }
    if (gfx.skylineInst) {
      const si = gfx.skylineInst;
      for (let i = 0; i < gfx.skylineTowers.length; i++) {
        const t = gfx.skylineTowers[i];
        t.y -= dy * t.parallax * 0.42;
        if (t.y < -82) t.y += 76;
        si.body.setMatrixAt(i, composeMat4(t.x, t.y, t.z, 0, 0, 0, t.w, t.h, t.d));
        si.crown.setMatrixAt(i, composeMat4(t.x, t.y + t.h * 0.56, t.z, 0, 0, 0, t.w * 0.72, t.h * 0.12, t.d * 0.72));
        (t.isCyan ? si.finCyan : si.finAmber).setMatrixAt(t.finIdx, composeMat4(t.x + t.finX, t.y, t.z + t.finZ, 0, 0, 0, 0.26, t.h * 0.78, 0.26));
        si.spire.setMatrixAt(i, composeMat4(t.x, t.y + t.h * 0.62 + 4.5, t.z, 0, 0, 0, 0.32, 9.0, 0.32));
        (t.isRedBeacon ? si.beaconRed : si.beaconCyan).setMatrixAt(t.beaconIdx, composeMat4(t.x, t.y + t.h * 0.62 + 9.2, t.z, 0, 0, 0, 0.75, 0.75, 0.75));
      }
      si.body.instanceMatrix.needsUpdate = true;
      si.crown.instanceMatrix.needsUpdate = true;
      si.finCyan.instanceMatrix.needsUpdate = true;
      si.finAmber.instanceMatrix.needsUpdate = true;
      si.spire.instanceMatrix.needsUpdate = true;
      si.beaconRed.instanceMatrix.needsUpdate = true;
      si.beaconCyan.instanceMatrix.needsUpdate = true;
    }
    if (gfx.speedLineInst) {
      const lenMult = 0.65 + state.ascentVisual * 2.2;
      for (let i = 0; i < gfx.speedLines.length; i++) {
        const sl = gfx.speedLines[i];
        sl.y -= dy * sl.speedMul * 1.35;
        if (sl.y < -36) sl.y += 72;
        (sl.isCyan ? gfx.speedLineInst.cyan : gfx.speedLineInst.amber).setMatrixAt(
          sl.idx,
          composeMat4(sl.x, sl.y, sl.z, 0, 0, 0, 0.08, sl.baseLen * lenMult, 0.08)
        );
      }
      gfx.speedLineInst.cyan.instanceMatrix.needsUpdate = true;
      gfx.speedLineInst.amber.instanceMatrix.needsUpdate = true;
    }

    // Center floor hex inlay spins smoothly on rotation.y
    if (gfx.centerHexTrim) {
      gfx.centerHexTrim.rotation.y += dt * (0.35 + state.ascentVisual * 3.0 + (state.combo >= 4 ? 0.9 : 0));
    }
    if (gfx.skyMat) {
      gfx.skyMat.uniforms.uTime.value = state.time;
      gfx.skyMat.uniforms.uFlow.value = clamp((state.combo - 1) / 6, 0, 1);
    }

    // Pulse floor trim emissive intensity with Flow State / Ascent
    const trimPulse = 1.65 + Math.sin(state.time * 4.2) * 0.25 + state.ascentVisual * 1.1 + (state.combo >= 4 ? 0.55 : 0);
    assets.mat.trimCyan.emissiveIntensity = trimPulse;
    assets.mat.trimAmber.emissiveIntensity = 1.55 + Math.cos(state.time * 3.8) * 0.25 + state.ascentVisual * 0.9;

    // 65ms Hit-Stop freeze on combat simulation (skyline & camera remain velvety smooth!)
    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
      updateCamera(dt);
      return;
    }

    // 2. Ascent transition countdown -> Open 3-Card Synergy Relic Draft
    if (state.phase === 'ASCENDING') {
      state.ascentTimer -= dt;
      updatePlayerMovement(dt);
      updateFX(dt);
      syncVisualTransforms(dt);
      updateCamera(dt);
      if (state.ascentTimer <= 0) {
        openPerkDraftModal();
      }
      return;
    }

    if (state.phase === 'PERK' || state.phase === 'OVER') {
      updateFX(dt);
      syncVisualTransforms(dt);
      updateCamera(dt);
      return;
    }

    if (state.phase === 'START') {
      // Live attract preview on the rising glass elevator
      state.player.angle = Math.PI + Math.sin(state.time * 0.9) * 0.4;
      for (let i = 0; i < state.enemies.length; i++) {
        const e = state.enemies[i];
        e.spawnAnim = Math.min(1, e.spawnAnim + dt * 2.4);
      }
      updateFX(dt);
      syncVisualTransforms(dt);
      updateCamera(dt);
      return;
    }

    // ===== ACTIVE PLAYING COMBAT TICK =====
    const p = state.player;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }

    // Cycling 20s Micro-Goal timer
    if (state.activeGoal) {
      state.activeGoal.timeLeft -= dt;
      if (state.activeGoal.timeLeft <= 0) {
        spawnNextMicroGoal();
      }
    }

    updatePlayerMovement(dt);

    // Nearest enemy targeting + Auto-Fire
    const nearest = findNearestEnemy(p.x, p.z);
    if (nearest) {
      const targetAngle = Math.atan2(nearest.x - p.x, nearest.z - p.z);
      p.angle = lerpAngle(p.angle, targetAngle, clamp(dt * 15, 0, 1));
      p.fireCd -= dt;
      if (p.fireCd <= 0 && p.dashTimer <= 0) {
        p.fireCd = getFireInterval();
        firePlayerBolt(nearest);
      }

      // Subtle architectural aim guide line on deck
      const d = dist2D(p.x, p.z, nearest.x, nearest.z);
      gfx.aimLineMesh.visible = true;
      gfx.aimLineMesh.position.set((p.x + nearest.x) * 0.5, 0.06, (p.z + nearest.z) * 0.5);
      gfx.aimLineMesh.scale.set(0.065, 1, Math.max(0.5, d - 1.2));
      gfx.aimLineMesh.rotation.y = Math.atan2(nearest.x - p.x, nearest.z - p.z);
    } else {
      gfx.aimLineMesh.visible = false;
    }

    // Overdrive Turret companion logic
    if ((state.relics.turret || 0) > 0) {
      p.turretAngle += dt * 1.9;
      const tx = p.x + Math.cos(p.turretAngle) * 1.85;
      const tz = p.z + Math.sin(p.turretAngle) * 1.85;
      gfx.turretCompanion.visible = true;
      gfx.turretCompanion.position.set(tx, 1.55 + Math.sin(state.time * 4.5) * 0.14, tz);
      gfx.turretCompanion.userData.halo.rotation.y += dt * 4.8;
      if (nearest) {
        gfx.turretCompanion.rotation.y = Math.atan2(nearest.x - tx, nearest.z - tz);
        p.turretFireCd -= dt;
        if (p.turretFireCd <= 0) {
          p.turretFireCd = clamp(0.46 - state.relics.turret * 0.08, 0.18, 0.46);
          fireTurretBolt(tx, tz, nearest);
        }
      }
    }

    // Orbiting Plasma Blades logic (XZ orbit, spins strictly on rotation.y!)
    if (gfx.orbitBladeMeshes.length > 0) {
      p.bladesAngle += dt * (4.4 + (state.relics.blades || 0) * 0.6);
      const orbitR = 2.05;
      const count = gfx.orbitBladeMeshes.length;
      for (let i = 0; i < count; i++) {
        const a = p.bladesAngle + (i / count) * Math.PI * 2;
        const bx = p.x + Math.cos(a) * orbitR;
        const bz = p.z + Math.sin(a) * orbitR;
        const bm = gfx.orbitBladeMeshes[i];
        bm.position.set(bx, 1.05, bz);
        bm.rotation.y = -a;

        // Slice enemy bullets
        for (let j = state.bullets.length - 1; j >= 0; j--) {
          const bul = state.bullets[j];
          if (bul.owner !== 'enemy') continue;
          if (dist2D(bx, bz, bul.x, bul.z) < 0.85) {
            state.bullets.splice(j, 1);
            spawnSparkShatter(bul.x, 1.0, bul.z, '#22d3ee', 2, false);
          }
        }
        // Slice enemies
        for (let j = state.enemies.length - 1; j >= 0; j--) {
          const e = state.enemies[j];
          if (e.hp > 0 && dist2D(bx, bz, e.x, e.z) < e.radius + 0.65) {
            if (!e._bladeCd || state.time - e._bladeCd > 0.28) {
              e._bladeCd = state.time;
              damageEnemy(e, Math.round(getBoltDamage() * 0.72), false);
              spawnSparkShatter(bx, 1.05, bz, '#22d3ee', 3, false);
            }
          }
        }
      }
    }

    updateEnemies(dt);
    updateBullets(dt);
    updateFX(dt);
    syncVisualTransforms(dt);
    updateCamera(dt);

    updateDashButtonUI();
    if (state.time - state.lastHudSync > 0.08) {
      state.lastHudSync = state.time;
      updateHudUI();
    }
  }

  function updatePlayerMovement(dt) {
    const p = state.player;
    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.vx = p.dashDirX * DASH_SPEED;
      p.vz = p.dashDirZ * DASH_SPEED;
      p.x = clamp(p.x + p.vx * dt, -PLAY_BOUND, PLAY_BOUND);
      p.z = clamp(p.z + p.vz * dt, -PLAY_BOUND, PLAY_BOUND);
      p.ghostSpawnAcc += dt;
      if (p.ghostSpawnAcc >= 0.055) {
        p.ghostSpawnAcc = 0;
        spawnDashGhost(p.x, p.z, p.angle);
      }
      return;
    }

    let ix = 0;
    let iz = 0;
    if (state.pointerActive && state.joyMoved) {
      ix = state.joyDx;
      iz = state.joyDy;
    } else {
      if (state.keys.KeyA || state.keys.ArrowLeft) ix -= 1;
      if (state.keys.KeyD || state.keys.ArrowRight) ix += 1;
      if (state.keys.KeyW || state.keys.ArrowUp) iz -= 1;
      if (state.keys.KeyS || state.keys.ArrowDown) iz += 1;
      const l = Math.hypot(ix, iz);
      if (l > 1) {
        ix /= l;
        iz /= l;
      }
    }

    const spd = getPlayerSpeed();
    const targetVx = ix * spd;
    const targetVz = iz * spd;
    const accel = clamp(dt * 16, 0, 1);
    p.vx = lerp(p.vx, targetVx, accel);
    p.vz = lerp(p.vz, targetVz, accel);

    p.x = clamp(p.x + p.vx * dt, -PLAY_BOUND, PLAY_BOUND);
    p.z = clamp(p.z + p.vz * dt, -PLAY_BOUND, PLAY_BOUND);

    const moveSpd = Math.hypot(p.vx, p.vz);
    if (moveSpd > 0.6) {
      p.runCycle += dt * moveSpd * 1.15;
      if (state.enemies.length === 0) {
        p.angle = lerpAngle(p.angle, Math.atan2(p.vx, p.vz), clamp(dt * 12, 0, 1));
      }
    }
  }

  function findNearestEnemy(x, z) {
    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.hp <= 0 || e.spawnAnim < 0.75) continue;
      const d = dist2D(x, z, e.x, e.z);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  function updateEnemies(dt) {
    const p = state.player;
    const spdScale = getCfg().enemySpeed;
    const flBoost = 1 + (state.floor - 1) * 0.045;

    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        if (e.hitFlash <= 0) applyEnemyFlash(e, false);
      }

      // Drop-in landing entrance from above the elevator shaft
      if (e.spawnAnim < 1) {
        e.spawnAnim = Math.min(1, e.spawnAnim + dt * 2.4);
        continue;
      }

      const dx = p.x - e.x;
      const dz = p.z - e.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const toPlayerAngle = Math.atan2(dx, dz);

      if (e.type === 'drone') {
        e.angle = lerpAngle(e.angle, toPlayerAngle, clamp(dt * 7, 0, 1));
        const desired = 6.2;
        const radial = clamp((dist - desired) * 0.65, -1, 1);
        const strafeX = -dz / dist * e.orbitDir;
        const strafeZ = dx / dist * e.orbitDir;
        e.x = clamp(e.x + ((dx / dist) * radial * 0.75 + strafeX * 0.85) * e.speed * spdScale * dt, -PLAY_BOUND, PLAY_BOUND);
        e.z = clamp(e.z + ((dz / dist) * radial * 0.75 + strafeZ * 0.85) * e.speed * spdScale * dt, -PLAY_BOUND, PLAY_BOUND);

        e.aiTimer -= dt * spdScale;
        if (e.aiTimer <= 0) {
          e.aiTimer = clamp(2.15 / flBoost, 1.15, 2.25);
          // 3-round brass-crimson burst fan
          const bSpd = 10.6 * spdScale;
          for (let k = -1; k <= 1; k++) {
            const a = toPlayerAngle + k * 0.22;
            spawnBullet({
              owner: 'enemy',
              x: e.x + Math.sin(a) * 0.75,
              z: e.z + Math.cos(a) * 0.75,
              vx: Math.sin(a) * bSpd,
              vz: Math.cos(a) * bSpd,
            });
          }
        }
      } else if (e.type === 'enforcer') {
        const laser = e.mesh.userData.laser;
        if (e.aiState === 'idle') {
          e.angle = lerpAngle(e.angle, toPlayerAngle, clamp(dt * 6, 0, 1));
          e.x = clamp(e.x + (dx / dist) * e.speed * spdScale * dt, -PLAY_BOUND, PLAY_BOUND);
          e.z = clamp(e.z + (dz / dist) * e.speed * spdScale * dt, -PLAY_BOUND, PLAY_BOUND);
          if (laser) laser.visible = false;
          e.aiTimer -= dt * spdScale;
          if (e.aiTimer <= 0 && dist < 13.5) {
            e.aiState = 'telegraph';
            e.aiTimer = 0.68;
            e.angle = toPlayerAngle;
            e.chargeDirX = Math.sin(toPlayerAngle);
            e.chargeDirZ = Math.cos(toPlayerAngle);
            SFX.telegraphWarn();
          }
        } else if (e.aiState === 'telegraph') {
          if (laser) {
            laser.visible = true;
            laser.scale.x = 0.24 + Math.sin(state.time * 42) * 0.12;
          }
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 'charge';
            e.aiTimer = 0.52;
            if (laser) laser.visible = false;
            spawnRingFX(e.x, e.z, '#ef4444', 0.6, 2.4, 0.28);
          }
        } else if (e.aiState === 'charge') {
          const rushSpd = 21.5 * spdScale;
          e.x = clamp(e.x + e.chargeDirX * rushSpd * dt, -PLAY_BOUND, PLAY_BOUND);
          e.z = clamp(e.z + e.chargeDirZ * rushSpd * dt, -PLAY_BOUND, PLAY_BOUND);
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 || Math.abs(e.x) >= PLAY_BOUND - 0.1 || Math.abs(e.z) >= PLAY_BOUND - 0.1) {
            e.aiState = 'idle';
            e.aiTimer = 1.65;
            spawnSparkShatter(e.x, 0.7, e.z, '#f59e0b', 5, false);
          }
        }
      } else if (e.type === 'turret') {
        const laser = e.mesh.userData.laser;
        e.angle = lerpAngle(e.angle, toPlayerAngle, clamp(dt * 4.5, 0, 1));
        const strafeX = -dz / dist * e.orbitDir;
        const strafeZ = dx / dist * e.orbitDir;
        e.x = clamp(e.x + strafeX * e.speed * spdScale * dt, -PLAY_BOUND + 0.6, PLAY_BOUND - 0.6);
        e.z = clamp(e.z + strafeZ * e.speed * spdScale * dt, -PLAY_BOUND + 0.6, PLAY_BOUND - 0.6);

        e.aiTimer -= dt * spdScale;
        if (laser) laser.visible = e.aiTimer < 0.55;
        if (e.aiTimer <= 0) {
          e.aiTimer = clamp(2.4 / flBoost, 1.35, 2.5);
          if (laser) laser.visible = false;
          const bSpd = 13.5 * spdScale;
          for (let k = -1; k <= 1; k += 2) {
            const a = e.angle + k * 0.10;
            spawnBullet({
              owner: 'enemy',
              x: e.x + Math.sin(a) * 0.85,
              z: e.z + Math.cos(a) * 0.85,
              vx: Math.sin(a) * bSpd,
              vz: Math.cos(a) * bSpd,
              amber: true,
              big: true,
            });
          }
        }
      } else if (e.isBoss) {
        const laser = e.mesh.userData.laser;
        e.angle = lerpAngle(e.angle, toPlayerAngle, clamp(dt * 4.2, 0, 1));

        // Glide majestically across the upper penthouse deck
        const targetX = Math.sin(state.time * 0.72) * 5.8;
        const targetZ = -4.6 + Math.cos(state.time * 0.55) * 2.2;
        e.x = lerp(e.x, targetX, clamp(dt * 1.4, 0, 1));
        e.z = lerp(e.z, targetZ, clamp(dt * 1.4, 0, 1));

        e.aiTimer -= dt * spdScale;
        if (laser) laser.visible = (e.patternIdx % 3 === 1 && e.aiTimer < 0.65);

        if (e.aiTimer <= 0) {
          const pat = e.patternIdx % 3;
          e.patternIdx++;
          if (pat === 0) {
            // Sweeping Dual 7-Orb Radial Fan
            e.aiTimer = 1.65;
            const bSpd = 10.2 * spdScale;
            for (let k = -3; k <= 3; k++) {
              const a = toPlayerAngle + k * 0.17;
              spawnBullet({
                owner: 'enemy',
                x: e.x + Math.sin(a) * 1.6,
                z: e.z + Math.cos(a) * 1.6,
                vx: Math.sin(a) * bSpd,
                vz: Math.cos(a) * bSpd,
                big: k === 0,
              });
            }
          } else if (pat === 1) {
            // High-velocity Twin Amber Lance Volley
            e.aiTimer = 1.45;
            if (laser) laser.visible = false;
            const bSpd = 14.8 * spdScale;
            for (let k = -2; k <= 2; k++) {
              const a = e.angle + k * 0.09;
              spawnBullet({
                owner: 'enemy',
                x: e.x + Math.sin(a) * 1.6,
                z: e.z + Math.cos(a) * 1.6,
                vx: Math.sin(a) * bSpd,
                vz: Math.cos(a) * bSpd,
                amber: true,
                big: true,
              });
            }
          } else {
            // 12-Orb Penthouse Nova Ring with clear Dash-through gaps
            e.aiTimer = 1.85;
            const bSpd = 9.0 * spdScale;
            const phase = state.time * 0.8;
            spawnRingFX(e.x, e.z, '#f59e0b', 1.4, 6.2, 0.45);
            for (let k = 0; k < 12; k++) {
              const a = phase + (k / 12) * Math.PI * 2;
              spawnBullet({
                owner: 'enemy',
                x: e.x + Math.sin(a) * 1.65,
                z: e.z + Math.cos(a) * 1.65,
                vx: Math.sin(a) * bSpd,
                vz: Math.cos(a) * bSpd,
                amber: k % 2 === 0,
              });
            }
          }
        }
      }

      // Soft enemy-enemy separation
      for (let j = i - 1; j >= 0; j--) {
        const o = state.enemies[j];
        const sdx = e.x - o.x;
        const sdz = e.z - o.z;
        const sd = Math.hypot(sdx, sdz);
        const minD = e.radius + o.radius + 0.3;
        if (sd > 0.001 && sd < minD) {
          const push = (minD - sd) * 0.45;
          const nx = sdx / sd;
          const nz = sdz / sd;
          if (!e.isBoss) {
            e.x = clamp(e.x + nx * push, -PLAY_BOUND, PLAY_BOUND);
            e.z = clamp(e.z + nz * push, -PLAY_BOUND, PLAY_BOUND);
          }
          if (!o.isBoss) {
            o.x = clamp(o.x - nx * push, -PLAY_BOUND, PLAY_BOUND);
            o.z = clamp(o.z - nz * push, -PLAY_BOUND, PLAY_BOUND);
          }
        }
      }

      // Contact collision with runner
      if (dist2D(e.x, e.z, p.x, p.z) < e.radius + PLAYER_RADIUS) {
        hurtPlayer(e.x, e.z);
      }
    }
  }

  function updateBullets(dt) {
    const p = state.player;
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      if (i >= state.bullets.length) i = state.bullets.length - 1;
      if (i < 0) break;
      const b = state.bullets[i];
      if (!b) continue;
      b.life -= dt;
      b.x += b.vx * dt;
      b.z += b.vz * dt;

      let remove = b.life <= 0;

      // Tempered glass wall bounds + Ricochet Prism bounce
      if (!remove && (Math.abs(b.x) > ARENA_HALF - 0.35 || Math.abs(b.z) > ARENA_HALF - 0.35)) {
        if (b.owner === 'player' && b.bouncesLeft > 0) {
          b.bouncesLeft--;
          b.damage = Math.round(b.damage * 1.2);
          if (Math.abs(b.x) > ARENA_HALF - 0.35) {
            b.vx = -b.vx;
            b.x = clamp(b.x, -ARENA_HALF + 0.4, ARENA_HALF - 0.4);
          }
          if (Math.abs(b.z) > ARENA_HALF - 0.35) {
            b.vz = -b.vz;
            b.z = clamp(b.z, -ARENA_HALF + 0.4, ARENA_HALF - 0.4);
          }
          b.rotY = Math.atan2(b.vx, b.vz);
          spawnSparkShatter(b.x, 1.0, b.z, '#22d3ee', 3, false);
        } else {
          remove = true;
        }
      }

      if (!remove && b.owner === 'player') {
        for (let j = state.enemies.length - 1; j >= 0; j--) {
          const e = state.enemies[j];
          if (!e || e.hp <= 0 || e.spawnAnim < 0.75 || b.hitIds[e.id]) continue;
          if (dist2D(b.x, b.z, e.x, e.z) < e.radius + b.radius) {
            b.hitIds[e.id] = true;
            damageEnemy(e, b.damage, true);
            spawnSparkShatter(b.x, 1.05, b.z, '#22d3ee', 4, false);

            // Ricochet to another nearby enemy if bounces remain!
            if (b.bouncesLeft > 0) {
              b.bouncesLeft--;
              b.damage = Math.round(b.damage * 1.2);
              let nextTarget = null;
              let bestD = 12.0;
              for (let k = 0; k < state.enemies.length; k++) {
                const cand = state.enemies[k];
                if (cand.hp <= 0 || b.hitIds[cand.id]) continue;
                const d = dist2D(b.x, b.z, cand.x, cand.z);
                if (d < bestD) {
                  bestD = d;
                  nextTarget = cand;
                }
              }
              if (nextTarget) {
                const spd = Math.hypot(b.vx, b.vz);
                const na = Math.atan2(nextTarget.x - b.x, nextTarget.z - b.z);
                b.vx = Math.sin(na) * spd;
                b.vz = Math.cos(na) * spd;
                b.rotY = na;
              } else {
                remove = true;
              }
            } else {
              remove = true;
            }
            break;
          }
        }
      } else if (!remove && b.owner === 'enemy') {
        if (dist2D(b.x, b.z, p.x, p.z) < PLAYER_RADIUS + b.radius) {
          if (p.dashTimer <= 0) {
            hurtPlayer(b.x, b.z);
            remove = true;
          }
        }
      }

      if (remove) {
        const curIdx = state.bullets.indexOf(b);
        if (curIdx !== -1) state.bullets.splice(curIdx, 1);
      }
    }
  }

  function updateFX(dt) {
    // 1. Pooled 3D Spark Shards with bounce (InstancedMesh — 0 allocations!)
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const s = state.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        state.sparks.splice(i, 1);
        continue;
      }
      s.vy -= 26.0 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.y < 0.14) {
        s.y = 0.14;
        s.vy = Math.abs(s.vy) * 0.46;
        s.vx *= 0.72;
        s.vz *= 0.72;
      }
      s.rotX += s.rx * dt;
      s.rotY += s.ry * dt;
    }

    // 2. Pooled Flat XZ Shockwave Rings (spin strictly on rotation.y!)
    for (let i = state.rings.length - 1; i >= 0; i--) {
      const r = state.rings[i];
      r.age += dt;
      if (r.age >= r.duration) {
        r.slot.mesh.visible = false;
        r.slot.inUse = false;
        state.rings.splice(i, 1);
        continue;
      }
      const t = r.age / r.duration;
      const ease = 1 - Math.pow(1 - t, 3);
      const rad = lerp(r.startR, r.endR, ease);
      r.mesh.scale.set(rad, 1, rad);
      r.mesh.rotation.y += r.spinRate * dt;
      r.mat.opacity = (1 - t) * 0.88;
    }

    // 3. Pooled 3D Dash Ghost Afterimages
    for (let i = state.ghosts.length - 1; i >= 0; i--) {
      const g = state.ghosts[i];
      g.age += dt;
      if (g.age >= g.duration) {
        g.slot.group.visible = false;
        g.slot.inUse = false;
        state.ghosts.splice(i, 1);
        continue;
      }
      g.mat.opacity = (1 - g.age / g.duration) * 0.52;
    }

    // 4. Pooled Glowing 3D Coin Pickups -> Magnet -> Arc to Top-Left HUD!
    const p = state.player;
    for (let i = state.coins3d.length - 1; i >= 0; i--) {
      const c = state.coins3d[i];
      c.age += dt;
      c.vy -= 22.0 * dt;
      c.x = clamp(c.x + c.vx * dt, -PLAY_BOUND, PLAY_BOUND);
      c.z = clamp(c.z + c.vz * dt, -PLAY_BOUND, PLAY_BOUND);
      c.y += c.vy * dt;
      if (c.y < 0.42) {
        c.y = 0.42;
        c.vy = Math.abs(c.vy) * 0.32;
        c.vx *= 0.72;
        c.vz *= 0.72;
      }
      const d = dist2D(c.x, c.z, p.x, p.z);
      if (c.age > 0.22 && d < 6.4) {
        const pull = 20.0 * dt;
        c.x += ((p.x - c.x) / Math.max(0.01, d)) * pull;
        c.z += ((p.z - c.z) / Math.max(0.01, d)) * pull;
      }
      c.rotY += dt * 4.8;

      if (d < 1.25 || c.age > 4.2) {
        state.coins3d.splice(i, 1);
        launchHudCoinArc(c.x, c.y, c.z, c.value);
        SFX.coin();
        hapticLight(state.time);
      }
    }

    // 5. Arcing 2D HUD Coins landing on Top-Left $CASH with scale(1.26) pop
    for (let i = state.hudCoins.length - 1; i >= 0; i--) {
      const hc = state.hudCoins[i];
      hc.t += dt / hc.duration;
      if (hc.t >= 1) {
        awardCash(hc.amount, true);
        state.hudCoins.splice(i, 1);
      }
    }

    // 6. Lightning arcs & floating numbers
    for (let i = state.lightningArcs.length - 1; i >= 0; i--) {
      state.lightningArcs[i].age += dt;
      if (state.lightningArcs[i].age >= state.lightningArcs[i].duration) {
        state.lightningArcs.splice(i, 1);
      }
    }
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const ft = state.floatTexts[i];
      ft.age += dt;
      ft.y += dt * 1.4;
      if (ft.age >= ft.duration) state.floatTexts.splice(i, 1);
    }
  }

  function syncVisualTransforms(dt) {
    const p = state.player;
    const pm = gfx.playerMesh;
    pm.position.set(p.x, 0, p.z);
    pm.rotation.y = p.angle;

    // Blink visibility briefly while invulnerable during active combat only
    pm.visible = !(state.phase === 'PLAYING' && p.invuln > 0 && p.dashTimer <= 0 && Math.floor(state.time * 22) % 2 === 0);

    const ud = pm.userData;
    const speedMag = Math.hypot(p.vx, p.vz);
    ud.bodyPivot.rotation.x = clamp(speedMag * 0.022, 0, 0.28);
    ud.bodyPivot.position.y = 0.12 + Math.abs(Math.sin(p.runCycle)) * 0.09;
    ud.legL.rotation.x = Math.sin(p.runCycle) * 0.55;
    ud.legR.rotation.x = -Math.sin(p.runCycle) * 0.55;
    ud.bootRing.rotation.y += dt * (2.6 + speedMag * 0.35);

    if (gfx.aegisRingMesh) {
      gfx.aegisRingMesh.visible = p.aegis;
      if (p.aegis) gfx.aegisRingMesh.rotation.y += dt * 2.4;
    }

    // Sync Enemies
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      const dropEase = 1 - Math.pow(1 - e.spawnAnim, 3);
      const hover = e.type === 'drone' ? Math.sin(state.time * 4.6 + i) * 0.18 : 0;
      e.mesh.position.set(e.x, lerp(9.0, 0, dropEase) + hover, e.z);
      e.mesh.rotation.y = e.angle;

      const spinList = e.mesh.userData && e.mesh.userData.spinY;
      if (spinList) {
        for (let s = 0; s < spinList.length; s++) {
          spinList[s].rotation.y += dt * (e.type === 'drone' ? 14.0 : 2.8);
        }
      }
    }

    // Sync Instanced Bullet Pools
    if (gfx.bulletInst) {
      const bi = gfx.bulletInst;
      let pb = 0, pg = 0, eb = 0, ea = 0;
      for (let i = 0; i < state.bullets.length; i++) {
        const b = state.bullets[i];
        if (b.kind === 0 && pb < 64) {
          bi.pBolt.setMatrixAt(pb++, composeMat4(b.x, 1.05, b.z, 0, b.rotY, 0, 0.20, 0.16, 0.82));
        } else if (b.kind === 1 && pg < 64) {
          bi.pGold.setMatrixAt(pg++, composeMat4(b.x, 1.05, b.z, 0, b.rotY, 0, 0.20, 0.16, 0.82));
        } else if (b.kind === 2 && eb < 128) {
          bi.eBolt.setMatrixAt(eb++, composeMat4(b.x, 1.05, b.z, 0, 0, 0, b.scale, b.scale, b.scale));
        } else if (b.kind === 3 && ea < 128) {
          bi.eAmber.setMatrixAt(ea++, composeMat4(b.x, 1.05, b.z, 0, 0, 0, b.scale, b.scale, b.scale));
        }
      }
      bi.pBolt.count = pb; bi.pBolt.instanceMatrix.needsUpdate = true;
      bi.pGold.count = pg; bi.pGold.instanceMatrix.needsUpdate = true;
      bi.eBolt.count = eb; bi.eBolt.instanceMatrix.needsUpdate = true;
      bi.eAmber.count = ea; bi.eAmber.instanceMatrix.needsUpdate = true;
    }

    // Sync Instanced Sparks Pool
    if (gfx.sparkInst) {
      const sc = Math.min(state.sparks.length, 160);
      for (let i = 0; i < sc; i++) {
        const s = state.sparks[i];
        const sz = clamp(s.life / s.maxLife, 0.05, 1) * 0.34;
        gfx.sparkInst.setMatrixAt(i, composeMat4(s.x, s.y, s.z, s.rotX, s.rotY, 0, sz, sz, sz));
        gfx.sparkInst.setColorAt(i, gfx.tmpColor.setRGB(s.r, s.g, s.b));
      }
      gfx.sparkInst.count = sc;
      gfx.sparkInst.instanceMatrix.needsUpdate = true;
      if (gfx.sparkInst.instanceColor) gfx.sparkInst.instanceColor.needsUpdate = true;
    }

    // Sync Instanced Coins Pool
    if (gfx.coinInst) {
      const cc = Math.min(state.coins3d.length, 48);
      for (let i = 0; i < cc; i++) {
        const c = state.coins3d[i];
        gfx.coinInst.setMatrixAt(i, composeMat4(c.x, c.y + Math.sin(state.time * 6 + i) * 0.08, c.z, 0, c.rotY, 0, 0.46, 0.14, 0.46));
      }
      gfx.coinInst.count = cc;
      gfx.coinInst.instanceMatrix.needsUpdate = true;
    }
  }

  function updateCamera(dt) {
    const p = state.player;
    const aspect = viewW / Math.max(1, viewH);
    const portraitLift = aspect < 0.75 ? 3.0 : 0;

    const zoomOff = state.camZoom * 1.45;
    const ascentLift = state.ascentVisual * 1.8;
    const targetX = p.x * 0.30;
    const targetY = 14.6 + portraitLift - zoomOff + ascentLift;
    const targetZ = 21.2 + portraitLift * 0.95 + p.z * 0.32 - zoomOff * 0.7;

    const sx = state.shake > 0.01 ? rand(-state.shake, state.shake) : 0;
    const sy = state.shake > 0.01 ? rand(-state.shake, state.shake) * 0.6 : 0;

    const k = clamp(dt * 7.5, 0, 1);
    gfx.camera.position.x = lerp(gfx.camera.position.x, targetX, k) + sx;
    gfx.camera.position.y = lerp(gfx.camera.position.y, targetY, k) + sy;
    gfx.camera.position.z = lerp(gfx.camera.position.z, targetZ, k);
    gfx.camera.lookAt(p.x * 0.18, 1.35 + state.ascentVisual * 1.9, p.z * 0.14 - 4.2);
  }

  // ===== 2D OVERLAY CANVAS (LIGHTNING ARCS, HUD COIN ARCS, FLOATING NUMBERS, MINIMAL JOYSTICK) =====
  const _projV = new THREE.Vector3();
  function projectWorldToScreen(x, y, z) {
    if (!gfx.camera) return null;
    _projV.set(x, y, z).project(gfx.camera);
    if (_projV.z > 1) return null;
    return {
      x: (_projV.x * 0.5 + 0.5) * viewW,
      y: (-_projV.y * 0.5 + 0.5) * viewH,
    };
  }

  function render2DOverlay() {
    if (!fxCtx) return;
    fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
    fxCtx.clearRect(0, 0, viewW, viewH);

    // 1. Chain Lightning Electric-Cyan Jagged Arcs
    for (let i = 0; i < state.lightningArcs.length; i++) {
      const a = state.lightningArcs[i];
      const p1 = projectWorldToScreen(a.x1, a.y1, a.z1);
      const p2 = projectWorldToScreen(a.x2, a.y2, a.z2);
      if (!p1 || !p2) continue;
      const alpha = 1 - a.age / a.duration;
      fxCtx.save();
      fxCtx.strokeStyle = `rgba(34, 211, 238, ${alpha.toFixed(2)})`;
      fxCtx.lineWidth = 4.5;
      fxCtx.lineCap = 'round';
      fxCtx.beginPath();
      fxCtx.moveTo(p1.x, p1.y);
      const segs = 5;
      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        const jx = Math.sin(a.seed + s * 7.3) * 16;
        const jy = Math.cos(a.seed + s * 5.1) * 16;
        fxCtx.lineTo(lerp(p1.x, p2.x, t) + jx, lerp(p1.y, p2.y, t) + jy);
      }
      fxCtx.lineTo(p2.x, p2.y);
      fxCtx.stroke();

      fxCtx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
      fxCtx.lineWidth = 1.8;
      fxCtx.stroke();
      fxCtx.restore();
    }

    // 2. Glowing Coins Arcing to Top-Left $CASH
    for (let i = 0; i < state.hudCoins.length; i++) {
      const hc = state.hudCoins[i];
      const u = 1 - hc.t;
      const x = u * u * hc.sx + 2 * u * hc.t * hc.cx + hc.t * hc.t * hc.tx;
      const y = u * u * hc.sy + 2 * u * hc.t * hc.cy + hc.t * hc.t * hc.ty;
      fxCtx.save();
      fxCtx.beginPath();
      fxCtx.arc(x, y, 7, 0, Math.PI * 2);
      fxCtx.fillStyle = '#fbbf24';
      fxCtx.fill();
      fxCtx.strokeStyle = '#0f172a';
      fxCtx.lineWidth = 2;
      fxCtx.stroke();
      fxCtx.beginPath();
      fxCtx.arc(x - 1.5, y - 1.5, 2.5, 0, Math.PI * 2);
      fxCtx.fillStyle = '#fef9c3';
      fxCtx.fill();
      fxCtx.restore();
    }

    // 3. Crisp Floating Combat Numbers
    for (let i = 0; i < state.floatTexts.length; i++) {
      const ft = state.floatTexts[i];
      const pt = projectWorldToScreen(ft.x, ft.y, ft.z);
      if (!pt) continue;
      const alpha = 1 - Math.pow(ft.age / ft.duration, 2);
      fxCtx.save();
      fxCtx.globalAlpha = clamp(alpha, 0, 1);
      fxCtx.font = `900 ${Math.round(14 * ft.scale)}px "Inter", "Helvetica Neue", sans-serif`;
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.lineWidth = 3.5;
      fxCtx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
      fxCtx.strokeText(ft.text, pt.x, pt.y);
      fxCtx.fillStyle = ft.color;
      fxCtx.fillText(ft.text, pt.x, pt.y);
      fxCtx.restore();
    }

    // 4. Minimalist Tokyo Platinum-Cyan Drag Joystick (visible only during active touch drag)
    if (state.pointerActive && state.joyMoved && (state.phase === 'PLAYING' || state.phase === 'ASCENDING')) {
      const ox = state.joyOriginX;
      const oy = state.joyOriginY;
      const kx = ox + state.joyDx * 48;
      const ky = oy + state.joyDy * 48;
      fxCtx.save();
      fxCtx.beginPath();
      fxCtx.arc(ox, oy, 48, 0, Math.PI * 2);
      fxCtx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
      fxCtx.lineWidth = 2;
      fxCtx.stroke();

      fxCtx.beginPath();
      fxCtx.moveTo(ox, oy);
      fxCtx.lineTo(kx, ky);
      fxCtx.strokeStyle = 'rgba(6, 182, 212, 0.78)';
      fxCtx.lineWidth = 2.5;
      fxCtx.stroke();

      fxCtx.beginPath();
      fxCtx.arc(kx, ky, 14, 0, Math.PI * 2);
      fxCtx.fillStyle = 'rgba(248, 250, 252, 0.94)';
      fxCtx.fill();
      fxCtx.strokeStyle = '#06b6d4';
      fxCtx.lineWidth = 2.6;
      fxCtx.stroke();
      fxCtx.restore();
    }
  }

  // ===== RENDER FRAME (2-PASS HDR POST-PROCESSING WITH GRACEFUL DIRECT FALLBACK) =====
  function renderFrame() {
    if (!gfx.renderer || !gfx.scene || !gfx.camera) return;

    if (gfx.post && gfx.post.enabled) {
      const post = gfx.post;
      post.compositeMat.uniforms.uAscent.value = state.ascentVisual;
      post.compositeMat.uniforms.uDamageFlash.value = state.damageFlash;

      gfx.renderer.setRenderTarget(post.sceneRT);
      gfx.renderer.render(gfx.scene, gfx.camera);

      gfx.renderer.setRenderTarget(post.bloomA);
      gfx.renderer.render(post.sceneBright, post.postCam);

      gfx.renderer.setRenderTarget(post.bloomB);
      gfx.renderer.render(post.sceneBlurV, post.postCam);

      gfx.renderer.setRenderTarget(null);
      gfx.renderer.render(post.sceneComp, post.postCam);
    } else {
      gfx.renderer.render(gfx.scene, gfx.camera);
    }

    render2DOverlay();
  }

  let lastTs = 0;
  let perfAvgMs = 16.7;
  let perfSlowFrames = 0;
  let perfWarmupFrames = 0;
  function frame(ts) {
    const dtMs = lastTs ? (ts - lastTs) : 16.67;
    const rawDt = dtMs / 1000;
    lastTs = ts;
    if (gfx.post && gfx.post.enabled && dtMs > 4 && dtMs < 200) {
      perfWarmupFrames++;
      if (perfWarmupFrames > 45) {
        perfAvgMs = perfAvgMs * 0.9 + dtMs * 0.1;
        if (perfAvgMs > 24) {
          perfSlowFrames++;
          if (perfSlowFrames >= 25) gfx.post.enabled = false;
        } else {
          perfSlowFrames = 0;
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
      floorBadge: document.getElementById('floorBadge'),
      floorVal: document.getElementById('floorVal'),
      floorStatus: document.getElementById('floorStatus'),
      hpRow: document.getElementById('hpRow'),
      cashRow: document.getElementById('cashRow'),
      cashVal: document.getElementById('cashVal'),
      comboPill: document.getElementById('comboPill'),
      relicStrip: document.getElementById('relicStrip'),
      goalText: document.getElementById('goalText'),
      goalTimer: document.getElementById('goalTimer'),
      goalFill: document.getElementById('goalFill'),
      bossStrip: document.getElementById('bossStrip'),
      bossName: document.getElementById('bossName'),
      bossHpPct: document.getElementById('bossHpPct'),
      bossFill: document.getElementById('bossFill'),
      trophyBtn: document.getElementById('trophyBtn'),
      soundBtn: document.getElementById('soundBtn'),
      soundOnSvg: document.getElementById('soundOnSvg'),
      soundOffSvg: document.getElementById('soundOffSvg'),
      toastSlot: document.getElementById('toastSlot'),
      dashBtn: document.getElementById('dashBtn'),
      dashRingArc: document.getElementById('dashRingArc'),
      dashSub: document.getElementById('dashSub'),
      startOverlay: document.getElementById('startOverlay'),
      startCtaBtn: document.getElementById('startCtaBtn'),
      perkOverlay: document.getElementById('perkOverlay'),
      perkEyebrow: document.getElementById('perkEyebrow'),
      perkBonusBadge: document.getElementById('perkBonusBadge'),
      perkGrid: document.getElementById('perkGrid'),
      lbModal: document.getElementById('lbModal'),
      modalLbList: document.getElementById('modalLbList'),
      closeLbBtn: document.getElementById('closeLbBtn'),
      resultOverlay: document.getElementById('resultOverlay'),
      resRankTag: document.getElementById('resRankTag'),
      resBankVal: document.getElementById('resBankVal'),
      resTitle: document.getElementById('resTitle'),
      resNearMiss: document.getElementById('resNearMiss'),
      resFloor: document.getElementById('resFloor'),
      resScore: document.getElementById('resScore'),
      resFlow: document.getElementById('resFlow'),
      resKills: document.getElementById('resKills'),
      resBestVal: document.getElementById('resBestVal'),
      resEarnedVal: document.getElementById('resEarnedVal'),
      upgradeGrid: document.getElementById('upgradeGrid'),
      playAgainBtn: document.getElementById('playAgainBtn'),
      shareBtn: document.getElementById('shareBtn'),
      shareBtnLbl: document.getElementById('shareBtnLbl'),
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
        name: 'FLOOR FLOW',
        params: {
          'Enemy Speed': {
            key: 'enemySpeed',
            type: 'slider',
            min: 0.6,
            max: 1.6,
            step: 0.1,
            onChange: val => {
              cfg.enemySpeed = clamp(Number(val) || 1.0, 0.6, 1.6);
            },
          },
          'Fire Rate Mult': {
            key: 'fireRateMult',
            type: 'slider',
            min: 0.7,
            max: 1.8,
            step: 0.1,
            onChange: val => {
              cfg.fireRateMult = clamp(Number(val) || 1.0, 0.7, 1.8);
            },
          },
          'Ascent Velocity': {
            key: 'ascentSpeedMult',
            type: 'slider',
            min: 0.5,
            max: 2.0,
            step: 0.1,
            onChange: val => {
              cfg.ascentSpeedMult = clamp(Number(val) || 1.0, 0.5, 2.0);
            },
          },
          'Starting Cash ($)': {
            key: 'startingCash',
            type: 'slider',
            min: 0,
            max: 1000,
            step: 50,
            onChange: val => {
              cfg.startingCash = Math.max(0, Number(val) || 0);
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
        editBanner.textContent = 'EDIT MODE · TUNE ENEMY SPEED, FIRE RATE, ASCENT & STARTING CASH';
        document.body.appendChild(editBanner);
      }
    } else if (editBanner) {
      editBanner.remove();
    }

    if (!booted) {
      booted = true;
      bindDOM();
      initThreeScene();
      bindInputEvents();
      preloadAstrocadeBgm();
      startNewRun(false);
      requestAnimationFrame(frame);
      await loadCloudAndLeaderboard();
      state.player.maxHp = getMaxHp();
      state.player.hp = state.player.maxHp;
      syncSoundIcon();
      updateHudUI();
      updateDashButtonUI();
    } else {
      updateHudUI();
      updateDashButtonUI();
    }
  }

  window.run = run;

  // ===== CHROME WEBGL VERIFICATION HOOKS =====
  window.__ff3d = {
    getState() {
      const p = state.player;
      return {
        phase: state.phase,
        started: state.started,
        floor: state.floor,
        hp: p.hp,
        maxHp: p.maxHp,
        aegis: p.aegis,
        cash: state.cash,
        score: state.score,
        kills: state.kills,
        combo: state.combo,
        enemyCount: state.enemies.length,
        bulletCount: state.bullets.length,
        sparkCount: state.sparks.length,
        coinCount: state.coins3d.length,
        relics: Object.assign({}, state.relics),
        postEnabled: !!(gfx.post && gfx.post.enabled),
        hasEnvMap: !!(gfx.scene && gfx.scene.environment),
        viewW,
        viewH,
      };
    },
    startPlay() {
      if (state.phase !== 'PLAYING') startNewRun(true);
      else dismissStartOverlay();
      updateHudUI();
      updateDashButtonUI();
    },
    demoCombat() {
      if (state.phase !== 'PLAYING') startNewRun(true);
      dismissStartOverlay();
      ui.perkOverlay.classList.add('hidden');
      ui.resultOverlay.classList.add('hidden');
      ui.lbModal.classList.add('hidden');

      state.floor = 5;
      state.combo = 5;
      state.maxCombo = 5;
      state.comboTimer = 4.2;
      state.cash = 640;
      state.score = 3850;
      state.relics = { chain: 1, blades: 2, turret: 1, vamp: 1 };
      rebuildOrbitBlades();
      gfx.turretCompanion.visible = true;
      state.player.aegis = true;

      const p = state.player;
      p.x = 0.2;
      p.z = 5.4;
      p.angle = Math.PI;
      p.invuln = 0;
      p.fireCd = 0.8;
      p.turretFireCd = 0.8;

      clearDynamicCombatEntities(true);
      const boss = spawnEnemy('boss', 0, -4.8);
      boss.spawnAnim = 1;
      boss.hp = Math.round(boss.maxHp * 0.42);
      boss.aiTimer = 1.4;

      const d1 = spawnEnemy('drone', -5.4, -1.2);
      d1.spawnAnim = 1;
      d1.aiTimer = 1.4;
      const enf = spawnEnemy('enforcer', 5.2, -0.4);
      enf.spawnAnim = 1;
      enf.aiState = 'telegraph';
      enf.aiTimer = 0.9;
      enf.angle = Math.atan2(p.x - enf.x, p.z - enf.z);
      if (enf.mesh.userData.laser) enf.mesh.userData.laser.visible = true;

      // Stage dramatic mid-flight bolts, chain lightning arc, crisp rings & gold coins
      spawnBullet({ owner: 'player', x: -0.5, z: 3.4, vx: -2.0, vz: -12, gold: true });
      spawnBullet({ owner: 'player', x: 0.6, z: 3.6, vx: 1.8, vz: -12, gold: true });
      for (let k = -2; k <= 2; k++) {
        const a = Math.PI * 0.0 + k * 0.24;
        spawnBullet({
          owner: 'enemy',
          x: Math.sin(a) * 3.8,
          z: -4.8 + Math.cos(a) * 3.8,
          vx: Math.sin(a) * 9.5,
          vz: Math.cos(a) * 9.5,
          amber: k % 2 === 0,
          big: k === 0,
        });
      }
      spawnRingFX(p.x, p.z, '#22d3ee', 1.2, 4.4, 0.9);
      spawnRingFX(0, -4.8, '#f59e0b', 1.8, 5.2, 0.9);
      spawnLightningArc(p.x, 1.3, p.z, d1.x, 1.3, d1.z);
      spawnLightningArc(d1.x, 1.3, d1.z, boss.x, 1.8, boss.z);
      spawnSparkShatter(-2.8, 1.1, 0.8, '#fbbf24', 18, false);
      spawnCoin3D(-2.6, 2.2, 40);
      spawnCoin3D(2.8, 2.6, 40);
      pushFloatText(0, 3.2, -3.5, '×5 FLOW STATE!', '#f59e0b', 1.2);

      syncVisualTransforms(0.016);
      updateCamera(0.5);
      updateHudUI();
      updateDashButtonUI();
    },
    openPerkDraft() {
      if (!booted) return;
      dismissStartOverlay();
      ui.resultOverlay.classList.add('hidden');
      ui.lbModal.classList.add('hidden');
      openPerkDraftModal();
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
