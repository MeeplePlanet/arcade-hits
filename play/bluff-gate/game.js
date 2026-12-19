(() => {
  'use strict';

  // ===== CONFIG & PERSISTENT STATE =====
  const DEFAULT_CONFIG = {
    shiftTimerSeconds: 45,
    maxStrikes: 3,
    startingShift: 1,
    chaosLevel: 'high',
  };

  const cloudState = {
    bestScore: 0,
    totalBusts: 0,
    totalCleared: 0,
    bestStreak: 0,
    bestShift: 1,
    soundOn: true,
  };

  let booted = false;
  let currentMode = 'play';
  let ui = null;

  function getCfg() {
    const cfg = window.gameConfig || (window.gameConfig = Object.assign({}, DEFAULT_CONFIG));
    if (typeof cfg.shiftTimerSeconds !== 'number') cfg.shiftTimerSeconds = DEFAULT_CONFIG.shiftTimerSeconds;
    if (typeof cfg.maxStrikes !== 'number') cfg.maxStrikes = DEFAULT_CONFIG.maxStrikes;
    if (typeof cfg.startingShift !== 'number') cfg.startingShift = DEFAULT_CONFIG.startingShift;
    if (!cfg.chaosLevel) cfg.chaosLevel = DEFAULT_CONFIG.chaosLevel;
    return cfg;
  }

  // ===== HAPTICS & SOUND ENGINE (WEBAUDIO SYNTH) =====
  const Haptics = {
    play(kind) {
      try { window.lib?.haptics?.play?.(kind); } catch (_) {}
    },
    startScan() {
      try { window.lib?.haptics?.start?.({ intensity: 0.45, sharpness: 0.7 }); } catch (_) {}
    },
    stopScan() {
      try { window.lib?.haptics?.stop?.(); } catch (_) {}
    },
  };

  const SFX = (() => {
    let ctx = null;
    let scanOsc = null;
    let scanGain = null;

    function ensure() {
      if (!cloudState.soundOn) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone(freq, dur, type, vol, freqEnd, delay) {
      const ac = ensure();
      if (!ac) return;
      const t0 = ac.currentTime + (delay || 0);
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol || 0.12, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    function noiseBurst(dur, vol, filterFreq) {
      const ac = ensure();
      if (!ac) return;
      const len = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const flt = ac.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = filterFreq || 900;
      const g = ac.createGain();
      g.gain.value = vol || 0.18;
      src.connect(flt);
      flt.connect(g);
      g.connect(ac.destination);
      src.start();
    }

    return {
      unlock() { ensure(); },
      click() { tone(520, 0.055, 'triangle', 0.08, 340); },
      talkBlip(pitch, wave) {
        const jitter = 0.92 + Math.random() * 0.16;
        tone((pitch || 260) * jitter, 0.045, wave || 'triangle', 0.045);
      },
      startScan() {
        const ac = ensure();
        if (!ac || scanOsc) return;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(86, ac.currentTime);
        const flt = ac.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 340;
        g.gain.setValueAtTime(0.001, ac.currentTime);
        g.gain.linearRampToValueAtTime(0.075, ac.currentTime + 0.08);
        osc.connect(flt);
        flt.connect(g);
        g.connect(ac.destination);
        osc.start();
        scanOsc = osc;
        scanGain = g;
      },
      updateScan(progress) {
        if (scanOsc && ctx) {
          scanOsc.frequency.setTargetAtTime(86 + progress * 220, ctx.currentTime, 0.03);
        }
      },
      stopScan() {
        if (!scanOsc || !ctx) return;
        try {
          scanGain.gain.cancelScheduledValues(ctx.currentTime);
          scanGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.06);
          scanOsc.stop(ctx.currentTime + 0.07);
        } catch (_) {}
        scanOsc = null;
        scanGain = null;
      },
      scanDone(isContraband) {
        if (isContraband) {
          tone(540, 0.11, 'sawtooth', 0.1, 420, 0);
          tone(420, 0.14, 'sawtooth', 0.1, 310, 0.11);
        } else {
          tone(660, 0.09, 'sine', 0.1, 880, 0);
          tone(880, 0.13, 'sine', 0.1, 1175, 0.08);
        }
      },
      stamp(decision) {
        tone(decision === 'DENY' ? 120 : 145, 0.15, 'sine', 0.24, 38);
        noiseBurst(0.08, 0.16, decision === 'DENY' ? 750 : 1100);
      },
      success(streak) {
        const boost = Math.min(streak, 6) * 26;
        tone(523 + boost, 0.1, 'triangle', 0.12, null, 0.06);
        tone(659 + boost, 0.12, 'triangle', 0.12, null, 0.14);
        tone(784 + boost, 0.18, 'sine', 0.14, null, 0.22);
      },
      error() {
        tone(142, 0.28, 'sawtooth', 0.13, 108, 0.04);
        tone(136, 0.28, 'sawtooth', 0.13, 102, 0.04);
      },
      promo() {
        tone(440, 0.11, 'triangle', 0.12, null, 0);
        tone(554, 0.11, 'triangle', 0.12, null, 0.1);
        tone(659, 0.11, 'triangle', 0.12, null, 0.2);
        tone(880, 0.28, 'sine', 0.16, null, 0.3);
      },
      warnTick() {
        tone(880, 0.05, 'sine', 0.06, 720);
      },
    };
  })();

  // ===== GAME DATA: 12 CHARACTER ARCHETYPES =====
  const ARCHETYPES = [
    {
      id: 'alien_trench',
      label: 'Sweating Alien',
      names: ['Zorblax Smith', 'Totally Normal Bob', 'Gleep Johnson'],
      pitch: 310,
      wave: 'sine',
      persona: 'A three-eyed green alien badly disguised in a fedora and trenchcoat, sweating profusely while insisting he is a regular human accountant.',
      greetings: [
        'Hello fellow Earthling! I enjoy taxes and breathing nitrogen.',
        'Greetings! Pay no mind to my third blinking eye, it is allergies.',
        'What a lovely human day for walking on exactly two legs!',
      ],
    },
    {
      id: 'rich_raccoon',
      label: 'Billionaire Raccoon',
      names: ['Lord Trashius IV', 'Rocco Stonks', 'Barnaby Bandito'],
      pitch: 360,
      wave: 'triangle',
      persona: 'An absurdly wealthy tuxedo-wearing raccoon with a gold monocle who bribes everyone with gourmet dumpster truffle tips.',
      greetings: [
        'Make it snappy, officer. My yacht is double-parked in orbit.',
        'Do you know how many artisanal dumpsters I own on Mars?',
        'Careful with the luggage, that suitcase costs more than this moon.',
      ],
    },
    {
      id: 'glitch_bot',
      label: 'Glitchy Android',
      names: ['UNIT-404', 'BEEP-99', 'Hugh Manoid'],
      pitch: 210,
      wave: 'square',
      persona: 'A malfunctioning chrome android whose speech glitches mid-sentence while claiming to have 100% organic emotions.',
      greetings: [
        'HELLO FELLOW MEAT-BAG. MY HEART IS BEAT-BEAT-BEATING NORMALLY.',
        'STATUS: DEFINITELY NOT SMUGGLING. ERROR 200 OK.',
        'I LOVE DRINKING WATER WITH MY HUMAN-COMPATIBLE MOUTH PORT.',
      ],
    },
    {
      id: 'time_knight',
      label: 'Time-Traveling Knight',
      names: ['Sir Chronos', 'Dame Yeetlot', 'Sir Arthur 2099'],
      pitch: 165,
      wave: 'sawtooth',
      persona: 'A bombastic medieval knight who wandered through a wormhole, speaks in Ye Olde English mixed with futuristic slang.',
      greetings: [
        'Hark, gatekeeper! Doth this portal accept contactless gold doubloons?',
        'By my gleaming visor, thy customs queue moveth slower than a siege!',
        'Verily, I come in peace and totally understand modern Wi-Fi.',
      ],
    },
    {
      id: 'vamp_tourist',
      label: 'Vampire Tourist',
      names: ['Count Vacay', 'Vlad Aloha', 'Nosferatude'],
      pitch: 190,
      wave: 'triangle',
      persona: 'A dramatic Transylvanian vampire on tropical beach vacation wearing sunscreen and a Hawaiian shirt, terribly afraid of garlic and UV rays.',
      greetings: [
        'Aloha, mortal! I wear SPF 9000 purely for the aesthetic, bleh!',
        'I only want to soak up the moonlight and zero-garlic smoothies.',
        'Please hurry, the fluorescent booth lights are tanning my fangs.',
      ],
    },
    {
      id: 'octo_human',
      label: '"Totally Human" Octopus',
      names: ['Hugh Mann', 'Dave Eightarms', 'Not-A-Squid Dan'],
      pitch: 280,
      wave: 'sine',
      persona: 'A bright coral octopus wearing a backwards cap and crooked stick-on mustache who furiously denies having eight tentacles.',
      greetings: [
        'Sup bro! Just me, a regular guy with two completely normal bones.',
        'Please ignore the suction sounds, I bought squeaky sneakers.',
        'High-five! Wait, let me tuck these other six totally-not-arms away.',
      ],
    },
    {
      id: 'space_cat',
      label: 'Space Cat Smuggler',
      names: ['Captain Whiskers', 'Nebula Mittens', 'DJ Purr-plex'],
      pitch: 420,
      wave: 'triangle',
      persona: 'A cocky tabby cat in a cracked fishbowl space helmet who knocks things off desks and treats customs laws as optional.',
      greetings: [
        'Stamp it fast before I knock your coffee mug off the counter.',
        'Relax, inspector. I am just an innocent little cosmic furball.',
        'Meow—ahem, I mean, good evening, officer. Nothing suspicious here.',
      ],
    },
    {
      id: 'undercover_wiz',
      label: 'Undercover Wizard',
      names: ['Gandalfo Guy', 'Merlin Hoodie', 'Albus Normie'],
      pitch: 180,
      wave: 'sine',
      persona: 'An ancient arcane wizard awkwardly stuffing his starry beard into a streetwear hoodie with a "NORMAL GUY" patch taped to his pointy hat.',
      greetings: [
        'Yo! Just a chill non-magical dude passing through your mortal gate.',
        'Ignore the sparks in my beard, that is merely static electricity!',
        'I cast—I mean, I present my completely mundane travel papers.',
      ],
    },
    {
      id: 'rogue_ai',
      label: 'Rogue AI Intern',
      names: ['ChadGPT-Jr', 'Promptly Pete', 'Intern-X'],
      pitch: 295,
      wave: 'square',
      persona: 'An overly polite corporate AI intern trapped in a floating holographic tablet who speaks in startup buzzwords and apologizes endlessly.',
      greetings: [
        'Great question! Let us circle back and synergize my border entry.',
        'As a totally licensed intern, I would never hallucinate a passport!',
        'Quick ping—can we fast-track my clearance before standup starts?',
      ],
    },
    {
      id: 'suit_dino',
      label: 'Dino in a Suit',
      names: ['Rex Corporate', 'Veloci-Chad', 'Stego CEO'],
      pitch: 130,
      wave: 'sawtooth',
      persona: 'A hyper-confident T-Rex corporate executive in a pinstripe suit who cannot reach his own pockets with his tiny arms.',
      greetings: [
        'Hey champ, could you grab my bag? My arms are purely decorative.',
        'I have a 3 PM merger on Earth and zero patience for small talk.',
        'ROAR—sorry, cleared my throat. Very professional lizard right here.',
      ],
    },
    {
      id: 'ghost_inf',
      label: 'Ghost Influencer',
      names: ['Boo-tiful Bae', 'Spooky Clout', 'Phantom Vlog'],
      pitch: 390,
      wave: 'sine',
      persona: 'A glowing translucent ghost livestreaming her customs inspection to 4 million followers, obsessed with lighting and vibes.',
      greetings: [
        'OMG chat, look at this retro customs booth! Say hi to the stream!',
        'Wait, angle the X-Ray from my left—my ectoplasm glows better there.',
        'No bad vibes today, bestie, just haunting Earth for content.',
      ],
    },
    {
      id: 'mimic_tourist',
      label: 'Mimic Tourist',
      names: ['Chester Trunk', 'Luggage Larry', 'Boxy Betty'],
      pitch: 175,
      wave: 'triangle',
      persona: 'A sentient wooden treasure-chest mimic wearing a sunhat and camera strap, badly pretending not to have sharp teeth or eat tourists.',
      greetings: [
        'Click-clack! Just a regular tourist who definitely does not bite.',
        'Do not mind my hinges creaking, I skipped stretching on the shuttle.',
        'Cheese! Wait, why are you looking inside my mouth—I mean lid?',
      ],
    },
  ];

  // ===== ITEMS, PLANETS, ALIBIS =====
  const LEGAL_ITEMS = [
    { id: 'socks', name: 'Socks & Brush', contraband: false },
    { id: 'cheese', name: '34kg Cheese', contraband: false },
    { id: 'duck', name: 'Rubber Duck', contraband: false },
    { id: 'ukulele', name: 'Space Ukulele', contraband: false },
    { id: 'comics', name: 'Vintage Comics', contraband: false },
    { id: 'soup', name: 'Canned Soup', contraband: false },
    { id: 'yoga', name: 'Yoga Mat', contraband: false },
    { id: 'bowling', name: 'Bowling Ball', contraband: false },
  ];

  const CONTRABAND_ITEMS = [
    { id: 'laser_banana', name: 'Laser Banana', contraband: true },
    { id: 'baby_ufo', name: 'Baby UFO', contraband: true },
    { id: 'time_crystal', name: 'Time-Crystal', contraband: true },
    { id: 'plutonium_donut', name: 'Plutonium Donut', contraband: true },
    { id: 'black_hole', name: 'Pocket Black Hole', contraband: true },
    { id: 'clone_egg', name: 'Illegal Clone Egg', contraband: true },
    { id: 'pharaoh_crown', name: 'Stolen Crown', contraband: true },
    { id: 'antimatter_toaster', name: 'Plasma Toaster', contraband: true },
  ];

  const SAFE_PLANETS = ['MARS-4', 'TITAN-X', 'NEBULA-7', 'VENUS-2', 'EUROPA-3', 'PLUTO-9'];
  const BANNED_PLANET = 'ZORG-9';

  const ALIBIS = [
    { cover: 'Dental Checkup', secret: 'Underground Laser-Tag Heist' },
    { cover: "Grandma's Birthday", secret: 'Illegal Cheese Wrestling' },
    { cover: 'Tech Conference', secret: 'Stealing the Eiffel Tower' },
    { cover: 'Beach Vacation', secret: 'Tax Evasion Retreat' },
    { cover: 'Cat Adoption', secret: 'Pirate Radio Broadcast' },
    { cover: 'Cooking Class', secret: 'Moon-Rock Black Market' },
    { cover: 'Yoga Retreat', secret: 'Time-Loop Casino Scam' },
    { cover: 'Museum Tour', secret: 'Secret Robot Uprising' },
  ];

  // ===== GAME RUN STATE =====
  const state = {
    phase: 'TITLE', // TITLE | PLAYING | RESOLVING | PROMO | GAMEOVER
    score: 0,
    streak: 0,
    bestStreak: 0,
    strikes: 0,
    shift: 1,
    shiftProgress: 0, // 0..3 (4 travelers per shift)
    busts: 0,
    cleared: 0,
    travelerIndex: 0,
    traveler: null,
    scanned: false,
    scanning: false,
    scanProgress: 0,
    questionsLeft: 2,
    asking: false,
    timer: 45,
    timerMax: 45,
    lastWarnSec: -1,
    convoHistory: [],
    funnyQuotes: [], // { speaker, archetypeId, quote, violation, shift, priority }
    recentGuilty: [],
    recentArchetypes: [],
    verdictTimer: null,
    leaderboard: [],
    // Animation state for Booth Canvas
    anim: {
      t: 0,
      enterX: -260,
      exitMode: null, // null | 'APPROVE' | 'DENY'
      exitT: 0,
      blinkT: 0,
      nextBlink: 2.2,
      talkingUntil: 0,
      nervous: 0,
      shock: 0,
      particles: [],
    },
    typewriter: {
      full: '',
      shown: 0,
      acc: 0,
    },
    titleCycleIdx: 0,
    titleCycleTimer: 0,
  };

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function pickDifferent(arr, excludeId) {
    const filtered = arr.filter(x => x.id !== excludeId);
    return pick(filtered.length ? filtered : arr);
  }

  function getMultiplier(streak) {
    if (streak >= 8) return 5;
    if (streak >= 6) return 4;
    if (streak >= 4) return 3;
    if (streak >= 2) return 2;
    return 1;
  }

  function getInspectorRank(score) {
    if (score >= 4500) return 'GALACTIC LEGEND';
    if (score >= 2800) return 'COSMIC SHERLOCK';
    if (score >= 1500) return 'BORDER HAWK';
    if (score >= 600) return 'SENIOR STAMPER';
    return 'ROOKIE INSPECTOR';
  }

  // ===== TRAVELER GENERATOR (100% RULE-AIRTIGHT) =====
  function generateTraveler() {
    const shift = state.shift;

    // Pick fresh archetype without recent repeats
    const pool = ARCHETYPES.filter(a => !state.recentArchetypes.includes(a.id));
    const arch = pick(pool.length ? pool : ARCHETYPES);
    state.recentArchetypes.push(arch.id);
    if (state.recentArchetypes.length > 6) state.recentArchetypes.shift();

    const name = pick(arch.names);
    const serial = 'GX-' + (1000 + Math.floor(Math.random() * 8999));

    // Decide guilty vs innocent with anti-streak fairness
    let isGuilty;
    if (state.travelerIndex === 0) {
      // First traveler teaches X-Ray immediately!
      isGuilty = true;
    } else {
      const last2 = state.recentGuilty.slice(-2);
      if (last2.length === 2 && last2[0] === last2[1]) {
        isGuilty = !last2[0];
      } else {
        isGuilty = Math.random() < 0.56;
      }
    }
    state.recentGuilty.push(isGuilty);
    if (state.recentGuilty.length > 5) state.recentGuilty.shift();

    let violationType = 'NONE';
    if (isGuilty) {
      const possible = ['CONTRABAND', 'MISMATCH'];
      if (shift >= 2) {
        possible.push('EXPIRED', 'BANNED_PLANET');
      }
      if (shift >= 3) {
        // Higher weight on ALIBI_LIE in Shift 3+ so interrogation shines!
        possible.push('ALIBI_LIE', 'ALIBI_LIE');
      }
      violationType = state.travelerIndex === 0 ? 'CONTRABAND' : pick(possible);
    }

    let planet = pick(SAFE_PLANETS);
    let expiry = 2099 + Math.floor(Math.random() * 9); // 2099..2107 valid
    let declaredItem = pick(LEGAL_ITEMS);
    let actualItem = declaredItem;
    const alibiObj = pick(ALIBIS);
    let alibiCover = alibiObj.cover;
    let secretMotive = null;
    let verdictDetail = 'Papers, X-Ray & alibi check out clean!';

    if (violationType === 'CONTRABAND') {
      actualItem = pick(CONTRABAND_ITEMS);
      // 75% hide it behind innocent declaration, 25% shamelessly declare contraband
      declaredItem = Math.random() < 0.75 ? pick(LEGAL_ITEMS) : actualItem;
      verdictDetail = `Contraband detected: ${actualItem.name}!`;
    } else if (violationType === 'MISMATCH') {
      declaredItem = pick(LEGAL_ITEMS);
      actualItem = pickDifferent(LEGAL_ITEMS, declaredItem.id);
      verdictDetail = `Bag mismatch: declared ${declaredItem.name}, had ${actualItem.name}!`;
    } else if (violationType === 'EXPIRED') {
      expiry = 2089 + Math.floor(Math.random() * 10); // 2089..2098
      verdictDetail = `Expired passport (${expiry} < 2099)!`;
    } else if (violationType === 'BANNED_PLANET') {
      planet = BANNED_PLANET;
      verdictDetail = `Banned origin planet: ${BANNED_PLANET}!`;
    } else if (violationType === 'ALIBI_LIE') {
      secretMotive = alibiObj.secret;
      verdictDetail = `Alibi lie: claimed "${alibiCover}", actually "${secretMotive}"!`;
    }

    return {
      archetype: arch,
      name,
      serial,
      planet,
      expiry,
      declaredItem,
      actualItem,
      alibiCover,
      secretMotive,
      isGuilty,
      violationType,
      verdictDetail,
      greeting: pick(arch.greetings),
      interrogated: false,
      lastQuote: '',
    };
  }

  // ===== LIVE AI INTERROGATION (lib.llm + PERSONA SCRIPTED FALLBACKS) =====
  function classifyTopic(q) {
    const s = q.toLowerCase();
    if (s.includes('bag') || s.includes('suit') || s.includes('x-ray') || s.includes('xray') || s.includes('pack') || s.includes('item') || s.includes('smuggl') || s.includes('carry')) {
      return 'bag';
    }
    if (s.includes('pass') || s.includes('expir') || s.includes('planet') || s.includes('zorg') || s.includes('from') || s.includes('year') || s.includes('id') || s.includes('paper')) {
      return 'passport';
    }
    if (s.includes('why') || s.includes('earth') || s.includes('visit') || s.includes('alibi') || s.includes('doing') || s.includes('here') || s.includes('plan') || s.includes('trip')) {
      return 'why';
    }
    return 'custom';
  }

  function buildScriptedReply(tr, topic) {
    const id = tr.archetype.id;
    const v = tr.violationType;
    const dec = tr.declaredItem.name;
    const act = tr.actualItem.name;

    // Innocent responses (always consistent with passport, bag & alibi!)
    if (!tr.isGuilty) {
      const innocentByArch = {
        alien_trench: {
          bag: `Just my totally human ${dec}! Look, zero plasma burns on the zipper.`,
          passport: `Fresh from ${tr.planet}, valid till ${tr.expiry}! I renewed it at the human DMV.`,
          why: `Purely here for my ${tr.alibiCover}. I scheduled it on my Earth calendar!`,
        },
        rich_raccoon: {
          bag: `Merely my designer ${dec}. Check the X-Ray if you must, darling.`,
          passport: `${tr.planet} VIP passport, valid through ${tr.expiry}. Gold-plated clearance!`,
          why: `Attending my ${tr.alibiCover}, obviously. First-class itinerary verified.`,
        },
        glitch_bot: {
          bag: `SCANNING MANIFEST: 100% ${dec.toUpperCase()}. ZERO CONTRABAND DETECTED.`,
          passport: `ORIGIN ${tr.planet}, EXPIRY ${tr.expiry}. ALL CHECKSUMS VALID—BZZT!`,
          why: `PRIMARY DIRECTIVE: ${tr.alibiCover.toUpperCase()}. NO EVIL SUBROUTINES.`,
        },
        time_knight: {
          bag: `Upon my honor, naught but noble ${dec} rests within my satchel!`,
          passport: `Stamped in ${tr.planet}, valid until the year ${tr.expiry}, good inspector!`,
          why: `I journey hither solely for ${tr.alibiCover}, as writ upon my scroll!`,
        },
        vamp_tourist: {
          bag: `Only ${dec} and SPF 9000! No cursed relics, I swear on my cape.`,
          passport: `Legal resident of ${tr.planet}, renewed through ${tr.expiry}. Check the hologram!`,
          why: `Strictly here for ${tr.alibiCover}, bleh! My travel agent booked everything.`,
        },
        octo_human: {
          bag: `Just ${dec}, bro! Packed it myself with my totally normal two hands.`,
          passport: `${tr.planet} born and raised, valid until ${tr.expiry}. Crisp and dry!`,
          why: `Just swinging by Earth for ${tr.alibiCover}. Super regular human plans!`,
        },
        space_cat: {
          bag: `Only ${dec}, inspector. Do I look like a cat who hides contraband? Don't answer.`,
          passport: `Valid till ${tr.expiry} from ${tr.planet}. I didn't even scratch the photo!`,
          why: `Here for ${tr.alibiCover}. Then a 14-hour nap in a sunbeam.`,
        },
        undercover_wiz: {
          bag: `No enchanted artifacts! Just mundane, non-magical ${dec}.`,
          passport: `From ${tr.planet}, valid till ${tr.expiry}—certified by zero sorcerers!`,
          why: `Simply visiting for ${tr.alibiCover}. No prophecies involved, promise!`,
        },
        rogue_ai: {
          bag: `Confirming contents: ${dec}. Happy to loop in X-Ray for full alignment!`,
          passport: `Issued by ${tr.planet}, expires ${tr.expiry}. All compliance KPIs are green!`,
          why: `My calendar invite literally says "${tr.alibiCover}"—feel free to verify!`,
        },
        suit_dino: {
          bag: `Just ${dec}. Honestly, packing it with these tiny arms was already a miracle.`,
          passport: `${tr.planet} corporate tier, expires ${tr.expiry}. My assistant double-checked it.`,
          why: `Flying in strictly for ${tr.alibiCover}. Back on Mars by Tuesday.`,
        },
        ghost_inf: {
          bag: `Literally just ${dec}, bestie! Watch, my bag is totally transparent.`,
          passport: `From ${tr.planet}, valid till ${tr.expiry}! Even my passport photo slays.`,
          why: `Vlogging my ${tr.alibiCover}! Chat can totally vouch for me.`,
        },
        mimic_tourist: {
          bag: `Only ${dec} inside! Zero eaten tourists, I flossed this morning.`,
          passport: `${tr.planet} customs cleared me through ${tr.expiry}! Not a single bite mark.`,
          why: `Just here for ${tr.alibiCover}! Taking lots of totally normal photos.`,
        },
      };
      const set = innocentByArch[id] || innocentByArch.alien_trench;
      return set[topic] || set.why;
    }

    // Guilty responses — hilarious persona bluffs & unmistakable clues!
    if (v === 'ALIBI_LIE') {
      const slips = {
        alien_trench: `Oh, I'm here for the ${tr.secretMotive}—WAIT NO! I meant ${tr.alibiCover}! Human brain fart!`,
        rich_raccoon: `Obviously I'm funding the ${tr.secretMotive}—ahem, I mean, uh, ${tr.alibiCover}. Forget I spoke.`,
        glitch_bot: `MISSION: ${tr.secretMotive.toUpperCase()}—*BZZT*—RECALIBRATING: "${tr.alibiCover}." NOTHING TO SEE.`,
        time_knight: `To conquer the ${tr.secretMotive}! Er—nay! Mine scroll saith ${tr.alibiCover}, ignore my sword!`,
        vamp_tourist: `I crave the midnight ${tr.secretMotive}—wait, no, my passport says ${tr.alibiCover}, bleh!`,
        octo_human: `Bro, I'm totally winning the ${tr.secretMotive}—uh, I mean ${tr.alibiCover}! *nervous ink squirt*`,
        space_cat: `Look, the ${tr.secretMotive} pays in tuna—WAIT, I'm strictly here for ${tr.alibiCover}!`,
        undercover_wiz: `The prophecy foretold my ${tr.secretMotive}—AHEM! I mean my totally normal ${tr.alibiCover}!`,
        rogue_ai: `Excited to disrupt the ${tr.secretMotive}—oops, hallucination! I meant ${tr.alibiCover}!`,
        suit_dino: `Closing a hostile takeover of the ${tr.secretMotive}—uh, scratch that, ${tr.alibiCover}!`,
        ghost_inf: `Chat, don't clip this, we're crashing the ${tr.secretMotive}—OMG I mean ${tr.alibiCover}!`,
        mimic_tourist: `Heading straight to the ${tr.secretMotive} for snacks—I MEAN ${tr.alibiCover}! *chomps nervously*`,
      };
      if (topic === 'bag') {
        return `My ${dec} is totally clean! I definitely don't need it for ${tr.secretMotive}—oops, forget that!`;
      }
      return slips[id] || `Wait—I'm here for ${tr.secretMotive}! I mean ${tr.alibiCover}!`;
    }

    if (v === 'CONTRABAND') {
      if (topic === 'bag' || topic === 'custom') {
        const excuses = [
          `It's an emotional-support ${act}, officer! Totally doctor-prescribed!`,
          `Wait, ${act}?! Someone must have reverse-pickpocketed my suitcase!`,
          `Relax! If you don't X-Ray it, the ${act} doesn't technically exist.`,
          `Look, ${dec} and ${act} practically look identical in dim lighting!`,
        ];
        return pick(excuses);
      }
      if (topic === 'passport') {
        return `My passport from ${tr.planet} is spotless! No need to scan my luggage at all!`;
      }
      return `Just here for ${tr.alibiCover}! Please do NOT point any X-Ray beams at my suitcase.`;
    }

    if (v === 'MISMATCH') {
      if (topic === 'bag' || topic === 'custom') {
        return `Look, I meant to pack ${dec}, okay? That ${act} jumped into my bag by itself!`;
      }
      if (topic === 'passport') {
        return `Forget the baggage form, officer—my ${tr.planet} passport is completely valid!`;
      }
      return `Visiting for ${tr.alibiCover}. Is it really a crime if I mislabeled my suitcase?`;
    }

    if (v === 'EXPIRED') {
      if (topic === 'passport' || topic === 'custom') {
        return `Expires ${tr.expiry}?! Time is just a social construct, officer—round it up to 2099!`;
      }
      return `My bag is clean! Please don't squint too closely at the tiny expiry year on my passport.`;
    }

    if (v === 'BANNED_PLANET') {
      if (topic === 'passport' || topic === 'custom') {
        return `${BANNED_PLANET}?! No, that's a typo—I'm from totally legal "Zorg-8", trust me!`;
      }
      return `Come on, not EVERYONE from ${BANNED_PLANET} is a menace—wait, don't write that down!`;
    }

    return `I plead the cosmic fifth, officer!`;
  }

  function extractLlmText(res) {
    if (!res) return '';
    if (typeof res === 'string') return res;
    if (typeof res.text === 'string') return res.text;
    if (typeof res.content === 'string') return res.content;
    if (typeof res.response === 'string') return res.response;
    if (res.message && typeof res.message.content === 'string') return res.message.content;
    if (Array.isArray(res.choices) && res.choices[0]?.message?.content) {
      return String(res.choices[0].message.content);
    }
    return '';
  }

  function sanitizeReply(raw) {
    return String(raw || '')
      .replace(/[*_`#]/g, '')
      .replace(/\s+/g, ' ')
      .replace(/^["']|["']$/g, '')
      .trim()
      .slice(0, 170);
  }

  async function askSuspect(questionText) {
    if (state.phase !== 'PLAYING' || state.asking || state.questionsLeft <= 0 || !state.traveler) return;
    const q = String(questionText || '').trim().slice(0, 65);
    if (!q) return;

    SFX.click();
    state.questionsLeft -= 1;
    state.asking = true;
    state.traveler.interrogated = true;
    if (state.traveler.isGuilty) {
      state.anim.nervous = Math.min(1, state.anim.nervous + 0.55);
    }
    updateInterrogateUI();
    setAiBadge(true);
    setCommsText('...', false);

    const tr = state.traveler;
    const topic = classifyTopic(q);
    const cfg = getCfg();
    const chaosNote = cfg.chaosLevel === 'unhinged'
      ? 'Be hilariously unhinged, dramatic, and chaotic.'
      : cfg.chaosLevel === 'normal'
        ? 'Be dry, witty, and deadpan.'
        : 'Be funny, punchy, and comedic.';

    let secretInstruction = `You are 100% INNOCENT. Your bag truly holds "${tr.declaredItem.name}", your passport from ${tr.planet} expires ${tr.expiry} (valid), and your genuine reason for visiting Earth is "${tr.alibiCover}". Be quirky in character, NEVER confess to smuggling or contradict your alibi.`;

    if (tr.violationType === 'CONTRABAND') {
      secretInstruction = `You are GUILTY of smuggling CONTRABAND ("${tr.actualItem.name}") while declaring "${tr.declaredItem.name}". Give a terrible, hilarious bluff/excuse without calmly surrendering.`;
    } else if (tr.violationType === 'MISMATCH') {
      secretInstruction = `You are GUILTY of a bag mismatch: you declared "${tr.declaredItem.name}" but actually packed "${tr.actualItem.name}". Act defensive and give a funny lame excuse if asked about your bag.`;
    } else if (tr.violationType === 'EXPIRED') {
      secretInstruction = `You are GUILTY of an EXPIRED passport (year ${tr.expiry}, must be 2099+). Try to awkwardly brush off the expiry date with a funny excuse.`;
    } else if (tr.violationType === 'BANNED_PLANET') {
      secretInstruction = `You are GUILTY of coming from the BANNED planet "${BANNED_PLANET}". Nervously try to claim it's a typo or deflect.`;
    } else if (tr.violationType === 'ALIBI_LIE') {
      secretInstruction = `CRITICAL: You are GUILTY of an ALIBI LIE. Your passport claims "${tr.alibiCover}", but you are ACTUALLY visiting Earth for "${tr.secretMotive}". You MUST accidentally slip up and mention "${tr.secretMotive}" before awkwardly trying to correct yourself back to "${tr.alibiCover}"!`;
    }

    const systemPrompt = [
      `You are ${tr.name} (${tr.archetype.label}) at Earth's Galactic Customs checkpoint.`,
      `Persona: ${tr.archetype.persona}`,
      `Style: ${chaosNote} Reply in 1-2 short sentences (max 28 words). Plain spoken dialogue only—no quotes, no stage directions, no markdown.`,
      secretInstruction,
    ].join(' ');

    state.convoHistory.push({ role: 'user', content: q });
    let reply = '';
    let usedLiveAi = false;

    if (typeof window.lib?.llm === 'function') {
      try {
        const llmPromise = window.lib.llm({
          messages: state.convoHistory.slice(-4),
          systemPrompt,
          config: { temperature: 0.9, maxOutputTokens: 75 },
        });
        const timeoutPromise = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 5200));
        const res = await Promise.race([llmPromise, timeoutPromise]);
        const parsed = sanitizeReply(extractLlmText(res));
        if (parsed.length >= 6) {
          reply = parsed;
          usedLiveAi = true;
        }
      } catch (_) {}
    }

    // For ALIBI_LIE, verify the live AI actually included a catchable slip-up; otherwise use razor-sharp fallback
    if (reply && tr.violationType === 'ALIBI_LIE') {
      const lower = reply.toLowerCase();
      const keyWord = tr.secretMotive.toLowerCase().split(' ').find(w => w.length > 4) || '';
      if (keyWord && !lower.includes(keyWord)) {
        reply = buildScriptedReply(tr, topic);
        usedLiveAi = false;
      }
    }

    if (!reply) {
      reply = buildScriptedReply(tr, topic);
    }

    // Guard in case traveler was already stamped while waiting
    if (state.traveler !== tr || state.phase !== 'PLAYING') {
      state.asking = false;
      setAiBadge(false);
      return;
    }

    state.convoHistory.push({ role: 'assistant', content: reply });
    tr.lastQuote = reply;
    state.asking = false;
    setAiBadge(false, usedLiveAi);
    setCommsText(reply, true);
    updateInterrogateUI();
  }

  // ===== CANVAS CHARACTER ART (12 DISTINCT ANIMATED ARCHETYPES) =====
  function drawCharacter(ctx, archId, cx, cy, scale, opts) {
    const t = opts.t || 0;
    const blink = !!opts.blink;
    const talking = !!opts.talking;
    const nervous = opts.nervous || 0;
    const shock = opts.shock || 0;

    const bob = Math.sin(t * 2.8) * 3.5;
    const jitterX = nervous > 0.2 ? Math.sin(t * 36) * nervous * 2.4 : 0;
    const eyeShiftX = nervous > 0.15 ? Math.sin(t * 2.1) * 4.5 * nervous : 0;
    const mouthOpen = shock > 0.3 ? 1 : (talking ? (0.35 + Math.abs(Math.sin(t * 18)) * 0.65) : 0);

    ctx.save();
    ctx.translate(cx + jitterX, cy + bob);
    ctx.scale(scale, scale);

    function drawEye(x, y, r, pupilColor, irisColor) {
      if (blink && shock < 0.2) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - r, y);
        ctx.lineTo(x + r, y);
        ctx.stroke();
        return;
      }
      const er = shock > 0.3 ? r * 1.28 : r;
      ctx.fillStyle = irisColor || '#f8fafc';
      ctx.beginPath();
      ctx.arc(x, y, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = pupilColor || '#090d16';
      ctx.beginPath();
      ctx.arc(x + eyeShiftX * 0.55, y, shock > 0.3 ? er * 0.32 : er * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x + eyeShiftX * 0.55 - er * 0.18, y - er * 0.2, er * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawSweat(x, y) {
      if (nervous < 0.18) return;
      const dropY = y + ((t * 42) % 24);
      const alpha = Math.min(1, nervous * 1.15) * (1 - ((t * 42) % 24) / 28);
      ctx.save();
      ctx.globalAlpha = Math.max(0.15, alpha);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(x, dropY - 9);
      ctx.quadraticCurveTo(x + 7, dropY + 2, x, dropY + 7);
      ctx.quadraticCurveTo(x - 7, dropY + 2, x, dropY - 9);
      ctx.fill();
      ctx.restore();
    }

    if (archId === 'alien_trench') {
      // Trenchcoat shoulders & popped collar
      ctx.fillStyle = '#a18054';
      ctx.beginPath();
      ctx.roundRect(-64, 34, 128, 86, 22);
      ctx.fill();
      ctx.fillStyle = '#7c5f3b';
      ctx.beginPath();
      ctx.moveTo(-48, 34); ctx.lineTo(-32, -4); ctx.lineTo(-10, 44); ctx.closePath();
      ctx.moveTo(48, 34); ctx.lineTo(32, -4); ctx.lineTo(10, 44); ctx.closePath();
      ctx.fill();
      // Antennae
      ctx.strokeStyle = '#65a30d';
      ctx.lineWidth = 4;
      const sway = Math.sin(t * 5) * 4;
      ctx.beginPath();
      ctx.moveTo(-22, -48); ctx.quadraticCurveTo(-36, -74, -44 + sway, -76);
      ctx.moveTo(22, -48); ctx.quadraticCurveTo(36, -74, 44 - sway, -76);
      ctx.stroke();
      ctx.fillStyle = '#a3e635';
      ctx.beginPath();
      ctx.arc(-44 + sway, -76, 6, 0, Math.PI * 2);
      ctx.arc(44 - sway, -76, 6, 0, Math.PI * 2);
      ctx.fill();
      // Green alien head
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.ellipse(0, -10, 46, 50, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#365314';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Fedora
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(0, -48, 66, 13, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-38, -86, 76, 40, [14, 14, 4, 4]);
      ctx.fill();
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(-38, -56, 76, 8);
      // 3 eyes!
      drawEye(-20, -10, 10, '#090d16');
      drawEye(20, -10, 10, '#090d16');
      drawEye(0, -28, 8.5, '#090d16');
      // Mouth
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(0, 18, 14, 3 + mouthOpen * 9, 0, 0, Math.PI * 2);
      ctx.fill();
      drawSweat(38, -26);
      drawSweat(-38, -14);
    } else if (archId === 'rich_raccoon') {
      // Tuxedo
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-62, 34, 124, 86, 20);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(-18, 34); ctx.lineTo(0, 72); ctx.lineTo(18, 34); ctx.closePath();
      ctx.fill();
      // Red bowtie
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(0, 44); ctx.lineTo(-16, 36); ctx.lineTo(-16, 52); ctx.closePath();
      ctx.moveTo(0, 44); ctx.lineTo(16, 36); ctx.lineTo(16, 52); ctx.closePath();
      ctx.fill();
      // Ears
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(-34, -44, 16, 0, Math.PI * 2);
      ctx.arc(34, -44, 16, 0, Math.PI * 2);
      ctx.fill();
      // Head
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.ellipse(0, -6, 50, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bandit mask
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(-44, -22, 88, 24, 12);
      ctx.fill();
      // Snout
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.ellipse(0, 14, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(0, 7, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      drawEye(-20, -10, 9.5);
      drawEye(20, -10, 9.5);
      // Gold Monocle
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(20, -10, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(34, -6); ctx.lineTo(38, 28);
      ctx.stroke();
      // Top hat
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.ellipse(0, -44, 52, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-30, -96, 60, 52);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-30, -56, 60, 9);
      // Mouth
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 18, 9, 0.1, Math.PI - 0.1);
      ctx.stroke();
      if (mouthOpen > 0.2) {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(0, 21, 9, mouthOpen * 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      drawSweat(-44, -20);
    } else if (archId === 'glitch_bot') {
      const glitch = nervous > 0.25 ? (Math.random() < 0.25 ? (Math.random() - 0.5) * 10 : 0) : 0;
      // Chassis body
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.roundRect(-58, 36, 116, 84, 16);
      ctx.fill();
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(-24, 54, 48, 14);
      // Antenna
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -52); ctx.lineTo(0, -82);
      ctx.stroke();
      ctx.fillStyle = Math.sin(t * 14) > 0 ? '#ef4444' : '#22d3ee';
      ctx.beginPath();
      ctx.arc(0, -86, 7, 0, Math.PI * 2);
      ctx.fill();
      // Head monitor
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.roundRect(-52 + glitch * 0.4, -52, 104, 84, 18);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.stroke();
      // CRT visor
      ctx.fillStyle = '#061522';
      ctx.beginPath();
      ctx.roundRect(-42, -40, 84, 58, 10);
      ctx.fill();
      // Pixel eyes
      ctx.fillStyle = shock > 0.3 ? '#f87171' : '#22d3ee';
      if (blink && shock < 0.2) {
        ctx.fillRect(-28, -16, 18, 4);
        ctx.fillRect(10, -16, 18, 4);
      } else {
        const s = shock > 0.3 ? 18 : 14;
        ctx.fillRect(-28 + eyeShiftX, -22, s, s);
        ctx.fillRect(12 + eyeShiftX, -22, s, s);
      }
      // Waveform mouth
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = -24; x <= 24; x += 6) {
        const y = 6 + Math.sin(t * 22 + x) * (2 + mouthOpen * 6);
        if (x === -24) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      // RGB glitch bar when nervous
      if (nervous > 0.2 && Math.sin(t * 19) > 0.45) {
        ctx.fillStyle = 'rgba(232, 121, 249, 0.45)';
        ctx.fillRect(-46, -24, 92, 6);
      }
      drawSweat(46, -34);
    } else if (archId === 'time_knight') {
      // Armor shoulders
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.roundRect(-68, 34, 136, 86, 26);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(-52, 48, 22, 0, Math.PI * 2);
      ctx.arc(52, 48, 22, 0, Math.PI * 2);
      ctx.fill();
      // Red Plume
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(Math.sin(t * 4) * 4, -74, 24, 16, -0.25, 0, Math.PI * 2);
      ctx.fill();
      // Great Helm
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.roundRect(-44, -56, 88, 92, [28, 28, 12, 12]);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Visor slit
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.roundRect(-34, -22, 68, 18, 6);
      ctx.fill();
      // Glowing cyan eyes inside visor
      ctx.fillStyle = shock > 0.3 ? '#fbbf24' : '#22d3ee';
      const eh = blink && shock < 0.2 ? 2 : (shock > 0.3 ? 11 : 8);
      ctx.fillRect(-22 + eyeShiftX, -13 - eh / 2, 12, eh);
      ctx.fillRect(10 + eyeShiftX, -13 - eh / 2, 12, eh);
      // Breathing vents
      ctx.fillStyle = '#334155';
      for (let i = -18; i <= 18; i += 12) {
        ctx.fillRect(i - 2, 6, 4, 16);
      }
      // Futuristic smartwatch on raised gauntlet
      ctx.fillStyle = '#475569';
      ctx.fillRect(42, 46, 26, 28);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(46, 52, 18, 14);
      drawSweat(-44, -26);
    } else if (archId === 'vamp_tourist') {
      // Hawaiian shirt
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.roundRect(-64, 34, 128, 86, 20);
      ctx.fill();
      // Hibiscus dots
      ctx.fillStyle = '#f43f5e';
      [[-36, 58], [28, 52], [-12, 82], [40, 86]].forEach(([hx, hy]) => {
        ctx.beginPath(); ctx.arc(hx, hy, 8, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#fde047';
      [[-36, 58], [28, 52], [-12, 82], [40, 86]].forEach(([hx, hy]) => {
        ctx.beginPath(); ctx.arc(hx, hy, 3, 0, Math.PI * 2); ctx.fill();
      });
      // Pale head
      ctx.fillStyle = '#e2d9f3';
      ctx.beginPath();
      ctx.ellipse(0, -10, 44, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      // Widow's peak hair
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(0, -22, 45, Math.PI, 0);
      ctx.lineTo(44, -22); ctx.lineTo(16, -34); ctx.lineTo(0, -16); ctx.lineTo(-16, -34); ctx.lineTo(-44, -22);
      ctx.closePath();
      ctx.fill();
      // Eyes behind heart shades (shades drop slightly when shocked!)
      drawEye(-18, -10, 8, '#dc2626');
      drawEye(18, -10, 8, '#dc2626');
      const shadeDrop = shock > 0.3 ? 11 : 0;
      ctx.fillStyle = 'rgba(244, 63, 94, 0.88)';
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 2.5;
      [-18, 18].forEach(sx => {
        ctx.beginPath();
        ctx.arc(sx - 5, -12 + shadeDrop, 9, 0, Math.PI * 2);
        ctx.arc(sx + 5, -12 + shadeDrop, 9, 0, Math.PI * 2);
        ctx.moveTo(sx - 13, -9 + shadeDrop);
        ctx.lineTo(sx, 3 + shadeDrop);
        ctx.lineTo(sx + 13, -9 + shadeDrop);
        ctx.fill();
      });
      // Zinc sunscreen on nose
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-6, -2, 12, 6);
      // Mouth + fangs
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.ellipse(0, 18, 16, 4 + mouthOpen * 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-10, 15); ctx.lineTo(-6, 24); ctx.lineTo(-2, 15);
      ctx.moveTo(2, 15); ctx.lineTo(6, 24); ctx.lineTo(10, 15);
      ctx.fill();
      drawSweat(40, -16);
    } else if (archId === 'octo_human') {
      // Windbreaker
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.roundRect(-60, 34, 120, 86, 20);
      ctx.fill();
      // Wiggly tentacles posing as "arms"
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      const w = Math.sin(t * 5) * 10;
      ctx.beginPath();
      ctx.moveTo(-54, 62); ctx.quadraticCurveTo(-84, 34 + w, -74, 10 - w * 0.5);
      ctx.moveTo(54, 62); ctx.quadraticCurveTo(84, 34 - w, 74, 10 + w * 0.5);
      ctx.stroke();
      // Octopus dome head
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.ellipse(0, -12, 48, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c2410c';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Backwards cap
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(0, -34, 42, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#0891b2';
      ctx.fillRect(20, -40, 44, 11);
      // Eyes
      drawEye(-19, -8, 10.5);
      drawEye(19, -8, 10.5);
      // Fake stick-on mustache (tilts when nervous!)
      ctx.save();
      ctx.translate(0, 11);
      ctx.rotate(nervous * 0.16);
      ctx.fillStyle = '#3b2416';
      ctx.beginPath();
      ctx.ellipse(-12, 0, 16, 7, -0.18, 0, Math.PI * 2);
      ctx.ellipse(12, 0, 16, 7, 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (mouthOpen > 0.15) {
        ctx.fillStyle = '#7c2d12';
        ctx.beginPath();
        ctx.ellipse(0, 23, 10, mouthOpen * 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      drawSweat(-44, -22);
    } else if (archId === 'space_cat') {
      // Flight jacket
      ctx.fillStyle = '#7c3aed';
      ctx.beginPath();
      ctx.roundRect(-62, 36, 124, 84, 22);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.roundRect(-48, 30, 96, 16, 8);
      ctx.fill();
      // Cat ears & head
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(-36, -24); ctx.lineTo(-30, -56); ctx.lineTo(-8, -36); ctx.closePath();
      ctx.moveTo(36, -24); ctx.lineTo(30, -56); ctx.lineTo(8, -36); ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -6, 40, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tabby stripes
      ctx.fillStyle = '#c2410c';
      ctx.fillRect(-10, -40, 5, 13);
      ctx.fillRect(0, -42, 5, 15);
      ctx.fillRect(10, -40, 5, 13);
      drawEye(-16, -10, 9.5, '#090d16', '#fde047');
      drawEye(16, -10, 9.5, '#090d16', '#fde047');
      // Nose & whiskers
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.moveTo(-5, 2); ctx.lineTo(5, 2); ctx.lineTo(0, 8); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-24, 4); ctx.lineTo(-44, 0);
      ctx.moveTo(-24, 10); ctx.lineTo(-44, 14);
      ctx.moveTo(24, 4); ctx.lineTo(44, 0);
      ctx.moveTo(24, 10); ctx.lineTo(44, 14);
      ctx.stroke();
      if (mouthOpen > 0.15) {
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath();
        ctx.ellipse(0, 16, 8, mouthOpen * 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Glossy glass fishbowl helmet + cute crack
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.85)';
      ctx.fillStyle = 'rgba(34, 211, 238, 0.12)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -12, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(30, -44); ctx.lineTo(22, -32); ctx.lineTo(32, -26);
      ctx.stroke();
      drawSweat(-48, -28);
    } else if (archId === 'undercover_wiz') {
      // Streetwear hoodie
      ctx.fillStyle = '#0d9488';
      ctx.beginPath();
      ctx.roundRect(-64, 32, 128, 88, 22);
      ctx.fill();
      // Face
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.ellipse(0, -8, 42, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      // Giant starry wizard beard stuffed into hoodie
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-40, 0);
      ctx.quadraticCurveTo(-48, 56, 0, 74);
      ctx.quadraticCurveTo(48, 56, 40, 0);
      ctx.closePath();
      ctx.fill();
      // Sparkles in beard
      ctx.fillStyle = '#fde047';
      const sp = Math.sin(t * 7) * 2;
      ctx.beginPath();
      ctx.arc(-16, 42 + sp, 3, 0, Math.PI * 2);
      ctx.arc(18, 32 - sp, 3.5, 0, Math.PI * 2);
      ctx.fill();
      // Eyes & bushy brows
      drawEye(-16, -10, 8.5);
      drawEye(16, -10, 8.5);
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(-30, -25, 24, 7);
      ctx.fillRect(6, -25, 24, 7);
      // Pointy Wizard Hat with "NORMAL" tape
      ctx.fillStyle = '#4c1d95';
      ctx.beginPath();
      ctx.ellipse(0, -38, 62, 12, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-38, -38); ctx.lineTo(6, -106); ctx.lineTo(38, -38); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-20, -64, 42, 15);
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('NORMAL', 1, -54);
      if (mouthOpen > 0.15) {
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.ellipse(0, 14, 9, mouthOpen * 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      drawSweat(40, -18);
    } else if (archId === 'rogue_ai') {
      // Lanyard + holographic suit
      ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-54, 40, 108, 76, 18);
      ctx.fill();
      ctx.stroke();
      // Corporate badge
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-14, 58, 28, 34);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(-14, 58, 28, 9);
      // Loading spinner halo
      ctx.save();
      ctx.translate(0, -76);
      ctx.rotate(t * 4);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 1.45);
      ctx.stroke();
      ctx.restore();
      // Floating Tablet Head
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-48, -50, 96, 78, 14);
      ctx.fill();
      ctx.stroke();
      // Emoticon eyes
      ctx.fillStyle = shock > 0.3 ? '#fb7185' : '#67e8f9';
      ctx.font = '900 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(shock > 0.3 ? 'O _ O' : (blink ? '-   -' : '^   ^'), eyeShiftX * 0.5, -8);
      // Voice visualizer bars
      ctx.fillStyle = '#34d399';
      for (let i = -3; i <= 3; i++) {
        const h = 4 + (mouthOpen > 0.1 ? Math.abs(Math.sin(t * 16 + i)) * 14 : 2);
        ctx.fillRect(i * 9 - 2, 14 - h / 2, 4, h);
      }
      drawSweat(48, -32);
    } else if (archId === 'suit_dino') {
      // Pinstripe power suit
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(-66, 32, 132, 88, 20);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(-7, 36); ctx.lineTo(7, 36); ctx.lineTo(11, 92); ctx.lineTo(0, 106); ctx.lineTo(-11, 92); ctx.closePath();
      ctx.fill();
      // Tiny comically short T-Rex arms
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.roundRect(-52, 62, 22, 12, 6);
      ctx.roundRect(30, 62, 22, 12, 6);
      ctx.fill();
      // T-Rex Head
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.roundRect(-48, -54, 98, 74, [24, 30, 14, 18]);
      ctx.fill();
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Jaw & sharp grin
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.roundRect(-36, 12 + mouthOpen * 8, 76, 22, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (let tx = -24; tx <= 24; tx += 12) {
        ctx.beginPath();
        ctx.moveTo(tx - 4, 10); ctx.lineTo(tx, 19); ctx.lineTo(tx + 4, 10); ctx.fill();
      }
      drawEye(-16, -24, 10, '#090d16', '#fde047');
      drawEye(20, -24, 10, '#090d16', '#fde047');
      drawSweat(-48, -32);
    } else if (archId === 'ghost_inf') {
      // Glowing ring-light halo behind head
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.85)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, -14, 64, 0, Math.PI * 2);
      ctx.stroke();
      // Translucent ghost body
      ctx.fillStyle = 'rgba(103, 232, 249, 0.78)';
      ctx.beginPath();
      ctx.arc(0, -18, 44, Math.PI, 0);
      ctx.lineTo(44, 88);
      ctx.quadraticCurveTo(28, 72, 14, 88);
      ctx.quadraticCurveTo(0, 72, -14, 88);
      ctx.quadraticCurveTo(-28, 72, -44, 88);
      ctx.closePath();
      ctx.fill();
      // Oversized designer shades
      ctx.fillStyle = '#c026d3';
      ctx.strokeStyle = '#f5d0fe';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-38, -26, 34, 22, 8);
      ctx.roundRect(4, -26, 34, 22, 8);
      ctx.fill();
      ctx.stroke();
      // Mouth
      ctx.fillStyle = '#083344';
      ctx.beginPath();
      ctx.ellipse(0, 12, 10, 4 + mouthOpen * 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Floating heart notifications
      const hy = -44 - ((t * 28) % 34);
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('♥', 54, hy);
      ctx.fillText('♥', -62, hy + 16);
      drawSweat(-44, -20);
    } else if (archId === 'mimic_tourist') {
      // Camera strap & body (ornate travel chest)
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-58, -28, 116, 110, 14);
      ctx.fill();
      ctx.stroke();
      // Brass bands
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-44, -28, 10, 110);
      ctx.fillRect(34, -28, 10, 110);
      // Mouth seam opening to show jagged teeth & eyes!
      const openPx = 12 + mouthOpen * 16 + shock * 12;
      ctx.fillStyle = '#1c0a00';
      ctx.fillRect(-52, 8 - openPx * 0.4, 104, openPx);
      ctx.fillStyle = '#fef3c7';
      for (let tx = -42; tx <= 42; tx += 14) {
        ctx.beginPath();
        ctx.moveTo(tx - 5, 8 - openPx * 0.4);
        ctx.lineTo(tx, 16 - openPx * 0.1);
        ctx.lineTo(tx + 5, 8 - openPx * 0.4);
        ctx.fill();
      }
      // Googly eyes peeking above lid
      drawEye(-20, -10, 11);
      drawEye(20, -10, 11);
      // Floral sunhat on top
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(0, -34, 68, 14, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -34, 34, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(-34, -40, 68, 7);
      // Tourist camera hanging
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-16, 48, 32, 22);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 59, 7, 0, Math.PI * 2);
      ctx.fill();
      drawSweat(56, -18);
    }

    ctx.restore();
  }

  // ===== X-RAY BLUEPRINT ITEM ART =====
  function drawXrayScreen() {
    const canvas = ui.xrayCanvas;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Phosphor CRT dark backdrop + grid
    ctx.fillStyle = '#031217';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.11)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    const tr = state.traveler;
    if (!tr) return;

    // Suitcase silhouette
    ctx.save();
    ctx.strokeStyle = state.scanned ? 'rgba(52, 211, 153, 0.45)' : 'rgba(34, 211, 238, 0.45)';
    ctx.fillStyle = state.scanned ? 'rgba(6, 78, 59, 0.16)' : 'rgba(14, 116, 144, 0.16)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(30, 32, W - 60, H - 72, 14);
    ctx.fill();
    ctx.stroke();
    // Suitcase handle
    ctx.beginPath();
    ctx.roundRect(W / 2 - 34, 18, 68, 16, 6);
    ctx.stroke();
    ctx.restore();

    if (!state.scanned) {
      // Unscanned locked icon / scanning progress
      ctx.save();
      ctx.textAlign = 'center';
      if (state.scanning) {
        // Laser sweep bar
        const scanY = 26 + ((state.anim.t * 210) % (H - 60));
        const grad = ctx.createLinearGradient(0, scanY - 22, 0, scanY + 22);
        grad.addColorStop(0, 'rgba(34, 211, 238, 0)');
        grad.addColorStop(0.5, 'rgba(34, 211, 238, 0.72)');
        grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(24, scanY - 22, W - 48, 44);
        ctx.fillStyle = '#a5f3fc';
        ctx.fillRect(24, scanY - 1.5, W - 48, 3);

        ctx.fillStyle = '#67e8f9';
        ctx.font = '900 18px monospace';
        ctx.fillText(`SCANNING ${Math.round(state.scanProgress * 100)}%`, W / 2, H / 2 + 4);
      } else {
        ctx.fillStyle = 'rgba(103, 232, 249, 0.75)';
        ctx.font = '900 16px monospace';
        ctx.fillText('SUITCASE LOCKED', W / 2, H / 2 - 10);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.font = '700 13px monospace';
        ctx.fillText('HOLD X-RAY BELOW', W / 2, H / 2 + 16);
      }
      ctx.restore();
      return;
    }

    // Scanned — draw crisp glowing X-Ray item blueprint!
    const item = tr.actualItem;
    const isBad = item.contraband;
    const ink = isBad ? '#fb7185' : '#5eead4';
    const glow = isBad ? 'rgba(244, 63, 94, 0.4)' : 'rgba(45, 212, 191, 0.35)';

    ctx.save();
    ctx.translate(W / 2, H / 2 - 14);
    ctx.strokeStyle = ink;
    ctx.fillStyle = glow;
    ctx.lineWidth = 3;
    ctx.shadowColor = ink;
    ctx.shadowBlur = 12;

    switch (item.id) {
      case 'laser_banana':
        ctx.beginPath();
        ctx.moveTo(-44, 18); ctx.quadraticCurveTo(-8, 34, 34, -22);
        ctx.quadraticCurveTo(10, 6, -44, 18);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.beginPath(); ctx.moveTo(36, -24); ctx.lineTo(64, -36); ctx.stroke();
        break;
      case 'baby_ufo':
        ctx.beginPath(); ctx.ellipse(0, 4, 46, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -2, 22, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde047';
        [-22, 0, 22].forEach(lx => { ctx.beginPath(); ctx.arc(lx, 6, 3.5, 0, Math.PI * 2); ctx.fill(); });
        break;
      case 'time_crystal':
        ctx.beginPath();
        ctx.moveTo(0, -34); ctx.lineTo(24, 0); ctx.lineTo(0, 34); ctx.lineTo(-24, 0); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, 0, 42, 12, 0.35, 0, Math.PI * 2); ctx.stroke();
        break;
      case 'plutonium_donut':
        ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#031217';
        ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      case 'black_hole':
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, 0, 46, 13, -0.25, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, 0, 34, 9, 0.55, 0, Math.PI * 2); ctx.stroke();
        break;
      case 'clone_egg':
        ctx.beginPath(); ctx.ellipse(0, 0, 24, 33, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(-4, 4); ctx.lineTo(6, -6); ctx.lineTo(15, 3); ctx.stroke();
        break;
      case 'pharaoh_crown':
        ctx.beginPath();
        ctx.moveTo(-34, 20); ctx.lineTo(-30, -18); ctx.lineTo(-10, 0); ctx.lineTo(0, -28);
        ctx.lineTo(10, 0); ctx.lineTo(30, -18); ctx.lineTo(34, 20); ctx.closePath();
        ctx.fill(); ctx.stroke();
        break;
      case 'antimatter_toaster':
        ctx.beginPath(); ctx.roundRect(-34, -14, 68, 40, 8); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-18, -14); ctx.lineTo(-8, -32); ctx.lineTo(4, -18); ctx.lineTo(14, -34); ctx.stroke();
        break;
      case 'cheese':
        ctx.beginPath(); ctx.moveTo(-40, 20); ctx.lineTo(40, 20); ctx.lineTo(26, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(-4, 6, 6, 0, Math.PI * 2); ctx.arc(16, 9, 4.5, 0, Math.PI * 2); ctx.stroke();
        break;
      case 'duck':
        ctx.beginPath(); ctx.ellipse(-4, 12, 28, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(16, -12, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(28, -12); ctx.lineTo(42, -8); ctx.lineTo(28, -4); ctx.stroke();
        break;
      case 'ukulele':
        ctx.beginPath(); ctx.arc(-18, 10, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(36, -26); ctx.stroke();
        break;
      case 'comics':
        ctx.strokeRect(-32, -22, 48, 44);
        ctx.fillRect(-20, -14, 48, 44);
        ctx.strokeRect(-20, -14, 48, 44);
        break;
      case 'soup':
        [-26, 0, 26].forEach(sx => { ctx.beginPath(); ctx.roundRect(sx - 10, -18, 20, 38, 4); ctx.fill(); ctx.stroke(); });
        break;
      case 'yoga':
        ctx.beginPath(); ctx.roundRect(-42, -14, 84, 28, 12); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(34, 0, 7, 14, 0, 0, Math.PI * 2); ctx.stroke();
        break;
      case 'bowling':
        ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        [[-7, -8], [7, -8], [0, 3]].forEach(([bx, by]) => { ctx.beginPath(); ctx.arc(bx, by, 3.5, 0, Math.PI * 2); ctx.stroke(); });
        break;
      default: // socks & brush
        ctx.beginPath(); ctx.roundRect(-34, -22, 16, 36, 6); ctx.roundRect(-34, 4, 28, 14, 6); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(12, -24); ctx.lineTo(26, 22); ctx.stroke();
        ctx.strokeRect(4, -28, 14, 8);
        break;
    }
    ctx.restore();

    // Label & Legal/Contraband Classification strip at bottom of CRT
    ctx.save();
    ctx.fillStyle = isBad ? 'rgba(136, 19, 55, 0.88)' : 'rgba(6, 78, 59, 0.88)';
    ctx.fillRect(0, H - 46, W, 46);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 17px monospace';
    ctx.fillText(item.name.toUpperCase(), W / 2, H - 24);
    ctx.fillStyle = isBad ? '#fda4af' : '#6ee7b7';
    ctx.font = '800 12px monospace';
    ctx.fillText(isBad ? '☢ CONTRABAND — DENY' : '✓ LEGAL ITEM (CHECK DECLARED)', W / 2, H - 8);
    ctx.restore();
  }

  // ===== BOOTH CANVAS RENDERER =====
  function drawBooth() {
    const canvas = ui.boothCanvas;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const t = state.anim.t;

    // Cyber-noir terminal background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#09142b');
    bg.addColorStop(1, '#050a16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle distant space stars & scanner grid
    ctx.fillStyle = 'rgba(165, 243, 252, 0.35)';
    for (let i = 0; i < 24; i++) {
      const sx = (i * 97 + 23) % W;
      const sy = (i * 53 + 17) % (H - 70);
      const twinkle = 0.4 + Math.sin(t * 2 + i) * 0.4;
      ctx.globalAlpha = twinkle;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;

    // Height chart lines in customs window
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.12)';
    ctx.lineWidth = 1;
    ctx.font = '700 11px monospace';
    ctx.fillStyle = 'rgba(103, 232, 249, 0.35)';
    [60, 120, 180, 240].forEach((y, i) => {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      ctx.fillText(`${(2.2 - i * 0.4).toFixed(1)}m`, 14, y - 4);
    });

    // Character
    const tr = state.traveler;
    if (tr) {
      let drawX = W / 2 + state.anim.enterX;
      let drawY = H / 2 + 34;
      if (state.anim.exitMode === 'APPROVE') {
        drawX += state.anim.exitT * 460;
      } else if (state.anim.exitMode === 'DENY') {
        drawX -= state.anim.exitT * 460;
        drawY += state.anim.exitT * 60;
      }

      const isBlinking = state.anim.blinkT > 0;
      const isTalking = state.anim.talkingUntil > t;
      drawCharacter(ctx, tr.archetype.id, drawX, drawY, 1.32, {
        t,
        blink: isBlinking,
        talking: isTalking,
        nervous: state.anim.nervous,
        shock: state.anim.shock,
      });
    }

    // Booth foreground counter ledge
    ctx.fillStyle = '#0d1629';
    ctx.fillRect(0, H - 24, W, 24);
    ctx.fillStyle = '#22d3ee';
    ctx.globalAlpha = 0.32;
    ctx.fillRect(0, H - 24, W, 2);
    ctx.globalAlpha = 1;

    // Glass reflection diagonal sheen
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.beginPath();
    ctx.moveTo(W * 0.62, 0); ctx.lineTo(W * 0.78, 0); ctx.lineTo(W * 0.52, H); ctx.lineTo(W * 0.36, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Neon particles (on stamp/verdict)
    for (let i = state.anim.particles.length - 1; i >= 0; i--) {
      const p = state.anim.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22;
      p.life -= 0.025;
      if (p.life <= 0) {
        state.anim.particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function spawnParticles(color) {
    for (let i = 0; i < 24; i++) {
      state.anim.particles.push({
        x: 344 + (Math.random() - 0.5) * 140,
        y: 150 + (Math.random() - 0.5) * 80,
        vx: (Math.random() - 0.5) * 9,
        vy: -2 - Math.random() * 6,
        r: 3 + Math.random() * 4,
        color,
        life: 1,
      });
    }
  }

  function drawTitlePreview() {
    if (state.phase !== 'TITLE' || !ui?.titleCanvas) return;
    const ctx = ui.titleCanvas.getContext('2d');
    const W = ui.titleCanvas.width;
    const H = ui.titleCanvas.height;
    ctx.clearRect(0, 0, W, H);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0c1833');
    bg.addColorStop(1, '#060c1a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const arch = ARCHETYPES[state.titleCycleIdx % ARCHETYPES.length];
    drawCharacter(ctx, arch.id, W / 2, H / 2 + 24, 1.08, {
      t: state.anim.t,
      blink: state.anim.blinkT > 0,
      talking: Math.sin(state.anim.t * 2) > 0.3,
      nervous: 0.45,
      shock: 0,
    });
    ctx.fillStyle = 'rgba(6, 11, 23, 0.78)';
    ctx.fillRect(0, H - 30, W, 30);
    ctx.fillStyle = '#67e8f9';
    ctx.font = '800 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`SUSPECT #${(state.titleCycleIdx % ARCHETYPES.length) + 1}: ${arch.label.toUpperCase()}`, W / 2, H - 10);
  }

  // ===== VIRAL 720x1080 "CAUGHT IN 4K" SHARE CARD =====
  function generateShareCardDataUrl() {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1080;
    const ctx = c.getContext('2d');

    // Cyber-noir backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, 1080);
    bg.addColorStop(0, '#0a1226');
    bg.addColorStop(0.55, '#070b17');
    bg.addColorStop(1, '#120b24');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 720, 1080);

    // Neon border frame
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, 680, 1040);
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, 656, 1016);

    // Header
    ctx.textAlign = 'center';
    ctx.fillStyle = '#67e8f9';
    ctx.font = '900 22px monospace';
    ctx.fillText('EARTH GALACTIC CUSTOMS · EVIDENCE FILE', 360, 82);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 54px monospace';
    ctx.fillText('BLUFF GATE', 360, 144);

    // Mugshot frame
    ctx.fillStyle = '#081428';
    ctx.fillRect(66, 174, 588, 350);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(66, 174, 588, 350);

    // Height lines
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.font = '700 16px monospace';
    ctx.fillStyle = 'rgba(103, 232, 249, 0.55)';
    ctx.textAlign = 'left';
    [230, 310, 390, 470].forEach((y, i) => {
      ctx.beginPath(); ctx.moveTo(66, y); ctx.lineTo(654, y); ctx.stroke();
      ctx.fillText(`${(2.1 - i * 0.3).toFixed(1)}m`, 80, y - 6);
    });

    const featured = pickBestRunQuote();
    drawCharacter(ctx, featured.archetypeId, 360, 378, 1.65, {
      t: 1.4,
      blink: false,
      talking: false,
      nervous: 1,
      shock: 1,
    });

    // Angled crimson "CAUGHT IN 4K" rubber stamp
    ctx.save();
    ctx.translate(518, 248);
    ctx.rotate(0.18);
    ctx.fillStyle = 'rgba(127, 29, 29, 0.85)';
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-142, -34, 284, 68, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fecaca';
    ctx.font = '900 30px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CAUGHT IN 4K', 0, 11);
    ctx.restore();

    // Suspect Quote Box
    ctx.fillStyle = '#141129';
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(56, 550, 608, 226, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f0abfc';
    ctx.font = '900 18px monospace';
    ctx.fillText(`SUSPECT STATEMENT · ${featured.speaker.toUpperCase()}`, 82, 590);

    // Word-wrap quote cleanly
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 28px sans-serif';
    const words = (`"${featured.quote}"`).split(' ');
    let line = '';
    let y = 636;
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > 556 && line) {
        ctx.fillText(line, 82, y);
        line = w;
        y += 36;
        if (y > 720) break;
      } else {
        line = test;
      }
    }
    if (line && y <= 724) ctx.fillText(line, 82, y);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 17px monospace';
    ctx.fillText(`VERDICT: ${featured.violation.slice(0, 48).toUpperCase()}`, 82, 754);

    // Inspector Stats Row
    const stats = [
      { k: 'SCORE', v: String(state.score) },
      { k: 'BUSTS', v: String(state.busts) },
      { k: 'STREAK', v: `x${getMultiplier(state.bestStreak)}` },
      { k: 'SHIFT', v: String(state.shift) },
    ];
    stats.forEach((st, i) => {
      const bx = 56 + i * 155;
      ctx.fillStyle = '#0e1931';
      ctx.strokeStyle = '#263c66';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, 804, 143, 110, 14);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7c93b8';
      ctx.font = '800 16px monospace';
      ctx.fillText(st.k, bx + 71, 838);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 36px monospace';
      ctx.fillText(st.v, bx + 71, 888);
    });

    // Rank & Footer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#34d399';
    ctx.font = '900 24px monospace';
    ctx.fillText(`RANK: ${getInspectorRank(state.score)}`, 360, 968);

    ctx.fillStyle = '#64748b';
    ctx.font = '800 18px monospace';
    ctx.fillText('BLUFF GATE: AI CUSTOMS · PLAY ON ASTROCADE', 360, 1020);

    return c.toDataURL('image/png');
  }

  function pickBestRunQuote() {
    if (state.funnyQuotes.length) {
      const sorted = state.funnyQuotes.slice().sort((a, b) => b.priority - a.priority);
      return sorted[0];
    }
    return {
      speaker: 'Zorblax Smith',
      archetypeId: 'alien_trench',
      quote: "It's an emotional-support Laser Banana, officer!",
      violation: 'Contraband: Laser Banana',
    };
  }

  // ===== CLOUD SAVE & LEADERBOARD =====
  async function loadCloudAndLeaderboard() {
    try {
      const res = await window.lib?.getUserGameState?.();
      const data = res?.state && typeof res.state === 'object' ? res.state : (res && typeof res === 'object' ? res : null);
      if (data) {
        if (typeof data.bestScore === 'number') cloudState.bestScore = data.bestScore;
        if (typeof data.totalBusts === 'number') cloudState.totalBusts = data.totalBusts;
        if (typeof data.totalCleared === 'number') cloudState.totalCleared = data.totalCleared;
        if (typeof data.bestStreak === 'number') cloudState.bestStreak = data.bestStreak;
        if (typeof data.bestShift === 'number') cloudState.bestShift = data.bestShift;
        if (typeof data.soundOn === 'boolean') cloudState.soundOn = data.soundOn;
      }
    } catch (_) {}
    await refreshLeaderboard();
    updateTitleStats();
    updateMuteButton();
  }

  function saveCloudState() {
    try {
      window.lib?.saveUserGameState?.({
        bestScore: cloudState.bestScore,
        totalBusts: cloudState.totalBusts,
        totalCleared: cloudState.totalCleared,
        bestStreak: cloudState.bestStreak,
        bestShift: cloudState.bestShift,
        soundOn: cloudState.soundOn,
      });
    } catch (_) {}
  }

  async function refreshLeaderboard() {
    try {
      const res = await window.lib?.getTopNEntriesFromLeaderboard?.(5);
      const entries = Array.isArray(res) ? res : (Array.isArray(res?.entries) ? res.entries : []);
      state.leaderboard = entries.slice(0, 5);
    } catch (_) {}
  }

  // ===== CORE GAME LOOP & ACTIONS =====
  function startNewRun() {
    SFX.unlock();
    SFX.click();
    const cfg = getCfg();
    state.phase = 'PLAYING';
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.strikes = 0;
    state.shift = Math.max(1, Math.min(3, Number(cfg.startingShift) || 1));
    state.shiftProgress = 0;
    state.busts = 0;
    state.cleared = 0;
    state.travelerIndex = 0;
    state.funnyQuotes = [];
    state.recentGuilty = [];
    state.recentArchetypes = [];

    ui.titleOverlay.classList.add('hidden');
    ui.gameOverOverlay.classList.add('hidden');
    ui.promoOverlay.classList.add('hidden');
    ui.shareOverlay.classList.add('hidden');

    updateHud();
    updateRuleBanner(false);
    nextTraveler();
  }

  function nextTraveler() {
    if (state.verdictTimer) {
      clearTimeout(state.verdictTimer);
      state.verdictTimer = null;
    }
    const cfg = getCfg();
    const tr = generateTraveler();
    state.traveler = tr;
    state.phase = 'PLAYING';
    state.scanned = false;
    state.scanning = false;
    state.scanProgress = 0;
    state.questionsLeft = 2;
    state.asking = false;
    state.convoHistory = [];
    // Slight tension speed-up on endless shifts 4+
    const shiftPenalty = Math.max(0, state.shift - 3) * 3;
    state.timerMax = Math.max(25, (Number(cfg.shiftTimerSeconds) || 45) - shiftPenalty);
    state.timer = state.timerMax;
    state.lastWarnSec = -1;

    // Reset booth animations
    state.anim.enterX = -320;
    state.anim.exitMode = null;
    state.anim.exitT = 0;
    state.anim.shock = 0;
    state.anim.nervous = tr.isGuilty ? 0.32 : 0.05;

    // Populate Passport Card
    ui.pSerial.textContent = tr.serial;
    ui.pName.textContent = tr.name;
    ui.pPlanet.textContent = tr.planet;
    ui.pExpiry.textContent = String(tr.expiry);
    ui.pDeclared.textContent = tr.declaredItem.name;
    ui.pAlibi.textContent = `"${tr.alibiCover}"`;
    ui.pAlibiField.style.display = state.shift >= 3 ? 'flex' : 'none';
    ui.pMrz.textContent = `P<GAL${tr.name.replace(/[^A-Z]/gi, '').toUpperCase().slice(0, 12)}<<<${tr.planet.replace('-', '')}<<${tr.expiry}`;

    // Reset Stamp Mark & Verdict Toast
    ui.stampMark.className = 'stamp-mark';
    ui.stampMark.textContent = '';
    ui.verdictToast.className = 'verdict-toast';

    // Reset X-Ray Hold Button
    ui.xrayBtn.classList.remove('scanning', 'scanned');
    ui.xrayFill.style.width = '0%';
    ui.xrayBtnLabel.textContent = 'HOLD TO X-RAY';
    ui.xrayBtnSub.textContent = 'REVEAL SUITCASE CONTENTS';

    // Reset Interrogate UI & Comms
    ui.commsSpeaker.textContent = `${tr.name} · ${tr.archetype.label}`;
    setAiBadge(false);
    setCommsText(tr.greeting, true);
    ui.customInput.value = '';
    updateInterrogateUI();
    setStampButtonsEnabled(true);
    updateHud();
    drawXrayScreen();
  }

  function handleDecision(decision, timedOut) {
    if (state.phase !== 'PLAYING' || !state.traveler) return;
    stopXrayScan(true);
    state.phase = 'RESOLVING';
    setStampButtonsEnabled(false);

    const tr = state.traveler;
    const isDeny = decision === 'DENY';
    const correct = !timedOut && ((isDeny && tr.isGuilty) || (!isDeny && !tr.isGuilty));

    // Slam rubber stamp onto Passport Card
    if (!timedOut) {
      SFX.stamp(decision);
      Haptics.play('thud');
      ui.stampMark.textContent = isDeny ? 'DENIED' : 'APPROVED';
      ui.stampMark.className = `stamp-mark ${isDeny ? 'deny' : 'approve'} slammed`;
      state.anim.exitMode = decision;
    } else {
      state.anim.exitMode = 'DENY';
    }

    if (isDeny || timedOut) {
      state.anim.shock = 1;
    }

    // Record funny quote candidate for the 4K Share Card
    const quoteText = tr.lastQuote || tr.greeting;
    state.funnyQuotes.push({
      speaker: tr.name,
      archetypeId: tr.archetype.id,
      quote: quoteText,
      violation: tr.isGuilty ? tr.verdictDetail : 'Innocent Traveler',
      shift: state.shift,
      priority: (tr.isGuilty ? 40 : 5) + (tr.interrogated ? 35 : 0) + (correct ? 25 : 0) + Math.random() * 10,
    });

    let deltaText = '';
    if (correct) {
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      const mult = getMultiplier(state.streak);
      const speedBonus = Math.round((state.timer / state.timerMax) * 100);
      const earned = (100 + speedBonus) * mult;
      state.score += earned;
      if (isDeny) {
        state.busts += 1;
        cloudState.totalBusts += 1;
      } else {
        state.cleared += 1;
        cloudState.totalCleared += 1;
      }
      deltaText = `+${earned}`;
      spawnParticles('#34d399');
      setTimeout(() => {
        SFX.success(state.streak);
        Haptics.play('success');
      }, 110);
      showVerdict(true, tr.verdictDetail, deltaText);
    } else {
      state.streak = 0;
      state.strikes += 1;
      deltaText = 'STRIKE!';
      spawnParticles('#f87171');
      ui.shell.classList.remove('shake');
      void ui.shell.offsetWidth;
      ui.shell.classList.add('shake');
      setTimeout(() => {
        SFX.error();
        Haptics.play('error');
      }, 90);
      const reason = timedOut
        ? `Time expired! ${tr.isGuilty ? tr.verdictDetail : 'Traveler was innocent!'}`
        : (tr.isGuilty ? `MISSED: ${tr.verdictDetail}` : `FALSE DENIAL: ${tr.verdictDetail}`);
      showVerdict(false, reason, deltaText);
    }

    state.travelerIndex += 1;
    state.shiftProgress += 1;
    updateHud();

    const maxStrikes = Number(getCfg().maxStrikes) || 3;
    state.verdictTimer = setTimeout(() => {
      if (state.strikes >= maxStrikes) {
        triggerGameOver();
        return;
      }
      if (state.shiftProgress >= 4) {
        triggerShiftPromotion();
        return;
      }
      nextTraveler();
    }, 1650);
  }

  function showVerdict(ok, text, delta) {
    ui.verdictText.textContent = text;
    ui.verdictDelta.textContent = delta;
    ui.verdictToast.className = `verdict-toast show ${ok ? 'ok' : 'bad'}`;
  }

  function triggerShiftPromotion() {
    state.phase = 'PROMO';
    state.shift += 1;
    state.shiftProgress = 0;
    const bonus = 250 * state.shift;
    state.score += bonus;
    if (state.shift > cloudState.bestShift) cloudState.bestShift = state.shift;

    SFX.promo();
    Haptics.play('success');
    updateHud();
    updateRuleBanner(true);

    ui.promoTitle.textContent = `SHIFT ${state.shift} UNLOCKED`;
    ui.promoBonus.textContent = `+${bonus} PROMOTION BONUS`;
    if (state.shift === 2) {
      ui.promoRule.textContent = 'NEW RULE: REJECT EXPIRED PASSPORTS (< 2099) & BANNED PLANET ZORG-9!';
    } else if (state.shift === 3) {
      ui.promoRule.textContent = 'NEW RULE: INTERROGATE SUSPECTS TO CATCH ALIBI LIES!';
    } else {
      ui.promoRule.textContent = `OVERTIME SHIFT ${state.shift}: ALL RULES ACTIVE · FASTER CUSTOMS CLOCK!`;
    }
    ui.promoOverlay.classList.remove('hidden');
  }

  async function triggerGameOver() {
    state.phase = 'GAMEOVER';
    stopXrayScan(true);

    const isNewBest = state.score > cloudState.bestScore;
    if (isNewBest) cloudState.bestScore = state.score;
    if (state.bestStreak > cloudState.bestStreak) cloudState.bestStreak = state.bestStreak;
    if (state.shift > cloudState.bestShift) cloudState.bestShift = state.shift;
    saveCloudState();

    if (state.score > 0) {
      try { await window.lib?.addPlayerScoreToLeaderboard?.(Math.round(state.score)); } catch (_) {}
      await refreshLeaderboard();
    }

    const featured = pickBestRunQuote();
    ui.goScore.textContent = String(state.score);
    ui.goBusts.textContent = String(state.busts);
    ui.goBest.textContent = String(cloudState.bestScore);
    ui.goRank.textContent = `${getInspectorRank(state.score)}${isNewBest ? ' · NEW HIGH SCORE!' : ''}`;
    ui.goQuoteBody.textContent = `"${featured.quote}"`;
    ui.goQuoteMeta.textContent = `— ${featured.speaker} · ${featured.violation}`;
    ui.shareStatus.textContent = '';

    renderLeaderboardBox(ui.goLbList);
    ui.gameOverOverlay.classList.remove('hidden');
  }

  function renderLeaderboardBox(container) {
    if (!state.leaderboard.length) {
      container.parentElement.style.display = 'none';
      return;
    }
    container.parentElement.style.display = 'block';
    container.innerHTML = '';
    state.leaderboard.forEach((entry, idx) => {
      const row = document.createElement('div');
      row.className = 'lb-row';
      const who = entry.playerName || entry.name || entry.username || `Inspector #${idx + 1}`;
      const pts = entry.score ?? entry.value ?? 0;
      row.innerHTML = `<span>#${idx + 1} ${escapeHtml(String(who).slice(0, 18))}</span><span>${pts} PTS</span>`;
      container.appendChild(row);
    });
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  // ===== HOLD-TO-SCAN X-RAY HANDLERS =====
  function startXrayScan(ev) {
    if (ev) ev.preventDefault();
    if (state.phase !== 'PLAYING' || !state.traveler || state.scanned) return;
    SFX.unlock();
    state.scanning = true;
    ui.xrayBtn.classList.add('scanning');
    ui.xrayBtnLabel.textContent = 'SCANNING...';
    ui.xrayBtnSub.textContent = 'KEEP HOLDING';
    SFX.startScan();
    Haptics.startScan();
  }

  function stopXrayScan(silent) {
    if (!state.scanning) return;
    state.scanning = false;
    SFX.stopScan();
    Haptics.stopScan();
    ui.xrayBtn.classList.remove('scanning');
    if (!state.scanned && !silent) {
      state.scanProgress = 0;
      ui.xrayFill.style.width = '0%';
      ui.xrayBtnLabel.textContent = 'HOLD TO X-RAY';
      ui.xrayBtnSub.textContent = 'REVEAL SUITCASE CONTENTS';
      drawXrayScreen();
    }
  }

  function completeXrayScan() {
    state.scanning = false;
    state.scanned = true;
    state.scanProgress = 1;
    SFX.stopScan();
    Haptics.stopScan();
    const tr = state.traveler;
    const isBad = tr?.actualItem?.contraband;
    SFX.scanDone(isBad);
    Haptics.play(isBad ? 'thud' : 'light');

    if (tr && (tr.violationType === 'CONTRABAND' || tr.violationType === 'MISMATCH')) {
      state.anim.nervous = 1;
    }

    ui.xrayBtn.classList.remove('scanning');
    ui.xrayBtn.classList.add('scanned');
    ui.xrayFill.style.width = '100%';
    ui.xrayBtnLabel.textContent = isBad ? '☢ CONTRABAND!' : 'X-RAY COMPLETE';
    ui.xrayBtnSub.textContent = tr ? tr.actualItem.name.toUpperCase() : '';
    drawXrayScreen();
  }

  // ===== UI HELPERS =====
  function updateHud() {
    const maxStrikes = Number(getCfg().maxStrikes) || 3;
    ui.shiftTag.textContent = `SHIFT ${state.shift}`;
    ui.scoreVal.textContent = String(state.score);

    const mult = getMultiplier(state.streak);
    if (mult > 1) {
      ui.streakPill.textContent = `x${mult}`;
      ui.streakPill.classList.remove('hidden');
    } else {
      ui.streakPill.classList.add('hidden');
    }

    // Progress dots (4 per shift)
    ui.shiftDots.innerHTML = '';
    for (let i = 0; i < 4; i++) {
      const d = document.createElement('div');
      d.className = 'shift-dot' + (i < state.shiftProgress ? ' done' : (i === state.shiftProgress ? ' now' : ''));
      ui.shiftDots.appendChild(d);
    }

    // Strikes
    ui.strikesBox.innerHTML = '';
    for (let i = 0; i < maxStrikes; i++) {
      const s = document.createElement('div');
      s.className = 'strike-pip' + (i < state.strikes ? ' hit' : '');
      s.textContent = '✕';
      ui.strikesBox.appendChild(s);
    }
  }

  function updateRuleBanner(flash) {
    const s = state.shift;
    let html = '<span class="rule-chip">BAG = DECLARED</span><span class="rule-chip">NO CONTRABAND</span>';
    if (s >= 2) {
      html += `<span class="rule-chip${s === 2 ? ' new-rule' : ''}">EXP ≥ 2099</span>`;
      html += `<span class="rule-chip${s === 2 ? ' new-rule' : ''}">BAN: ZORG-9</span>`;
    }
    if (s >= 3) {
      html += `<span class="rule-chip new-rule">CATCH ALIBI LIES</span>`;
    }
    ui.ruleBanner.innerHTML = html;
    if (flash) {
      ui.ruleBanner.classList.remove('pulse');
      void ui.ruleBanner.offsetWidth;
      ui.ruleBanner.classList.add('pulse');
    }
  }

  function updateInterrogateUI() {
    const disabled = state.asking || state.questionsLeft <= 0 || state.phase !== 'PLAYING';
    ui.qLeftPill.textContent = `${state.questionsLeft} LEFT`;
    ui.qChips.forEach(btn => { btn.disabled = disabled; });
    ui.customInput.disabled = disabled;
    ui.customBtn.disabled = disabled;
  }

  function setStampButtonsEnabled(enabled) {
    ui.denyBtn.disabled = !enabled;
    ui.approveBtn.disabled = !enabled;
  }

  function setAiBadge(thinking, liveUsed) {
    if (thinking) {
      ui.aiBadge.classList.add('thinking');
      ui.aiBadgeText.textContent = 'AI THINKING...';
    } else {
      ui.aiBadge.classList.remove('thinking');
      ui.aiBadgeText.textContent = liveUsed ? 'AI LIVE' : 'COMMS READY';
    }
  }

  function setCommsText(text, animate) {
    state.typewriter.full = text;
    if (!animate) {
      state.typewriter.shown = text.length;
      ui.commsText.textContent = text;
      return;
    }
    state.typewriter.shown = 0;
    state.typewriter.acc = 0;
    ui.commsText.textContent = '';
    state.anim.talkingUntil = state.anim.t + Math.min(2.2, text.length * 0.028);
  }

  function updateTitleStats() {
    if (!ui) return;
    ui.titleBest.textContent = String(cloudState.bestScore);
    ui.titleBusts.textContent = String(cloudState.totalBusts);
    ui.titleShift.textContent = `SHIFT ${cloudState.bestShift}`;
  }

  function updateMuteButton() {
    if (!ui) return;
    ui.muteBtn.textContent = cloudState.soundOn ? '🔊' : '🔇';
  }

  // ===== MAIN ANIMATION & TIMER TICK =====
  let lastFrame = 0;
  function frame(now) {
    const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.016;
    lastFrame = now;
    state.anim.t += dt;

    // Blink logic
    if (state.anim.blinkT > 0) {
      state.anim.blinkT -= dt;
    } else {
      state.anim.nextBlink -= dt;
      if (state.anim.nextBlink <= 0) {
        state.anim.blinkT = 0.13;
        state.anim.nextBlink = 2.0 + Math.random() * 2.8;
      }
    }

    // Entrance & exit slide animations
    if (state.anim.enterX < 0) {
      state.anim.enterX = Math.min(0, state.anim.enterX + dt * 1150);
    }
    if (state.anim.exitMode) {
      state.anim.exitT = Math.min(1, state.anim.exitT + dt * 1.4);
    }

    // Typewriter dialogue
    if (state.typewriter.shown < state.typewriter.full.length) {
      state.typewriter.acc += dt * 52;
      const step = Math.floor(state.typewriter.acc);
      if (step > 0) {
        state.typewriter.acc -= step;
        const prev = state.typewriter.shown;
        state.typewriter.shown = Math.min(state.typewriter.full.length, prev + step);
        ui.commsText.textContent = state.typewriter.full.slice(0, state.typewriter.shown);
        if (state.typewriter.shown % 4 === 0 && state.traveler) {
          SFX.talkBlip(state.traveler.archetype.pitch, state.traveler.archetype.wave);
        }
      }
    }

    // X-Ray hold progress
    if (state.scanning && state.phase === 'PLAYING') {
      state.scanProgress = Math.min(1, state.scanProgress + dt * 1.25);
      ui.xrayFill.style.width = `${Math.round(state.scanProgress * 100)}%`;
      SFX.updateScan(state.scanProgress);
      drawXrayScreen();
      if (state.scanProgress >= 1) {
        completeXrayScan();
      }
    }

    // Tension Timer
    if (state.phase === 'PLAYING') {
      state.timer = Math.max(0, state.timer - dt);
      const pct = (state.timer / state.timerMax) * 100;
      const sec = Math.ceil(state.timer);
      ui.timerFill.style.width = `${pct}%`;
      ui.timerPill.textContent = `${sec}s`;

      const cls = sec <= 10 ? 'danger' : (sec <= 20 ? 'warn' : '');
      ui.timerFill.className = 'timer-fill' + (cls ? ' ' + cls : '');
      ui.timerPill.className = 'timer-pill' + (cls ? ' ' + cls : '');

      if (sec <= 8 && sec > 0 && sec !== state.lastWarnSec) {
        state.lastWarnSec = sec;
        SFX.warnTick();
      }
      if (state.timer <= 0) {
        handleDecision('DENY', true);
      }
    }

    // Title screen cycling portrait
    if (state.phase === 'TITLE') {
      state.titleCycleTimer += dt;
      if (state.titleCycleTimer >= 2.6) {
        state.titleCycleTimer = 0;
        state.titleCycleIdx = (state.titleCycleIdx + 1) % ARCHETYPES.length;
      }
      drawTitlePreview();
    }

    drawBooth();
    requestAnimationFrame(frame);
  }

  // ===== BUILD DOM =====
  function mountUI() {
    const app = document.getElementById('app');
    app.innerHTML = `
      <div class="shell" id="shell"><!-- Arcade UI -->
    <div class="arc-ready" data-overlay="titleOverlay">
      <div class="arc-brand">
        <h1><span>Bluff</span> Gate</h1>
        <b>AI Customs</b>
      </div>
      <div class="arc-tip"><strong>Scan the bag • Catch the lie</strong><i data-arc-id="startBtn"></i></div>
    </div>
    <!-- End Arcade UI -->
        <div class="hud">
          <div class="hud-shift">
            <div class="shift-tag" id="shiftTag">SHIFT 1</div>
            <div class="shift-dots" id="shiftDots"></div>
          </div>
          <div class="hud-score">
            <div class="score-val" id="scoreVal">0</div>
            <div class="streak-pill hidden" id="streakPill">x2</div>
          </div>
          <div class="hud-right">
            <div class="strikes" id="strikesBox"></div>
            <button class="mute-btn" id="muteBtn" type="button" aria-label="Sound">🔊</button>
          </div>
        </div>

        <div class="rule-banner" id="ruleBanner"></div>

        <div class="booth-frame">
          <canvas id="boothCanvas" width="688" height="294"></canvas>
          <div class="booth-badges">
            <div class="booth-id">GATE 09 · EARTH ORBIT</div>
            <div class="timer-pill" id="timerPill">45s</div>
          </div>
          <div class="verdict-toast" id="verdictToast">
            <span id="verdictText"></span>
            <span class="verdict-delta" id="verdictDelta"></span>
          </div>
          <div class="timer-track"><div class="timer-fill" id="timerFill"></div></div>
        </div>

        <div class="comms-box">
          <div class="comms-head">
            <span class="comms-speaker" id="commsSpeaker">AWAITING TRAVELER</span>
            <span class="ai-badge" id="aiBadge"><span class="ai-dot"></span><span id="aiBadgeText">AI LIVE</span></span>
          </div>
          <div class="comms-text" id="commsText">Step up to the glass. Papers ready.</div>
        </div>

        <div class="desk-row">
          <div class="passport-card">
            <div class="passport-top">
              <span class="passport-title">GALACTIC PASSPORT</span>
              <span class="passport-serial" id="pSerial">GX-0000</span>
            </div>
            <div class="passport-grid">
              <div class="p-field">
                <span class="p-label">Name</span>
                <span class="p-val" id="pName">—</span>
              </div>
              <div class="p-row-2">
                <div class="p-field">
                  <span class="p-label">Origin Planet</span>
                  <span class="p-val mono" id="pPlanet">—</span>
                </div>
                <div class="p-field">
                  <span class="p-label">Expires</span>
                  <span class="p-val mono" id="pExpiry">—</span>
                </div>
              </div>
              <div class="p-field">
                <span class="p-label">Declared Bag</span>
                <span class="p-val declared-val" id="pDeclared">—</span>
              </div>
              <div class="p-field" id="pAlibiField" style="display:none">
                <span class="p-label">Passport Alibi</span>
                <span class="p-val alibi-val" id="pAlibi">—</span>
              </div>
            </div>
            <div class="passport-mrz" id="pMrz">P&lt;GALTRAVELER&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;2099</div>
            <div class="stamp-mark" id="stampMark"></div>
          </div>

          <div class="xray-panel">
            <div class="xray-screen">
              <canvas id="xrayCanvas" width="310" height="226"></canvas>
            </div>
            <button class="xray-hold-btn" id="xrayBtn" type="button">
              <div class="xray-hold-fill" id="xrayFill"></div>
              <span class="xray-hold-label" id="xrayBtnLabel">HOLD TO X-RAY</span>
              <span class="xray-hold-sub" id="xrayBtnSub">REVEAL SUITCASE CONTENTS</span>
            </button>
          </div>
        </div>

        <div class="interrogate-box">
          <div class="interrogate-head">
            <span>AI INTERROGATION</span>
            <span class="q-left-pill" id="qLeftPill">2 LEFT</span>
          </div>
          <div class="q-chips">
            <button class="q-chip" data-q="What's really in the bag?" type="button">What's in<br>the bag?</button>
            <button class="q-chip" data-q="Check your passport!" type="button">Check your<br>passport!</button>
            <button class="q-chip" data-q="Why visit Earth?" type="button">Why visit<br>Earth?</button>
          </div>
          <form class="custom-q-row" id="customForm">
            <input class="custom-q-input" id="customInput" type="text" maxlength="60" placeholder="Ask suspect anything..." autocomplete="off">
            <button class="custom-q-btn" id="customBtn" type="submit">ASK</button>
          </form>
        </div>

        <div class="stamp-deck">
          <button class="stamp-btn deny" id="denyBtn" type="button">
            <span>⛔ DENY</span>
            <span class="stamp-sub">REJECT &amp; BUST</span>
          </button>
          <button class="stamp-btn approve" id="approveBtn" type="button">
            <span>✓ APPROVE</span>
            <span class="stamp-sub">CLEAR ENTRY</span>
          </button>
        </div>

        <!-- TITLE OVERLAY -->
        <div class="overlay" id="titleOverlay">
          <div class="title-emblem">EARTH BORDER CONTROL · SECTOR 9</div>
          <div class="title-logo">BLUFF GATE<span>AI CUSTOMS</span></div>
          <div class="title-preview-wrap">
            <canvas id="titleCanvas" width="340" height="220"></canvas>
          </div>
          <div class="brief-cards">
            <div class="brief-card">
              <div class="brief-icon">🔦</div>
              <div class="brief-title">HOLD X-RAY</div>
              <div class="brief-desc">Scan bags for contraband &amp; lies</div>
            </div>
            <div class="brief-card">
              <div class="brief-icon">🎙️</div>
              <div class="brief-title">GRILL AI</div>
              <div class="brief-desc">Catch nervous bluffs &amp; alibi slips</div>
            </div>
            <div class="brief-card">
              <div class="brief-icon">🛑</div>
              <div class="brief-title">STAMP FAST</div>
              <div class="brief-desc">3 strikes &amp; you're fired!</div>
            </div>
          </div>
          <div class="stats-strip">
            <div class="stat-tile"><div class="stat-k">BEST SCORE</div><div class="stat-v" id="titleBest">0</div></div>
            <div class="stat-tile"><div class="stat-k">TOTAL BUSTS</div><div class="stat-v" id="titleBusts">0</div></div>
            <div class="stat-tile"><div class="stat-k">TOP SHIFT</div><div class="stat-v" id="titleShift">SHIFT 1</div></div>
          </div>
          <button class="cta-btn" id="startBtn" type="button">START SHIFT</button>
        </div>

        <!-- SHIFT PROMOTION OVERLAY -->
        <div class="promo-overlay hidden" id="promoOverlay">
          <div class="promo-card">
            <div class="promo-kicker">PROMOTION GRANTED</div>
            <div class="promo-title" id="promoTitle">SHIFT 2 UNLOCKED</div>
            <div class="promo-kicker" id="promoBonus" style="color:#6ee7b7">+500 BONUS</div>
            <div class="promo-rule" id="promoRule"></div>
            <button class="cta-btn" id="promoNextBtn" type="button" style="margin-top:8px">CONTINUE SHIFT</button>
          </div>
        </div>

        <!-- GAME OVER OVERLAY -->
        <div class="overlay hidden" id="gameOverOverlay">
          <div class="title-emblem" style="border-color:#ef4444;color:#fecaca;background:rgba(239,68,68,0.16)">Three strikes</div>
          <div class="title-logo" style="font-size:44px">Shift over<span id="goRank" style="font-size:18px;letter-spacing:0.14em">ROOKIE INSPECTOR</span></div>
          <div class="stats-strip">
            <div class="stat-tile"><div class="stat-k">SCORE</div><div class="stat-v" id="goScore">0</div></div>
            <div class="stat-tile"><div class="stat-k">BUSTS</div><div class="stat-v" id="goBusts">0</div></div>
            <div class="stat-tile"><div class="stat-k">ALL-TIME BEST</div><div class="stat-v" id="goBest">0</div></div>
          </div>
          <div class="quote-card">
            <div class="quote-tag">Best line</div>
            <div class="quote-body" id="goQuoteBody"></div>
            <div class="quote-meta" id="goQuoteMeta"></div>
          </div>
          <div class="lb-box" style="display:none">
            <div class="lb-title">🏆 GLOBAL INSPECTORS</div>
            <div id="goLbList"></div>
          </div>
          <button class="cta-btn share-btn" id="shareBtn" type="button">Share highlight</button>
          <div class="share-status" id="shareStatus"></div>
          <button class="cta-btn" id="retryBtn" type="button">Next shift</button>
        </div>

        <!-- SHARE CARD PREVIEW FALLBACK -->
        <div class="overlay hidden" id="shareOverlay">
          <div class="title-emblem" style="border-color:#e879f9;color:#f5d0fe">720×1080 CAUGHT IN 4K CARD</div>
          <img class="share-preview-img" id="sharePreviewImg" alt="Caught in 4K Share Card">
          <button class="cta-btn" id="closeShareBtn" type="button">BACK TO REPORT</button>
        </div>
      </div>
    `;

    mountArcadeUI(window.mode);
    ui = {
      shell: document.getElementById('shell'),
      shiftTag: document.getElementById('shiftTag'),
      shiftDots: document.getElementById('shiftDots'),
      scoreVal: document.getElementById('scoreVal'),
      streakPill: document.getElementById('streakPill'),
      strikesBox: document.getElementById('strikesBox'),
      muteBtn: document.getElementById('muteBtn'),
      ruleBanner: document.getElementById('ruleBanner'),
      boothCanvas: document.getElementById('boothCanvas'),
      timerPill: document.getElementById('timerPill'),
      timerFill: document.getElementById('timerFill'),
      verdictToast: document.getElementById('verdictToast'),
      verdictText: document.getElementById('verdictText'),
      verdictDelta: document.getElementById('verdictDelta'),
      commsSpeaker: document.getElementById('commsSpeaker'),
      aiBadge: document.getElementById('aiBadge'),
      aiBadgeText: document.getElementById('aiBadgeText'),
      commsText: document.getElementById('commsText'),
      pSerial: document.getElementById('pSerial'),
      pName: document.getElementById('pName'),
      pPlanet: document.getElementById('pPlanet'),
      pExpiry: document.getElementById('pExpiry'),
      pDeclared: document.getElementById('pDeclared'),
      pAlibiField: document.getElementById('pAlibiField'),
      pAlibi: document.getElementById('pAlibi'),
      pMrz: document.getElementById('pMrz'),
      stampMark: document.getElementById('stampMark'),
      xrayCanvas: document.getElementById('xrayCanvas'),
      xrayBtn: document.getElementById('xrayBtn'),
      xrayFill: document.getElementById('xrayFill'),
      xrayBtnLabel: document.getElementById('xrayBtnLabel'),
      xrayBtnSub: document.getElementById('xrayBtnSub'),
      qLeftPill: document.getElementById('qLeftPill'),
      qChips: Array.from(document.querySelectorAll('.q-chip')),
      customForm: document.getElementById('customForm'),
      customInput: document.getElementById('customInput'),
      customBtn: document.getElementById('customBtn'),
      denyBtn: document.getElementById('denyBtn'),
      approveBtn: document.getElementById('approveBtn'),
      titleOverlay: document.getElementById('titleOverlay'),
      titleCanvas: document.getElementById('titleCanvas'),
      titleBest: document.getElementById('titleBest'),
      titleBusts: document.getElementById('titleBusts'),
      titleShift: document.getElementById('titleShift'),
      startBtn: document.getElementById('startBtn'),
      promoOverlay: document.getElementById('promoOverlay'),
      promoTitle: document.getElementById('promoTitle'),
      promoBonus: document.getElementById('promoBonus'),
      promoRule: document.getElementById('promoRule'),
      promoNextBtn: document.getElementById('promoNextBtn'),
      gameOverOverlay: document.getElementById('gameOverOverlay'),
      goRank: document.getElementById('goRank'),
      goScore: document.getElementById('goScore'),
      goBusts: document.getElementById('goBusts'),
      goBest: document.getElementById('goBest'),
      goQuoteBody: document.getElementById('goQuoteBody'),
      goQuoteMeta: document.getElementById('goQuoteMeta'),
      goLbList: document.getElementById('goLbList'),
      shareBtn: document.getElementById('shareBtn'),
      shareStatus: document.getElementById('shareStatus'),
      retryBtn: document.getElementById('retryBtn'),
      shareOverlay: document.getElementById('shareOverlay'),
      sharePreviewImg: document.getElementById('sharePreviewImg'),
      closeShareBtn: document.getElementById('closeShareBtn'),
    };

    // Event bindings
    ui.startBtn.addEventListener('click', startNewRun);
    ui.retryBtn.addEventListener('click', startNewRun);
    ui.promoNextBtn.addEventListener('click', () => {
      SFX.click();
      ui.promoOverlay.classList.add('hidden');
      nextTraveler();
    });

    ui.muteBtn.addEventListener('click', () => {
      cloudState.soundOn = !cloudState.soundOn;
      updateMuteButton();
      saveCloudState();
      if (cloudState.soundOn) SFX.click();
    });

    // Hold-to-Scan X-Ray pointer events
    ui.xrayBtn.addEventListener('pointerdown', startXrayScan);
    ui.xrayBtn.addEventListener('pointerup', () => stopXrayScan(false));
    ui.xrayBtn.addEventListener('pointerleave', () => stopXrayScan(false));
    ui.xrayBtn.addEventListener('pointercancel', () => stopXrayScan(false));
    ui.xrayBtn.addEventListener('contextmenu', e => e.preventDefault());

    // Interrogation buttons & custom input
    ui.qChips.forEach(btn => {
      btn.addEventListener('click', () => askSuspect(btn.dataset.q));
    });
    ui.customForm.addEventListener('submit', e => {
      e.preventDefault();
      const val = ui.customInput.value.trim();
      if (!val) return;
      ui.customInput.value = '';
      ui.customInput.blur();
      askSuspect(val);
    });

    // Giant Stamp Buttons
    ui.denyBtn.addEventListener('click', () => handleDecision('DENY', false));
    ui.approveBtn.addEventListener('click', () => handleDecision('APPROVE', false));

    // Viral Share Card Button
    ui.shareBtn.addEventListener('click', async () => {
      SFX.click();
      const dataUrl = generateShareCardDataUrl();
      const featured = pickBestRunQuote();
      if (typeof window.lib?.share === 'function') {
        try {
          await window.lib.share({
            image: dataUrl,
            title: `BLUFF GATE · ${state.score} PTS`.slice(0, 48),
            description: `Caught ${state.busts} cosmic smugglers in 4K!`,
            text: `"${featured.quote}" — ${featured.speaker}. I scored ${state.score} in BLUFF GATE: AI CUSTOMS!`,
          });
          ui.shareStatus.textContent = '✓ CAUGHT IN 4K CARD SHARED!';
          Haptics.play('success');
          return;
        } catch (_) {
          ui.shareStatus.textContent = 'SHARE CANCELLED';
          return;
        }
      }
      ui.sharePreviewImg.src = dataUrl;
      ui.shareOverlay.classList.remove('hidden');
    });

    ui.closeShareBtn.addEventListener('click', () => {
      SFX.click();
      ui.shareOverlay.classList.add('hidden');
    });

    updateRuleBanner(false);
    updateHud();
    requestAnimationFrame(frame);
  }

  // ===== ASTROCADE ENTRYPOINT: run(mode) =====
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
    currentMode = mode === 'edit' ? 'edit' : 'play';
    window.mode = currentMode;
    const cfg = getCfg();

    if (typeof window.lib?.showGameParameters === 'function') {
      window.lib.showGameParameters({
        name: 'BLUFF GATE: AI CUSTOMS',
        params: {
          'Shift Timer (sec)': {
            key: 'shiftTimerSeconds',
            type: 'slider',
            min: 25,
            max: 60,
            step: 5,
            onChange: val => {
              cfg.shiftTimerSeconds = Number(val) || 45;
              if (state.phase === 'PLAYING') {
                state.timerMax = cfg.shiftTimerSeconds;
                state.timer = Math.min(state.timer, state.timerMax);
              }
            },
          },
          'Max Strikes': {
            key: 'maxStrikes',
            type: 'slider',
            min: 1,
            max: 5,
            step: 1,
            onChange: val => {
              cfg.maxStrikes = Number(val) || 3;
              if (ui) updateHud();
            },
          },
          'Starting Shift': {
            key: 'startingShift',
            type: 'dropdown',
            options: [
              { label: 'Shift 1 (Bags & Contraband)', value: 1 },
              { label: 'Shift 2 (+ Expired & ZORG-9)', value: 2 },
              { label: 'Shift 3 (+ AI Alibi Lies)', value: 3 },
            ],
            onChange: val => {
              cfg.startingShift = Number(val) || 1;
            },
          },
          'Suspect Chaos': {
            key: 'chaosLevel',
            type: 'dropdown',
            options: [
              { label: 'Normal', value: 'normal' },
              { label: 'High', value: 'high' },
              { label: 'Unhinged', value: 'unhinged' },
            ],
            onChange: val => {
              cfg.chaosLevel = String(val || 'high');
            },
          },
        },
      });
    }

    let banner = document.getElementById('astrocadeEditBanner');
    if (currentMode === 'edit') {
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'astrocadeEditBanner';
        banner.textContent = 'EDIT MODE · TUNE BORDER RULES IN SETTINGS';
        document.body.appendChild(banner);
      }
    } else if (banner) {
      banner.remove();
    }

    if (!booted) {
      booted = true;
      mountUI();
      await loadCloudAndLeaderboard();
    } else {
      updateHud();
    }
  }

  window.run = run;

  // Standalone browser preview fallback when Astrocade host is absent
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => { if (!booted && !window.lib) run('play'); }, 50);
    });
  } else {
    setTimeout(() => { if (!booted && !window.lib) run('play'); }, 50);
  }
})();
