(() => {
  'use strict';

  const THREE = window.THREE;

  // ===== WORLD & PHYSICS CONSTANTS =====
  const ANCHOR_X = -4.55;
  const ANCHOR_Y = 5.5;
  const ANCHOR_Z = 0.2;
  const TROLLEY_Y = 17.6;
  const TOWER_X = 3.25;
  const BASE_GRAVITY = -25.5;
  const CLEAR_PCT = 80;
  const QUAKE_RING_CIRC = 2 * Math.PI * 35; // 219.91

  const MAX_DEBRIS = 220;
  const MAX_SPARKS = 180;
  const MAX_SMOKE = 96;
  const MAX_COINS3D = 72;
  const MAX_DUST = 56;
  const CHAIN_LINKS = 16;
  const ARC_DOTS = 18;

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

  const DEFAULT_CONFIG = {
    ballPower: 1.0,
    gravityScale: 1.0,
    coinMultiplier: 1.0,
    quakeStrength: 1.0,
  };

  const TOWER_TIERS = [
    { name: 'TIMBER SHED', shots: 4, baseBonus: 260, layout: 'timber' },
    { name: 'STONE BUNKER', shots: 4, baseBonus: 360, layout: 'bunker' },
    { name: 'STEEL FORTRESS', shots: 5, baseBonus: 480, layout: 'fortress' },
    { name: 'MEGA VAULT CITADEL', shots: 5, baseBonus: 660, layout: 'citadel' },
    { name: 'IRON REFINERY', shots: 5, baseBonus: 820, layout: 'fortress' },
    { name: 'GOLDEN MONOLITH', shots: 6, baseBonus: 1020, layout: 'citadel' },
  ];

  const UPGRADE_DEFS = [
    {
      key: 'weightLv',
      shortName: 'WEIGHT',
      fullName: 'BALL WEIGHT',
      maxLv: 7,
      costs: [140, 290, 540, 920, 1480, 2250],
      desc: lv => `${(1.0 + (lv - 1) * 0.24).toFixed(2)}× Mass`,
    },
    {
      key: 'powerLv',
      shortName: 'POWER',
      fullName: 'LAUNCH POWER',
      maxLv: 7,
      costs: [160, 320, 600, 1020, 1620, 2450],
      desc: lv => `+${(lv - 1) * 16}% Smash`,
    },
    {
      key: 'boomLv',
      shortName: 'BOOM',
      fullName: 'BOOM RADIUS',
      maxLv: 7,
      costs: [180, 360, 680, 1150, 1850, 2750],
      desc: lv => `+${(lv - 1) * 20}% Blast`,
    },
  ];

  const MICRO_GOAL_DEFS = [
    {
      id: 'blocks',
      build(loop) {
        const target = 10 + loop * 6;
        const reward = 180 + loop * 90;
        return { id: 'blocks', target, reward, label: p => `Smash ${target} Blocks · ${Math.min(p, target)}/${target}` };
      },
    },
    {
      id: 'tnt',
      build(loop) {
        const target = 2 + Math.min(3, loop);
        const reward = 260 + loop * 110;
        return { id: 'tnt', target, reward, label: p => `Detonate ${target} TNT · ${Math.min(p, target)}/${target}` };
      },
    },
    {
      id: 'ragdoll',
      build(loop) {
        const target = 1 + Math.min(2, Math.floor(loop * 0.5));
        const reward = 320 + loop * 130;
        return { id: 'ragdoll', target, reward, label: p => `Yeet ${target} Boss${target > 1 ? 'es' : ''} · ${Math.min(p, target)}/${target}` };
      },
    },
    {
      id: 'quake',
      build(loop) {
        const target = 1;
        const reward = 360 + loop * 140;
        return { id: 'quake', target, reward, label: p => `Trigger QUAKE · ${Math.min(p, target)}/${target}` };
      },
    },
  ];

  const FALLBACK_LB = [
    { name: 'IRON_DUKE', score: 18400 },
    { name: 'BOOM_KATE', score: 12950 },
    { name: 'CRANE_MAX', score: 8740 },
    { name: 'TNT_RICO', score: 5620 },
    { name: 'SLAB_KID', score: 3180 },
    { name: 'RUSTY_JOE', score: 1640 },
  ];

  // ===== PERSISTENT CLOUD STATE =====
  const cloud = {
    cash: 0,
    totalCash: 0,
    tower: 1,
    highestTower: 1,
    weightLv: 1,
    powerLv: 1,
    boomLv: 1,
    totalBlocksSmashed: 0,
    totalRagdollsYeeted: 0,
    soundOn: true,
    lastSubmittedScore: 0,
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
  function fmtMoney(n) {
    const v = Math.max(0, Math.round(n));
    return '$' + v.toLocaleString('en-US');
  }

  function getCfg() {
    const cfg = window.gameConfig || (window.gameConfig = Object.assign({}, DEFAULT_CONFIG));
    if (typeof cfg.ballPower !== 'number') cfg.ballPower = DEFAULT_CONFIG.ballPower;
    if (typeof cfg.gravityScale !== 'number') cfg.gravityScale = DEFAULT_CONFIG.gravityScale;
    if (typeof cfg.coinMultiplier !== 'number') cfg.coinMultiplier = DEFAULT_CONFIG.coinMultiplier;
    if (typeof cfg.quakeStrength !== 'number') cfg.quakeStrength = DEFAULT_CONFIG.quakeStrength;
    return cfg;
  }

  // ===== BARE HAPTICS & MOTION SHAKE (STRICT ASTROCADE COMPLIANCE) =====
  let lastLightHapticAt = 0;
  let motionStarted = false;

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

  function startMotionOnce() {
    if (motionStarted) return;
    motionStarted = true;
    try {
      const p = lib.motion.start();
      if (p && typeof p.catch === 'function') p.catch(() => {});
      lib.motion.onShake(() => {
        if (state.phase === 'PLAYING' && state.quakeCharge >= 3) {
          triggerQuake(false);
        }
      });
    } catch (_) {}
  }

  // ===== ASTROCADE CDN AUDIO (bgm_wreck, sfx_boom, sfx_jackpot) =====
  const AUDIO_IDS = ['bgm_wreck', 'sfx_boom', 'sfx_jackpot'];
  const cdnAudio = Object.create(null);
  let audioInitialized = false;
  let audioUnlocked = false;

  function getAstrocadeAssetUrl(id) {
    try {
      return lib.getAsset(id)?.url || null;
    } catch (_) {
      return null;
    }
  }

  function syncBgmPlayback() {
    const bgm = cdnAudio.bgm_wreck;
    if (!bgm || bgm.errored) return;
    const shouldPlay = audioUnlocked && cloud.soundOn && !document.hidden;
    if (shouldPlay) {
      bgm.el.loop = true;
      bgm.el.volume = 0.24;
      if (bgm.el.paused) {
        const p = bgm.el.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } else if (!bgm.el.paused) {
      try { bgm.el.pause(); } catch (_) {}
    }
  }

  function playCdnSfx(id, volume, minGapMs) {
    if (!cloud.soundOn || document.hidden) return false;
    const entry = cdnAudio[id];
    if (!entry || entry.errored || !entry.pool || entry.pool.length === 0) return false;
    const loaded = entry.ready || entry.pool.some(el => el.readyState >= 2);
    if (!loaded) return false;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - entry.lastPlayMs < (minGapMs || 120)) return true;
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

  function preloadAstrocadeAudio() {
    if (audioInitialized) return;
    audioInitialized = true;
    for (let i = 0; i < AUDIO_IDS.length; i++) {
      const id = AUDIO_IDS[i];
      const url = getAstrocadeAssetUrl(id);
      if (!url) continue;
      if (id === 'bgm_wreck') {
        const el = document.createElement('audio');
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        el.loop = true;
        el.volume = 0.24;
        const entry = { el, url, ready: false, errored: false };
        const onReady = () => { entry.ready = true; syncBgmPlayback(); };
        el.addEventListener('canplay', onReady);
        el.addEventListener('canplaythrough', onReady);
        el.addEventListener('loadeddata', onReady);
        el.addEventListener('error', () => { entry.errored = true; entry.ready = false; });
        el.src = url;
        try { el.load(); } catch (_) {}
        cdnAudio[id] = entry;
      } else {
        const poolSize = id === 'sfx_boom' ? 3 : 2;
        const pool = [];
        const entry = { pool, cursor: 0, url, ready: false, errored: false, lastPlayMs: 0 };
        for (let k = 0; k < poolSize; k++) {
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

  // ===== PROCEDURAL WEB AUDIO DEMOLITION SFX =====
  const SFX = (() => {
    let ac = null;
    let lastImpactMs = 0;
    let lastCoinMs = 0;
    let coinStep = 0;

    function ensure() {
      if (!cloud.soundOn) return null;
      if (!ac) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        try { ac = new Ctx(); } catch (_) { return null; }
      }
      if (ac.state === 'suspended') {
        try { ac.resume(); } catch (_) {}
      }
      return ac;
    }

    function tone(freq, dur, type, vol, endFreq, delay) {
      const ctx = ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.1, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    function noise(dur, vol, cutoff, delay) {
      const ctx = ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime + (delay || 0);
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.38));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff || 900, t0);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.14, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t0);
    }

    return {
      unlock() {
        audioUnlocked = true;
        ensure();
        syncBgmPlayback();
      },
      setEnabled(on) {
        cloud.soundOn = !!on;
        syncBgmPlayback();
      },
      pullTick(tension) {
        tone(175 + tension * 190, 0.045, 'triangle', 0.055, 220 + tension * 220, 0);
      },
      launch(powerRatio) {
        tone(120, 0.22, 'sawtooth', 0.12, 340 + powerRatio * 140, 0);
        noise(0.18, 0.14, 1400, 0);
      },
      impact(kind, intensity) {
        const now = performance.now();
        if (now - lastImpactMs < 48) return;
        lastImpactMs = now;
        const v = clamp(intensity || 0.7, 0.25, 1.2);
        if (kind === 'steel') {
          tone(480, 0.18, 'square', 0.08 * v, 190, 0);
          tone(860, 0.14, 'triangle', 0.06 * v, 520, 0.01);
          noise(0.12, 0.09 * v, 2400, 0);
        } else if (kind === 'concrete') {
          tone(110, 0.16, 'triangle', 0.12 * v, 44, 0);
          noise(0.18, 0.15 * v, 680, 0);
        } else {
          tone(210, 0.11, 'triangle', 0.1 * v, 82, 0);
          noise(0.13, 0.12 * v, 1300, 0);
        }
      },
      boom(chain) {
        playCdnSfx('sfx_boom', 0.62, 130);
        const pitch = 1 + Math.min(chain || 0, 5) * 0.08;
        tone(95 * pitch, 0.34, 'sawtooth', 0.16, 28, 0);
        noise(0.36, 0.22, 920, 0);
      },
      quake() {
        playCdnSfx('sfx_boom', 0.72, 90);
        tone(68, 0.55, 'sawtooth', 0.2, 24, 0);
        tone(132, 0.36, 'triangle', 0.14, 42, 0.04);
        noise(0.48, 0.24, 520, 0);
      },
      yeet() {
        tone(310, 0.14, 'sine', 0.12, 740, 0);
        tone(680, 0.22, 'triangle', 0.11, 1180, 0.08);
      },
      coin() {
        const now = performance.now();
        if (now - lastCoinMs < 45) return;
        lastCoinMs = now;
        const f = PENTATONIC[coinStep % PENTATONIC.length];
        coinStep++;
        tone(f, 0.11, 'sine', 0.085, f * 1.22, 0);
      },
      jackpot() {
        playCdnSfx('sfx_jackpot', 0.6, 220);
        for (let i = 0; i < 5; i++) {
          tone(PENTATONIC[i], 0.18, 'triangle', 0.1, PENTATONIC[i] * 1.04, i * 0.055);
        }
      },
      buy() {
        tone(620, 0.08, 'triangle', 0.1, 880, 0);
        tone(960, 0.15, 'sine', 0.11, 1280, 0.06);
      },
      click() {
        tone(680, 0.04, 'triangle', 0.06, 860, 0);
      },
    };
  })();

  // ===== PROCEDURAL PBR TEXTURES (ALBEDO + ROUGHNESS + BUMP + CONTACT AO) =====
  const texCache = Object.create(null);

  function makeCanvasTex(w, h, drawFn, isLinear, maxAniso) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    if (!isLinear) tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (maxAniso) tex.anisotropy = Math.min(8, maxAniso);
    tex.needsUpdate = true;
    return tex;
  }

  function createContactAOTexture() {
    return makeCanvasTex(256, 256, (g, W, H) => {
      g.clearRect(0, 0, W, H);
      const rad = g.createRadialGradient(W * 0.5, H * 0.5, W * 0.1, W * 0.5, H * 0.5, W * 0.49);
      rad.addColorStop(0, 'rgba(34, 24, 16, 0.60)');
      rad.addColorStop(0.54, 'rgba(34, 24, 16, 0.30)');
      rad.addColorStop(0.84, 'rgba(34, 24, 16, 0.09)');
      rad.addColorStop(1, 'rgba(34, 24, 16, 0)');
      g.fillStyle = rad;
      g.fillRect(0, 0, W, H);
    }, false, 4);
  }

  function createConcreteSlabPBR(maxAniso) {
    const map = makeCanvasTex(1024, 1024, (g, W, H) => {
      g.fillStyle = '#c4b49c';
      g.fillRect(0, 0, W, H);

      // Sun-baked poured concrete slab expansion grid
      const cells = 8;
      const step = W / cells;
      const tones = ['#d2c2aa', '#cab9a0', '#d8c9b2', '#c3b298', '#cec0a8'];
      for (let r = 0; r < cells; r++) {
        for (let c = 0; c < cells; c++) {
          g.fillStyle = tones[(r * 7 + c * 13) % tones.length];
          g.fillRect(c * step + 4, r * step + 4, step - 8, step - 8);
          g.fillStyle = 'rgba(255, 244, 222, 0.22)';
          g.fillRect(c * step + 5, r * step + 5, step - 10, 4);
          g.fillStyle = 'rgba(62, 46, 30, 0.20)';
          g.fillRect(c * step + 5, (r + 1) * step - 7, step - 10, 3);
        }
      }

      // Weathered construction dust & tire scuff patches
      for (let i = 0; i < 6000; i++) {
        const x = (i * 4993) % W;
        const y = (i * 8191) % H;
        g.fillStyle = (i & 1) ? 'rgba(255, 240, 214, 0.09)' : 'rgba(66, 48, 34, 0.10)';
        g.fillRect(x, y, 3, 3);
      }
      for (let k = 0; k < 26; k++) {
        const cx = (k * 233) % W;
        const cy = (k * 389) % H;
        const rad = 28 + (k % 5) * 20;
        const rg = g.createRadialGradient(cx, cy, 4, cx, cy, rad);
        rg.addColorStop(0, 'rgba(138, 104, 72, 0.20)');
        rg.addColorStop(1, 'rgba(138, 104, 72, 0)');
        g.fillStyle = rg;
        g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fill();
      }
    }, false, maxAniso);

    const roughnessMap = makeCanvasTex(512, 512, (g, W, H) => {
      g.fillStyle = 'rgb(218, 218, 218)';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 3600; i++) {
        const x = (i * 2971) % W;
        const y = (i * 6133) % H;
        g.fillStyle = (i & 1) ? 'rgb(236, 236, 236)' : 'rgb(174, 174, 174)';
        g.fillRect(x, y, 4, 4);
      }
    }, true, maxAniso);

    const bumpMap = makeCanvasTex(512, 512, (g, W, H) => {
      g.fillStyle = 'rgb(168, 168, 168)';
      g.fillRect(0, 0, W, H);
      const step = W / 8;
      g.strokeStyle = 'rgb(60, 60, 60)';
      g.lineWidth = 4;
      for (let i = 0; i <= 8; i++) {
        g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step, H); g.stroke();
        g.beginPath(); g.moveTo(0, i * step); g.lineTo(W, i * step); g.stroke();
      }
      for (let i = 0; i < 2400; i++) {
        const x = (i * 3571) % W;
        const y = (i * 5413) % H;
        g.fillStyle = (i & 1) ? 'rgb(208, 208, 208)' : 'rgb(128, 128, 128)';
        g.fillRect(x, y, 2, 2);
      }
    }, true, maxAniso);

    [map, roughnessMap, bumpMap].forEach(t => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(4, 3);
    });
    return { map, roughnessMap, bumpMap };
  }

  function createWoodPlankPBR(maxAniso) {
    const map = makeCanvasTex(512, 512, (g, W, H) => {
      g.fillStyle = '#a86b38';
      g.fillRect(0, 0, W, H);
      const planks = 6;
      const ph = H / planks;
      const shades = ['#c28144', '#b6753b', '#cc8c4c', '#ad6d36', '#c58548'];
      for (let p = 0; p < planks; p++) {
        const y = p * ph;
        g.fillStyle = shades[p % shades.length];
        g.fillRect(0, y + 3, W, ph - 6);
        // Wood grain streaks
        for (let s = 0; s < 16; s++) {
          const sy = y + 6 + (s * (ph - 12)) / 16;
          g.fillStyle = (s & 1) ? 'rgba(92, 52, 20, 0.18)' : 'rgba(255, 224, 178, 0.14)';
          g.fillRect(0, sy, W, 2.5);
        }
        // Subtle bevel & nail heads
        g.fillStyle = 'rgba(255, 234, 198, 0.25)';
        g.fillRect(0, y + 3, W, 3);
        g.fillStyle = 'rgba(58, 30, 12, 0.42)';
        g.fillRect(0, y + ph - 4, W, 4);
        g.fillStyle = '#3b332d';
        g.beginPath(); g.arc(24, y + ph * 0.5, 4.5, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(W - 24, y + ph * 0.5, 4.5, 0, Math.PI * 2); g.fill();
      }
    }, false, maxAniso);

    const roughnessMap = makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = 'rgb(205, 205, 205)';
      g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 4) {
        g.fillStyle = ((y >> 2) & 1) ? 'rgb(184, 184, 184)' : 'rgb(220, 220, 220)';
        g.fillRect(0, y, W, 3);
      }
    }, true, maxAniso);

    const bumpMap = makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = 'rgb(180, 180, 180)';
      g.fillRect(0, 0, W, H);
      const ph = H / 6;
      for (let p = 0; p < 6; p++) {
        g.fillStyle = 'rgb(52, 52, 52)';
        g.fillRect(0, p * ph, W, 4);
      }
    }, true, maxAniso);

    [map, roughnessMap, bumpMap].forEach(t => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
    });
    return { map, roughnessMap, bumpMap };
  }

  function createConcreteBlockPBR(maxAniso) {
    const map = makeCanvasTex(512, 512, (g, W, H) => {
      g.fillStyle = '#8b8a86';
      g.fillRect(0, 0, W, H);
      const rows = 4;
      const cols = 2;
      const rh = H / rows;
      const cw = W / cols;
      const tones = ['#a4a199', '#99968e', '#aba89f', '#928f88'];
      for (let r = 0; r < rows; r++) {
        const off = (r & 1) ? cw * 0.5 : 0;
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + off;
          const y = r * rh;
          g.fillStyle = tones[(r * 5 + c * 3 + 20) % tones.length];
          g.fillRect(x + 5, y + 5, cw - 10, rh - 10);
          g.fillStyle = 'rgba(255, 248, 236, 0.2)';
          g.fillRect(x + 6, y + 6, cw - 12, 5);
          g.fillStyle = 'rgba(42, 42, 40, 0.25)';
          g.fillRect(x + 6, y + rh - 10, cw - 12, 5);
          // Concrete formwork tie holes
          g.fillStyle = '#5d5b56';
          g.beginPath(); g.arc(x + 28, y + rh * 0.5, 6, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(x + cw - 28, y + rh * 0.5, 6, 0, Math.PI * 2); g.fill();
        }
      }
      for (let i = 0; i < 2800; i++) {
        const x = (i * 4211) % W;
        const y = (i * 6827) % H;
        g.fillStyle = (i & 1) ? 'rgba(255, 250, 240, 0.08)' : 'rgba(35, 34, 32, 0.1)';
        g.fillRect(x, y, 3, 3);
      }
    }, false, maxAniso);

    const roughnessMap = makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = 'rgb(225, 225, 225)';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 1600; i++) {
        g.fillStyle = (i & 1) ? 'rgb(240, 240, 240)' : 'rgb(185, 185, 185)';
        g.fillRect((i * 1993) % W, (i * 3191) % H, 3, 3);
      }
    }, true, maxAniso);

    const bumpMap = makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = 'rgb(70, 70, 70)';
      g.fillRect(0, 0, W, H);
      const rh = H / 4;
      const cw = W / 2;
      for (let r = 0; r < 4; r++) {
        const off = (r & 1) ? cw * 0.5 : 0;
        for (let c = -1; c <= 2; c++) {
          g.fillStyle = 'rgb(212, 212, 212)';
          g.fillRect(c * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
        }
      }
    }, true, maxAniso);

    [map, roughnessMap, bumpMap].forEach(t => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
    });
    return { map, roughnessMap, bumpMap };
  }

  function createSteelArmorPBR(maxAniso) {
    const map = makeCanvasTex(512, 512, (g, W, H) => {
      const grad = g.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#5d6b7a');
      grad.addColorStop(0.5, '#475361');
      grad.addColorStop(1, '#39434f');
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);

      // Outer steel frame + safety amber top/bottom accent strips
      g.strokeStyle = '#252c35';
      g.lineWidth = 18;
      g.strokeRect(10, 10, W - 20, H - 20);
      g.fillStyle = '#f59e0b';
      g.fillRect(24, 24, W - 48, 16);
      g.fillRect(24, H - 40, W - 48, 16);

      // Diagonal structural cross ribs
      g.strokeStyle = 'rgba(20, 26, 32, 0.36)';
      g.lineWidth = 14;
      g.beginPath(); g.moveTo(42, 54); g.lineTo(W - 42, H - 54); g.stroke();
      g.beginPath(); g.moveTo(W - 42, 54); g.lineTo(42, H - 54); g.stroke();

      // Corner rivets
      const pts = [[38, 38], [W - 38, 38], [38, H - 38], [W - 38, H - 38], [W * 0.5, 38], [W * 0.5, H - 38]];
      for (const [rx, ry] of pts) {
        g.fillStyle = '#1e242c';
        g.beginPath(); g.arc(rx + 2, ry + 3, 10, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#9aa8b8';
        g.beginPath(); g.arc(rx, ry, 9, 0, Math.PI * 2); g.fill();
      }
    }, false, maxAniso);

    const roughnessMap = makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = 'rgb(112, 112, 112)';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 800; i++) {
        g.fillStyle = (i & 1) ? 'rgb(86, 86, 86)' : 'rgb(142, 142, 142)';
        g.fillRect((i * 1237) % W, (i * 2381) % H, 18, 2);
      }
    }, true, maxAniso);

    const bumpMap = makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = 'rgb(128, 128, 128)';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgb(225, 225, 225)';
      g.lineWidth = 10;
      g.strokeRect(8, 8, W - 16, H - 16);
    }, true, maxAniso);

    return { map, roughnessMap, bumpMap };
  }

  function createTntCrateTexture(maxAniso) {
    return makeCanvasTex(512, 512, (g, W, H) => {
      g.fillStyle = '#cf2222';
      g.fillRect(0, 0, W, H);

      // Dark wood crate frame slats
      g.fillStyle = '#5c2614';
      g.fillRect(0, 0, W, 38);
      g.fillRect(0, H - 38, W, 38);
      g.fillRect(0, 0, 38, H);
      g.fillRect(W - 38, 0, 38, H);

      // Warning hazard stripes top & bottom
      g.save();
      g.beginPath();
      g.rect(38, 38, W - 76, 46);
      g.rect(38, H - 84, W - 76, 46);
      g.clip();
      g.fillStyle = '#fbbf24';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#1f2429';
      for (let x = -H; x < W + H; x += 48) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + 24, 0);
        g.lineTo(x - 100, H);
        g.lineTo(x - 124, H);
        g.closePath();
        g.fill();
      }
      g.restore();

      // White stencil band + crisp TNT letters
      g.fillStyle = '#fff8ec';
      g.fillRect(38, 152, W - 76, 208);
      g.strokeStyle = '#1f2429';
      g.lineWidth = 10;
      g.strokeRect(43, 157, W - 86, 198);

      g.fillStyle = '#c81e1e';
      g.font = '900 164px "Arial Black", Impact, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('TNT', W * 0.5, H * 0.52);
    }, false, maxAniso);
  }

  function createGoldVaultTexture(maxAniso) {
    return makeCanvasTex(512, 512, (g, W, H) => {
      const grad = g.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#fde047');
      grad.addColorStop(0.45, '#f59e0b');
      grad.addColorStop(1, '#b45309');
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);

      // Heavy beveled vault door frame
      g.strokeStyle = '#78350f';
      g.lineWidth = 22;
      g.strokeRect(18, 18, W - 36, H - 36);
      g.strokeStyle = '#fef08a';
      g.lineWidth = 8;
      g.strokeRect(42, 42, W - 84, H - 84);

      // Central vault combination wheel
      g.fillStyle = '#1f2429';
      g.beginPath(); g.arc(W * 0.5, H * 0.5, 114, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#fde047';
      g.lineWidth = 14;
      g.beginPath(); g.arc(W * 0.5, H * 0.5, 92, 0, Math.PI * 2); g.stroke();
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) * 0.5;
        g.beginPath();
        g.moveTo(W * 0.5 + Math.cos(ang) * 26, H * 0.5 + Math.sin(ang) * 26);
        g.lineTo(W * 0.5 + Math.cos(ang) * 86, H * 0.5 + Math.sin(ang) * 86);
        g.stroke();
      }
      g.fillStyle = '#fef08a';
      g.font = '900 112px "Arial Black", system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('$', W * 0.5, H * 0.52);
    }, false, maxAniso);
  }

  function createHazardStripeTexture(maxAniso) {
    const tex = makeCanvasTex(512, 128, (g, W, H) => {
      g.fillStyle = '#f59e0b';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#1f2429';
      for (let x = -H; x < W + H; x += 64) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + 32, 0);
        g.lineTo(x + 32 - H, H);
        g.lineTo(x - H, H);
        g.closePath();
        g.fill();
      }
      g.fillStyle = 'rgba(255, 250, 235, 0.16)';
      g.fillRect(0, 0, W, 12);
    }, false, maxAniso);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    return tex;
  }

  function createSkylineTexture(maxAniso) {
    return makeCanvasTex(256, 512, (g, W, H) => {
      const grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, '#5a647a');
      grd.addColorStop(0.6, '#6f6c78');
      grd.addColorStop(1, '#8b7a72');
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);

      const cols = 6;
      const rows = 14;
      const cw = W / cols;
      const rh = H / rows;
      for (let r = 1; r < rows - 1; r++) {
        for (let c = 0; c < cols; c++) {
          const lit = ((r * 13 + c * 7) % 5) === 0;
          g.fillStyle = lit ? 'rgba(255, 214, 148, 0.45)' : 'rgba(34, 42, 58, 0.32)';
          g.fillRect(c * cw + 8, r * rh + 6, cw - 16, rh - 14);
        }
      }
    }, false, maxAniso);
  }

  function createWreckBallPBR(maxAniso) {
    const map = makeCanvasTex(512, 256, (g, W, H) => {
      g.fillStyle = '#333b45';
      g.fillRect(0, 0, W, H);
      // Forged brushed steel equator band with industrial yellow hazard notches
      g.fillStyle = '#242b33';
      g.fillRect(0, H * 0.41, W, H * 0.18);
      g.fillStyle = '#f59e0b';
      for (let x = 0; x < W; x += 64) {
        g.fillRect(x + 8, H * 0.45, 26, H * 0.10);
      }
      // Scratches & metallic hammer-peen speckles
      for (let i = 0; i < 1400; i++) {
        const x = (i * 3191) % W;
        const y = (i * 5179) % H;
        g.fillStyle = (i & 1) ? 'rgba(220, 234, 248, 0.14)' : 'rgba(12, 16, 22, 0.22)';
        g.fillRect(x, y, 4, 2);
      }
    }, false, maxAniso);

    const roughnessMap = makeCanvasTex(256, 128, (g, W, H) => {
      g.fillStyle = 'rgb(68, 68, 68)';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 600; i++) {
        g.fillStyle = (i & 1) ? 'rgb(46, 46, 46)' : 'rgb(102, 102, 102)';
        g.fillRect((i * 1511) % W, (i * 2267) % H, 5, 2);
      }
    }, true, maxAniso);

    return { map, roughnessMap };
  }

  // ===== SHARED GEOMETRIES & MATERIALS =====
  let GEO = null;
  let MAT = null;

  function initSharedAssets(maxAniso) {
    if (GEO) return;

    texCache.contactAO = createContactAOTexture();
    texCache.slab = createConcreteSlabPBR(maxAniso);
    texCache.wood = createWoodPlankPBR(maxAniso);
    texCache.concrete = createConcreteBlockPBR(maxAniso);
    texCache.steel = createSteelArmorPBR(maxAniso);
    texCache.tnt = createTntCrateTexture(maxAniso);
    texCache.vault = createGoldVaultTexture(maxAniso);
    texCache.hazard = createHazardStripeTexture(maxAniso);
    texCache.ball = createWreckBallPBR(maxAniso);
    texCache.skyline = createSkylineTexture(maxAniso);

    GEO = {
      box: new THREE.BoxGeometry(1, 1, 1),
      plane: new THREE.PlaneGeometry(1, 1),
      aoPlane: new THREE.PlaneGeometry(1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 8),
      cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
      cone: new THREE.ConeGeometry(1, 1, 8),
      sphere: new THREE.SphereGeometry(1, 12, 10),
      sphereLow: new THREE.SphereGeometry(1, 8, 6),
      dodeca: new THREE.DodecahedronGeometry(1, 0),
      octa: new THREE.OctahedronGeometry(1, 0),
      torus: new THREE.TorusGeometry(1, 0.24, 6, 12),
      shockTorus: new THREE.TorusGeometry(1, 0.11, 6, 20),
      shockRing: new THREE.RingGeometry(0.68, 1.0, 20),
      coin: new THREE.CylinderGeometry(0.36, 0.36, 0.10, 8),
    };
    // Pre-orient all flat XZ shockwaves & AO decals cleanly so they ONLY spin on rotation.y!
    GEO.aoPlane.rotateX(-Math.PI * 0.5);
    GEO.shockTorus.rotateX(-Math.PI * 0.5);
    GEO.shockRing.rotateX(-Math.PI * 0.5);
    GEO.coin.rotateX(Math.PI * 0.5);

    const std = (color, roughness, metalness, extra) => new THREE.MeshStandardMaterial(Object.assign({
      color,
      roughness: roughness ?? 0.55,
      metalness: metalness ?? 0.1,
      envMapIntensity: 1.15,
    }, extra || {}));

    MAT = {
      contactAO: new THREE.MeshBasicMaterial({
        map: texCache.contactAO,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      }),
      slab: new THREE.MeshStandardMaterial({
        map: texCache.slab.map,
        roughnessMap: texCache.slab.roughnessMap,
        bumpMap: texCache.slab.bumpMap,
        bumpScale: 0.14,
        roughness: 1.0,
        metalness: 0.04,
        envMapIntensity: 0.85,
      }),
      wood: new THREE.MeshStandardMaterial({
        map: texCache.wood.map,
        roughnessMap: texCache.wood.roughnessMap,
        bumpMap: texCache.wood.bumpMap,
        bumpScale: 0.14,
        roughness: 0.88,
        metalness: 0.04,
        envMapIntensity: 0.85,
      }),
      concrete: new THREE.MeshStandardMaterial({
        map: texCache.concrete.map,
        roughnessMap: texCache.concrete.roughnessMap,
        bumpMap: texCache.concrete.bumpMap,
        bumpScale: 0.18,
        roughness: 0.94,
        metalness: 0.05,
        envMapIntensity: 0.82,
      }),
      steel: new THREE.MeshStandardMaterial({
        map: texCache.steel.map,
        roughnessMap: texCache.steel.roughnessMap,
        bumpMap: texCache.steel.bumpMap,
        bumpScale: 0.12,
        roughness: 0.42,
        metalness: 0.82,
        envMapIntensity: 1.45,
      }),
      tnt: new THREE.MeshStandardMaterial({
        map: texCache.tnt,
        emissive: '#ef4444',
        emissiveIntensity: 0.42,
        roughness: 0.48,
        metalness: 0.08,
        envMapIntensity: 1.0,
      }),
      tntPrime: new THREE.MeshStandardMaterial({
        map: texCache.tnt,
        color: '#fff4e0',
        emissive: '#ff6a1a',
        emissiveIntensity: 2.2,
        roughness: 0.25,
        metalness: 0.05,
      }),
      vault: new THREE.MeshStandardMaterial({
        map: texCache.vault,
        emissive: '#d97706',
        emissiveIntensity: 0.34,
        roughness: 0.20,
        metalness: 0.88,
        envMapIntensity: 1.65,
      }),
      hazard: new THREE.MeshStandardMaterial({
        map: texCache.hazard,
        roughness: 0.42,
        metalness: 0.22,
        envMapIntensity: 1.05,
      }),
      wreckBall: new THREE.MeshStandardMaterial({
        map: texCache.ball.map,
        roughnessMap: texCache.ball.roughnessMap,
        color: '#dce4ee',
        roughness: 0.22,
        metalness: 0.88,
        envMapIntensity: 1.65,
      }),
      chainSteel: std('#47525e', 0.26, 0.88, { envMapIntensity: 1.45 }),
      craneYellow: std('#f59e0b', 0.36, 0.28, { envMapIntensity: 1.2 }),
      craneDark: std('#262d36', 0.44, 0.72, { envMapIntensity: 1.25 }),
      concretePad: std('#b8afa0', 0.86, 0.04, { envMapIntensity: 0.78 }),
      barrierGray: std('#9fa3a6', 0.84, 0.05, { envMapIntensity: 0.8 }),
      coneOrange: std('#f97316', 0.42, 0.08, { emissive: '#c2410c', emissiveIntensity: 0.16 }),
      barrelRed: std('#b91c1c', 0.38, 0.56, { envMapIntensity: 1.2 }),
      skylineDark: new THREE.MeshStandardMaterial({
        map: texCache.skyline,
        color: '#8f96aa',
        roughness: 0.85,
        metalness: 0.08,
        envMapIntensity: 0.6,
      }),
      skylineMid: new THREE.MeshStandardMaterial({
        map: texCache.skyline,
        color: '#b0a4a0',
        roughness: 0.85,
        metalness: 0.08,
        envMapIntensity: 0.6,
      }),
      beaconRed: std('#ff5a52', 0.16, 0.0, { emissive: '#ff2b1a', emissiveIntensity: 2.3 }),
      beaconAmber: std('#fde047', 0.16, 0.0, { emissive: '#f59e0b', emissiveIntensity: 2.0 }),

      // Ragdoll Boss Materials
      bossSuit: std('#243047', 0.52, 0.12, { envMapIntensity: 1.0 }),
      bossSkin: std('#f6c39b', 0.62, 0.02, { envMapIntensity: 0.85 }),
      bossTie: std('#dc2626', 0.45, 0.05, { emissive: '#7f1d1d', emissiveIntensity: 0.15 }),
      bossShades: std('#11161d', 0.12, 0.82, { envMapIntensity: 1.6 }),
      bossGoldHat: std('#fbbf24', 0.18, 0.85, { emissive: '#b45309', emissiveIntensity: 0.35, envMapIntensity: 1.55 }),

      // Glowing Arc, Fireball, Instanced Debris/Sparks/Smoke/Coins
      arcDot: new THREE.MeshBasicMaterial({
        color: '#ffd566',
        transparent: true,
        opacity: 0.92,
      }),
      fireCore: new THREE.MeshBasicMaterial({
        color: '#fff4c2',
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      }),
      fireOuter: new THREE.MeshBasicMaterial({
        color: '#ff6d1f',
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
      instDebris: std('#ffffff', 0.72, 0.16, { envMapIntensity: 0.95 }),
      instSpark: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      instSmoke: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.96,
        metalness: 0.0,
        transparent: true,
        opacity: 0.66,
      }),
      instCoin: std('#fbbf24', 0.16, 0.9, {
        emissive: '#d97706',
        emissiveIntensity: 0.55,
        envMapIntensity: 1.65,
      }),
      instDust: new THREE.MeshBasicMaterial({
        color: '#ffe5b4',
        transparent: true,
        opacity: 0.42,
      }),
    };
  }

  // ===== GOLDEN-HOUR INDUSTRIAL SUNSET SKY DOME & 2-PASS POST-PROCESSING =====
  function createSunsetSkyDomeMaterial(isEnvMap) {
    const sunDir = new THREE.Vector3(0.18, 0.095, -0.98).normalize();
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uSunDir: { value: sunDir },
        uIsEnv: { value: isEnvMap ? 1.0 : 0.0 },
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
        'varying vec3 vDir;',
        'void main() {',
        '  vec3 d = normalize(vDir);',
        '  float h = clamp(d.y, -1.0, 1.0);',
        '  vec3 horizon = vec3(1.0, 0.68, 0.36);',      // #ffb366 warm golden-amber horizon
        '  vec3 apricot = vec3(0.88, 0.49, 0.38);',     // glowing sunset coral-amber midband
        '  vec3 slate   = vec3(0.20, 0.32, 0.58);',     // #3b5998 industrial slate-blue upper sky
        '  vec3 ground  = vec3(0.56, 0.43, 0.34);',     // dusty construction ground bounce
        '  vec3 sky = mix(horizon, apricot, smoothstep(-0.01, 0.085, h));',
        '  sky = mix(sky, slate, smoothstep(0.065, 0.21, h));',
        '  vec3 col = mix(ground, sky, smoothstep(-0.14, -0.01, h));',
        '  // Backlit golden-hour cloud strata bands across upper sky',
        '  float band = sin(d.x * 8.5 + d.z * 3.2) * 0.5 + 0.5;',
        '  float bandMask = smoothstep(0.04, 0.10, h) * (1.0 - smoothstep(0.14, 0.23, h));',
        '  col = mix(col, vec3(1.0, 0.72, 0.40), band * bandMask * 0.34);',
        '  // Focused glowing low golden sun disc + warm Mie halo preserving slate-blue upper sky!',
        '  float sunDot = max(dot(d, uSunDir), 0.0);',
        '  col += vec3(1.0, 0.60, 0.22) * pow(sunDot, 16.0) * (0.72 + uIsEnv * 0.35);',
        '  col += vec3(1.65, 1.24, 0.70) * smoothstep(0.992, 0.998, sunDot) * (1.15 + uIsEnv * 0.65);',
        '  if (uIsEnv > 0.5) {',
        '    vec3 coolFill = normalize(vec3(-0.65, 0.48, 0.58));',
        '    col += vec3(0.38, 0.58, 0.92) * pow(max(dot(d, coolFill), 0.0), 2.5) * 0.42;',
        '  }',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });
  }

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

      const brightBlurHMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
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
        toneMapped: false,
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
        toneMapped: false,
        uniforms: {
          tScene: { value: sceneRT.texture },
          tBloom: { value: bloomB.texture },
          uExposure: { value: 0.87 },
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
          '  // Warm-amber sunlit highlights + slate-blue industrial shadow split-tone',
          '  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  vec3 slateShadow = vec3(0.925, 0.962, 1.058);',
          '  vec3 amberHi     = vec3(1.055, 1.005, 0.920);',
          '  col *= mix(slateShadow, amberHi, smoothstep(0.16, 0.82, luma));',
          '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.14);',
          '  float satLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  col = clamp(mix(vec3(satLuma), col, 1.12), 0.0, 1.0);',
          '  vec2 p = vUv * 2.0 - 1.0;',
          '  float vig = 1.0 - 0.13 * smoothstep(0.45, 1.45, dot(p, p));',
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

  // ===== 3D SCENE BUILDER HELPERS =====
  function addPart(parent, geo, mat, sx, sy, sz, px, py, pz, castShadow, rx, ry, rz) {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(px, py, pz);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = !!castShadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function addContactAO(parent, sx, sz, px, py, pz) {
    const m = new THREE.Mesh(GEO.aoPlane, MAT.contactAO);
    m.scale.set(sx, 1, sz);
    m.position.set(px, py, pz);
    parent.add(m);
    return m;
  }

  function addStaticBatch(parent, geo, mat, entries, castShadow, receiveShadow) {
    if (!entries.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, entries.length);
    im.castShadow = !!castShadow;
    im.receiveShadow = receiveShadow !== false;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      im.setMatrixAt(i, composeMat(e[0], e[1], e[2], e[6] || 0, e[7] || 0, e[8] || 0, e[3], e[4], e[5]));
    }
    im.instanceMatrix.needsUpdate = true;
    parent.add(im);
    return im;
  }

  // ===== THREE SCENE GRAPH & POOLS =====
  const gfx = {
    renderer: null,
    scene: null,
    camera: null,
    post: null,
    blastLight: null,
    worldGroup: null,
    towerGroup: null,
    dynamicGroup: null,
    fx3dGroup: null,
    craneTrolley: null,
    gantryBeacons: [],
    skylineCranes: [],
    ballGroup: null,
    ballMesh: null,
    chainLinks: [],
    arcMeshes: [],
    aimRing: null,
    debrisInst: null,
    sparkInst: null,
    smokeInst: null,
    coinInst: null,
    dustInst: null,
    tmpMat: new THREE.Matrix4(),
    tmpPos: new THREE.Vector3(),
    tmpQuat: new THREE.Quaternion(),
    tmpEuler: new THREE.Euler(),
    tmpScale: new THREE.Vector3(),
    tmpColor: new THREE.Color(),
    tmpProj: new THREE.Vector3(),
    camPos: new THREE.Vector3(-3.6, 10.2, 31.8),
    camLook: new THREE.Vector3(-0.2, 7.6, 0.0),
  };

  function composeMat(x, y, z, rx, ry, rz, sx, sy, sz) {
    gfx.tmpPos.set(x, y, z);
    gfx.tmpEuler.set(rx, ry, rz);
    gfx.tmpQuat.setFromEuler(gfx.tmpEuler);
    gfx.tmpScale.set(sx, sy, sz);
    return gfx.tmpMat.compose(gfx.tmpPos, gfx.tmpQuat, gfx.tmpScale);
  }

  function buildDemolitionYard(worldGroup) {
    // 1. Sun-Baked Concrete Demolition Slab (y = 0)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), MAT.slab);
    ground.rotation.x = -Math.PI * 0.5;
    ground.position.set(0, 0, -14);
    ground.receiveShadow = true;
    worldGroup.add(ground);

    const yardAo = [[TOWER_X, 0.02, 0, 11.4, 1, 7.6]];
    const yardPad = [[TOWER_X, 0.12, 0, 8.8, 0.24, 5.8]];
    const yardHazard = [
      [TOWER_X, 0.1, 2.94, 9.1, 0.18, 0.24],
      [TOWER_X, 0.1, -2.94, 9.1, 0.18, 0.24],
      [TOWER_X - 4.48, 0.1, 0, 0.24, 0.18, 5.9],
      [TOWER_X + 4.48, 0.1, 0, 0.24, 0.18, 5.9],
      [0.1, 18.02, 0, 22.4, 0.38, 1.38],
    ];
    const yardCraneDarkShadow = [];
    const yardCraneDarkNoShadow = [[0.1, 19.08, 0, 22.8, 0.24, 1.5]];
    const yardCraneYellowShadow = [[0.1, 18.55, 0, 22.8, 0.92, 1.28]];
    const yardCraneYellowNoShadow = [[0.1, 20.15, 0, 21.8, 0.24, 1.25]];
    const yardBarrierGray = [];
    const yardConeOrange = [];
    const yardBarrelRed = [];
    const yardBarrelBands = [];

    // 2. Towering Steel I-Beam Crane Gantry Framing Top & Edges (batched!)
    for (const gx of [-10.0, 10.2]) {
      yardAo.push([gx, 0.03, 0, 3.4, 1, 3.4]);
      yardPad.push([gx, 0.42, 0, 2.2, 0.85, 2.2]);
      yardCraneDarkShadow.push(
        [gx - 0.65, 9.5, -0.55, 0.42, 18.6, 0.42],
        [gx + 0.65, 9.5, -0.55, 0.42, 18.6, 0.42]
      );
      yardCraneYellowShadow.push(
        [gx - 0.65, 9.5, 0.55, 0.36, 18.6, 0.36],
        [gx + 0.65, 9.5, 0.55, 0.36, 18.6, 0.36]
      );
      for (let y = 2.6; y <= 17.0; y += 3.2) {
        yardCraneYellowNoShadow.push([gx, y, 0, 1.5, 0.22, 1.25]);
        yardCraneDarkNoShadow.push([gx, y + 1.5, 0.55, 1.85, 0.16, 0.18, 0, 0, 0.82]);
      }
    }
    for (let x = -8.4; x <= 8.8; x += 2.15) {
      yardCraneDarkNoShadow.push([x, 19.6, 0.55, 0.22, 1.1, 0.22], [x, 19.6, -0.55, 0.22, 1.1, 0.22]);
    }

    // Sliding Hoist Winch Trolley directly above Wrecking Ball
    const trolley = new THREE.Group();
    trolley.position.set(ANCHOR_X, TROLLEY_Y, ANCHOR_Z);
    addPart(trolley, GEO.box, MAT.craneDark, 2.3, 0.95, 1.58, 0, 0.45, 0, true);
    addPart(trolley, GEO.box, MAT.craneYellow, 2.45, 0.28, 1.66, 0, 0.82, 0, false);
    addPart(trolley, GEO.cyl, MAT.chainSteel, 0.46, 1.15, 0.46, 0, 0.12, 0, false, Math.PI * 0.5, 0, 0);
    const beacon = addPart(trolley, GEO.sphereLow, MAT.beaconAmber, 0.24, 0.24, 0.24, 0.85, 1.05, 0.55, false);
    gfx.gantryBeacons.push(beacon);
    worldGroup.add(trolley);
    gfx.craneTrolley = trolley;

    // 3. Industrial Demolition Yard Props (Batched Concrete Barriers, Cones, Oil Drums, Excavator)
    const barrierCoords = [
      [-6.8, -5.6, 0.12], [-2.2, -6.2, -0.04], [2.8, -6.4, 0.05], [7.6, -5.8, -0.14],
      [-7.2, 5.2, -0.18], [7.8, 5.0, 0.22],
    ];
    for (let i = 0; i < barrierCoords.length; i++) {
      const [bx, bz, ry] = barrierCoords[i];
      yardAo.push([bx, 0.03, bz, 3.6, 1, 1.4, 0, ry, 0]);
      yardBarrierGray.push(
        [bx, 0.22, bz, 3.2, 0.45, 0.95, 0, ry, 0],
        [bx, 0.78, bz, 3.1, 0.72, 0.52, 0, ry, 0]
      );
      yardHazard.push([bx, 1.02, bz, 3.14, 0.22, 0.56, 0, ry, 0]);
    }

    const coneCoords = [[-8.6, 3.2], [-3.0, 4.4], [8.2, 3.4], [-1.8, -4.5], [8.8, -4.0]];
    for (const [cx, cz] of coneCoords) {
      yardAo.push([cx, 0.03, cz, 1.0, 1, 1.0]);
      yardCraneDarkNoShadow.push([cx, 0.05, cz, 0.62, 0.1, 0.62]);
      yardConeOrange.push([cx, 0.48, cz, 0.28, 0.85, 0.28]);
    }

    const barrelCoords = [[-8.4, -3.5], [-7.5, -3.9], [9.0, -3.2]];
    for (const [bx, bz] of barrelCoords) {
      yardAo.push([bx, 0.03, bz, 1.2, 1, 1.2]);
      yardBarrelRed.push([bx, 0.63, bz, 0.42, 1.25, 0.42]);
      yardBarrelBands.push(
        [bx, 0.96, bz, 0.43, 0.43, 0.43, Math.PI * 0.5, 0, 0],
        [bx, 0.34, bz, 0.43, 0.43, 0.43, Math.PI * 0.5, 0, 0]
      );
    }

    // Stylized 3D Construction Excavator Silhouette Parked Rear-Left (no shadow cast on distant backdrop prop)
    const exc = new THREE.Group();
    exc.position.set(-13.8, 0, -9.2);
    exc.rotation.y = 0.62;
    addContactAO(exc, 6.2, 4.0, 0, 0.04, 0);
    addPart(exc, GEO.box, MAT.craneDark, 4.2, 0.95, 2.8, 0, 0.5, 0, false);
    addPart(exc, GEO.box, MAT.craneYellow, 3.4, 1.45, 2.5, -0.2, 1.65, 0, false);
    addPart(exc, GEO.box, MAT.bossShades, 1.65, 1.35, 1.45, 0.5, 2.55, 0.45, false);
    addPart(exc, GEO.box, MAT.craneYellow, 0.52, 4.6, 0.52, 2.1, 3.2, -0.35, false, 0, 0, -0.58);
    addPart(exc, GEO.box, MAT.craneDark, 0.42, 3.2, 0.42, 4.1, 3.7, -0.35, false, 0, 0, 0.64);
    worldGroup.add(exc);

    // 4. Distant City Construction Skyline & Rotating Tower Cranes (Batched, castShadow = false)
    const skylineSpecs = [
      [-34, 15, -58, 7.5, 6.5], [-23, 18, -64, 8.0, 7.0], [-13, 12, -56, 6.5, 6.0],
      [-5, 14, -68, 8.2, 7.0], [11, 16, -62, 7.4, 6.5], [22, 20, -66, 8.8, 7.5],
      [33, 15, -58, 8.0, 6.8],
    ];
    const skyDarkBats = [], skyMidBats = [];
    for (let i = 0; i < skylineSpecs.length; i++) {
      const [sx, sh, sz, sw, sd] = skylineSpecs[i];
      ((i & 1) ? skyDarkBats : skyMidBats).push([sx, sh * 0.5 - 0.5, sz, sw, sh, sd]);
      if (i % 2 === 0) {
        yardCraneDarkNoShadow.push([sx, sh + 0.4, sz, sw * 0.52, 1.8, sd * 0.52]);
      }
    }

    addStaticBatch(worldGroup, GEO.aoPlane, MAT.contactAO, yardAo, false, false);
    addStaticBatch(worldGroup, GEO.box, MAT.concretePad, yardPad, false, true);
    addStaticBatch(worldGroup, GEO.box, MAT.hazard, yardHazard, false, true);
    addStaticBatch(worldGroup, GEO.box, MAT.craneDark, yardCraneDarkShadow, true, true);
    addStaticBatch(worldGroup, GEO.box, MAT.craneDark, yardCraneDarkNoShadow, false, true);
    addStaticBatch(worldGroup, GEO.box, MAT.craneYellow, yardCraneYellowShadow, true, true);
    addStaticBatch(worldGroup, GEO.box, MAT.craneYellow, yardCraneYellowNoShadow, false, true);
    addStaticBatch(worldGroup, GEO.box, MAT.barrierGray, yardBarrierGray, false, true);
    addStaticBatch(worldGroup, GEO.cone, MAT.coneOrange, yardConeOrange, false, true);
    addStaticBatch(worldGroup, GEO.cyl, MAT.barrelRed, yardBarrelRed, false, true);
    addStaticBatch(worldGroup, GEO.torus, MAT.craneDark, yardBarrelBands, false, false);
    addStaticBatch(worldGroup, GEO.box, MAT.skylineDark, skyDarkBats, false, false);
    addStaticBatch(worldGroup, GEO.box, MAT.skylineMid, skyMidBats, false, false);

    // 3 Distant Skeletal Tower Cranes with Slowly Sweeping Jibs & Blinking Red Beacons
    const craneSpecs = [
      [-17, 23, -48, 0.25],
      [15, 25, -52, -0.45],
      [-2, 19, -58, 0.9],
    ];
    for (let i = 0; i < craneSpecs.length; i++) {
      const [cx, ch, cz, rot] = craneSpecs[i];
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);
      addPart(cg, GEO.box, MAT.skylineDark, 1.35, ch, 1.35, 0, ch * 0.5, 0, false);
      const jib = new THREE.Group();
      jib.position.set(0, ch, 0);
      jib.rotation.y = rot;
      addPart(jib, GEO.box, MAT.craneYellow, 22.0, 0.9, 1.1, 4.5, 0, 0, false);
      addPart(jib, GEO.box, MAT.craneDark, 3.2, 1.5, 1.5, -6.2, 0.2, 0, false);
      const tipLight = addPart(jib, GEO.sphereLow, MAT.beaconRed, 0.42, 0.42, 0.42, 15.2, 0.65, 0, false);
      gfx.gantryBeacons.push(tipLight);
      cg.add(jib);
      worldGroup.add(cg);
      gfx.skylineCranes.push({ jib, baseRot: rot, speed: 0.08 + i * 0.03, phase: i * 2.1 });
    }
  }

  function buildWreckingBallAndChain(dynamicGroup) {
    // 1. Gleaming Metallic 3D Wrecking Ball
    const ballGroup = new THREE.Group();
    ballGroup.position.set(ANCHOR_X, ANCHOR_Y, ANCHOR_Z);
    const ballMesh = new THREE.Mesh(GEO.sphere, MAT.wreckBall);
    ballMesh.castShadow = true;
    ballMesh.receiveShadow = true;
    ballGroup.add(ballMesh);

    // Forged iron top collar + shackle ring
    addPart(ballGroup, GEO.cyl, MAT.chainSteel, 0.34, 0.28, 0.34, 0, 0.98, 0, true);
    addPart(ballGroup, GEO.torus, MAT.chainSteel, 0.28, 0.28, 0.28, 0, 1.24, 0, true);
    dynamicGroup.add(ballGroup);
    gfx.ballGroup = ballGroup;
    gfx.ballMesh = ballMesh;

    // 2. Multi-Link 3D Steel Chain (16 alternating Torus links batched into 1 InstancedMesh!)
    const chainInst = new THREE.InstancedMesh(GEO.torus, MAT.chainSteel, CHAIN_LINKS);
    chainInst.castShadow = false;
    chainInst.receiveShadow = true;
    chainInst.frustumCulled = false;
    dynamicGroup.add(chainInst);
    gfx.chainInst = chainInst;
    gfx.chainLinks = [];

    // 3. Crisp 3D Glowing Dotted Trajectory Arc + Impact Target Ring
    gfx.arcMeshes = [];
    for (let i = 0; i < ARC_DOTS; i++) {
      const dot = new THREE.Mesh(GEO.sphereLow, MAT.arcDot.clone());
      dot.visible = false;
      dynamicGroup.add(dot);
      gfx.arcMeshes.push(dot);
    }
    const aimRing = new THREE.Mesh(GEO.torus, new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }));
    aimRing.visible = false;
    dynamicGroup.add(aimRing);
    gfx.aimRing = aimRing;
  }

  function initInstancedPools(dynamicGroup) {
    const mkInst = (geo, mat, count, castShadow) => {
      const m = new THREE.InstancedMesh(geo, mat, count);
      m.count = 0;
      m.castShadow = !!castShadow;
      m.receiveShadow = false;
      m.frustumCulled = false;
      dynamicGroup.add(m);
      return m;
    };

    gfx.debrisInst = mkInst(GEO.box, MAT.instDebris, MAX_DEBRIS, false);
    gfx.sparkInst = mkInst(GEO.octa, MAT.instSpark, MAX_SPARKS, false);
    gfx.smokeInst = mkInst(GEO.dodeca, MAT.instSmoke, MAX_SMOKE, false);
    gfx.coinInst = mkInst(GEO.coin, MAT.instCoin, MAX_COINS3D, false);
    gfx.dustInst = mkInst(GEO.sphereLow, MAT.instDust, MAX_DUST, false);

    // Initialize floating sunset dust motes
    state.dustMotes = [];
    for (let i = 0; i < MAX_DUST; i++) {
      state.dustMotes.push({
        x: rand(-14, 14),
        y: rand(1.0, 17.5),
        z: rand(-12, 8),
        vx: rand(0.12, 0.42),
        vy: rand(-0.08, 0.12),
        s: rand(0.04, 0.11),
        phase: rand(0, Math.PI * 2),
      });
    }
  }

  // ===== ARTICULATED 3D RAGDOLL BOSS BUILDER =====
  function createRagdollBossMesh(isMega) {
    const root = new THREE.Group();
    const scale = isMega ? 1.18 : 1.0;
    root.scale.setScalar(scale);

    // Torso (suit + white shirt + crimson power tie)
    addPart(root, GEO.box, MAT.bossSuit, 0.86, 1.02, 0.52, 0, 0.92, 0, true);
    addPart(root, GEO.box, MAT.concretePad, 0.24, 0.42, 0.54, 0, 1.18, 0.02, false);
    addPart(root, GEO.box, MAT.bossTie, 0.14, 0.62, 0.56, 0, 0.94, 0.03, false);

    // Head + Shades + Golden Hard-Hat / Crown
    const head = new THREE.Group();
    head.position.set(0, 1.68, 0);
    addPart(head, GEO.sphere, MAT.bossSkin, 0.38, 0.40, 0.38, 0, 0.08, 0, true);
    addPart(head, GEO.box, MAT.bossShades, 0.58, 0.16, 0.22, 0, 0.14, 0.28, false);
    addPart(head, GEO.box, MAT.craneDark, 0.20, 0.05, 0.08, -0.15, 0.26, 0.36, false, 0, 0, -0.22);
    addPart(head, GEO.box, MAT.craneDark, 0.20, 0.05, 0.08, 0.15, 0.26, 0.36, false, 0, 0, 0.22);
    addPart(head, GEO.cyl, MAT.bossGoldHat, 0.45, 0.12, 0.45, 0, 0.35, 0, true);
    addPart(head, GEO.sphere, MAT.bossGoldHat, 0.39, 0.28, 0.39, 0, 0.42, 0, true);
    if (isMega) {
      addPart(head, GEO.cone, MAT.bossGoldHat, 0.14, 0.34, 0.14, -0.22, 0.68, 0.08, false);
      addPart(head, GEO.cone, MAT.bossGoldHat, 0.16, 0.44, 0.16, 0, 0.74, 0.1, false);
      addPart(head, GEO.cone, MAT.bossGoldHat, 0.14, 0.34, 0.14, 0.22, 0.68, 0.08, false);
    }
    root.add(head);

    // Articulated Limbs (pivoted at shoulders & hips)
    const mkLimb = (px, py, sx, sy, sz, mat) => {
      const pivot = new THREE.Group();
      pivot.position.set(px, py, 0);
      addPart(pivot, GEO.box, mat, sx, sy, sz, 0, -sy * 0.45, 0, true);
      root.add(pivot);
      return pivot;
    };

    const leftArm = mkLimb(-0.56, 1.32, 0.24, 0.78, 0.26, MAT.bossSuit);
    const rightArm = mkLimb(0.56, 1.32, 0.24, 0.78, 0.26, MAT.bossSuit);
    const leftLeg = mkLimb(-0.22, 0.44, 0.28, 0.64, 0.30, MAT.craneDark);
    const rightLeg = mkLimb(0.22, 0.44, 0.28, 0.64, 0.30, MAT.craneDark);

    return { root, head, leftArm, rightArm, leftLeg, rightLeg };
  }

  // ===== GAME STATE =====
  const state = {
    phase: 'TITLE', // TITLE | PLAYING | VICTORY_MODAL | FAIL_MODAL
    time: 0,
    hitStop: 0,
    shake: 0,
    camZoom: 0,
    flashAlpha: 0,
    flashColor: '#ffb347',

    displayCash: 0,
    runCash: 0,
    shotsLeft: 4,
    shotsMax: 4,
    destroyedPct: 0,
    clearTriggered: false,
    clearDelay: 0,
    failDelay: 0,
    settleTimer: 0,
    shotChain: 0,
    comboTimer: 0,

    quakeCharge: 1.0, // 0..3; starts at 1/3 so first Quake arrives fast!

    // Wrecking ball state
    ballMode: 'IDLE', // IDLE | AIMING | FLYING | SETTLING | REELING
    ball: {
      x: ANCHOR_X,
      y: ANCHOR_Y,
      z: ANCHOR_Z,
      vx: 0,
      vy: 0,
      vz: 0,
      r: 0.96,
      rotZ: 0,
      rotY: 0,
      flightTime: 0,
      hitCount: 0,
      lastHitBlockId: -1,
    },
    chainWhipAngle: 0,
    chainWhipVel: 0,
    trolleyX: ANCHOR_X,

    // Aiming state
    aimActive: false,
    pointerId: null,
    dragStartX: 0,
    dragStartY: 0,
    pullX: 0,
    pullY: 0,
    launchVx: 0,
    launchVy: 0,
    lastTensionStep: 0,

    // Entities
    blocks: [],
    ragdolls: [],
    debris: [],
    sparks: [],
    smoke: [],
    coins3d: [],
    dustMotes: [],
    shockwaves: [],
    fireballs: [],
    flyingCoins: [],
    popups: [],

    // Micro-Goals (cycles every 20s or upon completion)
    goalIdx: 0,
    goalLoop: 0,
    goalProgress: 0,
    goalTimer: 20.0,
    activeGoal: null,

    // Leaderboard
    leaderboard: [],
    saveDirty: false,
    saveTimer: 0,
  };

  function getBallMass() {
    return (1.0 + (cloud.weightLv - 1) * 0.24) * getCfg().ballPower;
  }
  function getBallRadius() {
    return 0.94 + (cloud.weightLv - 1) * 0.065;
  }
  function getLaunchMult() {
    return (1.0 + (cloud.powerLv - 1) * 0.14) * Math.sqrt(getCfg().ballPower);
  }
  function getBoomMult() {
    return 1.0 + (cloud.boomLv - 1) * 0.20;
  }
  function getCoinMult() {
    return (1.0 + (cloud.boomLv - 1) * 0.12) * getCfg().coinMultiplier;
  }
  function getTowerTier(tNum) {
    return TOWER_TIERS[(tNum - 1) % TOWER_TIERS.length];
  }

  // ===== TOWER ARCHITECTURE GENERATOR =====
  let nextBlockId = 1;

  function clearTowerEntities() {
    while (gfx.towerGroup.children.length > 0) {
      gfx.towerGroup.remove(gfx.towerGroup.children[0]);
    }
    state.blocks = [];
    state.ragdolls = [];
    state.shockwaves.forEach(sw => gfx.fx3dGroup.remove(sw.group));
    state.shockwaves = [];
    state.fireballs.forEach(fb => gfx.fx3dGroup.remove(fb.group));
    state.fireballs = [];
  }

  function addBlock(kind, x, y, z, w, h, d, tierScale) {
    const specs = {
      wood:     { hp: 58,  mass: 1.0, val: 26, mat: MAT.wood,     debrisCol: 0xb8773c },
      concrete: { hp: 112, mass: 2.1, val: 48, mat: MAT.concrete, debrisCol: 0x9b9890 },
      steel:    { hp: 185, mass: 3.3, val: 78, mat: MAT.steel,    debrisCol: 0x526070 },
      tnt:      { hp: 22,  mass: 1.1, val: 65, mat: MAT.tnt,      debrisCol: 0xdc2626 },
      vault:    { hp: 118, mass: 2.2, val: 195, mat: MAT.vault,   debrisCol: 0xf59e0b },
    };
    const sp = specs[kind] || specs.wood;
    const mesh = new THREE.Mesh(GEO.box, sp.mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    gfx.towerGroup.add(mesh);

    const hp = Math.round(sp.hp * tierScale);
    const blk = {
      id: nextBlockId++,
      kind,
      mesh,
      x, y, z,
      origX: x,
      origY: y,
      origZ: z,
      w, h, d,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      avx: 0, avy: 0, avz: 0,
      mass: sp.mass,
      hp,
      maxHp: hp,
      val: Math.round(sp.val * (1 + (cloud.tower - 1) * 0.16)),
      debrisCol: sp.debrisCol,
      asleep: true,
      broken: false,
      displacedAwarded: false,
      tntFuse: 0,
      flashTimer: 0,
    };
    state.blocks.push(blk);
    return blk;
  }

  function addRagdoll(x, y, z, isMega) {
    const meshObj = createRagdollBossMesh(isMega);
    meshObj.root.position.set(x, y, z);
    gfx.towerGroup.add(meshObj.root);
    const rd = {
      meshObj,
      isMega: !!isMega,
      x, y, z,
      origY: y,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: -0.35, rz: 0,
      avx: 0, avy: 0, avz: 0,
      yeeted: false,
      rewarded: false,
      phase: rand(0, Math.PI * 2),
      bounces: 0,
    };
    state.ragdolls.push(rd);
    return rd;
  }

  function buildTower(towerNum, extraShot) {
    clearTowerEntities();
    const tier = getTowerTier(towerNum);
    const cycle = Math.floor((towerNum - 1) / TOWER_TIERS.length);
    const tierScale = 1 + cycle * 0.28 + Math.min(towerNum - 1, 5) * 0.08;
    const base = 0.24; // Concrete pad height
    const cx = TOWER_X;

    const addStoryPillars = (yBot, height, span, matLeft, matMid, matRight) => {
      const py = yBot + height * 0.5;
      addBlock(matLeft, cx - span, py, 0, 0.92, height, 2.5, tierScale);
      if (matMid) addBlock(matMid, cx, py, 0, 0.92, height, 2.4, tierScale);
      addBlock(matRight, cx + span, py, 0, 0.92, height, 2.5, tierScale);
    };

    const addFloorDeck = (yBot, width, thick, kind) => {
      const py = yBot + thick * 0.5;
      addBlock(kind, cx - width * 0.25, py, 0, width * 0.49, thick, 2.8, tierScale);
      addBlock(kind, cx + width * 0.25, py, 0, width * 0.49, thick, 2.8, tierScale);
    };

    if (tier.layout === 'timber') {
      // TOWER 1: TIMBER SHED — meaty 3-story reinforced wood & stone fort with twin TNT bays & golden vault
      addStoryPillars(base, 2.8, 2.35, 'wood', 'concrete', 'concrete');
      addBlock('tnt', cx - 1.15, base + 0.72, 0.1, 1.32, 1.32, 1.32, tierScale);
      addBlock('wood', cx + 1.15, base + 0.72, 0.0, 1.25, 1.38, 1.5, tierScale);
      addFloorDeck(base + 2.82, 5.9, 0.58, 'concrete');

      const y2 = base + 3.42;
      addStoryPillars(y2, 2.55, 2.0, 'wood', null, 'concrete');
      addBlock('vault', cx, y2 + 0.82, 0.05, 1.55, 1.60, 1.55, tierScale);
      addBlock('wood', cx - 1.0, y2 + 1.85, 0, 1.1, 0.65, 1.6, tierScale);
      addBlock('wood', cx + 1.0, y2 + 1.85, 0, 1.1, 0.65, 1.6, tierScale);
      addFloorDeck(y2 + 2.58, 5.2, 0.56, 'wood');

      const y3 = y2 + 3.16;
      addStoryPillars(y3, 2.2, 1.45, 'wood', null, 'wood');
      addBlock('tnt', cx, y3 + 0.68, 0.1, 1.32, 1.32, 1.32, tierScale);
      addBlock('wood', cx, y3 + 2.48, 0, 4.1, 0.55, 2.5, tierScale);

      addRagdoll(cx, y3 + 2.78, 0.15, false);
    } else if (tier.layout === 'bunker') {
      // TOWER 2: STONE BUNKER — reinforced concrete fortress + twin TNT + Golden Vault
      addStoryPillars(base, 2.85, 2.45, 'concrete', 'wood', 'concrete');
      addBlock('tnt', cx - 1.22, base + 0.72, 0.1, 1.32, 1.32, 1.32, tierScale);
      addBlock('wood', cx + 1.22, base + 0.72, 0, 1.22, 1.32, 1.4, tierScale);
      addFloorDeck(base + 2.88, 6.2, 0.62, 'concrete');

      const y2 = base + 3.52;
      addStoryPillars(y2, 2.6, 2.1, 'concrete', null, 'concrete');
      addBlock('vault', cx - 0.82, y2 + 0.8, 0.05, 1.48, 1.55, 1.5, tierScale);
      addBlock('tnt', cx + 0.85, y2 + 0.68, 0.1, 1.32, 1.32, 1.32, tierScale);
      addFloorDeck(y2 + 2.62, 5.4, 0.58, 'concrete');

      const y3 = y2 + 3.22;
      addStoryPillars(y3, 2.3, 1.55, 'wood', null, 'wood');
      addBlock('concrete', cx, y3 + 0.75, 0, 1.45, 1.45, 1.45, tierScale);
      addBlock('concrete', cx, y3 + 2.6, 0, 4.2, 0.58, 2.5, tierScale);
      // Crenellation merlons
      addBlock('concrete', cx - 1.55, y3 + 3.22, 0, 0.75, 0.65, 1.6, tierScale);
      addBlock('concrete', cx + 1.55, y3 + 3.22, 0, 0.75, 0.65, 1.6, tierScale);

      addRagdoll(cx, y3 + 2.92, 0.1, false);
    } else if (tier.layout === 'fortress') {
      // TOWER 3: STEEL FORTRESS — riveted steel front shield, twin TNT chain bays, 2 Ragdoll Bosses
      addStoryPillars(base, 2.9, 2.55, 'steel', 'concrete', 'steel');
      addBlock('tnt', cx - 1.28, base + 0.7, 0.1, 1.3, 1.3, 1.3, tierScale);
      addBlock('vault', cx + 1.28, base + 0.78, 0.05, 1.44, 1.5, 1.45, tierScale);
      addFloorDeck(base + 2.92, 6.4, 0.62, 'concrete');

      const y2 = base + 3.56;
      addStoryPillars(y2, 2.65, 2.2, 'concrete', null, 'steel');
      addBlock('wood', cx - 1.0, y2 + 0.75, 0, 1.2, 1.45, 1.5, tierScale);
      addBlock('tnt', cx + 0.75, y2 + 0.7, 0.1, 1.32, 1.32, 1.32, tierScale);
      addFloorDeck(y2 + 2.68, 5.6, 0.6, 'steel');

      const y3 = y2 + 3.30;
      addStoryPillars(y3, 2.4, 1.65, 'wood', null, 'concrete');
      addBlock('vault', cx, y3 + 0.8, 0.05, 1.52, 1.54, 1.52, tierScale);
      addBlock('steel', cx, y3 + 2.7, 0, 4.4, 0.56, 2.4, tierScale);

      addRagdoll(cx - 2.1, y2 + 3.32, 0.2, false);
      addRagdoll(cx + 0.2, y3 + 3.0, 0.1, true);
    } else {
      // TOWER 4+: MEGA VAULT CITADEL — 4-story fortified golden bank citadel + 3 TNT cores + 2 Bosses
      addStoryPillars(base, 2.8, 2.65, 'steel', 'wood', 'steel');
      addBlock('tnt', cx - 1.35, base + 0.68, 0.1, 1.28, 1.28, 1.28, tierScale);
      addBlock('tnt', cx + 1.35, base + 0.68, 0.1, 1.28, 1.28, 1.28, tierScale);
      addFloorDeck(base + 2.82, 6.6, 0.6, 'concrete');

      const y2 = base + 3.44;
      addStoryPillars(y2, 2.5, 2.25, 'concrete', null, 'concrete');
      addBlock('vault', cx - 0.9, y2 + 0.78, 0.05, 1.45, 1.5, 1.45, tierScale);
      addBlock('vault', cx + 0.9, y2 + 0.78, 0.05, 1.45, 1.5, 1.45, tierScale);
      addFloorDeck(y2 + 2.52, 5.8, 0.58, 'steel');

      const y3 = y2 + 3.12;
      addStoryPillars(y3, 2.3, 1.75, 'wood', null, 'wood');
      addBlock('tnt', cx, y3 + 0.68, 0.1, 1.32, 1.32, 1.32, tierScale);
      addFloorDeck(y3 + 2.32, 4.7, 0.56, 'concrete');

      const y4 = y3 + 2.90;
      addBlock('steel', cx - 1.15, y4 + 0.95, 0, 0.75, 1.85, 2.0, tierScale);
      addBlock('steel', cx + 1.15, y4 + 0.95, 0, 0.75, 1.85, 2.0, tierScale);
      addBlock('vault', cx, y4 + 0.78, 0.05, 1.42, 1.48, 1.42, tierScale);
      addBlock('steel', cx, y4 + 2.15, 0, 3.6, 0.5, 2.2, tierScale);

      addRagdoll(cx - 2.15, y3 + 2.92, 0.2, false);
      addRagdoll(cx, y4 + 2.42, 0.1, true);
    }

    state.shotsMax = tier.shots + (extraShot ? 1 : 0);
    state.shotsLeft = state.shotsMax;
    state.runCash = 0;
    state.destroyedPct = 0;
    state.clearTriggered = false;
    state.clearDelay = 0;
    state.failDelay = 0;
    state.settleTimer = 0;
    state.shotChain = 0;
    state.comboTimer = 0;

    resetBallToCrane(false);
    updateHudUI();
    updateQuakeUI();
  }

  function resetBallToCrane(instant) {
    const r = getBallRadius();
    state.ball.r = r;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.vz = 0;
    state.ball.flightTime = 0;
    state.ball.hitCount = 0;
    state.ball.lastHitBlockId = -1;
    state.ball.rotZ = 0;
    state.pullX = 0;
    state.pullY = 0;
    state.aimActive = false;
    state.pointerId = null;

    if (instant) {
      state.ballMode = 'IDLE';
      state.ball.x = ANCHOR_X;
      state.ball.y = ANCHOR_Y;
      state.ball.z = ANCHOR_Z;
    } else {
      state.ballMode = 'REELING';
      state.ball.x = ANCHOR_X;
      state.ball.y = TROLLEY_Y - 1.5;
      state.ball.z = ANCHOR_Z;
    }
    gfx.ballGroup.scale.setScalar(r);
    hideTrajectoryArc();
    ui?.nextShotBtn?.classList.add('hidden');
  }

  // ===== TRAJECTORY ARC & AIMING =====
  function computeLaunchVector(pullX, pullY) {
    const mult = getLaunchMult();
    const vx = clamp(-pullX * 9.8 * mult, 10.5, 36.0);
    const vy = clamp(-pullY * 7.6 * mult + 4.4, -2.0, 26.0);
    return { vx, vy };
  }

  function updateTrajectoryArc() {
    const g = BASE_GRAVITY * getCfg().gravityScale;
    const x0 = state.ball.x;
    const y0 = state.ball.y;
    const z0 = state.ball.z;
    const vx = state.launchVx;
    const vy = state.launchVy;

    let hitFound = false;
    let hitX = 0, hitY = 0;

    for (let i = 0; i < ARC_DOTS; i++) {
      const t = (i + 1) * 0.052;
      const px = x0 + vx * t;
      const py = y0 + vy * t + 0.5 * g * t * t;
      const dot = gfx.arcMeshes[i];

      if (hitFound || py < 0.35 || px > 11.5) {
        dot.visible = false;
        continue;
      }

      // Check approximate hit against standing tower blocks for crisp target reticle
      for (let b = 0; b < state.blocks.length; b++) {
        const blk = state.blocks[b];
        if (blk.broken) continue;
        if (Math.abs(px - blk.x) < blk.w * 0.5 + 0.55 && Math.abs(py - blk.y) < blk.h * 0.5 + 0.55) {
          hitFound = true;
          hitX = px;
          hitY = py;
          break;
        }
      }

      dot.visible = true;
      dot.position.set(px, py, z0 + 0.15);
      const s = lerp(0.24, 0.10, i / ARC_DOTS);
      dot.scale.setScalar(s);
      dot.material.opacity = lerp(0.95, 0.25, i / ARC_DOTS);
    }

    if (hitFound) {
      gfx.aimRing.visible = true;
      gfx.aimRing.position.set(hitX, hitY, z0 + 0.85);
      const pulse = 0.62 + Math.sin(state.time * 12) * 0.1;
      gfx.aimRing.scale.setScalar(pulse);
    } else {
      gfx.aimRing.visible = false;
    }
  }

  function hideTrajectoryArc() {
    for (let i = 0; i < gfx.arcMeshes.length; i++) gfx.arcMeshes[i].visible = false;
    if (gfx.aimRing) gfx.aimRing.visible = false;
  }

  // ===== 3D FX: DEBRIS, SPARKS, SMOKE, COINS, SHOCKWAVES (ROTATION.Y ONLY!), FIREBALLS =====
  function spawnDebris(x, y, z, colorHex, count, forceScale) {
    const f = forceScale || 1.0;
    for (let i = 0; i < count; i++) {
      if (state.debris.length >= MAX_DEBRIS) state.debris.shift();
      state.debris.push({
        x: x + rand(-0.45, 0.45),
        y: y + rand(-0.35, 0.45),
        z: z + rand(-0.45, 0.45),
        vx: rand(-7.5, 9.5) * f,
        vy: rand(2.5, 11.5) * f,
        vz: rand(-5.5, 6.0) * f,
        rx: rand(0, 6.28), ry: rand(0, 6.28), rz: rand(0, 6.28),
        avx: rand(-9, 9), avy: rand(-9, 9), avz: rand(-9, 9),
        sx: rand(0.18, 0.54),
        sy: rand(0.14, 0.42),
        sz: rand(0.16, 0.46),
        color: colorHex,
        life: rand(1.1, 2.2),
        maxLife: 2.2,
      });
    }
  }

  function spawnSparks(x, y, z, colorHex, count, speedScale) {
    const sp = speedScale || 1.0;
    for (let i = 0; i < count; i++) {
      if (state.sparks.length >= MAX_SPARKS) state.sparks.shift();
      const ang = rand(0, Math.PI * 2);
      const spd = rand(4.0, 14.5) * sp;
      state.sparks.push({
        x, y, z,
        vx: Math.cos(ang) * spd,
        vy: rand(2.0, 12.0) * sp,
        vz: Math.sin(ang) * spd,
        size: rand(0.09, 0.22),
        color: colorHex,
        life: rand(0.28, 0.65),
        maxLife: 0.65,
      });
    }
  }

  function spawnSmoke(x, y, z, count, tintHex, scaleMult) {
    const sm = scaleMult || 1.0;
    for (let i = 0; i < count; i++) {
      if (state.smoke.length >= MAX_SMOKE) state.smoke.shift();
      state.smoke.push({
        x: x + rand(-0.7, 0.7),
        y: y + rand(-0.3, 0.8),
        z: z + rand(-0.6, 0.6),
        vx: rand(-2.2, 2.6),
        vy: rand(1.8, 5.2),
        vz: rand(-1.8, 1.8),
        size: rand(0.45, 0.95) * sm,
        color: tintHex || 0xd6c7b4,
        life: rand(0.55, 1.15),
        maxLife: 1.15,
      });
    }
  }

  function spawnCoins3D(x, y, z, count) {
    for (let i = 0; i < count; i++) {
      if (state.coins3d.length >= MAX_COINS3D) state.coins3d.shift();
      state.coins3d.push({
        x: x + rand(-0.35, 0.35),
        y: y + rand(0.1, 0.6),
        z: z + rand(-0.35, 0.35),
        vx: rand(-6.5, 6.5),
        vy: rand(6.5, 14.5),
        vz: rand(-4.5, 5.5),
        rotY: rand(0, 6.28),
        spin: rand(8, 15),
        life: rand(1.0, 1.65),
      });
    }
  }

  // CRITICAL: Flat XZ shockwaves spin ONLY on rotation.y (NEVER rotation.z!)
  function spawnShockwaveXZ(x, y, z, maxRadius, colorHex, dur) {
    const group = new THREE.Group();
    group.position.set(x, Math.max(0.14, y), z);

    const torusMat = new THREE.MeshBasicMaterial({
      color: colorHex || '#fbbf24',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#fff6cc',
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const outer = new THREE.Mesh(GEO.shockTorus, torusMat);
    const inner = new THREE.Mesh(GEO.shockRing, ringMat);
    group.add(outer);
    group.add(inner);
    gfx.fx3dGroup.add(group);

    state.shockwaves.push({
      group,
      torusMat,
      ringMat,
      age: 0,
      dur: dur || 0.62,
      maxRadius: maxRadius || 7.5,
      spinSpeed: rand(2.2, 3.8),
    });
  }

  function spawnFireball3D(x, y, z, maxRadius) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const coreMat = MAT.fireCore.clone();
    const outerMat = MAT.fireOuter.clone();
    const core = new THREE.Mesh(GEO.sphereLow, coreMat);
    const outer = new THREE.Mesh(GEO.dodeca, outerMat);
    outer.scale.setScalar(1.32);
    group.add(outer);
    group.add(core);
    gfx.fx3dGroup.add(group);

    state.fireballs.push({
      group,
      core,
      outer,
      coreMat,
      outerMat,
      age: 0,
      dur: 0.56,
      maxRadius: maxRadius || 3.8,
    });

    if (gfx.blastLight) {
      gfx.blastLight.position.set(x, y + 1.2, z + 2.5);
      gfx.blastLight.intensity = 18.0;
    }
  }

  function projectToScreen(wx, wy, wz) {
    gfx.tmpProj.set(wx, wy, wz).project(gfx.camera);
    return {
      x: (gfx.tmpProj.x * 0.5 + 0.5) * viewW,
      y: (-gfx.tmpProj.y * 0.5 + 0.5) * viewH,
    };
  }

  function spawnWorldPopup(wx, wy, wz, text, color, scale) {
    const pt = projectToScreen(wx, wy, wz);
    let px = clamp(pt.x, 76, viewW - 76);
    let py = clamp(pt.y, 128, viewH - 135);
    // De-overlap nearby popups cleanly so mega chains stay crisp & readable
    for (let tries = 0; tries < 5; tries++) {
      let overlap = false;
      for (let i = 0; i < state.popups.length; i++) {
        const o = state.popups[i];
        if (Math.abs(o.y - py) < 36 && Math.abs(o.x - px) < 170) {
          py = clamp(py - 38, 128, viewH - 135);
          overlap = true;
          break;
        }
      }
      if (!overlap) break;
    }
    if (state.popups.length >= 5) state.popups.shift();
    state.popups.push({
      x: px,
      y: py,
      vy: -62,
      text,
      color: color || '#fbbf24',
      scale: scale || 1.0,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  function awardCashFromWorld(wx, wy, wz, rawAmount, coinCount) {
    const amount = Math.max(5, Math.round(rawAmount * getCoinMult()));
    cloud.cash += amount;
    cloud.totalCash += amount;
    state.runCash += amount;
    markSaveDirty();

    spawnCoins3D(wx, wy, wz, Math.min(12, Math.max(3, Math.round((coinCount || 5) * 0.8))));

    const src = projectToScreen(wx, wy, wz);
    const cashRect = ui?.cashPill?.getBoundingClientRect();
    const appRect = ui?.canvas?.parentElement?.getBoundingClientRect();
    const tx = cashRect && appRect ? (cashRect.left - appRect.left + cashRect.width * 0.35) : 64;
    const ty = cashRect && appRect ? (cashRect.top - appRect.top + cashRect.height * 0.5) : 34;

    const count = clamp(coinCount || 5, 2, 14);
    for (let i = 0; i < count; i++) {
      state.flyingCoins.push({
        sx: src.x + rand(-24, 24),
        sy: src.y + rand(-18, 18),
        cx: lerp(src.x, tx, 0.45) + rand(-70, 70),
        cy: Math.min(src.y, ty) - rand(40, 120),
        tx,
        ty,
        age: -i * 0.032,
        dur: rand(0.42, 0.64),
        spin: rand(0, 6.28),
        size: rand(7, 10),
        arrived: false,
      });
    }
    SFX.coin();
    return amount;
  }

  function popCashPill() {
    if (!ui?.cashPill) return;
    ui.cashPill.classList.remove('pop');
    void ui.cashPill.offsetWidth;
    ui.cashPill.classList.add('pop');
    clearTimeout(popCashPill._t);
    popCashPill._t = setTimeout(() => {
      if (ui?.cashPill) ui.cashPill.classList.remove('pop');
    }, 170);
  }

  // ===== MICRO-GOALS (CYCLES EVERY 20s OR ON COMPLETION) =====
  function setupMicroGoal(advanceIdx) {
    if (advanceIdx) {
      state.goalIdx = (state.goalIdx + 1) % MICRO_GOAL_DEFS.length;
      if (state.goalIdx === 0) state.goalLoop++;
    }
    state.goalProgress = 0;
    state.goalTimer = 20.0;
    state.activeGoal = MICRO_GOAL_DEFS[state.goalIdx].build(state.goalLoop);
    updateGoalUI();
  }

  function bumpMicroGoal(id, delta) {
    if (!state.activeGoal || state.activeGoal.id !== id) return;
    state.goalProgress += delta;
    if (state.goalProgress >= state.activeGoal.target) {
      const rew = state.activeGoal.reward;
      awardCashFromWorld(TOWER_X, 9.0, 0.5, rew, 9);
      spawnWorldPopup(TOWER_X, 11.2, 0.5, `GOAL +$${rew}`, '#fde047', 1.18);
      SFX.jackpot();
      hapticMedium();
      setupMicroGoal(true);
    } else {
      updateGoalUI();
    }
  }

  function updateGoalUI() {
    if (!ui?.goalText || !state.activeGoal) return;
    ui.goalText.textContent = state.activeGoal.label(state.goalProgress);
    ui.goalReward.textContent = `+${fmtMoney(state.activeGoal.reward)}`;
    const pct = clamp((state.goalProgress / Math.max(1, state.activeGoal.target)) * 100, 0, 100);
    ui.goalFill.style.width = `${pct.toFixed(1)}%`;
  }

  // ===== DAMAGE, TNT CHAIN REACTIONS, RAGDOLL YEET & QUAKE =====
  function wakeBlocksNear(x, y, radius, kickVx, kickVy) {
    for (let i = 0; i < state.blocks.length; i++) {
      const b = state.blocks[i];
      if (b.broken) continue;
      const dx = b.x - x;
      const dy = b.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist <= radius) {
        b.asleep = false;
        const falloff = 1 - dist / (radius + 0.01);
        b.vx += (kickVx || 0) * falloff * (1.2 / b.mass);
        b.vy += (kickVy || 0) * falloff * (1.2 / b.mass);
        b.avz += rand(-3.5, 3.5) * falloff;
      }
    }
  }

  function yeetRagdoll(rd, vx, vy, vz) {
    if (!rd.yeeted) {
      rd.yeeted = true;
      rd.vx = vx;
      rd.vy = Math.max(8.5, vy);
      rd.vz = vz;
      rd.avx = rand(-11, 11);
      rd.avy = rand(-9, 9);
      rd.avz = rand(-14, 14);
      cloud.totalRagdollsYeeted++;
      addQuakeCharge(0.6);
      bumpMicroGoal('ragdoll', 1);
      state.hitStop = Math.max(state.hitStop, 0.065);
      state.camZoom = Math.max(state.camZoom, 0.85);
      state.shake = Math.max(state.shake, 0.8);
      const payout = awardCashFromWorld(rd.x, rd.y + 1.2, rd.z, rd.isMega ? 420 : 280, 11);
      spawnWorldPopup(rd.x, rd.y + 2.2, rd.z, `BOSS YEETED! +${fmtMoney(payout)}`, '#fde047', 1.28);
      spawnSparks(rd.x, rd.y + 1.0, rd.z, 0xfde047, 18, 1.15);
      SFX.yeet();
      hapticHeavy();
      showComboBanner(rd.isMega ? 'MEGA BOSS YEETED!' : 'RAGDOLL YEETED!');
    } else {
      rd.vx += vx * 0.45;
      rd.vy = Math.max(rd.vy, vy * 0.65);
      rd.avz += rand(-8, 8);
    }
  }

  function breakBlock(b, impactVx, impactVy, isBlast) {
    if (b.broken) return;
    b.broken = true;
    b.mesh.visible = false;
    cloud.totalBlocksSmashed++;
    bumpMicroGoal('blocks', 1);
    state.shotChain++;
    state.comboTimer = 2.6;

    const force = isBlast ? 1.35 : 0.95;
    spawnDebris(b.x, b.y, b.z, b.debrisCol, b.kind === 'vault' ? 14 : 9, force);
    spawnSmoke(b.x, b.y, b.z, b.kind === 'concrete' ? 4 : 2, b.kind === 'concrete' ? 0xcac2b6 : 0xdecbb0, 0.85);

    if (b.kind === 'steel') {
      spawnSparks(b.x, b.y, b.z, 0xffd566, 14, 1.1);
    } else if (b.kind === 'vault') {
      spawnSparks(b.x, b.y, b.z, 0xfde047, 24, 1.3);
      const payout = awardCashFromWorld(b.x, b.y + 0.6, b.z, b.val, 12);
      spawnWorldPopup(b.x, b.y + 1.5, b.z, `VAULT +${fmtMoney(payout)}!`, '#fde047', 1.22);
      SFX.jackpot();
      hapticHeavy();
      state.hitStop = Math.max(state.hitStop, 0.065);
      state.camZoom = Math.max(state.camZoom, 0.72);
    } else if (b.kind === 'tnt') {
      detonateTNT(b);
      return;
    } else {
      const payout = awardCashFromWorld(b.x, b.y + 0.4, b.z, b.val, 4);
      if (b.val >= 45 || state.shotChain % 3 === 0) {
        spawnWorldPopup(b.x, b.y + 1.0, b.z, `+${fmtMoney(payout)}`, '#fef08a', 0.95);
      }
      SFX.impact(b.kind, 0.9);
    }

    if (state.shotChain >= 4 && state.shotChain % 3 === 0) {
      showComboBanner(`CHAIN x${state.shotChain} SMASH!`);
    }

    // Wake neighbors above/around so upper floors topple naturally
    wakeBlocksNear(b.x, b.y + 0.8, 3.6, (impactVx || 0) * 0.25, 1.2);
  }

  function damageBlock(b, dmg, ivx, ivy, isBlast) {
    if (b.broken) return;
    b.asleep = false;
    b.hp -= dmg;
    b.flashTimer = 0.10;
    b.vx += (ivx || 0) / b.mass;
    b.vy += (ivy || 0) / b.mass;
    b.avz += rand(-4.0, 4.0) / b.mass;

    if (b.kind === 'tnt' && b.hp <= 0) {
      if (b.tntFuse <= 0) {
        b.tntFuse = isBlast ? 0.11 : 0.06;
        b.mesh.material = MAT.tntPrime;
      }
      return;
    }

    if (b.hp <= 0) {
      breakBlock(b, ivx, ivy, isBlast);
    } else {
      SFX.impact(b.kind, clamp(dmg / 60, 0.35, 1.0));
      if (b.kind === 'steel') spawnSparks(b.x, b.y, b.z, 0xffd15c, 6, 0.8);
      else spawnDebris(b.x, b.y, b.z, b.debrisCol, 3, 0.6);
    }
  }

  function detonateTNT(b) {
    b.broken = true;
    b.mesh.visible = false;
    b.tntFuse = 0;

    const boomMult = getBoomMult();
    const radius = 4.1 * boomMult;
    const blastDmg = 88 * boomMult * getCfg().ballPower;

    bumpMicroGoal('tnt', 1);
    addQuakeCharge(0.45);

    // 65ms hit-stop + zoom punch + fiery screen flash + 3D fireball + XZ shockwave (rotation.y!)
    state.hitStop = Math.max(state.hitStop, 0.065);
    state.camZoom = Math.max(state.camZoom, 0.95);
    state.shake = Math.max(state.shake, 1.15);
    state.flashAlpha = Math.max(state.flashAlpha, 0.45);
    state.flashColor = '#ff942e';

    spawnFireball3D(b.x, b.y + 0.2, b.z, 3.8 * Math.sqrt(boomMult));
    spawnShockwaveXZ(b.x, b.y, b.z, radius * 1.15, '#ff7b1c', 0.54);
    spawnDebris(b.x, b.y, b.z, 0xdc2626, 14, 1.5);
    spawnSparks(b.x, b.y, b.z, 0xffd566, 26, 1.45);
    spawnSmoke(b.x, b.y + 0.5, b.z, 9, 0x6b5c50, 1.35);

    const payout = awardCashFromWorld(b.x, b.y + 0.6, b.z, b.val * (1 + Math.min(state.shotChain, 6) * 0.18), 9);
    spawnWorldPopup(b.x, b.y + 1.8, b.z, `BOOM! +${fmtMoney(payout)}`, '#ff942e', 1.25);
    SFX.boom(state.shotChain);
    hapticHeavy();

    // Radial blast impulse to blocks
    for (let i = 0; i < state.blocks.length; i++) {
      const o = state.blocks[i];
      if (o.broken || o === b) continue;
      const dx = o.x - b.x;
      const dy = o.y - b.y;
      const dist = Math.hypot(dx, dy);
      if (dist < radius) {
        const t = 1 - dist / radius;
        const nx = dist > 0.05 ? dx / dist : rand(-1, 1);
        const ny = dist > 0.05 ? dy / dist : 1;
        const imp = (11.5 + t * 14.0) * boomMult;
        damageBlock(o, blastDmg * (0.45 + 0.75 * t), nx * imp, Math.max(4.0, ny * imp + 5.5), true);
      }
    }

    // Blast nearby Ragdoll Bosses!
    for (let i = 0; i < state.ragdolls.length; i++) {
      const rd = state.ragdolls[i];
      const dx = rd.x - b.x;
      const dy = (rd.y + 0.9) - b.y;
      const dist = Math.hypot(dx, dy);
      if (dist < radius * 1.35) {
        const nx = dist > 0.05 ? dx / dist : 0.7;
        yeetRagdoll(rd, nx * 13.5 + rand(-2, 3), 13.5 + rand(0, 4.5), rand(-3.5, 4.5));
      }
    }

    showComboBanner('TNT CHAIN BLAST!');
  }

  function addQuakeCharge(delta) {
    const prev = state.quakeCharge;
    state.quakeCharge = clamp(state.quakeCharge + delta, 0, 3);
    if (prev < 3 && state.quakeCharge >= 3) {
      showComboBanner('QUAKE READY!');
    }
    updateQuakeUI();
  }

  function triggerQuake(forceReady) {
    if (state.phase === 'TITLE') enterPlayFromTitle();
    if (state.phase !== 'PLAYING') return;
    if (!forceReady && state.quakeCharge < 3) {
      SFX.click();
      return;
    }

    state.quakeCharge = 0;
    updateQuakeUI();
    bumpMicroGoal('quake', 1);

    const qPower = getCfg().quakeStrength * getBoomMult();
    state.hitStop = 0.065;
    state.camZoom = 1.05;
    state.shake = 1.45;
    state.flashAlpha = 0.5;
    state.flashColor = '#fbbf24';

    // Dual concentric flat XZ Seismic Shockwaves spinning strictly on rotation.y!
    spawnShockwaveXZ(TOWER_X, 0.28, 0, 12.5, '#f59e0b', 0.76);
    spawnShockwaveXZ(TOWER_X, 0.34, 0, 8.8, '#fde047', 0.58);
    spawnSmoke(TOWER_X, 0.5, 0, 14, 0xd8c6ae, 1.5);
    spawnSparks(TOWER_X, 1.0, 0, 0xfbbf24, 34, 1.5);
    spawnWorldPopup(TOWER_X, 8.8, 0.6, 'SEISMIC QUAKE!', '#fde047', 1.35);
    showComboBanner('SEISMIC QUAKE FINISHER!');
    SFX.quake();
    hapticHeavy();

    for (let i = 0; i < state.blocks.length; i++) {
      const b = state.blocks[i];
      if (b.broken) continue;
      b.asleep = false;
      const lateral = (b.x >= TOWER_X ? 1 : -1) * rand(3.5, 7.5) * qPower;
      const lift = rand(7.5, 13.5) * qPower;
      b.avz += rand(-6.5, 6.5);
      b.avx += rand(-4.0, 4.0);
      damageBlock(b, 48 * qPower, lateral, lift, true);
    }

    for (let i = 0; i < state.ragdolls.length; i++) {
      const rd = state.ragdolls[i];
      yeetRagdoll(rd, rand(-6, 9), 15.0 * Math.sqrt(qPower), rand(-4, 5));
    }
  }

  function showComboBanner(text) {
    if (!ui?.comboPill || !ui?.comboText) return;
    ui.comboText.textContent = text;
    ui.comboPill.classList.remove('hidden');
    clearTimeout(showComboBanner._t);
    showComboBanner._t = setTimeout(() => {
      if (ui?.comboPill) ui.comboPill.classList.add('hidden');
    }, 1500);
  }

  // ===== DESTRUCTION % & WIN / NEAR-MISS EVALUATION =====
  function recomputeDestruction() {
    if (state.blocks.length === 0) return 0;
    let totalWeight = 0;
    let wreckedWeight = 0;

    for (let i = 0; i < state.blocks.length; i++) {
      const b = state.blocks[i];
      const w = b.kind === 'vault' ? 1.8 : (b.kind === 'steel' ? 1.4 : 1.0);
      totalWeight += w;
      if (b.broken) {
        wreckedWeight += w;
      } else {
        const disp = Math.hypot(b.x - b.origX, b.y - b.origY);
        const tilt = Math.abs(b.rz) + Math.abs(b.rx);
        const dmgRatio = 1 - clamp(b.hp / Math.max(1, b.maxHp), 0, 1);
        const part = clamp(Math.max(dmgRatio * 0.7, (disp - 0.85) / 2.2, (tilt - 0.45) / 1.1), 0, 0.92);
        wreckedWeight += w * part;
        if (!b.displacedAwarded && disp > 2.4) {
          b.displacedAwarded = true;
          awardCashFromWorld(b.x, b.y + 0.4, b.z, Math.round(b.val * 0.55), 3);
        }
      }
    }

    const allBossesYeeted = state.ragdolls.length > 0 && state.ragdolls.every(r => r.yeeted);
    if (allBossesYeeted) wreckedWeight += totalWeight * 0.12;

    const pct = Math.round(clamp((wreckedWeight / Math.max(1, totalWeight)) * 100, 0, 100));
    state.destroyedPct = pct;

    if (!state.clearTriggered && state.phase === 'PLAYING') {
      if (pct >= CLEAR_PCT || (allBossesYeeted && pct >= 68)) {
        state.clearTriggered = true;
        state.clearDelay = 1.25;
        SFX.jackpot();
        hapticHeavy();
        showComboBanner('TOWER DEMOLISHED!');
        const tier = getTowerTier(cloud.tower);
        const bonus = tier.baseBonus + state.shotsLeft * 120;
        const paid = awardCashFromWorld(TOWER_X, 7.5, 0.4, bonus, 14);
        spawnWorldPopup(TOWER_X, 10.4, 0.6, `DEMOLISHED +${fmtMoney(paid)}!`, '#fde047', 1.36);
        spawnShockwaveXZ(TOWER_X, 0.4, 0, 11.0, '#fde047', 0.75);
      }
    }
    return pct;
  }

  // ===== SIMULATION STEP =====
  function stepSimulation(rawDt) {
    const dt = clamp(rawDt, 0.001, 0.04);
    state.time += dt;

    // Smooth cash counter roll-up
    if (state.displayCash < cloud.cash) {
      const diff = cloud.cash - state.displayCash;
      state.displayCash = Math.min(cloud.cash, state.displayCash + Math.max(diff * dt * 12, 8));
      if (ui?.cashVal) ui.cashVal.textContent = fmtMoney(state.displayCash);
    } else if (state.displayCash > cloud.cash) {
      state.displayCash = cloud.cash;
      if (ui?.cashVal) ui.cashVal.textContent = fmtMoney(state.displayCash);
    }

    // Background ambience (crane jibs, warning beacons, dust motes)
    for (let i = 0; i < gfx.skylineCranes.length; i++) {
      const c = gfx.skylineCranes[i];
      c.jib.rotation.y = c.baseRot + Math.sin(state.time * c.speed + c.phase) * 0.35;
    }
    const blink = 0.5 + 0.5 * Math.sin(state.time * 5.2);
    MAT.beaconRed.emissiveIntensity = 0.6 + blink * 2.2;
    MAT.beaconAmber.emissiveIntensity = 0.8 + (1 - blink) * 1.6;
    MAT.tnt.emissiveIntensity = 0.28 + 0.26 * (0.5 + 0.5 * Math.sin(state.time * 6.5));

    for (let i = 0; i < state.dustMotes.length; i++) {
      const d = state.dustMotes[i];
      d.x += d.vx * dt;
      d.y += Math.sin(state.time * 0.8 + d.phase) * 0.14 * dt;
      if (d.x > 14.5) d.x = -14.5;
    }

    // Decay transient camera & lighting FX
    state.shake = Math.max(0, state.shake - dt * 3.8);
    state.camZoom = Math.max(0, state.camZoom - dt * 2.4);
    state.flashAlpha = Math.max(0, state.flashAlpha - dt * 2.1);
    if (gfx.blastLight && gfx.blastLight.intensity > 0.01) {
      gfx.blastLight.intensity = Math.max(0, gfx.blastLight.intensity - dt * 36.0);
    }

    // Hit-stop freeze frame (keeps camera rumble alive!)
    if (state.hitStop > 0) {
      state.hitStop = Math.max(0, state.hitStop - dt);
      return;
    }

    // Micro-goal 20s cycle timer during active play
    if (state.phase === 'PLAYING' && state.activeGoal) {
      state.goalTimer -= dt;
      if (state.goalTimer <= 0) {
        setupMicroGoal(true);
      }
    }

    // Combo decay
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.shotChain = 0;
    }

    // Periodic cloud save
    if (state.saveDirty) {
      state.saveTimer += dt;
      if (state.saveTimer > 1.8) {
        state.saveTimer = 0;
        saveCloudState();
      }
    }

    const gravity = BASE_GRAVITY * getCfg().gravityScale;

    // 1. Update Wrecking Ball & Physical 3D Chain
    stepBallAndChain(dt, gravity);

    // 2. Update Tower Blocks (Structural Gravity, Support Collapse, Block-Block Collisions, TNT Fuses)
    stepBlocks(dt, gravity);

    // 3. Update Articulated 3D Ragdoll Bosses
    stepRagdolls(dt, gravity);

    // 4. Update Particles, Shockwaves (rotation.y!), Fireballs, Flying Coins, Popups
    stepEffects(dt, gravity);

    // 5. Evaluate Destruction % and Victory / Near-Miss Transitions
    if (state.phase === 'PLAYING') {
      const prevPct = state.destroyedPct;
      recomputeDestruction();
      if (state.destroyedPct !== prevPct) updateHudUI();

      if (state.clearTriggered) {
        state.clearDelay -= dt;
        if (state.clearDelay <= 0) {
          openVictoryModal();
        }
      } else if (state.shotsLeft <= 0 && (state.ballMode === 'SETTLING' || state.ballMode === 'IDLE')) {
        state.failDelay += dt;
        if (state.failDelay >= 1.55) {
          openFailModal();
        }
      }
    }
  }

  function stepBallAndChain(dt, gravity) {
    const b = state.ball;

    if (state.ballMode === 'IDLE') {
      // Gentle living pendulum idle sway on its steel chain
      const sway = Math.sin(state.time * 1.95) * 0.42;
      b.x = ANCHOR_X + sway;
      b.y = ANCHOR_Y + Math.abs(sway) * 0.14;
      b.z = ANCHOR_Z;
      b.rotZ = sway * 0.22;
      state.trolleyX = lerp(state.trolleyX, ANCHOR_X + sway * 0.12, dt * 6);
    } else if (state.ballMode === 'REELING') {
      b.y = lerp(b.y, ANCHOR_Y, Math.min(1, dt * 7.5));
      b.x = lerp(b.x, ANCHOR_X, Math.min(1, dt * 8.0));
      state.trolleyX = lerp(state.trolleyX, ANCHOR_X, dt * 8);
      if (Math.abs(b.y - ANCHOR_Y) < 0.08) {
        b.y = ANCHOR_Y;
        b.x = ANCHOR_X;
        state.ballMode = 'IDLE';
      }
    } else if (state.ballMode === 'AIMING') {
      b.x = lerp(b.x, ANCHOR_X + state.pullX, Math.min(1, dt * 18));
      b.y = lerp(b.y, ANCHOR_Y + state.pullY, Math.min(1, dt * 18));
      b.z = ANCHOR_Z;
      b.rotZ = state.pullX * 0.25;
      state.trolleyX = lerp(state.trolleyX, ANCHOR_X + state.pullX * 0.14, dt * 10);
      updateTrajectoryArc();
    } else if (state.ballMode === 'FLYING' || state.ballMode === 'SETTLING') {
      b.flightTime += dt;
      b.vy += gravity * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.rotZ -= (b.vx * dt) / Math.max(0.5, b.r);

      // Floor slab bounce
      if (b.y < b.r) {
        b.y = b.r;
        if (Math.abs(b.vy) > 3.2) {
          b.vy = -b.vy * 0.42;
          b.vx *= 0.78;
          b.vz *= 0.76;
          spawnSmoke(b.x, 0.2, b.z, 2, 0xd8c8b0, 0.65);
          SFX.impact('concrete', clamp(Math.abs(b.vy) / 10, 0.3, 0.9));
        } else {
          b.vy = 0;
          b.vx *= Math.pow(0.28, dt);
          b.vz *= Math.pow(0.28, dt);
        }
      }

      // Flight sparks trail
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 10 && Math.random() < 0.55) {
        spawnSparks(b.x - b.vx * 0.02, b.y - b.vy * 0.02, b.z, 0xffc145, 1, 0.4);
      }

      // Wrecking Ball vs Tower Blocks collisions
      const ballMass = getBallMass();
      for (let i = 0; i < state.blocks.length; i++) {
        const blk = state.blocks[i];
        if (blk.broken) continue;
        const cx = clamp(b.x, blk.x - blk.w * 0.5, blk.x + blk.w * 0.5);
        const cy = clamp(b.y, blk.y - blk.h * 0.5, blk.y + blk.h * 0.5);
        const dx = b.x - cx;
        const dy = b.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < b.r) {
          const speedNow = Math.hypot(b.vx, b.vy);
          const impactDmg = (24 + speedNow * 4.4) * ballMass;
          const isBig = speedNow > 10.5 && b.hitCount < 2;

          if (isBig) {
            state.hitStop = Math.max(state.hitStop, 0.065);
            state.camZoom = Math.max(state.camZoom, 0.75);
            state.shake = Math.max(state.shake, 0.85);
            spawnSparks(cx, cy, b.z, 0xffd566, 14, 1.15);
            hapticHeavy();
          } else {
            hapticLight(state.time);
          }
          b.hitCount++;

          const pushVx = b.vx * (0.75 + ballMass * 0.22);
          const pushVy = b.vy * 0.5 + 3.2;
          damageBlock(blk, impactDmg, pushVx, pushVy, false);

          // Plow-through physics: heavy ball plows through broken/wood blocks, deflects off intact steel!
          if (blk.broken) {
            const drag = clamp(0.84 + (ballMass - 1) * 0.06, 0.78, 0.94);
            b.vx *= drag;
            b.vy *= drag;
          } else {
            const nx = dist > 0.001 ? dx / dist : -1;
            const ny = dist > 0.001 ? dy / dist : 0.3;
            b.x = cx + nx * (b.r + 0.03);
            b.y = cy + ny * (b.r + 0.03);
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              const rest = blk.kind === 'steel' ? 0.56 : 0.36;
              b.vx -= (1 + rest) * vn * nx;
              b.vy -= (1 + rest) * vn * ny;
            }
          }
        }
      }

      // Wrecking Ball vs Ragdoll Bosses direct hit!
      for (let i = 0; i < state.ragdolls.length; i++) {
        const rd = state.ragdolls[i];
        const dist = Math.hypot(b.x - rd.x, b.y - (rd.y + 0.9));
        if (dist < b.r + 0.85) {
          yeetRagdoll(rd, b.vx * 0.95 + 6.5, Math.max(10.5, b.vy * 0.65 + 8.5), rand(-3.5, 4.5));
        }
      }

      // Damped pendulum whip for released chain overhead
      const whipAcc = -18.0 * state.chainWhipAngle - 3.6 * state.chainWhipVel;
      state.chainWhipVel += whipAcc * dt;
      state.chainWhipAngle += state.chainWhipVel * dt;

      // Check settle / next shot readiness
      const outOfBounds = b.x > 16.5 || b.x < -16.5;
      if (outOfBounds || (speed < 1.8 && b.flightTime > 0.95) || b.flightTime > 4.2) {
        state.ballMode = 'SETTLING';
        state.settleTimer += dt;
        if (state.shotsLeft > 0 && !state.clearTriggered && state.settleTimer > 0.85) {
          resetBallToCrane(false);
          state.settleTimer = 0;
        }
      } else if (b.flightTime > 1.2 && state.shotsLeft > 0 && !state.clearTriggered) {
        ui?.nextShotBtn?.classList.remove('hidden');
      }
    }

    // Sync ball transform
    gfx.ballGroup.position.set(b.x, b.y, b.z);
    gfx.ballGroup.rotation.set(0, b.rotY, b.rotZ);
    gfx.craneTrolley.position.set(state.trolleyX, TROLLEY_Y, ANCHOR_Z);

    // Sync 16-link 3D Steel Chain!
    const attached = state.ballMode === 'IDLE' || state.ballMode === 'AIMING' || state.ballMode === 'REELING';
    const topX = state.trolleyX;
    const topY = TROLLEY_Y - 0.15;
    const topZ = ANCHOR_Z;
    let endX, endY, endZ;
    if (attached) {
      endX = b.x;
      endY = b.y + b.r * 1.15;
      endZ = b.z;
    } else {
      const len = 8.4;
      endX = topX + Math.sin(state.chainWhipAngle) * len;
      endY = topY - Math.cos(state.chainWhipAngle) * len;
      endZ = topZ;
    }

    const dx = endX - topX;
    const dy = endY - topY;
    const dz = endZ - topZ;
    const baseRotZ = Math.atan2(dx, -dy);
    if (gfx.chainInst) {
      for (let i = 0; i < CHAIN_LINKS; i++) {
        const t = (i + 0.5) / CHAIN_LINKS;
        const sag = attached ? Math.sin(t * Math.PI) * (state.ballMode === 'AIMING' ? 0.08 : 0.22) : Math.sin(t * Math.PI) * state.chainWhipAngle * 0.4;
        const lx = topX + dx * t + sag;
        const ly = topY + dy * t;
        const lz = topZ + dz * t;
        gfx.chainInst.setMatrixAt(i, composeMat(lx, ly, lz, 0, (i & 1) ? Math.PI * 0.5 : 0, baseRotZ, 0.24, 0.36, 0.24));
      }
      gfx.chainInst.instanceMatrix.needsUpdate = true;
    }
  }

  function stepBlocks(dt, gravity) {
    const blocks = state.blocks;

    // 1. Structural Support Collapse Check: wake any elevated sleeping block whose support disappeared!
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (b.broken || !b.asleep) continue;
      const botY = b.y - b.h * 0.5;
      if (botY <= 0.42) continue; // Resting directly on concrete pad

      let supported = false;
      for (let j = 0; j < blocks.length; j++) {
        if (i === j) continue;
        const s = blocks[j];
        if (s.broken) continue;
        const sTop = s.y + s.h * 0.5;
        if (Math.abs(botY - sTop) < 0.42 && Math.abs(b.x - s.x) < (b.w + s.w) * 0.46) {
          supported = true;
          break;
        }
      }
      if (!supported) {
        b.asleep = false;
        b.avz += (b.x >= TOWER_X ? -1 : 1) * rand(0.9, 2.4);
      }
    }

    // 2. Integrate awake blocks + TNT fuses + floor & block-block collisions
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (b.broken) continue;

      if (b.tntFuse > 0) {
        b.tntFuse -= dt;
        const pulse = 1 + Math.sin(state.time * 48) * 0.1;
        b.mesh.scale.set(b.w * pulse, b.h * pulse, b.d * pulse);
        if (b.tntFuse <= 0) {
          detonateTNT(b);
          continue;
        }
      }

      if (b.flashTimer > 0) {
        b.flashTimer -= dt;
        const sc = 1 + (b.flashTimer / 0.10) * 0.08;
        b.mesh.scale.set(b.w * sc, b.h * sc, b.d * sc);
      } else if (b.tntFuse <= 0) {
        b.mesh.scale.set(b.w, b.h, b.d);
      }

      if (b.asleep) continue;

      b.vy += gravity * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.rx += b.avx * dt;
      b.ry += b.avy * dt;
      b.rz += b.avz * dt;

      // Ground / Concrete Pad floor collision
      const floorY = (Math.abs(b.x - TOWER_X) < 4.5 && Math.abs(b.z) < 2.95) ? 0.24 : 0.0;
      const halfY = Math.max(b.h * 0.5, Math.abs(Math.sin(b.rz)) * b.w * 0.35 + Math.abs(Math.cos(b.rz)) * b.h * 0.5);
      if (b.y - halfY < floorY) {
        const impactSpeed = -b.vy;
        b.y = floorY + halfY;
        if (impactSpeed > 6.8) {
          damageBlock(b, (impactSpeed - 5.2) * 8.5, 0, 0, false);
          if (b.broken) continue;
        }
        b.vy = impactSpeed > 2.2 ? impactSpeed * 0.24 : 0;
        b.vx *= 0.78;
        b.vz *= 0.78;
        b.avx *= 0.72;
        b.avy *= 0.72;
        b.avz *= 0.72;
      }

      // Mild air damping
      b.vx *= Math.pow(0.86, dt);
      b.vz *= Math.pow(0.82, dt);
      b.avz *= Math.pow(0.84, dt);

      b.mesh.position.set(b.x, b.y, b.z);
      b.mesh.rotation.set(b.rx, b.ry, b.rz);
    }

    // 3. Pairwise Domino Impulse Transfer between awake & neighboring blocks
    for (let i = 0; i < blocks.length; i++) {
      const a = blocks[i];
      if (a.broken || a.asleep) continue;
      for (let j = i + 1; j < blocks.length; j++) {
        const b = blocks[j];
        if (b.broken) continue;
        const ox = (a.w + b.w) * 0.45 - Math.abs(a.x - b.x);
        const oy = (a.h + b.h) * 0.46 - Math.abs(a.y - b.y);
        if (ox > 0 && oy > 0) {
          const relVx = a.vx - b.vx;
          const relVy = a.vy - b.vy;
          const relSpeed = Math.hypot(relVx, relVy);
          if (relSpeed > 3.2 && b.asleep) b.asleep = false;

          if (oy < ox) {
            const sign = a.y >= b.y ? 1 : -1;
            const sep = oy * 0.5;
            if (!b.asleep) { a.y += sign * sep; b.y -= sign * sep; }
            else { a.y += sign * oy; }
            const avgVy = (a.vy * a.mass + b.vy * b.mass) / (a.mass + b.mass);
            a.vy = avgVy * 0.85;
            if (!b.asleep) b.vy = avgVy * 0.85;
          } else {
            const sign = a.x >= b.x ? 1 : -1;
            const sep = ox * 0.5;
            if (!b.asleep) { a.x += sign * sep; b.x -= sign * sep; }
            else { a.x += sign * ox; }
            const jImp = (relVx * 0.65) / (1 / a.mass + 1 / b.mass);
            a.vx -= jImp / a.mass;
            if (!b.asleep) b.vx += jImp / b.mass;
          }

          if (relSpeed > 6.5) {
            const crashDmg = (relSpeed - 5.2) * 4.8;
            damageBlock(b, crashDmg, a.vx * 0.35, 1.5, false);
          }
        }
      }
    }
  }

  function stepRagdolls(dt, gravity) {
    for (let i = 0; i < state.ragdolls.length; i++) {
      const rd = state.ragdolls[i];
      const m = rd.meshObj;

      if (!rd.yeeted) {
        // Check if block underneath is broken or knocked away!
        let supportY = -1;
        for (let j = 0; j < state.blocks.length; j++) {
          const b = state.blocks[j];
          if (b.broken) continue;
          if (Math.abs(b.x - rd.x) < b.w * 0.52 + 0.35 && Math.abs((b.y + b.h * 0.5) - rd.y) < 0.75) {
            if (!b.asleep && (Math.hypot(b.vx, b.vy) > 3.5 || Math.abs(b.rz) > 0.35)) {
              yeetRagdoll(rd, b.vx * 1.1 + rand(-3, 4), Math.max(9.5, b.vy + 7.5), rand(-3, 4));
              supportY = 999;
              break;
            }
            supportY = Math.max(supportY, b.y + b.h * 0.5);
          }
        }

        if (!rd.yeeted && supportY < 0 && rd.y > 0.5) {
          yeetRagdoll(rd, rand(-4, 6), 8.5, rand(-2.5, 3.5));
        } else if (!rd.yeeted) {
          if (supportY >= 0 && supportY < 900) rd.y = lerp(rd.y, supportY, dt * 14);
          // Smug arrogant taunting animation on rooftop
          const t = state.time * 4.2 + rd.phase;
          m.root.position.set(rd.x, rd.y + Math.abs(Math.sin(t)) * 0.12, rd.z);
          m.root.rotation.set(0, -0.35 + Math.sin(t * 0.5) * 0.22, Math.sin(t) * 0.06);
          m.leftArm.rotation.z = -2.2 + Math.sin(t * 1.6) * 0.45;
          m.rightArm.rotation.z = 2.2 - Math.cos(t * 1.6) * 0.45;
          m.leftLeg.rotation.x = Math.sin(t) * 0.14;
          m.rightLeg.rotation.x = -Math.sin(t) * 0.14;
          m.head.rotation.y = Math.sin(t * 0.8) * 0.25;
        }
      }

      if (rd.yeeted) {
        rd.vy += gravity * dt;
        rd.x += rd.vx * dt;
        rd.y += rd.vy * dt;
        rd.z += rd.vz * dt;
        rd.rx += rd.avx * dt;
        rd.ry += rd.avy * dt;
        rd.rz += rd.avz * dt;

        // Ground bounce with comical ragdoll tumble
        if (rd.y < 0.65) {
          rd.y = 0.65;
          if (Math.abs(rd.vy) > 3.0) {
            rd.vy = -rd.vy * 0.52;
            rd.vx *= 0.78;
            rd.vz *= 0.78;
            rd.avx *= 0.82;
            rd.avz *= 0.82;
            rd.bounces++;
            if (rd.bounces <= 2) {
              spawnSmoke(rd.x, 0.3, rd.z, 3, 0xe0d1bd, 0.7);
              SFX.impact('wood', 0.65);
            }
          } else {
            rd.vy = 0;
            rd.vx *= Math.pow(0.15, dt);
            rd.vz *= Math.pow(0.15, dt);
            rd.avx *= Math.pow(0.15, dt);
            rd.avy *= Math.pow(0.15, dt);
            rd.avz *= Math.pow(0.15, dt);
          }
        }

        // Wildly flailing articulated limbs!
        const flail = state.time * 18.0 + rd.phase;
        m.root.position.set(rd.x, rd.y, rd.z);
        m.root.rotation.set(rd.rx, rd.ry, rd.rz);
        m.leftArm.rotation.z = Math.sin(flail) * 1.5 - 1.1;
        m.rightArm.rotation.z = Math.cos(flail * 1.1) * 1.5 + 1.1;
        m.leftLeg.rotation.x = Math.sin(flail * 0.9) * 1.15;
        m.rightLeg.rotation.x = -Math.sin(flail * 0.9) * 1.15;
      }
    }
  }

  function stepEffects(dt, gravity) {
    // 1. Tumbling 3D Debris
    for (let i = state.debris.length - 1; i >= 0; i--) {
      const d = state.debris[i];
      d.life -= dt;
      if (d.life <= 0) { state.debris.splice(i, 1); continue; }
      d.vy += gravity * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      d.rx += d.avx * dt;
      d.ry += d.avy * dt;
      d.rz += d.avz * dt;
      if (d.y < 0.14) {
        d.y = 0.14;
        d.vy = -d.vy * 0.36;
        d.vx *= 0.72;
        d.vz *= 0.72;
      }
    }

    // 2. Sparks
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const s = state.sparks[i];
      s.life -= dt;
      if (s.life <= 0) { state.sparks.splice(i, 1); continue; }
      s.vy += gravity * 0.55 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
    }

    // 3. Smoke puffs
    for (let i = state.smoke.length - 1; i >= 0; i--) {
      const sm = state.smoke[i];
      sm.life -= dt;
      if (sm.life <= 0) { state.smoke.splice(i, 1); continue; }
      sm.x += sm.vx * dt;
      sm.y += sm.vy * dt;
      sm.z += sm.vz * dt;
      sm.vx *= Math.pow(0.4, dt);
      sm.size += dt * 0.95;
    }

    // 4. Spinning 3D Gold Coins
    for (let i = state.coins3d.length - 1; i >= 0; i--) {
      const c = state.coins3d[i];
      c.life -= dt;
      if (c.life <= 0) { state.coins3d.splice(i, 1); continue; }
      c.vy += gravity * 0.85 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.rotY += c.spin * dt;
      if (c.y < 0.25) {
        c.y = 0.25;
        c.vy = -c.vy * 0.55;
        c.vx *= 0.8;
      }
    }

    // 5. Flat XZ Shockwaves — strictly rotate on rotation.y (NEVER rotation.z!)
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.age += dt;
      const t = sw.age / sw.dur;
      if (t >= 1) {
        gfx.fx3dGroup.remove(sw.group);
        sw.torusMat.dispose();
        sw.ringMat.dispose();
        state.shockwaves.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - t, 3);
      const r = 0.6 + ease * sw.maxRadius;
      sw.group.scale.set(r, 1.0, r);
      sw.group.rotation.y += sw.spinSpeed * dt;
      sw.torusMat.opacity = (1 - t) * 0.92;
      sw.ringMat.opacity = (1 - t) * 0.64;
    }

    // 6. 3D TNT Fireballs
    for (let i = state.fireballs.length - 1; i >= 0; i--) {
      const fb = state.fireballs[i];
      fb.age += dt;
      const t = fb.age / fb.dur;
      if (t >= 1) {
        gfx.fx3dGroup.remove(fb.group);
        fb.coreMat.dispose();
        fb.outerMat.dispose();
        state.fireballs.splice(i, 1);
        continue;
      }
      const grow = 0.35 + Math.sin(Math.min(1, t * 1.45) * Math.PI * 0.5) * fb.maxRadius;
      fb.group.scale.setScalar(grow);
      fb.outer.rotation.y += dt * 4.5;
      fb.outer.rotation.x += dt * 3.1;
      fb.coreMat.opacity = clamp((1 - t * 1.25) * 0.98, 0, 1);
      fb.outerMat.opacity = clamp((1 - t) * 0.86, 0, 1);
    }

    // 7. 2D HUD Flying Coins
    for (let i = state.flyingCoins.length - 1; i >= 0; i--) {
      const c = state.flyingCoins[i];
      c.age += dt;
      c.spin += dt * 14;
      if (c.age >= c.dur) {
        if (!c.arrived) {
          c.arrived = true;
          popCashPill();
        }
        state.flyingCoins.splice(i, 1);
      }
    }

    // 8. 2D World Popups
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const p = state.popups[i];
      p.life -= dt;
      p.y += p.vy * dt;
      p.vy *= Math.pow(0.28, dt);
      if (p.life <= 0) state.popups.splice(i, 1);
    }
  }

  function syncInstancedMeshes() {
    // 1. Debris
    const dCount = Math.min(state.debris.length, MAX_DEBRIS);
    for (let i = 0; i < dCount; i++) {
      const d = state.debris[i];
      const sc = clamp(d.life / 0.45, 0, 1);
      gfx.debrisInst.setMatrixAt(i, composeMat(d.x, d.y, d.z, d.rx, d.ry, d.rz, d.sx * sc, d.sy * sc, d.sz * sc));
      gfx.debrisInst.setColorAt(i, gfx.tmpColor.setHex(d.color));
    }
    gfx.debrisInst.count = dCount;
    gfx.debrisInst.instanceMatrix.needsUpdate = true;
    if (gfx.debrisInst.instanceColor) gfx.debrisInst.instanceColor.needsUpdate = true;

    // 2. Sparks
    const sCount = Math.min(state.sparks.length, MAX_SPARKS);
    for (let i = 0; i < sCount; i++) {
      const s = state.sparks[i];
      const sc = s.size * clamp(s.life / s.maxLife, 0, 1);
      gfx.sparkInst.setMatrixAt(i, composeMat(s.x, s.y, s.z, s.life * 9, s.life * 7, 0, sc, sc, sc));
      gfx.sparkInst.setColorAt(i, gfx.tmpColor.setHex(s.color));
    }
    gfx.sparkInst.count = sCount;
    gfx.sparkInst.instanceMatrix.needsUpdate = true;
    if (gfx.sparkInst.instanceColor) gfx.sparkInst.instanceColor.needsUpdate = true;

    // 3. Smoke
    const smCount = Math.min(state.smoke.length, MAX_SMOKE);
    for (let i = 0; i < smCount; i++) {
      const sm = state.smoke[i];
      const sc = sm.size * clamp(sm.life / sm.maxLife, 0, 1);
      gfx.smokeInst.setMatrixAt(i, composeMat(sm.x, sm.y, sm.z, sm.life * 2, sm.life * 1.6, 0, sc, sc, sc));
      gfx.smokeInst.setColorAt(i, gfx.tmpColor.setHex(sm.color));
    }
    gfx.smokeInst.count = smCount;
    gfx.smokeInst.instanceMatrix.needsUpdate = true;
    if (gfx.smokeInst.instanceColor) gfx.smokeInst.instanceColor.needsUpdate = true;

    // 4. 3D Gold Coins
    const cCount = Math.min(state.coins3d.length, MAX_COINS3D);
    for (let i = 0; i < cCount; i++) {
      const c = state.coins3d[i];
      const sc = clamp(c.life / 0.35, 0, 1);
      gfx.coinInst.setMatrixAt(i, composeMat(c.x, c.y, c.z, 0, c.rotY, 0, sc, sc, sc));
    }
    gfx.coinInst.count = cCount;
    gfx.coinInst.instanceMatrix.needsUpdate = true;

    // 5. Sunset Dust Motes
    const mCount = Math.min(state.dustMotes.length, MAX_DUST);
    for (let i = 0; i < mCount; i++) {
      const m = state.dustMotes[i];
      gfx.dustInst.setMatrixAt(i, composeMat(m.x, m.y, m.z, 0, 0, 0, m.s, m.s, m.s));
    }
    gfx.dustInst.count = mCount;
    gfx.dustInst.instanceMatrix.needsUpdate = true;
  }

  // ===== RENDER PIPELINE (2-PASS POST + 2D FX OVERLAY) =====
  function renderFrame() {
    if (!gfx.renderer || !gfx.scene || !gfx.camera) return;
    syncInstancedMeshes();

    const isTitle = state.phase === 'TITLE';
    const aspect = viewW / Math.max(1, viewH);
    const baseZ = aspect < 0.72 ? 32.2 : 24.5;
    const baseY = aspect < 0.72 ? 10.6 : 9.8;

    let targetX = isTitle ? (-3.4 + Math.sin(state.time * 0.5) * 0.9) : -3.4;
    let lookX = -0.35;
    if (state.ballMode === 'FLYING') {
      targetX = lerp(-3.4, 0.2, clamp((state.ball.x + 5) / 11, 0, 1));
      lookX = lerp(-0.35, 1.8, clamp((state.ball.x + 5) / 11, 0, 1));
    } else if (state.ballMode === 'AIMING') {
      targetX = -3.4 + state.pullX * 0.22;
    }

    const zoomPull = state.camZoom * 3.1;
    const sx = state.shake > 0.01 ? (Math.random() - 0.5) * state.shake * 1.15 : 0;
    const sy = state.shake > 0.01 ? (Math.random() - 0.5) * state.shake * 0.95 : 0;

    gfx.camPos.x = lerp(gfx.camPos.x, targetX, 0.09);
    gfx.camLook.x = lerp(gfx.camLook.x, lookX, 0.09);
    gfx.camera.position.set(gfx.camPos.x + sx, baseY - zoomPull * 0.22 + sy, baseZ - zoomPull);
    gfx.camera.lookAt(gfx.camLook.x, 7.6, 0.0);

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

  function render2DOverlay() {
    if (!fxCtx) return;
    fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
    fxCtx.clearRect(0, 0, viewW, viewH);

    // Impact warm-amber screen flash
    if (state.flashAlpha > 0.01) {
      fxCtx.save();
      fxCtx.globalAlpha = state.flashAlpha * 0.42;
      fxCtx.fillStyle = state.flashColor;
      fxCtx.fillRect(0, 0, viewW, viewH);
      fxCtx.restore();
    }

    // Diegetic Pull-Back Power Tension Ring while Aiming
    if (state.ballMode === 'AIMING') {
      const pullDist = Math.hypot(state.pullX, state.pullY);
      const pct = Math.round(clamp(pullDist / 2.9, 0, 1) * 100);
      if (pct >= 12) {
        const bp = projectToScreen(state.ball.x, state.ball.y, state.ball.z);
        fxCtx.save();
        fxCtx.translate(bp.x, bp.y);
        fxCtx.strokeStyle = pct > 82 ? '#ef4444' : '#f59e0b';
        fxCtx.lineWidth = 4;
        fxCtx.beginPath();
        fxCtx.arc(0, 0, 34 + pct * 0.14, -Math.PI * 0.5, -Math.PI * 0.5 + (pct / 100) * Math.PI * 2);
        fxCtx.stroke();

        fxCtx.font = '900 13px "Arial Black", system-ui, sans-serif';
        fxCtx.textAlign = 'center';
        fxCtx.textBaseline = 'middle';
        fxCtx.lineWidth = 4;
        fxCtx.strokeStyle = 'rgba(31, 36, 41, 0.9)';
        fxCtx.strokeText(`${pct}%`, 0, -48);
        fxCtx.fillStyle = '#faf7f0';
        fxCtx.fillText(`${pct}%`, 0, -48);
        fxCtx.restore();
      }
    }

    // Flying Gold Coins into top-left $CASH counter
    for (let i = 0; i < state.flyingCoins.length; i++) {
      const c = state.flyingCoins[i];
      if (c.age < 0) continue;
      const t = clamp(c.age / c.dur, 0, 1);
      const mt = 1 - t;
      const x = mt * mt * c.sx + 2 * mt * t * c.cx + t * t * c.tx;
      const y = mt * mt * c.sy + 2 * mt * t * c.cy + t * t * c.ty;
      const sq = 0.35 + Math.abs(Math.cos(c.spin)) * 0.65;

      fxCtx.save();
      fxCtx.translate(x, y);
      fxCtx.scale(sq, 1);
      fxCtx.fillStyle = '#92400e';
      fxCtx.beginPath();
      fxCtx.arc(0, 2, c.size, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.fillStyle = '#fbbf24';
      fxCtx.strokeStyle = '#fffbeb';
      fxCtx.lineWidth = 2;
      fxCtx.beginPath();
      fxCtx.arc(0, 0, c.size, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.stroke();
      fxCtx.restore();
    }

    // Crisp World-Projected Popups
    for (let i = 0; i < state.popups.length; i++) {
      const p = state.popups[i];
      const alpha = clamp(p.life / (p.maxLife * 0.42), 0, 1);
      const pop = 1 + Math.max(0, 1 - (p.maxLife - p.life) * 8) * 0.24;
      fxCtx.save();
      fxCtx.globalAlpha = alpha;
      fxCtx.translate(p.x, p.y);
      fxCtx.scale(p.scale * pop, p.scale * pop);
      fxCtx.font = '900 20px "Arial Black", Impact, system-ui, sans-serif';
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.lineWidth = 5;
      fxCtx.lineJoin = 'round';
      fxCtx.strokeStyle = 'rgba(31, 36, 41, 0.92)';
      fxCtx.strokeText(p.text, 0, 0);
      fxCtx.fillStyle = p.color;
      fxCtx.fillText(p.text, 0, 0);
      fxCtx.restore();
    }
  }

  // ===== UI SYNCHRONIZATION, UPGRADES, MODALS, SHARE CARD & CLOUD =====
  function getUpgradeCost(def) {
    const lv = cloud[def.key];
    if (lv >= def.maxLv) return null;
    return def.costs[lv - 1];
  }

  function buyUpgrade(key) {
    const def = UPGRADE_DEFS.find(d => d.key === key);
    if (!def) return false;
    const cost = getUpgradeCost(def);
    if (cost === null || cloud.cash < cost) {
      SFX.click();
      return false;
    }
    cloud.cash -= cost;
    cloud[key]++;
    state.displayCash = cloud.cash;
    markSaveDirty();
    saveCloudState();
    SFX.buy();
    hapticMedium();

    // Immediately reflect upgraded ball scale if ball is idle on crane
    const r = getBallRadius();
    state.ball.r = r;
    gfx.ballGroup.scale.setScalar(r);
    spawnSparks(state.ball.x, state.ball.y, state.ball.z, 0xfbbf24, 16, 1.0);
    spawnWorldPopup(state.ball.x, state.ball.y + 1.8, state.ball.z, `${def.shortName} LV ${cloud[key]}!`, '#fde047', 1.15);

    updateHudUI();
    renderModalUpgrades(ui.vicUpgradeList);
    renderModalUpgrades(ui.failUpgradeList);
    return true;
  }

  const hudCache = {
    cash: '',
    tower: '',
    tier: '',
    pct: '',
    shotsSig: '',
    upgSig: '',
    quakeOff: '',
    quakeReady: null,
    quakeStatus: '',
  };

  function updateHudUI() {
    if (!ui) return;
    const tier = getTowerTier(cloud.tower);
    const cashStr = fmtMoney(state.displayCash);
    if (cashStr !== hudCache.cash) { hudCache.cash = cashStr; ui.cashVal.textContent = cashStr; }
    const towerStr = `TOWER ${cloud.tower}`;
    if (towerStr !== hudCache.tower) { hudCache.tower = towerStr; ui.towerLabel.textContent = towerStr; }
    if (tier.name !== hudCache.tier) { hudCache.tier = tier.name; ui.towerTier.textContent = tier.name; }
    const pctStr = `${state.destroyedPct}%`;
    if (pctStr !== hudCache.pct) {
      hudCache.pct = pctStr;
      ui.wreckPct.textContent = pctStr;
      ui.wreckFill.style.width = `${clamp(state.destroyedPct, 0, 100)}%`;
    }

    // Shots remaining wrecking-ball pips (cached!)
    const shotsSig = `${state.shotsLeft}/${state.shotsMax}`;
    if (shotsSig !== hudCache.shotsSig) {
      hudCache.shotsSig = shotsSig;
      ui.shotsPips.textContent = '';
      for (let i = 0; i < state.shotsMax; i++) {
        const pip = document.createElement('span');
        pip.className = 'shot-pip' + (i >= state.shotsLeft ? ' used' : '');
        ui.shotsPips.appendChild(pip);
      }
    }

    // Compact bottom-left upgrades bar (cached!)
    const upgSig = `${cloud.weightLv}:${cloud.powerLv}:${cloud.boomLv}:${Math.floor(cloud.cash)}`;
    if (upgSig !== hudCache.upgSig) {
      hudCache.upgSig = upgSig;
      const mapBtns = [
        { def: UPGRADE_DEFS[0], btn: ui.upgWeight, lvEl: ui.weightLv, costEl: ui.weightCost },
        { def: UPGRADE_DEFS[1], btn: ui.upgPower, lvEl: ui.powerLv, costEl: ui.powerCost },
        { def: UPGRADE_DEFS[2], btn: ui.upgBoom, lvEl: ui.boomLv, costEl: ui.boomCost },
      ];
      for (const item of mapBtns) {
        const lv = cloud[item.def.key];
        const cost = getUpgradeCost(item.def);
        item.lvEl.textContent = `L${lv}`;
        if (cost === null) {
          item.costEl.textContent = 'MAX';
          item.btn.classList.remove('can-afford');
          item.btn.classList.add('maxed');
        } else {
          item.costEl.textContent = fmtMoney(cost);
          item.btn.classList.remove('maxed');
          item.btn.classList.toggle('can-afford', cloud.cash >= cost);
        }
      }
    }
  }

  function updateQuakeUI() {
    if (!ui?.quakeBtn) return;
    const ratio = clamp(state.quakeCharge / 3, 0, 1);
    const off = (QUAKE_RING_CIRC * (1 - ratio)).toFixed(2);
    if (off !== hudCache.quakeOff) { hudCache.quakeOff = off; ui.quakeRingArc.style.strokeDashoffset = off; }
    const ready = state.quakeCharge >= 3;
    if (ready !== hudCache.quakeReady) { hudCache.quakeReady = ready; ui.quakeBtn.classList.toggle('ready', ready); }
    const st = ready ? 'READY' : `${Math.floor(state.quakeCharge)}/3`;
    if (st !== hudCache.quakeStatus) { hudCache.quakeStatus = st; ui.quakeStatus.textContent = st; }
  }

  function updateSoundUI() {
    if (!ui) return;
    ui.soundOnIcon.classList.toggle('hidden', !cloud.soundOn);
    ui.soundOffIcon.classList.toggle('hidden', cloud.soundOn);
  }

  function renderModalUpgrades(container) {
    if (!container) return;
    container.textContent = '';
    for (let i = 0; i < UPGRADE_DEFS.length; i++) {
      const def = UPGRADE_DEFS[i];
      const lv = cloud[def.key];
      const cost = getUpgradeCost(def);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'modal-upg-btn' + (cost === null ? ' maxed' : (cloud.cash >= cost ? ' can-afford' : ''));

      const head = document.createElement('div');
      head.className = 'mupg-head';
      const nm = document.createElement('span');
      nm.className = 'mupg-name';
      nm.textContent = def.shortName;
      const lvSp = document.createElement('span');
      lvSp.className = 'mupg-lv num';
      lvSp.textContent = `LV ${lv}`;
      head.appendChild(nm);
      head.appendChild(lvSp);

      const desc = document.createElement('span');
      desc.className = 'mupg-desc';
      desc.textContent = def.desc(lv);

      const costEl = document.createElement('span');
      costEl.className = 'mupg-cost num';
      costEl.textContent = cost === null ? 'MAXED' : fmtMoney(cost);

      btn.appendChild(head);
      btn.appendChild(desc);
      btn.appendChild(costEl);
      btn.addEventListener('click', () => buyUpgrade(def.key));
      container.appendChild(btn);
    }
  }

  function openVictoryModal() {
    state.phase = 'VICTORY_MODAL';
    cloud.highestTower = Math.max(cloud.highestTower, cloud.tower + 1);
    state.displayCash = cloud.cash;
    saveCloudState();
    submitLeaderboardScore(true);

    ui.vicKicker.textContent = `TOWER ${cloud.tower} · ${getTowerTier(cloud.tower).name} DEMOLISHED`;
    ui.vicTitle.textContent = state.destroyedPct >= 95 ? 'Tower crushed!' : 'Tower cleared!';
    ui.vicPctVal.textContent = `${state.destroyedPct}%`;
    ui.vicRunCash.textContent = `+${fmtMoney(state.runCash)}`;
    ui.vicBankVal.textContent = fmtMoney(cloud.cash);
    renderModalUpgrades(ui.vicUpgradeList);
    updateHudUI();
    ui.victoryModal.classList.remove('hidden');
  }

  function openFailModal() {
    state.phase = 'FAIL_MODAL';
    state.displayCash = cloud.cash;
    saveCloudState();
    submitLeaderboardScore(false);

    const leftPct = Math.max(1, CLEAR_PCT - state.destroyedPct);
    ui.failKicker.textContent = `TOWER ${cloud.tower}`;
    ui.failTitle.textContent = `${leftPct}% to go`;
    ui.failMeterFill.style.width = `${clamp(state.destroyedPct, 0, 100)}%`;
    ui.failMeterText.textContent = `${state.destroyedPct}% / ${CLEAR_PCT}%`;
    ui.failBankedCash.textContent = `+${fmtMoney(state.runCash)}`;
    ui.failTotalCash.textContent = fmtMoney(cloud.cash);
    renderModalUpgrades(ui.failUpgradeList);
    updateHudUI();
    ui.failModal.classList.remove('hidden');
  }

  // ===== CLOUD PERSISTENCE & LEADERBOARD =====
  function markSaveDirty() {
    state.saveDirty = true;
  }

  function serializeState() {
    return {
      cash: Math.round(cloud.cash),
      totalCash: Math.round(cloud.totalCash),
      tower: cloud.tower,
      highestTower: cloud.highestTower,
      weightLv: cloud.weightLv,
      powerLv: cloud.powerLv,
      boomLv: cloud.boomLv,
      totalBlocksSmashed: cloud.totalBlocksSmashed,
      totalRagdollsYeeted: cloud.totalRagdollsYeeted,
      soundOn: cloud.soundOn,
    };
  }

  function saveCloudState() {
    state.saveDirty = false;
    try {
      const p = lib.saveUserGameState(serializeState());
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (_) {}
  }

  function submitLeaderboardScore(force) {
    const score = Math.round(cloud.totalCash);
    if (score <= 0) return;
    if (!force && score < cloud.lastSubmittedScore + 250) return;
    cloud.lastSubmittedScore = score;
    try {
      const p = lib.addPlayerScoreToLeaderboard(score);
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (_) {}
  }

  async function refreshLeaderboard() {
    try {
      const res = await lib.getTopNEntriesFromLeaderboard(10);
      const rows = Array.isArray(res) ? res : (Array.isArray(res?.entries) ? res.entries : []);
      if (rows.length) {
        state.leaderboard = rows.slice(0, 10).map((r, i) => ({
          name: String(r.playerName || r.username || r.name || `WRECKER ${i + 1}`).slice(0, 18),
          score: Number(r.score || r.value || 0),
          isMe: !!r.isCurrentPlayer,
        }));
        return;
      }
    } catch (_) {}

    const merged = FALLBACK_LB.map(x => ({ name: x.name, score: x.score, isMe: false }));
    merged.push({ name: 'YOU', score: Math.round(cloud.totalCash), isMe: true });
    merged.sort((a, b) => b.score - a.score);
    state.leaderboard = merged.slice(0, 10);
  }

  async function loadCloudAndLeaderboard() {
    try {
      const res = await lib.getUserGameState();
      const d = (res && res.state && typeof res.state === 'object') ? res.state : (res && typeof res === 'object' ? res : null);
      if (d) {
        if (typeof d.cash === 'number' && Number.isFinite(d.cash)) {
          cloud.cash = Math.max(0, d.cash);
          state.displayCash = cloud.cash;
        }
        if (typeof d.totalCash === 'number' && Number.isFinite(d.totalCash)) {
          cloud.totalCash = Math.max(cloud.cash, d.totalCash);
          cloud.lastSubmittedScore = cloud.totalCash;
        }
        if (typeof d.tower === 'number' && d.tower >= 1) cloud.tower = Math.floor(d.tower);
        if (typeof d.highestTower === 'number' && d.highestTower >= 1) cloud.highestTower = Math.max(cloud.tower, Math.floor(d.highestTower));
        if (typeof d.weightLv === 'number') cloud.weightLv = clamp(Math.floor(d.weightLv), 1, UPGRADE_DEFS[0].maxLv);
        if (typeof d.powerLv === 'number') cloud.powerLv = clamp(Math.floor(d.powerLv), 1, UPGRADE_DEFS[1].maxLv);
        if (typeof d.boomLv === 'number') cloud.boomLv = clamp(Math.floor(d.boomLv), 1, UPGRADE_DEFS[2].maxLv);
        if (typeof d.totalBlocksSmashed === 'number') cloud.totalBlocksSmashed = Math.max(0, Math.floor(d.totalBlocksSmashed));
        if (typeof d.totalRagdollsYeeted === 'number') cloud.totalRagdollsYeeted = Math.max(0, Math.floor(d.totalRagdollsYeeted));
        if (typeof d.soundOn === 'boolean') cloud.soundOn = d.soundOn;
      }
    } catch (_) {}

    updateSoundUI();
    buildTower(cloud.tower, false);
    await refreshLeaderboard();
  }

  async function openLeaderboardModal() {
    SFX.unlock();
    startMotionOnce();
    SFX.click();
    submitLeaderboardScore(true);
    await refreshLeaderboard();

    ui.statTotalCash.textContent = fmtMoney(cloud.totalCash);
    ui.statBestTower.textContent = `#${cloud.highestTower}`;
    ui.statYeeted.textContent = String(cloud.totalRagdollsYeeted);
    ui.statBlocks.textContent = String(cloud.totalBlocksSmashed);

    ui.lbList.textContent = '';
    state.leaderboard.forEach((entry, idx) => {
      const row = document.createElement('div');
      row.className = 'lb-row' + (entry.isMe ? ' me' : '');
      const rank = document.createElement('span');
      rank.className = 'lb-rank num';
      rank.textContent = `#${idx + 1}`;
      const name = document.createElement('span');
      name.className = 'lb-name';
      name.textContent = entry.name;
      const sc = document.createElement('span');
      sc.className = 'lb-score num';
      sc.textContent = fmtMoney(entry.score);
      row.appendChild(rank);
      row.appendChild(name);
      row.appendChild(sc);
      ui.lbList.appendChild(row);
    });
    ui.lbModal.classList.remove('hidden');
  }

  // ===== INDUSTRIAL DEMOLITION SHARE CARD =====
  function generateShareCardCanvas() {
    const cv = document.createElement('canvas');
    cv.width = 720;
    cv.height = 1080;
    const g = cv.getContext('2d');

    // Warm golden-concrete poster backdrop
    g.fillStyle = '#faf7f0';
    g.fillRect(0, 0, 720, 1080);

    // Hazard stripe top & bottom bars
    const drawHazardBar = (y, h) => {
      g.save();
      g.beginPath(); g.rect(0, y, 720, h); g.clip();
      g.fillStyle = '#f59e0b';
      g.fillRect(0, y, 720, h);
      g.fillStyle = '#1f2429';
      for (let x = -40; x < 780; x += 36) {
        g.beginPath();
        g.moveTo(x, y); g.lineTo(x + 18, y); g.lineTo(x - 10, y + h); g.lineTo(x - 28, y + h);
        g.closePath(); g.fill();
      }
      g.restore();
    };
    drawHazardBar(0, 22);
    drawHazardBar(1058, 22);

    // Header Title
    g.fillStyle = '#b45309';
    g.font = '900 18px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('DEMOLITION SITE REPORT', 360, 68);
    g.fillStyle = '#1f2429';
    g.font = '900 50px "Arial Black", Impact, system-ui, sans-serif';
    g.fillText('WRECK & CASH', 360, 122);
    g.fillStyle = '#555e68';
    g.font = '900 20px system-ui, sans-serif';
    g.fillText('RAGDOLL SMASH 3D', 360, 152);

    // Live 3D WebGL Snapshot Framed in Industrial Concrete Bevel
    g.fillStyle = '#1f2429';
    g.fillRect(36, 178, 648, 560);
    try {
      renderFrame();
      g.drawImage(ui.canvas, 44, 186, 632, 544);
    } catch (_) {}

    // Stats Cards Grid
    const stats = [
      ['CAREER CASH', fmtMoney(cloud.totalCash)],
      ['HIGHEST TOWER', `#${cloud.highestTower}`],
      ['BOSSES YEETED', String(cloud.totalRagdollsYeeted)],
      ['BLOCKS SMASHED', String(cloud.totalBlocksSmashed)],
    ];
    for (let i = 0; i < 4; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const sx = 40 + col * 328;
      const sy = 766 + row * 108;
      g.fillStyle = '#ebe4d5';
      g.fillRect(sx, sy, 312, 92);
      g.fillStyle = '#f59e0b';
      g.fillRect(sx, sy + 86, 312, 6);
      g.fillStyle = '#555e68';
      g.font = '900 16px system-ui, sans-serif';
      g.textAlign = 'left';
      g.fillText(stats[i][0], sx + 20, sy + 32);
      g.fillStyle = '#1f2429';
      g.font = '900 34px "Arial Black", system-ui, sans-serif';
      g.fillText(stats[i][1], sx + 20, sy + 72);
    }

    g.fillStyle = '#b45309';
    g.font = '900 20px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('CAN YOU DEMOLISH BIGGER? · WRECK & CASH 3D', 360, 1022);
    return cv;
  }

  async function openShareCard() {
    SFX.unlock();
    SFX.click();
    const cardCanvas = generateShareCardCanvas();
    try {
      const res = await lib.share?.({
        image: cardCanvas,
        title: `WRECK & CASH · ${fmtMoney(cloud.totalCash)}`.slice(0, 48),
        description: `Reached Tower #${cloud.highestTower} & yeeted ${cloud.totalRagdollsYeeted} bosses!`.slice(0, 120),
        text: `I smashed ${cloud.totalBlocksSmashed} blocks for ${fmtMoney(cloud.totalCash)} in WRECK & CASH 3D!`.slice(0, 140),
      });
      if (res !== undefined) return;
    } catch (_) {}

    try {
      ui.sharePreview.src = cardCanvas.toDataURL('image/png');
    } catch (_) {}
    ui.shareModal.classList.remove('hidden');
  }

  // ===== INPUT & 1-THUMB PULL-BACK AIMING =====
  function enterPlayFromTitle() {
    if (state.phase !== 'TITLE') return;
    state.phase = 'PLAYING';
    ui?.titleOverlay?.classList.add('hidden');
  }

  function releaseBallLaunch() {
    const pullDist = Math.hypot(state.pullX, state.pullY);
    if (pullDist < 0.45) {
      state.ballMode = 'IDLE';
      state.aimActive = false;
      state.pullX = 0;
      state.pullY = 0;
      hideTrajectoryArc();
      return;
    }

    const v = computeLaunchVector(state.pullX, state.pullY);
    state.ballMode = 'FLYING';
    state.aimActive = false;
    state.ball.vx = v.vx;
    state.ball.vy = v.vy;
    state.ball.vz = 0;
    state.ball.flightTime = 0;
    state.ball.hitCount = 0;
    state.shotChain = 0;
    state.shotsLeft = Math.max(0, state.shotsLeft - 1);
    state.chainWhipAngle = clamp(state.pullX * 0.22, -0.75, 0.4);
    state.chainWhipVel = 4.2;

    addQuakeCharge(1.0);
    hideTrajectoryArc();
    spawnSparks(state.ball.x, state.ball.y + state.ball.r, state.ball.z, 0xffd566, 10, 0.9);
    SFX.launch(clamp(pullDist / 3.8, 0, 1));
    hapticMedium();
    updateHudUI();
  }

  function bindInputEvents() {
    ui.canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      SFX.unlock();
      startMotionOnce();
      if (state.phase === 'TITLE') enterPlayFromTitle();
      if (state.phase !== 'PLAYING') return;
      if (state.ballMode === 'FLYING' || state.ballMode === 'SETTLING') return;
      if (state.shotsLeft <= 0) return;

      state.ballMode = 'AIMING';
      state.aimActive = true;
      state.pointerId = e.pointerId;
      state.dragStartX = e.clientX;
      state.dragStartY = e.clientY;
      state.pullX = -0.75;
      state.pullY = -0.35;
      state.lastTensionStep = 0;
      const v = computeLaunchVector(state.pullX, state.pullY);
      state.launchVx = v.vx;
      state.launchVy = v.vy;
      updateTrajectoryArc();
      try { ui.canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    ui.canvas.addEventListener('pointermove', e => {
      if (!state.aimActive || e.pointerId !== state.pointerId || state.ballMode !== 'AIMING') return;
      const dxPx = e.clientX - state.dragStartX;
      const dyPx = e.clientY - state.dragStartY;
      const scale = Math.min(viewW, viewH) * 0.062;
      let px = clamp(dxPx / Math.max(24, scale), -2.65, 0.5);
      let py = clamp(-dyPx / Math.max(24, scale), -2.6, 2.4);
      // Cap total pull radius to 2.9 world units so the ball stays 100% inside portrait framing!
      const dist = Math.hypot(px, py);
      if (dist > 2.9) {
        px = (px / dist) * 2.9;
        py = (py / dist) * 2.9;
      }
      if (ANCHOR_Y + py < 1.65) py = 1.65 - ANCHOR_Y;
      state.pullX = px;
      state.pullY = py;

      const v = computeLaunchVector(px, py);
      state.launchVx = v.vx;
      state.launchVy = v.vy;

      const step = Math.floor(clamp(dist / 2.9, 0, 1) * 5);
      if (step !== state.lastTensionStep) {
        state.lastTensionStep = step;
        SFX.pullTick(step / 5);
        hapticLight(state.time);
      }
    });

    const onPointerEnd = e => {
      if (!state.aimActive || e.pointerId !== state.pointerId) return;
      state.pointerId = null;
      releaseBallLaunch();
    };
    ui.canvas.addEventListener('pointerup', onPointerEnd);
    ui.canvas.addEventListener('pointercancel', onPointerEnd);

    // Quick Next Ball button (zero wait!)
    ui.nextShotBtn.addEventListener('click', e => {
      e.stopPropagation();
      SFX.unlock();
      SFX.click();
      if (state.phase === 'PLAYING' && state.shotsLeft > 0 && !state.clearTriggered) {
        resetBallToCrane(false);
      }
    });

    // Bottom-Left Upgrades
    ui.upgWeight.addEventListener('click', e => { e.stopPropagation(); SFX.unlock(); buyUpgrade('weightLv'); });
    ui.upgPower.addEventListener('click', e => { e.stopPropagation(); SFX.unlock(); buyUpgrade('powerLv'); });
    ui.upgBoom.addEventListener('click', e => { e.stopPropagation(); SFX.unlock(); buyUpgrade('boomLv'); });

    // Bottom-Right QUAKE Button
    ui.quakeBtn.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
      SFX.unlock();
      startMotionOnce();
      triggerQuake(false);
    });

    // Keyboard Support (Space = QUAKE / Next, Enter = quick shot)
    window.addEventListener('keydown', e => {
      if (e.code === 'Space') {
        e.preventDefault();
        SFX.unlock();
        if (state.phase === 'TITLE') {
          enterPlayFromTitle();
        } else if (state.phase === 'PLAYING') {
          triggerQuake(false);
        } else if (state.phase === 'VICTORY_MODAL') {
          advanceNextTower();
        } else if (state.phase === 'FAIL_MODAL') {
          retryCurrentTower();
        }
      }
    });

    // Sound & Leaderboard & Modals
    ui.muteBtn.addEventListener('click', e => {
      e.stopPropagation();
      SFX.unlock();
      cloud.soundOn = !cloud.soundOn;
      updateSoundUI();
      SFX.setEnabled(cloud.soundOn);
      markSaveDirty();
      saveCloudState();
      if (cloud.soundOn) SFX.click();
    });

    ui.lbBtn.addEventListener('click', e => {
      e.stopPropagation();
      openLeaderboardModal();
    });
    const closeLb = () => { SFX.click(); ui.lbModal.classList.add('hidden'); };
    ui.lbCloseBtn.addEventListener('click', closeLb);
    ui.lbDoneBtn.addEventListener('click', closeLb);
    ui.lbShareBtn.addEventListener('click', () => openShareCard());
    ui.vicShareBtn.addEventListener('click', () => openShareCard());
    ui.failShareBtn.addEventListener('click', () => openShareCard());
    ui.shareCloseBtn.addEventListener('click', () => { SFX.click(); ui.shareModal.classList.add('hidden'); });

    ui.nextTowerBtn.addEventListener('click', () => advanceNextTower());
    ui.retryTowerBtn.addEventListener('click', () => retryCurrentTower());

    window.addEventListener('resize', resizeViewport);
    document.addEventListener('visibilitychange', syncBgmPlayback);
  }

  function advanceNextTower() {
    SFX.unlock();
    SFX.click();
    hapticMedium();
    ui.victoryModal.classList.add('hidden');
    cloud.tower++;
    cloud.highestTower = Math.max(cloud.highestTower, cloud.tower);
    markSaveDirty();
    saveCloudState();
    state.phase = 'PLAYING';
    buildTower(cloud.tower, false);
  }

  function retryCurrentTower() {
    SFX.unlock();
    SFX.click();
    hapticMedium();
    ui.failModal.classList.add('hidden');
    state.phase = 'PLAYING';
    buildTower(cloud.tower, true); // +1 bonus ball on near-miss retry!
  }

  // ===== VIEWPORT RESIZE (STRICT clientWidth/clientHeight) & THREE INIT =====
  function resizeViewport() {
    if (!ui?.canvas || !gfx.renderer || !gfx.camera) return;
    viewW = Math.max(320, Math.round(document.body.clientWidth || window.innerWidth || 720));
    viewH = Math.max(480, Math.round(document.body.clientHeight || window.innerHeight || 1280));
    fxDpr = Math.min(window.devicePixelRatio || 1, 1.5);

    gfx.renderer.setPixelRatio(fxDpr);
    gfx.renderer.setSize(viewW, viewH, false);

    const aspect = viewW / Math.max(1, viewH);
    gfx.camera.aspect = aspect;
    gfx.camera.fov = aspect < 0.72 ? clamp(50 * (0.5625 / aspect), 44, 58) : 42;
    gfx.camera.updateProjectionMatrix();

    ui.fxCanvas.width = Math.round(viewW * fxDpr);
    ui.fxCanvas.height = Math.round(viewH * fxDpr);

    if (gfx.post && gfx.post.enabled) {
      const rw = Math.max(2, Math.round(viewW * fxDpr));
      const rh = Math.max(2, Math.round(viewH * fxDpr));
      const bw = Math.max(2, Math.round(rw * 0.35));
      const bh = Math.max(2, Math.round(rh * 0.35));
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    gfx.renderer = renderer;

    const maxAniso = renderer.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
    initSharedAssets(maxAniso);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#e8cfb4');
    scene.fog = new THREE.FogExp2('#e8cfb4', 0.0038);
    gfx.scene = scene;

    // 1. Dramatic Golden-Amber Industrial Sunset Sky Dome + PMREMGenerator IBL
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), createSunsetSkyDomeMaterial(true)));
      const envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch (_) {}

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(240, 28, 18),
      createSunsetSkyDomeMaterial(false)
    );
    scene.add(skyDome);

    const camera = new THREE.PerspectiveCamera(50, 720 / 1280, 0.5, 340);
    gfx.camera = camera;

    // 2. Golden-Hour 3-Point Industrial Lighting + 1024x1024 PCFSoftShadowMap
    const hemi = new THREE.HemisphereLight('#ffe9c7', '#6c5a4e', 1.12);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ffd79a', 1.8);
    sun.position.set(22, 26, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 8;
    sun.shadow.camera.far = 86;
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 22;
    sun.shadow.camera.bottom = -8;
    sun.shadow.bias = -0.0012;
    sun.shadow.normalBias = 0.05;
    scene.add(sun);

    const skyFill = new THREE.DirectionalLight('#6fa8dc', 0.68);
    skyFill.position.set(-24, 18, -18);
    scene.add(skyFill);

    const blastLight = new THREE.PointLight('#ff8c2b', 0, 24);
    blastLight.position.set(TOWER_X, 5, 2.5);
    scene.add(blastLight);
    gfx.blastLight = blastLight;

    // 3. Scene Groups
    gfx.worldGroup = new THREE.Group();
    gfx.towerGroup = new THREE.Group();
    gfx.dynamicGroup = new THREE.Group();
    gfx.fx3dGroup = new THREE.Group();
    scene.add(gfx.worldGroup);
    scene.add(gfx.towerGroup);
    scene.add(gfx.dynamicGroup);
    scene.add(gfx.fx3dGroup);

    buildDemolitionYard(gfx.worldGroup);
    buildWreckingBallAndChain(gfx.dynamicGroup);
    initInstancedPools(gfx.dynamicGroup);

    resizeViewport();
    gfx.post = initPostProcessing(renderer);
    try { renderer.compile(scene, camera); } catch (_) {}
  }

  // ===== MAIN RAF LOOP + ADAPTIVE FPS WATCHDOG =====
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

  // ===== DOM BINDING & ASTROCADE ENTRYPOINT: window.run(mode) =====
  function bindDOM() {
    const $ = id => document.getElementById(id);
    ui = {
      canvas: $('gameCanvas'),
      fxCanvas: $('fxCanvas'),
      cashPill: $('cashPill'),
      cashVal: $('cashVal'),
      towerLabel: $('towerLabel'),
      towerTier: $('towerTier'),
      wreckPct: $('wreckPct'),
      wreckFill: $('wreckFill'),
      shotsPips: $('shotsPips'),
      goalChip: $('goalChip'),
      goalFill: $('goalFill'),
      goalText: $('goalText'),
      goalReward: $('goalReward'),
      lbBtn: $('lbBtn'),
      muteBtn: $('muteBtn'),
      soundOnIcon: $('soundOnIcon'),
      soundOffIcon: $('soundOffIcon'),
      comboPill: $('comboPill'),
      comboText: $('comboText'),
      nextShotBtn: $('nextShotBtn'),
      titleOverlay: $('titleOverlay'),
      upgWeight: $('upgWeight'),
      upgPower: $('upgPower'),
      upgBoom: $('upgBoom'),
      weightLv: $('weightLv'),
      weightCost: $('weightCost'),
      powerLv: $('powerLv'),
      powerCost: $('powerCost'),
      boomLv: $('boomLv'),
      boomCost: $('boomCost'),
      quakeBtn: $('quakeBtn'),
      quakeRingArc: $('quakeRingArc'),
      quakeStatus: $('quakeStatus'),
      victoryModal: $('victoryModal'),
      vicKicker: $('vicKicker'),
      vicTitle: $('vicTitle'),
      vicPctVal: $('vicPctVal'),
      vicRunCash: $('vicRunCash'),
      vicBankVal: $('vicBankVal'),
      vicUpgradeList: $('vicUpgradeList'),
      vicShareBtn: $('vicShareBtn'),
      nextTowerBtn: $('nextTowerBtn'),
      failModal: $('failModal'),
      failKicker: $('failKicker'),
      failTitle: $('failTitle'),
      failMeterFill: $('failMeterFill'),
      failMeterText: $('failMeterText'),
      failBankedCash: $('failBankedCash'),
      failTotalCash: $('failTotalCash'),
      failUpgradeList: $('failUpgradeList'),
      failShareBtn: $('failShareBtn'),
      retryTowerBtn: $('retryTowerBtn'),
      lbModal: $('lbModal'),
      lbCloseBtn: $('lbCloseBtn'),
      lbDoneBtn: $('lbDoneBtn'),
      lbShareBtn: $('lbShareBtn'),
      lbList: $('lbList'),
      statTotalCash: $('statTotalCash'),
      statBestTower: $('statBestTower'),
      statYeeted: $('statYeeted'),
      statBlocks: $('statBlocks'),
      shareModal: $('shareModal'),
      shareCloseBtn: $('shareCloseBtn'),
      sharePreview: $('sharePreview'),
      editBanner: $('editBanner'),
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

    try {
      lib.showGameParameters({
        name: 'WRECK & CASH: RAGDOLL SMASH',
        params: {
          'Ball & Blast Power': {
            key: 'ballPower',
            type: 'slider',
            min: 0.6,
            max: 2.2,
            step: 0.2,
            onChange: val => { cfg.ballPower = Number(val) || 1.0; },
          },
          'Gravity Scale': {
            key: 'gravityScale',
            type: 'slider',
            min: 0.6,
            max: 1.6,
            step: 0.1,
            onChange: val => { cfg.gravityScale = Number(val) || 1.0; },
          },
          'Coin Multiplier': {
            key: 'coinMultiplier',
            type: 'slider',
            min: 0.5,
            max: 5.0,
            step: 0.5,
            onChange: val => { cfg.coinMultiplier = Number(val) || 1.0; updateHudUI(); },
          },
          'Quake Strength': {
            key: 'quakeStrength',
            type: 'slider',
            min: 0.6,
            max: 2.0,
            step: 0.2,
            onChange: val => { cfg.quakeStrength = Number(val) || 1.0; },
          },
        },
      });
    } catch (_) {}

    if (!booted) {
      booted = true;
      bindDOM();
      initThreeScene();
      preloadAstrocadeAudio();
      bindInputEvents();
      setupMicroGoal(false);
      buildTower(cloud.tower, false);
      try { gfx.renderer.compile(gfx.scene, gfx.camera); } catch (_) {}
      updateSoundUI();
      requestAnimationFrame(frame);
      await loadCloudAndLeaderboard();
    }

    if (ui?.editBanner) {
      ui.editBanner.classList.toggle('hidden', currentMode !== 'edit');
    }
    updateHudUI();
    updateQuakeUI();
  }

  window.run = run;

  // ===== VERIFICATION & INSPECTION HELPERS (window.__wc3d) =====
  window.__wc3d = {
    getState() {
      return {
        phase: state.phase,
        tower: cloud.tower,
        cash: Math.round(cloud.cash),
        totalCash: Math.round(cloud.totalCash),
        destroyedPct: state.destroyedPct,
        shotsLeft: state.shotsLeft,
        quakeCharge: Number(state.quakeCharge.toFixed(2)),
        ballMode: state.ballMode,
        blocksTotal: state.blocks.length,
        blocksBroken: state.blocks.filter(b => b.broken).length,
        ragdollsYeeted: state.ragdolls.filter(r => r.yeeted).length,
        debrisCount: state.debris.length,
        shockwaves: state.shockwaves.length,
        postEnabled: Boolean(gfx.post && gfx.post.enabled),
      };
    },
    startPlay() {
      enterPlayFromTitle();
      resetBallToCrane(true);
      renderFrame();
      return this.getState();
    },
    demoAim() {
      enterPlayFromTitle();
      resetBallToCrane(true);
      state.ballMode = 'AIMING';
      state.pullX = -2.25;
      state.pullY = -1.35;
      state.ball.x = ANCHOR_X + state.pullX;
      state.ball.y = ANCHOR_Y + state.pullY;
      const v = computeLaunchVector(state.pullX, state.pullY);
      state.launchVx = v.vx;
      state.launchVy = v.vy;
      updateTrajectoryArc();
      renderFrame();
      return this.getState();
    },
    demoSmash() {
      enterPlayFromTitle();
      resetBallToCrane(true);
      state.ballMode = 'FLYING';
      state.ball.x = TOWER_X - 1.2;
      state.ball.y = 2.6;
      state.ball.vx = 22.0;
      state.ball.vy = 4.5;
      state.shotsLeft = Math.max(1, state.shotsLeft - 1);
      addQuakeCharge(2.0);
      // Detonate first TNT crate & step physics 8 frames for vivid mid-explosion debris + ragdoll yeet!
      const tnt = state.blocks.find(b => !b.broken && b.kind === 'tnt');
      if (tnt) detonateTNT(tnt);
      for (let i = 0; i < 10; i++) {
        state.hitStop = 0;
        stepSimulation(0.022);
      }
      recomputeDestruction();
      updateHudUI();
      updateQuakeUI();
      renderFrame();
      return this.getState();
    },
    triggerQuake() {
      enterPlayFromTitle();
      state.quakeCharge = 3.0;
      triggerQuake(true);
      for (let i = 0; i < 6; i++) {
        state.hitStop = 0;
        stepSimulation(0.022);
      }
      recomputeDestruction();
      updateHudUI();
      updateQuakeUI();
      renderFrame();
      return this.getState();
    },
    triggerNearMiss() {
      enterPlayFromTitle();
      state.destroyedPct = 68;
      state.runCash = Math.max(state.runCash, 340);
      cloud.cash = Math.max(cloud.cash, 420);
      openFailModal();
      renderFrame();
      return this.getState();
    },
  };

  // Standalone browser auto-start when Astrocade host is absent
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => { if (!booted && !window.lib) run('play'); }, 50);
    });
  } else {
    setTimeout(() => { if (!booted && !window.lib) run('play'); }, 50);
  }
})();
