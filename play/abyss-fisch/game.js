(() => {
  'use strict';

  const THREE = window.THREE;

  // ===== CONSTANTS & CONFIG =====
  const PERFECT_LO = 0.78;
  const PERFECT_HI = 0.92;
  const BITE_WINDOW = 1.25;
  const SURGE_INTERVAL = 45;
  const SURGE_DURATION = 18;
  const CHEST_BONUS_CHANCE = 0.12;
  const ROULETTE_TILE_PITCH = 152;

  const BOAT_BASE_X = -1.95;
  const BOAT_BASE_Z = 5.65;

  const DEFAULT_CONFIG = {
    reelTension: 1.0,
    biteSpeed: 1.0,
    mythicLuck: 1.0,
    startingCash: 0,
  };

  const RARITIES = {
    common: {
      key: 'common', label: 'COMMON', order: 0, color: '#64748b', hex: 0x94a3b8,
      weight: 46, speedMin: 0.24, speedMax: 0.42, holdMin: 0.95, holdMax: 1.65,
      fillRate: 0.28, drainRate: 0.12, jukeChance: 0.0, thrash: 0.0,
    },
    uncommon: {
      key: 'uncommon', label: 'UNCOMMON', order: 1, color: '#178d62', hex: 0x34d399,
      weight: 27, speedMin: 0.40, speedMax: 0.62, holdMin: 0.68, holdMax: 1.25,
      fillRate: 0.25, drainRate: 0.15, jukeChance: 0.12, thrash: 0.05,
    },
    rare: {
      key: 'rare', label: 'RARE', order: 2, color: '#0b8ba3', hex: 0x38bdf8,
      weight: 15, speedMin: 0.58, speedMax: 0.88, holdMin: 0.46, holdMax: 0.92,
      fillRate: 0.22, drainRate: 0.185, jukeChance: 0.24, thrash: 0.12,
    },
    epic: {
      key: 'epic', label: 'EPIC', order: 3, color: '#8b45c7', hex: 0xc084fc,
      weight: 7.5, speedMin: 0.78, speedMax: 1.18, holdMin: 0.34, holdMax: 0.72,
      fillRate: 0.195, drainRate: 0.225, jukeChance: 0.36, thrash: 0.24,
    },
    legendary: {
      key: 'legendary', label: 'LEGENDARY', order: 4, color: '#c98a14', hex: 0xfbbf24,
      weight: 3.2, speedMin: 0.96, speedMax: 1.44, holdMin: 0.25, holdMax: 0.56,
      fillRate: 0.175, drainRate: 0.265, jukeChance: 0.48, thrash: 0.38,
    },
    mythic: {
      key: 'mythic', label: 'MYTHIC', order: 5, color: '#c02685', hex: 0xf472b6,
      weight: 1.3, speedMin: 1.22, speedMax: 1.88, holdMin: 0.18, holdMax: 0.44,
      fillRate: 0.155, drainRate: 0.325, jukeChance: 0.62, thrash: 0.65,
    },
  };

  const MUTATIONS = [
    { key: 'celestial', label: 'CELESTIAL x30', short: 'CELESTIAL', mult: 30, baseChance: 0.004, cls: 'm-celestial', color: '#e879f9', hex: 0xf0abfc },
    { key: 'abyssal', label: 'ABYSSAL x12', short: 'ABYSSAL', mult: 12, baseChance: 0.015, cls: 'm-abyssal', color: '#06b6d4', hex: 0x22d3ee },
    { key: 'golden', label: 'GOLDEN x5', short: 'GOLDEN', mult: 5, baseChance: 0.045, cls: 'm-golden', color: '#d99a1e', hex: 0xfbbf24 },
    { key: 'shiny', label: 'SHINY x2', short: 'SHINY', mult: 2, baseChance: 0.11, cls: 'm-shiny', color: '#38bdf8', hex: 0xbae6fd },
  ];

  // Clean inline SVGs for UI (ZERO emojis anywhere!)
  const ICONS = {
    reef: '<svg viewBox="0 0 24 24" width="15" height="15"><circle cx="12" cy="8" r="3.2" fill="currentColor"/><path d="M3 16.5c2.2-1.6 4.4-1.6 6.6 0s4.4 1.6 6.6 0 3.2-1.2 4.8-.3M4 20c2-1.2 4-1.2 6 0s4 1.2 6 0 3-.9 4-.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    trench: '<svg viewBox="0 0 24 24" width="15" height="15"><path d="M12 3c4 0 7 2.8 7 6.5 0 1.4-1 2.2-2.2 2.2H7.2C6 11.7 5 10.9 5 9.5 5 5.8 8 3 12 3z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 12v6.5M12 12v8M15.5 12v6.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    caldera: '<svg viewBox="0 0 24 24" width="15" height="15"><path d="M3 19l6-11h6l6 11H3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 8c0-2 1-3 2-4 1 1 2 2 2 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    abyss: '<svg viewBox="0 0 24 24" width="15" height="15"><path d="M12 3l2.2 6.2L20.5 12l-6.3 2.8L12 21l-2.2-6.2L3.5 12l6.3-2.8L12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    rod: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 20L17 4c2 0 3 1.5 3 3.5V16a3 3 0 0 1-6 0v-1.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="15.5" r="2" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>',
    bait: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M15 4v9.2a4.2 4.2 0 1 1-8.4 0v-1.2l2.6 1.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="15" cy="4" r="1.6" fill="currentColor"/></svg>',
    coin: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="9" fill="#e5b85c" stroke="#8e691e" stroke-width="1.8"/><path d="M12 7v10M14.6 9.5c0-1-1.1-1.6-2.6-1.6s-2.4.6-2.4 1.6 1 1.4 2.4 1.7 2.6.7 2.6 1.8-1.1 1.7-2.6 1.7-2.5-.6-2.5-1.7" fill="none" stroke="#6b4b0e" stroke-width="1.6" stroke-linecap="round"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M13 2L4.5 13.5H11L10 22l9.5-11.5H13z" fill="#c98a14"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 2.5l2.6 6.2 6.7.6-5.1 4.4 1.5 6.6L12 16.9 6.3 20.3l1.5-6.6-5.1-4.4 6.7-.6z" fill="#c02685"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24" width="19" height="19"><path d="M11 5L6 9H3v6h3l5 4V5z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24" width="19" height="19"><path d="M11 5L6 9H3v6h3l5 4V5z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  };

  const WATERS = [
    {
      id: 'reef', name: 'Sunny Reef', shortName: 'Reef', unlockCost: 0,
      ambientMythic: 'megalodon',
      sky: {
        zenith: 0x0b72d4, mid: 0x2ba8ea, horizon: 0xc2f0ff,
        sunColor: 0xfff8de, glowColor: 0xffe6a6, sunDir: [0.34, 0.28, -0.90],
        starIntensity: 0.0, cloudOpacity: 0.48, auroraMix: 0.0,
      },
      ocean: {
        shallow: 0x16cbd1, mid: 0x097db0, deep: 0x073b6b,
        foam: 0xf7fdff, spec: 0xfff8df, bioColor: 0x5ef2ea,
        waveAmp: 0.92, bioStrength: 0.06, sparkle: 1.45, fresnelTint: 0x8adfff,
      },
      light: {
        hemiSky: 0xdff6ff, hemiGround: 0x278796, hemiInt: 1.15,
        sunCol: 0xfff4d6, sunInt: 1.65, sunPos: [20, 32, -24],
        rimCol: 0x5eead4, rimInt: 0.52,
        fogCol: 0xbceaf7, fogDens: 0.0046, bgCol: 0x39b4e8,
        lanternInt: 0.25, exposure: 0.87, bloom: 0.28,
      },
    },
    {
      id: 'trench', name: 'Neon Trench', shortName: 'Trench', unlockCost: 600,
      ambientMythic: 'megalodon',
      sky: {
        zenith: 0x050a20, mid: 0x0f214f, horizon: 0x166380,
        sunColor: 0xbef5ff, glowColor: 0x38d8f0, sunDir: [-0.26, 0.28, -0.92],
        starIntensity: 0.72, cloudOpacity: 0.16, auroraMix: 0.62,
      },
      ocean: {
        shallow: 0x078094, mid: 0x092452, deep: 0x03091f,
        foam: 0x8ef9ff, spec: 0x7ef3ff, bioColor: 0x22e3f5,
        waveAmp: 1.05, bioStrength: 0.72, sparkle: 1.45, fresnelTint: 0x3bc8eb,
      },
      light: {
        hemiSky: 0x4db5e6, hemiGround: 0x0b1c3d, hemiInt: 0.90,
        sunCol: 0x99f6ff, sunInt: 1.25, sunPos: [-18, 28, -28],
        rimCol: 0xc084fc, rimInt: 0.78,
        fogCol: 0x0b2946, fogDens: 0.0068, bgCol: 0x091c38,
        lanternInt: 1.65, exposure: 0.88, bloom: 0.34,
      },
    },
    {
      id: 'caldera', name: 'Magma Caldera', shortName: 'Caldera', unlockCost: 4500,
      ambientMythic: 'megalodon',
      sky: {
        zenith: 0x1c0a14, mid: 0x5c1b1d, horizon: 0xe86b2c,
        sunColor: 0xffd078, glowColor: 0xff5a1f, sunDir: [0.16, 0.24, -0.95],
        starIntensity: 0.22, cloudOpacity: 0.34, auroraMix: 0.12,
      },
      ocean: {
        shallow: 0x7a2b14, mid: 0x281018, deep: 0x0f060c,
        foam: 0xffa654, spec: 0xffb85c, bioColor: 0xff5514,
        waveAmp: 1.12, bioStrength: 0.85, sparkle: 1.38, fresnelTint: 0xc95a2b,
      },
      light: {
        hemiSky: 0xffa468, hemiGround: 0x2e0f10, hemiInt: 0.92,
        sunCol: 0xffbe68, sunInt: 1.45, sunPos: [14, 24, -30],
        rimCol: 0xff5a22, rimInt: 0.85,
        fogCol: 0x451a17, fogDens: 0.0066, bgCol: 0x2d1012,
        lanternInt: 1.4, exposure: 0.87, bloom: 0.32,
      },
    },
    {
      id: 'abyss', name: 'Cosmic Abyss', shortName: 'Abyss', unlockCost: 28000,
      ambientMythic: 'kraken',
      sky: {
        zenith: 0x040314, mid: 0x130b38, horizon: 0x422082,
        sunColor: 0xfce7ff, glowColor: 0xd946ef, sunDir: [0.05, 0.32, -0.94],
        starIntensity: 1.15, cloudOpacity: 0.08, auroraMix: 0.95,
      },
      ocean: {
        shallow: 0x48228f, mid: 0x140c36, deep: 0x050314,
        foam: 0xe9b8ff, spec: 0xf5d0ff, bioColor: 0xd946ef,
        waveAmp: 0.86, bioStrength: 0.88, sparkle: 1.65, fresnelTint: 0x9b5de5,
      },
      light: {
        hemiSky: 0xb794f6, hemiGround: 0x14082e, hemiInt: 0.92,
        sunCol: 0xf5d0ff, sunInt: 1.32, sunPos: [6, 32, -28],
        rimCol: 0x38bdf8, rimInt: 0.85,
        fogCol: 0x1f1045, fogDens: 0.0062, bgCol: 0x0d0724,
        lanternInt: 1.75, exposure: 0.87, bloom: 0.34,
      },
    },
  ];

  const RODS = [
    {
      id: 'bamboo', name: 'Bamboo Rod', cost: 0,
      barWidth: 0.24, control: 1.0, luck: 1.0, fillMult: 1.0, resistMult: 1.0, mutMult: 1.0,
      shaftHex: 0xd6a042, tipHex: 0xfef08a, emissiveHex: 0x000000, emissiveInt: 0.0,
      swatch: 'linear-gradient(135deg, #d4a146, #8a5b15)',
    },
    {
      id: 'carbon', name: 'Carbon Caster', cost: 180,
      barWidth: 0.28, control: 1.15, luck: 1.35, fillMult: 1.12, resistMult: 1.15, mutMult: 1.15,
      shaftHex: 0x334155, tipHex: 0x38bdf8, emissiveHex: 0x0ea5e9, emissiveInt: 0.45,
      swatch: 'linear-gradient(135deg, #475569, #1e293b)',
    },
    {
      id: 'neon', name: 'Neon Harpoon', cost: 850,
      barWidth: 0.32, control: 1.3, luck: 1.85, fillMult: 1.26, resistMult: 1.32, mutMult: 1.35,
      shaftHex: 0x06b6d4, tipHex: 0x67e8f9, emissiveHex: 0x22d3ee, emissiveInt: 1.15,
      swatch: 'linear-gradient(135deg, #06b6d4, #1d4ed8)',
    },
    {
      id: 'magma', name: 'Magma Forged', cost: 3800,
      barWidth: 0.36, control: 1.45, luck: 2.6, fillMult: 1.42, resistMult: 1.52, mutMult: 1.65,
      shaftHex: 0x3f1810, tipHex: 0xfde047, emissiveHex: 0xff5a1f, emissiveInt: 1.35,
      swatch: 'linear-gradient(135deg, #ea580c, #7c2d12)',
    },
    {
      id: 'trident', name: 'Trident of Depths', cost: 18000,
      barWidth: 0.41, control: 1.6, luck: 3.8, fillMult: 1.62, resistMult: 1.78, mutMult: 2.1,
      shaftHex: 0xe5b84c, tipHex: 0x38bdf8, emissiveHex: 0x38bdf8, emissiveInt: 1.45,
      swatch: 'linear-gradient(135deg, #eab308, #0284c7)',
    },
    {
      id: 'celestial', name: 'Celestial God-Rod', cost: 85000,
      barWidth: 0.46, control: 1.8, luck: 5.5, fillMult: 1.88, resistMult: 2.12, mutMult: 3.2,
      shaftHex: 0xf472b6, tipHex: 0xfef08a, emissiveHex: 0xe879f9, emissiveInt: 1.65,
      swatch: 'linear-gradient(135deg, #ec4899, #8b5cf6, #38bdf8)',
    },
  ];

  const BAITS = [
    {
      id: 'worm', name: 'Glow Worm', cost: 60, pack: 5,
      desc: '+35% bite speed · +30% Rare luck',
      biteMult: 1.35, rareMult: 1.30, epicMult: 1.12, mythicMult: 1.08, weightMult: 1.0, mutMult: 1.05,
      swatch: 'linear-gradient(135deg, #178d62, #0d5c40)',
    },
    {
      id: 'shrimp', name: 'Star Shrimp', cost: 350, pack: 5,
      desc: '+80% Epic/Legendary luck · +25% weight',
      biteMult: 1.25, rareMult: 1.45, epicMult: 1.80, mythicMult: 1.35, weightMult: 1.25, mutMult: 1.25,
      swatch: 'linear-gradient(135deg, #e11d48, #9f1239)',
    },
    {
      id: 'chum', name: 'Mythic Chum', cost: 2000, pack: 5,
      desc: '+220% Mythic & Mutation luck',
      biteMult: 1.4, rareMult: 1.6, epicMult: 2.1, mythicMult: 3.2, weightMult: 1.35, mutMult: 3.2,
      swatch: 'linear-gradient(135deg, #c02685, #6366f1)',
    },
  ];

  const FISH_CATALOG = [
    // Sunny Reef (6)
    { id: 'sun_perch', name: 'Sun Perch', water: 'reef', rarity: 'common', baseVal: 24, wMin: 1.2, wMax: 4.5, style: 'perch', c1: '#f59e0b', c2: '#ea580c', fin: '#fef08a' },
    { id: 'coral_snapper', name: 'Coral Snapper', water: 'reef', rarity: 'common', baseVal: 36, wMin: 2.0, wMax: 7.5, style: 'perch', c1: '#fb7185', c2: '#be123c', fin: '#fecdd3' },
    { id: 'azure_clown', name: 'Azure Clownfish', water: 'reef', rarity: 'uncommon', baseVal: 66, wMin: 1.5, wMax: 5.4, style: 'clown', c1: '#38bdf8', c2: '#0369a1', fin: '#fef9c3' },
    { id: 'golden_manta', name: 'Golden Manta', water: 'reef', rarity: 'rare', baseVal: 155, wMin: 22, wMax: 68, style: 'manta', c1: '#eab308', c2: '#854d0e', fin: '#fef08a' },
    { id: 'tide_swordfish', name: 'Tide Swordfish', water: 'reef', rarity: 'epic', baseVal: 340, wMin: 55, wMax: 150, style: 'sword', c1: '#0ea5e9', c2: '#1e3a8a', fin: '#7dd3fc' },
    { id: 'reef_megalodon', name: 'Reef Megalodon', water: 'reef', rarity: 'mythic', baseVal: 1900, wMin: 950, wMax: 2450, style: 'megalodon', spriteId: 'fish_megalodon', c1: '#38bdf8', c2: '#0c4a6e', fin: '#fef08a' },

    // Neon Trench (6)
    { id: 'glow_lantern', name: 'Glow Lanternfish', water: 'trench', rarity: 'common', baseVal: 82, wMin: 2.2, wMax: 7.0, style: 'lantern', c1: '#22d3ee', c2: '#0e7490', fin: '#a5f3fc' },
    { id: 'cyan_barracuda', name: 'Cyan Barracuda', water: 'trench', rarity: 'common', baseVal: 118, wMin: 9.0, wMax: 26, style: 'barracuda', c1: '#06b6d4', c2: '#164e63', fin: '#67e8f9' },
    { id: 'electric_eel', name: 'Electric Eel', water: 'trench', rarity: 'uncommon', baseVal: 195, wMin: 14, wMax: 38, style: 'eel', c1: '#a3e635', c2: '#15803d', fin: '#fef08a' },
    { id: 'neon_marlin', name: 'Neon Marlin', water: 'trench', rarity: 'rare', baseVal: 390, wMin: 65, wMax: 175, style: 'sword', c1: '#e879f9', c2: '#4c1d95', fin: '#38bdf8' },
    { id: 'abyss_angler', name: 'Abyss Angler', water: 'trench', rarity: 'epic', baseVal: 840, wMin: 95, wMax: 280, style: 'angler', c1: '#6366f1', c2: '#1e1b4b', fin: '#22d3ee' },
    { id: 'mythic_megalodon', name: 'Mythic Megalodon', water: 'trench', rarity: 'mythic', baseVal: 4400, wMin: 1900, wMax: 4950, style: 'megalodon', spriteId: 'fish_megalodon', c1: '#22d3ee', c2: '#1e1b4b', fin: '#f472b6' },

    // Magma Caldera (6)
    { id: 'cinder_koi', name: 'Cinder Koi', water: 'caldera', rarity: 'common', baseVal: 285, wMin: 5.0, wMax: 15, style: 'koi', c1: '#fb923c', c2: '#9a3412', fin: '#fef08a' },
    { id: 'ember_ray', name: 'Ember Ray', water: 'caldera', rarity: 'uncommon', baseVal: 510, wMin: 26, wMax: 78, style: 'manta', c1: '#ef4444', c2: '#7f1d1d', fin: '#fbbf24' },
    { id: 'lava_hammerhead', name: 'Lava Hammerhead', water: 'caldera', rarity: 'rare', baseVal: 1080, wMin: 130, wMax: 360, style: 'hammerhead', c1: '#f97316', c2: '#451a03', fin: '#fde047' },
    { id: 'magma_shark', name: 'Magma Shark', water: 'caldera', rarity: 'epic', baseVal: 2350, wMin: 310, wMax: 820, style: 'shark', c1: '#dc2626', c2: '#2a0b12', fin: '#fbbf24' },
    { id: 'obsidian_wyrm', name: 'Obsidian Wyrm', water: 'caldera', rarity: 'legendary', baseVal: 5100, wMin: 720, wMax: 1850, style: 'wyrm', c1: '#9a3412', c2: '#18181b', fin: '#f97316' },
    { id: 'solar_megalodon', name: 'Solar Megalodon', water: 'caldera', rarity: 'mythic', baseVal: 13200, wMin: 3200, wMax: 7800, style: 'megalodon', spriteId: 'fish_megalodon', c1: '#fbbf24', c2: '#991b1b', fin: '#fef08a' },

    // Cosmic Abyss (6)
    { id: 'nebula_jelly', name: 'Nebula Jelly', water: 'abyss', rarity: 'common', baseVal: 960, wMin: 6.0, wMax: 19, style: 'jelly', c1: '#c084fc', c2: '#4c1d95', fin: '#38bdf8' },
    { id: 'astral_koi', name: 'Astral Koi', water: 'abyss', rarity: 'uncommon', baseVal: 1700, wMin: 16, wMax: 44, style: 'koi', c1: '#818cf8', c2: '#1e1b4b', fin: '#f472b6' },
    { id: 'comet_sailfish', name: 'Comet Sailfish', water: 'abyss', rarity: 'rare', baseVal: 3500, wMin: 140, wMax: 380, style: 'sword', c1: '#38bdf8', c2: '#312e81', fin: '#fde047' },
    { id: 'void_leviathan', name: 'Void Leviathan', water: 'abyss', rarity: 'epic', baseVal: 7800, wMin: 950, wMax: 2600, style: 'wyrm', c1: '#9333ea', c2: '#0f0724', fin: '#22d3ee' },
    { id: 'starlight_whale', name: 'Starlight Whale', water: 'abyss', rarity: 'legendary', baseVal: 18200, wMin: 4800, wMax: 12500, style: 'whale', c1: '#6366f1', c2: '#0f172a', fin: '#fef08a' },
    { id: 'galaxy_kraken', name: 'Galaxy Kraken', water: 'abyss', rarity: 'mythic', baseVal: 46000, wMin: 9500, wMax: 24000, style: 'kraken', spriteId: 'fish_kraken', c1: '#ec4899', c2: '#312e81', fin: '#38bdf8' },
  ];

  const BESTIARY_MILESTONES = [
    { count: 6, bonus: 500 },
    { count: 12, bonus: 3000 },
    { count: 18, bonus: 15000 },
    { count: 24, bonus: 75000 },
  ];

  const MICRO_QUESTS = [
    { id: 'gold_cast', label: 'Land a gold cast', target: 1 },
    { id: 'catch_2_row', label: 'Catch two in a row', target: 2 },
    { id: 'streak_3', label: 'Get a three-catch streak', target: 3 },
    { id: 'catch_rare', label: 'Land a rare fish', target: 1 },
    { id: 'catch_mutated', label: 'Catch a mutant', target: 1 },
  ];

  const CHEST_REWARDS = [
    { id: 'cash_220', type: 'cash', amount: 220, iconKey: 'coin', label: '+$220 CASH', sub: 'Instant maritime treasury bonus', tier: 't-cash', weight: 32, mythicWeight: 12 },
    { id: 'worm_4', type: 'bait', baitId: 'worm', amount: 4, iconKey: 'bait', label: 'GLOW WORMS x4', sub: '+35% Bite Speed & Rare Luck', tier: 't-bait', weight: 24, mythicWeight: 8 },
    { id: 'shrimp_3', type: 'bait', baitId: 'shrimp', amount: 3, iconKey: 'bait', label: 'STAR SHRIMP x3', sub: '+80% Epic & Legendary Luck', tier: 't-bait', weight: 20, mythicWeight: 24 },
    { id: 'surge_2x', type: 'surge', amount: 1, iconKey: 'bolt', label: 'ABYSSAL SURGE 2x', sub: 'Immediate 18s 2x Mythic Luck', tier: 't-surge', weight: 16, mythicWeight: 22 },
    { id: 'chum_3', type: 'bait', baitId: 'chum', amount: 3, iconKey: 'star', label: 'MYTHIC CHUM x3', sub: '+220% Mythic & Mutation Luck', tier: 't-jackpot', weight: 5, mythicWeight: 20 },
    { id: 'jackpot_1000', type: 'cash', amount: 1000, iconKey: 'coin', label: '$1,000 JACKPOT', sub: 'Legendary Sunken Treasury Payday', tier: 't-jackpot', weight: 3, mythicWeight: 14 },
  ];

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
  const STREAK_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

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
  let fxCtx = null;
  let catchCtx = null;
  let nearMissCtx = null;
  let viewW = 720;
  let viewH = 1280;
  let fxDpr = 1;

  // ===== UTILITIES =====
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function randRange(lo, hi) { return lo + Math.random() * (hi - lo); }
  function formatMoney(n) { return '$' + Math.floor(Math.max(0, n)).toLocaleString(); }
  function formatWeight(kg) {
    if (kg >= 1000) return (kg / 1000).toFixed(2) + 't';
    if (kg >= 100) return Math.round(kg).toLocaleString() + ' kg';
    return kg.toFixed(1) + ' kg';
  }
  function getWaterDef(id) { return WATERS.find(w => w.id === id) || WATERS[0]; }
  function getEquippedRod() { return RODS[clamp(cloudState.rodIdx, 0, RODS.length - 1)] || RODS[0]; }
  function getActiveBaitDef() {
    if (!cloudState.activeBait || (cloudState.baits[cloudState.activeBait] || 0) <= 0) return null;
    return BAITS.find(b => b.id === cloudState.activeBait) || null;
  }
  function getFishById(id) { return FISH_CATALOG.find(f => f.id === id) || FISH_CATALOG[0]; }
  function getBestiaryCount() {
    let n = 0;
    for (let i = 0; i < FISH_CATALOG.length; i++) {
      if (cloudState.bestiary[FISH_CATALOG[i].id]) n++;
    }
    return n;
  }
  function getCfg() {
    const cfg = window.gameConfig || (window.gameConfig = Object.assign({}, DEFAULT_CONFIG));
    if (typeof cfg.reelTension !== 'number') cfg.reelTension = DEFAULT_CONFIG.reelTension;
    if (typeof cfg.biteSpeed !== 'number') cfg.biteSpeed = DEFAULT_CONFIG.biteSpeed;
    if (typeof cfg.mythicLuck !== 'number') cfg.mythicLuck = DEFAULT_CONFIG.mythicLuck;
    if (typeof cfg.startingCash !== 'number') cfg.startingCash = DEFAULT_CONFIG.startingCash;
    return cfg;
  }

  // ===== SHARED 3D OCEAN WAVE FUNCTION (MATCHES GLSL VERTEX SHADER) =====
  function sampleWaveHeight(x, z, t, amp) {
    const a = amp || 1.0;
    const w1 = Math.sin(x * 0.28 + z * 0.16 + t * 1.45) * 0.24;
    const w2 = Math.sin(x * -0.19 + z * 0.34 + t * 1.85 + 1.3) * 0.16;
    const w3 = Math.sin(x * 0.52 + z * -0.44 + t * 2.40 + 2.7) * 0.08;
    const w4 = Math.cos(x * 0.85 + z * 0.72 - t * 2.95) * 0.045;
    return (w1 + w2 + w3 + w4) * a;
  }

  function sampleWaveSlope(x, z, t, amp) {
    const e = 0.28;
    const hx = (sampleWaveHeight(x + e, z, t, amp) - sampleWaveHeight(x - e, z, t, amp)) / (2 * e);
    const hz = (sampleWaveHeight(x, z + e, t, amp) - sampleWaveHeight(x, z - e, t, amp)) / (2 * e);
    return { dx: hx, dz: hz };
  }

  // ===== ASTROCADE CDN ASSETS (bgm_fisch, sfx_catch, sfx_jackpot + optional trophy sprites) =====
  const AUDIO_IDS = ['bgm_fisch', 'sfx_catch', 'sfx_jackpot'];
  const SPRITE_IDS = ['fish_megalodon', 'fish_kraken'];
  const cdnAudio = Object.create(null);
  const sprites = Object.create(null);
  let assetsInitialized = false;
  let audioUnlocked = false;

  function getAstrocadeAssetUrl(id) {
    try { return lib.getAsset(id)?.url || null; } catch (_) { return null; }
  }

  function getLoadedSprite(id) {
    const entry = sprites[id];
    if (!entry || !entry.loaded) return null;
    return entry.img && entry.img.complete && entry.img.naturalWidth > 0 ? entry.img : null;
  }

  function syncBgmPlayback() {
    const bgm = cdnAudio.bgm_fisch;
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
      img.onload = () => { if (img.naturalWidth > 0 && img.naturalHeight > 0) entry.loaded = true; };
      img.onerror = () => { entry.loaded = false; };
      img.src = url;
      sprites[id] = entry;
    }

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
        const onReady = () => { entry.ready = true; syncBgmPlayback(); };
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

  // ===== BARE ASTROCADE HAPTICS (STRICT COMPLIANCE) =====
  function hapticLight() { try { lib.haptics.play('light'); } catch (_) {} }
  function hapticMedium() { try { lib.haptics.play('medium'); } catch (_) {} }
  function hapticHeavy() { try { lib.haptics.play('heavy'); } catch (_) {} }

  // ===== HYBRID CDN + PROCEDURAL WEB AUDIO SFX =====
  const SFX = (() => {
    let ac = null;
    let lastCoinMs = 0;
    let lastReelMs = 0;
    let lastCreakMs = 0;

    function ensure() {
      if (!cloudState.soundOn || document.hidden) return null;
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { ac = new AC(); } catch (_) { return null; }
      }
      if (ac.state === 'suspended') {
        try { ac.resume().catch(() => {}); } catch (_) {}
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
          for (let i = 0; i < notes.length; i++) tone(notes[i], 0.2, 'triangle', 0.13, notes[i] * 1.03, i * 0.055);
          noise(0.25, 0.14, 1050, 0);
        }
        if (isBigJackpot) {
          setTimeout(() => {
            if (!playCdnSfx('sfx_jackpot', 0.72)) {
              const notes = [659.25, 783.99, 1046.5, 1318.51, 1567.98];
              for (let i = 0; i < notes.length; i++) tone(notes[i], 0.18, 'triangle', 0.13, notes[i] * 1.04, i * 0.045);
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
        for (let i = 0; i < chord.length; i++) tone(chord[i], 0.28, 'sawtooth', 0.09, chord[i] * 1.05, i * 0.05);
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

    // Cast & 3D Bobber Coordinates
    castPower: 0,
    castDir: 1,
    castPerfect: false,
    flightT: 0,
    bobberStart: { x: -1.1, y: 2.3, z: 3.1 },
    bobberTarget: { x: 2.2, y: 0, z: -2.4 },
    bobberPos: { x: 2.2, y: 0, z: -2.4 },
    bobberVisible: false,
    bobberDip: 0,
    rodBend: 0,
    rodSwing: 0,

    // Bite & Recover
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

    // Streak, Dynamic Camera Tension & Heartbeat
    catchStreak: 0,
    camZoom: 1.0,
    heartbeatTimer: 0,
    heartbeatFlash: 0,

    // Scripted Cast #3 Mythic Tease & Near-Miss Hook
    hadMythicTease: false,
    isMythicTeaseCast: false,
    lastNearMiss: null,

    // Cash Pill Roll & Pop
    displayCash: 0,
    lastRenderedCash: -1,
    cashPopTimer: 0,

    // Micro-Quest & Sunken Chest Roulette
    questCompleteFlash: 0,
    pendingChest: null,
    chestSpin: {
      active: false, elapsed: 0, duration: 1.5, items: [],
      targetIdx: 22, lastTickIdx: 0, settleJitter: 0,
      settled: false, reward: null, isMythic: false,
    },

    // Leap Climax & Catch Result
    leapT: 0,
    leapFrozen: false,
    leapStart: { x: 2.2, y: -0.6, z: -2.4 },
    lastCatch: null,
    coinStep: 0,

    // Abyssal Surge Mini-Event
    surgeActive: false,
    surgeTimer: 0,
    surgeCooldown: SURGE_INTERVAL,
    lightningAlpha: 0,

    // Floating 2D Callouts & World Ripples/Spray
    floatingTexts: [],
    snapLineTimer: 0,

    // Demo & Stats
    globalLeaderboard: [],
    hudAccum: 0,
    fpsAvg: 60,
  };

  // ===== 3D ENGINE REFERENCES =====
  const gfx = {
    webglOk: false,
    renderer: null,
    scene: null,
    camera: null,
    post: null,
    envRT: null,
    skyMesh: null,
    skyMat: null,
    oceanMesh: null,
    oceanMat: null,
    hemi: null,
    sun: null,
    rim: null,
    lanternLight: null,
    boatGroup: null,
    boatWakeRing: null,
    anglerUpper: null,
    anglerArmR: null,
    anglerArmL: null,
    anglerScarf: null,
    rodRoot: null,
    rodSegments: [],
    rodTipAnchor: null,
    rodTierDecor: null,
    rodMaterials: null,
    lineSegments: [],
    lineInst: null,
    bobberGroup: null,
    bobberBeaconMat: null,
    biomeGroups: Object.create(null),
    biomeAnimators: Object.create(null),
    swimFish: [],
    bossShadow: null,
    activeFish3D: null,
    activeFishHost: null,
    ripples3D: [],
    spray3D: [],
    sprayInst: null,
    coins3D: [],
    coinInst: null,
    tmpV1: null,
    tmpV2: null,
    tmpV3: null,
    tmpQ: null,
    tmpUp: null,
    tmpM4: null,
    tmpScl: null,
    tmpEuler: null,
    tmpCol: null,
  };

  const BLOOM_SCALE = 0.35;
  const MAX_DPR = 1.5;
  const perfGuard = { warmup: 10, accumMs: 0, frames: 0, tripped: false };
  const hudCache = Object.create(null);

  let GEO = null;
  let MAT = null;

  // ===== PROCEDURAL CANVAS PBR TEXTURES =====
  function makeCanvasTex(w, h, drawFn, isData, maxAniso) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    drawFn(g, w, h);
    const tex = new THREE.CanvasTexture(c);
    if (!isData) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(maxAniso || 4, 8);
    tex.needsUpdate = true;
    return tex;
  }

  function createWoodDeckPBR(maxAniso) {
    const map = makeCanvasTex(512, 512, (g, W, H) => {
      g.fillStyle = '#c48f55';
      g.fillRect(0, 0, W, H);
      const planks = 12;
      const pw = W / planks;
      for (let i = 0; i < planks; i++) {
        const x = i * pw;
        const shade = (i % 3 === 0) ? '#c9965c' : (i % 3 === 1 ? '#b88249' : '#ce9c63');
        g.fillStyle = shade;
        g.fillRect(x + 2, 0, pw - 4, H);
        g.fillStyle = '#5c3b1e';
        g.fillRect(x, 0, 2.5, H);
        // Subtle wood grain
        g.fillStyle = 'rgba(92, 59, 30, 0.14)';
        for (let k = 0; k < 18; k++) {
          g.fillRect(x + 4 + ((k * 17) % (pw - 8)), (k * 31) % H, 1.5, 44);
        }
      }
      g.fillStyle = 'rgba(65, 40, 18, 0.25)';
      for (let r = 1; r < 4; r++) {
        g.fillRect(0, (H / 4) * r, W, 2);
      }
    }, false, maxAniso);

    const roughnessMap = makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = 'rgb(142, 142, 142)';
      g.fillRect(0, 0, W, H);
      const planks = 12;
      const pw = W / planks;
      for (let i = 0; i < planks; i++) {
        g.fillStyle = 'rgb(220, 220, 220)';
        g.fillRect(i * pw, 0, 2, H);
      }
    }, true, maxAniso);

    const bumpMap = makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = 'rgb(196, 196, 196)';
      g.fillRect(0, 0, W, H);
      const planks = 12;
      const pw = W / planks;
      for (let i = 0; i < planks; i++) {
        g.fillStyle = 'rgb(60, 60, 60)';
        g.fillRect(i * pw, 0, 2, H);
      }
    }, true, maxAniso);

    [map, roughnessMap, bumpMap].forEach(t => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1.2, 2.0);
    });
    return { map, roughnessMap, bumpMap };
  }

  function createRockPBR(maxAniso, baseA, baseB) {
    const map = makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = baseA;
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 420; i++) {
        const x = (i * 197) % W;
        const y = (i * 353) % H;
        const r = 6 + (i % 14);
        g.fillStyle = (i & 1) ? baseB : 'rgba(255,255,255,0.06)';
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
    }, false, maxAniso);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    return map;
  }

  function createContactAOTex() {
    return makeCanvasTex(128, 128, (g, W, H) => {
      const gr = g.createRadialGradient(W * 0.5, H * 0.5, 6, W * 0.5, H * 0.5, W * 0.48);
      gr.addColorStop(0, 'rgba(8, 24, 42, 0.55)');
      gr.addColorStop(0.6, 'rgba(8, 24, 42, 0.22)');
      gr.addColorStop(1, 'rgba(8, 24, 42, 0.0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    }, false, 2);
  }

  // ===== CUSTOM GLSL SKY DOME SHADER =====
  function createSkyDomeMaterial(isEnv) {
    const w = getWaterDef(cloudState.activeWater);
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color(w.sky.zenith) },
        uMid: { value: new THREE.Color(w.sky.mid) },
        uHorizon: { value: new THREE.Color(w.sky.horizon) },
        uSunColor: { value: new THREE.Color(w.sky.sunColor) },
        uGlowColor: { value: new THREE.Color(w.sky.glowColor) },
        uSunDir: { value: new THREE.Vector3(...w.sky.sunDir).normalize() },
        uStarInt: { value: w.sky.starIntensity },
        uCloudOp: { value: isEnv ? w.sky.cloudOpacity * 0.4 : w.sky.cloudOpacity },
        uAuroraMix: { value: w.sky.auroraMix },
        uTime: { value: 0 },
        uSurge: { value: 0 },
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
        'uniform vec3 uSunColor;',
        'uniform vec3 uGlowColor;',
        'uniform vec3 uSunDir;',
        'uniform float uStarInt;',
        'uniform float uCloudOp;',
        'uniform float uAuroraMix;',
        'uniform float uTime;',
        'uniform float uSurge;',
        'uniform float uIsEnv;',
        'varying vec3 vDir;',
        'float hash21(vec2 p) {',
        '  p = fract(p * vec2(123.34, 456.21));',
        '  p += dot(p, p + 45.32);',
        '  return fract(p.x * p.y);',
        '}',
        'float noise2(vec2 p) {',
        '  vec2 i = floor(p);',
        '  vec2 f = fract(p);',
        '  f = f * f * (3.0 - 2.0 * f);',
        '  float a = hash21(i);',
        '  float b = hash21(i + vec2(1.0, 0.0));',
        '  float c = hash21(i + vec2(0.0, 1.0));',
        '  float d = hash21(i + vec2(1.0, 1.0));',
        '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
        '}',
        'void main() {',
        '  vec3 d = normalize(vDir);',
        '  float h = clamp(d.y, 0.0, 1.0);',
        '  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.34, h));',
        '  col = mix(col, uZenith, smoothstep(0.28, 0.88, h));',
        '  // Below horizon subtle sea bounce',
        '  if (d.y < 0.0) col = mix(uHorizon, uZenith * 0.45, clamp(-d.y * 2.5, 0.0, 1.0));',
        '  // Sun / Celestial Disc + Halo',
        '  float sd = max(dot(d, normalize(uSunDir)), 0.0);',
        '  float halo = pow(sd, 6.0) * 0.45 + pow(sd, 36.0) * 0.72;',
        '  float disc = smoothstep(0.9962, 0.9986, sd) * (1.55 - uIsEnv * 0.4);',
        '  col += uGlowColor * halo + uSunColor * disc;',
        '  // Stylized painterly clouds',
        '  if (d.y > 0.03 && uCloudOp > 0.01) {',
        '    vec2 uv = d.xz / (d.y + 0.24) * 1.45 + vec2(uTime * 0.014, uTime * 0.006);',
        '    float n = noise2(uv) * 0.62 + noise2(uv * 2.3 + 4.1) * 0.38;',
        '    float cl = smoothstep(0.52, 0.80, n) * smoothstep(0.03, 0.24, d.y) * uCloudOp;',
        '    vec3 cTint = mix(uHorizon * 1.15, vec3(1.02, 0.99, 0.95), 0.6);',
        '    col = mix(col, cTint, cl);',
        '  }',
        '  // Bioluminescent Aurora / Cosmic Nebula bands',
        '  if (d.y > 0.04 && uAuroraMix > 0.01) {',
        '    float wave = sin(d.x * 5.2 + uTime * 0.35 + sin(d.z * 3.4) * 1.6);',
        '    float band = smoothstep(0.25, 0.95, 0.5 + 0.5 * wave) * smoothstep(0.05, 0.32, d.y) * smoothstep(0.88, 0.22, d.y);',
        '    vec3 aCol = mix(vec3(0.14, 0.92, 0.98), vec3(0.92, 0.35, 0.95), 0.5 + 0.5 * sin(d.x * 3.0 - uTime * 0.2));',
        '    col += aCol * band * uAuroraMix * 0.42;',
        '  }',
        '  // Crisp starfield for Twilight & Cosmic Abyss',
        '  if (d.y > 0.06 && uStarInt > 0.01 && uIsEnv < 0.5) {',
        '    vec2 suv = floor(d.xz / (d.y + 0.35) * 95.0);',
        '    float s = hash21(suv);',
        '    if (s > 0.986) {',
        '      float tw = 0.65 + 0.35 * sin(uTime * 3.4 + s * 90.0);',
        '      col += vec3(1.15, 1.18, 1.35) * tw * uStarInt * smoothstep(0.06, 0.3, d.y);',
        '    }',
        '  }',
        '  // Abyssal Surge electric sky pulse',
        '  if (uSurge > 0.01) {',
        '    col += vec3(0.16, 0.55, 0.85) * uSurge * 0.22;',
        '  }',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });
  }

  // ===== CUSTOM GLSL ANIMATED 3D OCEAN SURFACE SHADER =====
  function createOceanMaterial() {
    const w = getWaterDef(cloudState.activeWater);
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWaveAmp: { value: w.ocean.waveAmp },
        uShallowColor: { value: new THREE.Color(w.ocean.shallow) },
        uMidColor: { value: new THREE.Color(w.ocean.mid) },
        uDeepColor: { value: new THREE.Color(w.ocean.deep) },
        uFoamColor: { value: new THREE.Color(w.ocean.foam) },
        uSpecColor: { value: new THREE.Color(w.ocean.spec) },
        uBioColor: { value: new THREE.Color(w.ocean.bioColor) },
        uFresnelTint: { value: new THREE.Color(w.ocean.fresnelTint) },
        uSunDir: { value: new THREE.Vector3(...w.sky.sunDir).normalize() },
        uFogColor: { value: new THREE.Color(w.light.fogCol) },
        uFogDensity: { value: w.light.fogDens },
        uBioStrength: { value: w.ocean.bioStrength },
        uSparkle: { value: w.ocean.sparkle },
        uBoatPos: { value: new THREE.Vector2(BOAT_BASE_X, BOAT_BASE_Z) },
        uBobberInfo: { value: new THREE.Vector3(2.2, -2.4, 0.0) }, // x, z, intensity
        uSurge: { value: 0.0 },
      },
      vertexShader: [
        'uniform float uTime;',
        'uniform float uWaveAmp;',
        'varying vec3 vWorldPos;',
        'varying vec3 vNormal;',
        'varying float vWaveH;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vec2 p = wp.xz;',
        '  float t = uTime;',
        '  float amp = uWaveAmp;',
        '  float ph1 = p.x * 0.28 + p.y * 0.16 + t * 1.45;',
        '  float ph2 = p.x * -0.19 + p.y * 0.34 + t * 1.85 + 1.3;',
        '  float ph3 = p.x * 0.52 + p.y * -0.44 + t * 2.40 + 2.7;',
        '  float ph4 = p.x * 0.85 + p.y * 0.72 - t * 2.95;',
        '  float h = (sin(ph1) * 0.24 + sin(ph2) * 0.16 + sin(ph3) * 0.08 + cos(ph4) * 0.045) * amp;',
        '  float c1 = cos(ph1) * 0.24;',
        '  float c2 = cos(ph2) * 0.16;',
        '  float c3 = cos(ph3) * 0.08;',
        '  float s4 = -sin(ph4) * 0.045;',
        '  float dhdx = (c1 * 0.28 + c2 * -0.19 + c3 * 0.52 + s4 * 0.85) * amp;',
        '  float dhdz = (c1 * 0.16 + c2 * 0.34 + c3 * -0.44 + s4 * 0.72) * amp;',
        '  wp.y += h;',
        '  vWorldPos = wp.xyz;',
        '  vWaveH = h / max(amp, 0.01);',
        '  vNormal = normalize(vec3(-dhdx, 1.0, -dhdz));',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform vec3 uShallowColor;',
        'uniform vec3 uMidColor;',
        'uniform vec3 uDeepColor;',
        'uniform vec3 uFoamColor;',
        'uniform vec3 uSpecColor;',
        'uniform vec3 uBioColor;',
        'uniform vec3 uFresnelTint;',
        'uniform vec3 uSunDir;',
        'uniform vec3 uFogColor;',
        'uniform float uFogDensity;',
        'uniform float uBioStrength;',
        'uniform float uSparkle;',
        'uniform vec2 uBoatPos;',
        'uniform vec3 uBobberInfo;',
        'uniform float uSurge;',
        'varying vec3 vWorldPos;',
        'varying vec3 vNormal;',
        'varying float vWaveH;',
        'float rippleNoise(vec2 p) {',
        '  return sin(p.x * 1.9 + sin(p.y * 1.4)) * 0.5 + cos(p.y * 2.3 - sin(p.x * 1.7)) * 0.5;',
        '}',
        'void main() {',
        '  vec3 V = normalize(cameraPosition - vWorldPos);',
        '  float dist = length(cameraPosition - vWorldPos);',
        '  // Animated micro-ripple normals for sparkling Wind Waker x Subnautica sheen',
        '  vec2 p1 = vWorldPos.xz * 0.72 + vec2(uTime * 0.55, uTime * 0.32);',
        '  vec2 p2 = vWorldPos.xz * 1.48 - vec2(uTime * 0.42, -uTime * 0.68);',
        '  float r1 = rippleNoise(p1);',
        '  float r2 = rippleNoise(p2);',
        '  vec3 microN = normalize(vec3((r1 - r2) * 0.16, 1.0, (r1 + r2) * 0.16));',
        '  vec3 N = normalize(mix(vNormal, microN, 0.42));',
        '  vec3 L = normalize(uSunDir);',
        '  // Shallow-to-deep translucent ocean gradient',
        '  float depthT = clamp((dist - 10.0) / 56.0, 0.0, 1.0);',
        '  float shallowPool = exp(-length(vWorldPos.xz - vec2(1.0, 0.5)) * 0.065);',
        '  vec3 baseCol = mix(uMidColor, uDeepColor, smoothstep(0.15, 0.95, depthT));',
        '  baseCol = mix(baseCol, uShallowColor, clamp(shallowPool * 0.72 + smoothstep(0.05, 0.42, vWaveH) * 0.45, 0.0, 1.0));',
        '  // Subsurface scattering through backlit sunlit wave crests',
        '  float sss = pow(clamp(dot(V, -L + N * 0.42), 0.0, 1.0), 2.8) * smoothstep(-0.08, 0.35, vWaveH);',
        '  baseCol += uShallowColor * sss * 0.52;',
        '  // Underwater caustic shimmer on sunlit shallows',
        '  float caustic = smoothstep(0.58, 0.96, 0.5 + 0.5 * sin(p1.x * 2.1 + r2 * 2.2) * cos(p2.y * 2.0 - r1 * 2.0));',
        '  baseCol += uShallowColor * caustic * shallowPool * 0.24;',
        '  // Fresnel sky reflection',
        '  float ndv = max(dot(N, V), 0.0);',
        '  float fresnel = pow(1.0 - ndv, 3.6);',
        '  vec3 col = mix(baseCol, uFresnelTint, clamp(fresnel * 0.72, 0.0, 0.78));',
        '  // Crisp sun specular + HDR sparkling water glints',
        '  vec3 H = normalize(L + V);',
        '  float specBroad = pow(max(dot(N, H), 0.0), 42.0) * 0.58;',
        '  float specGlint = pow(max(dot(N, H), 0.0), 220.0) * 1.45 * uSparkle;',
        '  float twinkle = smoothstep(0.76, 0.99, abs(r1 * r2)) * pow(max(dot(N, H), 0.0), 18.0) * 1.15 * uSparkle;',
        '  col += uSpecColor * (specBroad + specGlint + twinkle);',
        '  // Stylized Wind Waker sea-foam crests + boat wake + bobber ripples',
        '  float crestFoam = smoothstep(0.28, 0.46, vWaveH + r1 * 0.08) * (0.45 + 0.35 * smoothstep(0.3, 0.9, r2));',
        '  float boatD = length((vWorldPos.xz - uBoatPos) * vec2(0.75, 0.46));',
        '  float boatFoam = smoothstep(1.95, 1.42, boatD) * smoothstep(0.65, 1.18, boatD) * (0.65 + 0.35 * sin(boatD * 8.0 - uTime * 4.5));',
        '  float bobFoam = 0.0;',
        '  if (uBobberInfo.z > 0.01) {',
        '    float bd = length(vWorldPos.xz - uBobberInfo.xy);',
        '    float ring = sin(bd * 5.6 - uTime * 6.8) * 0.5 + 0.5;',
        '    bobFoam = smoothstep(3.8, 0.2, bd) * smoothstep(0.68, 0.96, ring) * uBobberInfo.z * 0.85;',
        '  }',
        '  float foamMask = clamp(crestFoam * 0.55 + boatFoam * 0.75 + bobFoam, 0.0, 1.0);',
        '  col = mix(col, uFoamColor, foamMask);',
        '  // Biome-specific bioluminescent veins / magma fissures / astral shimmer',
        '  if (uBioStrength > 0.05) {',
        '    float vein = smoothstep(0.62, 0.95, abs(sin(vWorldPos.x * 0.48 + r1 * 2.4 + uTime * 0.9) * cos(vWorldPos.z * 0.44 - r2 * 2.2 - uTime * 0.7)));',
        '    col += uBioColor * vein * uBioStrength * (0.45 + 0.55 * shallowPool);',
        '  }',
        '  // Abyssal Surge electric shimmer',
        '  if (uSurge > 0.01) {',
        '    float eLine = smoothstep(0.74, 0.98, abs(r1 + r2) * 0.5);',
        '    col += vec3(0.45, 0.95, 1.45) * eLine * uSurge * 0.55;',
        '  }',
        '  // Seamless exponential horizon fog',
        '  float fogFactor = 1.0 - exp(-dist * dist * uFogDensity * uFogDensity);',
        '  col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });
  }

  // ===== 2-PASS HDR BLOOM + ACES FILMIC POST-PROCESSING =====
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
      const bw = Math.max(2, Math.round(rw * BLOOM_SCALE));
      const bh = Math.max(2, Math.round(rh * BLOOM_SCALE));

      const sceneRT = new THREE.WebGLRenderTarget(rw, rh, {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        depthBuffer: true,
        samples: hasFloatFBO ? 2 : 0,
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
          '  float thr = 0.98;',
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
          '  // Teal-ocean shadows + warm sunlit highlights split-tone',
          '  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  vec3 tealShadow = vec3(0.93, 1.00, 1.05);',
          '  vec3 warmSun    = vec3(1.05, 1.01, 0.94);',
          '  col *= mix(tealShadow, warmSun, smoothstep(0.18, 0.82, luma));',
          '  // Gentle S-curve contrast & vibrancy',
          '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.14);',
          '  float sl = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  col = clamp(mix(vec3(sl), col, 1.13), 0.0, 1.0);',
          '  vec2 p = vUv * 2.0 - 1.0;',
          '  float vig = 1.0 - 0.11 * smoothstep(0.48, 1.44, dot(p, p));',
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
        sceneRT, bloomA, bloomB,
        postCam, sceneBright, sceneBlurV, sceneComp,
        brightBlurHMat, blurVMat, compositeMat,
      };
    } catch (_) {
      return null;
    }
  }

  // ===== SHARED 3D GEOMETRIES & PBR MATERIALS =====
  function initShared3DAssets(maxAniso) {
    if (GEO) return;
    const wood = createWoodDeckPBR(maxAniso);
    const sandRockTex = createRockPBR(maxAniso, '#dcc496', '#cbb07f');
    const basaltTex = createRockPBR(maxAniso, '#202634', '#141926');
    const aoTex = createContactAOTex();

    GEO = {
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
      cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
      cylTaper: new THREE.CylinderGeometry(0.62, 1.0, 1, 10),
      cone: new THREE.ConeGeometry(1, 1, 10),
      cone6: new THREE.ConeGeometry(1, 1, 8),
      sphere: new THREE.SphereGeometry(1, 10, 8),
      sphereLow: new THREE.SphereGeometry(1, 8, 6),
      dodeca: new THREE.DodecahedronGeometry(1, 0),
      octa: new THREE.OctahedronGeometry(1, 0),
      torus: new THREE.TorusGeometry(1, 0.072, 8, 20),
      torusXZ: new THREE.TorusGeometry(1, 0.065, 8, 20),
      ringFlat: new THREE.RingGeometry(0.89, 1.0, 24),
      wakeRing: new THREE.RingGeometry(0.90, 1.0, 24),
      aoPlane: new THREE.PlaneGeometry(1, 1),
      coin: new THREE.CylinderGeometry(0.17, 0.17, 0.048, 10),
    };
    // STRICT RULE: Pre-orient all flat XZ discs/rings so runtime animation ONLY spins rotation.y!
    GEO.torusXZ.rotateX(Math.PI * 0.5);
    GEO.ringFlat.rotateX(-Math.PI * 0.5);
    GEO.wakeRing.rotateX(-Math.PI * 0.5);
    GEO.aoPlane.rotateX(-Math.PI * 0.5);
    GEO.coin.rotateX(Math.PI * 0.5);

    const std = (color, roughness, metalness, extra) => new THREE.MeshStandardMaterial(Object.assign({
      color,
      roughness: roughness ?? 0.5,
      metalness: metalness ?? 0.1,
      envMapIntensity: 1.15,
    }, extra || {}));

    MAT = {
      contactAO: new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: 0.45, depthWrite: false }),
      woodDeck: new THREE.MeshStandardMaterial({
        map: wood.map, roughnessMap: wood.roughnessMap, bumpMap: wood.bumpMap,
        bumpScale: 0.12, roughness: 1.0, metalness: 0.05, envMapIntensity: 0.9,
      }),
      hullIvory: std(0xf5f9fc, 0.18, 0.22, { envMapIntensity: 1.45 }),
      hullTeal: std(0x0c7a96, 0.2, 0.28, { envMapIntensity: 1.4 }),
      hullNavy: std(0x102d4a, 0.28, 0.24, { envMapIntensity: 1.25 }),
      brass: std(0xe2b657, 0.2, 0.86, { emissive: 0x6b470c, emissiveIntensity: 0.16, envMapIntensity: 1.5 }),
      glass: std(0x9be7ff, 0.06, 0.28, { transparent: true, opacity: 0.62, envMapIntensity: 1.8 }),
      lanternGlow: std(0xfff4c2, 0.14, 0.0, { emissive: 0xffc857, emissiveIntensity: 2.0 }),
      skin: std(0xf2c29b, 0.65, 0.02, { envMapIntensity: 0.75 }),
      sweater: std(0x1d4d75, 0.78, 0.02, { envMapIntensity: 0.7 }),
      stripeWhite: std(0xf6fbfd, 0.76, 0.02, { envMapIntensity: 0.75 }),
      hatCanvas: std(0xd9a84e, 0.72, 0.04, { envMapIntensity: 0.8 }),
      scarfCoral: std(0xd94b43, 0.7, 0.02, { envMapIntensity: 0.75 }),
      sand: new THREE.MeshStandardMaterial({ map: sandRockTex, roughness: 0.88, metalness: 0.02, envMapIntensity: 0.65 }),
      basalt: new THREE.MeshStandardMaterial({ map: basaltTex, roughness: 0.84, metalness: 0.12, envMapIntensity: 0.8 }),
      palmTrunk: std(0x8a5b32, 0.88, 0.02, { envMapIntensity: 0.55 }),
      palmLeaf: std(0x2d9c58, 0.68, 0.04, { envMapIntensity: 0.85, side: THREE.DoubleSide }),
      coralPink: std(0xf47286, 0.55, 0.06, { emissive: 0x9d174d, emissiveIntensity: 0.18 }),
      coralTeal: std(0x2dd4bf, 0.5, 0.08, { emissive: 0x0d9488, emissiveIntensity: 0.24 }),
      lighthouseRed: std(0xc93838, 0.48, 0.12, { envMapIntensity: 1.0 }),
      cloudWhite: std(0xfffaf2, 0.9, 0.0, { emissive: 0xfff0d6, emissiveIntensity: 0.16, envMapIntensity: 0.6 }),
      bioCyan: std(0x67f8ff, 0.18, 0.1, { emissive: 0x06d6f5, emissiveIntensity: 1.75 }),
      bioViolet: std(0xd896ff, 0.2, 0.12, { emissive: 0xa855f7, emissiveIntensity: 1.65 }),
      jellyBell: std(0x9beeff, 0.12, 0.15, { emissive: 0x22d3ee, emissiveIntensity: 1.25, transparent: true, opacity: 0.78 }),
      lavaGlow: std(0xffdd78, 0.18, 0.0, { emissive: 0xff5a14, emissiveIntensity: 2.3 }),
      astralCrystal: std(0xc4b5fd, 0.14, 0.55, { emissive: 0x8b5cf6, emissiveIntensity: 1.35, envMapIntensity: 1.6 }),
      astralGold: std(0xfde047, 0.18, 0.85, { emissive: 0xf59e0b, emissiveIntensity: 1.25, envMapIntensity: 1.6 }),
      foamWhite: new THREE.MeshBasicMaterial({ color: 0xf6fdff, transparent: true, opacity: 0.78, depthWrite: false }),
      sprayDrop: new THREE.MeshBasicMaterial({ color: 0xe6f9ff, transparent: true, opacity: 0.92 }),
      lineMat: new THREE.MeshBasicMaterial({ color: 0xf6fbfd, transparent: true, opacity: 0.92 }),
      coinGold: std(0xf5c042, 0.18, 0.88, { emissive: 0xd97706, emissiveIntensity: 0.65, envMapIntensity: 1.6 }),
      shadowFish: std(0x0c344d, 0.35, 0.15, { transparent: true, opacity: 0.68 }),
    };
  }

  function addPart(parent, geo, mat, sx, sy, sz, px, py, pz, cast, rx, ry, rz) {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(px, py, pz);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    if (cast) { m.castShadow = true; m.receiveShadow = true; }
    else m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // ===== BUILD GOLDEN-TRIMMED 3D SPEEDBOAT + ANGLER + 6-TIER FLEXING ROD =====
  function buildSpeedboatAndAngler(scene) {
    const boat = new THREE.Group();
    boat.position.set(BOAT_BASE_X, 0, BOAT_BASE_Z);
    boat.rotation.y = 0.42; // Angled gracefully toward open sea casting zone

    // Lower teal keel & ivory hull
    addPart(boat, GEO.box, MAT.hullTeal, 2.2, 0.52, 4.1, 0, 0.02, 0.1, true);
    addPart(boat, GEO.box, MAT.hullIvory, 2.38, 0.44, 4.35, 0, 0.42, 0.0, true);
    // Tapered sculpted bow nose
    addPart(boat, GEO.cone, MAT.hullIvory, 1.38, 1.85, 0.72, 0, 0.32, -2.92, true, -Math.PI * 0.5, 0, 0);
    addPart(boat, GEO.cone, MAT.hullTeal, 1.24, 1.72, 0.56, 0, -0.02, -2.84, true, -Math.PI * 0.5, 0, 0);
    // Procedural planked wooden deck
    addPart(boat, GEO.box, MAT.woodDeck, 2.08, 0.14, 3.85, 0, 0.64, 0.12, false);
    // Brushed maritime brass gunwale trim rails & console/stern trim (batched into 1 InstancedMesh!)
    const brassBoxes = [
      [-1.16, 0.68, 0.0, 0, 0, 0, 0.12, 0.14, 4.38],
      [ 1.16, 0.68, 0.0, 0, 0, 0, 0.12, 0.14, 4.38],
      [ 0.0,  0.68, 2.18, 0, 0, 0, 2.44, 0.14, 0.16],
      [-0.40, 1.08, -2.32, 0, -0.58, 0, 0.06, 0.06, 1.42],
      [ 0.40, 1.08, -2.32, 0,  0.58, 0, 0.06, 0.06, 1.42],
      [ 0.0,  1.24, -0.78, 0, 0, 0, 1.62, 0.07, 0.96],
      [ 0.0,  1.12,  2.38, 0, 0, 0, 0.56, 0.08, 0.66],
      [-0.68, 0.94,  0.95, 0, 0, 0, 0.58, 0.06, 0.38],
    ];
    const brassBoxInst = new THREE.InstancedMesh(GEO.box, MAT.brass, brassBoxes.length);
    for (let i = 0; i < brassBoxes.length; i++) {
      const b = brassBoxes[i];
      gfx.tmpV1.set(b[0], b[1], b[2]);
      gfx.tmpEuler.set(b[3], b[4], b[5]);
      gfx.tmpQ.setFromEuler(gfx.tmpEuler);
      gfx.tmpScl.set(b[6], b[7], b[8]);
      gfx.tmpM4.compose(gfx.tmpV1, gfx.tmpQ, gfx.tmpScl);
      brassBoxInst.setMatrixAt(i, gfx.tmpM4);
    }
    brassBoxInst.instanceMatrix.needsUpdate = true;
    brassBoxInst.castShadow = false;
    brassBoxInst.receiveShadow = true;
    brassBoxInst.frustumCulled = false;
    boat.add(brassBoxInst);

    const brassPosts = [
      [-0.78, 0.88, -1.78, 0.045, 0.42, 0.045],
      [ 0.78, 0.88, -1.78, 0.045, 0.42, 0.045],
      [ 0.0,  0.90, -2.85, 0.045, 0.46, 0.045],
      [ 0.0,  1.08, -2.85, 0.14,  0.08, 0.14],
    ];
    const brassPostInst = new THREE.InstancedMesh(GEO.cyl8, MAT.brass, brassPosts.length);
    for (let i = 0; i < brassPosts.length; i++) {
      const p = brassPosts[i];
      gfx.tmpV1.set(p[0], p[1], p[2]);
      gfx.tmpQ.set(0, 0, 0, 1);
      gfx.tmpScl.set(p[3], p[4], p[5]);
      gfx.tmpM4.compose(gfx.tmpV1, gfx.tmpQ, gfx.tmpScl);
      brassPostInst.setMatrixAt(i, gfx.tmpM4);
    }
    brassPostInst.instanceMatrix.needsUpdate = true;
    brassPostInst.castShadow = false;
    brassPostInst.receiveShadow = true;
    brassPostInst.frustumCulled = false;
    boat.add(brassPostInst);

    // Console & sky-reflective tinted windshield
    addPart(boat, GEO.box, MAT.hullIvory, 1.56, 0.56, 0.92, 0, 0.94, -0.78, true);
    addPart(boat, GEO.box, MAT.glass, 1.52, 0.56, 0.09, 0, 1.46, -1.12, false, 0.46, 0, 0);
    // Helm brass wheel
    addPart(boat, GEO.torus, MAT.brass, 0.25, 0.25, 0.25, -0.34, 1.28, -0.25, false, 0.4, 0, 0);
    // Stern bench & outboard engine
    addPart(boat, GEO.box, MAT.woodDeck, 1.88, 0.22, 0.62, 0, 0.84, 1.65, false);
    addPart(boat, GEO.box, MAT.hullNavy, 0.52, 0.82, 0.62, 0, 0.78, 2.38, true);
    // Tackle chest
    addPart(boat, GEO.box, MAT.scarfCoral, 0.56, 0.34, 0.36, -0.68, 0.86, 0.95, false);
    // Warm glowing bow brass lantern
    addPart(boat, GEO.cyl8, MAT.lanternGlow, 0.11, 0.24, 0.11, 0, 1.22, -2.85, false);
    addPart(boat, GEO.cone, MAT.brass, 0.16, 0.14, 0.16, 0, 1.38, -2.85, false);

    const lanternLight = new THREE.PointLight(0xffcf70, 0.3, 14, 1.6);
    lanternLight.position.set(0, 1.35, -2.85);
    boat.add(lanternLight);
    gfx.lanternLight = lanternLight;

    // Flat XZ boat wake foam ring (ONLY rotates on rotation.y!)
    const wake = new THREE.Mesh(GEO.wakeRing, new THREE.MeshBasicMaterial({
      color: 0xf4fcff, transparent: true, opacity: 0.42, depthWrite: false,
    }));
    wake.scale.set(2.1, 1, 3.6);
    wake.position.set(0, 0.06, 0.1);
    boat.add(wake);
    gfx.boatWakeRing = wake;

    // ===== 3D ARTICULATED ANGLER =====
    const angler = new THREE.Group();
    angler.position.set(0.32, 0.72, 0.35);
    angler.rotation.y = -0.35; // Facing open casting zone

    // Boots & legs
    addPart(angler, GEO.cyl8, MAT.hullNavy, 0.13, 0.72, 0.14, -0.17, 0.36, 0, true);
    addPart(angler, GEO.cyl8, MAT.hullNavy, 0.13, 0.72, 0.14, 0.17, 0.36, 0, true);

    // Upper torso pivot (leans back during casting & reeling!)
    const upper = new THREE.Group();
    upper.position.set(0, 0.72, 0);
    angler.add(upper);
    gfx.anglerUpper = upper;

    // Striped maritime sweater torso
    addPart(upper, GEO.cylTaper, MAT.sweater, 0.32, 0.76, 0.25, 0, 0.38, 0, true);
    addPart(upper, GEO.box, MAT.stripeWhite, 0.56, 0.10, 0.42, 0, 0.48, 0, false);
    addPart(upper, GEO.box, MAT.stripeWhite, 0.50, 0.10, 0.38, 0, 0.24, 0, false);

    // Scarf
    const scarf = new THREE.Group();
    scarf.position.set(0, 0.74, 0);
    addPart(scarf, GEO.torus, MAT.scarfCoral, 0.22, 0.22, 0.22, 0, 0, 0, false, Math.PI * 0.5, 0, 0);
    addPart(scarf, GEO.box, MAT.scarfCoral, 0.12, 0.38, 0.05, -0.18, -0.12, 0.22, false, 0.35, 0.2, 0.22);
    upper.add(scarf);
    gfx.anglerScarf = scarf;

    // Head & classic brass-buckled fisherman sou'wester hat
    addPart(upper, GEO.sphere, MAT.skin, 0.25, 0.27, 0.25, 0, 0.98, 0, true);
    addPart(upper, GEO.cyl, MAT.hatCanvas, 0.44, 0.06, 0.46, 0, 1.15, -0.02, true, -0.08, 0, 0);
    addPart(upper, GEO.cylTaper, MAT.hatCanvas, 0.27, 0.22, 0.27, 0, 1.27, 0, true);
    addPart(upper, GEO.cyl, MAT.hullNavy, 0.275, 0.06, 0.275, 0, 1.19, 0, false);

    // Arms holding the rod
    const armR = new THREE.Group();
    armR.position.set(0.32, 0.62, 0);
    addPart(armR, GEO.cyl8, MAT.sweater, 0.095, 0.56, 0.095, 0, -0.12, -0.22, true, 1.15, 0, 0);
    addPart(armR, GEO.sphereLow, MAT.skin, 0.09, 0.09, 0.09, 0, -0.22, -0.48, false);
    upper.add(armR);
    gfx.anglerArmR = armR;

    const armL = new THREE.Group();
    armL.position.set(-0.30, 0.60, 0);
    addPart(armL, GEO.cyl8, MAT.sweater, 0.095, 0.54, 0.095, 0.16, -0.14, -0.22, true, 1.15, 0, -0.45);
    addPart(armL, GEO.sphereLow, MAT.skin, 0.09, 0.09, 0.09, 0.28, -0.22, -0.46, false);
    upper.add(armL);
    gfx.anglerArmL = armL;

    // ===== 8-SEGMENT ARTICULATED 3D FISHING ROD (6 VISUAL TIERS) =====
    const rodRoot = new THREE.Group();
    rodRoot.position.set(0.06, -0.20, -0.50);
    rodRoot.rotation.set(-0.55, 0, 0);
    armR.add(rodRoot);
    gfx.rodRoot = rodRoot;

    const shaftMat = new THREE.MeshStandardMaterial({
      color: RODS[0].shaftHex, roughness: 0.28, metalness: 0.52,
      emissive: RODS[0].emissiveHex, emissiveIntensity: RODS[0].emissiveInt, envMapIntensity: 1.4,
    });
    const tipMat = new THREE.MeshStandardMaterial({
      color: RODS[0].tipHex, roughness: 0.16, metalness: 0.35,
      emissive: RODS[0].tipHex, emissiveIntensity: 0.85, envMapIntensity: 1.6,
    });
    gfx.rodMaterials = { shaftMat, tipMat };

    // Handle & brass reel spool
    addPart(rodRoot, GEO.cyl8, MAT.woodDeck, 0.055, 0.52, 0.055, 0, -0.05, 0, true);
    addPart(rodRoot, GEO.cyl, MAT.brass, 0.095, 0.12, 0.095, 0.08, 0.22, -0.07, true, 0, 0, Math.PI * 0.5);

    const segLen = 0.52;
    let parentSeg = rodRoot;
    gfx.rodSegments = [];
    for (let i = 0; i < 8; i++) {
      const pivot = new THREE.Group();
      pivot.position.set(0, i === 0 ? 0.22 : segLen, 0);
      const radius = lerp(0.046, 0.015, i / 7);
      const segMat = i >= 6 ? tipMat : shaftMat;
      addPart(pivot, GEO.cyl8, segMat, radius, segLen, radius, 0, segLen * 0.5, 0, i < 4);
      if (i === 2 || i === 5 || i === 7) {
        addPart(pivot, GEO.torus, MAT.brass, radius * 1.9, radius * 1.9, radius * 1.9, 0, segLen * 0.9, -radius * 1.6, false);
      }
      parentSeg.add(pivot);
      gfx.rodSegments.push(pivot);
      parentSeg = pivot;
    }

    const tipAnchor = new THREE.Group();
    tipAnchor.position.set(0, segLen, 0);
    parentSeg.add(tipAnchor);
    gfx.rodTipAnchor = tipAnchor;

    // Tier-specific tip ornament (Trident prongs / Celestial starlight halo!)
    const tierDecor = new THREE.Group();
    tipAnchor.add(tierDecor);
    gfx.rodTierDecor = tierDecor;

    boat.add(angler);
    scene.add(boat);
    gfx.boatGroup = boat;

    updateRodVisuals(cloudState.rodIdx);
  }

  function updateRodVisuals(rodIdx) {
    if (!gfx.rodMaterials || !gfx.rodTierDecor) return;
    const r = RODS[clamp(rodIdx, 0, RODS.length - 1)] || RODS[0];
    gfx.rodMaterials.shaftMat.color.setHex(r.shaftHex);
    gfx.rodMaterials.shaftMat.emissive.setHex(r.emissiveHex);
    gfx.rodMaterials.shaftMat.emissiveIntensity = r.emissiveInt;
    gfx.rodMaterials.tipMat.color.setHex(r.tipHex);
    gfx.rodMaterials.tipMat.emissive.setHex(r.tipHex);
    gfx.rodMaterials.tipMat.emissiveIntensity = Math.max(0.55, r.emissiveInt * 1.15);

    const dec = gfx.rodTierDecor;
    while (dec.children.length) dec.remove(dec.children[0]);
    if (r.id === 'trident') {
      addPart(dec, GEO.cone6, gfx.rodMaterials.tipMat, 0.07, 0.42, 0.07, 0, 0.18, 0, false);
      addPart(dec, GEO.cone6, gfx.rodMaterials.tipMat, 0.055, 0.34, 0.055, -0.15, 0.14, 0, false, 0, 0, 0.34);
      addPart(dec, GEO.cone6, gfx.rodMaterials.tipMat, 0.055, 0.34, 0.055, 0.15, 0.14, 0, false, 0, 0, -0.34);
    } else if (r.id === 'celestial') {
      addPart(dec, GEO.octa, gfx.rodMaterials.tipMat, 0.13, 0.22, 0.13, 0, 0.15, 0, false);
      addPart(dec, GEO.torusXZ, MAT.astralGold, 0.22, 0.22, 0.22, 0, 0.15, 0, false);
    } else if (r.id === 'neon' || r.id === 'magma') {
      addPart(dec, GEO.octa, gfx.rodMaterials.tipMat, 0.08, 0.15, 0.08, 0, 0.08, 0, false);
    }
  }

    // ===== BUILD 3D FISHING LINE (1 INSTANCED MESH) & GLOWING BOBBER =====
  function buildLineAndBobber(scene) {
    gfx.lineSegments = [];
    const lineInst = new THREE.InstancedMesh(GEO.cyl8, MAT.lineMat, 12);
    lineInst.castShadow = false;
    lineInst.receiveShadow = false;
    lineInst.frustumCulled = false;
    lineInst.count = 0;
    scene.add(lineInst);
    gfx.lineInst = lineInst;

    const bob = new THREE.Group();
    addPart(bob, GEO.sphere, new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.18, metalness: 0.15, envMapIntensity: 1.4 }), 0.26, 0.26, 0.26, 0, 0.10, 0, false);
    addPart(bob, GEO.sphere, MAT.hullIvory, 0.265, 0.14, 0.265, 0, -0.02, 0, false);
    addPart(bob, GEO.cyl8, MAT.brass, 0.035, 0.42, 0.035, 0, 0.32, 0, false);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xfff8dc, emissive: 0xfbbf24, emissiveIntensity: 1.6, roughness: 0.12,
    });
    gfx.bobberBeaconMat = beaconMat;
    addPart(bob, GEO.sphereLow, beaconMat, 0.085, 0.085, 0.085, 0, 0.54, 0, false);
    bob.visible = false;
    scene.add(bob);
    gfx.bobberGroup = bob;
  }

  // ===== BUILD 4 DISTINCT 3D SEA BIOME HORIZONS (INSTANCED PALMS, CLOUDS, EMBERS) =====
  function collectPalmTreeMats(trunkMats, frondMats, wx, wy, wz, scale, rotY) {
    const rootM = new THREE.Matrix4();
    gfx.tmpV1.set(wx, wy, wz);
    gfx.tmpEuler.set(0, rotY, 0);
    gfx.tmpQ.setFromEuler(gfx.tmpEuler);
    gfx.tmpScl.set(scale, scale, scale);
    rootM.compose(gfx.tmpV1, gfx.tmpQ, gfx.tmpScl);

    let px = 0;
    let py = 0;
    for (let i = 0; i < 5; i++) {
      const localM = new THREE.Matrix4();
      const r = 0.24 - i * 0.022;
      gfx.tmpV1.set(px, py + 0.45, 0);
      gfx.tmpEuler.set(0, 0, -0.12 * i);
      gfx.tmpQ.setFromEuler(gfx.tmpEuler);
      gfx.tmpScl.set(r, 0.95, r);
      localM.compose(gfx.tmpV1, gfx.tmpQ, gfx.tmpScl);
      trunkMats.push(rootM.clone().multiply(localM));
      px += 0.11 * i;
      py += 0.86;
    }
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2;
      const pivM = new THREE.Matrix4();
      gfx.tmpV1.set(px, py + 0.1, 0);
      gfx.tmpEuler.set(0, a, 0);
      gfx.tmpQ.setFromEuler(gfx.tmpEuler);
      gfx.tmpScl.set(1, 1, 1);
      pivM.compose(gfx.tmpV1, gfx.tmpQ, gfx.tmpScl);

      const leafM = new THREE.Matrix4();
      gfx.tmpV1.set(0, 0.15, 1.05);
      gfx.tmpEuler.set(1.25, 0, 0);
      gfx.tmpQ.setFromEuler(gfx.tmpEuler);
      gfx.tmpScl.set(0.42, 2.35, 0.12);
      leafM.compose(gfx.tmpV1, gfx.tmpQ, gfx.tmpScl);
      frondMats.push(rootM.clone().multiply(pivM).multiply(leafM));
    }
  }

  function buildInstFromMats(parent, geo, mat, mats) {
    const im = new THREE.InstancedMesh(geo, mat, mats.length);
    for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = false;
    im.receiveShadow = false;
    im.frustumCulled = false;
    parent.add(im);
    return im;
  }

  function buildSeaBiomes(scene) {
    // 1. SUNNY REEF: Turquoise Coral Islets, Instanced Palms, Lighthouse, Buoy, Seagulls, Instanced Clouds
    const reef = new THREE.Group();
    const reefAnim = { clouds: [], cloudInst: null, gulls: [], buoy: null, beacon: null };
    const palmTrunks = [];
    const palmFronds = [];

    const leftIsle = new THREE.Group();
    leftIsle.position.set(-7.6, -0.55, -24);
    addPart(leftIsle, GEO.cylTaper, MAT.sand, 5.2, 2.2, 4.4, 0, 0.45, 0, false);
    addPart(leftIsle, GEO.dodeca, MAT.sand, 2.4, 1.5, 2.2, -1.4, 1.2, -0.6, false);
    addPart(leftIsle, GEO.dodeca, MAT.coralPink, 0.95, 0.72, 0.9, 3.1, 0.45, 1.8, false);
    addPart(leftIsle, GEO.dodeca, MAT.coralTeal, 0.85, 0.7, 0.8, 3.8, 0.4, 0.8, false);
    addPart(leftIsle, GEO.cylTaper, MAT.hullIvory, 0.86, 4.8, 0.86, 0.6, 3.8, -0.3, false);
    addPart(leftIsle, GEO.cylTaper, MAT.lighthouseRed, 0.83, 1.0, 0.83, 0.6, 2.8, -0.3, false);
    addPart(leftIsle, GEO.cylTaper, MAT.lighthouseRed, 0.72, 0.95, 0.72, 0.6, 4.7, -0.3, false);
    addPart(leftIsle, GEO.cyl, MAT.brass, 0.80, 0.20, 0.80, 0.6, 6.25, -0.3, false);
    const beacon = addPart(leftIsle, GEO.cyl, MAT.lanternGlow, 0.46, 0.75, 0.46, 0.6, 6.70, -0.3, false);
    addPart(leftIsle, GEO.cone, MAT.lighthouseRed, 0.82, 0.92, 0.82, 0.6, 7.45, -0.3, false);
    reefAnim.beacon = beacon;
    collectPalmTreeMats(palmTrunks, palmFronds, -7.6 - 2.0, -0.55 + 1.35, -24 + 0.6, 0.88, 0.8);
    reef.add(leftIsle);

    const rightIsle = new THREE.Group();
    rightIsle.position.set(8.2, -0.5, -26);
    addPart(rightIsle, GEO.cylTaper, MAT.sand, 5.8, 2.1, 4.8, 0, 0.4, 0, false);
    addPart(rightIsle, GEO.sphere, MAT.palmLeaf, 2.8, 1.15, 2.2, 0.8, 1.35, -0.5, false);
    addPart(rightIsle, GEO.dodeca, MAT.coralPink, 1.1, 0.78, 1.0, -3.2, 0.42, 1.8, false);
    addPart(rightIsle, GEO.dodeca, MAT.coralTeal, 0.95, 0.68, 0.9, -2.2, 0.38, 2.7, false);
    collectPalmTreeMats(palmTrunks, palmFronds, 8.2 - 1.2, -0.5 + 1.35, -26 + 0.3, 1.05, -0.45);
    collectPalmTreeMats(palmTrunks, palmFronds, 8.2 + 1.9, -0.5 + 1.5, -26 - 0.9, 0.88, 2.1);
    reef.add(rightIsle);

    const farIsle = new THREE.Group();
    farIsle.position.set(0.4, -0.75, -46);
    addPart(farIsle, GEO.cylTaper, MAT.sand, 7.2, 1.8, 4.2, 0, 0.3, 0, false);
    addPart(farIsle, GEO.sphere, MAT.palmLeaf, 3.4, 1.1, 2.4, 0, 1.15, 0, false);
    collectPalmTreeMats(palmTrunks, palmFronds, 0.4 + 1.2, -0.75 + 1.2, -46 + 0.2, 1.0, 0.4);
    reef.add(farIsle);

    buildInstFromMats(reef, GEO.cylTaper, MAT.palmTrunk, palmTrunks);
    buildInstFromMats(reef, GEO.cone6, MAT.palmLeaf, palmFronds);

    // Bobbing maritime navigation buoy (no shadow casting)
    const buoy = new THREE.Group();
    buoy.position.set(5.2, 0, -9.5);
    addPart(buoy, GEO.cylTaper, MAT.lighthouseRed, 0.42, 0.62, 0.42, 0, 0.18, 0, false);
    addPart(buoy, GEO.cyl, MAT.brass, 0.11, 0.78, 0.11, 0, 0.82, 0, false);
    addPart(buoy, GEO.sphereLow, MAT.lanternGlow, 0.14, 0.14, 0.14, 0, 1.28, 0, false);
    reef.add(buoy);
    reefAnim.buoy = buoy;

    // Stylized sunlit clouds batched into 1 InstancedMesh (18 spheres -> 1 draw!)
    const cloudInst = new THREE.InstancedMesh(GEO.sphereLow, MAT.cloudWhite, 18);
    cloudInst.castShadow = false;
    cloudInst.receiveShadow = false;
    cloudInst.frustumCulled = false;
    reef.add(cloudInst);
    reefAnim.cloudInst = cloudInst;
    for (let i = 0; i < 6; i++) {
      reefAnim.clouds.push({
        baseX: -22 + i * 9.5,
        y: 11.5 + (i % 3) * 2.2,
        z: -34 - (i % 2) * 12,
        spd: 0.42 + (i % 3) * 0.18,
      });
    }
    for (let i = 0; i < 4; i++) {
      const gull = new THREE.Group();
      const wingL = addPart(gull, GEO.box, MAT.hullIvory, 0.85, 0.05, 0.22, -0.4, 0, 0, false);
      const wingR = addPart(gull, GEO.box, MAT.hullIvory, 0.85, 0.05, 0.22, 0.4, 0, 0, false);
      reef.add(gull);
      reefAnim.gulls.push({ g: gull, wingL, wingR, ang: i * 1.57, rad: 8 + i * 1.8, y: 7.4 + (i % 2) * 1.8 });
    }
    scene.add(reef);
    gfx.biomeGroups.reef = reef;
    gfx.biomeAnimators.reef = t => {
      if (reefAnim.cloudInst) {
        let ci = 0;
        gfx.tmpQ.set(0, 0, 0, 1);
        for (let i = 0; i < reefAnim.clouds.length; i++) {
          const c = reefAnim.clouds[i];
          const cx = ((c.baseX + t * c.spd + 36) % 72) - 36;
          gfx.tmpV1.set(cx, c.y, c.z);
          gfx.tmpScl.set(3.2, 1.25, 1.6);
          gfx.tmpM4.compose(gfx.tmpV1, gfx.tmpQ, gfx.tmpScl);
          reefAnim.cloudInst.setMatrixAt(ci++, gfx.tmpM4);

          gfx.tmpV1.set(cx + 2.0, c.y - 0.18, c.z + 0.2);
          gfx.tmpScl.set(2.1, 1.05, 1.4);
          gfx.tmpM4.compose(gfx.tmpV1, gfx.tmpQ, gfx.tmpScl);
          reefAnim.cloudInst.setMatrixAt(ci++, gfx.tmpM4);

          gfx.tmpV1.set(cx - 1.9, c.y - 0.22, c.z - 0.1);
          gfx.tmpScl.set(2.2, 0.98, 1.3);
          gfx.tmpM4.compose(gfx.tmpV1, gfx.tmpQ, gfx.tmpScl);
          reefAnim.cloudInst.setMatrixAt(ci++, gfx.tmpM4);
        }
        reefAnim.cloudInst.instanceMatrix.needsUpdate = true;
      }
      for (let i = 0; i < reefAnim.gulls.length; i++) {
        const b = reefAnim.gulls[i];
        const a = b.ang + t * 0.42;
        b.g.position.set(Math.cos(a) * b.rad, b.y + Math.sin(t * 2 + i) * 0.4, -17 + Math.sin(a) * b.rad * 0.65);
        b.g.rotation.y = -a;
        const flap = Math.sin(t * 7.5 + i * 2) * 0.42;
        b.wingL.rotation.z = flap;
        b.wingR.rotation.z = -flap;
      }
      if (reefAnim.buoy) {
        reefAnim.buoy.position.y = sampleWaveHeight(5.2, -9.5, t, 0.92) - 0.05;
        reefAnim.buoy.rotation.z = Math.sin(t * 1.7) * 0.14;
      }
      if (reefAnim.beacon) reefAnim.beacon.rotation.y = t * 1.6;
    };

    // 2. NEON TRENCH: Bioluminescent Coral Spires, Basalt Sea Arches, Floating Glowing 3D Jellyfish
    const trench = new THREE.Group();
    const trenchAnim = { jellies: [] };
    const spireCoords = [
      [-8.5, -22, 1.05], [8.8, -20, 1.0], [-4.5, -34, 1.3], [5.8, -32, 1.2], [-13, -15, 0.8], [13, -15, 0.85],
    ];
    for (let i = 0; i < spireCoords.length; i++) {
      const [sx, sz, sc] = spireCoords[i];
      const sp = new THREE.Group();
      sp.position.set(sx, -1.0, sz);
      addPart(sp, GEO.cone6, MAT.basalt, 2.8 * sc, 9.0 * sc, 2.6 * sc, 0, 4.0 * sc, 0, false);
      const bioM = (i % 2 === 0) ? MAT.bioCyan : MAT.bioViolet;
      addPart(sp, GEO.cone6, bioM, 0.65 * sc, 3.2 * sc, 0.65 * sc, 1.2 * sc, 2.6 * sc, 0.9 * sc, false, 0.25, 0, -0.35);
      addPart(sp, GEO.cone6, bioM, 0.48 * sc, 2.3 * sc, 0.48 * sc, -1.0 * sc, 4.2 * sc, 0.8 * sc, false, -0.15, 0, 0.42);
      addPart(sp, GEO.torus, bioM, 1.2 * sc, 1.2 * sc, 1.2 * sc, 0, 5.0 * sc, 0, false, Math.PI * 0.5, 0, 0);
      trench.add(sp);
    }
    // Floating bioluminescent 3D jellyfish
    for (let i = 0; i < 7; i++) {
      const jf = new THREE.Group();
      const bx = -7.8 + i * 2.65;
      const bz = -14 - (i % 3) * 6.5;
      const by = 2.8 + (i % 3) * 1.65;
      jf.position.set(bx, by, bz);
      const bellMat = (i % 2 === 0) ? MAT.jellyBell : MAT.bioViolet;
      addPart(jf, GEO.sphere, bellMat, 0.78, 0.54, 0.78, 0, 0.2, 0, false);
      for (let k = 0; k < 5; k++) {
        const ka = (k / 5) * Math.PI * 2;
        addPart(jf, GEO.cyl8, MAT.bioCyan, 0.036, 1.65, 0.036, Math.cos(ka) * 0.34, -0.82, Math.sin(ka) * 0.34, false);
      }
      trench.add(jf);
      trenchAnim.jellies.push({ g: jf, bx, by, bz, phase: i * 1.1 });
    }
    trench.visible = false;
    scene.add(trench);
    gfx.biomeGroups.trench = trench;
    gfx.biomeAnimators.trench = t => {
      for (let i = 0; i < trenchAnim.jellies.length; i++) {
        const j = trenchAnim.jellies[i];
        const pulse = Math.sin(t * 2.2 + j.phase);
        j.g.position.y = j.by + pulse * 0.55;
        j.g.scale.set(1 + pulse * 0.08, 1 - pulse * 0.08, 1 + pulse * 0.08);
        j.g.rotation.y = t * 0.35 + j.phase;
      }
    };

    // 3. MAGMA CALDERA: Obsidian Basalt Sea Stacks, Glowing Volcano Peak, Rising Embers
    const caldera = new THREE.Group();
    const calderaAnim = { embers: [] };
    const volcano = new THREE.Group();
    volcano.position.set(0.4, -1.4, -44);
    addPart(volcano, GEO.cylTaper, MAT.basalt, 9.2, 10.6, 8.6, 0, 4.8, 0, false);
    addPart(volcano, GEO.cyl, MAT.lavaGlow, 5.4, 0.65, 5.4, 0, 10.15, 0, false);
    for (let f = 0; f < 4; f++) {
      const a = -0.58 + f * 0.39;
      addPart(volcano, GEO.box, MAT.lavaGlow, 0.68, 9.8, 0.42, Math.sin(a) * 6.9, 5.2, Math.cos(a) * 6.9, false, -0.32, a, 0);
    }
    caldera.add(volcano);

    const stackPos = [[-8.6, -20, 1.05], [9.2, -19, 1.0], [-12.5, -28, 0.95], [12.5, -28, 1.0]];
    for (let i = 0; i < stackPos.length; i++) {
      const [sx, sz, sc] = stackPos[i];
      const st = new THREE.Group();
      st.position.set(sx, -1.0, sz);
      addPart(st, GEO.cone6, MAT.basalt, 3.0 * sc, 8.6 * sc, 2.8 * sc, 0, 3.9 * sc, 0, false);
      addPart(st, GEO.box, MAT.lavaGlow, 0.32 * sc, 5.8 * sc, 0.32 * sc, 0.5 * sc, 3.2 * sc, 1.15 * sc, false, -0.25, 0.2, 0.1);
      caldera.add(st);
    }
    const emberInst = new THREE.InstancedMesh(GEO.octa, MAT.lavaGlow, 18);
    emberInst.castShadow = false;
    emberInst.receiveShadow = false;
    emberInst.frustumCulled = false;
    caldera.add(emberInst);
    for (let i = 0; i < 18; i++) {
      calderaAnim.embers.push({ bx: randRange(-12, 12), bz: randRange(-32, -8), spd: randRange(1.2, 2.4), ph: randRange(0, 6.28) });
    }
    caldera.visible = false;
    scene.add(caldera);
    gfx.biomeGroups.caldera = caldera;
    gfx.biomeAnimators.caldera = t => {
      for (let i = 0; i < calderaAnim.embers.length; i++) {
        const e = calderaAnim.embers[i];
        gfx.tmpV1.set(e.bx + Math.sin(t * 1.8 + e.ph) * 0.75, 0.6 + ((t * e.spd + e.ph * 2) % 14), e.bz);
        gfx.tmpEuler.set(0, t * 2.4 + e.ph, 0);
        gfx.tmpQ.setFromEuler(gfx.tmpEuler);
        gfx.tmpScl.set(0.14, 0.22, 0.14);
        gfx.tmpM4.compose(gfx.tmpV1, gfx.tmpQ, gfx.tmpScl);
        emberInst.setMatrixAt(i, gfx.tmpM4);
      }
      emberInst.instanceMatrix.needsUpdate = true;
    };

    // 4. COSMIC ABYSS: Floating Crystalline Astral Monoliths & Spinning Celestial Astrolabe Rings
    const abyss = new THREE.Group();
    const abyssAnim = { monoliths: [], rings: [] };
    const monoPos = [[-7.2, -22, 0.95], [7.6, -21, 1.0], [0.2, -32, 1.25], [-13, -28, 0.8], [13, -27, 0.85]];
    for (let i = 0; i < monoPos.length; i++) {
      const [mx, mz, sc] = monoPos[i];
      const mo = new THREE.Group();
      mo.position.set(mx, 4.4 + (i % 2) * 1.8, mz);
      addPart(mo, GEO.octa, MAT.astralCrystal, 1.5 * sc, 4.4 * sc, 1.5 * sc, 0, 0, 0, false);
      const ringHolder = new THREE.Group();
      ringHolder.rotation.x = 0.35;
      ringHolder.rotation.z = (i % 2 === 0 ? 0.25 : -0.25);
      const ring = new THREE.Mesh(GEO.torusXZ, MAT.astralGold);
      ring.scale.setScalar(2.6 * sc);
      ringHolder.add(ring);
      mo.add(ringHolder);
      abyss.add(mo);
      abyssAnim.monoliths.push({ g: mo, baseY: mo.position.y, ph: i * 1.3 });
      abyssAnim.rings.push({ r: ring, spd: (i % 2 === 0 ? 0.65 : -0.55) });
    }
    abyss.visible = false;
    scene.add(abyss);
    gfx.biomeGroups.abyss = abyss;
    gfx.biomeAnimators.abyss = t => {
      for (let i = 0; i < abyssAnim.monoliths.length; i++) {
        const m = abyssAnim.monoliths[i];
        m.g.position.y = m.baseY + Math.sin(t * 1.15 + m.ph) * 0.85;
        m.g.rotation.y = t * 0.24 + m.ph;
      }
      for (let i = 0; i < abyssAnim.rings.length; i++) {
        abyssAnim.rings[i].r.rotation.y = t * abyssAnim.rings[i].spd;
      }
    };
  }

  // ===== ARTICULATED 3D FISH & MYTHIC SEA MONSTER BUILDER =====
  function buildFish3D(fishDef, mutation) {
    const root = new THREE.Group();
    const mutHex = mutation ? mutation.hex : null;
    const bodyColor = mutation && mutation.key === 'golden' ? 0xf5c042
      : (mutation && mutation.key === 'abyssal' ? 0x0b1630
      : (mutation && mutation.key === 'celestial' ? 0x6b21a8 : new THREE.Color(fishDef.c1).getHex()));
    const accentColor = mutHex || new THREE.Color(fishDef.fin).getHex();
    const bellyColor = mutation && mutation.key === 'golden' ? 0xfef08a
      : (mutation && mutation.key === 'abyssal' ? 0x22d3ee : new THREE.Color(fishDef.c2).getHex());

    const isGlow = Boolean(mutation) || fishDef.rarity === 'mythic' || fishDef.rarity === 'legendary' || fishDef.water !== 'reef';
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: mutation && mutation.key === 'golden' ? 0.14 : 0.22,
      metalness: mutation && mutation.key === 'golden' ? 0.88 : (mutation && mutation.key === 'shiny' ? 0.62 : 0.28),
      emissive: isGlow ? accentColor : 0x000000,
      emissiveIntensity: mutation ? (mutation.key === 'celestial' ? 0.85 : 0.5) : (fishDef.rarity === 'mythic' ? 0.45 : 0.14),
      envMapIntensity: 1.55,
    });
    const finMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.24,
      metalness: 0.25,
      emissive: accentColor,
      emissiveIntensity: isGlow ? 0.85 : 0.22,
      envMapIntensity: 1.4,
      side: THREE.DoubleSide,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: bellyColor, roughness: 0.34, metalness: 0.22, envMapIntensity: 1.2 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: isGlow ? 0xfff5b8 : 0x111827, emissiveIntensity: isGlow ? 1.5 : 0.2, roughness: 0.1 });
    const toothMat = new THREE.MeshStandardMaterial({ color: 0xfffef8, roughness: 0.22, emissive: 0xffe4b5, emissiveIntensity: 0.25 });

    const animParts = { tail: null, jaw: null, tentacles: [], wings: [], segments: [], halo: null };
    const st = fishDef.style;

    if (st === 'megalodon' || st === 'shark' || st === 'hammerhead') {
      const big = st === 'megalodon' ? 1.28 : 0.98;
      root.scale.setScalar(big);
      // Streamlined sculpted torpedo shark torso
      addPart(root, GEO.sphere, bodyMat, 0.72, 0.66, 2.05, 0, 0.04, 0, true);
      addPart(root, GEO.sphere, darkMat, 0.62, 0.44, 1.62, 0, -0.22, 0.08, false);
      // Iconic curved tall dorsal fin
      addPart(root, GEO.cone, finMat, 0.12, 1.38, 0.72, 0, 0.92, -0.08, true, -0.38, 0, 0);
      // Glowing gill slits on flanks
      for (let gIdx = 0; gIdx < 3; gIdx++) {
        addPart(root, GEO.box, finMat, 0.04, 0.28, 0.05, 0.68, 0.02, 0.65 - gIdx * 0.16, false, 0.18, 0, 0);
        addPart(root, GEO.box, finMat, 0.04, 0.28, 0.05, -0.68, 0.02, 0.65 - gIdx * 0.16, false, 0.18, 0, 0);
      }
      // Twin swept pectoral fins
      addPart(root, GEO.cone, finMat, 0.13, 1.38, 0.54, 0.88, -0.18, 0.24, true, 0.18, 0.2, -1.28);
      addPart(root, GEO.cone, finMat, 0.13, 1.38, 0.54, -0.88, -0.18, 0.24, true, 0.18, -0.2, 1.28);
      // Sculpted snout / Hammerhead T-bar
      if (st === 'hammerhead') {
        addPart(root, GEO.sphere, bodyMat, 0.96, 0.20, 0.34, 0, 0.08, 1.78, true);
        addPart(root, GEO.sphereLow, eyeMat, 0.12, 0.12, 0.12, 0.84, 0.10, 1.82, false);
        addPart(root, GEO.sphereLow, eyeMat, 0.12, 0.12, 0.12, -0.84, 0.10, 1.82, false);
      } else {
        addPart(root, GEO.sphere, bodyMat, 0.52, 0.40, 0.88, 0, 0.14, 1.66, true);
        addPart(root, GEO.sphereLow, eyeMat, 0.12, 0.12, 0.12, 0.44, 0.20, 1.38, false);
        addPart(root, GEO.sphereLow, eyeMat, 0.12, 0.12, 0.12, -0.44, 0.20, 1.38, false);
      }
      // Sculpted rounded articulated jaw lined with curved ivory fangs!
      const jaw = new THREE.Group();
      jaw.position.set(0, -0.18, 1.05);
      addPart(jaw, GEO.sphere, darkMat, 0.44, 0.15, 0.62, 0, -0.04, 0.36, false);
      addPart(jaw, GEO.sphere, new THREE.MeshStandardMaterial({ color: 0xff4d6d, emissive: accentColor, emissiveIntensity: 1.2 }), 0.34, 0.09, 0.46, 0, 0.05, 0.34, false);
      for (let t = -2; t <= 2; t++) {
        addPart(jaw, GEO.cone6, toothMat, 0.045, 0.20, 0.045, t * 0.12, 0.12, 0.64 - Math.abs(t) * 0.09, false);
        addPart(root, GEO.cone6, toothMat, 0.05, 0.22, 0.05, t * 0.13, -0.05, 1.76 - Math.abs(t) * 0.1, false, Math.PI, 0, 0);
      }
      root.add(jaw);
      animParts.jaw = jaw;
      // Articulated crescent tail
      const tail = new THREE.Group();
      tail.position.set(0, 0, -1.78);
      addPart(tail, GEO.cone, bodyMat, 0.38, 1.15, 0.38, 0, 0, -0.45, true, -Math.PI * 0.5, 0, 0);
      addPart(tail, GEO.cone, finMat, 0.09, 1.48, 0.54, 0, 0.48, -1.12, true, -0.65, 0, 0);
      addPart(tail, GEO.cone, finMat, 0.08, 0.96, 0.42, 0, -0.35, -1.02, true, 2.35, 0, 0);
      root.add(tail);
      animParts.tail = tail;
    } else if (st === 'kraken') {
      root.scale.setScalar(1.06);
      // Colossal bulbous cosmic Kraken mantle crown + glowing crest fins + blazing eyes
      addPart(root, GEO.sphere, bodyMat, 0.88, 1.32, 0.88, 0, 1.0, 0, true);
      addPart(root, GEO.cone, finMat, 0.68, 0.88, 0.20, 0.68, 1.65, 0, false, 0, 0, -0.58);
      addPart(root, GEO.cone, finMat, 0.68, 0.88, 0.20, -0.68, 1.65, 0, false, 0, 0, 0.58);
      addPart(root, GEO.sphereLow, eyeMat, 0.20, 0.24, 0.16, 0.44, 0.50, 0.68, false);
      addPart(root, GEO.sphereLow, eyeMat, 0.20, 0.24, 0.16, -0.44, 0.50, 0.68, false);
      // 8 Orbiting articulated curving tentacles with starlight orbs
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const tent = new THREE.Group();
        tent.position.set(Math.cos(a) * 0.54, 0.06, Math.sin(a) * 0.54);
        tent.rotation.y = -a;
        addPart(tent, GEO.cylTaper, bodyMat, 0.20, 0.92, 0.20, 0.28, -0.38, 0, true, 0, 0, 0.52);
        addPart(tent, GEO.cylTaper, finMat, 0.13, 0.95, 0.13, 0.82, -0.92, 0, false, 0, 0, 0.95);
        addPart(tent, GEO.octa, eyeMat, 0.11, 0.15, 0.11, 1.24, -1.16, 0, false);
        root.add(tent);
        animParts.tentacles.push({ g: tent, baseY: -a, phase: i * 0.78 });
      }
      const halo = new THREE.Mesh(GEO.torusXZ, MAT.astralGold);
      halo.scale.setScalar(1.62);
      halo.position.y = 0.82;
      root.add(halo);
      animParts.halo = halo;
    } else if (st === 'wyrm' || st === 'eel') {
      const sc = st === 'wyrm' ? 1.3 : 0.95;
      root.scale.setScalar(sc);
      for (let i = 0; i < 6; i++) {
        const seg = new THREE.Group();
        const r = lerp(0.46, 0.16, i / 5);
        seg.position.set(0, 0, 1.4 - i * 0.62);
        addPart(seg, GEO.sphere, i % 2 === 0 ? bodyMat : darkMat, r, r * 0.95, 0.45, 0, 0, 0, i < 3);
        addPart(seg, GEO.cone6, finMat, 0.08, r * 1.45, 0.22, 0, r * 1.05, 0, false);
        if (i === 0) {
          addPart(seg, GEO.sphereLow, eyeMat, 0.11, 0.11, 0.11, 0.28, 0.14, 0.25, false);
          addPart(seg, GEO.sphereLow, eyeMat, 0.11, 0.11, 0.11, -0.28, 0.14, 0.25, false);
        }
        root.add(seg);
        animParts.segments.push({ g: seg, idx: i });
      }
    } else if (st === 'manta') {
      root.scale.setScalar(1.15);
      addPart(root, GEO.sphere, bodyMat, 0.62, 0.24, 1.12, 0, 0, 0, true);
      const wingL = new THREE.Group();
      addPart(wingL, GEO.cone6, finMat, 0.24, 1.85, 0.95, 0.88, 0, 0, true, 0, 0, -Math.PI * 0.5);
      const wingR = new THREE.Group();
      addPart(wingR, GEO.cone6, finMat, 0.24, 1.85, 0.95, -0.88, 0, 0, true, 0, 0, Math.PI * 0.5);
      root.add(wingL);
      root.add(wingR);
      animParts.wings.push(wingL, wingR);
      const tail = new THREE.Group();
      tail.position.set(0, 0, -1.0);
      addPart(tail, GEO.cylTaper, darkMat, 0.06, 1.7, 0.06, 0, 0, -0.82, false, Math.PI * 0.5, 0, 0);
      root.add(tail);
      animParts.tail = tail;
    } else if (st === 'jelly') {
      root.scale.setScalar(1.05);
      addPart(root, GEO.sphere, bodyMat, 0.85, 0.65, 0.85, 0, 0.35, 0, true);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const tG = new THREE.Group();
        tG.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42);
        addPart(tG, GEO.cyl8, finMat, 0.045, 1.45, 0.045, 0, -0.7, 0, false);
        root.add(tG);
        animParts.tentacles.push({ g: tG, baseY: a, phase: i });
      }
    } else if (st === 'angler' || st === 'lantern') {
      const sc = st === 'angler' ? 1.18 : 0.82;
      root.scale.setScalar(sc);
      addPart(root, GEO.sphere, bodyMat, 0.86, 0.82, 1.05, 0, 0, 0, true);
      addPart(root, GEO.sphereLow, eyeMat, 0.14, 0.14, 0.14, 0.45, 0.24, 0.72, false);
      addPart(root, GEO.sphereLow, eyeMat, 0.14, 0.14, 0.14, -0.45, 0.24, 0.72, false);
      // Bioluminescent dangling lure stalk!
      addPart(root, GEO.cyl8, darkMat, 0.04, 1.1, 0.04, 0, 0.88, 0.72, false, 0.72, 0, 0);
      addPart(root, GEO.sphereLow, MAT.lanternGlow, 0.20, 0.20, 0.20, 0, 1.12, 1.25, false);
      for (let t = -2; t <= 2; t++) {
        addPart(root, GEO.cone6, toothMat, 0.05, 0.22, 0.05, t * 0.15, -0.18, 0.96, false);
      }
      const tail = new THREE.Group();
      tail.position.set(0, 0, -0.95);
      addPart(tail, GEO.cone6, finMat, 0.09, 0.95, 0.62, 0, 0, -0.42, false, -Math.PI * 0.5, 0, 0);
      root.add(tail);
      animParts.tail = tail;
    } else if (st === 'whale') {
      root.scale.setScalar(1.42);
      addPart(root, GEO.sphere, bodyMat, 0.92, 0.82, 2.05, 0, 0, 0, true);
      addPart(root, GEO.sphere, darkMat, 0.76, 0.42, 1.75, 0, -0.32, 0.15, false);
      addPart(root, GEO.cone6, finMat, 0.18, 1.35, 0.56, 0.92, -0.22, 0.35, true, 0.15, 0.15, -1.25);
      addPart(root, GEO.cone6, finMat, 0.18, 1.35, 0.56, -0.92, -0.22, 0.35, true, 0.15, -0.15, 1.25);
      addPart(root, GEO.sphereLow, eyeMat, 0.12, 0.12, 0.12, 0.65, 0.05, 1.25, false);
      addPart(root, GEO.sphereLow, eyeMat, 0.12, 0.12, 0.12, -0.65, 0.05, 1.25, false);
      const tail = new THREE.Group();
      tail.position.set(0, 0, -1.85);
      addPart(tail, GEO.box, finMat, 1.75, 0.12, 0.68, 0, 0, -0.52, true);
      root.add(tail);
      animParts.tail = tail;
    } else {
      // Perch / Clown / Koi / Swordfish / Barracuda
      const isLong = st === 'sword' || st === 'barracuda';
      const sc = isLong ? 1.12 : 0.92;
      root.scale.setScalar(sc);
      addPart(root, GEO.sphere, bodyMat, isLong ? 0.38 : 0.46, isLong ? 0.48 : 0.66, isLong ? 1.65 : 1.12, 0, 0, 0, true);
      if (st === 'clown' || st === 'koi') {
        addPart(root, GEO.cyl, MAT.hullIvory, 0.47, 0.24, 0.48, 0, 0, 0.22, false, Math.PI * 0.5, 0, 0);
        addPart(root, GEO.cyl, MAT.hullIvory, 0.40, 0.20, 0.44, 0, 0, -0.32, false, Math.PI * 0.5, 0, 0);
      }
      if (st === 'sword') {
        addPart(root, GEO.cone, finMat, 0.10, 1.65, 0.10, 0, 0.04, 2.25, false, Math.PI * 0.5, 0, 0);
        addPart(root, GEO.cone6, finMat, 0.10, 1.25, 0.95, 0, 0.85, 0.0, true, -0.25, 0, 0);
      } else {
        addPart(root, GEO.cone6, finMat, 0.09, 0.78, 0.62, 0, 0.72, -0.05, true, -0.32, 0, 0);
      }
      addPart(root, GEO.cone6, finMat, 0.08, 0.68, 0.34, 0.48, -0.14, 0.16, false, 0.12, 0.2, -1.1);
      addPart(root, GEO.cone6, finMat, 0.08, 0.68, 0.34, -0.48, -0.14, 0.16, false, 0.12, -0.2, 1.1);
      addPart(root, GEO.sphereLow, eyeMat, 0.11, 0.11, 0.11, 0.26, 0.16, isLong ? 0.95 : 0.68, false);
      addPart(root, GEO.sphereLow, eyeMat, 0.11, 0.11, 0.11, -0.26, 0.16, isLong ? 0.95 : 0.68, false);
      const tail = new THREE.Group();
      tail.position.set(0, 0, isLong ? -1.48 : -1.02);
      addPart(tail, GEO.cone6, finMat, 0.08, 0.92, 0.64, 0, 0, -0.38, true, -Math.PI * 0.5, 0, 0);
      root.add(tail);
      animParts.tail = tail;
    }

    if (mutation && !animParts.halo) {
      const hMat = new THREE.MeshBasicMaterial({ color: mutation.hex, transparent: true, opacity: 0.62 });
      const halo = new THREE.Mesh(GEO.torusXZ, hMat);
      halo.scale.setScalar(1.35);
      root.add(halo);
      animParts.halo = halo;
    }

    root.userData.anim = animParts;
    return root;
  }

  function animateFish3D(mesh, t, intensity) {
    if (!mesh || !mesh.userData.anim) return;
    const a = mesh.userData.anim;
    const spd = 8.5 + (intensity || 1) * 7.5;
    if (a.tail) a.tail.rotation.y = Math.sin(t * spd) * (0.42 + (intensity || 0) * 0.22);
    if (a.jaw) a.jaw.rotation.x = 0.18 + Math.max(0, Math.sin(t * spd * 0.65)) * 0.42;
    for (let i = 0; i < a.tentacles.length; i++) {
      const tn = a.tentacles[i];
      tn.g.rotation.z = Math.sin(t * spd * 0.6 + tn.phase) * 0.32;
    }
    for (let i = 0; i < a.wings.length; i++) {
      const sgn = i === 0 ? 1 : -1;
      a.wings[i].rotation.z = Math.sin(t * spd * 0.55) * 0.36 * sgn;
    }
    for (let i = 0; i < a.segments.length; i++) {
      const sg = a.segments[i];
      sg.g.position.x = Math.sin(t * spd * 0.7 - sg.idx * 0.75) * 0.26 * (sg.idx * 0.25);
    }
    if (a.halo) a.halo.rotation.y = t * 1.8; // Flat XZ halo spins cleanly on rotation.y!
  }

  // ===== AMBIENT SWIMMING 3D FISH SILHOUETTES & COLOSSAL BOSS FIN =====
  function buildAmbientFish3D(scene) {
    gfx.swimFish = [];
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group();
      const sc = randRange(0.45, 0.92);
      g.scale.setScalar(sc);
      addPart(g, GEO.sphere, MAT.shadowFish, 0.32, 0.36, 0.95, 0, 0, 0, false);
      const tail = new THREE.Group();
      tail.position.set(0, 0, -0.82);
      addPart(tail, GEO.cone6, MAT.shadowFish, 0.08, 0.65, 0.45, 0, 0, -0.25, false, -Math.PI * 0.5, 0, 0);
      g.add(tail);
      scene.add(g);
      gfx.swimFish.push({
        g, tail,
        x: randRange(-6, 9), z: randRange(-14, 1),
        ang: randRange(0, Math.PI * 2),
        spd: randRange(1.4, 2.8),
        depth: randRange(-0.55, -0.25),
        phase: randRange(0, Math.PI * 2),
        attracted: false,
      });
    }

    // Colossal patrolling 3D Mythic Boss dorsal fin / Kraken crown
    const boss = new THREE.Group();
    const finMat = new THREE.MeshStandardMaterial({
      color: 0x0e4f73, roughness: 0.22, metalness: 0.32,
      emissive: 0x22d3ee, emissiveIntensity: 0.65, envMapIntensity: 1.5,
    });
    const finMesh = addPart(boss, GEO.cone6, finMat, 0.22, 1.95, 1.05, 0, 0.55, 0, true, -0.28, 0, 0);
    const wakeMesh = new THREE.Mesh(GEO.wakeRing, new THREE.MeshBasicMaterial({
      color: 0xdffbff, transparent: true, opacity: 0.65, depthWrite: false,
    }));
    wakeMesh.scale.set(1.8, 1, 2.8);
    wakeMesh.position.y = 0.08;
    boss.add(wakeMesh);
    boss.position.set(6, -0.1, -11);
    scene.add(boss);
    gfx.bossShadow = { g: boss, finMat, finMesh, wakeMesh, x: 6, z: -11, ang: 0.4, tease: false };
  }

  // ===== 3D POOLED RIPPLES & INSTANCED WATER SPRAY + GOLD COINS =====
  function init3DFXPools(scene) {
    gfx.ripples3D = [];
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xf0fbff, transparent: true, opacity: 0, depthWrite: false });
      const m = new THREE.Mesh(GEO.ringFlat, mat);
      m.visible = false;
      scene.add(m);
      gfx.ripples3D.push({ m, mat, active: false, x: 0, z: 0, age: 0, maxAge: 1, maxScale: 3.5 });
    }

    gfx.spray3D = [];
    const sprayMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    const sprayInst = new THREE.InstancedMesh(GEO.sphereLow, sprayMat, 84);
    sprayInst.castShadow = false;
    sprayInst.receiveShadow = false;
    sprayInst.frustumCulled = false;
    sprayInst.count = 0;
    scene.add(sprayInst);
    gfx.sprayInst = sprayInst;
    for (let i = 0; i < 84; i++) {
      gfx.spray3D.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, sz: 0.12, colorHex: 0xf2fcff });
    }

    gfx.coins3D = [];
    const coinInst = new THREE.InstancedMesh(GEO.coin, MAT.coinGold, 36);
    coinInst.castShadow = false;
    coinInst.receiveShadow = false;
    coinInst.frustumCulled = false;
    coinInst.count = 0;
    scene.add(coinInst);
    gfx.coinInst = coinInst;
    for (let i = 0; i < 36; i++) {
      gfx.coins3D.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, spin: 0 });
    }
  }

  function spawn3DRipple(x, z, maxScale, colorHex, dur) {
    for (let i = 0; i < gfx.ripples3D.length; i++) {
      const r = gfx.ripples3D[i];
      if (!r.active) {
        r.active = true;
        r.x = x;
        r.z = z;
        r.age = 0;
        r.maxAge = dur || 0.95;
        r.maxScale = maxScale || 3.4;
        r.mat.color.setHex(colorHex || 0xf0fbff);
        r.m.visible = true;
        return;
      }
    }
  }

  function spawn3DSplash(x, y, z, count, power, colorHex) {
    let spawned = 0;
    for (let i = 0; i < gfx.spray3D.length && spawned < count; i++) {
      const p = gfx.spray3D[i];
      if (!p.active) {
        p.active = true;
        const ang = randRange(0, Math.PI * 2);
        const hSpd = randRange(0.8, power * 0.55);
        p.x = x + randRange(-0.4, 0.4);
        p.y = y + 0.12;
        p.z = z + randRange(-0.4, 0.4);
        p.vx = Math.cos(ang) * hSpd;
        p.vz = Math.sin(ang) * hSpd;
        p.vy = randRange(power * 0.55, power * 1.15);
        p.life = randRange(0.45, 0.92);
        p.maxLife = p.life;
        p.sz = randRange(0.08, 0.20);
        p.colorHex = colorHex || (Math.random() < 0.6 ? 0xf2fcff : 0x7dd3fc);
        spawned++;
      }
    }
  }

  function spawn3DCoinBurst(x, y, z, count) {
    let spawned = 0;
    state.coinStep = 0;
    for (let i = 0; i < gfx.coins3D.length && spawned < count; i++) {
      const c = gfx.coins3D[i];
      if (!c.active) {
        c.active = true;
        const ang = randRange(0, Math.PI * 2);
        c.x = x + randRange(-0.5, 0.5);
        c.y = y + 0.4;
        c.z = z + randRange(-0.5, 0.5);
        c.vx = Math.cos(ang) * randRange(1.2, 3.8);
        c.vz = Math.sin(ang) * randRange(1.2, 3.8);
        c.vy = randRange(5.2, 9.6);
        c.life = randRange(0.75, 1.25);
        c.spin = randRange(0, Math.PI * 2);
        spawned++;
      }
    }
  }

  // ===== APPLY SEA BIOME (OCEAN SHADER + SKY DOME + PMREM + LIGHTING + SCENERY) =====
  function bakeSkyPMREM(waterDef) {
    if (!gfx.renderer || !gfx.scene) return;
    try {
      const pmrem = new THREE.PMREMGenerator(gfx.renderer);
      const envScene = new THREE.Scene();
      const envMat = createSkyDomeMaterial(true);
      envMat.uniforms.uZenith.value.setHex(waterDef.sky.zenith);
      envMat.uniforms.uMid.value.setHex(waterDef.sky.mid);
      envMat.uniforms.uHorizon.value.setHex(waterDef.sky.horizon);
      envMat.uniforms.uSunColor.value.setHex(waterDef.sky.sunColor);
      envMat.uniforms.uGlowColor.value.setHex(waterDef.sky.glowColor);
      envMat.uniforms.uSunDir.value.set(...waterDef.sky.sunDir).normalize();
      envMat.uniforms.uAuroraMix.value = waterDef.sky.auroraMix;
      const envSphere = new THREE.Mesh(new THREE.SphereGeometry(20, 20, 14), envMat);
      envScene.add(envSphere);
      const nextRT = pmrem.fromScene(envScene, 0.04);
      if (gfx.envRT) {
        try { gfx.envRT.dispose(); } catch (_) {}
      }
      gfx.envRT = nextRT;
      gfx.scene.environment = nextRT.texture;
      envMat.dispose();
      envSphere.geometry.dispose();
      pmrem.dispose();
    } catch (_) {}
  }

  function applySeaBiome(waterId) {
    const w = getWaterDef(waterId);
    if (!gfx.webglOk) return;

    // Toggle biome 3D horizon groups
    for (let i = 0; i < WATERS.length; i++) {
      const id = WATERS[i].id;
      if (gfx.biomeGroups[id]) gfx.biomeGroups[id].visible = (id === w.id);
    }

    // Update Sky Dome
    if (gfx.skyMat) {
      const u = gfx.skyMat.uniforms;
      u.uZenith.value.setHex(w.sky.zenith);
      u.uMid.value.setHex(w.sky.mid);
      u.uHorizon.value.setHex(w.sky.horizon);
      u.uSunColor.value.setHex(w.sky.sunColor);
      u.uGlowColor.value.setHex(w.sky.glowColor);
      u.uSunDir.value.set(...w.sky.sunDir).normalize();
      u.uStarInt.value = w.sky.starIntensity;
      u.uCloudOp.value = w.sky.cloudOpacity;
      u.uAuroraMix.value = w.sky.auroraMix;
    }

    // Update Ocean Shader
    if (gfx.oceanMat) {
      const u = gfx.oceanMat.uniforms;
      u.uWaveAmp.value = w.ocean.waveAmp;
      u.uShallowColor.value.setHex(w.ocean.shallow);
      u.uMidColor.value.setHex(w.ocean.mid);
      u.uDeepColor.value.setHex(w.ocean.deep);
      u.uFoamColor.value.setHex(w.ocean.foam);
      u.uSpecColor.value.setHex(w.ocean.spec);
      u.uBioColor.value.setHex(w.ocean.bioColor);
      u.uFresnelTint.value.setHex(w.ocean.fresnelTint);
      u.uSunDir.value.set(...w.sky.sunDir).normalize();
      u.uFogColor.value.setHex(w.light.fogCol);
      u.uFogDensity.value = w.light.fogDens;
      u.uBioStrength.value = w.ocean.bioStrength;
      u.uSparkle.value = w.ocean.sparkle;
    }

    // Update 3-Point Lights, Fog & Exposure
    gfx.scene.background.setHex(w.light.bgCol);
    gfx.scene.fog.color.setHex(w.light.fogCol);
    gfx.scene.fog.density = w.light.fogDens;
    gfx.hemi.color.setHex(w.light.hemiSky);
    gfx.hemi.groundColor.setHex(w.light.hemiGround);
    gfx.hemi.intensity = w.light.hemiInt;
    gfx.sun.color.setHex(w.light.sunCol);
    gfx.sun.intensity = w.light.sunInt;
    gfx.sun.position.set(...w.light.sunPos);
    gfx.rim.color.setHex(w.light.rimCol);
    gfx.rim.intensity = w.light.rimInt;
    if (gfx.lanternLight) gfx.lanternLight.intensity = w.light.lanternInt;
    if (gfx.post && gfx.post.compositeMat) {
      gfx.post.compositeMat.uniforms.uExposure.value = w.light.exposure;
      gfx.post.compositeMat.uniforms.uBloomStrength.value = w.light.bloom;
    }
    if (gfx.bossShadow) {
      gfx.bossShadow.finMat.emissive.setHex(w.ocean.bioColor);
    }

    bakeSkyPMREM(w);
  }

  // ===== INITIALIZE 3D SCENE & RENDERER =====
  function init3DWorld() {
    if (!THREE || !ui || !ui.canvas) return;
    try {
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
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
      gfx.renderer = renderer;
      gfx.webglOk = true;

      gfx.tmpV1 = new THREE.Vector3();
      gfx.tmpV2 = new THREE.Vector3();
      gfx.tmpV3 = new THREE.Vector3();
      gfx.tmpQ = new THREE.Quaternion();
      gfx.tmpUp = new THREE.Vector3(0, 1, 0);
      gfx.tmpM4 = new THREE.Matrix4();
      gfx.tmpScl = new THREE.Vector3();
      gfx.tmpEuler = new THREE.Euler();
      gfx.tmpCol = new THREE.Color();

      const maxAniso = renderer.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
      initShared3DAssets(maxAniso);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x65c6e6);
      scene.fog = new THREE.FogExp2(0xcbeaf0, 0.0085);
      gfx.scene = scene;

      // Procedural Sky Dome
      gfx.skyMat = createSkyDomeMaterial(false);
      gfx.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(180, 20, 14), gfx.skyMat);
      scene.add(gfx.skyMesh);

      // Perspective Camera
      const camera = new THREE.PerspectiveCamera(46, 720 / 1280, 0.3, 240);
      camera.position.set(-0.6, 6.8, 13.8);
      camera.lookAt(1.0, 0.4, -3.8);
      gfx.camera = camera;

      // 3-Point Lighting + 1024x1024 PCFSoftShadowMap
      const hemi = new THREE.HemisphereLight(0xdff6ff, 0x2c8c99, 1.18);
      scene.add(hemi);
      gfx.hemi = hemi;

      const sun = new THREE.DirectionalLight(0xfff3d4, 1.65);
      sun.position.set(22, 34, -26);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.near = 6;
      sun.shadow.camera.far = 110;
      sun.shadow.camera.left = -22;
      sun.shadow.camera.right = 22;
      sun.shadow.camera.top = 24;
      sun.shadow.camera.bottom = -24;
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.03;
      scene.add(sun);
      gfx.sun = sun;

      const rim = new THREE.DirectionalLight(0x5eead4, 0.52);
      rim.position.set(-22, 18, 22);
      scene.add(rim);
      gfx.rim = rim;

      // Custom GLSL Animated 3D Ocean Surface (44x44 analytical-normal grid!)
      const oceanGeo = new THREE.PlaneGeometry(240, 240, 44, 44);
      oceanGeo.rotateX(-Math.PI * 0.5);
      gfx.oceanMat = createOceanMaterial();
      gfx.oceanMesh = new THREE.Mesh(oceanGeo, gfx.oceanMat);
      gfx.oceanMesh.receiveShadow = true;
      scene.add(gfx.oceanMesh);

      // World Actors
      buildSeaBiomes(scene);
      buildSpeedboatAndAngler(scene);
      buildLineAndBobber(scene);
      buildAmbientFish3D(scene);
      init3DFXPools(scene);

      gfx.activeFishHost = new THREE.Group();
      scene.add(gfx.activeFishHost);

      resizeViewport();
      gfx.post = initPostProcessing(renderer);
      applySeaBiome(cloudState.activeWater);
      try {
        gfx.tmpCol.setHex(0xffffff);
        if (gfx.sprayInst) { gfx.sprayInst.setColorAt(0, gfx.tmpCol); gfx.sprayInst.count = 1; }
        if (gfx.coinInst) gfx.coinInst.count = 1;
        if (gfx.lineInst) gfx.lineInst.count = 1;
        renderer.compile(scene, camera);
        if (gfx.sprayInst) gfx.sprayInst.count = 0;
        if (gfx.coinInst) gfx.coinInst.count = 0;
        if (gfx.lineInst) gfx.lineInst.count = 0;
      } catch (_) {}
    } catch (_) {
      gfx.webglOk = false;
    }
  }

  // ===== CRITICAL VIEWPORT RESIZE RULE =====
  function resizeViewport() {
    const w = Math.max(240, document.body.clientWidth || window.innerWidth || 720);
    const h = Math.max(320, document.body.clientHeight || window.innerHeight || 1280);
    viewW = w;
    viewH = h;
    fxDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

    if (ui && ui.fxCanvas) {
      ui.fxCanvas.width = Math.round(w * fxDpr);
      ui.fxCanvas.height = Math.round(h * fxDpr);
    }

    if (gfx.renderer && gfx.camera) {
      gfx.renderer.setPixelRatio(fxDpr);
      gfx.renderer.setSize(w, h, false);
      const aspect = w / h;
      gfx.camera.aspect = aspect;
      gfx.camera.updateProjectionMatrix();

      if (gfx.post && gfx.post.enabled) {
        const rw = Math.max(2, Math.round(w * fxDpr));
        const rh = Math.max(2, Math.round(h * fxDpr));
        const bw = Math.max(2, Math.round(rw * BLOOM_SCALE));
        const bh = Math.max(2, Math.round(rh * BLOOM_SCALE));
        gfx.post.sceneRT.setSize(rw, rh);
        gfx.post.bloomA.setSize(bw, bh);
        gfx.post.bloomB.setSize(bw, bh);
        gfx.post.brightBlurHMat.uniforms.uTexel.value.set(1.4 / bw, 0.0);
        gfx.post.blurVMat.uniforms.uTexel.value.set(0.0, 1.4 / bh);
      }
    }
  }

  function worldToScreen(wx, wy, wz) {
    if (!gfx.camera || !gfx.tmpV1) return { x: viewW * 0.5, y: viewH * 0.5 };
    gfx.tmpV1.set(wx, wy, wz).project(gfx.camera);
    return {
      x: (gfx.tmpV1.x * 0.5 + 0.5) * viewW,
      y: (-gfx.tmpV1.y * 0.5 + 0.5) * viewH,
    };
  }

  // ===== HOT-STREAK, MICRO-QUESTS, SURGE & SUNKEN CHEST =====
  function getStreakMeta(streak) {
    const s = Math.max(0, Math.floor(streak || 0));
    if (s < 2) return { streak: s, luckPct: 0, luckMult: 1.0, label: '', tierClass: '' };
    if (s === 2) return { streak: s, luckPct: 30, luckMult: 1.30, label: '2x +30% LUCK', tierClass: '' };
    if (s === 3) return { streak: s, luckPct: 60, luckMult: 1.60, label: '3x +60% LUCK', tierClass: 'hot' };
    if (s === 4) return { streak: s, luckPct: 100, luckMult: 2.00, label: '4x +100% LUCK', tierClass: 'hot' };
    const pct = s === 5 ? 150 : Math.min(250, 150 + (s - 5) * 25);
    return { streak: s, luckPct: pct, luckMult: 1 + pct / 100, label: `${s}x +${pct}% MYTHIC`, tierClass: 'blazing' };
  }

  function punchCashPill() {
    state.cashPopTimer = 0.22;
    if (ui && ui.cashPill) {
      ui.cashPill.classList.add('pop');
    }
  }

  function activateAbyssalSurge(customToast) {
    state.surgeActive = true;
    state.surgeTimer = SURGE_DURATION;
    state.surgeCooldown = SURGE_INTERVAL;
    state.lightningAlpha = 1.0;
    state.shake = Math.max(state.shake, 14);
    SFX.surgeStart();
    hapticMedium();
    showToast(customToast || 'ABYSSAL SURGE: 2x MYTHIC LUCK', 'mythic');
    updateHudUI();
  }

  function setMythicAlertVisible(visible) {
    if (ui && ui.mythicAlertBanner) ui.mythicAlertBanner.classList.toggle('hidden', !visible);
  }

  function getCurrentQuest() {
    const idx = ((cloudState.questIdx || 0) % MICRO_QUESTS.length + MICRO_QUESTS.length) % MICRO_QUESTS.length;
    return MICRO_QUESTS[idx];
  }

  function setCachedText(k, el, val) {
    if (hudCache[k] !== val) { hudCache[k] = val; el.textContent = val; }
  }
  function setCachedClass(k, el, cls, flag) {
    const b = Boolean(flag);
    if (hudCache[k] !== b) { hudCache[k] = b; el.classList.toggle(cls, b); }
  }

  function updateQuestHud() {
    if (!ui || !ui.questBar) return;
    const q = getCurrentQuest();
    const prog = clamp(cloudState.questProgress || 0, 0, q.target);
    setCachedText('qLbl', ui.questText, q.label);
    setCachedText('qPrg', ui.questProg, `${prog}/${q.target}`);
    const pctStr = `${Math.round((prog / q.target) * 100)}%`;
    if (hudCache.qW !== pctStr) { hudCache.qW = pctStr; ui.questFill.style.width = pctStr; }
    setCachedClass('qCmp', ui.questBar, 'complete', state.questCompleteFlash > 0);
  }

  function grantBaitReward(baitId, qty) {
    cloudState.baits[baitId] = (cloudState.baits[baitId] || 0) + qty;
    if (!cloudState.activeBait || (cloudState.baits[cloudState.activeBait] || 0) <= 0) {
      cloudState.activeBait = baitId;
    }
  }

  function completeCurrentMicroQuest() {
    const q = getCurrentQuest();
    state.questCompleteFlash = 0.85;
    SFX.upgrade();
    hapticMedium();

    if (q.id === 'gold_cast') {
      cloudState.cash += 90;
      grantBaitReward('worm', 2);
      punchCashPill();
      spawn3DCoinBurst(state.bobberPos.x, 0.8, state.bobberPos.z, 12);
      showToast('QUEST COMPLETE: +$90 + 2x GLOW WORMS', 'gold');
    } else if (q.id === 'catch_2_row') {
      state.pendingChest = { isMythic: false, source: 'quest' };
      showToast('QUEST COMPLETE: SUNKEN TREASURE CHEST', 'gold');
    } else if (q.id === 'streak_3') {
      activateAbyssalSurge('3x STREAK QUEST: INSTANT ABYSSAL SURGE 2x');
    } else if (q.id === 'catch_rare') {
      cloudState.cash += 250;
      grantBaitReward('shrimp', 2);
      punchCashPill();
      spawn3DCoinBurst(state.bobberPos.x, 0.8, state.bobberPos.z, 18);
      showToast('QUEST COMPLETE: +$250 + 2x STAR SHRIMP', 'gold');
    } else if (q.id === 'catch_mutated') {
      grantBaitReward('chum', 1);
      state.pendingChest = { isMythic: true, source: 'quest' };
      showToast('QUEST COMPLETE: MYTHIC CHEST + CHUM', 'mythic');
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
        else { saveCloudState(); updateQuestHud(); }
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
    const flip = Math.random() < 0.5;
    items[targetIdx - 1] = reward.id === 'jackpot_1000' ? chumTile : (flip ? jackpotTile : chumTile);
    items[targetIdx + 1] = reward.id === 'chum_3' ? jackpotTile : (flip ? chumTile : jackpotTile);

    state.chestSpin = {
      active: true, elapsed: 0, duration: 1.5, items, targetIdx,
      lastTickIdx: 1, settleJitter: randRange(-22, 22),
      settled: false, reward, isMythic: chestMythic,
    };
    state.pendingChest = null;
    state.modalOpen = 'chest';
    state.phase = 'REVEAL';

    if (ui && ui.chestOverlay && ui.rouletteTrack) {
      ui.chestBadge.textContent = chestMythic ? 'MYTHIC SUNKEN CHEST' : 'SUNKEN TREASURE CHEST';
      ui.chestBadge.classList.toggle('mythic', chestMythic);
      ui.chestTitle.textContent = 'ROLLING ABYSSAL LOOT...';
      ui.chestRewardBox.classList.add('hidden');
      ui.chestCollectBtn.classList.add('hidden');
      ui.rouletteTrack.innerHTML = '';
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const tile = document.createElement('div');
        tile.className = 'roulette-tile ' + it.tier;
        tile.innerHTML = `<span class="rt-ico">${ICONS[it.iconKey] || ICONS.coin}</span><span class="rt-lbl">${it.label}</span>`;
        ui.rouletteTrack.appendChild(tile);
      }
      const vpW = ui.rouletteTrack.parentElement ? ui.rouletteTrack.parentElement.clientWidth || 350 : 350;
      const startX = vpW * 0.5 - (1 * ROULETTE_TILE_PITCH + 70);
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
      punchCashPill();
      spawn3DCoinBurst(1.0, 1.0, -2.0, reward.amount >= 1000 ? 32 : 18);
      showToast(`CHEST WIN: ${reward.label}`, reward.amount >= 1000 ? 'mythic' : 'gold');
    } else if (reward.type === 'bait') {
      grantBaitReward(reward.baitId, reward.amount);
      showToast(`CHEST WIN: ${reward.label}`, reward.baitId === 'chum' ? 'mythic' : 'info');
    } else if (reward.type === 'surge') {
      activateAbyssalSurge('CHEST WIN: ABYSSAL SURGE 2x ACTIVATED');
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
    const vpW = (ui && ui.rouletteTrack && ui.rouletteTrack.parentElement)
      ? (ui.rouletteTrack.parentElement.clientWidth || 350) : 350;
    const center = vpW * 0.5;
    const startOffset = center - (1 * ROULETTE_TILE_PITCH + 70);
    const endOffset = center - (cs.targetIdx * ROULETTE_TILE_PITCH + 70) + cs.settleJitter;
    const curX = lerp(startOffset, endOffset, eased);

    if (ui && ui.rouletteTrack) {
      ui.rouletteTrack.style.transform = `translate3d(${curX.toFixed(1)}px, 0, 0)`;
    }

    const curTileIdx = Math.round((center - 70 - curX) / ROULETTE_TILE_PITCH);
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
      hapticHeavy();

      if (ui && ui.rouletteTrack) {
        const winTile = ui.rouletteTrack.children[cs.targetIdx];
        if (winTile) winTile.classList.add('winner');
        ui.chestTitle.textContent = isJackpot ? 'MASSIVE TREASURE JACKPOT' : 'SUNKEN LOOT UNLOCKED';
        ui.chestRewardIco.innerHTML = ICONS[rew.iconKey] || ICONS.coin;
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
    if (state.phase === 'REVEAL' || state.phase === 'LEAPING') state.phase = 'IDLE';
    clearActiveFish3D();
    updateHudUI();
  }

  function showNearMissModal(peakPct) {
    const clampedPeak = clamp(Math.round(peakPct || 30), 30, 99);
    const nextRod = RODS[Math.min(cloudState.rodIdx + 1, RODS.length - 1)];
    const recommendCarbon = cloudState.rodIdx === 0;
    const upgradeLabel = recommendCarbon
      ? 'Carbon Caster · $180'
      : `${nextRod.name} · ${formatMoney(nextRod.cost)}`;
    const headline = `Megalodon escaped!`;

    state.lastNearMiss = {
      peakPct: clampedPeak, headline, upgradeLabel,
      nextRodIdx: Math.min(cloudState.rodIdx + 1, RODS.length - 1),
    };

    if (!ui || !ui.nearMissOverlay) return;
    ui.nearMissTitle.textContent = headline;
    ui.nearMissMeterFill.style.width = `${clampedPeak}%`;
    ui.nearMissMeterLbl.textContent = `Reeled in ${clampedPeak}%`;
    ui.nearMissUpgradeBtn.textContent = upgradeLabel;

    if (nearMissCtx) {
      nearMissCtx.clearRect(0, 0, 320, 148);
      drawFishIllustration(nearMissCtx, getFishById('reef_megalodon'), {
        x: 162, y: 76, scale: 1.04, mutation: MUTATIONS[1], showGlow: true,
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
      let w = RARITIES[f.rarity].weight;
      if (f.rarity === 'uncommon') w *= Math.pow(rod.luck, 0.25);
      else if (f.rarity === 'rare') w *= Math.pow(rod.luck, 0.65) * perfectMult * (bait ? bait.rareMult : 1.0) * (1 + streakBonus * 0.55);
      else if (f.rarity === 'epic') w *= Math.pow(rod.luck, 0.95) * perfectMult * (bait ? bait.epicMult : 1.0) * (1 + streakBonus * 0.75);
      else if (f.rarity === 'legendary') w *= Math.pow(rod.luck, 1.2) * perfectMult * (bait ? bait.epicMult : 1.0) * Math.sqrt(surgeMythicMult) * (1 + streakBonus * 0.9);
      else if (f.rarity === 'mythic') w *= Math.pow(rod.luck, 1.45) * perfectMult * (bait ? bait.mythicMult : 1.0) * surgeMythicMult * cfgMythicLuck * (1 + streakBonus);
      weights.push(w);
      total += w;
    }

    let r = Math.random() * total;
    let picked = pool[0];
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) { picked = pool[i]; break; }
    }

    const sizeRoll = Math.pow(Math.random(), 1.25);
    const bonusWeight = (bait ? bait.weightMult : 1.0) * (state.castPerfect ? 1.15 : 1.0);
    const weight = Number((lerp(picked.wMin, picked.wMax, sizeRoll) * bonusWeight).toFixed(1));

    const mutLuck = rod.mutMult * (bait ? bait.mutMult : 1.0) * (state.surgeActive ? 1.85 : 1.0) * (state.castPerfect ? 1.25 : 1.0) * (1 + streakBonus * 0.35);
    let mutation = null;
    for (let i = 0; i < MUTATIONS.length; i++) {
      const m = MUTATIONS[i];
      if (Math.random() < Math.min(0.45, m.baseChance * mutLuck)) {
        mutation = m;
        break;
      }
    }

    const weightRatio = clamp(weight / ((picked.wMin + picked.wMax) * 0.5), 0.65, 2.2);
    const value = Math.max(5, Math.round(picked.baseVal * weightRatio * (mutation ? mutation.mult : 1)));
    return { fish: picked, weight, mutation, value };
  }

  // ===== FLOATING CALLOUTS & TOASTS =====
  function spawnCallout(wx, wy, wz, text, color, size) {
    state.floatingTexts.push({
      wx, wy, wz, text, color: color || '#0f2940', size: size || 22,
      life: 1.35, maxLife: 1.35,
    });
  }

  function showToast(text, cls) {
    if (!ui || !ui.toastStack) return;
    const div = document.createElement('div');
    div.className = 'toast-msg ' + (cls || 'info');
    div.textContent = text;
    ui.toastStack.appendChild(div);
    setTimeout(() => {
      div.classList.add('fade-out');
      setTimeout(() => { if (div.parentNode) div.parentNode.removeChild(div); }, 280);
    }, 1700);
  }

  function clearActiveFish3D() {
    if (gfx.activeFishHost && gfx.activeFish3D) {
      gfx.activeFishHost.remove(gfx.activeFish3D);
      gfx.activeFish3D = null;
    }
  }

  function spawnActiveFish3D(fishDef, mutation) {
    clearActiveFish3D();
    if (!gfx.activeFishHost || !fishDef) return;
    const mesh = buildFish3D(fishDef, mutation);
    gfx.activeFishHost.add(mesh);
    gfx.activeFish3D = mesh;
  }

  // ===== CORE GAMEPLAY PHASE TRANSITIONS =====
  function startCastCharge() {
    if (state.phase !== 'IDLE' || state.modalOpen || currentMode === 'edit') return;
    SFX.unlock();
    state.phase = 'CASTING';
    state.castPower = 0.08;
    state.castDir = 1;
    state.castPerfect = false;
    state.bobberVisible = false;
    clearActiveFish3D();
    hapticLight();
  }

  function releaseCast() {
    if (state.phase !== 'CASTING') return;
    const p = clamp(state.castPower, 0.14, 1.0);
    state.castPerfect = p >= PERFECT_LO && p <= PERFECT_HI;
    state.phase = 'CAST_FLIGHT';
    state.flightT = 0;

    if (gfx.rodTipAnchor && gfx.tmpV1) {
      gfx.rodTipAnchor.getWorldPosition(gfx.tmpV1);
      state.bobberStart = { x: gfx.tmpV1.x, y: gfx.tmpV1.y, z: gfx.tmpV1.z };
    } else {
      state.bobberStart = { x: -1.1, y: 2.3, z: 3.1 };
    }
    state.bobberTarget = {
      x: lerp(0.8, 3.6, p) + randRange(-0.4, 0.4),
      y: 0,
      z: lerp(-0.6, -6.4, p),
    };
    state.bobberPos = { x: state.bobberStart.x, y: state.bobberStart.y, z: state.bobberStart.z };
    state.bobberVisible = true;

    SFX.castWhoosh();
    if (state.castPerfect) {
      SFX.perfectCast();
      hapticMedium();
      spawnCallout(state.bobberTarget.x, 1.8, state.bobberTarget.z, 'PERFECT CAST  +40% LUCK', '#8e691e', 21);
    } else {
      hapticLight();
    }
  }

  function onBobberLand() {
    const cfg = getCfg();
    const bait = getActiveBaitDef();
    if (bait && cloudState.baits[bait.id] > 0) {
      cloudState.baits[bait.id]--;
      if (cloudState.baits[bait.id] <= 0) cloudState.activeBait = null;
      saveCloudState();
      updateHudUI();
    }

    if (state.castPerfect) advanceMicroQuest('gold_cast');

    state.phase = 'WAITING';
    const biteSpeed = clamp(cfg.biteSpeed, 0.4, 2.5);
    const baitMult = bait ? bait.biteMult : 1.0;
    const perfMult = state.castPerfect ? 1.12 : 1.0;
    state.waitTimer = clamp(randRange(2.0, 3.3) / (biteSpeed * baitMult * perfMult), 0.75, 4.4);
    state.nibbleTimer = Math.max(0.35, state.waitTimer * 0.52);

    state.isMythicTeaseCast = false;
    setMythicAlertVisible(false);
    if (gfx.bossShadow) gfx.bossShadow.tease = false;

    // Scripted Cast #3 Mythic Megalodon Tease
    if (cloudState.totalCaught >= 2 && !state.hadMythicTease) {
      state.hadMythicTease = true;
      cloudState.hadMythicTease = true;
      state.isMythicTeaseCast = true;
      saveCloudState();

      const mega = getFishById('reef_megalodon');
      const teaseWeight = Number(randRange(1240, 1940).toFixed(1));
      const teaseVal = Math.max(1260, Math.round(mega.baseVal * clamp(teaseWeight / 1700, 0.72, 1.35)));
      state.hookedFish = mega;
      state.hookedWeight = teaseWeight;
      state.hookedMutation = null;
      state.hookedValue = teaseVal;
      state.waitTimer = 2.3;
      state.nibbleTimer = 1.0;

      if (gfx.bossShadow) {
        gfx.bossShadow.tease = true;
        gfx.bossShadow.x = state.bobberPos.x + 5.8;
        gfx.bossShadow.z = state.bobberPos.z - 5.2;
      }
      setMythicAlertVisible(true);
      SFX.mythicBassDrop();
      hapticHeavy();
      state.shake = 15;
      spawn3DRipple(state.bobberPos.x, state.bobberPos.z, 5.2, 0x22d3ee, 1.15);
      spawn3DSplash(state.bobberPos.x, 0, state.bobberPos.z, 22, 4.8, 0xfef08a);
      return;
    }

    const rolled = rollFishForCurrentWater();
    state.hookedFish = rolled.fish;
    state.hookedWeight = rolled.weight;
    state.hookedMutation = rolled.mutation;
    state.hookedValue = rolled.value;

    for (let i = 0; i < gfx.swimFish.length; i++) {
      gfx.swimFish[i].attracted = i < 3;
    }

    SFX.splash(false);
    hapticLight();
    spawn3DSplash(state.bobberPos.x, 0, state.bobberPos.z, 16, 3.6);
    spawn3DRipple(state.bobberPos.x, state.bobberPos.z, 3.2, 0xe8fbff, 0.9);
  }

  function triggerBite() {
    state.phase = 'BITE';
    state.biteTimer = BITE_WINDOW;
    state.bobberDip = 0.45;
    state.shake = Math.max(state.shake, state.isMythicTeaseCast ? 18 : 9);
    SFX.biteBell();
    hapticHeavy();
    spawn3DSplash(state.bobberPos.x, 0, state.bobberPos.z, state.isMythicTeaseCast ? 32 : 20, 5.2, 0xffffff);
    spawn3DRipple(state.bobberPos.x, state.bobberPos.z, state.isMythicTeaseCast ? 5.6 : 4.2, 0xfbbf24, 1.05);
  }

  function attemptHookSet() {
    if (state.phase !== 'BITE') return;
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
    state.shake = state.isMythicTeaseCast ? 18 : 12;

    spawnActiveFish3D(state.hookedFish, state.hookedMutation);
    spawn3DSplash(state.bobberPos.x, 0, state.bobberPos.z, 26, 5.4, 0xffffff);
    spawn3DRipple(state.bobberPos.x, state.bobberPos.z, 4.8, RARITIES[state.hookedFish.rarity].hex, 1.0);
    spawnCallout(state.bobberPos.x, 1.6, state.bobberPos.z, state.isMythicTeaseCast ? 'MYTHIC HOOKED!' : 'HOOKED!', '#c98a14', 28);
    updateHudUI();
  }

  function onBiteMissed() {
    hapticMedium();
    SFX.lineSnap();
    const prevStreak = state.catchStreak;
    state.catchStreak = 0;
    state.isMythicTeaseCast = false;
    state.bobberVisible = false;
    setMythicAlertVisible(false);
    if (gfx.bossShadow) gfx.bossShadow.tease = false;
    advanceMicroQuest('snap_or_miss');

    state.phase = 'RECOVER';
    state.recoverTimer = 0.58;
    state.recoverLabel = 'ESCAPED';
    spawnCallout(state.bobberPos.x, 1.4, state.bobberPos.z, 'ESCAPED! TOO SLOW', '#b91c1c', 22);
    if (prevStreak >= 2) showToast(`${prevStreak}x STREAK LOST`, 'danger');
    updateHudUI();
  }

  function onLineSnapped() {
    hapticHeavy();
    SFX.lineSnap();
    const prevStreak = state.catchStreak;
    const peakPct = Math.round(clamp(state.reelPeakProgress, 0.30, 0.99) * 100);
    const wasTease = state.isMythicTeaseCast;

    state.catchStreak = 0;
    state.isMythicTeaseCast = false;
    state.bobberVisible = false;
    setMythicAlertVisible(false);
    if (gfx.bossShadow) gfx.bossShadow.tease = false;
    clearActiveFish3D();
    advanceMicroQuest('snap_or_miss');

    state.phase = 'RECOVER';
    state.recoverTimer = wasTease ? 0.35 : 0.85;
    state.recoverLabel = 'LINE SNAPPED';
    state.snapLineTimer = 0.45;
    state.shake = 20;
    spawn3DSplash(state.bobberPos.x, 0, state.bobberPos.z, 26, 5.2, 0xfca5a5);
    spawnCallout(state.bobberPos.x, 1.6, state.bobberPos.z, 'LINE SNAPPED!', '#b91c1c', 26);

    if (prevStreak >= 2) showToast(`${prevStreak}x STREAK SNAPPED`, 'danger');
    if (wasTease) showNearMissModal(peakPct);
    updateHudUI();
  }

  function onCatchComplete() {
    const fish = state.hookedFish;
    const rar = RARITIES[fish.rarity];
    const isRarePlus = rar.order >= 2;
    const isBigJackpot = isRarePlus || Boolean(state.hookedMutation);

    state.isMythicTeaseCast = false;
    setMythicAlertVisible(false);
    if (gfx.bossShadow) gfx.bossShadow.tease = false;

    state.catchStreak++;
    const streakMeta = getStreakMeta(state.catchStreak);

    hapticHeavy();
    SFX.catchFanfare(isBigJackpot);
    SFX.streakChord(state.catchStreak);

    state.hitStopTimer = 0.08;
    state.shake = rar.order >= 4 ? 20 : 12;

    // Bestiary & Treasury update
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
    punchCashPill();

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

    const discoveredCount = getBestiaryCount();
    for (let i = 0; i < BESTIARY_MILESTONES.length; i++) {
      const ms = BESTIARY_MILESTONES[i];
      if (discoveredCount >= ms.count && cloudState.claimedMilestones.indexOf(ms.count) === -1) {
        cloudState.claimedMilestones.push(ms.count);
        cloudState.cash += ms.bonus;
        showToast(`${ms.count}/24 BESTIARY BONUS +${formatMoney(ms.bonus)}`, 'gold');
      }
    }

    advanceMicroQuest('catch', { fish, mutation: state.hookedMutation, streak: state.catchStreak });

    if (!state.pendingChest && Math.random() < CHEST_BONUS_CHANCE) {
      state.pendingChest = { isMythic: rar.order >= 4, source: 'bonus' };
      showToast('BONUS SUNKEN TREASURE CHEST HOOKED', 'gold');
    }

    saveCloudState();

    state.lastCatch = {
      fish, weight: state.hookedWeight, mutation: state.hookedMutation,
      value: state.hookedValue, water: getWaterDef(cloudState.activeWater),
      rod: getEquippedRod(), isNewDiscovery, isNewRecord,
      hasChest: Boolean(state.pendingChest),
    };

    // Trigger heroic 3D Ocean Breach Leap!
    state.phase = 'LEAPING';
    state.leapT = 0;
    state.leapFrozen = false;
    state.leapStart = { x: state.bobberPos.x, y: -0.4, z: state.bobberPos.z };
    if (!gfx.activeFish3D) spawnActiveFish3D(fish, state.hookedMutation);

    spawn3DSplash(state.bobberPos.x, 0, state.bobberPos.z, rar.order >= 4 ? 46 : 30, rar.order >= 4 ? 7.2 : 5.6, 0xffffff);
    spawn3DRipple(state.bobberPos.x, state.bobberPos.z, rar.order >= 4 ? 6.8 : 4.8, rar.hex, 1.35);
    spawn3DCoinBurst(state.bobberPos.x, 0.5, state.bobberPos.z, clamp(12 + rar.order * 4, 12, 32));

    const headline = rar.order >= 5
      ? `MYTHIC ${fish.name.toUpperCase()}!`
      : (state.hookedMutation ? `${state.hookedMutation.short} ${fish.name.toUpperCase()}` : fish.name.toUpperCase());
    spawnCallout(state.bobberPos.x, 3.2, state.bobberPos.z, headline, rar.color, rar.order >= 4 ? 26 : 22);
    spawnCallout(state.bobberPos.x, 2.2, state.bobberPos.z, `+${formatMoney(state.hookedValue)}`, '#8e691e', 25);
    if (streakMeta.label) {
      spawnCallout(state.bobberPos.x, 1.3, state.bobberPos.z, streakMeta.label, '#c2410c', 18);
    }

    updateHudUI();
  }

  function showCatchRevealModal() {
    state.phase = 'REVEAL';
    state.bobberVisible = false;
    const c = state.lastCatch;
    if (!c || !ui || !ui.catchOverlay) {
      if (state.pendingChest) openSunkenChest(state.pendingChest.isMythic);
      else state.phase = 'IDLE';
      return;
    }

    const rar = RARITIES[c.fish.rarity];
    ui.catchCard.className = 'sf-modal catch-card tier-' + c.fish.rarity;
    ui.catchRarityPill.className = 'rarity-pill r-' + c.fish.rarity;
    ui.catchRarityPill.textContent = rar.label;

    if (c.mutation) {
      ui.catchMutationPill.className = 'mutation-pill ' + c.mutation.cls;
      ui.catchMutationPill.textContent = c.mutation.label;
      ui.catchMutationPill.classList.remove('hidden');
    } else {
      ui.catchMutationPill.classList.add('hidden');
    }

    ui.catchDiscoveryPill.classList.toggle('hidden', !c.isNewDiscovery);
    ui.catchName.textContent = c.fish.name;
    ui.catchSub.textContent = `${c.water.name} · ${c.rod.name}`;
    ui.catchWeight.textContent = formatWeight(c.weight);
    ui.catchValue.textContent = '+' + formatMoney(c.value);
    ui.catchRecordBanner.classList.toggle('hidden', !c.isNewRecord);

    const hasPendingChest = Boolean(state.pendingChest);
    ui.catchChestBanner.classList.toggle('hidden', !hasPendingChest);
    ui.castAgainBtn.textContent = hasPendingChest ? 'OPEN SUNKEN CHEST' : 'CAST AGAIN';
    ui.castAgainBtn.classList.toggle('chest-ready', hasPendingChest);
    ui.catchShareBtn.classList.toggle('highlight', rar.order >= 3 || c.isNewRecord);
    ui.catchShareStatus.textContent = '';

    if (catchCtx) {
      catchCtx.clearRect(0, 0, 320, 186);
      drawFishIllustration(catchCtx, c.fish, {
        x: 160, y: 95, scale: 1.25, mutation: c.mutation, showGlow: true,
      });
    }

    state.modalOpen = 'catch';
    ui.catchOverlay.classList.remove('hidden');
  }

  function dismissCatchModal() {
    if (ui && ui.catchOverlay) ui.catchOverlay.classList.add('hidden');
    if (state.modalOpen === 'catch') state.modalOpen = null;
    clearActiveFish3D();
    if (state.pendingChest) {
      openSunkenChest(state.pendingChest.isMythic);
      return;
    }
    if (state.phase === 'REVEAL' || state.phase === 'LEAPING') state.phase = 'IDLE';
    updateHudUI();
  }

  // ===== INERTIA TENSION REEL MINIGAME =====
  function stepReelMinigame(dt) {
    const cfg = getCfg();
    const rod = getEquippedRod();
    const rar = RARITIES[state.hookedFish.rarity];
    const tension = clamp(cfg.reelTension, 0.4, 2.0);
    const holding = state.pointerDown || state.spaceDown;

    state.reelElapsed += dt;

    // 1. Player Catch Bar Inertia Physics
    const barHalf = rod.barWidth * 0.5;
    const accel = 2.68 * (0.76 + 0.24 * rod.control);
    const maxSpeed = 1.18 * (0.86 + 0.14 * rod.control);
    state.barVel += (holding ? 1 : -1) * accel * dt;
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

    // 2. Fish AI (scales from Common glide -> Mythic 3-stage thrash/juke/lunge)
    state.fishHoldTimer -= dt;
    state.fishStageTimer -= dt;
    if (rar.key === 'mythic' && state.fishStageTimer <= 0) {
      const modes = ['thrash', 'juke', 'lunge'];
      state.fishAiMode = modes[Math.floor(Math.random() * modes.length)];
      state.fishStageTimer = randRange(0.75, 1.35);
    }

    if (state.fishHoldTimer <= 0) {
      if (rar.key === 'mythic' && state.fishAiMode === 'juke') {
        state.fishTarget = state.fishPos < 0.5 ? randRange(0.68, 0.93) : randRange(0.07, 0.32);
        state.fishHoldTimer = randRange(0.16, 0.30);
      } else if (rar.key === 'mythic' && state.fishAiMode === 'lunge') {
        state.fishTarget = Math.random() < 0.5 ? randRange(0.05, 0.18) : randRange(0.82, 0.95);
        state.fishHoldTimer = randRange(0.28, 0.50);
      } else if (Math.random() < rar.jukeChance) {
        state.fishTarget = state.barPos > 0.5 ? randRange(0.07, 0.38) : randRange(0.62, 0.93);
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
    state.fishVel = lerp(state.fishVel, desiredVel, clamp((rar.order >= 4 ? 11.5 : 6.8) * dt, 0, 1));
    const jitter = rar.thrash > 0 ? Math.sin(state.reelElapsed * (14 + rar.order * 3)) * rar.thrash * 0.22 * tension : 0;
    state.fishPos = clamp(state.fishPos + (state.fishVel + jitter) * dt, 0.04, 0.96);

    // 3. Overlap Check & Progress
    state.reelInZone = Math.abs(state.fishPos - state.barPos) <= (barHalf + 0.032);
    if (state.reelInZone) {
      state.reelProgress += rar.fillRate * rod.fillMult * dt;
      state.dangerVignette = Math.max(0, state.dangerVignette - dt * 3.0);
      state.rodBend = lerp(state.rodBend, 0.85, clamp(dt * 8, 0, 1));
      SFX.reelClick(state.reelProgress, rar.order);
      state.reelSparkAccum += dt;
      if (state.reelSparkAccum > 0.14) {
        state.reelSparkAccum = 0;
        spawn3DSplash(state.bobberPos.x, 0, state.bobberPos.z, 4, 3.0, 0xe8fbff);
        spawn3DRipple(state.bobberPos.x, state.bobberPos.z, 2.8, 0xffffff, 0.65);
      }
      state.reelHapticAccum += dt;
      if (state.reelHapticAccum > 0.26) {
        state.reelHapticAccum = 0;
        hapticLight();
      }
    } else {
      state.reelProgress -= (rar.drainRate * tension / rod.resistMult) * dt;
      state.dangerVignette = Math.min(1, state.dangerVignette + dt * 2.8);
      state.shake = Math.max(state.shake, state.reelProgress < 0.25 ? 7 : 3.2);
      state.rodBend = lerp(state.rodBend, 1.08, clamp(dt * 10, 0, 1));
      SFX.lineCreak();
    }

    state.reelPeakProgress = Math.max(state.reelPeakProgress, clamp(state.reelProgress, 0, 1));

    // Rare+ Heartbeat Pulse (65Hz Web Audio!)
    if (rar.order >= 2 || state.isMythicTeaseCast) {
      state.heartbeatTimer -= dt;
      const hbRate = lerp(0.72, 0.34, clamp(state.reelProgress, 0, 1));
      if (state.heartbeatTimer <= 0) {
        state.heartbeatTimer = hbRate;
        state.heartbeatFlash = 1.0;
        SFX.heartbeat(0.75 + rar.order * 0.14 + state.reelProgress * 0.45);
      }
    }

    // Move bobber dynamically as fish thrashes across the 3D ocean!
    const pullZ = lerp(state.bobberTarget.z, 0.8, clamp(state.reelProgress, 0, 1) * 0.52);
    const thrashX = state.bobberTarget.x + (state.fishPos - 0.5) * 4.2;
    state.bobberPos.x = lerp(state.bobberPos.x, thrashX, clamp(dt * 6.5, 0, 1));
    state.bobberPos.z = lerp(state.bobberPos.z, pullZ, clamp(dt * 4.5, 0, 1));

    if (state.reelProgress >= 1.0) {
      state.reelProgress = 1.0;
      onCatchComplete();
    } else if (state.reelProgress <= 0.0) {
      state.reelProgress = 0.0;
      onLineSnapped();
    }
  }

  // ===== MAIN SIMULATION STEP =====
  function stepSimulation(rawDt) {
    const dt = clamp(rawDt || 0.016, 0.001, 0.05);
    state.fpsAvg = lerp(state.fpsAvg, 1 / dt, 0.06);

    if (state.hitStopTimer > 0) {
      state.hitStopTimer -= dt;
      return;
    }
    state.time += dt;

    // Rolling Cash Counter & Pop Decay
    if (state.displayCash !== cloudState.cash) {
      const diff = cloudState.cash - state.displayCash;
      if (Math.abs(diff) < 1) state.displayCash = cloudState.cash;
      else state.displayCash += diff * clamp(dt * 11, 0, 1);
      const rounded = Math.round(state.displayCash);
      if (rounded !== state.lastRenderedCash && ui && ui.cashVal) {
        state.lastRenderedCash = rounded;
        ui.cashVal.textContent = formatMoney(rounded);
      }
    }
    if (state.cashPopTimer > 0) {
      state.cashPopTimer -= dt;
      if (state.cashPopTimer <= 0 && ui && ui.cashPill) ui.cashPill.classList.remove('pop');
    }
    if (state.questCompleteFlash > 0) {
      state.questCompleteFlash = Math.max(0, state.questCompleteFlash - dt);
      if (state.questCompleteFlash === 0) updateQuestHud();
    }

    state.shake = Math.max(0, state.shake - dt * 36);
    state.heartbeatFlash = Math.max(0, state.heartbeatFlash - dt * 2.8);
    state.lightningAlpha = Math.max(0, state.lightningAlpha - dt * 2.4);
    state.snapLineTimer = Math.max(0, state.snapLineTimer - dt);

    if (state.chestSpin.active) stepChestSpin(dt);

    // Abyssal Surge periodic event
    if (currentMode === 'play' && !state.modalOpen) {
      if (state.surgeActive) {
        state.surgeTimer -= dt;
        if (state.surgeTimer <= 0) {
          state.surgeActive = false;
          state.surgeTimer = 0;
          state.surgeCooldown = SURGE_INTERVAL;
          updateSurgeHud();
        }
      } else {
        state.surgeCooldown -= dt;
        if (state.surgeCooldown <= 0) activateAbyssalSurge();
      }
    }

    // Phase state machine
    if (state.phase === 'IDLE') {
      state.rodBend = lerp(state.rodBend, 0.06, clamp(dt * 5, 0, 1));
      state.rodSwing = lerp(state.rodSwing, 0, clamp(dt * 6, 0, 1));
      state.dangerVignette = Math.max(0, state.dangerVignette - dt * 2.5);
    } else if (state.phase === 'CASTING') {
      const spd = 1.42;
      state.castPower += state.castDir * spd * dt;
      if (state.castPower >= 1.0) { state.castPower = 1.0; state.castDir = -1; }
      else if (state.castPower <= 0.08) { state.castPower = 0.08; state.castDir = 1; }
      state.rodBend = lerp(state.rodBend, -0.35 - state.castPower * 0.48, clamp(dt * 10, 0, 1));
      state.rodSwing = lerp(state.rodSwing, -0.55 - state.castPower * 0.45, clamp(dt * 10, 0, 1));
    } else if (state.phase === 'CAST_FLIGHT') {
      state.flightT += dt * 2.15;
      const t = clamp(state.flightT, 0, 1);
      state.bobberPos.x = lerp(state.bobberStart.x, state.bobberTarget.x, t);
      state.bobberPos.z = lerp(state.bobberStart.z, state.bobberTarget.z, t);
      const arcH = Math.sin(t * Math.PI) * 4.4;
      state.bobberPos.y = lerp(state.bobberStart.y, 0.1, t) + arcH;
      state.rodSwing = lerp(state.rodSwing, 0.35, clamp(dt * 12, 0, 1));
      state.rodBend = lerp(state.rodBend, 0.28 * (1 - t), clamp(dt * 10, 0, 1));
      if (t >= 1) onBobberLand();
    } else if (state.phase === 'WAITING') {
      state.rodSwing = lerp(state.rodSwing, 0.08, clamp(dt * 5, 0, 1));
      state.rodBend = lerp(state.rodBend, 0.14, clamp(dt * 5, 0, 1));
      state.waitTimer -= dt;
      state.nibbleTimer -= dt;
      if (state.nibbleTimer <= 0 && state.waitTimer > 0.35) {
        state.nibbleTimer = 99;
        state.bobberDip = 0.28;
        SFX.splash(false);
        hapticLight();
        spawn3DRipple(state.bobberPos.x, state.bobberPos.z, 2.8, 0xe8fbff, 0.75);
      }
      if (state.waitTimer <= 0) triggerBite();
    } else if (state.phase === 'BITE') {
      state.biteTimer -= dt;
      state.rodBend = 0.52 + Math.sin(state.time * 28) * 0.12;
      if (state.biteTimer <= 0) onBiteMissed();
    } else if (state.phase === 'REELING') {
      stepReelMinigame(dt);
    } else if (state.phase === 'LEAPING') {
      if (!state.leapFrozen) {
        const isMythic = state.hookedFish && RARITIES[state.hookedFish.rarity].order >= 4;
        // Dramatic cinematic slow-mo at the breach apex!
        const apexSlow = (state.leapT > 0.28 && state.leapT < 0.72) ? (isMythic ? 0.42 : 0.62) : 1.0;
        state.leapT += dt * 0.92 * apexSlow;
        if (Math.random() < 0.42) {
          spawn3DSplash(state.leapStart.x, 0.1, state.leapStart.z, 2, 4.2, 0xf2fcff);
        }
        if (state.leapT >= 1.0) {
          state.leapT = 1.0;
          showCatchRevealModal();
        }
      }
    } else if (state.phase === 'RECOVER') {
      state.recoverTimer -= dt;
      state.rodBend = lerp(state.rodBend, 0, clamp(dt * 8, 0, 1));
      if (state.recoverTimer <= 0 && !state.modalOpen) state.phase = 'IDLE';
    }

    // Dynamic Camera Zoom (1.0 -> 1.15 during Reel Tension!)
    const targetZoom = state.phase === 'REELING'
      ? (1.06 + clamp(state.reelProgress, 0, 1) * 0.09)
      : (state.phase === 'LEAPING' ? 1.12 : 1.0);
    state.camZoom = lerp(state.camZoom, targetZoom, clamp(dt * 4.5, 0, 1));

    // Update Floating Callouts
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const f = state.floatingTexts[i];
      f.life -= dt;
      f.wy += dt * 1.15;
      if (f.life <= 0) state.floatingTexts.splice(i, 1);
    }

    // Periodic lightweight HUD refresh
    state.hudAccum += dt;
    if (state.hudAccum >= 0.2) {
      state.hudAccum = 0;
      if (state.surgeActive) updateSurgeHud();
    }

    step3DWorld(dt);
  }

  // ===== UPDATE 3D WORLD TRANSFORMS, WAVES, ROD BEND, LINE, FISH & FX =====
  function step3DWorld(dt) {
    if (!gfx.webglOk) return;
    const t = state.time;
    const w = getWaterDef(cloudState.activeWater);
    const amp = w.ocean.waveAmp;

    // 1. Ocean & Sky Shaders
    if (gfx.oceanMat) {
      gfx.oceanMat.uniforms.uTime.value = t;
      gfx.oceanMat.uniforms.uSurge.value = state.surgeActive ? 1.0 : state.lightningAlpha;
      const bobActive = (state.phase === 'WAITING' || state.phase === 'BITE' || state.phase === 'REELING')
        ? (state.phase === 'WAITING' ? 0.55 : 1.0) : 0.0;
      gfx.oceanMat.uniforms.uBobberInfo.value.set(state.bobberPos.x, state.bobberPos.z, bobActive);
    }
    if (gfx.skyMat) {
      gfx.skyMat.uniforms.uTime.value = t;
      gfx.skyMat.uniforms.uSurge.value = state.surgeActive ? 0.7 : state.lightningAlpha;
    }

    // 2. Biome Horizon Animation
    const animFn = gfx.biomeAnimators[w.id];
    if (animFn) animFn(t);

    // 3. Boat Bobbing & Pitching on Real 3D Waves
    if (gfx.boatGroup) {
      const bh = sampleWaveHeight(BOAT_BASE_X, BOAT_BASE_Z, t, amp);
      const sl = sampleWaveSlope(BOAT_BASE_X, BOAT_BASE_Z, t, amp);
      const tugRock = state.phase === 'REELING' ? Math.sin(t * 14) * 0.045 : 0;
      gfx.boatGroup.position.set(BOAT_BASE_X, bh - 0.14, BOAT_BASE_Z);
      gfx.boatGroup.rotation.x = clamp(-sl.dz * 0.42 + tugRock, -0.18, 0.18);
      gfx.boatGroup.rotation.z = clamp(sl.dx * 0.48 - state.rodBend * 0.04, -0.22, 0.22);
      if (gfx.boatWakeRing) {
        gfx.boatWakeRing.rotation.y = Math.sin(t * 0.9) * 0.08;
        const ws = 1.0 + Math.sin(t * 2.4) * 0.06;
        gfx.boatWakeRing.scale.set(2.1 * ws, 1, 3.6 * ws);
      }
    }

    // 4. Angler Posture & 8-Segment Parabolic Rod Bending
    if (gfx.anglerUpper && gfx.rodRoot) {
      const lean = state.phase === 'CASTING' ? (-0.28 - state.castPower * 0.25)
        : (state.phase === 'REELING' ? (-0.24 - state.rodBend * 0.14) : Math.sin(t * 1.4) * 0.03);
      gfx.anglerUpper.rotation.x = lerp(gfx.anglerUpper.rotation.x, lean, clamp(dt * 8, 0, 1));
      if (gfx.anglerScarf) gfx.anglerScarf.rotation.y = Math.sin(t * 4.5) * 0.16;

      const basePitch = -0.58 + state.rodSwing * 0.65 - (state.phase === 'REELING' ? 0.22 : 0);
      gfx.rodRoot.rotation.x = lerp(gfx.rodRoot.rotation.x, basePitch, clamp(dt * 10, 0, 1));
      const strainShake = state.phase === 'REELING' ? Math.sin(t * 36) * 0.035 : 0;
      for (let i = 0; i < gfx.rodSegments.length; i++) {
        const weight = (i + 1) / gfx.rodSegments.length;
        // Parabolic flex forward toward bobber when reeling, backward when charging cast!
        gfx.rodSegments[i].rotation.x = -state.rodBend * weight * 0.26 + strainShake * weight;
      }
      if (gfx.rodTierDecor) gfx.rodTierDecor.rotation.y = t * 1.8;
    }

    // 5. Bobber Floating on Real 3D Waves
    if (gfx.bobberGroup) {
      gfx.bobberGroup.visible = state.bobberVisible && state.phase !== 'LEAPING';
      if (state.phase !== 'CAST_FLIGHT') {
        state.bobberDip = Math.max(0, state.bobberDip - dt * 1.4);
        const wh = sampleWaveHeight(state.bobberPos.x, state.bobberPos.z, t, amp);
        const biteJump = state.phase === 'BITE' ? Math.sin(t * 34) * 0.26 - 0.18 : 0;
        const reelPull = state.phase === 'REELING' ? -0.14 + Math.sin(t * 22) * 0.12 : 0;
        state.bobberPos.y = wh - state.bobberDip + biteJump + reelPull;
      }
      gfx.bobberGroup.position.set(state.bobberPos.x, state.bobberPos.y, state.bobberPos.z);
      gfx.bobberGroup.rotation.z = Math.sin(t * 4.2) * 0.12;
      if (gfx.bobberBeaconMat) {
        if (state.phase === 'BITE') {
          gfx.bobberBeaconMat.emissive.setHex(0xff3b3b);
          gfx.bobberBeaconMat.emissiveIntensity = 2.6;
        } else if (state.castPerfect) {
          gfx.bobberBeaconMat.emissive.setHex(0xfde047);
          gfx.bobberBeaconMat.emissiveIntensity = 1.9;
        } else {
          gfx.bobberBeaconMat.emissive.setHex(0xfbbf24);
          gfx.bobberBeaconMat.emissiveIntensity = 1.25;
        }
      }
    }

    // 6. Real 3D Segmented Catenary Fishing Line (1 InstancedMesh)
    const showLine = (state.bobberVisible || state.phase === 'LEAPING') && state.phase !== 'RECOVER' && state.phase !== 'IDLE' && state.phase !== 'CASTING';
    if (gfx.rodTipAnchor && gfx.lineInst) {
      if (showLine) {
        gfx.rodTipAnchor.getWorldPosition(gfx.tmpV1);
        let endX = state.bobberPos.x;
        let endY = state.bobberPos.y + 0.35;
        let endZ = state.bobberPos.z;
        if (state.phase === 'LEAPING' && gfx.activeFish3D) {
          endX = gfx.activeFish3D.position.x;
          endY = gfx.activeFish3D.position.y;
          endZ = gfx.activeFish3D.position.z;
        }
        const taut = state.phase === 'REELING' || state.phase === 'BITE' || state.phase === 'LEAPING';
        const sag = taut ? 0.14 : 0.72;
        const n = 12;
        const rad = taut ? 0.018 : 0.013;
        gfx.lineInst.count = n;
        for (let i = 0; i < n; i++) {
          const u0 = i / n;
          const u1 = (i + 1) / n;
          const x0 = lerp(gfx.tmpV1.x, endX, u0);
          const y0 = lerp(gfx.tmpV1.y, endY, u0) - Math.sin(u0 * Math.PI) * sag;
          const z0 = lerp(gfx.tmpV1.z, endZ, u0);
          const x1 = lerp(gfx.tmpV1.x, endX, u1);
          const y1 = lerp(gfx.tmpV1.y, endY, u1) - Math.sin(u1 * Math.PI) * sag;
          const z1 = lerp(gfx.tmpV1.z, endZ, u1);
          gfx.tmpV3.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
          gfx.tmpV2.set(x1 - x0, y1 - y0, z1 - z0);
          const len = Math.max(0.01, gfx.tmpV2.length());
          gfx.tmpScl.set(rad, len, rad);
          gfx.tmpV2.divideScalar(len);
          gfx.tmpQ.setFromUnitVectors(gfx.tmpUp, gfx.tmpV2);
          gfx.tmpM4.compose(gfx.tmpV3, gfx.tmpQ, gfx.tmpScl);
          gfx.lineInst.setMatrixAt(i, gfx.tmpM4);
        }
        gfx.lineInst.instanceMatrix.needsUpdate = true;
      } else if (gfx.lineInst.count !== 0) {
        gfx.lineInst.count = 0;
      }
    }

    // 7. Ambient Swimming 3D Fish Silhouettes & Patrolling Colossal Boss Fin
    for (let i = 0; i < gfx.swimFish.length; i++) {
      const sf = gfx.swimFish[i];
      if (sf.attracted && (state.phase === 'WAITING' || state.phase === 'BITE')) {
        const dx = state.bobberPos.x - sf.x;
        const dz = state.bobberPos.z - sf.z;
        const d = Math.hypot(dx, dz);
        const targetA = d > 1.2 ? Math.atan2(dx, dz) : (Math.atan2(dx, dz) + Math.PI * 0.45);
        sf.ang = lerp(sf.ang, targetA, clamp(dt * 3.0, 0, 1));
      } else {
        sf.ang += Math.sin(t * 0.65 + sf.phase) * dt * 0.45;
      }
      sf.x += Math.sin(sf.ang) * sf.spd * dt;
      sf.z += Math.cos(sf.ang) * sf.spd * dt;
      if (sf.x < -11) sf.x = 11;
      if (sf.x > 11) sf.x = -11;
      if (sf.z < -18) sf.z = 2;
      if (sf.z > 3) sf.z = -17;
      const wh = Math.sin(sf.x * 0.28 + sf.z * 0.16 + t * 1.45) * 0.24 * amp;
      sf.g.position.set(sf.x, wh + sf.depth, sf.z);
      sf.g.rotation.y = sf.ang;
      sf.tail.rotation.y = Math.sin(t * 7.5 + sf.phase) * 0.42;
    }

    if (gfx.bossShadow) {
      const bs = gfx.bossShadow;
      if (bs.tease && (state.phase === 'WAITING' || state.phase === 'BITE')) {
        const dx = state.bobberPos.x - bs.x;
        const dz = state.bobberPos.z - bs.z;
        const d = Math.hypot(dx, dz);
        const tgt = d > 1.6 ? Math.atan2(dx, dz) : Math.atan2(dx, dz) + 1.35;
        bs.ang = lerp(bs.ang, tgt, clamp(dt * 3.2, 0, 1));
        bs.x += Math.sin(bs.ang) * 3.8 * dt;
        bs.z += Math.cos(bs.ang) * 3.8 * dt;
        bs.g.scale.setScalar(1.42);
      } else {
        bs.ang += dt * 0.24;
        bs.x = 3.5 + Math.cos(bs.ang) * 9.5;
        bs.z = -12.5 + Math.sin(bs.ang) * 5.2;
        bs.g.scale.setScalar(1.0);
      }
      const bwh = sampleWaveHeight(bs.x, bs.z, t, amp);
      bs.g.position.set(bs.x, bwh - 0.08, bs.z);
      bs.g.rotation.y = bs.ang + Math.PI * 0.5;
      bs.wakeMesh.rotation.y = t * 0.5; // Flat XZ wake spins cleanly on rotation.y!
      bs.g.visible = state.phase !== 'LEAPING';
    }

    // 8. Active Hooked / Breaching 3D Sea Monster Animation!
    if (gfx.activeFish3D) {
      const m = gfx.activeFish3D;
      if (state.phase === 'REELING') {
        m.visible = true;
        const wh = sampleWaveHeight(state.bobberPos.x, state.bobberPos.z, t, amp);
        const breachPulse = Math.max(0, Math.sin(t * 5.4)) * 0.85;
        m.position.set(state.bobberPos.x, wh - 0.45 + breachPulse, state.bobberPos.z);
        m.rotation.set(-0.35 - breachPulse * 0.25, Math.atan2(state.fishVel, 0.35) + Math.PI * 0.25, Math.sin(t * 14) * 0.22);
        animateFish3D(m, t, 1.4);
      } else if (state.phase === 'LEAPING') {
        m.visible = true;
        const lt = clamp(state.leapT, 0, 1);
        const isBig = state.hookedFish && (RARITIES[state.hookedFish.rarity].order >= 4);
        const peakH = (state.hookedFish && state.hookedFish.style === 'kraken') ? 3.4 : (isBig ? 4.4 : 3.6);
        const lx = lerp(state.leapStart.x, 0.45, lt);
        const lz = lerp(state.leapStart.z, -2.6, lt);
        const ly = -0.5 + Math.sin(lt * Math.PI) * peakH;
        m.position.set(lx, ly, lz);
        if (state.hookedFish && state.hookedFish.style === 'kraken') {
          m.rotation.set(Math.sin(lt * Math.PI) * 0.12, -0.35 + lt * 0.9, Math.sin(t * 4) * 0.1);
        } else {
          const pitch = lerp(-0.55, 0.55, lt);
          m.rotation.set(pitch, -1.28 + Math.sin(lt * Math.PI) * 0.18, Math.sin(t * 10) * 0.1);
        }
        animateFish3D(m, t, 1.8);
      } else {
        m.visible = false;
      }
    }

    // 9. Pooled 3D Expanding Ripple Rings (STRICT: rotation.y ONLY!), Water Spray & Gold Coins
    for (let i = 0; i < gfx.ripples3D.length; i++) {
      const r = gfx.ripples3D[i];
      if (!r.active) continue;
      r.age += dt;
      const p = r.age / r.maxAge;
      if (p >= 1) { r.active = false; r.m.visible = false; continue; }
      const sc = lerp(0.35, r.maxScale, 1 - Math.pow(1 - p, 2));
      const wh = sampleWaveHeight(r.x, r.z, t, amp);
      r.m.position.set(r.x, wh + 0.08, r.z);
      r.m.scale.set(sc, 1, sc);
      r.m.rotation.y = r.age * 0.7;
      r.mat.opacity = (1 - p) * 0.78;
    }

    let sprayActive = 0;
    gfx.tmpQ.set(0, 0, 0, 1);
    for (let i = 0; i < gfx.spray3D.length; i++) {
      const p = gfx.spray3D[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.vy -= 13.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const k = clamp(p.life / p.maxLife, 0, 1);
      const s = p.sz * k;
      gfx.tmpV1.set(p.x, p.y, p.z);
      gfx.tmpScl.set(s, s, s);
      gfx.tmpM4.compose(gfx.tmpV1, gfx.tmpQ, gfx.tmpScl);
      gfx.sprayInst.setMatrixAt(sprayActive, gfx.tmpM4);
      gfx.tmpCol.setHex(p.colorHex);
      gfx.sprayInst.setColorAt(sprayActive, gfx.tmpCol);
      sprayActive++;
    }
    if (gfx.sprayInst) {
      gfx.sprayInst.count = sprayActive;
      if (sprayActive > 0) {
        gfx.sprayInst.instanceMatrix.needsUpdate = true;
        if (gfx.sprayInst.instanceColor) gfx.sprayInst.instanceColor.needsUpdate = true;
      }
    }

    let coinActive = 0;
    for (let i = 0; i < gfx.coins3D.length; i++) {
      const c = gfx.coins3D[i];
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) {
        c.active = false;
        SFX.coin(state.coinStep++);
        continue;
      }
      c.vy -= 12.8 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.spin += dt * 9.5;
      gfx.tmpV1.set(c.x, c.y, c.z);
      gfx.tmpEuler.set(0, c.spin, 0);
      gfx.tmpQ.setFromEuler(gfx.tmpEuler);
      gfx.tmpScl.set(1, 1, 1);
      gfx.tmpM4.compose(gfx.tmpV1, gfx.tmpQ, gfx.tmpScl);
      gfx.coinInst.setMatrixAt(coinActive++, gfx.tmpM4);
    }
    if (gfx.coinInst) {
      gfx.coinInst.count = coinActive;
      if (coinActive > 0) gfx.coinInst.instanceMatrix.needsUpdate = true;
    }

    // 10. Dynamic Camera Framing & Smooth Tension Zoom (1.0 -> 1.15)
    if (gfx.camera) {
      const aspect = viewW / Math.max(1, viewH);
      const baseFov = aspect < 0.75 ? 49 : 41;
      const targetFov = baseFov / state.camZoom;
      if (Math.abs(targetFov - gfx.camera.fov) > 0.002) {
        gfx.camera.fov = targetFov;
        gfx.camera.updateProjectionMatrix();
      }

      let camX = -0.35;
      let camY = 5.85;
      let camZ = 16.4;
      let lookX = 0.25;
      let lookY = 1.15;
      let lookZ = -5.2;

      if (state.phase === 'REELING') {
        camX = lerp(-0.35, state.bobberPos.x * 0.28, 0.55);
        camY = 5.6;
        camZ = 14.2;
        lookX = lerp(0.25, state.bobberPos.x, 0.45);
        lookY = 0.35;
        lookZ = lerp(-4.5, state.bobberPos.z, 0.45);
      } else if (state.phase === 'LEAPING' && gfx.activeFish3D) {
        camX = 0.2;
        camY = 4.9;
        camZ = 14.2;
        lookX = gfx.activeFish3D.position.x * 0.55;
        lookY = clamp(gfx.activeFish3D.position.y * 0.65, 1.2, 3.2);
        lookZ = gfx.activeFish3D.position.z;
      }

      const sh = state.shake * 0.022;
      const sx = sh ? (Math.random() * 2 - 1) * sh : 0;
      const sy = sh ? (Math.random() * 2 - 1) * sh : 0;
      gfx.camera.position.x = lerp(gfx.camera.position.x, camX, clamp(dt * 4.2, 0, 1)) + sx;
      gfx.camera.position.y = lerp(gfx.camera.position.y, camY, clamp(dt * 4.2, 0, 1)) + sy;
      gfx.camera.position.z = lerp(gfx.camera.position.z, camZ, clamp(dt * 4.2, 0, 1));
      gfx.camera.lookAt(lookX, lookY, lookZ);
    }
  }

  // ===== RENDER 3D SCENE (2-PASS BLOOM + ACES FILMIC OR FALLBACK) =====
  function render3D() {
    if (!gfx.webglOk || !gfx.renderer || !gfx.scene || !gfx.camera) return;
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
  }

  // ===== RENDER DIEGETIC NAUTICAL BRASS & SEA-FOAM IVORY OVERLAY (#fxCanvas) =====
  function roundRectPath(g, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    g.beginPath();
    g.moveTo(x + rad, y);
    g.arcTo(x + w, y, x + w, y + h, rad);
    g.arcTo(x + w, y + h, x, y + h, rad);
    g.arcTo(x, y + h, x, y, rad);
    g.arcTo(x, y, x + w, y, rad);
    g.closePath();
  }

  function renderOverlay2D() {
    if (!fxCtx) return;
    const g = fxCtx;
    g.save();
    g.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
    g.clearRect(0, 0, viewW, viewH);

    // 1. Tension / Danger Edge Vignette during Rare+ / Out-of-Zone Reeling
    if (state.phase === 'REELING') {
      const rarOrder = state.hookedFish ? RARITIES[state.hookedFish.rarity].order : 0;
      const edgeInt = clamp(state.dangerVignette * 0.45 + state.heartbeatFlash * (rarOrder >= 2 ? 0.22 : 0), 0, 0.58);
      if (edgeInt > 0.01) {
        const vig = g.createRadialGradient(viewW * 0.5, viewH * 0.5, Math.min(viewW, viewH) * 0.28, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.72);
        const col = state.dangerVignette > 0.2 ? `rgba(205, 42, 42, ${edgeInt.toFixed(3)})` : `rgba(218, 165, 48, ${(edgeInt * 0.85).toFixed(3)})`;
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, col);
        g.fillStyle = vig;
        g.fillRect(0, 0, viewW, viewH);
      }
    }

    // 2. Lightning Surge Flash
    if (state.lightningAlpha > 0.02) {
      g.fillStyle = `rgba(220, 248, 255, ${(state.lightningAlpha * 0.35).toFixed(3)})`;
      g.fillRect(0, 0, viewW, viewH);
    }

    // 4. CASTING: Sleek Nautical Brass Gold-Zone Power Arc!
    if (state.phase === 'CASTING') {
      const boatScr = worldToScreen(BOAT_BASE_X + 0.6, 2.2, BOAT_BASE_Z);
      const cx = clamp(boatScr.x + 18, 96, viewW - 110);
      const cy = clamp(boatScr.y - 16, 150, viewH - 220);
      const rad = 64;
      const aStart = -Math.PI * 0.78;
      const aEnd = -Math.PI * 0.06;
      const span = aEnd - aStart;

      // Translucent sea-foam track
      g.beginPath();
      g.arc(cx, cy, rad, aStart, aEnd);
      g.lineWidth = 16;
      g.lineCap = 'round';
      g.strokeStyle = 'rgba(246, 251, 253, 0.88)';
      g.stroke();

      // Brass rim stroke
      g.beginPath();
      g.arc(cx, cy, rad, aStart, aEnd);
      g.lineWidth = 18;
      g.strokeStyle = 'rgba(197, 155, 67, 0.55)';
      g.stroke();
      g.beginPath();
      g.arc(cx, cy, rad, aStart, aEnd);
      g.lineWidth = 13;
      g.strokeStyle = '#d7ecf4';
      g.stroke();

      // Gold Zone band (0.78..0.92)
      const gA0 = aStart + PERFECT_LO * span;
      const gA1 = aStart + PERFECT_HI * span;
      g.beginPath();
      g.arc(cx, cy, rad, gA0, gA1);
      g.lineWidth = 13;
      g.lineCap = 'butt';
      g.strokeStyle = '#eab308';
      g.stroke();

      // Fill arc to current castPower
      const curA = aStart + clamp(state.castPower, 0, 1) * span;
      const inGold = state.castPower >= PERFECT_LO && state.castPower <= PERFECT_HI;
      g.beginPath();
      g.arc(cx, cy, rad, aStart, curA);
      g.lineWidth = 8;
      g.lineCap = 'round';
      g.strokeStyle = inGold ? '#f59e0b' : '#0b8ba3';
      g.stroke();

      // Brass needle knob
      const nx = cx + Math.cos(curA) * rad;
      const ny = cy + Math.sin(curA) * rad;
      g.beginPath();
      g.arc(nx, ny, 9.5, 0, Math.PI * 2);
      g.fillStyle = inGold ? '#fef08a' : '#ffffff';
      g.fill();
      g.lineWidth = 2.6;
      g.strokeStyle = inGold ? '#8e691e' : '#0f2940';
      g.stroke();

      g.font = '800 11px ui-rounded, system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillStyle = '#0f2940';
      g.fillText(inGold ? 'GOLD ZONE! +40%' : 'RELEASE TO CAST', cx, cy + 16);
    }

    // 5. BITE EXCLAMATION (!) Over 3D Bobber
    if (state.phase === 'BITE') {
      const bScr = worldToScreen(state.bobberPos.x, state.bobberPos.y + 1.25, state.bobberPos.z);
      const bx = clamp(bScr.x, 58, viewW - 58);
      const by = clamp(bScr.y, 120, viewH - 210);
      const pulse = 1.0 + Math.sin(state.time * 24) * 0.1;

      g.save();
      g.translate(bx, by);
      g.scale(pulse, pulse);
      g.beginPath();
      g.arc(0, 0, 28, 0, Math.PI * 2);
      g.fillStyle = state.isMythicTeaseCast ? '#fff0f6' : '#fffdf5';
      g.fill();
      g.lineWidth = 3.5;
      g.strokeStyle = state.isMythicTeaseCast ? '#c02685' : '#d94646';
      g.stroke();

      g.fillStyle = state.isMythicTeaseCast ? '#c02685' : '#c82828';
      g.font = '900 32px Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('!', 0, 1);

      roundRectPath(g, -58, 34, 116, 22, 11);
      g.fillStyle = 'rgba(246, 251, 253, 0.94)';
      g.fill();
      g.lineWidth = 1.4;
      g.strokeStyle = '#c59b43';
      g.stroke();
      g.fillStyle = '#0f2940';
      g.font = '800 11px ui-rounded, system-ui, sans-serif';
      g.fillText('TAP TO HOOK!', 0, 45.5);
      g.restore();
    }

    // 6. INERTIA TENSION REEL BAR (Bespoke Nautical Brass & Sea-Foam Ivory Instrument!)
    if (state.phase === 'REELING' && state.hookedFish) {
      const rod = getEquippedRod();
      const rar = RARITIES[state.hookedFish.rarity];
      const barW = Math.min(viewW - 44, 420);
      const barH = 32;
      const bx = (viewW - barW) * 0.5;
      const by = viewH - 178;

      // Outer sea-foam ivory & maritime brass instrument casing
      roundRectPath(g, bx - 10, by - 36, barW + 20, 98, 20);
      g.fillStyle = 'rgba(246, 251, 253, 0.92)';
      g.fill();
      g.lineWidth = 2.0;
      g.strokeStyle = state.reelInZone ? '#c59b43' : '#d94646';
      g.stroke();

      // Header row: Fish rarity + % + Tension instruction
      const pctNum = Math.round(clamp(state.reelProgress, 0, 1) * 100);
      g.font = '800 11px Georgia, serif';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillStyle = rar.color;
      g.fillText(`${rar.label} BITE · ${pctNum}%`, bx + 4, by - 18);

      g.font = '800 11px ui-rounded, system-ui, sans-serif';
      g.textAlign = 'right';
      g.fillStyle = state.reelInZone ? '#178d62' : '#c82828';
      g.fillText(state.reelInZone ? 'HOLD / RELEASE TO LOCK' : 'LOSING TENSION!', bx + barW - 4, by - 18);

      // Tension Track
      roundRectPath(g, bx, by, barW, barH, 16);
      g.fillStyle = '#d6eaf2';
      g.fill();
      g.lineWidth = 1.5;
      g.strokeStyle = 'rgba(15, 41, 64, 0.22)';
      g.stroke();

      // Player Catch Zone Bar
      const zoneW = rod.barWidth * barW;
      const zoneX = bx + state.barPos * barW - zoneW * 0.5;
      roundRectPath(g, zoneX, by + 3, zoneW, barH - 6, 12);
      const zg = g.createLinearGradient(zoneX, by, zoneX, by + barH);
      if (state.reelInZone) {
        zg.addColorStop(0, '#34d399');
        zg.addColorStop(1, '#12805a');
      } else {
        zg.addColorStop(0, '#f5c762');
        zg.addColorStop(1, '#c59b43');
      }
      g.fillStyle = zg;
      g.fill();
      g.lineWidth = 1.5;
      g.strokeStyle = '#ffffff';
      g.stroke();

      // Fish Marker Emblem (clean vector fish silhouette inside brass ring!)
      const fx = bx + state.fishPos * barW;
      const fy = by + barH * 0.5;
      g.save();
      g.translate(fx, fy);
      g.beginPath();
      g.arc(0, 0, 13.5, 0, Math.PI * 2);
      g.fillStyle = '#ffffff';
      g.fill();
      g.lineWidth = 2.4;
      g.strokeStyle = rar.color;
      g.stroke();
      g.fillStyle = '#0f2940';
      g.beginPath();
      g.ellipse(1.5, 0, 6.2, 3.8, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(-4, 0);
      g.lineTo(-8.5, -4);
      g.lineTo(-8.5, 4);
      g.closePath();
      g.fill();
      g.restore();

      // Catch Progress Gauge underneath (cleanly inside brass casing!)
      const progY = by + barH + 10;
      const progH = 11;
      roundRectPath(g, bx, progY, barW, progH, 5.5);
      g.fillStyle = '#d6eaf2';
      g.fill();
      const fillW = Math.max(8, clamp(state.reelProgress, 0, 1) * barW);
      roundRectPath(g, bx, progY, fillW, progH, 5.5);
      const pg = g.createLinearGradient(bx, progY, bx + barW, progY);
      pg.addColorStop(0, '#0b8ba3');
      pg.addColorStop(0.7, '#178d62');
      pg.addColorStop(1, '#d99a1e');
      g.fillStyle = pg;
      g.fill();
    }

    // 7. World-Space Floating Callouts
    for (let i = 0; i < state.floatingTexts.length; i++) {
      const f = state.floatingTexts[i];
      const scr = worldToScreen(f.wx, f.wy, f.wz);
      const alpha = clamp(f.life / (f.maxLife * 0.55), 0, 1);
      g.save();
      g.globalAlpha = alpha;
      g.font = `800 ${f.size}px Georgia, serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 4.5;
      g.strokeStyle = 'rgba(246, 251, 253, 0.95)';
      g.strokeText(f.text, clamp(scr.x, 80, viewW - 80), clamp(scr.y, 90, viewH - 120));
      g.fillStyle = f.color;
      g.fillText(f.text, clamp(scr.x, 80, viewW - 80), clamp(scr.y, 90, viewH - 120));
      g.restore();
    }

    g.restore();
  }

  // ===== 2D PROCEDURAL FISH PORTRAIT ILLUSTRATION (FOR REVEAL, BESTIARY & TROPHY CARD) =====
  function drawFishIllustration(c, fish, opts) {
    const x = opts.x || 160;
    const y = opts.y || 95;
    const sc = opts.scale || 1.0;
    const mut = opts.mutation || null;
    const loadedImg = fish.spriteId ? getLoadedSprite(fish.spriteId) : null;

    c.save();
    c.translate(x, y);

    if (opts.showGlow) {
      const glowCol = mut ? mut.color : RARITIES[fish.rarity].color;
      const rg = c.createRadialGradient(0, 0, 10, 0, 0, 92 * sc);
      rg.addColorStop(0, glowCol + '55');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = rg;
      c.beginPath();
      c.arc(0, 0, 92 * sc, 0, Math.PI * 2);
      c.fill();
    }

    if (loadedImg && !mut) {
      const aspect = loadedImg.naturalWidth / Math.max(1, loadedImg.naturalHeight);
      const drawH = 128 * sc;
      const drawW = drawH * aspect;
      c.drawImage(loadedImg, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      c.restore();
      return;
    }

    c.scale(sc, sc);
    const c1 = mut && mut.key === 'golden' ? '#fbbf24' : (mut && mut.key === 'abyssal' ? '#0f172a' : fish.c1);
    const c2 = mut && mut.key === 'golden' ? '#b45309' : (mut && mut.key === 'abyssal' ? '#06b6d4' : fish.c2);
    const finC = mut ? mut.color : fish.fin;
    const grad = c.createLinearGradient(-64, -36, 64, 36);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);

    if (fish.style === 'kraken') {
      // Stylized Kraken illustration
      c.strokeStyle = finC;
      c.lineWidth = 7;
      c.lineCap = 'round';
      for (let i = -3; i <= 3; i++) {
        c.beginPath();
        c.moveTo(i * 11, 8);
        c.quadraticCurveTo(i * 22, 34, i * 16 + Math.sin(i) * 14, 52);
        c.stroke();
      }
      c.fillStyle = grad;
      c.beginPath();
      c.ellipse(0, -14, 38, 44, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff8dc';
      c.beginPath(); c.arc(-13, -4, 6, 0, Math.PI * 2); c.arc(13, -4, 6, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#0f2940';
      c.beginPath(); c.arc(-13, -4, 2.8, 0, Math.PI * 2); c.arc(13, -4, 2.8, 0, Math.PI * 2); c.fill();
    } else if (fish.style === 'jelly') {
      c.strokeStyle = finC;
      c.lineWidth = 4;
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.moveTo(i * 12, 4);
        c.bezierCurveTo(i * 18, 22, i * 8, 36, i * 14, 50);
        c.stroke();
      }
      c.fillStyle = grad;
      c.beginPath();
      c.arc(0, 4, 36, Math.PI, 0);
      c.closePath();
      c.fill();
    } else {
      // Sculpted fish / shark / manta / wyrm vector illustration
      const isShark = fish.style === 'megalodon' || fish.style === 'shark' || fish.style === 'hammerhead';
      const isLong = fish.style === 'sword' || fish.style === 'barracuda' || fish.style === 'wyrm' || fish.style === 'eel';
      const rx = isShark ? 68 : (isLong ? 66 : 48);
      const ry = isShark ? 28 : (isLong ? 19 : 30);

      // Tail fin
      c.fillStyle = finC;
      c.beginPath();
      c.moveTo(-rx + 6, 0);
      c.lineTo(-rx - 30, -26);
      c.lineTo(-rx - 18, 0);
      c.lineTo(-rx - 30, 24);
      c.closePath();
      c.fill();

      // Dorsal fin
      c.beginPath();
      c.moveTo(-14, -ry + 4);
      c.quadraticCurveTo(4, -ry - (isShark ? 34 : 22), 20, -ry + 6);
      c.closePath();
      c.fill();

      // Main body
      c.fillStyle = grad;
      c.beginPath();
      c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = 'rgba(15, 41, 64, 0.22)';
      c.stroke();

      if (fish.style === 'sword') {
        c.strokeStyle = finC;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(rx - 4, -2);
        c.lineTo(rx + 36, -4);
        c.stroke();
      }

      // Eye
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(rx * 0.56, -ry * 0.24, 6.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#0f2940';
      c.beginPath();
      c.arc(rx * 0.59, -ry * 0.24, 3.2, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  function generateTrophyCardDataUrl(catchObj) {
    const cv = document.createElement('canvas');
    cv.width = 640;
    cv.height = 420;
    const c = cv.getContext('2d');
    const bg = c.createLinearGradient(0, 0, 0, 420);
    bg.addColorStop(0, '#f7fcfe');
    bg.addColorStop(1, '#dceff6');
    c.fillStyle = bg;
    c.fillRect(0, 0, 640, 420);

    c.strokeStyle = '#c59b43';
    c.lineWidth = 8;
    c.strokeRect(12, 12, 616, 396);

    const fish = catchObj ? catchObj.fish : getFishById(cloudState.bestCatchFishId || 'sun_perch');
    const val = catchObj ? catchObj.value : cloudState.bestCatchValue;
    const wt = catchObj ? catchObj.weight : cloudState.bestCatchWeight;
    const mut = catchObj ? catchObj.mutation : MUTATIONS.find(m => m.key === cloudState.bestCatchMutation) || null;

    c.fillStyle = '#0f2940';
    c.font = '700 22px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('ABYSS FISCH  ·  CAPTAIN\'S TROPHY LOG', 320, 52);

    drawFishIllustration(c, fish, { x: 320, y: 196, scale: 1.55, mutation: mut, showGlow: true });

    c.fillStyle = '#0f2940';
    c.font = '700 32px Georgia, serif';
    c.fillText(fish.name, 320, 322);
    c.fillStyle = '#46627a';
    c.font = '700 18px ui-rounded, system-ui, sans-serif';
    c.fillText(`${RARITIES[fish.rarity].label}${mut ? ' · ' + mut.label : ''} · ${formatWeight(wt || fish.wMin)}`, 320, 352);
    c.fillStyle = '#8e691e';
    c.font = '800 26px ui-rounded, system-ui, sans-serif';
    c.fillText(`VALUE ${formatMoney(val)}`, 320, 386);
    return cv.toDataURL('image/png');
  }

  function showTrophyShareModal(catchObj) {
    if (!ui || !ui.shareOverlay || !ui.sharePreviewImg) return;
    SFX.unlock();
    SFX.click();
    ui.sharePreviewImg.src = generateTrophyCardDataUrl(catchObj);
    ui.shareOverlay.classList.remove('hidden');
  }

  // ===== HUD, DOCK & MODAL RENDERERS (CACHED DOM WRITES) =====
  function updateSurgeHud() {
    if (!ui || !ui.surgeBanner) return;
    setCachedClass('sHid', ui.surgeBanner, 'hidden', !state.surgeActive);
    if (state.surgeActive) {
      setCachedText('sTim', ui.surgeTimer, Math.max(1, Math.ceil(state.surgeTimer)) + 's');
    }
  }

  function updateHudUI() {
    if (!ui) return;
    const water = getWaterDef(cloudState.activeWater);
    const rod = getEquippedRod();
    const bait = getActiveBaitDef();
    const sm = getStreakMeta(state.catchStreak);

    setCachedText('cash', ui.cashVal, formatMoney(Math.round(state.displayCash)));
    setCachedText('rodN', ui.rodNameText, rod.name);
    setCachedText('watT', ui.waterTagText, water.name.toUpperCase());
    setCachedText('bestC', ui.bestiaryCount, `${getBestiaryCount()}/${FISH_CATALOG.length}`);
    if (hudCache.snd !== cloudState.soundOn) {
      hudCache.snd = cloudState.soundOn;
      ui.muteIcon.innerHTML = cloudState.soundOn ? ICONS.soundOn : ICONS.soundOff;
    }

    if (bait) {
      setCachedText('baitT', ui.baitNameText, `${bait.name} x${cloudState.baits[bait.id]}`);
      setCachedClass('baitH', ui.baitPill, 'hidden', false);
    } else {
      setCachedClass('baitH', ui.baitPill, 'hidden', true);
    }

    const strCls = sm.label ? ('streak-badge' + (sm.tierClass ? ' ' + sm.tierClass : '')) : 'streak-badge hidden';
    if (sm.label) setCachedText('strT', ui.streakText, sm.label);
    if (hudCache.strCls !== strCls) { hudCache.strCls = strCls; ui.streakBadge.className = strCls; }

    setCachedClass('reelD', ui.hudBottom, 'reeling-dim', state.phase === 'REELING' || state.phase === 'BITE');

    const nextRod = RODS[cloudState.rodIdx + 1];
    if (nextRod) {
      setCachedText('rodSub', ui.rodDockSub, `Next ${formatMoney(nextRod.cost)}`);
      setCachedClass('rodDot', ui.rodNotifyDot, 'hidden', cloudState.cash < nextRod.cost);
    } else {
      setCachedText('rodSub', ui.rodDockSub, 'Max Tier');
      setCachedClass('rodDot', ui.rodNotifyDot, 'hidden', true);
    }

    const totalBaits = (cloudState.baits.worm || 0) + (cloudState.baits.shrimp || 0) + (cloudState.baits.chum || 0);
    setCachedText('baitSub', ui.baitDockSub, totalBaits > 0 ? `${totalBaits} casts left` : 'From $60');
    setCachedClass('baitDot', ui.baitNotifyDot, 'hidden', !(totalBaits === 0 && cloudState.cash >= BAITS[0].cost));

    renderWaterDock();
    updateSurgeHud();
    updateQuestHud();
  }

  function renderWaterDock() {
    if (!ui || !ui.waterDock) return;
    let sig = cloudState.activeWater + '|';
    for (let i = 0; i < WATERS.length; i++) {
      const w = WATERS[i];
      const u = cloudState.unlockedWaters.indexOf(w.id) !== -1;
      const can = !u && cloudState.cash >= w.unlockCost;
      sig += (u ? '1' : (can ? '2' : '0'));
    }
    if (hudCache.waterDockSig === sig) return;
    hudCache.waterDockSig = sig;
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
        `<span class="wb-ico">${ICONS[w.id]}</span>` +
        `<span class="wb-name">${w.shortName}</span>` +
        `<span class="wb-sub">${isActive ? 'ACTIVE' : (unlocked ? 'SAIL' : formatMoney(w.unlockCost))}</span>`;
      btn.addEventListener('click', e => { e.stopPropagation(); selectOrUnlockWater(w.id); });
      ui.waterDock.appendChild(btn);
    }
  }

  function selectOrUnlockWater(waterId, forceFree) {
    if (!forceFree && (state.phase === 'REELING' || state.phase === 'BITE')) return false;
    const w = getWaterDef(waterId);
    SFX.unlock();
    const unlocked = cloudState.unlockedWaters.indexOf(w.id) !== -1;
    if (!unlocked) {
      if (!forceFree && cloudState.cash < w.unlockCost) {
        hapticMedium();
        showToast(`Need ${formatMoney(w.unlockCost)} for ${w.name}`, 'danger');
        return false;
      }
      if (!forceFree) cloudState.cash -= w.unlockCost;
      cloudState.unlockedWaters.push(w.id);
      if (!forceFree) {
        SFX.upgrade();
        hapticHeavy();
        showToast(`UNLOCKED ${w.name.toUpperCase()}`, 'gold');
      }
    } else if (!forceFree) {
      SFX.click();
      hapticLight();
    }

    cloudState.activeWater = w.id;
    if (!forceFree) {
      state.phase = 'IDLE';
      state.bobberVisible = false;
      clearActiveFish3D();
    }
    applySeaBiome(w.id);
    saveCloudState();
    updateHudUI();
    return true;
  }

  function buyOrEquipRod(idx) {
    const rod = RODS[idx];
    if (!rod) return false;
    SFX.unlock();
    if (idx <= cloudState.rodIdx) { SFX.click(); return true; }
    if (cloudState.cash < rod.cost) { hapticMedium(); return false; }
    cloudState.cash -= rod.cost;
    cloudState.rodIdx = idx;
    updateRodVisuals(idx);
    SFX.upgrade();
    hapticHeavy();
    showToast(`EQUIPPED ${rod.name.toUpperCase()}`, 'gold');
    saveCloudState();
    updateHudUI();
    renderRodsModal();
    return true;
  }

  function buyBaitPack(baitId) {
    const bait = BAITS.find(b => b.id === baitId);
    if (!bait) return false;
    SFX.unlock();
    if (cloudState.cash < bait.cost) { hapticMedium(); return false; }
    cloudState.cash -= bait.cost;
    cloudState.baits[bait.id] = (cloudState.baits[bait.id] || 0) + bait.pack;
    cloudState.activeBait = bait.id;
    SFX.upgrade();
    hapticMedium();
    showToast(`+${bait.pack} ${bait.name.toUpperCase()} EQUIPPED`, 'info');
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
    ui.rodsCashSub.textContent = `Treasury: ${formatMoney(cloudState.cash)}`;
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
          `<div class="shop-swatch" style="background:${r.swatch}">${ICONS.rod}</div>` +
          `<div class="shop-info">` +
            `<div class="shop-name">${r.name}</div>` +
            `<div class="shop-stats">Zone ${Math.round(r.barWidth * 100)}% · Control ${r.control}x · Luck ${r.luck}x</div>` +
          `</div>` +
        `</div><div class="shop-action-col"></div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      if (equipped) { btn.className = 'item-btn active-tag'; btn.textContent = 'EQUIPPED'; btn.disabled = true; }
      else if (owned) { btn.className = 'item-btn equip'; btn.textContent = 'OWNED'; btn.disabled = true; }
      else {
        btn.className = 'item-btn buy';
        btn.textContent = formatMoney(r.cost);
        btn.disabled = !canBuy;
        btn.addEventListener('click', () => buyOrEquipRod(i));
      }
      row.querySelector('.shop-action-col').appendChild(btn);
      ui.rodsList.appendChild(row);
    }
  }

  function renderBaitsModal() {
    if (!ui || !ui.baitsList) return;
    ui.baitsCashSub.textContent = `Treasury: ${formatMoney(cloudState.cash)} · 5 casts per pack`;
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
          `<div class="shop-swatch" style="background:${b.swatch}">${ICONS.bait}</div>` +
          `<div class="shop-info">` +
            `<div class="shop-name">${b.name}${qty > 0 ? ' (x' + qty + ')' : ''}</div>` +
            `<div class="shop-stats">${b.desc}</div>` +
          `</div>` +
        `</div><div class="shop-action-col"></div>`;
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
        eqBtn.textContent = isEq ? 'ACTIVE' : 'EQUIP';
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
      chip.textContent = `${ms.count}/24 · ${done ? 'CLAIMED' : formatMoney(ms.bonus)}`;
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
        const mini = document.createElement('canvas');
        mini.width = 112;
        mini.height = 66;
        const mc = mini.getContext('2d');
        if (mc) drawFishIllustration(mc, f, { x: 56, y: 34, scale: 0.46, showGlow: false });
        thumb.appendChild(mini);
      } else {
        const q = document.createElement('span');
        q.className = 'best-unknown';
        q.textContent = '?';
        thumb.appendChild(q);
      }
      const nameEl = document.createElement('div');
      nameEl.className = 'best-name';
      nameEl.textContent = rec ? f.name : 'Undiscovered';
      const rarEl = document.createElement('div');
      rarEl.className = 'best-rarity';
      rarEl.style.color = rar.color;
      rarEl.textContent = `${getWaterDef(f.water).shortName.toUpperCase()} · ${rar.label}`;
      const metaEl = document.createElement('div');
      metaEl.className = 'best-meta';
      metaEl.textContent = rec ? `${formatWeight(rec.bestWeight)}${rec.bestMutation ? ' · ' + rec.bestMutation.toUpperCase() : ''}` : '---';
      card.append(thumb, nameEl, rarEl, metaEl);
      ui.bestiaryGrid.appendChild(card);
    }
  }

  function renderLeaderboardModal() {
    if (!ui || !ui.lbList) return;
    ui.lbSub.textContent = `Global Top 5 · Your Best: ${formatMoney(cloudState.bestCatchValue)}`;
    ui.lbList.innerHTML = '';
    const entries = state.globalLeaderboard;
    if (!entries || entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'lb-empty';
      empty.textContent = cloudState.bestCatchValue > 0
        ? `Your Biggest Catch: ${formatMoney(cloudState.bestCatchValue)}. Hook rarer Mythics to claim #1.`
        : 'Land your first catch to chart on the Global Top 5 Leaderboard.';
      ui.lbList.appendChild(empty);
      return;
    }
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const name = String(e.playerName || e.username || e.name || ('Captain ' + (i + 1))).slice(0, 20);
      const score = Number(e.score ?? e.value ?? 0);
      const row = document.createElement('div');
      row.className = 'lb-row' + (i === 0 ? ' rank-1' : '');
      row.innerHTML = `<span class="lb-rank"><span class="lb-pos">#${i + 1}</span><span>${name}</span></span><span class="lb-score">${formatMoney(score)}</span>`;
      ui.lbList.appendChild(row);
    }
  }

  function openModal(name) {
    if (state.phase === 'REELING' || state.phase === 'BITE') return;
    closeAllModals();
    SFX.unlock();
    SFX.click();
    state.modalOpen = name;
    if (name === 'rods') { renderRodsModal(); ui.rodsOverlay.classList.remove('hidden'); }
    else if (name === 'baits') { renderBaitsModal(); ui.baitsOverlay.classList.remove('hidden'); }
    else if (name === 'bestiary') { renderBestiaryModal(); ui.bestiaryOverlay.classList.remove('hidden'); }
    else if (name === 'leaderboard') {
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
        if (Array.isArray(d.claimedMilestones)) cloudState.claimedMilestones = d.claimedMilestones.slice();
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
    updateRodVisuals(cloudState.rodIdx);
    applySeaBiome(cloudState.activeWater);
    await refreshGlobalLeaderboard();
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
    try { await lib.addPlayerScoreToLeaderboard?.(score); } catch (_) {}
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
    if (state.phase === 'IDLE') startCastCharge();
    else if (state.phase === 'BITE') attemptHookSet();
  }

  function handlePressUp() {
    state.pointerDown = false;
    if (state.phase === 'CASTING') releaseCast();
  }

  function bindInputEvents() {
    window.addEventListener('resize', resizeViewport);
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
        if (state.modalOpen === 'catch') { dismissCatchModal(); return; }
        if (state.modalOpen === 'nearMiss') { dismissNearMissModal(); return; }
        if (state.modalOpen === 'chest') { if (state.chestSpin.settled) dismissChestModal(); return; }
        if (!state.spaceDown) { state.spaceDown = true; handlePressDown(); }
      }
    });
    window.addEventListener('keyup', e => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp') {
        state.spaceDown = false;
        handlePressUp();
      }
    });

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

    ui.castAgainBtn.addEventListener('click', () => { SFX.unlock(); SFX.click(); hapticLight(); dismissCatchModal(); });
    ui.catchOverlay.addEventListener('click', e => { if (e.target === ui.catchOverlay) dismissCatchModal(); });
    ui.catchShareBtn.addEventListener('click', () => showTrophyShareModal(state.lastCatch));

    ui.closeRodsBtn.addEventListener('click', closeAllModals);
    ui.closeBaitsBtn.addEventListener('click', closeAllModals);
    ui.closeBestiaryBtn.addEventListener('click', closeAllModals);
    ui.closeLeaderboardBtn.addEventListener('click', closeAllModals);
    [ui.rodsOverlay, ui.baitsOverlay, ui.bestiaryOverlay, ui.leaderboardOverlay].forEach(ov => {
      if (ov) ov.addEventListener('click', e => { if (e.target === ov) closeAllModals(); });
    });
    ui.lbShareBtn.addEventListener('click', () => showTrophyShareModal(null));

    const closeShare = () => { SFX.click(); ui.shareOverlay.classList.add('hidden'); };
    ui.closeShareBtn.addEventListener('click', closeShare);
    ui.closeShareDoneBtn.addEventListener('click', closeShare);

    ui.nearMissUpgradeBtn.addEventListener('click', () => {
      SFX.unlock();
      hapticMedium();
      const targetIdx = state.lastNearMiss ? state.lastNearMiss.nextRodIdx : Math.min(cloudState.rodIdx + 1, RODS.length - 1);
      const targetRod = RODS[targetIdx];
      dismissNearMissModal();
      if (targetRod && targetIdx > cloudState.rodIdx && cloudState.cash >= targetRod.cost) buyOrEquipRod(targetIdx);
      else openModal('rods');
    });
    ui.nearMissRetryBtn.addEventListener('click', () => { SFX.unlock(); SFX.click(); hapticLight(); dismissNearMissModal(); });
    ui.nearMissOverlay.addEventListener('click', e => { if (e.target === ui.nearMissOverlay) dismissNearMissModal(); });

    ui.chestCollectBtn.addEventListener('click', () => { SFX.unlock(); SFX.click(); hapticLight(); dismissChestModal(); });
    ui.chestOverlay.addEventListener('click', e => { if (e.target === ui.chestOverlay && state.chestSpin.settled) dismissChestModal(); });
  }

  // ===== FRAME LOOP =====
  let lastTs = 0;
  function frame(ts) {
    const dtMs = lastTs ? (ts - lastTs) : 16.67;
    const rawDt = dtMs / 1000;
    lastTs = ts;
    if (!perfGuard.tripped && gfx.post && gfx.post.enabled && dtMs > 0 && dtMs < 150) {
      if (perfGuard.warmup > 0) {
        perfGuard.warmup--;
      } else {
        perfGuard.accumMs += dtMs;
        perfGuard.frames++;
        if (perfGuard.frames >= 25) {
          if (perfGuard.accumMs / perfGuard.frames > 24) {
            gfx.post.enabled = false;
            perfGuard.tripped = true;
          }
          perfGuard.accumMs = 0;
          perfGuard.frames = 0;
        }
      }
    }
    stepSimulation(rawDt);
    render3D();
    renderOverlay2D();
    requestAnimationFrame(frame);
  }

  // ===== DOM MOUNT & ASTROCADE ENTRYPOINT =====
  function bindDOM() {
    ui = {
      canvas: document.getElementById('gameCanvas'),
      fxCanvas: document.getElementById('fxCanvas'),
      cashPill: document.getElementById('cashPill'),
      cashVal: document.getElementById('cashVal'),
      streakBadge: document.getElementById('streakBadge'),
      streakText: document.getElementById('streakText'),
      rodPill: document.getElementById('rodPill'),
      rodNameText: document.getElementById('rodNameText'),
      baitPill: document.getElementById('baitPill'),
      baitNameText: document.getElementById('baitNameText'),
      bestiaryBtn: document.getElementById('bestiaryBtn'),
      bestiaryCount: document.getElementById('bestiaryCount'),
      leaderboardBtn: document.getElementById('leaderboardBtn'),
      muteBtn: document.getElementById('muteBtn'),
      muteIcon: document.getElementById('muteIcon'),
      waterTag: document.getElementById('waterTag'),
      waterTagText: document.getElementById('waterTagText'),
      questBar: document.getElementById('questBar'),
      questFill: document.getElementById('questFill'),
      questText: document.getElementById('questText'),
      questProg: document.getElementById('questProg'),
      surgeBanner: document.getElementById('surgeBanner'),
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
      nearMissCanvas: document.getElementById('nearMissCanvas'),
      nearMissTitle: document.getElementById('nearMissTitle'),
      nearMissMeterFill: document.getElementById('nearMissMeterFill'),
      nearMissMeterLbl: document.getElementById('nearMissMeterLbl'),
      nearMissUpgradeBtn: document.getElementById('nearMissUpgradeBtn'),
      nearMissRetryBtn: document.getElementById('nearMissRetryBtn'),
      chestOverlay: document.getElementById('chestOverlay'),
      chestBadge: document.getElementById('chestBadge'),
      chestTitle: document.getElementById('chestTitle'),
      rouletteTrack: document.getElementById('rouletteTrack'),
      chestRewardBox: document.getElementById('chestRewardBox'),
      chestRewardIco: document.getElementById('chestRewardIco'),
      chestRewardName: document.getElementById('chestRewardName'),
      chestRewardSub: document.getElementById('chestRewardSub'),
      chestCollectBtn: document.getElementById('chestCollectBtn'),
    };
    if (ui.fxCanvas) fxCtx = ui.fxCanvas.getContext('2d');
    if (ui.catchFishCanvas) catchCtx = ui.catchFishCanvas.getContext('2d');
    if (ui.nearMissCanvas) nearMissCtx = ui.nearMissCanvas.getContext('2d');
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

    if (currentMode === 'edit') {
      try {
        lib.showGameParameters?.({
          name: 'ABYSS FISCH: MYTHIC CATCH',
          params: {
            'Reel Tension': {
              key: 'reelTension', type: 'slider', min: 0.5, max: 1.8, step: 0.05,
              onChange: val => { cfg.reelTension = clamp(Number(val) || 1.0, 0.5, 1.8); },
            },
            'Bite Speed': {
              key: 'biteSpeed', type: 'slider', min: 0.5, max: 2.0, step: 0.1,
              onChange: val => { cfg.biteSpeed = clamp(Number(val) || 1.0, 0.5, 2.0); },
            },
            'Mythic Luck': {
              key: 'mythicLuck', type: 'slider', min: 0.5, max: 4.0, step: 0.1,
              onChange: val => { cfg.mythicLuck = clamp(Number(val) || 1.0, 0.5, 4.0); },
            },
            'Starting Cash ($)': {
              key: 'startingCash', type: 'slider', min: 0, max: 10000, step: 100,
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

    if (document.body) {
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
      init3DWorld();
      bindInputEvents();
      updateHudUI();
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(frame);
      await loadCloudAndLeaderboard();
    } else {
      resizeViewport();
      updateHudUI();
    }
  }

  // ===== VERIFICATION & DEMO HOOK (window.__af3d) =====
  window.__af3d = {
    getState() {
      return {
        phase: state.phase,
        sea: cloudState.activeWater,
        cash: cloudState.cash,
        rod: getEquippedRod().name,
        streak: state.catchStreak,
        hookedFish: state.hookedFish ? state.hookedFish.id : null,
        reelProgress: Number(state.reelProgress.toFixed(2)),
        postEnabled: Boolean(gfx.post && gfx.post.enabled),
        webglOk: gfx.webglOk,
        viewW,
        viewH,
        fps: Math.round(state.fpsAvg),
      };
    },
    switchSea(seaId) {
      const target = WATERS.some(w => w.id === seaId) ? seaId : 'reef';
      selectOrUnlockWater(target, true);
      step3DWorld(0.016);
      render3D();
      renderOverlay2D();
      return this.getState();
    },
    demoReel(fishId) {
      closeAllModals();
      if (ui && ui.catchOverlay) ui.catchOverlay.classList.add('hidden');
      if (ui && ui.nearMissOverlay) ui.nearMissOverlay.classList.add('hidden');
      if (ui && ui.chestOverlay) ui.chestOverlay.classList.add('hidden');
      state.modalOpen = null;
      state.floatingTexts = [];
      for (let i = 0; i < gfx.coins3D.length; i++) { gfx.coins3D[i].active = false; }
      if (gfx.coinInst) gfx.coinInst.count = 0;
      for (let i = 0; i < gfx.ripples3D.length; i++) { gfx.ripples3D[i].active = false; gfx.ripples3D[i].m.visible = false; }
      const fish = getFishById(fishId || 'reef_megalodon');
      state.hookedFish = fish;
      state.hookedWeight = Math.round((fish.wMin + fish.wMax) * 0.55);
      state.hookedMutation = MUTATIONS[1];
      state.hookedValue = Math.round(fish.baseVal * 2.5);
      state.bobberVisible = true;
      state.bobberPos = { x: 1.4, y: 0, z: -2.6 };
      state.bobberTarget = { x: 1.4, y: 0, z: -2.6 };
      state.phase = 'REELING';
      state.reelProgress = 0.68;
      state.reelPeakProgress = 0.68;
      state.barPos = 0.54;
      state.fishPos = 0.58;
      state.reelInZone = true;
      state.rodBend = 0.92;
      state.camZoom = 1.12;
      state.catchStreak = Math.max(state.catchStreak, 3);
      spawnActiveFish3D(fish, state.hookedMutation);
      spawn3DRipple(1.4, -2.6, 4.2, RARITIES[fish.rarity].hex, 1.1);
      spawn3DSplash(1.4, 0, -2.6, 22, 5.0, 0xf2fcff);
      updateHudUI();
      step3DWorld(0.016);
      render3D();
      renderOverlay2D();
      return this.getState();
    },
    demoMythicBreach(fishId, mutationKey) {
      closeAllModals();
      if (ui && ui.catchOverlay) ui.catchOverlay.classList.add('hidden');
      state.modalOpen = null;
      state.floatingTexts = [];
      for (let i = 0; i < gfx.coins3D.length; i++) { gfx.coins3D[i].active = false; }
      if (gfx.coinInst) gfx.coinInst.count = 0;
      for (let i = 0; i < gfx.ripples3D.length; i++) { gfx.ripples3D[i].active = false; gfx.ripples3D[i].m.visible = false; }
      const fish = getFishById(fishId || (cloudState.activeWater === 'abyss' ? 'galaxy_kraken' : 'reef_megalodon'));
      const mut = MUTATIONS.find(m => m.key === mutationKey) || MUTATIONS[1];
      state.hookedFish = fish;
      state.hookedMutation = mut;
      state.hookedValue = fish.baseVal * mut.mult;
      state.phase = 'LEAPING';
      state.leapT = 0.48;
      state.leapFrozen = true;
      state.leapStart = { x: 1.2, y: -0.4, z: -2.6 };
      state.bobberPos = { x: 1.2, y: 0, z: -2.6 };
      state.bobberVisible = true;
      state.rodBend = 0.68;
      state.camZoom = 1.08;
      spawnActiveFish3D(fish, mut);
      spawn3DRipple(0.8, -2.6, 5.4, mut.hex, 1.3);
      spawn3DSplash(0.8, 0.2, -2.6, 36, 6.2, 0xf6fdff);
      spawn3DCoinBurst(0.8, 0.8, -2.6, 14);
      spawnCallout(0.8, 4.9, -2.6, `MYTHIC ${fish.name.toUpperCase()}!`, mut.color, 24);
      updateHudUI();
      step3DWorld(0.016);
      render3D();
      renderOverlay2D();
      return this.getState();
    },
  };

  window.run = run;
  window.__abyssFischSim = {
    state, cloudState, FISH_CATALOG, WATERS, RODS, BAITS, MICRO_QUESTS, CHEST_REWARDS,
    stepSimulation, startCastCharge, releaseCast, attemptHookSet,
    dismissCatchModal, dismissNearMissModal, dismissChestModal,
    openSunkenChest, getStreakMeta, buyOrEquipRod, buyBaitPack, selectOrUnlockWater,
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
