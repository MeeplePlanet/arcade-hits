(() => {
  'use strict';

  // ===== CONSTANTS & CONFIG =====
  const CANVAS_W = 720;
  const CANVAS_H = 1280;
  const WATERLINE_Y = 515;
  const BOAT_X = 186;
  const BOAT_Y = 502;
  const PERFECT_LO = 0.78;
  const PERFECT_HI = 0.92;
  const BITE_WINDOW = 1.2;
  const SURGE_INTERVAL = 45;
  const SURGE_DURATION = 18;

  const DEFAULT_CONFIG = {
    reelTension: 1.0,
    biteSpeed: 1.0,
    mythicLuck: 1.0,
    startingCash: 0,
  };

  const RARITIES = {
    common: {
      key: 'common', label: 'COMMON', order: 0, color: '#cbd5e1', glow: 'rgba(148, 163, 184, 0.5)',
      weight: 46, speedMin: 0.24, speedMax: 0.42, holdMin: 0.95, holdMax: 1.65,
      fillRate: 0.28, drainRate: 0.12, jukeChance: 0.0, thrash: 0.0,
    },
    uncommon: {
      key: 'uncommon', label: 'UNCOMMON', order: 1, color: '#34d399', glow: 'rgba(52, 211, 153, 0.58)',
      weight: 27, speedMin: 0.40, speedMax: 0.62, holdMin: 0.68, holdMax: 1.25,
      fillRate: 0.25, drainRate: 0.15, jukeChance: 0.12, thrash: 0.05,
    },
    rare: {
      key: 'rare', label: 'RARE', order: 2, color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.68)',
      weight: 15, speedMin: 0.58, speedMax: 0.88, holdMin: 0.46, holdMax: 0.92,
      fillRate: 0.22, drainRate: 0.185, jukeChance: 0.24, thrash: 0.12,
    },
    epic: {
      key: 'epic', label: 'EPIC', order: 3, color: '#c084fc', glow: 'rgba(192, 132, 252, 0.72)',
      weight: 7.5, speedMin: 0.78, speedMax: 1.18, holdMin: 0.34, holdMax: 0.72,
      fillRate: 0.195, drainRate: 0.225, jukeChance: 0.36, thrash: 0.24,
    },
    legendary: {
      key: 'legendary', label: 'LEGENDARY', order: 4, color: '#fbbf24', glow: 'rgba(251, 191, 36, 0.82)',
      weight: 3.2, speedMin: 0.96, speedMax: 1.44, holdMin: 0.25, holdMax: 0.56,
      fillRate: 0.175, drainRate: 0.265, jukeChance: 0.48, thrash: 0.38,
    },
    mythic: {
      key: 'mythic', label: 'MYTHIC', order: 5, color: '#f472b6', glow: 'rgba(244, 114, 182, 0.92)',
      weight: 1.3, speedMin: 1.22, speedMax: 1.88, holdMin: 0.18, holdMax: 0.44,
      fillRate: 0.155, drainRate: 0.325, jukeChance: 0.62, thrash: 0.65,
    },
  };

  const MUTATIONS = [
    { key: 'celestial', label: '🌌 CELESTIAL ×30', short: 'CELESTIAL', mult: 30, baseChance: 0.004, cls: 'm-celestial', color: '#f472b6' },
    { key: 'abyssal', label: '🌀 ABYSSAL ×12', short: 'ABYSSAL', mult: 12, baseChance: 0.015, cls: 'm-abyssal', color: '#22d3ee' },
    { key: 'golden', label: '👑 GOLDEN ×5', short: 'GOLDEN', mult: 5, baseChance: 0.045, cls: 'm-golden', color: '#fbbf24' },
    { key: 'shiny', label: '✨ SHINY ×2', short: 'SHINY', mult: 2, baseChance: 0.11, cls: 'm-shiny', color: '#bae6fd' },
  ];

  const WATERS = [
    {
      id: 'reef', name: 'Sunny Reef', shortName: 'Reef', icon: '🏝️', unlockCost: 0,
      skyTop: '#0ea5e9', skyMid: '#38bdf8', skyHorizon: '#fde68a',
      waterTop: '#06b6d4', waterMid: '#0369a1', waterDeep: '#082f49',
      caustic: 'rgba(186, 230, 253, 0.24)', accent: '#fbbf24', floor: '#0c4a6e',
      ambientMythic: 'fish_megalodon',
    },
    {
      id: 'trench', name: 'Neon Trench', shortName: 'Trench', icon: '🌊', unlockCost: 600,
      skyTop: '#0f172a', skyMid: '#1e1b4b', skyHorizon: '#0e7490',
      waterTop: '#0891b2', waterMid: '#0f294a', waterDeep: '#020617',
      caustic: 'rgba(34, 211, 238, 0.26)', accent: '#22d3ee', floor: '#041226',
      ambientMythic: 'fish_megalodon',
    },
    {
      id: 'caldera', name: 'Magma Caldera', shortName: 'Caldera', icon: '🌋', unlockCost: 4500,
      skyTop: '#1f0a12', skyMid: '#7f1d1d', skyHorizon: '#f97316',
      waterTop: '#b45309', waterMid: '#5c1818', waterDeep: '#18070d',
      caustic: 'rgba(251, 146, 60, 0.26)', accent: '#fb923c', floor: '#2a0a0a',
      ambientMythic: 'fish_megalodon',
    },
    {
      id: 'abyss', name: 'Cosmic Abyss', shortName: 'Abyss', icon: '🌌', unlockCost: 28000,
      skyTop: '#050516', skyMid: '#1e1042', skyHorizon: '#6d28d9',
      waterTop: '#4c1d95', waterMid: '#171038', waterDeep: '#030210',
      caustic: 'rgba(192, 132, 252, 0.28)', accent: '#e879f9', floor: '#0b0622',
      ambientMythic: 'fish_kraken',
    },
  ];

  const RODS = [
    {
      id: 'bamboo', name: 'Bamboo Rod', icon: '🎋', cost: 0,
      barWidth: 0.24, control: 1.0, luck: 1.0, fillMult: 1.0, resistMult: 1.0, mutMult: 1.0,
      shaftColor: '#d9a441', tipColor: '#fef08a', glow: 'rgba(250, 204, 21, 0.35)',
      swatch: 'linear-gradient(135deg, #ca8a04, #854d0e)',
    },
    {
      id: 'carbon', name: 'Carbon Caster', icon: '⚙️', cost: 180,
      barWidth: 0.28, control: 1.15, luck: 1.35, fillMult: 1.12, resistMult: 1.15, mutMult: 1.15,
      shaftColor: '#64748b', tipColor: '#38bdf8', glow: 'rgba(56, 189, 248, 0.45)',
      swatch: 'linear-gradient(135deg, #475569, #0f172a)',
    },
    {
      id: 'neon', name: 'Neon Harpoon', icon: '⚡', cost: 850,
      barWidth: 0.32, control: 1.3, luck: 1.85, fillMult: 1.26, resistMult: 1.32, mutMult: 1.35,
      shaftColor: '#06b6d4', tipColor: '#67e8f9', glow: 'rgba(34, 211, 238, 0.72)',
      swatch: 'linear-gradient(135deg, #06b6d4, #1d4ed8)',
    },
    {
      id: 'magma', name: 'Magma Forged', icon: '🔥', cost: 3800,
      barWidth: 0.36, control: 1.45, luck: 2.6, fillMult: 1.42, resistMult: 1.52, mutMult: 1.65,
      shaftColor: '#f97316', tipColor: '#fde047', glow: 'rgba(249, 115, 22, 0.78)',
      swatch: 'linear-gradient(135deg, #ef4444, #9a3412)',
    },
    {
      id: 'trident', name: 'Trident of Depths', icon: '🔱', cost: 18000,
      barWidth: 0.41, control: 1.6, luck: 3.8, fillMult: 1.62, resistMult: 1.78, mutMult: 2.1,
      shaftColor: '#fbbf24', tipColor: '#38bdf8', glow: 'rgba(251, 191, 36, 0.85)',
      swatch: 'linear-gradient(135deg, #f59e0b, #0284c7)',
    },
    {
      id: 'celestial', name: 'Celestial God-Rod', icon: '🌟', cost: 85000,
      barWidth: 0.46, control: 1.8, luck: 5.5, fillMult: 1.88, resistMult: 2.12, mutMult: 3.2,
      shaftColor: '#f472b6', tipColor: '#fef08a', glow: 'rgba(244, 114, 182, 0.95)',
      swatch: 'linear-gradient(135deg, #ec4899, #8b5cf6, #38bdf8)',
    },
  ];

  const BAITS = [
    {
      id: 'worm', name: 'Glow Worm', icon: '🪱', cost: 60, pack: 5,
      desc: '+35% bite speed · +30% Rare luck',
      biteMult: 1.35, rareMult: 1.30, epicMult: 1.12, mythicMult: 1.08, weightMult: 1.0, mutMult: 1.05,
      swatch: 'linear-gradient(135deg, #22c55e, #15803d)',
    },
    {
      id: 'shrimp', name: 'Star Shrimp', icon: '🦐', cost: 350, pack: 5,
      desc: '+80% Epic/Legendary luck · +25% weight',
      biteMult: 1.25, rareMult: 1.45, epicMult: 1.80, mythicMult: 1.35, weightMult: 1.25, mutMult: 1.25,
      swatch: 'linear-gradient(135deg, #fb7185, #be123c)',
    },
    {
      id: 'chum', name: 'Mythic Chum', icon: '✨', cost: 2000, pack: 5,
      desc: '+220% Mythic & Mutation luck!',
      biteMult: 1.4, rareMult: 1.6, epicMult: 2.1, mythicMult: 3.2, weightMult: 1.35, mutMult: 3.2,
      swatch: 'linear-gradient(135deg, #e879f9, #6366f1)',
    },
  ];

  const FISH_CATALOG = [
    // Water 1: Sunny Reef (6)
    { id: 'sun_perch', name: 'Sun Perch', water: 'reef', rarity: 'common', baseVal: 24, wMin: 1.2, wMax: 4.5, style: 'perch', c1: '#fbbf24', c2: '#f97316', fin: '#fef08a' },
    { id: 'coral_snapper', name: 'Coral Snapper', water: 'reef', rarity: 'common', baseVal: 36, wMin: 2.0, wMax: 7.5, style: 'perch', c1: '#fb7185', c2: '#e11d48', fin: '#fecdd3' },
    { id: 'azure_clown', name: 'Azure Clownfish', water: 'reef', rarity: 'uncommon', baseVal: 66, wMin: 1.5, wMax: 5.4, style: 'clown', c1: '#38bdf8', c2: '#0284c7', fin: '#fef9c3' },
    { id: 'golden_manta', name: 'Golden Manta', water: 'reef', rarity: 'rare', baseVal: 155, wMin: 22, wMax: 68, style: 'manta', c1: '#f59e0b', c2: '#78350f', fin: '#fef08a' },
    { id: 'tide_swordfish', name: 'Tide Swordfish', water: 'reef', rarity: 'epic', baseVal: 340, wMin: 55, wMax: 150, style: 'sword', c1: '#0ea5e9', c2: '#1e3a8a', fin: '#7dd3fc' },
    { id: 'reef_megalodon', name: 'Reef Megalodon', water: 'reef', rarity: 'mythic', baseVal: 1900, wMin: 950, wMax: 2450, style: 'megalodon', spriteId: 'fish_megalodon', c1: '#38bdf8', c2: '#0c4a6e', fin: '#fef08a' },

    // Water 2: Neon Trench (6)
    { id: 'glow_lantern', name: 'Glow Lanternfish', water: 'trench', rarity: 'common', baseVal: 82, wMin: 2.2, wMax: 7.0, style: 'lantern', c1: '#22d3ee', c2: '#0e7490', fin: '#a5f3fc' },
    { id: 'cyan_barracuda', name: 'Cyan Barracuda', water: 'trench', rarity: 'common', baseVal: 118, wMin: 9.0, wMax: 26, style: 'barracuda', c1: '#06b6d4', c2: '#164e63', fin: '#67e8f9' },
    { id: 'electric_eel', name: 'Electric Eel', water: 'trench', rarity: 'uncommon', baseVal: 195, wMin: 14, wMax: 38, style: 'eel', c1: '#a3e635', c2: '#15803d', fin: '#fef08a' },
    { id: 'neon_marlin', name: 'Neon Marlin', water: 'trench', rarity: 'rare', baseVal: 390, wMin: 65, wMax: 175, style: 'sword', c1: '#e879f9', c2: '#4c1d95', fin: '#38bdf8' },
    { id: 'abyss_angler', name: 'Abyss Angler', water: 'trench', rarity: 'epic', baseVal: 840, wMin: 95, wMax: 280, style: 'angler', c1: '#6366f1', c2: '#1e1b4b', fin: '#22d3ee' },
    { id: 'mythic_megalodon', name: 'Mythic Megalodon', water: 'trench', rarity: 'mythic', baseVal: 4400, wMin: 1900, wMax: 4950, style: 'megalodon', spriteId: 'fish_megalodon', c1: '#22d3ee', c2: '#1e1b4b', fin: '#f472b6' },

    // Water 3: Magma Caldera (6)
    { id: 'cinder_koi', name: 'Cinder Koi', water: 'caldera', rarity: 'common', baseVal: 285, wMin: 5.0, wMax: 15, style: 'koi', c1: '#fb923c', c2: '#9a3412', fin: '#fef08a' },
    { id: 'ember_ray', name: 'Ember Ray', water: 'caldera', rarity: 'uncommon', baseVal: 510, wMin: 26, wMax: 78, style: 'manta', c1: '#ef4444', c2: '#7f1d1d', fin: '#fbbf24' },
    { id: 'lava_hammerhead', name: 'Lava Hammerhead', water: 'caldera', rarity: 'rare', baseVal: 1080, wMin: 130, wMax: 360, style: 'hammerhead', c1: '#f97316', c2: '#451a03', fin: '#fde047' },
    { id: 'magma_shark', name: 'Magma Shark', water: 'caldera', rarity: 'epic', baseVal: 2350, wMin: 310, wMax: 820, style: 'shark', c1: '#dc2626', c2: '#1f0a12', fin: '#fbbf24' },
    { id: 'obsidian_wyrm', name: 'Obsidian Wyrm', water: 'caldera', rarity: 'legendary', baseVal: 5100, wMin: 720, wMax: 1850, style: 'wyrm', c1: '#7c2d12', c2: '#09090b', fin: '#f97316' },
    { id: 'solar_megalodon', name: 'Solar Megalodon', water: 'caldera', rarity: 'mythic', baseVal: 13200, wMin: 3200, wMax: 7800, style: 'megalodon', spriteId: 'fish_megalodon', c1: '#fbbf24', c2: '#991b1b', fin: '#fef08a' },

    // Water 4: Cosmic Abyss (6)
    { id: 'nebula_jelly', name: 'Nebula Jelly', water: 'abyss', rarity: 'common', baseVal: 960, wMin: 6.0, wMax: 19, style: 'jelly', c1: '#c084fc', c2: '#4c1d95', fin: '#38bdf8' },
    { id: 'astral_koi', name: 'Astral Koi', water: 'abyss', rarity: 'uncommon', baseVal: 1700, wMin: 16, wMax: 44, style: 'koi', c1: '#818cf8', c2: '#1e1b4b', fin: '#f472b6' },
    { id: 'comet_sailfish', name: 'Comet Sailfish', water: 'abyss', rarity: 'rare', baseVal: 3500, wMin: 140, wMax: 380, style: 'sword', c1: '#38bdf8', c2: '#312e81', fin: '#fde047' },
    { id: 'void_leviathan', name: 'Void Leviathan', water: 'abyss', rarity: 'epic', baseVal: 7800, wMin: 950, wMax: 2600, style: 'wyrm', c1: '#9333ea', c2: '#09051a', fin: '#22d3ee' },
    { id: 'starlight_whale', name: 'Starlight Whale', water: 'abyss', rarity: 'legendary', baseVal: 18200, wMin: 4800, wMax: 12500, style: 'whale', c1: '#6366f1', c2: '#0f172a', fin: '#fef08a' },
    { id: 'galaxy_kraken', name: 'Galaxy Kraken', water: 'abyss', rarity: 'mythic', baseVal: 46000, wMin: 9500, wMax: 24000, style: 'kraken', spriteId: 'fish_kraken', c1: '#ec4899', c2: '#312e81', fin: '#38bdf8' },
  ];

  const BESTIARY_MILESTONES = [
    { count: 6, bonus: 500 },
    { count: 12, bonus: 3000 },
    { count: 18, bonus: 15000 },
    { count: 24, bonus: 75000 },
  ];

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
  const STREAK_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  const CHEST_BONUS_CHANCE = 0.12;
  const ROULETTE_TILE_PITCH = 152;
  const ROULETTE_VIEWPORT_CENTER = 290;

  const MICRO_QUESTS = [
    { id: 'gold_cast', label: '🎯 LAND 1 GOLD-ZONE CAST → 🎁 +$90 + 2× GLOW WORMS!', target: 1 },
    { id: 'catch_2_row', label: '🎯 CATCH 2 FISH IN A ROW → 🧰 SUNKEN TREASURE CHEST!', target: 2 },
    { id: 'streak_3', label: '🎯 REACH 3x STREAK → ⚡ INSTANT ABYSSAL SURGE (2× LUCK)!', target: 3 },
    { id: 'catch_rare', label: '🎯 CATCH 1 RARE+ FISH → 🎁 +$250 + 2× STAR SHRIMP!', target: 1 },
    { id: 'catch_mutated', label: '🎯 LAND A MUTATED CATCH → 🧰 MYTHIC CHEST + CHUM!', target: 1 },
  ];

  const CHEST_REWARDS = [
    { id: 'cash_220', type: 'cash', amount: 220, icon: '💰', label: '+$220 CASH', sub: 'Instant Abyssal Cash Bonus!', tier: 't-cash', weight: 32, mythicWeight: 12 },
    { id: 'worm_4', type: 'bait', baitId: 'worm', amount: 4, icon: '🪱', label: 'GLOW WORMS ×4', sub: '+35% Bite Speed & Rare Luck!', tier: 't-bait', weight: 24, mythicWeight: 8 },
    { id: 'shrimp_3', type: 'bait', baitId: 'shrimp', amount: 3, icon: '🦐', label: 'STAR SHRIMP ×3', sub: '+80% Epic & Legendary Luck!', tier: 't-bait', weight: 20, mythicWeight: 24 },
    { id: 'surge_2x', type: 'surge', amount: 1, icon: '⚡', label: 'ABYSSAL SURGE 2×', sub: 'Immediate 18s 2× Mythic Luck!', tier: 't-surge', weight: 16, mythicWeight: 22 },
    { id: 'chum_3', type: 'bait', baitId: 'chum', amount: 3, icon: '✨', label: 'MYTHIC CHUM ×3', sub: '+220% Mythic & Mutation Luck!', tier: 't-jackpot', weight: 5, mythicWeight: 20 },
    { id: 'jackpot_1000', type: 'cash', amount: 1000, icon: '💎', label: '$1,000 JACKPOT', sub: 'LEGENDARY TREASURE PAYDAY!', tier: 't-jackpot', weight: 3, mythicWeight: 14 },
  ];

  const SERVER_BROADCASTS = [
    '🦈 [SERVER] Nova landed a 540kg ABYSSAL MEGALODON ($1.4M)!',
    '✨ [SERVER] Kai_99 hooked a CELESTIAL KRAKEN!',
    '👑 [SERVER] RiptideX landed a 1.8t GOLDEN SOLAR MEGALODON ($66K)!',
    '🌌 [SERVER] Sora_Fisch caught a CELESTIAL STARLIGHT WHALE ($546K)!',
    '⚡ [SERVER] Vortex_7 hooked a 280kg ABYSSAL ANGLER ($10.1K)!',
    '🔥 [SERVER] MinaWave landed a 1.4t SHINY OBSIDIAN WYRM ($10.2K)!',
    '💎 [SERVER] DracoDeep reeled in a 12t GALAXY KRAKEN ($46K)!',
    '🌟 [SERVER] LunaTide hit a 5x STREAK + GOLDEN MANTA ($775)!',
  ];

  // ===== CLOUD PERSISTENT STATE =====
  const cloudState = {
    cash: 0,
    bestCatchValue: 0,
    bestCatchName: '',
    bestCatchFishId: '',
    bestCatchWeight: 0,
    bestCatchMutation: '',
    totalCaught: 0,
    rodIdx: 0,
    unlockedWaters: ['reef'],
    activeWater: 'reef',
    baits: { worm: 0, shrimp: 0, chum: 0 },
    activeBait: null,
    bestiary: Object.create(null),
    claimedMilestones: [],
    soundOn: true,
    hadMythicTease: false,
    questIdx: 0,
    questProgress: 0,
  };

  let booted = false;
  let currentMode = 'play';
  let ui = null;
  let ctx = null;
  let catchCtx = null;
  let nearMissCtx = null;
  let dpr = 1;

  function getCfg() {
    const cfg = window.gameConfig || (window.gameConfig = Object.assign({}, DEFAULT_CONFIG));
    if (typeof cfg.reelTension !== 'number') cfg.reelTension = DEFAULT_CONFIG.reelTension;
    if (typeof cfg.biteSpeed !== 'number') cfg.biteSpeed = DEFAULT_CONFIG.biteSpeed;
    if (typeof cfg.mythicLuck !== 'number') cfg.mythicLuck = DEFAULT_CONFIG.mythicLuck;
    if (typeof cfg.startingCash !== 'number') cfg.startingCash = DEFAULT_CONFIG.startingCash;
    return cfg;
  }

  // ===== ASTROCADE CDN ASSETS =====
  const SPRITE_IDS = ['fish_megalodon', 'fish_kraken'];
  const AUDIO_IDS = ['bgm_fisch', 'sfx_catch', 'sfx_jackpot'];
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
    const bgm = cdnAudio.bgm_fisch;
    if (!bgm || bgm.errored) return;
    const hidden = typeof document !== 'undefined' && document.hidden;
    const shouldPlay = audioUnlocked && cloudState.soundOn && !hidden;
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
    const hidden = typeof document !== 'undefined' && document.hidden;
    if (!cloudState.soundOn || hidden) return false;
    const entry = cdnAudio[id];
    if (!entry || entry.errored || !entry.pool || entry.pool.length === 0) return false;
    const loaded = entry.ready || entry.pool.some(el => el.readyState >= 2);
    if (!loaded) return false;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - entry.lastPlayMs < 75) return true;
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
      if (!url || typeof Image === 'undefined') continue;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const entry = { img, loaded: false, url };
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) entry.loaded = true;
      };
      img.onerror = () => {
        entry.loaded = false;
      };
      img.src = url;
      sprites[id] = entry;
    }

    if (typeof document === 'undefined' || !document.createElement) return;
    for (let i = 0; i < AUDIO_IDS.length; i++) {
      const id = AUDIO_IDS[i];
      const url = getAstrocadeAssetUrl(id);
      if (!url) continue;
      if (id === 'bgm_fisch') {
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
        el.addEventListener('error', () => { entry.errored = true; });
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
  function hapticLight() { try { lib.haptics.play('light'); } catch (_) {} }
  function hapticMedium() { try { lib.haptics.play('medium'); } catch (_) {} }
  function hapticHeavy() { try { lib.haptics.play('heavy'); } catch (_) {} }
  function hapticSuccess() { try { lib.haptics.play('success'); } catch (_) {} }
  function hapticError() { try { lib.haptics.play('error'); } catch (_) {} }
  function hapticBiteRumble() { try { lib.haptics.start({ pattern: [120, 60, 120] }); } catch (_) {} }
  function hapticStop() { try { lib.haptics.stop(); } catch (_) {} }

  // ===== HYBRID CDN + PROCEDURAL WEBAUDIO SFX =====
  const SFX = (() => {
    let ac = null;
    let lastCoinMs = 0;
    let lastReelMs = 0;
    let lastCreakMs = 0;

    function ensure() {
      const hidden = typeof document !== 'undefined' && document.hidden;
      if (!cloudState.soundOn || hidden) return null;
      if (!ac) {
        const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
        if (!AC) return null;
        try { ac = new AC(); } catch (_) { return null; }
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
      flt.frequency.value = cutoff || 1200;
      const g = c.createGain();
      g.gain.value = vol || 0.12;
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
        if ((typeof document !== 'undefined' && document.hidden) || !cloudState.soundOn) {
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
        } else if (ac && ac.state === 'suspended') {
          ac.resume().catch(() => {});
        }
      },
      castWhoosh() {
        noise(0.18, 0.11, 1800, 0);
        tone(220, 0.18, 'triangle', 0.08, 620, 0);
      },
      perfectCast() {
        tone(659.25, 0.12, 'triangle', 0.12, 880, 0);
        tone(987.77, 0.16, 'sine', 0.11, 1318.5, 0.05);
      },
      splash(big) {
        noise(big ? 0.34 : 0.2, big ? 0.17 : 0.11, big ? 900 : 1350, 0);
        tone(big ? 160 : 280, big ? 0.22 : 0.14, 'sine', big ? 0.14 : 0.09, 65, 0);
      },
      biteBell() {
        tone(1174.66, 0.14, 'triangle', 0.16, 1567.98, 0);
        tone(1567.98, 0.18, 'sine', 0.14, 1760, 0.07);
        noise(0.16, 0.14, 1100, 0);
      },
      hookSet() {
        tone(240, 0.14, 'sawtooth', 0.13, 680, 0);
        noise(0.16, 0.14, 1600, 0);
      },
      reelClick(progress, rarOrder) {
        const now = Date.now();
        const p = clamp(progress || 0, 0, 1);
        const minGap = p > 0.8 ? 64 : 90;
        if (now - lastReelMs < minGap) return;
        lastReelMs = now;
        const climaxLift = p > 0.82 ? (p - 0.82) * 1100 : 0;
        const baseFreq = 620 + p * 540 + climaxLift + (rarOrder || 0) * 32 + Math.random() * 55;
        tone(baseFreq, 0.045, 'triangle', 0.06, baseFreq * 1.18, 0);
        if (p >= 0.8) {
          tone(baseFreq * 1.5, 0.05, 'sine', 0.04, baseFreq * 1.65, 0.01);
        }
      },
      heartbeat(intensity) {
        const vol = clamp(0.14 * (intensity || 1), 0.08, 0.24);
        tone(65, 0.14, 'sine', vol, 36, 0);
        tone(65, 0.10, 'triangle', vol * 0.45, 42, 0);
        tone(58, 0.12, 'sine', vol * 0.72, 34, 0.13);
      },
      streakChord(streak) {
        const idx = clamp((streak || 1) - 1, 0, STREAK_NOTES.length - 1);
        const root = STREAK_NOTES[idx];
        const pentIdx = Math.min(idx, PENTATONIC.length - 3);
        const third = PENTATONIC[Math.min(pentIdx + 2, PENTATONIC.length - 1)];
        const fifth = PENTATONIC[Math.min(pentIdx + 4, PENTATONIC.length - 1)];
        tone(root, 0.22, 'triangle', 0.13, root * 1.02, 0);
        tone(third, 0.22, 'sine', 0.11, third * 1.02, 0.045);
        tone(fifth, 0.26, 'triangle', 0.12, fifth * 1.04, 0.09);
      },
      mythicBassDrop() {
        tone(138, 0.62, 'sawtooth', 0.17, 34, 0);
        tone(92, 0.74, 'sine', 0.22, 30, 0.02);
        noise(0.55, 0.16, 420, 0);
      },
      rouletteTick(speedNorm) {
        const f = 540 + clamp(speedNorm || 0.5, 0, 1) * 440;
        tone(f, 0.032, 'triangle', 0.08, f * 0.82, 0);
      },
      lineCreak() {
        const now = Date.now();
        if (now - lastCreakMs < 140) return;
        lastCreakMs = now;
        tone(190 + Math.random() * 55, 0.09, 'sawtooth', 0.065, 135, 0);
      },
      lineSnap() {
        tone(420, 0.22, 'sawtooth', 0.16, 75, 0);
        tone(210, 0.26, 'triangle', 0.13, 52, 0.04);
        noise(0.22, 0.15, 2200, 0);
      },
      catchFanfare(isBigJackpot) {
        const playedCatch = playCdnSfx('sfx_catch', 0.78);
        if (!playedCatch) {
          const notes = [523.25, 659.25, 783.99, 1046.5];
          for (let i = 0; i < notes.length; i++) {
            tone(notes[i], 0.2, 'triangle', 0.13, notes[i] * 1.03, i * 0.055);
          }
          noise(0.25, 0.14, 1050, 0);
        }
        if (isBigJackpot) {
          setTimeout(() => {
            if (!playCdnSfx('sfx_jackpot', 0.72)) {
              const notes = [659.25, 783.99, 1046.5, 1318.51, 1567.98];
              for (let i = 0; i < notes.length; i++) {
                tone(notes[i], 0.18, 'triangle', 0.13, notes[i] * 1.04, i * 0.045);
              }
            }
          }, 160);
        }
      },
      coin(step) {
        const now = Date.now();
        if (now - lastCoinMs < 42) return;
        lastCoinMs = now;
        const f = PENTATONIC[step % PENTATONIC.length];
        tone(f, 0.09, 'triangle', 0.09, f * 1.16, 0);
      },
      surgeStart() {
        const chord = [392.0, 523.25, 659.25, 783.99, 1046.5];
        for (let i = 0; i < chord.length; i++) {
          tone(chord[i], 0.28, 'sawtooth', 0.09, chord[i] * 1.05, i * 0.05);
        }
        noise(0.24, 0.12, 2400, 0.02);
      },
      upgrade() {
        tone(523.25, 0.12, 'triangle', 0.13, 659.25, 0);
        tone(783.99, 0.16, 'triangle', 0.13, 1046.5, 0.06);
      },
      click() {
        tone(680, 0.05, 'sine', 0.075, 860, 0);
      },
    };
  })();

  // ===== UTILITIES =====
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function randRange(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  function formatMoney(n) {
    return '$' + Math.floor(Math.max(0, n)).toLocaleString();
  }

  function formatWeight(kg) {
    if (kg >= 1000) return (kg / 1000).toFixed(2) + 't';
    if (kg >= 100) return Math.round(kg).toLocaleString() + ' kg';
    return kg.toFixed(1) + ' kg';
  }

  function getWaterDef(id) {
    return WATERS.find(w => w.id === id) || WATERS[0];
  }

  function getEquippedRod() {
    return RODS[clamp(cloudState.rodIdx, 0, RODS.length - 1)] || RODS[0];
  }

  function getActiveBaitDef() {
    if (!cloudState.activeBait) return null;
    if ((cloudState.baits[cloudState.activeBait] || 0) <= 0) return null;
    return BAITS.find(b => b.id === cloudState.activeBait) || null;
  }

  function getFishById(id) {
    return FISH_CATALOG.find(f => f.id === id) || FISH_CATALOG[0];
  }

  function getBestiaryCount() {
    let n = 0;
    for (let i = 0; i < FISH_CATALOG.length; i++) {
      if (cloudState.bestiary[FISH_CATALOG[i].id]) n++;
    }
    return n;
  }

  // ===== RUNTIME STATE =====
  const state = {
    phase: 'IDLE', // IDLE | CASTING | CAST_FLIGHT | WAITING | BITE | REELING | LEAPING | REVEAL | RECOVER
    time: 0,
    hitStopTimer: 0,
    shake: 0,
    screenFlash: 0,
    screenFlashColor: '#ffffff',
    dangerVignette: 0,
    pointerDown: false,
    spaceDown: false,
    modalOpen: null,

    // Cast & Bobber
    castPower: 0,
    castDir: 1,
    castPerfect: false,
    flightT: 0,
    bobberStartX: 290,
    bobberStartY: 420,
    bobberTargetX: 520,
    bobberTargetY: 535,
    bobberX: 520,
    bobberY: 535,
    rodBend: 0,

    // Bite
    waitTimer: 0,
    nibbleTimer: 0,
    biteTimer: 0,
    recoverTimer: 0,
    recoverLabel: '',

    // Hooked fish & Reel Minigame
    hookedFish: null,
    hookedWeight: 0,
    hookedMutation: null,
    hookedValue: 0,
    hookedBaitMult: 1,
    barPos: 0.5,
    barVel: 0,
    fishPos: 0.52,
    fishVel: 0,
    fishTarget: 0.52,
    fishHoldTimer: 0.35,
    fishAiMode: 'glide',
    fishStageTimer: 0,
    reelProgress: 0.3,
    reelPeakProgress: 0.3,
    reelInZone: true,
    reelElapsed: 0,
    reelSparkAccum: 0,
    reelHapticAccum: 0,

    // Hot-Streak, Dynamic Camera Tension & Heartbeat
    catchStreak: 0,
    camZoom: 1.0,
    camFocusX: CANVAS_W * 0.5,
    camFocusY: WATERLINE_Y + 20,
    heartbeatTimer: 0,
    heartbeatFlash: 0,

    // Scripted Cast #3 Mythic Tease & Near-Miss Hook
    hadMythicTease: false,
    isMythicTeaseCast: false,
    lastNearMiss: null,

    // Rolling Cash & Punching HUD Pill
    displayCash: 0,
    lastRenderedCash: -1,
    cashPillScale: 1.0,

    // Live [SERVER] Catch Ticker
    tickerTimer: 4.5,
    tickerText: '',
    tickerSelf: false,
    tickerCursor: 0,

    // Micro-Quest & Sunken Treasure Chest Roulette
    questCompleteFlash: 0,
    pendingChest: null,
    chestSpin: {
      active: false,
      elapsed: 0,
      duration: 1.5,
      items: [],
      targetIdx: 22,
      lastTickIdx: 0,
      settleJitter: 0,
      settled: false,
      reward: null,
      isMythic: false,
    },

    // Leap Climax & Catch Result
    leapT: 0,
    leapStartX: 520,
    leapStartY: 535,
    lastCatch: null,
    coinStep: 0,

    // Abyssal Surge Mini-Event
    surgeActive: false,
    surgeTimer: 0,
    surgeCooldown: SURGE_INTERVAL,
    lightningAlpha: 0,
    lightningBolt: null,

    // Edit Mode Preview Leaping Megalodon
    editLeapTimer: 1.5,
    editLeapT: -1,

    // Ambient Ocean Entities & Particles
    shadows: [],
    bubbles: [],
    ripples: [],
    particles: [],
    coins: [],
    floatingTexts: [],
    snapLineTimer: 0,

    // Leaderboard cache
    globalLeaderboard: [],
    hudAccum: 0,
  };

  // ===== AMBIENT UNDERWATER SHADOWS =====
  function spawnUnderwaterShadows() {
    state.shadows = [];
    const water = getWaterDef(cloudState.activeWater);
    for (let i = 0; i < 12; i++) {
      const isMythic = i === 11;
      const depthLayer = isMythic ? 2 : (i % 3);
      const yMin = depthLayer === 0 ? 575 : (depthLayer === 1 ? 720 : 900);
      const yMax = depthLayer === 0 ? 710 : (depthLayer === 1 ? 895 : 1120);
      const dir = Math.random() < 0.5 ? 1 : -1;
      state.shadows.push({
        x: randRange(40, CANVAS_W - 40),
        y: randRange(yMin, yMax),
        baseY: randRange(yMin, yMax),
        dir,
        speed: isMythic ? randRange(24, 38) : randRange(36, 86),
        size: isMythic ? randRange(135, 165) : randRange(26, 62),
        phase: randRange(0, Math.PI * 2),
        isMythic,
        mythicSprite: water.ambientMythic,
        attracted: false,
        alpha: isMythic ? 0.42 : randRange(0.24, 0.46),
      });
    }
    state.bubbles = [];
    for (let i = 0; i < 24; i++) {
      state.bubbles.push({
        x: randRange(20, CANVAS_W - 20),
        y: randRange(WATERLINE_Y + 30, CANVAS_H - 20),
        r: randRange(2.5, 7.5),
        vy: randRange(22, 62),
        wobble: randRange(0, Math.PI * 2),
      });
    }
  }

  // ===== HOT-STREAK, TICKER, MICRO-QUEST & SUNKEN CHEST SYSTEMS =====
  function getStreakMeta(streak) {
    const s = Math.max(0, Math.floor(streak || 0));
    if (s < 2) return { streak: s, luckPct: 0, luckMult: 1.0, label: '', tierClass: '' };
    if (s === 2) return { streak: s, luckPct: 30, luckMult: 1.30, label: '🔥 2x +30% LUCK!', tierClass: '' };
    if (s === 3) return { streak: s, luckPct: 60, luckMult: 1.60, label: '🔥 3x +60% LUCK!', tierClass: 'hot' };
    if (s === 4) return { streak: s, luckPct: 100, luckMult: 2.00, label: '🔥 4x +100% LUCK!', tierClass: 'hot' };
    const pct = s === 5 ? 150 : Math.min(250, 150 + (s - 5) * 25);
    return {
      streak: s,
      luckPct: pct,
      luckMult: 1 + pct / 100,
      label: `🔥 ${s}x +${pct}% MYTHIC LUCK!`,
      tierClass: 'blazing',
    };
  }

  function punchCashPill(targetScale) {
    state.cashPillScale = Math.max(state.cashPillScale, targetScale || 1.26);
  }

  function activateAbyssalSurge(customToast) {
    state.surgeActive = true;
    state.surgeTimer = SURGE_DURATION;
    state.surgeCooldown = SURGE_INTERVAL;
    triggerLightning();
    SFX.surgeStart();
    hapticMedium();
    showToast(customToast || '⚡ ABYSSAL SURGE! 2× MYTHIC LUCK!', 'mythic');
    updateSurgeHud();
  }

  function setMythicAlertVisible(visible) {
    if (!ui || !ui.mythicAlertBanner) return;
    ui.mythicAlertBanner.classList.toggle('hidden', !visible);
  }

  function clearColossalShadowFlag() {
    for (let i = 0; i < state.shadows.length; i++) {
      state.shadows[i].isTeaseColossal = false;
    }
  }

  function broadcastServerTicker(text, isSelf) {
    state.tickerText = text;
    state.tickerSelf = Boolean(isSelf);
    state.tickerTimer = isSelf ? 16.5 : randRange(15.0, 17.0);
    if (!ui || !ui.serverTicker || !ui.tickerText) return;
    ui.tickerText.textContent = text;
    ui.serverTicker.classList.remove('hidden', 'self-broadcast', 'slide-in');
    void ui.serverTicker.offsetWidth;
    if (isSelf) ui.serverTicker.classList.add('self-broadcast');
    ui.serverTicker.classList.add('slide-in');
  }

  function getCurrentQuest() {
    const idx = ((cloudState.questIdx || 0) % MICRO_QUESTS.length + MICRO_QUESTS.length) % MICRO_QUESTS.length;
    return MICRO_QUESTS[idx];
  }

  function updateQuestHud() {
    if (!ui || !ui.questBar || !ui.questText || !ui.questProg || !ui.questFill) return;
    const q = getCurrentQuest();
    const prog = clamp(cloudState.questProgress || 0, 0, q.target);
    ui.questText.textContent = q.label;
    ui.questProg.textContent = `${prog}/${q.target}`;
    ui.questFill.style.width = `${Math.round((prog / q.target) * 100)}%`;
    ui.questBar.classList.toggle('complete', state.questCompleteFlash > 0);
  }

  function grantBaitReward(baitId, qty) {
    cloudState.baits[baitId] = (cloudState.baits[baitId] || 0) + qty;
    if (!cloudState.activeBait || (cloudState.baits[cloudState.activeBait] || 0) <= 0) {
      cloudState.activeBait = baitId;
    }
  }

  function completeCurrentMicroQuest() {
    const q = getCurrentQuest();
    state.questCompleteFlash = 0.75;
    SFX.upgrade();
    hapticSuccess();

    if (q.id === 'gold_cast') {
      cloudState.cash += 90;
      grantBaitReward('worm', 2);
      spawnCoinFountain(360, 260, 18);
      showToast('🎯 QUEST COMPLETE! +$90 + 2× GLOW WORMS!', 'gold');
    } else if (q.id === 'catch_2_row') {
      state.pendingChest = { isMythic: false, source: 'quest' };
      showToast('🎯 QUEST COMPLETE! 🧰 SUNKEN TREASURE CHEST!', 'gold');
    } else if (q.id === 'streak_3') {
      activateAbyssalSurge('🎯 3x STREAK QUEST! ⚡ INSTANT ABYSSAL SURGE (2× LUCK)!');
    } else if (q.id === 'catch_rare') {
      cloudState.cash += 250;
      grantBaitReward('shrimp', 2);
      spawnCoinFountain(360, 260, 26);
      showToast('🎯 QUEST COMPLETE! +$250 + 2× STAR SHRIMP!', 'gold');
    } else if (q.id === 'catch_mutated') {
      grantBaitReward('chum', 1);
      state.pendingChest = { isMythic: true, source: 'quest' };
      showToast('🎯 QUEST COMPLETE! 🧰 MYTHIC CHEST + MYTHIC CHUM!', 'mythic');
    }

    cloudState.questIdx = (cloudState.questIdx + 1) % MICRO_QUESTS.length;
    cloudState.questProgress = 0;
    saveCloudState();
    updateHudUI();
  }

  function advanceMicroQuest(eventType, payload) {
    const q = getCurrentQuest();
    if (eventType === 'snap_or_miss') {
      if (q.id === 'catch_2_row' || q.id === 'streak_3') {
        cloudState.questProgress = 0;
        saveCloudState();
        updateQuestHud();
      }
      return;
    }

    if (eventType === 'gold_cast' && q.id === 'gold_cast') {
      cloudState.questProgress = Math.min(q.target, (cloudState.questProgress || 0) + 1);
      if (cloudState.questProgress >= q.target) completeCurrentMicroQuest();
      else updateQuestHud();
      return;
    }

    if (eventType === 'catch' && payload) {
      let progressed = false;
      if (q.id === 'catch_2_row') {
        cloudState.questProgress = Math.min(q.target, (cloudState.questProgress || 0) + 1);
        progressed = true;
      } else if (q.id === 'streak_3') {
        cloudState.questProgress = Math.min(q.target, payload.streak || 0);
        progressed = true;
      } else if (q.id === 'catch_rare' && RARITIES[payload.fish.rarity].order >= 2) {
        cloudState.questProgress = Math.min(q.target, (cloudState.questProgress || 0) + 1);
        progressed = true;
      } else if (q.id === 'catch_mutated' && Boolean(payload.mutation)) {
        cloudState.questProgress = Math.min(q.target, (cloudState.questProgress || 0) + 1);
        progressed = true;
      }
      if (progressed) {
        if (cloudState.questProgress >= q.target) completeCurrentMicroQuest();
        else {
          saveCloudState();
          updateQuestHud();
        }
      }
    }
  }

  function pickChestReward(isMythic) {
    let total = 0;
    for (let i = 0; i < CHEST_REWARDS.length; i++) {
      total += isMythic ? CHEST_REWARDS[i].mythicWeight : CHEST_REWARDS[i].weight;
    }
    let r = Math.random() * total;
    for (let i = 0; i < CHEST_REWARDS.length; i++) {
      r -= isMythic ? CHEST_REWARDS[i].mythicWeight : CHEST_REWARDS[i].weight;
      if (r <= 0) return CHEST_REWARDS[i];
    }
    return CHEST_REWARDS[0];
  }

  function openSunkenChest(isMythic) {
    const chestMythic = Boolean(isMythic);
    const reward = pickChestReward(chestMythic);
    const targetIdx = 22;
    const totalTiles = 28;
    const items = [];
    const chumTile = CHEST_REWARDS.find(x => x.id === 'chum_3') || CHEST_REWARDS[4];
    const jackpotTile = CHEST_REWARDS.find(x => x.id === 'jackpot_1000') || CHEST_REWARDS[5];

    for (let i = 0; i < totalTiles; i++) {
      items.push(CHEST_REWARDS[Math.floor(Math.random() * CHEST_REWARDS.length)]);
    }
    items[targetIdx] = reward;
    // Near-miss tease tiles directly adjacent to the landing slot
    const flip = Math.random() < 0.5;
    items[targetIdx - 1] = reward.id === 'jackpot_1000' ? chumTile : (flip ? jackpotTile : chumTile);
    items[targetIdx + 1] = reward.id === 'chum_3' ? jackpotTile : (flip ? chumTile : jackpotTile);

    state.chestSpin = {
      active: true,
      elapsed: 0,
      duration: 1.5,
      items,
      targetIdx,
      lastTickIdx: 1,
      settleJitter: randRange(-26, 26),
      settled: false,
      reward,
      isMythic: chestMythic,
    };
    state.pendingChest = null;
    state.modalOpen = 'chest';
    state.phase = 'REVEAL';

    if (ui && ui.chestOverlay && ui.rouletteTrack) {
      ui.chestBadge.textContent = chestMythic ? '✨ MYTHIC SUNKEN CHEST' : '🧰 SUNKEN TREASURE CHEST';
      ui.chestBadge.classList.toggle('mythic', chestMythic);
      ui.chestTitle.textContent = 'SPINNING ABYSSAL LOOT...';
      ui.chestRewardBox.classList.add('hidden');
      ui.chestCollectBtn.classList.add('hidden');
      ui.rouletteTrack.innerHTML = '';
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const tile = document.createElement('div');
        tile.className = 'roulette-tile ' + it.tier;
        tile.dataset.idx = String(i);
        tile.innerHTML = `<span class="rt-ico">${it.icon}</span><span class="rt-lbl">${it.label}</span>`;
        ui.rouletteTrack.appendChild(tile);
      }
      const startX = ROULETTE_VIEWPORT_CENTER - (1 * ROULETTE_TILE_PITCH + 70);
      ui.rouletteTrack.style.transform = `translate3d(${startX.toFixed(1)}px, 0, 0)`;
      ui.chestOverlay.classList.remove('hidden');
    }

    SFX.unlock();
    hapticMedium();
  }

  function applyChestReward(reward) {
    if (!reward) return;
    if (reward.type === 'cash') {
      cloudState.cash += reward.amount;
      spawnCoinFountain(360, 560, reward.amount >= 1000 ? 48 : 26);
      showToast(`🧰 CHEST WIN: ${reward.label}!`, reward.amount >= 1000 ? 'mythic' : 'gold');
    } else if (reward.type === 'bait') {
      grantBaitReward(reward.baitId, reward.amount);
      showToast(`🧰 CHEST WIN: ${reward.icon} ${reward.label}!`, reward.baitId === 'chum' ? 'mythic' : 'info');
    } else if (reward.type === 'surge') {
      activateAbyssalSurge('🧰 CHEST WIN! ⚡ ABYSSAL SURGE 2× ACTIVATED!');
    }
    saveCloudState();
    updateHudUI();
  }

  function stepChestSpin(dt) {
    const cs = state.chestSpin;
    if (!cs.active || cs.settled) return;

    cs.elapsed += dt;
    const t = clamp(cs.elapsed / cs.duration, 0, 1);
    const eased = 1 - Math.pow(1 - t, 3.6);
    const startOffset = ROULETTE_VIEWPORT_CENTER - (1 * ROULETTE_TILE_PITCH + 70);
    const endOffset = ROULETTE_VIEWPORT_CENTER - (cs.targetIdx * ROULETTE_TILE_PITCH + 70) + cs.settleJitter;
    const curX = lerp(startOffset, endOffset, eased);

    if (ui && ui.rouletteTrack) {
      ui.rouletteTrack.style.transform = `translate3d(${curX.toFixed(1)}px, 0, 0)`;
    }

    const curTileIdx = Math.round((ROULETTE_VIEWPORT_CENTER - 70 - curX) / ROULETTE_TILE_PITCH);
    if (curTileIdx !== cs.lastTickIdx) {
      cs.lastTickIdx = curTileIdx;
      SFX.rouletteTick(1 - t);
      hapticLight();
    }

    if (t >= 1) {
      cs.settled = true;
      cs.active = false;
      const rew = cs.reward;
      const isJackpot = rew.tier === 't-jackpot' || rew.type === 'surge';
      applyChestReward(rew);
      SFX.catchFanfare(isJackpot);
      hapticSuccess();
      if (isJackpot) hapticHeavy();

      if (ui && ui.rouletteTrack) {
        const winTile = ui.rouletteTrack.children[cs.targetIdx];
        if (winTile) winTile.classList.add('winner');
        ui.chestTitle.textContent = isJackpot ? '🌟 MASSIVE CHEST JACKPOT!' : '🎁 SUNKEN LOOT UNLOCKED!';
        ui.chestRewardIco.textContent = rew.icon;
        ui.chestRewardName.textContent = rew.label;
        ui.chestRewardSub.textContent = rew.sub;
        ui.chestRewardBox.classList.remove('hidden');
        ui.chestCollectBtn.classList.remove('hidden');
      }
    }
  }

  function dismissChestModal() {
    if (state.chestSpin.active && !state.chestSpin.settled) return;
    if (ui && ui.chestOverlay) ui.chestOverlay.classList.add('hidden');
    if (state.modalOpen === 'chest') state.modalOpen = null;
    if (state.phase === 'REVEAL' || state.phase === 'LEAPING') {
      state.phase = 'IDLE';
    }
    updateHudUI();
  }

  function showNearMissModal(peakPct) {
    const clampedPeak = clamp(Math.round(peakPct || 30), 30, 99);
    const nextRod = RODS[Math.min(cloudState.rodIdx + 1, RODS.length - 1)];
    const recommendCarbon = cloudState.rodIdx === 0;
    const upgradeLabel = recommendCarbon
      ? '⬆️ UPGRADE TO CARBON CASTER ($180) TO LAND IT!'
      : `⬆️ UPGRADE TO ${nextRod.name.toUpperCase()} (${formatMoney(nextRod.cost)}) TO LAND IT!`;
    const headline = `SO CLOSE! PEAK ${clampedPeak}% — MYTHIC MEGALODON ($1,200+) BROKE FREE!`;

    state.lastNearMiss = {
      peakPct: clampedPeak,
      headline,
      upgradeLabel,
      fishName: 'Reef Megalodon',
      value: Math.max(1200, state.hookedValue || 1200),
      nextRodIdx: Math.min(cloudState.rodIdx + 1, RODS.length - 1),
    };

    if (!ui || !ui.nearMissOverlay) return;
    ui.nearMissTitle.textContent = headline;
    ui.nearMissMeterFill.style.width = `${clampedPeak}%`;
    ui.nearMissMeterLbl.textContent = `PEAK PROGRESS: ${clampedPeak}% / 100%`;
    ui.nearMissUpgradeBtn.textContent = upgradeLabel;

    if (nearMissCtx) {
      nearMissCtx.clearRect(0, 0, 320, 150);
      const mega = getFishById('reef_megalodon');
      drawFishIllustration(nearMissCtx, mega, {
        x: 168, y: 78, scale: 1.08, mutation: MUTATIONS[1], time: state.time, showGlow: true,
      });
    }

    state.modalOpen = 'nearMiss';
    ui.nearMissOverlay.classList.remove('hidden');
  }

  function dismissNearMissModal() {
    if (ui && ui.nearMissOverlay) ui.nearMissOverlay.classList.add('hidden');
    if (state.modalOpen === 'nearMiss') state.modalOpen = null;
    if (state.phase === 'RECOVER') {
      state.phase = 'IDLE';
      state.recoverTimer = 0;
    }
    updateHudUI();
  }

  // ===== FISH & MUTATION ROLLING =====
  function rollFishForCurrentWater() {
    const cfg = getCfg();
    const rod = getEquippedRod();
    const bait = getActiveBaitDef();
    const pool = FISH_CATALOG.filter(f => f.water === cloudState.activeWater);
    const perfectMult = state.castPerfect ? 1.4 : 1.0;
    const surgeMythicMult = state.surgeActive ? 2.0 : 1.0;
    const cfgMythicLuck = clamp(cfg.mythicLuck, 0.25, 5.0);
    const streakBonus = getStreakMeta(state.catchStreak).luckPct / 100;

    const weights = [];
    let total = 0;
    for (let i = 0; i < pool.length; i++) {
      const f = pool[i];
      const rar = RARITIES[f.rarity];
      let w = rar.weight;
      if (f.rarity === 'uncommon') {
        w *= Math.pow(rod.luck, 0.25);
      } else if (f.rarity === 'rare') {
        w *= Math.pow(rod.luck, 0.65) * perfectMult * (bait ? bait.rareMult : 1.0) * (1 + streakBonus * 0.55);
      } else if (f.rarity === 'epic') {
        w *= Math.pow(rod.luck, 0.95) * perfectMult * (bait ? bait.epicMult : 1.0) * (1 + streakBonus * 0.75);
      } else if (f.rarity === 'legendary') {
        w *= Math.pow(rod.luck, 1.2) * perfectMult * (bait ? bait.epicMult : 1.0) * Math.sqrt(surgeMythicMult) * (1 + streakBonus * 0.9);
      } else if (f.rarity === 'mythic') {
        w *= Math.pow(rod.luck, 1.45) * perfectMult * (bait ? bait.mythicMult : 1.0) * surgeMythicMult * cfgMythicLuck * (1 + streakBonus);
      }
      weights.push(w);
      total += w;
    }

    let r = Math.random() * total;
    let picked = pool[0];
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        picked = pool[i];
        break;
      }
    }

    // Weight roll (skewed realistically with occasional trophy giant!)
    const sizeRoll = Math.pow(Math.random(), 1.25);
    const bonusWeight = (bait ? bait.weightMult : 1.0) * (state.castPerfect ? 1.15 : 1.0);
    const weight = Number((lerp(picked.wMin, picked.wMax, sizeRoll) * bonusWeight).toFixed(1));

    // Mutation roll
    const mutLuck = rod.mutMult * (bait ? bait.mutMult : 1.0) * (state.surgeActive ? 1.85 : 1.0) * (state.castPerfect ? 1.25 : 1.0) * (1 + streakBonus * 0.35);
    let mutation = null;
    for (let i = 0; i < MUTATIONS.length; i++) {
      const m = MUTATIONS[i];
      const chance = Math.min(0.45, m.baseChance * mutLuck);
      if (Math.random() < chance) {
        mutation = m;
        break;
      }
    }

    const weightRatio = clamp(weight / ((picked.wMin + picked.wMax) * 0.5), 0.65, 2.2);
    const mutMult = mutation ? mutation.mult : 1;
    const value = Math.max(5, Math.round(picked.baseVal * weightRatio * mutMult));

    return { fish: picked, weight, mutation, value };
  }

  // ===== PARTICLES & VFX HELPERS =====
  function spawnRipple(x, y, maxR, color, speed) {
    state.ripples.push({
      x, y, r: 8, maxR: maxR || 75, color: color || 'rgba(186, 230, 253, 0.85)',
      speed: speed || 120, alpha: 0.95,
    });
  }

  function spawnSplash(x, y, count, power, color) {
    for (let i = 0; i < count; i++) {
      const ang = randRange(-Math.PI * 0.92, -Math.PI * 0.08);
      const spd = randRange(power * 0.45, power);
      state.particles.push({
        x: x + randRange(-14, 14),
        y: y + randRange(-4, 6),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: randRange(3, 7.5),
        color: color || (Math.random() < 0.55 ? '#e0f2fe' : '#7dd3fc'),
        life: randRange(0.42, 0.82),
        maxLife: 0.82,
        gravity: 780,
      });
    }
  }

  function spawnSparks(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const ang = randRange(0, Math.PI * 2);
      const spd = randRange(90, 290);
      state.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        r: randRange(2.5, 5.5),
        color: color || '#fde047',
        life: randRange(0.24, 0.52),
        maxLife: 0.52,
        gravity: 340,
      });
    }
  }

  function spawnCoinFountain(originX, originY, count) {
    state.coinStep = 0;
    for (let i = 0; i < count; i++) {
      const ang = randRange(-Math.PI * 0.92, -Math.PI * 0.08);
      const spd = randRange(220, 560);
      state.coins.push({
        x: originX + randRange(-26, 26),
        y: originY + randRange(-22, 22),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        spin: randRange(0, Math.PI * 2),
        delay: randRange(0.10, 0.44),
        age: 0,
        r: randRange(9.5, 13.5),
      });
    }
  }

  function spawnFloatingText(x, y, text, color, size) {
    state.floatingTexts.push({
      x, y, text, color: color || '#fef08a', size: size || 30,
      life: 1.25, maxLife: 1.25, vy: -75,
    });
  }

  function showToast(text, cls) {
    if (!ui || !ui.toastStack || typeof document === 'undefined') return;
    const div = document.createElement('div');
    div.className = 'toast-msg ' + (cls || 'info');
    div.textContent = text;
    ui.toastStack.appendChild(div);
    setTimeout(() => {
      div.classList.add('fade-out');
      setTimeout(() => { if (div.parentNode) div.parentNode.removeChild(div); }, 280);
    }, 1600);
  }

  // ===== CORE GAMEPLAY PHASE TRANSITIONS =====
  function startCastCharge() {
    if (state.phase !== 'IDLE' || state.modalOpen || currentMode === 'edit') return;
    SFX.unlock();
    state.phase = 'CASTING';
    state.castPower = 0.08;
    state.castDir = 1;
    state.castPerfect = false;
    hapticLight();
  }

  function releaseCast() {
    if (state.phase !== 'CASTING') return;
    const p = clamp(state.castPower, 0.12, 1.0);
    state.castPerfect = p >= PERFECT_LO && p <= PERFECT_HI;
    state.phase = 'CAST_FLIGHT';
    state.flightT = 0;
    state.bobberStartX = BOAT_X + 108;
    state.bobberStartY = BOAT_Y - 76;
    state.bobberTargetX = clamp(325 + p * 315, 340, 645);
    state.bobberTargetY = WATERLINE_Y + 24 + (1 - p) * 28;
    state.bobberX = state.bobberStartX;
    state.bobberY = state.bobberStartY;

    SFX.castWhoosh();
    if (state.castPerfect) {
      SFX.perfectCast();
      hapticMedium();
      spawnSparks(state.bobberStartX, state.bobberStartY, 18, '#fef08a');
      spawnFloatingText(360, 410, '✨ PERFECT CAST! +40% LUCK!', '#fef08a', 30);
    } else {
      hapticLight();
    }
  }

  function onBobberLand() {
    const cfg = getCfg();
    const bait = getActiveBaitDef();
    if (bait && cloudState.baits[bait.id] > 0) {
      cloudState.baits[bait.id]--;
      if (cloudState.baits[bait.id] <= 0) {
        cloudState.activeBait = null;
      }
      saveCloudState();
      updateHudUI();
    }

    if (state.castPerfect) {
      advanceMicroQuest('gold_cast');
    }

    state.phase = 'WAITING';
    const biteSpeed = clamp(cfg.biteSpeed, 0.4, 2.5);
    const baitMult = bait ? bait.biteMult : 1.0;
    const perfMult = state.castPerfect ? 1.12 : 1.0;
    const baseWait = randRange(2.0, 3.4);
    state.waitTimer = clamp(baseWait / (biteSpeed * baitMult * perfMult), 0.75, 4.5);
    state.nibbleTimer = Math.max(0.35, state.waitTimer * 0.52);

    // Scripted Cast #3 Mythic Tease for new players
    clearColossalShadowFlag();
    state.isMythicTeaseCast = false;
    setMythicAlertVisible(false);

    if (cloudState.totalCaught >= 2 && !state.hadMythicTease) {
      state.hadMythicTease = true;
      cloudState.hadMythicTease = true;
      state.isMythicTeaseCast = true;
      saveCloudState();

      const mega = getFishById('reef_megalodon');
      const teaseWeight = Number(randRange(1220, 1940).toFixed(1));
      const teaseVal = Math.max(1260, Math.round(mega.baseVal * clamp(teaseWeight / 1700, 0.72, 1.35)));
      state.hookedFish = mega;
      state.hookedWeight = teaseWeight;
      state.hookedMutation = null;
      state.hookedValue = teaseVal;
      state.waitTimer = 2.35;
      state.nibbleTimer = 1.05;

      // Spawn colossal glowing golden-cyan Mythic Megalodon shadow swimming straight to bobber
      for (let i = 0; i < state.shadows.length; i++) {
        state.shadows[i].attracted = false;
      }
      let colossal = state.shadows.find(s => s.isMythic);
      if (!colossal) {
        colossal = {
          x: CANVAS_W + 90,
          y: WATERLINE_Y + 340,
          baseY: WATERLINE_Y + 340,
          dir: -1,
          speed: 96,
          size: 235,
          phase: 0,
          isMythic: true,
          mythicSprite: 'fish_megalodon',
          attracted: true,
          alpha: 0.76,
          isTeaseColossal: true,
        };
        state.shadows.push(colossal);
      } else {
        colossal.x = state.bobberX > 460 ? 70 : CANVAS_W - 60;
        colossal.y = WATERLINE_Y + 310;
        colossal.size = 235;
        colossal.speed = 96;
        colossal.mythicSprite = 'fish_megalodon';
        colossal.attracted = true;
        colossal.isTeaseColossal = true;
      }

      setMythicAlertVisible(true);
      SFX.mythicBassDrop();
      hapticHeavy();
      hapticBiteRumble();
      state.shake = 16;
      state.screenFlash = 0.30;
      state.screenFlashColor = '#22d3ee';
      spawnRipple(state.bobberX, state.bobberY, 165, '#22d3ee', 190);
      spawnSplash(state.bobberX, state.bobberY, 24, 340, '#fef08a');
      return;
    }

    // Pre-roll fish so underwater silhouette size matches suspense!
    const rolled = rollFishForCurrentWater();
    state.hookedFish = rolled.fish;
    state.hookedWeight = rolled.weight;
    state.hookedMutation = rolled.mutation;
    state.hookedValue = rolled.value;

    // Attract 2 nearby underwater shadows toward bobber
    for (let i = 0; i < state.shadows.length; i++) {
      state.shadows[i].attracted = false;
    }
    let attractedCount = 0;
    for (let i = 0; i < state.shadows.length; i++) {
      const sh = state.shadows[i];
      if ((state.hookedFish.rarity === 'mythic' && sh.isMythic) || (!sh.isMythic && attractedCount < 2)) {
        sh.attracted = true;
        attractedCount++;
      }
    }

    SFX.splash(false);
    hapticLight();
    spawnSplash(state.bobberX, state.bobberY, 16, 260);
    spawnRipple(state.bobberX, state.bobberY, 92, 'rgba(186, 230, 253, 0.9)', 140);
  }

  function triggerBite() {
    state.phase = 'BITE';
    state.biteTimer = BITE_WINDOW;
    state.shake = Math.max(state.shake, state.isMythicTeaseCast ? 18 : 10);
    SFX.biteBell();
    hapticBiteRumble();
    if (state.isMythicTeaseCast) hapticHeavy();
    spawnSplash(state.bobberX, state.bobberY, state.isMythicTeaseCast ? 38 : 26, state.isMythicTeaseCast ? 440 : 360, '#e0f2fe');
    spawnRipple(state.bobberX, state.bobberY, state.isMythicTeaseCast ? 170 : 130, '#fef08a', 210);
  }

  function attemptHookSet() {
    if (state.phase !== 'BITE') return;
    hapticStop();
    hapticHeavy();
    SFX.hookSet();

    state.phase = 'REELING';
    state.reelProgress = 0.30;
    state.reelPeakProgress = 0.30;
    state.barPos = 0.50;
    state.barVel = 0;
    state.fishPos = 0.52;
    state.fishVel = 0;
    state.fishTarget = clamp(0.52 + (Math.random() < 0.5 ? -0.22 : 0.22), 0.14, 0.86);
    state.fishHoldTimer = 0.26;
    state.fishAiMode = 'glide';
    state.fishStageTimer = 0.85;
    state.reelInZone = true;
    state.reelElapsed = 0;
    state.heartbeatTimer = 0.22;
    state.heartbeatFlash = 0;
    state.shake = state.isMythicTeaseCast ? 20 : 14;
    state.screenFlash = 0.22;
    state.screenFlashColor = RARITIES[state.hookedFish.rarity].color;

    spawnSplash(state.bobberX, state.bobberY, 32, 430, '#ffffff');
    spawnFloatingText(360, 460, state.isMythicTeaseCast ? '⚠️ MYTHIC HOOKED!' : 'HOOKED!', '#fef08a', 42);
    updateHudUI();
  }

  function onBiteMissed() {
    hapticStop();
    hapticError();
    SFX.lineSnap();
    const prevStreak = state.catchStreak;
    state.catchStreak = 0;
    state.isMythicTeaseCast = false;
    setMythicAlertVisible(false);
    clearColossalShadowFlag();
    advanceMicroQuest('snap_or_miss');

    state.phase = 'RECOVER';
    state.recoverTimer = 0.58;
    state.recoverLabel = 'ESCAPED! Too slow!';
    spawnFloatingText(state.bobberX, state.bobberY - 30, 'ESCAPED! Too slow!', '#fca5a5', 30);
    if (prevStreak >= 2) showToast(`💔 ${prevStreak}x HOT STREAK LOST!`, 'danger');
    spawnSplash(state.bobberX, state.bobberY, 14, 210);
    updateHudUI();
  }

  function onLineSnapped() {
    hapticStop();
    hapticError();
    SFX.lineSnap();
    const prevStreak = state.catchStreak;
    const peakPct = Math.round(clamp(state.reelPeakProgress, 0.30, 0.99) * 100);
    const wasTease = state.isMythicTeaseCast;

    state.catchStreak = 0;
    state.isMythicTeaseCast = false;
    setMythicAlertVisible(false);
    clearColossalShadowFlag();
    advanceMicroQuest('snap_or_miss');

    state.phase = 'RECOVER';
    state.recoverTimer = wasTease ? 0.35 : 0.88;
    state.recoverLabel = 'LINE SNAPPED! 💔';
    state.snapLineTimer = 0.45;
    state.shake = 22;
    state.screenFlash = 0.36;
    state.screenFlashColor = '#ef4444';
    spawnSplash(state.bobberX, state.bobberY, 34, 420, '#fca5a5');
    spawnSparks(360, 860, 26, '#ef4444');
    spawnFloatingText(360, 620, 'LINE SNAPPED! 💔', '#f87171', 42);

    if (prevStreak >= 2) showToast(`💔 ${prevStreak}x HOT STREAK SNAPPED!`, 'danger');
    if (wasTease) {
      showNearMissModal(peakPct);
    }
    updateHudUI();
  }

  function onCatchComplete() {
    const fish = state.hookedFish;
    const rar = RARITIES[fish.rarity];
    const isRarePlus = rar.order >= 2;
    const isBigJackpot = isRarePlus || Boolean(state.hookedMutation);

    state.isMythicTeaseCast = false;
    setMythicAlertVisible(false);
    clearColossalShadowFlag();

    state.catchStreak++;
    const streakMeta = getStreakMeta(state.catchStreak);

    hapticStop();
    hapticSuccess();
    if (isBigJackpot || state.catchStreak >= 3) hapticHeavy();
    SFX.catchFanfare(isBigJackpot);
    SFX.streakChord(state.catchStreak);

    state.hitStopTimer = 0.09;
    state.shake = rar.order >= 4 ? 22 : 13;
    state.screenFlash = rar.order >= 4 ? 0.42 : 0.24;
    state.screenFlashColor = rar.color;

    // Award cash, update bestiary & records
    const prevEntry = cloudState.bestiary[fish.id];
    const isNewDiscovery = !prevEntry;
    const mutKey = state.hookedMutation ? state.hookedMutation.key : '';
    const mutRank = state.hookedMutation ? state.hookedMutation.mult : 1;
    const prevMutRank = prevEntry && prevEntry.bestMutMult ? prevEntry.bestMutMult : 1;

    cloudState.bestiary[fish.id] = {
      count: (prevEntry ? prevEntry.count : 0) + 1,
      bestWeight: Math.max(prevEntry ? prevEntry.bestWeight : 0, state.hookedWeight),
      bestValue: Math.max(prevEntry ? prevEntry.bestValue : 0, state.hookedValue),
      bestMutation: mutRank >= prevMutRank ? mutKey : (prevEntry ? prevEntry.bestMutation : ''),
      bestMutMult: Math.max(prevMutRank, mutRank),
    };

    cloudState.cash += state.hookedValue;
    cloudState.totalCaught++;

    let isNewRecord = false;
    if (state.hookedValue > cloudState.bestCatchValue) {
      isNewRecord = true;
      cloudState.bestCatchValue = state.hookedValue;
      cloudState.bestCatchName = fish.name;
      cloudState.bestCatchFishId = fish.id;
      cloudState.bestCatchWeight = state.hookedWeight;
      cloudState.bestCatchMutation = mutKey;
      submitBestCatchToLeaderboard(cloudState.bestCatchValue);
    }

    // Check Bestiary milestone cash bonuses
    const discoveredCount = getBestiaryCount();
    for (let i = 0; i < BESTIARY_MILESTONES.length; i++) {
      const ms = BESTIARY_MILESTONES[i];
      if (discoveredCount >= ms.count && cloudState.claimedMilestones.indexOf(ms.count) === -1) {
        cloudState.claimedMilestones.push(ms.count);
        cloudState.cash += ms.bonus;
        showToast(`📖 ${ms.count}/24 BESTIARY BONUS +${formatMoney(ms.bonus)}!`, 'gold');
      }
    }

    // Micro-Quest progress + 12% bonus Sunken Treasure Chest catch
    advanceMicroQuest('catch', {
      fish,
      mutation: state.hookedMutation,
      streak: state.catchStreak,
    });

    if (!state.pendingChest && Math.random() < CHEST_BONUS_CHANCE) {
      state.pendingChest = { isMythic: rar.order >= 4, source: 'bonus' };
      showToast('🧰 BONUS SUNKEN TREASURE CHEST HOOKED!', 'gold');
    }

    // Immediate [SERVER] ticker broadcast for YOUR Rare+, Mutated, or Record catches
    if (isRarePlus || Boolean(state.hookedMutation) || isNewRecord) {
      const upperName = fish.name.toUpperCase();
      const mutShort = state.hookedMutation ? state.hookedMutation.short : '';
      const displayLabel = mutShort && !upperName.startsWith(mutShort)
        ? `${mutShort} ${upperName}`
        : upperName;
      broadcastServerTicker(`🔥 [SERVER] YOU landed a ${displayLabel} (${formatMoney(state.hookedValue)})!`, true);
    }

    saveCloudState();

    state.lastCatch = {
      fish,
      weight: state.hookedWeight,
      mutation: state.hookedMutation,
      value: state.hookedValue,
      water: getWaterDef(cloudState.activeWater),
      rod: getEquippedRod(),
      isNewDiscovery,
      isNewRecord,
      hasChest: Boolean(state.pendingChest),
    };

    state.phase = 'LEAPING';
    state.leapT = 0;
    state.leapStartX = state.bobberX;
    state.leapStartY = state.bobberY;

    spawnSplash(state.bobberX, WATERLINE_Y + 12, 42, 520, '#ffffff');
    spawnRipple(state.bobberX, WATERLINE_Y + 18, 170, rar.color, 220);
    spawnSparks(360, 440, rar.order >= 4 ? 40 : 22, rar.color);
    const coinCount = clamp(18 + rar.order * 7 + (state.hookedMutation ? 14 : 0), 18, 56);
    spawnCoinFountain(state.bobberX, WATERLINE_Y - 12, coinCount);

    const headline = rar.order >= 5
      ? `🌟 MYTHIC ${fish.name.toUpperCase()}!`
      : (state.hookedMutation ? `${state.hookedMutation.short} ${fish.name}!` : `${fish.name}!`);
    spawnFloatingText(360, 345, headline, rar.color, rar.order >= 4 ? 38 : 32);
    spawnFloatingText(360, 395, `+${formatMoney(state.hookedValue)}`, '#fef08a', 36);
    if (streakMeta.label) {
      spawnFloatingText(360, 442, streakMeta.label, '#fb923c', 26);
    }

    updateHudUI(true);
  }

  function showCatchRevealModal() {
    state.phase = 'REVEAL';
    const c = state.lastCatch;
    if (!c || !ui || !ui.catchOverlay) {
      if (state.pendingChest) {
        openSunkenChest(state.pendingChest.isMythic);
      } else {
        state.phase = 'IDLE';
      }
      return;
    }

    const rar = RARITIES[c.fish.rarity];
    ui.catchCard.className = 'catch-card tier-' + c.fish.rarity;
    ui.catchRarityPill.className = 'rarity-pill r-' + c.fish.rarity;
    ui.catchRarityPill.textContent = rar.label;

    if (c.mutation) {
      ui.catchMutationPill.className = 'mutation-pill ' + c.mutation.cls;
      ui.catchMutationPill.textContent = c.mutation.label;
      ui.catchMutationPill.classList.remove('hidden');
    } else {
      ui.catchMutationPill.classList.add('hidden');
    }

    if (c.isNewDiscovery) {
      ui.catchDiscoveryPill.classList.remove('hidden');
    } else {
      ui.catchDiscoveryPill.classList.add('hidden');
    }

    ui.catchName.textContent = c.fish.name;
    ui.catchSub.textContent = `${c.water.icon} ${c.water.name} · ${c.rod.name}`;
    ui.catchWeight.textContent = formatWeight(c.weight);
    ui.catchValue.textContent = '+' + formatMoney(c.value);

    if (c.isNewRecord) {
      ui.catchRecordBanner.classList.remove('hidden');
    } else {
      ui.catchRecordBanner.classList.add('hidden');
    }

    const hasPendingChest = Boolean(state.pendingChest);
    if (ui.catchChestBanner) {
      ui.catchChestBanner.classList.toggle('hidden', !hasPendingChest);
    }
    if (ui.castAgainBtn) {
      ui.castAgainBtn.textContent = hasPendingChest ? '🧰 OPEN SUNKEN CHEST!' : '🎣 CAST AGAIN';
      ui.castAgainBtn.classList.toggle('chest-ready', hasPendingChest);
    }

    if (rar.order >= 3 || c.isNewRecord) {
      ui.catchShareBtn.classList.add('highlight');
    } else {
      ui.catchShareBtn.classList.remove('highlight');
    }

    ui.catchShareStatus.textContent = '';

    if (catchCtx) {
      catchCtx.clearRect(0, 0, 320, 200);
      drawFishIllustration(catchCtx, c.fish, {
        x: 160, y: 102, scale: 1.32, mutation: c.mutation, time: state.time, showGlow: true,
      });
    }

    state.modalOpen = 'catch';
    ui.catchOverlay.classList.remove('hidden');
  }

  function dismissCatchModal() {
    if (ui && ui.catchOverlay) ui.catchOverlay.classList.add('hidden');
    if (state.modalOpen === 'catch') state.modalOpen = null;
    if (state.pendingChest) {
      openSunkenChest(state.pendingChest.isMythic);
      return;
    }
    if (state.phase === 'REVEAL' || state.phase === 'LEAPING') {
      state.phase = 'IDLE';
    }
    updateHudUI();
  }

  // ===== REEL MINIGAME PHYSICS & RARITY AI =====
  function stepReelMinigame(dt) {
    const cfg = getCfg();
    const rod = getEquippedRod();
    const rar = RARITIES[state.hookedFish.rarity];
    const tension = clamp(cfg.reelTension, 0.4, 2.0);
    const holding = state.pointerDown || state.spaceDown;

    state.reelElapsed += dt;

    // 1. Player Catch Bar Physics (smooth thrust + inertia + soft edge bounce)
    const barHalf = rod.barWidth * 0.5;
    const accel = 2.68 * (0.76 + 0.24 * rod.control);
    const maxSpeed = 1.18 * (0.86 + 0.14 * rod.control);
    const dir = holding ? 1 : -1;
    state.barVel += dir * accel * dt;
    state.barVel *= Math.exp(-3.1 * dt);
    state.barVel = clamp(state.barVel, -maxSpeed, maxSpeed);
    state.barPos += state.barVel * dt;

    if (state.barPos < barHalf) {
      state.barPos = barHalf;
      state.barVel = Math.abs(state.barVel) * 0.30;
    } else if (state.barPos > 1 - barHalf) {
      state.barPos = 1 - barHalf;
      state.barVel = -Math.abs(state.barVel) * 0.30;
    }

    // 2. Fish Marker AI (scales distinctly from Common -> Mythic 3-stage thrash!)
    state.fishHoldTimer -= dt;
    state.fishStageTimer -= dt;

    if (rar.key === 'mythic' && state.fishStageTimer <= 0) {
      const modes = ['thrash', 'juke', 'lunge'];
      state.fishAiMode = modes[Math.floor(Math.random() * modes.length)];
      state.fishStageTimer = randRange(0.75, 1.35);
    }

    if (state.fishHoldTimer <= 0) {
      if (rar.key === 'mythic' && state.fishAiMode === 'juke') {
        // Fake-out juke: brief stutter then opposite wide lunge
        const away = state.fishPos < 0.5 ? randRange(0.68, 0.93) : randRange(0.07, 0.32);
        state.fishTarget = away;
        state.fishHoldTimer = randRange(0.16, 0.30);
      } else if (rar.key === 'mythic' && state.fishAiMode === 'lunge') {
        state.fishTarget = Math.random() < 0.5 ? randRange(0.05, 0.18) : randRange(0.82, 0.95);
        state.fishHoldTimer = randRange(0.28, 0.50);
      } else if (Math.random() < rar.jukeChance) {
        // Sharp reversal away from current player bar
        const escapeLeft = state.barPos > 0.5;
        state.fishTarget = escapeLeft ? randRange(0.07, 0.38) : randRange(0.62, 0.93);
        state.fishHoldTimer = randRange(rar.holdMin, rar.holdMax);
      } else {
        state.fishTarget = randRange(0.08, 0.92);
        state.fishHoldTimer = randRange(rar.holdMin, rar.holdMax);
      }
    }

    const diff = state.fishTarget - state.fishPos;
    const baseSpd = lerp(rar.speedMin, rar.speedMax, 0.5 + 0.5 * Math.sin(state.reelElapsed * 3.1));
    const stageBoost = (rar.key === 'mythic' && state.fishAiMode === 'thrash') ? 1.35 : 1.0;
    const desiredVel = clamp(diff * 5.2, -1, 1) * baseSpd * tension * stageBoost;
    const accelRate = rar.order >= 4 ? 11.5 : 6.8;
    state.fishVel = lerp(state.fishVel, desiredVel, clamp(accelRate * dt, 0, 1));

    // Thrashing jitter for Epic/Legendary/Mythic
    const jitter = rar.thrash > 0
      ? Math.sin(state.reelElapsed * (14 + rar.order * 3)) * rar.thrash * 0.22 * tension
      : 0;

    state.fishPos = clamp(state.fishPos + (state.fishVel + jitter) * dt, 0.04, 0.96);

    // 3. Overlap Check & Progress Fill / Drain
    const dist = Math.abs(state.fishPos - state.barPos);
    state.reelInZone = dist <= (barHalf + 0.032);

    if (state.reelInZone) {
      state.reelProgress += rar.fillRate * rod.fillMult * dt;
      state.dangerVignette = Math.max(0, state.dangerVignette - dt * 3.0);
      state.rodBend = lerp(state.rodBend, 0.82, clamp(dt * 8, 0, 1));
      SFX.reelClick(state.reelProgress, rar.order);
      state.reelSparkAccum += dt;
      if (state.reelSparkAccum > 0.085) {
        state.reelSparkAccum = 0;
        const fx = 60 + state.fishPos * 600;
        spawnSparks(fx, 892, 3, '#4ade80');
        spawnSplash(state.bobberX, WATERLINE_Y + 8, 3, 180, '#bae6fd');
      }
      state.reelHapticAccum += dt;
      if (state.reelHapticAccum > 0.24) {
        state.reelHapticAccum = 0;
        hapticLight();
      }
    } else {
      state.reelProgress -= (rar.drainRate * tension / rod.resistMult) * dt;
      state.dangerVignette = Math.min(1, state.dangerVignette + dt * 2.8);
      state.shake = Math.max(state.shake, state.reelProgress < 0.25 ? 7 : 3.2);
      state.rodBend = lerp(state.rodBend, 1.08, clamp(dt * 9, 0, 1));
      SFX.lineCreak();
      state.reelSparkAccum += dt;
      if (state.reelSparkAccum > 0.09) {
        state.reelSparkAccum = 0;
        spawnSparks(BOAT_X + 110, BOAT_Y - 72, 4, '#f87171');
      }
    }

    state.reelPeakProgress = Math.max(state.reelPeakProgress, state.reelProgress);

    // Pounding 65Hz heartbeat + escalating climax tension on Rare+ or near 85%->100%
    if (rar.order >= 2 || state.isMythicTeaseCast || state.reelProgress >= 0.72) {
      state.heartbeatTimer -= dt;
      if (state.heartbeatTimer <= 0) {
        const p = clamp(state.reelProgress, 0, 1);
        state.heartbeatTimer = p >= 0.85 ? 0.28 : lerp(0.84, 0.36, p);
        state.heartbeatFlash = 1.0;
        const intensity = clamp(0.45 + p * 0.6 + (rar.order >= 4 ? 0.2 : 0), 0.45, 1.25);
        SFX.heartbeat(intensity);
        if (p >= 0.82) hapticLight();
      }
    }

    // Bobber thrashes across surface following fish marker
    state.bobberX = lerp(state.bobberX, 340 + state.fishPos * 290, clamp(dt * 8, 0, 1));
    state.bobberY = WATERLINE_Y + 14 + Math.sin(state.time * 18) * 6;

    if (state.reelProgress <= 0) {
      state.reelProgress = 0;
      onLineSnapped();
    } else if (state.reelProgress >= 1) {
      state.reelProgress = 1;
      onCatchComplete();
    }
  }

  // ===== ABYSSAL SURGE MINI-EVENT =====
  function updateStormSurge(dt) {
    if (state.surgeActive) {
      state.surgeTimer -= dt;
      if (Math.random() < dt * 0.9) {
        triggerLightning();
      }
      if (state.surgeTimer <= 0) {
        state.surgeActive = false;
        state.surgeTimer = 0;
        state.surgeCooldown = SURGE_INTERVAL;
        showToast('🌊 Abyssal Surge subsided.', 'info');
      }
    } else {
      state.surgeCooldown -= dt;
      if (state.surgeCooldown <= 0) {
        activateAbyssalSurge();
      }
    }

    if (state.lightningAlpha > 0) {
      state.lightningAlpha = Math.max(0, state.lightningAlpha - dt * 2.8);
    }
  }

  function triggerLightning() {
    state.lightningAlpha = 0.95;
    const startX = randRange(120, 600);
    const pts = [{ x: startX, y: 0 }];
    let cx = startX;
    let cy = 0;
    while (cy < WATERLINE_Y) {
      cy += randRange(48, 86);
      cx += randRange(-42, 42);
      pts.push({ x: cx, y: Math.min(WATERLINE_Y, cy) });
    }
    state.lightningBolt = pts;
    spawnSplash(cx, WATERLINE_Y + 6, 16, 260, '#fef08a');
  }

  // ===== MAIN SIMULATION STEP =====
  function stepSimulation(rawDt) {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    state.time += dt;

    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
      state.shake *= Math.pow(0.02, dt);
      return;
    }

    state.shake *= Math.pow(0.001, dt);
    if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt * 1.9);
    if (state.snapLineTimer > 0) state.snapLineTimer = Math.max(0, state.snapLineTimer - dt);
    if (state.heartbeatFlash > 0) state.heartbeatFlash = Math.max(0, state.heartbeatFlash - dt * 3.8);
    if (state.questCompleteFlash > 0) {
      state.questCompleteFlash = Math.max(0, state.questCompleteFlash - dt);
      if (state.questCompleteFlash <= 0) updateQuestHud();
    }
    if (state.phase !== 'REELING') {
      state.dangerVignette = Math.max(0, state.dangerVignette - dt * 2.5);
    }

    // Dynamic Camera Zoom & Focus Tension
    let targetZoom = 1.0;
    let targetFocusX = CANVAS_W * 0.5;
    let targetFocusY = WATERLINE_Y + 20;
    if (state.phase === 'REELING' && state.hookedFish) {
      const rar = RARITIES[state.hookedFish.rarity];
      if (rar.order >= 2 || state.isMythicTeaseCast) {
        const baseByRarity = [1.0, 1.0, 1.075, 1.095, 1.115, 1.13];
        const climaxPush = clamp((state.reelProgress - 0.65) / 0.35, 0, 1) * 0.025;
        targetZoom = clamp((baseByRarity[rar.order] || 1.13) + climaxPush, 1.0, 1.15);
        targetFocusX = clamp(lerp(BOAT_X + 100, state.bobberX, 0.52), 255, 485);
        targetFocusY = WATERLINE_Y + 12;
      } else if (state.reelProgress >= 0.82) {
        targetZoom = 1.035;
        targetFocusX = clamp(lerp(BOAT_X + 100, state.bobberX, 0.48), 260, 470);
      }
    } else if (state.phase === 'BITE' && state.hookedFish && (RARITIES[state.hookedFish.rarity].order >= 2 || state.isMythicTeaseCast)) {
      targetZoom = state.isMythicTeaseCast ? 1.075 : 1.045;
      targetFocusX = clamp(lerp(BOAT_X + 100, state.bobberX, 0.55), 255, 485);
    } else if (state.phase === 'LEAPING' && state.lastCatch && RARITIES[state.lastCatch.fish.rarity].order >= 2) {
      targetZoom = 1.06;
    }
    state.camZoom = lerp(state.camZoom, targetZoom, clamp(dt * 3.8, 0, 1));
    state.camFocusX = lerp(state.camFocusX, targetFocusX, clamp(dt * 4.2, 0, 1));
    state.camFocusY = lerp(state.camFocusY, targetFocusY, clamp(dt * 4.2, 0, 1));

    // Smooth Rolling Cash & Punch-Scaling Cash Pill
    if (state.displayCash < cloudState.cash) {
      const diff = cloudState.cash - state.displayCash;
      const inc = Math.max(diff * 5.8, 38) * dt;
      state.displayCash = Math.min(cloudState.cash, state.displayCash + inc);
    } else if (state.displayCash > cloudState.cash) {
      const diff = state.displayCash - cloudState.cash;
      const dec = Math.max(diff * 9.5, 90) * dt;
      state.displayCash = Math.max(cloudState.cash, state.displayCash - dec);
    }
    const roundedCash = Math.round(state.displayCash);
    if (ui && ui.cashVal && roundedCash !== state.lastRenderedCash) {
      state.lastRenderedCash = roundedCash;
      ui.cashVal.textContent = formatMoney(roundedCash);
    }
    if (state.cashPillScale > 1.001) {
      state.cashPillScale = lerp(state.cashPillScale, 1.0, clamp(dt * 15, 0, 1));
      if (state.cashPillScale < 1.004) state.cashPillScale = 1.0;
      if (ui && ui.cashPill) {
        ui.cashPill.style.transform = state.cashPillScale > 1.001 ? `scale(${state.cashPillScale.toFixed(3)})` : '';
        ui.cashPill.classList.toggle('punch', state.cashPillScale > 1.04);
      }
    }

    // Live [SERVER] Catch Broadcast Ticker (~16s cadence)
    state.tickerTimer -= dt;
    if (state.tickerTimer <= 0) {
      const msg = SERVER_BROADCASTS[state.tickerCursor % SERVER_BROADCASTS.length];
      state.tickerCursor++;
      broadcastServerTicker(msg, false);
    }

    // Sunken Treasure Chest Roulette Animation
    if (state.chestSpin.active) {
      stepChestSpin(dt);
    }

    updateStormSurge(dt);

    // Edit Mode looping Megalodon showcase leap
    if (currentMode === 'edit') {
      if (state.editLeapT >= 0) {
        state.editLeapT += dt * 0.72;
        if (state.editLeapT >= 1) {
          state.editLeapT = -1;
          state.editLeapTimer = 2.0;
          spawnSplash(520, WATERLINE_Y + 12, 26, 360, '#bae6fd');
        }
      } else {
        state.editLeapTimer -= dt;
        if (state.editLeapTimer <= 0) {
          state.editLeapT = 0;
          spawnSplash(290, WATERLINE_Y + 12, 28, 390, '#ffffff');
          spawnRipple(290, WATERLINE_Y + 16, 140, '#f472b6', 180);
        }
      }
    }

    // Core Gameplay Phases
    if (state.phase === 'IDLE') {
      state.rodBend = lerp(state.rodBend, 0.08, clamp(dt * 6, 0, 1));
    } else if (state.phase === 'CASTING') {
      state.castPower += state.castDir * dt * 1.65;
      if (state.castPower >= 1) {
        state.castPower = 1;
        state.castDir = -1;
      } else if (state.castPower <= 0.05) {
        state.castPower = 0.05;
        state.castDir = 1;
      }
      state.rodBend = lerp(state.rodBend, -0.45 * state.castPower, clamp(dt * 12, 0, 1));
    } else if (state.phase === 'CAST_FLIGHT') {
      state.flightT += dt / 0.45;
      const t = clamp(state.flightT, 0, 1);
      state.bobberX = lerp(state.bobberStartX, state.bobberTargetX, t);
      const arc = Math.sin(t * Math.PI) * 185;
      state.bobberY = lerp(state.bobberStartY, state.bobberTargetY, t) - arc;
      state.rodBend = lerp(state.rodBend, 0.35 * (1 - t), clamp(dt * 10, 0, 1));
      if (state.flightT >= 1) {
        onBobberLand();
      }
    } else if (state.phase === 'WAITING') {
      state.waitTimer -= dt;
      state.nibbleTimer -= dt;
      state.bobberY = state.bobberTargetY + Math.sin(state.time * 4.4) * 5;
      state.rodBend = lerp(state.rodBend, 0.14, clamp(dt * 5, 0, 1));
      if (state.nibbleTimer <= 0 && state.waitTimer > 0.25) {
        state.nibbleTimer = 99;
        spawnRipple(state.bobberX, state.bobberY, 64, 'rgba(254, 240, 138, 0.8)', 110);
        state.bobberY += 8;
        hapticLight();
      }
      if (state.waitTimer <= 0) {
        triggerBite();
      }
    } else if (state.phase === 'BITE') {
      state.biteTimer -= dt;
      state.bobberY = state.bobberTargetY + 12 + Math.sin(state.time * 32) * 8;
      state.rodBend = lerp(state.rodBend, 0.72, clamp(dt * 12, 0, 1));
      if (Math.random() < dt * 16) {
        spawnSplash(state.bobberX, WATERLINE_Y + 12, 2, 210);
      }
      if (state.biteTimer <= 0) {
        onBiteMissed();
      }
    } else if (state.phase === 'REELING') {
      stepReelMinigame(dt);
    } else if (state.phase === 'LEAPING') {
      state.leapT += dt / 0.78;
      state.rodBend = lerp(state.rodBend, 0.2, clamp(dt * 6, 0, 1));
      if (state.leapT >= 1) {
        showCatchRevealModal();
      }
    } else if (state.phase === 'RECOVER') {
      state.recoverTimer -= dt;
      state.rodBend = lerp(state.rodBend, 0.05, clamp(dt * 8, 0, 1));
      if (state.recoverTimer <= 0) {
        state.phase = 'IDLE';
        updateHudUI();
      }
    }

    // Update Ambient Underwater Shadows
    for (let i = 0; i < state.shadows.length; i++) {
      const sh = state.shadows[i];
      if ((state.phase === 'WAITING' || state.phase === 'BITE') && sh.attracted) {
        const tx = state.bobberX;
        const ty = state.bobberY + (sh.isMythic ? 95 : 42);
        const dx = tx - sh.x;
        const dy = ty - sh.y;
        const d = Math.hypot(dx, dy) || 1;
        sh.dir = dx >= 0 ? 1 : -1;
        if (d > 24) {
          sh.x += (dx / d) * sh.speed * 1.45 * dt;
          sh.y += (dy / d) * sh.speed * 1.2 * dt;
        }
      } else {
        sh.x += sh.dir * sh.speed * dt;
        sh.y = sh.baseY + Math.sin(state.time * 1.3 + sh.phase) * 14;
        if (sh.x > CANVAS_W + sh.size + 40) {
          sh.dir = -1;
        } else if (sh.x < -sh.size - 40) {
          sh.dir = 1;
        }
      }
    }

    // Bubbles
    for (let i = 0; i < state.bubbles.length; i++) {
      const b = state.bubbles[i];
      b.y -= b.vy * dt;
      b.x += Math.sin(state.time * 2.2 + b.wobble) * 12 * dt;
      if (b.y < WATERLINE_Y + 6) {
        b.y = CANVAS_H + randRange(10, 80);
        b.x = randRange(20, CANVAS_W - 20);
      }
    }

    // Ripples
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const rp = state.ripples[i];
      rp.r += rp.speed * dt;
      rp.alpha = Math.max(0, 1 - rp.r / rp.maxR);
      if (rp.r >= rp.maxR) state.ripples.splice(i, 1);
    }

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }

    // Magnetic Coins flying to top-left Cash Pill
    for (let i = state.coins.length - 1; i >= 0; i--) {
      const c = state.coins[i];
      c.age += dt;
      c.spin += dt * 14;
      if (c.age < c.delay) {
        c.vy += 980 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
      } else {
        const tx = 96;
        const ty = 48;
        const dx = tx - c.x;
        const dy = ty - c.y;
        const d = Math.hypot(dx, dy);
        if (d < 30) {
          state.coins.splice(i, 1);
          punchCashPill(1.26);
          spawnSparks(96, 48, 2, '#fef08a');
          SFX.coin(state.coinStep++);
          continue;
        }
        const pull = 1380 * dt;
        c.vx = lerp(c.vx, (dx / d) * 1240, clamp(dt * 10, 0, 1));
        c.vy = lerp(c.vy, (dy / d) * 1240, clamp(dt * 10, 0, 1));
        c.x += c.vx * dt + (dx / d) * pull * 0.25;
        c.y += c.vy * dt + (dy / d) * pull * 0.25;
      }
    }

    // Floating Texts
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.2, dt);
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    // Throttled HUD updates
    state.hudAccum += dt;
    if (state.hudAccum >= 0.14) {
      state.hudAccum = 0;
      updateSurgeHud();
    }
  }

  // ===== CANVAS 2D FISH ILLUSTRATION ENGINE (24 SPECIES + CDN SPRITES) =====
  function drawFishIllustration(c, fish, opts) {
    const x = opts.x || 0;
    const y = opts.y || 0;
    const scale = opts.scale || 1;
    const time = opts.time || 0;
    const mutation = opts.mutation || null;
    const showGlow = Boolean(opts.showGlow);
    const rar = RARITIES[fish.rarity] || RARITIES.common;

    c.save();
    c.translate(x, y);

    if (showGlow) {
      const gColor = mutation ? mutation.color : rar.color;
      const rad = c.createRadialGradient(0, 0, 12 * scale, 0, 0, 96 * scale);
      rad.addColorStop(0, gColor + '66');
      rad.addColorStop(0.55, gColor + '22');
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = rad;
      c.beginPath();
      c.arc(0, 0, 96 * scale, 0, Math.PI * 2);
      c.fill();
    }

    // Use real Astrocade CDN sprite when available (fish_megalodon / fish_kraken)
    if (fish.spriteId) {
      const img = getLoadedSprite(fish.spriteId);
      if (img) {
        const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const h = 132 * scale;
        const w = h * aspect;
        const bob = Math.sin(time * 5) * 4 * scale;
        if (mutation) {
          c.shadowColor = mutation.color;
          c.shadowBlur = 24;
        } else {
          c.shadowColor = rar.color;
          c.shadowBlur = 18;
        }
        c.drawImage(img, -w * 0.5, -h * 0.5 + bob, w, h);
        c.shadowBlur = 0;
        drawMutationSparkles(c, mutation, scale, time);
        c.restore();
        return;
      }
    }

    // Bespoke layered Canvas 2D fish rendering
    const wag = Math.sin(time * 7.5) * 6;
    const c1 = mutation && mutation.key === 'golden' ? '#fde047' : fish.c1;
    const c2 = mutation && mutation.key === 'golden' ? '#b45309' : (mutation && mutation.key === 'abyssal' ? '#0f172a' : fish.c2);
    const fin = mutation && mutation.key === 'celestial' ? '#f472b6' : fish.fin;

    c.scale(scale, scale);

    if (fish.style === 'kraken') {
      // Fallback Galaxy Kraken tentacled monarch
      c.fillStyle = c2;
      for (let t = -3; t <= 3; t++) {
        c.beginPath();
        c.moveTo(t * 10, 12);
        c.quadraticCurveTo(t * 22 + Math.sin(time * 6 + t) * 8, 36, t * 26, 56);
        c.lineWidth = 8;
        c.strokeStyle = t % 2 === 0 ? c1 : fin;
        c.lineCap = 'round';
        c.stroke();
      }
      const g = c.createRadialGradient(-8, -14, 6, 0, -6, 44);
      g.addColorStop(0, fin);
      g.addColorStop(0.5, c1);
      g.addColorStop(1, c2);
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(0, -10, 34, 42, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fef08a';
      c.beginPath();
      c.arc(-11, 2, 6, 0, Math.PI * 2);
      c.arc(11, 2, 6, 0, Math.PI * 2);
      c.fill();
    } else if (fish.style === 'jelly') {
      for (let t = -2; t <= 2; t++) {
        c.beginPath();
        c.moveTo(t * 11, 4);
        c.quadraticCurveTo(t * 14 + Math.sin(time * 6 + t) * 7, 28, t * 10, 48);
        c.strokeStyle = fin;
        c.lineWidth = 4;
        c.stroke();
      }
      const g = c.createRadialGradient(0, -14, 4, 0, -4, 38);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, c1);
      g.addColorStop(1, c2);
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 4, 34, Math.PI, 0);
      c.closePath();
      c.fill();
    } else if (fish.style === 'manta') {
      const g = c.createLinearGradient(0, -42, 0, 42);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(56, 0);
      c.quadraticCurveTo(10, -56, -24, -46);
      c.quadraticCurveTo(-8, -12, -36, 0);
      c.quadraticCurveTo(-8, 12, -24, 46);
      c.quadraticCurveTo(10, 56, 56, 0);
      c.fill();
      c.strokeStyle = fin;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-34, 0);
      c.quadraticCurveTo(-56, wag, -74, wag * 0.5);
      c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(32, -9, 4, 0, Math.PI * 2);
      c.arc(32, 9, 4, 0, Math.PI * 2);
      c.fill();
    } else if (fish.style === 'eel' || fish.style === 'wyrm') {
      c.strokeStyle = c2;
      c.lineWidth = fish.style === 'wyrm' ? 24 : 18;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-64, wag);
      c.bezierCurveTo(-24, -24, 14, 24, 52, -4);
      c.stroke();
      c.strokeStyle = c1;
      c.lineWidth = fish.style === 'wyrm' ? 15 : 11;
      c.stroke();
      c.fillStyle = fin;
      for (let s = -40; s <= 35; s += 16) {
        c.beginPath();
        c.arc(s, Math.sin(s * 0.08) * 8, 4.5, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#fef08a';
      c.beginPath();
      c.arc(54, -8, 5, 0, Math.PI * 2);
      c.fill();
    } else {
      // Streamlined finned fish / shark / whale / swordfish / angler
      const isLong = fish.style === 'sword' || fish.style === 'barracuda';
      const isBigShark = fish.style === 'shark' || fish.style === 'hammerhead' || fish.style === 'megalodon' || fish.style === 'whale';
      const rx = isLong ? 58 : (isBigShark ? 64 : 46);
      const ry = isLong ? 20 : (isBigShark ? 28 : 26);

      // Tail fin
      c.fillStyle = fin;
      c.beginPath();
      c.moveTo(-rx + 8, 0);
      c.lineTo(-rx - 26, -24 + wag * 0.6);
      c.lineTo(-rx - 14, wag * 0.3);
      c.lineTo(-rx - 26, 24 + wag * 0.6);
      c.closePath();
      c.fill();

      // Dorsal fin
      c.fillStyle = c2;
      c.beginPath();
      c.moveTo(-16, -ry + 4);
      c.quadraticCurveTo(2, -ry - 28, 22, -ry + 6);
      c.closePath();
      c.fill();

      // Main body gradient
      const bg = c.createLinearGradient(0, -ry, 0, ry);
      bg.addColorStop(0, c1);
      bg.addColorStop(0.65, c2);
      bg.addColorStop(1, '#e0f2fe');
      c.fillStyle = bg;
      c.beginPath();
      c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      c.fill();

      // Stripes / markings
      if (fish.style === 'clown' || fish.style === 'koi') {
        c.fillStyle = 'rgba(255, 255, 255, 0.85)';
        c.fillRect(-14, -ry + 4, 11, ry * 1.85);
        c.fillRect(14, -ry + 6, 9, ry * 1.75);
      } else if (fish.style === 'lantern' || fish.style === 'angler') {
        c.strokeStyle = fin;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(rx * 0.4, -ry * 0.7);
        c.quadraticCurveTo(rx + 18, -ry - 16, rx + 24, -6);
        c.stroke();
        c.fillStyle = '#fef08a';
        c.beginPath();
        c.arc(rx + 24, -6, 6.5, 0, Math.PI * 2);
        c.fill();
      } else if (fish.style === 'sword') {
        c.fillStyle = fin;
        c.beginPath();
        c.moveTo(rx - 4, -4);
        c.lineTo(rx + 42, 0);
        c.lineTo(rx - 4, 4);
        c.closePath();
        c.fill();
      }

      // Pectoral fin
      c.fillStyle = fin;
      c.beginPath();
      c.ellipse(-2, ry * 0.45, 16, 8, 0.45, 0, Math.PI * 2);
      c.fill();

      // Eye
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(rx * 0.56, -ry * 0.22, 7.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#0f172a';
      c.beginPath();
      c.arc(rx * 0.6, -ry * 0.22, 4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(rx * 0.62, -ry * 0.27, 1.6, 0, Math.PI * 2);
      c.fill();

      // Teeth for sharks / megalodon / angler
      if (isBigShark || fish.style === 'angler') {
        c.fillStyle = '#ffffff';
        for (let k = 0; k < 4; k++) {
          const tx = rx * 0.32 + k * 7;
          c.beginPath();
          c.moveTo(tx, ry * 0.28);
          c.lineTo(tx + 3.5, ry * 0.48);
          c.lineTo(tx + 7, ry * 0.28);
          c.fill();
        }
      }
    }

    drawMutationSparkles(c, mutation, 1, time);
    c.restore();
  }

  function drawMutationSparkles(c, mutation, scale, time) {
    if (!mutation) return;
    c.save();
    for (let i = 0; i < 6; i++) {
      const a = time * 2.4 + i * (Math.PI / 3);
      const r = (48 + Math.sin(time * 5 + i) * 10) * scale;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r * 0.65;
      c.fillStyle = mutation.key === 'celestial'
        ? ['#f472b6', '#38bdf8', '#fde047', '#a855f7'][i % 4]
        : mutation.color;
      c.beginPath();
      c.arc(sx, sy, 4 * scale, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  // ===== MAIN CANVAS RENDERER =====
  function render() {
    if (!ctx) return;
    const water = getWaterDef(cloudState.activeWater);
    const rod = getEquippedRod();
    const t = state.time;

    ctx.save();
    ctx.scale(dpr, dpr);

    // World Space Camera Shake + Dynamic Tension Zoom
    ctx.save();
    if (state.shake > 0.3) {
      ctx.translate(randRange(-state.shake, state.shake), randRange(-state.shake, state.shake));
    }
    if (state.camZoom > 1.001) {
      ctx.translate(state.camFocusX, state.camFocusY);
      ctx.scale(state.camZoom, state.camZoom);
      ctx.translate(-state.camFocusX, -state.camFocusY);
    }

    // 1. Sky Backdrop
    const skyGrad = ctx.createLinearGradient(0, 0, 0, WATERLINE_Y);
    skyGrad.addColorStop(0, water.skyTop);
    skyGrad.addColorStop(0.62, water.skyMid);
    skyGrad.addColorStop(1, water.skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-48, -48, CANVAS_W + 96, WATERLINE_Y + 56);

    drawSkyBiomeDetails(water, t);

    // Storm Surge Golden/Electric Lightning
    if (state.surgeActive && state.lightningAlpha > 0.02 && state.lightningBolt) {
      ctx.save();
      ctx.strokeStyle = `rgba(254, 240, 138, ${state.lightningAlpha.toFixed(2)})`;
      ctx.lineWidth = 5;
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 22;
      ctx.beginPath();
      for (let i = 0; i < state.lightningBolt.length; i++) {
        const p = state.lightningBolt[i];
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 2. Underwater Ocean Volume
    const oceanGrad = ctx.createLinearGradient(0, WATERLINE_Y, 0, CANVAS_H);
    oceanGrad.addColorStop(0, water.waterTop);
    oceanGrad.addColorStop(0.45, water.waterMid);
    oceanGrad.addColorStop(1, water.waterDeep);
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(-48, WATERLINE_Y, CANVAS_W + 96, CANVAS_H - WATERLINE_Y + 48);

    // Light shafts (caustics)
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const sx = 70 + i * 118 + Math.sin(t * 0.7 + i) * 28;
      const rayGrad = ctx.createLinearGradient(sx, WATERLINE_Y, sx + 40, CANVAS_H - 120);
      rayGrad.addColorStop(0, state.surgeActive ? 'rgba(254, 240, 138, 0.28)' : water.caustic);
      rayGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(sx - 24, WATERLINE_Y);
      ctx.lineTo(sx + 24, WATERLINE_Y);
      ctx.lineTo(sx + 88, CANVAS_H);
      ctx.lineTo(sx - 44, CANVAS_H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    drawSeafloorDetails(water, t);
    drawUnderwaterShadows(t);
    drawBubbles();

    // 3. Wave Surface Line
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-48, WATERLINE_Y);
    for (let x = -48; x <= CANVAS_W + 48; x += 18) {
      const wy = WATERLINE_Y + Math.sin(x * 0.022 + t * 2.8) * (state.surgeActive ? 8 : 4.5);
      ctx.lineTo(x, wy);
    }
    ctx.lineTo(CANVAS_W + 48, WATERLINE_Y + 26);
    ctx.lineTo(-48, WATERLINE_Y + 26);
    ctx.closePath();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.28)';
    ctx.fill();

    ctx.strokeStyle = state.surgeActive ? 'rgba(254, 240, 138, 0.92)' : 'rgba(224, 242, 254, 0.78)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let x = -48; x <= CANVAS_W + 48; x += 18) {
      const wy = WATERLINE_Y + Math.sin(x * 0.022 + t * 2.8) * (state.surgeActive ? 8 : 4.5);
      if (x === -48) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
    ctx.restore();

    // 4. Bobbing Golden Speedboat & Blocky Fisher + Bending Rod
    const rodTip = drawBoatAndFisher(rod, t);

    // 5. Fishing Line & Bobber
    drawFishingLineAndBobber(rodTip, t);

    // 6. Ripples, Leaping Fish & World Particles
    drawRipples();
    drawLeapingFish(t);
    drawEditPreviewFish(t);
    drawParticles();

    // Exit World Zoom Transform for Crisp Screen-Space HUD, Coins & Tension Effects
    ctx.restore();

    // 7. Pulsing Golden/Crimson Tension Radial Lines & Heartbeat Vignette
    drawTensionEffects(t);

    // 8. Physical Flying Coins to Top-Left Cash Pill
    drawCoins();

    // 9. In-Canvas Interactive Phase Prompts & High-Tension Reel Bar
    drawPhaseOverlays(rod, t);
    drawFloatingTexts();

    // 10. Danger Vignette & Screen Flash
    if (state.dangerVignette > 0.02) {
      const vg = ctx.createRadialGradient(CANVAS_W * 0.5, CANVAS_H * 0.5, 220, CANVAS_W * 0.5, CANVAS_H * 0.5, 740);
      vg.addColorStop(0, 'rgba(239, 68, 68, 0)');
      vg.addColorStop(1, `rgba(239, 68, 68, ${(state.dangerVignette * 0.52).toFixed(3)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    if (state.screenFlash > 0.01) {
      ctx.fillStyle = state.screenFlashColor;
      ctx.globalAlpha = Math.min(0.42, state.screenFlash);
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  function drawTensionEffects(t) {
    if (state.phase !== 'REELING' || !state.hookedFish) return;
    const rar = RARITIES[state.hookedFish.rarity];
    if (rar.order < 2 && !state.isMythicTeaseCast && state.reelProgress < 0.72) return;

    const p = clamp(state.reelProgress, 0, 1);
    const pulse = state.heartbeatFlash * 0.45 + 0.5 + 0.25 * Math.sin(t * 14);
    const losing = !state.reelInZone || p < 0.25;
    const intensity = clamp((rar.order >= 2 ? 0.34 : 0.16) + Math.max(0, p - 0.45) * 0.72 + state.heartbeatFlash * 0.28, 0, 1);

    ctx.save();

    // Pulsing Golden or Crimson Screen-Edge Vignette
    const vig = ctx.createRadialGradient(CANVAS_W * 0.5, WATERLINE_Y + 60, 230, CANVAS_W * 0.5, CANVAS_H * 0.5, 760);
    if (losing) {
      vig.addColorStop(0, 'rgba(239, 68, 68, 0)');
      vig.addColorStop(1, `rgba(220, 38, 38, ${(intensity * 0.48).toFixed(3)})`);
    } else if (rar.order >= 5 || state.isMythicTeaseCast) {
      vig.addColorStop(0, 'rgba(251, 191, 36, 0)');
      vig.addColorStop(0.75, `rgba(244, 114, 182, ${(intensity * 0.18).toFixed(3)})`);
      vig.addColorStop(1, `rgba(250, 204, 21, ${(intensity * 0.46).toFixed(3)})`);
    } else {
      vig.addColorStop(0, 'rgba(251, 191, 36, 0)');
      vig.addColorStop(1, `rgba(245, 158, 11, ${(intensity * 0.38).toFixed(3)})`);
    }
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Radial Tension Speed Lines around Screen Perimeter
    const cx = CANVAS_W * 0.5;
    const cy = WATERLINE_Y + 55;
    const rayCount = 28;
    const innerR = 315 - intensity * 42;
    const outerR = 820;
    ctx.lineCap = 'round';
    for (let i = 0; i < rayCount; i++) {
      const ang = (i / rayCount) * Math.PI * 2 + Math.sin(t * 2.2 + i) * 0.03;
      const flicker = 0.45 + 0.55 * Math.abs(Math.sin(t * 16 + i * 2.1));
      const rStart = innerR + (i % 3) * 28 - pulse * 14;
      ctx.strokeStyle = losing
        ? `rgba(248, 113, 113, ${(intensity * flicker * 0.55).toFixed(3)})`
        : (i % 2 === 0
          ? `rgba(254, 240, 138, ${(intensity * flicker * 0.52).toFixed(3)})`
          : `rgba(56, 189, 248, ${(intensity * flicker * 0.38).toFixed(3)})`);
      ctx.lineWidth = 2.2 + (i % 2) * 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rStart, cy + Math.sin(ang) * rStart);
      ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawSkyBiomeDetails(water, t) {
    ctx.save();
    if (water.id === 'reef') {
      // Glowing Sun
      const sg = ctx.createRadialGradient(570, 210, 14, 570, 210, 130);
      sg.addColorStop(0, '#fef9c3');
      sg.addColorStop(0.45, 'rgba(253, 224, 71, 0.55)');
      sg.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(570, 210, 130, 0, Math.PI * 2);
      ctx.fill();

      // Clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      for (let i = 0; i < 3; i++) {
        const cx = ((i * 260 + t * (10 + i * 3)) % (CANVAS_W + 180)) - 90;
        const cy = 195 + i * 48;
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.arc(cx + 28, cy - 8, 32, 0, Math.PI * 2);
        ctx.arc(cx + 58, cy, 24, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant Tropical Island
      ctx.fillStyle = '#0d9488';
      ctx.beginPath();
      ctx.moveTo(430, WATERLINE_Y);
      ctx.quadraticCurveTo(540, 420, 680, WATERLINE_Y);
      ctx.fill();
      ctx.fillStyle = '#0f766e';
      ctx.beginPath();
      ctx.moveTo(520, WATERLINE_Y);
      ctx.quadraticCurveTo(615, 385, 720, WATERLINE_Y);
      ctx.fill();
    } else if (water.id === 'trench') {
      // Aurora Ribbons
      for (let i = 0; i < 2; i++) {
        ctx.strokeStyle = i === 0 ? 'rgba(34, 211, 238, 0.34)' : 'rgba(168, 85, 247, 0.28)';
        ctx.lineWidth = 34;
        ctx.beginPath();
        for (let x = 0; x <= CANVAS_W; x += 36) {
          const y = 210 + i * 55 + Math.sin(x * 0.01 + t * 0.9 + i) * 32;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // Sea Monoliths
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(490, WATERLINE_Y);
      ctx.lineTo(540, 355);
      ctx.lineTo(610, 385);
      ctx.lineTo(670, WATERLINE_Y);
      ctx.fill();
    } else if (water.id === 'caldera') {
      // Smoking Volcano Silhouette + Lava Glow
      ctx.fillStyle = '#2a0a0a';
      ctx.beginPath();
      ctx.moveTo(390, WATERLINE_Y);
      ctx.lineTo(530, 315);
      ctx.lineTo(605, 315);
      ctx.lineTo(720, WATERLINE_Y);
      ctx.fill();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(555, 318);
      ctx.quadraticCurveTo(540, 405, 515, WATERLINE_Y);
      ctx.moveTo(580, 318);
      ctx.quadraticCurveTo(605, 420, 628, WATERLINE_Y);
      ctx.stroke();
      // Rising embers
      ctx.fillStyle = '#fde047';
      for (let i = 0; i < 14; i++) {
        const ex = 430 + ((i * 53) % 270) + Math.sin(t * 2 + i) * 14;
        const ey = WATERLINE_Y - ((t * 55 + i * 37) % 340);
        ctx.fillRect(ex, ey, 4, 4);
      }
    } else {
      // Cosmic Starfield + Ringed Planet
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 42; i++) {
        const sx = (i * 97) % CANVAS_W;
        const sy = 50 + ((i * 61) % 390);
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.8 + i));
        ctx.globalAlpha = tw;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3 === 0) ? 2.5 : 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const pg = ctx.createRadialGradient(565, 250, 12, 565, 250, 62);
      pg.addColorStop(0, '#f472b6');
      pg.addColorStop(0.7, '#6d28d9');
      pg.addColorStop(1, '#1e1042');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(565, 250, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(565, 252, 92, 20, -0.26, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSeafloorDetails(water, t) {
    ctx.save();
    ctx.fillStyle = water.floor;
    ctx.beginPath();
    ctx.moveTo(0, CANVAS_H);
    ctx.lineTo(0, CANVAS_H - 130);
    ctx.quadraticCurveTo(180, CANVAS_H - 190, 380, CANVAS_H - 125);
    ctx.quadraticCurveTo(560, CANVAS_H - 70, CANVAS_W, CANVAS_H - 160);
    ctx.lineTo(CANVAS_W, CANVAS_H);
    ctx.closePath();
    ctx.fill();

    // Glowing coral / vents / crystals along floor
    for (let i = 0; i < 6; i++) {
      const cx = 60 + i * 124;
      const cy = CANVAS_H - 115 - (i % 2) * 28;
      const sway = Math.sin(t * 1.8 + i) * 6;
      ctx.strokeStyle = water.accent;
      ctx.globalAlpha = 0.48;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 48);
      ctx.quadraticCurveTo(cx + sway, cy + 16, cx + sway * 1.6, cy - 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawUnderwaterShadows(t) {
    for (let i = 0; i < state.shadows.length; i++) {
      const sh = state.shadows[i];
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.scale(sh.dir, 1);

      if (sh.isMythic) {
        const isColossal = Boolean(sh.isTeaseColossal);
        const auraR = sh.size * (isColossal ? 1.18 + Math.sin(t * 7) * 0.08 : 0.92);
        const aura = ctx.createRadialGradient(0, 0, 14, 0, 0, auraR);
        if (isColossal) {
          aura.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
          aura.addColorStop(0.48, 'rgba(34, 211, 238, 0.52)');
          aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          aura.addColorStop(0, state.surgeActive ? 'rgba(254, 240, 138, 0.5)' : 'rgba(244, 114, 182, 0.36)');
          aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, auraR, 0, Math.PI * 2);
        ctx.fill();

        const mythicImg = sh.mythicSprite ? getLoadedSprite(sh.mythicSprite) : null;
        if (mythicImg) {
          const aspect = mythicImg.naturalWidth / Math.max(1, mythicImg.naturalHeight);
          const mh = sh.size * (isColossal ? 0.85 : 0.72);
          const mw = mh * aspect;
          ctx.globalAlpha = isColossal ? 0.58 : (state.surgeActive ? 0.34 : 0.22);
          ctx.shadowColor = isColossal ? '#22d3ee' : (state.surgeActive ? '#fde047' : '#f472b6');
          ctx.shadowBlur = isColossal ? 32 : 18;
          ctx.drawImage(mythicImg, -mw * 0.5, -mh * 0.5, mw, mh);
          ctx.shadowBlur = 0;
          ctx.restore();
          continue;
        }
      }

      const wag = Math.sin(t * (sh.isMythic ? 3.2 : 6.4) + sh.phase) * (sh.size * 0.12);
      ctx.globalAlpha = sh.isTeaseColossal ? 0.82 : (sh.isMythic && state.surgeActive ? 0.62 : sh.alpha);
      ctx.fillStyle = sh.isTeaseColossal ? '#082f49' : (sh.isMythic ? '#0f172a' : '#021226');
      if (sh.isTeaseColossal) {
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 24;
      }

      // Silhouette body
      ctx.beginPath();
      ctx.ellipse(0, 0, sh.size * 0.56, sh.size * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tail
      ctx.beginPath();
      ctx.moveTo(-sh.size * 0.48, 0);
      ctx.lineTo(-sh.size * 0.85, -sh.size * 0.24 + wag);
      ctx.lineTo(-sh.size * 0.72, wag * 0.4);
      ctx.lineTo(-sh.size * 0.85, sh.size * 0.24 + wag);
      ctx.closePath();
      ctx.fill();
      // Dorsal
      ctx.beginPath();
      ctx.moveTo(-sh.size * 0.1, -sh.size * 0.2);
      ctx.lineTo(sh.size * 0.08, -sh.size * 0.48);
      ctx.lineTo(sh.size * 0.22, -sh.size * 0.18);
      ctx.closePath();
      ctx.fill();

      if (sh.isMythic) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = sh.isTeaseColossal ? '#fef08a' : (state.surgeActive ? '#fde047' : '#f472b6');
        ctx.beginPath();
        ctx.arc(sh.size * 0.34, -sh.size * 0.05, sh.isTeaseColossal ? 7 : 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawBubbles() {
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < state.bubbles.length; i++) {
      const b = state.bubbles[i];
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBoatAndFisher(rod, t) {
    const bobY = Math.sin(t * 2.6) * 5.5;
    const tilt = Math.sin(t * 2.1) * 0.035 + (state.phase === 'REELING' ? 0.045 : 0);

    ctx.save();
    ctx.translate(BOAT_X, BOAT_Y + bobY);
    ctx.rotate(tilt);

    // Water wake glow under hull
    ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 108, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Golden Speedboat Hull
    const hullGrad = ctx.createLinearGradient(0, -18, 0, 24);
    hullGrad.addColorStop(0, '#fde047');
    hullGrad.addColorStop(0.55, '#f59e0b');
    hullGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(-98, -10);
    ctx.lineTo(86, -16);
    ctx.quadraticCurveTo(116, -12, 92, 18);
    ctx.lineTo(-84, 18);
    ctx.quadraticCurveTo(-104, 10, -98, -10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Racing stripe & windshield
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-86, -2, 168, 7);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(26, -15);
    ctx.lineTo(54, -40);
    ctx.lineTo(74, -15);
    ctx.closePath();
    ctx.fill();

    // Blocky Roblox-style Fisher
    // Legs
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(-20, -40, 14, 26);
    ctx.fillRect(-2, -40, 14, 26);
    // Torso (life vest)
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-22, -76, 38, 38);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-10, -76, 14, 38);
    // Head
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(-17, -106, 28, 28);
    // Eyes
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-1, -96, 4, 5);
    ctx.fillRect(6, -96, 4, 5);
    // Angler Cap
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(-20, -116, 36, 12);
    ctx.fillRect(-4, -108, 28, 5);
    // Casting Arm
    ctx.fillStyle = '#fde68a';
    ctx.save();
    ctx.translate(10, -68);
    ctx.rotate(-0.35 - state.rodBend * 0.28);
    ctx.fillRect(0, -6, 30, 12);

    // Fishing Rod with realistic dynamic bend
    const tipLocalX = 112;
    const tipLocalY = -58 + state.rodBend * 52;
    ctx.strokeStyle = rod.shaftColor;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.shadowColor = rod.glow;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.quadraticCurveTo(72, -44 + state.rodBend * 14, tipLocalX, tipLocalY);
    ctx.stroke();

    // Glowing rod tip
    ctx.fillStyle = rod.tipColor;
    ctx.beginPath();
    ctx.arc(tipLocalX, tipLocalY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Exact world-space rod tip coordinates independent of camera zoom/shake
    const a2 = -0.35 - state.rodBend * 0.28;
    const rx1 = tipLocalX * Math.cos(a2) - tipLocalY * Math.sin(a2) + 10;
    const ry1 = tipLocalX * Math.sin(a2) + tipLocalY * Math.cos(a2) - 68;
    const tipCanvasX = rx1 * Math.cos(tilt) - ry1 * Math.sin(tilt) + BOAT_X;
    const tipCanvasY = rx1 * Math.sin(tilt) + ry1 * Math.cos(tilt) + (BOAT_Y + bobY);

    ctx.restore();
    ctx.restore();

    return { x: tipCanvasX, y: tipCanvasY };
  }

  function drawFishingLineAndBobber(rodTip, t) {
    if (state.phase === 'IDLE' || state.phase === 'CASTING' || state.phase === 'REVEAL') return;

    ctx.save();
    if (state.snapLineTimer > 0) {
      // Recoiling snapped line
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(rodTip.x, rodTip.y);
      ctx.quadraticCurveTo(rodTip.x + 60, rodTip.y + 50, rodTip.x + 110, rodTip.y + Math.sin(t * 40) * 35);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (state.phase === 'RECOVER' || state.phase === 'LEAPING') {
      ctx.restore();
      return;
    }

    // Fishing line from rod tip to bobber
    const lineDanger = state.phase === 'REELING' && !state.reelInZone;
    ctx.strokeStyle = lineDanger ? '#ef4444' : (state.phase === 'REELING' ? '#fef08a' : 'rgba(241, 245, 249, 0.85)');
    ctx.lineWidth = lineDanger ? 3.5 : 2.2;
    if (lineDanger) {
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 12;
    }
    ctx.beginPath();
    ctx.moveTo(rodTip.x, rodTip.y);
    const midX = (rodTip.x + state.bobberX) * 0.5;
    const sag = state.phase === 'REELING' ? -6 : (state.phase === 'WAITING' ? 28 : 10);
    const midY = (rodTip.y + state.bobberY) * 0.5 + sag;
    ctx.quadraticCurveTo(midX, midY, state.bobberX, state.bobberY);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Red-White Classic Bobber
    ctx.translate(state.bobberX, state.bobberY);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, 0, 12, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawRipples() {
    ctx.save();
    for (let i = 0; i < state.ripples.length; i++) {
      const rp = state.ripples[i];
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = rp.alpha;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLeapingFish(t) {
    if (state.phase !== 'LEAPING' || !state.lastCatch) return;
    const p = clamp(state.leapT, 0, 1);
    const lx = lerp(state.leapStartX, 360, p);
    const ly = lerp(WATERLINE_Y + 30, 395, Math.sin(p * Math.PI * 0.72)) - Math.sin(p * Math.PI) * 120;
    const sc = lerp(0.75, 1.85, Math.min(1, p * 1.3));
    drawFishIllustration(ctx, state.lastCatch.fish, {
      x: lx, y: ly, scale: sc, mutation: state.lastCatch.mutation, time: t, showGlow: true,
    });
  }

  function drawEditPreviewFish(t) {
    if (currentMode !== 'edit' || state.editLeapT < 0) return;
    const p = clamp(state.editLeapT, 0, 1);
    const mega = getFishById('mythic_megalodon');
    const lx = lerp(290, 520, p);
    const ly = WATERLINE_Y + 25 - Math.sin(p * Math.PI) * 240;
    drawFishIllustration(ctx, mega, {
      x: lx, y: ly, scale: 1.55, mutation: MUTATIONS[2], time: t, showGlow: true,
    });
  }

  function drawParticles() {
    ctx.save();
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCoins() {
    ctx.save();
    for (let i = 0; i < state.coins.length; i++) {
      const c = state.coins[i];
      const w = Math.max(3, Math.abs(Math.cos(c.spin)) * c.r);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, w, c.r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.ellipse(c.x - w * 0.2, c.y - c.r * 0.2, w * 0.35, c.r * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRoundedRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawPhaseOverlays(rod, t) {
    if (currentMode === 'edit' || state.modalOpen) return;

    // 1. IDLE Instant Hook Prompt (<1s frictionless entry)
    if (state.phase === 'IDLE') {
      const pulse = 1 + Math.sin(t * 4.6) * 0.055;
      ctx.save();
      ctx.translate(360, 680);
      ctx.scale(pulse, pulse);

      // Expanding thumb ripple behind prompt
      const rip = (t * 0.9) % 1;
      ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - rip) * 0.55})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 170 + rip * 65, 42 + rip * 26, 0, 0, Math.PI * 2);
      ctx.stroke();

      drawRoundedRect(ctx, -182, -38, 364, 76, 38);
      const grad = ctx.createLinearGradient(0, -38, 0, 38);
      grad.addColorStop(0, 'rgba(14, 165, 233, 0.92)');
      grad.addColorStop(1, 'rgba(3, 105, 161, 0.94)');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fef08a';
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 30px Inter, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 8;
      ctx.fillText('HOLD TO CAST! 🎣', 0, 1);
      ctx.restore();
      return;
    }

    // 2. CASTING Power Bar with GOLD PERFECT ZONE
    if (state.phase === 'CASTING') {
      const bx = 110;
      const by = 665;
      const bw = 500;
      const bh = 44;

      ctx.save();
      ctx.fillStyle = 'rgba(4, 16, 36, 0.88)';
      drawRoundedRect(ctx, bx - 16, by - 46, bw + 32, bh + 66, 22);
      ctx.fill();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.font = '900 18px Inter, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RELEASE IN GOLD FOR PERFECT CAST (+40% LUCK!)', 360, by - 18);

      // Track
      drawRoundedRect(ctx, bx, by, bw, bh, 22);
      ctx.fillStyle = '#0f294a';
      ctx.fill();

      // Gold Perfect Zone highlight
      const px1 = bx + bw * PERFECT_LO;
      const pw = bw * (PERFECT_HI - PERFECT_LO);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.fillRect(px1, by + 3, pw, bh - 6);

      // Power Fill
      const fillW = Math.max(16, bw * state.castPower);
      const inGold = state.castPower >= PERFECT_LO && state.castPower <= PERFECT_HI;
      const fg = ctx.createLinearGradient(bx, by, bx + bw, by);
      fg.addColorStop(0, '#38bdf8');
      fg.addColorStop(0.75, '#34d399');
      fg.addColorStop(1, '#facc15');
      drawRoundedRect(ctx, bx, by, fillW, bh, 22);
      ctx.fillStyle = inGold ? '#fef08a' : fg;
      ctx.fill();

      // Pointer indicator
      const curX = bx + bw * state.castPower;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(curX - 4, by - 6, 8, bh + 12);

      ctx.strokeStyle = inGold ? '#fef08a' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, bx, by, bw, bh, 22);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 3. WAITING Suspense Pill
    if (state.phase === 'WAITING') {
      ctx.save();
      drawRoundedRect(ctx, 215, 652, 290, 50, 25);
      ctx.fillStyle = 'rgba(4, 18, 38, 0.76)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      const dots = '.'.repeat((Math.floor(t * 3) % 3) + 1);
      ctx.fillStyle = '#bae6fd';
      ctx.font = '900 20px Inter, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('WAITING FOR BITE' + dots, 360, 678);
      ctx.restore();
      return;
    }

    // 4. BITE Dramatic Alert & 1.2s Shrinking Ring
    if (state.phase === 'BITE') {
      const frac = clamp(state.biteTimer / BITE_WINDOW, 0, 1);
      const pulse = 1 + Math.sin(t * 28) * 0.06;

      // Reaction Ring around Bobber
      ctx.save();
      ctx.strokeStyle = frac < 0.35 ? '#ef4444' : '#fef08a';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(state.bobberX, state.bobberY, 54, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
      ctx.restore();

      // Giant BITE Banner
      ctx.save();
      ctx.translate(360, 665);
      ctx.scale(pulse, pulse);
      drawRoundedRect(ctx, -238, -46, 476, 92, 26);
      const bg = ctx.createLinearGradient(0, -46, 0, 46);
      bg.addColorStop(0, '#f59e0b');
      bg.addColorStop(1, '#dc2626');
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 34px Inter, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('❗❗ BITE! TAP TO HOOK!', 0, -4);
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 16px Inter, -apple-system, sans-serif';
      ctx.fillText(`${state.biteTimer.toFixed(1)}s LEFT!`, 0, 27);
      ctx.restore();
      return;
    }

    // 5. HIGH-TENSION SKILL REEL MINIGAME BAR
    if (state.phase === 'REELING') {
      const rar = RARITIES[state.hookedFish.rarity];
      const trackX = 60;
      const trackW = 600;
      const trackY = 858;
      const trackH = 68;

      ctx.save();
      // Glass Backplate
      drawRoundedRect(ctx, 34, 754, 652, 232, 28);
      ctx.fillStyle = 'rgba(4, 15, 32, 0.90)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = state.reelInZone ? '#34d399' : '#ef4444';
      ctx.stroke();

      // Header Status
      ctx.font = '900 22px Inter, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = rar.color;
      const headerTxt = rar.order >= 5
        ? '⚠️ MYTHIC ON THE LINE!'
        : (rar.order >= 3 ? `🔥 ${rar.label} CATCH FIGHTING!` : `🎣 REELING · ${rar.label}`);
      ctx.fillText(headerTxt, 60, 790);

      ctx.textAlign = 'right';
      ctx.fillStyle = state.reelInZone ? '#4ade80' : '#f87171';
      ctx.fillText(state.reelInZone ? 'LOCKED ON!' : 'LOSING LINE!', 660, 790);

      // Catch Progress Meter (0% -> 100%)
      const progY = 808;
      const progH = 26;
      drawRoundedRect(ctx, trackX, progY, trackW, progH, 13);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      const progFillW = Math.max(12, trackW * clamp(state.reelProgress, 0, 1));
      const pGrad = ctx.createLinearGradient(trackX, progY, trackX + trackW, progY);
      if (state.reelProgress < 0.25) {
        pGrad.addColorStop(0, '#ef4444');
        pGrad.addColorStop(1, '#f97316');
      } else {
        pGrad.addColorStop(0, '#10b981');
        pGrad.addColorStop(0.65, '#38bdf8');
        pGrad.addColorStop(1, '#fde047');
      }
      drawRoundedRect(ctx, trackX, progY, progFillW, progH, 13);
      ctx.fillStyle = pGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, trackX, progY, trackW, progH, 13);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 14px Inter, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`CATCH PROGRESS · ${Math.round(state.reelProgress * 100)}%`, 360, progY + progH * 0.5 + 1);

      // Main Tension Reel Track
      drawRoundedRect(ctx, trackX, trackY, trackW, trackH, 18);
      ctx.fillStyle = '#081b34';
      ctx.fill();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Player Catch Bar (glowing emerald-gold zone)
      const barW = rod.barWidth * trackW;
      const barX = trackX + (state.barPos - rod.barWidth * 0.5) * trackW;
      drawRoundedRect(ctx, barX, trackY + 5, barW, trackH - 10, 13);
      const barGrad = ctx.createLinearGradient(barX, trackY, barX, trackY + trackH);
      if (state.reelInZone) {
        barGrad.addColorStop(0, '#4ade80');
        barGrad.addColorStop(1, '#059669');
      } else {
        barGrad.addColorStop(0, '#fbbf24');
        barGrad.addColorStop(1, '#b45309');
      }
      ctx.fillStyle = barGrad;
      ctx.shadowColor = state.reelInZone ? '#22c55e' : '#f59e0b';
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Fish Marker icon darting inside bar
      const fishX = trackX + state.fishPos * trackW;
      const fishY = trackY + trackH * 0.5;
      ctx.save();
      ctx.translate(fishX, fishY);
      const fDir = state.fishVel >= 0 ? 1 : -1;
      ctx.scale(fDir, 1);
      ctx.fillStyle = rar.color;
      ctx.shadowColor = rar.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.ellipse(2, 0, 18, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(-26, -12);
      ctx.lineTo(-26, 12);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(10, -3, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 1-Thumb Instruction Strip
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '900 17px Inter, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOLD ANYWHERE = MOVE RIGHT ▶   ·   RELEASE = ◀ LEFT', 360, 956);
      ctx.restore();
    }
  }

  function drawFloatingTexts() {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < state.floatingTexts.length; i++) {
      const ft = state.floatingTexts[i];
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.font = `900 ${ft.size}px Inter, -apple-system, sans-serif`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(2, 10, 24, 0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  // ===== 720x1080 VIRAL TROPHY SHARE CARD =====
  function generateShareCardDataUrl(catchData) {
    if (typeof document === 'undefined' || !document.createElement) return '';
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1080;
    const g = c.getContext('2d');
    if (!g) return '';

    const fish = catchData ? catchData.fish : getFishById(cloudState.bestCatchFishId || 'mythic_megalodon');
    const weight = catchData ? catchData.weight : (cloudState.bestCatchWeight || 2450);
    const value = catchData ? catchData.value : (cloudState.bestCatchValue || 4400);
    const mutation = catchData
      ? catchData.mutation
      : (MUTATIONS.find(m => m.key === cloudState.bestCatchMutation) || null);
    const water = catchData ? catchData.water : getWaterDef(cloudState.activeWater);
    const rod = catchData ? catchData.rod : getEquippedRod();
    const rar = RARITIES[fish.rarity];

    // Deep Bioluminescent Background
    const bg = g.createLinearGradient(0, 0, 0, 1080);
    bg.addColorStop(0, '#071c36');
    bg.addColorStop(0.5, '#0b2c52');
    bg.addColorStop(1, '#030c1c');
    g.fillStyle = bg;
    g.fillRect(0, 0, 720, 1080);

    // Radiant Center Glow
    const glow = g.createRadialGradient(360, 420, 30, 360, 420, 360);
    glow.addColorStop(0, rar.color + '66');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, 720, 1080);

    // Gold Frame
    g.strokeStyle = '#fbbf24';
    g.lineWidth = 8;
    drawRoundedRect(g, 24, 24, 672, 1032, 34);
    g.stroke();

    // Header Title
    g.fillStyle = '#fef08a';
    g.font = '900 44px Inter, -apple-system, sans-serif';
    g.textAlign = 'center';
    g.fillText(rar.order >= 5 ? '🌟 MYTHIC CATCH! 🌟' : `${rar.label} CATCH!`, 360, 102);

    g.fillStyle = '#7dd3fc';
    g.font = '800 22px Inter, -apple-system, sans-serif';
    g.fillText(`${water.icon} ${water.name.toUpperCase()} · ${rod.name.toUpperCase()}`, 360, 146);

    // Fish Portrait Showcase
    drawFishIllustration(g, fish, {
      x: 360, y: 410, scale: 2.55, mutation, time: 1.2, showGlow: true,
    });

    // Species Name
    g.fillStyle = '#ffffff';
    g.font = '900 54px Inter, -apple-system, sans-serif';
    g.fillText(fish.name, 360, 650);

    // Mutation Badge
    if (mutation) {
      drawRoundedRect(g, 190, 682, 340, 52, 26);
      g.fillStyle = mutation.color;
      g.fill();
      g.fillStyle = '#0f172a';
      g.font = '900 24px Inter, -apple-system, sans-serif';
      g.fillText(mutation.label, 360, 716);
    }

    // Weight & Value Boxes
    drawRoundedRect(g, 74, 768, 270, 130, 22);
    g.fillStyle = 'rgba(5, 18, 38, 0.85)';
    g.fill();
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = '#94a3b8';
    g.font = '900 18px Inter, -apple-system, sans-serif';
    g.fillText('WEIGHT', 209, 808);
    g.fillStyle = '#ffffff';
    g.font = '900 42px Inter, -apple-system, sans-serif';
    g.fillText(formatWeight(weight), 209, 864);

    drawRoundedRect(g, 376, 768, 270, 130, 22);
    g.fillStyle = 'rgba(42, 26, 6, 0.72)';
    g.fill();
    g.strokeStyle = '#fbbf24';
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = '#fde68a';
    g.font = '900 18px Inter, -apple-system, sans-serif';
    g.fillText('VALUE', 511, 808);
    g.fillStyle = '#fde047';
    g.font = '900 42px Inter, -apple-system, sans-serif';
    g.fillText(formatMoney(value), 511, 864);

    // Footer Branding
    g.fillStyle = '#bae6fd';
    g.font = '900 28px Inter, -apple-system, sans-serif';
    g.fillText('ABYSS FISCH: MYTHIC CATCH', 360, 976);
    g.fillStyle = '#64748b';
    g.font = '800 18px Inter, -apple-system, sans-serif';
    g.fillText(`BESTIARY ${getBestiaryCount()}/24 · CAN YOU BEAT THIS CATCH?`, 360, 1014);

    try {
      return c.toDataURL('image/png');
    } catch (_) {
      return '';
    }
  }

  async function triggerShare(catchData, statusEl) {
    SFX.unlock();
    SFX.click();
    const dataUrl = generateShareCardDataUrl(catchData);
    const name = catchData ? catchData.fish.name : (cloudState.bestCatchName || 'Mythic Catch');
    const val = catchData ? catchData.value : cloudState.bestCatchValue;
    const wt = catchData ? catchData.weight : cloudState.bestCatchWeight;
    let shared = false;
    try {
      if (typeof lib !== 'undefined' && typeof lib.share === 'function') {
        await lib.share?.({
          title: `ABYSS FISCH · ${name} (${formatMoney(val)})!`.slice(0, 48),
          text: `I reeled in a ${formatWeight(wt)} ${name} worth ${formatMoney(val)} in ABYSS FISCH: MYTHIC CATCH!`,
          image: dataUrl,
        });
        shared = true;
      }
    } catch (_) {
      if (statusEl) statusEl.textContent = 'SHARE CANCELLED';
      return;
    }

    if (shared) {
      if (statusEl) statusEl.textContent = '✓ TROPHY CARD SHARED!';
      hapticSuccess();
      return;
    }

    if (ui && ui.sharePreviewImg && ui.shareOverlay && dataUrl) {
      ui.sharePreviewImg.src = dataUrl;
      ui.shareOverlay.classList.remove('hidden');
    }
  }

  // ===== HUD, SHOP, BESTIARY & LEADERBOARD UI =====
  function updateSurgeHud() {
    if (!ui || !ui.surgeBanner) return;
    if (state.surgeActive) {
      ui.surgeBanner.classList.remove('hidden');
      ui.surgeTimer.textContent = Math.max(1, Math.ceil(state.surgeTimer)) + 's';
    } else {
      ui.surgeBanner.classList.add('hidden');
    }
  }

  function updateHudUI(bumpCash) {
    if (!ui) return;
    const rod = getEquippedRod();
    const bait = getActiveBaitDef();
    const water = getWaterDef(cloudState.activeWater);
    const streakMeta = getStreakMeta(state.catchStreak);

    if (bumpCash) {
      punchCashPill(1.26);
    }
    const shownCash = Math.round(state.displayCash);
    if (ui.cashVal) {
      ui.cashVal.textContent = formatMoney(shownCash);
      state.lastRenderedCash = shownCash;
    }

    if (ui.streakBadge) {
      if (streakMeta.label) {
        ui.streakBadge.textContent = streakMeta.label;
        ui.streakBadge.className = 'streak-badge' + (streakMeta.tierClass ? ' ' + streakMeta.tierClass : '');
        ui.streakBadge.classList.remove('hidden');
      } else {
        ui.streakBadge.classList.add('hidden');
      }
    }

    ui.rodPill.textContent = `${rod.icon} ${rod.name}`;
    if (bait) {
      ui.baitPill.textContent = `${bait.icon} ${bait.name} ×${cloudState.baits[bait.id]}`;
      ui.baitPill.classList.remove('hidden');
    } else {
      ui.baitPill.classList.add('hidden');
    }
    ui.recordPill.textContent = `🏆 BEST CATCH: ${formatMoney(cloudState.bestCatchValue)}`;
    ui.bestiaryCount.textContent = `${getBestiaryCount()}/${FISH_CATALOG.length}`;
    ui.waterTag.textContent = `${water.icon} ${water.name.toUpperCase()}`;
    ui.muteIcon.textContent = cloudState.soundOn ? '🔊' : '🔇';

    // Dim bottom dock during active reel minigame
    if (state.phase === 'REELING' || state.phase === 'BITE') {
      ui.hudBottom.classList.add('reeling-dim');
    } else {
      ui.hudBottom.classList.remove('reeling-dim');
    }

    // Rod Dock status + notification dot
    const nextRod = RODS[cloudState.rodIdx + 1];
    if (nextRod) {
      ui.rodDockSub.textContent = `Next: ${formatMoney(nextRod.cost)}`;
      ui.rodNotifyDot.classList.toggle('hidden', cloudState.cash < nextRod.cost);
    } else {
      ui.rodDockSub.textContent = 'MAX ROD!';
      ui.rodNotifyDot.classList.add('hidden');
    }

    // Bait Dock status
    const totalBaits = (cloudState.baits.worm || 0) + (cloudState.baits.shrimp || 0) + (cloudState.baits.chum || 0);
    ui.baitDockSub.textContent = totalBaits > 0 ? `${totalBaits} casts left` : 'From $60';
    ui.baitNotifyDot.classList.toggle('hidden', !(totalBaits === 0 && cloudState.cash >= BAITS[0].cost));

    renderWaterDock();
    updateSurgeHud();
    updateQuestHud();
  }

  function renderWaterDock() {
    if (!ui || !ui.waterDock || typeof document === 'undefined') return;
    ui.waterDock.innerHTML = '';
    for (let i = 0; i < WATERS.length; i++) {
      const w = WATERS[i];
      const unlocked = cloudState.unlockedWaters.indexOf(w.id) !== -1;
      const isActive = cloudState.activeWater === w.id;
      const canUnlock = !unlocked && cloudState.cash >= w.unlockCost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'water-btn' + (isActive ? ' active' : (canUnlock ? ' can-unlock' : (!unlocked ? ' locked' : '')));
      btn.innerHTML =
        `<span class="wb-ico">${w.icon}</span>` +
        `<span class="wb-name">${w.shortName}</span>` +
        `<span class="wb-sub">${isActive ? 'ACTIVE' : (unlocked ? 'TRAVEL' : '🔒 ' + formatMoney(w.unlockCost))}</span>`;

      btn.addEventListener('click', e => {
        e.stopPropagation();
        selectOrUnlockWater(w.id);
      });
      ui.waterDock.appendChild(btn);
    }
  }

  function selectOrUnlockWater(waterId) {
    if (state.phase === 'REELING' || state.phase === 'BITE') return false;
    const w = getWaterDef(waterId);
    SFX.unlock();
    const unlocked = cloudState.unlockedWaters.indexOf(w.id) !== -1;
    if (!unlocked) {
      if (cloudState.cash < w.unlockCost) {
        hapticError();
        showToast(`Need ${formatMoney(w.unlockCost)} to unlock ${w.name}!`, 'danger');
        return false;
      }
      cloudState.cash -= w.unlockCost;
      cloudState.unlockedWaters.push(w.id);
      SFX.upgrade();
      hapticSuccess();
      showToast(`${w.icon} UNLOCKED ${w.name.toUpperCase()}!`, 'gold');
    } else {
      SFX.click();
      hapticLight();
    }

    cloudState.activeWater = w.id;
    state.phase = 'IDLE';
    spawnUnderwaterShadows();
    saveCloudState();
    updateHudUI();
    return true;
  }

  function buyOrEquipRod(idx) {
    const rod = RODS[idx];
    if (!rod) return false;
    SFX.unlock();
    if (idx <= cloudState.rodIdx) {
      SFX.click();
      return true;
    }
    if (cloudState.cash < rod.cost) {
      hapticError();
      return false;
    }
    cloudState.cash -= rod.cost;
    cloudState.rodIdx = idx;
    SFX.upgrade();
    hapticSuccess();
    showToast(`${rod.icon} EQUIPPED ${rod.name.toUpperCase()}!`, 'gold');
    saveCloudState();
    updateHudUI();
    renderRodsModal();
    return true;
  }

  function buyBaitPack(baitId) {
    const bait = BAITS.find(b => b.id === baitId);
    if (!bait) return false;
    SFX.unlock();
    if (cloudState.cash < bait.cost) {
      hapticError();
      return false;
    }
    cloudState.cash -= bait.cost;
    cloudState.baits[bait.id] = (cloudState.baits[bait.id] || 0) + bait.pack;
    cloudState.activeBait = bait.id;
    SFX.upgrade();
    hapticMedium();
    showToast(`${bait.icon} +${bait.pack} ${bait.name} Equipped!`, 'info');
    saveCloudState();
    updateHudUI();
    renderBaitsModal();
    return true;
  }

  function toggleBaitEquip(baitId) {
    if ((cloudState.baits[baitId] || 0) <= 0) return;
    SFX.unlock();
    SFX.click();
    cloudState.activeBait = cloudState.activeBait === baitId ? null : baitId;
    saveCloudState();
    updateHudUI();
    renderBaitsModal();
  }

  function renderRodsModal() {
    if (!ui || !ui.rodsList) return;
    ui.rodsCashSub.textContent = `Cash: ${formatMoney(cloudState.cash)}`;
    ui.rodsList.innerHTML = '';
    for (let i = 0; i < RODS.length; i++) {
      const r = RODS[i];
      const owned = i <= cloudState.rodIdx;
      const equipped = i === cloudState.rodIdx;
      const canBuy = !owned && cloudState.cash >= r.cost;

      const row = document.createElement('div');
      row.className = 'shop-item' + (equipped ? ' equipped' : (canBuy ? ' affordable' : ''));
      row.innerHTML =
        `<div class="shop-item-left">` +
          `<div class="shop-swatch" style="background:${r.swatch}">${r.icon}</div>` +
          `<div class="shop-info">` +
            `<div class="shop-name">${r.name}</div>` +
            `<div class="shop-stats">Bar ${Math.round(r.barWidth * 100)}% · Control ${r.control}× · Luck ${r.luck}×${r.mutMult >= 3 ? ' · 🌟 Mutation Boost!' : ''}</div>` +
          `</div>` +
        `</div>` +
        `<div class="shop-action-col"></div>`;

      const act = row.querySelector('.shop-action-col');
      const btn = document.createElement('button');
      btn.type = 'button';
      if (equipped) {
        btn.className = 'item-btn active-tag';
        btn.textContent = '✓ EQUIPPED';
        btn.disabled = true;
      } else if (owned) {
        btn.className = 'item-btn active-tag';
        btn.textContent = 'UPGRADED';
        btn.disabled = true;
      } else {
        btn.className = 'item-btn buy';
        btn.textContent = formatMoney(r.cost);
        btn.disabled = !canBuy;
        btn.addEventListener('click', () => buyOrEquipRod(i));
      }
      act.appendChild(btn);
      ui.rodsList.appendChild(row);
    }
  }

  function renderBaitsModal() {
    if (!ui || !ui.baitsList) return;
    ui.baitsCashSub.textContent = `Cash: ${formatMoney(cloudState.cash)} · 5 casts per pack`;
    ui.baitsList.innerHTML = '';
    for (let i = 0; i < BAITS.length; i++) {
      const b = BAITS[i];
      const qty = cloudState.baits[b.id] || 0;
      const isEq = cloudState.activeBait === b.id && qty > 0;
      const canBuy = cloudState.cash >= b.cost;

      const row = document.createElement('div');
      row.className = 'shop-item' + (isEq ? ' equipped' : (canBuy ? ' affordable' : ''));
      row.innerHTML =
        `<div class="shop-item-left">` +
          `<div class="shop-swatch" style="background:${b.swatch}">${b.icon}</div>` +
          `<div class="shop-info">` +
            `<div class="shop-name">${b.name} ${qty > 0 ? `<span class="bait-qty">(×${qty})</span>` : ''}</div>` +
            `<div class="shop-stats">${b.desc}</div>` +
          `</div>` +
        `</div>` +
        `<div class="shop-action-col"></div>`;

      const act = row.querySelector('.shop-action-col');
      const buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.className = 'item-btn buy';
      buyBtn.textContent = `+5 · ${formatMoney(b.cost)}`;
      buyBtn.disabled = !canBuy;
      buyBtn.addEventListener('click', () => buyBaitPack(b.id));
      act.appendChild(buyBtn);

      if (qty > 0) {
        const eqBtn = document.createElement('button');
        eqBtn.type = 'button';
        eqBtn.className = isEq ? 'item-btn active-tag' : 'item-btn equip';
        eqBtn.textContent = isEq ? '✓ ACTIVE' : 'EQUIP';
        eqBtn.addEventListener('click', () => toggleBaitEquip(b.id));
        act.appendChild(eqBtn);
      }

      ui.baitsList.appendChild(row);
    }
  }

  function renderBestiaryModal() {
    if (!ui || !ui.bestiaryGrid) return;
    const count = getBestiaryCount();
    ui.bestiarySub.textContent = `Discovered ${count} / ${FISH_CATALOG.length} Species`;

    ui.milestoneBar.innerHTML = '';
    for (let i = 0; i < BESTIARY_MILESTONES.length; i++) {
      const ms = BESTIARY_MILESTONES[i];
      const done = count >= ms.count;
      const chip = document.createElement('div');
      chip.className = 'mile-chip' + (done ? ' done' : '');
      chip.textContent = `${ms.count}/24 · ${done ? '✓' : formatMoney(ms.bonus)}`;
      ui.milestoneBar.appendChild(chip);
    }

    ui.bestiaryGrid.innerHTML = '';
    for (let i = 0; i < FISH_CATALOG.length; i++) {
      const f = FISH_CATALOG[i];
      const rec = cloudState.bestiary[f.id];
      const rar = RARITIES[f.rarity];
      const card = document.createElement('div');
      card.className = 'best-card' + (rec ? (' found b-' + f.rarity) : '');

      const thumb = document.createElement('div');
      thumb.className = 'best-thumb';
      if (rec) {
        const loadedImg = f.spriteId ? getLoadedSprite(f.spriteId) : null;
        if (loadedImg) {
          const im = document.createElement('img');
          im.crossOrigin = 'anonymous';
          im.src = loadedImg.src;
          im.alt = f.name;
          thumb.appendChild(im);
        } else {
          const mini = document.createElement('canvas');
          mini.width = 112;
          mini.height = 66;
          const mc = mini.getContext('2d');
          if (mc) {
            drawFishIllustration(mc, f, { x: 56, y: 34, scale: 0.48, time: 0.4, showGlow: false });
          }
          thumb.appendChild(mini);
        }
      } else {
        const q = document.createElement('span');
        q.className = 'best-unknown';
        q.textContent = '?';
        thumb.appendChild(q);
      }

      const nameEl = document.createElement('div');
      nameEl.className = 'best-name';
      nameEl.textContent = rec ? f.name : '???';

      const rarEl = document.createElement('div');
      rarEl.className = 'best-rarity';
      rarEl.style.color = rar.color;
      rarEl.textContent = `${getWaterDef(f.water).icon} ${rar.label}`;

      const metaEl = document.createElement('div');
      metaEl.className = 'best-meta';
      if (rec) {
        const mutBadge = rec.bestMutation ? (' · ' + rec.bestMutation.toUpperCase()) : '';
        metaEl.textContent = `${formatWeight(rec.bestWeight)}${mutBadge}`;
      } else {
        metaEl.textContent = 'Undiscovered';
      }

      card.appendChild(thumb);
      card.appendChild(nameEl);
      card.appendChild(rarEl);
      card.appendChild(metaEl);
      ui.bestiaryGrid.appendChild(card);
    }
  }

  function renderLeaderboardModal() {
    if (!ui || !ui.lbList) return;
    ui.lbSub.textContent = `Global Top 5 · Your Best: ${formatMoney(cloudState.bestCatchValue)}`;
    ui.lbShareStatus.textContent = '';
    ui.lbList.innerHTML = '';

    const entries = state.globalLeaderboard;
    if (!entries || entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'lb-empty';
      empty.textContent = cloudState.bestCatchValue > 0
        ? `Your Biggest Catch: ${formatMoney(cloudState.bestCatchValue)}! Catch bigger Mythics to claim #1!`
        : 'Land your first catch to post on the Global Top 5 Leaderboard!';
      ui.lbList.appendChild(empty);
      return;
    }

    const medals = ['🥇', '🥈', '🥉', '#4', '#5'];
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const name = e.playerName || e.username || e.name || ('Angler ' + (i + 1));
      const score = Number(e.score ?? e.value ?? 0);
      const row = document.createElement('div');
      row.className = 'lb-row' + (i === 0 ? ' rank-1' : '');
      row.innerHTML =
        `<span class="lb-rank"><span>${medals[i] || ('#' + (i + 1))}</span><span>${String(name).slice(0, 20)}</span></span>` +
        `<span class="lb-score">${formatMoney(score)}</span>`;
      ui.lbList.appendChild(row);
    }
  }

  function openModal(name) {
    if (state.phase === 'REELING' || state.phase === 'BITE') return;
    closeAllModals();
    SFX.unlock();
    SFX.click();
    state.modalOpen = name;
    if (name === 'rods') {
      renderRodsModal();
      ui.rodsOverlay.classList.remove('hidden');
    } else if (name === 'baits') {
      renderBaitsModal();
      ui.baitsOverlay.classList.remove('hidden');
    } else if (name === 'bestiary') {
      renderBestiaryModal();
      ui.bestiaryOverlay.classList.remove('hidden');
    } else if (name === 'leaderboard') {
      renderLeaderboardModal();
      ui.leaderboardOverlay.classList.remove('hidden');
      refreshGlobalLeaderboard().then(renderLeaderboardModal);
    }
  }

  function closeAllModals() {
    if (!ui) return;
    ui.rodsOverlay.classList.add('hidden');
    ui.baitsOverlay.classList.add('hidden');
    ui.bestiaryOverlay.classList.add('hidden');
    ui.leaderboardOverlay.classList.add('hidden');
    ui.shareOverlay.classList.add('hidden');
    if (state.modalOpen !== 'catch' && state.modalOpen !== 'chest' && state.modalOpen !== 'nearMiss') {
      state.modalOpen = null;
    }
  }

  // ===== CLOUD PERSISTENCE & LEADERBOARD =====
  async function loadCloudAndLeaderboard() {
    try {
      const res = await lib.getUserGameState?.();
      const d = res?.state && typeof res.state === 'object' ? res.state : (res && typeof res === 'object' ? res : null);
      if (d) {
        if (typeof d.cash === 'number') cloudState.cash = Math.max(0, Math.floor(d.cash));
        if (typeof d.bestCatchValue === 'number') cloudState.bestCatchValue = Math.max(0, Math.floor(d.bestCatchValue));
        if (typeof d.bestCatchName === 'string') cloudState.bestCatchName = d.bestCatchName;
        if (typeof d.bestCatchFishId === 'string') cloudState.bestCatchFishId = d.bestCatchFishId;
        if (typeof d.bestCatchWeight === 'number') cloudState.bestCatchWeight = d.bestCatchWeight;
        if (typeof d.bestCatchMutation === 'string') cloudState.bestCatchMutation = d.bestCatchMutation;
        if (typeof d.totalCaught === 'number') cloudState.totalCaught = Math.max(0, Math.floor(d.totalCaught));
        if (typeof d.rodIdx === 'number') cloudState.rodIdx = clamp(Math.floor(d.rodIdx), 0, RODS.length - 1);
        if (Array.isArray(d.unlockedWaters) && d.unlockedWaters.length > 0) {
          cloudState.unlockedWaters = d.unlockedWaters.filter(id => WATERS.some(w => w.id === id));
          if (cloudState.unlockedWaters.indexOf('reef') === -1) cloudState.unlockedWaters.unshift('reef');
        }
        if (typeof d.activeWater === 'string' && cloudState.unlockedWaters.indexOf(d.activeWater) !== -1) {
          cloudState.activeWater = d.activeWater;
        }
        if (d.baits && typeof d.baits === 'object') {
          cloudState.baits.worm = Math.max(0, Math.floor(Number(d.baits.worm) || 0));
          cloudState.baits.shrimp = Math.max(0, Math.floor(Number(d.baits.shrimp) || 0));
          cloudState.baits.chum = Math.max(0, Math.floor(Number(d.baits.chum) || 0));
        }
        if (typeof d.activeBait === 'string' && (cloudState.baits[d.activeBait] || 0) > 0) {
          cloudState.activeBait = d.activeBait;
        }
        if (d.bestiary && typeof d.bestiary === 'object') {
          cloudState.bestiary = Object.assign(Object.create(null), d.bestiary);
        }
        if (Array.isArray(d.claimedMilestones)) {
          cloudState.claimedMilestones = d.claimedMilestones.slice();
        }
        if (typeof d.soundOn === 'boolean') cloudState.soundOn = d.soundOn;
        if (typeof d.hadMythicTease === 'boolean') cloudState.hadMythicTease = d.hadMythicTease;
        if (typeof d.questIdx === 'number') cloudState.questIdx = Math.max(0, Math.floor(d.questIdx)) % MICRO_QUESTS.length;
        if (typeof d.questProgress === 'number') cloudState.questProgress = Math.max(0, Math.floor(d.questProgress));
      }
    } catch (_) {}

    const cfg = getCfg();
    if (cloudState.totalCaught === 0 && cloudState.cash < cfg.startingCash) {
      cloudState.cash = Math.floor(cfg.startingCash);
    }

    state.displayCash = cloudState.cash;
    state.hadMythicTease = Boolean(cloudState.hadMythicTease);

    await refreshGlobalLeaderboard();
    spawnUnderwaterShadows();
    updateHudUI();
    syncBgmPlayback();
  }

  function saveCloudState() {
    try {
      lib.saveUserGameState?.({
        cash: cloudState.cash,
        bestCatchValue: cloudState.bestCatchValue,
        bestCatchName: cloudState.bestCatchName,
        bestCatchFishId: cloudState.bestCatchFishId,
        bestCatchWeight: cloudState.bestCatchWeight,
        bestCatchMutation: cloudState.bestCatchMutation,
        totalCaught: cloudState.totalCaught,
        rodIdx: cloudState.rodIdx,
        unlockedWaters: cloudState.unlockedWaters,
        activeWater: cloudState.activeWater,
        baits: cloudState.baits,
        activeBait: cloudState.activeBait,
        bestiary: Object.assign({}, cloudState.bestiary),
        claimedMilestones: cloudState.claimedMilestones,
        soundOn: cloudState.soundOn,
        hadMythicTease: cloudState.hadMythicTease,
        questIdx: cloudState.questIdx,
        questProgress: cloudState.questProgress,
      });
    } catch (_) {}
  }

  async function submitBestCatchToLeaderboard(val) {
    const score = Math.round(val);
    if (score <= 0) return;
    try {
      await lib.addPlayerScoreToLeaderboard?.(score);
    } catch (_) {}
    await refreshGlobalLeaderboard();
  }

  async function refreshGlobalLeaderboard() {
    try {
      const res = await lib.getTopNEntriesFromLeaderboard?.(5);
      const entries = Array.isArray(res) ? res : (Array.isArray(res?.entries) ? res.entries : []);
      state.globalLeaderboard = entries.slice(0, 5);
    } catch (_) {}
  }

  // ===== INPUT BINDINGS =====
  function handlePressDown() {
    SFX.unlock();
    if (state.modalOpen || currentMode === 'edit') return;
    state.pointerDown = true;
    if (state.phase === 'IDLE') {
      startCastCharge();
    } else if (state.phase === 'BITE') {
      attemptHookSet();
    }
  }

  function handlePressUp() {
    state.pointerDown = false;
    if (state.phase === 'CASTING') {
      releaseCast();
    }
  }

  function bindInputEvents() {
    const unlockGesture = e => {
      if (e && e.target && ui.muteBtn && (e.target === ui.muteBtn || ui.muteBtn.contains(e.target))) return;
      SFX.unlock();
    };
    window.addEventListener('pointerdown', unlockGesture, { passive: true });
    window.addEventListener('keydown', unlockGesture, { passive: true });
    document.addEventListener('visibilitychange', () => SFX.syncVisibility());

    ui.canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      handlePressDown();
      try { ui.canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    const onUp = () => handlePressUp();
    ui.canvas.addEventListener('pointerup', onUp);
    ui.canvas.addEventListener('pointercancel', onUp);
    window.addEventListener('pointerup', onUp);

    window.addEventListener('keydown', e => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (state.modalOpen === 'catch') {
          dismissCatchModal();
          return;
        }
        if (state.modalOpen === 'nearMiss') {
          dismissNearMissModal();
          return;
        }
        if (state.modalOpen === 'chest') {
          if (state.chestSpin.settled) dismissChestModal();
          return;
        }
        if (!state.spaceDown) {
          state.spaceDown = true;
          handlePressDown();
        }
      }
    });

    window.addEventListener('keyup', e => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp') {
        state.spaceDown = false;
        handlePressUp();
      }
    });

    // Top HUD & Bottom Shop buttons
    ui.bestiaryBtn.addEventListener('click', e => { e.stopPropagation(); openModal('bestiary'); });
    ui.leaderboardBtn.addEventListener('click', e => { e.stopPropagation(); openModal('leaderboard'); });
    ui.openRodsBtn.addEventListener('click', e => { e.stopPropagation(); openModal('rods'); });
    ui.openBaitsBtn.addEventListener('click', e => { e.stopPropagation(); openModal('baits'); });

    ui.muteBtn.addEventListener('click', e => {
      e.stopPropagation();
      cloudState.soundOn = !cloudState.soundOn;
      SFX.setSoundEnabled(cloudState.soundOn);
      updateHudUI();
      saveCloudState();
      if (cloudState.soundOn) SFX.click();
    });

    // Catch Modal buttons
    ui.castAgainBtn.addEventListener('click', () => {
      SFX.unlock();
      SFX.click();
      hapticLight();
      dismissCatchModal();
    });
    ui.catchOverlay.addEventListener('click', e => {
      if (e.target === ui.catchOverlay) dismissCatchModal();
    });
    ui.catchShareBtn.addEventListener('click', () => triggerShare(state.lastCatch, ui.catchShareStatus));

    // Close Modal buttons + backdrop tap
    ui.closeRodsBtn.addEventListener('click', closeAllModals);
    ui.closeBaitsBtn.addEventListener('click', closeAllModals);
    ui.closeBestiaryBtn.addEventListener('click', closeAllModals);
    ui.closeLeaderboardBtn.addEventListener('click', closeAllModals);
    [ui.rodsOverlay, ui.baitsOverlay, ui.bestiaryOverlay, ui.leaderboardOverlay].forEach(ov => {
      if (ov) ov.addEventListener('click', e => { if (e.target === ov) closeAllModals(); });
    });
    ui.lbShareBtn.addEventListener('click', () => triggerShare(null, ui.lbShareStatus));

    const closeShare = () => {
      SFX.click();
      ui.shareOverlay.classList.add('hidden');
    };
    ui.closeShareBtn.addEventListener('click', closeShare);
    ui.closeShareDoneBtn.addEventListener('click', closeShare);

    // Near-Miss Hook Card buttons
    if (ui.nearMissUpgradeBtn) {
      ui.nearMissUpgradeBtn.addEventListener('click', () => {
        SFX.unlock();
        hapticMedium();
        const targetIdx = state.lastNearMiss ? state.lastNearMiss.nextRodIdx : Math.min(cloudState.rodIdx + 1, RODS.length - 1);
        const targetRod = RODS[targetIdx];
        dismissNearMissModal();
        if (targetRod && targetIdx > cloudState.rodIdx && cloudState.cash >= targetRod.cost) {
          buyOrEquipRod(targetIdx);
        } else {
          openModal('rods');
        }
      });
    }
    if (ui.nearMissRetryBtn) {
      ui.nearMissRetryBtn.addEventListener('click', () => {
        SFX.unlock();
        SFX.click();
        hapticLight();
        dismissNearMissModal();
      });
    }
    if (ui.nearMissOverlay) {
      ui.nearMissOverlay.addEventListener('click', e => {
        if (e.target === ui.nearMissOverlay) dismissNearMissModal();
      });
    }

    // Sunken Treasure Chest Roulette buttons
    if (ui.chestCollectBtn) {
      ui.chestCollectBtn.addEventListener('click', () => {
        SFX.unlock();
        SFX.click();
        hapticLight();
        dismissChestModal();
      });
    }
    if (ui.chestOverlay) {
      ui.chestOverlay.addEventListener('click', e => {
        if (e.target === ui.chestOverlay && state.chestSpin.settled) dismissChestModal();
      });
    }
  }

  // ===== FRAME LOOP =====
  let lastTs = 0;
  function frame(ts) {
    const rawDt = lastTs ? (ts - lastTs) / 1000 : 1 / 60;
    lastTs = ts;
    stepSimulation(rawDt);
    render();
    requestAnimationFrame(frame);
  }

  // ===== DOM MOUNT & ASTROCADE ENTRYPOINT =====
  function bindDOM() {
    ui = {
      canvas: document.getElementById('gameCanvas'),
      cashPill: document.getElementById('cashPill'),
      cashVal: document.getElementById('cashVal'),
      streakBadge: document.getElementById('streakBadge'),
      rodPill: document.getElementById('rodPill'),
      baitPill: document.getElementById('baitPill'),
      recordPill: document.getElementById('recordPill'),
      bestiaryBtn: document.getElementById('bestiaryBtn'),
      bestiaryCount: document.getElementById('bestiaryCount'),
      leaderboardBtn: document.getElementById('leaderboardBtn'),
      muteBtn: document.getElementById('muteBtn'),
      muteIcon: document.getElementById('muteIcon'),
      waterTag: document.getElementById('waterTag'),
      questBar: document.getElementById('questBar'),
      questFill: document.getElementById('questFill'),
      questText: document.getElementById('questText'),
      questProg: document.getElementById('questProg'),
      serverTicker: document.getElementById('serverTicker'),
      tickerText: document.getElementById('tickerText'),
      surgeBanner: document.getElementById('surgeBanner'),
      surgeText: document.getElementById('surgeText'),
      surgeTimer: document.getElementById('surgeTimer'),
      mythicAlertBanner: document.getElementById('mythicAlertBanner'),
      toastStack: document.getElementById('toastStack'),
      hudBottom: document.getElementById('hudBottom'),
      waterDock: document.getElementById('waterDock'),
      openRodsBtn: document.getElementById('openRodsBtn'),
      rodDockSub: document.getElementById('rodDockSub'),
      rodNotifyDot: document.getElementById('rodNotifyDot'),
      openBaitsBtn: document.getElementById('openBaitsBtn'),
      baitDockSub: document.getElementById('baitDockSub'),
      baitNotifyDot: document.getElementById('baitNotifyDot'),
      catchOverlay: document.getElementById('catchOverlay'),
      catchCard: document.getElementById('catchCard'),
      catchRarityPill: document.getElementById('catchRarityPill'),
      catchMutationPill: document.getElementById('catchMutationPill'),
      catchDiscoveryPill: document.getElementById('catchDiscoveryPill'),
      catchFishCanvas: document.getElementById('catchFishCanvas'),
      catchName: document.getElementById('catchName'),
      catchSub: document.getElementById('catchSub'),
      catchWeight: document.getElementById('catchWeight'),
      catchValue: document.getElementById('catchValue'),
      catchRecordBanner: document.getElementById('catchRecordBanner'),
      catchChestBanner: document.getElementById('catchChestBanner'),
      castAgainBtn: document.getElementById('castAgainBtn'),
      catchShareBtn: document.getElementById('catchShareBtn'),
      catchShareStatus: document.getElementById('catchShareStatus'),
      rodsOverlay: document.getElementById('rodsOverlay'),
      rodsCashSub: document.getElementById('rodsCashSub'),
      rodsList: document.getElementById('rodsList'),
      closeRodsBtn: document.getElementById('closeRodsBtn'),
      baitsOverlay: document.getElementById('baitsOverlay'),
      baitsCashSub: document.getElementById('baitsCashSub'),
      baitsList: document.getElementById('baitsList'),
      closeBaitsBtn: document.getElementById('closeBaitsBtn'),
      bestiaryOverlay: document.getElementById('bestiaryOverlay'),
      bestiarySub: document.getElementById('bestiarySub'),
      milestoneBar: document.getElementById('milestoneBar'),
      bestiaryGrid: document.getElementById('bestiaryGrid'),
      closeBestiaryBtn: document.getElementById('closeBestiaryBtn'),
      leaderboardOverlay: document.getElementById('leaderboardOverlay'),
      lbSub: document.getElementById('lbSub'),
      lbList: document.getElementById('lbList'),
      lbShareBtn: document.getElementById('lbShareBtn'),
      lbShareStatus: document.getElementById('lbShareStatus'),
      closeLeaderboardBtn: document.getElementById('closeLeaderboardBtn'),
      shareOverlay: document.getElementById('shareOverlay'),
      sharePreviewImg: document.getElementById('sharePreviewImg'),
      closeShareBtn: document.getElementById('closeShareBtn'),
      closeShareDoneBtn: document.getElementById('closeShareDoneBtn'),
      nearMissOverlay: document.getElementById('nearMissOverlay'),
      nearMissCard: document.getElementById('nearMissCard'),
      nearMissCanvas: document.getElementById('nearMissCanvas'),
      nearMissTitle: document.getElementById('nearMissTitle'),
      nearMissMeterFill: document.getElementById('nearMissMeterFill'),
      nearMissMeterLbl: document.getElementById('nearMissMeterLbl'),
      nearMissUpgradeBtn: document.getElementById('nearMissUpgradeBtn'),
      nearMissRetryBtn: document.getElementById('nearMissRetryBtn'),
      chestOverlay: document.getElementById('chestOverlay'),
      chestCard: document.getElementById('chestCard'),
      chestBadge: document.getElementById('chestBadge'),
      chestTitle: document.getElementById('chestTitle'),
      rouletteTrack: document.getElementById('rouletteTrack'),
      chestRewardBox: document.getElementById('chestRewardBox'),
      chestRewardIco: document.getElementById('chestRewardIco'),
      chestRewardName: document.getElementById('chestRewardName'),
      chestRewardSub: document.getElementById('chestRewardSub'),
      chestCollectBtn: document.getElementById('chestCollectBtn'),
    };

    dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
    if (ui.canvas) {
      ui.canvas.width = Math.round(CANVAS_W * dpr);
      ui.canvas.height = Math.round(CANVAS_H * dpr);
      ctx = ui.canvas.getContext('2d');
    }
    if (ui.catchFishCanvas) {
      catchCtx = ui.catchFishCanvas.getContext('2d');
    }
    if (ui.nearMissCanvas) {
      nearMissCtx = ui.nearMissCanvas.getContext('2d');
    }
  }

  async function run(mode) {
    currentMode = mode === 'edit' ? 'edit' : 'play';
    window.mode = currentMode;
    const cfg = getCfg();

    if (currentMode === 'edit') {
      try {
        lib.showGameParameters?.({
          name: 'ABYSS FISCH: MYTHIC CATCH',
          params: {
            'Reel Tension': {
              key: 'reelTension',
              type: 'slider',
              min: 0.5,
              max: 1.8,
              step: 0.05,
              onChange: val => { cfg.reelTension = clamp(Number(val) || 1.0, 0.5, 1.8); },
            },
            'Bite Speed': {
              key: 'biteSpeed',
              type: 'slider',
              min: 0.5,
              max: 2.0,
              step: 0.1,
              onChange: val => { cfg.biteSpeed = clamp(Number(val) || 1.0, 0.5, 2.0); },
            },
            'Mythic Luck': {
              key: 'mythicLuck',
              type: 'slider',
              min: 0.5,
              max: 4.0,
              step: 0.1,
              onChange: val => { cfg.mythicLuck = clamp(Number(val) || 1.0, 0.5, 4.0); },
            },
            'Starting Cash ($)': {
              key: 'startingCash',
              type: 'slider',
              min: 0,
              max: 10000,
              step: 100,
              onChange: val => {
                cfg.startingCash = Math.max(0, Math.round(Number(val) || 0));
                if (cloudState.totalCaught === 0) {
                  cloudState.cash = cfg.startingCash;
                  state.displayCash = cloudState.cash;
                  updateHudUI();
                }
              },
            },
          },
        });
      } catch (_) {}
    }

    if (typeof document !== 'undefined' && document.body) {
      let editBanner = document.getElementById('astrocadeEditBanner');
      if (currentMode === 'edit') {
        if (!editBanner) {
          editBanner = document.createElement('div');
          editBanner.id = 'astrocadeEditBanner';
          editBanner.textContent = 'EDIT MODE · TUNE TENSION, BITE SPEED, MYTHIC LUCK & CASH';
          document.body.appendChild(editBanner);
        }
      } else if (editBanner) {
        editBanner.remove();
      }
    }

    if (!booted) {
      booted = true;
      bindDOM();
      preloadAstrocadeAssets();
      bindInputEvents();
      spawnUnderwaterShadows();
      updateHudUI();
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(frame);
      }
      await loadCloudAndLeaderboard();
    } else {
      updateHudUI();
    }
  }

  window.run = run;
  window.__abyssFischSim = {
    state,
    cloudState,
    FISH_CATALOG,
    WATERS,
    RODS,
    BAITS,
    MICRO_QUESTS,
    CHEST_REWARDS,
    stepSimulation,
    render,
    startCastCharge,
    releaseCast,
    attemptHookSet,
    dismissCatchModal,
    dismissNearMissModal,
    dismissChestModal,
    openSunkenChest,
    getStreakMeta,
    broadcastServerTicker,
    buyOrEquipRod,
    buyBaitPack,
    selectOrUnlockWater,
    generateShareCardDataUrl,
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => { if (!booted && typeof lib === 'undefined') run('play'); }, 50);
      });
    } else {
      setTimeout(() => { if (!booted && typeof lib === 'undefined') run('play'); }, 50);
    }
  }
})();
