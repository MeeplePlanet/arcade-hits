(() => {
  'use strict';

  const THREE = window.THREE;

  // ===== WORLD & GAMEPLAY CONSTANTS =====
  const LANE_HALF_W = 10.0;       // Playable bridge X: -10..+10
  const BRIDGE_HALF_W = 11.4;     // Stone parapet inner edge
  const CANNON_Z = 18.0;
  const DEFENSE_LINE_Z = 16.0;
  const FORTRESS_Z = -24.0;
  const FORTRESS_IMPACT_Z = -19.8;

  const MAX_VIS_BLUE = 140;
  const MAX_VIS_RED = 96;
  const MAX_BRICKS = 110;
  const MAX_SPARKS = 180;
  const MAX_COINS3D = 48;

  const MAX_SHIELDS = 3;
  const MAX_OVERCHARGE_SHIELDS = 4;

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
  const ROULETTE_SEGMENTS = [1.5, 2.0, 3.0, 5.0, 3.0, 2.0, 1.5];
  const TITAN_RING_CIRC = 2 * Math.PI * 44; // 276.46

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
      maxLv: 6,
      costs: [140, 280, 520, 920, 1550],
      desc: lv => `${(4.2 + (lv - 1) * 1.1).toFixed(1)}/s`,
      svg: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M13 2L4.5 13.5H11L10 22l9.5-11.5H13L13 2z" fill="currentColor"/></svg>',
    },
    {
      key: 'titanPowerLv',
      name: 'TITAN POWER',
      maxLv: 6,
      costs: [160, 320, 600, 1050, 1750],
      desc: lv => `${26 + (lv - 1) * 12} Slam`,
      svg: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="4" y="4" width="16" height="7" rx="1.5" fill="currentColor"/><rect x="10.5" y="11" width="3" height="10" rx="1.2" fill="currentColor"/></svg>',
    },
    {
      key: 'gateLuckLv',
      name: 'GATE LUCK',
      maxLv: 6,
      costs: [150, 310, 580, 980, 1650],
      desc: lv => `+${(lv - 1) * 18}% Gate`,
      svg: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 2l2.6 6.2L21 9l-5 4.4L17.5 20 12 16.5 6.5 20 8 13.4 3 9l6.4-.8L12 2z" fill="currentColor"/></svg>',
    },
  ];

  const GOALS = [
    {
      id: 'multiply',
      build(loop) {
        const target = 30 + loop * 25;
        const reward = 200 + loop * 120;
        return {
          id: 'multiply',
          target,
          reward,
          text: p => `Multiply ${target} Knights · ${Math.min(p, target)}/${target} → +$${reward}`,
        };
      },
    },
    {
      id: 'titan',
      build(loop) {
        const target = 1;
        const reward = 320 + loop * 140;
        return {
          id: 'titan',
          target,
          reward,
          text: p => `Summon Golden Titan · ${Math.min(p, target)}/${target} → +$${reward}`,
        };
      },
    },
    {
      id: 'fortress',
      build(loop) {
        const target = 1;
        const reward = 400 + loop * 160;
        return {
          id: 'fortress',
          target,
          reward,
          text: p => `Shatter 1 Fortress · ${Math.min(p, target)}/${target} → +$${reward}`,
        };
      },
    },
    {
      id: 'combo',
      build(loop) {
        const target = 5;
        const reward = 450 + loop * 180;
        return {
          id: 'combo',
          target,
          reward,
          text: p => `Hit ${target}× Gate Surge · ${Math.min(p, target)}/${target} → +$${reward}`,
        };
      },
    },
  ];

  const STAGE_NAMES = [
    'CRIMSON OUTPOST',
    'IRON BASTION',
    'WARLORD CITADEL',
    'SCARLET KEEP',
    'BRONZE GATEHOUSE',
    'EMPEROR STRONGHOLD',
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

  function getCfg() {
    const cfg = window.gameConfig || (window.gameConfig = Object.assign({}, DEFAULT_CONFIG));
    if (typeof cfg.fireRateMultiplier !== 'number') cfg.fireRateMultiplier = DEFAULT_CONFIG.fireRateMultiplier;
    if (typeof cfg.enemyWaveSpeed !== 'number') cfg.enemyWaveSpeed = DEFAULT_CONFIG.enemyWaveSpeed;
    if (typeof cfg.startingGateLuck !== 'number') cfg.startingGateLuck = DEFAULT_CONFIG.startingGateLuck;
    if (typeof cfg.fortressHpScale !== 'number') cfg.fortressHpScale = DEFAULT_CONFIG.fortressHpScale;
    return cfg;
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

  // ===== ASTROCADE CDN AUDIO (bgm_gaterush, sfx_gate_burst, sfx_jackpot) =====
  const AUDIO_IDS = ['bgm_gaterush', 'sfx_gate_burst', 'sfx_jackpot'];
  const cdnAudio = Object.create(null);
  let levelPaused = false;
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
    const bgm = cdnAudio.bgm_gaterush;
    if (!bgm || bgm.errored) return;
    const shouldPlay = audioUnlocked && cloudState.soundOn && !document.hidden && !levelPaused;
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

  function playCdnSfx(id, volume, minGapMs) {
    if (!cloudState.soundOn || document.hidden) return false;
    const entry = cdnAudio[id];
    if (!entry || entry.errored || !entry.pool || entry.pool.length === 0) return false;
    const loaded = entry.ready || entry.pool.some(el => el.readyState >= 2);
    if (!loaded) return false;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - entry.lastPlayMs < (minGapMs || 110)) return true;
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
      if (id === 'bgm_gaterush') {
        const el = document.createElement('audio');
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        el.loop = true;
        el.volume = 0.26;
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
        const poolSize = id === 'sfx_gate_burst' ? 3 : 2;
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

  // ===== PROCEDURAL WEB AUDIO SFX =====
  const SFX = (() => {
    let ac = null;
    let lastShotMs = 0;
    let lastClashMs = 0;
    let lastCoinMs = 0;
    let lastGateMs = 0;
    let lastBrickMs = 0;

    function ensure() {
      if (!cloudState.soundOn || levelPaused) return null;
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
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff || 1200, t0);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.12, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t0);
    }

    return {
      pauseForLevel(paused) {
        levelPaused = paused;
        syncBgmPlayback();
        if (paused) {
          for (const clip of Object.values(cdnAudio)) clip.pool?.forEach(el => el.pause());
          if (ac?.state === 'running') ac.suspend().catch(() => {});
        } else if (!document.hidden && cloudState.soundOn && ac?.state === 'suspended') {
          ac.resume().catch(() => {});
        }
      },
      unlock() {
        audioUnlocked = true;
        ensure();
        syncBgmPlayback();
      },
      setEnabled(on) {
        cloudState.soundOn = Boolean(on);
        syncBgmPlayback();
      },
      cannon(isSuper) {
        const ms = performance.now();
        if (ms - lastShotMs < 55) return;
        lastShotMs = ms;
        tone(isSuper ? 260 : 195, 0.09, 'triangle', 0.085, 82, 0);
        if (isSuper) tone(660, 0.11, 'sine', 0.065, 990, 0.01);
      },
      gateGood(combo) {
        const ms = performance.now();
        if (ms - lastGateMs < 65) return;
        lastGateMs = ms;
        playCdnSfx('sfx_gate_burst', 0.32, 140);
        const note = PENTATONIC[Math.min(combo, PENTATONIC.length - 1)];
        tone(note, 0.14, 'triangle', 0.11, note * 1.24, 0);
        tone(note * 1.5, 0.13, 'sine', 0.075, note * 1.75, 0.04);
      },
      gateBad() {
        tone(175, 0.14, 'sawtooth', 0.09, 92, 0);
      },
      clash() {
        const ms = performance.now();
        if (ms - lastClashMs < 75) return;
        lastClashMs = ms;
        tone(420 + Math.random() * 140, 0.045, 'square', 0.04, 240, 0);
      },
      brickHit() {
        const ms = performance.now();
        if (ms - lastBrickMs < 75) return;
        lastBrickMs = ms;
        tone(145 + Math.random() * 45, 0.1, 'triangle', 0.09, 64, 0);
        noise(0.08, 0.07, 920, 0);
      },
      titanDrop() {
        tone(125, 0.42, 'sawtooth', 0.16, 42, 0);
        tone(523.25, 0.24, 'triangle', 0.12, 783.99, 0.04);
        tone(1046.5, 0.34, 'sine', 0.11, 1318.5, 0.09);
        noise(0.32, 0.18, 950, 0);
      },
      titanSwing() {
        tone(160, 0.22, 'sawtooth', 0.12, 58, 0);
        noise(0.16, 0.11, 820, 0.02);
      },
      shieldBreak() {
        tone(190, 0.3, 'sawtooth', 0.15, 58, 0);
        noise(0.24, 0.15, 760, 0);
      },
      victory() {
        playCdnSfx('sfx_jackpot', 0.44, 200);
        const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        for (let i = 0; i < fanfare.length; i++) {
          tone(fanfare[i], 0.24, 'triangle', 0.11, fanfare[i] * 1.03, i * 0.065);
        }
        noise(0.38, 0.15, 780, 0);
      },
      defeat() {
        tone(210, 0.32, 'sawtooth', 0.13, 72, 0);
        tone(152, 0.4, 'triangle', 0.14, 48, 0.07);
      },
      coin() {
        const ms = performance.now();
        if (ms - lastCoinMs < 50) return;
        lastCoinMs = ms;
        const f = 1320 + Math.random() * 260;
        tone(f, 0.055, 'sine', 0.055, f * 1.16, 0);
      },
      rouletteTick(mult) {
        const f = 520 + mult * 110;
        tone(f, 0.04, 'triangle', 0.07, f * 1.08, 0);
      },
      questClear() {
        const notes = [587.33, 783.99, 987.77, 1174.66];
        for (let i = 0; i < notes.length; i++) {
          tone(notes[i], 0.16, 'triangle', 0.1, notes[i] * 1.03, i * 0.055);
        }
      },
      buy() {
        tone(659.25, 0.08, 'triangle', 0.1, 880, 0);
        tone(987.77, 0.16, 'sine', 0.12, 1318.51, 0.07);
      },
      click() {
        tone(720, 0.042, 'triangle', 0.06, 900, 0);
      },
    };
  })();

  // ===== PROCEDURAL PBR TEXTURES & CANVAS ASSETS =====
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
      const rad = g.createRadialGradient(W * 0.5, H * 0.5, W * 0.12, W * 0.5, H * 0.5, W * 0.49);
      rad.addColorStop(0, 'rgba(43, 28, 16, 0.54)');
      rad.addColorStop(0.55, 'rgba(43, 28, 16, 0.28)');
      rad.addColorStop(0.84, 'rgba(43, 28, 16, 0.08)');
      rad.addColorStop(1, 'rgba(43, 28, 16, 0)');
      g.fillStyle = rad;
      g.fillRect(0, 0, W, H);
    }, false, 4);
  }

  function createBridgePBR(maxAniso) {
    const map = makeCanvasTex(1024, 2048, (g, W, H) => {
      g.fillStyle = '#c8b38f';
      g.fillRect(0, 0, W, H);

      // Sunlit sandstone paving slabs in staggered ashlar courses
      const rows = 34;
      const cols = 14;
      const rh = H / rows;
      const cw = W / cols;
      const stoneTones = ['#e9dac0', '#e1cea9', '#eddcc2', '#d7c199', '#e5d4b4'];

      for (let r = 0; r < rows; r++) {
        const off = (r & 1) ? cw * 0.5 : 0;
        for (let c = -1; c <= cols; c++) {
          const sx = c * cw + off;
          const sy = r * rh;
          const hash = ((r * 31 + c * 17 + 100) & 255);
          g.fillStyle = stoneTones[hash % stoneTones.length];
          g.fillRect(sx + 3, sy + 3, cw - 6, rh - 6);

          // Top sunlit bevel highlight & lower shadow lip
          g.fillStyle = 'rgba(255, 251, 240, 0.34)';
          g.fillRect(sx + 4, sy + 4, cw - 8, 4);
          g.fillStyle = 'rgba(92, 66, 38, 0.16)';
          g.fillRect(sx + 4, sy + rh - 7, cw - 8, 3);
        }
      }

      // Subtle weathered sandstone speckles & moss near stone parapet edges
      for (let i = 0; i < 6500; i++) {
        const x = (i * 4993) % W;
        const y = (i * 9973) % H;
        g.fillStyle = (i & 1) ? 'rgba(255, 248, 232, 0.08)' : 'rgba(90, 62, 34, 0.08)';
        g.fillRect(x, y, 3, 3);
      }
      for (let k = 0; k < 56; k++) {
        const side = (k & 1) ? 0.045 : 0.955;
        const mx = side * W + ((k * 13) % 24 - 12);
        const my = ((k * 379) % H);
        const rad = 16 + (k % 4) * 9;
        const mg = g.createRadialGradient(mx, my, 2, mx, my, rad);
        mg.addColorStop(0, 'rgba(96, 138, 66, 0.34)');
        mg.addColorStop(1, 'rgba(96, 138, 66, 0)');
        g.fillStyle = mg;
        g.beginPath(); g.arc(mx, my, rad, 0, Math.PI * 2); g.fill();
      }

      // Inlaid Royal-Blue Woven Banner Carpet down center of bridge
      const carpetW = W * 0.27;
      const carpetX = (W - carpetW) * 0.5;
      const carpetTop = H * 0.08;
      const carpetBot = H * 0.90;

      // Soft Contact AO shadow hugging carpet border
      g.fillStyle = 'rgba(43, 28, 16, 0.25)';
      g.fillRect(carpetX - 8, carpetTop - 4, carpetW + 16, carpetBot - carpetTop + 12);

      // Brushed-gold woven trim border
      g.fillStyle = '#d99e2d';
      g.fillRect(carpetX, carpetTop, carpetW, carpetBot - carpetTop);

      // Deep royal-blue inner runner
      const pad = 18;
      const cg = g.createLinearGradient(carpetX, 0, carpetX + carpetW, 0);
      cg.addColorStop(0, '#1e429f');
      cg.addColorStop(0.5, '#2b5bd6');
      cg.addColorStop(1, '#1e429f');
      g.fillStyle = cg;
      g.fillRect(carpetX + pad, carpetTop + pad, carpetW - pad * 2, carpetBot - carpetTop - pad * 2);

      // Woven fabric cross-grain
      g.strokeStyle = 'rgba(255, 250, 235, 0.075)';
      g.lineWidth = 2;
      for (let y = carpetTop + pad; y < carpetBot - pad; y += 14) {
        g.beginPath(); g.moveTo(carpetX + pad, y); g.lineTo(carpetX + carpetW - pad, y); g.stroke();
      }

      // Ornate golden diamond medallions down center carpet
      g.strokeStyle = '#f5d276';
      g.lineWidth = 4;
      g.strokeRect(carpetX + pad + 10, carpetTop + pad + 10, carpetW - (pad + 10) * 2, carpetBot - carpetTop - (pad + 10) * 2);
      for (let y = carpetTop + 95; y < carpetBot - 80; y += 135) {
        const cx = W * 0.5;
        g.fillStyle = 'rgba(248, 212, 114, 0.34)';
        g.beginPath();
        g.moveTo(cx, y - 34);
        g.lineTo(cx + 30, y);
        g.lineTo(cx, y + 34);
        g.lineTo(cx - 30, y);
        g.closePath();
        g.fill();
        g.strokeStyle = '#fae094';
        g.lineWidth = 3;
        g.stroke();
      }

      // Gold fringe tassels at cannon end of carpet
      g.fillStyle = '#e5b242';
      for (let x = carpetX + 6; x < carpetX + carpetW - 6; x += 12) {
        g.fillRect(x, carpetBot, 6, 22);
      }

      // Golden Defense Threshold Line at z = +16.0 (mapped onto deck z: -26..+24 -> v = (16+26)/50 = 0.84)
      const defY = H * 0.84;
      g.fillStyle = 'rgba(218, 160, 44, 0.85)';
      g.fillRect(W * 0.04, defY - 6, W * 0.92, 12);
      g.fillStyle = 'rgba(255, 245, 204, 0.92)';
      for (let x = W * 0.06; x < W * 0.92; x += 48) {
        g.fillRect(x, defY - 3, 24, 6);
      }

      // Baked Contact AO shadows along left/right stone parapet walls & fortress plinth
      const leftAO = g.createLinearGradient(0, 0, W * 0.11, 0);
      leftAO.addColorStop(0, 'rgba(43, 28, 16, 0.48)');
      leftAO.addColorStop(1, 'rgba(43, 28, 16, 0)');
      g.fillStyle = leftAO;
      g.fillRect(0, 0, W * 0.11, H);

      const rightAO = g.createLinearGradient(W, 0, W * 0.89, 0);
      rightAO.addColorStop(0, 'rgba(43, 28, 16, 0.48)');
      rightAO.addColorStop(1, 'rgba(43, 28, 16, 0)');
      g.fillStyle = rightAO;
      g.fillRect(W * 0.89, 0, W * 0.11, H);

      const topAO = g.createLinearGradient(0, 0, 0, H * 0.13);
      topAO.addColorStop(0, 'rgba(43, 24, 14, 0.52)');
      topAO.addColorStop(1, 'rgba(43, 24, 14, 0)');
      g.fillStyle = topAO;
      g.fillRect(0, 0, W, H * 0.13);
    }, false, maxAniso);

    const roughnessMap = makeCanvasTex(512, 1024, (g, W, H) => {
      // Polished-worn sandstone flagstones (~0.70) with rougher mortar seams (~0.95)
      g.fillStyle = 'rgb(176, 176, 176)';
      g.fillRect(0, 0, W, H);

      const rows = 34;
      const cols = 14;
      const rh = H / rows;
      const cw = W / cols;
      g.strokeStyle = 'rgb(244, 244, 244)';
      g.lineWidth = 3;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
        const off = (r & 1) ? cw * 0.5 : 0;
        for (let c = 0; c <= cols; c++) {
          const x = c * cw + off;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + rh); g.stroke();
        }
      }

      // Woven center carpet: matte fabric (0.93) with satin gold trim (0.36)
      const carpetW = W * 0.27;
      const carpetX = (W - carpetW) * 0.5;
      g.fillStyle = 'rgb(96, 96, 96)';
      g.fillRect(carpetX, H * 0.08, carpetW, H * 0.82);
      g.fillStyle = 'rgb(238, 238, 238)';
      g.fillRect(carpetX + 9, H * 0.08 + 9, carpetW - 18, H * 0.82 - 18);

      // Glossy brass defense threshold line
      g.fillStyle = 'rgb(80, 80, 80)';
      g.fillRect(W * 0.04, H * 0.84 - 4, W * 0.92, 8);
    }, true, maxAniso);

    const bumpMap = makeCanvasTex(512, 1024, (g, W, H) => {
      g.fillStyle = 'rgb(192, 192, 192)';
      g.fillRect(0, 0, W, H);
      const rows = 34;
      const cols = 14;
      const rh = H / rows;
      const cw = W / cols;
      g.strokeStyle = 'rgb(62, 62, 62)';
      g.lineWidth = 3.5;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
        const off = (r & 1) ? cw * 0.5 : 0;
        for (let c = 0; c <= cols; c++) {
          const x = c * cw + off;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + rh); g.stroke();
        }
      }
      for (let i = 0; i < 4000; i++) {
        const x = (i * 3571) % W;
        const y = (i * 7907) % H;
        g.fillStyle = (i & 1) ? 'rgb(218, 218, 218)' : 'rgb(154, 154, 154)';
        g.fillRect(x, y, 2, 2);
      }
    }, true, maxAniso);

    return { map, roughnessMap, bumpMap };
  }

  function createBrickPBR(maxAniso, palette) {
    const map = makeCanvasTex(512, 512, (g, W, H) => {
      g.fillStyle = palette.mortar;
      g.fillRect(0, 0, W, H);
      const rows = 10;
      const cols = 5;
      const rh = H / rows;
      const cw = W / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r & 1) ? cw * 0.5 : 0;
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + off;
          const y = r * rh;
          const idx = (r * 13 + c * 7 + 50) % palette.bricks.length;
          g.fillStyle = palette.bricks[idx];
          g.fillRect(x + 4, y + 4, cw - 8, rh - 8);
          g.fillStyle = 'rgba(255, 245, 224, 0.16)';
          g.fillRect(x + 5, y + 5, cw - 10, 4);
          g.fillStyle = 'rgba(38, 12, 8, 0.18)';
          g.fillRect(x + 5, y + rh - 8, cw - 10, 4);
        }
      }
      for (let i = 0; i < 2400; i++) {
        const x = (i * 4211) % W;
        const y = (i * 6827) % H;
        g.fillStyle = (i & 1) ? 'rgba(255, 244, 214, 0.06)' : 'rgba(30, 14, 8, 0.08)';
        g.fillRect(x, y, 2, 2);
      }
    }, false, maxAniso);

    const roughnessMap = makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = 'rgb(238, 238, 238)';
      g.fillRect(0, 0, W, H);
      const rows = 10;
      const cols = 5;
      const rh = H / rows;
      const cw = W / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r & 1) ? cw * 0.5 : 0;
        for (let c = -1; c <= cols; c++) {
          g.fillStyle = ((r + c) & 1) ? 'rgb(186, 186, 186)' : 'rgb(202, 202, 202)';
          g.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
        }
      }
    }, true, maxAniso);

    const bumpMap = makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = 'rgb(52, 52, 52)';
      g.fillRect(0, 0, W, H);
      const rows = 10;
      const cols = 5;
      const rh = H / rows;
      const cw = W / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r & 1) ? cw * 0.5 : 0;
        for (let c = -1; c <= cols; c++) {
          g.fillStyle = 'rgb(218, 218, 218)';
          g.fillRect(c * cw + off + 2.5, r * rh + 2.5, cw - 5, rh - 5);
        }
      }
    }, true, maxAniso);

    [map, roughnessMap, bumpMap].forEach(t => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
    });
    return { map, roughnessMap, bumpMap };
  }

  function createRiverShimmerTexture(maxAniso) {
    const tex = makeCanvasTex(512, 512, (g, W, H) => {
      const grd = g.createLinearGradient(0, 0, W, 0);
      grd.addColorStop(0, '#1e7fb8');
      grd.addColorStop(0.32, '#35a7db');
      grd.addColorStop(0.5, '#5cc8f0');
      grd.addColorStop(0.68, '#35a7db');
      grd.addColorStop(1, '#1e7fb8');
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);

      for (let i = 0; i < 64; i++) {
        const x = (i * 197) % W;
        const y = (i * 353) % H;
        const len = 34 + (i % 5) * 18;
        g.fillStyle = (i % 3 === 0) ? 'rgba(255, 252, 232, 0.36)' : 'rgba(186, 235, 255, 0.28)';
        g.fillRect(x, y, 5, len);
      }
    }, false, maxAniso);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 6);
    return tex;
  }

  const gateSignCache = Object.create(null);
  function getGateSignTexture(label, styleKind) {
    const key = `${styleKind}_${label}`;
    if (gateSignCache[key]) return gateSignCache[key];

    const tex = makeCanvasTex(512, 256, (g, W, H) => {
      g.clearRect(0, 0, W, H);
      // Soft luminous glow backing
      const glow = g.createRadialGradient(W * 0.5, H * 0.5, 22, W * 0.5, H * 0.5, W * 0.45);
      if (styleKind === 'gold') {
        glow.addColorStop(0, 'rgba(255, 238, 150, 0.55)');
        glow.addColorStop(1, 'rgba(255, 200, 60, 0)');
      } else if (styleKind === 'bad') {
        glow.addColorStop(0, 'rgba(255, 110, 95, 0.52)');
        glow.addColorStop(1, 'rgba(220, 38, 38, 0)');
      } else if (styleKind === 'add') {
        glow.addColorStop(0, 'rgba(110, 255, 205, 0.5)');
        glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
      } else {
        glow.addColorStop(0, 'rgba(120, 225, 255, 0.54)');
        glow.addColorStop(1, 'rgba(37, 99, 235, 0)');
      }
      g.fillStyle = glow;
      g.fillRect(0, 0, W, H);

      g.font = '900 162px ui-rounded, "SF Pro Rounded", "Trebuchet MS", system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';

      // Crisp espresso/ink outline for instant outdoor readability
      g.lineJoin = 'round';
      g.lineWidth = 22;
      g.strokeStyle = styleKind === 'bad' ? '#580b0b' : (styleKind === 'gold' ? '#633505' : '#0f2857');
      g.strokeText(label, W * 0.5, H * 0.54);

      const tg = g.createLinearGradient(0, 42, 0, 214);
      if (styleKind === 'gold') {
        tg.addColorStop(0, '#fffce0');
        tg.addColorStop(0.55, '#fde047');
        tg.addColorStop(1, '#f59e0b');
      } else if (styleKind === 'bad') {
        tg.addColorStop(0, '#fff2f2');
        tg.addColorStop(0.55, '#fca5a5');
        tg.addColorStop(1, '#ef4444');
      } else if (styleKind === 'add') {
        tg.addColorStop(0, '#ffffff');
        tg.addColorStop(0.6, '#a7f3d0');
        tg.addColorStop(1, '#34d399');
      } else {
        tg.addColorStop(0, '#ffffff');
        tg.addColorStop(0.6, '#bae6fd');
        tg.addColorStop(1, '#38bdf8');
      }
      g.fillStyle = tg;
      g.fillText(label, W * 0.5, H * 0.54);
    }, false, 4);

    gateSignCache[key] = tex;
    return tex;
  }

  // ===== SHARED GEOMETRIES & PBR MATERIALS =====
  let GEO = null;
  let MAT = null;

  function initSharedAssets(maxAniso) {
    if (GEO) return;

    texCache.contactAO = createContactAOTexture();
    texCache.bridge = createBridgePBR(maxAniso);
    texCache.crimsonBrick = createBrickPBR(maxAniso, {
      mortar: '#d9c6a5',
      bricks: ['#b93832', '#a82e28', '#c8453c', '#9d2a25', '#be3c35'],
    });
    texCache.crimsonBrick.map.repeat.set(3, 2);
    texCache.crimsonBrick.roughnessMap.repeat.set(3, 2);
    texCache.crimsonBrick.bumpMap.repeat.set(3, 2);

    texCache.sandStone = createBrickPBR(maxAniso, {
      mortar: '#b69f79',
      bricks: ['#e8d8ba', '#dfd0b0', '#efe2c7', '#d7c4a0'],
    });
    texCache.sandStone.map.repeat.set(4, 1);
    texCache.sandStone.roughnessMap.repeat.set(4, 1);
    texCache.sandStone.bumpMap.repeat.set(4, 1);

    texCache.river = createRiverShimmerTexture(maxAniso);

    GEO = {
      box: new THREE.BoxGeometry(1, 1, 1),
      plane: new THREE.PlaneGeometry(1, 1),
      aoPlane: new THREE.PlaneGeometry(1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 8),
      cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
      cylTaper: new THREE.CylinderGeometry(0.68, 1, 1, 8),
      cone: new THREE.ConeGeometry(1, 1, 8),
      cone6: new THREE.ConeGeometry(1, 1, 6),
      sphere: new THREE.SphereGeometry(1, 8, 6),
      sphereLow: new THREE.SphereGeometry(1, 8, 6),
      dodeca: new THREE.DodecahedronGeometry(1, 0),
      octa: new THREE.OctahedronGeometry(1, 0),
      torus: new THREE.TorusGeometry(1, 0.095, 6, 14),
      shockTorus: new THREE.TorusGeometry(1, 0.12, 6, 20),
      ringFlat: new THREE.RingGeometry(0.75, 1.0, 18),
      wheel: new THREE.CylinderGeometry(1, 1, 0.34, 10),
      coin: new THREE.CylinderGeometry(0.45, 0.45, 0.12, 8),
    };
    // Pre-orient XZ ground discs & shockwaves cleanly so animations ONLY spin rotation.y!
    GEO.aoPlane.rotateX(-Math.PI * 0.5);
    GEO.shockTorus.rotateX(-Math.PI * 0.5);
    GEO.ringFlat.rotateX(-Math.PI * 0.5);
    GEO.wheel.rotateZ(Math.PI * 0.5);
    GEO.coin.rotateX(Math.PI * 0.5);

    const std = (color, roughness, metalness, extra) => new THREE.MeshStandardMaterial(Object.assign({
      color,
      roughness: roughness ?? 0.55,
      metalness: metalness ?? 0.1,
      envMapIntensity: 1.05,
    }, extra || {}));

    MAT = {
      contactAO: new THREE.MeshBasicMaterial({
        map: texCache.contactAO,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      }),
      bridgeDeck: new THREE.MeshStandardMaterial({
        map: texCache.bridge.map,
        roughnessMap: texCache.bridge.roughnessMap,
        bumpMap: texCache.bridge.bumpMap,
        bumpScale: 0.16,
        roughness: 1.0,
        metalness: 0.06,
        envMapIntensity: 0.95,
      }),
      sandStone: new THREE.MeshStandardMaterial({
        map: texCache.sandStone.map,
        roughnessMap: texCache.sandStone.roughnessMap,
        bumpMap: texCache.sandStone.bumpMap,
        bumpScale: 0.18,
        roughness: 1.0,
        metalness: 0.04,
        envMapIntensity: 0.85,
      }),
      crimsonBrick: new THREE.MeshStandardMaterial({
        map: texCache.crimsonBrick.map,
        roughnessMap: texCache.crimsonBrick.roughnessMap,
        bumpMap: texCache.crimsonBrick.bumpMap,
        bumpScale: 0.22,
        roughness: 1.0,
        metalness: 0.06,
        envMapIntensity: 0.9,
      }),
      crimsonBrickFlash: new THREE.MeshStandardMaterial({
        map: texCache.crimsonBrick.map,
        color: '#ffe5d9',
        emissive: '#ff7a3c',
        emissiveIntensity: 0.72,
        roughness: 0.55,
        metalness: 0.1,
      }),
      riverWater: new THREE.MeshStandardMaterial({
        map: texCache.river,
        roughness: 0.12,
        metalness: 0.24,
        emissive: '#0e699c',
        emissiveIntensity: 0.18,
        envMapIntensity: 1.5,
      }),

      stoneWarm: std('#e4d5b7', 0.78, 0.04, { envMapIntensity: 0.8 }),
      stoneDark: std('#9a8970', 0.82, 0.08, { envMapIntensity: 0.78 }),
      cliffRock: std('#bfa884', 0.86, 0.03, { envMapIntensity: 0.7 }),
      emeraldGrass: std('#52ab56', 0.82, 0.02, { envMapIntensity: 0.75 }),
      emeraldBright: std('#6bc262', 0.8, 0.02, { envMapIntensity: 0.75 }),
      pineDark: std('#2f7842', 0.78, 0.02, { envMapIntensity: 0.72 }),
      pineMid: std('#3f944e', 0.76, 0.02, { envMapIntensity: 0.75 }),
      trunk: std('#7d4f2b', 0.88, 0.02, { envMapIntensity: 0.6 }),
      oakWood: std('#8c5328', 0.72, 0.05, { envMapIntensity: 0.78 }),
      cloudWhite: std('#fffaf0', 0.88, 0.0, { emissive: '#ffefd6', emissiveIntensity: 0.16, envMapIntensity: 0.65 }),

      royalBlue: std('#2563eb', 0.24, 0.44, { envMapIntensity: 1.35 }),
      royalNavy: std('#1e3a8a', 0.34, 0.36, { envMapIntensity: 1.2 }),
      bannerBlue: std('#2859c9', 0.66, 0.06, { side: THREE.DoubleSide }),
      bannerCrimson: std('#c82424', 0.64, 0.06, { side: THREE.DoubleSide }),
      crimsonRoof: std('#9e1f1f', 0.48, 0.14, { envMapIntensity: 1.0 }),
      slateRoof: std('#3b4c63', 0.44, 0.24, { envMapIntensity: 1.15 }),
      ironDark: std('#2c3442', 0.36, 0.76, { envMapIntensity: 1.3 }),
      silverSteel: std('#dbe4f0', 0.2, 0.84, { envMapIntensity: 1.45 }),
      gold: std('#f0b635', 0.2, 0.85, { emissive: '#a66208', emissiveIntensity: 0.22, envMapIntensity: 1.5 }),
      goldGlow: std('#fde047', 0.14, 0.75, { emissive: '#f59e0b', emissiveIntensity: 1.65, envMapIntensity: 1.5 }),
      bronze: std('#9a6427', 0.34, 0.74, { envMapIntensity: 1.25 }),
      flameGlow: std('#ffefad', 0.18, 0.0, { emissive: '#ff8a1f', emissiveIntensity: 2.15 }),
      portalCrimson: std('#ff6659', 0.2, 0.0, { emissive: '#dc2626', emissiveIntensity: 1.75 }),
      plasmaBlue: std('#93c5fd', 0.16, 0.25, { emissive: '#38bdf8', emissiveIntensity: 1.7 }),
      muzzleGlow: new THREE.MeshBasicMaterial({
        color: '#fff3b0',
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      aimDot: new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      }),

      // InstancedMesh tint-ready PBR materials (#ffffff base multiplied by per-instance color!)
      instArmor: std('#ffffff', 0.25, 0.48, { envMapIntensity: 1.35 }),
      instHelm: std('#ffffff', 0.2, 0.78, { envMapIntensity: 1.45 }),
      instPlume: std('#ffffff', 0.42, 0.15, { emissive: '#4d3b14', emissiveIntensity: 0.18, envMapIntensity: 1.1 }),
      instCape: std('#f6c33c', 0.32, 0.42, { emissive: '#d97706', emissiveIntensity: 0.38, envMapIntensity: 1.35 }),
      instBrick: std('#ffffff', 0.78, 0.06, { envMapIntensity: 0.85 }),
      instSpark: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      instCoin: std('#fbbf24', 0.16, 0.88, { emissive: '#d97706', emissiveIntensity: 0.48, envMapIntensity: 1.5 }),
    };
  }

  // ===== PROCEDURAL GOLDEN-AFTERNOON SKY DOME & 2-PASS POST-PROCESSING =====
  function createGoldenSkyDomeMaterial(isEnvMap) {
    const sunDir = new THREE.Vector3(24, 9.5, -80).normalize();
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
        '  vec3 horizon = vec3(1.0, 0.875, 0.659);',   // #ffdfa8 warm golden-peach horizon
        '  vec3 midSky  = vec3(0.56, 0.81, 0.95);',
        '  vec3 zenith  = vec3(0.294, 0.639, 0.890);', // #4ba3e3 azure sky
        '  vec3 valley  = vec3(0.58, 0.78, 0.56);',    // lush emerald valley mist
        '  vec3 sky = mix(horizon, midSky, smoothstep(-0.02, 0.055, h));',
        '  sky = mix(sky, zenith, smoothstep(0.035, 0.145, h));',
        '  vec3 col = mix(valley, sky, smoothstep(-0.14, -0.01, h));',
        '  float sunDot = max(dot(d, uSunDir), 0.0);',
        '  col += vec3(1.0, 0.85, 0.52) * pow(sunDot, 12.0) * (0.45 + uIsEnv * 0.25);',
        '  col += vec3(1.35, 1.18, 0.88) * smoothstep(0.992, 0.9985, sunDot) * (0.85 + uIsEnv * 0.55);',
        '  if (uIsEnv > 0.5) {',
        '    vec3 bounceDir = normalize(vec3(-0.5, 0.45, 0.7));',
        '    col += vec3(0.45, 0.75, 0.98) * pow(max(dot(d, bounceDir), 0.0), 3.0) * 0.28;',
        '  }',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });
  }

  function createGateCurtainMaterial(colorHex, edgeHex) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uFlash: { value: 0 },
        uColor: { value: new THREE.Color(colorHex) },
        uEdge: { value: new THREE.Color(edgeHex) },
      },
      vertexShader: [
        'varying vec2 vUv;',
        'void main() {',
        '  vUv = uv;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform float uFlash;',
        'uniform vec3 uColor;',
        'uniform vec3 uEdge;',
        'varying vec2 vUv;',
        'void main() {',
        '  float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);',
        '  float edgeY = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);',
        '  float border = 1.0 - edgeX * edgeY;',
        '  float scan = 0.5 + 0.5 * sin(vUv.y * 28.0 - uTime * 6.0);',
        '  float shimmer = 0.5 + 0.5 * sin(vUv.x * 14.0 + uTime * 3.5);',
        '  vec3 col = mix(uColor, uEdge, border * 0.8 + scan * 0.22);',
        '  col *= (1.05 + scan * 0.18 + shimmer * 0.12 + uFlash * 1.4);',
        '  float alpha = clamp(0.36 + border * 0.44 + scan * 0.08 + uFlash * 0.35, 0.0, 0.92);',
        '  gl_FragColor = vec4(col, alpha);',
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
          '  float thr = 1.00;',
          '  float knee = 0.35;',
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
          uExposure: { value: 0.86 },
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
          '  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  vec3 coolAzure = vec3(0.945, 0.985, 1.055);',
          '  vec3 warmGold  = vec3(1.045, 1.012, 0.942);',
          '  col *= mix(coolAzure, warmGold, smoothstep(0.18, 0.82, luma));',
          '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.15);',
          '  float satLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  col = clamp(mix(vec3(satLuma), col, 1.13), 0.0, 1.0);',
          '  vec2 p = vUv * 2.0 - 1.0;',
          '  float vig = 1.0 - 0.12 * smoothstep(0.46, 1.44, dot(p, p));',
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
    im.castShadow = Boolean(castShadow);
    im.receiveShadow = receiveShadow !== false;
    const pos = new THREE.Vector3();
    const euler = new THREE.Euler();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    const mtx = new THREE.Matrix4();
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      pos.set(e[0], e[1], e[2]);
      euler.set(e[6] || 0, e[7] || 0, e[8] || 0);
      quat.setFromEuler(euler);
      scl.set(e[3], e[4], e[5]);
      mtx.compose(pos, quat, scl);
      im.setMatrixAt(i, mtx);
    }
    im.instanceMatrix.needsUpdate = true;
    parent.add(im);
    return im;
  }

  // ===== Three.js SCENE CONTAINER =====
  const gfx = {
    renderer: null,
    scene: null,
    camera: null,
    post: null,
    worldGroup: null,
    fortressGroup: null,
    dynamicGroup: null,
    gatesGroup: null,
    barriersGroup: null,
    fx3dGroup: null,
    torches: [],
    torchFlameInst: null,
    banners: [],
    bridgeBannerInst: null,
    bridgeBanners: [],
    clouds3d: [],
    cloudInst: null,
    fortressObj: null,
    cannonObj: null,
    blueInst: null,
    redInst: null,
    brickInst: null,
    sparkInst: null,
    coinInst: null,
    camPos: new THREE.Vector3(0, 36, 55.5),
    camLook: new THREE.Vector3(0, 1.8, -6.5),
    tmpObj: new THREE.Matrix4(),
    tmpPos: new THREE.Vector3(),
    tmpQuat: new THREE.Quaternion(),
    tmpEuler: new THREE.Euler(),
    tmpScale: new THREE.Vector3(),
    tmpColor: new THREE.Color(),
    tmpProj: new THREE.Vector3(),
  };

  function buildBridgeAndValley(worldGroup) {
    // 1. Shimmering Emerald Valley River & Meadow Floor (y = -14)
    const valleyFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 340),
      MAT.emeraldGrass
    );
    valleyFloor.rotation.x = -Math.PI * 0.5;
    valleyFloor.position.set(0, -14.2, -25);
    worldGroup.add(valleyFloor);

    const river = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 290),
      MAT.riverWater
    );
    river.rotation.x = -Math.PI * 0.5;
    river.rotation.z = 0.24;
    river.position.set(-4, -13.6, -15);
    worldGroup.add(river);

    // 2. Sculpted Organic Toy-Kingdom Emerald Valley Cliffs & Rolling Distant Hills (Instanced)
    const plateauDefs = [
      [-25, -14.2, 14, 10.5, 12.2, 10.2, 0],
      [-31, -14.2, -5, 13.5, 15.5, 13.6, 1],
      [-24, -14.2, -24, 11.2, 12.8, 12.0, 0],
      [-36, -14.2, -42, 16.0, 18.5, 15.2, 1],
      [25, -14.2, 15, 10.5, 12.2, 10.4, 1],
      [31, -14.2, -4, 13.5, 15.5, 13.8, 0],
      [24, -14.2, -23, 11.4, 13.0, 12.2, 1],
      [36, -14.2, -43, 16.2, 18.5, 15.6, 0],
    ];
    const cliffBats = [], grassTopBats = [], brightTopBats = [], domeBats = [];
    for (let i = 0; i < plateauDefs.length; i++) {
      const [x, y, z, rTop, rBot, h, isBright] = plateauDefs[i];
      cliffBats.push([x, y + h * 0.5, z, rBot, h, rBot]);
      (isBright ? brightTopBats : grassTopBats).push([x, y + h + 0.6, z, rTop, 1.6, rTop]);
      domeBats.push([x, y + h + 1.35, z, rTop * 0.86, 1.8, rTop * 0.86]);
    }
    addStaticBatch(worldGroup, GEO.cyl8, MAT.cliffRock, cliffBats, false, false);
    addStaticBatch(worldGroup, GEO.cyl8, MAT.emeraldGrass, grassTopBats, false, false);
    addStaticBatch(worldGroup, GEO.cyl8, MAT.emeraldBright, brightTopBats, false, false);
    addStaticBatch(worldGroup, GEO.sphereLow, MAT.emeraldBright, domeBats, false, false);

    // Gentle sunlit distant rolling hills behind the Crimson Fortress
    addStaticBatch(worldGroup, GEO.sphere, MAT.emeraldGrass, [
      [-26, -11.0, -72, 38, 14, 24],
      [0, -11.5, -82, 34, 11, 22],
    ], false, false);
    addPart(worldGroup, GEO.sphere, MAT.emeraldBright, 42, 15, 26, 28, -10.5, -75, false);

    // 3. Stylized 3D Multi-Tier Pine Trees batched into 5 InstancedMeshes
    const treeCoords = [
      [-20, -2.5, 14, 1.2], [-25, -2.5, 8, 1.35],
      [-23, 1.0, -4, 1.4], [-30, 1.0, -11, 1.55], [-21, -0.6, -21, 1.3],
      [-27, -0.6, -28, 1.45], [-31, 2.6, -38, 1.65], [-20, 0.2, -48, 1.4],
      [20, -2.3, 15, 1.25], [26, -2.3, 9, 1.35],
      [23, 1.2, -3, 1.45], [30, 1.2, -10, 1.55], [21, -0.4, -20, 1.3],
      [27, -0.4, -27, 1.45], [31, 3.0, -39, 1.65], [21, 0.4, -50, 1.4],
      [-12, -1.6, -64, 1.4], [13, -1.2, -66, 1.45],
    ];
    const tAo = [], tTrunk = [], tDark = [], tMid = [], tBright = [];
    for (let i = 0; i < treeCoords.length; i++) {
      const [tx, ty, tz, s] = treeCoords[i];
      tAo.push([tx, ty + 0.08 * s, tz, 3.2 * s, 1, 3.2 * s]);
      tTrunk.push([tx, ty + 0.8 * s, tz, 0.36 * s, 1.6 * s, 0.36 * s]);
      tDark.push([tx, ty + 2.2 * s, tz, 1.65 * s, 2.3 * s, 1.65 * s]);
      tMid.push([tx, ty + 3.5 * s, tz, 1.32 * s, 2.0 * s, 1.32 * s]);
      tBright.push([tx, ty + 4.6 * s, tz, 0.92 * s, 1.6 * s, 0.92 * s]);
    }
    addStaticBatch(worldGroup, GEO.aoPlane, MAT.contactAO, tAo, false, false);
    addStaticBatch(worldGroup, GEO.cyl8, MAT.trunk, tTrunk, false, false);
    addStaticBatch(worldGroup, GEO.cone6, MAT.pineDark, tDark, false, false);
    addStaticBatch(worldGroup, GEO.cone6, MAT.pineMid, tMid, false, false);
    addStaticBatch(worldGroup, GEO.cone6, MAT.emeraldBright, tBright, false, false);

    // 4. Elevated Royal Cobblestone Bridge Arena (x: -11.4..+11.4, z: -26..+36 extending cleanly past camera bottom)
    const bridgeDeck = new THREE.Mesh(
      new THREE.PlaneGeometry(BRIDGE_HALF_W * 2, 50),
      MAT.bridgeDeck
    );
    bridgeDeck.rotation.x = -Math.PI * 0.5;
    bridgeDeck.position.set(0, 0, -1.0);
    bridgeDeck.receiveShadow = true;
    worldGroup.add(bridgeDeck);

    // Rear Battlement Apron extending smoothly past bottom edge (z: +24..+38)
    const rearApron = new THREE.Mesh(
      new THREE.PlaneGeometry(BRIDGE_HALF_W * 2, 16),
      MAT.sandStone
    );
    rearApron.rotation.x = -Math.PI * 0.5;
    rearApron.position.set(0, -0.01, 31.5);
    rearApron.receiveShadow = true;
    worldGroup.add(rearApron);

    // Bridge Stone Slab Thickness & Arched Viaduct Piers into Valley (Instanced)
    addPart(worldGroup, GEO.box, MAT.sandStone, BRIDGE_HALF_W * 2 + 1.4, 2.2, 65.0, 0, -1.15, 6.0, false);
    const pierZs = [-18, -2, 14, 28];
    const pierCols = [], pierCaps = [], foamRings = [];
    for (let i = 0; i < pierZs.length; i++) {
      const pz = pierZs[i];
      pierCols.push([-8.8, -8.2, pz, 4.2, 14.0, 4.6], [8.8, -8.2, pz, 4.2, 14.0, 4.6]);
      pierCaps.push([0, -2.8, pz, 22.8, 1.6, 3.2]);
      foamRings.push([-8.8, -13.52, pz, 3.2, 1, 3.2]);
    }
    addStaticBatch(worldGroup, GEO.box, MAT.stoneDark, pierCols, false, false);
    addStaticBatch(worldGroup, GEO.box, MAT.stoneWarm, pierCaps, false, false);
    addStaticBatch(worldGroup, GEO.ringFlat, MAT.cloudWhite, foamRings, false, false);

    // 5. Crenellated Stone Parapet Walls + Royal Pennants + 8 Golden Torch Braziers (Instanced)
    const sandWallBats = [];
    const merlonBats = [];
    const pennantGoldBats = [];
    const torchPoleBats = [];
    const torchBowlBats = [];
    const torchRingBats = [];
    const torchZs = [-15, -4, 7, 17];

    for (const side of [-1, 1]) {
      const px = side * (BRIDGE_HALF_W + 0.55);
      sandWallBats.push([px, 0.68, 6.0, 1.25, 1.35, 64.4]);
      merlonBats.push([px, 1.42, 6.0, 1.5, 0.28, 64.8]);

      for (let z = -22; z <= 34; z += 4.4) {
        merlonBats.push([px, 1.9, z, 1.32, 0.85, 2.1]);
      }

      for (let z = -14; z <= 18; z += 9.5) {
        const bx = px + side * 0.78;
        pennantGoldBats.push([bx, 1.0, z, 0.16, 0.16, 1.7]);
        pennantGoldBats.push([bx, -1.7, z, 0.1, 0.22, 1.38]);
        gfx.bridgeBanners.push({ x: bx, y: -0.5, z, phase: z * 0.4 + side, amp: 0.08 });
      }

      for (let i = 0; i < torchZs.length; i++) {
        const tz = torchZs[i];
        const tx = px - side * 0.12;
        const ty = 1.55;
        torchPoleBats.push([tx, ty + 0.58, tz, 0.24, 1.15, 0.24]);
        torchBowlBats.push([tx, ty + 1.25, tz, 0.58, 0.42, 0.58, Math.PI, 0, 0]);
        torchRingBats.push([tx, ty + 1.44, tz, 0.46, 0.46, 0.46, Math.PI * 0.5, 0, 0]);
        gfx.torches.push({ x: tx, y: ty + 1.92, z: tz, rotY: 0, phase: tz * 0.7 + side * 1.9 });
      }
    }
    addStaticBatch(worldGroup, GEO.box, MAT.sandStone, sandWallBats, true, true);
    addStaticBatch(worldGroup, GEO.box, MAT.stoneWarm, merlonBats, true, true);
    addStaticBatch(worldGroup, GEO.box, MAT.gold, pennantGoldBats, false, false);
    addStaticBatch(worldGroup, GEO.cyl8, MAT.ironDark, torchPoleBats, false, true);
    addStaticBatch(worldGroup, GEO.cylTaper, MAT.bronze, torchBowlBats, false, true);
    addStaticBatch(worldGroup, GEO.torus, MAT.gold, torchRingBats, false, false);

    const flameInst = new THREE.InstancedMesh(GEO.cone6, MAT.flameGlow, gfx.torches.length);
    flameInst.frustumCulled = false;
    flameInst.castShadow = false;
    flameInst.receiveShadow = false;
    worldGroup.add(flameInst);
    gfx.torchFlameInst = flameInst;

    const bridgeBannerInst = new THREE.InstancedMesh(GEO.box, MAT.bannerBlue, gfx.bridgeBanners.length);
    bridgeBannerInst.frustumCulled = false;
    bridgeBannerInst.castShadow = false;
    bridgeBannerInst.receiveShadow = false;
    worldGroup.add(bridgeBannerInst);
    gfx.bridgeBannerInst = bridgeBannerInst;

    // 6. Drifting 3D Puffy Clouds batched into a single InstancedMesh (36 puffs -> 1 draw!)
    const cloudConfigs = [
      [-26, 22, -62, 2.1], [24, 24, -66, 2.2], [-4, 28, -86, 2.6],
      [-38, 16, -28, 1.6], [36, 17, -30, 1.7], [-34, 21, -82, 2.3],
      [38, 22, -88, 2.2], [-18, 26, -96, 2.1], [16, 27, -94, 2.0],
    ];
    for (let i = 0; i < cloudConfigs.length; i++) {
      const [cx, cy, cz, cs] = cloudConfigs[i];
      gfx.clouds3d.push({ x: cx, baseY: cy, z: cz, s: cs, speed: rand(0.45, 0.95), phase: rand(0, 6.28) });
    }
    const cloudInst = new THREE.InstancedMesh(GEO.sphereLow, MAT.cloudWhite, cloudConfigs.length * 4);
    cloudInst.frustumCulled = false;
    cloudInst.castShadow = false;
    cloudInst.receiveShadow = false;
    worldGroup.add(cloudInst);
    gfx.cloudInst = cloudInst;
  }

  // ===== TOWERING MULTI-PART 3D CRIMSON BRICK FORTRESS (z = -24) =====
  function buildFortress(parent) {
    const root = new THREE.Group();
    root.position.set(0, 0, FORTRESS_Z);
    parent.add(root);

    addContactAO(root, 23.5, 11.5, 0, 0.05, 0.6);

    const flashMeshes = [];
    const trackBrick = m => { flashMeshes.push(m); return m; };

    // Wide stone base plinth
    addPart(root, GEO.box, MAT.sandStone, 21.8, 1.6, 7.6, 0, 0.8, 0, true);

    // Main Crimson Brick Curtain Wall + Batched Stone Trim / Merlons
    trackBrick(addPart(root, GEO.box, MAT.crimsonBrick, 20.6, 6.4, 6.2, 0, 4.6, 0, true));
    const fortStoneBats = [
      [0, 7.9, 0, 21.2, 0.55, 6.7],
    ];
    for (let x = -9.4; x <= 9.4; x += 2.35) {
      fortStoneBats.push([x, 8.65, 2.95, 1.35, 1.05, 0.9]);
    }

    // Collapsible Upper Citadel Keep + Conical Spire Roof
    const keepGroup = new THREE.Group();
    keepGroup.position.set(0, 7.8, -0.4);
    root.add(keepGroup);

    trackBrick(addPart(keepGroup, GEO.box, MAT.crimsonBrick, 9.2, 5.4, 5.8, 0, 2.7, 0, true));
    const keepStoneBats = [
      [0, 5.55, 0, 9.8, 0.5, 6.3],
    ];
    for (let x = -4.0; x <= 4.0; x += 2.0) {
      keepStoneBats.push([x, 6.15, 2.75, 1.1, 0.85, 0.85]);
    }
    addStaticBatch(keepGroup, GEO.box, MAT.stoneWarm, keepStoneBats, true, true);
    // Tall steep Crimson Spire Roof + Gold Crown Finial
    addPart(keepGroup, GEO.cone, MAT.crimsonRoof, 5.8, 5.2, 5.8, 0, 8.2, 0, true);
    addPart(keepGroup, GEO.cyl8, MAT.gold, 0.24, 1.8, 0.24, 0, 11.4, 0, false);
    addPart(keepGroup, GEO.sphere, MAT.goldGlow, 0.58, 0.58, 0.58, 0, 12.2, 0, false);

    // Heraldic Gold Shield Crest on Keep front
    addPart(keepGroup, GEO.box, MAT.gold, 2.5, 2.7, 0.45, 0, 2.9, 3.0, false);
    addPart(keepGroup, GEO.box, MAT.crimsonRoof, 1.9, 2.1, 0.5, 0, 2.9, 3.04, false);
    addPart(keepGroup, GEO.octa, MAT.goldGlow, 0.55, 0.72, 0.35, 0, 2.95, 3.25, false);

    // Arched lancet windows on keep (batched)
    addStaticBatch(keepGroup, GEO.box, MAT.ironDark, [
      [-2.9, 3.0, 2.92, 0.9, 1.9, 0.3],
      [2.9, 3.0, 2.92, 0.9, 1.9, 0.3],
    ], false, false);

    // Boss Citadel Crown Additions (shown on Boss stages 3, 6, 9...)
    const bossCrown = new THREE.Group();
    bossCrown.visible = false;
    keepGroup.add(bossCrown);
    addPart(bossCrown, GEO.cone6, MAT.goldGlow, 0.85, 3.4, 0.85, -3.6, 7.6, 1.2, false, 0, 0, 0.38);
    addPart(bossCrown, GEO.cone6, MAT.goldGlow, 0.85, 3.4, 0.85, 3.6, 7.6, 1.2, false, 0, 0, -0.38);
    const bossCrystal = addPart(bossCrown, GEO.octa, MAT.portalCrimson, 1.35, 2.1, 1.35, 0, 13.8, 0, false);

    // Twin Flanking Crenellated Watchtowers + Fluttering Red Banners
    const towers = [];
    const fortIronBats = [];
    for (const side of [-1, 1]) {
      const tw = new THREE.Group();
      tw.position.set(side * 8.6, 0, 0.6);
      root.add(tw);
      trackBrick(addPart(tw, GEO.cyl, MAT.crimsonBrick, 2.8, 10.6, 2.8, 0, 5.3, 0, true));
      addPart(tw, GEO.cyl, MAT.stoneWarm, 3.25, 0.85, 3.25, 0, 10.6, 0, true);
      // Watchtower merlons batched into fortress stoneWarm InstancedMesh
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        fortStoneBats.push([side * 8.6 + Math.cos(ang) * 2.85, 11.45, 0.6 + Math.sin(ang) * 2.85, 0.9, 0.95, 0.75, 0, -ang, 0]);
      }
      // Conical Watchtower Roof + Gold Pole + Fluttering Crimson Banner
      addPart(tw, GEO.cone, MAT.slateRoof, 3.45, 4.4, 3.45, 0, 13.7, 0, true);
      addPart(tw, GEO.cyl8, MAT.gold, 0.14, 3.6, 0.14, 0, 16.8, 0, false);
      const flag = addPart(tw, GEO.box, MAT.bannerCrimson, 2.8, 1.25, 0.09, side * 1.45, 17.7, 0, false);
      gfx.banners.push({ mesh: flag, phase: side * 2.1, axis: 'y', amp: 0.24 });
      fortIronBats.push([side * 8.6, 6.8, 0.6 + 2.75, 0.75, 1.7, 0.4]);
      towers.push(tw);
    }
    addStaticBatch(root, GEO.box, MAT.ironDark, fortIronBats, false, false);

    // 3 Hinged Iron Portcullis Gateways (swing open when red waves charge out!)
    const doors = [];
    const doorXs = [-5.3, 0, 5.3];
    for (let i = 0; i < 3; i++) {
      const dx = doorXs[i];
      const gateFrame = new THREE.Group();
      gateFrame.position.set(dx, 0, 3.18);
      root.add(gateFrame);

      // Stone archway surround batched into fortress stoneWarm InstancedMesh
      fortStoneBats.push(
        [dx - 1.52, 1.95, 3.18, 0.55, 3.9, 0.75],
        [dx + 1.52, 1.95, 3.18, 0.55, 3.9, 0.75],
        [dx, 4.05, 3.18, 3.7, 0.68, 0.85]
      );

      // Glowing crimson interior portal
      const portalGlow = addPart(gateFrame, GEO.plane, MAT.portalCrimson, 2.6, 3.6, 1, 0, 1.85, -0.08, false);
      portalGlow.material = MAT.portalCrimson.clone();
      portalGlow.material.emissiveIntensity = 0.55;

      // Left & right hinged double oak-and-iron doors
      const leftPivot = new THREE.Group();
      leftPivot.position.set(-1.25, 0, 0.12);
      addPart(leftPivot, GEO.box, MAT.oakWood, 1.22, 3.55, 0.24, 0.62, 1.8, 0, false);
      addPart(leftPivot, GEO.box, MAT.ironDark, 1.25, 0.22, 0.3, 0.62, 0.9, 0, false);
      addPart(leftPivot, GEO.box, MAT.ironDark, 1.25, 0.22, 0.3, 0.62, 2.6, 0, false);
      gateFrame.add(leftPivot);

      const rightPivot = new THREE.Group();
      rightPivot.position.set(1.25, 0, 0.12);
      addPart(rightPivot, GEO.box, MAT.oakWood, 1.22, 3.55, 0.24, -0.62, 1.8, 0, false);
      addPart(rightPivot, GEO.box, MAT.ironDark, 1.25, 0.22, 0.3, -0.62, 0.9, 0, false);
      addPart(rightPivot, GEO.box, MAT.ironDark, 1.25, 0.22, 0.3, -0.62, 2.6, 0, false);
      gateFrame.add(rightPivot);

      doors.push({ leftPivot, rightPivot, portalGlow });
    }
    addStaticBatch(root, GEO.box, MAT.stoneWarm, fortStoneBats, true, true);

    return { root, keepGroup, towers, doors, flashMeshes, bossCrown, bossCrystal };
  }

  // ===== 3D ROYAL MEGA CANNON (z = +18, x: -10..+10) =====
  function buildMegaCannon(parent) {
    const root = new THREE.Group();
    root.position.set(0, 0, CANNON_Z);
    parent.add(root);

    addContactAO(root, 4.4, 4.2, 0, 0.04, 0.1);

    // Armored Royal-Blue & Brushed-Gold Carriage Chassis (batched!)
    addPart(root, GEO.box, MAT.royalNavy, 2.45, 0.95, 2.75, 0, 1.05, 0.2, true);
    addStaticBatch(root, GEO.box, MAT.royalBlue, [
      [-1.12, 1.65, 0.1, 0.45, 1.35, 2.1],
      [1.12, 1.65, 0.1, 0.45, 1.35, 2.1],
    ], true, true);
    addStaticBatch(root, GEO.box, MAT.gold, [
      [0, 1.54, 0.2, 2.65, 0.22, 2.85],
      [-1.12, 2.34, 0.1, 0.52, 0.24, 2.2],
      [1.12, 2.34, 0.1, 0.52, 0.24, 2.2],
    ], false, true);
    // Rear bronze stabilizer plate
    addPart(root, GEO.box, MAT.bronze, 1.6, 0.45, 0.9, 0, 0.48, 1.65, false, 0.35, 0, 0);

    // Twin Oversized Spoked Wheels (spin smoothly on horizontal slide)
    const wheels = [];
    for (const side of [-1, 1]) {
      const wg = new THREE.Group();
      wg.position.set(side * 1.62, 1.08, 0.2);
      addPart(wg, GEO.wheel, MAT.ironDark, 1.08, 1.08, 1.08, 0, 0, 0, true);
      addPart(wg, GEO.wheel, MAT.oakWood, 0.88, 0.88, 0.88, 0, 0, 0, false);
      addStaticBatch(wg, GEO.box, MAT.gold, [
        [0, 0, 0, 0.38, 0.16, 1.75],
        [0, 0, 0, 0.38, 1.75, 0.16],
      ], false, false);
      addPart(wg, GEO.sphere, MAT.gold, 0.32, 0.32, 0.32, side * 0.14, 0, 0, false);
      root.add(wg);
      wheels.push(wg);
    }

    // Recoiling Cannon Barrel Group
    const barrelGroup = new THREE.Group();
    barrelGroup.position.set(0, 2.02, 0.15);
    root.add(barrelGroup);

    // Tapered Royal-Blue Lacquered Barrel pointing along -Z
    addPart(barrelGroup, GEO.cylTaper, MAT.royalBlue, 1.02, 3.5, 1.02, 0, 0, -0.55, true, -Math.PI * 0.5, 0, 0);
    // Rear rounded gold breech sphere
    addPart(barrelGroup, GEO.sphere, MAT.gold, 0.98, 0.98, 0.98, 0, 0, 1.15, false);
    addPart(barrelGroup, GEO.sphere, MAT.goldGlow, 0.42, 0.42, 0.42, 0, 0, 2.08, false);

    // 3 Glowing Plasma-Gold Barrel Rings (batched into 1 InstancedMesh!)
    const ringMat = MAT.goldGlow.clone();
    const rings = [addStaticBatch(barrelGroup, GEO.torus, ringMat, [
      [0, 0, 0.45, 1.0, 1.0, 1.0],
      [0, 0, -0.45, 0.91, 0.91, 0.91],
      [0, 0, -1.35, 0.82, 0.82, 0.82],
    ], false, false)];

    // Flared Ornate Golden Muzzle Lip + Dark Bore
    addPart(barrelGroup, GEO.torus, MAT.gold, 0.86, 0.86, 1.25, 0, 0, -2.28, false);
    addPart(barrelGroup, GEO.cyl, MAT.ironDark, 0.64, 0.25, 0.64, 0, 0, -2.25, false, Math.PI * 0.5, 0, 0);

    // Muzzle Flash Star
    const muzzleFlash = new THREE.Group();
    muzzleFlash.position.set(0, 0, -2.7);
    muzzleFlash.visible = false;
    addPart(muzzleFlash, GEO.octa, MAT.muzzleGlow, 0.85, 0.85, 1.4, 0, 0, 0, false);
    addPart(muzzleFlash, GEO.sphereLow, MAT.flameGlow, 0.52, 0.52, 0.52, 0, 0, 0, false);
    barrelGroup.add(muzzleFlash);

    // Dotted Golden Aim Sightline projecting forward onto the bridge (Instanced)
    const aimDots = [];
    for (let i = 0; i < 7; i++) {
      const s = 0.55 - i * 0.04;
      aimDots.push([0, 0.06, -3.5 - i * 2.25, s, 1, s]);
    }
    const aimLine = addStaticBatch(root, GEO.aoPlane, MAT.aimDot, aimDots, false, false);

    return { root, barrelGroup, wheels, rings, ringMat, muzzleFlash, aimLine };
  }

  // ===== COLOSSAL 3D GOLDEN TITAN CHAMPION =====
  function createGoldenTitanMesh() {
    const root = new THREE.Group();
    root.scale.setScalar(1.18);
    addContactAO(root, 4.8, 4.8, 0, 0.06, 0);

    // Striding Armored Legs
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.72, 1.55, 0);
    addPart(leftLeg, GEO.box, MAT.gold, 0.68, 1.45, 0.78, 0, -0.7, 0, true);
    addPart(leftLeg, GEO.box, MAT.royalNavy, 0.76, 0.5, 1.05, 0, -1.35, -0.15, true);
    root.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.72, 1.55, 0);
    addPart(rightLeg, GEO.box, MAT.gold, 0.68, 1.45, 0.78, 0, -0.7, 0, true);
    addPart(rightLeg, GEO.box, MAT.royalNavy, 0.76, 0.5, 1.05, 0, -1.35, -0.15, true);
    root.add(rightLeg);

    // Upper Torso
    const torso = new THREE.Group();
    torso.position.set(0, 1.65, 0);
    root.add(torso);

    // Royal-blue tabard + gleaming gold cuirass
    addPart(torso, GEO.box, MAT.royalBlue, 1.65, 1.25, 1.32, 0, 0.35, 0, true);
    addPart(torso, GEO.box, MAT.gold, 2.25, 1.75, 1.48, 0, 1.45, 0, true);
    addPart(torso, GEO.octa, MAT.goldGlow, 0.45, 0.62, 0.25, 0, 1.55, -0.76, false);

    // Broad Winged Shoulder Pauldrons
    addPart(torso, GEO.sphere, MAT.gold, 0.85, 0.72, 0.82, -1.48, 2.15, 0, true);
    addPart(torso, GEO.sphere, MAT.gold, 0.85, 0.72, 0.82, 1.48, 2.15, 0, true);
    addPart(torso, GEO.cone6, MAT.goldGlow, 0.32, 0.9, 0.32, -1.85, 2.65, 0, false, 0, 0, 0.42);
    addPart(torso, GEO.cone6, MAT.goldGlow, 0.32, 0.9, 0.32, 1.85, 2.65, 0, false, 0, 0, -0.42);

    // Flowing Royal-Blue Cape on back (+Z faces camera!)
    const cape = addPart(torso, GEO.box, MAT.bannerBlue, 1.85, 2.8, 0.14, 0, 0.95, 0.88, true, 0.16, 0, 0);
    addPart(torso, GEO.box, MAT.gold, 1.92, 0.22, 0.18, 0, -0.35, 1.1, false, 0.16, 0, 0);

    // Crowned Golden Greathelm + Blazing Visor
    const head = new THREE.Group();
    head.position.set(0, 2.55, 0);
    addPart(head, GEO.box, MAT.gold, 1.08, 1.12, 1.1, 0, 0.45, 0, true);
    addPart(head, GEO.box, MAT.goldGlow, 0.86, 0.24, 0.25, 0, 0.52, -0.52, false);
    // Royal crown spikes & tall crimson-gold crest
    addPart(head, GEO.cone6, MAT.goldGlow, 0.24, 0.65, 0.24, -0.38, 1.25, -0.25, false);
    addPart(head, GEO.cone6, MAT.goldGlow, 0.24, 0.78, 0.24, 0, 1.32, -0.32, false);
    addPart(head, GEO.cone6, MAT.goldGlow, 0.24, 0.65, 0.24, 0.38, 1.25, -0.25, false);
    addPart(head, GEO.box, MAT.royalBlue, 0.28, 0.65, 1.25, 0, 1.28, 0.22, false);
    torso.add(head);

    // Left Shield Arm
    const leftArm = new THREE.Group();
    leftArm.position.set(-1.52, 1.85, 0);
    addPart(leftArm, GEO.box, MAT.gold, 0.56, 1.35, 0.58, 0, -0.55, 0, true);
    addPart(leftArm, GEO.box, MAT.royalBlue, 0.24, 1.65, 1.3, -0.35, -0.85, -0.25, true);
    addPart(leftArm, GEO.box, MAT.gold, 0.28, 0.26, 1.36, -0.36, -0.85, -0.25, false);
    torso.add(leftArm);

    // Right Warhammer Arm (held wide to right side so giant glowing warhammer silhouette pops!)
    const rightArm = new THREE.Group();
    rightArm.position.set(1.56, 1.95, 0);
    addPart(rightArm, GEO.box, MAT.gold, 0.58, 1.35, 0.58, 0.15, -0.52, 0, true, 0, 0, 0.25);
    // Giant Glowing 3D Warhammer angled heroically outward (+X)
    const hammer = new THREE.Group();
    hammer.position.set(0.45, -0.85, -0.15);
    hammer.rotation.set(-0.22, -0.25, -0.45);
    addPart(hammer, GEO.cyl8, MAT.bronze, 0.16, 4.2, 0.16, 0.65, 1.05, -0.35, true, -0.35, 0, -0.35);
    addPart(hammer, GEO.box, MAT.gold, 1.55, 1.28, 2.35, 1.25, 2.25, -0.95, true, 0, -0.2, -0.35);
    addPart(hammer, GEO.box, MAT.goldGlow, 1.7, 0.56, 0.85, 1.25, 2.25, -0.95, false, 0, -0.2, -0.35);
    addPart(hammer, GEO.box, MAT.goldGlow, 1.62, 1.36, 0.26, 1.48, 2.25, -2.05, false, 0, -0.2, -0.35);
    rightArm.add(hammer);
    torso.add(rightArm);

    // Grounded Golden Aura Ring (strictly XZ plane via GEO.ringFlat!)
    const aura = new THREE.Mesh(GEO.ringFlat, MAT.goldGlow);
    aura.scale.set(2.35, 1, 2.35);
    aura.position.set(0, 0.08, 0);
    root.add(aura);

    return { root, torso, leftLeg, rightLeg, leftArm, rightArm, cape, aura };
  }

  // ===== 3D BOSS SIEGE RAM =====
  function createSiegeRamMesh() {
    const root = new THREE.Group();
    addContactAO(root, 4.0, 5.2, 0, 0.05, 0);

    // Heavy timber chassis
    addPart(root, GEO.box, MAT.oakWood, 2.4, 0.65, 3.6, 0, 0.95, 0, true);
    // Crimson armored pitched A-frame canopy
    addPart(root, GEO.box, MAT.crimsonRoof, 1.65, 0.28, 3.85, -0.78, 2.25, 0, true, 0, 0, 0.62);
    addPart(root, GEO.box, MAT.crimsonRoof, 1.65, 0.28, 3.85, 0.78, 2.25, 0, true, 0, 0, -0.62);
    addPart(root, GEO.box, MAT.ironDark, 0.34, 0.34, 4.05, 0, 2.86, 0, true);
    addPart(root, GEO.box, MAT.gold, 2.55, 0.22, 0.22, 0, 1.35, 1.78, false);

    // 4 Spinning Iron-Rimmed Wheels
    const wheels = [];
    for (const sx of [-1.32, 1.32]) {
      for (const sz of [-1.15, 1.15]) {
        const w = addPart(root, GEO.wheel, MAT.ironDark, 0.72, 0.72, 0.72, sx, 0.72, sz, true);
        wheels.push(w);
      }
    }

    // Swinging Iron-Horned Battering Ram Log (+Z points toward player cannon!)
    const ramLog = new THREE.Group();
    ramLog.position.set(0, 1.38, 0.15);
    addPart(ramLog, GEO.cyl, MAT.trunk, 0.45, 4.2, 0.45, 0, 0, 0.2, true, Math.PI * 0.5, 0, 0);
    addPart(ramLog, GEO.box, MAT.ironDark, 0.95, 0.95, 1.15, 0, 0, 2.25, true);
    addPart(ramLog, GEO.cone6, MAT.goldGlow, 0.26, 0.85, 0.26, -0.48, 0.45, 2.38, false, 0.35, 0, 0.52);
    addPart(ramLog, GEO.cone6, MAT.goldGlow, 0.26, 0.85, 0.26, 0.48, 0.45, 2.38, false, 0.35, 0, -0.52);
    root.add(ramLog);

    return { root, wheels, ramLog };
  }

  // ===== INSTANCED MESH POOLS (BLUE KNIGHTS, RED RIVALS, 3D BRICKS, SPARKS, COINS) =====
  function initInstancedPools(parent) {
    const mkInst = (geo, mat, maxCount, castShadow) => {
      const m = new THREE.InstancedMesh(geo, mat, maxCount);
      m.count = 0;
      m.frustumCulled = false;
      m.castShadow = Boolean(castShadow);
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    gfx.blueInst = {
      ao: mkInst(GEO.aoPlane, MAT.contactAO, MAX_VIS_BLUE, false),
      body: mkInst(GEO.cylTaper, MAT.instArmor, MAX_VIS_BLUE, true),
      helm: mkInst(GEO.sphereLow, MAT.instHelm, MAX_VIS_BLUE, true),
      visor: mkInst(GEO.box, MAT.ironDark, MAX_VIS_BLUE, false),
      plume: mkInst(GEO.box, MAT.instPlume, MAX_VIS_BLUE, false),
      shield: mkInst(GEO.box, MAT.instArmor, MAX_VIS_BLUE, false),
      sword: mkInst(GEO.box, MAT.silverSteel, MAX_VIS_BLUE, false),
      cape: mkInst(GEO.box, MAT.instCape, MAX_VIS_BLUE, false),
    };

    gfx.redInst = {
      ao: mkInst(GEO.aoPlane, MAT.contactAO, MAX_VIS_RED, false),
      body: mkInst(GEO.cylTaper, MAT.instArmor, MAX_VIS_RED, true),
      helm: mkInst(GEO.sphereLow, MAT.instHelm, MAX_VIS_RED, true),
      spike: mkInst(GEO.cone6, MAT.gold, MAX_VIS_RED, false),
      pauldron: mkInst(GEO.box, MAT.ironDark, MAX_VIS_RED, false),
      axe: mkInst(GEO.box, MAT.silverSteel, MAX_VIS_RED, false),
      buckler: mkInst(GEO.cyl8, MAT.ironDark, MAX_VIS_RED, false),
    };

    gfx.brickInst = mkInst(GEO.box, MAT.instBrick, MAX_BRICKS, false);
    gfx.sparkInst = mkInst(GEO.octa, MAT.instSpark, MAX_SPARKS, false);
    gfx.coinInst = mkInst(GEO.coin, MAT.instCoin, MAX_COINS3D, false);
  }

  // ===== GATE & BARRIER 3D MESH BUILDERS =====
  function getGateStyle(gate) {
    if (gate.kind === 'minus' || gate.kind === 'div') return 'bad';
    if (gate.kind === 'mult' && gate.value >= 5) return 'gold';
    if (gate.kind === 'add') return 'add';
    return 'blue';
  }

  function getGateLabel(gate) {
    if (gate.kind === 'mult') return `×${gate.value}`;
    if (gate.kind === 'add') return `+${gate.value}`;
    if (gate.kind === 'minus') return `-${Math.max(0, Math.ceil(gate.remaining))}`;
    return `÷${gate.value}`;
  }

  function createGateMesh(gate) {
    const style = getGateStyle(gate);
    const root = new THREE.Group();
    root.position.set(gate.x, 0, gate.z);

    const hw = gate.w * 0.5;
    const h = 3.65;
    const pillarMat = style === 'bad' ? MAT.ironDark : MAT.sandStone;
    const trimMat = style === 'bad' ? MAT.crimsonRoof : (style === 'gold' ? MAT.goldGlow : MAT.gold);
    const crystalMat = style === 'bad' ? MAT.portalCrimson : (style === 'gold' ? MAT.goldGlow : MAT.plasmaBlue);

    // Left & Right Medieval Arch Pillars + Contact AO (batched per gate)
    addStaticBatch(root, GEO.aoPlane, MAT.contactAO, [[-hw, 0.04, 0, 1.9, 1, 1.9], [hw, 0.04, 0, 1.9, 1, 1.9]], false, false);
    addStaticBatch(root, GEO.box, MAT.stoneDark, [[-hw, 0.21, 0, 0.92, 0.42, 0.92], [hw, 0.21, 0, 0.92, 0.42, 0.92]], false, true);
    addStaticBatch(root, GEO.box, pillarMat, [[-hw, h * 0.5 + 0.2, 0, 0.68, h, 0.68], [hw, h * 0.5 + 0.2, 0, 0.68, h, 0.68]], true, true);
    addStaticBatch(root, GEO.box, trimMat, [
      [-hw, h + 0.28, 0, 0.88, 0.34, 0.88],
      [hw, h + 0.28, 0, 0.88, 0.34, 0.88],
      [0, h + 0.24, 0, gate.w + 0.5, 0.38, 0.56],
    ], false, true);
    addStaticBatch(root, GEO.octa, crystalMat, [[-hw, h + 0.85, 0, 0.42, 0.56, 0.42], [hw, h + 0.85, 0, 0.42, 0.56, 0.42]], false, false);

    // Luminous Translucent Holographic Energy Curtain
    const colorMap = {
      blue: ['#2563eb', '#7dd3fc'],
      gold: ['#f59e0b', '#fef08a'],
      add:  ['#059669', '#6ee7b7'],
      bad:  ['#dc2626', '#fca5a5'],
    };
    const [cHex, eHex] = colorMap[style];
    const curtainMat = createGateCurtainMaterial(cHex, eHex);
    const curtain = new THREE.Mesh(GEO.plane, curtainMat);
    curtain.scale.set(Math.max(1.2, gate.w - 0.65), h - 0.2, 1);
    curtain.position.set(0, h * 0.5 + 0.1, 0);
    root.add(curtain);

    // Crisp Floating CanvasTexture Multiplier Sign (tilted slightly back for clear elevated camera read)
    const label = getGateLabel(gate);
    const signMat = new THREE.MeshBasicMaterial({
      map: getGateSignTexture(label, style),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const sign = new THREE.Mesh(GEO.plane, signMat);
    sign.scale.set(Math.min(gate.w * 0.86, 4.9), 2.45, 1);
    sign.position.set(0, h * 0.56 + 0.12, 0.28);
    sign.rotation.x = -0.24;
    root.add(sign);

    gfx.gatesGroup.add(root);
    return { root, curtainMat, sign, signMat, lastLabel: label, style };
  }

  function createBarrierMesh(barrier) {
    const root = new THREE.Group();
    root.position.set(barrier.x, 0, barrier.z);
    addContactAO(root, barrier.w + 1.1, 1.9, 0, 0.04, 0);

    addPart(root, GEO.box, MAT.oakWood, barrier.w, 1.25, 0.92, 0, 0.72, 0, true);
    addStaticBatch(root, GEO.box, MAT.ironDark, [
      [0, 1.32, 0, barrier.w + 0.15, 0.26, 1.04],
      [0, 0.25, 0, barrier.w + 0.15, 0.24, 1.04],
      [-(barrier.w * 0.5), 0.84, 0, 0.55, 1.65, 1.12],
      [barrier.w * 0.5, 0.84, 0, 0.55, 1.65, 1.12],
    ], true, true);

    if (barrier.spiked) {
      const spikeCount = Math.max(4, Math.floor(barrier.w * 1.1));
      const topSpikes = [], frontSpikes = [];
      for (let i = 0; i < spikeCount; i++) {
        const sx = -barrier.w * 0.42 + (i / (spikeCount - 1)) * (barrier.w * 0.84);
        topSpikes.push([sx, 1.8, 0, 0.22, 0.85, 0.22]);
        frontSpikes.push([sx, 0.76, 0.72, 0.18, 0.65, 0.18, Math.PI * 0.5, 0, 0]);
      }
      addStaticBatch(root, GEO.cone6, MAT.portalCrimson, topSpikes, false, false);
      addStaticBatch(root, GEO.cone6, MAT.silverSteel, frontSpikes, false, false);
    }

    gfx.barriersGroup.add(root);
    return { root };
  }

  // ===== GAMEPLAY STATE =====
  const state = {
    phase: 'TITLE', // TITLE | PLAYING | VICTORY_CELEB | VICTORY_MODAL | DEFEAT_CELEB | DEFEAT_MODAL
    time: 0,
    stageTime: 0,
    stage: 1,
    isBossStage: false,
    score: 0,
    shields: MAX_SHIELDS,
    shieldInvulnTimer: 0,
    furyBoostActive: false,

    // Juice & Camera
    hitStopTimer: 0,
    slowMoTimer: 0,
    celebTimer: 0,
    shake: 0,
    camPunch: 0,
    flashAlpha: 0,
    flashColor: '#fff4c2',

    // Cannon
    cannonX: 0,
    cannonTargetX: 0,
    cannonRecoil: 0,
    cannonWheelRot: 0,
    fireAccum: 0,
    shotCounter: 0,
    isHoldingFire: false,
    muzzleFlashTimer: 0,

    // Fortress
    fortress: {
      hp: 65,
      maxHp: 65,
      displayHp: 65,
      hitFlash: 0,
      shakeX: 0,
      doorOpen: [0, 0, 0],
      waveTimer: 1.4,
      waveCount: 0,
      ramTimer: 11.0,
      name: STAGE_NAMES[0],
      collapsed: false,
      collapseY: 0,
    },

    // Active Entities
    blueUnits: [],
    redUnits: [],
    siegeRams: [],
    titans: [],
    gates: [],
    barriers: [],
    bricks: [],
    sparks: [],
    coins3d: [],
    shockwaves: [],

    // 2D FX Canvas Overlay (flying coins & crisp callouts)
    flyingCoins: [],
    popups: [],

    // Swarm & Economy
    activeSwarmPower: 0,
    peakSwarmPower: 0,
    stageLoot: 0,
    displayCash: 0,
    coinPopTimer: 0,

    // Titan Charge
    titanCharge: 0,
    titanReadyNotified: false,

    // Gate Combo
    gateCombo: 0,
    gateComboTimer: 0,

    // Victory 1.5s Roulette
    rouletteActive: false,
    rouletteLocked: false,
    rouletteElapsed: 0,
    roulettePos: 0.5,
    rouletteDir: 1,
    rouletteMult: 3.0,
    rouletteLastSeg: -1,
    rouletteBaseLoot: 0,

    // Goal Chip
    goalIdx: 0,
    goalLoop: 0,
    goalProgress: 0,
    goalFlashTimer: 0,
    activeGoal: null,

    // Input & Leaderboard
    pointerActive: false,
    pointerId: null,
    keys: Object.create(null),
    hudAccum: 0,
    globalLeaderboard: [],
  };

  // Spatial Hash for 60fps O(N) clashes on bridge plane
  const HASH_COLS = 10;
  const HASH_ROWS = 18;
  const redHash = Array.from({ length: HASH_COLS * HASH_ROWS }, () => []);

  function hashIdxFor(x, z) {
    let cx = Math.floor(((x + LANE_HALF_W) / (LANE_HALF_W * 2)) * HASH_COLS);
    let cz = Math.floor(((z - FORTRESS_IMPACT_Z) / (CANNON_Z - FORTRESS_IMPACT_Z)) * HASH_ROWS);
    if (cx < 0) cx = 0; else if (cx >= HASH_COLS) cx = HASH_COLS - 1;
    if (cz < 0) cz = 0; else if (cz >= HASH_ROWS) cz = HASH_ROWS - 1;
    return cz * HASH_COLS + cx;
  }

  // ===== 3D -> 2D SCREEN PROJECTION =====
  function worldToScreen(x, y, z) {
    if (!gfx.camera) return { x: viewW * 0.5, y: viewH * 0.5 };
    gfx.tmpProj.set(x, y, z).project(gfx.camera);
    return {
      x: (gfx.tmpProj.x * 0.5 + 0.5) * viewW,
      y: (-gfx.tmpProj.y * 0.5 + 0.5) * viewH,
    };
  }

  function screenXToBridgeX(clientX) {
    const rect = ui.canvas.getBoundingClientRect();
    const norm = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    return lerp(-LANE_HALF_W, LANE_HALF_W, norm);
  }

  // ===== 3D EFFECTS: BRICKS, SPARKS, SHOCKWAVES, FLYING COINS, CALLOUTS =====
  function spawnBricks(x, y, z, count, forceScale) {
    const palette = [0xb93832, 0xa82e28, 0xc8453c, 0xe4d5b7, 0xd4be94];
    for (let i = 0; i < count; i++) {
      if (state.bricks.length >= MAX_BRICKS) state.bricks.shift();
      const s = forceScale || 1.0;
      state.bricks.push({
        x: x + rand(-2.2, 2.2),
        y: y + rand(0.5, 4.5),
        z: z + rand(-0.6, 1.4),
        vx: rand(-8.5, 8.5) * s,
        vy: rand(6.5, 16.5) * s,
        vz: rand(5.0, 16.0) * s,
        rx: rand(0, 6.28),
        ry: rand(0, 6.28),
        rz: rand(0, 6.28),
        vrx: rand(-9, 9),
        vry: rand(-9, 9),
        vrz: rand(-9, 9),
        sx: rand(0.55, 1.25),
        sy: rand(0.38, 0.72),
        sz: rand(0.45, 0.95),
        color: palette[(Math.random() * palette.length) | 0],
        life: rand(1.3, 2.3),
        maxLife: 2.3,
      });
    }
  }

  function spawnSparks(x, y, z, colorHex, count, speedScale) {
    const spd = speedScale || 1.0;
    for (let i = 0; i < count; i++) {
      if (state.sparks.length >= MAX_SPARKS) state.sparks.shift();
      const ang = rand(0, Math.PI * 2);
      const horiz = rand(2.5, 9.0) * spd;
      state.sparks.push({
        x,
        y,
        z,
        vx: Math.cos(ang) * horiz,
        vy: rand(3.5, 10.5) * spd,
        vz: Math.sin(ang) * horiz,
        size: rand(0.16, 0.38),
        color: colorHex,
        life: rand(0.28, 0.62),
        maxLife: 0.62,
      });
    }
  }

  function spawn3DCoins(x, y, z, count) {
    for (let i = 0; i < count; i++) {
      if (state.coins3d.length >= MAX_COINS3D) state.coins3d.shift();
      const ang = rand(0, Math.PI * 2);
      state.coins3d.push({
        x,
        y: y + 0.6,
        z,
        vx: Math.cos(ang) * rand(2.0, 6.0),
        vy: rand(6.0, 12.0),
        vz: Math.sin(ang) * rand(2.0, 6.0),
        rotY: rand(0, 6.28),
        life: rand(0.7, 1.2),
      });
    }
  }

  // Strictly XZ-aligned Torus shockwave (GEO.shockTorus is pre-rotated -PI/2 on X; only spin rotation.y!)
  function spawnShockwave3D(x, z, maxRadius, colorHex) {
    if (!gfx.fx3dGroup) return;
    if (state.shockwaves.length >= 10) {
      const old = state.shockwaves.shift();
      gfx.fx3dGroup.remove(old.mesh);
      old.mat.dispose();
    }
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex || '#fde047',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(GEO.shockTorus, mat);
    mesh.position.set(x, 0.22, z);
    mesh.scale.set(0.6, 1, 0.6);
    gfx.fx3dGroup.add(mesh);
    state.shockwaves.push({
      mesh,
      mat,
      r: 0.6,
      maxR: maxRadius || 7.5,
      life: 0.45,
      maxLife: 0.45,
    });
  }

  function spawnWorldPopup(wx, wy, wz, text, color, scale) {
    const p = worldToScreen(wx, wy, wz);
    const px = clamp(p.x, 86, viewW - 86);
    const py = clamp(p.y, 130, viewH - 130);
    // Deduplicate overlapping callouts so text stays razor-clean
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const ex = state.popups[i];
      const d = Math.hypot(ex.x - px, ex.y - py);
      if ((ex.text === text && d < 180) || d < 72) {
        state.popups.splice(i, 1);
      }
    }
    if (state.popups.length >= 14) state.popups.shift();
    state.popups.push({
      x: px,
      y: py,
      vy: -74,
      text,
      color: color || '#fff4b8',
      scale: scale || 1.0,
      life: 0.82,
      maxLife: 0.82,
    });
  }

  function pushToast(text, kind) {
    if (!ui?.bannerStack) return;
    while (ui.bannerStack.children.length >= 1) {
      ui.bannerStack.removeChild(ui.bannerStack.firstChild);
    }
    const el = document.createElement('div');
    el.className = `raid-toast ${kind || ''}`;
    el.textContent = text;
    ui.bannerStack.appendChild(el);
    setTimeout(() => {
      el.classList.add('fade-out');
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 250);
    }, 1550);
  }

  function spawnFlyingCoinsFromWorld(wx, wy, wz, totalCash, coinCount) {
    const amount = Math.max(1, Math.round(totalCash));
    cloudState.cash += amount;
    state.stageLoot += amount;
    state.score += amount * 2;

    const src = worldToScreen(wx, wy, wz);
    const targetX = 48;
    const targetY = 34;
    const count = clamp(coinCount || Math.round(amount / 18), 4, 20);
    const perCoin = amount / count;
    for (let i = 0; i < count; i++) {
      const sx = src.x + rand(-44, 44);
      const sy = src.y + rand(-28, 28);
      state.flyingCoins.push({
        sx,
        sy,
        cx: (sx + targetX) * 0.5 + rand(-110, 110),
        cy: Math.min(sy, targetY) - rand(40, 140),
        tx: targetX,
        ty: targetY,
        age: -i * 0.03,
        dur: rand(0.48, 0.68),
        value: perCoin,
        spin: rand(0, 6.28),
        size: rand(8.5, 11.5),
      });
    }
  }

  // ===== GOAL CHIP SYSTEM =====
  function startGoal(idx) {
    const wrapped = idx % GOALS.length;
    if (idx > 0 && wrapped === 0) state.goalLoop++;
    state.goalIdx = wrapped;
    state.goalProgress = 0;
    state.activeGoal = GOALS[wrapped].build(state.goalLoop);
    updateGoalChipUI();
  }

  function advanceGoal(id, delta, isAbsolute) {
    if (!state.activeGoal || state.activeGoal.id !== id) return;
    state.goalProgress = isAbsolute ? Math.max(state.goalProgress, delta) : (state.goalProgress + delta);
    if (state.goalProgress >= state.activeGoal.target) {
      const reward = state.activeGoal.reward;
      state.goalFlashTimer = 0.7;
      SFX.questClear();
      hapticMedium();
      pushToast(`GOAL COMPLETE · +$${reward}`, 'gold');
      spawnFlyingCoinsFromWorld(0, 4, -4, reward, 12);
      startGoal(state.goalIdx + 1);
      saveCloudState();
    } else {
      updateGoalChipUI();
    }
  }

  const hudCache = {
    cash: '',
    stage: '',
    boss: null,
    hpW: '',
    trailW: '',
    hpText: '',
    swarm: '',
    rapid: null,
    fury: null,
    comboVis: null,
    comboMega: null,
    comboText: '',
    shields: -1,
    goalW: '',
    goalText: '',
    goalCleared: null,
    titanPct: -1,
    titanReady: null,
  };

  function updateGoalChipUI() {
    if (!ui?.goalChip || !state.activeGoal) return;
    const pct = clamp((state.goalProgress / Math.max(1, state.activeGoal.target)) * 100, 0, 100);
    const w = `${pct.toFixed(1)}%`;
    if (w !== hudCache.goalW) { hudCache.goalW = w; ui.goalChipFill.style.width = w; }
    const txt = state.activeGoal.text(Math.floor(state.goalProgress));
    if (txt !== hudCache.goalText) { hudCache.goalText = txt; ui.goalChipText.textContent = txt; }
    const clr = state.goalFlashTimer > 0;
    if (clr !== hudCache.goalCleared) { hudCache.goalCleared = clr; ui.goalChip.classList.toggle('cleared', clr); }
  }

  // ===== UNIT SPAWNING =====
  function addBlueKnight(x, z, power, isSuper, passedMask) {
    if (state.blueUnits.length >= MAX_VIS_BLUE) {
      // Condense power into an existing unit and promote to 5x Super Knight!
      const host = state.blueUnits[(Math.random() * state.blueUnits.length) | 0];
      if (host) {
        host.power += power;
        if (host.power >= 5) host.isSuper = true;
      }
      return;
    }
    const superFlag = Boolean(isSuper || power >= 5);
    state.blueUnits.push({
      x: clamp(x, -LANE_HALF_W + 0.55, LANE_HALF_W - 0.55),
      z,
      vx: rand(-0.9, 0.9),
      vz: -(superFlag ? 7.6 : 8.4) * rand(0.94, 1.07),
      power: Math.max(1, power),
      isSuper: superFlag,
      phase: rand(0, 6.28),
      swing: 0,
      passedMask: passedMask || 0,
    });
  }

  function spawnBluePowerBurst(x, z, totalPower, passedMask) {
    let rem = Math.max(1, Math.round(totalPower));
    // Condense cleanly into glowing 5x Super Knights as active visual count rises
    const freeSlots = Math.max(0, MAX_VIS_BLUE - state.blueUnits.length);
    let superCount = 0;
    if (rem >= 5 && (freeSlots < rem || rem >= 12)) {
      superCount = Math.min(Math.floor(rem / 5), Math.max(1, Math.floor(rem / 7)));
      rem -= superCount * 5;
    }
    for (let i = 0; i < superCount; i++) {
      addBlueKnight(x + rand(-1.9, 1.9), z + rand(-0.9, 0.9), 5, true, passedMask);
    }
    const maxSingles = Math.min(rem, Math.max(0, MAX_VIS_BLUE - state.blueUnits.length));
    const overflow = rem - maxSingles;
    for (let i = 0; i < maxSingles; i++) {
      addBlueKnight(x + rand(-1.8, 1.8), z + rand(-0.85, 0.85), 1, false, passedMask);
    }
    if (overflow > 0 && state.blueUnits.length > 0) {
      const chunks = Math.min(6, state.blueUnits.length);
      const addEach = Math.ceil(overflow / chunks);
      for (let i = 0; i < chunks; i++) {
        const u = state.blueUnits[state.blueUnits.length - 1 - i];
        u.power += addEach;
        if (u.power >= 5) u.isSuper = true;
      }
    }
  }

  function spawnRedEnemy(x, z, kind) {
    if (state.redUnits.length >= MAX_VIS_RED) return;
    const isBrute = kind === 'brute';
    const spdScale = clamp(getCfg().enemyWaveSpeed, 0.6, 1.6) * (1 + Math.min(0.45, (state.stage - 1) * 0.055));
    state.redUnits.push({
      x: clamp(x, -LANE_HALF_W + 0.6, LANE_HALF_W - 0.6),
      z,
      vx: rand(-0.75, 0.75),
      vz: (isBrute ? 3.55 : 4.75) * spdScale * rand(0.93, 1.07),
      hp: isBrute ? 4 : 1,
      maxHp: isBrute ? 4 : 1,
      kind: isBrute ? 'brute' : 'footman',
      phase: rand(0, 6.28),
      hitFlash: 0,
      knockVz: 0,
    });
  }

  function spawnSiegeRam(x, z) {
    if (state.siegeRams.length >= 2 || !gfx.dynamicGroup) return;
    const meshObj = createSiegeRamMesh();
    meshObj.root.position.set(x, 0, z);
    gfx.dynamicGroup.add(meshObj.root);
    const hp = Math.round((16 + state.stage * 5) * (state.isBossStage ? 1.3 : 1.0));
    state.siegeRams.push({
      x: clamp(x, -LANE_HALF_W + 1.8, LANE_HALF_W - 1.8),
      z,
      vz: 2.35 * clamp(getCfg().enemyWaveSpeed, 0.6, 1.6),
      hp,
      maxHp: hp,
      wheelRot: 0,
      ramPhase: 0,
      hitFlash: 0,
      meshObj,
    });
    pushToast('SIEGE RAM INCOMING!', 'danger');
  }

  // ===== STAGE & GATE LAYOUT BUILDER =====
  function clearStageEntities() {
    state.blueUnits.length = 0;
    state.redUnits.length = 0;
    state.bricks.length = 0;
    state.sparks.length = 0;
    state.coins3d.length = 0;

    for (let i = 0; i < state.siegeRams.length; i++) {
      gfx.dynamicGroup.remove(state.siegeRams[i].meshObj.root);
    }
    state.siegeRams.length = 0;

    for (let i = 0; i < state.titans.length; i++) {
      gfx.dynamicGroup.remove(state.titans[i].meshObj.root);
    }
    state.titans.length = 0;

    for (let i = 0; i < state.shockwaves.length; i++) {
      gfx.fx3dGroup.remove(state.shockwaves[i].mesh);
      state.shockwaves[i].mat.dispose();
    }
    state.shockwaves.length = 0;

    while (gfx.gatesGroup.children.length) gfx.gatesGroup.remove(gfx.gatesGroup.children[0]);
    while (gfx.barriersGroup.children.length) gfx.barriersGroup.remove(gfx.barriersGroup.children[0]);
    state.gates.length = 0;
    state.barriers.length = 0;
  }

  function makeGateData(bitIdx, kind, value, x, z, w, vx, minX, maxX) {
    const g = {
      bit: 1 << bitIdx,
      kind, // 'mult' | 'add' | 'minus' | 'div'
      value,
      remaining: kind === 'minus' ? value : 0,
      x,
      z,
      w,
      vx: vx || 0,
      minX: minX !== undefined ? minX : (-LANE_HALF_W + w * 0.5 + 0.5),
      maxX: maxX !== undefined ? maxX : (LANE_HALF_W - w * 0.5 - 0.5),
      cooldown: 0,
      flash: 0,
      bounce: 0,
      broken: false,
      meshObj: null,
    };
    g.meshObj = createGateMesh(g);
    return g;
  }

  function makeBarrierData(x, z, w, vx, spiked) {
    const b = {
      x,
      z,
      w,
      vx: vx || 0,
      minX: -LANE_HALF_W + w * 0.5 + 0.6,
      maxX: LANE_HALF_W - w * 0.5 - 0.6,
      spiked: Boolean(spiked),
      meshObj: null,
    };
    b.meshObj = createBarrierMesh(b);
    return b;
  }

  function buildStageLayout(stageNum) {
    while (gfx.gatesGroup.children.length) gfx.gatesGroup.remove(gfx.gatesGroup.children[0]);
    while (gfx.barriersGroup.children.length) gfx.barriersGroup.remove(gfx.barriersGroup.children[0]);
    state.gates.length = 0;
    state.barriers.length = 0;

    const cfg = getCfg();
    const luck = (1 + (cloudState.gateLuckLv - 1) * 0.18) * clamp(cfg.startingGateLuck, 0.7, 1.6);
    const wBonus = clamp((luck - 1) * 1.1, -0.5, 1.3);
    const addBonus = Math.round((cloudState.gateLuckLv - 1) * 4 + (cfg.startingGateLuck - 1) * 8);

    if (stageNum === 1) {
      state.gates.push(makeGateData(0, 'add', Math.max(12, 15 + addBonus), -4.8, 6.2, 5.4 + wBonus * 0.6, 0));
      state.gates.push(makeGateData(1, 'mult', 3, 4.4, 6.2, 5.8 + wBonus, 3.0, -5.2, 6.6));
      state.gates.push(makeGateData(2, 'mult', 5, 0.0, -5.8, 5.8 + wBonus, 4.4, -6.5, 6.5));
    } else if (stageNum === 2) {
      state.gates.push(makeGateData(0, 'mult', luck >= 1.25 ? 3 : 2, -4.6, 7.2, 5.4 + wBonus, 3.4, -6.8, -0.2));
      state.gates.push(makeGateData(1, 'add', Math.max(15, 20 + addBonus), 4.6, 7.2, 5.2 + wBonus * 0.6, -3.2, 0.2, 6.8));
      state.gates.push(makeGateData(2, 'minus', 10, -4.2, -2.6, 5.0, 2.8, -6.8, 6.8));
      state.gates.push(makeGateData(3, 'mult', 3, 4.0, -9.8, 5.5 + wBonus, -4.6, -6.6, 6.6));
      state.barriers.push(makeBarrierData(0, 1.8, 4.8, 4.4, false));
    } else {
      const isBoss = stageNum % 3 === 0;
      const spd = Math.min(1.5, 1 + (stageNum - 3) * 0.08);
      const topMult = (isBoss || luck >= 1.18) ? 5 : 3;
      const lowMult = (stageNum >= 4 && luck >= 1.22) ? 3 : 2;

      state.gates.push(makeGateData(0, 'mult', lowMult, -4.8, 7.6, 5.2 + wBonus, 3.6 * spd, -6.9, 6.9));
      state.gates.push(makeGateData(1, 'add', Math.max(18, 25 + addBonus), 4.8, 7.6, 5.0 + wBonus * 0.6, -3.2 * spd, -6.9, 6.9));

      if (isBoss || stageNum % 2 === 1) {
        state.gates.push(makeGateData(2, 'div', 2, -4.5, -2.2, 4.8, 3.4 * spd, -7.0, -0.2));
        state.gates.push(makeGateData(3, 'mult', 3, 4.5, -2.2, 5.0 + wBonus * 0.6, -3.4 * spd, 0.2, 7.0));
      } else {
        state.gates.push(makeGateData(2, 'minus', 12 + stageNum * 2, 0, -2.2, 5.2, 4.2 * spd, -6.8, 6.8));
      }
      state.gates.push(makeGateData(4, 'mult', topMult, 0, -10.8, 5.3 + wBonus, 4.8 * spd, -6.8, 6.8));

      state.barriers.push(makeBarrierData(-3.6, 2.5, 4.4, 4.2 * spd, stageNum >= 4 || isBoss));
      state.barriers.push(makeBarrierData(3.6, -6.8, 4.2, -4.8 * spd, isBoss));
    }
  }

  function setupStage(stageNum, opts) {
    const options = opts || {};
    const cfg = getCfg();
    state.stage = Math.max(1, Math.floor(stageNum));
    state.isBossStage = state.stage % 3 === 0;
    state.stageTime = 0;
    state.stageLoot = 0;
    state.peakSwarmPower = 0;
    state.gateCombo = 0;
    state.gateComboTimer = 0;
    state.shieldInvulnTimer = 0;
    state.furyBoostActive = Boolean(options.furyBoost);

    if (options.resetShields) {
      state.shields = MAX_SHIELDS;
    } else if (state.shields <= 0) {
      state.shields = MAX_SHIELDS;
    }

    if (!options.keepCharge) {
      state.titanCharge = 0;
      state.titanReadyNotified = false;
    }

    clearStageEntities();

    const baseHp = state.stage === 1
      ? 95
      : state.stage === 2
        ? 170
        : state.stage === 3
          ? 260
          : Math.round((170 + (state.stage - 2) * 78) * (state.isBossStage ? 1.25 : 1.0));
    const maxHp = Math.max(30, Math.round(baseHp * clamp(cfg.fortressHpScale, 0.5, 1.8)));

    state.fortress.hp = maxHp;
    state.fortress.maxHp = maxHp;
    state.fortress.displayHp = maxHp;
    state.fortress.hitFlash = 0;
    state.fortress.shakeX = 0;
    state.fortress.doorOpen = [0, 0, 0];
    state.fortress.waveTimer = 1.6;
    state.fortress.waveCount = 0;
    state.fortress.ramTimer = state.stage >= 2 ? (state.isBossStage ? 8.5 : 12.0) : 999;
    state.fortress.name = state.isBossStage
      ? `BOSS CITADEL ${Math.ceil(state.stage / 3)}`
      : STAGE_NAMES[(state.stage - 1) % STAGE_NAMES.length];
    state.fortress.collapsed = false;
    state.fortress.collapseY = 0;

    if (gfx.fortressObj) {
      gfx.fortressObj.keepGroup.position.y = 7.8;
      gfx.fortressObj.keepGroup.rotation.set(0, 0, 0);
      gfx.fortressObj.bossCrown.visible = state.isBossStage;
      for (let i = 0; i < gfx.fortressObj.flashMeshes.length; i++) {
        gfx.fortressObj.flashMeshes[i].material = MAT.crimsonBrick;
      }
    }

    buildStageLayout(state.stage);

    if (options.startTitle) {
      state.phase = 'TITLE';
      // Populate a lively opening courtyard diorama preview!
      spawnBluePowerBurst(-3.2, 11.2, 6, 0);
      spawnBluePowerBurst(2.8, 3.0, 8, 0);
      for (let i = 0; i < 6; i++) spawnRedEnemy(rand(-5.5, 5.5), rand(-14.5, -10.5), i === 0 ? 'brute' : 'footman');
      state.activeSwarmPower = 14;
    } else {
      state.phase = 'PLAYING';
      if (ui?.startOverlay) ui.startOverlay.classList.add('dismissed');
    }

    if (ui) {
      ui.victoryOverlay.classList.add('hidden');
      ui.defeatOverlay.classList.add('hidden');
    }
    if (!state.activeGoal) startGoal(0);
    updateHudUI();
    updateTitanButtonUI();
    if (state.furyBoostActive && state.phase === 'PLAYING') {
      pushToast('+25% FURY BOOST ACTIVE!', 'gold');
    }
  }

  function enterPlayFromTitle(pointerX) {
    if (state.phase !== 'TITLE') return;
    state.phase = 'PLAYING';
    if (ui?.startOverlay) ui.startOverlay.classList.add('dismissed');
    if (typeof pointerX === 'number') {
      state.cannonTargetX = clamp(pointerX, -LANE_HALF_W, LANE_HALF_W);
    }
    SFX.unlock();
    hapticLight(state.time);
  }

  // ===== GOLDEN TITAN CHAMPION LAUNCH (SKY-DROP + 65ms HIT-STOP + SHOCKWAVE) =====
  function launchTitan(forceFree) {
    if (state.phase !== 'PLAYING') return false;
    if (!forceFree && state.titanCharge < 100) return false;

    state.titanCharge = 0;
    state.titanReadyNotified = false;
    updateTitanButtonUI();

    const meshObj = createGoldenTitanMesh();
    const spawnX = clamp(state.cannonX, -LANE_HALF_W + 2.2, LANE_HALF_W - 2.2);
    const spawnZ = CANNON_Z - 4.2;
    meshObj.root.position.set(spawnX, 26, spawnZ);
    gfx.dynamicGroup.add(meshObj.root);

    const slamDmg = 26 + (cloudState.titanPowerLv - 1) * 12;
    state.titans.push({
      x: spawnX,
      y: 26,
      z: spawnZ,
      dropping: true,
      dropTime: 0,
      landed: false,
      slamDmg,
      swingTimer: 0.45,
      swingAnim: 0,
      phase: 0,
      hp: 8 + cloudState.titanPowerLv * 2,
      meshObj,
    });

    SFX.titanDrop();
    hapticHeavy();
    pushToast('GOLDEN TITAN DESCENDS!', 'gold');
    advanceGoal('titan', 1, false);
    return true;
  }

  // ===== FORTRESS DAMAGE, SHATTER & STAGE VICTORY / DEFEAT =====
  function damageFortress(amount, hitX) {
    if (state.phase !== 'PLAYING' || state.fortress.collapsed) return;
    const dmg = Math.max(1, amount);
    state.fortress.hp = Math.max(0, state.fortress.hp - dmg);
    state.fortress.hitFlash = 0.16;
    state.fortress.shakeX = (Math.random() < 0.5 ? -1 : 1) * Math.min(0.65, 0.22 + dmg * 0.02);
    state.score += Math.round(dmg * 12);
    state.titanCharge = Math.min(100, state.titanCharge + dmg * 0.72);

    const bx = clamp(hitX !== undefined ? hitX : rand(-6, 6), -8.5, 8.5);
    spawnBricks(bx, 3.2, FORTRESS_IMPACT_Z, Math.min(8, Math.max(2, Math.round(dmg * 0.7))), 0.85);
    spawnSparks(bx, 2.8, FORTRESS_IMPACT_Z + 0.5, 0xfde047, 5, 0.9);
    SFX.brickHit();

    if (state.fortress.hp <= 0) {
      triggerFortressVictory();
    }
  }

  function triggerFortressVictory() {
    state.fortress.collapsed = true;
    state.phase = 'VICTORY_CELEB';
    state.hitStopTimer = 0.075;
    state.slowMoTimer = 0.48;
    state.celebTimer = 1.45;
    state.shake = 1.35;
    state.camPunch = 1.6;
    state.flashAlpha = 0.46;
    state.flashColor = '#fff6cc';

    const stageBonus = Math.round((130 + state.stage * 70) * (state.isBossStage ? 1.55 : 1.0));
    state.rouletteBaseLoot = Math.max(110, state.stageLoot + stageBonus);
    spawnFlyingCoinsFromWorld(0, 5.0, FORTRESS_Z + 2, stageBonus, 16);
    spawn3DCoins(0, 4.5, FORTRESS_IMPACT_Z, 26);

    // Massive 3D Brick Shatter Explosion!
    spawnBricks(-5.5, 5.5, FORTRESS_Z + 2.5, 22, 1.45);
    spawnBricks(0, 7.2, FORTRESS_Z + 2.0, 26, 1.55);
    spawnBricks(5.5, 5.5, FORTRESS_Z + 2.5, 22, 1.45);
    spawnSparks(0, 5.0, FORTRESS_IMPACT_Z, 0xfde047, 36, 1.6);
    spawnShockwave3D(0, FORTRESS_IMPACT_Z + 1.5, 13.5, '#fde047');

    SFX.victory();
    hapticHeavy();

    state.score += stageBonus * 4 + state.stage * 350;
    if (state.stage + 1 > cloudState.bestStage) cloudState.bestStage = state.stage + 1;
    if (state.score > cloudState.bestScore) cloudState.bestScore = state.score;

    advanceGoal('fortress', 1, false);
    saveCloudState();
    submitScoreToLeaderboard(state.score);
    updateHudUI();
  }

  function triggerDefenseBreach() {
    if (state.phase !== 'PLAYING' || state.shieldInvulnTimer > 0) return;
    state.shields = Math.max(0, state.shields - 1);
    state.shieldInvulnTimer = 1.45;
    state.shake = 1.0;
    state.flashAlpha = 0.42;
    state.flashColor = '#dc2626';
    spawnShockwave3D(0, DEFENSE_LINE_Z, 11.5, '#ef4444');
    SFX.shieldBreak();
    hapticHeavy();

    // Knock nearby red enemies back from defense line
    for (let i = 0; i < state.redUnits.length; i++) {
      const r = state.redUnits[i];
      if (r.z > DEFENSE_LINE_Z - 7.5) {
        r.knockVz = -14.0;
        r.z -= 2.2;
      }
    }
    for (let i = state.siegeRams.length - 1; i >= 0; i--) {
      if (state.siegeRams[i].z >= DEFENSE_LINE_Z - 1.5) {
        gfx.dynamicGroup.remove(state.siegeRams[i].meshObj.root);
        state.siegeRams.splice(i, 1);
      }
    }

    updateHudUI();
    if (state.shields <= 0) {
      state.phase = 'DEFEAT_CELEB';
      state.slowMoTimer = 0.4;
      state.celebTimer = 0.85;
      SFX.defeat();
      if (state.score > cloudState.bestScore) cloudState.bestScore = state.score;
      saveCloudState();
      submitScoreToLeaderboard(state.score);
    } else {
      pushToast(`SHIELD BREACHED · ${state.shields} LEFT`, 'danger');
    }
  }

  // ===== VICTORY ROULETTE & UPGRADE ARMORY =====
  function getRouletteMultAt(pos) {
    const idx = clamp(Math.floor(pos * ROULETTE_SEGMENTS.length), 0, ROULETTE_SEGMENTS.length - 1);
    return ROULETTE_SEGMENTS[idx];
  }

  function openVictoryModal() {
    state.phase = 'VICTORY_MODAL';
    state.rouletteActive = true;
    state.rouletteLocked = false;
    state.rouletteElapsed = 0;
    state.roulettePos = 0.1;
    state.rouletteDir = 1;
    state.rouletteLastSeg = -1;
    state.rouletteMult = getRouletteMultAt(state.roulettePos);

    if (ui) {
      ui.vicStageBadge.textContent = `STAGE ${state.stage} CLEARED`;
      ui.vicTitle.textContent = state.isBossStage ? 'Citadel cleared' : 'Fort destroyed';
      ui.vicSub.textContent = `Peak Army ${Math.max(12, state.peakSwarmPower)} · ${state.fortress.name} Fallen`;
      ui.vicLootVal.textContent = `+$${state.stageLoot.toLocaleString()}`;
      ui.vicSwarmVal.textContent = `${Math.max(12, state.peakSwarmPower)}`;
      ui.vicCashVal.textContent = `$${cloudState.cash.toLocaleString()}`;
      ui.rouletteBox.classList.remove('locked');
      ui.rouletteLockBtn.disabled = false;
      ui.rouletteLockBtn.textContent = 'LOCK BONUS';
      ui.nextRaidBtn.textContent = `Play stage ${state.stage + 1}`;
      renderArmory(ui.vicUpgradeGrid, ui.vicShieldBtn, ui.vicShopCash);
      ui.victoryOverlay.classList.remove('hidden');
    }
  }

  function lockRouletteBonus() {
    if (!state.rouletteActive || state.rouletteLocked) return;
    state.rouletteLocked = true;
    state.rouletteActive = false;
    const mult = getRouletteMultAt(state.roulettePos);
    state.rouletteMult = mult;
    const extra = Math.round(state.rouletteBaseLoot * Math.max(0.5, mult - 1));
    cloudState.cash += extra;
    state.displayCash = cloudState.cash;
    state.score += extra * 3;
    if (state.score > cloudState.bestScore) cloudState.bestScore = state.score;
    saveCloudState();
    submitScoreToLeaderboard(state.score);

    playCdnSfx('sfx_jackpot', 0.45, 100);
    SFX.buy();
    hapticHeavy();

    if (ui) {
      ui.rouletteBox.classList.add('locked');
      ui.rouletteMult.textContent = `${mult.toFixed(1)}× LOCKED · +$${extra.toLocaleString()}`;
      ui.rouletteLockBtn.disabled = true;
      ui.rouletteLockBtn.textContent = `CLAIMED ${mult.toFixed(1)}× BONUS!`;
      ui.vicCashVal.textContent = `$${cloudState.cash.toLocaleString()}`;
      renderArmory(ui.vicUpgradeGrid, ui.vicShieldBtn, ui.vicShopCash);
      updateHudUI();
    }
  }

  function openDefeatModal() {
    state.phase = 'DEFEAT_MODAL';
    const remPct = clamp(Math.ceil((state.fortress.hp / Math.max(1, state.fortress.maxHp)) * 100), 1, 100);
    if (ui) {
      ui.defStageBadge.textContent = `STAGE ${state.stage} BREACHED`;
      ui.nmHeadline.textContent = `Fort health · ${remPct}%`;
      ui.nmHpFill.style.width = `${remPct}%`;
      ui.defLootVal.textContent = `+$${state.stageLoot.toLocaleString()}`;
      ui.defSwarmVal.textContent = `${state.peakSwarmPower}`;
      ui.defCashVal.textContent = `$${cloudState.cash.toLocaleString()}`;
      renderArmory(ui.defUpgradeGrid, ui.defShieldBtn, ui.defShopCash);
      ui.defeatOverlay.classList.remove('hidden');
    }
  }

  function renderArmory(gridEl, shieldBtnEl, cashLabelEl) {
    if (!gridEl) return;
    if (cashLabelEl) cashLabelEl.textContent = `$${cloudState.cash.toLocaleString()}`;
    gridEl.innerHTML = '';

    for (let i = 0; i < UPGRADE_DEFS.length; i++) {
      const def = UPGRADE_DEFS[i];
      const lv = cloudState[def.key];
      const isMax = lv >= def.maxLv;
      const cost = isMax ? 0 : def.costs[lv - 1];
      const canAfford = !isMax && cloudState.cash >= cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `upg-card${isMax ? ' maxed' : ''}`;
      btn.disabled = isMax || !canAfford;
      btn.innerHTML = `
        <div class="upg-icon-wrap">${def.svg}</div>
        <div class="upg-name">${def.name}</div>
        <div class="upg-lv">LV ${lv}/${def.maxLv}</div>
        <div class="upg-stat">${def.desc(lv)}</div>
        <div class="upg-cost">${isMax ? 'MAXED' : '$' + cost}</div>
      `;
      btn.addEventListener('click', () => {
        if (isMax || cloudState.cash < cost) return;
        cloudState.cash -= cost;
        state.displayCash = cloudState.cash;
        cloudState[def.key] = Math.min(def.maxLv, lv + 1);
        SFX.unlock();
        SFX.buy();
        hapticMedium();
        saveCloudState();
        renderArmory(gridEl, shieldBtnEl, cashLabelEl);
        if (ui) {
          ui.vicCashVal.textContent = `$${cloudState.cash.toLocaleString()}`;
          ui.defCashVal.textContent = `$${cloudState.cash.toLocaleString()}`;
        }
        updateHudUI();
      });
      gridEl.appendChild(btn);
    }

    if (shieldBtnEl) {
      const repairCost = 110 + state.stage * 25;
      const fullOvercharge = state.shields >= MAX_OVERCHARGE_SHIELDS;
      const needsRepair = state.shields < MAX_SHIELDS;
      shieldBtnEl.disabled = fullOvercharge || cloudState.cash < repairCost;
      shieldBtnEl.innerHTML = fullOvercharge
        ? '<span>ROYAL SHIELDS OVERCHARGED (4/4)</span><span>MAX</span>'
        : `<span>${needsRepair ? 'REPAIR SHIELDS' : 'OVERCHARGE +1 SHIELD'} (${state.shields}/${MAX_OVERCHARGE_SHIELDS})</span><span>$${repairCost}</span>`;
      shieldBtnEl.onclick = () => {
        if (fullOvercharge || cloudState.cash < repairCost) return;
        cloudState.cash -= repairCost;
        state.displayCash = cloudState.cash;
        state.shields = Math.min(MAX_OVERCHARGE_SHIELDS, needsRepair ? MAX_SHIELDS : state.shields + 1);
        SFX.unlock();
        SFX.buy();
        hapticMedium();
        saveCloudState();
        renderArmory(gridEl, shieldBtnEl, cashLabelEl);
        if (ui) {
          ui.vicCashVal.textContent = `$${cloudState.cash.toLocaleString()}`;
          ui.defCashVal.textContent = `$${cloudState.cash.toLocaleString()}`;
        }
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
      if (score > 0) await window.lib?.addPlayerScoreToLeaderboard?.(Math.floor(score));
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
    ui.lbMyBest.textContent = `YOUR BEST · STAGE ${cloudState.bestStage} · SCORE ${cloudState.bestScore.toLocaleString()}`;
    ui.globalLbList.innerHTML = '';

    const entries = state.globalLeaderboard;
    const rows = (entries && entries.length > 0)
      ? entries.map((e, idx) => ({
          rank: idx + 1,
          name: e.displayName || e.username || e.playerName || `Knight ${idx + 1}`,
          score: Number(e.score || 0),
          isMe: Boolean(e.isCurrentUser),
        }))
      : [
          { name: 'Sir_Aldric', score: 18450 },
          { name: 'Lady_Rowan', score: 14200 },
          { name: 'Baron_Kai', score: 9850 },
          { name: 'YOU', score: Math.max(cloudState.bestScore, state.score), isMe: true },
        ].sort((a, b) => b.score - a.score).map((e, idx) => Object.assign({ rank: idx + 1 }, e));

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const el = document.createElement('div');
      el.className = `lb-row${r.isMe ? ' me' : ''}`;
      el.innerHTML = `<span>#${r.rank} ${r.name}</span><span>${Math.floor(r.score).toLocaleString()}</span>`;
      ui.globalLbList.appendChild(el);
    }
  }

  // ===== HUD RENDERING =====
  function renderShieldSVGs() {
    if (!ui?.shieldRack) return;
    if (hudCache.shields === state.shields) return;
    hudCache.shields = state.shields;
    const total = Math.max(MAX_SHIELDS, state.shields);
    let html = '';
    for (let i = 0; i < total; i++) {
      const active = i < state.shields;
      const isGold = i >= MAX_SHIELDS && active;
      const fill = !active ? '#d8ccb8' : (isGold ? '#f0b635' : '#2563eb');
      const stroke = !active ? '#9e8d74' : (isGold ? '#8a5209' : '#1e3a8a');
      html += `<svg class="shield-svg${active ? '' : ' broken'}" viewBox="0 0 24 28" width="20" height="23" aria-hidden="true">` +
        `<path d="M12 2L21.5 5.8v7.8c0 5.9-3.9 10.2-9.5 12.6C6.4 23.8 2.5 19.5 2.5 13.6V5.8L12 2Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>` +
        `<path d="M12 6v14M7.5 11.5h9" stroke="${active ? '#fff9e8' : '#b4a38a'}" stroke-width="1.7" stroke-linecap="round"/>` +
        `</svg>`;
    }
    ui.shieldRack.innerHTML = html;
    ui.shieldRack.classList.toggle('danger', state.shields === 1);
  }

  function updateMuteButton() {
    if (!ui?.soundOnIcon || !ui?.soundOffIcon) return;
    ui.soundOnIcon.classList.toggle('hidden', !cloudState.soundOn);
    ui.soundOffIcon.classList.toggle('hidden', cloudState.soundOn);
  }

  function updateTitanButtonUI() {
    if (!ui?.titanBtn) return;
    const pct = clamp(Math.floor(state.titanCharge), 0, 100);
    const ready = pct >= 100;
    if (pct === hudCache.titanPct && ready === hudCache.titanReady) return;
    hudCache.titanPct = pct;
    hudCache.titanReady = ready;
    ui.titanBtn.classList.toggle('ready', ready);
    ui.titanRingArc.style.strokeDashoffset = (TITAN_RING_CIRC * (1 - pct / 100)).toFixed(2);
    ui.titanTitle.textContent = 'TITAN';
    ui.titanSub.textContent = ready ? 'READY!' : `${pct}%`;
  }

  function updateHudUI() {
    if (!ui) return;
    const cashStr = `$${Math.floor(state.displayCash).toLocaleString()}`;
    if (cashStr !== hudCache.cash) { hudCache.cash = cashStr; ui.cashVal.textContent = cashStr; }
    const stageStr = `STAGE ${state.stage}`;
    if (stageStr !== hudCache.stage) { hudCache.stage = stageStr; ui.stageLbl.textContent = stageStr; }
    if (hudCache.boss !== state.isBossStage) { hudCache.boss = state.isBossStage; ui.bossTag.classList.toggle('hidden', !state.isBossStage); }

    const hpPct = clamp((state.fortress.hp / Math.max(1, state.fortress.maxHp)) * 100, 0, 100);
    const trailPct = clamp((state.fortress.displayHp / Math.max(1, state.fortress.maxHp)) * 100, 0, 100);
    const hpW = `${hpPct.toFixed(1)}%`;
    const trailW = `${trailPct.toFixed(1)}%`;
    if (hpW !== hudCache.hpW) { hudCache.hpW = hpW; ui.fortressHpFill.style.width = hpW; }
    if (trailW !== hudCache.trailW) { hudCache.trailW = trailW; ui.fortressHpTrail.style.width = trailW; }
    const hpText = state.fortress.collapsed
      ? 'Fort destroyed'
      : `${state.fortress.name} · ${Math.ceil(state.fortress.hp)}/${state.fortress.maxHp}`;
    if (hpText !== hudCache.hpText) { hudCache.hpText = hpText; ui.fortressHpText.textContent = hpText; }

    const swarmStr = `${state.activeSwarmPower}`;
    if (swarmStr !== hudCache.swarm) { hudCache.swarm = swarmStr; ui.swarmVal.textContent = swarmStr; }
    if (hudCache.rapid !== state.isHoldingFire) { hudCache.rapid = state.isHoldingFire; ui.rapidChip.classList.toggle('hidden', !state.isHoldingFire); }
    if (hudCache.fury !== state.furyBoostActive) { hudCache.fury = state.furyBoostActive; ui.furyChip.classList.toggle('hidden', !state.furyBoostActive); }

    const comboVis = state.gateCombo >= 2 && state.gateComboTimer > 0;
    if (comboVis !== hudCache.comboVis) {
      hudCache.comboVis = comboVis;
      ui.comboPill.classList.toggle('hidden', !comboVis);
    }
    if (comboVis) {
      const mega = state.gateCombo >= 5;
      if (mega !== hudCache.comboMega) { hudCache.comboMega = mega; ui.comboPill.classList.toggle('mega', mega); }
      const cTxt = `${state.gateCombo}× GATE SURGE`;
      if (cTxt !== hudCache.comboText) { hudCache.comboText = cTxt; ui.comboText.textContent = cTxt; }
    }

    renderShieldSVGs();
    updateGoalChipUI();
  }

  // ===== SIMULATION STEP =====
  function stepSimulation(rawDt) {
    const dtClamped = Math.min(rawDt, 0.05);
    state.time += dtClamped;

    // 1. Ambient world animation (always alive — torches, banners, clouds, river!)
    if (texCache.river) {
      texCache.river.offset.y = (texCache.river.offset.y + dtClamped * 0.22) % 1;
    }
    if (gfx.torchFlameInst && gfx.torches.length) {
      for (let i = 0; i < gfx.torches.length; i++) {
        const tr = gfx.torches[i];
        const f = 0.86 + Math.sin(state.time * 13.5 + tr.phase) * 0.14 + Math.cos(state.time * 21.0 + tr.phase) * 0.08;
        tr.rotY += dtClamped * 3.5;
        gfx.torchFlameInst.setMatrixAt(i, composeMat(tr.x, tr.y, tr.z, 0, tr.rotY, 0, 0.36 * f, 0.92 * (0.9 + f * 0.22), 0.36 * f));
      }
      gfx.torchFlameInst.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < gfx.banners.length; i++) {
      const b = gfx.banners[i];
      b.mesh.rotation[b.axis] = Math.sin(state.time * 3.6 + b.phase) * b.amp;
    }
    if (gfx.bridgeBannerInst && gfx.bridgeBanners.length) {
      for (let i = 0; i < gfx.bridgeBanners.length; i++) {
        const b = gfx.bridgeBanners[i];
        const rz = Math.sin(state.time * 3.6 + b.phase) * b.amp;
        gfx.bridgeBannerInst.setMatrixAt(i, composeMat(b.x, b.y, b.z, 0, 0, rz, 0.08, 2.8, 1.35));
      }
      gfx.bridgeBannerInst.instanceMatrix.needsUpdate = true;
    }
    if (gfx.cloudInst && gfx.clouds3d.length) {
      for (let i = 0; i < gfx.clouds3d.length; i++) {
        const c = gfx.clouds3d[i];
        c.x += c.speed * dtClamped;
        if (c.x > 64) c.x = -64;
        const cy = c.baseY + Math.sin(state.time * 0.65 + c.phase) * 0.45;
        const s = c.s;
        const b = i * 4;
        gfx.cloudInst.setMatrixAt(b,     composeMat(c.x, cy, c.z, 0, 0, 0, 2.2 * s, 1.25 * s, 1.6 * s));
        gfx.cloudInst.setMatrixAt(b + 1, composeMat(c.x - 1.7 * s, cy - 0.2 * s, c.z + 0.2 * s, 0, 0, 0, 1.6 * s, 1.05 * s, 1.35 * s));
        gfx.cloudInst.setMatrixAt(b + 2, composeMat(c.x + 1.75 * s, cy - 0.15 * s, c.z - 0.15 * s, 0, 0, 0, 1.75 * s, 1.12 * s, 1.4 * s));
        gfx.cloudInst.setMatrixAt(b + 3, composeMat(c.x + 0.4 * s, cy + 0.65 * s, c.z + 0.1 * s, 0, 0, 0, 1.35 * s, 0.95 * s, 1.2 * s));
      }
      gfx.cloudInst.instanceMatrix.needsUpdate = true;
    }
    if (gfx.fortressObj?.bossCrystal && state.isBossStage) {
      gfx.fortressObj.bossCrystal.rotation.y += dtClamped * 1.8;
    }

    // Victory 1.5s Near-Miss Roulette
    if (state.phase === 'VICTORY_MODAL' && state.rouletteActive && !state.rouletteLocked) {
      state.rouletteElapsed += dtClamped;
      state.roulettePos += state.rouletteDir * dtClamped * 1.48;
      if (state.roulettePos >= 0.96) { state.roulettePos = 0.96; state.rouletteDir = -1; }
      else if (state.roulettePos <= 0.04) { state.roulettePos = 0.04; state.rouletteDir = 1; }
      const seg = clamp(Math.floor(state.roulettePos * ROULETTE_SEGMENTS.length), 0, ROULETTE_SEGMENTS.length - 1);
      state.rouletteMult = ROULETTE_SEGMENTS[seg];
      if (seg !== state.rouletteLastSeg) {
        state.rouletteLastSeg = seg;
        SFX.rouletteTick(state.rouletteMult);
      }
      if (ui?.rouletteNeedle) {
        ui.rouletteNeedle.style.left = `${(state.roulettePos * 100).toFixed(1)}%`;
        ui.rouletteMult.textContent = `${state.rouletteMult.toFixed(1)}× BONUS`;
      }
      if (state.rouletteElapsed >= 1.5) lockRouletteBonus();
    }

    // Coin arrival animations & top-left cash pop
    if (state.coinPopTimer > 0) {
      state.coinPopTimer = Math.max(0, state.coinPopTimer - dtClamped);
      if (ui?.coinCounter) ui.coinCounter.classList.toggle('pop', state.coinPopTimer > 0);
    }
    for (let i = state.flyingCoins.length - 1; i >= 0; i--) {
      const c = state.flyingCoins[i];
      c.age += dtClamped;
      c.spin += dtClamped * 14;
      if (c.age >= c.dur) {
        state.displayCash = Math.min(cloudState.cash, state.displayCash + c.value);
        state.coinPopTimer = 0.14;
        if (ui?.coinCounter) ui.coinCounter.classList.add('pop');
        if (ui?.cashVal) ui.cashVal.textContent = `$${Math.floor(state.displayCash).toLocaleString()}`;
        SFX.coin();
        state.flyingCoins.splice(i, 1);
      }
    }
    if (state.flyingCoins.length === 0 && state.displayCash !== cloudState.cash) {
      state.displayCash = lerp(state.displayCash, cloudState.cash, Math.min(1, dtClamped * 12));
      if (Math.abs(state.displayCash - cloudState.cash) < 1) state.displayCash = cloudState.cash;
    }

    // Floating 2D callouts
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const p = state.popups[i];
      p.life -= dtClamped;
      p.y += p.vy * dtClamped;
      p.vy *= 0.94;
      if (p.life <= 0) state.popups.splice(i, 1);
    }

    // Hit-stop & slow-mo juice
    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dtClamped);
      return;
    }
    const timeScale = state.slowMoTimer > 0 ? 0.38 : 1.0;
    if (state.slowMoTimer > 0) state.slowMoTimer = Math.max(0, state.slowMoTimer - dtClamped);
    const dt = dtClamped * timeScale;

    state.shake = Math.max(0, state.shake - dtClamped * 3.8);
    state.camPunch = Math.max(0, state.camPunch - dtClamped * 4.2);
    state.flashAlpha = Math.max(0, state.flashAlpha - dtClamped * 1.9);

    // Update 3D bricks, sparks, coins, shockwaves even during celebration!
    step3DFx(dt);

    // Fortress collapse & flash feedback
    if (state.fortress.hitFlash > 0) {
      state.fortress.hitFlash = Math.max(0, state.fortress.hitFlash - dtClamped);
      if (gfx.fortressObj) {
        const useFlash = state.fortress.hitFlash > 0.02;
        for (let i = 0; i < gfx.fortressObj.flashMeshes.length; i++) {
          gfx.fortressObj.flashMeshes[i].material = useFlash ? MAT.crimsonBrickFlash : MAT.crimsonBrick;
        }
      }
    }
    state.fortress.shakeX *= 0.82;
    state.fortress.displayHp = lerp(state.fortress.displayHp, state.fortress.hp, Math.min(1, dtClamped * 5.5));
    if (state.fortress.collapsed && gfx.fortressObj) {
      state.fortress.collapseY = Math.min(8.5, state.fortress.collapseY + dtClamped * 9.0);
      gfx.fortressObj.keepGroup.position.y = 7.8 - state.fortress.collapseY;
      gfx.fortressObj.keepGroup.rotation.z = Math.sin(state.fortress.collapseY * 0.5) * 0.16;
    }
    if (gfx.fortressObj) {
      gfx.fortressObj.root.position.x = state.fortress.shakeX;
      for (let i = 0; i < 3; i++) {
        state.fortress.doorOpen[i] = Math.max(0, state.fortress.doorOpen[i] - dtClamped * 1.4);
        const openAng = state.fortress.doorOpen[i] * 1.38;
        const d = gfx.fortressObj.doors[i];
        d.leftPivot.rotation.y = -openAng;
        d.rightPivot.rotation.y = openAng;
        d.portalGlow.material.emissiveIntensity = 0.55 + state.fortress.doorOpen[i] * 1.8;
      }
    }

    // Celebrate timers before popping Victory/Defeat card
    if (state.phase === 'VICTORY_CELEB') {
      state.celebTimer -= dtClamped;
      if (state.celebTimer <= 0) openVictoryModal();
      syncAllInstancedMeshes();
      return;
    }
    if (state.phase === 'DEFEAT_CELEB') {
      state.celebTimer -= dtClamped;
      if (state.celebTimer <= 0) openDefeatModal();
      syncAllInstancedMeshes();
      return;
    }

    // Title preview idle animation
    if (state.phase === 'TITLE') {
      state.cannonTargetX = Math.sin(state.time * 0.9) * 4.5;
      stepCannonVisual(dt);
      stepGatesAndBarriers(dt);
      for (let i = 0; i < state.blueUnits.length; i++) {
        const u = state.blueUnits[i];
        u.phase += dt * 11;
        u.z += u.vz * dt * 0.45;
        if (u.z < -15) u.z = 14.5;
      }
      for (let i = 0; i < state.redUnits.length; i++) {
        const r = state.redUnits[i];
        r.phase += dt * 9;
        r.z += r.vz * dt * 0.35;
        if (r.z > 6) r.z = -17.5;
      }
      syncAllInstancedMeshes();
      return;
    }

    if (state.phase !== 'PLAYING') {
      syncAllInstancedMeshes();
      return;
    }

    // ===== ACTIVE COMBAT SIMULATION =====
    state.stageTime += dt;
    if (state.shieldInvulnTimer > 0) state.shieldInvulnTimer = Math.max(0, state.shieldInvulnTimer - dt);
    if (state.goalFlashTimer > 0) state.goalFlashTimer = Math.max(0, state.goalFlashTimer - dt);
    if (state.gateComboTimer > 0) {
      state.gateComboTimer -= dt;
      if (state.gateComboTimer <= 0) state.gateCombo = 0;
    }

    // Keyboard horizontal steering
    const keyMove = (state.keys.ArrowRight || state.keys.KeyD ? 1 : 0) - (state.keys.ArrowLeft || state.keys.KeyA ? 1 : 0);
    if (keyMove !== 0) {
      state.cannonTargetX = clamp(state.cannonTargetX + keyMove * 16.5 * dt, -LANE_HALF_W, LANE_HALF_W);
    }

    stepCannonVisual(dt);
    stepCannonFiring(dt);
    stepGatesAndBarriers(dt);
    stepFortressWaves(dt);
    stepBlueUnits(dt);
    stepRedUnitsAndClashes(dt);
    stepSiegeRams(dt);
    stepGoldenTitans(dt);

    // Track live army power
    let totalBluePower = 0;
    for (let i = 0; i < state.blueUnits.length; i++) totalBluePower += state.blueUnits[i].power;
    state.activeSwarmPower = totalBluePower;
    if (totalBluePower > state.peakSwarmPower) state.peakSwarmPower = totalBluePower;

    // Titan ready notification
    if (state.titanCharge >= 100 && !state.titanReadyNotified) {
      state.titanReadyNotified = true;
      pushToast('GOLDEN TITAN READY!', 'gold');
      hapticMedium();
    }

    state.hudAccum += dtClamped;
    if (state.hudAccum >= 0.08) {
      state.hudAccum = 0;
      updateHudUI();
      updateTitanButtonUI();
    }

    syncAllInstancedMeshes();
  }

  function stepCannonVisual(dt) {
    const prevX = state.cannonX;
    state.cannonX = lerp(state.cannonX, state.cannonTargetX, Math.min(1, dt * 16));
    const dx = state.cannonX - prevX;
    state.cannonWheelRot += dx * 1.1;
    state.cannonRecoil = Math.max(0, state.cannonRecoil - dt * 5.2);
    state.muzzleFlashTimer = Math.max(0, state.muzzleFlashTimer - dt);

    if (gfx.cannonObj) {
      gfx.cannonObj.root.position.x = state.cannonX;
      gfx.cannonObj.barrelGroup.position.z = 0.15 + state.cannonRecoil * 0.72;
      gfx.cannonObj.barrelGroup.rotation.x = state.cannonRecoil * 0.08;
      for (let i = 0; i < gfx.cannonObj.wheels.length; i++) {
        gfx.cannonObj.wheels[i].rotation.z = -state.cannonWheelRot;
      }
      const glowMult = (state.isHoldingFire ? 2.15 : 1.35) + (state.furyBoostActive ? 0.7 : 0);
      gfx.cannonObj.ringMat.emissiveIntensity = glowMult + Math.sin(state.time * 8) * 0.22;
      gfx.cannonObj.muzzleFlash.visible = state.muzzleFlashTimer > 0;
      if (state.muzzleFlashTimer > 0) {
        gfx.cannonObj.muzzleFlash.rotation.z = state.time * 32;
        const ms = 0.7 + state.muzzleFlashTimer * 7.5;
        gfx.cannonObj.muzzleFlash.scale.setScalar(ms);
      }
      gfx.cannonObj.aimLine.visible = state.phase === 'PLAYING' || state.phase === 'TITLE';
    }
  }

  function stepCannonFiring(dt) {
    const cfg = getCfg();
    const baseRate = 4.2 + (cloudState.fireRateLv - 1) * 1.1;
    const rapidMult = state.isHoldingFire ? 1.82 : 1.0;
    const furyMult = state.furyBoostActive ? 1.25 : 1.0;
    const rate = baseRate * rapidMult * furyMult * clamp(cfg.fireRateMultiplier, 0.6, 2.0);

    state.fireAccum += dt * rate;
    while (state.fireAccum >= 1) {
      state.fireAccum -= 1;
      state.shotCounter++;
      const isSuper = (state.shotCounter % 7 === 0) || (state.furyBoostActive && state.shotCounter % 4 === 0);
      addBlueKnight(state.cannonX + rand(-0.4, 0.4), CANNON_Z - 2.35, isSuper ? 5 : 1, isSuper, 0);
      state.cannonRecoil = 1.0;
      state.muzzleFlashTimer = 0.065;
      spawnSparks(state.cannonX, 2.1, CANNON_Z - 2.6, isSuper ? 0xfde047 : 0x7dd3fc, 2, 0.65);
      SFX.cannon(isSuper);
    }
  }

  function stepGatesAndBarriers(dt) {
    for (let i = 0; i < state.gates.length; i++) {
      const g = state.gates[i];
      if (g.broken) continue;
      if (g.vx !== 0) {
        g.x += g.vx * dt;
        if (g.x < g.minX) { g.x = g.minX; g.vx = Math.abs(g.vx); }
        else if (g.x > g.maxX) { g.x = g.maxX; g.vx = -Math.abs(g.vx); }
      }
      if (g.cooldown > 0) g.cooldown = Math.max(0, g.cooldown - dt);
      if (g.flash > 0) g.flash = Math.max(0, g.flash - dt * 3.8);
      if (g.bounce > 0) g.bounce = Math.max(0, g.bounce - dt * 6.0);

      if (g.meshObj) {
        g.meshObj.root.position.x = g.x;
        const s = 1 + g.bounce * 0.16;
        g.meshObj.root.scale.set(s, 1 + g.bounce * 0.12, 1);
        g.meshObj.curtainMat.uniforms.uTime.value = state.time;
        g.meshObj.curtainMat.uniforms.uFlash.value = g.flash;
        const lbl = getGateLabel(g);
        if (lbl !== g.meshObj.lastLabel) {
          g.meshObj.lastLabel = lbl;
          g.meshObj.signMat.map = getGateSignTexture(lbl, g.meshObj.style);
          g.meshObj.signMat.needsUpdate = true;
        }
      }
    }

    for (let i = 0; i < state.barriers.length; i++) {
      const b = state.barriers[i];
      if (b.vx !== 0) {
        b.x += b.vx * dt;
        if (b.x < b.minX) { b.x = b.minX; b.vx = Math.abs(b.vx); }
        else if (b.x > b.maxX) { b.x = b.maxX; b.vx = -Math.abs(b.vx); }
      }
      if (b.meshObj) b.meshObj.root.position.x = b.x;
    }
  }

  function stepFortressWaves(dt) {
    const f = state.fortress;
    if (f.collapsed) return;
    f.waveTimer -= dt;
    if (f.waveTimer <= 0) {
      f.waveCount++;
      const doorIdx = f.waveCount % 3;
      const doorX = [-5.3, 0, 5.3][doorIdx];
      f.doorOpen[doorIdx] = 1.0;

      const count = Math.min(12, 4 + Math.floor(state.stage * 1.15) + (state.isBossStage ? 2 : 0));
      const bruteChance = state.stage === 1 ? 0.08 : Math.min(0.42, 0.16 + state.stage * 0.045);
      for (let i = 0; i < count; i++) {
        const isBrute = (i === 0 && state.stage >= 2) || Math.random() < bruteChance;
        spawnRedEnemy(doorX + rand(-1.9, 1.9), FORTRESS_IMPACT_Z + rand(0.4, 2.2), isBrute ? 'brute' : 'footman');
      }

      const cadence = Math.max(2.1, (state.stage === 1 ? 4.3 : 3.55) - state.stage * 0.14);
      f.waveTimer = cadence / clamp(getCfg().enemyWaveSpeed, 0.6, 1.6);
    }

    if (state.stage >= 2) {
      f.ramTimer -= dt;
      if (f.ramTimer <= 0) {
        f.doorOpen[1] = 1.0;
        spawnSiegeRam(rand(-4.5, 4.5), FORTRESS_IMPACT_Z + 1.4);
        f.ramTimer = state.isBossStage ? 11.5 : 15.0;
      }
    }
  }

  function stepBlueUnits(dt) {
    for (let i = state.blueUnits.length - 1; i >= 0; i--) {
      const u = state.blueUnits[i];
      u.phase += dt * 13.5;
      if (u.swing > 0) u.swing = Math.max(0, u.swing - dt * 5);

      const prevZ = u.z;
      u.x += u.vx * dt;
      u.z += u.vz * dt;

      // Gentle center funnel near fortress so flank knights crash straight into keep!
      if (u.z < -12) u.vx += (-u.x * 0.55) * dt;
      u.vx *= 0.96;

      if (u.x < -LANE_HALF_W + 0.45) { u.x = -LANE_HALF_W + 0.45; u.vx = Math.abs(u.vx) + 0.5; }
      else if (u.x > LANE_HALF_W - 0.45) { u.x = LANE_HALF_W - 0.45; u.vx = -Math.abs(u.vx) - 0.5; }

      // Barrier deflection / spike damage
      let diedOnBarrier = false;
      for (let bIdx = 0; bIdx < state.barriers.length; bIdx++) {
        const b = state.barriers[bIdx];
        if (Math.abs(u.z - b.z) < 0.95 && Math.abs(u.x - b.x) < b.w * 0.5 + 0.35) {
          if (b.spiked) {
            u.power -= 1;
            spawnSparks(u.x, 0.9, u.z, 0xef4444, 3, 0.7);
            if (u.power <= 0) { diedOnBarrier = true; break; }
          }
          u.z = b.z + 1.02;
          u.vx = (u.x < b.x ? -5.8 : 5.8);
        }
      }
      if (diedOnBarrier) {
        state.blueUnits.splice(i, 1);
        continue;
      }

      // Holographic Gate Crossing Check
      let unitConsumed = false;
      for (let gIdx = 0; gIdx < state.gates.length; gIdx++) {
        const g = state.gates[gIdx];
        if (g.broken || (u.passedMask & g.bit)) continue;
        if (prevZ >= g.z && u.z <= g.z && Math.abs(u.x - g.x) <= g.w * 0.5 - 0.15) {
          u.passedMask |= g.bit;
          g.flash = 1.0;
          g.bounce = 1.0;

          if (g.kind === 'mult') {
            const added = u.power * (g.value - 1);
            spawnBluePowerBurst(u.x, g.z - 0.4, added, u.passedMask);
            state.gateCombo = Math.min(12, state.gateCombo + 1);
            state.gateComboTimer = 2.6;
            state.titanCharge = Math.min(100, state.titanCharge + Math.min(5.5, 0.65 + added * 0.14));
            spawnSparks(u.x, 1.8, g.z, g.value >= 5 ? 0xfde047 : 0x38bdf8, 4, 0.9);
            SFX.gateGood(state.gateCombo);
            hapticLight(state.time);
            advanceGoal('multiply', added, false);
            advanceGoal('combo', state.gateCombo, true);
            if (g.cooldown <= 0) {
              g.cooldown = 0.55;
              spawnWorldPopup(g.x, 4.1, g.z, `×${g.value} SURGE!`, g.value >= 5 ? '#fde047' : '#bae6fd', g.value >= 5 ? 1.25 : 1.0);
            }
          } else if (g.kind === 'add') {
            if (g.cooldown <= 0) {
              g.cooldown = 0.95;
              spawnBluePowerBurst(g.x, g.z - 0.45, g.value, u.passedMask);
              state.gateCombo = Math.min(12, state.gateCombo + 1);
              state.gateComboTimer = 2.6;
              state.titanCharge = Math.min(100, state.titanCharge + 4.8);
              spawnSparks(g.x, 1.9, g.z, 0x34d399, 8, 1.0);
              spawnWorldPopup(g.x, 4.1, g.z, `+${g.value} KNIGHTS!`, '#6ee7b7', 1.15);
              SFX.gateGood(state.gateCombo);
              hapticLight(state.time);
              advanceGoal('multiply', g.value, false);
              advanceGoal('combo', state.gateCombo, true);
            }
          } else if (g.kind === 'minus') {
            const absorb = Math.min(g.remaining, u.power);
            g.remaining -= absorb;
            u.power -= absorb;
            spawnSparks(u.x, 1.5, g.z, 0xef4444, 4, 0.85);
            SFX.gateBad();
            if (g.remaining <= 0) {
              g.broken = true;
              if (g.meshObj) g.meshObj.root.visible = false;
              spawnSparks(g.x, 2.0, g.z, 0xfde047, 16, 1.25);
              spawnWorldPopup(g.x, 3.8, g.z, 'BARRIER SHATTERED!', '#fde047', 1.15);
              spawnFlyingCoinsFromWorld(g.x, 2.2, g.z, 45, 5);
              hapticMedium();
            }
            if (u.power <= 0) { unitConsumed = true; break; }
          } else if (g.kind === 'div') {
            if (u.power > 1) {
              u.power = Math.max(1, Math.floor(u.power / g.value));
              if (u.power < 5) u.isSuper = false;
            } else if (Math.random() < 0.5) {
              unitConsumed = true;
            }
            spawnSparks(u.x, 1.5, g.z, 0xf87171, 3, 0.8);
            SFX.gateBad();
            if (unitConsumed) break;
          }
        }
      }
      if (unitConsumed) {
        state.blueUnits.splice(i, 1);
        continue;
      }

      // Fortress Impact!
      if (u.z <= FORTRESS_IMPACT_Z) {
        const dmg = u.power * (state.furyBoostActive ? 1.25 : 1.0);
        damageFortress(dmg, u.x);
        if (Math.random() < 0.35 || u.isSuper) {
          spawnFlyingCoinsFromWorld(u.x, 2.2, FORTRESS_IMPACT_Z, Math.max(4, u.power * 3), 2);
        }
        state.blueUnits.splice(i, 1);
      }
    }
  }

  function stepRedUnitsAndClashes(dt) {
    // Clear spatial hash buckets
    for (let i = 0; i < redHash.length; i++) redHash[i].length = 0;

    // Move Red Rivals & populate spatial hash
    for (let i = state.redUnits.length - 1; i >= 0; i--) {
      const r = state.redUnits[i];
      r.phase += dt * (r.kind === 'brute' ? 8.5 : 12.0);
      if (r.hitFlash > 0) r.hitFlash = Math.max(0, r.hitFlash - dt * 5);

      if (Math.abs(r.knockVz) > 0.1) {
        r.z += r.knockVz * dt;
        r.knockVz *= 0.84;
      } else {
        r.z += r.vz * dt;
      }
      r.x = clamp(r.x + r.vx * dt, -LANE_HALF_W + 0.5, LANE_HALF_W - 0.5);
      r.vx *= 0.97;

      // Breach player defense line!
      if (r.z >= DEFENSE_LINE_Z) {
        state.redUnits.splice(i, 1);
        triggerDefenseBreach();
        continue;
      }
      if (r.z < FORTRESS_IMPACT_Z - 1.5) r.z = FORTRESS_IMPACT_Z - 1.5;

      redHash[hashIdxFor(r.x, r.z)].push(i);
    }

    // Resolve Blue vs Red Clashes via spatial hash
    for (let bIdx = state.blueUnits.length - 1; bIdx >= 0; bIdx--) {
      const b = state.blueUnits[bIdx];
      const cell = hashIdxFor(b.x, b.z);
      const cx = cell % HASH_COLS;
      const cz = (cell / HASH_COLS) | 0;
      const hitRad = b.isSuper ? 1.45 : 1.05;
      const hitRadSq = hitRad * hitRad;

      outer:
      for (let dz = -1; dz <= 1; dz++) {
        const nz = cz + dz;
        if (nz < 0 || nz >= HASH_ROWS) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx;
          if (nx < 0 || nx >= HASH_COLS) continue;
          const bucket = redHash[nz * HASH_COLS + nx];
          for (let k = 0; k < bucket.length; k++) {
            const rIdx = bucket[k];
            const r = state.redUnits[rIdx];
            if (!r || r.hp <= 0) continue;
            const ddx = b.x - r.x;
            const ddz = b.z - r.z;
            if (ddx * ddx + ddz * ddz <= hitRadSq) {
              const trade = Math.min(b.power, r.hp);
              b.power -= trade;
              r.hp -= trade;
              b.swing = 1.0;
              r.hitFlash = 1.0;
              r.knockVz = -3.8;
              spawnSparks((b.x + r.x) * 0.5, 1.0, (b.z + r.z) * 0.5, 0xfff3b0, 3, 0.75);
              SFX.clash();
              if (r.hp <= 0) {
                state.titanCharge = Math.min(100, state.titanCharge + (r.kind === 'brute' ? 4.2 : 1.35));
                state.score += r.kind === 'brute' ? 40 : 12;
                if (r.kind === 'brute') {
                  spawnFlyingCoinsFromWorld(r.x, 1.5, r.z, 22, 4);
                } else if (Math.random() < 0.25) {
                  spawnFlyingCoinsFromWorld(r.x, 1.2, r.z, 7, 2);
                }
              }
              if (b.power <= 0) break outer;
              if (b.power < 5) b.isSuper = false;
            }
          }
        }
      }
      if (b.power <= 0) state.blueUnits.splice(bIdx, 1);
    }

    // Remove defeated Red Rivals
    for (let i = state.redUnits.length - 1; i >= 0; i--) {
      if (state.redUnits[i].hp <= 0) state.redUnits.splice(i, 1);
    }
  }

  function stepSiegeRams(dt) {
    for (let i = state.siegeRams.length - 1; i >= 0; i--) {
      const ram = state.siegeRams[i];
      ram.z += ram.vz * dt;
      ram.wheelRot += ram.vz * dt * 1.4;
      ram.ramPhase += dt * 4.5;
      if (ram.hitFlash > 0) ram.hitFlash = Math.max(0, ram.hitFlash - dt * 5);

      ram.meshObj.root.position.set(ram.x, 0, ram.z);
      ram.meshObj.ramLog.position.z = 0.15 + Math.sin(ram.ramPhase) * 0.45;
      for (let w = 0; w < ram.meshObj.wheels.length; w++) {
        ram.meshObj.wheels[w].rotation.x = ram.wheelRot;
      }

      // Blue Knights crash into Siege Ram
      for (let bIdx = state.blueUnits.length - 1; bIdx >= 0; bIdx--) {
        const b = state.blueUnits[bIdx];
        if (Math.abs(b.x - ram.x) < 2.1 && Math.abs(b.z - ram.z) < 2.4) {
          const trade = Math.min(b.power, ram.hp);
          ram.hp -= trade;
          b.power -= trade;
          ram.hitFlash = 1.0;
          spawnSparks(b.x, 1.4, b.z, 0xfde047, 4, 0.9);
          SFX.clash();
          if (b.power <= 0) state.blueUnits.splice(bIdx, 1);
          if (ram.hp <= 0) break;
        }
      }

      if (ram.hp <= 0) {
        spawnBricks(ram.x, 1.5, ram.z, 10, 0.9);
        spawnSparks(ram.x, 1.8, ram.z, 0xfde047, 16, 1.3);
        spawnFlyingCoinsFromWorld(ram.x, 2.0, ram.z, 90, 8);
        spawnWorldPopup(ram.x, 3.2, ram.z, 'RAM CRUSHED! +$90', '#fde047', 1.2);
        state.titanCharge = Math.min(100, state.titanCharge + 14);
        gfx.dynamicGroup.remove(ram.meshObj.root);
        state.siegeRams.splice(i, 1);
        hapticMedium();
        continue;
      }

      if (ram.z >= DEFENSE_LINE_Z - 0.8) {
        triggerDefenseBreach();
      }
    }
  }

  function stepGoldenTitans(dt) {
    for (let i = state.titans.length - 1; i >= 0; i--) {
      const t = state.titans[i];
      const m = t.meshObj;

      if (t.dropping) {
        t.dropTime += dt;
        const frac = clamp(t.dropTime / 0.24, 0, 1);
        t.y = lerp(26, 0, frac * frac);
        m.root.position.set(t.x, t.y, t.z);
        m.rightArm.rotation.x = -1.6 + frac * 0.9;
        if (frac >= 1) {
          t.dropping = false;
          t.landed = true;
          t.y = 0;
          state.hitStopTimer = 0.065; // 65ms crisp impact hit-stop!
          state.shake = 1.25;
          state.camPunch = 1.5;
          state.flashAlpha = 0.36;
          state.flashColor = '#fff3b0';
          spawnShockwave3D(t.x, t.z, 10.5, '#fde047');
          spawnSparks(t.x, 1.2, t.z, 0xfde047, 26, 1.5);
          spawnWorldPopup(t.x, 4.8, t.z, 'TITAN SLAM!', '#fde047', 1.35);
          hapticHeavy();

          // Blast all nearby red rivals skyward!
          for (let rIdx = state.redUnits.length - 1; rIdx >= 0; rIdx--) {
            const r = state.redUnits[rIdx];
            const dist = Math.hypot(r.x - t.x, r.z - t.z);
            if (dist < 9.0) {
              spawnSparks(r.x, 1.2, r.z, 0xfde047, 4, 1.2);
              state.redUnits.splice(rIdx, 1);
              state.score += 25;
            }
          }
        }
        continue;
      }

      // March relentlessly toward Crimson Fortress
      t.phase += dt * 7.2;
      t.z -= 6.8 * dt;
      t.x = lerp(t.x, 0, Math.min(1, dt * 0.95));

      // Warhammer smash animation
      t.swingTimer -= dt;
      if (t.swingTimer <= 0) {
        t.swingTimer = 0.72;
        t.swingAnim = 1.0;
        SFX.titanSwing();
        spawnShockwave3D(t.x, t.z - 2.0, 5.8, '#fde047');
        spawnSparks(t.x, 1.2, t.z - 2.2, 0xfde047, 12, 1.15);
      }
      if (t.swingAnim > 0) t.swingAnim = Math.max(0, t.swingAnim - dt * 2.8);

      // Articulated limb stride + warhammer slam
      m.root.position.set(t.x, Math.abs(Math.sin(t.phase)) * 0.36, t.z);
      m.leftLeg.rotation.x = Math.sin(t.phase) * 0.52;
      m.rightLeg.rotation.x = -Math.sin(t.phase) * 0.52;
      m.torso.rotation.y = Math.sin(t.phase) * 0.14;
      m.cape.rotation.x = 0.18 + Math.sin(t.phase * 1.4) * 0.12;
      m.rightArm.rotation.x = t.swingAnim > 0
        ? lerp(-1.55, 1.15, 1 - t.swingAnim)
        : Math.sin(t.phase) * 0.32 - 0.25;
      m.aura.rotation.y += dt * 2.4;

      // Crush red enemies & siege rams in warhammer arc!
      for (let rIdx = state.redUnits.length - 1; rIdx >= 0; rIdx--) {
        const r = state.redUnits[rIdx];
        if (Math.hypot(r.x - t.x, r.z - t.z) < 3.6) {
          spawnSparks(r.x, 1.4, r.z, 0xfde047, 5, 1.25);
          state.redUnits.splice(rIdx, 1);
          state.score += 30;
        }
      }
      for (let ramIdx = state.siegeRams.length - 1; ramIdx >= 0; ramIdx--) {
        const ram = state.siegeRams[ramIdx];
        if (Math.hypot(ram.x - t.x, ram.z - t.z) < 4.2) {
          spawnBricks(ram.x, 1.5, ram.z, 12, 1.2);
          spawnFlyingCoinsFromWorld(ram.x, 2.0, ram.z, 95, 8);
          gfx.dynamicGroup.remove(ram.meshObj.root);
          state.siegeRams.splice(ramIdx, 1);
        }
      }

      // Colossal Warhammer Smash into Crimson Fortress!
      if (t.z <= FORTRESS_IMPACT_Z + 1.8) {
        state.hitStopTimer = 0.055;
        state.shake = 1.25;
        damageFortress(t.slamDmg, t.x);
        spawnBricks(t.x, 4.5, FORTRESS_IMPACT_Z, 18, 1.35);
        spawnShockwave3D(t.x, FORTRESS_IMPACT_Z + 1.2, 10.5, '#fde047');
        spawnWorldPopup(t.x, 5.5, FORTRESS_IMPACT_Z, `-${t.slamDmg} TITAN SMASH!`, '#fde047', 1.4);
        spawnFlyingCoinsFromWorld(t.x, 3.5, FORTRESS_IMPACT_Z, 75, 8);
        hapticHeavy();
        gfx.dynamicGroup.remove(m.root);
        state.titans.splice(i, 1);
      }
    }
  }

  function step3DFx(dt) {
    // 3D Tumbling Fortress Bricks with gravity & bridge bounce!
    for (let i = state.bricks.length - 1; i >= 0; i--) {
      const b = state.bricks[i];
      b.life -= dt;
      b.vy -= 30.0 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.rx += b.vrx * dt;
      b.ry += b.vry * dt;
      b.rz += b.vrz * dt;
      if (b.y < b.sy * 0.5 && Math.abs(b.x) < BRIDGE_HALF_W && b.z > -26 && b.z < 24) {
        b.y = b.sy * 0.5;
        b.vy = Math.abs(b.vy) * 0.42;
        b.vx *= 0.72;
        b.vz *= 0.72;
        b.vrx *= 0.7;
        b.vry *= 0.7;
        b.vrz *= 0.7;
      }
      if (b.life <= 0 || b.y < -18) state.bricks.splice(i, 1);
    }

    // 3D Sparks
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const s = state.sparks[i];
      s.life -= dt;
      s.vy -= 22.0 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.life <= 0) state.sparks.splice(i, 1);
    }

    // 3D Spinning Gold Coins
    for (let i = state.coins3d.length - 1; i >= 0; i--) {
      const c = state.coins3d[i];
      c.life -= dt;
      c.vy -= 24.0 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.rotY += dt * 10;
      if (c.y < 0.4) { c.y = 0.4; c.vy = Math.abs(c.vy) * 0.48; }
      if (c.life <= 0) state.coins3d.splice(i, 1);
    }

    // Expanding XZ Golden/Crimson Shockwaves (strictly spin rotation.y!)
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.life -= dt;
      const frac = 1 - clamp(sw.life / sw.maxLife, 0, 1);
      const r = lerp(0.8, sw.maxR, 1 - Math.pow(1 - frac, 3));
      sw.mesh.scale.set(r, 1, r);
      sw.mesh.rotation.y += dt * 2.5;
      sw.mat.opacity = (1 - frac) * 0.9;
      if (sw.life <= 0) {
        gfx.fx3dGroup.remove(sw.mesh);
        sw.mat.dispose();
        state.shockwaves.splice(i, 1);
      }
    }
  }

  // ===== SYNC ALL ARTICULATED INSTANCED MESHES =====
  function composeMat(px, py, pz, rx, ry, rz, sx, sy, sz) {
    gfx.tmpPos.set(px, py, pz);
    gfx.tmpEuler.set(rx, ry, rz);
    gfx.tmpQuat.setFromEuler(gfx.tmpEuler);
    gfx.tmpScale.set(sx, sy, sz);
    gfx.tmpObj.compose(gfx.tmpPos, gfx.tmpQuat, gfx.tmpScale);
    return gfx.tmpObj;
  }

  function syncAllInstancedMeshes() {
    if (!gfx.blueInst) return;

    // 1. Articulated Blue Knights + Oversized Glowing 5× Super Knights w/ Golden Capes
    const bi = gfx.blueInst;
    const bCount = Math.min(state.blueUnits.length, MAX_VIS_BLUE);
    let capeCount = 0;
    for (let i = 0; i < bCount; i++) {
      const u = state.blueUnits[i];
      const sc = u.isSuper ? 1.46 : 0.96;
      const hop = Math.abs(Math.sin(u.phase)) * 0.34 * sc;
      const waddle = Math.sin(u.phase) * 0.14;
      const y = hop;

      bi.ao.setMatrixAt(i, composeMat(u.x, 0.04, u.z, 0, 0, 0, 1.35 * sc, 1, 1.35 * sc));

      bi.body.setMatrixAt(i, composeMat(u.x, y + 0.56 * sc, u.z, 0, 0, waddle, 0.42 * sc, 0.96 * sc, 0.42 * sc));
      bi.body.setColorAt(i, gfx.tmpColor.setHex(u.isSuper ? 0x1d4ed8 : 0x2563eb));

      bi.helm.setMatrixAt(i, composeMat(u.x, y + 1.24 * sc, u.z, 0, 0, waddle * 0.7, 0.40 * sc, 0.40 * sc, 0.40 * sc));
      bi.helm.setColorAt(i, gfx.tmpColor.setHex(u.isSuper ? 0xf6c33c : 0xdbe4f0));

      bi.visor.setMatrixAt(i, composeMat(u.x, y + 1.22 * sc, u.z - 0.30 * sc, 0, 0, waddle * 0.7, 0.46 * sc, 0.14 * sc, 0.18 * sc));

      bi.plume.setMatrixAt(i, composeMat(u.x, y + 1.66 * sc, u.z + 0.06 * sc, -0.22, 0, waddle * 0.7, 0.13 * sc, 0.34 * sc, 0.48 * sc));
      bi.plume.setColorAt(i, gfx.tmpColor.setHex(u.isSuper ? 0xfde047 : 0x38bdf8));

      bi.shield.setMatrixAt(i, composeMat(u.x - 0.42 * sc, y + 0.64 * sc, u.z - 0.18 * sc, 0, 0.25, waddle, 0.14 * sc, 0.68 * sc, 0.56 * sc));
      bi.shield.setColorAt(i, gfx.tmpColor.setHex(u.isSuper ? 0xf59e0b : 0x1d4ed8));

      const swRot = -0.35 - u.swing * 1.15 - Math.sin(u.phase) * 0.28;
      bi.sword.setMatrixAt(i, composeMat(u.x + 0.44 * sc, y + 0.78 * sc, u.z - 0.24 * sc, swRot, 0, waddle, 0.10 * sc, 0.92 * sc, 0.12 * sc));

      if (u.isSuper) {
        const flutter = 0.22 + Math.sin(u.phase * 1.2) * 0.12;
        bi.cape.setMatrixAt(capeCount++, composeMat(u.x, y + 0.66 * sc, u.z + 0.38 * sc, flutter, 0, waddle * 0.5, 0.74 * sc, 1.05 * sc, 0.09 * sc));
      }
    }
    bi.ao.count = bCount;
    bi.body.count = bCount;
    bi.helm.count = bCount;
    bi.visor.count = bCount;
    bi.plume.count = bCount;
    bi.shield.count = bCount;
    bi.sword.count = bCount;
    bi.cape.count = capeCount;
    bi.ao.instanceMatrix.needsUpdate = true;
    bi.body.instanceMatrix.needsUpdate = true;
    bi.helm.instanceMatrix.needsUpdate = true;
    bi.visor.instanceMatrix.needsUpdate = true;
    bi.plume.instanceMatrix.needsUpdate = true;
    bi.shield.instanceMatrix.needsUpdate = true;
    bi.sword.instanceMatrix.needsUpdate = true;
    bi.cape.instanceMatrix.needsUpdate = true;
    if (bi.body.instanceColor) bi.body.instanceColor.needsUpdate = true;
    if (bi.helm.instanceColor) bi.helm.instanceColor.needsUpdate = true;
    if (bi.plume.instanceColor) bi.plume.instanceColor.needsUpdate = true;
    if (bi.shield.instanceColor) bi.shield.instanceColor.needsUpdate = true;

    // 2. Articulated Red Rivals (Crimson Footmen + Larger 4-HP Dark Steel Brutes)
    const ri = gfx.redInst;
    const rCount = Math.min(state.redUnits.length, MAX_VIS_RED);
    let pauldronCount = 0;
    for (let i = 0; i < rCount; i++) {
      const r = state.redUnits[i];
      const isBrute = r.kind === 'brute';
      const sc = isBrute ? 1.50 : 0.98;
      const hop = Math.abs(Math.sin(r.phase)) * (isBrute ? 0.22 : 0.32) * sc;
      const waddle = Math.sin(r.phase) * 0.14;
      const y = hop;
      const flash = r.hitFlash > 0.25;

      ri.ao.setMatrixAt(i, composeMat(r.x, 0.04, r.z, 0, 0, 0, 1.4 * sc, 1, 1.4 * sc));

      ri.body.setMatrixAt(i, composeMat(r.x, y + 0.58 * sc, r.z, 0, 0, waddle, 0.46 * sc, 0.98 * sc, 0.46 * sc));
      ri.body.setColorAt(i, gfx.tmpColor.setHex(flash ? 0xfff5e0 : (isBrute ? 0x2c3442 : 0xdc2626)));

      ri.helm.setMatrixAt(i, composeMat(r.x, y + 1.24 * sc, r.z, 0, 0, waddle * 0.7, 0.42 * sc, 0.40 * sc, 0.42 * sc));
      ri.helm.setColorAt(i, gfx.tmpColor.setHex(flash ? 0xfff5e0 : (isBrute ? 0x1f2937 : 0x991b1b)));

      ri.spike.setMatrixAt(i, composeMat(r.x, y + 1.72 * sc, r.z, 0, 0, waddle * 0.7, 0.16 * sc, 0.48 * sc, 0.16 * sc));

      const axeSwing = 0.35 + Math.sin(r.phase) * 0.35;
      ri.axe.setMatrixAt(i, composeMat(r.x - 0.46 * sc, y + 0.78 * sc, r.z + 0.25 * sc, axeSwing, 0, waddle, 0.14 * sc, 0.96 * sc, 0.24 * sc));
      ri.buckler.setMatrixAt(i, composeMat(r.x + 0.44 * sc, y + 0.65 * sc, r.z + 0.22 * sc, Math.PI * 0.5, 0, waddle, 0.34 * sc, 0.12 * sc, 0.34 * sc));

      if (isBrute) {
        ri.pauldron.setMatrixAt(pauldronCount++, composeMat(r.x, y + 1.0 * sc, r.z, 0, 0, waddle, 1.26 * sc, 0.32 * sc, 0.66 * sc));
      }
    }
    ri.ao.count = rCount;
    ri.body.count = rCount;
    ri.helm.count = rCount;
    ri.spike.count = rCount;
    ri.axe.count = rCount;
    ri.buckler.count = rCount;
    ri.pauldron.count = pauldronCount;
    ri.ao.instanceMatrix.needsUpdate = true;
    ri.body.instanceMatrix.needsUpdate = true;
    ri.helm.instanceMatrix.needsUpdate = true;
    ri.spike.instanceMatrix.needsUpdate = true;
    ri.axe.instanceMatrix.needsUpdate = true;
    ri.buckler.instanceMatrix.needsUpdate = true;
    ri.pauldron.instanceMatrix.needsUpdate = true;
    if (ri.body.instanceColor) ri.body.instanceColor.needsUpdate = true;
    if (ri.helm.instanceColor) ri.helm.instanceColor.needsUpdate = true;

    // 3. Tumbling 3D Fortress Bricks
    const brCount = Math.min(state.bricks.length, MAX_BRICKS);
    for (let i = 0; i < brCount; i++) {
      const b = state.bricks[i];
      const fade = clamp(b.life / 0.45, 0, 1);
      gfx.brickInst.setMatrixAt(i, composeMat(b.x, b.y, b.z, b.rx, b.ry, b.rz, b.sx * fade, b.sy * fade, b.sz * fade));
      gfx.brickInst.setColorAt(i, gfx.tmpColor.setHex(b.color));
    }
    gfx.brickInst.count = brCount;
    gfx.brickInst.instanceMatrix.needsUpdate = true;
    if (gfx.brickInst.instanceColor) gfx.brickInst.instanceColor.needsUpdate = true;

    // 4. 3D Sparks
    const spCount = Math.min(state.sparks.length, MAX_SPARKS);
    for (let i = 0; i < spCount; i++) {
      const s = state.sparks[i];
      const sc = s.size * clamp(s.life / s.maxLife, 0, 1);
      gfx.sparkInst.setMatrixAt(i, composeMat(s.x, s.y, s.z, s.life * 8, s.life * 6, 0, sc, sc, sc));
      gfx.sparkInst.setColorAt(i, gfx.tmpColor.setHex(s.color));
    }
    gfx.sparkInst.count = spCount;
    gfx.sparkInst.instanceMatrix.needsUpdate = true;
    if (gfx.sparkInst.instanceColor) gfx.sparkInst.instanceColor.needsUpdate = true;

    // 5. 3D Spinning Gold Coins
    const cCount = Math.min(state.coins3d.length, MAX_COINS3D);
    for (let i = 0; i < cCount; i++) {
      const c = state.coins3d[i];
      const sc = clamp(c.life / 0.35, 0, 1);
      gfx.coinInst.setMatrixAt(i, composeMat(c.x, c.y, c.z, 0, c.rotY, 0, sc, sc, sc));
    }
    gfx.coinInst.count = cCount;
    gfx.coinInst.instanceMatrix.needsUpdate = true;
  }

  // ===== RENDERING (2-PASS POST + 2D FX OVERLAY) =====
  function renderFrame() {
    if (!gfx.renderer || !gfx.scene || !gfx.camera) return;

    // Dynamic heroic camera framing + subtle cannon parallax + impact punch/shake
    const isTitle = state.phase === 'TITLE';
    const targetCamX = isTitle ? Math.sin(state.time * 0.42) * 2.2 : state.cannonX * 0.14;
    const punchZoom = state.camPunch * 2.4;
    const shakeX = state.shake > 0.01 ? (Math.random() - 0.5) * state.shake * 1.4 : 0;
    const shakeY = state.shake > 0.01 ? (Math.random() - 0.5) * state.shake * 1.1 : 0;

    gfx.camPos.x = lerp(gfx.camPos.x, targetCamX, 0.08);
    gfx.camera.position.set(gfx.camPos.x + shakeX, 29.0 - punchZoom * 0.42 + shakeY, 59.0 - punchZoom);
    gfx.camera.lookAt(gfx.camPos.x * 0.25, 4.6, -12.0);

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

    // Subtle screen impact flash (warm gold on Titan/Victory, crimson on Shield Breach)
    if (state.flashAlpha > 0.01) {
      fxCtx.save();
      fxCtx.globalAlpha = state.flashAlpha * 0.55;
      fxCtx.fillStyle = state.flashColor;
      fxCtx.fillRect(0, 0, viewW, viewH);
      fxCtx.restore();
    }

    // Crisp Flying Gold Coins arcing into top-left counter
    for (let i = 0; i < state.flyingCoins.length; i++) {
      const c = state.flyingCoins[i];
      if (c.age < 0) continue;
      const t = clamp(c.age / c.dur, 0, 1);
      const mt = 1 - t;
      const x = mt * mt * c.sx + 2 * mt * t * c.cx + t * t * c.tx;
      const y = mt * mt * c.sy + 2 * mt * t * c.cy + t * t * c.ty;
      const squeeze = 0.35 + Math.abs(Math.cos(c.spin)) * 0.65;

      fxCtx.save();
      fxCtx.translate(x, y);
      fxCtx.scale(squeeze, 1);
      fxCtx.fillStyle = '#8f5208';
      fxCtx.beginPath();
      fxCtx.arc(0, 2, c.size, 0, Math.PI * 2);
      fxCtx.fill();

      fxCtx.fillStyle = '#f5be35';
      fxCtx.strokeStyle = '#fff9d6';
      fxCtx.lineWidth = 2;
      fxCtx.beginPath();
      fxCtx.arc(0, 0, c.size, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.stroke();
      fxCtx.restore();
    }

    // Crisp World-Projected Callouts (×5 SURGE!, TITAN SLAM!, +15 KNIGHTS!)
    for (let i = 0; i < state.popups.length; i++) {
      const p = state.popups[i];
      const alpha = clamp(p.life / (p.maxLife * 0.42), 0, 1);
      const pop = 1 + Math.max(0, 1 - (p.maxLife - p.life) * 7) * 0.25;
      fxCtx.save();
      fxCtx.globalAlpha = alpha;
      fxCtx.translate(p.x, p.y);
      fxCtx.scale(p.scale * pop, p.scale * pop);
      fxCtx.font = '900 22px Georgia, "Palatino Linotype", serif';
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.lineWidth = 5;
      fxCtx.lineJoin = 'round';
      fxCtx.strokeStyle = 'rgba(43, 24, 10, 0.9)';
      fxCtx.strokeText(p.text, 0, 0);
      fxCtx.fillStyle = p.color;
      fxCtx.fillText(p.text, 0, 0);
      fxCtx.restore();
    }
  }

  // ===== Three.js INITIALIZATION & VIEWPORT RESIZE =====
  function handleResize() {
    if (!ui?.canvas || !gfx.renderer || !gfx.camera) return;
    const rect = ui.canvas.parentElement.getBoundingClientRect();
    viewW = Math.max(320, Math.round(rect.width || window.innerWidth || 720));
    viewH = Math.max(480, Math.round(rect.height || window.innerHeight || 1280));
    fxDpr = Math.min(window.devicePixelRatio || 1, 1.5);

    gfx.renderer.setPixelRatio(fxDpr);
    gfx.renderer.setSize(viewW, viewH, false);

    const aspect = viewW / Math.max(1, viewH);
    // Portrait 720x1280 (aspect 0.5625) uses 50° FOV; widen smoothly on narrow phones, tighten cleanly on desktop landscape
    gfx.camera.aspect = aspect;
    gfx.camera.fov = aspect < 0.72 ? clamp(50 * (0.5625 / aspect), 44, 58) : 38;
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
      gfx.post.brightBlurHMat.uniforms.uTexel.value.set(1.4 / bw, 0.0);
      gfx.post.blurVMat.uniforms.uTexel.value.set(0.0, 1.4 / bh);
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
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    gfx.renderer = renderer;

    const maxAniso = renderer.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
    initSharedAssets(maxAniso);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#ffdfa8');
    scene.fog = new THREE.FogExp2('#e8e4d8', 0.0042);
    gfx.scene = scene;

    // 1. Warm Golden-Afternoon Sky Dome + PMREMGenerator IBL (scene.environment)
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), createGoldenSkyDomeMaterial(true)));
      const envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch (_) {}

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(250, 28, 18),
      createGoldenSkyDomeMaterial(false)
    );
    scene.add(skyDome);

    const camera = new THREE.PerspectiveCamera(50, 720 / 1280, 0.5, 360);
    gfx.camera = camera;

    // 2. 3-Point Golden-Afternoon Lighting + 1024x1024 PCFSoftShadowMap
    const hemi = new THREE.HemisphereLight('#fff7e6', '#7ba06b', 1.15);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ffefd1', 1.65);
    sun.position.set(26, 52, 24);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 12;
    sun.shadow.camera.far = 145;
    sun.shadow.camera.left = -26;
    sun.shadow.camera.right = 26;
    sun.shadow.camera.top = 34;
    sun.shadow.camera.bottom = -34;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);

    const rim = new THREE.DirectionalLight('#7dd3fc', 0.56);
    rim.position.set(-28, 26, -38);
    scene.add(rim);

    // 3. Scene Groups
    gfx.worldGroup = new THREE.Group();
    gfx.fortressGroup = new THREE.Group();
    gfx.gatesGroup = new THREE.Group();
    gfx.barriersGroup = new THREE.Group();
    gfx.dynamicGroup = new THREE.Group();
    gfx.fx3dGroup = new THREE.Group();
    scene.add(gfx.worldGroup);
    scene.add(gfx.fortressGroup);
    scene.add(gfx.gatesGroup);
    scene.add(gfx.barriersGroup);
    scene.add(gfx.dynamicGroup);
    scene.add(gfx.fx3dGroup);

    buildBridgeAndValley(gfx.worldGroup);
    gfx.fortressObj = buildFortress(gfx.fortressGroup);
    gfx.cannonObj = buildMegaCannon(gfx.worldGroup);
    initInstancedPools(gfx.dynamicGroup);

    handleResize();
    gfx.post = initPostProcessing(renderer);
    try { renderer.compile(scene, camera); } catch (_) {}
  }

  // ===== INPUT BINDING (FRAME-1 INSTANT DRAG START) =====
  function bindInputEvents() {
    ui.canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      SFX.unlock();
      const bx = screenXToBridgeX(e.clientX);
      if (state.phase === 'TITLE') {
        enterPlayFromTitle(bx);
      }
      if (state.phase !== 'PLAYING') return;
      state.pointerActive = true;
      state.pointerId = e.pointerId;
      state.isHoldingFire = true;
      state.cannonTargetX = bx;
      try { ui.canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    ui.canvas.addEventListener('pointermove', e => {
      if (state.phase !== 'PLAYING') return;
      if (state.pointerActive && e.pointerId === state.pointerId) {
        state.cannonTargetX = screenXToBridgeX(e.clientX);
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

    // Golden Titan Circular Button
    ui.titanBtn.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
      SFX.unlock();
      if (state.phase === 'TITLE') enterPlayFromTitle();
      launchTitan(false);
    });

    // Keyboard Support
    window.addEventListener('keydown', e => {
      if (window.platformBridge?.transitionPending) return;
      state.keys[e.code] = true;
      if (state.phase === 'TITLE' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyA' || e.code === 'KeyD' || e.code === 'Space')) {
        enterPlayFromTitle();
      }
      if (e.code === 'Space') {
        if (state.phase === 'PLAYING') {
          e.preventDefault();
          launchTitan(false);
        } else if (state.phase === 'VICTORY_MODAL') {
          e.preventDefault();
          if (state.rouletteActive && !state.rouletteLocked) lockRouletteBonus();
          else if (!e.repeat) ui.nextRaidBtn.click();
        } else if (state.phase === 'DEFEAT_MODAL') {
          e.preventDefault();
          setupStage(state.stage, { furyBoost: true, resetShields: true });
        }
      }
    });
    window.addEventListener('keyup', e => { state.keys[e.code] = false; });

    // Sound Toggle
    ui.muteBtn.addEventListener('click', e => {
      e.stopPropagation();
      cloudState.soundOn = !cloudState.soundOn;
      updateMuteButton();
      SFX.setEnabled(cloudState.soundOn);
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

    // Victory Roulette & Next Raid
    ui.rouletteLockBtn.addEventListener('click', () => {
      SFX.unlock();
      lockRouletteBonus();
    });

    ui.nextRaidBtn.addEventListener('click', () => {
      if (state.phase !== 'VICTORY_MODAL' || window.platformBridge?.transitionPending) return;
      SFX.unlock();
      if (state.rouletteActive && !state.rouletteLocked) lockRouletteBonus();
      SFX.click();
      hapticMedium();
      const advance = () => setupStage(state.stage + 1, { keepCharge: true });
      if (window.platformBridge?.nextLevel) {
        window.platformBridge.nextLevel('next-raid', advance, SFX.pauseForLevel, cloudState.soundOn);
      } else advance();
    });

    // Near-Miss Defeat +25% Fury Retry
    ui.furyRetryBtn.addEventListener('click', () => {
      SFX.unlock();
      SFX.click();
      hapticMedium();
      setupStage(state.stage, { furyBoost: true, resetShields: true });
    });

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', syncBgmPlayback);
  }

  // ===== MAIN RAF LOOP + ADAPTIVE FPS WATCHDOG =====
  let lastTs = 0;
  let perfAvgMs = 16.7;
  let perfSlowFrames = 0;
  let perfWarmupFrames = 0;
  function frame(ts) {
    if (levelPaused) {
      lastTs = 0;
      requestAnimationFrame(frame);
      return;
    }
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

  // ===== DOM BINDING & ASTROCADE ENTRYPOINT: run(mode) =====
  function bindDOM() {
    ui = {
      canvas: document.getElementById('gameCanvas'),
      fxCanvas: document.getElementById('fxCanvas'),
      coinCounter: document.getElementById('coinCounter'),
      cashVal: document.getElementById('cashVal'),
      stageLbl: document.getElementById('stageLbl'),
      bossTag: document.getElementById('bossTag'),
      fortressHpTrail: document.getElementById('fortressHpTrail'),
      fortressHpFill: document.getElementById('fortressHpFill'),
      fortressHpText: document.getElementById('fortressHpText'),
      goalChip: document.getElementById('goalChip'),
      goalChipFill: document.getElementById('goalChipFill'),
      goalChipText: document.getElementById('goalChipText'),
      comboPill: document.getElementById('comboPill'),
      comboText: document.getElementById('comboText'),
      bannerStack: document.getElementById('bannerStack'),
      shieldRack: document.getElementById('shieldRack'),
      lbBtn: document.getElementById('lbBtn'),
      muteBtn: document.getElementById('muteBtn'),
      soundOnIcon: document.getElementById('soundOnIcon'),
      soundOffIcon: document.getElementById('soundOffIcon'),
      swarmVal: document.getElementById('swarmVal'),
      rapidChip: document.getElementById('rapidChip'),
      furyChip: document.getElementById('furyChip'),
      titanBtn: document.getElementById('titanBtn'),
      titanRingArc: document.getElementById('titanRingArc'),
      titanTitle: document.getElementById('titanTitle'),
      titanSub: document.getElementById('titanSub'),
      startOverlay: document.getElementById('startOverlay'),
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
        name: 'GATE RUSH: MOB CANNON',
        params: {
          'Fire Rate Multiplier': {
            key: 'fireRateMultiplier',
            type: 'slider',
            min: 0.6,
            max: 2.0,
            step: 0.1,
            onChange: val => { cfg.fireRateMultiplier = Number(val) || 1.0; },
          },
          'Enemy Wave Speed': {
            key: 'enemyWaveSpeed',
            type: 'slider',
            min: 0.6,
            max: 1.6,
            step: 0.1,
            onChange: val => { cfg.enemyWaveSpeed = Number(val) || 1.0; },
          },
          'Starting Gate Luck': {
            key: 'startingGateLuck',
            type: 'slider',
            min: 0.7,
            max: 1.6,
            step: 0.1,
            onChange: val => {
              cfg.startingGateLuck = Number(val) || 1.0;
              if (booted && (state.phase === 'PLAYING' || state.phase === 'TITLE')) buildStageLayout(state.stage);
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
      initThreeScene();
      preloadAstrocadeAudio();
      bindInputEvents();
      setupStage(1, { resetShields: true, startTitle: true });
      try { gfx.renderer.compile(gfx.scene, gfx.camera); } catch (_) {}
      requestAnimationFrame(frame);
      await loadCloudAndLeaderboard();
    } else {
      updateHudUI();
      updateTitanButtonUI();
    }
  }

  window.run = run;

  // ===== VERIFICATION & INSPECTION HELPERS (window.__gr3d) =====
  window.__gr3d = {
    getState() {
      return {
        phase: state.phase,
        stage: state.stage,
        isBossStage: state.isBossStage,
        cash: cloudState.cash,
        score: state.score,
        shields: state.shields,
        fortressHp: state.fortress.hp,
        fortressMaxHp: state.fortress.maxHp,
        blueCount: state.blueUnits.length,
        bluePower: state.activeSwarmPower,
        redCount: state.redUnits.length,
        siegeRamCount: state.siegeRams.length,
        titanCount: state.titans.length,
        titanCharge: Math.round(state.titanCharge),
        brickCount: state.bricks.length,
        cannonX: Number(state.cannonX.toFixed(2)),
        postEnabled: Boolean(gfx.post && gfx.post.enabled),
      };
    },
    startPlay() {
      enterPlayFromTitle(0);
      return this.getState();
    },
    spawnDemoWave() {
      if (state.phase === 'TITLE') enterPlayFromTitle(2.2);
      state.cannonX = 2.6;
      state.cannonTargetX = 2.6;
      state.isHoldingFire = true;
      state.gateCombo = 4;
      state.gateComboTimer = 4.0;
      state.titanCharge = 88;
      // Surging phalanx of Blue Knights + 5x Golden-Cape Super Knights across gates!
      spawnBluePowerBurst(-3.6, 8.8, 18, 0);
      spawnBluePowerBurst(3.2, 4.2, 26, 0);
      spawnBluePowerBurst(0.4, -3.5, 34, 0);
      spawnBluePowerBurst(0.0, -14.2, 22, 0);
      // Incoming Red Rivals, Dark Steel Brutes & Siege Ram
      state.fortress.doorOpen = [0.9, 1.0, 0.75];
      for (let i = 0; i < 16; i++) {
        spawnRedEnemy(rand(-6.5, 6.5), rand(-17.5, -8.5), i % 4 === 0 ? 'brute' : 'footman');
      }
      spawnSiegeRam(-3.2, -13.5);
      // Show live masonry shatter & flying loot!
      damageFortress(18, 0.8);
      spawnBricks(0.5, 4.8, FORTRESS_IMPACT_Z, 18, 1.05);
      spawnFlyingCoinsFromWorld(0.5, 3.0, -12.0, 140, 10);
      spawnWorldPopup(0.0, 4.2, -5.8, '×5 SURGE!', '#fde047', 1.3);
      updateHudUI();
      updateTitanButtonUI();
      syncAllInstancedMeshes();
      renderFrame();
      return this.getState();
    },
    launchTitan() {
      if (state.phase === 'TITLE') enterPlayFromTitle(0);
      state.titanCharge = 100;
      launchTitan(true);
      // Land immediately on bridge with Golden Shockwave & red enemies scattering for vivid frame capture
      if (state.titans.length > 0) {
        const t = state.titans[state.titans.length - 1];
        t.dropping = false;
        t.landed = true;
        t.y = 0;
        t.z = 2.5;
        t.x = 0.0;
        t.swingAnim = 0.55;
        t.meshObj.root.position.set(t.x, 0, t.z);
        t.meshObj.rightArm.rotation.x = -0.35;
        spawnShockwave3D(t.x, t.z, 9.8, '#fde047');
        spawnSparks(t.x, 2.0, t.z, 0xfde047, 28, 1.3);
        spawnWorldPopup(t.x, 8.8, t.z - 2.0, 'GOLDEN TITAN!', '#fde047', 1.32);
      }
      updateHudUI();
      updateTitanButtonUI();
      syncAllInstancedMeshes();
      renderFrame();
      return this.getState();
    },
    triggerVictory() {
      if (state.phase === 'TITLE') enterPlayFromTitle(0);
      state.peakSwarmPower = Math.max(state.peakSwarmPower, 84);
      state.stageLoot = Math.max(state.stageLoot, 340);
      cloudState.cash = Math.max(cloudState.cash, 460);
      state.displayCash = cloudState.cash;
      state.fortress.hp = 0;
      triggerFortressVictory();
      openVictoryModal();
      syncAllInstancedMeshes();
      renderFrame();
      return this.getState();
    },
    triggerDefeat() {
      if (state.phase === 'TITLE') enterPlayFromTitle(0);
      state.fortress.hp = Math.max(4, Math.round(state.fortress.maxHp * 0.14));
      state.shields = 0;
      state.peakSwarmPower = Math.max(state.peakSwarmPower, 56);
      cloudState.cash = Math.max(cloudState.cash, 320);
      state.displayCash = cloudState.cash;
      openDefeatModal();
      updateHudUI();
      return this.getState();
    },
  };

  window.__gateRushEngine = window.__gr3d;

  // Standalone browser fallback when Astrocade host is absent
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => { if (!booted && !window.lib) run('play'); }, 50);
    });
  } else {
    setTimeout(() => { if (!booted && !window.lib) run('play'); }, 50);
  }
})();
