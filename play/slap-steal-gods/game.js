(() => {
  'use strict';

  const THREE = window.THREE;

  // ===== CATALOGS & CONSTANTS =====
  const DT_MAX = 0.05;
  const ISLAND_HALF_X = 23.4;
  const ISLAND_HALF_Z = 22.4;
  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

  const RARITY_META = {
    RARE:      { label: 'RARE',      hex: 0x18c4b8, css: '#0f9f94', glow: 0x38f2e6, tier: 1 },
    EPIC:      { label: 'EPIC',      hex: 0x3b82f6, css: '#2563eb', glow: 0x5cc8ff, tier: 2 },
    LEGENDARY: { label: 'LEGENDARY', hex: 0xff9f1c, css: '#d97706', glow: 0xffc845, tier: 3 },
    MYTHIC:    { label: 'MYTHIC',    hex: 0xc058ff, css: '#9333ea', glow: 0xe688ff, tier: 4 },
    SECRET:    { label: 'SECRET',    hex: 0xff5a7a, css: '#e11d48', glow: 0xff8cb2, tier: 5 },
  };

  const PET_TYPES = {
    capybara: {
      id: 'capybara',
      name: 'Golden Capybara',
      shortName: 'GOLD CAPY',
      rarity: 'RARE',
      baseRate: 30,
      value: 240,
      weight: 0.06,
      accent: '#f59e0b',
    },
    shark: {
      id: 'shark',
      name: 'Cyber Laser Shark',
      shortName: 'LASER SHARK',
      rarity: 'EPIC',
      baseRate: 75,
      value: 620,
      weight: 0.10,
      accent: '#2563eb',
    },
    dragon_egg: {
      id: 'dragon_egg',
      name: 'Inferno Dragon Egg',
      shortName: 'DRAGON EGG',
      rarity: 'LEGENDARY',
      baseRate: 185,
      value: 1550,
      weight: 0.14,
      accent: '#ea580c',
    },
    galaxy_cat: {
      id: 'galaxy_cat',
      name: 'Cosmic Galaxy Cat',
      shortName: 'GALAXY CAT',
      rarity: 'MYTHIC',
      baseRate: 440,
      value: 3800,
      weight: 0.19,
      accent: '#9333ea',
    },
    unicorn: {
      id: 'unicorn',
      name: 'Rainbow Unicorn',
      shortName: 'UNICORN',
      rarity: 'SECRET',
      baseRate: 1150,
      value: 9800,
      weight: 0.24,
      accent: '#ec4899',
    },
  };

  const MUTATIONS = {
    normal:  { id: 'normal',  label: '',        mult: 1, color: '#2d1f18' },
    gold:    { id: 'gold',    label: 'GOLD ×2', mult: 2, color: '#d97706' },
    rainbow: { id: 'rainbow', label: 'PRISM ×5', mult: 5, color: '#db2777' },
  };

  const FALLBACK_LB = [
    { name: 'SOLAR CAPY', score: 6800 },
    { name: 'MANGO BANDIT', score: 3450 },
    { name: 'CORAL SHARK', score: 1720 },
    { name: 'PALM SLAPPER', score: 740 },
    { name: 'SUNNY ROOKIE', score: 210 },
  ];

  const MICRO_GOAL_DEFS = [
    { id: 'slap2',   text: 'Slap 2 Guards',       target: 2,    reward: 320,  type: 'slap' },
    { id: 'steal1',  text: 'Steal a Lucky Pet',   target: 1,    reward: 420,  type: 'heist' },
    { id: 'combo2',  text: 'Land a 2× Slap Combo',target: 2,    reward: 500,  type: 'combo' },
    { id: 'earn500', text: 'Collect $500 Cash',   target: 500,  reward: 480,  type: 'cash' },
    { id: 'slap4',   text: 'Launch 3 Rivals',     target: 3,    reward: 650,  type: 'slap' },
    { id: 'upg1',    text: 'Upgrade Resort Gear', target: 1,    reward: 550,  type: 'upgrade' },
    { id: 'mythic1', text: 'Haul Rare+ Villa Pet',target: 1,    reward: 900,  type: 'heist' },
  ];

  // ===== UTILITIES =====
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(lo, hi) { return lo + Math.random() * (hi - lo); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function dist2D(ax, az, bx, bz) { return Math.hypot(bx - ax, bz - az); }
  function angleLerp(a, b, t) {
    let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }

  function fmtMoney(n) {
    const v = Math.floor(Math.max(0, Number(n) || 0));
    if (v >= 1e9) return '$' + (v / 1e9).toFixed(2).replace(/\.00$/, '') + 'B';
    if (v >= 1e6) return '$' + (v / 1e6).toFixed(2).replace(/\.00$/, '') + 'M';
    if (v >= 1e4) return '$' + (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return '$' + v.toLocaleString('en-US');
  }

  function getLib() {
    return typeof window.lib !== 'undefined' && window.lib ? window.lib : null;
  }

  function getCfg() {
    if (!window.gameConfig || typeof window.gameConfig !== 'object') {
      window.gameConfig = {
        slapPower: 1,
        incomeMultiplier: 1,
        doorOpenSeconds: 14,
        rivalAggression: 'normal',
      };
    }
    return window.gameConfig;
  }

  // ===== BARE HAPTICS & ASTROCADE AUDIO =====
  function hapticLight()  { try { lib.haptics.play('light');  } catch (_) {} }
  function hapticMedium() { try { lib.haptics.play('medium'); } catch (_) {} }
  function hapticHeavy()  { try { lib.haptics.play('heavy');  } catch (_) {} }

  function getAssetUrl(id) {
    try { return lib.getAsset(id)?.url || null; } catch (_) { return null; }
  }

  const AudioEngine = {
    ctx: null,
    muted: false,
    unlocked: false,
    bgm: null,
    sfxSlap: null,
    sfxJackpot: null,

    initAssets() {
      const makeAudio = (id, loop, vol) => {
        const url = getAssetUrl(id);
        if (!url) return null;
        try {
          const el = new Audio();
          el.crossOrigin = 'anonymous';
          el.preload = 'auto';
          el.loop = !!loop;
          el.volume = vol;
          el.src = url;
          return el;
        } catch (_) {
          return null;
        }
      };
      this.bgm = makeAudio('bgm_heist', true, 0.30);
      this.sfxSlap = makeAudio('sfx_slap', false, 0.72);
      this.sfxJackpot = makeAudio('sfx_jackpot', false, 0.65);
    },

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          try { this.ctx = new AC(); } catch (_) {}
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        try { this.ctx.resume(); } catch (_) {}
      }
      this.unlocked = true;
      this.syncBgm();
    },

    setMuted(m) {
      this.muted = !!m;
      this.syncBgm();
    },

    syncBgm() {
      if (!this.bgm) return;
      const shouldPlay = this.unlocked && !this.muted && !document.hidden && S.phase === 'play';
      if (shouldPlay) {
        if (this.bgm.paused) {
          this.bgm.play().catch(() => {});
        }
      } else {
        if (!this.bgm.paused) this.bgm.pause();
      }
    },

    playClip(el, rate = 1) {
      if (this.muted || !el) return;
      try {
        el.currentTime = 0;
        el.playbackRate = clamp(rate, 0.75, 1.45);
        el.play().catch(() => {});
      } catch (_) {}
    },

    tone(freq, dur, type = 'triangle', gainPeak = 0.14, endFreq = null, delay = 0) {
      if (this.muted || !this.ctx) return;
      try {
        const t0 = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        if (endFreq !== null) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t0 + dur);
        }
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
      } catch (_) {}
    },

    playSlapSwing() {
      this.tone(360, 0.11, 'sine', 0.11, 140);
    },

    playSlapHit(combo) {
      const idx = clamp((combo || 1) - 1, 0, PENTATONIC.length - 1);
      const pitch = 0.96 + idx * 0.055;
      this.playClip(this.sfxSlap, pitch);
      this.tone(135, 0.13, 'sawtooth', 0.16, 48);
      this.tone(PENTATONIC[idx], 0.22, 'triangle', 0.18, PENTATONIC[idx] * 1.04, 0.02);
      if (combo >= 2) {
        this.tone(PENTATONIC[Math.min(idx + 2, PENTATONIC.length - 1)], 0.20, 'sine', 0.12, null, 0.06);
      }
    },

    playGrabPet(tier) {
      const base = PENTATONIC[clamp(tier, 0, 5)];
      this.tone(base * 0.75, 0.11, 'triangle', 0.14, base);
      this.tone(base * 1.25, 0.18, 'sine', 0.14, base * 1.5, 0.07);
    },

    playDepositJackpot(isBig) {
      this.playClip(this.sfxJackpot, isBig ? 1.06 : 1.0);
      [0, 2, 4, 6].forEach((n, i) => {
        this.tone(PENTATONIC[n], 0.19, 'triangle', 0.13, null, i * 0.055);
      });
    },

    playCoinTick(step = 0) {
      const f = PENTATONIC[step % PENTATONIC.length];
      this.tone(f, 0.09, 'sine', 0.07, f * 1.12);
    },

    playUpgrade() {
      [0, 2, 5].forEach((n, i) => this.tone(PENTATONIC[n], 0.14, 'triangle', 0.12, null, i * 0.05));
    },

    playAlert() {
      this.tone(680, 0.12, 'square', 0.07, 520);
      this.tone(680, 0.12, 'square', 0.07, 840, 0.13);
    },

    playRouletteTick(p) {
      this.tone(420 + p * 340, 0.045, 'triangle', 0.09);
    },
  };

  // ===== GAME STATE =====
  const S = {
    phase: 'title', // 'title' | 'play'
    mode: 'play',
    time: 0,
    dt: 0.016,
    fps: 60,
    hitStop: 0,
    camZoom: 0,
    camShake: 0,
    cash: 120,
    cashRate: 0,
    bestRate: 0,
    slaps: 0,
    heists: 0,
    guardsKo: 0,
    combo: 0,
    comboTimer: 0,
    bestPetName: 'Golden Capybara',
    bestPetRate: 30,

    upgrades: {
      speed: 1,
      slap: 1,
      vault: 1,
    },
    drawerOpen: false,

    vaultLockTimer: 0,
    vaultLockCd: 0,

    // Cycling 20s Micro-Goals
    microIdx: 0,
    microProgress: 0,
    microTimer: 20,

    // Raid Chest Roulette
    chestActive: false,
    chestCooldown: 18,
    chestPulse: 0,
    rouletteOpen: false,
    rouletteSpinning: false,
    roulettePrize: null,

    // Input
    keys: {},
    stick: { active: false, id: null, ox: 0, oy: 0, cx: 0, cy: 0, dx: 0, dy: 0 },

    // Entities
    player: {
      x: 0,
      z: 7.2,
      vx: 0,
      vz: 0,
      rotY: Math.PI,
      walkPhase: 0,
      slapCd: 0,
      slapCdMax: 0.58,
      slapAnim: 0,
      stunTimer: 0,
      carryPet: null,
      carryMesh: null,
      hurtGrace: 0,
    },

    homePedestals: [],
    villas: [],
    guards: [],
    thieves: [],
    obstacles: [],
    coins: [],
    shockwaves: [],
    particles: [],
    popups: [],
    palms: [],
    floaties: [],
    globalLeaderboard: [],
    saveDirty: false,
    saveAccum: 0,
    incomePopupTimer: 0,
    lastHudCash: -1,
    cashPopTimer: 0,
    thiefAlertTimer: 0,
    domCache: Object.create(null),
  };

  // ===== THREE.JS ENGINE CONTAINER =====
  const G = {
    renderer: null,
    scene: null,
    camera: null,
    sun: null,
    hemi: null,
    rim: null,
    skyMat: null,
    skyMesh: null,
    waterMat: null,
    post: null,
    postEnabled: false,
    webglOk: false,
    viewW: 720,
    viewH: 1280,
    fxCtx: null,
    fxDpr: 1,
    mat: {},
    geo: {},
    tex: {},
    playerGroup: null,
    vaultBarrierGroup: null,
    homeDropRing: null,
    chestGroup: null,
    chestBeacon: null,
    instPalmLeafBase: null,
    instPalmLeafMid: null,
    instPedRings: null,
    instCoins: null,
    instParticles: null,
    pedRingMeta: [],
    villaDetails: [],
    dummyObj: null,
    dummyMat: null,
    dummyPos: null,
    dummyQuat: null,
    dummyScale: null,
    dummyEuler: null,
    tmpColor: null,
    tmpV: null,
    tmpV2: null,
  };

  const UI = {};

  // ===== PROCEDURAL PBR CANVAS TEXTURES (ALBEDO + ROUGHNESS + BUMP + CONTACT AO) =====
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function configureTex(canvas, repeatX, repeatY, isColor, maxAniso) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAniso || 4);
    tex.needsUpdate = true;
    return tex;
  }

  function createTerracottaPlazaPBR(maxAniso) {
    const sz = 512;
    const cAlb = makeCanvas(sz, sz);
    const cRgh = makeCanvas(sz, sz);
    const cBmp = makeCanvas(sz, sz);
    const a = cAlb.getContext('2d');
    const r = cRgh.getContext('2d');
    const b = cBmp.getContext('2d');

    // Warm sunlit mortar grout base
    a.fillStyle = '#ba926d';
    a.fillRect(0, 0, sz, sz);
    r.fillStyle = '#e0e0e0';
    r.fillRect(0, 0, sz, sz);
    b.fillStyle = '#383838';
    b.fillRect(0, 0, sz, sz);

    const grid = 4;
    const tile = sz / grid;
    const tones = ['#e4a678', '#da9767', '#eab285', '#d58f5f'];

    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const x = gx * tile + 5;
        const y = gy * tile + 5;
        const tw = tile - 10;
        const tone = tones[(gx * 3 + gy * 5) % tones.length];

        // Tile body
        const grad = a.createLinearGradient(x, y, x + tw, y + tw);
        grad.addColorStop(0, tone);
        grad.addColorStop(1, '#c88052');
        a.fillStyle = grad;
        a.fillRect(x, y, tw, tw);

        // Subtle sunlit sheen & mineral speckles
        for (let i = 0; i < 42; i++) {
          const sx = x + ((gx * 73 + i * 37) % tw);
          const sy = y + ((gy * 61 + i * 53) % tw);
          a.fillStyle = i % 2 === 0 ? 'rgba(255,244,225,0.16)' : 'rgba(165,92,48,0.11)';
          a.fillRect(sx, sy, 4, 4);
        }

        // Cream travertine corner diamond inlay
        a.fillStyle = '#faefe0';
        a.beginPath();
        a.moveTo(gx * tile, gy * tile - 11);
        a.lineTo(gx * tile + 11, gy * tile);
        a.lineTo(gx * tile, gy * tile + 11);
        a.lineTo(gx * tile - 11, gy * tile);
        a.closePath();
        a.fill();

        // Roughness tile glaze (medium-gloss terracotta)
        r.fillStyle = (gx + gy) % 2 === 0 ? '#747474' : '#828282';
        r.fillRect(x, y, tw, tw);

        // Raised bump tile face
        b.fillStyle = '#d4d4d4';
        b.fillRect(x + 2, y + 2, tw - 4, tw - 4);
        b.strokeStyle = '#9a9a9a';
        b.lineWidth = 4;
        b.strokeRect(x + 1, y + 1, tw - 2, tw - 2);
      }
    }

    return {
      map: configureTex(cAlb, 9, 9, true, maxAniso),
      roughnessMap: configureTex(cRgh, 9, 9, false, maxAniso),
      bumpMap: configureTex(cBmp, 9, 9, false, maxAniso),
    };
  }

  function createVaultMarblePBR(maxAniso) {
    const sz = 512;
    const cAlb = makeCanvas(sz, sz);
    const cRgh = makeCanvas(sz, sz);
    const cBmp = makeCanvas(sz, sz);
    const a = cAlb.getContext('2d');
    const r = cRgh.getContext('2d');
    const b = cBmp.getContext('2d');

    const g = a.createLinearGradient(0, 0, sz, sz);
    g.addColorStop(0, '#f7fffb');
    g.addColorStop(0.5, '#dff8ef');
    g.addColorStop(1, '#f4fcf7');
    a.fillStyle = g;
    a.fillRect(0, 0, sz, sz);

    // Emerald & gold marble veining
    for (let i = 0; i < 18; i++) {
      a.strokeStyle = i % 3 === 0 ? 'rgba(245, 179, 44, 0.34)' : 'rgba(18, 184, 154, 0.22)';
      a.lineWidth = i % 3 === 0 ? 2.5 : 4.2;
      a.beginPath();
      let vx = (i * 47) % sz;
      a.moveTo(vx, 0);
      for (let y = 0; y <= sz; y += 32) {
        vx += Math.sin(y * 0.03 + i * 1.4) * 14;
        a.lineTo(vx, y);
      }
      a.stroke();
    }

    // Crisp gold inlay tile grid
    a.strokeStyle = '#e8aa2a';
    a.lineWidth = 5;
    a.strokeRect(12, 12, sz - 24, sz - 24);
    a.strokeStyle = 'rgba(232, 170, 42, 0.45)';
    a.lineWidth = 2;
    a.beginPath();
    a.moveTo(sz / 2, 12); a.lineTo(sz / 2, sz - 12);
    a.moveTo(12, sz / 2); a.lineTo(sz - 12, sz / 2);
    a.stroke();

    // Glossy polished marble roughness
    r.fillStyle = '#3c3c3c';
    r.fillRect(0, 0, sz, sz);
    r.strokeStyle = '#242424';
    r.lineWidth = 6;
    r.strokeRect(12, 12, sz - 24, sz - 24);

    b.fillStyle = '#c8c8c8';
    b.fillRect(0, 0, sz, sz);
    b.strokeStyle = '#707070';
    b.lineWidth = 4;
    b.strokeRect(12, 12, sz - 24, sz - 24);

    return {
      map: configureTex(cAlb, 2, 1.5, true, maxAniso),
      roughnessMap: configureTex(cRgh, 2, 1.5, false, maxAniso),
      bumpMap: configureTex(cBmp, 2, 1.5, false, maxAniso),
    };
  }

  function createStuccoPBR(maxAniso) {
    const sz = 256;
    const cAlb = makeCanvas(sz, sz);
    const cRgh = makeCanvas(sz, sz);
    const cBmp = makeCanvas(sz, sz);
    const a = cAlb.getContext('2d');
    const r = cRgh.getContext('2d');
    const b = cBmp.getContext('2d');

    a.fillStyle = '#f9f2e8';
    a.fillRect(0, 0, sz, sz);
    r.fillStyle = '#c8c8c8';
    r.fillRect(0, 0, sz, sz);
    b.fillStyle = '#808080';
    b.fillRect(0, 0, sz, sz);

    for (let i = 0; i < 420; i++) {
      const x = (i * 59) % sz;
      const y = (i * 97) % sz;
      const rad = 5 + (i % 14);
      a.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(180,145,115,0.08)';
      a.beginPath(); a.arc(x, y, rad, 0, Math.PI * 2); a.fill();
      b.fillStyle = i % 2 === 0 ? 'rgba(220,220,220,0.18)' : 'rgba(65,65,65,0.16)';
      b.beginPath(); b.arc(x, y, rad * 0.7, 0, Math.PI * 2); b.fill();
    }

    return {
      map: configureTex(cAlb, 2, 2, true, maxAniso),
      roughnessMap: configureTex(cRgh, 2, 2, false, maxAniso),
      bumpMap: configureTex(cBmp, 2, 2, false, maxAniso),
    };
  }

  function createRoofTilePBR(maxAniso) {
    const sz = 256;
    const cAlb = makeCanvas(sz, sz);
    const cBmp = makeCanvas(sz, sz);
    const a = cAlb.getContext('2d');
    const b = cBmp.getContext('2d');

    a.fillStyle = '#d9653c';
    a.fillRect(0, 0, sz, sz);
    b.fillStyle = '#606060';
    b.fillRect(0, 0, sz, sz);

    const cols = 8;
    const rows = 6;
    const cw = sz / cols;
    const rh = sz / rows;
    for (let ry = 0; ry < rows; ry++) {
      for (let cx = 0; cx < cols; cx++) {
        const x = cx * cw;
        const y = ry * rh;
        const grad = a.createLinearGradient(x, y, x + cw, y);
        grad.addColorStop(0, '#b94b28');
        grad.addColorStop(0.5, '#ea7b4f');
        grad.addColorStop(1, '#ae4220');
        a.fillStyle = grad;
        a.fillRect(x + 1, y + 2, cw - 2, rh - 4);

        const bg = b.createLinearGradient(x, y, x + cw, y);
        bg.addColorStop(0, '#3a3a3a');
        bg.addColorStop(0.5, '#efefef');
        bg.addColorStop(1, '#3a3a3a');
        b.fillStyle = bg;
        b.fillRect(x + 1, y + 2, cw - 2, rh - 3);
      }
    }

    return {
      map: configureTex(cAlb, 3, 2, true, maxAniso),
      bumpMap: configureTex(cBmp, 3, 2, false, maxAniso),
    };
  }

  function createStripeTex(c1, c2, stripes, maxAniso) {
    const sz = 256;
    const c = makeCanvas(sz, sz);
    const ctx = c.getContext('2d');
    const w = sz / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? c1 : c2;
      ctx.fillRect(i * w, 0, w + 1, sz);
    }
    return configureTex(c, 1, 1, true, maxAniso);
  }

  function createSunCompassMosaicTex(maxAniso) {
    const sz = 512;
    const c = makeCanvas(sz, sz);
    const ctx = c.getContext('2d');
    const cx = sz / 2;
    const cy = sz / 2;

    ctx.fillStyle = '#f8e6ce';
    ctx.fillRect(0, 0, sz, sz);

    // Outer turquoise resort tile ring
    ctx.beginPath();
    ctx.arc(cx, cy, 240, 0, Math.PI * 2);
    ctx.fillStyle = '#22b8cf';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 212, 0, Math.PI * 2);
    ctx.fillStyle = '#fff5e4';
    ctx.fill();

    // 16 sunburst terracotta & mango rays
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * Math.PI * 2;
      const a1 = ((i + 0.5) / 16) * Math.PI * 2;
      const a2 = ((i + 1) / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a0) * 185, cy + Math.sin(a0) * 185);
      ctx.lineTo(cx + Math.cos(a1) * 206, cy + Math.sin(a1) * 206);
      ctx.lineTo(cx + Math.cos(a2) * 185, cy + Math.sin(a2) * 185);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#ff9f1c' : '#ff6b5a';
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.fillStyle = '#fff9ee';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#18b5aa';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 74, 0, Math.PI * 2);
    ctx.fillStyle = '#ffbe42';
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAniso || 4);
    tex.needsUpdate = true;
    return tex;
  }

  function createContactAOTex() {
    const sz = 128;
    const c = makeCanvas(sz, sz);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(sz / 2, sz / 2, 6, sz / 2, sz / 2, sz / 2);
    g.addColorStop(0, 'rgba(54, 28, 14, 0.44)');
    g.addColorStop(0.55, 'rgba(54, 28, 14, 0.20)');
    g.addColorStop(1, 'rgba(54, 28, 14, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sz, sz);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // ===== SKY DOME SHADER + TROPICAL INFINITY POOL WATER SHADER =====
  function createSkyDomeMaterial(isEnv) {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(0.45, 0.56, -0.69).normalize() },
        uEnvBoost: { value: isEnv ? 1.12 : 1.0 },
      },
      vertexShader: [
        'varying vec3 vWorldDir;',
        'void main() {',
        '  vWorldDir = normalize(position);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform vec3 uSunDir;',
        'uniform float uEnvBoost;',
        'varying vec3 vWorldDir;',
        'float cloudHash(vec2 p) {',
        '  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);',
        '}',
        'float cloudNoise(vec2 p) {',
        '  vec2 i = floor(p);',
        '  vec2 f = fract(p);',
        '  vec2 u = f * f * (3.0 - 2.0 * f);',
        '  return mix(mix(cloudHash(i), cloudHash(i + vec2(1.0, 0.0)), u.x),',
        '             mix(cloudHash(i + vec2(0.0, 1.0)), cloudHash(i + vec2(1.0, 1.0)), u.x), u.y);',
        '}',
        'void main() {',
        '  vec3 d = normalize(vWorldDir);',
        '  float h = clamp(d.y, -0.25, 1.0);',
        '  // Warm sandy horizon (#ffecd1) -> sunlit mango-apricot -> vivid resort-cyan zenith (#22b8cf)',
        '  vec3 sandHorizon = vec3(1.00, 0.925, 0.820);',
        '  vec3 apricotBand = vec3(0.99, 0.855, 0.720);',
        '  vec3 aquaMid     = vec3(0.32, 0.825, 0.885);',
        '  vec3 cyanZenith  = vec3(0.133, 0.722, 0.812);',
        '  vec3 col = mix(sandHorizon, apricotBand, smoothstep(-0.04, 0.14, h));',
        '  col = mix(col, aquaMid, smoothstep(0.10, 0.42, h));',
        '  col = mix(col, cyanZenith, smoothstep(0.36, 0.92, h));',
        '  // Below horizon warm turquoise-sand bounce for IBL',
        '  vec3 belowCol = vec3(0.76, 0.56, 0.39);',
        '  col = mix(belowCol, col, smoothstep(-0.22, 0.02, h));',
        '  // Soft painterly resort cumulus clouds',
        '  if (d.y > 0.03) {',
        '    vec2 uv = d.xz / (d.y + 0.28) * 1.45 + vec2(uTime * 0.012, uTime * 0.005);',
        '    float n = cloudNoise(uv) * 0.62 + cloudNoise(uv * 2.15 + 4.2) * 0.38;',
        '    float puff = smoothstep(0.55, 0.80, n) * smoothstep(0.03, 0.22, d.y) * (1.0 - smoothstep(0.65, 0.95, d.y));',
        '    col = mix(col, vec3(1.0, 0.985, 0.955), puff * 0.62);',
        '  }',
        '  // Bright tropical sun disc + mango halo',
        '  float sunDot = max(dot(d, normalize(uSunDir)), 0.0);',
        '  col += vec3(1.0, 0.86, 0.62) * pow(sunDot, 12.0) * 0.38;',
        '  col += vec3(1.4, 1.25, 0.95) * smoothstep(0.9965, 0.9992, sunDot) * 1.35;',
        '  gl_FragColor = vec4(col * uEnvBoost, 1.0);',
        '}',
      ].join('\n'),
    });
  }

  function createTropicalWaterMaterial() {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(0.45, 0.56, -0.69).normalize() },
      },
      vertexShader: [
        'varying vec3 vWorldPos;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorldPos = wp.xyz;',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform vec3 uSunDir;',
        'varying vec3 vWorldPos;',
        'void main() {',
        '  vec2 p = vWorldPos.xz;',
        '  // Signed distance to resort island deck (+/-24.4 x +/-23.4)',
        '  vec2 q = abs(p) - vec2(24.4, 23.4);',
        '  float edgeDist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);',
        '  // Animated layered pool caustics',
        '  float w1 = sin(p.x * 0.55 + uTime * 1.6 + sin(p.y * 0.35 - uTime * 1.1));',
        '  float w2 = sin(p.y * 0.62 - uTime * 1.35 + cos(p.x * 0.42 + uTime * 0.9));',
        '  float caust = smoothstep(0.42, 0.95, (w1 * w2) * 0.5 + 0.5);',
        '  vec3 shallow = vec3(0.16, 0.88, 0.85);',
        '  vec3 midAqua = vec3(0.06, 0.68, 0.80);',
        '  vec3 deepSea = vec3(0.03, 0.47, 0.66);',
        '  vec3 col = mix(shallow, midAqua, smoothstep(0.0, 14.0, edgeDist));',
        '  col = mix(col, deepSea, smoothstep(14.0, 58.0, edgeDist));',
        '  col += vec3(0.32, 0.95, 0.92) * caust * (0.28 * (1.0 - smoothstep(10.0, 62.0, edgeDist)));',
        '  // Crisp resort sun sparkles',
        '  float spark = pow(max(0.0, sin(p.x * 1.8 + uTime * 2.4) * cos(p.y * 1.7 - uTime * 2.1)), 12.0);',
        '  col += vec3(1.15, 1.05, 0.88) * spark * 0.55;',
        '  // Gentle white animated infinity-pool shoreline foam',
        '  float foamWave = sin(edgeDist * 2.8 - uTime * 3.0) * 0.5 + 0.5;',
        '  float foam = (1.0 - smoothstep(0.0, 2.2, edgeDist)) * (0.58 + 0.42 * foamWave);',
        '  col = mix(col, vec3(0.97, 0.99, 1.0), clamp(foam, 0.0, 0.88));',
        '  // Light coastal horizon fade matching FogExp2(#dff6fa)',
        '  float dCam = length(p) / 108.0;',
        '  col = mix(col, vec3(0.875, 0.965, 0.980), smoothstep(0.45, 1.0, dCam));',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });
  }

  // ===== 2-PASS CINEMATIC POST-PROCESSING (HalfFloatType HDR BLOOM + ACES FILMIC + SPLIT-TONE) =====
  function createPostPipeline(renderer, viewW, viewH) {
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
        samples: 0,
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
          uTexel: { value: new THREE.Vector2(1.4 / bw, 0.0) },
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

      const compositeMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tScene: { value: sceneRT.texture },
          tBloom: { value: bloomB.texture },
          uExposure: { value: 0.87 },
          uBloomStrength: { value: 0.26 },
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
          '  // Warm-coral sunlit highlights + cool turquoise shadows split-tone',
          '  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  vec3 aquaShadow = vec3(0.94, 1.01, 1.05);',
          '  vec3 coralWarm  = vec3(1.06, 1.00, 0.94);',
          '  col *= mix(aquaShadow, coralWarm, smoothstep(0.16, 0.84, luma));',
          '  // Crisp S-curve micro-contrast & tropical vibrancy',
          '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.14);',
          '  float sl = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  col = clamp(mix(vec3(sl), col, 1.13), 0.0, 1.0);',
          '  vec2 p = vUv * 2.0 - 1.0;',
          '  float vig = 1.0 - 0.09 * smoothstep(0.52, 1.48, dot(p, p));',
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
        sceneRT, bloomA, bloomB,
        postCam, sceneBright, sceneBlurV, sceneComp,
        brightBlurHMat, blurVMat, compositeMat,
      };
    } catch (_) {
      return null;
    }
  }

  function resizePostPipeline(viewW, viewH) {
    if (!G.post || !G.renderer) return;
    const dpr = G.renderer.getPixelRatio();
    const rw = Math.max(2, Math.round(viewW * dpr));
    const rh = Math.max(2, Math.round(viewH * dpr));
    const bw = Math.max(2, Math.round(rw * 0.35));
    const bh = Math.max(2, Math.round(rh * 0.35));
    G.post.sceneRT.setSize(rw, rh);
    G.post.bloomA.setSize(bw, bh);
    G.post.bloomB.setSize(bw, bh);
    G.post.brightBlurHMat.uniforms.uTexel.value.set(1.4 / bw, 0.0);
    G.post.blurVMat.uniforms.uTexel.value.set(0.0, 1.4 / bh);
  }

  // ===== SHARED GEOMETRIES, MATERIALS & FLAT-RING SPINNER HELPERS =====
  // Every flat XZ ring lives inside a wrapper Group with child rotated ONCE on X,
  // so runtime spinning ALWAYS animates group.rotation.y (never rotation.z).
  function createFlatRingSpinner(innerR, outerR, segs, mat, y) {
    const group = new THREE.Group();
    if (y !== undefined) group.position.y = y;
    const mesh = new THREE.Mesh(new THREE.RingGeometry(innerR, outerR, segs), mat);
    mesh.rotation.x = -Math.PI / 2;
    group.add(mesh);
    group.userData.ringMesh = mesh;
    return group;
  }

  function createFlatTorusSpinner(radius, tube, radSegs, tubSegs, mat, y) {
    const group = new THREE.Group();
    if (y !== undefined) group.position.y = y;
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, radSegs, tubSegs), mat);
    mesh.rotation.x = Math.PI / 2;
    group.add(mesh);
    group.userData.torusMesh = mesh;
    return group;
  }

  function createContactAODecal(radius, x, z, y = 0.025) {
    const m = new THREE.Mesh(G.geo.aoPlane, G.mat.contactAO);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(radius * 2, radius * 2, 1);
    m.position.set(x, y, z);
    return m;
  }

  function initSharedAssets(maxAniso) {
    const plazaPBR = createTerracottaPlazaPBR(maxAniso);
    const marblePBR = createVaultMarblePBR(maxAniso);
    const stuccoPBR = createStuccoPBR(maxAniso);
    const roofPBR = createRoofTilePBR(maxAniso);

    G.tex.mosaic = createSunCompassMosaicTex(maxAniso);
    G.tex.ao = createContactAOTex();
    G.tex.coralStripe = createStripeTex('#ff635c', '#fffaf2', 12, maxAniso);
    G.tex.mangoStripe = createStripeTex('#ff9f1c', '#fffaf2', 12, maxAniso);
    G.tex.aquaStripe = createStripeTex('#18bfb2', '#fffaf2', 12, maxAniso);
    G.tex.shirtPlayer = createStripeTex('#ff5e5b', '#fffaf0', 10, maxAniso);

    G.mat.plaza = new THREE.MeshStandardMaterial({
      map: plazaPBR.map,
      roughnessMap: plazaPBR.roughnessMap,
      bumpMap: plazaPBR.bumpMap,
      bumpScale: 0.06,
      roughness: 0.72,
      metalness: 0.04,
      envMapIntensity: 0.9,
    });

    G.mat.vaultMarble = new THREE.MeshStandardMaterial({
      map: marblePBR.map,
      roughnessMap: marblePBR.roughnessMap,
      bumpMap: marblePBR.bumpMap,
      bumpScale: 0.03,
      roughness: 0.34,
      metalness: 0.14,
      envMapIntensity: 1.25,
    });

    G.mat.limestone = new THREE.MeshStandardMaterial({
      map: stuccoPBR.map,
      bumpMap: stuccoPBR.bumpMap,
      bumpScale: 0.04,
      color: 0xfbf0df,
      roughness: 0.72,
      metalness: 0.04,
      envMapIntensity: 0.85,
    });

    G.mat.roofTile = new THREE.MeshStandardMaterial({
      map: roofPBR.map,
      bumpMap: roofPBR.bumpMap,
      bumpScale: 0.09,
      roughness: 0.66,
      metalness: 0.05,
      envMapIntensity: 0.85,
    });

    G.mat.makeStucco = (hex) => new THREE.MeshStandardMaterial({
      map: stuccoPBR.map,
      roughnessMap: stuccoPBR.roughnessMap,
      bumpMap: stuccoPBR.bumpMap,
      bumpScale: 0.05,
      color: hex,
      roughness: 0.78,
      metalness: 0.02,
      envMapIntensity: 0.82,
    });

    G.mat.gold = new THREE.MeshStandardMaterial({
      color: 0xffc436,
      roughness: 0.24,
      metalness: 0.82,
      envMapIntensity: 1.4,
    });

    G.mat.goldGlow = new THREE.MeshStandardMaterial({
      color: 0xffd24d,
      emissive: 0xff9f1c,
      emissiveIntensity: 0.95,
      roughness: 0.22,
      metalness: 0.75,
    });

    G.mat.emeraldGlow = new THREE.MeshStandardMaterial({
      color: 0x20dfbe,
      emissive: 0x0ec9a8,
      emissiveIntensity: 1.15,
      roughness: 0.22,
      metalness: 0.35,
    });

    G.mat.palmBark = new THREE.MeshStandardMaterial({
      color: 0xb07c52,
      bumpMap: stuccoPBR.bumpMap,
      bumpScale: 0.1,
      roughness: 0.86,
      metalness: 0.02,
    });

    G.mat.palmLeaf = new THREE.MeshStandardMaterial({
      color: 0x2eb86b,
      roughness: 0.45,
      metalness: 0.05,
      envMapIntensity: 0.95,
      side: THREE.DoubleSide,
    });

    G.mat.bougainvillea = new THREE.MeshStandardMaterial({
      color: 0xff4c8b,
      emissive: 0x991644,
      emissiveIntensity: 0.22,
      roughness: 0.52,
    });

    G.mat.contactAO = new THREE.MeshBasicMaterial({
      map: G.tex.ao,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    G.mat.coin = new THREE.MeshStandardMaterial({
      color: 0xffd13b,
      emissive: 0xff9800,
      emissiveIntensity: 0.72,
      roughness: 0.2,
      metalness: 0.88,
      envMapIntensity: 1.45,
    });

    G.mat.star = new THREE.MeshStandardMaterial({
      color: 0xfff066,
      emissive: 0xffb703,
      emissiveIntensity: 1.45,
      roughness: 0.18,
      metalness: 0.65,
    });

    G.geo.aoPlane = new THREE.PlaneGeometry(1, 1);
    G.geo.coin = new THREE.CylinderGeometry(0.32, 0.32, 0.09, 8);
    G.geo.coin.rotateZ(Math.PI / 2);
    G.geo.particle = new THREE.OctahedronGeometry(0.18, 0);
    G.geo.star = new THREE.OctahedronGeometry(0.22, 0);
    G.geo.pedestalBase = new THREE.CylinderGeometry(1.05, 1.24, 0.44, 12);
    G.geo.pedestalCap = new THREE.CylinderGeometry(0.92, 1.0, 0.14, 12);
    G.geo.pedRing = new THREE.RingGeometry(1.12, 1.32, 18);
    G.geo.pedRing.rotateX(-Math.PI / 2);
    G.geo.unitBox = new THREE.BoxGeometry(1, 1, 1);
    G.geo.unitCyl8 = new THREE.CylinderGeometry(1, 1, 1, 8);
    G.geo.unitCyl10 = new THREE.CylinderGeometry(1, 1, 1, 10);
    G.geo.unitSphere8 = new THREE.SphereGeometry(1, 8, 6);
    G.geo.shockTorus = new THREE.TorusGeometry(1.0, 0.19, 6, 20);
    G.geo.shockRing = new THREE.RingGeometry(0.58, 0.98, 20);
    G.mat.pedRingInst = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    G.mat.particleInst = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    G.mat.stuccoNeutral = G.mat.makeStucco(0xffffff);
  }

  // ===== ARTICULATED 3D MYTHIC PET BUILDERS =====
  function createPetMesh(petId, mutationId = 'normal') {
    const root = new THREE.Group();
    const bobGroup = new THREE.Group();
    root.add(bobGroup);
    root.userData.bobGroup = bobGroup;
    root.userData.petId = petId;
    root.userData.mutation = mutationId;
    root.userData.spinners = [];
    root.userData.rainbowMats = [];

    const isGold = mutationId === 'gold';
    const isRainbow = mutationId === 'rainbow';
    const rarity = RARITY_META[PET_TYPES[petId].rarity];

    const makePetMat = (hex, opts = {}) => {
      const mat = new THREE.MeshStandardMaterial({
        color: isGold ? 0xffce44 : hex,
        roughness: isGold ? 0.20 : (opts.roughness ?? 0.34),
        metalness: isGold ? 0.78 : (opts.metalness ?? 0.18),
        emissive: opts.emissive ?? (isRainbow ? rarity.hex : 0x000000),
        emissiveIntensity: opts.emissiveIntensity ?? (isRainbow ? 0.55 : isGold ? 0.18 : 0),
        envMapIntensity: 1.3,
      });
      if (isRainbow) root.userData.rainbowMats.push(mat);
      return mat;
    };

    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.12, metalness: 0.25 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });

    if (petId === 'capybara') {
      const fur = makePetMat(0xe8a448, { roughness: 0.38, metalness: 0.22 });
      const snoutMat = makePetMat(0xc97e2a, { roughness: 0.42 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 8), fur);
      body.scale.set(0.95, 0.82, 1.18);
      body.position.set(0, 0.56, 0);
      body.castShadow = true;
      bobGroup.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.74), fur);
      head.position.set(0, 0.98, 0.28);
      bobGroup.add(head);

      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.24), snoutMat);
      nose.position.set(0, 0.92, 0.64);
      bobGroup.add(nose);

      // Cute chill squinted dark eyes & tiny rounded ears
      [-0.22, 0.22].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), snoutMat);
        ear.position.set(ex * 1.35, 1.24, 0.08);
        bobGroup.add(ear);
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.06), eyeMat);
        eye.position.set(ex, 1.04, 0.64);
        bobGroup.add(eye);
      });

      // Signature glossy orange Yuzu citrus fruit balanced on head
      const yuzu = new THREE.Mesh(
        new THREE.SphereGeometry(0.21, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xff8c1a, emissive: 0xff6200, emissiveIntensity: 0.35, roughness: 0.24 })
      );
      yuzu.position.set(0, 1.40, 0.26);
      bobGroup.add(yuzu);

      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 5), G.mat.palmLeaf);
      leaf.position.set(0.11, 1.56, 0.26);
      leaf.rotation.z = -0.65;
      bobGroup.add(leaf);
    } else if (petId === 'shark') {
      const steel = makePetMat(0x2d7ef7, { roughness: 0.24, metalness: 0.52 });
      const belly = makePetMat(0xe8f7ff, { roughness: 0.32 });
      const visorMat = new THREE.MeshStandardMaterial({
        color: 0x26fff6,
        emissive: 0x00f0ff,
        emissiveIntensity: 1.7,
        roughness: 0.1,
        metalness: 0.3,
      });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 8), steel);
      body.scale.set(0.84, 0.80, 1.42);
      body.position.set(0, 0.74, 0);
      body.castShadow = true;
      bobGroup.add(body);

      const under = new THREE.Mesh(new THREE.SphereGeometry(0.46, 8, 6), belly);
      under.scale.set(0.76, 0.52, 1.18);
      under.position.set(0, 0.56, 0.08);
      bobGroup.add(under);

      // Dorsal fin & side fins
      const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.58, 4), steel);
      dorsal.position.set(0, 1.24, -0.08);
      dorsal.rotation.x = -0.35;
      bobGroup.add(dorsal);

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.54, 4), steel);
      tail.position.set(0, 0.78, -0.82);
      tail.rotation.x = -Math.PI / 2;
      bobGroup.add(tail);

      // Glowing cyber laser visor + twin gold laser cannons
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.34), visorMat);
      visor.position.set(0, 0.88, 0.52);
      bobGroup.add(visor);

      [-0.48, 0.48].forEach((sx) => {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.44, 8), G.mat.gold);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(sx, 0.82, 0.22);
        bobGroup.add(pod);
      });
    } else if (petId === 'dragon_egg') {
      const shell = makePetMat(0xd9383a, { roughness: 0.28, metalness: 0.35 });
      const magma = new THREE.MeshStandardMaterial({
        color: 0xffd13b,
        emissive: 0xff8400,
        emissiveIntensity: 1.55,
        roughness: 0.18,
        metalness: 0.6,
      });

      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), shell);
      egg.scale.set(0.92, 1.28, 0.92);
      egg.position.set(0, 0.80, 0);
      egg.castShadow = true;
      bobGroup.add(egg);

      // Molten gold equator bands (spin on Y)
      const band1 = createFlatTorusSpinner(0.53, 0.065, 6, 16, magma, 0.76);
      bobGroup.add(band1);
      root.userData.spinners.push({ obj: band1, speed: 1.4 });

      const crown = createFlatTorusSpinner(0.32, 0.055, 6, 14, G.mat.goldGlow, 1.56);
      bobGroup.add(crown);
      root.userData.spinners.push({ obj: crown, speed: -2.2 });

      // Sprouting golden dragon wings
      [-0.56, 0.56].forEach((wx) => {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.58, 4), G.mat.gold);
        wing.position.set(wx, 0.92, -0.1);
        wing.rotation.z = wx > 0 ? -0.78 : 0.78;
        wing.rotation.x = -0.25;
        bobGroup.add(wing);
      });
    } else if (petId === 'galaxy_cat') {
      const cosmic = makePetMat(0x7038e8, { roughness: 0.24, metalness: 0.42, emissive: 0x3b1894, emissiveIntensity: 0.48 });
      const glowEar = new THREE.MeshStandardMaterial({ color: 0x56f5ff, emissive: 0x2ce8ff, emissiveIntensity: 1.6, roughness: 0.15 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), cosmic);
      body.scale.set(0.95, 0.9, 1.05);
      body.position.set(0, 0.52, 0);
      body.castShadow = true;
      bobGroup.add(body);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), cosmic);
      head.position.set(0, 1.06, 0.08);
      bobGroup.add(head);

      [-0.3, 0.3].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 4), cosmic);
        ear.position.set(ex, 1.50, 0.04);
        ear.rotation.z = ex > 0 ? -0.24 : 0.24;
        bobGroup.add(ear);

        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.20, 4), glowEar);
        inner.position.set(ex, 1.48, 0.10);
        inner.rotation.z = ex > 0 ? -0.24 : 0.24;
        bobGroup.add(inner);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), glowEar);
        eye.position.set(ex * 0.72, 1.08, 0.50);
        bobGroup.add(eye);
      });

      // Swirling golden Saturn cosmic halo spinning on Y
      const saturnWrap = new THREE.Group();
      saturnWrap.position.set(0, 0.92, 0);
      saturnWrap.rotation.x = 0.26;
      const saturnSpin = createFlatTorusSpinner(0.86, 0.05, 6, 18, G.mat.goldGlow, 0);
      saturnWrap.add(saturnSpin);
      bobGroup.add(saturnWrap);
      root.userData.spinners.push({ obj: saturnSpin, speed: 2.3 });
    } else {
      // Rainbow Unicorn (Secret Jackpot)
      const ivory = makePetMat(0xfff9f2, { roughness: 0.20, metalness: 0.25, emissive: 0xffd2e5, emissiveIntensity: 0.28 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.50, 10, 8), ivory);
      body.scale.set(0.88, 0.88, 1.24);
      body.position.set(0, 0.56, 0);
      body.castShadow = true;
      bobGroup.add(body);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), ivory);
      head.scale.set(0.92, 0.95, 1.15);
      head.position.set(0, 1.12, 0.34);
      bobGroup.add(head);

      // Gleaming spiral gold horn
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.56, 8), G.mat.goldGlow);
      horn.position.set(0, 1.58, 0.48);
      horn.rotation.x = 0.28;
      bobGroup.add(horn);

      // Cascading pastel rainbow mane puffs
      const maneCols = [0xff5a5f, 0xffe047, 0x2ce8b5];
      maneCols.forEach((mc, idx) => {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 8, 6),
          new THREE.MeshStandardMaterial({ color: mc, emissive: mc, emissiveIntensity: 0.5, roughness: 0.28 })
        );
        puff.position.set(0, 1.38 - idx * 0.24, 0.08 - idx * 0.24);
        bobGroup.add(puff);
      });

      [-0.18, 0.18].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), eyeMat);
        eye.position.set(ex, 1.16, 0.72);
        bobGroup.add(eye);
      });

      // Radiant prism wings
      [-0.54, 0.54].forEach((wx) => {
        const wing = new THREE.Mesh(
          new THREE.ConeGeometry(0.24, 0.62, 4),
          new THREE.MeshStandardMaterial({ color: 0xffd2f2, emissive: 0xff6fb5, emissiveIntensity: 0.9, roughness: 0.18 })
        );
        wing.position.set(wx, 0.86, -0.05);
        wing.rotation.z = wx > 0 ? -0.95 : 0.95;
        bobGroup.add(wing);
      });
    }

    // Flat XZ rarity/jackpot aura ring spinning strictly on rotation.y
    const auraColor = isRainbow ? 0xff62c8 : isGold ? 0xffc833 : rarity.glow;
    const auraMat = new THREE.MeshBasicMaterial({
      color: auraColor,
      transparent: true,
      opacity: isRainbow ? 0.78 : rarity.tier >= 4 ? 0.62 : 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const auraRing = createFlatRingSpinner(0.68, 0.92, 16, auraMat, 0.08);
    root.add(auraRing);
    root.userData.spinners.push({ obj: auraRing, speed: isRainbow ? 2.6 : 1.3 });

    return root;
  }

  // ===== ARTICULATED 3D CHARACTERS (PLAYER BANDIT, ENRAGED 2-HIT GUARDS, SNEAKY THIEVES) =====
  function buildPlayerMesh() {
    const root = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcca3, roughness: 0.44, metalness: 0.04 });
    const shirtMat = new THREE.MeshStandardMaterial({ map: G.tex.shirtPlayer, roughness: 0.46, metalness: 0.04 });
    const bandanaMat = new THREE.MeshStandardMaterial({ color: 0xff5a5f, roughness: 0.36, metalness: 0.08 });
    const maskMat = new THREE.MeshStandardMaterial({ color: 0x2a1f1c, roughness: 0.38 });
    const shortsMat = new THREE.MeshStandardMaterial({ color: 0x169aa8, roughness: 0.5 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.32 });
    const gloveMat = new THREE.MeshStandardMaterial({
      color: 0xffaa1c,
      emissive: 0xff6a00,
      emissiveIntensity: 0.38,
      roughness: 0.22,
      metalness: 0.38,
      envMapIntensity: 1.35,
    });

    // Contact AO shadow decal beneath feet
    const ao = createContactAODecal(0.95, 0, 0, 0.03);
    root.add(ao);

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // Legs / Shoes
    const shoeGeo = new THREE.SphereGeometry(0.24, 8, 6);
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.26, 0.32, 0);
    const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
    lShoe.scale.set(0.9, 0.72, 1.32);
    lShoe.position.set(0, -0.14, 0.08);
    leftLeg.add(lShoe);
    bodyPivot.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.26, 0.32, 0);
    const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
    rShoe.scale.set(0.9, 0.72, 1.32);
    rShoe.position.set(0, -0.14, 0.08);
    rightLeg.add(rShoe);
    bodyPivot.add(rightLeg);

    // Plump Fall Guys torso + resort shorts
    const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.45, 0.34, 10), shortsMat);
    shorts.position.y = 0.44;
    bodyPivot.add(shorts);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.54, 12, 10), shirtMat);
    torso.scale.set(1.0, 1.04, 0.92);
    torso.position.y = 0.88;
    torso.castShadow = true;
    bodyPivot.add(torso);

    // Expressive Head + Bandit Mask + Bandana + Flapping Twin Ribbon Tails
    const head = new THREE.Group();
    head.position.set(0, 1.56, 0);
    bodyPivot.add(head);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), skinMat);
    skull.castShadow = true;
    head.add(skull);

    // Bandit domino mask
    const domino = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.36), maskMat);
    domino.position.set(0, 0.04, 0.25);
    head.add(domino);

    const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.1 });
    [-0.16, 0.16].forEach((ex) => {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 6), eyeWhite);
      ew.position.set(ex, 0.05, 0.40);
      head.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), pupilMat);
      ep.position.set(ex, 0.05, 0.48);
      head.add(ep);
    });

    // Coral resort bandana cap + golden coin emblem
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.47, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), bandanaMat);
    cap.position.y = 0.05;
    head.add(cap);

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), bandanaMat);
    knot.position.set(0, 0.12, -0.45);
    head.add(knot);

    const ribbonGroup = new THREE.Group();
    ribbonGroup.position.set(0, 0.12, -0.48);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.44), bandanaMat);
    tail.position.set(0, -0.04, -0.20);
    ribbonGroup.add(tail);
    head.add(ribbonGroup);

    // Left Arm
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.58, 1.06, 0);
    const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.48, 8), skinMat);
    lArmMesh.position.y = -0.18;
    leftArm.add(lArmMesh);
    const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), shoeMat);
    lHand.position.y = -0.42;
    leftArm.add(lHand);
    bodyPivot.add(leftArm);

    // Right Arm w/ GIANT COMIC GOLDEN SLAPPING GLOVE
    const slapArmPivot = new THREE.Group();
    slapArmPivot.position.set(0.58, 1.06, 0);
    const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.42, 8), skinMat);
    rArm.rotation.x = Math.PI / 2;
    rArm.position.set(0.06, 0, 0.22);
    slapArmPivot.add(rArm);

    const gloveGroup = new THREE.Group();
    gloveGroup.position.set(0.10, 0.02, 0.56);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.16, 8), bandanaMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.z = -0.16;
    gloveGroup.add(cuff);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), gloveMat);
    palm.scale.set(1.18, 0.56, 1.14);
    palm.castShadow = true;
    gloveGroup.add(palm);

    // Stylized plump glove fingers & thumb
    const fingerGeo = new THREE.SphereGeometry(0.13, 6, 5);
    const fBlock = new THREE.Mesh(fingerGeo, gloveMat);
    fBlock.scale.set(2.35, 0.62, 1.45);
    fBlock.position.set(0, 0.01, 0.34);
    gloveGroup.add(fBlock);
    const thumb = new THREE.Mesh(fingerGeo, gloveMat);
    thumb.scale.set(1.1, 0.68, 0.9);
    thumb.position.set(-0.34, 0.02, 0.12);
    gloveGroup.add(thumb);

    slapArmPivot.add(gloveGroup);
    bodyPivot.add(slapArmPivot);

    // Overhead Carry Anchor for stolen Mythic Pets
    const carryAnchor = new THREE.Group();
    carryAnchor.position.set(0, 2.08, 0.08);
    bodyPivot.add(carryAnchor);

    root.userData = {
      bodyPivot, leftLeg, rightLeg, leftArm, slapArmPivot, gloveGroup, ribbonGroup, carryAnchor,
    };
    return root;
  }

  function buildGuardMesh(isElite, villaHex) {
    const root = new THREE.Group();
    const ao = createContactAODecal(1.05, 0, 0, 0.03);
    root.add(ao);

    const tumblePivot = new THREE.Group();
    root.add(tumblePivot);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4b082, roughness: 0.48 });
    const vestMat = new THREE.MeshStandardMaterial({
      color: isElite ? 0xff9f1c : villaHex,
      roughness: 0.42,
      metalness: isElite ? 0.32 : 0.08,
    });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.52 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3b4d63, roughness: 0.56 });
    const shadesMat = new THREE.MeshStandardMaterial({ color: 0x16161d, roughness: 0.12, metalness: 0.75 });

    // Chunky security bouncer body
    const legGeo = new THREE.CylinderGeometry(0.16, 0.15, 0.52, 8);
    const lLeg = new THREE.Mesh(legGeo, pantsMat);
    lLeg.position.set(-0.24, 0.28, 0);
    tumblePivot.add(lLeg);

    const rLeg = new THREE.Mesh(legGeo, pantsMat);
    rLeg.position.set(0.24, 0.28, 0);
    tumblePivot.add(rLeg);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.86, 0.64), vestMat);
    torso.position.y = 0.94;
    torso.castShadow = true;
    tumblePivot.add(torso);

    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.67), shirtMat);
    collar.position.set(0, 0.98, 0.02);
    tumblePivot.add(collar);

    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), G.mat.goldGlow);
    badge.position.set(0.26, 1.12, 0.35);
    tumblePivot.add(badge);

    // Muscular arms
    const armGeo = new THREE.CylinderGeometry(0.15, 0.13, 0.68, 8);
    const lArm = new THREE.Mesh(armGeo, skinMat);
    lArm.position.set(-0.62, 0.96, 0);
    tumblePivot.add(lArm);

    const rArm = new THREE.Mesh(armGeo, skinMat);
    rArm.position.set(0.62, 0.96, 0);
    tumblePivot.add(rArm);

    // Head + Aviator Shades + Peaked Guard Cap
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), skinMat);
    head.position.y = 1.66;
    tumblePivot.add(head);

    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.17, 0.24), shadesMat);
    shades.position.set(0, 1.68, 0.34);
    tumblePivot.add(shades);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.42, 0.22, 10), vestMat);
    cap.position.y = 1.98;
    tumblePivot.add(cap);

    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 0.42), isElite ? G.mat.gold : shadesMat);
    brim.position.set(0, 1.88, 0.32);
    tumblePivot.add(brim);

    // Glowing Enraged Exclamation Crystal
    const alertGroup = new THREE.Group();
    alertGroup.position.set(0, 2.55, 0);
    const alertMat = new THREE.MeshStandardMaterial({
      color: 0xff4757,
      emissive: 0xff2e43,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const exBar = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.07, 0.42, 8), alertMat);
    exBar.position.y = 0.22;
    alertGroup.add(exBar);
    const exDot = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), alertMat);
    exDot.position.y = -0.10;
    alertGroup.add(exDot);
    alertGroup.visible = false;
    root.add(alertGroup);

    // Comic 3D Spinning Stars Ring above head (spins on rotation.y!)
    const starsGroup = new THREE.Group();
    starsGroup.position.set(0, 2.35, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const st = new THREE.Mesh(G.geo.star, G.mat.star);
      st.position.set(Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72);
      starsGroup.add(st);
    }
    starsGroup.visible = false;
    root.add(starsGroup);

    root.userData = {
      tumblePivot, lLeg, rLeg, lArm, rArm, alertGroup, starsGroup,
      flashMats: [vestMat, skinMat],
    };
    return root;
  }

  function buildRivalThiefMesh(accentHex) {
    const root = new THREE.Group();
    const ao = createContactAODecal(0.85, 0, 0, 0.03);
    root.add(ao);

    const tumblePivot = new THREE.Group();
    root.add(tumblePivot);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfac8a0, roughness: 0.44 });
    const suitMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.4 });
    const maskMat = new THREE.MeshStandardMaterial({ color: 0x261d24, roughness: 0.35 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.88, 10), suitMat);
    body.position.y = 0.66;
    body.castShadow = true;
    tumblePivot.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), skinMat);
    head.position.y = 1.38;
    tumblePivot.add(head);

    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.32), maskMat);
    mask.position.set(0, 1.40, 0.22);
    tumblePivot.add(mask);

    const beanie = new THREE.Mesh(new THREE.ConeGeometry(0.40, 0.42, 8), suitMat);
    beanie.position.set(0, 1.72, -0.05);
    beanie.rotation.x = -0.25;
    tumblePivot.add(beanie);

    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshStandardMaterial({ color: 0xecd5b0, roughness: 0.75 }));
    sack.position.set(0, 0.82, -0.44);
    tumblePivot.add(sack);

    const carryAnchor = new THREE.Group();
    carryAnchor.position.set(0, 1.95, 0);
    tumblePivot.add(carryAnchor);

    const starsGroup = new THREE.Group();
    starsGroup.position.set(0, 2.15, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const st = new THREE.Mesh(G.geo.star, G.mat.star);
      st.position.set(Math.cos(a) * 0.64, 0, Math.sin(a) * 0.64);
      starsGroup.add(st);
    }
    starsGroup.visible = false;
    root.add(starsGroup);

    root.userData = { tumblePivot, carryAnchor, starsGroup };
    return root;
  }

  // ===== TROPICAL RESORT ISLAND WORLD BUILDER (INSTANCED BATCHING FOR <140 DRAWS) =====
  function addObstacle(minX, maxX, minZ, maxZ) {
    S.obstacles.push({ minX, maxX, minZ, maxZ });
  }

  function buildResortWorld() {
    // Scratch matrix helpers for static & animated InstancedMesh batching
    const tmpObj = new THREE.Group();
    const tmpPMat = new THREE.Matrix4();
    const tmpLMat = new THREE.Matrix4();
    const tmpFMat = new THREE.Matrix4();
    const tmpCol = new THREE.Color();

    function pushTransform(arr, sx, sy, sz, px, py, pz, rx, ry, rz, parentMat) {
      tmpObj.position.set(px || 0, py || 0, pz || 0);
      tmpObj.rotation.set(rx || 0, ry || 0, rz || 0);
      tmpObj.scale.set(sx, sy, sz);
      tmpObj.updateMatrix();
      if (parentMat) {
        tmpLMat.copy(tmpObj.matrix);
        tmpFMat.multiplyMatrices(parentMat, tmpLMat);
        arr.push(tmpFMat.clone());
      } else {
        arr.push(tmpObj.matrix.clone());
      }
    }

    function commitInst(geo, mat, mats, opts = {}) {
      if (!mats.length) return null;
      const im = new THREE.InstancedMesh(geo, mat, mats.length);
      for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
      if (opts.colors) {
        for (let i = 0; i < opts.colors.length; i++) {
          im.setColorAt(i, tmpCol.setHex(opts.colors[i]));
        }
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
      }
      im.instanceMatrix.needsUpdate = true;
      im.frustumCulled = opts.frustumCulled !== undefined ? opts.frustumCulled : false;
      im.castShadow = !!opts.castShadow;
      im.receiveShadow = !!opts.receiveShadow;
      G.scene.add(im);
      return im;
    }

    // Batched static instance buckets (1 draw per geometry+material pair!)
    const aoMats = [];
    const limBoxes = [], limCyls = [];
    const goldBoxes = [], goldSpheres = [];
    const emeraldSpheres = [], bougBushes = [], glassPanes = [], shutters = [];
    const palmPlanters = [], palmSoils = [], palmTrunks = [], palmCocos = [];
    const palmLeafBaseMats = [], palmLeafMidMats = [];
    const pedHomeBases = [], pedVillaBases = [], pedHomeCaps = [], pedVillaCaps = [], pedVillaCapCols = [];
    const pedRingData = [];
    const umbCanopyBuckets = { coral: [], aqua: [], mango: [] };
    const umbCushionBuckets = { coral: [], aqua: [], mango: [] };
    const umbPoles = [];
    const isletMounds = [], isletBushes = [];

    function pushAO(radius, x, z, y = 0.025) {
      pushTransform(aoMats, radius * 2, radius * 2, 1, x, y, z, -Math.PI / 2, 0, 0);
    }

    function queuePedestal(x, z, isHome, accentHex) {
      const baseY = isHome ? 0.14 : 0.04;
      pushAO(1.38, x, z, baseY + 0.01);
      if (isHome) {
        pushTransform(pedHomeBases, 1, 1, 1, x, baseY + 0.22, z);
        pushTransform(pedHomeCaps, 1, 1, 1, x, baseY + 0.50, z);
      } else {
        pushTransform(pedVillaBases, 1, 1, 1, x, baseY + 0.22, z);
        pushTransform(pedVillaCaps, 1, 1, 1, x, baseY + 0.50, z);
        pedVillaCapCols.push(accentHex);
      }
      const ringIdx = pedRingData.length;
      pedRingData.push({ x, y: baseY + 0.04, z, angle: ringIdx * 0.4, color: isHome ? 0x1ee3c2 : accentHex });
      return { ringIdx, petY: baseY + 0.58 };
    }

    function queuePalm(x, z, scale = 1, leanAngle = 0) {
      pushAO(2.2 * scale, x, z, 0.03);
      pushTransform(palmPlanters, scale, 1, scale, x, 0.21, z);
      pushTransform(palmSoils, scale, 1, scale, x, 0.22, z);

      tmpObj.position.set(x, 0, z);
      tmpObj.rotation.set(0, leanAngle, 0);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      tmpPMat.copy(tmpObj.matrix);

      let ty = 0.35;
      let tx = 0;
      const segs = 6;
      for (let i = 0; i < segs; i++) {
        const t = i / (segs - 1);
        const rMid = (0.325 - t * 0.14) * scale;
        const segH = 0.92 * scale;
        pushTransform(palmTrunks, rMid, segH, rMid, tx, ty + segH * 0.5, 0, 0, 0, -0.09 * (i + 1), tmpPMat);
        tx += Math.sin(0.09 * (i + 1)) * segH * 0.78;
        ty += segH * 0.93;
      }

      // World position of palm crown
      const cosL = Math.cos(leanAngle);
      const sinL = Math.sin(leanAngle);
      const crownX = x + tx * cosL;
      const crownZ = z - tx * sinL;
      const crownY = ty;

      for (let c = 0; c < 3; c++) {
        const ca = (c / 3) * Math.PI * 2 + leanAngle;
        pushTransform(palmCocos, scale, scale, scale, crownX + Math.cos(ca) * 0.24 * scale, crownY - 0.18 * scale, crownZ + Math.sin(ca) * 0.24 * scale);
      }

      const startLeafIdx = palmLeafBaseMats.length;
      for (let f = 0; f < 7; f++) {
        palmLeafBaseMats.push(new THREE.Matrix4());
        palmLeafMidMats.push(new THREE.Matrix4());
      }
      S.palms.push({ x: crownX, y: crownY, z: crownZ, scale, leanAngle, startIdx: startLeafIdx, phase: rand(0, Math.PI * 2) });
      addObstacle(x - 0.9 * scale, x + 0.9 * scale, z - 0.9 * scale, z + 0.9 * scale);
    }

    function queueUmbrella(x, z, bucketKey, yaw = 0) {
      pushAO(2.0, x, z, 0.03);
      tmpObj.position.set(x, 0, z);
      tmpObj.rotation.set(0, yaw, 0);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      tmpPMat.copy(tmpObj.matrix);

      pushTransform(limCyls, 0.47, 0.18, 0.47, 0, 0.09, 0, 0, 0, 0, tmpPMat);
      pushTransform(umbPoles, 0.075, 3.0, 0.075, 0, 1.55, 0, 0, 0, 0, tmpPMat);
      pushTransform(umbCanopyBuckets[bucketKey], 1, 1, 1, 0, 3.12, 0, 0, 0, 0, tmpPMat);
      pushTransform(goldSpheres, 0.14, 0.14, 0.14, 0, 3.55, 0, 0, 0, 0, tmpPMat);
      pushTransform(limBoxes, 0.95, 0.26, 2.05, 1.25, 0.22, 0.1, 0, 0, 0, tmpPMat);
      pushTransform(umbCushionBuckets[bucketKey], 0.84, 0.12, 1.85, 1.25, 0.39, 0.1, 0, 0, 0, tmpPMat);
      addObstacle(x - 0.5, x + 0.5, z - 0.5, z + 0.5);
    }

    // 1. Tropical Infinity Pool Water Surround
    G.waterMat = createTropicalWaterMaterial();
    const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), G.waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = -1.12;
    G.scene.add(waterMesh);

    // 2. Main Raised Resort Courtyard Island Deck (Terracotta PBR + Limestone Seawall)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(48.2, 1.5, 46.2), G.mat.plaza);
    deck.position.set(0, -0.75, 0);
    deck.receiveShadow = true;
    G.scene.add(deck);

    // Crisp cream limestone resort seawall rim around island perimeter (batched!)
    const rimH = 0.34;
    [
      [0, -23.15, 48.8, 0.8],
      [0,  23.15, 48.8, 0.8],
      [-24.15, 0, 0.8, 46.8],
      [ 24.15, 0, 0.8, 46.8],
    ].forEach(([rx, rz, rw, rd]) => {
      pushTransform(limBoxes, rw, rimH, rd, rx, rimH * 0.5 - 0.1, rz);
    });

    // Central Sun-Compass Mosaic Plaza Inlay
    const mosaicMesh = new THREE.Mesh(
      new THREE.CircleGeometry(6.6, 28),
      new THREE.MeshStandardMaterial({
        map: G.tex.mosaic,
        roughness: 0.42,
        metalness: 0.08,
        envMapIntensity: 1.0,
      })
    );
    mosaicMesh.rotation.x = -Math.PI / 2;
    mosaicMesh.position.set(0, 0.02, -1.0);
    mosaicMesh.receiveShadow = true;
    G.scene.add(mosaicMesh);

    // 3. PLAYER HOME VAULT PAD (South Courtyard, z = +15.2)
    const vaultDeck = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.28, 9.2), G.mat.vaultMarble);
    vaultDeck.position.set(0, 0.0, 15.2);
    vaultDeck.receiveShadow = true;
    G.scene.add(vaultDeck);

    // Gold-trim corner bollards & emerald vault archway pillars (batched!)
    [-6.5, 6.5].forEach((bx) => {
      [10.8, 19.5].forEach((bz) => {
        pushTransform(limCyls, 0.35, 1.35, 0.35, bx, 0.68, bz);
        pushTransform(emeraldSpheres, 0.28, 0.28, 0.28, bx, 1.52, bz);
        pushAO(0.85, bx, bz, 0.15);
      });
    });

    [-4.2, 4.2].forEach((px) => {
      pushTransform(limCyls, 0.48, 4.4, 0.48, px, 2.2, 10.7);
      pushTransform(goldBoxes, 1.15, 0.36, 1.15, px, 4.5, 10.7);
      addObstacle(px - 0.55, px + 0.55, 10.15, 11.25);
    });
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.55, 0.85), G.mat.vaultMarble);
    archBeam.position.set(0, 4.82, 10.7);
    archBeam.castShadow = true;
    G.scene.add(archBeam);
    const archCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), G.mat.emeraldGlow);
    archCrest.position.set(0, 5.45, 10.7);
    G.scene.add(archCrest);

    // Vault Energy Lock Shield Barrier
    const barrierGroup = new THREE.Group();
    barrierGroup.position.set(0, 0.2, 10.7);
    const barMat = new THREE.MeshStandardMaterial({
      color: 0x26f7dc,
      emissive: 0x10e5c8,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.72,
      roughness: 0.12,
    });
    const barInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 7.6, 6), barMat, 4);
    for (let i = 0; i < 4; i++) {
      tmpObj.position.set(0, 0.75 + i * 0.85, 0);
      tmpObj.rotation.set(0, 0, Math.PI / 2);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      barInst.setMatrixAt(i, tmpObj.matrix);
    }
    barInst.instanceMatrix.needsUpdate = true;
    barrierGroup.add(barInst);
    const glassShield = new THREE.Mesh(
      new THREE.PlaneGeometry(7.6, 3.6),
      new THREE.MeshBasicMaterial({
        color: 0x2ef7df,
        transparent: true,
        opacity: 0.20,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    glassShield.position.y = 2.0;
    barrierGroup.add(glassShield);
    barrierGroup.visible = false;
    G.scene.add(barrierGroup);
    G.vaultBarrierGroup = barrierGroup;

    // Glowing Home Drop-Off Beacon Ring (rotates on rotation.y!)
    const dropMat = new THREE.MeshBasicMaterial({
      color: 0x18e8c6,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    G.homeDropRing = createFlatRingSpinner(1.5, 2.05, 24, dropMat, 0.17);
    G.homeDropRing.position.set(0, 0.17, 11.4);
    G.scene.add(G.homeDropRing);

    // 6 Home Vault Pedestals (batched!)
    S.homePedestals = [];
    const homeCoords = [
      [-3.7, 13.6], [0, 13.6], [3.7, 13.6],
      [-3.7, 17.2], [0, 17.2], [3.7, 17.2],
    ];
    homeCoords.forEach(([px, pz], idx) => {
      const vis = queuePedestal(px, pz, true, 0x18e0bd);
      S.homePedestals.push({
        idx,
        x: px,
        z: pz,
        vis,
        pet: null,
        petMesh: null,
      });
    });

    // 4. THREE PASTEL STUCCO RIVAL VILLA COMPOUNDS
    const villaDefs = [
      {
        id: 'coral',
        name: 'Coral Flamingo Villa',
        cx: -16.8,
        cz: -1.8,
        stucco: 0xffa694,
        accent: 0xff635c,
        stripe: G.tex.coralStripe,
        openDir: 'east',
        pool: ['capybara', 'shark', 'dragon_egg'],
        pedCoords: [[-15.2, -5.0], [-17.4, -1.8], [-15.2, 1.4]],
        guardSpawns: [[-12.5, -1.8]],
        isVip: false,
      },
      {
        id: 'mint',
        name: 'Mint Breeze Villa',
        cx: 16.8,
        cz: -1.8,
        stucco: 0x8be2ce,
        accent: 0x15b8a6,
        stripe: G.tex.aquaStripe,
        openDir: 'west',
        pool: ['capybara', 'shark', 'galaxy_cat'],
        pedCoords: [[15.2, -5.0], [17.4, -1.8], [15.2, 1.4]],
        guardSpawns: [[12.5, -1.8]],
        isVip: false,
      },
      {
        id: 'mango',
        name: 'Mango Sunset Villa',
        cx: 0,
        cz: -15.8,
        stucco: 0xffc66e,
        accent: 0xff941a,
        stripe: G.tex.mangoStripe,
        openDir: 'south',
        pool: ['dragon_egg', 'galaxy_cat', 'unicorn'],
        pedCoords: [[-4.2, -16.2], [0, -17.4], [4.2, -16.2]],
        guardSpawns: [[-3.4, -11.8], [3.4, -11.8]],
        isVip: true,
      },
    ];

    S.villas = [];
    G.villaDetails = [];
    const villaStuccoBoxes = [], villaStuccoCols = [];
    const villaRoofBoxes = [];

    villaDefs.forEach((vd) => {
      pushTransform(limBoxes, vd.isVip ? 14.4 : 9.4, 0.16, vd.isVip ? 9.2 : 12.0, vd.cx, 0.0, vd.cz);

      if (vd.openDir === 'east') {
        pushTransform(villaStuccoBoxes, 1.6, 5.2, 12.2, vd.cx - 4.4, 2.6, vd.cz);
        villaStuccoCols.push(vd.stucco);
        addObstacle(vd.cx - 5.3, vd.cx - 3.5, vd.cz - 6.2, vd.cz + 6.2);

        pushTransform(villaRoofBoxes, 4.2, 0.65, 13.0, vd.cx - 3.4, 5.4, vd.cz, 0, 0, -0.14);

        [-5.6, 5.6].forEach((dz) => {
          pushTransform(villaStuccoBoxes, 4.2, 3.8, 1.2, vd.cx - 2.3, 1.9, vd.cz + dz);
          villaStuccoCols.push(vd.stucco);
          addObstacle(vd.cx - 4.4, vd.cx - 0.1, vd.cz + dz - 0.65, vd.cz + dz + 0.65);
          pushTransform(bougBushes, 0.75, 0.75, 0.75, vd.cx + 0.2, 0.72, vd.cz + dz);
        });
      } else if (vd.openDir === 'west') {
        pushTransform(villaStuccoBoxes, 1.6, 5.2, 12.2, vd.cx + 4.4, 2.6, vd.cz);
        villaStuccoCols.push(vd.stucco);
        addObstacle(vd.cx + 3.5, vd.cx + 5.3, vd.cz - 6.2, vd.cz + 6.2);

        pushTransform(villaRoofBoxes, 4.2, 0.65, 13.0, vd.cx + 3.4, 5.4, vd.cz, 0, 0, 0.14);

        [-5.6, 5.6].forEach((dz) => {
          pushTransform(villaStuccoBoxes, 4.2, 3.8, 1.2, vd.cx + 2.3, 1.9, vd.cz + dz);
          villaStuccoCols.push(vd.stucco);
          addObstacle(vd.cx + 0.1, vd.cx + 4.4, vd.cz + dz - 0.65, vd.cz + dz + 0.65);
          pushTransform(bougBushes, 0.75, 0.75, 0.75, vd.cx - 0.2, 0.72, vd.cz + dz);
        });
      } else {
        // Grand North VIP Mango Sunset Villa
        pushTransform(villaStuccoBoxes, 14.8, 6.0, 1.8, vd.cx, 3.0, vd.cz - 4.4);
        villaStuccoCols.push(vd.stucco);
        addObstacle(vd.cx - 7.5, vd.cx + 7.5, vd.cz - 5.4, vd.cz - 3.4);

        pushTransform(villaRoofBoxes, 15.6, 0.72, 4.6, vd.cx, 6.2, vd.cz - 3.2, 0.14, 0, 0);

        // Mediterranean Resort Cupola Dome & Carpet (distance-cullable detail group)
        const vipDetail = new THREE.Group();
        const stuccoMat = G.mat.makeStucco(vd.stucco);
        const cupolaBase = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 1.4, 10), stuccoMat);
        cupolaBase.position.set(vd.cx, 6.9, vd.cz - 4.2);
        vipDetail.add(cupolaBase);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(2.35, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), G.mat.roofTile);
        dome.position.set(vd.cx, 7.5, vd.cz - 4.2);
        vipDetail.add(dome);
        const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), G.mat.goldGlow);
        finial.position.set(vd.cx, 10.2, vd.cz - 4.2);
        vipDetail.add(finial);
        const carpet = new THREE.Mesh(
          new THREE.PlaneGeometry(3.6, 8.2),
          new THREE.MeshStandardMaterial({ color: 0xff5a5f, roughness: 0.65 })
        );
        carpet.rotation.x = -Math.PI / 2;
        carpet.position.set(0, 0.10, vd.cz + 1.0);
        vipDetail.add(carpet);
        G.scene.add(vipDetail);
        G.villaDetails.push({ group: vipDetail, x: vd.cx, z: vd.cz });

        pushTransform(limBoxes, 15.2, 0.42, 2.15, vd.cx, 5.75, vd.cz - 4.35);

        [-4.2, 0, 4.2].forEach((wx) => {
          pushTransform(limBoxes, 1.9, 2.35, 0.26, vd.cx + wx, 3.65, vd.cz - 3.46);
          pushTransform(glassPanes, 1.45, 1.9, 0.30, vd.cx + wx, 3.65, vd.cz - 3.44);
          [-1.08, 1.08].forEach((sx) => {
            pushTransform(shutters, 0.42, 2.0, 0.28, vd.cx + wx + sx, 3.65, vd.cz - 3.44);
          });
        });

        [-6.6, 6.6].forEach((dx) => {
          pushTransform(villaStuccoBoxes, 1.4, 4.4, 4.4, dx, 2.2, vd.cz - 2.2);
          villaStuccoCols.push(vd.stucco);
          addObstacle(dx - 0.75, dx + 0.75, vd.cz - 4.4, vd.cz + 0.1);
        });
      }

      // Villa Pet Pedestals (batched!)
      const pedestals = vd.pedCoords.map(([px, pz], pIdx) => {
        const vis = queuePedestal(px, pz, false, vd.accent);
        return {
          villaId: vd.id,
          idx: pIdx,
          x: px,
          z: pz,
          vis,
          pet: null,
          petMesh: null,
          respawnTimer: 0,
        };
      });

      S.villas.push({ ...vd, pedestals });
    });

    // 5. Lush Swaying Palm Trees & Striped Resort Sun Umbrellas (all batched!)
    queuePalm(-19.5, 15.5, 1.15, 0.6);
    queuePalm( 19.5, 15.5, 1.15, 2.5);
    queuePalm(-19.5, -16.8, 1.2, -0.5);
    queuePalm( 19.5, -16.8, 1.2, 3.6);
    queuePalm(-9.6, 7.6, 0.94, 0.3);
    queuePalm( 9.6, 7.6, 0.94, 2.8);
    queuePalm(-8.4, -10.8, 0.92, -0.4);
    queuePalm( 8.4, -10.8, 0.92, 3.4);

    queueUmbrella(-11.8, -10.4, 'coral', 0.4);
    queueUmbrella( 11.8, -10.4, 'aqua', -0.4);
    queueUmbrella(-14.6, 11.2, 'mango', 0.9);
    queueUmbrella( 14.6, 11.2, 'coral', -0.9);

    // 6. Floating Infinity Pool Resort Props (distance-cullable!)
    const buildFloatie = (x, z, colorHex, isRing) => {
      const g = new THREE.Group();
      g.position.set(x, -0.95, z);
      if (isRing) {
        const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.24, metalness: 0.08, envMapIntensity: 1.2 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.42, 8, 16), mat);
        ring.rotation.x = Math.PI / 2;
        g.add(ring);
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.1, 8), mat);
        neck.position.set(0, 0.65, 1.05);
        g.add(neck);
        const fHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), mat);
        fHead.position.set(0, 1.22, 1.15);
        g.add(fHead);
      } else {
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.85, 10, 8),
          new THREE.MeshStandardMaterial({ map: G.tex.mangoStripe, roughness: 0.2 })
        );
        g.add(ball);
      }
      G.scene.add(g);
      S.floaties.push({ group: g, x, z, baseY: -0.95, phase: rand(0, Math.PI * 2) });
    };
    buildFloatie(-28.5, 7.5, 0xff6fa8, true);
    buildFloatie(29.0, -9.5, 0xff82b2, true);
    buildFloatie(27.5, 10.5, 0xff9f1c, false);
    buildFloatie(-27.8, -12.5, 0x18c4b8, false);

    // Distant sunny lagoon sandbar islets (batched!)
    [
      [-48, -58, 9], [52, -54, 10], [-66, 12, 10], [66, 16, 11],
    ].forEach(([ix, iz, ir]) => {
      pushTransform(isletMounds, ir * 1.25, ir * 0.24, ir * 0.85, ix, -1.65, iz);
      pushTransform(isletBushes, ir * 0.22, ir * 0.22, ir * 0.22, ix, 0.4, iz);
    });

    // Commit ALL batched static & semi-static resort props into InstancedMeshes!
    commitInst(G.geo.aoPlane, G.mat.contactAO, aoMats);
    commitInst(G.geo.unitBox, G.mat.limestone, limBoxes, { receiveShadow: true });
    commitInst(G.geo.unitCyl8, G.mat.limestone, limCyls, { castShadow: false, receiveShadow: true });
    commitInst(G.geo.unitBox, G.mat.gold, goldBoxes);
    commitInst(G.geo.unitSphere8, G.mat.gold, goldSpheres);
    commitInst(G.geo.unitSphere8, G.mat.emeraldGlow, emeraldSpheres);
    commitInst(new THREE.DodecahedronGeometry(1, 0), G.mat.bougainvillea, bougBushes);
    commitInst(G.geo.unitBox, new THREE.MeshStandardMaterial({ color: 0x5be3f0, emissive: 0x1aa4b8, emissiveIntensity: 0.28, roughness: 0.14, metalness: 0.55 }), glassPanes);
    commitInst(G.geo.unitBox, new THREE.MeshStandardMaterial({ color: 0x18a89d, roughness: 0.48 }), shutters);
    commitInst(G.geo.unitBox, G.mat.stuccoNeutral, villaStuccoBoxes, { colors: villaStuccoCols, castShadow: true, receiveShadow: true });
    commitInst(G.geo.unitBox, G.mat.roofTile, villaRoofBoxes, { castShadow: true, receiveShadow: true });
    commitInst(new THREE.CylinderGeometry(0.95, 1.05, 0.42, 10), G.mat.roofTile, palmPlanters, { receiveShadow: true });
    commitInst(new THREE.CylinderGeometry(0.84, 0.84, 0.44, 8), new THREE.MeshStandardMaterial({ color: 0x6f4b32, roughness: 0.92 }), palmSoils);
    commitInst(G.geo.unitCyl8, G.mat.palmBark, palmTrunks.concat(umbPoles), { castShadow: false });
    commitInst(new THREE.SphereGeometry(0.20, 6, 5), new THREE.MeshStandardMaterial({ color: 0x6c3e20, roughness: 0.65 }), palmCocos);

    // Animated swaying palm frond InstancedMeshes (2 draws total for all 112 frond segments!)
    const leafBaseGeo = new THREE.BoxGeometry(1.45, 0.10, 0.52);
    const leafMidGeo = new THREE.ConeGeometry(0.46, 1.85, 4);
    G.instPalmLeafBase = new THREE.InstancedMesh(leafBaseGeo, G.mat.palmLeaf, palmLeafBaseMats.length);
    G.instPalmLeafBase.frustumCulled = false;
    G.instPalmLeafBase.castShadow = false;
    G.scene.add(G.instPalmLeafBase);
    G.instPalmLeafMid = new THREE.InstancedMesh(leafMidGeo, G.mat.palmLeaf, palmLeafMidMats.length);
    G.instPalmLeafMid.frustumCulled = false;
    G.instPalmLeafMid.castShadow = false;
    G.scene.add(G.instPalmLeafMid);

    // Striped Umbrella Canopies & Cushions (1 shared material per stripe pattern!)
    const canopyGeo = new THREE.ConeGeometry(2.15, 0.82, 10);
    const stripeMap = { coral: G.tex.coralStripe, aqua: G.tex.aquaStripe, mango: G.tex.mangoStripe };
    ['coral', 'aqua', 'mango'].forEach((k) => {
      const mat = new THREE.MeshStandardMaterial({ map: stripeMap[k], roughness: 0.58, side: THREE.DoubleSide });
      commitInst(canopyGeo, mat, umbCanopyBuckets[k]);
      commitInst(G.geo.unitBox, mat, umbCushionBuckets[k]);
    });

    // Vault & Villa Pedestals (4 static draws + 1 animated spinning rings draw!)
    commitInst(G.geo.pedestalBase, G.mat.vaultMarble, pedHomeBases, { receiveShadow: true });
    commitInst(G.geo.pedestalBase, G.mat.limestone, pedVillaBases, { receiveShadow: true });
    commitInst(G.geo.pedestalCap, G.mat.gold, pedHomeCaps, { receiveShadow: true });
    commitInst(G.geo.pedestalCap, G.mat.stuccoNeutral, pedVillaCaps, { colors: pedVillaCapCols, receiveShadow: true });

    G.pedRingMeta = pedRingData;
    G.instPedRings = new THREE.InstancedMesh(G.geo.pedRing, G.mat.pedRingInst, pedRingData.length);
    G.instPedRings.frustumCulled = false;
    for (let i = 0; i < pedRingData.length; i++) {
      const r = pedRingData[i];
      tmpObj.position.set(r.x, r.y, r.z);
      tmpObj.rotation.set(0, r.angle, 0);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      G.instPedRings.setMatrixAt(i, tmpObj.matrix);
      G.instPedRings.setColorAt(i, tmpCol.setHex(r.color));
    }
    G.instPedRings.instanceMatrix.needsUpdate = true;
    if (G.instPedRings.instanceColor) G.instPedRings.instanceColor.needsUpdate = true;
    G.scene.add(G.instPedRings);

    // Distant lagoon islets (2 draws total)
    commitInst(G.geo.unitSphere8, new THREE.MeshStandardMaterial({ color: 0xf4d29a, roughness: 0.85 }), isletMounds);
    commitInst(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x2fb36c, roughness: 0.65 }), isletBushes);

    // Instanced Coins & Spark Particles Pools (2 draws total!)
    G.instCoins = new THREE.InstancedMesh(G.geo.coin, G.mat.coin, 120);
    G.instCoins.count = 0;
    G.instCoins.frustumCulled = false;
    G.instCoins.castShadow = false;
    G.scene.add(G.instCoins);

    G.instParticles = new THREE.InstancedMesh(G.geo.particle, G.mat.particleInst, 140);
    G.instParticles.count = 0;
    G.instParticles.frustumCulled = false;
    G.instParticles.castShadow = false;
    G.instParticles.setColorAt(0, tmpCol.setHex(0xffffff));
    G.scene.add(G.instParticles);

    // 7. Golden Tropical Raid Chest at Center Plaza
    const chestGroup = new THREE.Group();
    chestGroup.position.set(0, 0.05, -1.0);
    const chestMat = new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.34, metalness: 0.2 });
    const chestBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.92, 1.05), chestMat);
    chestBox.position.y = 0.46;
    chestBox.castShadow = true;
    chestGroup.add(chestBox);
    const chestLid = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.53, 1.54, 8, 1, false, 0, Math.PI), chestMat);
    chestLid.rotation.z = Math.PI / 2;
    chestLid.position.y = 0.92;
    chestGroup.add(chestLid);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 1.14), G.mat.goldGlow);
    clasp.position.y = 0.86;
    chestGroup.add(clasp);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 1.12), G.mat.gold);
    trim.position.y = 0.92;
    chestGroup.add(trim);

    const chestBeaconMat = new THREE.MeshBasicMaterial({
      color: 0xffc83b,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const chestBeacon = createFlatRingSpinner(1.25, 1.68, 20, chestBeaconMat, 0.05);
    chestGroup.add(chestBeacon);
    chestGroup.visible = false;
    G.scene.add(chestGroup);
    G.chestGroup = chestGroup;
    G.chestBeacon = chestBeacon;
  }

  // ===== PET SPAWNING & INCOME CALCULATION =====
  function makePetData(petId, forceMutation = null) {
    let mut = forceMutation;
    if (!mut) {
      const r = Math.random();
      mut = r < 0.07 ? 'rainbow' : r < 0.24 ? 'gold' : 'normal';
    }
    const base = PET_TYPES[petId] || PET_TYPES.capybara;
    const m = MUTATIONS[mut] || MUTATIONS.normal;
    return {
      id: base.id,
      name: (m.label ? m.label + ' ' : '') + base.name,
      shortName: base.shortName,
      rarity: base.rarity,
      mutation: mut,
      rate: Math.round(base.baseRate * m.mult),
      value: Math.round(base.value * m.mult),
      weight: base.weight,
    };
  }

  function placePetOnPedestal(ped, petData) {
    if (ped.petMesh) {
      G.scene.remove(ped.petMesh);
      ped.petMesh = null;
    }
    ped.pet = petData;
    if (petData) {
      const mesh = createPetMesh(petData.id, petData.mutation);
      mesh.position.set(ped.x, ped.vis.petY, ped.z);
      G.scene.add(mesh);
      ped.petMesh = mesh;
    }
  }

  function seedInitialPetsAndEntities() {
    // Seed 1 starter Golden Capybara in Player Home Vault so passive $/s starts immediately!
    placePetOnPedestal(S.homePedestals[1], makePetData('capybara', 'normal'));

    // Stock all 3 Rival Villas with distinct Bobblehead Mythic Pets
    S.villas.forEach((v) => {
      v.pedestals.forEach((ped, idx) => {
        const pid = v.pool[idx % v.pool.length];
        const forceMut = v.isVip && idx === 1 ? 'gold' : null;
        placePetOnPedestal(ped, makePetData(pid, forceMut));
      });
    });

    // Spawn 5 Enraged 2-Hit Rival Guards
    S.guards = [];
    S.villas.forEach((v) => {
      v.guardSpawns.forEach(([gx, gz]) => {
        const mesh = buildGuardMesh(v.isVip, v.accent);
        mesh.position.set(gx, 0, gz);
        G.scene.add(mesh);
        S.guards.push({
          villaId: v.id,
          isElite: v.isVip,
          homeX: gx,
          homeZ: gz,
          x: gx,
          z: gz,
          y: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          rotY: 0,
          hp: 2,
          maxHp: 2,
          state: 'patrol', // 'patrol' | 'chase' | 'tumble' | 'dazed'
          dazeTimer: 0,
          enrageTimer: 0,
          patrolPhase: rand(0, Math.PI * 2),
          walkPhase: 0,
          tumbleRX: 0,
          tumbleRZ: 0,
          flashTimer: 0,
          mesh,
        });
      });
    });
    // Plus 1 roaming plaza guard near north-center
    const plazaGuardMesh = buildGuardMesh(false, 0xff6b5a);
    plazaGuardMesh.position.set(0, 0, -6.2);
    G.scene.add(plazaGuardMesh);
    S.guards.push({
      villaId: 'plaza',
      isElite: false,
      homeX: 0,
      homeZ: -6.2,
      x: 0,
      z: -6.2,
      y: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rotY: 0,
      hp: 2,
      maxHp: 2,
      state: 'patrol',
      dazeTimer: 0,
      enrageTimer: 0,
      patrolPhase: 0.7,
      walkPhase: 0,
      tumbleRX: 0,
      tumbleRZ: 0,
      flashTimer: 0,
      mesh: plazaGuardMesh,
    });

    // Spawn 2 Sneaky Rival Thieves
    S.thieves = [];
    [
      { x: -9.5, z: -8.0, hex: 0x8b5cf6, raidDelay: 12 },
      { x: 9.5,  z: -8.0, hex: 0x0ea5e9, raidDelay: 24 },
    ].forEach((td, i) => {
      const mesh = buildRivalThiefMesh(td.hex);
      mesh.position.set(td.x, 0, td.z);
      G.scene.add(mesh);
      S.thieves.push({
        id: i,
        x: td.x,
        z: td.z,
        y: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rotY: 0,
        state: 'roam', // 'roam' | 'raid_player' | 'flee' | 'tumble' | 'dazed'
        raidCooldown: td.raidDelay,
        targetPed: null,
        stolenPet: null,
        stolenMesh: null,
        dazeTimer: 0,
        tumbleRX: 0,
        tumbleRZ: 0,
        roamX: rand(-11, 11),
        roamZ: rand(-8, 6),
        mesh,
      });
    });

    recomputeIncome();
  }

  function recomputeIncome() {
    const cfg = getCfg();
    const mult = Number(cfg.incomeMultiplier) || 1;
    let total = 0;
    for (const p of S.homePedestals) {
      if (p.pet) {
        total += p.pet.rate;
        if (p.pet.rate > S.bestPetRate) {
          S.bestPetRate = p.pet.rate;
          S.bestPetName = p.pet.name;
        }
      }
    }
    S.cashRate = Math.round(total * mult);
    if (S.cashRate > S.bestRate) {
      S.bestRate = S.cashRate;
      submitScoreDebounced();
    }
  }

  // ===== 3D EFFECTS: SHOCKWAVES, FLYING COINS, SPARKS, WORLD POPUPS =====
  function spawnSlapShockwave(x, z, radius, colorHex = 0xff5a2c) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ringSpin = new THREE.Group();
    ringSpin.position.set(x, 0.92, z);
    ringSpin.scale.setScalar(0.35);
    const tMesh = new THREE.Mesh(G.geo.shockTorus, mat);
    tMesh.rotation.x = Math.PI / 2;
    ringSpin.add(tMesh);

    const discMat = new THREE.MeshBasicMaterial({
      color: 0xffd23f,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const dMesh = new THREE.Mesh(G.geo.shockRing, discMat);
    dMesh.rotation.x = -Math.PI / 2;
    ringSpin.add(dMesh);
    G.scene.add(ringSpin);

    S.shockwaves.push({
      group: ringSpin,
      mat,
      discMat,
      age: 0,
      maxAge: 0.42,
      targetScale: radius * 0.96,
    });
  }

  function spawnCoinBurst(x, y, z, count, cashPerCoin, magnet = true) {
    for (let i = 0; i < count; i++) {
      if (S.coins.length >= 120) S.coins.shift();
      const a = rand(0, Math.PI * 2);
      const spd = rand(3.5, 8.2);
      S.coins.push({
        x, y, z,
        vx: Math.cos(a) * spd,
        vy: rand(6.2, 11.2),
        vz: Math.sin(a) * spd,
        rotY: rand(0, Math.PI * 2),
        age: 0,
        cash: cashPerCoin,
        magnet,
      });
    }
  }

  function spawnParticles(x, y, z, count, colorHex) {
    for (let i = 0; i < count; i++) {
      if (S.particles.length >= 140) S.particles.shift();
      const a = rand(0, Math.PI * 2);
      const spd = rand(2.5, 9.5);
      S.particles.push({
        x, y, z,
        vx: Math.cos(a) * spd,
        vy: rand(3.0, 9.5),
        vz: Math.sin(a) * spd,
        rotY: rand(0, Math.PI * 2),
        colorHex,
        age: 0,
        maxAge: rand(0.32, 0.58),
      });
    }
  }

  function spawnPopup(x, y, z, text, color = '#ff5a5f', scale = 1.0) {
    if (S.popups.length > 26) S.popups.shift();
    S.popups.push({
      x, y, z,
      text,
      color,
      scale,
      age: 0,
      maxAge: 1.05,
    });
  }

  function addCash(amount, popHud = true) {
    if (amount <= 0) return;
    S.cash += amount;
    advanceMicroGoal('cash', amount);
    if (popHud) {
      S.cashPopTimer = 0.24;
      if (UI.cashPill) {
        UI.cashPill.classList.remove('pop');
        void UI.cashPill.offsetWidth;
        UI.cashPill.classList.add('pop');
      }
    }
    S.saveDirty = true;
  }

  // ===== COMBAT: COMIC SLAP & 3D TUMBLE PHYSICS =====
  function getSlapRange() {
    const cfg = getCfg();
    return (4.4 + (S.upgrades.slap - 1) * 0.34) * Math.sqrt(Number(cfg.slapPower) || 1);
  }

  function getSlapDamage() {
    const cfg = getCfg();
    const pwr = Number(cfg.slapPower) || 1;
    // Lv 4+ or boosted slapPower can 1-hit KO guards; otherwise crisp 2-hit KO!
    return (S.upgrades.slap >= 4 || pwr >= 1.75) ? 2 : 1;
  }

  function getSlapKnockback() {
    const cfg = getCfg();
    return (16.5 + (S.upgrades.slap - 1) * 2.1) * (Number(cfg.slapPower) || 1);
  }

  function performSlap(forceFree = false) {
    if (S.phase !== 'play' || S.rouletteOpen) return;
    const p = S.player;
    if (!forceFree && (p.slapCd > 0 || p.stunTimer > 0)) return;

    AudioEngine.unlock();
    p.slapCdMax = Math.max(0.34, 0.58 - (S.upgrades.slap - 1) * 0.024);
    p.slapCd = p.slapCdMax;
    p.slapAnim = 1.0;

    if (UI.slapBtn) {
      UI.slapBtn.classList.add('pressed');
      setTimeout(() => UI.slapBtn && UI.slapBtn.classList.remove('pressed'), 120);
    }

    const range = getSlapRange();
    const dmg = getSlapDamage();
    const kb = getSlapKnockback();
    const fx = Math.sin(p.rotY);
    const fz = Math.cos(p.rotY);

    // Golden-Coral Blooming 3D Slap Shockwave Ring slightly in front of player
    spawnSlapShockwave(p.x + fx * 1.15, p.z + fz * 1.15, range, 0xff5429);
    spawnParticles(p.x + fx * 1.3, 1.1, p.z + fz * 1.3, 8, 0xffd147);

    let hits = 0;

    // Check Guards
    for (const g of S.guards) {
      if (g.state === 'tumble') continue;
      const dx = g.x - p.x;
      const dz = g.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d > range) continue;
      const nx = d > 0.01 ? dx / d : fx;
      const nz = d > 0.01 ? dz / d : fz;
      const dot = nx * fx + nz * fz;
      if (d > 2.8 && dot < -0.15) continue; // generous 195-degree swing + 360 inner blast

      hits++;
      g.hp -= dmg;
      g.flashTimer = 0.16;

      if (g.hp <= 0) {
        // FULL 3D TUMBLE LAUNCH BACKWARD WITH COMIC STARS!
        g.state = 'tumble';
        g.hp = 0;
        g.vx = nx * kb;
        g.vz = nz * kb;
        g.vy = rand(11.5, 14.8);
        g.tumbleRX = rand(9, 14);
        g.tumbleRZ = rand(-12, 12);
        g.dazeTimer = 3.6;
        g.mesh.userData.alertGroup.visible = false;
        g.mesh.userData.starsGroup.visible = true;
        S.guardsKo++;
        const bounty = Math.round((g.isElite ? 220 : 120) * (1 + Math.min(S.combo, 7) * 0.28));
        spawnCoinBurst(g.x, 1.3, g.z, g.isElite ? 8 : 5, Math.ceil(bounty / 6), true);
        spawnParticles(g.x, 1.3, g.z, 12, 0xff7043);
        spawnPopup(g.x, 2.6, g.z, 'KO! +' + fmtMoney(bounty), '#ff5a5f', 1.25);
      } else {
        // 1st Hit: heavy knockback stumble + stars + cash drop!
        g.state = 'dazed';
        g.enrageTimer = 7.0;
        g.vx = nx * (kb * 0.58);
        g.vz = nz * (kb * 0.58);
        g.vy = 5.4;
        g.dazeTimer = 0.72;
        g.mesh.userData.starsGroup.visible = true;
        const bonus = 45 + S.combo * 15;
        spawnCoinBurst(g.x, 1.2, g.z, 3, Math.ceil(bonus / 3), true);
        spawnParticles(g.x, 1.2, g.z, 8, 0xffc83b);
        spawnPopup(g.x, 2.4, g.z, 'SMACK!', '#ff9f1c', 1.1);
      }
    }

    // Check Sneaky Rival Thieves
    for (const th of S.thieves) {
      if (th.state === 'tumble') continue;
      const dx = th.x - p.x;
      const dz = th.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d > range + 0.4) continue;
      const nx = d > 0.01 ? dx / d : fx;
      const nz = d > 0.01 ? dz / d : fz;

      hits++;
      th.state = 'tumble';
      th.vx = nx * (kb * 1.12);
      th.vz = nz * (kb * 1.12);
      th.vy = rand(12.5, 16.0);
      th.tumbleRX = rand(10, 15);
      th.tumbleRZ = rand(-14, 14);
      th.dazeTimer = 4.2;
      th.mesh.userData.starsGroup.visible = true;

      // Return stolen pet safely to Home Vault if thief was escaping!
      let bounty = 180;
      if (th.stolenPet) {
        returnThiefPetToVault(th);
        bounty = 380;
        spawnPopup(th.x, 3.0, th.z, 'SAVED PET! +$380', '#13b8a6', 1.3);
      } else {
        spawnPopup(th.x, 2.6, th.z, 'THIEF KO! +$180', '#ff5a5f', 1.2);
      }
      spawnCoinBurst(th.x, 1.3, th.z, 7, Math.ceil(bounty / 7), true);
      spawnParticles(th.x, 1.3, th.z, 12, 0x26f0dd);
    }

    if (hits > 0) {
      S.slaps += hits;
      S.combo = Math.min(9, S.combo + hits);
      S.comboTimer = 4.6;
      S.hitStop = 0.065; // Crisp 65ms impact hit-stop!
      S.camZoom = 0.16;  // Juicy camZoom punch!
      S.camShake = Math.min(0.45, 0.24 + hits * 0.10);
      AudioEngine.playSlapHit(S.combo);
      hapticHeavy();
      advanceMicroGoal('slap', hits);
      if (S.combo >= 2) {
        advanceMicroGoal('combo', S.combo, true);
        spawnPopup(p.x, 2.9, p.z, S.combo + '× COMBO!', '#ff9f1c', 1.2);
      }
      S.saveDirty = true;
    } else {
      AudioEngine.playSlapSwing();
      hapticLight();
    }
  }

  function returnThiefPetToVault(th) {
    if (!th.stolenPet) return;
    const pet = th.stolenPet;
    th.stolenPet = null;
    if (th.stolenMesh) {
      th.mesh.userData.carryAnchor.remove(th.stolenMesh);
      th.stolenMesh = null;
    }
    const slot = S.homePedestals.find((p) => !p.pet) || S.homePedestals[0];
    if (slot) {
      placePetOnPedestal(slot, pet);
      recomputeIncome();
      AudioEngine.playDepositJackpot(false);
    }
  }

  // ===== PET CARRYING, DEPOSITING & VAULT LOCKS =====
  function attachCarryPet(petData) {
    const p = S.player;
    if (p.carryMesh) {
      G.playerGroup.userData.carryAnchor.remove(p.carryMesh);
      p.carryMesh = null;
    }
    p.carryPet = petData;
    if (petData) {
      const m = createPetMesh(petData.id, petData.mutation);
      m.scale.setScalar(0.84);
      G.playerGroup.userData.carryAnchor.add(m);
      p.carryMesh = m;
    }
  }

  function grabPetFromPedestal(villa, ped) {
    if (!ped.pet || S.player.carryPet) return;
    const pet = ped.pet;
    placePetOnPedestal(ped, null);
    ped.respawnTimer = villa.isVip ? 11.5 : 8.5;

    attachCarryPet(pet);
    S.camZoom = 0.12;
    const rarity = RARITY_META[pet.rarity];
    AudioEngine.playGrabPet(rarity.tier);
    hapticMedium();
    spawnParticles(ped.x, 1.4, ped.z, 14, rarity.glow);
    spawnPopup(ped.x, 2.7, ped.z, 'STOLE ' + pet.shortName + '!', rarity.css, 1.22);

    // Enrage guards belonging to this villa!
    for (const g of S.guards) {
      if (g.state === 'tumble' || g.state === 'dazed') continue;
      if (g.villaId === villa.id || dist2D(g.x, g.z, ped.x, ped.z) < 11) {
        g.state = 'chase';
        g.enrageTimer = 10.0;
        g.mesh.userData.alertGroup.visible = true;
      }
    }
  }

  function depositCarriedPet() {
    const p = S.player;
    if (!p.carryPet) return;
    const pet = p.carryPet;
    attachCarryPet(null);

    // Find open Home Vault pedestal, OR auto-replace lowest earning pet for bonus cash!
    let targetSlot = S.homePedestals.find((slot) => !slot.pet);
    let swapBonus = 0;

    if (!targetSlot) {
      let lowest = S.homePedestals[0];
      for (const slot of S.homePedestals) {
        if (slot.pet && lowest.pet && slot.pet.rate < lowest.pet.rate) lowest = slot;
      }
      if (lowest.pet && pet.rate > lowest.pet.rate) {
        swapBonus = Math.round(lowest.pet.value * 0.65);
        targetSlot = lowest;
      } else {
        // Already stronger vault: pay instant mega heist cash payout!
        const payout = Math.round(pet.value * 0.9);
        addCash(payout, true);
        spawnCoinBurst(p.x, 1.4, p.z, 14, 0, true);
        spawnPopup(p.x, 3.0, p.z, 'VAULT PAYOUT +' + fmtMoney(payout), '#ff9f1c', 1.3);
        AudioEngine.playDepositJackpot(true);
        hapticHeavy();
        S.heists++;
        advanceMicroGoal('heist', 1);
        S.saveDirty = true;
        return;
      }
    }

    placePetOnPedestal(targetSlot, pet);
    recomputeIncome();
    S.heists++;
    const heistBonus = Math.round(pet.rate * 2.2) + swapBonus;
    addCash(heistBonus, true);

    spawnCoinBurst(targetSlot.x, 1.4, targetSlot.z, 12, 0, true);
    spawnParticles(targetSlot.x, 1.5, targetSlot.z, 18, RARITY_META[pet.rarity].glow);
    spawnPopup(targetSlot.x, 2.9, targetSlot.z, '+' + fmtMoney(pet.rate) + '/s VAULTED!', '#10b981', 1.3);
    AudioEngine.playDepositJackpot(RARITY_META[pet.rarity].tier >= 3);
    hapticHeavy();
    S.camZoom = 0.14;
    advanceMicroGoal('heist', 1);
    S.saveDirty = true;
  }

  function activateVaultLock() {
    if (S.vaultLockTimer > 0 || S.vaultLockCd > 0) return;
    const cfg = getCfg();
    const baseSec = Number(cfg.doorOpenSeconds) || 14;
    S.vaultLockTimer = baseSec + (S.upgrades.vault - 1) * 3.5;
    S.vaultLockCd = Math.max(8, 22 - (S.upgrades.vault - 1) * 1.4);
    AudioEngine.playUpgrade();
    hapticMedium();
    spawnSlapShockwave(0, 10.8, 5.2, 0x1ee3c2);
    spawnPopup(0, 3.4, 10.8, 'VAULT LOCKED!', '#0f9f94', 1.25);
  }

  // ===== UPGRADES (SPEED, SLAP FORCE, VAULT LOCKS) =====
  function getUpgradeCost(key) {
    const lv = S.upgrades[key] || 1;
    if (lv >= 10) return Infinity;
    const base = key === 'speed' ? 160 : key === 'slap' ? 180 : 220;
    return Math.round(base * Math.pow(1.68, lv - 1));
  }

  function buyUpgrade(key) {
    AudioEngine.unlock();
    const lv = S.upgrades[key] || 1;
    if (lv >= 10) return;
    const cost = getUpgradeCost(key);
    if (S.cash < cost) {
      hapticLight();
      return;
    }
    S.cash -= cost;
    S.upgrades[key] = lv + 1;
    AudioEngine.playUpgrade();
    hapticMedium();
    advanceMicroGoal('upgrade', 1);

    const p = S.player;
    spawnParticles(p.x, 1.5, p.z, 14, key === 'slap' ? 0xff5a5f : key === 'speed' ? 0xffb703 : 0x18c4b8);
    const label = key === 'speed' ? 'SPEED UP!' : key === 'slap' ? 'GIANT GLOVE UP!' : 'VAULT SHIELD UP!';
    spawnPopup(p.x, 2.9, p.z, label, '#ff9f1c', 1.2);

    if (key === 'vault') {
      S.vaultLockCd = 0;
      activateVaultLock();
    }
    updateGloveScale();
    S.saveDirty = true;
    saveCloudState();
    updateHUD(true);
  }

  function updateGloveScale() {
    if (!G.playerGroup) return;
    const sc = 1 + (S.upgrades.slap - 1) * 0.085;
    G.playerGroup.userData.gloveGroup.scale.setScalar(sc);
  }

  // ===== CYCLING 20s MICRO-GOALS =====
  function getCurrentGoal() {
    return MICRO_GOAL_DEFS[S.microIdx % MICRO_GOAL_DEFS.length];
  }

  function advanceMicroGoal(type, amount, isPeak = false) {
    if (S.phase !== 'play') return;
    const g = getCurrentGoal();
    if (g.type !== type) return;
    S.microProgress = isPeak ? Math.max(S.microProgress, amount) : S.microProgress + amount;
    if (S.microProgress >= g.target) {
      const reward = Math.round(g.reward * (1 + S.microIdx * 0.16));
      S.cash += reward;
      S.cashPopTimer = 0.26;
      AudioEngine.playDepositJackpot(false);
      hapticMedium();
      spawnPopup(S.player.x, 3.2, S.player.z, 'GOAL CLEAR! +' + fmtMoney(reward), '#10b981', 1.28);
      S.microIdx++;
      S.microProgress = 0;
      S.microTimer = 20;
      // Completing goals speeds up the next Raid Chest spawn!
      S.chestCooldown = Math.min(S.chestCooldown, 4.5);
      S.saveDirty = true;
    }
  }

  // ===== NEAR-MISS RAID CHEST ROULETTE =====
  const ROULETTE_PRIZES = [
    { id: 'cash_s',  tag: 'CASH',      name: '+$450',       tier: 'epic',      kind: 'cash',   val: 450 },
    { id: 'cash_m',  tag: 'GOLD PILE', name: '+$950',       tier: 'legendary', kind: 'cash',   val: 950 },
    { id: 'lock',    tag: 'SHIELD',    name: 'SUPER LOCK',  tier: 'epic',      kind: 'lock',   val: 22 },
    { id: 'shark',   tag: 'EPIC PET',  name: 'LASER SHARK', tier: 'epic',      kind: 'pet',    petId: 'shark', mut: 'gold' },
    { id: 'egg',     tag: 'LEGENDARY', name: 'DRAGON EGG',  tier: 'legendary', kind: 'pet',    petId: 'dragon_egg', mut: 'gold' },
    { id: 'cat',     tag: 'MYTHIC',    name: 'GALAXY CAT',  tier: 'mythic',    kind: 'pet',    petId: 'galaxy_cat', mut: 'normal' },
    { id: 'unicorn', tag: 'SECRET 5×', name: 'UNICORN 5×',  tier: 'mythic',    kind: 'pet',    petId: 'unicorn', mut: 'rainbow' },
  ];

  function openRaidChestRoulette() {
    if (S.rouletteOpen) return;
    S.chestActive = false;
    S.chestCooldown = 36;
    if (G.chestGroup) G.chestGroup.visible = false;

    S.rouletteOpen = true;
    S.rouletteSpinning = true;
    UI.rouletteModal.classList.remove('hidden');
    UI.rouletteClaimBtn.classList.add('hidden');
    UI.rouletteResult.classList.remove('won');
    UI.rouletteResult.textContent = 'SPINNING FOR MYTHIC LOOT...';

    // Build 28-tile strip with classic near-miss placement right beside SECRET UNICORN 5x!
    const winIdx = 22;
    const isJackpotWin = Math.random() < 0.16;
    const winPrize = isJackpotWin
      ? ROULETTE_PRIZES[6]
      : pick([ROULETTE_PRIZES[1], ROULETTE_PRIZES[3], ROULETTE_PRIZES[4], ROULETTE_PRIZES[5]]);
    S.roulettePrize = winPrize;

    const strip = [];
    for (let i = 0; i < 28; i++) {
      if (i === winIdx) {
        strip.push(winPrize);
      } else if (!isJackpotWin && i === winIdx + 1) {
        // Exciting 1-notch near-miss right past the winning pointer!
        strip.push(ROULETTE_PRIZES[6]);
      } else {
        strip.push(ROULETTE_PRIZES[Math.floor(Math.random() * ROULETTE_PRIZES.length)]);
      }
    }

    UI.rouletteTrack.innerHTML = strip.map((item) => (
      '<div class="roulette-tile tier-' + item.tier + '">' +
        '<span class="roulette-tile-tag">' + item.tag + '</span>' +
        '<span class="roulette-tile-name">' + item.name + '</span>' +
      '</div>'
    )).join('');

    const tileStride = 90; // 82px width + 8px gap
    const viewW = UI.rouletteTrack.parentElement.clientWidth || 340;
    const targetOffset = winIdx * tileStride + 41 - viewW / 2 + rand(-12, 12);

    const startMs = performance.now();
    const durMs = 2650;
    let lastTickIdx = -1;

    function animRoulette(now) {
      const t = clamp((now - startMs) / durMs, 0, 1);
      const ease = 1 - Math.pow(1 - t, 3.6);
      const x = targetOffset * ease;
      UI.rouletteTrack.style.transform = 'translate3d(' + (-x).toFixed(1) + 'px, 0, 0)';

      const curTile = Math.floor((x + viewW / 2) / tileStride);
      if (curTile !== lastTickIdx) {
        lastTickIdx = curTile;
        AudioEngine.playRouletteTick(t);
        hapticLight();
      }

      if (t < 1) {
        requestAnimationFrame(animRoulette);
      } else {
        S.rouletteSpinning = false;
        UI.rouletteResult.classList.add('won');
        UI.rouletteResult.textContent = isJackpotWin
          ? 'MEGA JACKPOT! ' + winPrize.name + '!'
          : 'SO CLOSE TO UNICORN 5× — WON ' + winPrize.name + '!';
        UI.rouletteClaimBtn.classList.remove('hidden');
        AudioEngine.playDepositJackpot(isJackpotWin);
        hapticHeavy();
      }
    }
    requestAnimationFrame(animRoulette);
  }

  function claimRoulettePrize() {
    if (S.rouletteSpinning) return;
    const prize = S.roulettePrize;
    S.rouletteOpen = false;
    UI.rouletteModal.classList.add('hidden');
    if (!prize) return;

    if (prize.kind === 'cash') {
      const scaleBonus = Math.max(prize.val, Math.round(S.cashRate * 5.5));
      addCash(scaleBonus, true);
      spawnCoinBurst(S.player.x, 1.5, S.player.z, 16, 0, true);
      spawnPopup(S.player.x, 3.1, S.player.z, 'CHEST +' + fmtMoney(scaleBonus), '#ff9f1c', 1.3);
    } else if (prize.kind === 'lock') {
      S.vaultLockTimer = Math.max(S.vaultLockTimer, prize.val);
      S.vaultLockCd = 0;
      spawnSlapShockwave(0, 10.8, 5.8, 0x1ee3c2);
      spawnPopup(S.player.x, 3.0, S.player.z, '22s SUPER LOCK!', '#13b8a6', 1.3);
    } else if (prize.kind === 'pet') {
      const petData = makePetData(prize.petId, prize.mut);
      if (!S.player.carryPet) {
        attachCarryPet(petData);
        spawnPopup(S.player.x, 3.1, S.player.z, 'CARRYING ' + petData.shortName + '!', '#ec4899', 1.3);
      } else {
        const openSlot = S.homePedestals.find((s) => !s.pet);
        if (openSlot) {
          placePetOnPedestal(openSlot, petData);
          recomputeIncome();
          spawnPopup(openSlot.x, 3.0, openSlot.z, 'VAULTED ' + petData.shortName + '!', '#10b981', 1.3);
        } else {
          addCash(petData.value, true);
          spawnPopup(S.player.x, 3.1, S.player.z, '+' + fmtMoney(petData.value), '#ff9f1c', 1.3);
        }
      }
    }
    S.saveDirty = true;
    saveCloudState();
    updateHUD(true);
  }

  // ===== COLLISION RESOLUTION =====
  function resolveCollisions(ent, radius) {
    ent.x = clamp(ent.x, -ISLAND_HALF_X + radius, ISLAND_HALF_X - radius);
    ent.z = clamp(ent.z, -ISLAND_HALF_Z + radius, ISLAND_HALF_Z - radius);

    for (const box of S.obstacles) {
      const cx = clamp(ent.x, box.minX, box.maxX);
      const cz = clamp(ent.z, box.minZ, box.maxZ);
      const dx = ent.x - cx;
      const dz = ent.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < radius * radius) {
        const d = Math.sqrt(d2);
        if (d > 0.0001) {
          const push = radius - d;
          ent.x += (dx / d) * push;
          ent.z += (dz / d) * push;
        } else {
          ent.z += radius;
        }
      }
    }
  }

  // ===== SIMULATION STEP =====
  function step(dt) {
    S.dt = dt;
    S.time += dt;
    S.fps = lerp(S.fps, 1 / Math.max(0.004, dt), 0.1);

    // Always animate resort sky, infinity pool water, palms, floaties, pedestals
    if (G.skyMat) G.skyMat.uniforms.uTime.value = S.time;
    if (G.waterMat) G.waterMat.uniforms.uTime.value = S.time;

    // Animate swaying instanced palm frond crowns (2 draw calls total!)
    if (G.instPalmLeafBase && G.instPalmLeafMid && S.palms.length) {
      const crownObj = G.dummyObj;
      const pMat = G.dummyMat;
      const lObj = G.dummyObj2;
      const fMat = G.dummyMat2;
      for (let pi = 0; pi < S.palms.length; pi++) {
        const pm = S.palms[pi];
        const sc = pm.scale;
        const swayZ = Math.sin(S.time * 1.45 + pm.phase) * 0.055;
        const swayX = Math.cos(S.time * 1.15 + pm.phase) * 0.04;
        for (let f = 0; f < 7; f++) {
          const fa = (f / 7) * Math.PI * 2 + pm.leanAngle;
          crownObj.position.set(pm.x, pm.y, pm.z);
          crownObj.rotation.set(swayX, fa, swayZ);
          crownObj.scale.set(1, 1, 1);
          crownObj.updateMatrix();
          pMat.copy(crownObj.matrix);

          lObj.position.set(0.68 * sc, 0.14 * sc, 0);
          lObj.rotation.set(0, 0, 0.20);
          lObj.scale.set(sc, sc, sc);
          lObj.updateMatrix();
          fMat.multiplyMatrices(pMat, lObj.matrix);
          G.instPalmLeafBase.setMatrixAt(pm.startIdx + f, fMat);

          lObj.position.set(1.88 * sc, 0.08 * sc, 0);
          lObj.rotation.set(0, 0, -1.68);
          lObj.scale.set(sc, sc, 0.24 * sc);
          lObj.updateMatrix();
          fMat.multiplyMatrices(pMat, lObj.matrix);
          G.instPalmLeafMid.setMatrixAt(pm.startIdx + f, fMat);
        }
      }
      G.instPalmLeafBase.instanceMatrix.needsUpdate = true;
      G.instPalmLeafMid.instanceMatrix.needsUpdate = true;
    }

    const cullActive = S.phase === 'play';
    const pxRef = S.player.x;
    const pzRef = S.player.z;
    const halfVisX = Math.max(12.2, 22.0 * (G.viewW / Math.max(1, G.viewH)));
    const inPlayView = (wx, wz, extraX = 0) => !cullActive || (Math.abs(wx - pxRef) < halfVisX + extraX && wz > pzRef - 24 && wz < pzRef + 10.5);
    for (const fl of S.floaties) {
      const visible = inPlayView(fl.x, fl.z, 2.5);
      fl.group.visible = visible;
      if (visible) {
        fl.group.position.y = fl.baseY + Math.sin(S.time * 1.9 + fl.phase) * 0.14;
        fl.group.rotation.y += dt * 0.22;
      }
    }
    if (G.villaDetails && G.villaDetails.length) {
      for (const vd of G.villaDetails) {
        vd.group.visible = inPlayView(vd.x, vd.z, 6.0);
      }
    }

    // Animate all 15 instanced pedestal status rings (1 draw call!) & bobblehead pets (distance-culled!)
    if (G.instPedRings && G.pedRingMeta.length) {
      const M = G.dummyMat;
      const P = G.dummyPos;
      const Q = G.dummyQuat;
      const Scl = G.dummyScale;
      const E = G.dummyEuler;
      Scl.set(1, 1, 1);
      for (let i = 0; i < G.pedRingMeta.length; i++) {
        const r = G.pedRingMeta[i];
        r.angle += dt * 1.1;
        P.set(r.x, r.y, r.z);
        E.set(0, r.angle, 0);
        Q.setFromEuler(E);
        M.compose(P, Q, Scl);
        G.instPedRings.setMatrixAt(i, M);
      }
      G.instPedRings.instanceMatrix.needsUpdate = true;
    }
    const animPet = (ped, phaseOff) => {
      if (ped.petMesh) {
        const vis = inPlayView(ped.x, ped.z, 0.5);
        ped.petMesh.visible = vis;
        if (!vis) return;
        const bob = ped.petMesh.userData.bobGroup;
        bob.position.y = Math.sin(S.time * 3.1 + phaseOff) * 0.12;
        bob.rotation.y = Math.sin(S.time * 1.6 + phaseOff) * 0.32;
        for (const sp of ped.petMesh.userData.spinners) {
          sp.obj.rotation.y += dt * sp.speed;
        }
        if (ped.petMesh.userData.rainbowMats.length) {
          const hue = (S.time * 0.42 + phaseOff * 0.1) % 1;
          for (const rm of ped.petMesh.userData.rainbowMats) {
            rm.emissive.setHSL(hue, 0.9, 0.52);
          }
        }
      }
    };
    S.homePedestals.forEach((ped, i) => animPet(ped, i * 0.9));
    S.villas.forEach((v, vi) => v.pedestals.forEach((ped, pi) => animPet(ped, vi * 3.1 + pi * 1.1)));
    for (const g of S.guards) {
      g.mesh.visible = inPlayView(g.x, g.z, 1.5);
    }
    for (const th of S.thieves) {
      th.mesh.visible = inPlayView(th.x, th.z, 1.5);
    }

    if (G.homeDropRing) {
      G.homeDropRing.rotation.y += dt * (S.player.carryPet ? 3.2 : 1.1);
      const pulse = S.player.carryPet ? (1.06 + Math.sin(S.time * 8) * 0.12) : 0.95;
      G.homeDropRing.scale.setScalar(pulse);
    }

    if (G.vaultBarrierGroup) {
      G.vaultBarrierGroup.visible = S.vaultLockTimer > 0;
    }

    // Update Hit-Stop (65ms freeze on comic slap impact)
    if (S.hitStop > 0) {
      S.hitStop = Math.max(0, S.hitStop - dt);
      updateCamera(dt);
      return;
    }

    if (S.phase !== 'play' || S.rouletteOpen) {
      updateEffects(dt);
      updateCamera(dt);
      return;
    }

    // Timers
    if (S.comboTimer > 0) {
      S.comboTimer -= dt;
      if (S.comboTimer <= 0) S.combo = 0;
    }
    if (S.vaultLockTimer > 0) S.vaultLockTimer = Math.max(0, S.vaultLockTimer - dt);
    if (S.vaultLockCd > 0) S.vaultLockCd = Math.max(0, S.vaultLockCd - dt);
    if (S.thiefAlertTimer > 0) S.thiefAlertTimer = Math.max(0, S.thiefAlertTimer - dt);

    // Passive $/s Vault Income + visible gold coin popups from pedestals!
    if (S.cashRate > 0) {
      S.cash += S.cashRate * dt;
      S.incomePopupTimer += dt;
      if (S.incomePopupTimer >= 1.25) {
        S.incomePopupTimer = 0;
        const activePeds = S.homePedestals.filter((s) => s.pet);
        if (activePeds.length) {
          const ped = pick(activePeds);
          const cfg = getCfg();
          const tickVal = Math.round(ped.pet.rate * (Number(cfg.incomeMultiplier) || 1));
          spawnPopup(ped.x, 2.35, ped.z, '+' + fmtMoney(tickVal), '#0f9f94', 0.88);
          spawnParticles(ped.x, 1.8, ped.z, 3, 0xffd24d);
          advanceMicroGoal('cash', tickVal);
        }
      }
    }

    // Cycling 20s Micro-Goal Countdown
    S.microTimer -= dt;
    if (S.microTimer <= 0) {
      S.microIdx++;
      S.microProgress = 0;
      S.microTimer = 20;
    }

    // Golden Raid Chest Spawner
    if (!S.chestActive) {
      S.chestCooldown -= dt;
      if (S.chestCooldown <= 0) {
        S.chestActive = true;
        if (G.chestGroup) G.chestGroup.visible = true;
        spawnSlapShockwave(0, -1.0, 4.5, 0xffc83b);
        spawnPopup(0, 2.8, -1.0, 'RAID CHEST READY!', '#ff9f1c', 1.28);
        AudioEngine.playAlert();
      }
    } else if (G.chestGroup) {
      G.chestGroup.position.y = 0.08 + Math.abs(Math.sin(S.time * 3.8)) * 0.24;
      G.chestGroup.rotation.y = Math.sin(S.time * 1.4) * 0.22;
      if (G.chestBeacon) G.chestBeacon.rotation.y += dt * 2.4;
      if (dist2D(S.player.x, S.player.z, 0, -1.0) < 2.2) {
        openRaidChestRoulette();
        return;
      }
    }

    // Villa Pedestal Restock Timers
    for (const v of S.villas) {
      for (const ped of v.pedestals) {
        if (!ped.pet && ped.respawnTimer > 0) {
          ped.respawnTimer -= dt;
          if (ped.respawnTimer <= 0) {
            const nextId = pick(v.pool);
            placePetOnPedestal(ped, makePetData(nextId));
            spawnParticles(ped.x, 1.3, ped.z, 8, RARITY_META[ped.pet.rarity].glow);
          }
        }
      }
    }

    stepPlayer(dt);
    stepGuards(dt);
    stepThieves(dt);
    updateEffects(dt);
    updateCamera(dt);

    // Periodic cloud save
    if (S.saveDirty) {
      S.saveAccum += dt;
      if (S.saveAccum >= 6.0) {
        S.saveAccum = 0;
        S.saveDirty = false;
        saveCloudState();
      }
    }
  }

  function stepPlayer(dt) {
    const p = S.player;
    if (p.slapCd > 0) p.slapCd = Math.max(0, p.slapCd - dt);
    if (p.slapAnim > 0) p.slapAnim = Math.max(0, p.slapAnim - dt * 3.6);
    if (p.stunTimer > 0) p.stunTimer = Math.max(0, p.stunTimer - dt);
    if (p.hurtGrace > 0) p.hurtGrace = Math.max(0, p.hurtGrace - dt);

    let ix = 0;
    let iz = 0;
    if (S.keys.KeyA || S.keys.ArrowLeft) ix -= 1;
    if (S.keys.KeyD || S.keys.ArrowRight) ix += 1;
    if (S.keys.KeyW || S.keys.ArrowUp) iz -= 1;
    if (S.keys.KeyS || S.keys.ArrowDown) iz += 1;

    if (S.stick.active && (Math.abs(S.stick.dx) > 0.04 || Math.abs(S.stick.dy) > 0.04)) {
      ix = S.stick.dx;
      iz = S.stick.dy;
    }

    const mag = Math.hypot(ix, iz);
    if (mag > 1) { ix /= mag; iz /= mag; }

    // Speed upgrade + Mythic Pet carry weight slowdown!
    const baseSpeed = 9.4 + (S.upgrades.speed - 1) * 0.72;
    const weightDrag = p.carryPet ? Math.max(0.03, p.carryPet.weight - (S.upgrades.speed - 1) * 0.015) : 0;
    const moveSpeed = baseSpeed * (1 - weightDrag);

    if (p.stunTimer <= 0) {
      p.vx = lerp(p.vx, ix * moveSpeed, Math.min(1, dt * 13));
      p.vz = lerp(p.vz, iz * moveSpeed, Math.min(1, dt * 13));
    } else {
      p.vx *= Math.pow(0.08, dt);
      p.vz *= Math.pow(0.08, dt);
    }

    p.x += p.vx * dt;
    p.z += p.vz * dt;
    resolveCollisions(p, 0.72);

    const spd = Math.hypot(p.vx, p.vz);
    if (spd > 0.4 && p.stunTimer <= 0) {
      const targetRot = Math.atan2(p.vx, p.vz);
      p.rotY = angleLerp(p.rotY, targetRot, Math.min(1, dt * 15));
      p.walkPhase += dt * spd * 1.45;
    }

    // Update 3D Player Mesh articulation
    const pg = G.playerGroup;
    if (pg) {
      pg.position.set(p.x, 0, p.z);
      pg.rotation.y = p.rotY;
      const u = pg.userData;
      const stride = Math.min(1, spd / 8) * Math.sin(p.walkPhase);
      u.leftLeg.rotation.x = stride * 0.85;
      u.rightLeg.rotation.x = -stride * 0.85;
      u.bodyPivot.position.y = Math.abs(stride) * 0.14;
      u.ribbonGroup.rotation.x = -0.18 - Math.min(0.65, spd * 0.06) + Math.sin(S.time * 12) * 0.12;

      if (p.carryPet) {
        u.leftArm.rotation.x = -2.45;
        if (p.slapAnim <= 0) {
          u.slapArmPivot.rotation.set(-2.05, 0, 0);
        }
      } else {
        u.leftArm.rotation.x = -stride * 0.75;
      }

      // Giant comic slapping glove haymaker swing!
      if (p.slapAnim > 0) {
        const t = 1 - p.slapAnim;
        const swingY = t < 0.2 ? lerp(0, -1.1, t / 0.2) : lerp(-1.1, 1.85, (t - 0.2) / 0.8);
        u.slapArmPivot.rotation.set(-0.2, swingY, 0);
        const swell = (1 + (S.upgrades.slap - 1) * 0.085) * (1 + Math.sin(t * Math.PI) * 0.45);
        u.gloveGroup.scale.setScalar(swell);
      } else if (!p.carryPet) {
        u.slapArmPivot.rotation.set(stride * 0.55, 0, 0);
        updateGloveScale();
      }

      // Animate carried bobblehead pet overhead + sparkling Mythic trail!
      if (p.carryMesh) {
        const bob = p.carryMesh.userData.bobGroup;
        bob.position.y = Math.sin(S.time * 8) * 0.09;
        for (const sp of p.carryMesh.userData.spinners) sp.obj.rotation.y += dt * sp.speed * 1.4;
        if (p.carryMesh.userData.rainbowMats.length) {
          const hue = (S.time * 0.65) % 1;
          for (const rm of p.carryMesh.userData.rainbowMats) rm.emissive.setHSL(hue, 0.9, 0.52);
        }
        if (spd > 2 && Math.random() < dt * 11) {
          spawnParticles(p.x, 2.2, p.z, 1, RARITY_META[p.carryPet.rarity].glow);
        }
      }
    }

    // Auto-grab pet from Rival Villa pedestal when empty-handed
    if (!p.carryPet && p.stunTimer <= 0) {
      for (const v of S.villas) {
        for (const ped of v.pedestals) {
          if (ped.pet && dist2D(p.x, p.z, ped.x, ped.z) < 2.15) {
            grabPetFromPedestal(v, ped);
            break;
          }
        }
        if (p.carryPet) break;
      }
    }

    // Auto-deposit carried pet when entering Home Vault Pad!
    if (p.carryPet && p.z > 10.6 && Math.abs(p.x) < 7.2) {
      depositCarriedPet();
    }
  }

  function stepGuards(dt) {
    const cfg = getCfg();
    const aggr = cfg.rivalAggression === 'chaos' ? 1.24 : cfg.rivalAggression === 'chill' ? 0.80 : 1.0;
    const p = S.player;

    for (const g of S.guards) {
      const u = g.mesh.userData;

      if (g.flashTimer > 0) {
        g.flashTimer = Math.max(0, g.flashTimer - dt);
        const em = g.flashTimer > 0 ? 0xffffff : 0x000000;
        const ei = g.flashTimer > 0 ? 1.2 : 0;
        for (const m of u.flashMats) {
          m.emissive.setHex(em);
          m.emissiveIntensity = ei;
        }
      }

      if (u.starsGroup.visible) {
        u.starsGroup.rotation.y += dt * 5.8; // Comic 3D stars spin strictly on Y!
      }

      // Airborne 3D Tumble Physics after KO Slap!
      if (g.state === 'tumble') {
        g.vy -= 30.0 * dt;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.z += g.vz * dt;
        g.vx *= Math.pow(0.45, dt);
        g.vz *= Math.pow(0.45, dt);

        // Bounce off island edges so guards never fall out of sight
        if (Math.abs(g.x) > ISLAND_HALF_X - 1.2) {
          g.x = clamp(g.x, -ISLAND_HALF_X + 1.2, ISLAND_HALF_X - 1.2);
          g.vx *= -0.6;
        }
        if (Math.abs(g.z) > ISLAND_HALF_Z - 1.2) {
          g.z = clamp(g.z, -ISLAND_HALF_Z + 1.2, ISLAND_HALF_Z - 1.2);
          g.vz *= -0.6;
        }

        u.tumblePivot.rotation.x += g.tumbleRX * dt;
        u.tumblePivot.rotation.z += g.tumbleRZ * dt;

        if (g.y <= 0) {
          g.y = 0;
          if (Math.abs(g.vy) > 4.2) {
            g.vy = Math.abs(g.vy) * 0.38;
            g.vx *= 0.65;
            g.vz *= 0.65;
            spawnParticles(g.x, 0.3, g.z, 5, 0xf7dca9);
          } else {
            g.state = 'dazed';
            g.vy = 0;
            g.vx = 0;
            g.vz = 0;
            u.tumblePivot.rotation.set(Math.PI * 0.45, 0, 0);
          }
        }
        g.mesh.position.set(g.x, g.y, g.z);
        continue;
      }

      if (g.state === 'dazed') {
        g.x += g.vx * dt;
        g.z += g.vz * dt;
        g.vx *= Math.pow(0.05, dt);
        g.vz *= Math.pow(0.05, dt);
        g.y = Math.max(0, g.y + g.vy * dt);
        if (g.y > 0) g.vy -= 26 * dt;
        else g.vy = 0;
        resolveCollisions(g, 0.78);
        g.mesh.position.set(g.x, g.y, g.z);

        g.dazeTimer -= dt;
        if (g.dazeTimer <= 0) {
          u.tumblePivot.rotation.set(0, 0, 0);
          u.starsGroup.visible = false;
          if (g.hp <= 0) g.hp = g.maxHp;
          g.state = g.enrageTimer > 0 ? 'chase' : 'patrol';
        }
        continue;
      }

      const dPlayer = dist2D(g.x, g.z, p.x, p.z);
      const playerSafeInHome = p.z > 10.8 && Math.abs(p.x) < 7.2;
      const aggroRadius = (p.carryPet ? 14.5 : 7.2) * aggr;

      if (!playerSafeInHome && (dPlayer < aggroRadius || g.enrageTimer > 0)) {
        g.state = 'chase';
        g.enrageTimer = Math.max(0, g.enrageTimer - dt);
        u.alertGroup.visible = true;
        u.alertGroup.position.y = 2.52 + Math.sin(S.time * 10) * 0.14;
      } else {
        g.state = 'patrol';
        u.alertGroup.visible = false;
      }

      let tx = g.homeX;
      let tz = g.homeZ;
      let spd = 3.2;

      if (g.state === 'chase') {
        tx = p.x;
        tz = p.z;
        spd = (g.isElite ? 6.8 : 6.1) * aggr;
      } else {
        g.patrolPhase += dt * 0.85;
        tx = g.homeX + Math.cos(g.patrolPhase) * 2.8;
        tz = g.homeZ + Math.sin(g.patrolPhase * 1.3) * 2.2;
      }

      const dx = tx - g.x;
      const dz = tz - g.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.3) {
        const vx = (dx / d) * spd;
        const vz = (dz / d) * spd;
        g.x += vx * dt;
        g.z += vz * dt;
        g.rotY = angleLerp(g.rotY, Math.atan2(vx, vz), Math.min(1, dt * 10));
        g.walkPhase += dt * spd * 1.5;
      }
      resolveCollisions(g, 0.78);
      // Keep guards out of player's Home Vault
      if (g.z > 9.8 && Math.abs(g.x) < 7.5) g.z = 9.8;

      g.mesh.position.set(g.x, 0, g.z);
      g.mesh.rotation.y = g.rotY;
      const st = Math.sin(g.walkPhase);
      u.lLeg.rotation.x = st * 0.7;
      u.rLeg.rotation.x = -st * 0.7;
      u.lArm.rotation.x = g.state === 'chase' ? -1.1 + st * 0.4 : -st * 0.5;
      u.rArm.rotation.x = g.state === 'chase' ? -1.1 - st * 0.4 : st * 0.5;

      // Guard tackle check!
      if (g.state === 'chase' && dPlayer < 1.38 && p.hurtGrace <= 0 && !playerSafeInHome) {
        p.hurtGrace = 1.4;
        p.stunTimer = 0.42;
        const pushNx = dPlayer > 0.01 ? (p.x - g.x) / dPlayer : 0;
        const pushNz = dPlayer > 0.01 ? (p.z - g.z) / dPlayer : 1;
        p.vx = pushNx * 11.5;
        p.vz = pushNz * 11.5;
        S.camShake = 0.30;
        hapticMedium();
        AudioEngine.playAlert();

        if (p.carryPet) {
          // Drop stolen pet back to a villa pedestal so player wants to slap guards next time!
          const lost = p.carryPet;
          attachCarryPet(null);
          for (const v of S.villas) {
            const empty = v.pedestals.find((sp) => !sp.pet);
            if (empty) {
              placePetOnPedestal(empty, lost);
              break;
            }
          }
          spawnPopup(p.x, 2.9, p.z, 'BONKED! SLAP GUARDS!', '#ff4757', 1.2);
        } else {
          spawnPopup(p.x, 2.6, p.z, 'BONK!', '#ff5a5f', 1.1);
        }
      }
    }
  }

  function stepThieves(dt) {
    const cfg = getCfg();
    const aggr = cfg.rivalAggression === 'chaos' ? 1.3 : cfg.rivalAggression === 'chill' ? 0.75 : 1.0;

    for (const th of S.thieves) {
      const u = th.mesh.userData;
      if (u.starsGroup.visible) u.starsGroup.rotation.y += dt * 6.0;

      if (th.state === 'tumble') {
        th.vy -= 30 * dt;
        th.x += th.vx * dt;
        th.y += th.vy * dt;
        th.z += th.vz * dt;
        th.vx *= Math.pow(0.45, dt);
        th.vz *= Math.pow(0.45, dt);
        th.x = clamp(th.x, -ISLAND_HALF_X + 1.2, ISLAND_HALF_X - 1.2);
        th.z = clamp(th.z, -ISLAND_HALF_Z + 1.2, ISLAND_HALF_Z - 1.2);
        u.tumblePivot.rotation.x += th.tumbleRX * dt;
        u.tumblePivot.rotation.z += th.tumbleRZ * dt;

        if (th.y <= 0) {
          th.y = 0;
          if (Math.abs(th.vy) > 4.0) {
            th.vy = Math.abs(th.vy) * 0.35;
          } else {
            th.state = 'dazed';
            th.vy = 0;
            u.tumblePivot.rotation.set(Math.PI * 0.45, 0, 0);
          }
        }
        th.mesh.position.set(th.x, th.y, th.z);
        continue;
      }

      if (th.state === 'dazed') {
        th.dazeTimer -= dt;
        if (th.dazeTimer <= 0) {
          u.tumblePivot.rotation.set(0, 0, 0);
          u.starsGroup.visible = false;
          th.state = 'roam';
          th.raidCooldown = rand(14, 22);
        }
        continue;
      }

      // Decide to sneak into Player Home Vault!
      if (th.state === 'roam') {
        th.raidCooldown -= dt * aggr;
        const playerHasPets = S.homePedestals.some((sp) => !!sp.pet);
        if (th.raidCooldown <= 0 && playerHasPets) {
          const candidates = S.homePedestals.filter((sp) => !!sp.pet);
          th.targetPed = pick(candidates);
          th.state = 'raid_player';
        }
      }

      let tx = th.roamX;
      let tz = th.roamZ;
      let spd = 4.6;

      if (th.state === 'raid_player') {
        if (!th.targetPed || !th.targetPed.pet) {
          th.state = 'roam';
          th.raidCooldown = 14;
        } else {
          tx = th.targetPed.x;
          tz = th.targetPed.z;
          spd = 5.4 * aggr;

          // Alert player when thief approaches vault!
          if (th.z > 6.5) S.thiefAlertTimer = 1.6;

          // Vault Lock Energy Shield ZAPS sneaking thieves!
          if (S.vaultLockTimer > 0 && th.z > 9.6 && Math.abs(th.x) < 7.2) {
            th.state = 'tumble';
            th.vx = rand(-5, 5);
            th.vz = -14;
            th.vy = 10.5;
            th.tumbleRX = 11;
            th.tumbleRZ = 9;
            th.dazeTimer = 3.5;
            u.starsGroup.visible = true;
            spawnSlapShockwave(th.x, 10.5, 3.2, 0x26f7dc);
            spawnPopup(th.x, 2.8, th.z, 'VAULT ZAPPED THIEF!', '#13b8a6', 1.2);
            AudioEngine.playSlapHit(2);
            continue;
          }

          // Grab player's pet if vault is unlocked!
          if (dist2D(th.x, th.z, tx, tz) < 1.35) {
            th.stolenPet = th.targetPed.pet;
            placePetOnPedestal(th.targetPed, null);
            recomputeIncome();
            const sm = createPetMesh(th.stolenPet.id, th.stolenPet.mutation);
            sm.scale.setScalar(0.75);
            u.carryAnchor.add(sm);
            th.stolenMesh = sm;
            th.state = 'flee';
            S.thiefAlertTimer = 5.0;
            AudioEngine.playAlert();
            spawnPopup(th.x, 3.0, th.z, 'THIEF STOLE PET! SLAP!', '#ff4757', 1.3);
          }
        }
      } else if (th.state === 'flee') {
        tx = th.id === 0 ? -17.5 : 17.5;
        tz = -12.5;
        spd = 4.9;
        S.thiefAlertTimer = 1.2;
        if (dist2D(th.x, th.z, tx, tz) < 2.2) {
          // Thief escaped with pet (keep player never empty if only 1 pet existed, respawn starter later)
          if (th.stolenMesh) u.carryAnchor.remove(th.stolenMesh);
          th.stolenMesh = null;
          th.stolenPet = null;
          th.state = 'roam';
          th.raidCooldown = 22;
          spawnPopup(th.x, 2.6, th.z, 'THIEF ESCAPED!', '#ff5a5f', 1.1);
        }
      } else {
        if (dist2D(th.x, th.z, tx, tz) < 1.5) {
          th.roamX = rand(-11, 11);
          th.roamZ = rand(-8, 6);
        }
      }

      const dx = tx - th.x;
      const dz = tz - th.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.2) {
        th.x += (dx / d) * spd * dt;
        th.z += (dz / d) * spd * dt;
        th.rotY = angleLerp(th.rotY, Math.atan2(dx, dz), Math.min(1, dt * 12));
      }
      resolveCollisions(th, 0.65);
      th.mesh.position.set(th.x, 0, th.z);
      th.mesh.rotation.y = th.rotY;
      u.tumblePivot.position.y = Math.abs(Math.sin(S.time * 10 + th.id)) * 0.14;
    }
  }

  function updateEffects(dt) {
    const p = S.player;

    // Expanding Golden Slap Shockwaves (strictly rotation.y!)
    for (let i = S.shockwaves.length - 1; i >= 0; i--) {
      const sw = S.shockwaves[i];
      sw.age += dt;
      const t = sw.age / sw.maxAge;
      if (t >= 1) {
        G.scene.remove(sw.group);
        sw.mat.dispose();
        sw.discMat.dispose();
        S.shockwaves.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - t, 3);
      sw.group.scale.setScalar(lerp(0.35, sw.targetScale, ease));
      sw.group.rotation.y += dt * 6.5;
      sw.mat.opacity = (1 - t) * 0.92;
      sw.discMat.opacity = (1 - t) * 0.5;
    }

    // Bouncing & Magnetic 3D Gold Coins (InstancedMesh pool -> 1 draw!)
    const M = G.dummyMat;
    const P = G.dummyPos;
    const Q = G.dummyQuat;
    const Scl = G.dummyScale;
    const E = G.dummyEuler;
    const Col = G.tmpColor;

    for (let i = S.coins.length - 1; i >= 0; i--) {
      const c = S.coins[i];
      c.age += dt;
      c.rotY += dt * 7.5;
      if (c.age < 0.34) {
        c.vy -= 26 * dt;
        c.x += c.vx * dt;
        c.y = Math.max(0.35, c.y + c.vy * dt);
        c.z += c.vz * dt;
      } else if (c.magnet) {
        const dx = p.x - c.x;
        const dy = 1.2 - c.y;
        const dz = p.z - c.z;
        const d = Math.hypot(dx, dy, dz);
        if (d < 1.05 || c.age > 1.35) {
          if (c.cash > 0) {
            addCash(c.cash, true);
            AudioEngine.playCoinTick(i);
          }
          S.coins.splice(i, 1);
          continue;
        }
        const pull = 24 * dt;
        c.x += (dx / d) * pull;
        c.y += (dy / d) * pull;
        c.z += (dz / d) * pull;
      } else if (c.age > 2.2) {
        S.coins.splice(i, 1);
        continue;
      }
    }
    if (G.instCoins) {
      const cn = Math.min(S.coins.length, 120);
      Scl.set(1, 1, 1);
      for (let i = 0; i < cn; i++) {
        const c = S.coins[i];
        P.set(c.x, c.y, c.z);
        E.set(0, c.rotY, 0);
        Q.setFromEuler(E);
        M.compose(P, Q, Scl);
        G.instCoins.setMatrixAt(i, M);
      }
      G.instCoins.count = cn;
      if (cn > 0) G.instCoins.instanceMatrix.needsUpdate = true;
    }

    // 3D Spark Particles (InstancedMesh pool -> 1 draw!)
    for (let i = S.particles.length - 1; i >= 0; i--) {
      const pt = S.particles[i];
      pt.age += dt;
      if (pt.age >= pt.maxAge) {
        S.particles.splice(i, 1);
        continue;
      }
      pt.vy -= 18 * dt;
      pt.x += pt.vx * dt;
      pt.y = Math.max(0.1, pt.y + pt.vy * dt);
      pt.z += pt.vz * dt;
      pt.rotY += dt * 8;
    }
    if (G.instParticles) {
      const pn = Math.min(S.particles.length, 140);
      for (let i = 0; i < pn; i++) {
        const pt = S.particles[i];
        const sc = Math.max(0.05, 1 - pt.age / pt.maxAge);
        P.set(pt.x, pt.y, pt.z);
        E.set(0, pt.rotY, 0);
        Q.setFromEuler(E);
        Scl.set(sc, sc, sc);
        M.compose(P, Q, Scl);
        G.instParticles.setMatrixAt(i, M);
        G.instParticles.setColorAt(i, Col.setHex(pt.colorHex));
      }
      G.instParticles.count = pn;
      if (pn > 0) {
        G.instParticles.instanceMatrix.needsUpdate = true;
        if (G.instParticles.instanceColor) G.instParticles.instanceColor.needsUpdate = true;
      }
    }

    // World-Space Popups
    for (let i = S.popups.length - 1; i >= 0; i--) {
      const pop = S.popups[i];
      pop.age += dt;
      pop.y += dt * 1.45;
      if (pop.age >= pop.maxAge) S.popups.splice(i, 1);
    }
  }

  function updateCamera(dt) {
    if (!G.camera) return;
    S.camZoom = lerp(S.camZoom, 0, Math.min(1, dt * 8.5));
    S.camShake = Math.max(0, S.camShake - dt * 1.6);

    const aspect = G.viewW / Math.max(1, G.viewH);
    const portraitZoom = aspect < 0.85 ? 1.24 : 1.0;

    if (S.phase === 'title') {
      // Lush sunlit cinematic resort courtyard + tropical sky dome showcase orbit!
      const ang = Math.sin(S.time * 0.25) * 0.28;
      const rad = 25 * portraitZoom;
      G.camera.position.set(Math.sin(ang) * rad, 11.2 * portraitZoom, Math.cos(ang) * rad * 0.85 + 3.2);
      G.camera.lookAt(0, 3.2, -9.5);
      return;
    }

    const p = S.player;
    const zoomFactor = (1 - S.camZoom) * portraitZoom;
    const targetX = p.x * 0.92 + p.vx * 0.16;
    const targetZ = p.z * 0.92 + p.vz * 0.16 + 15.8 * zoomFactor;
    const targetY = 17.2 * zoomFactor;

    const sx = S.camShake > 0 ? rand(-S.camShake, S.camShake) : 0;
    const sy = S.camShake > 0 ? rand(-S.camShake, S.camShake) * 0.6 : 0;

    G.camera.position.x = lerp(G.camera.position.x, targetX, Math.min(1, dt * 7.5)) + sx;
    G.camera.position.y = lerp(G.camera.position.y, targetY, Math.min(1, dt * 7.5)) + sy;
    G.camera.position.z = lerp(G.camera.position.z, targetZ, Math.min(1, dt * 7.5));
    G.camera.lookAt(p.x * 0.95, 0.9, p.z * 0.95 - 1.6);

    // Keep crisp 2048x2048 dynamic shadow frustum centered near player
    if (G.sun) {
      G.sun.position.set(p.x + 22, 34, p.z - 20);
      G.sun.target.position.set(p.x, 0, p.z);
      G.sun.target.updateMatrixWorld();
    }
  }

  // ===== 2D FX OVERLAY (VIRTUAL THUMBSTICK, WORLD LABELS, HP PIPS, DIRECTION ARROWS, POPUPS) =====
  function project3D(wx, wy, wz) {
    if (!G.camera) return null;
    G.tmpV.set(wx, wy, wz);
    G.tmpV.project(G.camera);
    if (G.tmpV.z > 1) return null;
    return {
      x: (G.tmpV.x * 0.5 + 0.5) * G.viewW,
      y: (-G.tmpV.y * 0.5 + 0.5) * G.viewH,
    };
  }

  function renderFX() {
    const ctx = G.fxCtx;
    if (!ctx) return;
    ctx.setTransform(G.fxDpr, 0, 0, G.fxDpr, 0, 0);
    ctx.clearRect(0, 0, G.viewW, G.viewH);

    if (S.phase !== 'play') return;

    const p = S.player;

    // 1. Crisp minimal name/rate labels above nearby Villa pets & Guard 2-HP pips
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const v of S.villas) {
      for (const ped of v.pedestals) {
        if (!ped.pet) continue;
        if (dist2D(p.x, p.z, ped.x, ped.z) > 15.5) continue;
        const pt = project3D(ped.x, 2.75, ped.z);
        if (!pt) continue;
        const rar = RARITY_META[ped.pet.rarity];
        const txt = ped.pet.shortName + ' · +' + fmtMoney(ped.pet.rate) + '/s';
        ctx.font = '800 10.5px "SF Pro Rounded", system-ui, sans-serif';
        const tw = ctx.measureText(txt).width + 14;
        ctx.fillStyle = 'rgba(255, 250, 242, 0.88)';
        roundRect(ctx, pt.x - tw / 2, pt.y - 10, tw, 20, 10);
        ctx.fill();
        ctx.strokeStyle = rar.css;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#2d1f18';
        ctx.fillText(txt, pt.x, pt.y + 0.5);
      }
    }

    // 2. Rival Guard 2-HP Pips (shown when damaged or chasing!)
    for (const g of S.guards) {
      if (g.state !== 'chase' && g.hp === g.maxHp) continue;
      if (g.state === 'tumble') continue;
      const pt = project3D(g.x, 2.65, g.z);
      if (!pt) continue;
      for (let i = 0; i < g.maxHp; i++) {
        const px = pt.x + (i - (g.maxHp - 1) / 2) * 14;
        ctx.beginPath();
        ctx.arc(px, pt.y, 4.8, 0, Math.PI * 2);
        ctx.fillStyle = i < g.hp ? '#ff5a5f' : 'rgba(255,250,242,0.55)';
        ctx.fill();
        ctx.strokeStyle = '#fffaf2';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    // 3. Directional Guide Pointer (to Home Vault when carrying, or Thief when raiding!)
    const activeThief = S.thieves.find((t) => t.state === 'flee' || (t.state === 'raid_player' && t.z > 6.5));
    let guideTarget = null;
    if (activeThief) {
      guideTarget = { x: activeThief.x, z: activeThief.z, color: '#ff4757', label: 'SLAP THIEF' };
    } else if (p.carryPet) {
      guideTarget = { x: 0, z: 12.2, color: '#13b8a6', label: 'HOME VAULT' };
    } else if (S.chestActive) {
      guideTarget = { x: 0, z: -1.0, color: '#ff9f1c', label: 'RAID CHEST' };
    }

    if (guideTarget && dist2D(p.x, p.z, guideTarget.x, guideTarget.z) > 4.2) {
      const pScreen = project3D(p.x, 1.0, p.z);
      const tScreen = project3D(guideTarget.x, 1.0, guideTarget.z);
      if (pScreen && tScreen) {
        const ang = Math.atan2(tScreen.y - pScreen.y, tScreen.x - pScreen.x);
        const r = 56;
        const ax = pScreen.x + Math.cos(ang) * r;
        const ay = pScreen.y + Math.sin(ang) * r;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = guideTarget.color;
        ctx.strokeStyle = '#fffaf2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-7, -7);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-7, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Floating World-Space Comic Popups
    for (const pop of S.popups) {
      const pt = project3D(pop.x, pop.y, pop.z);
      if (!pt) continue;
      const t = pop.age / pop.maxAge;
      const alpha = t < 0.7 ? 1 : (1 - t) / 0.3;
      const sc = pop.scale * (t < 0.14 ? lerp(0.65, 1.15, t / 0.14) : 1.0);
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.translate(pt.x, pt.y);
      ctx.scale(sc, sc);
      ctx.font = '900 15px "SF Pro Rounded", system-ui, sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255, 250, 242, 0.96)';
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }

    // 5. Tactile Floating Virtual Thumbstick
    if (S.stick.active) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(S.stick.ox, S.stick.oy, 46, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 250, 242, 0.32)';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = 'rgba(255, 250, 242, 0.85)';
      ctx.stroke();

      const kx = S.stick.ox + S.stick.dx * 38;
      const ky = S.stick.oy + S.stick.dy * 38;
      ctx.beginPath();
      ctx.arc(kx, ky, 20, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 159, 28, 0.88)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fffaf2';
      ctx.stroke();
      ctx.restore();
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ===== RENDER PIPELINE =====
  function render3D() {
    if (!G.renderer || !G.scene || !G.camera) return;

    if (G.postEnabled && G.post) {
      G.renderer.setRenderTarget(G.post.sceneRT);
      G.renderer.clear();
      G.renderer.render(G.scene, G.camera);

      G.renderer.setRenderTarget(G.post.bloomA);
      G.renderer.render(G.post.sceneBright, G.post.postCam);

      G.renderer.setRenderTarget(G.post.bloomB);
      G.renderer.render(G.post.sceneBlurV, G.post.postCam);

      G.renderer.setRenderTarget(null);
      G.renderer.render(G.post.sceneComp, G.post.postCam);
    } else {
      G.renderer.setRenderTarget(null);
      G.renderer.render(G.scene, G.camera);
    }
  }

  // ===== HUD SYNC (CACHED DOM WRITES) =====
  function setDomText(key, el, val) {
    if (!el || S.domCache[key] === val) return;
    S.domCache[key] = val;
    el.textContent = val;
  }
  function setDomStyle(key, el, prop, val) {
    if (!el || S.domCache[key] === val) return;
    S.domCache[key] = val;
    el.style[prop] = val;
  }
  function setDomToggle(key, el, cls, flag) {
    if (!el || S.domCache[key] === flag) return;
    S.domCache[key] = flag;
    el.classList.toggle(cls, flag);
  }
  function setDomDisabled(key, el, flag) {
    if (!el || S.domCache[key] === flag) return;
    S.domCache[key] = flag;
    el.disabled = flag;
  }

  function updateHUD(force = false) {
    if (!UI.cashVal) return;
    if (force) S.domCache = Object.create(null);

    const wholeCash = Math.floor(S.cash);
    if (force || wholeCash !== S.lastHudCash) {
      S.lastHudCash = wholeCash;
      setDomText('cashVal', UI.cashVal, fmtMoney(wholeCash));
    }
    setDomText('rateVal', UI.rateVal, '+' + fmtMoney(S.cashRate) + '/s');

    // Lock chip
    const isLocked = S.vaultLockTimer > 0;
    setDomToggle('lockH', UI.lockChip, 'hidden', !isLocked);
    if (isLocked) setDomText('lockVal', UI.lockVal, Math.ceil(S.vaultLockTimer) + 's');

    // Combo chip
    const showCombo = S.combo >= 2 && S.comboTimer > 0;
    setDomToggle('comboH', UI.comboChip, 'hidden', !showCombo);
    if (showCombo) setDomText('comboVal', UI.comboVal, S.combo + '× SLAP');

    // Top-Center: Thief Alert OR Carrying Pet OR Slim Micro-Goal Pill
    if (S.thiefAlertTimer > 0) {
      setDomToggle('goalH', UI.goalPill, 'hidden', true);
      setDomToggle('carryH', UI.carryPill, 'hidden', false);
      setDomToggle('carryAlert', UI.carryPill, 'alert-mode', true);
      setDomText('carryHead', UI.carryHead, 'THIEF AT VAULT!');
      setDomText('carrySub', UI.carrySub, 'RACE BACK & SLAP THEM!');
    } else if (S.player.carryPet) {
      setDomToggle('goalH', UI.goalPill, 'hidden', true);
      setDomToggle('carryH', UI.carryPill, 'hidden', false);
      setDomToggle('carryAlert', UI.carryPill, 'alert-mode', false);
      setDomText('carryHead', UI.carryHead, 'HAUL TO BASE!');
      setDomText('carrySub', UI.carrySub, S.player.carryPet.name.toUpperCase() + ' · +' + fmtMoney(S.player.carryPet.rate) + '/s');
    } else {
      setDomToggle('carryH', UI.carryPill, 'hidden', true);
      setDomToggle('goalH', UI.goalPill, 'hidden', false);
      const g = getCurrentGoal();
      const reward = Math.round(g.reward * (1 + S.microIdx * 0.16));
      setDomText('goalTxt', UI.goalText, g.text + ' · +' + fmtMoney(reward));
      setDomText('goalTmr', UI.goalTimer, Math.ceil(S.microTimer) + 's');
      setDomStyle('goalW', UI.goalFill, 'width', clamp((S.microProgress / g.target) * 100, 0, 100).toFixed(0) + '%');
    }

    // SLAP SVG circular cooldown ring (circumference 2*pi*39 = 245.04)
    const cdFrac = S.player.slapCdMax > 0 ? clamp(S.player.slapCd / S.player.slapCdMax, 0, 1) : 0;
    setDomStyle('slapOff', UI.slapCdCircle, 'strokeDashoffset', (245.04 * cdFrac).toFixed(1));
    setDomToggle('slapCd', UI.slapBtn, 'cooldown', cdFrac > 0.04);

    // Upgrades affordability & drawer labels
    const keys = ['speed', 'slap', 'vault'];
    let anyAffordable = false;
    keys.forEach((k) => {
      const lv = S.upgrades[k];
      const cost = getUpgradeCost(k);
      const canBuy = S.cash >= cost && lv < 10;
      if (canBuy) anyAffordable = true;

      const btn = k === 'speed' ? UI.upgSpeedBtn : k === 'slap' ? UI.upgSlapBtn : UI.upgVaultBtn;
      const lvEl = k === 'speed' ? UI.speedLv : k === 'slap' ? UI.slapLv : UI.vaultLv;
      const costEl = k === 'speed' ? UI.speedCost : k === 'slap' ? UI.slapCost : UI.vaultCost;

      setDomText('uLv_' + k, lvEl, lv >= 10 ? 'MAX' : 'LV ' + lv);
      setDomText('uCost_' + k, costEl, lv >= 10 ? 'MAX' : fmtMoney(cost));
      setDomToggle('uAff_' + k, btn, 'affordable', canBuy);
      setDomDisabled('uDis_' + k, btn, lv >= 10);
    });
    setDomToggle('upgDotH', UI.upgDot, 'hidden', !anyAffordable);

    if (S.vaultLockTimer > 0) {
      setDomDisabled('lockDis', UI.lockNowBtn, true);
      setDomText('lockBtnTxt', UI.lockNowText, 'LOCKED ' + Math.ceil(S.vaultLockTimer) + 's');
    } else if (S.vaultLockCd > 0) {
      setDomDisabled('lockDis', UI.lockNowBtn, true);
      setDomText('lockBtnTxt', UI.lockNowText, 'WAIT ' + Math.ceil(S.vaultLockCd) + 's');
    } else {
      setDomDisabled('lockDis', UI.lockNowBtn, false);
      setDomText('lockBtnTxt', UI.lockNowText, 'LOCK VAULT');
    }
  }

  function updateSoundUI() {
    UI.soundOnIcon.classList.toggle('hidden', AudioEngine.muted);
    UI.soundOffIcon.classList.toggle('hidden', !AudioEngine.muted);
  }

  // ===== CLOUD PERSISTENCE, LEADERBOARD & SHARE POSTCARD =====
  let lastSubmittedScore = 0;
  function submitScoreDebounced() {
    const score = Math.floor(S.bestRate);
    if (score <= lastSubmittedScore || score <= 0) return;
    lastSubmittedScore = score;
    const L = getLib();
    if (L && typeof L.addPlayerScoreToLeaderboard === 'function') {
      Promise.resolve(L.addPlayerScoreToLeaderboard(score)).catch(() => {});
    }
  }

  async function saveCloudState() {
    const L = getLib();
    if (!L || typeof L.saveUserGameState !== 'function') return;
    try {
      await L.saveUserGameState({
        cash: Math.floor(S.cash),
        bestRate: Math.floor(S.bestRate),
        slaps: S.slaps,
        heists: S.heists,
        upgrades: { ...S.upgrades },
        bestPetName: S.bestPetName,
        bestPetRate: S.bestPetRate,
        homePets: S.homePedestals.map((sp) => (sp.pet ? { id: sp.pet.id, mutation: sp.pet.mutation } : null)),
      });
    } catch (_) {}
  }

  async function loadCloudState() {
    const L = getLib();
    if (L && typeof L.getUserGameState === 'function') {
      try {
        const res = await L.getUserGameState();
        const data = res && (res.state || res.data || res);
        if (data && typeof data === 'object') {
          if (typeof data.cash === 'number' && isFinite(data.cash)) S.cash = Math.max(S.cash, data.cash);
          if (typeof data.bestRate === 'number') S.bestRate = Math.max(S.bestRate, data.bestRate);
          if (typeof data.slaps === 'number') S.slaps = Math.max(0, data.slaps);
          if (typeof data.heists === 'number') S.heists = Math.max(0, data.heists);
          if (data.upgrades && typeof data.upgrades === 'object') {
            S.upgrades.speed = clamp(Number(data.upgrades.speed) || 1, 1, 10);
            S.upgrades.slap = clamp(Number(data.upgrades.slap) || 1, 1, 10);
            S.upgrades.vault = clamp(Number(data.upgrades.vault) || 1, 1, 10);
            updateGloveScale();
          }
          if (Array.isArray(data.homePets)) {
            let restored = 0;
            data.homePets.slice(0, S.homePedestals.length).forEach((hp, idx) => {
              if (hp && hp.id && PET_TYPES[hp.id]) {
                placePetOnPedestal(S.homePedestals[idx], makePetData(hp.id, hp.mutation || 'normal'));
                restored++;
              }
            });
            if (restored > 0) recomputeIncome();
          }
        }
      } catch (_) {}
    }
    await refreshLeaderboard();
  }

  async function refreshLeaderboard() {
    const L = getLib();
    let entries = [];
    if (L && typeof L.getTopNEntriesFromLeaderboard === 'function') {
      try {
        const res = await L.getTopNEntriesFromLeaderboard(5);
        const list = Array.isArray(res) ? res : (res && Array.isArray(res.entries) ? res.entries : []);
        entries = list.map((e) => ({
          name: String(e.username || e.name || 'BANDIT').slice(0, 14).toUpperCase(),
          score: Math.floor(Number(e.score) || 0),
          isMe: !!e.isCurrentUser,
        }));
      } catch (_) {}
    }
    if (!entries.length) {
      entries = FALLBACK_LB.map((r) => ({ ...r, isMe: false }));
    }
    // Merge player's current peak rate cleanly
    if (!entries.some((e) => e.isMe) && S.bestRate > 0) {
      entries.push({ name: 'YOU', score: Math.floor(S.bestRate), isMe: true });
      entries.sort((a, b) => b.score - a.score);
      entries = entries.slice(0, 5);
    }
    S.globalLeaderboard = entries;
  }

  function renderLeaderboardModal() {
    UI.statBestRate.textContent = fmtMoney(S.bestRate) + '/s';
    UI.statSlaps.textContent = String(S.slaps);
    UI.statHeists.textContent = String(S.heists);

    UI.lbList.innerHTML = S.globalLeaderboard.map((e, i) => (
      '<li class="lb-item' + (e.isMe ? ' me' : '') + '">' +
        '<span class="lb-rank">' + (i + 1) + '</span>' +
        '<span class="lb-name">' + e.name + '</span>' +
        '<span class="lb-score num">' + fmtMoney(e.score) + '/s</span>' +
      '</li>'
    )).join('');
  }

  function renderShareCardCanvas() {
    const sc = UI.shareCanvas;
    const ctx = sc.getContext('2d');
    const w = sc.width;
    const h = sc.height;

    // Sunny tropical postcard gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#22b8cf');
    bg.addColorStop(0.55, '#ffd9a8');
    bg.addColorStop(1, '#fff5e6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Live 3D WebGL Courtyard Snapshot framed cleanly
    if (UI.canvas) {
      try {
        render3D();
        ctx.save();
        roundRect(ctx, 28, 76, w - 56, 286, 20);
        ctx.clip();
        const cw = UI.canvas.width;
        const ch = UI.canvas.height;
        const targetAspect = (w - 56) / 286;
        const srcAspect = cw / Math.max(1, ch);
        let sx = 0, sy = 0, sw = cw, sh = ch;
        if (srcAspect > targetAspect) {
          sw = ch * targetAspect;
          sx = (cw - sw) * 0.5;
        } else {
          sh = cw / targetAspect;
          sy = (ch - sh) * 0.42;
        }
        ctx.drawImage(UI.canvas, sx, sy, sw, sh, 28, 76, w - 56, 286);
        ctx.restore();
        ctx.strokeStyle = '#fffaf2';
        ctx.lineWidth = 5;
        roundRect(ctx, 28, 76, w - 56, 286, 20);
        ctx.stroke();
      } catch (_) {}
    }

    // Header
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fffaf2';
    ctx.font = '900 30px "SF Pro Rounded", system-ui, sans-serif';
    ctx.fillText('SLAP & STEAL: LUCKY GODS', w / 2, 46);

    // Stat badges along bottom
    const stats = [
      ['PEAK $/SEC', fmtMoney(S.bestRate) + '/s'],
      ['SLAPS LANDED', String(S.slaps)],
      ['PRIZE PET', S.bestPetName.toUpperCase().slice(0, 15)],
    ];
    stats.forEach(([k, val], idx) => {
      const bx = 28 + idx * 226;
      ctx.fillStyle = 'rgba(255, 250, 242, 0.94)';
      roundRect(ctx, bx, 382, 212, 92, 16);
      ctx.fill();
      ctx.strokeStyle = '#ff9f1c';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#755847';
      ctx.font = '800 13px "SF Pro Rounded", system-ui, sans-serif';
      ctx.fillText(k, bx + 106, 412);
      ctx.fillStyle = '#2d1f18';
      ctx.font = '900 20px "SF Pro Rounded", system-ui, sans-serif';
      ctx.fillText(val, bx + 106, 448, 192);
    });
  }

  async function triggerSharePostcard() {
    const L = getLib();
    const text = 'My Tropical Vault hits ' + fmtMoney(S.bestRate) + '/s with ' + S.slaps + ' guard slaps in SLAP & STEAL: LUCKY GODS!';
    try {
      if (L && typeof L.share === 'function') {
        await L.share({ title: 'SLAP & STEAL: LUCKY GODS', text });
        UI.shareStatus.textContent = 'Shared resort postcard!';
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: 'SLAP & STEAL: LUCKY GODS', text });
        UI.shareStatus.textContent = 'Shared resort postcard!';
        return;
      }
    } catch (_) {}
    UI.shareStatus.textContent = 'Postcard ready — screenshot to flex your vault!';
  }

  // ===== VIEWPORT RESIZE (STRICT document.body.clientWidth || window.innerWidth) =====
  function resizeViewport() {
    const w = Math.max(1, document.body.clientWidth || window.innerWidth || 720);
    const h = Math.max(1, document.body.clientHeight || window.innerHeight || 1280);
    G.viewW = w;
    G.viewH = h;

    if (G.renderer && G.camera) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      G.renderer.setPixelRatio(dpr);
      G.renderer.setSize(w, h, false);
      G.camera.aspect = w / h;
      G.camera.updateProjectionMatrix();
      resizePostPipeline(w, h);
    }

    if (UI.fxCanvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      G.fxDpr = dpr;
      UI.fxCanvas.width = Math.max(1, Math.round(w * dpr));
      UI.fxCanvas.height = Math.max(1, Math.round(h * dpr));
    }
  }

  // ===== INITIALIZE THREE.JS 3D SCENE, PMREM IBL & 2-PASS POST =====
  function init3D() {
    if (!THREE || !UI.canvas) return;
    try {
      const renderer = new THREE.WebGLRenderer({
        canvas: UI.canvas,
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.89;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      G.renderer = renderer;
      G.webglOk = true;
      G.tmpV = new THREE.Vector3();
      G.tmpV2 = new THREE.Vector3();
      G.dummyObj = new THREE.Group();
      G.dummyObj2 = new THREE.Group();
      G.dummyMat = new THREE.Matrix4();
      G.dummyMat2 = new THREE.Matrix4();
      G.dummyPos = new THREE.Vector3();
      G.dummyQuat = new THREE.Quaternion();
      G.dummyScale = new THREE.Vector3();
      G.dummyEuler = new THREE.Euler();
      G.tmpColor = new THREE.Color();

      const maxAniso = renderer.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
      initSharedAssets(maxAniso);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x88dce8);
      scene.fog = new THREE.FogExp2(0xdff6fa, 0.0032);
      G.scene = scene;

      // Sky Dome Shader + Bake into PMREMGenerator for Real Sky IBL
      G.skyMat = createSkyDomeMaterial(false);
      G.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(155, 18, 12), G.skyMat);
      scene.add(G.skyMesh);

      try {
        const envScene = new THREE.Scene();
        const envSkyMat = createSkyDomeMaterial(true);
        const envDome = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 10), envSkyMat);
        envScene.add(envDome);
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envRT = pmrem.fromScene(envScene, 0.04);
        scene.environment = envRT.texture;
        pmrem.dispose();
        envSkyMat.dispose();
      } catch (_) {}

      // 3-Point Tropical Resort Lighting + 1024x1024 PCFSoftShadowMap
      const hemi = new THREE.HemisphereLight(0xfffbf0, 0xc48656, 1.04);
      scene.add(hemi);
      G.hemi = hemi;

      const sun = new THREE.DirectionalLight(0xfff5db, 1.75);
      sun.position.set(22, 34, -20);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.near = 6;
      sun.shadow.camera.far = 96;
      const fr = 15;
      sun.shadow.camera.left = -fr;
      sun.shadow.camera.right = fr;
      sun.shadow.camera.top = fr;
      sun.shadow.camera.bottom = -fr;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.03;
      scene.add(sun);
      scene.add(sun.target);
      G.sun = sun;

      const rim = new THREE.DirectionalLight(0xff8e72, 0.55);
      rim.position.set(-22, 16, 24);
      scene.add(rim);
      G.rim = rim;

      const w = Math.max(1, document.body.clientWidth || window.innerWidth || 720);
      const h = Math.max(1, document.body.clientHeight || window.innerHeight || 1280);
      G.viewW = w;
      G.viewH = h;

      const camera = new THREE.PerspectiveCamera(42, w / h, 0.4, 240);
      camera.position.set(0, 18, 24);
      camera.lookAt(0, 1, 0);
      G.camera = camera;

      // Build Resort World + Player + Villas + Guards + Thieves
      buildResortWorld();
      G.playerGroup = buildPlayerMesh();
      G.playerGroup.position.set(S.player.x, 0, S.player.z);
      scene.add(G.playerGroup);
      seedInitialPetsAndEntities();

      // 2-Pass HDR Bloom + ACES Filmic Post-Processing
      G.post = createPostPipeline(renderer, w, h);
      G.postEnabled = !!G.post;

      resizeViewport();
      // Pre-warm shaders once on init (eliminates first-frame & mid-run stalls!)
      try {
        renderer.compile(scene, camera);
        if (G.post) {
          renderer.compile(G.post.sceneBright, G.post.postCam);
          renderer.compile(G.post.sceneBlurV, G.post.postCam);
          renderer.compile(G.post.sceneComp, G.post.postCam);
        }
      } catch (_) {}
    } catch (_) {
      G.webglOk = false;
    }
  }

  // ===== UI & INPUT BINDING =====
  function cacheUI() {
    const $ = (id) => document.getElementById(id);
    UI.canvas = $('gameCanvas');
    UI.fxCanvas = $('fxCanvas');
    G.fxCtx = UI.fxCanvas ? UI.fxCanvas.getContext('2d') : null;
    UI.hud = $('hud');
    UI.cashPill = $('cashPill');
    UI.cashVal = $('cashVal');
    UI.rateVal = $('rateVal');
    UI.lockChip = $('lockChip');
    UI.lockVal = $('lockVal');
    UI.comboChip = $('comboChip');
    UI.comboVal = $('comboVal');
    UI.goalPill = $('goalPill');
    UI.goalText = $('goalText');
    UI.goalTimer = $('goalTimer');
    UI.goalFill = $('goalFill');
    UI.carryPill = $('carryPill');
    UI.carryHead = $('carryHead');
    UI.carrySub = $('carrySub');
    UI.trophyBtn = $('trophyBtn');
    UI.soundBtn = $('soundBtn');
    UI.soundOnIcon = $('soundOnIcon');
    UI.soundOffIcon = $('soundOffIcon');
    UI.upgToggleBtn = $('upgToggleBtn');
    UI.upgDot = $('upgDot');
    UI.upgDrawer = $('upgDrawer');
    UI.lockNowBtn = $('lockNowBtn');
    UI.lockNowText = $('lockNowText');
    UI.upgSpeedBtn = $('upgSpeedBtn');
    UI.speedLv = $('speedLv');
    UI.speedCost = $('speedCost');
    UI.upgSlapBtn = $('upgSlapBtn');
    UI.slapLv = $('slapLv');
    UI.slapCost = $('slapCost');
    UI.upgVaultBtn = $('upgVaultBtn');
    UI.vaultLv = $('vaultLv');
    UI.vaultCost = $('vaultCost');
    UI.slapBtn = $('slapBtn');
    UI.slapCdCircle = $('slapCdCircle');
    UI.titleOverlay = $('titleOverlay');
    UI.playBtn = $('playBtn');
    UI.rouletteModal = $('rouletteModal');
    UI.rouletteTrack = $('rouletteTrack');
    UI.rouletteResult = $('rouletteResult');
    UI.rouletteClaimBtn = $('rouletteClaimBtn');
    UI.lbModal = $('lbModal');
    UI.lbCloseBtn = $('lbCloseBtn');
    UI.lbList = $('lbList');
    UI.statBestRate = $('statBestRate');
    UI.statSlaps = $('statSlaps');
    UI.statHeists = $('statHeists');
    UI.openShareBtn = $('openShareBtn');
    UI.shareModal = $('shareModal');
    UI.shareCloseBtn = $('shareCloseBtn');
    UI.shareCanvas = $('shareCanvas');
    UI.shareStatus = $('shareStatus');
    UI.shareActionBtn = $('shareActionBtn');
    UI.editBanner = $('editBanner');
  }

  function startPlay() {
    if (S.phase === 'play') return;
    S.phase = 'play';
    UI.titleOverlay.classList.add('hidden');
    UI.hud.classList.remove('hidden');
    AudioEngine.unlock();
    AudioEngine.syncBgm();
    hapticMedium();
    updateHUD(true);
  }

  function toggleUpgradesDrawer(forceState) {
    S.drawerOpen = typeof forceState === 'boolean' ? forceState : !S.drawerOpen;
    UI.upgDrawer.classList.toggle('hidden', !S.drawerOpen);
    UI.upgToggleBtn.setAttribute('aria-expanded', S.drawerOpen ? 'true' : 'false');
    hapticLight();
  }

  function bindInputs() {
    window.addEventListener('resize', resizeViewport);
    document.addEventListener('visibilitychange', () => AudioEngine.syncBgm());

    UI.playBtn.addEventListener('click', startPlay);
    UI.canvas.addEventListener('pointerdown', startPlay, { once: true });

    // Canvas Virtual Thumbstick
    UI.canvas.addEventListener('pointerdown', (e) => {
      AudioEngine.unlock();
      if (S.phase !== 'play' || S.rouletteOpen) return;
      if (S.drawerOpen) toggleUpgradesDrawer(false);
      if (S.stick.active) return;
      const rect = UI.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      S.stick.active = true;
      S.stick.id = e.pointerId;
      S.stick.ox = x;
      S.stick.oy = y;
      S.stick.cx = x;
      S.stick.cy = y;
      S.stick.dx = 0;
      S.stick.dy = 0;
      try { UI.canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    UI.canvas.addEventListener('pointermove', (e) => {
      if (!S.stick.active || e.pointerId !== S.stick.id) return;
      const rect = UI.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const ox = x - S.stick.ox;
      const oy = y - S.stick.oy;
      const d = Math.hypot(ox, oy);
      const maxR = 46;
      if (d > 4) {
        const k = Math.min(d, maxR) / maxR;
        S.stick.dx = (ox / d) * k;
        S.stick.dy = (oy / d) * k;
      } else {
        S.stick.dx = 0;
        S.stick.dy = 0;
      }
    });

    const releaseStick = (e) => {
      if (!S.stick.active || e.pointerId !== S.stick.id) return;
      S.stick.active = false;
      S.stick.id = null;
      S.stick.dx = 0;
      S.stick.dy = 0;
    };
    UI.canvas.addEventListener('pointerup', releaseStick);
    UI.canvas.addEventListener('pointercancel', releaseStick);

    // Tactile SLAP button (pointerdown for instant arcade punch!)
    UI.slapBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      performSlap();
    });

    // Upgrades drawer & purchases
    UI.upgToggleBtn.addEventListener('click', () => toggleUpgradesDrawer());
    UI.upgSpeedBtn.addEventListener('click', () => buyUpgrade('speed'));
    UI.upgSlapBtn.addEventListener('click', () => buyUpgrade('slap'));
    UI.upgVaultBtn.addEventListener('click', () => buyUpgrade('vault'));
    UI.lockNowBtn.addEventListener('click', () => {
      AudioEngine.unlock();
      activateVaultLock();
      updateHUD(true);
    });

    // Sound toggle
    UI.soundBtn.addEventListener('click', () => {
      AudioEngine.setMuted(!AudioEngine.muted);
      if (!AudioEngine.muted) AudioEngine.unlock();
      updateSoundUI();
      hapticLight();
    });

    // Leaderboard & Share Card
    UI.trophyBtn.addEventListener('click', () => {
      AudioEngine.unlock();
      hapticLight();
      renderLeaderboardModal();
      UI.lbModal.classList.remove('hidden');
      refreshLeaderboard().then(renderLeaderboardModal);
    });
    UI.lbCloseBtn.addEventListener('click', () => UI.lbModal.classList.add('hidden'));
    UI.openShareBtn.addEventListener('click', () => {
      UI.lbModal.classList.add('hidden');
      renderShareCardCanvas();
      UI.shareModal.classList.remove('hidden');
    });
    UI.shareCloseBtn.addEventListener('click', () => UI.shareModal.classList.add('hidden'));
    UI.shareActionBtn.addEventListener('click', triggerSharePostcard);
    UI.rouletteClaimBtn.addEventListener('click', claimRoulettePrize);

    // Keyboard Controls
    window.addEventListener('keydown', (e) => {
      AudioEngine.unlock();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (S.phase === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        startPlay();
        return;
      }
      S.keys[e.code] = true;
      if (e.code === 'Space' || e.code === 'KeyE') {
        performSlap();
      } else if (e.code === 'KeyU') {
        toggleUpgradesDrawer();
      } else if (e.code === 'KeyL') {
        activateVaultLock();
      } else if (e.code === 'Digit1') {
        buyUpgrade('speed');
      } else if (e.code === 'Digit2') {
        buyUpgrade('slap');
      } else if (e.code === 'Digit3') {
        buyUpgrade('vault');
      } else if (e.code === 'KeyM') {
        AudioEngine.setMuted(!AudioEngine.muted);
        updateSoundUI();
      }
    });
    window.addEventListener('keyup', (e) => {
      S.keys[e.code] = false;
    });
  }

  // ===== MAIN LOOP + ADAPTIVE FPS WATCHDOG =====
  let booted = false;
  let lastMs = 0;
  let fpsWarmup = 0;
  let fpsAvgMs = 16.6;
  let fpsSlowStreak = 0;

  function loop(now) {
    if (!lastMs) lastMs = now;
    const dtMs = now - lastMs;
    const dt = clamp(dtMs / 1000, 0.001, DT_MAX);
    lastMs = now;

    if (G.postEnabled && G.post && !document.hidden && dtMs > 4 && dtMs < 120) {
      if (fpsWarmup < 10) {
        fpsWarmup++;
      } else {
        fpsAvgMs = fpsAvgMs * 0.88 + dtMs * 0.12;
        if (fpsAvgMs > 24.0) {
          if (++fpsSlowStreak >= 25) G.postEnabled = false;
        } else {
          fpsSlowStreak = 0;
        }
      }
    }

    step(dt);
    render3D();
    renderFX();
    updateHUD(false);

    requestAnimationFrame(loop);
  }

  // ===== VERIFICATION HOOK: window.__ss3d =====
  window.__ss3d = {
    getState() {
      return {
        phase: S.phase,
        mode: S.mode,
        postEnabled: G.postEnabled,
        webglOk: G.webglOk,
        cash: Math.floor(S.cash),
        rate: S.cashRate,
        slaps: S.slaps,
        combo: S.combo,
        heists: S.heists,
        guardsKo: S.guardsKo,
        carrying: S.player.carryPet ? S.player.carryPet.name : null,
        petCount: S.homePedestals.filter((p) => !!p.pet).length,
        vaultLocked: S.vaultLockTimer > 0,
        upgrades: { ...S.upgrades },
        microGoal: getCurrentGoal().text,
        fps: Math.round(S.fps),
        drawCalls: G.renderer ? G.renderer.info.render.calls : 0,
        viewport: { w: G.viewW, h: G.viewH },
      };
    },
    startPlay,
    demoSlap() {
      startPlay();
      S.upgrades.slap = Math.max(S.upgrades.slap, 4);
      updateGloveScale();
      // Position player & two guards right in the sunlit plaza for dramatic mid-game slap shot!
      S.player.x = -1.2;
      S.player.z = 2.6;
      S.player.rotY = 2.75;
      S.player.stunTimer = 0;
      const g0 = S.guards[0];
      const g1 = S.guards[1];
      if (g0) {
        g0.state = 'chase';
        g0.hp = 1;
        g0.x = -0.3;
        g0.z = 0.2;
        g0.y = 0;
        g0.mesh.position.set(g0.x, 0, g0.z);
        g0.mesh.userData.tumblePivot.rotation.set(0, 0, 0);
      }
      if (g1) {
        g1.state = 'chase';
        g1.hp = 1;
        g1.x = 1.2;
        g1.z = 0.8;
        g1.y = 0;
        g1.mesh.position.set(g1.x, 0, g1.z);
        g1.mesh.userData.tumblePivot.rotation.set(0, 0, 0);
      }
      S.hitStop = 0;
      performSlap(true);
      S.hitStop = 0; // Advance 4 frames so shockwave blooms & guards tumble in mid-air center-frame!
      for (let i = 0; i < 4; i++) step(0.016);
      render3D();
      renderFX();
      updateHUD(true);
      return this.getState();
    },
    demoCarryMythic() {
      startPlay();
      // Stock Home Vault with glowing Mythic pets + activate Vault Lock + spawn Raid Chest + carry Rainbow Unicorn!
      placePetOnPedestal(S.homePedestals[0], makePetData('shark', 'gold'));
      placePetOnPedestal(S.homePedestals[1], makePetData('galaxy_cat', 'normal'));
      placePetOnPedestal(S.homePedestals[2], makePetData('dragon_egg', 'gold'));
      recomputeIncome();
      S.cash = Math.max(S.cash, 4850);
      S.vaultLockTimer = 16;
      S.chestActive = true;
      if (G.chestGroup) G.chestGroup.visible = true;

      S.player.x = 0.5;
      S.player.z = 4.2;
      S.player.rotY = 0.15;
      attachCarryPet(makePetData('unicorn', 'rainbow'));

      // Place an enraged Elite Guard chasing closely behind!
      S.popups.length = 0;
      const eg = S.guards.find((g) => g.isElite) || S.guards[0];
      if (eg) {
        eg.state = 'chase';
        eg.enrageTimer = 12;
        eg.hp = 2;
        eg.x = -1.8;
        eg.z = -1.6;
        eg.y = 0;
        eg.mesh.userData.tumblePivot.rotation.set(0, 0, 0);
        eg.mesh.userData.alertGroup.visible = true;
        eg.mesh.position.set(eg.x, 0, eg.z);
      }
      spawnCoinBurst(0, 1.8, 13.6, 8, 0, false);
      spawnPopup(0.5, 3.6, 4.2, 'RAINBOW UNICORN ×5!', '#ec4899', 1.3);
      for (let i = 0; i < 5; i++) step(0.016);
      render3D();
      renderFX();
      updateHUD(true);
      return this.getState();
    },
  };

  // ===== ASTROCADE PLATFORM ENTRYPOINT: window.run(mode) =====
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
    S.mode = mode === 'edit' ? 'edit' : 'play';
    window.mode = S.mode;
    const cfg = getCfg();
    const L = getLib();

    if (L && typeof L.showGameParameters === 'function') {
      L.showGameParameters({
        name: 'SLAP & STEAL: LUCKY GODS',
        params: {
          'Slap Power': {
            key: 'slapPower',
            type: 'slider',
            min: 0.5,
            max: 2.5,
            step: 0.25,
            onChange: (val) => { cfg.slapPower = Number(val) || 1; },
          },
          'Income Multiplier': {
            key: 'incomeMultiplier',
            type: 'slider',
            min: 0.5,
            max: 5,
            step: 0.5,
            onChange: (val) => {
              cfg.incomeMultiplier = Number(val) || 1;
              recomputeIncome();
              updateHUD(true);
            },
          },
          'Door Open Time (s)': {
            key: 'doorOpenSeconds',
            type: 'slider',
            min: 6,
            max: 24,
            step: 2,
            onChange: (val) => { cfg.doorOpenSeconds = Number(val) || 14; },
          },
          'Rival Aggression': {
            key: 'rivalAggression',
            type: 'dropdown',
            options: [
              { label: 'Chill', value: 'chill' },
              { label: 'Normal', value: 'normal' },
              { label: 'Chaos', value: 'chaos' },
            ],
            onChange: (val) => { cfg.rivalAggression = String(val || 'normal'); },
          },
        },
      });
    }

    if (!booted) {
      booted = true;
      AudioEngine.initAssets();
      cacheUI();
      init3D();
      bindInputs();
      updateSoundUI();

      if (S.mode !== 'edit') {
        await loadCloudState();
      } else {
        recomputeIncome();
      }
      updateHUD(true);
      lastMs = performance.now();
      requestAnimationFrame(loop);
    }

    if (UI.editBanner) {
      UI.editBanner.classList.toggle('hidden', S.mode !== 'edit');
    }
  }

  window.run = run;

  // Standalone browser preview auto-boot if host harness is absent
  function autoBoot() {
    setTimeout(() => {
      if (!booted && !getLib()) {
        run('play');
      }
    }, 45);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoBoot);
  } else {
    autoBoot();
  }
})();
