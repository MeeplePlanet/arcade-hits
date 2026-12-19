(() => {
  'use strict';

  const THREE = window.THREE;

  // ===== WORLD & GAMEPLAY CONSTANTS =====
  const ARENA_SIZE = 34;
  const ARENA_HALF = ARENA_SIZE * 0.5; // 17
  const PLAY_BOUND = ARENA_HALF - 1.35; // 15.65
  const PORTAL_X = 0;
  const PORTAL_Z = -13.2;
  const PORTAL_RADIUS = 2.45;
  const BLINK_RING_CIRC = 2 * Math.PI * 44; // 276.46

  const PLAYER_RADIUS = 0.56;
  const PLAYER_SPEED = 11.4;
  const GRAZE_RADIUS = 1.62;
  const BULLET_HIT_RADIUS = 0.52;
  const GRAZE_COMBO_DECAY = 4.2;

  const DEFAULT_CONFIG = {
    slowMoScale: 0.04,
    enemySpeed: 1.0,
    bulletSpeed: 1.0,
    startingCash: 0,
  };

  const RANKS = [
    { minScore: 0,     name: 'INITIATE' },
    { minScore: 800,   name: 'RUNNER' },
    { minScore: 2200,  name: 'PHANTOM' },
    { minScore: 4500,  name: 'ARCHITECT' },
    { minScore: 8000,  name: 'CHRONO LORD' },
    { minScore: 14000, name: 'SUPERHOT' },
  ];

  // 6 Tactical Relics for Between-Room 3-Card Draft
  const RELIC_DEFS = [
    {
      id: 'ricochet',
      name: 'RICOCHET',
      short: 'RICO',
      desc: 'Bolts bounce +2× off white walls with +25% damage per bounce.',
      svg: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 18l7-11 4 7 5-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="miter"/><path d="M16 6h4v4" fill="none" stroke="#ef233c" stroke-width="2.2" stroke-linecap="square"/></svg>',
    },
    {
      id: 'triple',
      name: 'TRIPLE SHOT',
      short: '3×SHOT',
      desc: 'Fire a razor-sharp multi-bolt obsidian-gold spread fan.',
      svg: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 19V5M12 19L5 7M12 19l7-12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/><circle cx="12" cy="5" r="2" fill="#ef233c"/><circle cx="5" cy="7" r="2" fill="#ef233c"/><circle cx="19" cy="7" r="2" fill="#ef233c"/></svg>',
    },
    {
      id: 'timebomb',
      name: 'TIME BOMB',
      short: 'TBOMB',
      desc: 'Enemy shatters emit a golden pulse converting nearby shots into $CASH.',
      svg: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="#ef233c"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg>',
    },
    {
      id: 'blink',
      name: 'BLINK DASH',
      short: 'BLINK+',
      desc: '-32% Blink cooldown + Blink shockwave shatters nearby bullets to gold.',
      svg: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M3 12h12M10 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/><path d="M19 5v14" stroke="#ef233c" stroke-width="2.4" stroke-linecap="square"/></svg>',
    },
    {
      id: 'vamp',
      name: 'VAMP SHIELD',
      short: 'AEGIS',
      desc: 'Restore +1 Ruby HP & gain a rechargeable golden Aegis every room.',
      svg: '<svg viewBox="0 0 24 24" width="22" height="22"><polygon points="12,3 20,7 18,16 12,21 6,16 4,7" fill="none" stroke="currentColor" stroke-width="2"/><polygon points="12,7 16,12 12,17 8,12" fill="#ef233c"/></svg>',
    },
    {
      id: 'overclock',
      name: 'OVERCLOCK',
      short: 'CLOCK',
      desc: '+30% fire rate & high-velocity bolts that pierce through crystal enemies.',
      svg: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M13 2L5 13h6l-1 9 9-11h-6l0-9z" fill="#ef233c" stroke="#0f172a" stroke-width="1.4" stroke-linejoin="miter"/></svg>',
    },
  ];

  // Permanent Cloud Upgrades
  const UPGRADE_DEFS = [
    {
      key: 'armorLv',
      name: 'CHASSIS HP',
      maxLv: 5,
      costs: [350, 800, 1500, 2600],
      desc: lv => `${Math.min(5, 3 + Math.floor((lv - 1) / 2))} Max HP${lv >= 2 ? ' + Aegis' : ''}`,
    },
    {
      key: 'blinkLv',
      name: 'BLINK CAP',
      maxLv: 5,
      costs: [300, 700, 1400, 2400],
      desc: lv => `${getBlinkCdForLevel(lv).toFixed(1)}s Recharge`,
    },
    {
      key: 'magnetLv',
      name: 'LOOT MAGNET',
      maxLv: 5,
      costs: [300, 700, 1400, 2400],
      desc: lv => `${(5.2 + (lv - 1) * 1.4).toFixed(1)}m Pull · +${(lv - 1) * 15}%$`,
    },
    {
      key: 'chronoLv',
      name: 'CHRONO EDGE',
      maxLv: 5,
      costs: [350, 800, 1600, 2800],
      desc: lv => `+${(lv - 1) * 12}% Fire · +${(lv - 1) * 20}% Graze`,
    },
  ];

  // Cycling Micro-Goals
  const MICRO_GOAL_BUILDERS = [
    loop => {
      const target = 3 + loop * 2;
      const reward = 150 + loop * 80;
      return { type: 'graze', target, reward, progress: 0, label: `GRAZE ${target} SHOTS → +$${reward}` };
    },
    loop => {
      const target = 4 + loop * 2;
      const reward = 200 + loop * 100;
      return { type: 'kill', target, reward, progress: 0, label: `SHATTER ${target} HOSTILES → +$${reward}` };
    },
    loop => {
      const target = 1;
      const reward = 250 + loop * 120;
      return { type: 'clean_room', target, reward, progress: 0, label: `CLEAR ROOM UNSCATHED → +$${reward}` };
    },
    loop => {
      const target = 2 + loop;
      const reward = 200 + loop * 90;
      return { type: 'blink_graze', target, reward, progress: 0, label: `BLINK NEAR ${target} SHOTS → +$${reward}` };
    },
    loop => {
      const target = 350 + loop * 250;
      const reward = 250 + loop * 120;
      return { type: 'loot', target, reward, progress: 0, label: `LOOT $${target} CRYSTALS → +$${reward}` };
    },
  ];

  // Curated 6 Architectural Gallery Floorplans (x, z, w, h, d)
  const ROOM_LAYOUTS = [
    // 0: Atrium Pillars
    [
      { x: -6.5, z: -2.0, w: 3.4, h: 2.3, d: 1.5 },
      { x: 6.5,  z: -2.0, w: 3.4, h: 2.3, d: 1.5 },
      { x: -6.2, z: 5.5,  w: 2.2, h: 1.9, d: 2.2 },
      { x: 6.2,  z: 5.5,  w: 2.2, h: 1.9, d: 2.2 },
      { x: 0.0,  z: -6.5, w: 4.2, h: 1.6, d: 1.3 },
    ],
    // 1: Mirror Corridors
    [
      { x: -7.5, z: 1.5,  w: 1.6, h: 2.4, d: 7.0 },
      { x: 7.5,  z: 1.5,  w: 1.6, h: 2.4, d: 7.0 },
      { x: 0.0,  z: -1.5, w: 5.2, h: 1.8, d: 1.5 },
      { x: 0.0,  z: 6.2,  w: 4.0, h: 1.5, d: 1.3 },
    ],
    // 2: Crosshair Sanctuary (Boss Ready)
    [
      { x: -8.0, z: -6.0, w: 2.4, h: 2.6, d: 2.4 },
      { x: 8.0,  z: -6.0, w: 2.4, h: 2.6, d: 2.4 },
      { x: -8.0, z: 6.0,  w: 2.4, h: 2.2, d: 2.4 },
      { x: 8.0,  z: 6.0,  w: 2.4, h: 2.2, d: 2.4 },
      { x: -3.8, z: 0.2,  w: 1.4, h: 1.7, d: 3.8 },
      { x: 3.8,  z: 0.2,  w: 1.4, h: 1.7, d: 3.8 },
    ],
    // 3: Twin Monoliths
    [
      { x: -5.2, z: -3.5, w: 4.4, h: 2.4, d: 1.6 },
      { x: 5.2,  z: 3.5,  w: 4.4, h: 2.4, d: 1.6 },
      { x: 5.8,  z: -5.8, w: 2.2, h: 2.0, d: 2.2 },
      { x: -5.8, z: 5.8,  w: 2.2, h: 2.0, d: 2.2 },
    ],
    // 4: Vault Cloister
    [
      { x: 0.0,  z: 0.0,  w: 3.0, h: 2.5, d: 3.0 },
      { x: -9.0, z: 0.0,  w: 2.0, h: 2.0, d: 4.6 },
      { x: 9.0,  z: 0.0,  w: 2.0, h: 2.0, d: 4.6 },
      { x: -4.5, z: -7.5, w: 3.6, h: 1.7, d: 1.3 },
      { x: 4.5,  z: -7.5, w: 3.6, h: 1.7, d: 1.3 },
    ],
    // 5: Sovereign Citadel (Boss Room)
    [
      { x: -7.2, z: -4.5, w: 2.2, h: 2.6, d: 2.2 },
      { x: 7.2,  z: -4.5, w: 2.2, h: 2.6, d: 2.2 },
      { x: -5.8, z: 5.8,  w: 3.6, h: 1.7, d: 1.5 },
      { x: 5.8,  z: 5.8,  w: 3.6, h: 1.7, d: 1.5 },
    ],
  ];

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

  // Fallback Leaderboard Entries
  const FALLBACK_LB = [
    { name: 'KAIROS // 01', score: 11450 },
    { name: 'VALKYRIE-9',   score: 8620 },
    { name: 'PRISM.EXE',    score: 6180 },
    { name: 'GLASSRUNNER',  score: 3940 },
    { name: 'ECHO-04',      score: 1850 },
  ];

  // ===== PERSISTENT CLOUD STATE =====
  const cloudState = {
    bankCash: 0,
    bestScore: 0,
    bestRoom: 1,
    totalKills: 0,
    armorLv: 1,
    blinkLv: 1,
    magnetLv: 1,
    chronoLv: 1,
    soundOn: true,
  };

  let booted = false;
  let currentMode = 'play';
  let ui = null;
  let fxCtx = null;
  let viewW = 720;
  let viewH = 1280;
  let fxDpr = 1;

  // ===== MATH HELPERS =====
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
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
    return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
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
    if (typeof cfg.slowMoScale !== 'number') cfg.slowMoScale = DEFAULT_CONFIG.slowMoScale;
    if (typeof cfg.enemySpeed !== 'number') cfg.enemySpeed = DEFAULT_CONFIG.enemySpeed;
    if (typeof cfg.bulletSpeed !== 'number') cfg.bulletSpeed = DEFAULT_CONFIG.bulletSpeed;
    if (typeof cfg.startingCash !== 'number') cfg.startingCash = DEFAULT_CONFIG.startingCash;
    return cfg;
  }

  function getBlinkCdForLevel(lv) {
    return Math.max(2.2, 4.4 - (lv - 1) * 0.48);
  }
  function getEffectiveBlinkCd() {
    const base = getBlinkCdForLevel(cloudState.blinkLv);
    const stacks = state.relics.blink || 0;
    return Math.max(1.3, base * Math.pow(0.68, stacks));
  }
  function getMaxHp() {
    return Math.min(5, 3 + Math.floor((cloudState.armorLv - 1) / 2));
  }
  function getMagnetRadius() {
    return 5.2 + (cloudState.magnetLv - 1) * 1.4;
  }
  function getCashMultiplier() {
    return 1 + (cloudState.magnetLv - 1) * 0.15;
  }
  function getFireInterval() {
    const chronoBoost = 1 + (cloudState.chronoLv - 1) * 0.12;
    const overclockBoost = 1 + (state.relics.overclock || 0) * 0.30;
    return clamp(0.36 / (chronoBoost * overclockBoost), 0.13, 0.40);
  }

  // ===== BARE HAPTICS =====
  let lastLootHaptic = 0;
  function hapticLight() {
    try { lib.haptics.play('light'); } catch (_) {}
  }
  function hapticMedium() {
    try { lib.haptics.play('medium'); } catch (_) {}
  }
  function hapticHeavy() {
    try { lib.haptics.play('heavy'); } catch (_) {}
  }
  function hapticLootTick(now) {
    if (now - lastLootHaptic < 0.085) return;
    lastLootHaptic = now;
    try { lib.haptics.play('light'); } catch (_) {}
  }

  // ===== PROCEDURAL WEB AUDIO SYNTH (BULLET-TIME SWOOSH, GLASS SHATTER, PENTATONIC CHIMES, PULSE) =====
  const SFX = {
    ctx: null,
    master: null,
    pulseTimer: 0,
    pulseStep: 0,
    chimeIdx: 0,
    lastChimeTime: 0,
    lastFrozenState: true,
    unlocked: false,

    ensure() {
      if (!cloudState.soundOn) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = 0.42;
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
      this.unlocked = true;
      this.ensure();
    },

    setMuted(muted) {
      cloudState.soundOn = !muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(muted ? 0.0001 : 0.42, this.ctx.currentTime, 0.03);
      }
    },

    // Bullet-time bass slow-down swoosh / kinetic snap-back
    timeShift(enteringSlowMo) {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      filt.type = 'lowpass';
      filt.Q.value = 3.2;

      if (enteringSlowMo) {
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(38, now + 0.24);
        filt.frequency.setValueAtTime(860, now);
        filt.frequency.exponentialRampToValueAtTime(110, now + 0.24);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.24, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
      } else {
        osc.frequency.setValueAtTime(52, now);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.14);
        filt.frequency.setValueAtTime(160, now);
        filt.frequency.exponentialRampToValueAtTime(1250, now + 0.14);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.16, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
      }

      osc.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.30);
    },

    // Crisp mechanical player gold-bolt shot
    playerShot() {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(185, now + 0.075);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.09);

      // Metallic crisp click overtone
      const hi = ctx.createOscillator();
      const hg = ctx.createGain();
      hi.type = 'sine';
      hi.frequency.setValueAtTime(2400, now);
      hi.frequency.exponentialRampToValueAtTime(980, now + 0.035);
      hg.gain.setValueAtTime(0.11, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      hi.connect(hg);
      hg.connect(this.master);
      hi.start(now);
      hi.stop(now + 0.045);
    },

    // Enemy shot (pitch-warped by live bullet-time scale!)
    enemyShot(timeScale, isHeavy) {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const now = ctx.currentTime;
      const warp = clamp(0.42 + timeScale * 0.62, 0.38, 1.08);
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      filt.type = 'bandpass';
      filt.frequency.value = (isHeavy ? 420 : 680) * warp;
      filt.Q.value = 2.4;
      osc.frequency.setValueAtTime((isHeavy ? 260 : 410) * warp, now);
      osc.frequency.exponentialRampToValueAtTime((isHeavy ? 68 : 115) * warp, now + 0.12);
      g.gain.setValueAtTime(isHeavy ? 0.22 : 0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.15);
    },

    // Iconic crystalline ruby-glass shatter!
    glassShatter(isBoss) {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const now = ctx.currentTime;

      // Sub punch
      const sub = ctx.createOscillator();
      const subG = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(isBoss ? 140 : 190, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + (isBoss ? 0.34 : 0.18));
      subG.gain.setValueAtTime(isBoss ? 0.38 : 0.26, now);
      subG.gain.exponentialRampToValueAtTime(0.001, now + (isBoss ? 0.38 : 0.2));
      sub.connect(subG);
      subG.connect(this.master);
      sub.start(now);
      sub.stop(now + 0.4);

      // High-Q noise glass crackle burst
      const dur = isBoss ? 0.38 : 0.22;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.28));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2400;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(isBoss ? 0.32 : 0.24, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(hp);
      hp.connect(ng);
      ng.connect(this.master);
      noise.start(now);

      // 6 sparkling crystalline glass shard partials
      const count = isBoss ? 9 : 6;
      for (let i = 0; i < count; i++) {
        const delay = i * 0.018 + Math.random() * 0.014;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        const baseF = 1850 + Math.random() * 3400;
        osc.frequency.setValueAtTime(baseF, now + delay);
        osc.frequency.exponentialRampToValueAtTime(baseF * 0.86, now + delay + 0.16);
        g.gain.setValueAtTime(0.0001, now + delay);
        g.gain.linearRampToValueAtTime(0.09, now + delay + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0008, now + delay + 0.19);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + delay);
        osc.stop(now + delay + 0.21);
      }
    },

    // Rising pentatonic gold loot chime
    lootChime() {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const now = ctx.currentTime;
      if (now - this.lastChimeTime > 1.0) this.chimeIdx = 0;
      else this.chimeIdx = (this.chimeIdx + 1) % PENTATONIC.length;
      this.lastChimeTime = now;

      const freq = PENTATONIC[this.chimeIdx];
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc2.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 2, now);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
      osc.connect(g);
      osc2.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.26);
      osc2.stop(now + 0.26);
    },

    // Bullet Graze crisp glass-silver ping
    grazePing(combo) {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const now = ctx.currentTime;
      const idx = clamp((combo - 1) % PENTATONIC.length, 0, PENTATONIC.length - 1);
      const freq = PENTATONIC[idx] * 1.5;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.08);
      g.gain.setValueAtTime(0.17, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.16);
    },

    // Blink Dash phase whoosh
    blink() {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.14);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.18);
    },

    // Ricochet wall ping
    ricochet() {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1320, now);
      osc.frequency.exponentialRampToValueAtTime(2100, now + 0.06);
      g.gain.setValueAtTime(0.13, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.08);
    },

    // Player damaged thud
    hitPlayer() {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.25);
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.30);
    },

    // Portal Ignite radiant chord
    portalIgnite() {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      for (let i = 0; i < notes.length; i++) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[i], now + i * 0.055);
        g.gain.setValueAtTime(0.001, now + i * 0.055);
        g.gain.linearRampToValueAtTime(0.14, now + i * 0.055 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.055 + 0.45);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.48);
      }
    },

    // Crisp Swiss UI click
    click() {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.032);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.045);
    },

    // Rhythmic tactical ambient pulse modulated by live timeScale
    updatePulse(rawDt, timeScale, active) {
      if (!active || !this.unlocked || !cloudState.soundOn || !this.ctx || !this.master) return;
      if (this.ctx.state !== 'running') return;
      const rate = lerp(0.55, 2.35, clamp(timeScale, 0, 1));
      this.pulseTimer += rawDt * rate;
      if (this.pulseTimer >= 0.5) {
        this.pulseTimer -= 0.5;
        this.pulseStep = (this.pulseStep + 1) % 8;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const filt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        const accent = this.pulseStep % 4 === 0;
        osc.type = accent ? 'triangle' : 'sine';
        const bassFreq = accent ? 65.41 : (this.pulseStep % 2 === 0 ? 82.41 : 98.0);
        osc.frequency.setValueAtTime(bassFreq * lerp(0.85, 1.0, timeScale), now);
        filt.type = 'lowpass';
        filt.frequency.value = lerp(150, 520, timeScale);
        g.gain.setValueAtTime(accent ? 0.07 : 0.04, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
        osc.connect(filt);
        filt.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.16);
      }
    },
  };

  // ===== PROCEDURAL PBR TEXTURES (PORCELAIN TILES, CONCRETE MONOLITHS, CONTACT AO) =====
  function createPorcelainFloorTextures() {
    const size = 1024;
    const tiles = 4;
    const step = size / tiles;

    const cAlb = document.createElement('canvas');
    cAlb.width = size; cAlb.height = size;
    const gA = cAlb.getContext('2d');

    const cRgh = document.createElement('canvas');
    cRgh.width = size; cRgh.height = size;
    const gR = cRgh.getContext('2d');

    const cBmp = document.createElement('canvas');
    cBmp.width = size; cBmp.height = size;
    const gB = cBmp.getContext('2d');

    // Base alabaster porcelain
    gA.fillStyle = '#e3eaf3';
    gA.fillRect(0, 0, size, size);
    gR.fillStyle = '#585858';
    gR.fillRect(0, 0, size, size);
    gB.fillStyle = '#d8d8d8';
    gB.fillRect(0, 0, size, size);

    // Subtle tile-to-tile tonal modulation & brushed micro-grain
    for (let ty = 0; ty < tiles; ty++) {
      for (let tx = 0; tx < tiles; tx++) {
        const x0 = tx * step;
        const y0 = ty * step;
        const shade = ((tx * 7 + ty * 13) % 5) - 2;
        const r = 228 + shade * 2;
        const g = 235 + shade * 2;
        const b = 244 + shade * 2;
        gA.fillStyle = `rgb(${r},${g},${b})`;
        gA.fillRect(x0 + 3, y0 + 3, step - 6, step - 6);

        // Subtle brushed sheen gradient per tile
        const grad = gA.createLinearGradient(x0, y0, x0 + step, y0 + step);
        grad.addColorStop(0, 'rgba(255,255,255,0.22)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
        grad.addColorStop(1, 'rgba(155,175,200,0.14)');
        gA.fillStyle = grad;
        gA.fillRect(x0 + 3, y0 + 3, step - 6, step - 6);

        // Roughness subtle variation
        const rv = 74 + ((tx * 11 + ty * 5) % 4) * 8;
        gR.fillStyle = `rgb(${rv},${rv},${rv})`;
        gR.fillRect(x0 + 4, y0 + 4, step - 8, step - 8);
      }
    }

    // Fine brushed porcelain streaks
    gA.fillStyle = 'rgba(255,255,255,0.08)';
    gR.fillStyle = 'rgba(255,255,255,0.04)';
    for (let i = 0; i < 650; i++) {
      const sx = Math.random() * size;
      const sy = Math.random() * size;
      const len = 18 + Math.random() * 64;
      gA.fillRect(sx, sy, len, 1);
      gR.fillRect(sx, sy, len, 1);
    }

    // Recessed architectural hairline grout seams
    gA.strokeStyle = '#aebfd4';
    gA.lineWidth = 5;
    gR.strokeStyle = '#d0d0d0';
    gR.lineWidth = 7;
    gB.strokeStyle = '#2e2e2e';
    gB.lineWidth = 6;

    for (let i = 0; i <= tiles; i++) {
      const p = i * step;
      gA.beginPath(); gA.moveTo(p, 0); gA.lineTo(p, size); gA.stroke();
      gA.beginPath(); gA.moveTo(0, p); gA.lineTo(size, p); gA.stroke();
      gR.beginPath(); gR.moveTo(p, 0); gR.lineTo(p, size); gR.stroke();
      gR.beginPath(); gR.moveTo(0, p); gR.lineTo(size, p); gR.stroke();
      gB.beginPath(); gB.moveTo(p, 0); gB.lineTo(p, size); gB.stroke();
      gB.beginPath(); gB.moveTo(0, p); gB.lineTo(size, p); gB.stroke();
    }

    // Precision architectural cross-ticks at tile corners
    gA.fillStyle = '#9fb0c7';
    for (let ty = 0; ty <= tiles; ty++) {
      for (let tx = 0; tx <= tiles; tx++) {
        gA.fillRect(tx * step - 5, ty * step - 1.5, 10, 3);
        gA.fillRect(tx * step - 1.5, ty * step - 5, 3, 10);
      }
    }

    const wrap = tex => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(5, 5);
      tex.needsUpdate = true;
      return tex;
    };

    const map = wrap(new THREE.CanvasTexture(cAlb));
    map.colorSpace = THREE.SRGBColorSpace;
    const roughnessMap = wrap(new THREE.CanvasTexture(cRgh));
    const bumpMap = wrap(new THREE.CanvasTexture(cBmp));
    return { map, roughnessMap, bumpMap };
  }

  function createCoverPlasterTextures() {
    const size = 256;
    const cAlb = document.createElement('canvas');
    cAlb.width = size; cAlb.height = size;
    const gA = cAlb.getContext('2d');

    const cBmp = document.createElement('canvas');
    cBmp.width = size; cBmp.height = size;
    const gB = cBmp.getContext('2d');

    gA.fillStyle = '#edf1f7';
    gA.fillRect(0, 0, size, size);
    gB.fillStyle = '#c8c8c8';
    gB.fillRect(0, 0, size, size);

    // Subtle matte gallery concrete micro-speckle
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 228 + Math.floor(Math.random() * 24);
      gA.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      gA.fillRect(x, y, 2, 2);
      const bv = 175 + Math.floor(Math.random() * 55);
      gB.fillStyle = `rgb(${bv},${bv},${bv})`;
      gB.fillRect(x, y, 2, 2);
    }

    // Crisp recessed architectural panel seam
    gA.strokeStyle = '#cfd9e6';
    gA.lineWidth = 3;
    gA.strokeRect(10, 10, size - 20, size - 20);
    gB.strokeStyle = '#555555';
    gB.lineWidth = 4;
    gB.strokeRect(10, 10, size - 20, size - 20);

    const map = new THREE.CanvasTexture(cAlb);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    const bumpMap = new THREE.CanvasTexture(cBmp);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    return { map, bumpMap };
  }

  // Crisp Mirror's Edge tactical floor overlay (signal-red range markings + perimeter hairlines)
  function createArenaMarkingsTexture() {
    const size = 1024;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const g = c.getContext('2d');
    g.clearRect(0, 0, size, size);

    // Outer tactical red hairline frame
    g.strokeStyle = 'rgba(239, 35, 60, 0.42)';
    g.lineWidth = 4;
    g.strokeRect(36, 36, size - 72, size - 72);

    // Center gallery crosshair ring
    g.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(size * 0.5, size * 0.5, 130, 0, Math.PI * 2);
    g.stroke();

    // Fine directional cardinal ticks
    g.strokeStyle = 'rgba(239, 35, 60, 0.55)';
    g.lineWidth = 4;
    const cx = size * 0.5;
    const cy = size * 0.5;
    const r0 = 116;
    const r1 = 148;
    g.beginPath();
    g.moveTo(cx, cy - r0); g.lineTo(cx, cy - r1);
    g.moveTo(cx, cy + r0); g.lineTo(cx, cy + r1);
    g.moveTo(cx - r0, cy); g.lineTo(cx - r1, cy);
    g.moveTo(cx + r0, cy); g.lineTo(cx + r1, cy);
    g.stroke();

    // Signal-red Runner's Vision chevrons pointing North toward the Portal Gate
    g.strokeStyle = 'rgba(239, 35, 60, 0.36)';
    g.lineWidth = 6;
    for (let i = 0; i < 3; i++) {
      const y = 265 + i * 44;
      g.beginPath();
      g.moveTo(cx - 38, y + 22);
      g.lineTo(cx, y);
      g.lineTo(cx + 38, y + 22);
      g.stroke();
    }

    // Corner L-brackets
    g.strokeStyle = 'rgba(15, 23, 42, 0.30)';
    g.lineWidth = 6;
    const pad = 62;
    const arm = 48;
    const corners = [
      [pad, pad, 1, 1],
      [size - pad, pad, -1, 1],
      [pad, size - pad, 1, -1],
      [size - pad, size - pad, -1, -1],
    ];
    for (let i = 0; i < corners.length; i++) {
      const [x, y, sx, sy] = corners[i];
      g.beginPath();
      g.moveTo(x + sx * arm, y);
      g.lineTo(x, y);
      g.lineTo(x, y + sy * arm);
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  // Soft baked Contact AO disc texture (characters & loot)
  function createContactAoDiscTexture() {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0.0, 'rgba(15, 23, 42, 0.42)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.18)');
    grad.addColorStop(1.0, 'rgba(15, 23, 42, 0.0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // Soft baked Contact AO rectangle texture (cover monoliths)
  function createContactAoRectTexture() {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const g = c.getContext('2d');
    g.clearRect(0, 0, size, size);
    for (let i = 10; i >= 0; i--) {
      const inset = 6 + i * 2.2;
      g.fillStyle = 'rgba(15, 23, 42, 0.082)';
      g.fillRect(inset, inset, size - inset * 2, size - inset * 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // ===== HIGH-KEY ARCHITECTURAL GALLERY SKY DOME SHADER (PMREM IBL + VISIBLE DOME) =====
  function createGallerySkyDomeMaterial(isEnv) {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color('#f4f7fb') },
        uMid: { value: new THREE.Color('#e8eff7') },
        uHorizon: { value: new THREE.Color('#dce5f2') },
        uSoftbox: { value: new THREE.Color('#ffffff') },
        uAccent: { value: new THREE.Color('#ff3b5c') },
        uIsEnv: { value: isEnv ? 1.0 : 0.0 },
      },
      vertexShader: [
        'varying vec3 vDir;',
        'void main() {',
        '  vDir = normalize(position);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uZenith;',
        'uniform vec3 uMid;',
        'uniform vec3 uHorizon;',
        'uniform vec3 uSoftbox;',
        'uniform vec3 uAccent;',
        'uniform float uIsEnv;',
        'varying vec3 vDir;',
        'void main() {',
        '  vec3 d = normalize(vDir);',
        '  float h = clamp(d.y, -0.3, 1.0);',
        '  vec3 col = mix(uHorizon, uMid, smoothstep(-0.08, 0.28, h));',
        '  col = mix(col, uZenith, smoothstep(0.24, 0.88, h));',
        '  // Crisp overhead gallery skylight strips for razor-sharp PMREM reflections on ruby glass & obsidian armor',
        '  float stripA = smoothstep(0.55, 0.85, d.y) * smoothstep(0.26, 0.04, abs(d.x - 0.24));',
        '  float stripB = smoothstep(0.42, 0.78, d.y) * smoothstep(0.22, 0.04, abs(d.x + 0.36));',
        '  float keySpot = pow(max(dot(d, normalize(vec3(0.46, 0.76, 0.44))), 0.0), 14.0);',
        '  float rimSpot = pow(max(dot(d, normalize(vec3(-0.62, 0.34, -0.70))), 0.0), 10.0);',
        '  col += uSoftbox * (stripA * 0.42 + stripB * 0.32 + keySpot * 0.55) * mix(0.45, 1.35, uIsEnv);',
        '  col += uAccent * rimSpot * mix(0.05, 0.45, uIsEnv);',
        '  // Clean architectural floor bounce below horizon for reflections',
        '  float lower = smoothstep(0.02, -0.25, d.y);',
        '  col = mix(col, vec3(0.76, 0.81, 0.88), lower * 0.65);',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });
  }

  // ===== 2-PASS HDR BLOOM + ACES FILMIC + BULLET-TIME SLOW-MO POST-PROCESSING =====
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

      // Pass 1: Selective HDR bright extract (keeps alabaster floor crisp; blooms ruby bullets, shards, gold loot, portal)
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
          '  float thr = 1.24;',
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

      // Composite: HDR Bloom + ACES Filmic (0.88) + Gallery Split-Tone + Slow-Mo Cool-Blue Chromatic Shift & Vignette
      const compositeMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tScene: { value: sceneRT.texture },
          tBloom: { value: bloomB.texture },
          uExposure: { value: 0.88 },
          uBloomStrength: { value: 0.30 },
          uSlowMo: { value: 0.0 },
          uDamageFlash: { value: 0.0 },
        },
        vertexShader: passVert,
        fragmentShader: [
          'uniform sampler2D tScene;',
          'uniform sampler2D tBloom;',
          'uniform float uExposure;',
          'uniform float uBloomStrength;',
          'uniform float uSlowMo;',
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
          '  // Subtle cool-blue chromatic aberration on screen edges during bullet-time freeze',
          '  vec2 caOff = p * (0.0024 * uSlowMo * smoothstep(0.18, 1.15, rad2));',
          '  vec3 hdr;',
          '  hdr.r = texture2D(tScene, vUv + caOff).r;',
          '  hdr.g = texture2D(tScene, vUv).g;',
          '  hdr.b = texture2D(tScene, vUv - caOff).b;',
          '  vec3 bloom = texture2D(tBloom, vUv).rgb;',
          '  vec3 col = hdr + bloom * uBloomStrength;',
          '  col = acesFilm(col * uExposure);',
          '  // Gallery-cool shadow / warm-gold highlight split-tone',
          '  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  vec3 shadowCool = vec3(0.955, 0.978, 1.032);',
          '  vec3 highlightWarm = vec3(1.028, 1.006, 0.968);',
          '  col *= mix(shadowCool, highlightWarm, smoothstep(0.20, 0.85, luma));',
          '  // Bullet-time cool-ice atmospheric tint (preserves crimson saturation!)',
          '  float redness = clamp(col.r - max(col.g, col.b), 0.0, 1.0);',
          '  vec3 slowTint = mix(vec3(0.92, 0.975, 1.06), vec3(1.04, 0.98, 0.98), smoothstep(0.08, 0.35, redness));',
          '  col *= mix(vec3(1.0), slowTint, uSlowMo * 0.68);',
          '  // Crisp gallery S-curve micro-contrast & vibrancy',
          '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.11);',
          '  float satL = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  col = clamp(mix(vec3(satL), col, 1.12), 0.0, 1.0);',
          '  // Crisp slow-mo vignette & damage ruby edge flash',
          '  float vigAmt = mix(0.08, 0.22, uSlowMo);',
          '  float vig = 1.0 - vigAmt * smoothstep(0.46, 1.48, rad2);',
          '  col *= mix(vec3(vig), vec3(vig * 0.88, vig * 0.95, vig * 1.06), uSlowMo * 0.55);',
          '  col = mix(col, vec3(0.96, 0.10, 0.22), uDamageFlash * smoothstep(0.22, 1.35, rad2) * 0.65);',
          '  // Linear -> sRGB',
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

  // ===== SHARED 3D ASSETS (GEOMETRIES BAKED FLAT IN XZ FOR STRICT rotation.y SPINNING!) =====
  const assets = {};

  function initSharedAssets() {
    const floorTex = createPorcelainFloorTextures();
    const coverTex = createCoverPlasterTextures();
    const markingTex = createArenaMarkingsTexture();
    const aoDiscTex = createContactAoDiscTexture();
    const aoRectTex = createContactAoRectTexture();

    // Native XZ-flat geometries (rotated ONCE at init so meshes ONLY spin on rotation.y!)
    const flatDiscGeo = new THREE.CircleGeometry(1, 24);
    flatDiscGeo.rotateX(-Math.PI / 2);

    const flatPlaneGeo = new THREE.PlaneGeometry(1, 1);
    flatPlaneGeo.rotateX(-Math.PI / 2);

    const flatRingThinGeo = new THREE.RingGeometry(0.86, 1.0, 48);
    flatRingThinGeo.rotateX(-Math.PI / 2);

    const flatRingMidGeo = new THREE.RingGeometry(0.72, 0.92, 48);
    flatRingMidGeo.rotateX(-Math.PI / 2);

    const flatRingDashedGeo = new THREE.RingGeometry(0.92, 1.0, 6);
    flatRingDashedGeo.rotateX(-Math.PI / 2);

    const flatTorusGeo = new THREE.TorusGeometry(1.0, 0.06, 8, 40);
    flatTorusGeo.rotateX(Math.PI / 2);

    assets.geo = {
      box: new THREE.BoxGeometry(1, 1, 1),
      octa: new THREE.OctahedronGeometry(1, 0),
      dodeca: new THREE.DodecahedronGeometry(1, 0),
      cone: new THREE.ConeGeometry(1, 1.8, 5),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
      sphere: new THREE.SphereGeometry(1, 12, 10),
      flatDisc: flatDiscGeo,
      flatPlane: flatPlaneGeo,
      flatRingThin: flatRingThinGeo,
      flatRingMid: flatRingMidGeo,
      flatRingHex: flatRingDashedGeo,
      flatTorus: flatTorusGeo,
    };

    assets.mat = {
      floor: new THREE.MeshStandardMaterial({
        map: floorTex.map,
        roughnessMap: floorTex.roughnessMap,
        bumpMap: floorTex.bumpMap,
        bumpScale: 0.025,
        roughness: 0.42,
        metalness: 0.06,
        envMapIntensity: 0.85,
      }),
      markings: new THREE.MeshBasicMaterial({
        map: markingTex,
        transparent: true,
        depthWrite: false,
      }),
      cover: new THREE.MeshStandardMaterial({
        map: coverTex.map,
        bumpMap: coverTex.bumpMap,
        bumpScale: 0.018,
        color: '#f2f5fa',
        roughness: 0.72,
        metalness: 0.04,
        envMapIntensity: 0.7,
      }),
      coverTrim: new THREE.MeshStandardMaterial({
        color: '#d8e2ee',
        roughness: 0.35,
        metalness: 0.25,
        envMapIntensity: 1.0,
      }),
      perimeterWall: new THREE.MeshStandardMaterial({
        color: '#eef3f9',
        roughness: 0.58,
        metalness: 0.08,
        envMapIntensity: 0.85,
      }),
      runnerRedStripe: new THREE.MeshStandardMaterial({
        color: '#ef233c',
        emissive: '#ef233c',
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.2,
      }),
      aoDisc: new THREE.MeshBasicMaterial({
        map: aoDiscTex,
        transparent: true,
        depthWrite: false,
      }),
      aoRect: new THREE.MeshBasicMaterial({
        map: aoRectTex,
        transparent: true,
        depthWrite: false,
      }),
      // Player Obsidian-White-Gold Tactical Armor
      obsidian: new THREE.MeshStandardMaterial({
        color: '#111827',
        roughness: 0.24,
        metalness: 0.62,
        envMapIntensity: 1.45,
      }),
      playerWhite: new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.28,
        metalness: 0.18,
        envMapIntensity: 1.1,
      }),
      playerGold: new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#d97706',
        emissiveIntensity: 0.35,
        roughness: 0.18,
        metalness: 0.88,
        envMapIntensity: 1.5,
      }),
      playerVisor: new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#fbbf24',
        emissiveIntensity: 1.65,
        roughness: 0.12,
        metalness: 0.3,
      }),
      // Faceted Glossy Ruby-Crystal Enemies (deep jewel crimson preserved under ACES)
      rubyCrystal: new THREE.MeshStandardMaterial({
        color: '#b80c2c',
        emissive: '#e60026',
        emissiveIntensity: 0.42,
        metalness: 0.24,
        roughness: 0.12,
        envMapIntensity: 1.55,
        flatShading: true,
      }),
      rubyBruiser: new THREE.MeshStandardMaterial({
        color: '#980923',
        emissive: '#d90024',
        emissiveIntensity: 0.38,
        metalness: 0.28,
        roughness: 0.11,
        envMapIntensity: 1.6,
        flatShading: true,
      }),
      rubySniper: new THREE.MeshStandardMaterial({
        color: '#cf1136',
        emissive: '#f00830',
        emissiveIntensity: 0.54,
        metalness: 0.24,
        roughness: 0.10,
        envMapIntensity: 1.6,
        flatShading: true,
      }),
      rubyHitFlash: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#ff3b5c',
        emissiveIntensity: 2.4,
        metalness: 0.1,
        roughness: 0.1,
        flatShading: true,
      }),
      rubyCore: new THREE.MeshStandardMaterial({
        color: '#24040c',
        roughness: 0.2,
        metalness: 0.55,
        flatShading: true,
      }),
      // Glowing Crimson Enemy Bullets & Trail Ribbons (vivid blood-crimson HDR bloom!)
      enemyBulletCore: new THREE.MeshStandardMaterial({
        color: '#9e001b',
        emissive: '#ff0028',
        emissiveIntensity: 1.75,
        roughness: 0.12,
        metalness: 0.22,
        flatShading: true,
      }),
      enemyBulletTrail: new THREE.MeshBasicMaterial({
        color: '#e11d48',
        transparent: true,
        opacity: 0.90,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      enemyBulletPred: new THREE.MeshBasicMaterial({
        color: '#e11d48',
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      // Player Obsidian-Gold Tactical Bolts
      playerBulletCore: new THREE.MeshStandardMaterial({
        color: '#0f172a',
        emissive: '#f59e0b',
        emissiveIntensity: 1.45,
        roughness: 0.14,
        metalness: 0.72,
      }),
      playerBulletTrail: new THREE.MeshBasicMaterial({
        color: '#d97706',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      // Sparkling Metallic Gold Loot Diamonds
      goldLoot: new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#d97706',
        emissiveIntensity: 0.52,
        metalness: 0.92,
        roughness: 0.14,
        envMapIntensity: 1.85,
        flatShading: true,
      }),
      // Tumbling Ruby Glass Shatter Shards
      rubyShard: new THREE.MeshStandardMaterial({
        color: '#be0c2e',
        emissive: '#ef0830',
        emissiveIntensity: 0.82,
        metalness: 0.26,
        roughness: 0.08,
        envMapIntensity: 1.7,
        flatShading: true,
      }),
      goldSpark: new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#f59e0b',
        emissiveIntensity: 1.45,
        roughness: 0.15,
        metalness: 0.75,
        flatShading: true,
      }),
      // Portal Exit Gate Materials
      portalDormant: new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.35,
        metalness: 0.4,
      }),
      portalDormantRing: new THREE.MeshBasicMaterial({
        color: '#ef233c',
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      portalGoldGlow: new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#f59e0b',
        emissiveIntensity: 2.4,
        metalness: 0.85,
        roughness: 0.12,
      }),
      portalGoldRing: new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      portalBeam: new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      sniperLaser: new THREE.MeshBasicMaterial({
        color: '#ff1236',
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      }),
      aimSight: new THREE.MeshBasicMaterial({
        color: '#0f172a',
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
      aegisHalo: new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      ghostAfterimage: new THREE.MeshBasicMaterial({
        color: '#0f172a',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    };
  }

  // ===== 3D SCENE GRAPH =====
  const gfx = {
    renderer: null,
    scene: null,
    camera: null,
    skyDome: null,
    sunLight: null,
    flashLight: null,
    portalLight: null,
    arenaGroup: null,
    coverGroup: null,
    entitiesGroup: null,
    bulletsGroup: null,
    fxGroup: null,
    portalGroup: null,
    portalOuterRing: null,
    portalInnerRing: null,
    portalHexRing: null,
    portalCoreDisc: null,
    portalBeam: null,
    portalShards: [],
    playerMesh: null,
    aimSightMesh: null,
    rubyShardInst: null,
    goldShardInst: null,
    ripplePool: [],
    post: null,
    camPos: new THREE.Vector3(0, 20, 25),
    camLook: new THREE.Vector3(0, 0.5, 4),
    tmpV: new THREE.Vector3(),
    tmpMat4: new THREE.Matrix4(),
    tmpPos: new THREE.Vector3(),
    tmpQuat: new THREE.Quaternion(),
    tmpEuler: new THREE.Euler(),
    tmpScale: new THREE.Vector3(),
  };

  // ===== GAME STATE =====
  const state = {
    phase: 'PLAYING', // PLAYING | RELIC_DRAFT | RESULT
    started: false,
    time: 0,
    runTime: 0,
    room: 1,
    score: 0,
    cash: 0,
    runCash: 0,
    kills: 0,
    grazes: 0,
    grazeCombo: 0,
    grazeComboTimer: 0,
    roomDamaged: false,
    portalOpen: false,
    portalJustOpenedTimer: 0,
    causeText: '',

    // Signature SUPERHOT bullet-time state
    timeScale: 0.04,
    targetTimeScale: 0.04,
    slowMoVisual: 1.0, // 1 = frozen, 0 = flowing
    actionTimeBoost: 0,
    hitStopTimer: 0,
    damageFlash: 0,
    shake: 0,
    rippleSpawnAccum: 0,

    // Player
    player: {
      x: 0,
      z: 11.2,
      vx: 0,
      vz: 0,
      angle: Math.PI, // facing north (-Z)
      hp: 3,
      maxHp: 3,
      aegis: false,
      invulnTimer: 0,
      fireCd: 0.12,
      blinkCd: 0,
      blinkActiveTimer: 0,
      recoil: 0,
      stridePhase: 0,
    },

    // Active run relics (map id -> stack count)
    relics: Object.create(null),
    draftChoices: [],

    // World arrays
    covers: [],
    enemies: [],
    bullets: [],
    shards: [],
    loots: [],
    ripples: [], // Flat XZ expanding rings spinning strictly on rotation.y!
    ghosts: [],
    floatTexts: [],

    // Micro-goal state
    goalIdx: 0,
    goalLoop: 0,
    goal: null,

    // Input state
    keys: Object.create(null),
    pointerActive: false,
    pointerId: null,
    joyOriginX: 0,
    joyOriginY: 0,
    joyCurrX: 0,
    joyCurrY: 0,
    joyDx: 0,
    joyDy: 0,
    joyMoved: false,
    joyDownTime: 0,

    // Leaderboard & HUD throttle
    globalLeaderboard: FALLBACK_LB.slice(),
    hudAccum: 0,
    cashPopTimer: 0,
  };

  // ===== ARTICULATED 3D MESH BUILDERS =====
  function buildPlayerMesh() {
    const root = new THREE.Group();

    // Contact AO disc (flat XZ)
    const ao = new THREE.Mesh(assets.geo.flatDisc, assets.mat.aoDisc);
    ao.scale.set(0.92, 1, 0.92);
    ao.position.y = 0.02;
    root.add(ao);

    // Body container (rotates to face aim direction)
    const body = new THREE.Group();
    root.add(body);

    // Articulated Legs
    const legL = new THREE.Mesh(assets.geo.box, assets.mat.obsidian);
    legL.scale.set(0.24, 0.72, 0.26);
    legL.position.set(-0.20, 0.36, 0);
    legL.castShadow = true;
    body.add(legL);

    const legR = new THREE.Mesh(assets.geo.box, assets.mat.obsidian);
    legR.scale.set(0.24, 0.72, 0.26);
    legR.position.set(0.20, 0.36, 0);
    legR.castShadow = true;
    body.add(legR);

    // Sculpted Obsidian Torso + White Tactical Chest Plate + Gold Collar
    const torso = new THREE.Mesh(assets.geo.box, assets.mat.obsidian);
    torso.scale.set(0.66, 0.78, 0.40);
    torso.position.set(0, 1.08, 0);
    torso.castShadow = true;
    body.add(torso);

    const chest = new THREE.Mesh(assets.geo.box, assets.mat.playerWhite);
    chest.scale.set(0.54, 0.44, 0.44);
    chest.position.set(0, 1.16, 0.02);
    chest.castShadow = true;
    body.add(chest);

    const collar = new THREE.Mesh(assets.geo.box, assets.mat.playerGold);
    collar.scale.set(0.72, 0.12, 0.44);
    collar.position.set(0, 1.44, 0);
    body.add(collar);

    // Angular Obsidian Helmet + Glowing Gold-White Visor
    const head = new THREE.Mesh(assets.geo.dodeca, assets.mat.obsidian);
    head.scale.set(0.29, 0.31, 0.30);
    head.position.set(0, 1.76, 0);
    head.castShadow = true;
    body.add(head);

    const visor = new THREE.Mesh(assets.geo.box, assets.mat.playerVisor);
    visor.scale.set(0.42, 0.11, 0.18);
    visor.position.set(0, 1.77, 0.22);
    body.add(visor);

    // Weapon Arm & Black-Gold Tactical Carbine (+Z forward in local space)
    const gunPivot = new THREE.Group();
    gunPivot.position.set(0.42, 1.18, 0.14);
    body.add(gunPivot);

    const armR = new THREE.Mesh(assets.geo.box, assets.mat.obsidian);
    armR.scale.set(0.18, 0.18, 0.52);
    armR.position.set(0, 0, 0.22);
    armR.castShadow = true;
    gunPivot.add(armR);

    const gunSlide = new THREE.Mesh(assets.geo.box, assets.mat.obsidian);
    gunSlide.scale.set(0.14, 0.18, 0.66);
    gunSlide.position.set(0, 0.04, 0.56);
    gunSlide.castShadow = true;
    gunPivot.add(gunSlide);

    const gunGoldRail = new THREE.Mesh(assets.geo.box, assets.mat.playerGold);
    gunGoldRail.scale.set(0.16, 0.07, 0.50);
    gunGoldRail.position.set(0, 0.13, 0.56);
    gunPivot.add(gunGoldRail);

    // Left stabilizing arm
    const armL = new THREE.Mesh(assets.geo.box, assets.mat.obsidian);
    armL.scale.set(0.18, 0.56, 0.20);
    armL.position.set(-0.44, 1.08, 0.04);
    armL.rotation.x = 0.25;
    armL.castShadow = true;
    body.add(armL);

    // Ambient rotating XZ time-focus ring under agent (strictly rotation.y!)
    const focusRing = new THREE.Mesh(assets.geo.flatRingThin, new THREE.MeshBasicMaterial({
      color: '#0f172a',
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    focusRing.scale.set(1.08, 1, 1.08);
    focusRing.position.y = 0.045;
    root.add(focusRing);

    // Golden Aegis Shield Halo (XZ flat torus spinning on rotation.y!)
    const aegisRing = new THREE.Mesh(assets.geo.flatTorus, assets.mat.aegisHalo);
    aegisRing.scale.set(1.06, 1, 1.06);
    aegisRing.position.y = 1.08;
    aegisRing.visible = false;
    root.add(aegisRing);

    root.userData = { body, legL, legR, armL, gunPivot, focusRing, aegisRing };
    return root;
  }

  function buildEnemyMesh(type) {
    const root = new THREE.Group();
    const isBoss = type === 'boss';
    const isBruiser = type === 'bruiser';
    const isSniper = type === 'sniper';

    const mainMat = isBoss ? assets.mat.rubyCrystal
      : isBruiser ? assets.mat.rubyBruiser
      : isSniper ? assets.mat.rubySniper
      : assets.mat.rubyCrystal;

    // Contact AO disc
    const ao = new THREE.Mesh(assets.geo.flatDisc, assets.mat.aoDisc);
    const aoScale = isBoss ? 1.85 : isBruiser ? 1.2 : 0.92;
    ao.scale.set(aoScale, 1, aoScale);
    ao.position.y = 0.02;
    root.add(ao);

    const body = new THREE.Group();
    root.add(body);
    const hitMeshes = [];

    const reg = m => {
      m.castShadow = true;
      hitMeshes.push(m);
      return m;
    };

    if (isBoss) {
      // Crystal Sovereign: Towering faceted ruby-and-obsidian architectural monarch + orbiting crystal shards
      const baseCrystal = reg(new THREE.Mesh(assets.geo.octa, mainMat));
      baseCrystal.scale.set(1.05, 1.55, 1.05);
      baseCrystal.position.set(0, 1.65, 0);
      body.add(baseCrystal);

      const coreArmor = new THREE.Mesh(assets.geo.box, assets.mat.rubyCore);
      coreArmor.scale.set(0.82, 1.1, 0.82);
      coreArmor.position.set(0, 1.55, 0);
      coreArmor.rotation.y = Math.PI / 4;
      body.add(coreArmor);

      // Crown spikes
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const horn = reg(new THREE.Mesh(assets.geo.cone, mainMat));
        horn.scale.set(0.28, 0.58, 0.28);
        horn.position.set(Math.cos(a) * 0.72, 2.75, Math.sin(a) * 0.72);
        body.add(horn);
      }

      const head = reg(new THREE.Mesh(assets.geo.dodeca, mainMat));
      head.scale.set(0.55, 0.62, 0.55);
      head.position.set(0, 3.05, 0);
      body.add(head);

      // Orbiting crystal shield ring (spins on rotation.y!)
      const orbitGroup = new THREE.Group();
      orbitGroup.position.y = 1.75;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const sh = reg(new THREE.Mesh(assets.geo.octa, mainMat));
        sh.scale.set(0.26, 0.56, 0.20);
        sh.position.set(Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75);
        sh.rotation.y = -a;
        orbitGroup.add(sh);
      }
      root.add(orbitGroup);

      // Ground boss aura ring (flat XZ, strictly rotation.y)
      const aura = new THREE.Mesh(assets.geo.flatRingThin, assets.mat.portalDormantRing);
      aura.scale.set(2.2, 1, 2.2);
      aura.position.y = 0.05;
      root.add(aura);

      root.userData = { body, hitMeshes, baseMat: mainMat, orbitGroup, aura, laserMesh: null };
    } else if (isBruiser) {
      // Faceted Ruby Shotgun Juggernaut
      const legL = reg(new THREE.Mesh(assets.geo.octa, mainMat));
      legL.scale.set(0.28, 0.52, 0.28);
      legL.position.set(-0.34, 0.48, 0);
      body.add(legL);

      const legR = reg(new THREE.Mesh(assets.geo.octa, mainMat));
      legR.scale.set(0.28, 0.52, 0.28);
      legR.position.set(0.34, 0.48, 0);
      body.add(legR);

      const torso = reg(new THREE.Mesh(assets.geo.dodeca, mainMat));
      torso.scale.set(0.76, 0.72, 0.58);
      torso.position.set(0, 1.32, 0);
      body.add(torso);

      // Horned crystal shoulder pauldrons
      const pL = reg(new THREE.Mesh(assets.geo.cone, mainMat));
      pL.scale.set(0.34, 0.48, 0.34);
      pL.position.set(-0.78, 1.76, 0);
      body.add(pL);

      const pR = reg(new THREE.Mesh(assets.geo.cone, mainMat));
      pR.scale.set(0.34, 0.48, 0.34);
      pR.position.set(0.78, 1.76, 0);
      body.add(pR);

      const head = reg(new THREE.Mesh(assets.geo.octa, mainMat));
      head.scale.set(0.34, 0.38, 0.34);
      head.position.set(0, 2.08, 0);
      body.add(head);

      // Heavy scatter barrel (+Z forward)
      const cannon = new THREE.Mesh(assets.geo.box, assets.mat.rubyCore);
      cannon.scale.set(0.30, 0.24, 0.92);
      cannon.position.set(0.42, 1.32, 0.62);
      cannon.castShadow = true;
      body.add(cannon);

      root.userData = { body, hitMeshes, baseMat: mainMat, orbitGroup: null, aura: null, laserMesh: null };
    } else if (isSniper) {
      // Tall Slender Sniper Prism + floating halo + crimson targeting laser
      const spire = reg(new THREE.Mesh(assets.geo.octa, mainMat));
      spire.scale.set(0.42, 1.18, 0.42);
      spire.position.set(0, 1.24, 0);
      body.add(spire);

      const head = reg(new THREE.Mesh(assets.geo.octa, mainMat));
      head.scale.set(0.28, 0.44, 0.28);
      head.position.set(0, 2.38, 0);
      body.add(head);

      const halo = new THREE.Mesh(assets.geo.flatRingHex, assets.mat.portalDormantRing);
      halo.scale.set(0.68, 1, 0.68);
      halo.position.y = 2.48;
      body.add(halo);

      const rail = new THREE.Mesh(assets.geo.box, assets.mat.rubyCore);
      rail.scale.set(0.12, 0.14, 1.48);
      rail.position.set(0.28, 1.56, 0.72);
      rail.castShadow = true;
      body.add(rail);

      // Targeting crimson laser beam along +Z
      const laser = new THREE.Mesh(assets.geo.box, assets.mat.sniperLaser);
      laser.scale.set(0.06, 0.06, 1.0);
      laser.position.set(0.28, 1.56, 1.4);
      laser.visible = false;
      body.add(laser);

      root.userData = { body, hitMeshes, baseMat: mainMat, orbitGroup: halo, aura: null, laserMesh: laser };
    } else {
      // Faceted Ruby Sentry (Iconic SUPERHOT crimson crystal figure)
      const legL = reg(new THREE.Mesh(assets.geo.octa, mainMat));
      legL.scale.set(0.20, 0.48, 0.22);
      legL.position.set(-0.22, 0.46, 0);
      body.add(legL);

      const legR = reg(new THREE.Mesh(assets.geo.octa, mainMat));
      legR.scale.set(0.20, 0.48, 0.22);
      legR.position.set(0.22, 0.46, 0);
      body.add(legR);

      const torso = reg(new THREE.Mesh(assets.geo.octa, mainMat));
      torso.scale.set(0.50, 0.64, 0.36);
      torso.position.set(0, 1.18, 0);
      body.add(torso);

      const shL = reg(new THREE.Mesh(assets.geo.octa, mainMat));
      shL.scale.set(0.22, 0.26, 0.22);
      shL.position.set(-0.48, 1.48, 0);
      body.add(shL);

      const shR = reg(new THREE.Mesh(assets.geo.octa, mainMat));
      shR.scale.set(0.22, 0.26, 0.22);
      shR.position.set(0.48, 1.48, 0);
      body.add(shR);

      const head = reg(new THREE.Mesh(assets.geo.dodeca, mainMat));
      head.scale.set(0.28, 0.34, 0.28);
      head.position.set(0, 1.88, 0);
      body.add(head);

      const pistol = new THREE.Mesh(assets.geo.box, assets.mat.rubyCore);
      pistol.scale.set(0.14, 0.16, 0.64);
      pistol.position.set(0.40, 1.32, 0.46);
      pistol.castShadow = true;
      body.add(pistol);

      root.userData = { body, hitMeshes, baseMat: mainMat, orbitGroup: null, aura: null, laserMesh: null };
    }

    return root;
  }

  // ===== BUILD ARCHITECTURAL GALLERY ARENA & PORTAL EXIT GATE =====
  function buildArchitecturalArena() {
    const g = new THREE.Group();

    // 1. Brushed White Porcelain 34x34 Gallery Floor
    const floor = new THREE.Mesh(assets.geo.flatPlane, assets.mat.floor);
    floor.scale.set(ARENA_SIZE, 1, ARENA_SIZE);
    floor.receiveShadow = true;
    g.add(floor);

    // Subtle Mirror's Edge Signal-Red Tactical Floor Markings Overlay
    const markings = new THREE.Mesh(assets.geo.flatPlane, assets.mat.markings);
    markings.scale.set(ARENA_SIZE, 1, ARENA_SIZE);
    markings.position.y = 0.014;
    g.add(markings);

    // 2. Crisp Architectural Perimeter Plinths + Runner's Vision Red Base Trim
    const wallH = 1.45;
    const wallThick = 1.2;
    const wallSpecs = [
      { x: 0, z: -ARENA_HALF - wallThick * 0.5, w: ARENA_SIZE + wallThick * 2, d: wallThick },
      { x: 0, z: ARENA_HALF + wallThick * 0.5,  w: ARENA_SIZE + wallThick * 2, d: wallThick },
      { x: -ARENA_HALF - wallThick * 0.5, z: 0, w: wallThick, d: ARENA_SIZE },
      { x: ARENA_HALF + wallThick * 0.5,  z: 0, w: wallThick, d: ARENA_SIZE },
    ];
    for (let i = 0; i < wallSpecs.length; i++) {
      const s = wallSpecs[i];
      const wMesh = new THREE.Mesh(assets.geo.box, assets.mat.perimeterWall);
      wMesh.scale.set(s.w, wallH, s.d);
      wMesh.position.set(s.x, wallH * 0.5, s.z);
      wMesh.castShadow = true;
      wMesh.receiveShadow = true;
      g.add(wMesh);

      const cap = new THREE.Mesh(assets.geo.box, assets.mat.coverTrim);
      cap.scale.set(s.w + 0.1, 0.14, s.d + 0.1);
      cap.position.set(s.x, wallH + 0.07, s.z);
      g.add(cap);
    }

    // Signal-red architectural base trim running cleanly along inner perimeter
    const stripeSpecs = [
      { x: 0, z: -ARENA_HALF + 0.04, w: ARENA_SIZE, d: 0.08 },
      { x: -ARENA_HALF + 0.04, z: 0, w: 0.08, d: ARENA_SIZE },
      { x: ARENA_HALF - 0.04, z: 0,  w: 0.08, d: ARENA_SIZE },
    ];
    for (let i = 0; i < stripeSpecs.length; i++) {
      const st = stripeSpecs[i];
      const m = new THREE.Mesh(assets.geo.box, assets.mat.runnerRedStripe);
      m.scale.set(st.w, 0.16, st.d);
      m.position.set(st.x, 0.14, st.z);
      g.add(m);
    }

    // 4 Corner Gallery Columns
    const colOffsets = [
      [-ARENA_HALF - 0.6, -ARENA_HALF - 0.6],
      [ARENA_HALF + 0.6, -ARENA_HALF - 0.6],
      [-ARENA_HALF - 0.6, ARENA_HALF + 0.6],
      [ARENA_HALF + 0.6, ARENA_HALF + 0.6],
    ];
    for (let i = 0; i < colOffsets.length; i++) {
      const [cx, cz] = colOffsets[i];
      const col = new THREE.Mesh(assets.geo.box, assets.mat.cover);
      col.scale.set(2.1, 4.4, 2.1);
      col.position.set(cx, 2.2, cz);
      col.castShadow = true;
      col.receiveShadow = true;
      g.add(col);

      const redBand = new THREE.Mesh(assets.geo.box, assets.mat.runnerRedStripe);
      redBand.scale.set(2.18, 0.18, 2.18);
      redBand.position.set(cx, 3.6, cz);
      g.add(redBand);
    }

    // 3. Exterior Mirror's Edge Architectural Skyline Monoliths (in clean cool mist outside arena)
    const extMat = new THREE.MeshStandardMaterial({
      color: '#e5ecf5',
      roughness: 0.68,
      metalness: 0.05,
      envMapIntensity: 0.65,
    });
    const monoliths = [
      [-28, -22, 6, 18, 6],
      [29, -24, 7, 22, 7],
      [-32, 4, 5, 13, 12],
      [33, 6, 6, 15, 11],
      [-16, -34, 10, 26, 5],
      [15, -35, 11, 24, 5],
      [0, -40, 14, 16, 4],
      [-28, 26, 7, 12, 7],
      [28, 25, 8, 11, 6],
    ];
    for (let i = 0; i < monoliths.length; i++) {
      const [mx, mz, mw, mh, md] = monoliths[i];
      const b = new THREE.Mesh(assets.geo.box, extMat);
      b.scale.set(mw, mh, md);
      b.position.set(mx, mh * 0.5 - 5.5, mz);
      g.add(b);
    }

    // Infinite subtle mist apron below arena
    const apron = new THREE.Mesh(assets.geo.flatPlane, new THREE.MeshStandardMaterial({
      color: '#dde6f2',
      roughness: 0.85,
      metalness: 0.0,
    }));
    apron.scale.set(220, 1, 220);
    apron.position.y = -2.6;
    g.add(apron);

    // 4. North Portal Exit Gate (Flat XZ concentric rings spinning strictly on rotation.y!)
    const pGroup = new THREE.Group();
    pGroup.position.set(PORTAL_X, 0.03, PORTAL_Z);

    const pPad = new THREE.Mesh(assets.geo.flatDisc, assets.mat.portalDormant);
    pPad.scale.set(PORTAL_RADIUS, 1, PORTAL_RADIUS);
    pGroup.add(pPad);

    const pOuter = new THREE.Mesh(assets.geo.flatRingThin, assets.mat.portalDormantRing);
    pOuter.scale.set(PORTAL_RADIUS + 0.32, 1, PORTAL_RADIUS + 0.32);
    pOuter.position.y = 0.025;
    pGroup.add(pOuter);

    const pInner = new THREE.Mesh(assets.geo.flatRingMid, assets.mat.portalDormantRing);
    pInner.scale.set(PORTAL_RADIUS * 0.72, 1, PORTAL_RADIUS * 0.72);
    pInner.position.y = 0.035;
    pGroup.add(pInner);

    const pHex = new THREE.Mesh(assets.geo.flatRingHex, assets.mat.portalDormantRing);
    pHex.scale.set(PORTAL_RADIUS * 0.94, 1, PORTAL_RADIUS * 0.94);
    pHex.position.y = 0.04;
    pGroup.add(pHex);

    // Vertical golden light shaft (visible only once room clears!)
    const pBeam = new THREE.Mesh(assets.geo.cyl, assets.mat.portalBeam);
    pBeam.scale.set(PORTAL_RADIUS * 0.76, 8.5, PORTAL_RADIUS * 0.76);
    pBeam.position.y = 4.25;
    pBeam.visible = false;
    pGroup.add(pBeam);

    // Floating golden crystals orbiting open portal
    const pShards = [];
    for (let i = 0; i < 6; i++) {
      const sh = new THREE.Mesh(assets.geo.octa, assets.mat.goldLoot);
      sh.scale.set(0.24, 0.44, 0.24);
      sh.visible = false;
      pGroup.add(sh);
      pShards.push(sh);
    }

    g.add(pGroup);
    gfx.portalGroup = pGroup;
    gfx.portalCoreDisc = pPad;
    gfx.portalOuterRing = pOuter;
    gfx.portalInnerRing = pInner;
    gfx.portalHexRing = pHex;
    gfx.portalBeam = pBeam;
    gfx.portalShards = pShards;

    return g;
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
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    gfx.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#e8eef6');
    scene.fog = new THREE.FogExp2('#e8eef6', 0.005);
    gfx.scene = scene;

    // 1. High-Key Alabaster Gallery Sky Dome baked into PMREMGenerator IBL
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.add(new THREE.Mesh(
        new THREE.SphereGeometry(20, 24, 16),
        createGallerySkyDomeMaterial(true)
      ));
      const envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch (_) {}

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(180, 28, 18),
      createGallerySkyDomeMaterial(false)
    );
    scene.add(skyDome);
    gfx.skyDome = skyDome;

    const camera = new THREE.PerspectiveCamera(44, viewW / Math.max(1, viewH), 0.5, 260);
    gfx.camera = camera;

    // 2. Crisp High-Key Architectural Gallery Studio Lighting + Crimson Rim
    const hemi = new THREE.HemisphereLight('#ffffff', '#94a3b8', 1.12);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ffffff', 1.52);
    sun.position.set(22, 32, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 6;
    sun.shadow.camera.far = 96;
    sun.shadow.camera.left = -24;
    sun.shadow.camera.right = 24;
    sun.shadow.camera.top = 24;
    sun.shadow.camera.bottom = -24;
    sun.shadow.bias = -0.00045;
    sun.shadow.normalBias = 0.035;
    scene.add(sun);
    scene.add(sun.target);
    gfx.sunLight = sun;

    // Subtle crimson tactical rim back-light catching ruby crystal facets
    const rim = new THREE.DirectionalLight('#ff2947', 0.46);
    rim.position.set(-22, 16, -24);
    scene.add(rim);

    // Dynamic accent lights for shatter flash & active gold portal
    const flashLight = new THREE.PointLight('#ff2e4c', 0, 14);
    flashLight.position.set(0, 2.5, 0);
    scene.add(flashLight);
    gfx.flashLight = flashLight;

    const portalLight = new THREE.PointLight('#fbbf24', 0, 15);
    portalLight.position.set(PORTAL_X, 2.8, PORTAL_Z);
    scene.add(portalLight);
    gfx.portalLight = portalLight;

    // 3. Architectural Arena + Sub-Groups
    gfx.arenaGroup = buildArchitecturalArena();
    scene.add(gfx.arenaGroup);

    gfx.coverGroup = new THREE.Group();
    scene.add(gfx.coverGroup);

    gfx.entitiesGroup = new THREE.Group();
    scene.add(gfx.entitiesGroup);

    gfx.bulletsGroup = new THREE.Group();
    scene.add(gfx.bulletsGroup);

    gfx.fxGroup = new THREE.Group();
    scene.add(gfx.fxGroup);

    // Player 3D Mesh + Tactical Aim Line
    gfx.playerMesh = buildPlayerMesh();
    gfx.entitiesGroup.add(gfx.playerMesh);

    gfx.aimSightMesh = new THREE.Mesh(assets.geo.box, assets.mat.aimSight);
    gfx.aimSightMesh.scale.set(0.04, 0.02, 1);
    gfx.aimSightMesh.visible = false;
    gfx.fxGroup.add(gfx.aimSightMesh);

    // Pre-allocated InstancedMesh pools for crystal shatter shards & ripple rings (zero mid-combat shader/mesh spikes!)
    const mkShardInst = (mat) => {
      const im = new THREE.InstancedMesh(assets.geo.octa, mat, 160);
      im.count = 0;
      im.frustumCulled = false;
      im.castShadow = false;
      im.receiveShadow = false;
      gfx.fxGroup.add(im);
      return im;
    };
    gfx.rubyShardInst = mkShardInst(assets.mat.rubyShard);
    gfx.goldShardInst = mkShardInst(assets.mat.goldSpark);

    gfx.ripplePool = [];
    for (let i = 0; i < 16; i++) {
      const isHex = i >= 8;
      const mat = new THREE.MeshBasicMaterial({
        color: '#ef233c',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(isHex ? assets.geo.flatRingHex : assets.geo.flatRingThin, mat);
      mesh.visible = false;
      gfx.fxGroup.add(mesh);
      gfx.ripplePool.push({ mesh, mat, isHex, inUse: false });
    }

    resizeViewport();
    gfx.post = initPostProcessing(renderer);
    try { renderer.compile(scene, camera); } catch (_) {}
  }

  // ===== CRITICAL VIEWPORT RESIZE RULE (clientWidth/clientHeight) =====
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

  // ===== COVER COLLISION & LINE-OF-SIGHT HELPERS =====
  function resolveCircleCoverCollision(x, z, r) {
    let rx = clamp(x, -PLAY_BOUND, PLAY_BOUND);
    let rz = clamp(z, -PLAY_BOUND, PLAY_BOUND);
    for (let i = 0; i < state.covers.length; i++) {
      const c = state.covers[i];
      const hw = c.w * 0.5;
      const hd = c.d * 0.5;
      const cx = clamp(rx, c.x - hw, c.x + hw);
      const cz = clamp(rz, c.z - hd, c.z + hd);
      const dx = rx - cx;
      const dz = rz - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        const d = Math.sqrt(d2);
        if (d > 0.0001) {
          const push = r - d;
          rx += (dx / d) * push;
          rz += (dz / d) * push;
        } else {
          // Inside block: push along nearest edge
          const ox = hw + r - Math.abs(rx - c.x);
          const oz = hd + r - Math.abs(rz - c.z);
          if (ox < oz) rx += rx >= c.x ? ox : -ox;
          else rz += rz >= c.z ? oz : -oz;
        }
      }
    }
    return { x: clamp(rx, -PLAY_BOUND, PLAY_BOUND), z: clamp(rz, -PLAY_BOUND, PLAY_BOUND) };
  }

  function pointHitsCover(x, z, pad) {
    for (let i = 0; i < state.covers.length; i++) {
      const c = state.covers[i];
      const hw = c.w * 0.5 + pad;
      const hd = c.d * 0.5 + pad;
      if (x >= c.x - hw && x <= c.x + hw && z >= c.z - hd && z <= c.z + hd) {
        return c;
      }
    }
    return null;
  }

  function hasLineOfSight(ax, az, bx, bz) {
    const steps = 12;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = ax + (bx - ax) * t;
      const sz = az + (bz - az) * t;
      if (pointHitsCover(sx, sz, 0.14)) return false;
    }
    return true;
  }

  // ===== SPAWNERS (COVERS, ENEMIES, BULLETS, SHARDS, LOOT, RIPPLES) =====
  function clearRoomEntities() {
    while (gfx.coverGroup.children.length) gfx.coverGroup.remove(gfx.coverGroup.children[0]);
    for (let i = 0; i < state.enemies.length; i++) {
      if (state.enemies[i].mesh) gfx.entitiesGroup.remove(state.enemies[i].mesh);
    }
    for (let i = 0; i < state.bullets.length; i++) {
      if (state.bullets[i].mesh) gfx.bulletsGroup.remove(state.bullets[i].mesh);
    }
    for (let i = 0; i < state.loots.length; i++) {
      if (state.loots[i].mesh) gfx.fxGroup.remove(state.loots[i].mesh);
    }
    for (let i = 0; i < state.ripples.length; i++) {
      const sl = state.ripples[i].slot;
      if (sl) { sl.mesh.visible = false; sl.inUse = false; }
    }
    for (let i = 0; i < state.ghosts.length; i++) {
      if (state.ghosts[i].mesh) gfx.fxGroup.remove(state.ghosts[i].mesh);
    }

    state.covers = [];
    state.enemies = [];
    state.bullets = [];
    state.shards = [];
    if (gfx.rubyShardInst) gfx.rubyShardInst.count = 0;
    if (gfx.goldShardInst) gfx.goldShardInst.count = 0;
    state.loots = [];
    state.ripples = [];
    state.ghosts = [];
    state.floatTexts = [];
  }

  function buildRoomCovers(layoutIdx) {
    const layout = ROOM_LAYOUTS[layoutIdx % ROOM_LAYOUTS.length];
    state.covers = [];
    for (let i = 0; i < layout.length; i++) {
      const s = layout[i];
      state.covers.push({ x: s.x, z: s.z, w: s.w, h: s.h, d: s.d });

      // Contact AO soft shadow plane underneath cover monolith
      const ao = new THREE.Mesh(assets.geo.flatPlane, assets.mat.aoRect);
      ao.scale.set(s.w + 0.9, 1, s.d + 0.9);
      ao.position.set(s.x, 0.018, s.z);
      gfx.coverGroup.add(ao);

      // Matte white architectural monolith
      const block = new THREE.Mesh(assets.geo.box, assets.mat.cover);
      block.scale.set(s.w, s.h, s.d);
      block.position.set(s.x, s.h * 0.5, s.z);
      block.castShadow = true;
      block.receiveShadow = true;
      gfx.coverGroup.add(block);

      // Clean architectural top bevel cap
      const cap = new THREE.Mesh(assets.geo.box, assets.mat.coverTrim);
      cap.scale.set(s.w + 0.08, 0.10, s.d + 0.08);
      cap.position.set(s.x, s.h + 0.05, s.z);
      cap.receiveShadow = true;
      gfx.coverGroup.add(cap);

      // Subtle hairline red base marker on cover monoliths (Mirror's Edge Runner's Vision)
      const baseTrim = new THREE.Mesh(assets.geo.box, assets.mat.runnerRedStripe);
      baseTrim.scale.set(s.w + 0.04, 0.07, s.d + 0.04);
      baseTrim.position.set(s.x, 0.05, s.z);
      gfx.coverGroup.add(baseTrim);
    }
  }

  function spawnEnemy(type, x, z) {
    const pos = resolveCircleCoverCollision(x, z, type === 'boss' ? 1.3 : 0.72);
    const mesh = buildEnemyMesh(type);
    mesh.position.set(pos.x, 0, pos.z);
    gfx.entitiesGroup.add(mesh);

    const roomScale = 1 + (state.room - 1) * 0.14;
    const isBoss = type === 'boss';
    const isBruiser = type === 'bruiser';
    const isSniper = type === 'sniper';

    const maxHp = isBoss ? Math.round(18 + state.room * 4.5)
      : isBruiser ? Math.round(3 + Math.floor(state.room / 3))
      : isSniper ? 2
      : (state.room >= 4 ? 2 : 1);

    const enemy = {
      type,
      x: pos.x,
      z: pos.z,
      radius: isBoss ? 1.25 : isBruiser ? 0.78 : 0.58,
      angle: 0,
      hp: maxHp,
      maxHp,
      speed: (isBoss ? 2.6 : isBruiser ? 3.1 : isSniper ? 2.4 : 4.2) * Math.min(1.38, roomScale),
      fireCd: isBoss ? 0.65 : isSniper ? 1.05 : 0.45 + Math.random() * 0.65,
      chargeTimer: 0,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      strafeTimer: 1.2 + Math.random() * 1.4,
      burstPhase: 0,
      hitFlash: 0,
      spawnAnim: 0,
      mesh,
    };
    state.enemies.push(enemy);
    return enemy;
  }

  function spawnBullet({ owner, x, z, vx, vz, damage, bounces, pierce, isHeavy }) {
    const speed = Math.sqrt(vx * vx + vz * vz) || 1;
    const angle = Math.atan2(vx, vz);
    const isPlayer = owner === 'player';

    const group = new THREE.Group();
    group.position.set(x, 1.18, z);
    group.rotation.y = angle;

    // Elongated gleaming 3D crystal projectile core
    const core = new THREE.Mesh(
      assets.geo.octa,
      isPlayer ? assets.mat.playerBulletCore : assets.mat.enemyBulletCore
    );
    const sz = isHeavy ? 0.24 : (isPlayer ? 0.17 : 0.21);
    core.scale.set(sz, sz, sz * 2.5);
    group.add(core);

    // Glowing 3D trailing ribbon behind projectile (along -Z in local bullet space)
    const trailLen = isPlayer ? 2.4 : (isHeavy ? 3.4 : 2.9);
    const trail = new THREE.Mesh(
      assets.geo.flatPlane,
      isPlayer ? assets.mat.playerBulletTrail : assets.mat.enemyBulletTrail
    );
    trail.scale.set(isHeavy ? 0.24 : 0.16, 1, trailLen);
    trail.position.set(0, 0, -trailLen * 0.52);
    group.add(trail);

    // Subtle predicted forward hairline trajectory beam (illuminates during TIME FROZEN for enemy shots!)
    let pred = null;
    if (!isPlayer) {
      pred = new THREE.Mesh(assets.geo.flatPlane, assets.mat.enemyBulletPred);
      pred.scale.set(0.055, 1, 5.2);
      pred.position.set(0, 0, 2.75);
      pred.visible = false;
      group.add(pred);
    }

    gfx.bulletsGroup.add(group);

    const bullet = {
      owner,
      x,
      z,
      vx,
      vz,
      speed,
      damage: damage || 1,
      bounces: bounces || 0,
      pierce: pierce || 0,
      hitIds: [],
      age: 0,
      maxAge: isPlayer ? 2.4 : 6.0,
      grazed: false,
      blinkGrazed: false,
      mesh: group,
      core,
      trail,
      pred,
    };
    state.bullets.push(bullet);
    return bullet;
  }

  // Expanding flat XZ ripple ring (pooled — zero mid-combat material allocations!)
  function spawnRippleRing(x, z, colorHex, startR, endR, duration, isHex) {
    let slot = null;
    for (let i = 0; i < gfx.ripplePool.length; i++) {
      const s = gfx.ripplePool[i];
      if (!s.inUse && s.isHex === !!isHex) { slot = s; break; }
    }
    if (!slot) return;
    slot.inUse = true;
    slot.mat.color.set(colorHex);
    slot.mat.opacity = 0.72;
    slot.mesh.position.set(x, 0.06, z);
    slot.mesh.scale.set(startR, 1, startR);
    slot.mesh.visible = true;

    state.ripples.push({
      slot,
      mesh: slot.mesh,
      mat: slot.mat,
      startR,
      endR,
      age: 0,
      duration,
      spinRate: (Math.random() < 0.5 ? 1 : -1) * (1.2 + Math.random() * 1.4),
      realTime: colorHex === '#0284c7' || colorHex === '#38bdf8',
    });
  }

  // Faceted 3D Ruby-Glass Shatter Burst (InstancedMesh pooled — zero mid-combat mesh churn!)
  function spawnRubyShatter(x, z, count, isGold) {
    for (let i = 0; i < count; i++) {
      if (state.shards.length >= 200) break;
      const sx = 0.10 + Math.random() * 0.24;
      const sy = 0.14 + Math.random() * 0.34;
      const sz = 0.08 + Math.random() * 0.20;
      const ang = Math.random() * Math.PI * 2;
      const spd = (isGold ? 4.5 : 5.5) + Math.random() * (isGold ? 7.5 : 10.5);
      state.shards.push({
        isGold: !!isGold,
        x: x + (Math.random() - 0.5) * 0.75,
        y: 0.55 + Math.random() * 1.35,
        z: z + (Math.random() - 0.5) * 0.75,
        rotX: Math.random() * 6.28,
        rotY: Math.random() * 6.28,
        rotZ: Math.random() * 6.28,
        vx: Math.cos(ang) * spd,
        vy: 3.4 + Math.random() * 6.8,
        vz: Math.sin(ang) * spd,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        rz: (Math.random() - 0.5) * 14,
        age: 0,
        maxAge: isGold ? 0.65 + Math.random() * 0.35 : 1.45 + Math.random() * 0.85,
        sx, sy, sz,
      });
    }
  }

  // Sparkling Metallic Gold 3D Loot Diamonds
  function spawnGoldLoot(x, z, value) {
    const root = new THREE.Group();
    const gem = new THREE.Mesh(assets.geo.octa, assets.mat.goldLoot);
    const sz = value >= 60 ? 0.42 : 0.30;
    gem.scale.set(sz, sz * 1.45, sz);
    gem.position.y = 0.75;
    gem.castShadow = false;
    root.add(gem);

    const ao = new THREE.Mesh(assets.geo.flatDisc, assets.mat.aoDisc);
    ao.scale.set(sz * 1.5, 1, sz * 1.5);
    ao.position.y = 0.025;
    root.add(ao);

    const pos = resolveCircleCoverCollision(x, z, 0.4);
    root.position.set(pos.x, 0, pos.z);
    gfx.fxGroup.add(root);

    const ang = Math.random() * Math.PI * 2;
    const popSpd = 2.6 + Math.random() * 3.4;
    state.loots.push({
      x: pos.x,
      z: pos.z,
      vx: Math.cos(ang) * popSpd,
      vz: Math.sin(ang) * popSpd,
      value,
      age: 0,
      mesh: root,
      gem,
    });
  }

  function spawnBlinkGhost(x, z, angle) {
    const g = new THREE.Mesh(assets.geo.octa, assets.mat.ghostAfterimage);
    g.scale.set(0.45, 0.95, 0.35);
    g.position.set(x, 1.05, z);
    g.rotation.y = angle;
    gfx.fxGroup.add(g);
    state.ghosts.push({ mesh: g, age: 0, maxAge: 0.32 });
  }

  function pushFloatText(wx, wy, wz, text, color, scale) {
    state.floatTexts.push({
      wx, wy, wz,
      text,
      color: color || '#0f172a',
      scale: scale || 1.0,
      age: 0,
      maxAge: 0.95,
    });
  }

  // ===== ROOM GENERATION & PORTAL IGNITION =====
  function setPortalVisualState(open) {
    state.portalOpen = open;
    if (!gfx.portalCoreDisc) return;
    gfx.portalCoreDisc.material = open ? assets.mat.portalGoldGlow : assets.mat.portalDormant;
    gfx.portalOuterRing.material = open ? assets.mat.portalGoldRing : assets.mat.portalDormantRing;
    gfx.portalInnerRing.material = open ? assets.mat.portalGoldRing : assets.mat.portalDormantRing;
    gfx.portalHexRing.material = open ? assets.mat.portalGoldRing : assets.mat.portalDormantRing;
    gfx.portalBeam.visible = open;
    for (let i = 0; i < gfx.portalShards.length; i++) {
      gfx.portalShards[i].visible = open;
    }
    if (gfx.portalLight) {
      gfx.portalLight.intensity = open ? 3.2 : 0;
    }
  }

  function setupRoom(roomNum) {
    clearRoomEntities();
    state.room = roomNum;
    state.roomDamaged = false;
    state.portalJustOpenedTimer = 0;
    setPortalVisualState(false);

    const isBossRoom = roomNum % 3 === 0;
    const layoutIdx = isBossRoom ? (roomNum % 6 === 0 ? 5 : 2) : (roomNum - 1) % 5;
    buildRoomCovers(layoutIdx);

    // Position player cleanly at south atrium entry
    const p = state.player;
    p.x = 0;
    p.z = 11.4;
    p.vx = 0;
    p.vz = 0;
    p.angle = Math.PI;
    p.invulnTimer = 0.65;
    p.fireCd = 0.14;
    p.blinkActiveTimer = 0;
    if ((state.relics.vamp || 0) > 0 || cloudState.armorLv >= 2) {
      p.aegis = true;
    }

    // Spawn curated enemy squad (Room 1 showcases ruby hostiles immediately inside portrait gallery view)
    const spawnPoints = [
      [-4.2, -1.8], [4.4, -1.6], [0.0, -4.6], [-8.8, -5.8],
      [8.8, -5.8], [-10.8, 1.8], [10.8, 1.8], [-5.5, -10.0], [5.5, -10.0],
    ];

    if (isBossRoom) {
      spawnEnemy('boss', 0, -8.6);
      spawnEnemy('sentry', -10.2, -5.5);
      spawnEnemy('sentry', 10.2, -5.5);
      if (roomNum >= 6) spawnEnemy('sniper', 0, -12.6);
      pushToast(`BOSS ROOM ${String(roomNum).padStart(2, '0')} · SOVEREIGN`, false);
    } else {
      const total = Math.min(8, 3 + roomNum);
      for (let i = 0; i < total; i++) {
        const pt = spawnPoints[i % spawnPoints.length];
        let type = 'sentry';
        if (roomNum >= 2 && i === 1) type = 'bruiser';
        else if (roomNum >= 3 && i === 2) type = 'sniper';
        else if (roomNum >= 4 && i % 3 === 1) type = 'bruiser';
        else if (roomNum >= 5 && i % 4 === 2) type = 'sniper';
        spawnEnemy(type, pt[0], pt[1]);
      }
      if (roomNum > 1) pushToast(`ROOM ${String(roomNum).padStart(2, '0')} · ENGAGE`, false);
    }

    // Spawn crisp entry time-freeze ripple
    spawnRippleRing(p.x, p.z, '#0284c7', 0.8, 4.5, 0.55, false);
    updateHudUI();
  }

  // ===== MICRO-GOALS =====
  function assignNextGoal() {
    const builder = MICRO_GOAL_BUILDERS[state.goalIdx % MICRO_GOAL_BUILDERS.length];
    state.goal = builder(state.goalLoop);
    state.goalIdx++;
    if (state.goalIdx % MICRO_GOAL_BUILDERS.length === 0) state.goalLoop++;
    updateGoalUI();
  }

  function advanceGoal(type, amount) {
    if (!state.goal || state.goal.type !== type) return;
    state.goal.progress += amount;
    if (state.goal.progress >= state.goal.target) {
      const r = state.goal.reward;
      awardCash(r, true);
      state.score += r;
      SFX.portalIgnite();
      hapticMedium();
      pushToast(`GOAL COMPLETE · +$${r}`, true);
      assignNextGoal();
    } else {
      updateGoalUI();
    }
  }

  function updateGoalUI() {
    if (!ui || !state.goal) return;
    const pct = clamp((state.goal.progress / Math.max(1, state.goal.target)) * 100, 0, 100);
    ui.goalText.textContent = state.goal.label.split(' →')[0];
    ui.goalFill.style.width = `${pct.toFixed(1)}%`;
  }

  // ===== CASH, REWARDS & TOASTS =====
  function awardCash(rawAmount, pop) {
    const val = Math.max(1, Math.round(rawAmount * getCashMultiplier()));
    state.cash += val;
    state.runCash += val;
    state.score += val;
    if (pop && ui) {
      ui.cashRow.classList.remove('pop');
      void ui.cashRow.offsetWidth;
      ui.cashRow.classList.add('pop');
      state.cashPopTimer = 0.16;
    }
    return val;
  }

  function pushToast(text, isGold) {
    if (!ui || !ui.toastSlot) return;
    const el = document.createElement('div');
    el.className = isGold ? 'swiss-toast gold' : 'swiss-toast';
    el.textContent = text;
    ui.toastSlot.innerHTML = '';
    ui.toastSlot.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2200);
  }

  // ===== PLAYER COMBAT & BLINK DASH =====
  function findBestTarget() {
    const p = state.player;
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.hp <= 0) continue;
      const d = dist2D(p.x, p.z, e.x, e.z);
      const los = hasLineOfSight(p.x, p.z, e.x, e.z);
      const s = d + (los ? 0 : 14);
      if (s < bestScore) {
        bestScore = s;
        best = e;
      }
    }
    return best;
  }

  function firePlayerVolley(targetAngle) {
    const p = state.player;
    const tripleStacks = state.relics.triple || 0;
    const ricochetStacks = state.relics.ricochet || 0;
    const overclockStacks = state.relics.overclock || 0;

    const count = 1 + tripleStacks * 2;
    const spreadStep = 0.16;
    const boltSpeed = 28.5 * (1 + overclockStacks * 0.22);
    const bounces = ricochetStacks * 2;
    const pierce = overclockStacks;

    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) * 0.5) * spreadStep;
      const ang = targetAngle + offset;
      const sx = Math.sin(ang);
      const sz = Math.cos(ang);
      spawnBullet({
        owner: 'player',
        x: p.x + sx * 0.85,
        z: p.z + sz * 0.85,
        vx: sx * boltSpeed,
        vz: sz * boltSpeed,
        damage: 1 + (tripleStacks > 1 ? 0.35 : 0),
        bounces,
        pierce,
        isHeavy: overclockStacks > 0,
      });
    }

    p.recoil = 1.0;
    SFX.playerShot();
    hapticLight();
    if (gfx.flashLight) {
      gfx.flashLight.color.set('#fbbf24');
      gfx.flashLight.position.set(p.x, 1.5, p.z);
      gfx.flashLight.intensity = 2.6;
    }
  }

  function triggerBlinkDash() {
    if (state.phase !== 'PLAYING') return;
    dismissStartOverlay();
    SFX.unlock();

    const p = state.player;
    if (p.blinkCd > 0) return;

    // Direction: current move vector or facing direction
    let dx = state.joyDx;
    let dz = state.joyDy;
    const kVec = getKeyboardMoveVector();
    if (Math.hypot(kVec.x, kVec.z) > 0.1) {
      dx = kVec.x;
      dz = kVec.z;
    }
    const len = Math.hypot(dx, dz);
    if (len < 0.15) {
      dx = Math.sin(p.angle);
      dz = Math.cos(p.angle);
    } else {
      dx /= len;
      dz /= len;
    }

    const startX = p.x;
    const startZ = p.z;
    const dashDist = 5.8;
    const steps = 6;
    let blinkGrazes = 0;

    // Step dash cleanly while checking cover & spawning obsidian ghost afterimages
    for (let s = 1; s <= steps; s++) {
      const tx = startX + dx * (dashDist * (s / steps));
      const tz = startZ + dz * (dashDist * (s / steps));
      const resolved = resolveCircleCoverCollision(tx, tz, PLAYER_RADIUS);
      p.x = resolved.x;
      p.z = resolved.z;
      if (s === 1 || s === 3 || s === 5) {
        spawnBlinkGhost(p.x, p.z, p.angle);
      }

      // Check bullets blinked past for automatic GRAZE or BLINK+ shatter!
      for (let b = state.bullets.length - 1; b >= 0; b--) {
        const bul = state.bullets[b];
        if (bul.owner !== 'enemy') continue;
        const bd = dist2D(p.x, p.z, bul.x, bul.z);
        if ((state.relics.blink || 0) > 0 && bd < 2.6) {
          // Blink Dash Relic: shatter close crimson bullets into gold loot!
          spawnRubyShatter(bul.x, bul.z, 5, true);
          spawnGoldLoot(bul.x, bul.z, 25);
          gfx.bulletsGroup.remove(bul.mesh);
          state.bullets.splice(b, 1);
          blinkGrazes++;
        } else if (!bul.blinkGrazed && bd < 2.15) {
          bul.blinkGrazed = true;
          blinkGrazes++;
          triggerBulletGraze(bul);
        }
      }
    }

    if (blinkGrazes > 0) advanceGoal('blink_graze', blinkGrazes);

    p.blinkCd = getEffectiveBlinkCd();
    p.invulnTimer = Math.max(p.invulnTimer, 0.28);
    p.blinkActiveTimer = 0.18;
    state.actionTimeBoost = 0.16;
    state.shake = Math.max(state.shake, 0.22);

    spawnRippleRing(startX, startZ, '#0f172a', 0.6, 3.2, 0.34, false);
    spawnRippleRing(p.x, p.z, '#ef233c', 0.5, 4.0, 0.38, true);
    SFX.blink();
    hapticMedium();
    updateBlinkButtonUI();
  }

  function triggerBulletGraze(bul) {
    bul.grazed = true;
    state.grazes++;
    state.grazeCombo = Math.min(8, state.grazeCombo + 1);
    state.grazeComboTimer = GRAZE_COMBO_DECAY;

    const chronoMult = 1 + (cloudState.chronoLv - 1) * 0.20;
    const bonus = Math.round((50 + (state.grazeCombo - 1) * 15) * chronoMult);
    const paid = awardCash(bonus, true);

    // Trim Blink cooldown on skilled bullet graze!
    state.player.blinkCd = Math.max(0, state.player.blinkCd - 0.45);

    const lbl = state.grazeCombo > 1 ? `GRAZE ×${state.grazeCombo} +$${paid}!` : `GRAZE +$${paid}!`;
    pushFloatText(bul.x, 1.85, bul.z, lbl, '#ef233c', state.grazeCombo > 2 ? 1.18 : 1.0);
    spawnRubyShatter(bul.x, bul.z, 4, true);
    SFX.grazePing(state.grazeCombo);
    hapticLight();
    advanceGoal('graze', 1);
  }

  function eliminateEnemy(idx) {
    const e = state.enemies[idx];
    const isBoss = e.type === 'boss';
    const ex = e.x;
    const ez = e.z;

    gfx.entitiesGroup.remove(e.mesh);
    state.enemies.splice(idx, 1);

    state.kills++;
    cloudState.totalKills++;
    const killScore = isBoss ? 800 : e.type === 'bruiser' ? 220 : e.type === 'sniper' ? 240 : 150;
    state.score += killScore;

    // 65ms tactile hit-stop + massive glossy ruby-glass shatter!
    state.hitStopTimer = isBoss ? 0.095 : 0.065;
    state.shake = Math.max(state.shake, isBoss ? 0.65 : 0.34);
    spawnRubyShatter(ex, ez, isBoss ? 44 : 24, false);
    spawnRippleRing(ex, ez, '#ef233c', 0.6, isBoss ? 9.5 : 5.2, 0.48, false);

    if (gfx.flashLight) {
      gfx.flashLight.color.set('#ff1f40');
      gfx.flashLight.position.set(ex, 2.2, ez);
      gfx.flashLight.intensity = isBoss ? 6.5 : 4.0;
    }

    // Drop sparkling 3D gold loot diamonds
    const lootDrops = isBoss ? 10 : e.type === 'bruiser' ? 4 : 3;
    const lootVal = isBoss ? 75 : e.type === 'bruiser' ? 45 : 35;
    for (let i = 0; i < lootDrops; i++) {
      spawnGoldLoot(ex, ez, lootVal);
    }

    pushFloatText(ex, 2.2, ez, isBoss ? 'SOVEREIGN SHATTERED!' : 'SHATTER!', '#ef233c', isBoss ? 1.32 : 1.08);
    SFX.glassShatter(isBoss);
    if (isBoss) hapticHeavy();
    else hapticMedium();

    // TIME BOMB Relic: golden shockwave erases nearby crimson bullets -> $CASH!
    const tbStacks = state.relics.timebomb || 0;
    if (tbStacks > 0) {
      const bombR = 5.6 + (tbStacks - 1) * 1.8;
      spawnRippleRing(ex, ez, '#f59e0b', 0.5, bombR, 0.42, true);
      for (let b = state.bullets.length - 1; b >= 0; b--) {
        const bul = state.bullets[b];
        if (bul.owner !== 'enemy') continue;
        if (dist2D(ex, ez, bul.x, bul.z) <= bombR) {
          spawnGoldLoot(bul.x, bul.z, 25);
          spawnRubyShatter(bul.x, bul.z, 3, true);
          gfx.bulletsGroup.remove(bul.mesh);
          state.bullets.splice(b, 1);
        }
      }
    }

    advanceGoal('kill', 1);

    // Check Room Clear -> Ignite Gold Portal Exit Gate!
    if (state.enemies.length === 0 && !state.portalOpen) {
      setPortalVisualState(true);
      state.portalJustOpenedTimer = 1.6;
      spawnRippleRing(PORTAL_X, PORTAL_Z, '#f59e0b', 1.2, 10.5, 0.75, false);
      SFX.portalIgnite();
      hapticMedium();
      pushToast('ROOM CLEARED · ENTER GOLD PORTAL', true);
      if (!state.roomDamaged) advanceGoal('clean_room', 1);
    }
    updateHudUI();
  }

  function damagePlayer(sourceName) {
    const p = state.player;
    if (p.invulnTimer > 0 || state.phase !== 'PLAYING') return;

    state.roomDamaged = true;
    state.damageFlash = 1.0;
    state.shake = Math.max(state.shake, 0.55);
    state.hitStopTimer = 0.065;
    p.invulnTimer = 1.15;

    if (p.aegis) {
      p.aegis = false;
      spawnRippleRing(p.x, p.z, '#f59e0b', 0.7, 5.4, 0.44, true);
      pushFloatText(p.x, 2.2, p.z, 'AEGIS BLOCKED', '#d97706', 1.12);
      SFX.glassShatter(false);
      hapticMedium();
      updateHudUI();
      return;
    }

    p.hp = Math.max(0, p.hp - 1);
    state.grazeCombo = 0;
    spawnRippleRing(p.x, p.z, '#ef233c', 0.6, 5.2, 0.42, false);
    SFX.hitPlayer();
    hapticHeavy();

    // Clear bullets right on top of player to prevent unfair double-hit
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];
      if (b.owner === 'enemy' && dist2D(p.x, p.z, b.x, b.z) < 3.6) {
        gfx.bulletsGroup.remove(b.mesh);
        state.bullets.splice(i, 1);
      }
    }

    updateHudUI();

    if (p.hp <= 0) {
      state.causeText = `Shattered by ${sourceName} in Room ${String(state.room).padStart(2, '0')}`;
      spawnRubyShatter(p.x, p.z, 28, false);
      endRun();
    }
  }

  // ===== BETWEEN-ROOM 3-CARD RELIC DRAFT =====
  function openRelicDraftModal() {
    state.phase = 'RELIC_DRAFT';
    const clearBonus = 100 + state.room * 45;
    const paid = awardCash(clearBonus, true);
    state.score += 350;

    // Pick 3 distinct random tactical relics
    const pool = RELIC_DEFS.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    state.draftChoices = pool.slice(0, 3);

    ui.relicEyebrow.textContent = `ROOM ${String(state.room).padStart(2, '0')} CLEARED`;
    ui.relicBonusBadge.textContent = `+$${paid} CLEAR`;
    ui.relicGrid.innerHTML = '';

    for (let i = 0; i < state.draftChoices.length; i++) {
      const r = state.draftChoices[i];
      const curLv = state.relics[r.id] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'relic-card';
      btn.innerHTML =
        `<div class="relic-ico-box">${r.svg}</div>` +
        `<div class="relic-meta">` +
          `<div class="relic-name-row">` +
            `<span class="relic-idx">0${i + 1}</span>` +
            `<span class="relic-name">${escapeHtml(r.name)}</span>` +
            (curLv > 0 ? `<span class="relic-lv">LV ${curLv + 1}</span>` : '') +
          `</div>` +
          `<div class="relic-desc">${escapeHtml(r.desc)}</div>` +
        `</div>` +
        `<span class="relic-pick-tag">EQUIP</span>`;
      btn.addEventListener('click', () => selectRelic(r.id));
      ui.relicGrid.appendChild(btn);
    }

    ui.relicOverlay.classList.remove('hidden');
    SFX.portalIgnite();
    hapticMedium();
  }

  function selectRelic(id) {
    if (state.phase !== 'RELIC_DRAFT') return;
    state.relics[id] = (state.relics[id] || 0) + 1;

    if (id === 'vamp') {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 1);
      state.player.aegis = true;
    }

    ui.relicOverlay.classList.add('hidden');
    state.phase = 'PLAYING';
    SFX.click();
    hapticLight();

    const def = RELIC_DEFS.find(r => r.id === id);
    if (def) pushToast(`EQUIPPED ${def.name}`, true);

    setupRoom(state.room + 1);
  }

  // ===== RUN LIFECYCLE, CLOUD SAVE & LEADERBOARD =====
  function startNewRun(immediate) {
    const cfg = getCfg();
    state.phase = 'PLAYING';
    state.started = !!immediate;
    state.runTime = 0;
    state.score = 0;
    state.cash = Math.max(0, Math.round(Number(cfg.startingCash) || 0));
    state.runCash = 0;
    state.kills = 0;
    state.grazes = 0;
    state.grazeCombo = 0;
    state.grazeComboTimer = 0;
    state.relics = Object.create(null);
    state.timeScale = cfg.slowMoScale;
    state.targetTimeScale = cfg.slowMoScale;
    state.slowMoVisual = 1.0;
    state.hitStopTimer = 0;
    state.damageFlash = 0;
    state.shake = 0;
    state.goalIdx = 0;
    state.goalLoop = 0;

    const p = state.player;
    p.maxHp = getMaxHp();
    p.hp = p.maxHp;
    p.aegis = cloudState.armorLv >= 2;
    p.blinkCd = 0;
    p.invulnTimer = 0.6;

    if (ui) {
      ui.resultOverlay.classList.add('hidden');
      ui.relicOverlay.classList.add('hidden');
      ui.lbModal.classList.add('hidden');
      ui.shareOverlay.classList.add('hidden');
      if (immediate) ui.startOverlay.classList.add('dismissed');
      else ui.startOverlay.classList.remove('dismissed');
    }

    assignNextGoal();
    setupRoom(1);
    updateHudUI();
    updateBlinkButtonUI();
  }

  function endRun() {
    state.phase = 'RESULT';
    cloudState.bankCash += state.runCash;
    if (state.score > cloudState.bestScore) cloudState.bestScore = state.score;
    if (state.room > cloudState.bestRoom) cloudState.bestRoom = state.room;

    saveCloudState();
    submitScoreToLeaderboard(state.score);

    const rank = getRankForScore(state.score);
    ui.resRankTag.textContent = rank.name;
    ui.resBankVal.textContent = `$${cloudState.bankCash.toLocaleString()}`;
    ui.resTitle.textContent = state.room >= 4 ? 'PROTOCOL ARCHIVED' : 'RUN TERMINATED';
    ui.resCause.textContent = state.causeText || `Eliminated in Room ${String(state.room).padStart(2, '0')}`;
    ui.resRoom.textContent = String(state.room).padStart(2, '0');
    ui.resKills.textContent = String(state.kills);
    ui.resGrazes.textContent = String(state.grazes);
    ui.resScore.textContent = state.score.toLocaleString();
    ui.resBestVal.textContent = cloudState.bestScore.toLocaleString();
    ui.resLootVal.textContent = `+$${state.runCash.toLocaleString()}`;
    ui.shareBtnLbl.textContent = 'Share';

    renderUpgradeGrid();
    ui.resultOverlay.classList.remove('hidden');
  }

  function renderUpgradeGrid() {
    if (!ui || !ui.upgradeGrid) return;
    ui.upgradeGrid.innerHTML = '';
    ui.resBankVal.textContent = `$${cloudState.bankCash.toLocaleString()}`;

    for (let i = 0; i < UPGRADE_DEFS.length; i++) {
      const u = UPGRADE_DEFS[i];
      const lv = cloudState[u.key] || 1;
      const isMax = lv >= u.maxLv;
      const cost = isMax ? 0 : u.costs[lv - 1];
      const canBuy = !isMax && cloudState.bankCash >= cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'upg-btn';
      btn.disabled = !canBuy;
      btn.innerHTML =
        `<div class="upg-top">` +
          `<span class="upg-name">${u.name}</span>` +
          `<span class="upg-lv">LV ${lv}/${u.maxLv}</span>` +
        `</div>` +
        `<div class="upg-desc">${escapeHtml(u.desc(lv))}</div>` +
        `<div class="upg-cost${isMax ? ' max' : ''}">${isMax ? 'MAXED' : `UPGRADE · $${cost}`}</div>`;

      btn.addEventListener('click', () => {
        if (cloudState.bankCash < cost || lv >= u.maxLv) return;
        cloudState.bankCash -= cost;
        cloudState[u.key] = lv + 1;
        saveCloudState();
        SFX.lootChime();
        hapticMedium();
        renderUpgradeGrid();
      });
      ui.upgradeGrid.appendChild(btn);
    }
  }

  async function loadCloudAndLeaderboard() {
    try {
      const res = await window.lib?.getUserGameState?.();
      const s = res && (res.state || res);
      if (s && typeof s === 'object') {
        if (typeof s.bankCash === 'number') cloudState.bankCash = Math.max(0, Math.floor(s.bankCash));
        if (typeof s.bestScore === 'number') cloudState.bestScore = Math.max(0, Math.floor(s.bestScore));
        if (typeof s.bestRoom === 'number') cloudState.bestRoom = Math.max(1, Math.floor(s.bestRoom));
        if (typeof s.totalKills === 'number') cloudState.totalKills = Math.max(0, Math.floor(s.totalKills));
        if (typeof s.armorLv === 'number') cloudState.armorLv = clamp(Math.floor(s.armorLv), 1, 5);
        if (typeof s.blinkLv === 'number') cloudState.blinkLv = clamp(Math.floor(s.blinkLv), 1, 5);
        if (typeof s.magnetLv === 'number') cloudState.magnetLv = clamp(Math.floor(s.magnetLv), 1, 5);
        if (typeof s.chronoLv === 'number') cloudState.chronoLv = clamp(Math.floor(s.chronoLv), 1, 5);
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
        bestRoom: cloudState.bestRoom,
        totalKills: cloudState.totalKills,
        armorLv: cloudState.armorLv,
        blinkLv: cloudState.blinkLv,
        magnetLv: cloudState.magnetLv,
        chronoLv: cloudState.chronoLv,
        soundOn: cloudState.soundOn,
      });
    } catch (_) {}
  }

  async function submitScoreToLeaderboard(score) {
    try {
      if (score > 0) await window.lib?.addPlayerScoreToLeaderboard?.(score);
    } catch (_) {}
    await refreshGlobalLeaderboard();
  }

  async function refreshGlobalLeaderboard() {
    try {
      const res = await window.lib?.getTopNEntriesFromLeaderboard?.(5);
      const list = Array.isArray(res) ? res : (res && Array.isArray(res.entries) ? res.entries : null);
      if (list && list.length > 0) {
        state.globalLeaderboard = list.slice(0, 5).map((e, idx) => ({
          name: e.username || e.playerName || e.name || `AGENT 0${idx + 1}`,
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

  // ===== HIGH-DPI SWISS ARCHITECTURAL SHARE CARD =====
  function generateShareCardDataUrl() {
    const W = 720;
    const H = 900;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');

    // Pure Swiss paper background
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, W, H);

    // Outer jet-black architectural border
    g.strokeStyle = '#0f172a';
    g.lineWidth = 10;
    g.strokeRect(22, 22, W - 44, H - 44);

    // Signal-red editorial stripe
    g.fillStyle = '#ef233c';
    g.fillRect(46, 52, 72, 8);

    // Swiss Masthead
    g.fillStyle = '#0f172a';
    g.font = '900 18px "Helvetica Neue", Inter, sans-serif';
    g.fillText('ARCHIVE DOSSIER // BULLET-TIME REPORT', 46, 86);

    g.font = '900 62px "Helvetica Neue", Inter, sans-serif';
    g.fillText('TIME', 44, 152);
    g.fillStyle = '#ef233c';
    g.fillText('LOOTER', 214, 152);

    // Live 3D WebGL Arena Capture Frame
    g.save();
    g.fillStyle = '#e8eef6';
    g.fillRect(46, 178, W - 92, 360);
    try {
      renderFrame();
      const src = ui.canvas;
      if (src && src.width > 0 && src.height > 0) {
        const sAsp = src.width / src.height;
        const dW = W - 92;
        const dH = 360;
        const dAsp = dW / dH;
        let sx = 0, sy = 0, sw = src.width, sh = src.height;
        if (sAsp > dAsp) {
          sw = src.height * dAsp;
          sx = (src.width - sw) * 0.5;
        } else {
          sh = src.width / dAsp;
          sy = (src.height - sh) * 0.5;
        }
        g.drawImage(src, sx, sy, sw, sh, 46, 178, dW, dH);
      }
    } catch (_) {}
    g.strokeStyle = '#0f172a';
    g.lineWidth = 4;
    g.strokeRect(46, 178, W - 92, 360);
    g.restore();

    // Rank Pill
    const rank = getRankForScore(state.score);
    g.fillStyle = '#ef233c';
    g.fillRect(46, 560, 210, 38);
    g.fillStyle = '#ffffff';
    g.font = '900 18px "Helvetica Neue", Inter, sans-serif';
    g.fillText(rank.name, 62, 586);

    // 4-Column Swiss Telemetry Grid
    const stats = [
      ['ROOM', String(state.room).padStart(2, '0')],
      ['SHATTERS', String(state.kills)],
      ['GRAZES', String(state.grazes)],
      ['SCORE', state.score.toLocaleString()],
    ];
    const cellW = (W - 92 - 30) / 4;
    for (let i = 0; i < stats.length; i++) {
      const x = 46 + i * (cellW + 10);
      const y = 622;
      g.fillStyle = i === 3 ? '#0f172a' : '#f8fafc';
      g.fillRect(x, y, cellW, 114);
      g.strokeStyle = '#0f172a';
      g.lineWidth = 3;
      g.strokeRect(x, y, cellW, 114);

      g.fillStyle = i === 3 ? '#cbd5e1' : '#64748b';
      g.font = '800 15px "Helvetica Neue", Inter, sans-serif';
      g.fillText(stats[i][0], x + 14, y + 34);

      g.fillStyle = i === 3 ? '#ffffff' : '#0f172a';
      g.font = '900 34px "Helvetica Neue", Inter, sans-serif';
      g.fillText(stats[i][1], x + 14, y + 86);
    }

    // Footer tagline
    g.fillStyle = '#0f172a';
    g.fillRect(46, 768, W - 92, 3);
    g.font = '900 20px "Helvetica Neue", Inter, sans-serif';
    g.fillText('TIME ONLY MOVES WHEN YOU MOVE', 46, 814);
    g.fillStyle = '#64748b';
    g.font = '800 16px "Helvetica Neue", Inter, sans-serif';
    g.fillText(`RUN LOOT $${state.runCash.toLocaleString()} · BEST ${cloudState.bestScore.toLocaleString()}`, 46, 844);

    return c.toDataURL('image/png');
  }

  // ===== HUD & UI SYNC =====
  function syncSoundIcon() {
    if (!ui) return;
    if (cloudState.soundOn) {
      ui.soundOnSvg.classList.remove('hidden');
      ui.soundOffSvg.classList.add('hidden');
    } else {
      ui.soundOnSvg.classList.add('hidden');
      ui.soundOffSvg.classList.remove('hidden');
    }
  }

  const hudCache = {
    room: '',
    hostile: '',
    portalOpen: null,
    cash: '',
    grazeVis: null,
    grazeTxt: '',
    hpSig: '',
    relicSig: '',
    relicVis: null,
    frozen: null,
    timeRate: '',
    bossVis: null,
    bossName: '',
    bossPct: '',
    blinkOff: '',
    blinkReady: null,
    blinkSub: '',
  };

  function updateHudUI() {
    if (!ui) return;
    const p = state.player;
    const roomStr = `ROOM ${String(state.room).padStart(2, '0')}`;
    if (roomStr !== hudCache.room) { hudCache.room = roomStr; ui.roomVal.textContent = roomStr; }

    const hStr = state.portalOpen ? 'EXIT OPEN' : `${String(state.enemies.length).padStart(2, '0')} HOSTILES`;
    if (hStr !== hudCache.hostile) { hudCache.hostile = hStr; ui.hostileVal.textContent = hStr; }
    if (state.portalOpen !== hudCache.portalOpen) {
      hudCache.portalOpen = state.portalOpen;
      ui.hostileVal.classList.toggle('clear', state.portalOpen);
    }

    const cashStr = `$${state.cash.toLocaleString()}`;
    if (cashStr !== hudCache.cash) { hudCache.cash = cashStr; ui.cashVal.textContent = cashStr; }

    const showGraze = state.grazeCombo >= 2 && state.grazeComboTimer > 0;
    if (showGraze !== hudCache.grazeVis) { hudCache.grazeVis = showGraze; ui.grazeBadge.classList.toggle('hidden', !showGraze); }
    if (showGraze) {
      const gTxt = `×${state.grazeCombo} GRAZE`;
      if (gTxt !== hudCache.grazeTxt) { hudCache.grazeTxt = gTxt; ui.grazeBadge.textContent = gTxt; }
    }

    // Ruby HP Diamonds (+ optional Gold Aegis Diamond) — cached!
    const hpSig = `${p.hp}/${p.maxHp}/${p.aegis ? 1 : 0}`;
    if (hpSig !== hudCache.hpSig) {
      hudCache.hpSig = hpSig;
      let hpHtml = '';
      for (let i = 0; i < p.maxHp; i++) {
        const filled = i < p.hp;
        hpHtml +=
          `<svg class="hp-diamond${filled ? '' : ' lost'}" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">` +
            `<polygon points="12,2 22,12 12,22 2,12" fill="${filled ? '#ef233c' : '#ffffff'}" stroke="#0f172a" stroke-width="2.2" />` +
            (filled ? '<polygon points="12,5.5 16.5,12 12,15 7.5,12" fill="#ff8fa3" opacity="0.7" />' : '') +
          `</svg>`;
      }
      if (p.aegis) {
        hpHtml +=
          `<svg class="hp-diamond aegis" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">` +
            `<polygon points="12,2 22,12 12,22 2,12" fill="#f59e0b" stroke="#0f172a" stroke-width="2.2" />` +
            `<polygon points="12,6 16,12 12,18 8,12" fill="#fef08a" />` +
          `</svg>`;
      }
      ui.hpRow.innerHTML = hpHtml;
    }

    // Active Relic Pips — cached!
    const relicKeys = Object.keys(state.relics);
    const hasRelics = relicKeys.length > 0;
    if (hasRelics !== hudCache.relicVis) {
      hudCache.relicVis = hasRelics;
      ui.relicStrip.classList.toggle('hidden', !hasRelics);
    }
    if (hasRelics) {
      const rSig = relicKeys.map(k => `${k}:${state.relics[k]}`).join(',');
      if (rSig !== hudCache.relicSig) {
        hudCache.relicSig = rSig;
        let rHtml = '';
        for (let i = 0; i < relicKeys.length; i++) {
          const k = relicKeys[i];
          const def = RELIC_DEFS.find(d => d.id === k);
          if (!def) continue;
          const lv = state.relics[k];
          rHtml += `<span class="relic-pip">${def.short}${lv > 1 ? `<b>×${lv}</b>` : ''}</span>`;
        }
        ui.relicStrip.innerHTML = rHtml;
      }
    }

    // Live TIME FROZEN / FLOWING Hairline Indicator
    const isFrozen = state.timeScale < 0.24;
    if (isFrozen !== hudCache.frozen) {
      hudCache.frozen = isFrozen;
      ui.timePill.classList.toggle('frozen', isFrozen);
      ui.timePill.classList.toggle('flowing', !isFrozen);
      ui.timeLbl.textContent = isFrozen ? 'Slow time' : 'Moving';
    }
    const rateStr = `${state.timeScale.toFixed(2)}×`;
    if (rateStr !== hudCache.timeRate) { hudCache.timeRate = rateStr; ui.timeRate.textContent = rateStr; }

    // Boss HP Bar
    const boss = state.enemies.find(e => e.type === 'boss');
    const hasBoss = Boolean(boss);
    if (hasBoss !== hudCache.bossVis) { hudCache.bossVis = hasBoss; ui.bossStrip.classList.toggle('hidden', !hasBoss); }
    if (boss) {
      const pct = clamp((boss.hp / Math.max(1, boss.maxHp)) * 100, 0, 100);
      const bName = `SOVEREIGN · ROOM ${String(state.room).padStart(2, '0')}`;
      if (bName !== hudCache.bossName) { hudCache.bossName = bName; ui.bossName.textContent = bName; }
      const bPct = `${pct.toFixed(1)}%`;
      if (bPct !== hudCache.bossPct) {
        hudCache.bossPct = bPct;
        ui.bossHpNum.textContent = `${Math.ceil(pct)}%`;
        ui.bossFill.style.width = bPct;
      }
    }
  }

  function updateBlinkButtonUI() {
    if (!ui) return;
    const p = state.player;
    const maxCd = getEffectiveBlinkCd();
    const frac = clamp(1 - p.blinkCd / Math.max(0.1, maxCd), 0, 1);
    const offset = (BLINK_RING_CIRC * (1 - frac)).toFixed(2);
    if (offset !== hudCache.blinkOff) { hudCache.blinkOff = offset; ui.blinkRingArc.style.strokeDashoffset = offset; }
    const ready = p.blinkCd <= 0.02;
    if (ready !== hudCache.blinkReady) {
      hudCache.blinkReady = ready;
      ui.blinkBtn.classList.toggle('ready', ready);
      ui.blinkBtn.classList.toggle('cooling', !ready);
    }
    const sub = ready ? 'READY' : `${p.blinkCd.toFixed(1)}S`;
    if (sub !== hudCache.blinkSub) { hudCache.blinkSub = sub; ui.blinkSub.textContent = sub; }
  }

  // ===== INPUT HANDLING (FLOATING DRAG JOYSTICK + WASD/ARROWS + SPACE BLINK) =====
  function dismissStartOverlay() {
    if (!state.started) {
      state.started = true;
      if (ui && ui.startOverlay) ui.startOverlay.classList.add('dismissed');
    }
  }

  function getKeyboardMoveVector() {
    let x = 0;
    let z = 0;
    if (state.keys['KeyW'] || state.keys['ArrowUp']) z -= 1;
    if (state.keys['KeyS'] || state.keys['ArrowDown']) z += 1;
    if (state.keys['KeyA'] || state.keys['ArrowLeft']) x -= 1;
    if (state.keys['KeyD'] || state.keys['ArrowRight']) x += 1;
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    return { x, z };
  }

  function bindInputEvents() {
    const canvas = ui.canvas;

    canvas.addEventListener('pointerdown', e => {
      if (state.phase !== 'PLAYING') return;
      SFX.unlock();
      dismissStartOverlay();
      if (state.pointerActive) return;
      state.pointerActive = true;
      state.pointerId = e.pointerId;
      state.joyOriginX = e.clientX;
      state.joyOriginY = e.clientY;
      state.joyCurrX = e.clientX;
      state.joyCurrY = e.clientY;
      state.joyDx = 0;
      state.joyDy = 0;
      state.joyMoved = false;
      state.joyDownTime = performance.now();
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    canvas.addEventListener('pointermove', e => {
      if (!state.pointerActive || e.pointerId !== state.pointerId) return;
      state.joyCurrX = e.clientX;
      state.joyCurrY = e.clientY;
      const maxR = 54;
      const dx = e.clientX - state.joyOriginX;
      const dy = e.clientY - state.joyOriginY;
      const d = Math.hypot(dx, dy);
      if (d > 6) state.joyMoved = true;
      const clamped = Math.min(d, maxR);
      if (d > 0.001) {
        state.joyDx = (dx / d) * (clamped / maxR);
        state.joyDy = (dy / d) * (clamped / maxR);
      } else {
        state.joyDx = 0;
        state.joyDy = 0;
      }
    });

    const endPointer = e => {
      if (!state.pointerActive || (e && e.pointerId !== state.pointerId)) return;
      // Quick tap fires a surgical snap-shot impulse
      const elapsed = performance.now() - state.joyDownTime;
      if (!state.joyMoved && elapsed < 260 && state.phase === 'PLAYING') {
        state.actionTimeBoost = 0.14;
        const tgt = findBestTarget();
        if (tgt && state.player.fireCd <= 0.12) {
          const ang = Math.atan2(tgt.x - state.player.x, tgt.z - state.player.z);
          state.player.angle = ang;
          firePlayerVolley(ang);
          state.player.fireCd = getFireInterval();
        }
      }
      state.pointerActive = false;
      state.pointerId = null;
      state.joyDx = 0;
      state.joyDy = 0;
    };

    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);

    window.addEventListener('keydown', e => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      SFX.unlock();
      state.keys[e.code] = true;

      if (state.phase === 'PLAYING') {
        if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
          dismissStartOverlay();
        }
        if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
          triggerBlinkDash();
        }
      } else if (state.phase === 'RELIC_DRAFT') {
        if (e.code === 'Digit1' && state.draftChoices[0]) selectRelic(state.draftChoices[0].id);
        if (e.code === 'Digit2' && state.draftChoices[1]) selectRelic(state.draftChoices[1].id);
        if (e.code === 'Digit3' && state.draftChoices[2]) selectRelic(state.draftChoices[2].id);
      }
    });

    window.addEventListener('keyup', e => {
      state.keys[e.code] = false;
    });

    window.addEventListener('blur', () => {
      state.keys = Object.create(null);
      state.pointerActive = false;
      state.joyDx = 0;
      state.joyDy = 0;
    });

    window.addEventListener('resize', resizeViewport);

    // HUD Buttons
    ui.blinkBtn.addEventListener('click', e => {
      e.stopPropagation();
      triggerBlinkDash();
    });

    ui.soundBtn.addEventListener('click', e => {
      e.stopPropagation();
      SFX.setMuted(cloudState.soundOn);
      syncSoundIcon();
      saveCloudState();
      if (cloudState.soundOn) {
        SFX.unlock();
        SFX.click();
      }
    });

    ui.trophyBtn.addEventListener('click', e => {
      e.stopPropagation();
      SFX.unlock();
      SFX.click();
      renderLbModal();
      ui.lbModal.classList.remove('hidden');
      refreshGlobalLeaderboard();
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
            title: `TIME LOOTER · ROOM ${String(state.room).padStart(2, '0')}`.slice(0, 48),
            description: `${rank.name} · ${state.kills} Shatters · ${state.grazes} Grazes · Score ${state.score.toLocaleString()}`,
            text: `I reached Room ${state.room} as ${rank.name} with ${state.kills} ruby shatters & ${state.grazes} bullet grazes in TIME LOOTER!`,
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

  // ===== MAIN SIMULATION STEP (SUPERHOT BULLET-TIME PHYSICS) =====
  function stepSimulation(rawDt) {
    const dt = clamp(rawDt, 0.001, 0.05);
    state.time += dt;

    if (state.damageFlash > 0) state.damageFlash = Math.max(0, state.damageFlash - dt * 3.2);
    if (state.shake > 0) state.shake *= Math.pow(0.015, dt);
    if (state.portalJustOpenedTimer > 0) state.portalJustOpenedTimer = Math.max(0, state.portalJustOpenedTimer - dt);
    if (gfx.flashLight && gfx.flashLight.intensity > 0.01) {
      gfx.flashLight.intensity *= Math.pow(0.002, dt);
    }

    if (state.cashPopTimer > 0) {
      state.cashPopTimer -= dt;
      if (state.cashPopTimer <= 0 && ui) ui.cashRow.classList.remove('pop');
    }

    // 65ms tactile hit-stop on crystal shatter
    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
      return;
    }

    const cfg = getCfg();
    const slowBase = clamp(cfg.slowMoScale, 0.02, 0.16);
    const p = state.player;

    // 1. Compute live player movement input & SUPERHOT TIME SCALE
    let moveX = state.joyDx;
    let moveZ = state.joyDy;
    const kb = getKeyboardMoveVector();
    if (Math.hypot(kb.x, kb.z) > 0.05) {
      moveX = kb.x;
      moveZ = kb.z;
    }
    const moveMag = clamp(Math.hypot(moveX, moveZ), 0, 1);

    if (state.actionTimeBoost > 0) {
      state.actionTimeBoost = Math.max(0, state.actionTimeBoost - dt);
    }

    if (state.phase === 'PLAYING') {
      if (!state.started) {
        // Live gallery preview slowly breathing in bullet-time
        state.targetTimeScale = 0.08;
      } else if (moveMag > 0.08) {
        state.targetTimeScale = clamp(0.28 + moveMag * 0.72, 0.28, 1.0);
      } else if (state.actionTimeBoost > 0) {
        state.targetTimeScale = 0.72;
      } else {
        state.targetTimeScale = slowBase;
      }
    } else {
      state.targetTimeScale = slowBase;
    }

    const prevFrozen = state.timeScale < 0.24;
    const smoothRate = state.targetTimeScale > state.timeScale ? 18.0 : 12.5;
    state.timeScale = lerp(state.timeScale, state.targetTimeScale, clamp(dt * smoothRate, 0, 1));
    const nowFrozen = state.timeScale < 0.24;

    if (state.started && state.phase === 'PLAYING' && prevFrozen !== nowFrozen) {
      SFX.timeShift(nowFrozen);
      if (nowFrozen) {
        spawnRippleRing(p.x, p.z, '#0284c7', 0.65, 6.2, 0.62, false);
      }
    }

    // Visual slow-mo factor (1.0 when frozen, 0.0 when flowing)
    const targetSlowVis = clamp(1 - (state.timeScale - slowBase) / Math.max(0.05, 0.85 - slowBase), 0, 1);
    state.slowMoVisual = lerp(state.slowMoVisual, targetSlowVis, clamp(dt * 10, 0, 1));

    // Periodic subtle ice-blue time-freeze ripples around player while frozen
    if (state.phase === 'PLAYING' && nowFrozen && state.started) {
      state.rippleSpawnAccum += dt;
      if (state.rippleSpawnAccum >= 0.92) {
        state.rippleSpawnAccum = 0;
        spawnRippleRing(p.x, p.z, '#38bdf8', 0.75, 5.2, 0.82, false);
      }
    } else {
      state.rippleSpawnAccum = 0.5;
    }

    SFX.updatePulse(dt, state.timeScale, state.phase === 'PLAYING' && state.started);

    const simDt = dt * state.timeScale;

    if (state.phase === 'PLAYING') {
      if (state.started) state.runTime += simDt;

      // 2. Player Movement, Aiming & Auto-Fire
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.blinkCd > 0) p.blinkCd = Math.max(0, p.blinkCd - dt * (0.45 + state.timeScale * 0.55));
      if (p.blinkActiveTimer > 0) p.blinkActiveTimer = Math.max(0, p.blinkActiveTimer - dt);
      if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 7.5);
      if (state.grazeComboTimer > 0) {
        state.grazeComboTimer -= simDt;
        if (state.grazeComboTimer <= 0) state.grazeCombo = 0;
      }

      if (state.started && moveMag > 0.05) {
        const vx = moveX * PLAYER_SPEED;
        const vz = moveZ * PLAYER_SPEED;
        p.vx = vx;
        p.vz = vz;
        const nextPos = resolveCircleCoverCollision(p.x + vx * dt, p.z + vz * dt, PLAYER_RADIUS);
        p.x = nextPos.x;
        p.z = nextPos.z;
        p.stridePhase += dt * moveMag * 12.5;
      } else {
        p.vx = 0;
        p.vz = 0;
      }

      const target = findBestTarget();
      if (target) {
        const desiredAngle = Math.atan2(target.x - p.x, target.z - p.z);
        p.angle = lerpAngle(p.angle, desiredAngle, clamp(dt * 16, 0, 1));

        // Update crisp aim sight line
        if (gfx.aimSightMesh) {
          const d = dist2D(p.x, p.z, target.x, target.z);
          const los = hasLineOfSight(p.x, p.z, target.x, target.z);
          gfx.aimSightMesh.visible = los && d < 26;
          if (gfx.aimSightMesh.visible) {
            const mx = (p.x + target.x) * 0.5;
            const mz = (p.z + target.z) * 0.5;
            gfx.aimSightMesh.position.set(mx, 1.12, mz);
            gfx.aimSightMesh.rotation.y = desiredAngle;
            gfx.aimSightMesh.scale.set(0.035, 0.02, Math.max(0.5, d - 1.2));
          }
        }

        // Auto-fire sleek obsidian-gold tactical bolts while moving with line-of-sight
        p.fireCd = Math.max(0, p.fireCd - simDt);
        if (state.started && moveMag > 0.1 && p.fireCd <= 0 && hasLineOfSight(p.x, p.z, target.x, target.z)) {
          firePlayerVolley(desiredAngle);
          p.fireCd = getFireInterval();
        }
      } else {
        if (gfx.aimSightMesh) gfx.aimSightMesh.visible = false;
        if (moveMag > 0.1) {
          p.angle = lerpAngle(p.angle, Math.atan2(moveX, moveZ), clamp(dt * 12, 0, 1));
        }
      }

      // Check stepping into ignited Gold Portal Exit Gate!
      if (state.portalOpen && dist2D(p.x, p.z, PORTAL_X, PORTAL_Z) < PORTAL_RADIUS - 0.15) {
        openRelicDraftModal();
        return;
      }

      // 3. Ruby-Crystal Enemies AI & Weapons (scaled by simDt!)
      const enemySpdMult = clamp(cfg.enemySpeed, 0.5, 1.8);
      const bulletSpdMult = clamp(cfg.bulletSpeed, 0.5, 1.8);

      for (let i = 0; i < state.enemies.length; i++) {
        const e = state.enemies[i];
        e.spawnAnim = Math.min(1, e.spawnAnim + dt * 2.8);
        if (e.hitFlash > 0) {
          e.hitFlash -= dt;
          const useFlash = e.hitFlash > 0;
          const mat = useFlash ? assets.mat.rubyHitFlash : e.mesh.userData.baseMat;
          const list = e.mesh.userData.hitMeshes;
          for (let m = 0; m < list.length; m++) list[m].material = mat;
        }

        const dx = p.x - e.x;
        const dz = p.z - e.z;
        const d = Math.hypot(dx, dz) || 1;
        const toPlayerAng = Math.atan2(dx, dz);
        e.angle = lerpAngle(e.angle, toPlayerAng, clamp(simDt * 8.5, 0, 1));

        e.strafeTimer -= simDt;
        if (e.strafeTimer <= 0) {
          e.strafeDir *= -1;
          e.strafeTimer = 1.2 + Math.random() * 1.4;
        }

        // Preferred engagement range
        const prefDist = e.type === 'sniper' ? 14.0 : e.type === 'bruiser' ? 7.5 : e.type === 'boss' ? 9.2 : 9.8;
        let mvX = 0;
        let mvZ = 0;
        if (d > prefDist + 1.5) {
          mvX = dx / d;
          mvZ = dz / d;
        } else if (d < prefDist - 2.2) {
          mvX = -dx / d;
          mvZ = -dz / d;
        } else {
          // Tactical flank strafe
          mvX = (-dz / d) * e.strafeDir * 0.72;
          mvZ = (dx / d) * e.strafeDir * 0.72;
        }

        // Enemy-to-enemy separation
        for (let j = 0; j < state.enemies.length; j++) {
          if (i === j) continue;
          const o = state.enemies[j];
          const sx = e.x - o.x;
          const sz = e.z - o.z;
          const sd = Math.hypot(sx, sz);
          const minSep = e.radius + o.radius + 0.8;
          if (sd > 0.001 && sd < minSep) {
            mvX += (sx / sd) * 1.4;
            mvZ += (sz / sd) * 1.4;
          }
        }

        const mLen = Math.hypot(mvX, mvZ);
        if (mLen > 0.05 && state.started) {
          const stepSpd = e.speed * enemySpdMult;
          const next = resolveCircleCoverCollision(
            e.x + (mvX / mLen) * stepSpd * simDt,
            e.z + (mvZ / mLen) * stepSpd * simDt,
            e.radius
          );
          e.x = next.x;
          e.z = next.z;
        }

        // Enemy Attacks
        if (state.started && e.spawnAnim >= 0.95) {
          const los = hasLineOfSight(e.x, e.z, p.x, p.z);
          e.fireCd -= simDt;

          // Sniper Prism targeting laser telegraph!
          const laser = e.mesh.userData.laserMesh;
          if (e.type === 'sniper' && laser) {
            if (los && e.fireCd < 0.85 && e.fireCd > 0) {
              laser.visible = true;
              const beamLen = Math.min(26, d);
              laser.scale.set(0.05 + (0.85 - e.fireCd) * 0.05, 0.05, beamLen);
              laser.position.set(0.28, 1.56, 0.7 + beamLen * 0.5);
            } else {
              laser.visible = false;
            }
          }

          if (e.fireCd <= 0 && (los || e.type === 'boss')) {
            const bSpd = bulletSpdMult;
            if (e.type === 'boss') {
              e.burstPhase = (e.burstPhase + 1) % 3;
              if (e.burstPhase === 0) {
                // Radial 10-bullet crimson crown ring!
                const ringN = 10;
                const baseA = toPlayerAng + e.burstPhase * 0.25;
                for (let k = 0; k < ringN; k++) {
                  const a = baseA + (k / ringN) * Math.PI * 2;
                  spawnBullet({
                    owner: 'enemy',
                    x: e.x + Math.sin(a) * 1.35,
                    z: e.z + Math.cos(a) * 1.35,
                    vx: Math.sin(a) * 10.2 * bSpd,
                    vz: Math.cos(a) * 10.2 * bSpd,
                    isHeavy: true,
                  });
                }
              } else {
                // Aimed 7-shot crimson wave fan!
                for (let k = -3; k <= 3; k++) {
                  const a = toPlayerAng + k * 0.16;
                  spawnBullet({
                    owner: 'enemy',
                    x: e.x + Math.sin(a) * 1.3,
                    z: e.z + Math.cos(a) * 1.3,
                    vx: Math.sin(a) * 11.4 * bSpd,
                    vz: Math.cos(a) * 11.4 * bSpd,
                    isHeavy: k === 0,
                  });
                }
              }
              SFX.enemyShot(state.timeScale, true);
              e.fireCd = 1.45;
            } else if (e.type === 'bruiser') {
              // Iconic 5-bullet ruby shotgun fan!
              for (let k = -2; k <= 2; k++) {
                const a = toPlayerAng + k * 0.17;
                spawnBullet({
                  owner: 'enemy',
                  x: e.x + Math.sin(a) * 0.9,
                  z: e.z + Math.cos(a) * 0.9,
                  vx: Math.sin(a) * 10.5 * bSpd,
                  vz: Math.cos(a) * 10.5 * bSpd,
                  isHeavy: true,
                });
              }
              SFX.enemyShot(state.timeScale, true);
              e.fireCd = 1.85;
            } else if (e.type === 'sniper') {
              // Blazing hyper-velocity sniper lance
              spawnBullet({
                owner: 'enemy',
                x: e.x + Math.sin(toPlayerAng) * 1.1,
                z: e.z + Math.cos(toPlayerAng) * 1.1,
                vx: Math.sin(toPlayerAng) * 19.5 * bSpd,
                vz: Math.cos(toPlayerAng) * 19.5 * bSpd,
                isHeavy: true,
              });
              SFX.enemyShot(state.timeScale, true);
              e.fireCd = 2.05;
            } else {
              // Sentry crisp aimed crimson bolt
              spawnBullet({
                owner: 'enemy',
                x: e.x + Math.sin(toPlayerAng) * 0.82,
                z: e.z + Math.cos(toPlayerAng) * 0.82,
                vx: Math.sin(toPlayerAng) * 11.6 * bSpd,
                vz: Math.cos(toPlayerAng) * 11.6 * bSpd,
                isHeavy: false,
              });
              SFX.enemyShot(state.timeScale, false);
              e.fireCd = 1.38 + Math.random() * 0.35;
            }
          }
        }
      }

      // 4. Bullets Update (Suspended in Mid-Air during Ultra-Slow-Mo!)
      const showPred = state.slowMoVisual > 0.38;
      for (let i = state.bullets.length - 1; i >= 0; i--) {
        const b = state.bullets[i];
        // Player bolts move slightly faster relative to ultra-slow-mo so snap shots feel awesome
        const bDt = b.owner === 'player' ? dt * Math.max(0.32, state.timeScale) : simDt;
        b.age += bDt;
        if (b.age >= b.maxAge) {
          gfx.bulletsGroup.remove(b.mesh);
          state.bullets.splice(i, 1);
          continue;
        }

        const nx = b.x + b.vx * bDt;
        const nz = b.z + b.vz * bDt;

        // Check Arena Perimeter Wall Bounce / Despawn
        let bounced = false;
        let hitWall = false;
        if (Math.abs(nx) > ARENA_HALF - 0.25) {
          if (b.bounces > 0) {
            b.vx = -b.vx;
            b.bounces--;
            b.damage *= 1.25;
            bounced = true;
          } else {
            hitWall = true;
          }
        }
        if (Math.abs(nz) > ARENA_HALF - 0.25) {
          if (b.bounces > 0) {
            b.vz = -b.vz;
            b.bounces--;
            b.damage *= 1.25;
            bounced = true;
          } else {
            hitWall = true;
          }
        }

        // Check Cover Monolith Hit / Ricochet
        if (!hitWall && !bounced) {
          const hitC = pointHitsCover(nx, nz, 0.16);
          if (hitC) {
            if (b.bounces > 0) {
              const prevInX = b.x >= hitC.x - hitC.w * 0.5 - 0.16 && b.x <= hitC.x + hitC.w * 0.5 + 0.16;
              if (prevInX) b.vz = -b.vz;
              else b.vx = -b.vx;
              b.bounces--;
              b.damage *= 1.25;
              bounced = true;
            } else {
              hitWall = true;
            }
          }
        }

        if (bounced) {
          SFX.ricochet();
          spawnRubyShatter(b.x, b.z, 3, true);
        } else if (hitWall) {
          spawnRubyShatter(nx, nz, 3, b.owner === 'player');
          gfx.bulletsGroup.remove(b.mesh);
          state.bullets.splice(i, 1);
          continue;
        } else {
          b.x = nx;
          b.z = nz;
        }

        // Update bullet mesh transform
        b.mesh.position.set(b.x, 1.18, b.z);
        b.mesh.rotation.y = Math.atan2(b.vx, b.vz);
        if (b.pred) {
          b.pred.visible = showPred;
        }

        // Bullet-Entity Collisions
        if (b.owner === 'player') {
          let consumed = false;
          for (let j = state.enemies.length - 1; j >= 0; j--) {
            const e = state.enemies[j];
            if (b.hitIds.indexOf(e) !== -1) continue;
            if (dist2D(b.x, b.z, e.x, e.z) <= e.radius + 0.36) {
              e.hp -= b.damage;
              e.hitFlash = 0.11;
              b.hitIds.push(e);
              if (e.hp <= 0) {
                eliminateEnemy(j);
              } else {
                spawnRubyShatter(b.x, b.z, 5, false);
                SFX.ricochet();
                hapticLight();
              }
              if (b.pierce > 0) {
                b.pierce--;
              } else {
                consumed = true;
                break;
              }
            }
          }
          if (consumed) {
            gfx.bulletsGroup.remove(b.mesh);
            state.bullets.splice(i, 1);
            continue;
          }
        } else {
          // Enemy crimson bullet vs Player (HIT or GRAZE!)
          const dP = dist2D(b.x, b.z, p.x, p.z);
          if (dP <= BULLET_HIT_RADIUS) {
            gfx.bulletsGroup.remove(b.mesh);
            state.bullets.splice(i, 1);
            damagePlayer('Ruby Bolt');
            continue;
          } else if (!b.grazed && dP <= GRAZE_RADIUS && state.started) {
            triggerBulletGraze(b);
          }
        }
      }

      // 5. Sparkling 3D Gold Loot Crystals (Magnet Pull + Collection)
      const magR = getMagnetRadius();
      for (let i = state.loots.length - 1; i >= 0; i--) {
        const l = state.loots[i];
        l.age += dt;
        l.vx *= Math.pow(0.05, dt);
        l.vz *= Math.pow(0.05, dt);

        const dP = dist2D(l.x, l.z, p.x, p.z);
        if (dP < magR) {
          const pull = (1 - dP / magR) * 18.0 + 7.5;
          l.vx += ((p.x - l.x) / Math.max(0.05, dP)) * pull * dt * 8.0;
          l.vz += ((p.z - l.z) / Math.max(0.05, dP)) * pull * dt * 8.0;
        }

        const next = resolveCircleCoverCollision(l.x + l.vx * dt, l.z + l.vz * dt, 0.32);
        l.x = next.x;
        l.z = next.z;
        l.mesh.position.set(l.x, 0, l.z);
        l.gem.rotation.y += dt * 3.4;
        l.gem.position.y = 0.72 + Math.sin(l.age * 4.5 + i) * 0.14;

        if (dP < 1.05) {
          const paid = awardCash(l.value, true);
          advanceGoal('loot', paid);
          pushFloatText(l.x, 1.4, l.z, `+$${paid}`, '#b45309', 0.92);
          SFX.lootChime();
          hapticLootTick(state.time);
          gfx.fxGroup.remove(l.mesh);
          state.loots.splice(i, 1);
        }
      }
    }

    // 6. Tumbling 3D Ruby-Glass Shatter Shards (InstancedMesh pooled — ALSO suspend dramatically in slow-mo!)
    const shardDt = dt * Math.max(0.07, state.timeScale);
    let rCnt = 0;
    let gCnt = 0;
    for (let i = state.shards.length - 1; i >= 0; i--) {
      const sh = state.shards[i];
      sh.age += shardDt;
      if (sh.age >= sh.maxAge) {
        state.shards.splice(i, 1);
        continue;
      }
      sh.vy -= 18.5 * shardDt;
      sh.x += sh.vx * shardDt;
      sh.y += sh.vy * shardDt;
      sh.z += sh.vz * shardDt;

      if (sh.y < 0.14) {
        sh.y = 0.14;
        sh.vy = Math.abs(sh.vy) * 0.44;
        sh.vx *= 0.74;
        sh.vz *= 0.74;
      }
      sh.rotX += sh.rx * shardDt;
      sh.rotY += sh.ry * shardDt;
      sh.rotZ += sh.rz * shardDt;

      const fade = clamp(1 - Math.max(0, (sh.age - sh.maxAge * 0.6) / (sh.maxAge * 0.4)), 0, 1);
      gfx.tmpPos.set(sh.x, sh.y, sh.z);
      gfx.tmpEuler.set(sh.rotX, sh.rotY, sh.rotZ);
      gfx.tmpQuat.setFromEuler(gfx.tmpEuler);
      gfx.tmpScale.set(sh.sx * fade, sh.sy * fade, sh.sz * fade);
      gfx.tmpMat4.compose(gfx.tmpPos, gfx.tmpQuat, gfx.tmpScale);
      if (sh.isGold && gCnt < 160) {
        gfx.goldShardInst.setMatrixAt(gCnt++, gfx.tmpMat4);
      } else if (!sh.isGold && rCnt < 160) {
        gfx.rubyShardInst.setMatrixAt(rCnt++, gfx.tmpMat4);
      }
    }
    if (gfx.rubyShardInst) {
      gfx.rubyShardInst.count = rCnt;
      if (rCnt > 0) gfx.rubyShardInst.instanceMatrix.needsUpdate = true;
    }
    if (gfx.goldShardInst) {
      gfx.goldShardInst.count = gCnt;
      if (gCnt > 0) gfx.goldShardInst.instanceMatrix.needsUpdate = true;
    }

    // 7. Expanding 3D Time-Freeze & Shockwave Ripple Rings (pooled, STRICTLY rotation.y!)
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const rp = state.ripples[i];
      const rDt = rp.realTime ? dt : dt * Math.max(0.25, state.timeScale);
      rp.age += rDt;
      if (rp.age >= rp.duration) {
        rp.slot.mesh.visible = false;
        rp.slot.inUse = false;
        state.ripples.splice(i, 1);
        continue;
      }
      const t = rp.age / rp.duration;
      const ease = 1 - Math.pow(1 - t, 3);
      const r = lerp(rp.startR, rp.endR, ease);
      rp.mesh.scale.set(r, 1, r);
      rp.mesh.rotation.y += rp.spinRate * rDt;
      rp.mat.opacity = (1 - t) * 0.68;
    }

    // 8. Blink Dash Ghost Afterimages
    for (let i = state.ghosts.length - 1; i >= 0; i--) {
      const gh = state.ghosts[i];
      gh.age += dt;
      if (gh.age >= gh.maxAge) {
        gfx.fxGroup.remove(gh.mesh);
        state.ghosts.splice(i, 1);
        continue;
      }
      const s = 1 - gh.age / gh.maxAge;
      gh.mesh.scale.set(0.45 * s, 0.95 * s, 0.35 * s);
    }

    // 9. Floating Swiss 2D Callouts
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const ft = state.floatTexts[i];
      ft.age += dt;
      ft.wy += dt * 1.45;
      if (ft.age >= ft.maxAge) state.floatTexts.splice(i, 1);
    }

    // 10. Sync 3D Character, Enemy & Portal Transforms
    syncVisualTransforms(dt, simDt);

    // 11. Throttled HUD updates
    state.hudAccum += dt;
    if (state.hudAccum >= 0.065) {
      state.hudAccum = 0;
      updateHudUI();
      updateBlinkButtonUI();
    }
  }

  function syncVisualTransforms(dt, simDt) {
    const p = state.player;
    const pm = gfx.playerMesh;
    if (pm) {
      pm.position.set(p.x, 0, p.z);
      const ud = pm.userData;
      ud.body.rotation.y = p.angle;
      const stride = Math.sin(p.stridePhase) * (Math.hypot(p.vx, p.vz) > 0.5 ? 0.42 : 0);
      ud.legL.rotation.x = stride;
      ud.legR.rotation.x = -stride;
      ud.armL.rotation.x = 0.22 - stride * 0.5;
      ud.gunPivot.position.z = 0.14 - p.recoil * 0.22;

      // Subtle blink invulnerability flicker
      pm.visible = p.invulnTimer <= 0 || Math.floor(state.time * 24) % 2 === 0;

      // Focus ring spins strictly on rotation.y!
      ud.focusRing.rotation.y += dt * lerp(0.5, 2.2, state.slowMoVisual);
      const ringScale = lerp(1.04, 1.38, state.slowMoVisual);
      ud.focusRing.scale.set(ringScale, 1, ringScale);
      ud.focusRing.material.color.set(state.slowMoVisual > 0.5 ? '#0284c7' : '#0f172a');
      ud.focusRing.material.opacity = lerp(0.24, 0.56, state.slowMoVisual);

      // Aegis shield halo spins strictly on rotation.y!
      ud.aegisRing.visible = p.aegis;
      if (p.aegis) {
        ud.aegisRing.rotation.y -= dt * 2.2;
      }
    }

    // Enemies transform & crystal orbit animations (strictly rotation.y!)
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      const sc = e.spawnAnim;
      e.mesh.position.set(e.x, 0, e.z);
      e.mesh.scale.set(sc, sc, sc);
      e.mesh.userData.body.rotation.y = e.angle;
      if (e.mesh.userData.orbitGroup) {
        e.mesh.userData.orbitGroup.rotation.y += simDt * 1.9;
      }
      if (e.mesh.userData.aura) {
        e.mesh.userData.aura.rotation.y -= simDt * 1.2;
      }
    }

    // Portal Exit Gate Rings (strictly rotation.y, NEVER rotation.z!)
    if (gfx.portalOuterRing) {
      const spin = state.portalOpen ? 1.45 : 0.28;
      gfx.portalOuterRing.rotation.y += dt * spin;
      gfx.portalInnerRing.rotation.y -= dt * spin * 1.35;
      gfx.portalHexRing.rotation.y += dt * spin * 0.85;
      if (state.portalOpen) {
        const pulse = 1 + Math.sin(state.time * 5.2) * 0.08;
        gfx.portalBeam.scale.set(PORTAL_RADIUS * 0.72 * pulse, 8.5, PORTAL_RADIUS * 0.72 * pulse);
        for (let i = 0; i < gfx.portalShards.length; i++) {
          const sh = gfx.portalShards[i];
          const a = state.time * 1.8 + (i / gfx.portalShards.length) * Math.PI * 2;
          sh.position.set(
            Math.cos(a) * (PORTAL_RADIUS * 0.82),
            0.9 + ((state.time * 0.9 + i * 0.45) % 2.6),
            Math.sin(a) * (PORTAL_RADIUS * 0.82)
          );
          sh.rotation.y += dt * 3.0;
        }
      }
    }

    // Camera Tracking (Portrait & Landscape Adaptive + Bullet-Time FOV Focus)
    const isPortrait = viewW < viewH * 0.88;
    const baseFov = isPortrait ? 47 : 41;
    const targetFov = baseFov - state.slowMoVisual * 1.5;
    if (Math.abs(gfx.camera.fov - targetFov) > 0.02) {
      gfx.camera.fov = lerp(gfx.camera.fov, targetFov, clamp(dt * 8, 0, 1));
      gfx.camera.updateProjectionMatrix();
    }

    const camOffY = isPortrait ? 21.8 : 16.4;
    const camOffZ = isPortrait ? 16.8 : 14.2;
    const trackX = clamp(p.x * 0.62, -7.8, 7.8);
    const trackZ = clamp(p.z * 0.64, -7.2, 8.2);

    const sx = (Math.random() - 0.5) * state.shake * 0.95;
    const sy = (Math.random() - 0.5) * state.shake * 0.65;

    gfx.camPos.x = lerp(gfx.camPos.x, trackX, clamp(dt * 6.5, 0, 1));
    gfx.camPos.y = lerp(gfx.camPos.y, camOffY, clamp(dt * 6.5, 0, 1));
    gfx.camPos.z = lerp(gfx.camPos.z, trackZ + camOffZ, clamp(dt * 6.5, 0, 1));
    gfx.camLook.x = lerp(gfx.camLook.x, trackX * 0.82, clamp(dt * 8.0, 0, 1));
    gfx.camLook.y = 0.6;
    gfx.camLook.z = lerp(gfx.camLook.z, trackZ - 1.8, clamp(dt * 8.0, 0, 1));

    gfx.camera.position.set(gfx.camPos.x + sx, gfx.camPos.y + sy, gfx.camPos.z);
    gfx.camera.lookAt(gfx.camLook);

    // Keep DirectionalLight shadow frustum cleanly centered on player
    if (gfx.sunLight) {
      gfx.sunLight.target.position.set(trackX * 0.5, 0, trackZ * 0.5);
      gfx.sunLight.position.set(trackX * 0.5 + 18, 34, trackZ * 0.5 + 16);
      gfx.sunLight.target.updateMatrixWorld();
    }
  }

  // ===== 2D TACTICAL OVERLAY (FLOATING CALLOUTS, SWISS VIRTUAL JOYSTICK, PORTAL CHEVRON) =====
  function projectToScreen(wx, wy, wz) {
    gfx.tmpV.set(wx, wy, wz).project(gfx.camera);
    if (gfx.tmpV.z > 1) return null;
    return {
      x: (gfx.tmpV.x * 0.5 + 0.5) * viewW,
      y: (-gfx.tmpV.y * 0.5 + 0.5) * viewH,
    };
  }

  function render2DOverlay() {
    if (!fxCtx) return;
    fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
    fxCtx.clearRect(0, 0, viewW, viewH);

    // 1. Floating Swiss Tactical Callouts (GRAZE +$50!, SHATTER!, +$35)
    for (let i = 0; i < state.floatTexts.length; i++) {
      const ft = state.floatTexts[i];
      const pt = projectToScreen(ft.wx, ft.wy, ft.wz);
      if (!pt) continue;
      const alpha = clamp(1 - Math.max(0, (ft.age - ft.maxAge * 0.55) / (ft.maxAge * 0.45)), 0, 1);
      const sz = Math.round(15 * ft.scale);
      fxCtx.save();
      fxCtx.globalAlpha = alpha;
      fxCtx.font = `900 ${sz}px "Helvetica Neue", Inter, sans-serif`;
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';

      // Crisp white Swiss backing outline for instant legibility over white & red elements
      fxCtx.lineWidth = 4;
      fxCtx.strokeStyle = '#ffffff';
      fxCtx.strokeText(ft.text, pt.x, pt.y);
      fxCtx.fillStyle = ft.color;
      fxCtx.fillText(ft.text, pt.x, pt.y);
      fxCtx.restore();
    }

    // 2. Ignited Portal Guide Label when open
    if (state.portalOpen && state.phase === 'PLAYING') {
      const pt = projectToScreen(PORTAL_X, 2.4, PORTAL_Z);
      if (pt) {
        const px = clamp(pt.x, 76, viewW - 76);
        const py = clamp(pt.y, 92, viewH - 120);
        fxCtx.save();
        fxCtx.font = '900 11px "Helvetica Neue", Inter, sans-serif';
        fxCtx.textAlign = 'center';
        fxCtx.textBaseline = 'middle';
        const label = 'EXIT PORTAL';
        const tw = fxCtx.measureText(label).width + 18;
        fxCtx.fillStyle = '#0f172a';
        fxCtx.fillRect(px - tw * 0.5, py - 12, tw, 24);
        fxCtx.strokeStyle = '#f59e0b';
        fxCtx.lineWidth = 2;
        fxCtx.strokeRect(px - tw * 0.5, py - 12, tw, 24);
        fxCtx.fillStyle = '#fef08a';
        fxCtx.fillText(label, px, py);
        fxCtx.restore();
      }
    }

    // 3. Minimalist Swiss Floating Drag Joystick (only visible during active drag)
    if (state.pointerActive && state.joyMoved && state.phase === 'PLAYING') {
      const ox = state.joyOriginX;
      const oy = state.joyOriginY;
      const kx = ox + state.joyDx * 48;
      const ky = oy + state.joyDy * 48;
      fxCtx.save();
      fxCtx.beginPath();
      fxCtx.arc(ox, oy, 48, 0, Math.PI * 2);
      fxCtx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
      fxCtx.lineWidth = 2;
      fxCtx.stroke();

      fxCtx.beginPath();
      fxCtx.moveTo(ox, oy);
      fxCtx.lineTo(kx, ky);
      fxCtx.strokeStyle = 'rgba(239, 35, 60, 0.65)';
      fxCtx.lineWidth = 2;
      fxCtx.stroke();

      fxCtx.beginPath();
      fxCtx.arc(kx, ky, 14, 0, Math.PI * 2);
      fxCtx.fillStyle = '#0f172a';
      fxCtx.fill();
      fxCtx.strokeStyle = '#ef233c';
      fxCtx.lineWidth = 2.5;
      fxCtx.stroke();
      fxCtx.restore();
    }
  }

  // ===== RENDER FRAME (2-PASS HDR POST OR DIRECT FALLBACK) =====
  function renderFrame() {
    if (!gfx.renderer || !gfx.scene || !gfx.camera) return;

    if (gfx.post && gfx.post.enabled) {
      const post = gfx.post;
      post.compositeMat.uniforms.uSlowMo.value = state.slowMoVisual;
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
      roomVal: document.getElementById('roomVal'),
      hostileVal: document.getElementById('hostileVal'),
      cashRow: document.getElementById('cashRow'),
      cashVal: document.getElementById('cashVal'),
      grazeBadge: document.getElementById('grazeBadge'),
      hpRow: document.getElementById('hpRow'),
      relicStrip: document.getElementById('relicStrip'),
      timePill: document.getElementById('timePill'),
      timeLbl: document.getElementById('timeLbl'),
      timeRate: document.getElementById('timeRate'),
      goalText: document.getElementById('goalText'),
      goalFill: document.getElementById('goalFill'),
      bossStrip: document.getElementById('bossStrip'),
      bossName: document.getElementById('bossName'),
      bossHpNum: document.getElementById('bossHpNum'),
      bossFill: document.getElementById('bossFill'),
      trophyBtn: document.getElementById('trophyBtn'),
      soundBtn: document.getElementById('soundBtn'),
      soundOnSvg: document.getElementById('soundOnSvg'),
      soundOffSvg: document.getElementById('soundOffSvg'),
      toastSlot: document.getElementById('toastSlot'),
      blinkBtn: document.getElementById('blinkBtn'),
      blinkRingArc: document.getElementById('blinkRingArc'),
      blinkSub: document.getElementById('blinkSub'),
      startOverlay: document.getElementById('startOverlay'),
      relicOverlay: document.getElementById('relicOverlay'),
      relicEyebrow: document.getElementById('relicEyebrow'),
      relicBonusBadge: document.getElementById('relicBonusBadge'),
      relicGrid: document.getElementById('relicGrid'),
      lbModal: document.getElementById('lbModal'),
      modalLbList: document.getElementById('modalLbList'),
      closeLbBtn: document.getElementById('closeLbBtn'),
      resultOverlay: document.getElementById('resultOverlay'),
      resRankTag: document.getElementById('resRankTag'),
      resBankVal: document.getElementById('resBankVal'),
      resTitle: document.getElementById('resTitle'),
      resCause: document.getElementById('resCause'),
      resRoom: document.getElementById('resRoom'),
      resKills: document.getElementById('resKills'),
      resGrazes: document.getElementById('resGrazes'),
      resScore: document.getElementById('resScore'),
      resBestVal: document.getElementById('resBestVal'),
      resLootVal: document.getElementById('resLootVal'),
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
        name: 'TIME LOOTER',
        params: {
          'Freeze Slow-Mo Scale': {
            key: 'slowMoScale',
            type: 'slider',
            min: 0.02,
            max: 0.14,
            step: 0.01,
            onChange: val => {
              cfg.slowMoScale = clamp(Number(val) || 0.04, 0.02, 0.14);
            },
          },
          'Enemy Speed': {
            key: 'enemySpeed',
            type: 'slider',
            min: 0.6,
            max: 1.5,
            step: 0.1,
            onChange: val => {
              cfg.enemySpeed = clamp(Number(val) || 1.0, 0.6, 1.5);
            },
          },
          'Bullet Speed': {
            key: 'bulletSpeed',
            type: 'slider',
            min: 0.6,
            max: 1.6,
            step: 0.1,
            onChange: val => {
              cfg.bulletSpeed = clamp(Number(val) || 1.0, 0.6, 1.6);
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
        editBanner.textContent = 'EDIT MODE · TUNE SLOW-MO, ENEMIES, BULLETS & STARTING CASH';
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
      startNewRun(false);
      try { gfx.renderer.compile(gfx.scene, gfx.camera); } catch (_) {}
      requestAnimationFrame(frame);
      await loadCloudAndLeaderboard();
      state.player.maxHp = getMaxHp();
      state.player.hp = state.player.maxHp;
      state.player.aegis = cloudState.armorLv >= 2;
      syncSoundIcon();
      updateHudUI();
      updateBlinkButtonUI();
    } else {
      updateHudUI();
      updateBlinkButtonUI();
    }
  }

  window.run = run;

  // ===== AUTOMATED CHROME WEBGL VERIFICATION HOOKS =====
  window.__tl3d = {
    getState() {
      const p = state.player;
      return {
        phase: state.phase,
        started: state.started,
        room: state.room,
        hp: p.hp,
        maxHp: p.maxHp,
        aegis: p.aegis,
        cash: state.cash,
        score: state.score,
        kills: state.kills,
        grazes: state.grazes,
        grazeCombo: state.grazeCombo,
        timeScale: Number(state.timeScale.toFixed(3)),
        timeState: state.timeScale < 0.24 ? 'FROZEN' : 'FLOWING',
        enemyCount: state.enemies.length,
        bulletCount: state.bullets.length,
        shardCount: state.shards.length,
        lootCount: state.loots.length,
        portalOpen: state.portalOpen,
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
      updateBlinkButtonUI();
    },
    demoBulletHell() {
      if (state.phase !== 'PLAYING') startNewRun(true);
      dismissStartOverlay();
      ui.relicOverlay.classList.add('hidden');
      ui.resultOverlay.classList.add('hidden');
      ui.lbModal.classList.add('hidden');

      const p = state.player;
      p.x = 0;
      p.z = 4.2;
      p.angle = Math.PI;
      state.timeScale = 0.04;
      state.targetTimeScale = 0.04;
      state.slowMoVisual = 1.0;

      // Stage crisp ruby enemies completely clear of cover blocks in hero camera framing
      while (state.enemies.length) {
        gfx.entitiesGroup.remove(state.enemies.pop().mesh);
      }
      spawnEnemy('bruiser', -3.6, -2.8).spawnAnim = 1;
      spawnEnemy('sentry', 3.8, -2.6).spawnAnim = 1;
      spawnEnemy('sniper', 0.0, -9.4).spawnAnim = 1;

      // Clear old bullets & fan dramatic suspended crimson bullets + red ribbons right around the player!
      while (state.bullets.length) {
        gfx.bulletsGroup.remove(state.bullets.pop().mesh);
      }
      for (let k = -2; k <= 2; k++) {
        const a = Math.atan2(p.x - (-3.6), p.z - (-2.8)) + k * 0.19;
        spawnBullet({
          owner: 'enemy',
          x: -3.6 + Math.sin(a) * (3.6 + Math.abs(k) * 0.5),
          z: -2.8 + Math.cos(a) * (3.6 + Math.abs(k) * 0.5),
          vx: Math.sin(a) * 10.5,
          vz: Math.cos(a) * 10.5,
          isHeavy: true,
        });
      }
      for (let k = -2; k <= 2; k++) {
        const a = Math.atan2(p.x - 3.8, p.z - (-2.6)) + k * 0.18;
        spawnBullet({
          owner: 'enemy',
          x: 3.8 + Math.sin(a) * (3.4 + Math.abs(k) * 0.45),
          z: -2.6 + Math.cos(a) * (3.4 + Math.abs(k) * 0.45),
          vx: Math.sin(a) * 11.2,
          vz: Math.cos(a) * 11.2,
          isHeavy: false,
        });
      }
      // Player golden counter-bolts mid-flight
      spawnBullet({
        owner: 'player',
        x: -0.7,
        z: 1.8,
        vx: -8.5,
        vz: -24.0,
        isHeavy: true,
      });
      spawnBullet({
        owner: 'player',
        x: 0.7,
        z: 1.9,
        vx: 9.0,
        vz: -24.0,
        isHeavy: true,
      });

      // Expanding XZ time-freeze ripple rings + gleaming gold loot crystals visible in gallery
      spawnRippleRing(p.x, p.z, '#0284c7', 1.5, 5.8, 1.4, false);
      spawnRippleRing(p.x, p.z, '#38bdf8', 3.0, 7.8, 1.4, false);
      spawnGoldLoot(-3.8, 9.2, 50);
      spawnGoldLoot(4.0, 8.8, 50);

      state.grazeCombo = 3;
      state.grazeComboTimer = 3.5;
      pushFloatText(p.x + 1.6, 2.2, p.z - 0.8, 'GRAZE ×3 +$80!', '#ef233c', 1.15);

      syncVisualTransforms(0.016, 0.001);
      updateHudUI();
      updateBlinkButtonUI();
    },
    demoShatter() {
      if (state.phase !== 'PLAYING') startNewRun(true);
      dismissStartOverlay();
      ui.relicOverlay.classList.add('hidden');
      ui.resultOverlay.classList.add('hidden');

      const p = state.player;
      p.x = 0;
      p.z = 5.5;
      state.timeScale = 0.04;
      state.slowMoVisual = 1.0;

      // Explode ruby-crystal shatter right in hero framing + gold loot shower + ignite portal!
      spawnRubyShatter(-1.2, -0.5, 32, false);
      spawnRubyShatter(2.4, -2.2, 22, false);
      spawnRippleRing(-1.2, -0.5, '#ef233c', 1.2, 6.4, 0.9, false);
      spawnRippleRing(p.x, p.z, '#0284c7', 1.2, 5.2, 1.0, false);
      for (let i = 0; i < 6; i++) {
        spawnGoldLoot(-1.5 + i * 0.85, -0.4 + (i % 2) * 1.4, 60);
      }
      awardCash(320, true);
      state.kills = Math.max(state.kills, 4);
      state.grazes = Math.max(state.grazes, 5);
      setPortalVisualState(true);
      pushFloatText(-1.2, 2.5, -0.5, 'SHATTER!', '#ef233c', 1.25);
      pushFloatText(1.6, 1.8, 1.4, '+$60', '#b45309', 1.0);

      syncVisualTransforms(0.016, 0.001);
      updateHudUI();
    },
    openRelicDraft() {
      if (!booted) return;
      dismissStartOverlay();
      ui.resultOverlay.classList.add('hidden');
      ui.lbModal.classList.add('hidden');
      openRelicDraftModal();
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
