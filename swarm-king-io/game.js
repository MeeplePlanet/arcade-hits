(() => {
  'use strict';

  const THREE = window.THREE;

  // ===== WORLD & GAMEPLAY CONSTANTS =====
  const ARENA_RADIUS = 56.2;
  const FLOOR_RADIUS = 60.0;
  const WAVE_DURATION = 30.0;
  const ROUND_DURATION = 120.0;
  const GOLDEN_ANGLE = 2.399963229728653;
  const MAGNET_RING_CIRC = 2 * Math.PI * 44; // 276.46
  const MAGNET_DURATION = 3.0;
  const MAGNET_WIPE_REFUND = 2.5;
  const COMBO_DECAY = 5.2;
  const GOAL_DURATION = 20.0;
  const MAX_PLAYER_BODIES = 90;
  const MAX_RIVAL_BODIES = 44;
  const MAX_BOSS_BODIES = 36;
  const MAX_INST_UNITS = 420;
  const MAX_COINS = 180;
  const MAX_SPARKS = 220;

  const DEFAULT_CONFIG = {
    rivalSquads: 6,
    gameSpeed: 1.0,
    chestFrequency: 'high',
    berserkCooldown: 7.0,
  };

  // 6 Live Physical 3D Evolution Tiers
  const TIERS = [
    {
      lv: 1, minUnits: 0, name: 'BRONZE RECRUIT', short: 'RECRUIT',
      scale: 1.00, dmg: 1.00,
      tunic: '#c96a4b', armor: '#c88b43', helm: '#b87a34', crest: '#9b4228',
      weapon: '#d49a4e', shield: '#b87b35', halo: null,
      emissive: '#000000', emissiveInt: 0,
      cssClass: 'tier-1',
    },
    {
      lv: 2, minUnits: 12, name: 'IRON HOPLITE', short: 'HOPLITE',
      scale: 1.07, dmg: 1.16,
      tunic: '#9e382b', armor: '#9ba8b8', helm: '#aebbc9', crest: '#d94432',
      weapon: '#d4dce6', shield: '#c98e3a', halo: null,
      emissive: '#000000', emissiveInt: 0,
      cssClass: 'tier-2',
    },
    {
      lv: 3, minUnits: 24, name: 'SILVER KNIGHT', short: 'KNIGHT',
      scale: 1.14, dmg: 1.34,
      tunic: '#236fd8', armor: '#e4ecf6', helm: '#edf3fa', crest: '#287de8',
      weapon: '#f2f7ff', shield: '#2b7be6', halo: null,
      emissive: '#3889e6', emissiveInt: 0.14,
      cssClass: 'tier-3',
    },
    {
      lv: 4, minUnits: 40, name: 'SOLAR PALADIN', short: 'PALADIN',
      scale: 1.22, dmg: 1.56,
      tunic: '#fff5dd', armor: '#f5be3b', helm: '#ffd25a', crest: '#ff9b26',
      weapon: '#ffe885', shield: '#f2b830', halo: '#ffcf54',
      emissive: '#f59e0b', emissiveInt: 0.55,
      cssClass: 'tier-4',
    },
    {
      lv: 5, minUnits: 60, name: 'CYBER CHAMPION', short: 'CHAMPION',
      scale: 1.30, dmg: 1.82,
      tunic: '#1e3c5c', armor: '#dff5ff', helm: '#f5c84c', crest: '#26ebff',
      weapon: '#48f0ff', shield: '#f0be42', halo: '#34ecff',
      emissive: '#1bd8f0', emissiveInt: 0.72,
      cssClass: 'tier-5',
    },
    {
      lv: 6, minUnits: 85, name: 'GALAXY GOD', short: 'GALAXY GOD',
      scale: 1.40, dmg: 2.15,
      tunic: '#5c2cc9', armor: '#a36bff', helm: '#ffe278', crest: '#fff0a8',
      weapon: '#ffd86b', shield: '#965cff', halo: '#c78cff',
      emissive: '#a855f7', emissiveInt: 0.92,
      cssClass: 'tier-6',
    },
  ];

  // 6 Primary Named Classical Heraldic Rivals (+4 overflow for Edit Mode up to 10)
  const RIVAL_SPECS = [
    { name: 'Sparta',  tunic: '#d63d34', armor: '#b92b24', crest: '#ff7b6b', shield: '#8c1d18', dot: '#d63d34' },
    { name: 'Athens',  tunic: '#2972d6', armor: '#1f5bb0', crest: '#7cc2ff', shield: '#184688', dot: '#2972d6' },
    { name: 'Corinth', tunic: '#1e9a63', armor: '#167a4e', crest: '#6ce3a8', shield: '#115e3b', dot: '#1e9a63' },
    { name: 'Delphi',  tunic: '#8446d6', armor: '#6831b3', crest: '#cca3ff', shield: '#4f238a', dot: '#8446d6' },
    { name: 'Troy',    tunic: '#e37722', armor: '#be5e14', crest: '#ffc078', shield: '#8f440c', dot: '#e37722' },
    { name: 'Rhodes',  tunic: '#149ba8', armor: '#0d7b86', crest: '#6ee8f2', shield: '#0a5e66', dot: '#149ba8' },
    { name: 'Thebes',  tunic: '#c93878', armor: '#a1285d', crest: '#ff8ec0', shield: '#781b44', dot: '#c93878' },
    { name: 'Argos',   tunic: '#789e22', armor: '#5c7c16', crest: '#c8ec6b', shield: '#435c0e', dot: '#789e22' },
    { name: 'Crete',   tunic: '#b86228', armor: '#91491a', crest: '#f5b378', shield: '#6e3410', dot: '#b86228' },
    { name: 'Olympia', tunic: '#4e63c9', armor: '#394ba6', crest: '#9eb0ff', shield: '#28367d', dot: '#4e63c9' },
  ];

  const BOSS_SPEC = {
    name: 'MINOTAUR REX',
    tunic: '#8f1919',
    armor: '#5c1414',
    crest: '#ff4232',
    shield: '#c98e2b',
    dot: '#b91c1c',
  };

  // 3 Persistent Cloud Upgrades: START SQUAD, MOVE SPEED, MAGNET RADIUS
  const UPGRADE_DEFS = [
    {
      key: 'startSquadLv',
      name: 'START SQUAD',
      maxLv: 5,
      costs: [300, 750, 1500, 3000],
      desc: lv => `Start with ${getStartSquadForLv(lv)} units`,
      svg: '<svg class="upg-svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3L4.5 6.2v5.4c0 4.6 3.1 7.8 7.5 9.4 4.4-1.6 7.5-4.8 7.5-9.4V6.2L12 3z" fill="currentColor"/></svg>',
    },
    {
      key: 'moveSpeedLv',
      name: 'MOVE SPEED',
      maxLv: 5,
      costs: [300, 750, 1500, 3000],
      desc: lv => `+${(lv - 1) * 7}% March`,
      svg: '<svg class="upg-svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M13.5 3L5.5 13.5h5.8L10 21l8.5-10.8h-5.8L13.5 3z" fill="currentColor"/></svg>',
    },
    {
      key: 'magnetLv',
      name: 'MAGNET RADIUS',
      maxLv: 5,
      costs: [300, 750, 1500, 3000],
      desc: lv => `${getMagnetRadiusForLv(lv).toFixed(1)}m Pull`,
      svg: '<svg class="upg-svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 5v7a6 6 0 0 0 12 0V5h-3.6v7a2.4 2.4 0 0 1-4.8 0V5H6z" fill="currentColor"/></svg>',
    },
  ];

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

  const MICRO_GOAL_TEMPLATES = [
    {
      kind: 'units',
      build(loop, curUnits) {
        const target = loop === 0 ? 20 : Math.max(20 + loop * 18, Math.ceil((curUnits + 12) / 5) * 5);
        const reward = 180 + loop * 110;
        return { kind: 'units', target, reward, label: `Reach ${target} Units → +$${reward}` };
      },
    },
    {
      kind: 'wipe',
      build(loop) {
        const target = 1 + (loop >= 2 ? 1 : 0);
        const reward = 220 + loop * 120;
        return { kind: 'wipe', target, reward, label: target === 1 ? `Absorb 1 Squad → +$${reward}` : `Absorb ${target} Squads → +$${reward}` };
      },
    },
    {
      kind: 'chest',
      build(loop) {
        const target = 1;
        const reward = 260 + loop * 130;
        return { kind: 'chest', target, reward, label: `Crack 1 Boss Chest → +$${reward}` };
      },
    },
    {
      kind: 'evolve',
      build(loop, curUnits, curTier) {
        const targetTier = Math.min(TIERS.length - 1, Math.max(3, curTier + 1));
        const tierName = TIERS[targetTier].short;
        const reward = 360 + loop * 150;
        return { kind: 'evolve', target: targetTier, reward, label: `Evolve to ${tierName} → +$${reward}` };
      },
    },
    {
      kind: 'combo',
      build(loop) {
        const target = Math.min(8, 3 + loop);
        const reward = 300 + loop * 140;
        return { kind: 'combo', target, reward, label: `Hit ×${target} Rampage → +$${reward}` };
      },
    },
  ];

  // ===== CLOUD PERSISTENT STATE =====
  const cloudState = {
    bankGold: 0,
    bestScore: 0,
    bestArmy: 0,
    totalWipes: 0,
    startSquadLv: 1,
    moveSpeedLv: 1,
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
  let lastTs = 0;
  let nextSquadId = 2;

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  function moveAngleTowards(cur, target, maxStep) {
    const diff = wrapAngle(target - cur);
    if (Math.abs(diff) <= maxStep) return target;
    return wrapAngle(cur + Math.sign(diff) * maxStep);
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  function getStartSquadForLv(lv) {
    return [6, 9, 12, 15, 19][clamp((lv || 1) - 1, 0, 4)];
  }
  function getSpeedMultForLv(lv) {
    return 1.0 + (clamp(lv || 1, 1, 5) - 1) * 0.07;
  }
  function getMagnetRadiusForLv(lv) {
    return 5.5 + (clamp(lv || 1, 1, 5) - 1) * 1.6;
  }
  function getTierIndexForUnits(count) {
    let idx = 0;
    for (let i = 0; i < TIERS.length; i++) {
      if (count >= TIERS[i].minUnits) idx = i;
    }
    return idx;
  }
  function getCfg() {
    const cfg = window.gameConfig || (window.gameConfig = Object.assign({}, DEFAULT_CONFIG));
    if (typeof cfg.rivalSquads !== 'number') cfg.rivalSquads = DEFAULT_CONFIG.rivalSquads;
    if (typeof cfg.gameSpeed !== 'number') cfg.gameSpeed = DEFAULT_CONFIG.gameSpeed;
    if (!cfg.chestFrequency) cfg.chestFrequency = DEFAULT_CONFIG.chestFrequency;
    if (typeof cfg.berserkCooldown !== 'number') cfg.berserkCooldown = DEFAULT_CONFIG.berserkCooldown;
    return cfg;
  }
  function getBaseMagnetCd() {
    return clamp(Number(getCfg().berserkCooldown) || DEFAULT_CONFIG.berserkCooldown, 4.5, 12.0);
  }
  function getPlayerMagnetRadius() {
    const base = getMagnetRadiusForLv(cloudState.magnetLv);
    const armyBonus = Math.min(3.0, Math.sqrt(Math.max(1, state.player ? state.player.units.length : 6)) * 0.35);
    const mult = state.magnetTimer > 0 ? 2.25 : 1.0;
    return (base + armyBonus) * mult;
  }

  // ===== AUDIO (ASTROCADE CDN VIA lib.getAsset + PROCEDURAL WEBAUDIO SYNTH) & BARE HAPTICS =====
  // Verified from asset_map.json: bgm_swarm, sfx_evolve, sfx_jackpot
  const AUDIO_IDS = ['bgm_swarm', 'sfx_evolve', 'sfx_jackpot'];
  const cdnAudio = Object.create(null);
  let audioInitialized = false;
  let audioUnlocked = false;
  let lastCoinHapticTime = 0;

  function hapticLight() { try { lib.haptics.play('light'); } catch (_) {} }
  function hapticMedium() { try { lib.haptics.play('medium'); } catch (_) {} }
  function hapticHeavy() { try { lib.haptics.play('heavy'); } catch (_) {} }
  function hapticCoinTick(now) {
    if (now - lastCoinHapticTime < 0.085) return;
    lastCoinHapticTime = now;
    try { lib.haptics.play('light'); } catch (_) {}
  }

  function getAstrocadeAssetUrl(id) {
    try {
      return lib.getAsset(id)?.url || null;
    } catch (_) {
      return null;
    }
  }

  function syncBgmPlayback() {
    const bgm = cdnAudio.bgm_swarm;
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
    const nowMs = performance.now();
    if (nowMs - entry.lastPlayMs < 95) return true;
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

  function preloadAudioAssets() {
    if (audioInitialized) return;
    audioInitialized = true;
    for (let i = 0; i < AUDIO_IDS.length; i++) {
      const id = AUDIO_IDS[i];
      const url = getAstrocadeAssetUrl(id);
      if (!url) continue;
      if (id === 'bgm_swarm') {
        const el = document.createElement('audio');
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        el.loop = true;
        el.volume = 0.28;
        const entry = { el, ready: false, errored: false };
        const onReady = () => {
          entry.ready = true;
          syncBgmPlayback();
        };
        el.addEventListener('canplay', onReady);
        el.addEventListener('canplaythrough', onReady);
        el.addEventListener('loadeddata', onReady);
        el.addEventListener('error', () => { entry.errored = true; entry.ready = false; });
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

  const SFX = (() => {
    let ac = null;
    let recruitStep = 0;
    let lastRecruitAt = 0;
    let lastClashAt = 0;
    let lastCoinAt = 0;

    function ensure() {
      if (!cloudState.soundOn || document.hidden) return null;
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    }

    function tone(freq, dur, type, vol, freqEnd, delay) {
      const c = ensure();
      if (!c) return;
      const t0 = c.currentTime + (delay || 0);
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(28, freq), t0);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(28, freqEnd), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol || 0.11, t0 + 0.01);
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
      flt.frequency.value = cutoff || 1500;
      const g = c.createGain();
      g.gain.value = vol || 0.11;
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
      setSoundEnabled(on) {
        audioUnlocked = true;
        syncBgmPlayback();
        if (!on) {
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
      recruit(now) {
        if (now - lastRecruitAt < 0.045) return;
        if (now - lastRecruitAt > 0.75) recruitStep = 0;
        lastRecruitAt = now;
        const f = PENTATONIC[recruitStep % PENTATONIC.length];
        recruitStep = Math.min(PENTATONIC.length - 1, recruitStep + 1);
        tone(f, 0.10, 'triangle', 0.10, f * 1.15, 0);
        tone(f * 1.5, 0.06, 'sine', 0.04, f * 1.62, 0.015);
      },
      coin(now) {
        if (now - lastCoinAt < 0.04) return;
        lastCoinAt = now;
        const f = PENTATONIC[(Math.floor(now * 9) + 3) % PENTATONIC.length];
        tone(f * 1.25, 0.09, 'sine', 0.08, f * 1.5, 0);
      },
      clash(now) {
        if (now - lastClashAt < 0.065) return;
        lastClashAt = now;
        noise(0.065, 0.10, 1850, 0);
        tone(175, 0.07, 'sawtooth', 0.07, 92, 0);
      },
      absorb(combo) {
        playCdnSfx('sfx_jackpot', 0.56);
        const idx = clamp((combo || 1) - 1, 0, PENTATONIC.length - 1);
        const base = PENTATONIC[idx];
        tone(130, 0.16, 'triangle', 0.15, 58, 0);
        tone(base, 0.14, 'triangle', 0.12, base * 1.12, 0.02);
        tone(base * 1.25, 0.16, 'sine', 0.10, base * 1.5, 0.07);
        noise(0.11, 0.12, 1200, 0);
      },
      evolve() {
        playCdnSfx('sfx_evolve', 0.72);
        tone(523.25, 0.14, 'triangle', 0.12, 659.25, 0);
        tone(659.25, 0.15, 'triangle', 0.12, 783.99, 0.09);
        tone(1046.5, 0.30, 'sine', 0.13, 1318.5, 0.18);
      },
      chest() {
        playCdnSfx('sfx_jackpot', 0.68);
        tone(587.33, 0.11, 'triangle', 0.12, 880, 0);
        tone(880, 0.14, 'triangle', 0.12, 1174.66, 0.07);
        tone(1318.51, 0.24, 'sine', 0.11, 1567.98, 0.14);
      },
      magnet() {
        tone(220, 0.24, 'sawtooth', 0.10, 620, 0);
        tone(440, 0.26, 'sine', 0.11, 880, 0.04);
        noise(0.18, 0.09, 2200, 0);
      },
      bossHorn() {
        tone(146.83, 0.36, 'sawtooth', 0.12, 138.59, 0);
        tone(220.0, 0.38, 'triangle', 0.10, 207.65, 0.08);
      },
      goalDone() {
        tone(659.25, 0.11, 'triangle', 0.11, 783.99, 0);
        tone(1046.5, 0.20, 'sine', 0.12, 1318.5, 0.08);
      },
      buy() {
        tone(587.33, 0.09, 'triangle', 0.11, 783.99, 0);
        tone(880, 0.15, 'sine', 0.11, 1174.66, 0.06);
      },
      defeat() {
        tone(246.94, 0.24, 'sawtooth', 0.11, 146.83, 0);
        tone(196.0, 0.32, 'triangle', 0.11, 98.0, 0.14);
      },
    };
  })();

  // ===== PROCEDURAL PBR TEXTURES & SKY SHADER =====
  const texCache = {};

  function makeCanvasTex(w, h, drawFn, repeat, isLinear, maxAniso) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d');
    drawFn(g, w, h);
    const tex = new THREE.CanvasTexture(cv);
    if (!isLinear) tex.colorSpace = THREE.SRGBColorSpace;
    if (repeat && repeat > 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeat, repeat);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    tex.anisotropy = Math.min(maxAniso || 4, 8);
    tex.needsUpdate = true;
    return tex;
  }

  function createContactAOTexture() {
    return makeCanvasTex(128, 128, (g, W, H) => {
      const grad = g.createRadialGradient(W * 0.5, H * 0.5, 4, W * 0.5, H * 0.5, W * 0.48);
      grad.addColorStop(0, 'rgba(46, 30, 14, 0.72)');
      grad.addColorStop(0.56, 'rgba(58, 38, 18, 0.36)');
      grad.addColorStop(1, 'rgba(58, 38, 18, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
    }, 1, false);
  }

  function createMagnetVortexTexture() {
    return makeCanvasTex(256, 256, (g, W, H) => {
      const cx = W * 0.5;
      const cy = H * 0.5;
      g.clearRect(0, 0, W, H);

      // Subtle warm golden perimeter band (never washes out center legion!)
      const rg = g.createRadialGradient(cx, cy, W * 0.30, cx, cy, W * 0.49);
      rg.addColorStop(0, 'rgba(245, 185, 55, 0)');
      rg.addColorStop(0.68, 'rgba(245, 185, 55, 0.14)');
      rg.addColorStop(0.88, 'rgba(245, 195, 72, 0.46)');
      rg.addColorStop(0.95, 'rgba(255, 226, 122, 0.76)');
      rg.addColorStop(1, 'rgba(245, 185, 55, 0)');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(cx, cy, W * 0.49, 0, Math.PI * 2);
      g.fill();

      // 8 Swirling Olympic Gold & Aegean Energy Suction Arcs
      g.lineCap = 'round';
      for (let k = 0; k < 8; k++) {
        const a0 = (k / 8) * Math.PI * 2;
        g.strokeStyle = k % 2 === 0 ? 'rgba(255, 214, 92, 0.88)' : 'rgba(72, 188, 255, 0.68)';
        g.lineWidth = k % 2 === 0 ? 4.5 : 3.0;
        g.beginPath();
        for (let s = 0; s <= 18; s++) {
          const t = s / 18;
          const r = W * (0.28 + t * 0.195);
          const ang = a0 + t * 1.25;
          const px = cx + Math.cos(ang) * r;
          const py = cy + Math.sin(ang) * r;
          if (s === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.stroke();
      }
    }, 1, false);
  }

  // Procedural PBR Olympic Ivory-Marble & Warm-Terracotta Colosseum Floor (Albedo + Roughness + Bump)
  function createColosseumFloorPBR(maxAniso) {
    const RING_RADII = [0.165, 0.365, 0.625, 0.855, 0.965];
    const SPOKES = 24;

    const map = makeCanvasTex(1024, 1024, (g, W, H) => {
      const cx = W * 0.5;
      const cy = H * 0.5;
      const R = W * 0.5;

      // Base warm sun-baked travertine stone (balanced luminance so bright lighting never washes it out!)
      g.fillStyle = '#ddd0b8';
      g.fillRect(0, 0, W, H);

      // Rich radial alternating ivory-travertine & Mediterranean terracotta mosaic bands
      const bands = [
        { r0: 0.855, r1: 0.985, colA: '#c46c44', colB: '#d17f57', count: 48 },
        { r0: 0.625, r1: 0.855, colA: '#e4d8c3', colB: '#d6c6ab', count: 24 },
        { r0: 0.365, r1: 0.625, colA: '#d49d76', colB: '#e4d5bc', count: 24 },
        { r0: 0.165, r1: 0.365, colA: '#eae0cc', colB: '#ddcfb4', count: 16 },
      ];

      for (let b = 0; b < bands.length; b++) {
        const bd = bands[b];
        for (let i = 0; i < bd.count; i++) {
          const a0 = (i / bd.count) * Math.PI * 2;
          const a1 = ((i + 1) / bd.count) * Math.PI * 2;
          g.fillStyle = (i % 2 === 0) ? bd.colA : bd.colB;
          g.beginPath();
          g.arc(cx, cy, R * bd.r1, a0, a1);
          g.arc(cx, cy, R * bd.r0, a1, a0, true);
          g.closePath();
          g.fill();
        }
      }

      // Warm cream-marble central Olympic medallion + sunburst rays
      const medGrad = g.createRadialGradient(cx, cy, 4, cx, cy, R * 0.165);
      medGrad.addColorStop(0, '#f3ebd8');
      medGrad.addColorStop(0.7, '#e5d7bd');
      medGrad.addColorStop(1, '#d3c0a0');
      g.fillStyle = medGrad;
      g.beginPath();
      g.arc(cx, cy, R * 0.165, 0, Math.PI * 2);
      g.fill();

      // Central 12-point inlaid polished bronze sunburst star
      g.fillStyle = '#bd8328';
      g.beginPath();
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2;
        const rad = i % 2 === 0 ? R * 0.138 : R * 0.058;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();

      g.fillStyle = '#efe5d0';
      g.beginPath();
      g.arc(cx, cy, R * 0.046, 0, Math.PI * 2);
      g.fill();

      // Subtle marble veins & warm travertine stone grain
      g.strokeStyle = 'rgba(126, 98, 68, 0.18)';
      g.lineWidth = 1.8;
      for (let v = 0; v < 64; v++) {
        const vx = ((v * 239) % 1000) / 1000 * W;
        const vy = ((v * 419) % 1000) / 1000 * H;
        g.beginPath();
        g.moveTo(vx, vy);
        g.quadraticCurveTo(vx + ((v % 3) - 1) * 55, vy + 36, vx + ((v % 5) - 2) * 75, vy + 82);
        g.stroke();
      }
      for (let i = 0; i < 7500; i++) {
        const px = (i * 5381) % W;
        const py = (i * 8291) % H;
        g.fillStyle = (i & 1) ? 'rgba(255, 248, 232, 0.15)' : 'rgba(116, 88, 58, 0.13)';
        g.fillRect(px, py, 2, 2);
      }

      // Crisp carved radial stone slab joints
      g.strokeStyle = 'rgba(92, 70, 48, 0.48)';
      g.lineWidth = 2.6;
      for (let s = 0; s < SPOKES; s++) {
        const a = (s / SPOKES) * Math.PI * 2;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * R * 0.165, cy + Math.sin(a) * R * 0.165);
        g.lineTo(cx + Math.cos(a) * R * 0.985, cy + Math.sin(a) * R * 0.985);
        g.stroke();
      }

      // Concentric inlaid polished bronze rings
      for (let r = 0; r < RING_RADII.length; r++) {
        const rr = R * RING_RADII[r];
        g.strokeStyle = '#7e5214';
        g.lineWidth = r === 4 ? 14 : 10;
        g.beginPath();
        g.arc(cx, cy, rr, 0, Math.PI * 2);
        g.stroke();

        g.strokeStyle = '#d49d3e';
        g.lineWidth = r === 4 ? 7 : 5;
        g.beginPath();
        g.arc(cx, cy, rr, 0, Math.PI * 2);
        g.stroke();
      }
    }, 1, false, maxAniso);

    // Roughness map: Matte travertine stone (~205) vs glossy polished ivory marble (~66) vs mirror-polished bronze inlays (~34)!
    const roughnessMap = makeCanvasTex(1024, 1024, (g, W, H) => {
      const cx = W * 0.5;
      const cy = H * 0.5;
      const R = W * 0.5;

      // Matte travertine base
      g.fillStyle = 'rgb(206, 206, 206)';
      g.fillRect(0, 0, W, H);

      // Glossy marble bands
      const glossyBands = [
        { r0: 0.625, r1: 0.865, vA: 72, vB: 182, count: 24 },
        { r0: 0.365, r1: 0.625, vA: 196, vB: 68, count: 24 },
        { r0: 0.155, r1: 0.365, vA: 64, vB: 122, count: 16 },
      ];
      for (let b = 0; b < glossyBands.length; b++) {
        const bd = glossyBands[b];
        for (let i = 0; i < bd.count; i++) {
          const a0 = (i / bd.count) * Math.PI * 2;
          const a1 = ((i + 1) / bd.count) * Math.PI * 2;
          const v = (i % 2 === 0) ? bd.vA : bd.vB;
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.beginPath();
          g.arc(cx, cy, R * bd.r1, a0, a1);
          g.arc(cx, cy, R * bd.r0, a1, a0, true);
          g.closePath();
          g.fill();
        }
      }

      // Polished central medallion
      g.fillStyle = 'rgb(54, 54, 54)';
      g.beginPath();
      g.arc(cx, cy, R * 0.155, 0, Math.PI * 2);
      g.fill();

      // Matte recessed stone seams
      g.strokeStyle = 'rgb(235, 235, 235)';
      g.lineWidth = 4;
      for (let s = 0; s < SPOKES; s++) {
        const a = (s / SPOKES) * Math.PI * 2;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * R * 0.155, cy + Math.sin(a) * R * 0.155);
        g.lineTo(cx + Math.cos(a) * R * 0.985, cy + Math.sin(a) * R * 0.985);
        g.stroke();
      }

      // Mirror-polished bronze concentric rings
      for (let r = 0; r < RING_RADII.length; r++) {
        g.strokeStyle = 'rgb(34, 34, 34)';
        g.lineWidth = 10;
        g.beginPath();
        g.arc(cx, cy, R * RING_RADII[r], 0, Math.PI * 2);
        g.stroke();
      }
    }, 1, true, maxAniso);

    // Bump map: Carved radial stone joints, subtle pitting, raised bronze rings
    const bumpMap = makeCanvasTex(1024, 1024, (g, W, H) => {
      const cx = W * 0.5;
      const cy = H * 0.5;
      const R = W * 0.5;

      g.fillStyle = 'rgb(184, 184, 184)';
      g.fillRect(0, 0, W, H);

      for (let i = 0; i < 6000; i++) {
        const px = (i * 4999) % W;
        const py = (i * 7823) % H;
        g.fillStyle = (i & 1) ? 'rgba(218,218,218,0.22)' : 'rgba(148,148,148,0.22)';
        g.fillRect(px, py, 2, 2);
      }

      g.strokeStyle = 'rgb(48, 48, 48)';
      g.lineWidth = 3.5;
      for (let s = 0; s < SPOKES; s++) {
        const a = (s / SPOKES) * Math.PI * 2;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * R * 0.155, cy + Math.sin(a) * R * 0.155);
        g.lineTo(cx + Math.cos(a) * R * 0.985, cy + Math.sin(a) * R * 0.985);
        g.stroke();
      }

      for (let r = 0; r < RING_RADII.length; r++) {
        g.strokeStyle = 'rgb(238, 238, 238)';
        g.lineWidth = 9;
        g.beginPath();
        g.arc(cx, cy, R * RING_RADII[r], 0, Math.PI * 2);
        g.stroke();
      }
    }, 1, true, maxAniso);

    return { map, roughnessMap, bumpMap };
  }

  // Classical Fluted Marble Column PBR Maps
  function createFlutedMarblePBR(maxAniso) {
    const FLUTES = 14;
    const map = makeCanvasTex(256, 256, (g, W, H) => {
      const sw = W / FLUTES;
      for (let i = 0; i < FLUTES; i++) {
        const x = i * sw;
        const grad = g.createLinearGradient(x, 0, x + sw, 0);
        grad.addColorStop(0, '#fcf8ef');
        grad.addColorStop(0.22, '#dfd3be');
        grad.addColorStop(0.5, '#ede4d2');
        grad.addColorStop(0.84, '#f8f2e4');
        grad.addColorStop(1, '#fffdf7');
        g.fillStyle = grad;
        g.fillRect(x, 0, sw + 1, H);
      }
      // Subtle horizontal drum joints
      g.fillStyle = 'rgba(130, 108, 82, 0.22)';
      g.fillRect(0, H * 0.33, W, 2);
      g.fillRect(0, H * 0.67, W, 2);
    }, 1, false, maxAniso);

    const bumpMap = makeCanvasTex(256, 256, (g, W, H) => {
      const sw = W / FLUTES;
      for (let i = 0; i < FLUTES; i++) {
        const x = i * sw;
        const grad = g.createLinearGradient(x, 0, x + sw, 0);
        grad.addColorStop(0, 'rgb(245,245,245)');
        grad.addColorStop(0.5, 'rgb(70,70,70)');
        grad.addColorStop(1, 'rgb(245,245,245)');
        g.fillStyle = grad;
        g.fillRect(x, 0, sw + 1, H);
      }
    }, 1, true, maxAniso);

    return { map, bumpMap };
  }

  // Bright Mediterranean Cerulean Sky Dome Shader (#fff0d1 warm sunlit limestone horizon -> #3889e6 crisp Aegean zenith)
  function createMediterraneanSkyMaterial(isEnvMap) {
    const sunDir = new THREE.Vector3(0.42, 0.68, -0.60).normalize();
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
        '  vec3 groundTint = vec3(0.84, 0.81, 0.74);',
        '  vec3 horizon    = vec3(1.000, 0.941, 0.820);', // #fff0d1 warm sunlit limestone horizon
        '  vec3 midSky     = vec3(0.490, 0.745, 0.945);',
        '  vec3 zenith     = vec3(0.220, 0.537, 0.902);', // #3889e6 crisp Aegean blue zenith
        '  vec3 sky = mix(horizon, midSky, smoothstep(0.0, 0.30, max(h, 0.0)));',
        '  sky = mix(sky, zenith, smoothstep(0.24, 0.82, max(h, 0.0)));',
        '  vec3 col = mix(groundTint, sky, smoothstep(-0.12, 0.05, h));',
        '  // Sunlit Aegean cumulus wisps',
        '  if (h > 0.04 && h < 0.52) {',
        '    float w = sin(d.x * 7.5 + d.z * 4.5) * cos(d.z * 6.0 - d.x * 5.0);',
        '    float cloud = smoothstep(0.32, 0.86, w) * smoothstep(0.04, 0.16, h) * (1.0 - smoothstep(0.30, 0.52, h));',
        '    col = mix(col, vec3(1.0, 0.98, 0.94), cloud * 0.30);',
        '  }',
        '  // High glowing Mediterranean sun disc & radiant golden halo',
        '  float sunDot = max(dot(d, uSunDir), 0.0);',
        '  col += vec3(1.0, 0.92, 0.74) * pow(sunDot, 6.0) * (0.28 + uIsEnv * 0.25);',
        '  col += vec3(1.0, 0.96, 0.84) * pow(sunDot, 36.0) * (0.48 + uIsEnv * 0.32);',
        '  float disc = smoothstep(0.994, 0.9982, sunDot);',
        '  col += vec3(2.0, 1.82, 1.38) * disc * (1.0 + uIsEnv * 0.5);',
        '  // Extra Aegean sky reflection lobe in PMREM IBL for gleaming armor & bronze inlays',
        '  if (uIsEnv > 0.5) {',
        '    vec3 coolRim = normalize(vec3(-0.55, 0.45, 0.70));',
        '    col += vec3(0.40, 0.76, 1.0) * pow(max(dot(d, coolRim), 0.0), 3.0) * 0.45;',
        '  }',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });
  }

  // ===== SHARED GEOMETRIES & MATERIALS =====
  let GEO = null;
  let MAT = null;

  function initSharedAssets(maxAniso) {
    if (GEO) return;
    texCache.contactAO = createContactAOTexture();
    texCache.magnetVortex = createMagnetVortexTexture();
    texCache.fluted = createFlutedMarblePBR(maxAniso);

    GEO = {
      box: new THREE.BoxGeometry(1, 1, 1),
      aoPlane: new THREE.PlaneGeometry(1, 1),
      vortexPlane: new THREE.PlaneGeometry(2, 2),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 8),
      cyl16: new THREE.CylinderGeometry(1, 1, 1, 8),
      unitBody: new THREE.CylinderGeometry(0.27, 0.37, 0.74, 6, 1, true),
      unitHead: new THREE.SphereGeometry(0.27, 6, 5),
      unitShield: new THREE.BoxGeometry(0.09, 0.46, 0.42),
      unitGlow: new THREE.RingGeometry(0.80, 1.02, 8),
      cone: new THREE.ConeGeometry(1, 1, 6),
      cone6: new THREE.ConeGeometry(1, 1, 5),
      sphere: new THREE.SphereGeometry(1, 6, 5),
      octa: new THREE.OctahedronGeometry(1, 0),
      dodeca: new THREE.DodecahedronGeometry(1, 0),
      coin: new THREE.CylinderGeometry(0.36, 0.36, 0.10, 6),
      torusThin: new THREE.TorusGeometry(1, 0.042, 5, 16),
      torusThick: new THREE.TorusGeometry(1, 0.095, 4, 10),
      ringFlat: new THREE.RingGeometry(0.84, 1.0, 18),
      columnShaft: new THREE.CylinderGeometry(1.18, 1.38, 17.5, 8, 1, true),
    };

    // Align ALL flat XZ shapes into XZ so they spin strictly on rotation.y (NEVER rotation.z!)
    GEO.aoPlane.rotateX(-Math.PI * 0.5);
    GEO.vortexPlane.rotateX(-Math.PI * 0.5);
    GEO.torusThin.rotateX(-Math.PI * 0.5);
    GEO.torusThick.rotateX(-Math.PI * 0.5);
    GEO.ringFlat.rotateX(-Math.PI * 0.5);
    GEO.unitGlow.rotateX(-Math.PI * 0.5);
    GEO.coin.rotateX(Math.PI * 0.5);

    const std = (color, roughness, metalness, extra) => new THREE.MeshStandardMaterial(Object.assign({
      color,
      roughness: roughness ?? 0.5,
      metalness: metalness ?? 0.12,
      envMapIntensity: 1.12,
    }, extra || {}));

    MAT = {
      contactAO: new THREE.MeshBasicMaterial({
        map: texCache.contactAO,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
      instAO: new THREE.MeshBasicMaterial({
        map: texCache.contactAO,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      }),
      instBody: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.36,
        metalness: 0.36,
        envMapIntensity: 1.25,
      }),
      instHead: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.28,
        metalness: 0.44,
        envMapIntensity: 1.35,
      }),
      instCrest: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.25,
        metalness: 0.48,
        envMapIntensity: 1.35,
      }),
      instWeapon: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.18,
        metalness: 0.82,
        envMapIntensity: 1.48,
      }),
      instShield: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.26,
        metalness: 0.56,
        envMapIntensity: 1.38,
      }),
      instGlow: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
      coinInst: new THREE.MeshStandardMaterial({
        color: '#ffd654',
        emissive: '#e89b1e',
        emissiveIntensity: 0.58,
        roughness: 0.16,
        metalness: 0.90,
        envMapIntensity: 1.55,
      }),
      sparkInst: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        toneMapped: false,
      }),
      marbleLight: std('#f6f0e4', 0.48, 0.05, { envMapIntensity: 1.0 }),
      marbleMid: std('#e8decb', 0.58, 0.05, { envMapIntensity: 0.95 }),
      marbleShadow: std('#d5c7af', 0.66, 0.05, { envMapIntensity: 0.85 }),
      marbleFluted: new THREE.MeshStandardMaterial({
        map: texCache.fluted.map,
        bumpMap: texCache.fluted.bumpMap,
        bumpScale: 0.12,
        roughness: 0.42,
        metalness: 0.06,
        envMapIntensity: 1.05,
      }),
      terracotta: std('#d47f57', 0.72, 0.04, { envMapIntensity: 0.8 }),
      bronze: std('#c8903a', 0.24, 0.82, { envMapIntensity: 1.48 }),
      bronzeDark: std('#785322', 0.38, 0.72, { envMapIntensity: 1.25 }),
      gold: std('#f7c645', 0.16, 0.90, { emissive: '#c98212', emissiveIntensity: 0.36, envMapIntensity: 1.55 }),
      goldHDR: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.42, 0.45), toneMapped: false }),
      flameOuter: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.15, 0.64, 0.10), transparent: true, opacity: 0.90, toneMapped: false }),
      flameCore: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.35, 1.88, 0.62), transparent: true, opacity: 0.96, toneMapped: false }),
      pennantBlue: std('#2c7de3', 0.62, 0.05, { side: THREE.DoubleSide }),
      pennantGold: std('#e5ab36', 0.48, 0.25, { side: THREE.DoubleSide }),
      aegeanSea: std('#3f96e2', 0.18, 0.14, { envMapIntensity: 1.35 }),
      cypress: std('#2f6c4f', 0.78, 0.03, { envMapIntensity: 0.75 }),
      hornIvory: std('#fbf4e2', 0.36, 0.08, { envMapIntensity: 1.1 }),
      bossCrimsonHDR: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 0.35, 0.24), toneMapped: false }),
      vortexGold: new THREE.MeshBasicMaterial({
        map: texCache.magnetVortex,
        color: new THREE.Color(1.38, 1.08, 0.36),
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
      chestBeam: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.75, 1.35, 0.48),
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
      playerRing: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.4, 1.12, 0.46),
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
      bossRing: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.85, 0.36, 0.24),
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    };
  }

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

  // ===== 3D COLOSSEUM ARCHITECTURE BUILDER (INSTANCED FOR 60 FPS) =====
  function buildColosseumWorld(worldGroup, maxAniso) {
    const floorPBR = createColosseumFloorPBR(maxAniso);

    // 1. Circular Ivory-Marble & Terracotta Colosseum Arena Floor
    const floorTop = new THREE.Mesh(
      new THREE.CircleGeometry(FLOOR_RADIUS, 40),
      new THREE.MeshStandardMaterial({
        map: floorPBR.map,
        roughnessMap: floorPBR.roughnessMap,
        bumpMap: floorPBR.bumpMap,
        bumpScale: 0.10,
        roughness: 1.0,
        metalness: 0.18,
        envMapIntensity: 1.32,
      })
    );
    floorTop.rotation.x = -Math.PI * 0.5;
    floorTop.position.y = 0;
    floorTop.receiveShadow = true;
    worldGroup.add(floorTop);

    const tmpObj = new THREE.Group();
    const tmpPMat = new THREE.Matrix4();
    const tmpLMat = new THREE.Matrix4();
    const tmpFMat = new THREE.Matrix4();
    function pushM(arr, sx, sy, sz, px, py, pz, rx, ry, rz, parentMat) {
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
    function commitInst(geo, mat, mats, recvShadow) {
      if (!mats.length) return null;
      const im = new THREE.InstancedMesh(geo, mat, mats.length);
      for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
      im.instanceMatrix.needsUpdate = true;
      im.frustumCulled = false;
      im.castShadow = false;
      im.receiveShadow = !!recvShadow;
      worldGroup.add(im);
      return im;
    }

    // Physical polished bronze concentric rings inlaid flush on marble (batched)
    const floorRings = [];
    const ringScales = [9.3, 21.9, 37.5, 51.9];
    for (let i = 0; i < ringScales.length; i++) {
      pushM(floorRings, ringScales[i], 0.22, ringScales[i], 0, 0.02, 0);
    }
    commitInst(GEO.torusThin, MAT.bronze, floorRings, true);

    // Monumental stepped marble plinth beneath arena + outer Aegean sea horizon plane
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(FLOOR_RADIUS + 0.8, FLOOR_RADIUS + 3.2, 4.2, 40), MAT.marbleMid);
    plinth.position.y = -2.14;
    plinth.receiveShadow = true;
    worldGroup.add(plinth);

    const seaPlane = new THREE.Mesh(new THREE.PlaneGeometry(680, 680), MAT.aegeanSea);
    seaPlane.rotation.x = -Math.PI * 0.5;
    seaPlane.position.y = -4.0;
    worldGroup.add(seaPlane);

    // Low sculpted travertine inner arena coping wall (radius 58.6)
    const curbWall = new THREE.Mesh(new THREE.TorusGeometry(58.8, 0.95, 6, 40), MAT.marbleLight);
    curbWall.rotation.x = -Math.PI * 0.5;
    curbWall.position.y = 0.65;
    curbWall.receiveShadow = true;
    worldGroup.add(curbWall);

    // Solid Stepped Colosseum Spectator Amphitheater Terraces
    const tiers = [
      { rIn: 59.2, rOut: 64.5, h: 1.8, mat: MAT.marbleMid },
      { rIn: 64.2, rOut: 69.5, h: 3.6, mat: MAT.marbleLight },
      { rIn: 69.2, rOut: 74.8, h: 5.5, mat: MAT.terracotta },
      { rIn: 74.5, rOut: 80.0, h: 7.4, mat: MAT.marbleShadow },
    ];
    for (let t = 0; t < tiers.length; t++) {
      const td = tiers[t];
      const riserMat = td.mat.clone();
      riserMat.side = THREE.DoubleSide;
      const riser = new THREE.Mesh(new THREE.CylinderGeometry(td.rIn, td.rIn, td.h, 36, 1, true), riserMat);
      riser.position.y = td.h * 0.5;
      worldGroup.add(riser);

      const outer = new THREE.Mesh(new THREE.CylinderGeometry(td.rOut, td.rOut + 0.6, td.h, 36, 1, true), td.mat);
      outer.position.y = td.h * 0.5;
      worldGroup.add(outer);

      const cap = new THREE.Mesh(new THREE.RingGeometry(td.rIn, td.rOut, 36), td.mat);
      cap.rotation.x = -Math.PI * 0.5;
      cap.position.y = td.h;
      cap.receiveShadow = true;
      worldGroup.add(cap);
    }

    // Collect batched transforms for columns, braziers, flagpoles, statues & cypresses
    const aoMats = [];
    const mLightBoxes = [], mMidBoxes = [], mLightCyls = [], mMidCyls = [], mLightSpheres = [], mLightShields = [];
    const colShafts = [], mMidToruses = [], bronzeToruses = [], goldToruses = [];
    const bronzeCyls = [], bronzeDarkCyls = [], bronzeBoxes = [], goldSpheres = [];
    const cypressCones = [];

    // 2. 24 Towering 3D Fluted Classical Marble Columns
    const COL_COUNT = 24;
    const COL_R = 61.5;
    for (let i = 0; i < COL_COUNT; i++) {
      const a = (i / COL_COUNT) * Math.PI * 2;
      tmpObj.position.set(Math.cos(a) * COL_R, 1.8, Math.sin(a) * COL_R);
      tmpObj.rotation.set(0, -a, 0);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      tmpPMat.copy(tmpObj.matrix);

      pushM(aoMats, 5.2, 1, 5.2, 0, 0.04, 0, 0, 0, 0, tmpPMat);
      pushM(mLightBoxes, 3.4, 1.15, 3.4, 0, 0.58, 0, 0, 0, 0, tmpPMat);
      pushM(mMidToruses, 1.48, 1.6, 1.48, 0, 1.28, 0, 0, 0, 0, tmpPMat);
      pushM(colShafts, 1, 1, 1, 0, 10.1, 0, 0, 0, 0, tmpPMat);
      pushM(bronzeToruses, 1.28, 0.95, 1.28, 0, 18.85, 0, 0, 0, 0, tmpPMat);
      pushM(mLightCyls, 1.56, 0.78, 1.56, 0, 19.4, 0, 0, 0, 0, tmpPMat);
      pushM(mLightBoxes, 3.5, 0.88, 3.5, 0, 20.1, 0, 0, 0, 0, tmpPMat);
    }

    // Grand Marble Entablature / Architrave Ring atop columns
    const architrave = new THREE.Mesh(new THREE.TorusGeometry(COL_R, 1.55, 6, 40), MAT.marbleLight);
    architrave.rotation.x = -Math.PI * 0.5;
    architrave.position.y = 22.8;
    worldGroup.add(architrave);

    const bronzeFrieze = new THREE.Mesh(new THREE.TorusGeometry(COL_R - 1.15, 0.36, 6, 40), MAT.bronze);
    bronzeFrieze.rotation.x = -Math.PI * 0.5;
    bronzeFrieze.position.y = 22.85;
    worldGroup.add(bronzeFrieze);

    // 3. 12 Fluttering Cerulean & Olympic-Gold Pennants + 12 Glowing Olympic Fire Braziers (Instanced!)
    gfx.pennants = [];
    gfx.braziers = [];
    const flagGeo = new THREE.PlaneGeometry(4.4, 2.1, 1, 1);
    const trimGeo = new THREE.PlaneGeometry(4.4, 0.32, 1, 1);
    gfx.instBrazierOut = new THREE.InstancedMesh(GEO.cone6, MAT.flameOuter, 36);
    gfx.instBrazierOut.frustumCulled = false;
    gfx.instBrazierIn = new THREE.InstancedMesh(GEO.cone6, MAT.flameCore, 12);
    gfx.instBrazierIn.frustumCulled = false;
    worldGroup.add(gfx.instBrazierOut);
    worldGroup.add(gfx.instBrazierIn);

    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * Math.PI * 2;
      const bx = Math.cos(a) * 58.2;
      const bz = Math.sin(a) * 58.2;

      pushM(mMidCyls, 1.45, 2.2, 1.45, bx, 0.95 + 1.1, bz);
      pushM(bronzeDarkCyls, 0.82, 1.6, 0.82, bx, 0.95 + 2.85, bz);
      pushM(bronzeCyls, 1.65, 0.68, 1.65, bx, 0.95 + 3.85, bz);
      pushM(goldToruses, 1.55, 0.85, 1.55, bx, 0.95 + 4.22, bz);
      gfx.braziers.push({ x: bx, y: 0.95, z: bz, phase: i * 0.9, rotY: i * 0.5 });

      const pa = (i / 12) * Math.PI * 2 + Math.PI / 24;
      const px = Math.cos(pa) * 59.8;
      const pz = Math.sin(pa) * 59.8;
      const pRotY = -pa + Math.PI * 0.5;
      pushM(bronzeCyls, 0.16, 15.5, 0.16, px, 1.6 + 7.75, pz);
      pushM(goldSpheres, 0.36, 0.36, 0.36, px, 1.6 + 15.65, pz);

      const poleGrp = new THREE.Group();
      poleGrp.position.set(px, 1.6, pz);
      poleGrp.rotation.y = pRotY;
      const flag = new THREE.Mesh(flagGeo, (i % 2 === 0) ? MAT.pennantBlue : MAT.pennantGold);
      flag.position.set(2.25, 13.6, 0);
      poleGrp.add(flag);
      const trim = new THREE.Mesh(trimGeo, i % 2 === 0 ? MAT.pennantGold : MAT.pennantBlue);
      trim.position.set(2.25, 12.75, 0.04);
      poleGrp.add(trim);
      worldGroup.add(poleGrp);
      gfx.pennants.push({ flag, trim, phase: i * 1.15 });
    }

    // 4. 8 Sculpted Classical Marble Hero Statues (batched into InstancedMeshes!)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      tmpObj.position.set(Math.cos(a) * 65.8, 4.2, Math.sin(a) * 65.8);
      tmpObj.rotation.set(0, -a - Math.PI * 0.5, 0);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      tmpPMat.copy(tmpObj.matrix);

      pushM(aoMats, 5.4, 1, 5.4, 0, 0.04, 0, 0, 0, 0, tmpPMat);
      pushM(mMidBoxes, 3.8, 2.8, 3.8, 0, 1.4, 0, 0, 0, 0, tmpPMat);
      pushM(mLightBoxes, 3.0, 0.7, 3.0, 0, 3.1, 0, 0, 0, 0, tmpPMat);
      pushM(mLightCyls, 1.35, 4.8, 1.2, 0, 5.8, 0, 0, 0, 0, tmpPMat);
      pushM(mMidBoxes, 2.8, 1.2, 1.35, 0, 7.6, 0, 0, 0, 0, tmpPMat);
      pushM(mLightSpheres, 1.0, 1.06, 1.0, 0, 9.35, 0, 0, 0, 0, tmpPMat);
      pushM(bronzeBoxes, 0.30, 0.95, 1.45, 0, 10.35, 0, 0, 0, 0, tmpPMat);
      pushM(bronzeCyls, 0.14, 9.5, 0.14, 1.85, 8.2, 0.3, 0, 0, 0, tmpPMat);
      pushM(mLightShields, 1.65, 4.5, 4.5, -1.65, 6.7, 0.35, 0, 0, 0, tmpPMat);
    }

    // 5. Distant Sunlit Mediterranean Cypress Trees (batched!)
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.12;
      const dist = 85 + (i % 3) * 8;
      const tx = Math.cos(a) * dist;
      const tz = Math.sin(a) * dist;
      pushM(bronzeDarkCyls, 0.6, 5.0, 0.6, tx, 1.5 + 2.5, tz);
      pushM(cypressCones, 2.8, 16.5, 2.8, tx, 1.5 + 12.2, tz);
    }

    commitInst(GEO.aoPlane, MAT.contactAO, aoMats, false);
    commitInst(GEO.box, MAT.marbleLight, mLightBoxes, true);
    commitInst(GEO.box, MAT.marbleMid, mMidBoxes, true);
    commitInst(GEO.cyl, MAT.marbleLight, mLightCyls, false);
    commitInst(GEO.cyl, MAT.marbleMid, mMidCyls, false);
    commitInst(GEO.sphere, MAT.marbleLight, mLightSpheres, false);
    commitInst(GEO.unitShield, MAT.marbleLight, mLightShields, false);
    commitInst(GEO.columnShaft, MAT.marbleFluted, colShafts, true);
    commitInst(GEO.torusThick, MAT.marbleMid, mMidToruses, false);
    commitInst(GEO.torusThick, MAT.bronze, bronzeToruses, false);
    commitInst(GEO.torusThick, MAT.gold, goldToruses, false);
    commitInst(GEO.cyl, MAT.bronze, bronzeCyls, false);
    commitInst(GEO.cyl, MAT.bronzeDark, bronzeDarkCyls, false);
    commitInst(GEO.box, MAT.bronze, bronzeBoxes, false);
    commitInst(GEO.sphere, MAT.gold, goldSpheres, false);
    commitInst(GEO.cone, MAT.cypress, cypressCones, false);
  }

  // ===== ARTICULATED 3D COMMANDER BUILDERS (PLAYER / RIVAL / APEX MINOTAUR TITAN) =====
  function buildCommanderMesh(spec, isPlayer, isBoss) {
    const root = new THREE.Group();

    // Grounded Contact AO Decal
    const ao = new THREE.Mesh(GEO.aoPlane, MAT.contactAO);
    const aoSz = isBoss ? 5.6 : (isPlayer ? 3.2 : 2.8);
    ao.scale.set(aoSz, 1, aoSz);
    ao.position.y = 0.04;
    root.add(ao);

    // Command XZ Ring (spins strictly on rotation.y!)
    const ringMat = isBoss ? MAT.bossRing : (isPlayer ? MAT.playerRing : new THREE.MeshBasicMaterial({
      color: spec.dot,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const cmdRing = new THREE.Mesh(GEO.ringFlat, ringMat);
    const ringR = isBoss ? 2.85 : (isPlayer ? 1.85 : 1.55);
    cmdRing.scale.set(ringR, 1, ringR);
    cmdRing.position.y = 0.06;
    root.add(cmdRing);

    // Articulated body rig (hops & leans into march!)
    const rig = new THREE.Group();
    root.add(rig);

    const cacheKey = isPlayer ? '__player' : (isBoss ? '__boss' : spec.name);
    let mats = !isPlayer ? gfx.commanderMatCache[cacheKey] : null;
    if (!mats) {
      mats = {
        tunicMat: new THREE.MeshStandardMaterial({
          color: spec.tunic,
          roughness: 0.44,
          metalness: 0.18,
          envMapIntensity: 1.15,
        }),
        armorMat: new THREE.MeshStandardMaterial({
          color: spec.armor,
          roughness: 0.22,
          metalness: 0.68,
          envMapIntensity: 1.45,
        }),
        crestMat: new THREE.MeshStandardMaterial({
          color: spec.crest,
          roughness: 0.28,
          metalness: 0.36,
          envMapIntensity: 1.3,
        }),
        weaponMat: new THREE.MeshStandardMaterial({
          color: isBoss ? '#e0a23b' : '#f2f6fc',
          roughness: 0.16,
          metalness: 0.88,
          emissive: '#000000',
          emissiveIntensity: 0,
          envMapIntensity: 1.55,
        }),
        shieldMat: new THREE.MeshStandardMaterial({
          color: spec.shield,
          roughness: 0.24,
          metalness: 0.62,
          envMapIntensity: 1.4,
        }),
      };
      if (!isPlayer) gfx.commanderMatCache[cacheKey] = mats;
    }
    const { tunicMat, armorMat, crestMat, weaponMat, shieldMat } = mats;

    const parts = {
      root, rig, ao, cmdRing,
      tunicMat, armorMat, crestMat, weaponMat, shieldMat,
      weaponPivot: null,
      cape: null,
      crest: null,
      visor: null,
      halo: null,
      crown: null,
      vortexOuter: null,
      vortexInner: null,
    };

    if (isBoss) {
      // Giant Crimson-Horned 3D Minotaur / Colosseum Titan!
      const s = 1.95;
      rig.scale.set(s, s, s);
      addPart(rig, GEO.cyl, tunicMat, 0.68, 1.18, 0.62, 0, 0.72, 0, true); // Massive torso
      addPart(rig, GEO.box, armorMat, 1.42, 0.56, 0.88, 0, 1.18, 0, true); // Armored chest & pauldrons
      addPart(rig, GEO.sphere, MAT.bronze, 0.36, 0.34, 0.36, -0.78, 1.24, 0, false);
      addPart(rig, GEO.sphere, MAT.bronze, 0.36, 0.34, 0.36, 0.78, 1.24, 0, false);
      // Minotaur horned head
      addPart(rig, GEO.box, armorMat, 0.72, 0.64, 0.76, 0, 1.72, 0.08, false);
      addPart(rig, GEO.box, tunicMat, 0.52, 0.34, 0.42, 0, 1.54, 0.44, false); // Snout
      // Glowing HDR crimson eyes
      addPart(rig, GEO.sphere, MAT.bossCrimsonHDR, 0.11, 0.09, 0.09, -0.19, 1.76, 0.46, false);
      addPart(rig, GEO.sphere, MAT.bossCrimsonHDR, 0.11, 0.09, 0.09, 0.19, 1.76, 0.46, false);
      // Twin massive curved ivory-gold horns
      addPart(rig, GEO.cone, MAT.hornIvory, 0.18, 0.92, 0.18, -0.58, 2.08, 0.05, false, 0.12, 0, 0.72);
      addPart(rig, GEO.cone, MAT.hornIvory, 0.18, 0.92, 0.18, 0.58, 2.08, 0.05, false, 0.12, 0, -0.72);
      // Flowing crimson war cape
      parts.cape = addPart(rig, GEO.box, tunicMat, 1.05, 1.15, 0.12, 0, 0.86, -0.54, false, 0.24, 0, 0);
      // Giant double-headed bronze battle axe
      const wp = new THREE.Group();
      wp.position.set(0.88, 1.0, 0.22);
      addPart(wp, GEO.cyl, MAT.bronzeDark, 0.08, 2.2, 0.08, 0, 0.55, 0.1, false, 0.22, 0, 0);
      addPart(wp, GEO.box, weaponMat, 0.14, 0.68, 0.96, 0, 1.38, 0.28, true, 0.22, 0, 0);
      addPart(wp, GEO.box, MAT.bossCrimsonHDR, 0.16, 0.56, 0.14, 0, 1.38, 0.74, false, 0.22, 0, 0);
      rig.add(wp);
      parts.weaponPivot = wp;
    } else {
      // Chunky Clash-Mini Hero Commander
      const s = isPlayer ? 1.32 : 1.18;
      rig.scale.set(s, s, s);
      // Torso + cuirass + shoulder pauldrons
      addPart(rig, GEO.cyl, tunicMat, 0.48, 0.92, 0.46, 0, 0.54, 0, true);
      addPart(rig, GEO.box, armorMat, 0.92, 0.44, 0.62, 0, 0.86, 0, true);
      addPart(rig, GEO.sphere, armorMat, 0.26, 0.24, 0.26, -0.54, 0.96, 0, false);
      addPart(rig, GEO.sphere, armorMat, 0.26, 0.24, 0.26, 0.54, 0.96, 0, false);

      // Helmeted head + articulated crest
      addPart(rig, GEO.sphere, armorMat, 0.44, 0.45, 0.44, 0, 1.44, 0, false);
      parts.crest = addPart(rig, GEO.box, crestMat, 0.15, 0.42, 0.74, 0, 1.88, -0.04, false);

      // Heraldic cape
      parts.cape = addPart(rig, GEO.box, tunicMat, 0.78, 0.92, 0.10, 0, 0.68, -0.44, false, 0.22, 0, 0);

      // Left shield
      addPart(rig, GEO.unitShield, shieldMat, 1.3, 1.45, 1.45, -0.62, 0.78, 0.26, false, 0, 0.35, 0);

      // Right weapon pivot (swings on march & clash!)
      const wp = new THREE.Group();
      wp.position.set(0.62, 0.82, 0.16);
      addPart(wp, GEO.box, weaponMat, 0.11, 1.35, 0.18, 0, 0.56, 0.18, false, 0.35, 0, 0);
      addPart(wp, GEO.box, MAT.gold, 0.34, 0.10, 0.16, 0, 0.08, 0.08, false, 0.35, 0, 0);
      rig.add(wp);
      parts.weaponPivot = wp;

      if (isPlayer) {
        // LV5 Neon-Cyan Cyber Visor (shown on Tier 5+)
        parts.visor = new THREE.Mesh(
          GEO.box,
          new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.9, 2.2), toneMapped: false })
        );
        parts.visor.scale.set(0.68, 0.17, 0.24);
        parts.visor.position.set(0, 1.46, 0.35);
        parts.visor.visible = false;
        rig.add(parts.visor);

        // LV4+ Floating Energy Halo Ring (spins strictly on rotation.y!)
        parts.halo = new THREE.Mesh(
          GEO.torusThin,
          new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.55, 0.52), toneMapped: false })
        );
        parts.halo.scale.set(0.95, 1.4, 0.95);
        parts.halo.position.set(0, 2.15, 0);
        parts.halo.visible = false;
        rig.add(parts.halo);

        // LV6 Floating 3D Celestial Crown (shown on Tier 6 Galaxy God!)
        const crown = new THREE.Group();
        crown.position.set(0, 2.38, 0);
        addPart(crown, GEO.torusThick, MAT.goldHDR, 0.42, 0.7, 0.42, 0, 0, 0, false);
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2;
          addPart(crown, GEO.cone6, MAT.goldHDR, 0.10, 0.34, 0.10, Math.cos(ang) * 0.40, 0.18, Math.sin(ang) * 0.40, false);
        }
        crown.visible = false;
        rig.add(crown);
        parts.crown = crown;

        // Berserk Magnet Swirling Golden XZ Vortex (spins strictly on rotation.y!)
        const vOut = new THREE.Mesh(GEO.vortexPlane, MAT.vortexGold);
        vOut.position.y = 0.12;
        vOut.visible = false;
        root.add(vOut);
        parts.vortexOuter = vOut;

        const vIn = new THREE.Mesh(GEO.torusThin, MAT.goldHDR);
        vIn.position.y = 0.18;
        vIn.visible = false;
        root.add(vIn);
        parts.vortexInner = vIn;
      }
    }

    return parts;
  }

  function applyTierToPlayerCommander(parts, tierIdx) {
    const t = TIERS[clamp(tierIdx, 0, TIERS.length - 1)];
    parts.tunicMat.color.set(t.tunic);
    parts.armorMat.color.set(t.armor);
    parts.armorMat.emissive.set(t.emissive);
    parts.armorMat.emissiveIntensity = t.emissiveInt * 0.45;
    parts.crestMat.color.set(t.crest);
    parts.shieldMat.color.set(t.shield);
    parts.weaponMat.color.set(t.weapon);
    parts.weaponMat.emissive.set(t.halo || '#000000');
    parts.weaponMat.emissiveIntensity = t.lv >= 4 ? 1.15 : 0.0;

    const baseS = 1.28 + tierIdx * 0.085;
    parts.rig.scale.set(baseS, baseS, baseS);
    parts.crest.scale.set(0.15 + tierIdx * 0.02, 0.36 + tierIdx * 0.07, 0.66 + tierIdx * 0.07);
    if (parts.visor) parts.visor.visible = tierIdx >= 4;
    if (parts.halo) {
      parts.halo.visible = tierIdx >= 3;
      if (tierIdx === 3) parts.halo.material.color.setRGB(2.0, 1.55, 0.45);
      else if (tierIdx === 4) parts.halo.material.color.setRGB(0.32, 1.9, 2.2);
      else if (tierIdx >= 5) parts.halo.material.color.setRGB(1.55, 0.78, 2.35);
    }
    if (parts.crown) parts.crown.visible = tierIdx >= 5;
  }

  // ===== 3D GLOWING GOLD TREASURE CHEST BUILDER =====
  function buildChestMesh() {
    const root = new THREE.Group();
    const ao = new THREE.Mesh(GEO.aoPlane, MAT.contactAO);
    ao.scale.set(3.4, 1, 3.4);
    ao.position.y = 0.04;
    root.add(ao);

    // XZ pulse ring (spins strictly on rotation.y!)
    const ring = new THREE.Mesh(GEO.torusThin, MAT.goldHDR);
    ring.scale.set(1.7, 1, 1.7);
    ring.position.y = 0.09;
    root.add(ring);

    // Radiant upward HDR light shaft
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.45, 7.5, 8, 1, true), MAT.chestBeam);
    beam.position.y = 3.8;
    root.add(beam);

    const body = new THREE.Group();
    body.position.y = 0.55;
    addPart(body, GEO.box, MAT.bronzeDark, 1.9, 1.05, 1.35, 0, 0.52, 0, true);
    addPart(body, GEO.cyl, MAT.gold, 0.68, 1.92, 0.68, 0, 1.06, 0, true, 0, 0, Math.PI * 0.5);
    // Gold straps & clasp
    addPart(body, GEO.box, MAT.gold, 0.22, 1.25, 1.44, -0.62, 0.64, 0, false);
    addPart(body, GEO.box, MAT.gold, 0.22, 1.25, 1.44, 0.62, 0.64, 0, false);
    addPart(body, GEO.box, MAT.goldHDR, 0.34, 0.38, 0.24, 0, 0.94, 0.70, false);
    root.add(body);

    return { root, body, ring, beam };
  }

  // ===== 2-PASS CINEMATIC POST-PROCESSING (HALF-FLOAT BLOOM + ACES FILMIC + AEGEAN/LIMESTONE SPLIT-TONE) =====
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

      // Pass 1: Soft-knee HDR bright extract + horizontal Gaussian blur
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
          '  float thr = 1.06;',
          '  float knee = 0.32;',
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

      // Composite: ACES Filmic (uExposure: 0.86) + HDR Bloom (uBloomStrength: 0.25) + Cool-Aegean Shadow / Warm-Limestone Highlight Split-Tone
      const compositeMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tScene: { value: sceneRT.texture },
          tBloom: { value: bloomB.texture },
          uExposure: { value: 0.86 },
          uBloomStrength: { value: 0.25 },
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
          '  // Split-tone: cool Aegean shadows + warm sunlit limestone highlights',
          '  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  vec3 shadowAegean = vec3(0.945, 0.985, 1.055);',
          '  vec3 highlightLimestone = vec3(1.045, 1.015, 0.945);',
          '  col *= mix(shadowAegean, highlightLimestone, smoothstep(0.18, 0.80, luma));',
          '  // Gentle S-curve micro-contrast & Mediterranean vibrancy',
          '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.11);',
          '  float satLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  col = clamp(mix(vec3(satLuma), col, 1.12), 0.0, 1.0);',
          '  // Airy sunlit vignette',
          '  vec2 p = vUv * 2.0 - 1.0;',
          '  float vig = 1.0 - 0.10 * smoothstep(0.48, 1.48, dot(p, p));',
          '  col *= vig;',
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
        sceneRT, bloomA, bloomB, postCam,
        sceneBright, sceneBlurV, sceneComp,
        brightBlurHMat, blurVMat, compositeMat,
      };
    } catch (_) {
      return null;
    }
  }

  // ===== THREE.JS SCENE GRAPH =====
  const gfx = {
    renderer: null,
    scene: null,
    camera: null,
    skyDome: null,
    sunLight: null,
    worldGroup: null,
    commandersGroup: null,
    chestsGroup: null,
    fx3dGroup: null,
    instAO: null,
    instBody: null,
    instHead: null,
    instCrest: null,
    instWeapon: null,
    instShield: null,
    instGlow: null,
    instCoins: null,
    instSparks: null,
    instBrazierOut: null,
    instBrazierIn: null,
    pennants: [],
    braziers: [],
    post: null,
    dummyMat: new THREE.Matrix4(),
    dummyPos: new THREE.Vector3(),
    dummyQuat: new THREE.Quaternion(),
    identityQuat: new THREE.Quaternion(),
    dummyScale: new THREE.Vector3(),
    dummyEuler: new THREE.Euler(),
    tmpColor: new THREE.Color(),
    tmpV: new THREE.Vector3(),
    camPos: new THREE.Vector3(0, 22, 26),
    camLook: new THREE.Vector3(0, 1, 0),
    instancedWarriors: 0,
    commanderMatCache: Object.create(null),
  };

  function resizeViewport() {
    viewW = document.body.clientWidth || window.innerWidth || 720;
    viewH = document.body.clientHeight || window.innerHeight || 1280;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    fxDpr = dpr;

    if (ui && ui.fxCanvas) {
      ui.fxCanvas.width = Math.max(1, Math.round(viewW * dpr));
      ui.fxCanvas.height = Math.max(1, Math.round(viewH * dpr));
    }

    if (gfx.renderer && gfx.camera) {
      gfx.renderer.setPixelRatio(dpr);
      gfx.renderer.setSize(viewW, viewH, false);
      gfx.camera.aspect = viewW / Math.max(1, viewH);
      gfx.camera.updateProjectionMatrix();

      if (gfx.post && gfx.post.enabled) {
        const rw = Math.max(2, Math.round(viewW * dpr));
        const rh = Math.max(2, Math.round(viewH * dpr));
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

  function initThreeScene() {
    const renderer = new THREE.WebGLRenderer({
      canvas: ui.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    gfx.renderer = renderer;

    const maxAniso = renderer.capabilities && renderer.capabilities.getMaxAnisotropy
      ? renderer.capabilities.getMaxAnisotropy() : 4;
    initSharedAssets(maxAniso);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#e9e6dc');
    scene.fog = new THREE.FogExp2('#e9e6dc', 0.0032);
    gfx.scene = scene;

    // Procedural Mediterranean Cerulean Sky Dome baked into PMREMGenerator IBL
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.add(new THREE.Mesh(
        new THREE.SphereGeometry(20, 18, 12),
        createMediterraneanSkyMaterial(true)
      ));
      const envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch (_) {}

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(280, 18, 12),
      createMediterraneanSkyMaterial(false)
    );
    scene.add(skyDome);
    gfx.skyDome = skyDome;

    const camera = new THREE.PerspectiveCamera(44, viewW / Math.max(1, viewH), 0.5, 380);
    gfx.camera = camera;

    // 3-Point Sun-Drenched Mediterranean Lighting
    const hemi = new THREE.HemisphereLight('#fffaf0', '#b89f7d', 1.18);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff2d6', 1.7);
    sun.position.set(28, 46, -34);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 6;
    sun.shadow.camera.far = 160;
    sun.shadow.camera.left = -30;
    sun.shadow.camera.right = 30;
    sun.shadow.camera.top = 30;
    sun.shadow.camera.bottom = -30;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
    scene.add(sun.target);
    gfx.sunLight = sun;

    // Cool Aegean Sky Rim Light
    const rim = new THREE.DirectionalLight('#5cb3ff', 0.58);
    rim.position.set(-34, 24, 38);
    scene.add(rim);

    // Colosseum World Group
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);
    gfx.worldGroup = worldGroup;
    buildColosseumWorld(worldGroup, maxAniso);

    // Dynamic Scene Groups
    gfx.commandersGroup = new THREE.Group();
    gfx.chestsGroup = new THREE.Group();
    gfx.fx3dGroup = new THREE.Group();
    scene.add(gfx.commandersGroup);
    scene.add(gfx.chestsGroup);
    scene.add(gfx.fx3dGroup);

    // 60fps InstancedMesh Pools for Evolving 3D Mini-Army Legions & Recruits
    const makeInst = (geo, mat, maxCount, castShadow, receiveShadow) => {
      const m = new THREE.InstancedMesh(geo, mat, maxCount);
      m.count = 0;
      m.frustumCulled = false;
      m.castShadow = !!castShadow;
      m.receiveShadow = !!receiveShadow;
      // Pre-initialize instanceColor buffer cleanly
      const c = new THREE.Color('#ffffff');
      for (let i = 0; i < maxCount; i++) m.setColorAt(i, c);
      scene.add(m);
      return m;
    };

    gfx.instAO = new THREE.InstancedMesh(GEO.aoPlane, MAT.instAO, MAX_INST_UNITS);
    gfx.instAO.count = 0;
    gfx.instAO.frustumCulled = false;
    scene.add(gfx.instAO);

    gfx.instBody = makeInst(GEO.unitBody, MAT.instBody, MAX_INST_UNITS, true, true);
    gfx.instHead = makeInst(GEO.unitHead, MAT.instHead, MAX_INST_UNITS, false, true);
    gfx.instCrest = makeInst(GEO.box, MAT.instCrest, MAX_INST_UNITS, false, true);
    gfx.instWeapon = makeInst(GEO.box, MAT.instWeapon, MAX_INST_UNITS, false, false);
    gfx.instShield = makeInst(GEO.unitShield, MAT.instShield, MAX_INST_UNITS, false, true);
    gfx.instGlow = makeInst(GEO.unitGlow, MAT.instGlow, MAX_INST_UNITS, false, false);
    gfx.instCoins = makeInst(GEO.coin, MAT.coinInst, MAX_COINS, false, false);
    gfx.instSparks = makeInst(GEO.octa, MAT.sparkInst, MAX_SPARKS, false, false);

    resizeViewport();
    gfx.post = initPostProcessing(renderer);
    resizeViewport();
  }

  // ===== SIMULATION STATE =====
  const state = {
    phase: 'PLAYING', // PLAYING | DYING | RESULT
    started: false,
    runTime: 0,
    timeLeft: WAVE_DURATION,
    waveDur: WAVE_DURATION,
    wave: 1,
    domCache: Object.create(null),
    hitStopTimer: 0,
    shakeMag: 0,
    deathDelayTimer: 0,
    cash: 0,
    displayCash: 0,
    peakArmy: 6,
    wipes: 0,
    chestsCracked: 0,
    comboCount: 0,
    comboTimer: 0,
    maxCombo: 0,
    magnetTimer: 0,
    magnetCooldown: 0,
    revengeTarget: null,
    pendingRevengeNext: null,
    killedByName: '',
    deathCause: '',
    nearMissText: '',
    victory: false,
    bossSpawnTimer: 22.0,
    chestSpawnTimer: 6.0,
    goalIdx: 0,
    goalLoop: 0,
    goalTimer: GOAL_DURATION,
    goalObj: null,
    goalProgress: 0,
    goalBaseWipes: 0,
    goalBaseChests: 0,
    hudAccum: 0,
    player: null,
    squads: [],
    neutrals: [],
    chests: [],
    coins: [],
    sparks: [],
    fxRings: [],
    floatTexts: [],
    globalLeaderboard: [],
    pointerActive: false,
    pointerId: -1,
    joyOriginX: 0,
    joyOriginY: 0,
    joyCurrX: 0,
    joyCurrY: 0,
    keys: Object.create(null),
  };

  // ===== SQUAD, RECRUIT, CHEST, FX HELPERS =====
  function getSquadVisualCap(sq) {
    if (sq.isPlayer) return MAX_PLAYER_BODIES;
    if (sq.isBoss) return MAX_BOSS_BODIES;
    return MAX_RIVAL_BODIES;
  }

  function getSquadRadius(sq) {
    const n = Math.max(1, sq.armyCount);
    const base = sq.isBoss ? 2.5 : 1.75;
    return base + Math.sqrt(n) * 0.62;
  }

  function getSquadPower(sq) {
    const tier = TIERS[sq.tierIdx] || TIERS[0];
    const bossMult = sq.isBoss ? 1.18 : 1.0;
    const magnetMult = (sq.isPlayer && state.magnetTimer > 0) ? 1.14 : 1.0;
    return sq.armyCount * tier.dmg * bossMult * magnetMult;
  }

  function addUnitsToSquad(sq, count) {
    const prevTier = sq.tierIdx;
    sq.armyCount = Math.max(0, sq.armyCount + count);
    const cap = getSquadVisualCap(sq);
    const desiredBodies = Math.min(sq.armyCount, cap);

    while (sq.units.length < desiredBodies) {
      const idx = sq.units.length;
      const r = 1.45 + Math.sqrt(idx + 1) * 0.72;
      const a = idx * GOLDEN_ANGLE;
      sq.units.push({
        x: sq.x + Math.cos(a) * r,
        z: sq.z + Math.sin(a) * r,
        vx: 0,
        vz: 0,
        phase: Math.random() * Math.PI * 2,
        swing: 0,
        popScale: 0.25,
      });
    }
    while (sq.units.length > desiredBodies) {
      sq.units.pop();
    }

    sq.tierIdx = sq.isBoss ? 5 : getTierIndexForUnits(sq.armyCount);

    if (sq.isPlayer) {
      if (sq.armyCount > state.peakArmy) state.peakArmy = sq.armyCount;
      if (sq.tierIdx > prevTier && state.runTime > 0.25) {
        onPlayerEvolved(sq.tierIdx);
      } else {
        applyTierToPlayerCommander(sq.mesh, sq.tierIdx);
      }
      if (ui && ui.armyCard && count > 0) {
        ui.armyCard.classList.remove('pop');
        void ui.armyCard.offsetWidth;
        ui.armyCard.classList.add('pop');
        setTimeout(() => ui.armyCard && ui.armyCard.classList.remove('pop'), 150);
      }
    }
  }

  function removeUnitsFromSquad(sq, count) {
    sq.armyCount = Math.max(0, sq.armyCount - count);
    const desired = Math.min(sq.armyCount, getSquadVisualCap(sq));
    while (sq.units.length > desired) sq.units.pop();
    if (!sq.isBoss) {
      const nextTier = getTierIndexForUnits(sq.armyCount);
      if (sq.isPlayer && nextTier !== sq.tierIdx) {
        sq.tierIdx = nextTier;
        applyTierToPlayerCommander(sq.mesh, sq.tierIdx);
      } else {
        sq.tierIdx = nextTier;
      }
    }
  }

  function createSquad(spec, x, z, startUnits, isPlayer, isBoss) {
    const sq = {
      id: isPlayer ? 1 : nextSquadId++,
      name: isPlayer ? 'YOU' : spec.name,
      spec,
      isPlayer: !!isPlayer,
      isBoss: !!isBoss,
      alive: true,
      x,
      z,
      vx: 0,
      vz: 0,
      angle: Math.random() * Math.PI * 2,
      targetAngle: 0,
      speed: isBoss ? 8.8 : (isPlayer ? 12.6 : 9.4 + Math.random() * 1.4),
      armyCount: 0,
      tierIdx: 0,
      units: [],
      clashCooldown: 0,
      clashAnim: 0,
      aiTimer: 0,
      aiGoalX: x,
      aiGoalZ: z,
      marchPhase: Math.random() * Math.PI * 2,
      respawnTimer: 0,
      mesh: buildCommanderMesh(spec, isPlayer, isBoss),
    };
    sq.mesh.root.position.set(x, 0, z);
    gfx.commandersGroup.add(sq.mesh.root);
    addUnitsToSquad(sq, startUnits);
    if (isPlayer) applyTierToPlayerCommander(sq.mesh, sq.tierIdx);
    return sq;
  }

  function removeSquadMesh(sq) {
    if (sq && sq.mesh && sq.mesh.root && sq.mesh.root.parent) {
      sq.mesh.root.parent.remove(sq.mesh.root);
    }
  }

  function spawnNeutralCluster(cx, cz, count) {
    for (let i = 0; i < count; i++) {
      if (state.neutrals.length >= 78) return;
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 3.8;
      let nx = cx + Math.cos(a) * r;
      let nz = cz + Math.sin(a) * r;
      const d = Math.hypot(nx, nz);
      if (d > ARENA_RADIUS - 3.5) {
        const s = (ARENA_RADIUS - 3.5) / d;
        nx *= s;
        nz *= s;
      }
      state.neutrals.push({
        x: nx,
        z: nz,
        phase: Math.random() * Math.PI * 2,
        pulling: false,
      });
    }
  }

  function randomArenaPoint(minR, maxR) {
    const a = Math.random() * Math.PI * 2;
    const r = lerp(minR || 4, maxR || ARENA_RADIUS - 5.5, Math.sqrt(Math.random()));
    return { x: Math.cos(a) * r, z: Math.sin(a) * r };
  }

  function spawnBossChest(preferredX, preferredZ) {
    if (state.chests.length >= 5) return;
    let x = preferredX;
    let z = preferredZ;
    if (typeof x !== 'number' || typeof z !== 'number') {
      const pt = randomArenaPoint(10, ARENA_RADIUS - 8);
      x = pt.x;
      z = pt.z;
    }
    const mesh = buildChestMesh();
    mesh.root.position.set(x, 0, z);
    gfx.chestsGroup.add(mesh.root);
    state.chests.push({
      x, z,
      bonusUnits: 6 + Math.floor(Math.random() * 5),
      bonusGold: 220 + Math.floor(Math.random() * 140),
      phase: Math.random() * Math.PI * 2,
      mesh,
    });
  }

  function spawnShockwave(x, z, maxR, colorHex, dur, withPillar) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(1.65),
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const ring = new THREE.Mesh(GEO.torusThin, mat);
    ring.position.set(x, 0.22, z);
    ring.scale.set(0.5, 1.4, 0.5);
    gfx.fx3dGroup.add(ring);

    let pillar = null;
    if (withPillar) {
      const pMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex).multiplyScalar(1.18),
        transparent: true,
        opacity: 0.20,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.75, 14, 8, 1, true), pMat);
      pillar.position.set(x, 7.0, z);
      gfx.fx3dGroup.add(pillar);
    }

    state.fxRings.push({
      ring,
      pillar,
      t: 0,
      dur: dur || 0.55,
      maxR: maxR || 8.0,
    });
  }

  function spawnCoinFountain(x, z, count, goldPerCoin) {
    for (let i = 0; i < count; i++) {
      if (state.coins.length >= MAX_COINS) state.coins.shift();
      const a = Math.random() * Math.PI * 2;
      const spd = 4.5 + Math.random() * 7.5;
      state.coins.push({
        x, y: 1.0, z,
        vx: Math.cos(a) * spd,
        vy: 8.5 + Math.random() * 6.5,
        vz: Math.sin(a) * spd,
        rotY: Math.random() * Math.PI * 2,
        age: 0,
        value: goldPerCoin || 20,
      });
    }
  }

  function spawnSparks(x, y, z, count, colorHex) {
    for (let i = 0; i < count; i++) {
      if (state.sparks.length >= MAX_SPARKS) state.sparks.shift();
      const a = Math.random() * Math.PI * 2;
      const spd = 4.0 + Math.random() * 9.0;
      state.sparks.push({
        x, y: y || 0.9, z,
        vx: Math.cos(a) * spd,
        vy: 3.5 + Math.random() * 7.5,
        vz: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.32,
        maxLife: 0.65,
        scale: 0.14 + Math.random() * 0.16,
        color: colorHex || '#ffd85e',
      });
    }
  }

  function addFloatText(x, y, z, text, color, scale) {
    if (state.floatTexts.length > 26) state.floatTexts.shift();
    state.floatTexts.push({
      x, y, z,
      text,
      color: color || '#2c241b',
      scale: scale || 1.0,
      age: 0,
      dur: 0.95,
    });
  }

  function showToast(text, kind) {
    if (!ui || !ui.toastSlot) return;
    while (ui.toastSlot.children.length >= 2) {
      ui.toastSlot.removeChild(ui.toastSlot.firstChild);
    }
    const el = document.createElement('div');
    el.className = 'toast-pill' + (kind ? ' ' + kind : '');
    el.textContent = text;
    ui.toastSlot.appendChild(el);
    setTimeout(() => el.classList.add('out'), 1550);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 1850);
  }

  function awardCash(amount, popHud) {
    const val = Math.max(0, Math.round(amount));
    if (val <= 0) return;
    state.cash += val;
    if (popHud && ui && ui.cashFloat) {
      ui.cashFloat.classList.remove('pop');
      void ui.cashFloat.offsetWidth;
      ui.cashFloat.classList.add('pop');
      setTimeout(() => ui.cashFloat && ui.cashFloat.classList.remove('pop'), 155);
    }
  }

  function incrementCombo(sourceLabel) {
    state.comboCount = Math.min(10, state.comboCount + 1);
    state.comboTimer = COMBO_DECAY;
    if (state.comboCount > state.maxCombo) state.maxCombo = state.comboCount;
    if (state.comboCount >= 2) {
      const f = PENTATONIC[Math.min(PENTATONIC.length - 1, state.comboCount - 1)];
      if (state.comboCount >= 5) {
        showToast(`×${state.comboCount} SWARM RAMPAGE!`, 'evo');
      } else if (sourceLabel) {
        showToast(`${sourceLabel} · ×${state.comboCount}`, 'wipe');
      }
      // Subtle pentatonic flourish
      void f;
    }
  }

  function onPlayerEvolved(tierIdx) {
    const t = TIERS[tierIdx];
    const p = state.player;
    applyTierToPlayerCommander(p.mesh, tierIdx);
    state.hitStopTimer = Math.max(state.hitStopTimer, 0.055);
    state.shakeMag = Math.max(state.shakeMag, 0.55);
    spawnShockwave(p.x, p.z, 12.5, t.halo || t.armor, 0.72, true);
    spawnSparks(p.x, 1.4, p.z, 26, t.halo || '#ffd654');
    SFX.evolve();
    hapticHeavy();
    showToast(`EVOLVED · ${t.name}`, 'evo');
    addFloatText(p.x, 3.2, p.z, t.name, '#9a5b08', 1.25);
  }

  // ===== MICRO-GOALS (CYCLING EVERY 20s OR ON COMPLETION) =====
  function setupNextGoal() {
    const tmpl = MICRO_GOAL_TEMPLATES[state.goalIdx % MICRO_GOAL_TEMPLATES.length];
    const curUnits = state.player ? state.player.armyCount : 6;
    const curTier = state.player ? state.player.tierIdx : 0;
    state.goalObj = tmpl.build(state.goalLoop, curUnits, curTier);
    state.goalTimer = GOAL_DURATION;
    state.goalBaseWipes = state.wipes;
    state.goalBaseChests = state.chestsCracked;
    state.goalProgress = 0;
    updateGoalUI();
  }

  function checkMicroGoal(dt) {
    if (!state.goalObj || !state.player || state.phase !== 'PLAYING') return;
    state.goalTimer -= dt;
    const g = state.goalObj;
    let cur = 0;
    let done = false;

    if (g.kind === 'units') {
      cur = state.player.armyCount;
      done = cur >= g.target;
    } else if (g.kind === 'wipe') {
      cur = state.wipes - state.goalBaseWipes;
      done = cur >= g.target;
    } else if (g.kind === 'chest') {
      cur = state.chestsCracked - state.goalBaseChests;
      done = cur >= g.target;
    } else if (g.kind === 'evolve') {
      cur = state.player.tierIdx;
      done = cur >= g.target;
    } else if (g.kind === 'combo') {
      cur = state.comboCount;
      done = cur >= g.target;
    }

    state.goalProgress = clamp(g.target > 0 ? cur / g.target : 0, 0, 1);

    if (done) {
      awardCash(g.reward, true);
      spawnCoinFountain(state.player.x, state.player.z, 10, Math.max(12, Math.round(g.reward / 10)));
      SFX.goalDone();
      hapticMedium();
      showToast(`GOAL COMPLETE · +$${g.reward}`, 'wipe');
      state.goalIdx++;
      if (state.goalIdx % MICRO_GOAL_TEMPLATES.length === 0) state.goalLoop++;
      setupNextGoal();
    } else if (state.goalTimer <= 0) {
      state.goalIdx++;
      if (state.goalIdx % MICRO_GOAL_TEMPLATES.length === 0) state.goalLoop++;
      setupNextGoal();
    }
  }

  // ===== BERSERK MAGNET OVERDRIVE =====
  function activateBerserkMagnet(forceDemo) {
    if (state.phase !== 'PLAYING' || !state.player || !state.player.alive) return false;
    if (!forceDemo && (state.magnetTimer > 0 || state.magnetCooldown > 0)) return false;
    dismissEntryHint();
    state.magnetTimer = MAGNET_DURATION;
    state.magnetCooldown = getBaseMagnetCd();
    state.shakeMag = Math.max(state.shakeMag, 0.42);
    spawnShockwave(state.player.x, state.player.z, 13.5, '#ffd85e', 0.65, false);
    spawnSparks(state.player.x, 1.2, state.player.z, 22, '#ffe078');
    SFX.magnet();
    hapticMedium();
    showToast('BERSERK MAGNET ACTIVE!', 'evo');
    updateMagnetButtonUI();
    return true;
  }

  // ===== APEX BOSS SPAWNER =====
  function spawnApexBoss(nearPlayer) {
    const existing = state.squads.find(s => s.isBoss && s.alive);
    if (existing) return existing;
    const p = state.player;
    let bx = 0;
    let bz = -28;
    if (nearPlayer && p) {
      bx = clamp(p.x + 7.5, -ARENA_RADIUS + 8, ARENA_RADIUS - 8);
      bz = clamp(p.z - 12.5, -ARENA_RADIUS + 8, ARENA_RADIUS - 8);
    } else {
      const ang = p ? Math.atan2(p.z, p.x) + Math.PI * 0.85 : 0;
      bx = Math.cos(ang) * (ARENA_RADIUS - 12);
      bz = Math.sin(ang) * (ARENA_RADIUS - 12);
    }
    const baseSize = p ? clamp(Math.round(p.armyCount * (1.12 + state.wave * 0.04) + 6 + state.wave * 2), 20, 96) : 28;
    const boss = createSquad(BOSS_SPEC, bx, bz, baseSize, false, true);
    state.squads.push(boss);
    spawnShockwave(bx, bz, 12.0, '#ff4b36', 0.8, true);
    SFX.bossHorn();
    hapticHeavy();
    showToast('APEX BOSS · MINOTAUR REX ENTERS!', 'boss');
    return boss;
  }

  // ===== START / RESET RUN =====
  function clearDynamicWorld() {
    for (let i = 0; i < state.squads.length; i++) removeSquadMesh(state.squads[i]);
    for (let i = 0; i < state.chests.length; i++) {
      if (state.chests[i].mesh.root.parent) state.chests[i].mesh.root.parent.remove(state.chests[i].mesh.root);
    }
    for (let i = 0; i < state.fxRings.length; i++) {
      const f = state.fxRings[i];
      if (f.ring.parent) f.ring.parent.remove(f.ring);
      if (f.pillar && f.pillar.parent) f.pillar.parent.remove(f.pillar);
    }
    state.squads = [];
    state.neutrals = [];
    state.chests = [];
    state.coins = [];
    state.sparks = [];
    state.fxRings = [];
    state.floatTexts = [];
  }

  function startNewRun(immediatePlay) {
    clearDynamicWorld();
    const cfg = getCfg();

    state.phase = 'PLAYING';
    state.started = !!immediatePlay;
    state.runTime = 0;
    state.wave = 1;
    state.waveDur = WAVE_DURATION;
    state.timeLeft = WAVE_DURATION;
    state.domCache = Object.create(null);
    state.hitStopTimer = 0;
    state.shakeMag = 0;
    state.deathDelayTimer = 0;
    state.cash = 0;
    state.displayCash = 0;
    state.wipes = 0;
    state.chestsCracked = 0;
    state.comboCount = 0;
    state.comboTimer = 0;
    state.maxCombo = 0;
    state.magnetTimer = 0;
    state.magnetCooldown = 0;
    state.revengeTarget = state.pendingRevengeNext;
    state.pendingRevengeNext = null;
    state.killedByName = '';
    state.deathCause = '';
    state.nearMissText = '';
    state.victory = false;
    state.bossSpawnTimer = 22.0;
    state.chestSpawnTimer = 5.5;
    state.goalIdx = 0;
    state.goalLoop = 0;
    nextSquadId = 2;

    // Spawn Player at mid-arena southern approach with sweeping view of Colosseum colonnade, braziers & Aegean sky!
    const startUnits = getStartSquadForLv(cloudState.startSquadLv);
    const playerSpec = {
      name: 'YOU',
      tunic: TIERS[0].tunic,
      armor: TIERS[0].armor,
      crest: TIERS[0].crest,
      shield: TIERS[0].shield,
      dot: '#d89b32',
    };
    const player = createSquad(playerSpec, 0, -4, startUnits, true, false);
    player.angle = -Math.PI * 0.5;
    player.targetAngle = -Math.PI * 0.5;
    state.player = player;
    state.peakArmy = startUnits;
    state.squads.push(player);

    // Spawn Juicy Neutral Clusters (including 2 enticing clusters right ahead of player!)
    spawnNeutralCluster(-6, -13, 5);
    spawnNeutralCluster(6.5, -14, 5);
    spawnNeutralCluster(0, -23, 5);
    for (let c = 0; c < 11; c++) {
      const pt = randomArenaPoint(10, ARENA_RADIUS - 6);
      spawnNeutralCluster(pt.x, pt.z, 4 + (c % 2));
    }

    // Spawn 6 Named Rival Squads around Colosseum sectors (varied sizes so some are instant targets & 1–2 are threats!)
    const rivalCount = clamp(Math.round(cfg.rivalSquads || 6), 4, 10);
    for (let i = 0; i < rivalCount; i++) {
      const spec = RIVAL_SPECS[i % RIVAL_SPECS.length];
      let rx = 0;
      let rz = 0;
      if (i === 0) {
        // Place one clearly absorbable rival in visible upper-left Colosseum quadrant!
        rx = -13;
        rz = -27;
      } else if (i === 1) {
        // Place one menacing larger rival in visible upper-right quadrant!
        rx = 15;
        rz = -29;
      } else {
        const ang = (i / rivalCount) * Math.PI * 2 + 0.45;
        const rad = 28 + (i % 3) * 8;
        rx = Math.cos(ang) * rad;
        rz = Math.sin(ang) * rad;
        if (Math.hypot(rx - player.x, rz - player.z) < 18) {
          rx = -rx;
          rz = Math.abs(rz) + 12;
        }
      }
      const sz = i === 0
        ? Math.max(3, startUnits - 2)
        : (i === 1 ? startUnits + 8 : (i < 4 ? startUnits + 2 + i * 2 : startUnits + 6 + i * 2));
      const rSq = createSquad(spec, rx, rz, sz, false, false);
      state.squads.push(rSq);
    }

    // Spawn 3 Glowing 3D Gold Treasure Chests (including one gleaming right ahead in the sunlit Colosseum!)
    spawnBossChest(9.5, -19.5);
    spawnBossChest(-22, -14);
    spawnBossChest(18, 16);

    // Snap camera immediately behind player framing the towering Colosseum columns & cerulean sky!
    gfx.camPos.set(player.x, 14.5, player.z + 25.5);
    gfx.camLook.set(player.x, 3.2, player.z - 12);
    gfx.camera.position.copy(gfx.camPos);
    gfx.camera.lookAt(gfx.camLook);

    if (ui) {
      ui.resultOverlay.classList.add('hidden');
      ui.shareOverlay.classList.add('hidden');
      ui.lbModal.classList.add('hidden');
      ui.entryHint.classList.toggle('hide', state.started);
      ui.revengeHudPill.classList.toggle('hidden', !state.revengeTarget);
    }

    setupNextGoal();
    updateHudUI();
    updateMagnetButtonUI();
  }

  function dismissEntryHint() {
    if (state.started) return;
    state.started = true;
    if (ui && ui.entryHint) ui.entryHint.classList.add('hide');
  }

  // ===== SIMULATION STEP =====
  function updatePlayerInput() {
    const p = state.player;
    if (!p || !p.alive) return;

    let kx = 0;
    let kz = 0;
    if (state.keys['ArrowLeft'] || state.keys['KeyA']) kx -= 1;
    if (state.keys['ArrowRight'] || state.keys['KeyD']) kx += 1;
    if (state.keys['ArrowUp'] || state.keys['KeyW']) kz -= 1;
    if (state.keys['ArrowDown'] || state.keys['KeyS']) kz += 1;

    if (kx !== 0 || kz !== 0) {
      dismissEntryHint();
      p.targetAngle = Math.atan2(kz, kx);
      return;
    }

    if (state.pointerActive) {
      const dx = state.joyCurrX - state.joyOriginX;
      const dy = state.joyCurrY - state.joyOriginY;
      if (dx * dx + dy * dy > 36) {
        dismissEntryHint();
        p.targetAngle = Math.atan2(dy, dx);
      }
    }
  }

  function updateBotAI(sq, dt) {
    sq.aiTimer -= dt;
    const myPow = getSquadPower(sq);

    if (sq.aiTimer <= 0) {
      sq.aiTimer = sq.isBoss ? 0.25 : 0.35 + Math.random() * 0.35;

      // Apex Boss relentlessly hunts the largest living non-boss squad (or player)
      if (sq.isBoss) {
        let target = state.player && state.player.alive ? state.player : null;
        let topCount = target ? target.armyCount : 0;
        for (let i = 0; i < state.squads.length; i++) {
          const o = state.squads[i];
          if (o && o.alive && !o.isBoss && o.armyCount > topCount + 6) {
            topCount = o.armyCount;
            target = o;
          }
        }
        if (target) {
          sq.aiGoalX = target.x;
          sq.aiGoalZ = target.z;
        }
      } else {
        // Check nearby danger first (flee larger squad)
        let threat = null;
        let threatDist = 18.0;
        let prey = null;
        let preyDist = 24.0;

        for (let i = 0; i < state.squads.length; i++) {
          const o = state.squads[i];
          if (!o || !o.alive || o.id === sq.id) continue;
          const d = Math.hypot(o.x - sq.x, o.z - sq.z);
          const oPow = getSquadPower(o);
          if (oPow > myPow * 1.12 && d < threatDist) {
            threatDist = d;
            threat = o;
          } else if (myPow > oPow * 1.15 && d < preyDist) {
            // Avoid unfair instant spawn-camping of player in first 4 seconds
            if (o.isPlayer && state.runTime < 4.5) continue;
            preyDist = d;
            prey = o;
          }
        }

        if (threat) {
          const awayA = Math.atan2(sq.z - threat.z, sq.x - threat.x);
          sq.aiGoalX = sq.x + Math.cos(awayA) * 16;
          sq.aiGoalZ = sq.z + Math.sin(awayA) * 16;
        } else if (prey) {
          sq.aiGoalX = prey.x;
          sq.aiGoalZ = prey.z;
        } else {
          // Seek closest treasure chest or neutral recruit cluster
          let bestDist = 999;
          let gx = sq.aiGoalX;
          let gz = sq.aiGoalZ;
          for (let c = 0; c < state.chests.length; c++) {
            const ch = state.chests[c];
            const d = Math.hypot(ch.x - sq.x, ch.z - sq.z) * 0.72;
            if (d < bestDist) { bestDist = d; gx = ch.x; gz = ch.z; }
          }
          for (let n = 0; n < state.neutrals.length; n++) {
            const nu = state.neutrals[n];
            const d = Math.hypot(nu.x - sq.x, nu.z - sq.z);
            if (d < bestDist) { bestDist = d; gx = nu.x; gz = nu.z; }
          }
          if (bestDist < 900) {
            sq.aiGoalX = gx;
            sq.aiGoalZ = gz;
          } else {
            const pt = randomArenaPoint(8, ARENA_RADIUS - 10);
            sq.aiGoalX = pt.x;
            sq.aiGoalZ = pt.z;
          }
        }
      }
    }

    // Keep AI comfortably inside circular Colosseum
    const distFromCenter = Math.hypot(sq.x, sq.z);
    if (distFromCenter > ARENA_RADIUS - 6.5) {
      sq.targetAngle = Math.atan2(-sq.z, -sq.x);
    } else {
      sq.targetAngle = Math.atan2(sq.aiGoalZ - sq.z, sq.aiGoalX - sq.x);
    }
  }

  function updateSquadMotion(sq, dt) {
    const cfgSpd = clamp(Number(getCfg().gameSpeed) || 1.0, 0.7, 1.5);
    const turnRate = sq.isPlayer ? 11.5 : (sq.isBoss ? 5.2 : 6.8);
    sq.angle = moveAngleTowards(sq.angle, sq.targetAngle, turnRate * dt);

    let spd = sq.speed * cfgSpd;
    if (sq.isPlayer) {
      spd *= getSpeedMultForLv(cloudState.moveSpeedLv);
      if (state.magnetTimer > 0) spd *= 1.30; // +30% speed during BERSERK MAGNET!
      // Gentle idle patrol only after player begins moving (keeps opening frame poised!)
      if (!state.started) spd = 0;
    } else {
      // Slight army weight scaling so giant squads aren't unfairly fast
      spd *= clamp(1.04 - sq.armyCount * 0.0022, 0.80, 1.04);
      if (!state.started) spd *= 0.42;
    }

    sq.vx = Math.cos(sq.angle) * spd;
    sq.vz = Math.sin(sq.angle) * spd;
    sq.x += sq.vx * dt;
    sq.z += sq.vz * dt;

    // Circular Colosseum wall clamp
    const lim = ARENA_RADIUS - 1.4;
    const d = Math.hypot(sq.x, sq.z);
    if (d > lim) {
      const s = lim / d;
      sq.x *= s;
      sq.z *= s;
    }

    sq.marchPhase += dt * (spd > 0.5 ? 11.5 : 3.2);
    if (sq.clashCooldown > 0) sq.clashCooldown = Math.max(0, sq.clashCooldown - dt);
    if (sq.clashAnim > 0) sq.clashAnim = Math.max(0, sq.clashAnim - dt * 3.5);

    // Update orbiting 3D mini-warriors in golden-angle legion formation
    const count = sq.units.length;
    const formationSpread = sq.isBoss ? 0.92 : 0.74;
    const baseRing = sq.isBoss ? 2.15 : 1.55;
    for (let i = 0; i < count; i++) {
      const u = sq.units[i];
      const r = baseRing + Math.sqrt(i + 1) * formationSpread;
      const a = i * GOLDEN_ANGLE + state.runTime * (sq.isPlayer && state.magnetTimer > 0 ? 1.15 : 0.28);
      const tx = sq.x + Math.cos(a) * r;
      const tz = sq.z + Math.sin(a) * r;
      const pull = clamp(8.5 * dt, 0, 0.65);
      u.x = lerp(u.x, tx, pull);
      u.z = lerp(u.z, tz, pull);

      // Keep unit inside arena
      const ud = Math.hypot(u.x, u.z);
      if (ud > ARENA_RADIUS - 0.6) {
        const s = (ARENA_RADIUS - 0.6) / ud;
        u.x *= s;
        u.z *= s;
      }
      u.phase += dt * (spd > 0.5 ? 12.2 : 3.4);
      u.popScale = Math.min(1, u.popScale + dt * 5.2);
      if (u.swing > 0) u.swing = Math.max(0, u.swing - dt * 4.5);
    }

    // Sync Commander 3D mesh
    const m = sq.mesh;
    m.root.position.set(sq.x, 0, sq.z);
    // Face heading cleanly (commander local +Z is forward)
    m.rig.rotation.y = Math.atan2(Math.cos(sq.angle), Math.sin(sq.angle));
    const hop = spd > 0.5 ? Math.abs(Math.sin(sq.marchPhase)) * 0.24 : Math.sin(sq.marchPhase) * 0.04;
    m.rig.position.y = hop;
    m.rig.rotation.x = spd > 0.5 ? 0.09 : 0;

    // Spin command XZ ring strictly on rotation.y!
    m.cmdRing.rotation.y += dt * (sq.isBoss ? -1.4 : 0.9);
    const ringR = getSquadRadius(sq) * 0.95;
    m.cmdRing.scale.set(ringR, 1, ringR);

    // Weapon swing & cape flutter
    if (m.weaponPivot) {
      const swing = Math.sin(sq.marchPhase) * 0.22 + sq.clashAnim * 1.15;
      m.weaponPivot.rotation.x = swing;
    }
    if (m.cape) {
      m.cape.rotation.x = 0.22 + (spd > 0.5 ? 0.28 : 0.05) + Math.sin(sq.marchPhase * 1.5) * 0.08;
    }

    if (sq.isPlayer) {
      if (m.halo && m.halo.visible) {
        m.halo.rotation.y += dt * 2.2;
      }
      if (m.crown && m.crown.visible) {
        m.crown.rotation.y += dt * 1.8;
        m.crown.position.y = 2.38 + Math.sin(state.runTime * 4.0) * 0.12;
      }
      // Berserk Magnet swirling golden XZ vortex (spins strictly on rotation.y!)
      const magOn = state.magnetTimer > 0;
      if (m.vortexOuter) {
        m.vortexOuter.visible = magOn;
        if (magOn) {
          const mr = getPlayerMagnetRadius();
          m.vortexOuter.scale.set(mr * 0.95, 1, mr * 0.95);
          m.vortexOuter.rotation.y += dt * 4.4;
        }
      }
      if (m.vortexInner) {
        m.vortexInner.visible = magOn;
        if (magOn) {
          const mr = getPlayerMagnetRadius() * (0.58 + Math.sin(state.runTime * 14) * 0.06);
          m.vortexInner.scale.set(mr, 1.4, mr);
          m.vortexInner.rotation.y -= dt * 5.6;
        }
      }
    }
  }

  function updateNeutralsAndChests(dt) {
    const p = state.player;
    const pMagR = p && p.alive ? getPlayerMagnetRadius() : 0;

    // 1. Neutral Recruits suction & collection
    for (let i = state.neutrals.length - 1; i >= 0; i--) {
      const nu = state.neutrals[i];
      nu.phase += dt * 4.5;
      nu.pulling = false;

      // Player magnet suction
      if (p && p.alive) {
        const dx = p.x - nu.x;
        const dz = p.z - nu.z;
        const dist = Math.hypot(dx, dz);
        const collectR = Math.max(2.6, getSquadRadius(p) * 0.78);
        if (dist < collectR) {
          addUnitsToSquad(p, 1);
          awardCash(12 + state.comboCount * 2, false);
          spawnSparks(nu.x, 0.8, nu.z, 4, '#ffe078');
          SFX.recruit(state.runTime);
          hapticCoinTick(state.runTime);
          state.neutrals.splice(i, 1);
          continue;
        } else if (dist < pMagR) {
          nu.pulling = true;
          const pullSpd = state.magnetTimer > 0 ? 28.0 : 15.5;
          nu.x += (dx / dist) * pullSpd * dt;
          nu.z += (dz / dist) * pullSpd * dt;
          continue;
        }
      }

      // Rival squad recruit collection
      for (let s = 0; s < state.squads.length; s++) {
        const sq = state.squads[s];
        if (!sq || !sq.alive || sq.isPlayer || sq.isBoss) continue;
        const d = Math.hypot(sq.x - nu.x, sq.z - nu.z);
        if (d < Math.max(2.3, getSquadRadius(sq) * 0.68)) {
          if (sq.armyCount < 72) addUnitsToSquad(sq, 1);
          state.neutrals.splice(i, 1);
          break;
        }
      }
    }

    // Replenish neutral clusters to keep the arena lush & juicy
    if (state.neutrals.length < 44) {
      const pt = randomArenaPoint(6, ARENA_RADIUS - 7);
      spawnNeutralCluster(pt.x, pt.z, 5);
    }

    // 2. Glowing 3D Gold Treasure Chests
    for (let i = state.chests.length - 1; i >= 0; i--) {
      const ch = state.chests[i];
      ch.phase += dt * 3.0;
      ch.mesh.body.position.y = 0.55 + Math.sin(ch.phase) * 0.14;
      ch.mesh.body.rotation.y += dt * 0.85;
      ch.mesh.ring.rotation.y -= dt * 1.8;
      const pulse = 1.65 + Math.sin(ch.phase * 1.6) * 0.16;
      ch.mesh.ring.scale.set(pulse, 1, pulse);

      let crackedBy = null;
      for (let s = 0; s < state.squads.length; s++) {
        const sq = state.squads[s];
        if (!sq || !sq.alive || sq.isBoss) continue;
        if (!sq.isPlayer && state.runTime < 3.5) continue;
        if (Math.hypot(sq.x - ch.x, sq.z - ch.z) < getSquadRadius(sq) + 1.4) {
          crackedBy = sq;
          break;
        }
      }

      if (crackedBy) {
        addUnitsToSquad(crackedBy, ch.bonusUnits);
        spawnShockwave(ch.x, ch.z, 9.5, '#ffd85e', 0.58, true);
        spawnSparks(ch.x, 1.2, ch.z, 22, '#ffe078');
        if (crackedBy.isPlayer) {
          state.chestsCracked++;
          state.hitStopTimer = Math.max(state.hitStopTimer, 0.065);
          state.shakeMag = Math.max(state.shakeMag, 0.45);
          const cashBonus = Math.round(ch.bonusGold * (1 + state.comboCount * 0.15));
          spawnCoinFountain(ch.x, ch.z, 14, Math.max(15, Math.round(cashBonus / 14)));
          awardCash(cashBonus, true);
          incrementCombo('TREASURE CRACKED');
          SFX.chest();
          hapticHeavy();
          addFloatText(ch.x, 2.8, ch.z, `+${ch.bonusUnits} UNITS · +$${cashBonus}`, '#9e6208', 1.18);
        }
        if (ch.mesh.root.parent) ch.mesh.root.parent.remove(ch.mesh.root);
        state.chests.splice(i, 1);
      }
    }

    // Chest spawn pacing
    const freq = getCfg().chestFrequency || 'high';
    const chestCd = freq === 'insane' ? 4.8 : (freq === 'normal' ? 11.5 : 7.5);
    state.chestSpawnTimer -= dt;
    if (state.chestSpawnTimer <= 0) {
      state.chestSpawnTimer = chestCd;
      spawnBossChest();
    }
  }

  function resolveSquadClashes(dt) {
    for (let i = 0; i < state.squads.length; i++) {
      const a = state.squads[i];
      if (!a || !a.alive) continue;
      for (let j = i + 1; j < state.squads.length; j++) {
        const b = state.squads[j];
        if (!b || !b.alive) continue;

        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        const touchR = (getSquadRadius(a) + getSquadRadius(b)) * 0.72;
        if (dist > touchR) continue;

        // Soft separation push so armies visibly clash along frontlines
        if (dist > 0.01) {
          const push = (touchR - dist) * 0.18;
          const nx = dx / dist;
          const nz = dz / dist;
          a.x -= nx * push;
          a.z -= nz * push;
          b.x += nx * push;
          b.z += nz * push;
        }

        if (a.clashCooldown > 0 && b.clashCooldown > 0) continue;
        a.clashCooldown = 0.085;
        b.clashCooldown = 0.085;
        a.clashAnim = 1.0;
        b.clashAnim = 1.0;

        // Swing front warrior weapons
        for (let k = 0; k < Math.min(8, a.units.length); k++) a.units[k].swing = 1.0;
        for (let k = 0; k < Math.min(8, b.units.length); k++) b.units[k].swing = 1.0;

        const powA = getSquadPower(a);
        const powB = getSquadPower(b);
        const mx = (a.x + b.x) * 0.5;
        const mz = (a.z + b.z) * 0.5;
        spawnSparks(mx, 0.9, mz, 5, '#ffe89a');

        if (a.isPlayer || b.isPlayer) {
          SFX.clash(state.runTime);
          hapticLight();
        }

        const winner = powA >= powB ? a : b;
        const loser = powA >= powB ? b : a;
        const ratio = Math.max(powA, powB) / Math.max(1, Math.min(powA, powB));
        const lossAmt = ratio > 1.65 ? 3 : (ratio > 1.25 ? 2 : 1);

        removeUnitsFromSquad(loser, lossAmt);

        // Winner absorbs converted warriors from smaller rival!
        if (winner.isPlayer && ratio >= 1.05) {
          addUnitsToSquad(winner, Math.min(lossAmt, 2));
        } else if (!winner.isBoss && ratio >= 1.1 && winner.armyCount < 78) {
          addUnitsToSquad(winner, 1);
        }

        // Occasional trade damage if nearly equal
        if (ratio < 1.18 && Math.random() < 0.42 && winner.armyCount > 2) {
          removeUnitsFromSquad(winner, 1);
        }

        // Check wipe / absorption!
        if (loser.armyCount <= 0) {
          handleSquadWiped(winner, loser);
        }
      }
    }
  }

  function handleSquadWiped(winner, loser) {
    loser.alive = false;
    spawnShockwave(loser.x, loser.z, loser.isBoss ? 15.0 : 10.0, winner.isPlayer ? '#ffd654' : loser.spec.dot, 0.65, loser.isBoss);
    spawnSparks(loser.x, 1.2, loser.z, loser.isBoss ? 34 : 20, loser.spec.crest);

    if (loser.isPlayer) {
      // Player Defeated!
      state.phase = 'DYING';
      state.deathDelayTimer = 0.72;
      state.hitStopTimer = 0.075;
      state.shakeMag = 0.85;
      state.killedByName = winner.name;
      state.pendingRevengeNext = winner.name;
      state.deathCause = `Overwhelmed by ${winner.name}`;
      state.victory = false;
      loser.mesh.root.visible = false;
      SFX.defeat();
      hapticHeavy();
      return;
    }

    // Rival or Boss Wiped!
    removeSquadMesh(loser);

    if (winner.isPlayer) {
      state.wipes++;
      state.hitStopTimer = 0.065; // Crisp 65ms hit-stop!
      state.shakeMag = Math.max(state.shakeMag, loser.isBoss ? 0.75 : 0.48);

      // -2.5s Berserk Magnet Cooldown Refund!
      if (state.magnetCooldown > 0) {
        state.magnetCooldown = Math.max(0, state.magnetCooldown - MAGNET_WIPE_REFUND);
      }

      const isRevenge = state.revengeTarget && loser.name.toLowerCase() === state.revengeTarget.toLowerCase();
      const baseGold = loser.isBoss ? (680 + state.wave * 180) : (185 + state.wave * 20);
      const comboMult = 1 + state.comboCount * 0.22;
      const totalGold = Math.round(baseGold * comboMult * (isRevenge ? 2.0 : 1.0));
      const bonusUnits = loser.isBoss ? (12 + Math.min(8, state.wave * 2)) : 3;

      addUnitsToSquad(winner, bonusUnits);
      awardCash(totalGold, true);
      spawnCoinFountain(loser.x, loser.z, loser.isBoss ? 24 : 14, Math.max(15, Math.round(totalGold / 14)));
      incrementCombo(isRevenge ? `2× REVENGE ON ${loser.name.toUpperCase()}` : (loser.isBoss ? 'MINOTAUR REX SLAIN!' : `ABSORBED ${loser.name.toUpperCase()}`));

      if (isRevenge) {
        state.revengeTarget = null;
        if (ui && ui.revengeHudPill) ui.revengeHudPill.classList.add('hidden');
        showToast(`2× REVENGE CLAIMED · +$${totalGold}`, 'evo');
      }

      SFX.absorb(state.comboCount);
      hapticHeavy();
      addFloatText(loser.x, 3.0, loser.z, `ABSORBED! +$${totalGold}`, '#157a44', 1.22);
      updateMagnetButtonUI();
    }

    // Respawn defeated non-boss rival after brief delay in a fresh sector
    if (!loser.isBoss) {
      loser.respawnTimer = 4.2;
    }
  }

  function updateRespawnsAndWaves(dt) {
    if (state.phase !== 'PLAYING') return;

    // Respawn defeated named rivals scaled nicely to wave progression
    for (let i = state.squads.length - 1; i >= 0; i--) {
      const sq = state.squads[i];
      if (!sq || sq.alive || sq.isPlayer) continue;
      if (sq.isBoss) {
        state.squads.splice(i, 1);
        continue;
      }
      sq.respawnTimer -= dt;
      if (sq.respawnTimer <= 0) {
        const pt = randomArenaPoint(18, ARENA_RADIUS - 8);
        const pSize = state.player ? state.player.armyCount : 12;
        const waveCap = 48 + Math.min(48, (state.wave - 1) * 12);
        const waveScale = 0.48 + Math.min(0.18, (state.wave - 1) * 0.04) + Math.random() * 0.52;
        const freshUnits = clamp(Math.round(pSize * waveScale), 6 + state.wave * 2, waveCap);
        const fresh = createSquad(sq.spec, pt.x, pt.z, freshUnits, false, false);
        state.squads[i] = fresh;
      }
    }

    // Endless Wave 1 -> Wave 2 -> Wave 3+ Colosseum Boss Escalation (never ends at a dead-end timer!)
    if (state.started) {
      state.timeLeft = Math.max(0, state.timeLeft - dt);

      if (state.timeLeft <= 0 && state.player && state.player.alive) {
        const clearedWave = state.wave;
        state.wave++;
        state.waveDur = Math.min(40.0, WAVE_DURATION + Math.max(0, state.wave - 2) * 2.5);
        state.timeLeft = state.waveDur;

        const waveBonus = 220 + clearedWave * 140;
        awardCash(waveBonus, true);
        spawnCoinFountain(state.player.x, state.player.z, 14, Math.max(15, Math.round(waveBonus / 14)));
        spawnShockwave(state.player.x, state.player.z, 12.0, '#ffd654', 0.65, true);
        SFX.evolve();
        hapticHeavy();

        const waveTitle = state.wave >= 4
          ? `NEXT WAVE · ENDLESS WAVE ${state.wave}!`
          : `NEXT WAVE · OLYMPIC WAVE ${state.wave}!`;
        showToast(`${waveTitle} +$${waveBonus}`, 'evo');
        addFloatText(state.player.x, 3.4, state.player.z, `WAVE ${state.wave}!`, '#b57310', 1.28);

        spawnBossChest();
        for (let k = 0; k < 3; k++) {
          const pt = randomArenaPoint(12, ARENA_RADIUS - 8);
          spawnNeutralCluster(pt.x, pt.z, 5);
        }
        // Unleash escalating Apex Boss on Wave 2, Wave 3, and every endless wave after!
        if (state.wave >= 2) {
          spawnApexBoss(false);
          state.bossSpawnTimer = state.waveDur * 0.9;
        }
      }

      // Mid-wave Apex Minotaur Boss cadence
      state.bossSpawnTimer -= dt;
      if (state.bossSpawnTimer <= 0) {
        state.bossSpawnTimer = 34.0;
        spawnApexBoss(false);
      }
    }
  }

  function updateCoinsAndFX(dt) {
    const p = state.player;
    const pMagR = p && p.alive ? getPlayerMagnetRadius() * 1.15 : 0;

    // 3D Gold Coins arcing + magnetizing into player commander
    for (let i = state.coins.length - 1; i >= 0; i--) {
      const c = state.coins[i];
      c.age += dt;
      c.rotY += dt * 7.5;

      if (c.age > 0.25 && p && p.alive) {
        const dx = p.x - c.x;
        const dz = p.z - c.z;
        const d = Math.hypot(dx, dz);
        if (d < 2.2) {
          SFX.coin(state.runTime);
          hapticCoinTick(state.runTime);
          state.coins.splice(i, 1);
          continue;
        } else if (d < pMagR + 7.5) {
          const pull = 28.0 + c.age * 16.0;
          c.x += (dx / d) * pull * dt;
          c.z += (dz / d) * pull * dt;
          c.y = lerp(c.y, 1.2, clamp(dt * 8, 0, 1));
          continue;
        }
      }

      c.vy -= 26.0 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      if (c.y < 0.36) {
        c.y = 0.36;
        c.vy = Math.abs(c.vy) * 0.42;
        c.vx *= 0.78;
        c.vz *= 0.78;
      }
      if (c.age > 4.5) state.coins.splice(i, 1);
    }

    // 3D Sparks
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const s = state.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        state.sparks.splice(i, 1);
        continue;
      }
      s.vy -= 22.0 * dt;
      s.x += s.vx * dt;
      s.y = Math.max(0.1, s.y + s.vy * dt);
      s.z += s.vz * dt;
    }

    // 3D XZ Shockwaves & Evolution Light Pillars (spin strictly on rotation.y!)
    for (let i = state.fxRings.length - 1; i >= 0; i--) {
      const f = state.fxRings[i];
      f.t += dt;
      const p01 = f.t / f.dur;
      if (p01 >= 1) {
        if (f.ring.parent) f.ring.parent.remove(f.ring);
        if (f.pillar && f.pillar.parent) f.pillar.parent.remove(f.pillar);
        state.fxRings.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - p01, 3);
      const r = lerp(0.8, f.maxR, ease);
      f.ring.scale.set(r, 1.2, r);
      f.ring.rotation.y += dt * 3.5;
      f.ring.material.opacity = (1 - p01) * 0.92;
      if (f.pillar) {
        f.pillar.scale.set(1 + p01 * 0.9, 1, 1 + p01 * 0.9);
        f.pillar.rotation.y += dt * 2.2;
        f.pillar.material.opacity = (1 - p01) * 0.45;
      }
    }

    // Floating 2D pop texts
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const ft = state.floatTexts[i];
      ft.age += dt;
      ft.y += dt * 2.6;
      if (ft.age >= ft.dur) state.floatTexts.splice(i, 1);
    }

    // Animate fluttering Colosseum pennants & Instanced Olympic fire braziers
    for (let i = 0; i < gfx.pennants.length; i++) {
      const pn = gfx.pennants[i];
      const sway = Math.sin(state.runTime * 3.4 + pn.phase) * 0.16;
      pn.flag.rotation.y = sway;
      pn.trim.rotation.y = sway;
    }
    if (gfx.instBrazierOut && gfx.instBrazierIn && gfx.braziers.length > 0) {
      const M = gfx.dummyMat;
      const P = gfx.dummyPos;
      const Q = gfx.dummyQuat;
      const S = gfx.dummyScale;
      const E = gfx.dummyEuler;
      let oIdx = 0;
      for (let i = 0; i < gfx.braziers.length; i++) {
        const br = gfx.braziers[i];
        br.rotY += dt * 2.4;
        const f = 0.88 + Math.sin(state.runTime * 10.5 + br.phase) * 0.16 + Math.cos(state.runTime * 17.0 + br.phase) * 0.08;

        P.set(br.x, br.y + 5.75, br.z);
        E.set(0, br.rotY, 0);
        Q.setFromEuler(E);
        S.set(1.22, 3.35 * f, 1.22);
        M.compose(P, Q, S);
        gfx.instBrazierOut.setMatrixAt(oIdx++, M);

        P.set(br.x - 0.46, br.y + 5.25, br.z + 0.15);
        E.set(0, 0, 0.18);
        Q.setFromEuler(E);
        S.set(0.72, 2.35 * f, 0.72);
        M.compose(P, Q, S);
        gfx.instBrazierOut.setMatrixAt(oIdx++, M);

        P.set(br.x + 0.44, br.y + 5.15, br.z - 0.18);
        E.set(0, 0, -0.18);
        Q.setFromEuler(E);
        S.set(0.68, 2.15 * f, 0.68);
        M.compose(P, Q, S);
        gfx.instBrazierOut.setMatrixAt(oIdx++, M);

        P.set(br.x, br.y + 5.35, br.z);
        S.set(0.66, 2.30 * (0.95 + (f - 0.88) * 0.7), 0.66);
        M.compose(P, gfx.identityQuat, S);
        gfx.instBrazierIn.setMatrixAt(i, M);
      }
      gfx.instBrazierOut.instanceMatrix.needsUpdate = true;
      gfx.instBrazierIn.instanceMatrix.needsUpdate = true;
    }

    // Smooth cash counter roll-up
    if (state.displayCash < state.cash) {
      const step = Math.max(1, Math.ceil((state.cash - state.displayCash) * clamp(dt * 14, 0.12, 1)));
      state.displayCash = Math.min(state.cash, state.displayCash + step);
    }
  }

  function updateCamera(dt) {
    const p = state.player;
    if (!p) return;

    const armyFactor = clamp(Math.sqrt(Math.max(6, p.armyCount)) - 2.4, 0, 7.2);
    const camHeight = 14.5 + armyFactor * 1.45;
    const camBack = 25.5 + armyFactor * 2.1;

    const leadX = Math.cos(p.angle) * (state.started ? 2.8 : 0);
    const leadZ = Math.sin(p.angle) * (state.started ? 2.8 : -2.5);

    const desiredPosX = p.x + leadX * 0.35;
    const desiredPosY = camHeight;
    const desiredPosZ = p.z + camBack;

    const smooth = clamp(dt * 5.8, 0, 1);
    gfx.camPos.x = lerp(gfx.camPos.x, desiredPosX, smooth);
    gfx.camPos.y = lerp(gfx.camPos.y, desiredPosY, smooth);
    gfx.camPos.z = lerp(gfx.camPos.z, desiredPosZ, smooth);

    gfx.camLook.x = lerp(gfx.camLook.x, p.x + leadX * 0.55, smooth);
    gfx.camLook.y = 3.2;
    gfx.camLook.z = lerp(gfx.camLook.z, p.z - 10.5 + leadZ * 0.45, smooth);

    // Subtle micro screen-shake on hit-stop impacts
    let sx = 0;
    let sy = 0;
    if (state.shakeMag > 0.005) {
      sx = (Math.random() * 2 - 1) * state.shakeMag;
      sy = (Math.random() * 2 - 1) * state.shakeMag;
      state.shakeMag = Math.max(0, state.shakeMag - dt * 2.8);
    }

    gfx.camera.position.set(gfx.camPos.x + sx, gfx.camPos.y + sy, gfx.camPos.z);
    gfx.camera.lookAt(gfx.camLook);

    // Keep dynamic shadow frustum centered on player commander
    if (gfx.sunLight) {
      gfx.sunLight.position.set(p.x + 28, 46, p.z - 34);
      gfx.sunLight.target.position.set(p.x, 0, p.z);
      gfx.sunLight.target.updateMatrixWorld();
    }
    if (gfx.skyDome) {
      gfx.skyDome.position.set(gfx.camPos.x, 0, gfx.camPos.z);
    }
  }

  function stepSimulation(rawDt) {
    const dt = Math.min(rawDt, 0.05);
    state.runTime += dt;

    // 65ms Hit-Stop Freeze-Frame (visual impact punch!)
    let simDt = dt;
    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
      simDt = dt * 0.06;
    }

    if (state.phase === 'PLAYING') {
      if (state.magnetTimer > 0) state.magnetTimer = Math.max(0, state.magnetTimer - simDt);
      if (state.magnetCooldown > 0 && state.magnetTimer <= 0) {
        state.magnetCooldown = Math.max(0, state.magnetCooldown - simDt);
      }
      if (state.comboTimer > 0) {
        state.comboTimer -= simDt;
        if (state.comboTimer <= 0) state.comboCount = 0;
      }

      updatePlayerInput();
      for (let i = 0; i < state.squads.length; i++) {
        const sq = state.squads[i];
        if (!sq || !sq.alive) continue;
        if (!sq.isPlayer) updateBotAI(sq, simDt);
        updateSquadMotion(sq, simDt);
      }

      updateNeutralsAndChests(simDt);
      resolveSquadClashes(simDt);
      updateRespawnsAndWaves(simDt);
      checkMicroGoal(simDt);
    } else if (state.phase === 'DYING') {
      state.deathDelayTimer -= dt;
      if (state.deathDelayTimer <= 0) showResultScreen();
    }

    updateCoinsAndFX(simDt);
    updateCamera(dt);

    state.hudAccum += dt;
    if (state.hudAccum >= 0.075) {
      state.hudAccum = 0;
      updateHudUI();
      updateMagnetButtonUI();
    }
  }

  // ===== 60FPS INSTANCED MESH SYNC (TRUE LIVE 3D EVOLVING LEGIONS!) =====
  function syncInstancedMeshes() {
    const M = gfx.dummyMat;
    const P = gfx.dummyPos;
    const Q = gfx.dummyQuat;
    const S = gfx.dummyScale;
    const E = gfx.dummyEuler;
    const C = gfx.tmpColor;

    let uIdx = 0;
    let glowIdx = 0;

    // 1. All Active Squad Mini-Warriors (frustum-culled to visible Colosseum viewport!)
    const viewCx = gfx.camLook.x;
    const viewCz = gfx.camLook.z;
    const maxCamZ = gfx.camPos.z - 2.0;

    for (let s = 0; s < state.squads.length; s++) {
      const sq = state.squads[s];
      if (!sq || !sq.alive) continue;
      const sqDx = sq.x - viewCx;
      const sqDz = sq.z - viewCz;
      const sqVis = sq.isPlayer || (Math.abs(sqDx) < 34 && sq.z < maxCamZ + 6 && sqDz > -42 && sqDz < 36);
      if (sq.mesh && sq.mesh.root) sq.mesh.root.visible = sqVis;
      if (!sqVis) continue;

      const tier = sq.isPlayer ? TIERS[sq.tierIdx] : null;
      const scBase = sq.isBoss ? 1.15 : (tier ? tier.scale : 1.0);
      const facingY = Math.atan2(Math.cos(sq.angle), Math.sin(sq.angle));

      const bodyHex = sq.isPlayer ? tier.tunic : sq.spec.tunic;
      const headHex = sq.isPlayer ? tier.helm : sq.spec.armor;
      const crestHex = sq.isPlayer ? tier.crest : sq.spec.crest;
      const weapHex = sq.isPlayer ? tier.weapon : '#e8eef5';
      const shldHex = sq.isPlayer ? tier.shield : sq.spec.shield;
      const hasHalo = sq.isPlayer && tier.lv >= 4;

      const units = sq.units;
      for (let i = 0; i < units.length && uIdx < MAX_INST_UNITS; i++) {
        const u = units[i];
        if (!sq.isPlayer && (Math.abs(u.x - viewCx) > 30 || u.z > maxCamZ || u.z < viewCz - 40)) continue;
        const sc = scBase * u.popScale;
        const hop = Math.abs(Math.sin(u.phase)) * 0.22 * sc;
        const sinF = Math.sin(facingY);
        const cosF = Math.cos(facingY);

        // Contact AO
        P.set(u.x, 0.03, u.z);
        S.set(1.15 * sc, 1, 1.15 * sc);
        M.compose(P, gfx.identityQuat, S);
        gfx.instAO.setMatrixAt(uIdx, M);

        // Armored Body
        P.set(u.x, 0.37 * sc + hop, u.z);
        E.set(0.08, facingY, Math.sin(u.phase) * 0.09);
        Q.setFromEuler(E);
        S.set(sc, sc, sc);
        M.compose(P, Q, S);
        gfx.instBody.setMatrixAt(uIdx, M);
        gfx.instBody.setColorAt(uIdx, C.set(bodyHex));

        // Helmeted Head
        P.set(u.x, 0.88 * sc + hop, u.z);
        E.set(0, facingY, 0);
        Q.setFromEuler(E);
        S.set(sc, sc, sc);
        M.compose(P, Q, S);
        gfx.instHead.setMatrixAt(uIdx, M);
        gfx.instHead.setColorAt(uIdx, C.set(headHex));

        // Articulated Crest / Plume / Cyber Visor / Celestial Crown (evolves across tiers!)
        const crestH = sq.isPlayer ? (0.14 + sq.tierIdx * 0.055) : 0.22;
        const crestW = (sq.isPlayer && sq.tierIdx === 4) ? 0.44 : 0.11;
        const crestD = (sq.isPlayer && sq.tierIdx === 4) ? 0.18 : (0.32 + (sq.isPlayer ? sq.tierIdx * 0.04 : 0));
        const crestZOff = (sq.isPlayer && sq.tierIdx === 4) ? 0.20 * sc : 0;
        const crestYOff = (sq.isPlayer && sq.tierIdx === 4) ? 0.90 * sc : (1.16 * sc);
        P.set(u.x + sinF * crestZOff, crestYOff + hop, u.z + cosF * crestZOff);
        E.set(0, facingY, 0);
        Q.setFromEuler(E);
        S.set(crestW * sc, crestH * sc, crestD * sc);
        M.compose(P, Q, S);
        gfx.instCrest.setMatrixAt(uIdx, M);
        gfx.instCrest.setColorAt(uIdx, C.set(crestHex));

        // Right-hand Evolving Weapon (swings in march & battle!)
        const rx = cosF * 0.38 * sc + sinF * 0.16 * sc;
        const rz = -sinF * 0.38 * sc + cosF * 0.16 * sc;
        const weapLen = sq.isPlayer ? (0.62 + sq.tierIdx * 0.13) : 0.72;
        P.set(u.x + rx, 0.68 * sc + hop, u.z + rz);
        E.set(0.32 + Math.sin(u.phase) * 0.25 + u.swing * 1.15, facingY, -0.14);
        Q.setFromEuler(E);
        S.set(0.085 * sc, weapLen * sc, 0.13 * sc);
        M.compose(P, Q, S);
        gfx.instWeapon.setMatrixAt(uIdx, M);
        gfx.instWeapon.setColorAt(uIdx, C.set(weapHex));

        // Left-side Round Shield / Knight Shield
        const lx = -cosF * 0.36 * sc + sinF * 0.15 * sc;
        const lz = sinF * 0.36 * sc + cosF * 0.15 * sc;
        const shSc = sq.isPlayer ? (0.85 + sq.tierIdx * 0.08) : 0.92;
        P.set(u.x + lx, 0.56 * sc + hop, u.z + lz);
        E.set(0, facingY + 0.35, 0);
        Q.setFromEuler(E);
        S.set(shSc * sc, shSc * sc, shSc * sc);
        M.compose(P, Q, S);
        gfx.instShield.setMatrixAt(uIdx, M);
        gfx.instShield.setColorAt(uIdx, C.set(shldHex));

        // HDR Emissive Halo / Celestial Crown Ring for LV4+ Player Warriors (spins strictly on rotation.y!)
        if (hasHalo && glowIdx < MAX_INST_UNITS) {
          P.set(u.x, (tier.lv >= 6 ? 1.32 : 1.24) * sc + hop, u.z);
          E.set(0, state.runTime * 2.5 + u.phase, 0);
          Q.setFromEuler(E);
          S.set(0.36 * sc, 0.85, 0.36 * sc);
          M.compose(P, Q, S);
          gfx.instGlow.setMatrixAt(glowIdx, M);
          if (tier.lv === 4) C.setRGB(1.9, 1.45, 0.45);
          else if (tier.lv === 5) C.setRGB(0.28, 1.85, 2.2);
          else C.setRGB(1.55, 0.80, 2.3);
          gfx.instGlow.setColorAt(glowIdx, C);
          glowIdx++;
        }

        uIdx++;
      }
    }

    // 2. Neutral Recruits (view-culled to visible Colosseum arena!)
    for (let i = 0; i < state.neutrals.length && uIdx < MAX_INST_UNITS; i++) {
      const nu = state.neutrals[i];
      if (Math.abs(nu.x - viewCx) > 30 || nu.z > maxCamZ || nu.z < viewCz - 40) continue;
      const bob = Math.abs(Math.sin(nu.phase)) * 0.14;
      const sc = nu.pulling ? 1.08 : 0.96;

      P.set(nu.x, 0.03, nu.z);
      S.set(1.15, 1, 1.15);
      M.compose(P, gfx.identityQuat, S);
      gfx.instAO.setMatrixAt(uIdx, M);

      P.set(nu.x, 0.35 * sc + bob, nu.z);
      E.set(0, nu.phase * 0.5, 0);
      Q.setFromEuler(E);
      S.set(sc, sc, sc);
      M.compose(P, Q, S);
      gfx.instBody.setMatrixAt(uIdx, M);
      gfx.instBody.setColorAt(uIdx, C.set('#2c88c9'));

      P.set(nu.x, 0.84 * sc + bob, nu.z);
      S.set(sc, sc, sc);
      M.compose(P, Q, S);
      gfx.instHead.setMatrixAt(uIdx, M);
      gfx.instHead.setColorAt(uIdx, C.set('#f5d5b0'));

      // Crisp golden laurel headband
      P.set(nu.x, 1.05 * sc + bob, nu.z);
      S.set(0.24 * sc, 0.10 * sc, 0.24 * sc);
      M.compose(P, Q, S);
      gfx.instCrest.setMatrixAt(uIdx, M);
      gfx.instCrest.setColorAt(uIdx, C.set('#f2bd3f'));

      // Recruit spear & bronze buckler
      P.set(nu.x + 0.28, 0.58 * sc + bob, nu.z);
      S.set(0.065, 0.56, 0.065);
      M.compose(P, Q, S);
      gfx.instWeapon.setMatrixAt(uIdx, M);
      gfx.instWeapon.setColorAt(uIdx, C.set('#d4a254'));

      P.set(nu.x - 0.25, 0.50 * sc + bob, nu.z);
      S.set(0.55, 0.55, 0.55);
      M.compose(P, Q, S);
      gfx.instShield.setMatrixAt(uIdx, M);
      gfx.instShield.setColorAt(uIdx, C.set('#c8903a'));

      // Glowing recruit ring on floor (spins on rotation.y!)
      if (glowIdx < MAX_INST_UNITS) {
        P.set(nu.x, 0.08, nu.z);
        E.set(0, state.runTime * 1.6 + nu.phase, 0);
        Q.setFromEuler(E);
        const r = nu.pulling ? 0.78 : 0.58;
        S.set(r, 0.7, r);
        M.compose(P, Q, S);
        gfx.instGlow.setMatrixAt(glowIdx, M);
        C.setRGB(nu.pulling ? 2.0 : 1.5, nu.pulling ? 1.55 : 1.15, 0.36);
        gfx.instGlow.setColorAt(glowIdx, C);
        glowIdx++;
      }

      uIdx++;
    }

    gfx.instancedWarriors = uIdx;
    gfx.instAO.count = uIdx;
    gfx.instBody.count = uIdx;
    gfx.instHead.count = uIdx;
    gfx.instCrest.count = uIdx;
    gfx.instWeapon.count = uIdx;
    gfx.instShield.count = uIdx;
    gfx.instGlow.count = glowIdx;

    if (uIdx > 0) {
      gfx.instAO.instanceMatrix.needsUpdate = true;
      gfx.instBody.instanceMatrix.needsUpdate = true;
      gfx.instHead.instanceMatrix.needsUpdate = true;
      gfx.instCrest.instanceMatrix.needsUpdate = true;
      gfx.instWeapon.instanceMatrix.needsUpdate = true;
      gfx.instShield.instanceMatrix.needsUpdate = true;
      gfx.instBody.instanceColor.needsUpdate = true;
      gfx.instHead.instanceColor.needsUpdate = true;
      gfx.instCrest.instanceColor.needsUpdate = true;
      gfx.instWeapon.instanceColor.needsUpdate = true;
      gfx.instShield.instanceColor.needsUpdate = true;
    }
    if (glowIdx > 0) {
      gfx.instGlow.instanceMatrix.needsUpdate = true;
      gfx.instGlow.instanceColor.needsUpdate = true;
    }

    // 3. Tumbling 3D Gold Coins
    const cCount = Math.min(state.coins.length, MAX_COINS);
    for (let i = 0; i < cCount; i++) {
      const c = state.coins[i];
      P.set(c.x, c.y, c.z);
      E.set(0.25, c.rotY, 0);
      Q.setFromEuler(E);
      S.set(1.15, 1.15, 1.15);
      M.compose(P, Q, S);
      gfx.instCoins.setMatrixAt(i, M);
    }
    gfx.instCoins.count = cCount;
    if (cCount > 0) gfx.instCoins.instanceMatrix.needsUpdate = true;

    // 4. 3D Impact Sparks
    const sCount = Math.min(state.sparks.length, MAX_SPARKS);
    for (let i = 0; i < sCount; i++) {
      const sp = state.sparks[i];
      const sc = sp.scale * clamp(sp.life / sp.maxLife, 0.1, 1);
      P.set(sp.x, sp.y, sp.z);
      E.set(sp.life * 8, sp.life * 6, 0);
      Q.setFromEuler(E);
      S.set(sc, sc, sc);
      M.compose(P, Q, S);
      gfx.instSparks.setMatrixAt(i, M);
      gfx.instSparks.setColorAt(i, C.set(sp.color).multiplyScalar(1.4));
    }
    gfx.instSparks.count = sCount;
    if (sCount > 0) {
      gfx.instSparks.instanceMatrix.needsUpdate = true;
      gfx.instSparks.instanceColor.needsUpdate = true;
    }
  }

  // ===== 2D TACTICAL OVERLAY (CRISP EMERALD ABSORB / CORAL DANGER ARROWS + POPUPS + JOYSTICK) =====
  function projectToScreen(wx, wy, wz) {
    gfx.tmpV.set(wx, wy, wz);
    gfx.tmpV.project(gfx.camera);
    if (gfx.tmpV.z > 1.0) return null;
    return {
      x: (gfx.tmpV.x * 0.5 + 0.5) * viewW,
      y: (-gfx.tmpV.y * 0.5 + 0.5) * viewH,
    };
  }

  function renderFxOverlay() {
    if (!fxCtx) return;
    fxCtx.save();
    fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
    fxCtx.clearRect(0, 0, viewW, viewH);

    const p = state.player;
    const playerPow = p && p.alive ? getSquadPower(p) : 0;

    // 1. Tactical Squad Badges: Coral DANGER arrow for bigger squads / Emerald ABSORB arrow for smaller squads!
    if (state.phase === 'PLAYING' && p && p.alive) {
      for (let i = 0; i < state.squads.length; i++) {
        const sq = state.squads[i];
        if (!sq || !sq.alive || sq.isPlayer) continue;
        const headY = sq.isBoss ? 5.1 : 3.2;
        const pt = projectToScreen(sq.x, headY, sq.z);
        const sqPow = getSquadPower(sq);
        const isDanger = sqPow > playerPow * 1.04;
        const isAbsorb = sqPow < playerPow * 0.96;
        const isRevenge = state.revengeTarget && sq.name.toLowerCase() === state.revengeTarget.toLowerCase();

        if (pt && pt.x > 42 && pt.x < viewW - 42 && pt.y > 142 && pt.y < viewH - 105) {
          const tagLabel = isRevenge ? '2× REVENGE' : (isDanger ? 'DANGER' : (isAbsorb ? 'ABSORB' : 'EVEN'));
          const accentCol = isDanger ? '#c93822' : (isAbsorb ? '#168049' : '#9a6b1e');
          const bgCol = isDanger ? 'rgba(255, 244, 241, 0.94)' : (isAbsorb ? 'rgba(241, 253, 246, 0.94)' : 'rgba(255, 252, 245, 0.92)');

          // Pill badge
          const label = `${sq.name} · ${sq.armyCount}`;
          fxCtx.font = '800 11px "SF Pro Display", "Avenir Next", system-ui, sans-serif';
          const tw = Math.max(fxCtx.measureText(label).width, 64) + 22;
          const bx = pt.x - tw * 0.5;
          const by = pt.y - 34;

          fxCtx.fillStyle = bgCol;
          fxCtx.strokeStyle = accentCol;
          fxCtx.lineWidth = 1.6;
          roundRectPath(fxCtx, bx, by, tw, 24, 12);
          fxCtx.fill();
          fxCtx.stroke();

          // Squad color dot + count
          fxCtx.fillStyle = sq.spec.dot;
          fxCtx.beginPath();
          fxCtx.arc(bx + 11, by + 12, 4, 0, Math.PI * 2);
          fxCtx.fill();

          fxCtx.fillStyle = '#2c241b';
          fxCtx.textAlign = 'left';
          fxCtx.textBaseline = 'middle';
          fxCtx.fillText(label, bx + 19, by + 12.5);

          // Clean tactical arrow chip right above pill
          if (isDanger || isAbsorb || isRevenge) {
            fxCtx.font = '900 9.5px "SF Pro Display", "Avenir Next", system-ui, sans-serif';
            const aw = fxCtx.measureText(tagLabel).width + 14;
            const ax = pt.x - aw * 0.5;
            const ay = by - 17;
            fxCtx.fillStyle = accentCol;
            roundRectPath(fxCtx, ax, ay, aw, 15, 7.5);
            fxCtx.fill();
            fxCtx.fillStyle = '#fffdf7';
            fxCtx.textAlign = 'center';
            fxCtx.fillText(tagLabel, pt.x, ay + 8);
          }

          // Crisp downward pointer arrow
          fxCtx.fillStyle = accentCol;
          fxCtx.beginPath();
          fxCtx.moveTo(pt.x - 5.5, by + 24);
          fxCtx.lineTo(pt.x + 5.5, by + 24);
          fxCtx.lineTo(pt.x, by + 31);
          fxCtx.closePath();
          fxCtx.fill();
        } else if (sq.isBoss) {
          // Off-screen Apex Boss compass indicator
          const ang = Math.atan2(sq.z - p.z, sq.x - p.x);
          const rx = Math.min(viewW * 0.42, 165);
          const ry = Math.min(viewH * 0.36, 230);
          const ex = viewW * 0.5 + Math.cos(ang) * rx;
          const ey = viewH * 0.5 + Math.sin(ang) * ry;
          fxCtx.fillStyle = 'rgba(201, 56, 34, 0.92)';
          roundRectPath(fxCtx, ex - 44, ey - 11, 88, 22, 11);
          fxCtx.fill();
          fxCtx.fillStyle = '#fffdf7';
          fxCtx.font = '900 9.5px "SF Pro Display", system-ui, sans-serif';
          fxCtx.textAlign = 'center';
          fxCtx.textBaseline = 'middle';
          fxCtx.fillText(`BOSS · ${sq.armyCount}`, ex, ey + 0.5);
        }
      }
    }

    // 2. Floating Editorial Action Texts
    for (let i = 0; i < state.floatTexts.length; i++) {
      const ft = state.floatTexts[i];
      const pt = projectToScreen(ft.x, ft.y, ft.z);
      if (!pt) continue;
      const alpha = clamp(1 - (ft.age / ft.dur) * (ft.age / ft.dur), 0, 1);
      fxCtx.save();
      fxCtx.globalAlpha = alpha;
      fxCtx.font = `900 ${Math.round(15 * ft.scale)}px "SF Pro Display", "Avenir Next", system-ui, sans-serif`;
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.lineWidth = 3.5;
      fxCtx.strokeStyle = 'rgba(255, 252, 245, 0.92)';
      fxCtx.strokeText(ft.text, pt.x, pt.y);
      fxCtx.fillStyle = ft.color;
      fxCtx.fillText(ft.text, pt.x, pt.y);
      fxCtx.restore();
    }

    // 3. Subtle Ivory-Bronze Virtual Joystick Ring when dragging
    if (state.pointerActive && state.phase === 'PLAYING') {
      const ox = state.joyOriginX;
      const oy = state.joyOriginY;
      const dx = state.joyCurrX - ox;
      const dy = state.joyCurrY - oy;
      const d = Math.hypot(dx, dy);
      const maxR = 44;
      const kx = ox + (d > maxR ? (dx / d) * maxR : dx);
      const ky = oy + (d > maxR ? (dy / d) * maxR : dy);

      fxCtx.strokeStyle = 'rgba(184, 132, 44, 0.42)';
      fxCtx.fillStyle = 'rgba(255, 252, 245, 0.26)';
      fxCtx.lineWidth = 2;
      fxCtx.beginPath();
      fxCtx.arc(ox, oy, maxR, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.stroke();

      fxCtx.fillStyle = 'rgba(201, 142, 43, 0.72)';
      fxCtx.beginPath();
      fxCtx.arc(kx, ky, 15, 0, Math.PI * 2);
      fxCtx.fill();
    }

    fxCtx.restore();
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

  // ===== RENDER FRAME (2-PASS POST + GRACEFUL FALLBACK) =====
  function renderFrame() {
    syncInstancedMeshes();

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

  // ===== HUD & MODAL UPDATES (CACHED DOM WRITES) =====
  function setDomText(key, el, val) {
    if (!el || state.domCache[key] === val) return;
    state.domCache[key] = val;
    el.textContent = val;
  }
  function setDomStyle(key, el, prop, val) {
    if (!el || state.domCache[key] === val) return;
    state.domCache[key] = val;
    el.style[prop] = val;
  }
  function setDomClass(key, el, val) {
    if (!el || state.domCache[key] === val) return;
    state.domCache[key] = val;
    el.className = val;
  }
  function setDomToggle(key, el, cls, flag) {
    if (!el || state.domCache[key] === flag) return;
    state.domCache[key] = flag;
    el.classList.toggle(cls, flag);
  }

  function updateGoalUI() {
    if (!ui || !state.goalObj) return;
    setDomText('goalTxt', ui.goalText, state.goalObj.label);
    setDomStyle('goalW', ui.goalFill, 'width', `${Math.round(state.goalProgress * 100)}%`);
    setDomToggle('goalDone', ui.goalChip, 'done', state.goalProgress >= 1);
  }

  function updateHudUI() {
    if (!ui || !state.player) return;
    const p = state.player;
    const tier = TIERS[p.tierIdx] || TIERS[0];
    const nextTier = TIERS[p.tierIdx + 1] || null;

    setDomText('armyVal', ui.armyVal, String(p.armyCount));
    setDomText('tierName', ui.tierName, tier.name);
    setDomClass('tierCls', ui.tierBadge, `tier-badge ${tier.cssClass}`);

    if (nextTier) {
      setDomText('tierNext', ui.tierNext, `NEXT ${nextTier.minUnits}`);
      const span = Math.max(1, nextTier.minUnits - tier.minUnits);
      const pct = clamp(((p.armyCount - tier.minUnits) / span) * 100, 0, 100);
      setDomStyle('tierBarW', ui.tierBarFill, 'width', `${pct.toFixed(1)}%`);
    } else {
      setDomText('tierNext', ui.tierNext, 'MAX TIER');
      setDomStyle('tierBarW', ui.tierBarFill, 'width', '100%');
    }

    setDomText('cashVal', ui.cashVal, `$${state.displayCash.toLocaleString()}`);

    // Top-Center Wave Countdown & Endless Colosseum Progression
    const secs = Math.ceil(state.timeLeft);
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    setDomText('waveTimer', ui.waveTimer, `${mm}:${ss}`);
    setDomText('waveLbl', ui.waveLbl, state.wave >= 4 ? `ENDLESS W${state.wave}` : `WAVE ${state.wave}`);
    const wDur = Math.max(1, state.waveDur || WAVE_DURATION);
    setDomStyle('waveW', ui.waveFill, 'width', `${clamp(((wDur - state.timeLeft) / wDur) * 100, 0, 100).toFixed(1)}%`);

    // Combo Rampage Chip
    if (state.comboCount >= 2 && state.comboTimer > 0 && state.phase === 'PLAYING') {
      setDomToggle('comboH', ui.comboChip, 'hidden', false);
      setDomToggle('comboR', ui.comboChip, 'rampage', state.comboCount >= 5);
      setDomText('comboT', ui.comboText, `×${state.comboCount} SWARM RAMPAGE`);
      setDomStyle('comboW', ui.comboFill, 'width', `${clamp((state.comboTimer / COMBO_DECAY) * 100, 0, 100).toFixed(1)}%`);
    } else {
      setDomToggle('comboH', ui.comboChip, 'hidden', true);
    }

    updateGoalUI();

    if (ui.lbModal.classList.contains('hidden')) return;
    const list = [];
    for (let i = 0; i < state.squads.length; i++) {
      const sq = state.squads[i];
      if (sq && sq.alive) {
        list.push({ name: sq.name, dot: sq.spec.dot, count: sq.armyCount, isPlayer: sq.isPlayer });
      }
    }
    list.sort((a, b) => b.count - a.count);
    const top4 = list.slice(0, 4);

    let html = '';
    for (let i = 0; i < top4.length; i++) {
      const row = top4[i];
      html += `<div class="lb-row${row.isPlayer ? ' is-player' : ''}">` +
        `<span class="lb-row-left"><span class="lb-dot" style="background:${row.dot}"></span>` +
        `<span class="lb-name">${escapeHtml(row.name)}</span></span>` +
        `<span class="lb-val">${row.count}</span></div>`;
    }
    if (state.domCache.lbHtml !== html) {
      state.domCache.lbHtml = html;
      ui.liveLbRows.innerHTML = html;
    }
  }

  function updateMagnetButtonUI() {
    if (!ui || !ui.magnetBtn) return;
    const baseCd = getBaseMagnetCd();
    if (state.magnetTimer > 0) {
      setDomClass('magCls', ui.magnetBtn, 'magnet-btn active');
      setDomText('magLbl', ui.magnetLbl, 'ACTIVE');
      setDomText('magSub', ui.magnetSub, `${state.magnetTimer.toFixed(1)}s`);
      const frac = clamp(state.magnetTimer / MAGNET_DURATION, 0, 1);
      setDomStyle('magOff', ui.magnetRingFg, 'strokeDashoffset', (MAGNET_RING_CIRC * (1 - frac)).toFixed(1));
    } else if (state.magnetCooldown > 0) {
      setDomClass('magCls', ui.magnetBtn, 'magnet-btn cooling');
      setDomText('magLbl', ui.magnetLbl, 'MAGNET');
      setDomText('magSub', ui.magnetSub, `${state.magnetCooldown.toFixed(1)}s`);
      const frac = clamp(1 - state.magnetCooldown / baseCd, 0, 1);
      setDomStyle('magOff', ui.magnetRingFg, 'strokeDashoffset', (MAGNET_RING_CIRC * (1 - frac)).toFixed(1));
    } else {
      setDomClass('magCls', ui.magnetBtn, 'magnet-btn ready');
      setDomText('magLbl', ui.magnetLbl, 'MAGNET');
      setDomText('magSub', ui.magnetSub, 'READY');
      setDomStyle('magOff', ui.magnetRingFg, 'strokeDashoffset', '0');
    }
  }

  function updateSoundUI() {
    if (!ui) return;
    ui.soundOnSvg.classList.toggle('hidden', !cloudState.soundOn);
    ui.soundOffSvg.classList.toggle('hidden', cloudState.soundOn);
  }

  // ===== RESULT CARD, NEAR-MISS, 2x REVENGE, CLOUD SAVE & SHARE CARD =====
  function computeFinalScore() {
    return Math.round(
      state.peakArmy * 65 +
      state.wipes * 320 +
      state.chestsCracked * 220 +
      state.cash * 0.6 +
      state.maxCombo * 120 +
      (state.victory ? 1500 : 0)
    );
  }

  function computeNearMissText() {
    const sorted = state.squads.filter(s => s && s.alive).sort((a, b) => b.armyCount - a.armyCount);
    const pPeak = state.peakArmy;
    if (sorted.length > 0 && !state.victory) {
      const top = sorted[0];
      if (top && !top.isPlayer) {
        const gap = Math.max(1, top.armyCount - pPeak);
        if (gap <= 18) return `SO CLOSE — ONLY ${gap} WARRIORS BEHIND #1 ${top.name.toUpperCase()}!`;
      }
    }
    const curTier = getTierIndexForUnits(pPeak);
    if (curTier < TIERS.length - 1) {
      const nextT = TIERS[curTier + 1];
      const need = Math.max(1, nextT.minUnits - pPeak);
      return `ONLY ${need} UNITS AWAY FROM ${nextT.name}!`;
    }
    return '';
  }

  function showResultScreen() {
    if (state.phase === 'RESULT') return;
    state.phase = 'RESULT';

    const score = computeFinalScore();
    const peakTier = TIERS[getTierIndexForUnits(state.peakArmy)] || TIERS[0];
    state.nearMissText = state.nearMissText || computeNearMissText();

    cloudState.bankGold += state.cash;
    cloudState.totalWipes += state.wipes;
    if (score > cloudState.bestScore) cloudState.bestScore = score;
    if (state.peakArmy > cloudState.bestArmy) cloudState.bestArmy = state.peakArmy;
    saveCloudState();

    try {
      window.lib?.addPlayerScoreToLeaderboard?.(score);
    } catch (_) {}
    refreshGlobalLeaderboard();

    ui.resTierText.textContent = peakTier.name;
    ui.resTitle.textContent = state.victory ? 'Swarm champion!' : 'Army defeated';
    ui.resCause.textContent = state.deathCause || (state.victory ? 'Colosseum Conquered' : 'Battle Complete');

    if (state.nearMissText) {
      ui.nearMissStrip.textContent = state.nearMissText;
      ui.nearMissStrip.classList.remove('hidden');
    } else {
      ui.nearMissStrip.classList.add('hidden');
    }

    if (state.pendingRevengeNext) {
      ui.revengeText.textContent = `Beat ${state.pendingRevengeNext} for 2× gold`;
      ui.revengeBanner.classList.remove('hidden');
      ui.playAgainLbl.textContent = 'Play again';
    } else {
      ui.revengeBanner.classList.add('hidden');
      ui.playAgainLbl.textContent = 'Play again';
    }

    ui.resPeakArmy.textContent = String(state.peakArmy);
    ui.resWipes.textContent = String(state.wipes);
    ui.resGold.textContent = `+$${state.cash.toLocaleString()}`;
    ui.resScore.textContent = score.toLocaleString();
    ui.resBestScore.textContent = `BEST: ${cloudState.bestScore.toLocaleString()} PTS`;
    ui.resBankGold.textContent = `TREASURY: $${cloudState.bankGold.toLocaleString()}`;
    ui.shareStatus.textContent = '';

    renderUpgradeCards();
    ui.resultOverlay.classList.remove('hidden');
  }

  async function loadCloudAndLeaderboard() {
    try {
      const res = await window.lib?.getUserGameState?.();
      const d = res?.state && typeof res.state === 'object' ? res.state : (res && typeof res === 'object' ? res : null);
      if (d) {
        if (typeof d.bankGold === 'number') cloudState.bankGold = Math.max(0, Math.floor(d.bankGold));
        if (typeof d.bestScore === 'number') cloudState.bestScore = Math.max(0, Math.floor(d.bestScore));
        if (typeof d.bestArmy === 'number') cloudState.bestArmy = Math.max(0, Math.floor(d.bestArmy));
        if (typeof d.totalWipes === 'number') cloudState.totalWipes = Math.max(0, Math.floor(d.totalWipes));
        if (typeof d.startSquadLv === 'number') cloudState.startSquadLv = clamp(Math.floor(d.startSquadLv), 1, 5);
        if (typeof d.moveSpeedLv === 'number') cloudState.moveSpeedLv = clamp(Math.floor(d.moveSpeedLv), 1, 5);
        if (typeof d.magnetLv === 'number') cloudState.magnetLv = clamp(Math.floor(d.magnetLv), 1, 5);
        if (typeof d.soundOn === 'boolean') cloudState.soundOn = d.soundOn;
      }
    } catch (_) {}
    await refreshGlobalLeaderboard();
    updateSoundUI();
    syncBgmPlayback();
  }

  function saveCloudState() {
    try {
      window.lib?.saveUserGameState?.({
        bankGold: cloudState.bankGold,
        bestScore: cloudState.bestScore,
        bestArmy: cloudState.bestArmy,
        totalWipes: cloudState.totalWipes,
        startSquadLv: cloudState.startSquadLv,
        moveSpeedLv: cloudState.moveSpeedLv,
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
      empty.className = 'glb-empty';
      empty.textContent = `PERSONAL BEST: ${cloudState.bestScore.toLocaleString()} PTS (${cloudState.bestArmy} PEAK ARMY)`;
      ui.modalLbList.appendChild(empty);
      return;
    }
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const name = e.username || e.playerName || e.name || `Legion #${i + 1}`;
      const score = Math.round(Number(e.score || 0));
      const row = document.createElement('div');
      row.className = 'glb-row' + (e.isCurrentPlayer ? ' me' : '');
      row.innerHTML = `<span>#${i + 1} ${escapeHtml(String(name).slice(0, 16))}</span><span>${score.toLocaleString()} PTS</span>`;
      ui.modalLbList.appendChild(row);
    }
  }

  function renderUpgradeCards() {
    if (!ui || !ui.upgradeGrid) return;
    ui.upgradeGrid.innerHTML = '';
    ui.resBankGold.textContent = `TREASURY: $${cloudState.bankGold.toLocaleString()}`;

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
      btn.innerHTML = `${def.svg}` +
        `<span class="upg-name">${def.name}</span>` +
        `<span class="upg-lv">LV ${lv}/${def.maxLv}</span>` +
        `<span class="upg-desc">${def.desc(lv)}</span>` +
        `<span class="upg-cost">${maxed ? 'MAXED' : '$' + cost.toLocaleString()}</span>`;
      if (canBuy) {
        btn.addEventListener('click', () => {
          if (cloudState.bankGold < cost || cloudState[def.key] >= def.maxLv) return;
          cloudState.bankGold -= cost;
          cloudState[def.key]++;
          SFX.unlock();
          SFX.buy();
          hapticLight();
          saveCloudState();
          renderUpgradeCards();
        });
      }
      ui.upgradeGrid.appendChild(btn);
    }
  }

  // Pure-canvas 720x1080 Olympic Ivory-Marble Share Card (zero fetch!)
  function generateShareCardDataUrl() {
    const cv = document.createElement('canvas');
    cv.width = 720;
    cv.height = 1080;
    const g = cv.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 1080);
    bg.addColorStop(0, '#fffcf4');
    bg.addColorStop(1, '#ede3ce');
    g.fillStyle = bg;
    g.fillRect(0, 0, 720, 1080);

    // Bronze ornamental border
    g.strokeStyle = '#c8903a';
    g.lineWidth = 8;
    roundRectPath(g, 26, 26, 668, 1028, 34);
    g.stroke();

    // Header
    g.fillStyle = '#a86b0d';
    g.font = '900 22px "SF Pro Display", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('OLYMPIC COLOSSEUM RECORD', 360, 88);

    g.fillStyle = '#2c241b';
    g.font = '900 54px "SF Pro Display", system-ui, sans-serif';
    g.fillText('SWARM KING.io', 360, 148);

    const tier = TIERS[getTierIndexForUnits(state.peakArmy)] || TIERS[0];
    g.fillStyle = '#c98e2b';
    roundRectPath(g, 195, 174, 330, 44, 22);
    g.fill();
    g.fillStyle = '#fffdf7';
    g.font = '900 20px "SF Pro Display", system-ui, sans-serif';
    g.fillText(tier.name, 360, 203);

    // Live 3D Colosseum Snapshot Frame
    g.save();
    roundRectPath(g, 58, 246, 604, 460, 24);
    g.clip();
    try {
      renderFrame();
      const src = ui.canvas;
      const arSrc = src.width / Math.max(1, src.height);
      const arDst = 604 / 460;
      let sw = src.width, sh = src.height, sx = 0, sy = 0;
      if (arSrc > arDst) {
        sw = src.height * arDst;
        sx = (src.width - sw) * 0.5;
      } else {
        sh = src.width / arDst;
        sy = (src.height - sh) * 0.5;
      }
      g.drawImage(src, sx, sy, sw, sh, 58, 246, 604, 460);
    } catch (_) {
      g.fillStyle = '#3889e6';
      g.fillRect(58, 246, 604, 460);
    }
    g.restore();

    g.strokeStyle = 'rgba(184, 132, 44, 0.65)';
    g.lineWidth = 4;
    roundRectPath(g, 58, 246, 604, 460, 24);
    g.stroke();

    // 4 Stat Medallions
    const stats = [
      { lbl: 'PEAK ARMY', val: String(state.peakArmy), col: '#a86b0d' },
      { lbl: 'ABSORBED', val: String(state.wipes), col: '#b93822' },
      { lbl: 'EARNED', val: `+$${state.cash.toLocaleString()}`, col: '#8c5c19' },
      { lbl: 'SCORE', val: computeFinalScore().toLocaleString(), col: '#1d64b8' },
    ];
    for (let i = 0; i < stats.length; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 58 + col * 312;
      const y = 738 + row * 124;
      g.fillStyle = 'rgba(255, 255, 255, 0.82)';
      g.strokeStyle = 'rgba(184, 132, 44, 0.36)';
      g.lineWidth = 2.5;
      roundRectPath(g, x, y, 292, 104, 20);
      g.fill();
      g.stroke();

      g.fillStyle = '#7c6b57';
      g.font = '800 16px "SF Pro Display", system-ui, sans-serif';
      g.fillText(stats[i].lbl, x + 146, y + 36);
      g.fillStyle = stats[i].col;
      g.font = '900 38px "SF Pro Display", system-ui, sans-serif';
      g.fillText(stats[i].val, x + 146, y + 80);
    }

    g.fillStyle = '#7c6b57';
    g.font = '800 18px "SF Pro Display", system-ui, sans-serif';
    g.fillText('CAN YOUR LEGION TOPPLE THIS COLOSSEUM RECORD?', 360, 1018);

    return cv.toDataURL('image/png');
  }

  // ===== INPUT & DOM BINDINGS =====
  function bindInputEvents() {
    const unlockFromGesture = e => {
      if (e && e.target && ui.soundBtn && (e.target === ui.soundBtn || ui.soundBtn.contains(e.target))) return;
      SFX.unlock();
    };
    window.addEventListener('pointerdown', unlockFromGesture, { passive: true });
    window.addEventListener('keydown', unlockFromGesture, { passive: true });
    window.addEventListener('resize', resizeViewport);
    document.addEventListener('visibilitychange', () => SFX.syncVisibility());

    ui.canvas.addEventListener('pointerdown', e => {
      if (state.phase !== 'PLAYING') return;
      SFX.unlock();
      dismissEntryHint();
      state.pointerActive = true;
      state.pointerId = e.pointerId;
      state.joyOriginX = e.clientX;
      state.joyOriginY = e.clientY;
      state.joyCurrX = e.clientX;
      state.joyCurrY = e.clientY;
      try { ui.canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    ui.canvas.addEventListener('pointermove', e => {
      if (!state.pointerActive || e.pointerId !== state.pointerId) return;
      state.joyCurrX = e.clientX;
      state.joyCurrY = e.clientY;
    });

    const endPtr = e => {
      if (state.pointerActive && e.pointerId === state.pointerId) {
        state.pointerActive = false;
        state.pointerId = -1;
      }
    };
    ui.canvas.addEventListener('pointerup', endPtr);
    ui.canvas.addEventListener('pointercancel', endPtr);

    window.addEventListener('keydown', e => {
      state.keys[e.code] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        activateBerserkMagnet(false);
      }
    });
    window.addEventListener('keyup', e => {
      state.keys[e.code] = false;
    });

    ui.magnetBtn.addEventListener('click', () => {
      SFX.unlock();
      activateBerserkMagnet(false);
    });

    ui.soundBtn.addEventListener('click', () => {
      cloudState.soundOn = !cloudState.soundOn;
      SFX.setSoundEnabled(cloudState.soundOn);
      updateSoundUI();
      saveCloudState();
      hapticLight();
    });

    ui.trophyBtn.addEventListener('click', () => {
      SFX.unlock();
      refreshGlobalLeaderboard();
      ui.lbModal.classList.remove('hidden');
      updateHudUI();
      hapticLight();
    });
    ui.closeLbBtn.addEventListener('click', () => ui.lbModal.classList.add('hidden'));
    ui.lbModal.addEventListener('click', e => {
      if (e.target === ui.lbModal) ui.lbModal.classList.add('hidden');
    });

    ui.playAgainBtn.addEventListener('click', () => {
      SFX.unlock();
      hapticMedium();
      startNewRun(true);
    });

    ui.shareBtn.addEventListener('click', () => {
      SFX.unlock();
      hapticLight();
      const dataUrl = generateShareCardDataUrl();
      ui.sharePreviewImg.src = dataUrl;
      ui.shareOverlay.classList.remove('hidden');
      ui.shareStatus.textContent = 'OLYMPIC LEGION CARD READY';
    });

    const closeShare = () => ui.shareOverlay.classList.add('hidden');
    ui.closeShareBtn.addEventListener('click', closeShare);
    ui.closeShareDoneBtn.addEventListener('click', closeShare);
    ui.shareOverlay.addEventListener('click', e => {
      if (e.target === ui.shareOverlay) closeShare();
    });
  }

  function bindDOM() {
    ui = {
      canvas: document.getElementById('gameCanvas'),
      fxCanvas: document.getElementById('fxCanvas'),
      armyCard: document.getElementById('armyCard'),
      armyVal: document.getElementById('armyVal'),
      tierBadge: document.getElementById('tierBadge'),
      tierName: document.getElementById('tierName'),
      tierNext: document.getElementById('tierNext'),
      tierBarFill: document.getElementById('tierBarFill'),
      cashFloat: document.getElementById('cashFloat'),
      cashVal: document.getElementById('cashVal'),
      revengeHudPill: document.getElementById('revengeHudPill'),
      wavePill: document.getElementById('wavePill'),
      waveTimer: document.getElementById('waveTimer'),
      waveLbl: document.getElementById('waveLbl'),
      waveFill: document.getElementById('waveFill'),
      goalChip: document.getElementById('goalChip'),
      goalText: document.getElementById('goalText'),
      goalFill: document.getElementById('goalFill'),
      comboChip: document.getElementById('comboChip'),
      comboText: document.getElementById('comboText'),
      comboFill: document.getElementById('comboFill'),
      trophyBtn: document.getElementById('trophyBtn'),
      soundBtn: document.getElementById('soundBtn'),
      soundOnSvg: document.getElementById('soundOnSvg'),
      soundOffSvg: document.getElementById('soundOffSvg'),
      liveLbRows: document.getElementById('liveLbRows'),
      toastSlot: document.getElementById('toastSlot'),
      entryHint: document.getElementById('entryHint'),
      magnetBtn: document.getElementById('magnetBtn'),
      magnetRingFg: document.getElementById('magnetRingFg'),
      magnetLbl: document.getElementById('magnetLbl'),
      magnetSub: document.getElementById('magnetSub'),
      lbModal: document.getElementById('lbModal'),
      modalLbList: document.getElementById('modalLbList'),
      closeLbBtn: document.getElementById('closeLbBtn'),
      resultOverlay: document.getElementById('resultOverlay'),
      resTierPill: document.getElementById('resTierPill'),
      resTierText: document.getElementById('resTierText'),
      resTitle: document.getElementById('resTitle'),
      resCause: document.getElementById('resCause'),
      nearMissStrip: document.getElementById('nearMissStrip'),
      revengeBanner: document.getElementById('revengeBanner'),
      revengeText: document.getElementById('revengeText'),
      resPeakArmy: document.getElementById('resPeakArmy'),
      resWipes: document.getElementById('resWipes'),
      resGold: document.getElementById('resGold'),
      resScore: document.getElementById('resScore'),
      resBestScore: document.getElementById('resBestScore'),
      resBankGold: document.getElementById('resBankGold'),
      upgradeGrid: document.getElementById('upgradeGrid'),
      playAgainBtn: document.getElementById('playAgainBtn'),
      playAgainLbl: document.getElementById('playAgainLbl'),
      shareBtn: document.getElementById('shareBtn'),
      shareStatus: document.getElementById('shareStatus'),
      shareOverlay: document.getElementById('shareOverlay'),
      sharePreviewImg: document.getElementById('sharePreviewImg'),
      closeShareBtn: document.getElementById('closeShareBtn'),
      closeShareDoneBtn: document.getElementById('closeShareDoneBtn'),
    };
    fxCtx = ui.fxCanvas.getContext('2d');
  }

  // Lightweight Adaptive FPS Watchdog
  let fpsWarmup = 0;
  let fpsAvgMs = 16.6;
  let fpsSlowStreak = 0;

  function frame(ts) {
    const dtMs = lastTs ? (ts - lastTs) : 16.6;
    const rawDt = dtMs / 1000;
    lastTs = ts;
    if (gfx.post && gfx.post.enabled && !document.hidden && dtMs > 4 && dtMs < 120) {
      if (fpsWarmup < 10) {
        fpsWarmup++;
      } else {
        fpsAvgMs = fpsAvgMs * 0.88 + dtMs * 0.12;
        if (fpsAvgMs > 24.0) {
          if (++fpsSlowStreak >= 25) gfx.post.enabled = false;
        } else {
          fpsSlowStreak = 0;
        }
      }
    }
    stepSimulation(rawDt);
    renderFrame();
    requestAnimationFrame(frame);
  }

  // ===== ASTROCADE ENTRYPOINT =====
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
              cfg.rivalSquads = clamp(Math.round(Number(val) || 6), 4, 10);
              if (booted) startNewRun(false);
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
            min: 4.5,
            max: 12.0,
            step: 0.5,
            onChange: val => {
              cfg.berserkCooldown = Number(val) || 7.0;
              if (ui) updateMagnetButtonUI();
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
        editBanner.textContent = 'EDIT MODE · TUNE RIVALS, SPEED, CHESTS & MAGNET CD';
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
      bindInputEvents();
      startNewRun(false);
      syncInstancedMeshes();
      try {
        gfx.renderer.compile(gfx.scene, gfx.camera);
        if (gfx.post) {
          gfx.renderer.compile(gfx.post.sceneBright, gfx.post.postCam);
          gfx.renderer.compile(gfx.post.sceneBlurV, gfx.post.postCam);
          gfx.renderer.compile(gfx.post.sceneComp, gfx.post.postCam);
        }
      } catch (_) {}
      requestAnimationFrame(frame);
      await loadCloudAndLeaderboard();

      // Apply loaded cloud Start Squad upgrade right at boot if player just started
      if (cloudState.startSquadLv > 1 && state.runTime < 0.8 && state.player && state.player.alive) {
        const diff = getStartSquadForLv(cloudState.startSquadLv) - state.player.armyCount;
        if (diff > 0) addUnitsToSquad(state.player, diff);
        updateHudUI();
      }
    } else {
      resizeViewport();
      updateHudUI();
      updateMagnetButtonUI();
    }
  }

  window.run = run;

  // ===== VERIFICATION & DEMO HOOKS (Chrome WebGL Visual Gate) =====
  window.__sk3d = {
    getState() {
      const p = state.player;
      const boss = state.squads.find(s => s && s.isBoss && s.alive);
      return {
        phase: state.phase,
        started: state.started,
        armyCount: p ? p.armyCount : 0,
        peakArmy: state.peakArmy,
        tierIdx: p ? p.tierIdx : 0,
        tierName: p ? TIERS[p.tierIdx].name : TIERS[0].name,
        cash: state.cash,
        wipes: state.wipes,
        combo: state.comboCount,
        magnetCooldown: Number(state.magnetCooldown.toFixed(2)),
        magnetActive: state.magnetTimer > 0,
        bossActive: !!boss,
        postEnabled: !!(gfx.post && gfx.post.enabled),
        hasEnvMap: !!(gfx.scene && gfx.scene.environment),
        instancedWarriors: gfx.instancedWarriors,
        neutralCount: state.neutrals.length,
        chestCount: state.chests.length,
        rivalCount: state.squads.filter(s => s && s.alive && !s.isPlayer).length,
        viewport: { w: viewW, h: viewH },
      };
    },
    startPlay() {
      if (state.phase !== 'PLAYING') startNewRun(true);
      else dismissEntryHint();
      updateHudUI();
      updateMagnetButtonUI();
    },
    demoEvolve(targetTierIdx) {
      if (state.phase !== 'PLAYING') startNewRun(true);
      dismissEntryHint();
      const p = state.player;
      const idx = typeof targetTierIdx === 'number'
        ? clamp(Math.floor(targetTierIdx), 0, TIERS.length - 1)
        : Math.min(TIERS.length - 1, p.tierIdx + 1);
      const targetUnits = TIERS[idx].minUnits + 4;
      if (p.armyCount < targetUnits) addUnitsToSquad(p, targetUnits - p.armyCount);
      else if (p.armyCount > targetUnits + 6) removeUnitsFromSquad(p, p.armyCount - targetUnits);
      p.tierIdx = idx;
      onPlayerEvolved(idx);
      spawnCoinFountain(p.x + 2.5, p.z - 3.5, 14, 25);
      awardCash(320, true);
      state.displayCash = state.cash;
      incrementCombo('SQUAD ABSORBED');
      updateHudUI();
      return TIERS[p.tierIdx].name;
    },
    triggerMagnet() {
      if (state.phase !== 'PLAYING') startNewRun(true);
      dismissEntryHint();
      // Pull a few fresh neutral recruits into ring range for a dramatic vortex view
      spawnNeutralCluster(state.player.x - 5, state.player.z - 5, 5);
      spawnNeutralCluster(state.player.x + 5, state.player.z - 4, 5);
      return activateBerserkMagnet(true);
    },
    triggerBoss() {
      if (state.phase !== 'PLAYING') startNewRun(true);
      dismissEntryHint();
      spawnApexBoss(true);
      updateHudUI();
    },
    triggerGameOver() {
      if (state.phase !== 'PLAYING') startNewRun(true);
      state.peakArmy = Math.max(state.peakArmy, 44);
      state.wipes = Math.max(state.wipes, 4);
      awardCash(Math.max(0, 960 - state.cash), false);
      state.displayCash = state.cash;
      state.killedByName = 'Sparta';
      state.pendingRevengeNext = 'Sparta';
      state.deathCause = 'Overwhelmed by Sparta';
      state.nearMissText = 'SO CLOSE — ONLY 4 WARRIORS BEHIND #1 SPARTA!';
      showResultScreen();
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => { if (!booted && typeof lib === 'undefined') run('play'); }, 50);
    });
  } else {
    setTimeout(() => { if (!booted && typeof lib === 'undefined') run('play'); }, 50);
  }
})();
