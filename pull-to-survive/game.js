(() => {
  'use strict';

  const THREE = window.THREE;

  // ===== WORLD & PHYSICS CONSTANTS =====
  const BOX_HALF_W = 4.4;
  const BOX_HALF_H = 5.0;
  const BOX_DEPTH = 2.1;
  const FRAME_THICK = 0.56;
  const FRAME_DEPTH = 2.86;

  const BEAD_WATER = 0;
  const BEAD_LAVA = 1;
  const BEAD_STONE = 2;
  const BEAD_GOLD = 3;

  const BEAD_R = 0.235;
  const WALL_T = 0.19;
  const PIN_T = 0.18;
  const BASE_GRAVITY = -19.8;
  const MAX_BEADS = 240;
  const MAX_FX = 180;

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  const DEFAULT_CONFIG = {
    gravityScale: 1.0,
    coinMultiplier: 1.0,
    pinSpeed: 1.0,
    bloomStrength: 0.24,
  };

  // ===== 4 UNLOCKABLE NORDIC WOODCRAFT THEMES =====
  const THEME_DEFS = [
    {
      id: 'birch',
      name: 'NORDIC BIRCH',
      cost: 0,
      swatches: ['#d8ae78', '#ede0ca', '#c29056', '#e0a938'],
      frameBase: '#d8ae78',
      frameGrain: '#b8844c',
      backBase: '#eee0ca',
      backGrain: '#dccaa9',
      wallBase: '#c29056',
      wallGrain: '#9f6e3a',
      trimColor: '#875a32',
      pinColor: '#e4b247',
      pinEmissive: '#593b08',
      ringAccent: '#c85a3a',
      studioTint: '#fdf6eb',
    },
    {
      id: 'walnut',
      name: 'DANISH WALNUT',
      cost: 600,
      swatches: ['#6d4832', '#d7bea2', '#8f6246', '#e4a27c'],
      frameBase: '#6b4631',
      frameGrain: '#4d301f',
      backBase: '#d8c0a6',
      backGrain: '#c4a98b',
      wallBase: '#8c5e42',
      wallGrain: '#6a442d',
      trimColor: '#3f2618',
      pinColor: '#e6a57e',
      pinEmissive: '#5a2b14',
      ringAccent: '#4d7c68',
      studioTint: '#f9f1e4',
    },
    {
      id: 'teal',
      name: 'TEAL LACQUER',
      cost: 1400,
      swatches: ['#356f73', '#efe8db', '#d6b07c', '#e6c56f'],
      frameBase: '#377276',
      frameGrain: '#28585b',
      backBase: '#f0e9dc',
      backGrain: '#e0d6c4',
      wallBase: '#d4ae7b',
      wallGrain: '#b8905c',
      trimColor: '#234a4d',
      pinColor: '#ebd07e',
      pinEmissive: '#594712',
      ringAccent: '#c85a3a',
      studioTint: '#f5f5ee',
    },
    {
      id: 'royal',
      name: 'ROYAL GOLD',
      cost: 2800,
      swatches: ['#3b302a', '#f3e9d4', '#9e7442', '#ffd159'],
      frameBase: '#3b302a',
      frameGrain: '#241c18',
      backBase: '#f2e7d2',
      backGrain: '#e0d1b5',
      wallBase: '#a87d47',
      wallGrain: '#835e30',
      trimColor: '#d9a436',
      pinColor: '#ffd45e',
      pinEmissive: '#785006',
      ringAccent: '#b83c2a',
      studioTint: '#fcf5e6',
    },
  ];

  // ===== MICRO-GOALS =====
  const MICRO_GOAL_DEFS = [
    {
      id: 'pins',
      build(loop) {
        const target = 6 + loop * 4;
        const reward = 150 + loop * 75;
        return { id: 'pins', target, reward, label: p => `Pull ${target} Pins · ${Math.min(p, target)}/${target}` };
      },
    },
    {
      id: 'quench',
      build(loop) {
        const target = 1 + Math.min(3, loop);
        const reward = 200 + loop * 90;
        return { id: 'quench', target, reward, label: p => `Quench ${target} Lava Pool${target > 1 ? 's' : ''} · ${Math.min(p, target)}/${target}` };
      },
    },
    {
      id: 'goblins',
      build(loop) {
        const target = 2 + Math.min(3, loop);
        const reward = 260 + loop * 110;
        return { id: 'goblins', target, reward, label: p => `Defeat ${target} Goblins · ${Math.min(p, target)}/${target}` };
      },
    },
    {
      id: 'stages',
      build(loop) {
        const target = 2 + Math.min(2, Math.floor(loop * 0.5));
        const reward = 320 + loop * 130;
        return { id: 'stages', target, reward, label: p => `Clear ${target} Stages · ${Math.min(p, target)}/${target}` };
      },
    },
  ];

  const FALLBACK_LB = [
    { name: 'NORDIC_SVEN', score: 14850 },
    { name: 'BIRCH_ASTRID', score: 11200 },
    { name: 'BRASS_OTTO', score: 8640 },
    { name: 'CARVE_FREJA', score: 6150 },
    { name: 'PINE_MADS', score: 3920 },
    { name: 'OAK_LINNEA', score: 2180 },
  ];

  // ===== 12 HAND-CRAFTED ESCALATING PUZZLE STAGES =====
  // Coordinates inside X ∈ [-4.4, 4.4], Y ∈ [-5.0, 5.0]
  // Each pin: { ax, ay, bx, by, handleLen?, isBridge?, tag? } — pulls from a -> b outward!
  const STAGES = [
    // STAGE 01: Instant 5-second hook! Pull Water -> Cool Lava -> Drop Gold!
    {
      name: 'COOL THE LAVA',
      cue: 'COOL THE LAVA BEFORE DROPPING GOLD',
      baseReward: 180,
      hero: { x: 0.0, y: -4.35 },
      walls: [
        { x1: -0.1, y1: 4.95, x2: -0.1, y2: -0.58 },
        { x1: -4.4, y1: -1.8, x2: -1.55, y2: -3.55 },
        { x1: 4.4, y1: -1.8, x2: 1.55, y2: -3.55 },
      ],
      pins: [
        { ax: -0.1, ay: 2.05, bx: -4.4, by: 2.05, tag: 'water' },
        { ax: -4.4, ay: -0.78, bx: 4.4, by: -0.78, tag: 'release' },
      ],
      pools: [
        { type: BEAD_WATER, xMin: -3.8, xMax: -0.65, yMin: 2.55, yMax: 4.45, count: 28 },
        { type: BEAD_LAVA, xMin: -3.8, xMax: -0.65, yMin: -0.3, yMax: 1.35, count: 20 },
        { type: BEAD_GOLD, xMin: 0.45, xMax: 3.85, yMin: -0.25, yMax: 2.35, count: 26 },
      ],
      goblins: [],
      boulders: [],
      solution: [0, 1],
      failHints: {
        lavaHero: 'COOL THE LAVA WITH WATER FIRST!',
        lavaGold: 'LAVA MELTED THE GOLD — COOL IT FIRST!',
      },
    },

    // STAGE 02: Order matters! Drop Lava on Goblin FIRST -> Cool Lava -> Drop Gold!
    {
      name: 'BURN THE GOBLIN',
      cue: 'DEFEAT THE GOBLIN BEFORE COOLING LAVA',
      baseReward: 220,
      hero: { x: 0.0, y: -4.35 },
      walls: [
        { x1: 0.0, y1: 4.95, x2: 0.0, y2: 2.25 },
        { x1: -4.4, y1: 1.75, x2: -2.05, y2: 0.45 },
        { x1: -2.05, y1: 0.45, x2: -2.05, y2: -1.15 },
        { x1: 4.4, y1: 1.85, x2: 1.35, y2: 1.25 },
        { x1: 1.35, y1: 1.25, x2: 1.35, y2: -1.15 },
        { x1: -4.4, y1: -2.15, x2: -1.5, y2: -3.65 },
        { x1: 4.4, y1: -2.15, x2: 1.5, y2: -3.65 },
      ],
      pins: [
        { ax: 0.0, ay: 2.25, bx: -4.4, by: 2.25, tag: 'lava' },
        { ax: 0.0, ay: 2.25, bx: 4.4, by: 2.25, tag: 'water' },
        { ax: -2.15, ay: -1.35, bx: 4.4, by: -1.35, tag: 'release' },
      ],
      pools: [
        { type: BEAD_LAVA, xMin: -3.85, xMax: -0.55, yMin: 2.75, yMax: 4.45, count: 22 },
        { type: BEAD_WATER, xMin: 0.55, xMax: 3.85, yMin: 2.75, yMax: 4.45, count: 30 },
        { type: BEAD_GOLD, xMin: 1.85, xMax: 3.95, yMin: -0.85, yMax: 0.85, count: 24 },
      ],
      goblins: [{ x: -0.35, y: -0.55 }],
      boulders: [],
      solution: [0, 1, 2],
      failHints: {
        goblinHero: 'DROP LAVA ON THE GOBLIN BEFORE COOLING!',
        lavaHero: 'COOL THE LAVA WITH WATER BEFORE RELEASING!',
        lavaGold: 'COOL THE LAVA BEFORE OPENING THE GATE!',
      },
    },

    // STAGE 03: Side-Vent Drain! Drain Lava out the Left Copper Vent -> Drop Gold!
    {
      name: 'VENT THE MAGMA',
      cue: 'DRAIN LAVA OUT THE SIDE VENT FIRST',
      baseReward: 250,
      hero: { x: 0.35, y: -4.35 },
      ventLeft: [-1.45, 1.05],
      walls: [
        { x1: 0.25, y1: 4.95, x2: 0.25, y2: -0.35 },
        // Steep inner ramp nudging every Lava bead cleanly out the Left Vent
        { x1: 0.15, y1: 1.95, x2: -2.35, y2: -0.42 },
        { x1: -4.4, y1: -2.1, x2: -1.35, y2: -3.65 },
        { x1: 4.4, y1: -2.1, x2: 1.85, y2: -3.65 },
      ],
      pins: [
        // Angled 45° UP-LEFT vent stopper sticking proudly out clear of outer wood frame
        { ax: -3.55, ay: -0.95, bx: -4.4, by: -0.05, handleLen: 1.5, tag: 'vent' },
        // Gently left-tilted main floor pin cleanly above vent lip so 100% Lava drains!
        { ax: -4.4, ay: -0.95, bx: 4.4, by: -0.25, tag: 'release' },
      ],
      pools: [
        { type: BEAD_LAVA, xMin: -3.8, xMax: -0.35, yMin: 2.15, yMax: 4.45, count: 22 },
        { type: BEAD_GOLD, xMin: 0.8, xMax: 3.85, yMin: 0.05, yMax: 2.55, count: 26 },
      ],
      goblins: [],
      boulders: [],
      solution: [0, 1],
      failHints: {
        lavaHero: 'PULL THE LEFT VENT PIN TO DRAIN LAVA FIRST!',
        lavaGold: 'DRAIN THE LAVA OUT THE LEFT VENT FIRST!',
      },
    },

    // STAGE 04: Heavy Carved Stone Boulder crushes Goblin!
    {
      name: 'BOULDER CRUSH',
      cue: 'DROP THE STONE BOULDER ON THE GOBLIN',
      baseReward: 280,
      hero: { x: 0.0, y: -4.35 },
      walls: [
        { x1: 0.1, y1: 4.95, x2: 0.1, y2: 2.15 },
        { x1: -4.4, y1: 1.75, x2: -1.55, y2: 0.35 },
        { x1: -1.55, y1: 0.35, x2: -1.55, y2: -1.15 },
        { x1: 4.4, y1: 1.75, x2: 1.55, y2: 0.35 },
        { x1: 1.55, y1: 0.35, x2: 1.55, y2: -1.15 },
        { x1: -4.4, y1: -2.2, x2: -1.45, y2: -3.65 },
        { x1: 4.4, y1: -2.2, x2: 1.45, y2: -3.65 },
      ],
      pins: [
        { ax: 0.1, ay: 2.1, bx: -4.4, by: 2.1, tag: 'boulder' },
        { ax: 0.1, ay: 2.1, bx: 4.4, by: 2.1, tag: 'gold' },
        { ax: -1.7, ay: -1.35, bx: 4.4, by: -1.35, tag: 'release' },
      ],
      pools: [
        { type: BEAD_GOLD, xMin: 0.75, xMax: 3.85, yMin: 2.65, yMax: 4.4, count: 28 },
      ],
      goblins: [{ x: 0.0, y: -0.55 }],
      boulders: [{ x: -2.2, y: 3.05, r: 0.54 }],
      solution: [0, 1, 2],
      failHints: {
        goblinHero: 'CRUSH THE GOBLIN WITH THE BOULDER FIRST!',
        goblinGold: 'CRUSH THE GOBLIN BEFORE DROPPING GOLD!',
      },
    },

    // STAGE 05: Rescue Companion! Single Water Splitter quenches BOTH Lava Pools!
    {
      name: 'RESCUE BUDDY',
      cue: 'SPLIT WATER TO COOL BOTH LAVA POOLS',
      baseReward: 320,
      hero: { x: -2.15, y: -4.35 },
      companion: { x: 2.15, y: -4.35 },
      walls: [
        // Top water tank walls
        { x1: -2.55, y1: 4.95, x2: -2.55, y2: 2.45 },
        { x1: 2.55, y1: 4.95, x2: 2.55, y2: 2.45 },
        // Center roof splitter peak (splits water evenly left & right!)
        { x1: 0.0, y1: 1.8, x2: -0.95, y2: 0.95 },
        { x1: 0.0, y1: 1.8, x2: 0.95, y2: 0.95 },
        { x1: 0.0, y1: 1.55, x2: 0.0, y2: -1.1 },
        // Outer gold dividers separating Gold from Lava until cooled
        { x1: -2.55, y1: 1.55, x2: -2.55, y2: -1.05 },
        { x1: 2.55, y1: 1.55, x2: 2.55, y2: -1.05 },
        // Bottom center low divider
        { x1: 0.0, y1: -3.25, x2: 0.0, y2: -4.95 },
      ],
      pins: [
        { ax: -2.65, ay: 2.35, bx: 4.4, by: 2.35, tag: 'water' },
        { ax: 0.0, ay: -1.25, bx: -4.4, by: -1.25, tag: 'leftRelease' },
        { ax: 0.0, ay: -1.25, bx: 4.4, by: -1.25, tag: 'rightRelease' },
      ],
      pools: [
        { type: BEAD_WATER, xMin: -2.1, xMax: 2.1, yMin: 2.85, yMax: 4.55, count: 40 },
        { type: BEAD_LAVA, xMin: -2.15, xMax: -0.45, yMin: -0.75, yMax: 0.55, count: 16 },
        { type: BEAD_LAVA, xMin: 0.45, xMax: 2.15, yMin: -0.75, yMax: 0.55, count: 16 },
        { type: BEAD_GOLD, xMin: -3.95, xMax: -2.95, yMin: -0.75, yMax: 1.35, count: 15 },
        { type: BEAD_GOLD, xMin: 2.95, xMax: 3.95, yMin: -0.75, yMax: 1.35, count: 15 },
      ],
      goblins: [],
      boulders: [],
      solution: [0, 1, 2],
      failHints: {
        lavaHero: 'COOL BOTH LAVA POOLS WITH THE TOP WATER FIRST!',
        lavaCompanion: 'PROTECT YOUR BUDDY — COOL THE LAVA FIRST!',
        lavaGold: 'COOL THE LAVA BEFORE RELEASING GOLD!',
      },
    },

    // STAGE 06: The Decoy Brass Bridge! Leave Pin 1 in place, Crush Goblin, Drop Gold across Bridge!
    {
      name: 'THE BRASS BRIDGE',
      cue: 'LEAVE THE BRIDGE PIN IN PLACE!',
      baseReward: 360,
      hero: { x: 2.65, y: -4.35 },
      walls: [
        // Top divider separating Gold (left) and Boulder (right)
        { x1: 0.55, y1: 4.95, x2: 0.55, y2: 1.9 },
        // Bottom Lava Pit divider protecting Hero
        { x1: 0.95, y1: -2.15, x2: 0.95, y2: -4.95 },
        // Short catch ledge under Goblin on right side (so Boulder hits Goblin cleanly, Gold bounces past into Hero!)
        { x1: 4.4, y1: -1.65, x2: 3.55, y2: -2.35 },
        // Guide lip on far left guiding Gold smoothly onto the Brass Bridge
        { x1: -4.4, y1: 0.88, x2: -3.45, y2: -0.02 },
      ],
      pins: [
        // Pin 0: THE BRIDGE PIN (sloped right over the Lava Pit — DO NOT PULL!)
        { ax: 1.1, ay: -1.68, bx: -4.4, by: -0.58, isBridge: true, tag: 'bridge' },
        // Pin 1: Top-Left Gold release
        { ax: 0.55, ay: 1.85, bx: -4.4, by: 1.85, tag: 'gold' },
        // Pin 2: Top-Right Boulder release
        { ax: 0.55, ay: 1.85, bx: 4.4, by: 1.85, tag: 'boulder' },
      ],
      pools: [
        { type: BEAD_LAVA, xMin: -3.9, xMax: 0.45, yMin: -4.65, yMax: -3.25, count: 28 },
        { type: BEAD_GOLD, xMin: -3.85, xMax: -0.25, yMin: 2.35, yMax: 4.35, count: 28 },
      ],
      goblins: [{ x: 2.55, y: -2.45, onShelf: true }],
      boulders: [{ x: 2.55, y: 2.85, r: 0.54 }],
      // Goblin stands on a small shelf that breaks on boulder impact (modeled via pin/shelf)
      goblinShelves: [{ x1: 1.85, y1: -3.05, x2: 3.35, y2: -3.05 }],
      solution: [2, 1],
      failHints: {
        lavaGold: 'DON\'T PULL THE BRIDGE PIN — GOLD NEEDS IT!',
        goblinGold: 'CRUSH THE GOBLIN WITH THE BOULDER FIRST!',
        goblinHero: 'CRUSH THE GOBLIN WITH THE BOULDER FIRST!',
      },
    },

    // STAGE 07: Double Smite! Lava+Water on Goblin A, Boulder on Goblin B, then Release Gold!
    {
      name: 'DOUBLE SMITE',
      cue: 'CLEAR BOTH GOBLINS & COOL THE LAVA',
      baseReward: 400,
      hero: { x: 0.0, y: -4.35 },
      walls: [
        // Top 3-way dividers
        { x1: -1.25, y1: 4.95, x2: -1.25, y2: 2.5 },
        { x1: 1.35, y1: 4.95, x2: 1.35, y2: 1.45 },
        // Water chute directing Top-Center Water into Mid-Left Goblin A pit
        { x1: 1.3, y1: 2.15, x2: -1.15, y2: 1.45 },
        // Mid vertical dividers separating Left Goblin A | Center Gold | Right Goblin B
        { x1: -1.2, y1: 1.4, x2: -1.2, y2: -1.3 },
        { x1: 1.35, y1: 1.45, x2: 1.35, y2: -1.3 },
        // Bottom funnel to Hero
        { x1: -4.4, y1: -2.25, x2: -1.45, y2: -3.7 },
        { x1: 4.4, y1: -2.25, x2: 1.45, y2: -3.7 },
      ],
      pins: [
        { ax: -1.25, ay: 2.45, bx: -4.4, by: 2.45, tag: 'lava' },
        { ax: -1.25, ay: 2.45, bx: 4.4, by: 2.45, tag: 'water' },
        { ax: 1.35, ay: 1.25, bx: 4.4, by: 1.25, tag: 'boulder' },
        { ax: 4.4, ay: -1.5, bx: -4.4, by: -1.5, tag: 'release' },
      ],
      pools: [
        { type: BEAD_LAVA, xMin: -3.9, xMax: -1.7, yMin: 2.95, yMax: 4.5, count: 20 },
        { type: BEAD_WATER, xMin: -0.8, xMax: 0.9, yMin: 2.95, yMax: 4.6, count: 26 },
        { type: BEAD_GOLD, xMin: -0.75, xMax: 0.9, yMin: -0.95, yMax: 0.95, count: 26 },
      ],
      goblins: [
        { x: -2.75, y: -0.7 },
        { x: 2.85, y: -0.7 },
      ],
      boulders: [{ x: 2.85, y: 2.1, r: 0.54 }],
      solution: [0, 1, 2, 3],
      failHints: {
        goblinHero: 'DEFEAT BOTH GOBLINS BEFORE OPENING THE BOTTOM PIN!',
        lavaHero: 'COOL THE LEFT LAVA WITH WATER BEFORE RELEASING!',
        lavaGold: 'COOL THE LAVA BEFORE OPENING THE BOTTOM PIN!',
      },
    },

    // STAGE 08: The Twin Tanks! Left Side Vent + Right Water Quench + Companion Rescue!
    {
      name: 'THE TWIN TANKS',
      cue: 'VENT LEFT LAVA & COOL RIGHT LAVA',
      baseReward: 440,
      hero: { x: -2.15, y: -4.35 },
      companion: { x: 2.15, y: -4.35 },
      ventLeft: [-1.85, 0.65],
      walls: [
        { x1: 0.0, y1: 4.95, x2: 0.0, y2: -1.05 },
        // Left tank divider (Lava on outer left, Gold on inner left)
        { x1: -1.5, y1: 3.5, x2: -1.5, y2: -0.92 },
        // Steep wedge pushing Left Lava cleanly out the Left Vent
        { x1: -1.6, y1: 1.65, x2: -2.65, y2: -0.68 },
        // Right tank divider (Lava inner right, Gold outer right)
        { x1: 2.6, y1: 1.7, x2: 2.6, y2: -0.95 },
        // Chute directing Top-Right Water into Mid-Right Lava pocket
        { x1: 4.4, y1: 1.95, x2: 2.55, y2: 1.55 },
        // Bottom low divider between Hero & Companion
        { x1: 0.0, y1: -3.3, x2: 0.0, y2: -4.95 },
      ],
      pins: [
        // Pin 0: Left Vent Plug angled 45° UP-LEFT cleanly clear of wood frame
        { ax: -3.55, ay: -1.32, bx: -4.4, by: -0.42, handleLen: 1.5, tag: 'vent' },
        // Pin 1: Top-Right Water
        { ax: 0.0, ay: 2.35, bx: 4.4, by: 2.35, tag: 'water' },
        // Pin 2: Left Bottom Release (gently tilted down-left cleanly above vent lip!)
        { ax: 0.0, ay: -0.82, bx: -4.4, by: -1.42, tag: 'leftRelease' },
        // Pin 3: Right Bottom Release
        { ax: 0.0, ay: -1.15, bx: 4.4, by: -1.15, tag: 'rightRelease' },
      ],
      pools: [
        { type: BEAD_LAVA, xMin: -3.95, xMax: -1.85, yMin: 1.95, yMax: 4.45, count: 20 },
        { type: BEAD_GOLD, xMin: -1.1, xMax: -0.35, yMin: -0.55, yMax: 2.2, count: 16 },
        { type: BEAD_WATER, xMin: 0.5, xMax: 3.85, yMin: 2.85, yMax: 4.5, count: 30 },
        { type: BEAD_LAVA, xMin: 0.45, xMax: 2.15, yMin: -0.65, yMax: 0.9, count: 20 },
        { type: BEAD_GOLD, xMin: 3.0, xMax: 3.95, yMin: -0.65, yMax: 1.15, count: 16 },
      ],
      goblins: [],
      boulders: [],
      solution: [0, 1, 2, 3],
      failHints: {
        lavaHero: 'DRAIN THE LEFT LAVA OUT THE SIDE VENT FIRST!',
        lavaCompanion: 'COOL THE RIGHT LAVA WITH WATER FIRST!',
        lavaGold: 'CLEAR BOTH LAVA TANKS BEFORE RELEASING!',
      },
    },

    // STAGE 09: The Vault Chain! Lava kills Goblin -> Water cools Lava -> Right Vent clears Sump -> Release Gold!
    {
      name: 'THE VAULT CHAIN',
      cue: 'SMITE GOBLIN, COOL LAVA & VENT RIGHT',
      baseReward: 480,
      hero: { x: 0.0, y: -4.35 },
      ventRight: [-2.1, 0.15],
      walls: [
        { x1: -0.65, y1: 4.95, x2: -0.65, y2: 2.45 },
        // Chute from Top-Right Water into Mid-Left Goblin chamber
        { x1: 4.4, y1: 2.05, x2: -0.65, y2: 1.3 },
        // Mid dividers: Left Goblin | Center Gold | Right Lava Vent
        { x1: -0.7, y1: 1.3, x2: -0.7, y2: -1.45 },
        { x1: 1.25, y1: 1.35, x2: 1.25, y2: -1.45 },
        // Wedge pushing Right Lava out Right Vent
        { x1: 1.35, y1: 0.95, x2: 3.35, y2: -1.35 },
        // Bottom funnels to Hero
        { x1: -4.4, y1: -2.4, x2: -1.4, y2: -3.75 },
        { x1: 4.4, y1: -2.4, x2: 1.4, y2: -3.75 },
      ],
      pins: [
        { ax: -0.65, ay: 2.45, bx: -4.4, by: 2.45, tag: 'lava' },
        { ax: -0.65, ay: 2.45, bx: 4.4, by: 2.45, tag: 'water' },
        // Pin 2: Right Side Vent plug angled 45° UP-RIGHT cleanly clear of wood frame
        { ax: 3.55, ay: -1.52, bx: 4.4, by: -0.62, handleLen: 1.5, tag: 'vent' },
        // Pin 3: Lower full-width bar
        { ax: 4.4, ay: -1.65, bx: -4.4, by: -1.65, tag: 'release' },
      ],
      pools: [
        { type: BEAD_LAVA, xMin: -3.85, xMax: -1.2, yMin: 2.95, yMax: 4.5, count: 20 },
        { type: BEAD_WATER, xMin: -0.1, xMax: 3.8, yMin: 2.95, yMax: 4.45, count: 32 },
        { type: BEAD_GOLD, xMin: -0.25, xMax: 0.85, yMin: -1.1, yMax: 0.95, count: 26 },
        { type: BEAD_LAVA, xMin: 1.95, xMax: 3.6, yMin: -0.15, yMax: 1.05, count: 18 },
      ],
      goblins: [{ x: -2.55, y: -0.85 }],
      boulders: [],
      solution: [0, 1, 2, 3],
      failHints: {
        goblinHero: 'DROP LAVA ON THE GOBLIN BEFORE COOLING!',
        lavaHero: 'COOL LEFT LAVA & DRAIN RIGHT LAVA FIRST!',
        lavaGold: 'NEUTRALIZE ALL LAVA BEFORE PULLING THE BOTTOM PIN!',
      },
    },

    // STAGE 10: Magma Cascade! Burn Goblin -> Twin Water Split cools BOTH sides -> Shower Hero & Companion!
    {
      name: 'MAGMA CASCADE',
      cue: 'SMITE GOBLIN FIRST, THEN SPLIT WATER',
      baseReward: 540,
      hero: { x: 2.15, y: -4.35 },
      companion: { x: -2.15, y: -4.35 },
      walls: [
        // Top-Left Lava chamber wall
        { x1: -1.85, y1: 4.95, x2: -1.85, y2: 2.55 },
        // Top-Center-Right Water chamber wall
        { x1: 2.65, y1: 4.95, x2: 2.65, y2: 2.55 },
        // Protective slanted roofs over outer Gold alcoves (guides Lava cleanly onto Goblin!)
        { x1: -4.4, y1: 1.92, x2: -2.72, y2: 1.25 },
        { x1: 4.4, y1: 1.92, x2: 2.72, y2: 1.25 },
        // Splitter roof under Water -> sends Water BOTH left (onto Goblin's Lava) & right (onto Right Lava!)
        { x1: 0.35, y1: 1.85, x2: -0.65, y2: 1.0 },
        { x1: 0.35, y1: 1.85, x2: 1.35, y2: 1.0 },
        { x1: 0.35, y1: 1.55, x2: 0.35, y2: -1.15 },
        // Outer Gold alcoves
        { x1: -2.85, y1: 1.25, x2: -2.85, y2: -1.1 },
        { x1: 2.85, y1: 1.25, x2: 2.85, y2: -1.1 },
        // Bottom divider
        { x1: 0.0, y1: -3.25, x2: 0.0, y2: -4.95 },
      ],
      pins: [
        { ax: -1.85, ay: 2.5, bx: -4.4, by: 2.5, tag: 'lava' },
        { ax: -1.85, ay: 2.5, bx: 4.4, by: 2.5, tag: 'water' },
        { ax: 0.35, ay: -1.3, bx: -4.4, by: -1.3, tag: 'leftRelease' },
        { ax: 0.35, ay: -1.3, bx: 4.4, by: -1.3, tag: 'rightRelease' },
      ],
      pools: [
        { type: BEAD_LAVA, xMin: -3.85, xMax: -2.2, yMin: 3.0, yMax: 4.55, count: 18 },
        { type: BEAD_WATER, xMin: -1.35, xMax: 2.15, yMin: 3.0, yMax: 4.6, count: 42 },
        { type: BEAD_LAVA, xMin: 0.8, xMax: 2.4, yMin: -0.75, yMax: 0.55, count: 18 },
        { type: BEAD_GOLD, xMin: -4.0, xMax: -3.2, yMin: -0.85, yMax: 0.9, count: 15 },
        { type: BEAD_GOLD, xMin: 3.2, xMax: 4.0, yMin: -0.85, yMax: 0.9, count: 15 },
      ],
      goblins: [{ x: -1.35, y: -0.5 }],
      boulders: [],
      solution: [0, 1, 2, 3],
      failHints: {
        goblinCompanion: 'BURN THE GOBLIN WITH LAVA BEFORE COOLING!',
        goblinHero: 'BURN THE GOBLIN FIRST!',
        lavaCompanion: 'SPLIT THE WATER TO COOL LAVA FIRST!',
        lavaHero: 'COOL THE RIGHT LAVA WITH WATER FIRST!',
      },
    },

    // STAGE 11: The Grand Clockwork! Decoy Brass Bridge + Lava Smite + Water Quench + Boulder Crush!
    {
      name: 'GRAND CLOCKWORK',
      cue: 'KEEP THE BRIDGE — SMITE, COOL & CRUSH!',
      baseReward: 600,
      hero: { x: 2.65, y: -4.35 },
      walls: [
        // Top-Left Lava | Top-Center Water | Top-Right Boulder
        { x1: -1.5, y1: 4.95, x2: -1.5, y2: 2.7 },
        { x1: 1.35, y1: 4.95, x2: 1.35, y2: 1.55 },
        // Water chute directing Top-Center Water straight into Mid-Left Goblin A
        { x1: 1.3, y1: 2.3, x2: -1.4, y2: 1.5 },
        // Mid divider between Mid-Left (Goblin A) and Center Gold alcove
        { x1: -1.35, y1: 1.45, x2: -1.35, y2: 0.1 },
        // Right side divider down to Bridge landing
        { x1: 1.15, y1: 1.55, x2: 1.15, y2: -0.1 },
        // Lava pit wall protecting Hero
        { x1: 0.95, y1: -2.25, x2: 0.95, y2: -4.95 },
        // Left guide lip onto Bridge
        { x1: -4.4, y1: -0.35, x2: -3.55, y2: -1.1 },
        // Right guide lip onto Hero
        { x1: 4.4, y1: -1.75, x2: 3.6, y2: -2.45 },
      ],
      pins: [
        // Pin 0: Top-Left Lava
        { ax: -1.5, ay: 2.65, bx: -4.4, by: 2.65, tag: 'lava' },
        // Pin 1: Top-Center Water
        { ax: -1.5, ay: 2.65, bx: 4.4, by: 2.65, tag: 'water' },
        // Pin 2: Mid-Right Boulder
        { ax: 1.35, ay: 1.35, bx: 4.4, by: 1.35, tag: 'boulder' },
        // Pin 3: Mid-Left + Gold release above Bridge
        { ax: 1.15, ay: -0.1, bx: -4.4, by: -0.1, tag: 'release' },
        // Pin 4: THE BRASS BRIDGE (DO NOT PULL!)
        { ax: 1.1, ay: -1.85, bx: -4.4, by: -0.95, isBridge: true, tag: 'bridge' },
      ],
      pools: [
        { type: BEAD_LAVA, xMin: -3.9, xMax: -1.9, yMin: 3.15, yMax: 4.55, count: 18 },
        { type: BEAD_WATER, xMin: -1.0, xMax: 0.9, yMin: 3.15, yMax: 4.6, count: 26 },
        { type: BEAD_GOLD, xMin: -0.9, xMax: 0.75, yMin: 0.35, yMax: 1.75, count: 26 },
        { type: BEAD_LAVA, xMin: -3.9, xMax: 0.45, yMin: -4.65, yMax: -3.45, count: 26 },
      ],
      goblins: [
        { x: -2.8, y: 0.7 },
        { x: 2.55, y: -2.45, onShelf: true },
      ],
      goblinShelves: [{ x1: 1.85, y1: -3.05, x2: 3.35, y2: -3.05 }],
      boulders: [{ x: 2.55, y: 2.15, r: 0.54 }],
      solution: [0, 1, 2, 3],
      failHints: {
        lavaGold: 'KEEP THE BRASS BRIDGE CLOSED SO GOLD CROSSES!',
        goblinHero: 'DEFEAT BOTH GOBLINS FIRST!',
        goblinGold: 'CRUSH THE RIGHT GOBLIN BEFORE RELEASING GOLD!',
        lavaHero: 'COOL THE UPPER LAVA BEFORE DROPPING IT!',
      },
    },

    // STAGE 12: The Nordic Masterpiece! Grand Finale with Vent + Quench + Dual Goblins + Boulder + Companion!
    {
      name: 'NORDIC MASTERPIECE',
      cue: 'SMITE, VENT, COOL & CLAIM THE JACKPOT!',
      baseReward: 750,
      hero: { x: -2.15, y: -4.35 },
      companion: { x: 2.15, y: -4.35 },
      ventLeft: [-2.0, 0.45],
      walls: [
        // Top 3 chambers: Left Lava | Center Boulder | Right Water
        { x1: -1.45, y1: 4.95, x2: -1.45, y2: 2.6 },
        { x1: 1.45, y1: 4.95, x2: 1.45, y2: 2.6 },
        // Mid dividers: Left Goblin A+Vent | Center Goblin B+Gold | Right Lava+Gold
        { x1: -1.45, y1: 2.4, x2: -1.45, y2: -1.15 },
        { x1: 1.35, y1: 1.75, x2: 1.35, y2: -1.2 },
        // Steep wedge pushing Left Lava cleanly out Left Vent (below Goblin A!)
        { x1: -1.55, y1: 1.35, x2: -3.35, y2: -1.15 },
        // Outer Right Gold divider
        { x1: 3.05, y1: 1.55, x2: 3.05, y2: -1.15 },
        // Chute directing Top-Right Water into Right Lava pocket
        { x1: 4.4, y1: 1.9, x2: 3.0, y2: 1.5 },
        // Bottom low divider between Hero & Companion
        { x1: 0.0, y1: -3.25, x2: 0.0, y2: -4.95 },
      ],
      pins: [
        // Pin 0: Top-Left Lava -> drops on Goblin A!
        { ax: -1.45, ay: 2.55, bx: -4.4, by: 2.55, tag: 'lava' },
        // Pin 1: Left Side Vent plug angled 45° UP-LEFT cleanly clear of wood frame
        { ax: -3.48, ay: -1.42, bx: -4.4, by: -0.45, handleLen: 1.5, tag: 'vent' },
        // Pin 2: Top-Center+Right pin -> drops Boulder on Goblin B AND Water on Right Lava!
        { ax: -1.45, ay: 2.55, bx: 4.4, by: 2.55, tag: 'boulderWater' },
        // Pin 3: Left Bottom Release (gently tilted down-left cleanly above vent lip!)
        { ax: 0.0, ay: -1.18, bx: -4.4, by: -1.58, tag: 'leftRelease' },
        // Pin 4: Right Bottom Release (drops Center-Right + Outer-Right Gold to Companion & Hero!)
        { ax: 0.0, ay: -1.35, bx: 4.4, by: -1.35, tag: 'rightRelease' },
      ],
      pools: [
        { type: BEAD_LAVA, xMin: -3.85, xMax: -1.9, yMin: 3.05, yMax: 4.55, count: 18 },
        { type: BEAD_WATER, xMin: 1.85, xMax: 3.95, yMin: 3.05, yMax: 4.6, count: 32 },
        { type: BEAD_LAVA, xMin: 1.75, xMax: 2.7, yMin: -0.75, yMax: 0.85, count: 18 },
        { type: BEAD_GOLD, xMin: -1.0, xMax: 0.9, yMin: -0.95, yMax: 0.2, count: 20 },
        { type: BEAD_GOLD, xMin: 3.35, xMax: 4.05, yMin: -0.75, yMax: 1.25, count: 16 },
      ],
      goblins: [
        { x: -2.95, y: -0.45 },
        { x: 0.0, y: 1.35, onShelf: true },
      ],
      goblinShelves: [{ x1: -0.75, y1: 0.72, x2: 0.75, y2: 0.72 }],
      boulders: [{ x: 0.0, y: 3.55, r: 0.54 }],
      solution: [0, 1, 2, 3, 4],
      failHints: {
        goblinHero: 'DEFEAT BOTH GOBLINS BEFORE RELEASING!',
        lavaHero: 'DRAIN THE LEFT LAVA OUT THE VENT FIRST!',
        lavaCompanion: 'COOL THE RIGHT LAVA WITH WATER FIRST!',
        lavaGold: 'CLEAR ALL HAZARDS BEFORE CLAIMING THE JACKPOT!',
      },
    },
  ];

  // ===== PERSISTENT CLOUD STATE =====
  const cloud = {
    cash: 0,
    totalCash: 0,
    stage: 1,
    highestStage: 1,
    streak: 0,
    bestStreak: 0,
    unlockedThemes: ['birch'],
    activeTheme: 'birch',
    goalIdx: 0,
    goalLoop: 0,
    goalProg: 0,
    totalPins: 0,
    totalQuenches: 0,
    totalGoblins: 0,
    muted: false,
  };

  // ===== LIVE GAMEPLAY STATE =====
  const state = {
    phase: 'TITLE', // TITLE | PLAYING | WIN | FAIL
    stageIndex: 0,
    cycle: 0,
    mirrored: false,
    time: 0,
    stageTime: 0,
    winDelay: 0,
    failDelay: 0,
    failReason: '',
    failHint: '',
    quenchedThisStage: false,
    pinsPulledThisStage: 0,
    stageBonusCash: 0,
    collectedGold: 0,
    totalGold: 0,
    targetGold: 0,
    meltedGold: 0,
    pentatonicStep: 0,
    lastGoldSfxTime: 0,
    lastWaterSfxTime: 0,
    lastQuenchSfxTime: 0,
    shakeTime: 0,
    shakeAmp: 0,
    // Physics entities
    walls: [],
    pins: [],
    beads: [],
    goblins: [],
    boulders: [],
    goblinShelves: [],
    hero: null,
    companion: null,
    ventLeft: null,
    ventRight: null,
    // Visual bursts & 2D FX
    fx3d: [],
    fx2dCoins: [],
    fx2dLabels: [],
    // Input / Pin Dragging
    pointerDown: false,
    pointerId: null,
    dragPin: null,
    dragStartWorld: { x: 0, y: 0 },
    dragStartTime: 0,
    hoverPin: null,
    // Micro-goal active
    goal: null,
    lbEntries: FALLBACK_LB.slice(),
    toastTimer: 0,
    cashPopTimer: 0,
  };

  let booted = false;
  let currentMode = 'play';
  let viewW = 720;
  let viewH = 1280;
  let lastFrameTs = 0;
  let ui = null;
  let fxCtx = null;

  function getCfg() {
    if (!window.gameConfig) window.gameConfig = Object.assign({}, DEFAULT_CONFIG);
    for (const k of Object.keys(DEFAULT_CONFIG)) {
      if (typeof window.gameConfig[k] !== 'number' || Number.isNaN(window.gameConfig[k])) {
        window.gameConfig[k] = DEFAULT_CONFIG[k];
      }
    }
    return window.gameConfig;
  }

  function getActiveTheme() {
    return THEME_DEFS.find(t => t.id === cloud.activeTheme) || THEME_DEFS[0];
  }

  function formatCash(n) {
    const v = Math.max(0, Math.round(n));
    if (v >= 1000000) return '$' + (v / 1000000).toFixed(2) + 'M';
    if (v >= 10000) return '$' + (v / 1000).toFixed(1) + 'K';
    return '$' + v.toLocaleString('en-US');
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  // ===== HAPTICS (Bare Astrocade Pattern) =====
  function playHaptic(level) {
    if (level === 'heavy') {
      try { lib.haptics.play('heavy'); } catch (_) {}
    } else if (level === 'medium') {
      try { lib.haptics.play('medium'); } catch (_) {}
    } else {
      try { lib.haptics.play('light'); } catch (_) {}
    }
  }

  // ===== PROCEDURAL TACTILE WEB AUDIO SYNTH (ZERO EXTERNAL URLS) =====
  const SoundEngine = (() => {
    let ctx = null;
    let noiseBuf = null;

    function ensure() {
      if (cloud.muted) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        try { ctx = new AC(); } catch (_) { return null; }
      }
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (_) {}
      }
      if (!noiseBuf && ctx) {
        const len = Math.floor(ctx.sampleRate * 0.6);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      }
      return ctx;
    }

    function playPinTouch() {
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.05);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    }

    function playPinPull() {
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;

      // 1. Crisp metallic brass click
      [1820, 2760].forEach((freq, idx) => {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, now);
        o.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.055);
        g.gain.setValueAtTime(idx === 0 ? 0.09 : 0.045, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);
        o.connect(g).connect(ac.destination);
        o.start(now);
        o.stop(now + 0.09);
      });

      // 2. Tactile wooden + brushed brass slide whoosh
      if (noiseBuf) {
        const src = ac.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 2.6;
        bp.frequency.setValueAtTime(420, now);
        bp.frequency.exponentialRampToValueAtTime(1450, now + 0.16);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.11, now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
        src.connect(bp).connect(g).connect(ac.destination);
        src.start(now);
        src.stop(now + 0.21);
      }

      // 3. Soft wooden release pop
      const pop = ac.createOscillator();
      const pg = ac.createGain();
      pop.type = 'sine';
      pop.frequency.setValueAtTime(290, now + 0.09);
      pop.frequency.exponentialRampToValueAtTime(490, now + 0.16);
      pg.gain.setValueAtTime(0.001, now);
      pg.gain.setValueAtTime(0.08, now + 0.09);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      pop.connect(pg).connect(ac.destination);
      pop.start(now + 0.085);
      pop.stop(now + 0.2);
    }

    function playWaterSplash() {
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const base = 420 + Math.random() * 240;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(base, now);
      o.frequency.exponentialRampToValueAtTime(base * 1.95, now + 0.065);
      g.gain.setValueAtTime(0.045, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
      o.connect(g).connect(ac.destination);
      o.start(now);
      o.stop(now + 0.08);
    }

    function playQuenchHiss() {
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;
      if (noiseBuf) {
        const src = ac.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 1.4;
        bp.frequency.setValueAtTime(2400, now);
        bp.frequency.exponentialRampToValueAtTime(920, now + 0.28);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.14, now + 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
        src.connect(bp).connect(g).connect(ac.destination);
        src.start(now);
        src.stop(now + 0.32);
      }
      // Stone clack
      const clack = ac.createOscillator();
      const cg = ac.createGain();
      clack.type = 'triangle';
      clack.frequency.setValueAtTime(260, now);
      clack.frequency.exponentialRampToValueAtTime(115, now + 0.07);
      cg.gain.setValueAtTime(0.09, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      clack.connect(cg).connect(ac.destination);
      clack.start(now);
      clack.stop(now + 0.085);
    }

    function playGoldChime(step) {
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const f = PENTATONIC[step % PENTATONIC.length];
      [1, 2.0, 3.01].forEach((mult, i) => {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = i === 0 ? 'sine' : 'triangle';
        o.frequency.setValueAtTime(f * mult, now);
        const amp = i === 0 ? 0.11 : (i === 1 ? 0.036 : 0.014);
        const dur = i === 0 ? 0.32 : 0.16;
        g.gain.setValueAtTime(amp, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        o.connect(g).connect(ac.destination);
        o.start(now);
        o.stop(now + dur + 0.02);
      });
    }

    function playGoblinDefeat() {
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;
      // Meaty wooden thud + playful marimba pop
      const sub = ac.createOscillator();
      const sg = ac.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(155, now);
      sub.frequency.exponentialRampToValueAtTime(48, now + 0.17);
      sg.gain.setValueAtTime(0.18, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      sub.connect(sg).connect(ac.destination);
      sub.start(now);
      sub.stop(now + 0.2);

      [392, 523.25].forEach((freq, idx) => {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = 'triangle';
        const t0 = now + 0.03 + idx * 0.06;
        o.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.1, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
        o.connect(g).connect(ac.destination);
        o.start(t0);
        o.stop(t0 + 0.18);
      });
    }

    function playWinFanfare() {
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;
      // Nordic wooden xylophone / marimba celebratory arpeggio
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
      notes.forEach((f, idx) => {
        const t0 = now + idx * 0.072;
        const o = ac.createOscillator();
        const o2 = ac.createOscillator();
        const g = ac.createGain();
        o.type = 'sine';
        o2.type = 'triangle';
        o.frequency.setValueAtTime(f, t0);
        o2.frequency.setValueAtTime(f * 2.0, t0);
        g.gain.setValueAtTime(0.11, t0);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + (idx === notes.length - 1 ? 0.58 : 0.26));
        const g2 = ac.createGain();
        g2.gain.setValueAtTime(0.03, t0);
        g2.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.14);
        o.connect(g).connect(ac.destination);
        o2.connect(g2).connect(ac.destination);
        o.start(t0);
        o2.start(t0);
        o.stop(t0 + 0.62);
        o2.stop(t0 + 0.18);
      });
    }

    function playFailBonk() {
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;
      [320, 215].forEach((f, idx) => {
        const t0 = now + idx * 0.11;
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, t0);
        o.frequency.exponentialRampToValueAtTime(f * 0.72, t0 + 0.15);
        g.gain.setValueAtTime(0.13, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
        o.connect(g).connect(ac.destination);
        o.start(t0);
        o.stop(t0 + 0.2);
      });
    }

    function playUiClick() {
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(680, now);
      o.frequency.exponentialRampToValueAtTime(420, now + 0.04);
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      o.connect(g).connect(ac.destination);
      o.start(now);
      o.stop(now + 0.05);
    }

    return {
      unlock: ensure,
      playPinTouch,
      playPinPull,
      playWaterSplash,
      playQuenchHiss,
      playGoldChime,
      playGoblinDefeat,
      playWinFanfare,
      playFailBonk,
      playUiClick,
    };
  })();

  // ===== PROCEDURAL PBR TEXTURES (ALBEDO + ROUGHNESS + BUMP + CONTACT AO) =====
  const texCache = {};

  function makeCanvasTex(w, h, drawFn, isLinear, maxAniso) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    drawFn(g, w, h);
    const tex = new THREE.CanvasTexture(c);
    if (!isLinear && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAniso || 4);
    tex.needsUpdate = true;
    return tex;
  }

  function createContactAOTexture() {
    return makeCanvasTex(128, 128, (g, W, H) => {
      const grd = g.createRadialGradient(W * 0.5, H * 0.5, 6, W * 0.5, H * 0.5, W * 0.48);
      grd.addColorStop(0, 'rgba(54, 36, 22, 0.56)');
      grd.addColorStop(0.55, 'rgba(54, 36, 22, 0.24)');
      grd.addColorStop(1, 'rgba(54, 36, 22, 0.0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
    }, true, 1);
  }

  function createWoodPBR(baseHex, grainHex, opts, maxAniso) {
    const seed = opts.seed || 1;
    const fine = !!opts.fine;
    const map = makeCanvasTex(512, 256, (g, W, H) => {
      g.fillStyle = baseHex;
      g.fillRect(0, 0, W, H);

      // Subtle tonal plank variation
      const grad = g.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, 'rgba(255,250,242,0.08)');
      grad.addColorStop(0.5, 'rgba(0,0,0,0.0)');
      grad.addColorStop(1, 'rgba(55,34,18,0.10)');
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);

      // Flowing Scandinavian wood grain fibers
      g.strokeStyle = grainHex;
      const lines = fine ? 52 : 38;
      for (let i = 0; i < lines; i++) {
        const y0 = (i / lines) * H;
        const amp = (fine ? 3.5 : 6.5) + ((i * 19 + seed * 7) % 5);
        const freq = 0.011 + ((i * 13 + seed) % 7) * 0.0014;
        const ph = (i * 1.7 + seed * 2.3);
        g.globalAlpha = 0.14 + ((i * 23) % 10) * 0.015;
        g.lineWidth = fine ? 1.2 : (1.5 + (i % 3) * 0.7);
        g.beginPath();
        for (let x = 0; x <= W; x += 12) {
          const y = y0 + Math.sin(x * freq + ph) * amp;
          if (x === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
      }
      g.globalAlpha = 1.0;

      // Occasional warm organic wood knot
      if (!fine) {
        for (let k = 0; k < 2; k++) {
          const kx = ((seed * 173 + k * 211) % (W - 100)) + 50;
          const ky = ((seed * 97 + k * 131) % (H - 80)) + 40;
          g.strokeStyle = grainHex;
          for (let r = 4; r <= 18; r += 4) {
            g.globalAlpha = 0.16 - r * 0.005;
            g.lineWidth = 1.4;
            g.beginPath();
            g.ellipse(kx, ky, r * 2.2, r * 0.7, 0.08, 0, Math.PI * 2);
            g.stroke();
          }
        }
      }
      g.globalAlpha = 1.0;

      // Soft interior bevel shadow border if recessed backpanel
      if (opts.backBevel) {
        const b = 30;
        const topG = g.createLinearGradient(0, 0, 0, b);
        topG.addColorStop(0, 'rgba(58, 38, 22, 0.24)');
        topG.addColorStop(1, 'rgba(58, 38, 22, 0.0)');
        g.fillStyle = topG;
        g.fillRect(0, 0, W, b);

        const botG = g.createLinearGradient(0, H, 0, H - b);
        botG.addColorStop(0, 'rgba(58, 38, 22, 0.18)');
        botG.addColorStop(1, 'rgba(58, 38, 22, 0.0)');
        g.fillStyle = botG;
        g.fillRect(0, H - b, W, b);

        const leftG = g.createLinearGradient(0, 0, b, 0);
        leftG.addColorStop(0, 'rgba(58, 38, 22, 0.22)');
        leftG.addColorStop(1, 'rgba(58, 38, 22, 0.0)');
        g.fillStyle = leftG;
        g.fillRect(0, 0, b, H);

        const rightG = g.createLinearGradient(W, 0, W - b, 0);
        rightG.addColorStop(0, 'rgba(58, 38, 22, 0.18)');
        rightG.addColorStop(1, 'rgba(58, 38, 22, 0.0)');
        g.fillStyle = rightG;
        g.fillRect(W - b, 0, b, H);
      }
    }, false, maxAniso);

    const roughnessMap = makeCanvasTex(256, 128, (g, W, H) => {
      g.fillStyle = opts.glossy ? 'rgb(138,138,138)' : 'rgb(176,176,176)';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 42; i++) {
        const y0 = (i / 42) * H;
        g.strokeStyle = (i & 1) ? 'rgb(150,150,150)' : 'rgb(206,206,206)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(0, y0);
        g.lineTo(W, y0 + Math.sin(i * 1.4 + seed) * 4);
        g.stroke();
      }
    }, true, maxAniso);

    const bumpMap = makeCanvasTex(256, 128, (g, W, H) => {
      g.fillStyle = 'rgb(128,128,128)';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 44; i++) {
        const y0 = (i / 44) * H;
        g.strokeStyle = (i & 1) ? 'rgb(104,104,104)' : 'rgb(148,148,148)';
        g.lineWidth = 1.6;
        g.beginPath();
        for (let x = 0; x <= W; x += 16) {
          const y = y0 + Math.sin(x * 0.025 + i * 1.3 + seed) * 3.5;
          if (x === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
      }
    }, true, maxAniso);

    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    return { map, roughnessMap, bumpMap };
  }

  function createBrushedBrassPBR(maxAniso) {
    const roughnessMap = makeCanvasTex(256, 128, (g, W, H) => {
      g.fillStyle = 'rgb(56,56,56)';
      g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 2) {
        const v = 42 + ((y * 37) % 34);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(0, y, W, 1.5);
      }
    }, true, maxAniso);
    const bumpMap = makeCanvasTex(256, 128, (g, W, H) => {
      g.fillStyle = 'rgb(128,128,128)';
      g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 2) {
        const v = 114 + ((y * 29) % 28);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(0, y, W, 1);
      }
    }, true, maxAniso);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    return { roughnessMap, bumpMap };
  }

  function createWorkbenchLinenPBR(maxAniso) {
    const map = makeCanvasTex(512, 512, (g, W, H) => {
      g.fillStyle = '#efe5d6';
      g.fillRect(0, 0, W, H);
      // Warm Scandinavian pale oak plank seams & subtle linen weave
      g.strokeStyle = 'rgba(164, 134, 98, 0.16)';
      g.lineWidth = 2;
      for (let y = 64; y < H; y += 128) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y);
        g.stroke();
      }
      for (let i = 0; i < 65; i++) {
        const y = (i / 65) * H;
        g.strokeStyle = (i & 1) ? 'rgba(182,150,112,0.08)' : 'rgba(255,252,246,0.12)';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y + Math.sin(i * 1.1) * 4);
        g.stroke();
      }
    }, false, maxAniso);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 3);

    const roughnessMap = makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = 'rgb(208,208,208)';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = (i & 1) ? 'rgb(192,192,192)' : 'rgb(220,220,220)';
        g.fillRect(0, i * 6.4, W, 3);
      }
    }, true, maxAniso);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(3, 3);

    return { map, roughnessMap };
  }

  function createStoneBoulderPBR(maxAniso) {
    const map = makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = '#6c727a';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 900; i++) {
        const x = (i * 733) % W;
        const y = (i * 1291) % H;
        g.fillStyle = (i & 1) ? 'rgba(218,224,230,0.16)' : 'rgba(42,46,52,0.22)';
        g.fillRect(x, y, 5, 4);
      }
      // Carved Nordic spiral / chevron band
      g.strokeStyle = '#9aa3ad';
      g.lineWidth = 6;
      g.beginPath();
      for (let x = 0; x <= W; x += 32) {
        g.lineTo(x, H * 0.5 + (x % 64 === 0 ? -14 : 14));
      }
      g.stroke();
    }, false, maxAniso);

    const bumpMap = makeCanvasTex(256, 256, (g, W, H) => {
      g.fillStyle = 'rgb(128,128,128)';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 600; i++) {
        const x = (i * 541) % W;
        const y = (i * 919) % H;
        g.fillStyle = (i & 1) ? 'rgb(96,96,96)' : 'rgb(162,162,162)';
        g.fillRect(x, y, 6, 5);
      }
    }, true, maxAniso);
    return { map, bumpMap };
  }

  // ===== SHARED GEOMETRIES & MATERIALS =====
  let GEO = null;
  let MAT = null;

  function initSharedAssets(maxAniso) {
    if (GEO) return;

    texCache.contactAO = createContactAOTexture();
    texCache.brass = createBrushedBrassPBR(maxAniso);
    texCache.bench = createWorkbenchLinenPBR(maxAniso);
    texCache.boulder = createStoneBoulderPBR(maxAniso);

    GEO = {
      box: new THREE.BoxGeometry(1, 1, 1),
      plane: new THREE.PlaneGeometry(1, 1),
      aoPlane: new THREE.PlaneGeometry(1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
      cyl12: new THREE.CylinderGeometry(1, 1, 1, 8),
      cone: new THREE.ConeGeometry(1, 1, 10),
      sphere: new THREE.SphereGeometry(1, 12, 10),
      sphereLow: new THREE.SphereGeometry(1, 8, 6),
      beadSphere: new THREE.SphereGeometry(1, 8, 6),
      dodeca: new THREE.DodecahedronGeometry(1, 0),
      octa: new THREE.OctahedronGeometry(1, 0),
      torus: new THREE.TorusGeometry(1, 0.23, 8, 16),
      collarTorus: new THREE.TorusGeometry(1, 0.28, 6, 14),
      haloRing: new THREE.RingGeometry(0.68, 1.0, 20),
      coin: new THREE.CylinderGeometry(0.24, 0.24, 0.11, 8),
    };
    // Pre-orient all flat XZ planes/rings cleanly so they ONLY spin on rotation.y!
    GEO.aoPlane.rotateX(-Math.PI * 0.5);
    GEO.haloRing.rotateX(-Math.PI * 0.5);
    GEO.coin.rotateX(Math.PI * 0.5);

    const std = (color, roughness, metalness, extra) => new THREE.MeshStandardMaterial(Object.assign({
      color,
      roughness: roughness ?? 0.55,
      metalness: metalness ?? 0.08,
      envMapIntensity: 1.15,
    }, extra || {}));

    MAT = {
      contactAO: new THREE.MeshBasicMaterial({
        map: texCache.contactAO,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      }),
      bench: new THREE.MeshStandardMaterial({
        map: texCache.bench.map,
        roughnessMap: texCache.bench.roughnessMap,
        roughness: 0.92,
        metalness: 0.02,
        envMapIntensity: 0.72,
      }),
      // Theme-driven wood & brass materials (updated dynamically when theme changes!)
      frameWood: new THREE.MeshStandardMaterial({
        roughness: 0.72,
        metalness: 0.04,
        bumpScale: 0.14,
        envMapIntensity: 0.92,
      }),
      backWood: new THREE.MeshStandardMaterial({
        roughness: 0.86,
        metalness: 0.02,
        bumpScale: 0.08,
        envMapIntensity: 0.75,
      }),
      wallWood: new THREE.MeshStandardMaterial({
        roughness: 0.74,
        metalness: 0.04,
        bumpScale: 0.12,
        envMapIntensity: 0.9,
      }),
      trimWood: std('#8f6239', 0.65, 0.08),
      brassPin: new THREE.MeshStandardMaterial({
        color: '#e2b14b',
        roughnessMap: texCache.brass.roughnessMap,
        bumpMap: texCache.brass.bumpMap,
        bumpScale: 0.05,
        roughness: 0.22,
        metalness: 0.84,
        emissive: '#593b08',
        emissiveIntensity: 0.18,
        envMapIntensity: 1.55,
      }),
      brassHighlight: new THREE.MeshStandardMaterial({
        color: '#ffdb78',
        roughnessMap: texCache.brass.roughnessMap,
        roughness: 0.18,
        metalness: 0.88,
        emissive: '#d6901c',
        emissiveIntensity: 0.52,
        envMapIntensity: 1.75,
      }),
      brassCollar: std('#b88934', 0.28, 0.82, { envMapIntensity: 1.4 }),
      ringAccent: std('#c85a3a', 0.44, 0.08, { envMapIntensity: 1.0 }),
      copperPan: std('#b86843', 0.30, 0.76, { envMapIntensity: 1.38 }),

      // Physical Bead Materials
      water: std('#29c3d4', 0.09, 0.14, {
        emissive: '#0c5c6b',
        emissiveIntensity: 0.24,
        envMapIntensity: 1.55,
      }),
      lava: std('#ff5a14', 0.26, 0.06, {
        emissive: '#ff4200',
        emissiveIntensity: 1.65,
        envMapIntensity: 0.9,
      }),
      stone: std('#80868f', 0.84, 0.06, { envMapIntensity: 0.75 }),
      gold: std('#f6be32', 0.16, 0.90, {
        emissive: '#b8720c',
        emissiveIntensity: 0.38,
        envMapIntensity: 1.75,
      }),
      boulder: new THREE.MeshStandardMaterial({
        map: texCache.boulder.map,
        bumpMap: texCache.boulder.bumpMap,
        bumpScale: 0.18,
        roughness: 0.82,
        metalness: 0.08,
        envMapIntensity: 0.85,
      }),

      // Articulated Wooden Toy Hero Materials
      toySkin: std('#f3ceb0', 0.56, 0.03),
      toyCheek: std('#e38b7d', 0.62, 0.02),
      toyEye: std('#2b1e16', 0.22, 0.12),
      heroTunic: std('#3e7c77', 0.64, 0.04),
      heroCap: std('#c85a3a', 0.58, 0.04),
      heroPack: std('#9a5f37', 0.68, 0.05),
      heroBoot: std('#4d3627', 0.62, 0.06),

      // Companion Toy Materials
      compScarf: std('#5d9476', 0.62, 0.03),
      compTunic: std('#e5b864', 0.58, 0.04),

      // Crimson Chomp-Goblin Materials
      goblinSkin: std('#c93d35', 0.52, 0.05),
      goblinBelly: std('#9e2924', 0.58, 0.04),
      goblinTusk: std('#f7ebd8', 0.35, 0.04),
      goblinEye: std('#ffce38', 0.22, 0.1, { emissive: '#ff9900', emissiveIntensity: 0.95 }),
      goblinSpike: std('#522422', 0.58, 0.08),

      // Celebratory Halo & Studio Props
      haloGold: new THREE.MeshBasicMaterial({
        color: '#f7c442',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      sageLeaf: std('#668c74', 0.66, 0.03),
      terracottaPot: std('#c86848', 0.72, 0.04),
      pastelBlue: std('#8fb3bd', 0.55, 0.04),
      pastelCream: std('#f4ead9', 0.58, 0.04),
      pastelOchre: std('#dfb05d', 0.52, 0.05),
      fxParticle: std('#ffffff', 0.55, 0.08, { envMapIntensity: 0.85 }),
    };

    applyWoodTheme(getActiveTheme(), maxAniso);
  }

  function applyWoodTheme(theme, maxAniso) {
    if (!MAT || !theme) return;
    const key = theme.id;
    if (!texCache['theme_' + key]) {
      texCache['theme_' + key] = {
        frame: createWoodPBR(theme.frameBase, theme.frameGrain, { seed: key.length * 7 + 1, glossy: key === 'teal' || key === 'royal' }, maxAniso),
        back: createWoodPBR(theme.backBase, theme.backGrain, { seed: key.length * 11 + 3, fine: true, backBevel: true }, maxAniso),
        wall: createWoodPBR(theme.wallBase, theme.wallGrain, { seed: key.length * 13 + 5, fine: true }, maxAniso),
      };
    }
    const set = texCache['theme_' + key];
    MAT.frameWood.map = set.frame.map;
    MAT.frameWood.roughnessMap = set.frame.roughnessMap;
    MAT.frameWood.bumpMap = set.frame.bumpMap;
    MAT.frameWood.needsUpdate = true;

    MAT.backWood.map = set.back.map;
    MAT.backWood.roughnessMap = set.back.roughnessMap;
    MAT.backWood.bumpMap = set.back.bumpMap;
    MAT.backWood.needsUpdate = true;

    MAT.wallWood.map = set.wall.map;
    MAT.wallWood.roughnessMap = set.wall.roughnessMap;
    MAT.wallWood.bumpMap = set.wall.bumpMap;
    MAT.wallWood.needsUpdate = true;

    MAT.trimWood.color.set(theme.trimColor);
    MAT.brassPin.color.set(theme.pinColor);
    MAT.brassPin.emissive.set(theme.pinEmissive);
    MAT.ringAccent.color.set(theme.ringAccent);
    if (gfx.scene && gfx.scene.fog) {
      gfx.scene.fog.color.set('#f5ede0');
    }
  }

  // ===== SCANDINAVIAN SUNLIT STUDIO SKY DOME + 2-PASS HDR POST-PROCESSING =====
  function createNordicStudioSkyMaterial(isEnvMap) {
    const sunDir = new THREE.Vector3(0.42, 0.72, 0.55).normalize();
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
        '  vec3 zenith  = vec3(0.992, 0.965, 0.922);',   // #fdf6eb warm cream studio light
        '  vec3 midWall = vec3(0.955, 0.920, 0.868);',   // sunlit warm alabaster
        '  vec3 horizon = vec3(0.914, 0.875, 0.820);',   // #e9dfd1 soft linen horizon
        '  vec3 bench   = vec3(0.840, 0.772, 0.688);',   // warm oak studio bounce
        '  vec3 sky = mix(horizon, midWall, smoothstep(-0.04, 0.25, h));',
        '  sky = mix(sky, zenith, smoothstep(0.18, 0.72, h));',
        '  vec3 col = mix(bench, sky, smoothstep(-0.22, 0.02, h));',
        '  // Soft sunlit craft-studio window shaft glow',
        '  float shaft = sin(d.x * 4.2 + d.y * 2.4) * 0.5 + 0.5;',
        '  float shaftMask = smoothstep(0.05, 0.55, h) * (1.0 - smoothstep(0.6, 0.95, h));',
        '  col += vec3(0.055, 0.042, 0.024) * shaft * shaftMask;',
        '  // Warm overhead softbox + crisp metallic reflection highlights for PMREM IBL',
        '  float sunDot = max(dot(d, uSunDir), 0.0);',
        '  col += vec3(0.32, 0.27, 0.20) * pow(sunDot, 7.0) * (0.35 + uIsEnv * 1.15);',
        '  if (uIsEnv > 0.5) {',
        '    vec3 keyBox = normalize(vec3(0.45, 0.62, 0.64));',
        '    vec3 rimBox = normalize(vec3(-0.68, 0.45, 0.55));',
        '    col += vec3(1.45, 1.32, 1.10) * smoothstep(0.86, 0.96, dot(d, keyBox)) * 1.25;',
        '    col += vec3(0.75, 0.88, 1.02) * smoothstep(0.80, 0.94, dot(d, rimBox)) * 0.85;',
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
          uTexel: { value: new THREE.Vector2(1.4 / bw, 0.0) },
        },
        vertexShader: passVert,
        fragmentShader: [
          'uniform sampler2D tInput;',
          'uniform vec2 uTexel;',
          'varying vec2 vUv;',
          'vec3 softBright(vec3 c) {',
          '  float br = max(c.r, max(c.g, c.b));',
          '  float thr = 1.02;',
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
        toneMapped: false,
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
        toneMapped: false,
        uniforms: {
          tScene: { value: sceneRT.texture },
          tBloom: { value: bloomB.texture },
          uExposure: { value: 0.88 },
          uBloomStrength: { value: 0.24 },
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
          '  // Warm cream-studio highlights + soft cool alabaster shadow split-tone',
          '  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  vec3 coolShadow = vec3(0.955, 0.975, 1.032);',
          '  vec3 warmCream  = vec3(1.032, 1.006, 0.958);',
          '  col *= mix(coolShadow, warmCream, smoothstep(0.18, 0.82, luma));',
          '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.10);',
          '  float satLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
          '  col = clamp(mix(vec3(satLuma), col, 1.11), 0.0, 1.0);',
          '  vec2 p = vUv * 2.0 - 1.0;',
          '  float vig = 1.0 - 0.09 * smoothstep(0.55, 1.55, dot(p, p));',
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

  // ===== THREE SCENE GRAPH & INSTANCED POOLS =====
  const gfx = {
    renderer: null,
    scene: null,
    camera: null,
    post: null,
    studioGroup: null,
    boxGroup: null,
    stageGroup: null,
    dynamicGroup: null,
    spinningTop: null,
    waterInst: null,
    lavaInst: null,
    stoneInst: null,
    goldInst: null,
    fxInst: null,
    lavaGlowLight: null,
  };

  const _dummyObj = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _euler = new THREE.Euler();
  const _scale = new THREE.Vector3();
  const _color = new THREE.Color();
  const _rayOrigin = new THREE.Vector3();
  const _rayPoint = new THREE.Vector3();
  const _rayDir = new THREE.Vector3();
  const _projV = new THREE.Vector3();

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

  function buildStudioEnvironment() {
    const g = new THREE.Group();
    gfx.studioGroup = g;

    // Sunlit Scandinavian studio oak workbench below the floating toy-box
    const benchY = -6.75;
    addPart(g, GEO.box, MAT.bench, 48, 0.8, 28, 0, benchY - 0.4, -2.5, false);

    // Soft baked Contact AO directly under the carved wooden toy-box
    addContactAO(g, 13.5, 5.2, 0, benchY + 0.02, 0);

    // Subtle sunlit wooden workshop props resting softly in the background
    // 1. Left-rear: Terracotta planter with stylized Scandinavian eucalyptus sprigs
    const pot = new THREE.Group();
    pot.position.set(-7.8, benchY, -5.8);
    addContactAO(pot, 2.8, 2.8, 0, 0.02, 0);
    addPart(pot, GEO.cyl, MAT.terracottaPot, 0.92, 1.45, 0.92, 0, 0.72, 0, true);
    addPart(pot, GEO.cyl, MAT.terracottaPot, 1.06, 0.24, 1.06, 0, 1.44, 0, true);
    addPart(pot, GEO.cyl, MAT.trimWood, 0.1, 2.2, 0.1, -0.15, 2.3, 0, true, 0, 0, 0.16);
    addPart(pot, GEO.cyl, MAT.trimWood, 0.09, 1.9, 0.09, 0.2, 2.15, 0.1, true, 0.08, 0, -0.18);
    addPart(pot, GEO.sphere, MAT.sageLeaf, 0.56, 0.42, 0.22, -0.45, 2.55, 0.12, true, 0.2, 0.3, 0.4);
    addPart(pot, GEO.sphere, MAT.sageLeaf, 0.48, 0.36, 0.20, -0.25, 3.25, -0.05, true, -0.1, 0.2, 0.2);
    addPart(pot, GEO.sphere, MAT.sageLeaf, 0.52, 0.38, 0.20, 0.48, 2.75, 0.18, true, 0.15, -0.2, -0.35);
    addPart(pot, GEO.sphere, MAT.sageLeaf, 0.44, 0.34, 0.18, 0.28, 3.25, 0.08, true, 0.1, 0.4, -0.15);
    g.add(pot);

    // 2. Right-rear: Stacked pastel Scandinavian wooden toy blocks
    const blocks = new THREE.Group();
    blocks.position.set(7.6, benchY, -5.5);
    addContactAO(blocks, 3.4, 3.0, 0, 0.02, 0);
    addPart(blocks, GEO.box, MAT.pastelBlue, 1.7, 0.82, 1.35, -0.2, 0.41, 0, true, 0, 0.24, 0);
    addPart(blocks, GEO.box, MAT.pastelCream, 1.45, 0.72, 1.2, 0.15, 1.18, -0.05, true, 0, -0.18, 0);
    addPart(blocks, GEO.cone, MAT.pastelOchre, 0.72, 1.25, 0.72, 0.05, 2.16, 0, true);
    g.add(blocks);

    // 3. Front-right tabletop: Cute turned wooden spinning top (spins gently on rotation.y!)
    const topGrp = new THREE.Group();
    topGrp.position.set(6.5, benchY + 0.04, -1.6);
    addContactAO(topGrp, 1.8, 1.8, 0, -0.01, 0);
    const topSpin = new THREE.Group();
    addPart(topSpin, GEO.cone, MAT.heroCap, 0.66, 0.65, 0.66, 0, 0.34, 0, true, Math.PI, 0, 0);
    addPart(topSpin, GEO.cyl, MAT.pastelCream, 0.68, 0.14, 0.68, 0, 0.72, 0, true);
    addPart(topSpin, GEO.cyl, MAT.trimWood, 0.13, 0.56, 0.13, 0, 1.02, 0, true);
    topGrp.add(topSpin);
    gfx.spinningTop = topSpin;
    g.add(topGrp);

    gfx.scene.add(g);
  }

  function initInstancedPools() {
    const mkInst = (geo, mat, count, castShadow) => {
      const inst = new THREE.InstancedMesh(geo, mat, count);
      inst.count = 0;
      inst.castShadow = Boolean(castShadow);
      inst.receiveShadow = true;
      inst.frustumCulled = false;
      gfx.scene.add(inst);
      return inst;
    };
    gfx.waterInst = mkInst(GEO.beadSphere, MAT.water, MAX_BEADS, true);
    gfx.lavaInst = mkInst(GEO.beadSphere, MAT.lava, MAX_BEADS, true);
    gfx.stoneInst = mkInst(GEO.dodeca, MAT.stone, MAX_BEADS, true);
    gfx.goldInst = mkInst(GEO.coin, MAT.gold, MAX_BEADS, false);

    gfx.fxInst = new THREE.InstancedMesh(GEO.beadSphere, MAT.fxParticle, MAX_FX);
    gfx.fxInst.count = 0;
    gfx.fxInst.castShadow = false;
    gfx.fxInst.receiveShadow = false;
    gfx.fxInst.frustumCulled = false;
    gfx.scene.add(gfx.fxInst);
  }

  function initThreeScene() {
    const canvas = ui.gameCanvas;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    gfx.renderer = renderer;

    const maxAniso = renderer.capabilities?.getMaxAnisotropy?.() || 4;
    initSharedAssets(maxAniso);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#f5ede0', 0.004);
    gfx.scene = scene;

    // Procedural Scandinavian Sunlit Studio Sky Dome + PMREMGenerator IBL
    const skyGeo = new THREE.SphereGeometry(95, 28, 20);
    const skyMesh = new THREE.Mesh(skyGeo, createNordicStudioSkyMaterial(false));
    scene.add(skyMesh);

    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), createNordicStudioSkyMaterial(true)));
      scene.environment = pmrem.fromScene(envScene, 0.04).texture;
      pmrem.dispose();
    } catch (_) {}

    // 3-Point Sunlit Studio Lighting (ZERO muddy shadows!)
    const hemi = new THREE.HemisphereLight('#fffdf8', '#c9b49a', 1.25);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff4e0', 1.6);
    key.position.set(7.5, 14.5, 12.5);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 42;
    key.shadow.camera.left = -12;
    key.shadow.camera.right = 12;
    key.shadow.camera.top = 12;
    key.shadow.camera.bottom = -12;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.025;
    scene.add(key);

    const rim = new THREE.DirectionalLight('#dce8f5', 0.54);
    rim.position.set(-10.5, 5.5, -7.5);
    scene.add(rim);

    // Subtle warm point light reflecting lava glow onto nearby carved wood
    const lavaGlow = new THREE.PointLight('#ff6a26', 0.85, 8.5, 1.8);
    lavaGlow.position.set(0, 0, 1.2);
    scene.add(lavaGlow);
    gfx.lavaGlowLight = lavaGlow;

    const camera = new THREE.PerspectiveCamera(34, 720 / 1280, 0.5, 160);
    gfx.camera = camera;

    gfx.boxGroup = new THREE.Group();
    scene.add(gfx.boxGroup);

    gfx.stageGroup = new THREE.Group();
    gfx.boxGroup.add(gfx.stageGroup);

    gfx.dynamicGroup = new THREE.Group();
    gfx.boxGroup.add(gfx.dynamicGroup);

    buildStudioEnvironment();
    initInstancedPools();

    resizeViewport();
    gfx.post = initPostProcessing(renderer);
    try { renderer.compile(scene, camera); } catch (_) {}
    window.addEventListener('resize', resizeViewport);
  }

  function resizeViewport() {
    viewW = document.body.clientWidth || window.innerWidth || 720;
    viewH = document.body.clientHeight || window.innerHeight || 1280;
    const aspect = viewW / Math.max(1, viewH);

    if (gfx.renderer) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      gfx.renderer.setPixelRatio(dpr);
      gfx.renderer.setSize(viewW, viewH, false);

      if (gfx.post && gfx.post.enabled) {
        const rw = Math.max(2, Math.round(viewW * dpr));
        const rh = Math.max(2, Math.round(viewH * dpr));
        const bw = Math.max(2, Math.round(rw * 0.35));
        const bh = Math.max(2, Math.round(rh * 0.35));
        gfx.post.sceneRT.setSize(rw, rh);
        gfx.post.bloomA.setSize(bw, bh);
        gfx.post.bloomB.setSize(bw, bh);
        gfx.post.brightBlurHMat.uniforms.uTexel.value.set(1.4 / bw, 0.0);
        gfx.post.blurVMat.uniforms.uTexel.value.set(0.0, 1.4 / bh);
      }
    }

    if (gfx.camera) {
      gfx.camera.aspect = aspect;
      // Fit the entire 13.6w x 12.2h toy box + protruding brass pin handles cleanly on BOTH portrait & landscape!
      const fovRad = (34 * Math.PI) / 180;
      const tanHalfV = Math.tan(fovRad * 0.5);
      const tanHalfH = tanHalfV * aspect;
      const neededHalfW = 7.45; // includes brass ring handles protruding on both left & right!
      const neededHalfH = 7.65; // generous breathing room for minimal top & bottom HUD!
      const distW = neededHalfW / Math.max(0.2, tanHalfH);
      const distH = neededHalfH / Math.max(0.2, tanHalfV);
      const camZ = Math.max(distW, distH, 20.5);
      gfx.camera.fov = 34;
      gfx.camera.position.set(1.45, 1.35, camZ);
      gfx.camera.lookAt(0, -0.18, 0);
      gfx.camera.updateProjectionMatrix();
    }

    if (ui && ui.fxCanvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      ui.fxCanvas.width = Math.max(2, Math.round(viewW * dpr));
      ui.fxCanvas.height = Math.max(2, Math.round(viewH * dpr));
      if (fxCtx) fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  // ===== ARTICULATED 3D WOODEN TOY SILHOUETTE BUILDERS =====
  function buildHeroMesh(isCompanion) {
    const grp = new THREE.Group();
    addContactAO(grp, 1.15, 0.95, 0, -0.54, 0);

    const tunicMat = isCompanion ? MAT.compTunic : MAT.heroTunic;
    const capMat = isCompanion ? MAT.compScarf : MAT.heroCap;
    const s = isCompanion ? 0.88 : 1.0;

    const body = new THREE.Group();
    body.scale.set(s, s, s);
    grp.add(body);

    // Turned wooden boots
    addPart(body, GEO.cyl12, MAT.heroBoot, 0.16, 0.24, 0.20, -0.17, -0.42, 0.03, true);
    addPart(body, GEO.cyl12, MAT.heroBoot, 0.16, 0.24, 0.20, 0.17, -0.42, 0.03, true);

    // Rounded wooden torso tunic
    addPart(body, GEO.cyl, tunicMat, 0.34, 0.48, 0.30, 0, -0.06, 0, true);
    addPart(body, GEO.sphere, tunicMat, 0.34, 0.18, 0.30, 0, 0.16, 0, true);
    // Warm belt & brass buckle
    addPart(body, GEO.cyl, MAT.heroPack, 0.355, 0.09, 0.315, 0, -0.15, 0, false);
    addPart(body, GEO.box, MAT.brassPin, 0.13, 0.11, 0.08, 0, -0.15, 0.29, false);

    // Cute terracotta explorer backpack (or sage scarf collar for companion)
    if (!isCompanion) {
      addPart(body, GEO.box, MAT.heroPack, 0.42, 0.40, 0.22, 0, -0.02, -0.26, true);
      addPart(body, GEO.cyl12, MAT.pastelCream, 0.10, 0.42, 0.10, 0, 0.22, -0.27, true, 0, 0, Math.PI * 0.5);
    } else {
      addPart(body, GEO.torus, MAT.compScarf, 0.24, 0.24, 0.24, 0, 0.21, 0.02, true, Math.PI * 0.5, 0, 0);
    }

    // Articulated swinging arms
    const armL = new THREE.Group();
    armL.position.set(-0.37, 0.12, 0);
    addPart(armL, GEO.cyl12, tunicMat, 0.10, 0.34, 0.10, 0, -0.14, 0, true);
    addPart(armL, GEO.sphereLow, MAT.toySkin, 0.11, 0.11, 0.11, 0, -0.32, 0, true);
    body.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.37, 0.12, 0);
    addPart(armR, GEO.cyl12, tunicMat, 0.10, 0.34, 0.10, 0, -0.14, 0, true);
    addPart(armR, GEO.sphereLow, MAT.toySkin, 0.11, 0.11, 0.11, 0, -0.32, 0, true);
    body.add(armR);

    // Turned round wooden head with rosy painted cheeks & dark bead eyes
    const head = new THREE.Group();
    head.position.set(0, 0.50, 0);
    addPart(head, GEO.sphere, MAT.toySkin, 0.33, 0.33, 0.31, 0, 0, 0, true);
    // Bead eyes
    addPart(head, GEO.sphereLow, MAT.toyEye, 0.048, 0.055, 0.04, -0.11, 0.03, 0.28, false);
    addPart(head, GEO.sphereLow, MAT.toyEye, 0.048, 0.055, 0.04, 0.11, 0.03, 0.28, false);
    // Rosy cheeks
    addPart(head, GEO.sphereLow, MAT.toyCheek, 0.06, 0.042, 0.03, -0.19, -0.04, 0.24, false);
    addPart(head, GEO.sphereLow, MAT.toyCheek, 0.06, 0.042, 0.03, 0.19, -0.04, 0.24, false);
    // Scandinavian knit beanie / explorer cap with brass button!
    addPart(head, GEO.sphere, capMat, 0.34, 0.25, 0.33, 0, 0.14, -0.02, true);
    addPart(head, GEO.torus, capMat, 0.30, 0.30, 0.24, 0, 0.13, 0, true, Math.PI * 0.5, 0, 0);
    addPart(head, GEO.sphereLow, MAT.brassPin, 0.08, 0.08, 0.08, 0, 0.40, -0.02, true);
    body.add(head);

    // Celebratory flat XZ golden halo ring (spins ONLY on rotation.y!)
    const winHalo = new THREE.Mesh(GEO.haloRing, MAT.haloGold);
    winHalo.position.set(0, -0.50, 0);
    winHalo.scale.set(0.001, 1, 0.001);
    winHalo.visible = false;
    grp.add(winHalo);

    // Dizzy horizontal star ring on fail (spins ONLY on rotation.y!)
    const dizzyRing = new THREE.Group();
    dizzyRing.position.set(0, 0.98 * s, 0);
    dizzyRing.visible = false;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      addPart(dizzyRing, GEO.octa, MAT.gold, 0.11, 0.11, 0.11, Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42, false);
    }
    grp.add(dizzyRing);

    grp.userData = { body, armL, armR, head, winHalo, dizzyRing };
    return grp;
  }

  function buildGoblinMesh() {
    const grp = new THREE.Group();
    addContactAO(grp, 1.25, 1.0, 0, -0.52, 0);

    const body = new THREE.Group();
    grp.add(body);

    // Chunky crimson painted-wood torso & stubby feet
    addPart(body, GEO.cyl12, MAT.goblinSpike, 0.18, 0.22, 0.22, -0.22, -0.40, 0.02, true);
    addPart(body, GEO.cyl12, MAT.goblinSpike, 0.18, 0.22, 0.22, 0.22, -0.40, 0.02, true);
    addPart(body, GEO.sphere, MAT.goblinSkin, 0.46, 0.44, 0.38, 0, 0.02, 0, true);
    addPart(body, GEO.sphere, MAT.goblinBelly, 0.32, 0.26, 0.20, 0, -0.06, 0.24, false);

    // Pointed carved wooden ears
    addPart(body, GEO.cone, MAT.goblinSkin, 0.16, 0.44, 0.14, -0.48, 0.28, -0.02, true, 0, 0, 1.05);
    addPart(body, GEO.cone, MAT.goblinSkin, 0.16, 0.44, 0.14, 0.48, 0.28, -0.02, true, 0, 0, -1.05);

    // Glowing amber eyes & furrowed wooden brow
    addPart(body, GEO.sphereLow, MAT.goblinEye, 0.085, 0.085, 0.06, -0.16, 0.18, 0.33, false);
    addPart(body, GEO.sphereLow, MAT.goblinEye, 0.085, 0.085, 0.06, 0.16, 0.18, 0.33, false);
    addPart(body, GEO.box, MAT.goblinSpike, 0.22, 0.07, 0.09, -0.15, 0.28, 0.34, false, 0, 0, -0.28);
    addPart(body, GEO.box, MAT.goblinSpike, 0.22, 0.07, 0.09, 0.15, 0.28, 0.34, false, 0, 0, 0.28);

    // Chomping jaw & curved ivory tusks
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.06, 0.24);
    addPart(jaw, GEO.box, MAT.goblinSpike, 0.42, 0.14, 0.20, 0, -0.04, 0.06, false);
    addPart(jaw, GEO.cone, MAT.goblinTusk, 0.065, 0.18, 0.065, -0.15, 0.08, 0.13, false, 0.15, 0, 0.12);
    addPart(jaw, GEO.cone, MAT.goblinTusk, 0.065, 0.18, 0.065, 0.15, 0.08, 0.13, false, 0.15, 0, -0.12);
    body.add(jaw);

    // Spiky wooden dorsal crest
    addPart(body, GEO.cone, MAT.goblinSpike, 0.14, 0.26, 0.14, 0, 0.48, -0.02, true);
    addPart(body, GEO.cone, MAT.goblinSpike, 0.11, 0.20, 0.11, -0.18, 0.42, -0.08, true, 0, 0, 0.3);
    addPart(body, GEO.cone, MAT.goblinSpike, 0.11, 0.20, 0.11, 0.18, 0.42, -0.08, true, 0, 0, -0.3);

    grp.userData = { body, jaw };
    return grp;
  }

  function buildBoulderMesh(r) {
    const grp = new THREE.Group();
    addPart(grp, GEO.dodeca, MAT.boulder, r, r, r, 0, 0, 0, true);
    // Decorative brass inlaid band around the carved Nordic stone boulder
    addPart(grp, GEO.torus, MAT.brassCollar, r * 0.78, r * 0.78, r * 0.25, 0, 0, 0, false, Math.PI * 0.5, 0, 0);
    return grp;
  }

  function buildBrassPinMesh(pin) {
    const grp = new THREE.Group();
    const dx = pin.bx - pin.ax;
    const dy = pin.by - pin.ay;
    const segLen = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const hLen = pin.handleLen || 1.25;
    const totalShaft = segLen + hLen * 0.72;

    // Static brass collar mounted at the outer edge of the frame where pin slides through
    const collar = new THREE.Group();
    collar.position.set(pin.bx, pin.by, 0);
    collar.rotation.z = angle;
    addPart(collar, GEO.cyl, MAT.brassCollar, 0.29, 0.30, 0.29, 0, 0, 0, true, 0, 0, Math.PI * 0.5);
    addPart(collar, GEO.collarTorus, MAT.brassCollar, 0.28, 0.28, 0.24, 0.14, 0, 0, false, 0, Math.PI * 0.5, 0);
    gfx.stageGroup.add(collar);

    // Sliding brass shaft + chunky ring handle
    const slider = new THREE.Group();
    slider.position.set(pin.ax, pin.ay, 0);
    slider.rotation.z = angle;

    // Rounded inner brass end-cap
    const capMesh = addPart(slider, GEO.sphereLow, MAT.brassPin, 0.19, 0.19, 0.19, 0.04, 0, 0, true);
    // Main brushed brass shaft
    const shaftMesh = addPart(slider, GEO.cyl, MAT.brassPin, 0.165, totalShaft, 0.165, totalShaft * 0.5, 0, 0, true, 0, 0, Math.PI * 0.5);
    // Decorative wooden ceramic accent bead on the handle neck
    const neckX = segLen + hLen * 0.42;
    addPart(slider, GEO.sphere, pin.isBridge ? MAT.heroTunic : MAT.ringAccent, 0.24, 0.27, 0.27, neckX, 0, 0, true);
    // Chunky gleaming 3D Torus Pull Ring sticking proudly outside the box!
    const ringX = segLen + hLen * 0.96;
    const ringMesh = addPart(slider, GEO.torus, MAT.brassPin, 0.46, 0.46, 0.46, ringX, 0, 0, true);

    grp.add(slider);
    gfx.dynamicGroup.add(grp);
    return { grp, slider, collar, shaftMesh, capMesh, ringMesh, segLen, angle, hLen };
  }

  // ===== CARVED WOODEN TOY-BOX CUTAWAY FRAME BUILDER =====
  function clearGroup(grp) {
    while (grp.children.length > 0) {
      grp.remove(grp.children[0]);
    }
  }

  function addWallSegmentMesh(parent, x1, y1, x2, y2, thickness, depth) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.02) return;
    const ang = Math.atan2(dy, dx);
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;

    const wg = new THREE.Group();
    wg.position.set(mx, my, 0);
    wg.rotation.z = ang;
    // Main carved wooden plank
    addPart(wg, GEO.box, MAT.wallWood, len + thickness * 1.1, thickness * 2, depth, 0, 0, 0, true);
    // Tactile dark walnut front bevel strip for crisp diorama depth readability
    addPart(wg, GEO.box, MAT.trimWood, len + thickness * 1.0, thickness * 1.45, 0.09, 0, 0, depth * 0.5 + 0.03, false);
    parent.add(wg);
  }

  function addSideVentAssembly(parent, side, yMin, yMax) {
    const xEdge = side < 0 ? -BOX_HALF_W : BOX_HALF_W;
    const dir = side < 0 ? -1 : 1;
    const midY = (yMin + yMax) * 0.5;

    // Carved wooden spout frame lips around the vent opening
    addPart(parent, GEO.box, MAT.trimWood, 0.72, 0.20, FRAME_DEPTH * 0.96, xEdge + dir * 0.3, yMax + 0.08, 0, true);
    addPart(parent, GEO.box, MAT.trimWood, 0.92, 0.22, FRAME_DEPTH * 0.96, xEdge + dir * 0.45, yMin - 0.14, 0, true, 0, 0, dir * -0.22);

    // Hammered copper catch basin suspended neatly outside the vent!
    const pan = new THREE.Group();
    pan.position.set(xEdge + dir * 1.45, yMin - 1.35, 0);
    addPart(pan, GEO.box, MAT.copperPan, 1.7, 0.18, 1.85, 0, -0.32, 0, true);
    addPart(pan, GEO.box, MAT.copperPan, 0.16, 0.75, 1.85, dir * 0.80, 0.05, 0, true);
    addPart(pan, GEO.box, MAT.copperPan, 0.16, 0.55, 1.85, -dir * 0.78, -0.05, 0, true);
    addPart(pan, GEO.box, MAT.copperPan, 1.7, 0.55, 0.16, 0, -0.05, 0.86, true);
    addPart(pan, GEO.box, MAT.copperPan, 1.7, 0.55, 0.16, 0, -0.05, -0.86, true);
    // Decorative brass support bracket
    addPart(pan, GEO.box, MAT.brassCollar, 0.95, 0.12, 0.24, -dir * 0.65, -0.22, 0, false, 0, 0, dir * 0.35);
    parent.add(pan);

    // Subtle orange catch-pan glow hint inside pan
    addPart(parent, GEO.plane, MAT.trimWood, 0.08, yMax - yMin, 1.9, xEdge + dir * 0.02, midY, -0.9, false);
  }

  function buildWoodenToyBoxFrame(ventLeft, ventRight) {
    const g = gfx.stageGroup;
    const W = BOX_HALF_W;
    const H = BOX_HALF_H;
    const T = FRAME_THICK;
    const D = FRAME_DEPTH;

    // 1. Recessed Warm Nordic Back Panel with beveled interior grain
    addPart(g, GEO.box, MAT.backWood, W * 2 + T, H * 2 + T, 0.32, 0, 0, -BOX_DEPTH * 0.5 - 0.16, false);

    // 2. Top & Bottom Outer Carved Frame Rails
    addPart(g, GEO.box, MAT.frameWood, W * 2 + T * 2, T, D, 0, H + T * 0.5, 0, true);
    addPart(g, GEO.box, MAT.frameWood, W * 2 + T * 2, T, D, 0, -H - T * 0.5, 0, true);

    // Carved Crown Pedestal & Bottom Toy-Box Feet
    addPart(g, GEO.box, MAT.trimWood, 4.4, 0.34, D * 0.82, 0, H + T + 0.16, 0, true);
    addPart(g, GEO.box, MAT.brassCollar, 2.2, 0.16, 0.14, 0, H + T + 0.16, D * 0.42, false);
    addPart(g, GEO.box, MAT.trimWood, 2.2, 0.42, D * 0.86, -W + 1.1, -H - T - 0.20, 0, true);
    addPart(g, GEO.box, MAT.trimWood, 2.2, 0.42, D * 0.86, W - 1.1, -H - T - 0.20, 0, true);

    // 3. Left Outer Frame Rail (split cleanly if ventLeft exists!)
    if (ventLeft) {
      const [vy0, vy1] = ventLeft;
      const botH = Math.max(0.1, vy0 - (-H));
      const topH = Math.max(0.1, H - vy1);
      addPart(g, GEO.box, MAT.frameWood, T, botH, D, -W - T * 0.5, -H + botH * 0.5, 0, true);
      addPart(g, GEO.box, MAT.frameWood, T, topH, D, -W - T * 0.5, vy1 + topH * 0.5, 0, true);
      addSideVentAssembly(g, -1, vy0, vy1);
    } else {
      addPart(g, GEO.box, MAT.frameWood, T, H * 2, D, -W - T * 0.5, 0, 0, true);
    }

    // 4. Right Outer Frame Rail (split cleanly if ventRight exists!)
    if (ventRight) {
      const [vy0, vy1] = ventRight;
      const botH = Math.max(0.1, vy0 - (-H));
      const topH = Math.max(0.1, H - vy1);
      addPart(g, GEO.box, MAT.frameWood, T, botH, D, W + T * 0.5, -H + botH * 0.5, 0, true);
      addPart(g, GEO.box, MAT.frameWood, T, topH, D, W + T * 0.5, vy1 + topH * 0.5, 0, true);
      addSideVentAssembly(g, 1, vy0, vy1);
    } else {
      addPart(g, GEO.box, MAT.frameWood, T, H * 2, D, W + T * 0.5, 0, 0, true);
    }

    // 5. Four Brass Corner Dovetail Rivets on the front face
    [
      [-W - T * 0.5, H + T * 0.5],
      [W + T * 0.5, H + T * 0.5],
      [-W - T * 0.5, -H - T * 0.5],
      [W + T * 0.5, -H - T * 0.5],
    ].forEach(([cx, cy]) => {
      addPart(g, GEO.cyl12, MAT.brassCollar, 0.16, 0.10, 0.16, cx, cy, D * 0.5 + 0.02, false, Math.PI * 0.5, 0, 0);
    });
  }

  // ===== STAGE LOADER (SUPPORTS MIRRORED ENDLESS MASTER CYCLE!) =====
  function seededRand(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function loadStage(stageNum, keepPhase) {
    const sNum = Math.max(1, Math.floor(stageNum));
    cloud.stage = sNum;
    const idx = (sNum - 1) % STAGES.length;
    const cycle = Math.floor((sNum - 1) / STAGES.length);
    const mirrored = (cycle % 2) === 1;
    const def = STAGES[idx];
    const mx = x => (mirrored ? -x : x);

    state.stageIndex = idx;
    state.cycle = cycle;
    state.mirrored = mirrored;
    state.stageTime = 0;
    state.winDelay = 0;
    state.failDelay = 0;
    state.failReason = '';
    state.failHint = '';
    state.quenchedThisStage = false;
    state.pinsPulledThisStage = 0;
    state.stageBonusCash = 0;
    state.collectedGold = 0;
    state.meltedGold = 0;
    state.pentatonicStep = 0;
    state.dragPin = null;
    state.hoverPin = null;
    state.fx3d = [];

    if (!keepPhase) {
      state.phase = (sNum === 1 && cloud.highestStage <= 1 && state.time < 0.5) ? 'TITLE' : 'PLAYING';
    }

    clearGroup(gfx.stageGroup);
    clearGroup(gfx.dynamicGroup);

    // Side vents (swapped if mirrored!)
    const ventLeft = mirrored ? (def.ventRight ? def.ventRight.slice() : null) : (def.ventLeft ? def.ventLeft.slice() : null);
    const ventRight = mirrored ? (def.ventLeft ? def.ventLeft.slice() : null) : (def.ventRight ? def.ventRight.slice() : null);
    state.ventLeft = ventLeft;
    state.ventRight = ventRight;

    buildWoodenToyBoxFrame(ventLeft, ventRight);

    // Build physics wall segments: outer box boundary + internal carved wooden dividers
    state.walls = [];
    const W = BOX_HALF_W;
    const H = BOX_HALF_H;
    // Outer ceiling & floor
    state.walls.push({ x1: -W, y1: H, x2: W, y2: H, t: 0.22, outer: true });
    state.walls.push({ x1: -W, y1: -H, x2: W, y2: -H, t: 0.22, outer: true });
    // Left outer wall (with vent cutout if any)
    if (ventLeft) {
      state.walls.push({ x1: -W, y1: -H, x2: -W, y2: ventLeft[0], t: 0.22, outer: true });
      state.walls.push({ x1: -W, y1: ventLeft[1], x2: -W, y2: H, t: 0.22, outer: true });
    } else {
      state.walls.push({ x1: -W, y1: -H, x2: -W, y2: H, t: 0.22, outer: true });
    }
    // Right outer wall (with vent cutout if any)
    if (ventRight) {
      state.walls.push({ x1: W, y1: -H, x2: W, y2: ventRight[0], t: 0.22, outer: true });
      state.walls.push({ x1: W, y1: ventRight[1], x2: W, y2: H, t: 0.22, outer: true });
    } else {
      state.walls.push({ x1: W, y1: -H, x2: W, y2: H, t: 0.22, outer: true });
    }

    // Internal carved wooden walls & chutes
    for (const w of def.walls) {
      const seg = { x1: mx(w.x1), y1: w.y1, x2: mx(w.x2), y2: w.y2, t: w.t || WALL_T };
      state.walls.push(seg);
      addWallSegmentMesh(gfx.stageGroup, seg.x1, seg.y1, seg.x2, seg.y2, seg.t, BOX_DEPTH - 0.04);
    }

    // Breakable goblin shelves (shatter cleanly when boulder crushes the goblin!)
    state.goblinShelves = [];
    if (def.goblinShelves) {
      for (const sh of def.goblinShelves) {
        const seg = { x1: mx(sh.x1), y1: sh.y1, x2: mx(sh.x2), y2: sh.y2, t: 0.16, broken: false, mesh: null };
        const mg = new THREE.Group();
        addWallSegmentMesh(mg, seg.x1, seg.y1, seg.x2, seg.y2, seg.t, BOX_DEPTH - 0.18);
        gfx.dynamicGroup.add(mg);
        seg.mesh = mg;
        state.goblinShelves.push(seg);
      }
    }

    // Build gleaming brushed-brass Pull Pins
    state.pins = def.pins.map((p, i) => {
      const ax = mx(p.ax);
      const ay = p.ay;
      const bx = mx(p.bx);
      const by = p.by;
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      const pinObj = {
        index: i,
        ax, ay, bx, by,
        ux: dx / len,
        uy: dy / len,
        len,
        handleLen: p.handleLen || 1.25,
        isBridge: !!p.isBridge,
        tag: p.tag || '',
        pullT: 0,
        targetT: 0,
        pulled: false,
        removed: false,
        pulsePhase: i * 1.15,
        mesh: null,
      };
      pinObj.mesh = buildBrassPinMesh(pinObj);
      return pinObj;
    });

    // Spawn Hero
    const heroMesh = buildHeroMesh(false);
    heroMesh.position.set(mx(def.hero.x), def.hero.y, 0);
    gfx.dynamicGroup.add(heroMesh);
    state.hero = {
      x: mx(def.hero.x),
      y: def.hero.y,
      vx: 0,
      vy: 0,
      r: 0.56,
      alive: true,
      happyTimer: 0,
      mesh: heroMesh,
    };

    // Spawn Optional Companion
    state.companion = null;
    if (def.companion) {
      const compMesh = buildHeroMesh(true);
      compMesh.position.set(mx(def.companion.x), def.companion.y, 0);
      gfx.dynamicGroup.add(compMesh);
      state.companion = {
        x: mx(def.companion.x),
        y: def.companion.y,
        vx: 0,
        vy: 0,
        r: 0.50,
        alive: true,
        happyTimer: 0,
        mesh: compMesh,
      };
    }

    // Spawn Crimson Chomp-Goblins
    state.goblins = def.goblins.map((gb, i) => {
      const gMesh = buildGoblinMesh();
      const gx = mx(gb.x);
      gMesh.position.set(gx, gb.y, 0);
      gfx.dynamicGroup.add(gMesh);
      return {
        id: i,
        x: gx,
        y: gb.y,
        vx: 0,
        vy: 0,
        r: 0.54,
        hp: 3,
        alive: true,
        onShelf: !!gb.onShelf,
        hurtTimer: 0,
        phase: i * 1.7,
        mesh: gMesh,
      };
    });

    // Spawn Carved Stone Boulders
    state.boulders = (def.boulders || []).map((b, i) => {
      const r = b.r || 0.54;
      const bx = mx(b.x);
      const bMesh = buildBoulderMesh(r);
      bMesh.position.set(bx, b.y, 0);
      gfx.dynamicGroup.add(bMesh);
      return {
        id: i,
        x: bx,
        y: b.y,
        vx: 0,
        vy: 0,
        r,
        rotZ: 0,
        alive: true,
        mesh: bMesh,
      };
    });

    // Spawn Physical 3D Bead Pools deterministically
    state.beads = [];
    const rand = seededRand(sNum * 9973 + 41);
    let goldTotal = 0;
    for (const pool of def.pools) {
      const xA = Math.min(mx(pool.xMin), mx(pool.xMax));
      const xB = Math.max(mx(pool.xMin), mx(pool.xMax));
      const yA = pool.yMin;
      const yB = pool.yMax;
      const spanX = Math.max(0.3, xB - xA);
      const cols = Math.max(2, Math.floor(spanX / (BEAD_R * 2.02)));
      for (let i = 0; i < pool.count; i++) {
        if (state.beads.length >= MAX_BEADS) break;
        const c = i % cols;
        const row = Math.floor(i / cols);
        const jitterX = (rand() - 0.5) * 0.14;
        const jitterY = (rand() - 0.5) * 0.08;
        const bx = xA + ((c + 0.5) / cols) * spanX + jitterX;
        const by = Math.min(yB, yA + row * (BEAD_R * 1.92) + jitterY);
        state.beads.push({
          type: pool.type,
          x: bx,
          y: by,
          z: (rand() - 0.5) * 0.62,
          vx: 0,
          vy: 0,
          r: BEAD_R,
          spin: rand() * Math.PI * 2,
          spinV: (rand() - 0.5) * 5,
          alive: true,
          ageInHeroZone: 0,
          scale: 1.0,
          quenchWave: 0,
        });
        if (pool.type === BEAD_GOLD) goldTotal++;
      }
    }

    state.totalGold = goldTotal;
    // Generous 74% collection threshold so 1 stray coin never frustrates a clean solve
    state.targetGold = Math.max(4, Math.ceil(goldTotal * 0.74));

    // Settle initial bead packs for 12 quick quiet frames so pools sit snugly on closed pins
    for (let k = 0; k < 12; k++) {
      stepPhysicsSub(0.014, true);
    }

    hideModals();
    if (ui) {
      ui.failStrip.classList.add('hidden');
      ui.titleOverlay.classList.toggle('fade-out', state.phase !== 'TITLE');
      ui.cueText.textContent = def.cue;
      const cycleSuffix = cycle > 0 ? ` · MASTER ${cycle + 1}` : '';
      ui.stageTitleLabel.textContent = def.name + cycleSuffix;
    }
    updateHudUI();
  }

  // ===== PIN PULL ACTION =====
  function pullPin(pinOrIndex) {
    const pin = typeof pinOrIndex === 'number' ? state.pins[pinOrIndex] : pinOrIndex;
    if (!pin || pin.pulled) return false;
    if (state.phase === 'WIN' || state.phase === 'FAIL') return false;

    if (state.phase === 'TITLE') {
      state.phase = 'PLAYING';
      if (ui) ui.titleOverlay.classList.add('fade-out');
    }

    pin.pulled = true;
    pin.targetT = 1.0;
    state.pinsPulledThisStage++;
    cloud.totalPins++;
    advanceMicroGoal('pins', 1);

    SoundEngine.playPinPull();
    playHaptic('light');

    // Burst subtle brass gleam sparks at the brass collar
    spawnFxBurst(pin.bx, pin.by, 0.2, 6, '#f6cf65', 2.4);
    updateHudUI();
    return true;
  }

  // ===== 3D PARTICLE BURSTS & 2D FLYING COINS =====
  function spawnFxBurst(x, y, z, count, hexColor, speed) {
    for (let i = 0; i < count; i++) {
      if (state.fx3d.length >= MAX_FX) state.fx3d.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      state.fx3d.push({
        x, y, z: z + (Math.random() - 0.5) * 0.4,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + 1.2,
        vz: (Math.random() - 0.5) * spd * 0.6,
        r: 0.11 + Math.random() * 0.13,
        life: 0,
        maxLife: 0.36 + Math.random() * 0.32,
        color: hexColor,
      });
    }
  }

  function worldToScreen(wx, wy, wz) {
    if (!gfx.camera) return { x: viewW * 0.5, y: viewH * 0.5 };
    _projV.set(wx, wy, wz || 0).project(gfx.camera);
    return {
      x: (_projV.x * 0.5 + 0.5) * viewW,
      y: (-_projV.y * 0.5 + 0.5) * viewH,
    };
  }

  function spawnFlyingCoin2D(wx, wy, value) {
    const start = worldToScreen(wx, wy, 0.4);
    const target = { x: 64, y: 42 };
    if (ui && ui.cashWrap) {
      const r = ui.cashWrap.getBoundingClientRect();
      if (r.width > 0) {
        target.x = r.left + 12;
        target.y = r.top + r.height * 0.5;
      }
    }
    state.fx2dCoins.push({
      sx: start.x,
      sy: start.y,
      tx: target.x,
      ty: target.y,
      cx: (start.x + target.x) * 0.5 + (Math.random() - 0.5) * 110,
      cy: Math.min(start.y, target.y) - 60 - Math.random() * 60,
      t: 0,
      dur: 0.46 + Math.random() * 0.16,
      val: value,
    });
  }

  function spawnFloatingLabel2D(wx, wy, text, color) {
    const p = worldToScreen(wx, wy, 0.5);
    state.fx2dLabels.push({
      x: p.x,
      y: p.y,
      text,
      color: color || '#3b2b20',
      t: 0,
      dur: 1.05,
    });
  }

  function addCash(amount, popNow) {
    const cfg = getCfg();
    const mult = cfg.coinMultiplier * (1 + state.cycle * 0.35);
    const gain = Math.max(1, Math.round(amount * mult));
    cloud.cash += gain;
    cloud.totalCash += gain;
    if (popNow) triggerCashPop();
    updateHudUI();
    return gain;
  }

  function triggerCashPop() {
    if (!ui || !ui.cashWrap) return;
    ui.cashWrap.classList.remove('pop');
    void ui.cashWrap.offsetWidth;
    ui.cashWrap.classList.add('pop');
    state.cashPopTimer = 0.22;
  }

  function addCameraShake(amp, dur) {
    state.shakeAmp = Math.max(state.shakeAmp, amp);
    state.shakeTime = Math.max(state.shakeTime, dur);
  }

  // ===== COLLISION HELPERS (ANALYTICAL CAPSULE SEGMENTS — ZERO TUNNELING!) =====
  function resolveCircleSegment(body, x1, y1, x2, y2, segT, restitution, friction) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 1e-6) {
      t = ((body.x - x1) * dx + (body.y - y1) * dy) / lenSq;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
    }
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    const rx = body.x - cx;
    const ry = body.y - cy;
    const distSq = rx * rx + ry * ry;
    const minDist = body.r + segT;
    if (distSq < minDist * minDist && distSq > 1e-9) {
      const dist = Math.sqrt(distSq);
      const nx = rx / dist;
      const ny = ry / dist;
      const pen = minDist - dist;
      body.x += nx * pen;
      body.y += ny * pen;

      const vn = body.vx * nx + body.vy * ny;
      if (vn < 0) {
        body.vx -= (1 + restitution) * vn * nx;
        body.vy -= (1 + restitution) * vn * ny;
        // Tangential damping (low so beads glide swiftly down angled chutes!)
        const tx = -ny;
        const ty = nx;
        const vt = body.vx * tx + body.vy * ty;
        body.vx -= vt * friction * tx;
        body.vy -= vt * friction * ty;
      }
      return true;
    }
    return false;
  }

  function getActivePinSegment(pin) {
    if (pin.removed) return null;
    const slideDist = pin.len + 1.0;
    const shift = pin.pullT * slideDist;
    if (shift >= pin.len) return null;
    return {
      x1: pin.ax + pin.ux * shift,
      y1: pin.ay + pin.uy * shift,
      x2: pin.bx + pin.ux * shift,
      y2: pin.by + pin.uy * shift,
    };
  }

  // ===== SPATIAL HASH GRID FOR FAST O(N) BEAD-BEAD PHYSICS =====
  const GRID_CELL = 0.62;
  const spatialGrid = new Map();

  function gridKey(gx, gy) {
    return ((gx + 64) << 8) | (gy + 64);
  }

  function triggerFail(reasonKey) {
    if (state.phase === 'FAIL' || state.phase === 'WIN') return;
    state.phase = 'FAIL';
    state.failReason = reasonKey;
    const def = STAGES[state.stageIndex];
    const fallbackHints = {
      lavaHero: 'COOL THE LAVA WITH WATER FIRST!',
      lavaCompanion: 'PROTECT YOUR COMPANION FROM LAVA!',
      lavaGold: 'KEEP LAVA AWAY FROM THE TREASURE!',
      goblinHero: 'DEFEAT THE GOBLIN FIRST!',
      goblinCompanion: 'DEFEAT THE GOBLIN TO SAVE YOUR BUDDY!',
      goblinGold: 'CLEAR THE GOBLIN BEFORE DROPPING GOLD!',
    };
    state.failHint = (def.failHints && def.failHints[reasonKey]) || fallbackHints[reasonKey] || 'TRY PULLING THE PINS IN A DIFFERENT ORDER!';
    cloud.streak = 0;
    addCameraShake(0.28, 0.34);
    SoundEngine.playFailBonk();
    playHaptic('heavy');

    if (ui) {
      ui.failTitle.textContent = 'WRONG ORDER!';
      ui.failHint.textContent = state.failHint;
      ui.failStrip.classList.remove('hidden');
    }
    updateHudUI();
    saveCloudState();
  }

  function triggerWin() {
    if (state.phase === 'WIN' || state.phase === 'FAIL') return;
    state.phase = 'WIN';
    cloud.streak++;
    if (cloud.streak > cloud.bestStreak) cloud.bestStreak = cloud.streak;
    if (cloud.stage >= cloud.highestStage) cloud.highestStage = cloud.stage + 1;

    const def = STAGES[state.stageIndex];
    const streakMult = Math.min(5, Math.max(1, cloud.streak));
    const stageGold = addCash(def.baseReward, false);
    const streakBonus = cloud.streak >= 2 ? addCash(Math.round(def.baseReward * 0.25 * (streakMult - 1)), false) : 0;

    advanceMicroGoal('stages', 1);
    SoundEngine.playWinFanfare();
    playHaptic('heavy');

    // Joyful golden burst around Hero (and Companion)
    if (state.hero) {
      spawnFxBurst(state.hero.x, state.hero.y + 0.5, 0.3, 22, '#f8cb48', 4.6);
      spawnFloatingLabel2D(state.hero.x, state.hero.y + 1.25, 'STAGE CLEAR!', '#4d7c68');
    }
    if (state.companion) {
      spawnFxBurst(state.companion.x, state.companion.y + 0.5, 0.3, 14, '#5d9476', 4.2);
    }

    state.winDelay = 0.72;
    state._pendingWinModal = {
      stageNum: cloud.stage,
      stageName: def.name,
      stageGold,
      streakBonus,
      streakMult,
    };

    saveCloudState();
    submitLeaderboardScore();
    updateHudUI();
  }

  function defeatGoblin(gb, reasonText, bonusCash) {
    if (!gb.alive) return;
    gb.alive = false;
    gb.mesh.visible = false;
    cloud.totalGoblins++;
    advanceMicroGoal('goblins', 1);
    const gained = addCash(bonusCash || 120, true);
    state.stageBonusCash += gained;
    spawnFxBurst(gb.x, gb.y, 0.2, 18, '#c93d35', 4.4);
    spawnFxBurst(gb.x, gb.y, 0.2, 10, '#f7ebd8', 3.4);
    spawnFloatingLabel2D(gb.x, gb.y + 0.5, `${reasonText} +$${gained}`, '#c85a3a');
    SoundEngine.playGoblinDefeat();
    playHaptic('medium');
    addCameraShake(0.22, 0.24);

    // If this goblin stood on a breakable shelf, break the shelf cleanly so gold drops straight through!
    if (gb.onShelf) {
      for (const sh of state.goblinShelves) {
        if (!sh.broken && Math.abs((sh.x1 + sh.x2) * 0.5 - gb.x) < 1.6) {
          sh.broken = true;
          if (sh.mesh) sh.mesh.visible = false;
          spawnFxBurst((sh.x1 + sh.x2) * 0.5, sh.y1, 0.1, 10, '#c89a64', 3.2);
        }
      }
    }
  }

  function quenchLavaBead(lavaBead, triggerSound) {
    if (!lavaBead.alive || lavaBead.type !== BEAD_LAVA) return;
    lavaBead.type = BEAD_STONE;
    lavaBead.quenchWave = 0.18;
    lavaBead.vx *= 0.45;
    lavaBead.vy *= 0.45;
    spawnFxBurst(lavaBead.x, lavaBead.y, 0.35, 3, '#fff9f0', 2.4);

    if (!state.quenchedThisStage) {
      state.quenchedThisStage = true;
      cloud.totalQuenches++;
      advanceMicroGoal('quench', 1);
      spawnFloatingLabel2D(lavaBead.x, lavaBead.y + 0.6, 'QUENCHED!', '#1f9eb0');
    }

    if (triggerSound && state.time - state.lastQuenchSfxTime > 0.14) {
      state.lastQuenchSfxTime = state.time;
      SoundEngine.playQuenchHiss();
      playHaptic('light');
    }
  }

  function stepPhysicsSub(dt, quietSettle) {
    const cfg = getCfg();
    const grav = BASE_GRAVITY * cfg.gravityScale;
    const pinSpd = 3.25 * cfg.pinSpeed;

    // 1. Slide pulled brass pins smoothly out along their axis
    for (const pin of state.pins) {
      if (pin.pulled && !pin.removed) {
        pin.pullT += dt * pinSpd;
        if (pin.pullT >= 1.12) {
          pin.pullT = 1.12;
          pin.removed = true;
        }
      }
    }

    // Cache active pin segments once per substep
    const activePinSegs = [];
    for (const pin of state.pins) {
      const seg = getActivePinSegment(pin);
      if (seg) activePinSegs.push(seg);
    }

    const activeShelves = [];
    for (const sh of state.goblinShelves) {
      if (!sh.broken) activeShelves.push(sh);
    }

    const collideAllSegments = (body, rest, fric) => {
      for (let i = 0; i < state.walls.length; i++) {
        const w = state.walls[i];
        resolveCircleSegment(body, w.x1, w.y1, w.x2, w.y2, w.t, rest, fric);
      }
      for (let i = 0; i < activePinSegs.length; i++) {
        const p = activePinSegs[i];
        resolveCircleSegment(body, p.x1, p.y1, p.x2, p.y2, PIN_T, rest, fric);
      }
      for (let i = 0; i < activeShelves.length; i++) {
        const s = activeShelves[i];
        resolveCircleSegment(body, s.x1, s.y1, s.x2, s.y2, s.t, rest, fric);
      }
    };

    // 2. Step Heavy Carved Stone Boulders
    for (const b of state.boulders) {
      if (!b.alive) continue;
      b.vy += grav * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rotZ -= b.vx * dt * 1.4;
      collideAllSegments(b, 0.22, 0.04);

      // Boulder crushes Goblin!
      if (!quietSettle) {
        for (const gb of state.goblins) {
          if (!gb.alive) continue;
          const d = Math.hypot(b.x - gb.x, b.y - gb.y);
          if (d < b.r + gb.r + 0.14) {
            defeatGoblin(gb, 'CRUSH!', 150);
            // Shatter boulder cleanly into harmless stone splinters so chute is 100% clear!
            b.alive = false;
            b.mesh.visible = false;
            spawnFxBurst(b.x, b.y, 0.2, 16, '#80868f', 4.2);
            break;
          }
        }
      }
    }

    // 3. Step Crimson Chomp-Goblins
    for (const gb of state.goblins) {
      if (!gb.alive) continue;
      gb.vy += grav * dt;
      gb.x += gb.vx * dt;
      gb.y += gb.vy * dt;
      gb.vx *= Math.pow(0.86, dt * 60);
      collideAllSegments(gb, 0.14, 0.12);

      // Check vented out of side opening
      if (Math.abs(gb.x) > BOX_HALF_W + 0.85 || gb.y < -BOX_HALF_H - 1.5) {
        defeatGoblin(gb, 'DROPPED!', 120);
        continue;
      }

      if (!quietSettle && state.phase === 'PLAYING') {
        if (state.hero && state.hero.alive) {
          if (Math.hypot(gb.x - state.hero.x, gb.y - state.hero.y) < gb.r + state.hero.r + 0.22) {
            state.hero.alive = false;
            spawnFxBurst(state.hero.x, state.hero.y + 0.2, 0.3, 14, '#7a6452', 3.4);
            triggerFail('goblinHero');
          }
        }
        if (state.companion && state.companion.alive) {
          if (Math.hypot(gb.x - state.companion.x, gb.y - state.companion.y) < gb.r + state.companion.r + 0.22) {
            state.companion.alive = false;
            spawnFxBurst(state.companion.x, state.companion.y + 0.2, 0.3, 14, '#7a6452', 3.4);
            triggerFail('goblinCompanion');
          }
        }
      }
    }

    // 4. Step Hero & Companion (grounded cleanly on bottom floor)
    [state.hero, state.companion].forEach(actor => {
      if (!actor) return;
      actor.vy += grav * dt;
      actor.x += actor.vx * dt;
      actor.y += actor.vy * dt;
      actor.vx *= 0.82;
      collideAllSegments(actor, 0.05, 0.25);
    });

    // 5. Step Bead Fluid & Treasure Simulation
    const beads = state.beads;
    spatialGrid.clear();

    for (let i = 0; i < beads.length; i++) {
      const p = beads[i];
      if (!p.alive) continue;

      if (p.quenchWave > 0) p.quenchWave = Math.max(0, p.quenchWave - dt);

      const gravScale = p.type === BEAD_WATER ? 1.05 : (p.type === BEAD_LAVA ? 0.96 : 1.08);
      p.vy += grav * gravScale * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Clamp speed to prevent any numerical blowup
      const spdSq = p.vx * p.vx + p.vy * p.vy;
      if (spdSq > 260) {
        const s = 16.1 / Math.sqrt(spdSq);
        p.vx *= s;
        p.vy *= s;
      }

      const rest = p.type === BEAD_GOLD ? 0.24 : (p.type === BEAD_WATER ? 0.14 : 0.10);
      const fric = p.type === BEAD_WATER ? 0.015 : (p.type === BEAD_GOLD ? 0.02 : 0.035);
      collideAllSegments(p, rest, fric);

      // Gentle spout-outflow pull right inside an open side vent mouth so zero drops stall on rim
      if (!quietSettle) {
        if (state.ventLeft && p.x < -BOX_HALF_W + 1.15 && p.y > state.ventLeft[0] && p.y < state.ventLeft[1]) {
          p.vx -= 6.5 * dt;
        }
        if (state.ventRight && p.x > BOX_HALF_W - 1.15 && p.y > state.ventRight[0] && p.y < state.ventRight[1]) {
          p.vx += 6.5 * dt;
        }
      }

      // Venting out of left/right copper drain spout!
      if (p.x < -BOX_HALF_W - 0.55 || p.x > BOX_HALF_W + 0.55 || p.y < -BOX_HALF_H - 1.2) {
        if (!quietSettle) {
          if (p.type === BEAD_LAVA) {
            spawnFxBurst(Math.sign(p.x) * (BOX_HALF_W + 1.1), p.y, 0.2, 3, '#ff9848', 1.8);
          } else if (p.type === BEAD_WATER) {
            spawnFxBurst(Math.sign(p.x) * (BOX_HALF_W + 1.1), p.y, 0.2, 2, '#64e3ef', 1.6);
          } else if (p.type === BEAD_GOLD) {
            state.meltedGold++;
          }
        }
        p.alive = false;
        continue;
      }

      if (p.type === BEAD_GOLD) {
        p.spin += (p.spinV + p.vx * 1.6) * dt;
      }

      // Gently shrink harmless cooled stone pebbles near the Hero's boots so they NEVER block Gold!
      if (p.type === BEAD_STONE && state.hero && p.y < -2.75) {
        p.ageInHeroZone += dt;
        if (p.ageInHeroZone > 0.65) {
          p.scale = Math.max(0.45, p.scale - dt * 0.55);
          p.r = BEAD_R * p.scale;
        }
      }

      // Insert into spatial grid
      const gx = Math.floor(p.x / GRID_CELL);
      const gy = Math.floor(p.y / GRID_CELL);
      const k = gridKey(gx, gy);
      let bucket = spatialGrid.get(k);
      if (!bucket) {
        bucket = [];
        spatialGrid.set(k, bucket);
      }
      bucket.push(i);
    }

    // 6. Bead-Bead Separation + Elemental Reactions (Water+Lava -> Stone, Lava+Gold -> Melt!)
    for (let i = 0; i < beads.length; i++) {
      const a = beads[i];
      if (!a.alive) continue;
      const gx = Math.floor(a.x / GRID_CELL);
      const gy = Math.floor(a.y / GRID_CELL);

      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const bucket = spatialGrid.get(gridKey(gx + ox, gy + oy));
          if (!bucket) continue;
          for (let bi = 0; bi < bucket.length; bi++) {
            const j = bucket[bi];
            if (j <= i) continue;
            const b = beads[j];
            if (!b.alive) continue;

            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distSq = dx * dx + dy * dy;
            const minD = a.r + b.r;

            // Generous elemental reaction check (slightly larger than rigid radius so no stray drop hides!)
            if (!quietSettle && distSq < (minD * 1.42) * (minD * 1.42)) {
              const tA = a.type;
              const tB = b.type;

              // WATER + LAVA -> STONE!
              if ((tA === BEAD_WATER && tB === BEAD_LAVA) || (tA === BEAD_LAVA && tB === BEAD_WATER)) {
                const lava = tA === BEAD_LAVA ? a : b;
                const water = tA === BEAD_WATER ? a : b;
                quenchLavaBead(lava, true);
                water.type = BEAD_STONE;
                water.quenchWave = 0.18;
                water.vx *= 0.5;
                water.vy *= 0.5;
                continue;
              }
              // Propagate brief cooling wave to directly touching lava beads so entire puddle quenches cleanly!
              if ((tA === BEAD_STONE && a.quenchWave > 0 && tB === BEAD_LAVA) ||
                  (tB === BEAD_STONE && b.quenchWave > 0 && tA === BEAD_LAVA)) {
                const lava = tA === BEAD_LAVA ? a : b;
                quenchLavaBead(lava, false);
                continue;
              }
              // LAVA + GOLD -> Melts Gold!
              if ((tA === BEAD_LAVA && tB === BEAD_GOLD) || (tA === BEAD_GOLD && tB === BEAD_LAVA)) {
                const gold = tA === BEAD_GOLD ? a : b;
                gold.alive = false;
                state.meltedGold++;
                spawnFxBurst(gold.x, gold.y, 0.25, 4, '#ff7722', 2.6);
                if (state.time - state.lastQuenchSfxTime > 0.18) {
                  state.lastQuenchSfxTime = state.time;
                  SoundEngine.playQuenchHiss();
                }
                continue;
              }
            }

            if (distSq < minD * minD && distSq > 1e-8) {
              const dist = Math.sqrt(distSq);
              const nx = dx / dist;
              const ny = dy / dist;
              const overlap = (minD - dist) * 0.52;
              a.x -= nx * overlap;
              a.y -= ny * overlap;
              b.x += nx * overlap;
              b.y += ny * overlap;

              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const vn = rvx * nx + rvy * ny;
              if (vn < 0) {
                const imp = -vn * 0.42;
                a.vx -= imp * nx;
                a.vy -= imp * ny;
                b.vx += imp * nx;
                b.vy += imp * ny;
              }
              // Fluid lateral spread so water/lava/gold flow eagerly down slopes and never pyramid-jam!
              if (a.type === BEAD_WATER || b.type === BEAD_WATER || a.type === BEAD_LAVA || b.type === BEAD_LAVA) {
                const spread = 0.018;
                a.vx -= nx * spread;
                b.vx += nx * spread;
              }
            }
          }
        }
      }
    }

    if (quietSettle) return;

    // 7. Bead <-> Actor Interactions (Hero, Companion, Goblins)
    for (let i = 0; i < beads.length; i++) {
      const p = beads[i];
      if (!p.alive) continue;

      // Water subtle splash audio when falling swiftly
      if (p.type === BEAD_WATER && p.vy < -5.5 && state.time - state.lastWaterSfxTime > 0.11) {
        state.lastWaterSfxTime = state.time;
        SoundEngine.playWaterSplash();
      }

      // Check Goblins vs Lava / Gold
      for (const gb of state.goblins) {
        if (!gb.alive) continue;
        const d = Math.hypot(p.x - gb.x, p.y - gb.y);
        if (d < gb.r + p.r + 0.16) {
          if (p.type === BEAD_LAVA) {
            gb.hp--;
            gb.hurtTimer = 0.18;
            p.vx *= 0.3;
            p.vy *= 0.3;
            spawnFxBurst(gb.x, gb.y + 0.2, 0.3, 4, '#ff6418', 2.4);
            if (gb.hp <= 0) {
              defeatGoblin(gb, 'SMITE!', 120);
            }
          } else if (p.type === BEAD_GOLD && state.phase === 'PLAYING') {
            // Live goblin greedily chomps/steals gold!
            p.alive = false;
            state.meltedGold++;
            gb.hurtTimer = 0.16;
            spawnFxBurst(gb.x, gb.y + 0.2, 0.3, 4, '#f6be32', 2.2);
            if (state.meltedGold >= Math.max(4, Math.floor(state.totalGold * 0.25))) {
              triggerFail('goblinGold');
            }
          }
        }
      }

      // Check Hero & Companion vs Lava / Gold
      const actors = state.companion ? [state.hero, state.companion] : [state.hero];
      for (let ai = 0; ai < actors.length; ai++) {
        const actor = actors[ai];
        if (!actor || !actor.alive) continue;
        const isComp = ai === 1;
        const d = Math.hypot(p.x - actor.x, p.y - actor.y);

        if (p.type === BEAD_LAVA && d < actor.r + p.r + 0.12 && state.phase === 'PLAYING') {
          actor.alive = false;
          spawnFxBurst(actor.x, actor.y + 0.3, 0.35, 18, '#55473e', 3.6);
          spawnFxBurst(actor.x, actor.y + 0.3, 0.35, 10, '#ff7722', 3.2);
          triggerFail(isComp ? 'lavaCompanion' : 'lavaHero');
        } else if (p.type === BEAD_GOLD && d < actor.r + p.r + 0.65 && state.phase === 'PLAYING') {
          // Sparkling Gold Collection!
          p.alive = false;
          state.collectedGold++;
          actor.happyTimer = 0.42;
          const coinCash = 10;
          addCash(coinCash, false);
          spawnFxBurst(p.x, p.y, 0.35, 4, '#ffe066', 2.8);
          if (state.collectedGold % 2 === 1) {
            spawnFlyingCoin2D(p.x, p.y, coinCash);
          }
          if (state.time - state.lastGoldSfxTime > 0.055) {
            state.lastGoldSfxTime = state.time;
            SoundEngine.playGoldChime(state.pentatonicStep++);
            playHaptic('light');
          }
        }
      }
    }

    // 8. Check Win or Too-Much-Gold-Lost Fail Conditions
    if (state.phase === 'PLAYING') {
      const heroOk = state.hero && state.hero.alive;
      const compOk = !state.companion || state.companion.alive;
      if (heroOk && compOk && state.collectedGold >= state.targetGold) {
        triggerWin();
      } else if (state.totalGold - state.meltedGold < state.targetGold) {
        triggerFail('lavaGold');
      }
    }
  }

  function stepSimulation(dt) {
    const clamped = Math.min(0.033, Math.max(0.001, dt));
    state.time += clamped;
    if (state.phase === 'PLAYING') state.stageTime += clamped;

    // Run 3 crisp physics substeps for zero-tunneling stability
    const subDt = clamped / 3;
    for (let s = 0; s < 3; s++) {
      stepPhysicsSub(subDt, false);
    }

    // Step 3D FX burst spheres
    for (let i = state.fx3d.length - 1; i >= 0; i--) {
      const f = state.fx3d[i];
      f.life += clamped;
      if (f.life >= f.maxLife) {
        state.fx3d.splice(i, 1);
        continue;
      }
      f.vy -= 7.5 * clamped;
      f.x += f.vx * clamped;
      f.y += f.vy * clamped;
      f.z += f.vz * clamped;
    }

    // Step 2D flying coin arcs & floating editorial pop labels
    for (let i = state.fx2dCoins.length - 1; i >= 0; i--) {
      const c = state.fx2dCoins[i];
      c.t += clamped / c.dur;
      if (c.t >= 1) {
        state.fx2dCoins.splice(i, 1);
        triggerCashPop();
      }
    }
    for (let i = state.fx2dLabels.length - 1; i >= 0; i--) {
      const l = state.fx2dLabels[i];
      l.t += clamped / l.dur;
      if (l.t >= 1) state.fx2dLabels.splice(i, 1);
    }

    // Timers
    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - clamped);
      if (state.shakeTime <= 0) state.shakeAmp = 0;
    }
    if (state.toastTimer > 0) {
      state.toastTimer -= clamped;
      if (state.toastTimer <= 0 && ui) ui.toastBanner.classList.add('hidden');
    }
    if (state.cashPopTimer > 0) {
      state.cashPopTimer -= clamped;
      if (state.cashPopTimer <= 0 && ui) ui.cashWrap.classList.remove('pop');
    }
    if (state.winDelay > 0) {
      state.winDelay -= clamped;
      if (state.winDelay <= 0 && state._pendingWinModal) {
        openWinModal(state._pendingWinModal);
        state._pendingWinModal = null;
      }
    }

    syncVisuals(clamped);
  }

  // ===== SYNC 3D VISUALS & INSTANCED BUFFERS =====
  function syncVisuals(dt) {
    const t = state.time;

    // Gentle wooden spinning top on studio workbench (spins strictly on rotation.y!)
    if (gfx.spinningTop) {
      gfx.spinningTop.rotation.y += dt * 1.45;
    }

    // Subtle organic lava emissive breathing & warm wood bounce light
    if (MAT && MAT.lava) {
      MAT.lava.emissiveIntensity = 1.55 + Math.sin(t * 4.4) * 0.22;
    }

    // Sync Brass Pull Pins (position, hover highlight, subtle idle invitation gleam)
    for (const pin of state.pins) {
      const pm = pin.mesh;
      if (!pm) continue;
      const slideDist = pin.len + 1.0;
      const shift = pin.pullT * slideDist;
      pm.slider.position.set(pin.ax + pin.ux * shift, pin.ay + pin.uy * shift, 0);

      const isActive = !pin.pulled && (state.hoverPin === pin || state.dragPin === pin);
      const isStage1FirstHint = state.stageIndex === 0 && pin.index === 0 && !pin.pulled && state.pinsPulledThisStage === 0;
      const pulse = isActive ? 1.12 : (isStage1FirstHint ? 1.0 + Math.sin(t * 5.2) * 0.065 : 1.0);
      pm.ringMesh.scale.set(0.46 * pulse, 0.46 * pulse, 0.46 * pulse);

      const matUse = (isActive || (isStage1FirstHint && Math.sin(t * 5.2) > 0.2)) ? MAT.brassHighlight : MAT.brassPin;
      pm.ringMesh.material = matUse;
      pm.shaftMesh.material = isActive ? MAT.brassHighlight : MAT.brassPin;
      pm.capMesh.material = isActive ? MAT.brassHighlight : MAT.brassPin;

      // Gracefully tuck away once pulled clear
      pm.slider.visible = !pin.removed;
    }

    // Sync Hero & Companion Articulated Toy Animation
    [state.hero, state.companion].forEach((actor, idx) => {
      if (!actor || !actor.mesh) return;
      const ud = actor.mesh.userData;
      const phase = t * 3.1 + idx * 1.4;
      let hopY = 0;

      if (state.phase === 'WIN' && actor.alive) {
        hopY = Math.abs(Math.sin(t * 8.2 + idx)) * 0.42;
        ud.armL.rotation.z = -2.55 + Math.sin(t * 14) * 0.22;
        ud.armR.rotation.z = 2.55 - Math.sin(t * 14) * 0.22;
        ud.body.rotation.y = Math.sin(t * 4.5) * 0.45;
        ud.winHalo.visible = true;
        const hs = 0.85 + Math.sin(t * 6) * 0.12;
        ud.winHalo.scale.set(hs, 1, hs);
        // Flat XZ ring spins strictly on rotation.y!
        ud.winHalo.rotation.y += dt * 2.6;
        ud.dizzyRing.visible = false;
      } else if (!actor.alive) {
        ud.armL.rotation.z = -1.2;
        ud.armR.rotation.z = 1.2;
        ud.body.rotation.z = 0.26;
        ud.winHalo.visible = false;
        ud.dizzyRing.visible = true;
        // Horizontal dizzy star orbit spins strictly on rotation.y!
        ud.dizzyRing.rotation.y += dt * 4.2;
      } else {
        if (actor.happyTimer > 0) {
          actor.happyTimer = Math.max(0, actor.happyTimer - dt);
          hopY = Math.sin((actor.happyTimer / 0.42) * Math.PI) * 0.26;
          ud.armL.rotation.z = -1.9;
          ud.armR.rotation.z = 1.9;
        } else {
          hopY = Math.sin(phase) * 0.035;
          ud.armL.rotation.z = -0.22 + Math.sin(phase) * 0.1;
          ud.armR.rotation.z = 0.22 - Math.sin(phase) * 0.1;
        }
        ud.body.rotation.y = Math.sin(phase * 0.5) * 0.12;
        ud.body.rotation.z = 0;
        ud.head.rotation.x = -0.10 + Math.sin(phase * 0.7) * 0.06;
        ud.winHalo.visible = false;
        ud.dizzyRing.visible = false;
      }
      actor.mesh.position.set(actor.x, actor.y + hopY, 0);
    });

    // Sync Crimson Chomp-Goblins
    for (const gb of state.goblins) {
      if (!gb.alive || !gb.mesh) continue;
      gb.mesh.position.set(gb.x, gb.y, 0);
      const ud = gb.mesh.userData;
      const bounce = Math.abs(Math.sin(t * 4.6 + gb.phase)) * 0.06;
      ud.body.position.y = bounce;
      ud.jaw.rotation.x = 0.12 + Math.abs(Math.sin(t * 6.8 + gb.phase)) * 0.34;
      if (gb.hurtTimer > 0) {
        gb.hurtTimer = Math.max(0, gb.hurtTimer - dt);
        const s = 1.0 + Math.sin(gb.hurtTimer * 40) * 0.14;
        ud.body.scale.set(s, 1 / s, s);
      } else {
        ud.body.scale.set(1, 1, 1);
      }
    }

    // Sync Heavy Carved Stone Boulders
    for (const b of state.boulders) {
      if (!b.alive || !b.mesh) continue;
      b.mesh.position.set(b.x, b.y, 0);
      b.mesh.rotation.z = b.rotZ;
    }

    // Update InstancedMesh Buffers for Water, Lava, Stone, Gold!
    let wCount = 0;
    let lCount = 0;
    let sCount = 0;
    let gCount = 0;
    let lavaSumX = 0;
    let lavaSumY = 0;

    for (let i = 0; i < state.beads.length; i++) {
      const p = state.beads[i];
      if (!p.alive) continue;
      _pos.set(p.x, p.y, p.z);

      if (p.type === BEAD_WATER) {
        const sc = p.r * 1.15;
        const squash = 1.0 + Math.min(0.18, Math.abs(p.vy) * 0.015);
        _scale.set(sc / Math.sqrt(squash), sc * squash, sc);
        _quat.identity();
        _dummyObj.compose(_pos, _quat, _scale);
        gfx.waterInst.setMatrixAt(wCount++, _dummyObj);
      } else if (p.type === BEAD_LAVA) {
        const sc = p.r * (1.16 + Math.sin(t * 5 + i) * 0.04);
        _scale.set(sc, sc, sc);
        _quat.identity();
        _dummyObj.compose(_pos, _quat, _scale);
        gfx.lavaInst.setMatrixAt(lCount++, _dummyObj);
        lavaSumX += p.x;
        lavaSumY += p.y;
      } else if (p.type === BEAD_STONE) {
        const sc = p.r * 1.08;
        _scale.set(sc, sc, sc);
        _euler.set(i * 0.7, i * 1.1, p.spin);
        _quat.setFromEuler(_euler);
        _dummyObj.compose(_pos, _quat, _scale);
        gfx.stoneInst.setMatrixAt(sCount++, _dummyObj);
      } else if (p.type === BEAD_GOLD) {
        const sc = 1.08;
        _scale.set(sc, sc, sc);
        _euler.set(0.25, p.spin + t * 2.2, 0.18);
        _quat.setFromEuler(_euler);
        _dummyObj.compose(_pos, _quat, _scale);
        gfx.goldInst.setMatrixAt(gCount++, _dummyObj);
      }
    }

    gfx.waterInst.count = wCount;
    gfx.waterInst.instanceMatrix.needsUpdate = true;
    gfx.lavaInst.count = lCount;
    gfx.lavaInst.instanceMatrix.needsUpdate = true;
    gfx.stoneInst.count = sCount;
    gfx.stoneInst.instanceMatrix.needsUpdate = true;
    gfx.goldInst.count = gCount;
    gfx.goldInst.instanceMatrix.needsUpdate = true;

    // Warm Lava bounce point light tracks active lava centroid
    if (gfx.lavaGlowLight) {
      if (lCount > 0) {
        gfx.lavaGlowLight.position.set(lavaSumX / lCount, lavaSumY / lCount, 1.35);
        gfx.lavaGlowLight.intensity = Math.min(1.4, 0.35 + lCount * 0.035);
      } else {
        gfx.lavaGlowLight.intensity = 0;
      }
    }

    // Update 3D FX Particle Pool
    let fxCount = 0;
    for (let i = 0; i < state.fx3d.length; i++) {
      const f = state.fx3d[i];
      const u = 1 - f.life / f.maxLife;
      const sc = f.r * (0.35 + u * 0.95);
      _pos.set(f.x, f.y, f.z);
      _scale.set(sc, sc, sc);
      _quat.identity();
      _dummyObj.compose(_pos, _quat, _scale);
      gfx.fxInst.setMatrixAt(fxCount, _dummyObj);
      _color.set(f.color);
      gfx.fxInst.setColorAt(fxCount, _color);
      fxCount++;
    }
    gfx.fxInst.count = fxCount;
    gfx.fxInst.instanceMatrix.needsUpdate = true;
    if (gfx.fxInst.instanceColor) gfx.fxInst.instanceColor.needsUpdate = true;

    // Gentle camera breathing + tactile micro-shake on impacts
    if (gfx.boxGroup) {
      let sx = 0;
      let sy = 0;
      if (state.shakeTime > 0 && state.shakeAmp > 0) {
        sx = (Math.random() - 0.5) * 2 * state.shakeAmp;
        sy = (Math.random() - 0.5) * 2 * state.shakeAmp;
      }
      gfx.boxGroup.position.set(sx, sy + Math.sin(t * 1.45) * 0.04, 0);
      gfx.boxGroup.rotation.y = Math.sin(t * 0.65) * 0.022;
    }
  }

  // ===== RENDER FRAME (2-PASS HDR BLOOM + ACES FILMIC + 2D FX OVERLAY) =====
  function renderFrame() {
    if (!gfx.renderer || !gfx.scene || !gfx.camera) return;
    const cfg = getCfg();
    const post = gfx.post;

    if (post && post.enabled) {
      post.compositeMat.uniforms.uBloomStrength.value = cfg.bloomStrength;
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

    render2DFx();
  }

  function render2DFx() {
    if (!fxCtx) return;
    fxCtx.clearRect(0, 0, viewW, viewH);

    // Flying gold coins arcing cleanly to the top-left cash counter
    for (let i = 0; i < state.fx2dCoins.length; i++) {
      const c = state.fx2dCoins[i];
      const u = Math.min(1, c.t);
      const inv = 1 - u;
      const x = inv * inv * c.sx + 2 * inv * u * c.cx + u * u * c.tx;
      const y = inv * inv * c.sy + 2 * inv * u * c.cy + u * u * c.ty;
      const r = 9.5 * (1 - u * 0.25);

      fxCtx.save();
      fxCtx.translate(x, y);
      fxCtx.fillStyle = '#e8ab32';
      fxCtx.strokeStyle = '#8a5a12';
      fxCtx.lineWidth = 2;
      fxCtx.beginPath();
      fxCtx.arc(0, 0, r, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.stroke();
      fxCtx.fillStyle = '#fff3c4';
      fxCtx.beginPath();
      fxCtx.arc(-r * 0.28, -r * 0.28, r * 0.26, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }

    // Crisp editorial floating callouts (QUENCHED!, CRUSH!, STAGE CLEAR!)
    for (let i = 0; i < state.fx2dLabels.length; i++) {
      const l = state.fx2dLabels[i];
      const u = Math.min(1, l.t);
      const alpha = u < 0.72 ? 1 : (1 - u) / 0.28;
      const y = l.y - u * 44;

      fxCtx.save();
      fxCtx.globalAlpha = Math.max(0, alpha);
      fxCtx.font = '900 15px "Avenir Next", "Trebuchet MS", system-ui, sans-serif';
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.lineWidth = 4;
      fxCtx.strokeStyle = 'rgba(255, 252, 246, 0.94)';
      fxCtx.strokeText(l.text, l.x, y);
      fxCtx.fillStyle = l.color;
      fxCtx.fillText(l.text, l.x, y);
      fxCtx.restore();
    }
  }

  let perfAvgMs = 16.7;
  let perfSlowFrames = 0;
  let perfWarmupFrames = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastFrameTs) lastFrameTs = ts;
    const dtMs = ts - lastFrameTs;
    const dt = Math.min(0.05, Math.max(0.001, dtMs / 1000));
    lastFrameTs = ts;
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
    stepSimulation(dt);
    renderFrame();
  }

  // ===== 3D POINTER RAY-PLANE PIN PICKING & TACTILE DRAG =====
  function clientToBoxPlane(clientX, clientY) {
    if (!gfx.camera || !ui.gameCanvas) return { x: 0, y: 0 };
    const rect = ui.gameCanvas.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ndcY = -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);

    _rayOrigin.copy(gfx.camera.position);
    _rayPoint.set(ndcX, ndcY, 0.5).unproject(gfx.camera);
    _rayDir.copy(_rayPoint).sub(_rayOrigin).normalize();

    if (Math.abs(_rayDir.z) < 1e-5) return { x: 0, y: 0 };
    const t = -_rayOrigin.z / _rayDir.z;
    return {
      x: _rayOrigin.x + _rayDir.x * t,
      y: _rayOrigin.y + _rayDir.y * t,
    };
  }

  function pointSegDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 1e-6) {
      t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
    }
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function findPinAtWorld(wx, wy) {
    let best = null;
    let bestScore = Infinity;
    for (const pin of state.pins) {
      if (pin.pulled || pin.removed) continue;
      // Generous hit-test on chunky ring handle AND along brass bar!
      const hx = pin.bx + pin.ux * pin.handleLen;
      const hy = pin.by + pin.uy * pin.handleLen;
      const dRing = Math.hypot(wx - hx, wy - hy);
      const dShaft = pointSegDist(wx, wy, pin.ax, pin.ay, hx, hy);

      if (dRing < 1.25 && dRing * 0.72 < bestScore) {
        bestScore = dRing * 0.72;
        best = pin;
      } else if (dShaft < 0.68 && dShaft < bestScore) {
        bestScore = dShaft;
        best = pin;
      }
    }
    return best;
  }

  function bindInputEvents() {
    const canvas = ui.gameCanvas;

    canvas.addEventListener('pointerdown', e => {
      SoundEngine.unlock();
      if (isAnyModalOpen()) return;
      if (state.phase === 'WIN' || state.phase === 'FAIL') return;

      const pt = clientToBoxPlane(e.clientX, e.clientY);
      const pin = findPinAtWorld(pt.x, pt.y);
      if (!pin) return;

      state.pointerDown = true;
      state.pointerId = e.pointerId;
      state.dragPin = pin;
      state.dragStartWorld = pt;
      state.dragStartTime = performance.now();
      SoundEngine.playPinTouch();
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    canvas.addEventListener('pointermove', e => {
      const pt = clientToBoxPlane(e.clientX, e.clientY);
      if (state.pointerDown && state.dragPin && !state.dragPin.pulled) {
        const pin = state.dragPin;
        const proj = (pt.x - state.dragStartWorld.x) * pin.ux + (pt.y - state.dragStartWorld.y) * pin.uy;
        const dragFrac = Math.max(0, Math.min(0.45, proj / Math.max(1.8, pin.len * 0.65)));
        pin.pullT = dragFrac;
        if (dragFrac >= 0.20) {
          pullPin(pin);
          state.dragPin = null;
          state.pointerDown = false;
        }
        return;
      }
      if (!isAnyModalOpen() && (state.phase === 'TITLE' || state.phase === 'PLAYING')) {
        state.hoverPin = findPinAtWorld(pt.x, pt.y);
        canvas.style.cursor = state.hoverPin ? 'grab' : 'default';
      }
    });

    const releasePointer = e => {
      if (!state.pointerDown) return;
      const pin = state.dragPin;
      state.pointerDown = false;
      state.dragPin = null;
      if (pin && !pin.pulled) {
        const pt = clientToBoxPlane(e.clientX, e.clientY);
        const moved = Math.hypot(pt.x - state.dragStartWorld.x, pt.y - state.dragStartWorld.y);
        const dtMs = performance.now() - state.dragStartTime;
        // Crisp 1-TAP pull OR drag past threshold!
        if ((dtMs < 360 && moved < 1.1) || pin.pullT >= 0.14) {
          pullPin(pin);
        } else {
          pin.pullT = 0;
        }
      }
    };

    canvas.addEventListener('pointerup', releasePointer);
    canvas.addEventListener('pointercancel', releasePointer);

    // Top-right & Modal Buttons
    ui.retryBtn.addEventListener('click', () => {
      SoundEngine.unlock();
      SoundEngine.playUiClick();
      playHaptic('light');
      loadStage(cloud.stage, false);
    });
    ui.failRetryBtn.addEventListener('click', () => {
      SoundEngine.unlock();
      SoundEngine.playUiClick();
      playHaptic('light');
      loadStage(cloud.stage, false);
    });

    ui.themesBtn.addEventListener('click', () => {
      SoundEngine.unlock();
      SoundEngine.playUiClick();
      openThemesModal();
    });
    ui.themesCloseBtn.addEventListener('click', () => {
      SoundEngine.playUiClick();
      hideModals();
    });

    ui.lbBtn.addEventListener('click', () => {
      SoundEngine.unlock();
      SoundEngine.playUiClick();
      openLeaderboardModal();
    });
    ui.lbCloseBtn.addEventListener('click', () => { SoundEngine.playUiClick(); hideModals(); });
    ui.lbDoneBtn.addEventListener('click', () => { SoundEngine.playUiClick(); hideModals(); });

    ui.muteBtn.addEventListener('click', () => {
      cloud.muted = !cloud.muted;
      updateSoundUI();
      if (!cloud.muted) SoundEngine.playUiClick();
      saveCloudState();
    });

    ui.nextStageBtn.addEventListener('click', () => {
      SoundEngine.playUiClick();
      playHaptic('light');
      hideModals();
      loadStage(cloud.stage + 1, false);
    });

    ui.winShareBtn.addEventListener('click', () => { SoundEngine.playUiClick(); openShareCard(); });
    ui.lbShareBtn.addEventListener('click', () => { SoundEngine.playUiClick(); openShareCard(); });
    ui.shareCloseBtn.addEventListener('click', () => { SoundEngine.playUiClick(); hideModals(); });
    ui.shareNativeBtn.addEventListener('click', () => { SoundEngine.playUiClick(); triggerNativeShare(); });

    // Close modals by clicking backdrop (except Win Modal)
    [ui.themesModal, ui.lbModal, ui.shareModal].forEach(modal => {
      modal.addEventListener('click', e => {
        if (e.target === modal) {
          SoundEngine.playUiClick();
          hideModals();
        }
      });
    });
  }

  // ===== MICRO-GOALS & RETENTION =====
  function setupMicroGoal() {
    const def = MICRO_GOAL_DEFS[cloud.goalIdx % MICRO_GOAL_DEFS.length];
    state.goal = def.build(cloud.goalLoop);
    updateHudUI();
  }

  function advanceMicroGoal(kind, amount) {
    if (!state.goal || state.goal.id !== kind) return;
    cloud.goalProg += amount;
    if (cloud.goalProg >= state.goal.target) {
      const bonus = addCash(state.goal.reward, true);
      showToast(`GOAL COMPLETE · +$${bonus}`);
      SoundEngine.playGoldChime(6);
      playHaptic('medium');
      cloud.goalProg = 0;
      cloud.goalIdx++;
      if (cloud.goalIdx >= MICRO_GOAL_DEFS.length) {
        cloud.goalIdx = 0;
        cloud.goalLoop++;
      }
      setupMicroGoal();
      saveCloudState();
    } else {
      updateHudUI();
    }
  }

  function showToast(msg) {
    if (!ui) return;
    ui.toastText.textContent = msg;
    ui.toastBanner.classList.remove('hidden');
    state.toastTimer = 2.4;
  }

  // ===== UI UPDATES & MODALS =====
  function isAnyModalOpen() {
    if (!ui) return false;
    return !ui.winModal.classList.contains('hidden') ||
      !ui.themesModal.classList.contains('hidden') ||
      !ui.lbModal.classList.contains('hidden') ||
      !ui.shareModal.classList.contains('hidden');
  }

  function hideModals() {
    if (!ui) return;
    ui.winModal.classList.add('hidden');
    ui.themesModal.classList.add('hidden');
    ui.lbModal.classList.add('hidden');
    ui.shareModal.classList.add('hidden');
  }

  function updateSoundUI() {
    if (!ui) return;
    ui.soundOnIcon.classList.toggle('hidden', cloud.muted);
    ui.soundOffIcon.classList.toggle('hidden', !cloud.muted);
  }

  const hudCache = { stage: '', cash: '', streakVis: null, streakTxt: '', goalW: '', goalTxt: '', goalRew: '' };
  function updateHudUI() {
    if (!ui) return;
    const stg = `STAGE ${pad2(cloud.stage)}`;
    if (stg !== hudCache.stage) { hudCache.stage = stg; ui.stageNum.textContent = stg; }
    const csh = formatCash(cloud.cash);
    if (csh !== hudCache.cash) { hudCache.cash = csh; ui.cashVal.textContent = csh; }

    const showStreak = cloud.streak >= 2;
    if (showStreak !== hudCache.streakVis) { hudCache.streakVis = showStreak; ui.streakBadge.classList.toggle('hidden', !showStreak); }
    if (showStreak) {
      const mult = Math.min(5, cloud.streak);
      const sTxt = `x${mult} GENIUS STREAK`;
      if (sTxt !== hudCache.streakTxt) { hudCache.streakTxt = sTxt; ui.streakText.textContent = sTxt; }
    }

    if (state.goal) {
      const pct = `${Math.min(100, Math.round((cloud.goalProg / Math.max(1, state.goal.target)) * 100))}%`;
      if (pct !== hudCache.goalW) { hudCache.goalW = pct; ui.goalFill.style.width = pct; }
      const gTxt = state.goal.label(cloud.goalProg);
      if (gTxt !== hudCache.goalTxt) { hudCache.goalTxt = gTxt; ui.goalText.textContent = gTxt; }
      const gRew = `+$${state.goal.reward}`;
      if (gRew !== hudCache.goalRew) { hudCache.goalRew = gRew; ui.goalReward.textContent = gRew; }
    }
  }

  function openWinModal(info) {
    if (!ui) return;
    hideModals();
    ui.winKicker.textContent = `STAGE ${pad2(info.stageNum)} · ${info.stageName}`;
    ui.winTitle.textContent = info.streakMult >= 3 ? 'GENIUS CRAFTSMAN!' : 'MASTERFUL PULL!';
    if (info.streakMult >= 2) {
      ui.winStreakTag.textContent = `x${info.streakMult} GENIUS STREAK!`;
      ui.winStreakTag.classList.remove('hidden');
    } else {
      ui.winStreakTag.classList.add('hidden');
    }
    ui.winGoldVal.textContent = `+$${info.stageGold}`;
    ui.winBonusVal.textContent = info.streakBonus > 0 ? `+$${info.streakBonus}` : '$0';
    ui.winBankVal.textContent = formatCash(cloud.cash);
    ui.winModal.classList.remove('hidden');
  }

  function openThemesModal() {
    if (!ui) return;
    hideModals();
    ui.themesCashVal.textContent = formatCash(cloud.cash);
    ui.themesGrid.innerHTML = '';

    THEME_DEFS.forEach(t => {
      const unlocked = cloud.unlockedThemes.includes(t.id);
      const active = cloud.activeTheme === t.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-card' + (active ? ' active' : '') + (unlocked ? ' unlocked' : '');

      const swRow = document.createElement('div');
      swRow.className = 'theme-swatches';
      t.swatches.forEach(hex => {
        const dot = document.createElement('span');
        dot.className = 'swatch-dot';
        dot.style.background = hex;
        swRow.appendChild(dot);
      });

      const nameEl = document.createElement('div');
      nameEl.className = 'theme-name';
      nameEl.textContent = t.name;

      const statusEl = document.createElement('div');
      statusEl.className = 'theme-status num';
      statusEl.textContent = active ? 'EQUIPPED' : (unlocked ? 'TAP TO EQUIP' : `UNLOCK · ${formatCash(t.cost)}`);

      btn.appendChild(swRow);
      btn.appendChild(nameEl);
      btn.appendChild(statusEl);

      btn.addEventListener('click', () => {
        if (active) return;
        if (unlocked) {
          cloud.activeTheme = t.id;
          applyWoodTheme(t, gfx.renderer?.capabilities?.getMaxAnisotropy?.() || 4);
          SoundEngine.playGoldChime(4);
          playHaptic('light');
          saveCloudState();
          openThemesModal();
        } else if (cloud.cash >= t.cost) {
          cloud.cash -= t.cost;
          cloud.unlockedThemes.push(t.id);
          cloud.activeTheme = t.id;
          applyWoodTheme(t, gfx.renderer?.capabilities?.getMaxAnisotropy?.() || 4);
          SoundEngine.playWinFanfare();
          playHaptic('medium');
          updateHudUI();
          saveCloudState();
          openThemesModal();
        } else {
          SoundEngine.playFailBonk();
          showToast(`NEED ${formatCash(t.cost - cloud.cash)} MORE!`);
        }
      });

      ui.themesGrid.appendChild(btn);
    });

    ui.themesModal.classList.remove('hidden');
  }

  function openLeaderboardModal() {
    if (!ui) return;
    hideModals();
    ui.statBestStage.textContent = String(Math.max(1, cloud.highestStage));
    ui.statBestStreak.textContent = `x${Math.max(1, cloud.bestStreak)}`;
    ui.statTotalCash.textContent = formatCash(cloud.totalCash);

    const rows = state.lbEntries.slice();
    const myScore = Math.round(cloud.totalCash);
    const hasMe = rows.some(r => r.isMe);
    if (!hasMe) rows.push({ name: 'YOU', score: myScore, isMe: true });
    rows.sort((a, b) => b.score - a.score);

    ui.lbList.innerHTML = '';
    rows.slice(0, 8).forEach((entry, i) => {
      const row = document.createElement('div');
      row.className = 'lb-row' + (entry.isMe ? ' me' : '');
      const rank = document.createElement('span');
      rank.className = 'lb-rank num';
      rank.textContent = `#${i + 1}`;
      const name = document.createElement('span');
      name.className = 'lb-name';
      name.textContent = entry.name;
      const sc = document.createElement('span');
      sc.className = 'lb-score num';
      sc.textContent = formatCash(entry.score);
      row.appendChild(rank);
      row.appendChild(name);
      row.appendChild(sc);
      ui.lbList.appendChild(row);
    });

    ui.lbModal.classList.remove('hidden');
  }

  function buildShareCardDataUrl() {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 440;
    const g = c.getContext('2d');

    // Warm Scandinavian linen-ivory card background
    const bg = g.createLinearGradient(0, 0, 720, 440);
    bg.addColorStop(0, '#fdf6eb');
    bg.addColorStop(1, '#ede1ce');
    g.fillStyle = bg;
    g.fillRect(0, 0, 720, 440);

    // Carved birch frame border
    g.strokeStyle = '#c89a64';
    g.lineWidth = 14;
    g.strokeRect(20, 20, 680, 400);
    g.strokeStyle = '#8f6239';
    g.lineWidth = 2;
    g.strokeRect(32, 32, 656, 376);

    // Header
    g.fillStyle = '#c85a3a';
    g.font = '800 18px "Avenir Next", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('NORDIC WOODCRAFT DIORAMA PUZZLE', 360, 88);

    g.fillStyle = '#3b2b20';
    g.font = '900 46px "Avenir Next", system-ui, sans-serif';
    g.fillText('PULL TO SURVIVE', 360, 142);

    // Divider line with brass pin accent
    g.strokeStyle = '#d9a441';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(180, 168);
    g.lineTo(540, 168);
    g.stroke();

    // 3 Stat boxes
    const stats = [
      ['STAGE REACHED', `STAGE ${pad2(cloud.highestStage)}`],
      ['BEST STREAK', `x${Math.max(1, cloud.bestStreak)}`],
      ['TREASURY', formatCash(cloud.totalCash)],
    ];
    stats.forEach(([lbl, val], idx) => {
      const bx = 66 + idx * 206;
      g.fillStyle = '#fffcf6';
      g.strokeStyle = 'rgba(146,114,80,0.38)';
      g.lineWidth = 2;
      g.fillRect(bx, 204, 184, 118);
      g.strokeRect(bx, 204, 184, 118);

      g.fillStyle = '#7a6452';
      g.font = '800 14px "Avenir Next", system-ui, sans-serif';
      g.fillText(lbl, bx + 92, 242);

      g.fillStyle = idx === 1 ? '#4d7c68' : '#3b2b20';
      g.font = '900 30px "Avenir Next", system-ui, sans-serif';
      g.fillText(val, bx + 92, 288);
    });

    // Footer theme tag
    const theme = getActiveTheme();
    g.fillStyle = '#7a6452';
    g.font = '800 16px "Avenir Next", system-ui, sans-serif';
    g.fillText(`WORKSHOP FINISH: ${theme.name} · CAN YOU SOLVE ALL 12 BOXES?`, 360, 376);

    return c.toDataURL('image/png');
  }

  function openShareCard() {
    if (!ui) return;
    hideModals();
    ui.sharePreview.src = buildShareCardDataUrl();
    ui.shareModal.classList.remove('hidden');
  }

  async function triggerNativeShare() {
    const text = `I reached Stage ${cloud.highestStage} with ${formatCash(cloud.totalCash)} in Pull to Survive!`;
    try {
      await lib.share?.({ title: 'PULL TO SURVIVE', text });
      showToast('POSTCARD SHARED!');
    } catch (_) {
      showToast('POSTCARD READY!');
    }
  }

  // ===== CLOUD PERSISTENCE & LEADERBOARD (ASTROCADE SDK) =====
  function serializeState() {
    return {
      cash: Math.round(cloud.cash),
      totalCash: Math.round(cloud.totalCash),
      stage: cloud.stage,
      highestStage: cloud.highestStage,
      streak: cloud.streak,
      bestStreak: cloud.bestStreak,
      unlockedThemes: cloud.unlockedThemes.slice(),
      activeTheme: cloud.activeTheme,
      goalIdx: cloud.goalIdx,
      goalLoop: cloud.goalLoop,
      goalProg: cloud.goalProg,
      totalPins: cloud.totalPins,
      totalQuenches: cloud.totalQuenches,
      totalGoblins: cloud.totalGoblins,
      muted: cloud.muted,
    };
  }

  function saveCloudState() {
    try {
      const p = lib.saveUserGameState(serializeState());
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (_) {}
  }

  function submitLeaderboardScore() {
    const score = Math.round(cloud.totalCash);
    if (score <= 0) return;
    try {
      const p = lib.addPlayerScoreToLeaderboard(score);
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (_) {}
  }

  async function loadCloudAndLeaderboard() {
    try {
      const saved = await lib.getUserGameState();
      const data = saved && typeof saved === 'object' ? (saved.state || saved) : null;
      if (data && typeof data === 'object') {
        if (typeof data.cash === 'number') cloud.cash = Math.max(0, data.cash);
        if (typeof data.totalCash === 'number') cloud.totalCash = Math.max(0, data.totalCash);
        if (typeof data.stage === 'number' && data.stage >= 1) cloud.stage = Math.floor(data.stage);
        if (typeof data.highestStage === 'number' && data.highestStage >= 1) cloud.highestStage = Math.floor(data.highestStage);
        if (typeof data.streak === 'number') cloud.streak = Math.max(0, data.streak);
        if (typeof data.bestStreak === 'number') cloud.bestStreak = Math.max(0, data.bestStreak);
        if (Array.isArray(data.unlockedThemes) && data.unlockedThemes.length) {
          cloud.unlockedThemes = Array.from(new Set(['birch', ...data.unlockedThemes]));
        }
        if (typeof data.activeTheme === 'string' && cloud.unlockedThemes.includes(data.activeTheme)) {
          cloud.activeTheme = data.activeTheme;
        }
        if (typeof data.goalIdx === 'number') cloud.goalIdx = Math.max(0, data.goalIdx);
        if (typeof data.goalLoop === 'number') cloud.goalLoop = Math.max(0, data.goalLoop);
        if (typeof data.goalProg === 'number') cloud.goalProg = Math.max(0, data.goalProg);
        if (typeof data.totalPins === 'number') cloud.totalPins = Math.max(0, data.totalPins);
        if (typeof data.totalQuenches === 'number') cloud.totalQuenches = Math.max(0, data.totalQuenches);
        if (typeof data.totalGoblins === 'number') cloud.totalGoblins = Math.max(0, data.totalGoblins);
        if (typeof data.muted === 'boolean') cloud.muted = data.muted;

        applyWoodTheme(getActiveTheme(), gfx.renderer?.capabilities?.getMaxAnisotropy?.() || 4);
        setupMicroGoal();
        updateSoundUI();
        if (cloud.stage > 1) loadStage(cloud.stage, false);
        updateHudUI();
      }
    } catch (_) {}

    try {
      const res = await lib.getTopNEntriesFromLeaderboard(10);
      const list = Array.isArray(res) ? res : (res && Array.isArray(res.entries) ? res.entries : null);
      if (list && list.length > 0) {
        state.lbEntries = list.map(item => ({
          name: String(item.username || item.name || 'CRAFTER').toUpperCase(),
          score: Math.round(Number(item.score) || 0),
          isMe: !!item.isCurrentUser,
        }));
      }
    } catch (_) {}
  }

  // ===== DOM BINDING & ENTRY POINT =====
  function bindDOM() {
    const $ = id => document.getElementById(id);
    ui = {
      gameCanvas: $('gameCanvas'),
      fxCanvas: $('fxCanvas'),
      stageNum: $('stageNum'),
      cashWrap: $('cashWrap'),
      cashVal: $('cashVal'),
      streakBadge: $('streakBadge'),
      streakText: $('streakText'),
      cuePill: $('cuePill'),
      cueText: $('cueText'),
      goalChip: $('goalChip'),
      goalFill: $('goalFill'),
      goalText: $('goalText'),
      goalReward: $('goalReward'),
      retryBtn: $('retryBtn'),
      themesBtn: $('themesBtn'),
      lbBtn: $('lbBtn'),
      muteBtn: $('muteBtn'),
      soundOnIcon: $('soundOnIcon'),
      soundOffIcon: $('soundOffIcon'),
      titleOverlay: $('titleOverlay'),
      toastBanner: $('toastBanner'),
      toastText: $('toastText'),
      failStrip: $('failStrip'),
      failTitle: $('failTitle'),
      failHint: $('failHint'),
      failRetryBtn: $('failRetryBtn'),
      stageSubtitle: $('stageSubtitle'),
      stageTitleLabel: $('stageTitleLabel'),
      editBanner: $('editBanner'),
      winModal: $('winModal'),
      winKicker: $('winKicker'),
      winTitle: $('winTitle'),
      winStreakTag: $('winStreakTag'),
      winGoldVal: $('winGoldVal'),
      winBonusVal: $('winBonusVal'),
      winBankVal: $('winBankVal'),
      winShareBtn: $('winShareBtn'),
      nextStageBtn: $('nextStageBtn'),
      themesModal: $('themesModal'),
      themesCloseBtn: $('themesCloseBtn'),
      themesCashVal: $('themesCashVal'),
      themesGrid: $('themesGrid'),
      lbModal: $('lbModal'),
      lbCloseBtn: $('lbCloseBtn'),
      lbDoneBtn: $('lbDoneBtn'),
      lbShareBtn: $('lbShareBtn'),
      lbList: $('lbList'),
      statBestStage: $('statBestStage'),
      statBestStreak: $('statBestStreak'),
      statTotalCash: $('statTotalCash'),
      shareModal: $('shareModal'),
      shareCloseBtn: $('shareCloseBtn'),
      sharePreview: $('sharePreview'),
      shareNativeBtn: $('shareNativeBtn'),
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
        name: 'PULL TO SURVIVE',
        params: {
          'Gravity Scale': {
            key: 'gravityScale',
            type: 'slider',
            min: 0.7,
            max: 1.5,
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
          'Pin Slide Speed': {
            key: 'pinSpeed',
            type: 'slider',
            min: 0.6,
            max: 1.8,
            step: 0.2,
            onChange: val => { cfg.pinSpeed = Number(val) || 1.0; },
          },
          'Bloom Intensity': {
            key: 'bloomStrength',
            type: 'slider',
            min: 0.0,
            max: 0.5,
            step: 0.04,
            onChange: val => { cfg.bloomStrength = Number(val) ?? 0.24; },
          },
        },
      });
    } catch (_) {}

    if (!booted) {
      booted = true;
      bindDOM();
      initThreeScene();
      bindInputEvents();
      setupMicroGoal();
      loadStage(cloud.stage, false);
      try { gfx.renderer.compile(gfx.scene, gfx.camera); } catch (_) {}
      updateSoundUI();
      requestAnimationFrame(frame);
      await loadCloudAndLeaderboard();
    }

    if (ui && ui.editBanner) {
      ui.editBanner.classList.toggle('hidden', currentMode !== 'edit');
    }
    updateHudUI();
  }

  window.run = run;

  // ===== VERIFICATION & CHROME WEBGL INSPECTION API (window.__pts3d) =====
  window.__pts3d = {
    getState() {
      let water = 0;
      let lava = 0;
      let stone = 0;
      let gold = 0;
      for (const b of state.beads) {
        if (!b.alive) continue;
        if (b.type === BEAD_WATER) water++;
        else if (b.type === BEAD_LAVA) lava++;
        else if (b.type === BEAD_STONE) stone++;
        else if (b.type === BEAD_GOLD) gold++;
      }
      return {
        phase: state.phase,
        stage: cloud.stage,
        stageName: STAGES[state.stageIndex].name,
        cash: Math.round(cloud.cash),
        totalCash: Math.round(cloud.totalCash),
        streak: cloud.streak,
        theme: cloud.activeTheme,
        pinsTotal: state.pins.length,
        pinsPulled: state.pins.filter(p => p.pulled).length,
        goblinsAlive: state.goblins.filter(g => g.alive).length,
        bouldersAlive: state.boulders.filter(b => b.alive).length,
        collectedGold: state.collectedGold,
        targetGold: state.targetGold,
        meltedGold: state.meltedGold,
        beads: { water, lava, stone, gold },
        heroAlive: state.hero ? state.hero.alive : false,
        companionAlive: state.companion ? state.companion.alive : null,
        failReason: state.failReason,
        failHint: state.failHint,
        postEnabled: Boolean(gfx.post && gfx.post.enabled),
      };
    },
    loadStage(n) {
      loadStage(n, false);
      state.phase = 'PLAYING';
      if (ui) {
        ui.titleOverlay.classList.add('fade-out');
        ui.titleOverlay.classList.add('hidden');
      }
      syncVisuals(0.016);
      renderFrame();
      return this.getState();
    },
    pullPin(idx) {
      const ok = pullPin(idx);
      if (ok && ui) ui.titleOverlay.classList.add('hidden');
      syncVisuals(0.016);
      renderFrame();
      return { ok, state: this.getState() };
    },
    stepSim(steps, dt) {
      const count = Math.max(1, steps || 1);
      const stepDt = dt || 0.02;
      for (let i = 0; i < count; i++) {
        stepSimulation(stepDt);
      }
      renderFrame();
      return this.getState();
    },
    setTheme(id) {
      const found = THEME_DEFS.find(t => t.id === id);
      if (!found) return false;
      if (!cloud.unlockedThemes.includes(id)) cloud.unlockedThemes.push(id);
      cloud.activeTheme = id;
      applyWoodTheme(found, gfx.renderer?.capabilities?.getMaxAnisotropy?.() || 4);
      renderFrame();
      return this.getState();
    },
    demoWin(stageNum) {
      if (typeof stageNum === 'number') loadStage(stageNum, false);
      const def = STAGES[state.stageIndex];
      state.phase = 'PLAYING';
      if (ui) ui.titleOverlay.classList.add('fade-out');
      for (let k = 0; k < def.solution.length; k++) {
        pullPin(def.solution[k]);
        // Wait between pulls for water quench / lava smite / vent drain / boulder crush!
        const waitSteps = k === def.solution.length - 1 ? 150 : 95;
        for (let i = 0; i < waitSteps; i++) {
          stepSimulation(0.02);
          if (state.phase === 'WIN' || state.phase === 'FAIL') break;
        }
        if (state.phase === 'WIN' || state.phase === 'FAIL') break;
      }
      // Flush winDelay if already won so modal can be verified or inspected
      if (state.phase === 'WIN') {
        for (let i = 0; i < 45; i++) stepSimulation(0.02);
      }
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
