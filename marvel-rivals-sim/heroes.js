// ============================================================
// HEROES — Roster
// ------------------------------------------------------------
// The bureau's standing roster. Each hero supplies the default
// attributes a new instance will carry when it is filed onto
// the field. Per-instance edits (made in the Edit panel of the
// Simulation view) do not mutate this roster.
//
// Required:
//   id   — stable string identifier (used for lookups + save files)
//   name — display name; the roster dropdown alphabetises by this
//
// Optional (falls back to HERO_DEFAULTS when omitted):
//   color — solid colour for the placed body
//
// Data fields (no sim behaviour yet — stored for future use):
//   hp, role, playstyle, type
//   primary  — main attack object
//   secondary — alternate attack object (when applicable)
//   abilities — array of ability objects
//
// Naming conventions documented in: variable_naming_system.md
// ============================================================

window.HERO_DEFAULTS = Object.freeze({
  color: '#cdc4b0',          // paper-toned default, matches existing palette
});

window.HEROES = [

  // ── Adam Warlock ────────────────────────────────────────────
  {
    id: 'adam-warlock',
    name: 'Adam Warlock',
    color: '#D0A460',
    hp: 250,
    role: 'Strategist',
    playstyle: 'Ranged',
    type: ['Poke'],
    healType: 'Burst Healing',
    primary: {
      name: 'Quantum Magic',
      type: 'Damage',
      dmg: 60,
      dmgUnit: 'per round',
      rof: 2,
      rofUnit: 'rps',
      ammo: 15,
      crit: true,
      maxRange: '80m',
      falloffStart: '20m',
      falloffEnd: '40m',
      falloffMinDmg: '60%',
    },
    abilities: [
      {
        name: 'Karmic Revival',
        collisionDefault: false,
        desc: 'Revive fallen allies within range at cast location; continuously monitors for entries.',
        revivalHp: '30% max',
        range: '35m sphere',
        duration: '10s',
        cost: 4500,
      },
      {
        name: 'Soul Bond',
        collisionDefault: false,
        desc: 'Share damage taken by linked ally; link breaks at damage cap, out-of-range, timer, or if lethal damage would KO Adam (retains 1 HP). Adam can hover and attack during.',
        heal: '15/s',
        range: '15m',
        duration: '6s',
        maxSharedDmg: 250,
        cd: '40s',
      },
      {
        name: 'Avatar Life Stream',
        desc: 'Bouncing heal stream targeting ally (self if none selected); crits on enemies reduce CD by 1s.',
        heal: 95,
        selfHeal: 35,
        bounces: 2,
        range: '20m sphere',
        cd: '2 charges @ 6s each',
      },
    ],
  },

  // ── Angela ──────────────────────────────────────────────────
  {
    id: 'angela',
    name: 'Angela',
    color: '#E4A55B',
    hp: 450,
    role: 'Vanguard',
    playstyle: 'Melee',
    type: ['Brawl', 'Dive'],
    primary: {
      name: 'Spear of Ichors',
      type: 'Damage',
      dmg: 45,
      dmgScale: 'charge-based +35% per charge ratio',
      interval: '0.96s per hit',
      range: '7m',
      crit: false,
      special: 'At full charge launches enemies and deals 20 bonus DMG',
    },
    abilities: [
      {
        name: 'Divine Judgement',
        desc: 'Dive down, switch to twin axes, infuse ground creating a zone that boosts own speed and grants Bonus Health to self and nearby allies on hit.',
        hitDmg: 30,
        dot: '12.5/s',
        zoneRadius: '8m',
        zoneHeight: '2m',
        zoneShape: 'cylinder',
        duration: '6s',
        speedBoost: '35%',
        bonusHpSelf: '50 per hit',
        bonusHpAllies: '25 per hit',
        bonusHpMax: 200,
        cd: '12s',
      },
    ],
  },

  // ── Black Cat ────────────────────────────────────────────────
  {
    id: 'black-cat',
    name: 'Black Cat',
    color: '#6B61C1',
    hp: 275,
    role: 'Duelist',
    playstyle: 'Melee',
    type: ['Dive'],
    primary: {
      name: 'Feline Fury',
      type: 'Damage',
      dmg: 35,
      range: '3.5m',
      crit: false,
    },
    abilities: [
      {
        name: 'Mento-Fish',
        desc: 'Launch a projectile that creates a hypnosis field on impact; Slows, disables movement abilities, and Grounds all enemies caught within.',
        fortuneCost: 200,
        projSpeed: '30m/s',
        zoneRadius: '5m',
        zoneHeight: '40m',
        zoneShape: 'cylinder',
        slow: '35%',
      },
    ],
  },

  // ── Black Panther ────────────────────────────────────────────
  {
    id: 'black-panther',
    name: 'Black Panther',
    color: '#715A8B',
    hp: 275,
    role: 'Duelist',
    playstyle: 'Melee',
    type: ['Dive'],
    primary: {
      name: 'Vibranium Claws',
      type: 'Damage',
      dmg: 35,
      interval: '0.44s per hit',
      range: '3m',
      crit: false,
    },
    abilities: [
      {
        name: "Bast's Descent",
        tag: 'Ultimate',
        desc: "Summon Bast to pounce forward, dealing damage and attaching a Vibranium Mark to enemies hit while refreshing Spirit Rend.",
        dmg: 150,
        rangeLength: '22m',
        rangeWidth: '20m',
        rangeHeight: '7m',
        rangeShape: 'cuboid',
        angle: '150°',
        cost: 3300,
        special: '50% DMG reduction during startup',
      },
    ],
  },

  // ── Black Widow ──────────────────────────────────────────────
  {
    id: 'black-widow',
    name: 'Black Widow',
    color: '#68707F',
    hp: 250,
    role: 'Duelist',
    playstyle: ['Ranged', 'Point Blank'],
    type: ['Poke'],
    primary: {
      name: 'Red Room Rifle',
      type: 'Damage',
      dmgScoped: '120 per round',
      rof: '0.83 rps',
      crit: false,
      falloffMode: 'unscoped only',
      maxRange: '80m',
      falloffStart: '10m',
      falloffEnd: '20m',
      falloffMinDmg: '50%',
    },
    abilities: [
      {
        name: 'Edge Dancer',
        desc: 'Spinning kick launches enemy airborne; landing it triggers a grapple zip into a second stunning kick.',
        kickDmg: 35,
        kickRange: '5m',
        flyingKickDmg: 35,
        flyingKickRange: '12m',
        stun: '1s',
        window: '5s',
        cd: '15s',
      },
    ],
  },

  // ── Blade ────────────────────────────────────────────────────
  {
    id: 'blade',
    name: 'Blade',
    color: '#B76661',
    hp: 350,
    role: 'Duelist',
    playstyle: ['Midrange', 'Melee'],
    type: ['Brawl'],
    primary: {
      name: 'Ancestral Sword',
      type: 'Damage',
      dmg: '26 per slash',
      dmgDoubleStrike: '13 per hit',
      interval: '2 strikes/s',
      range: '5m',
      crit: false,
    },
    secondary: {
      name: "Hunter's Shotgun",
      type: 'Damage',
      initialDmg: 45,
      initialRange: '8m',
      initialSpeed: '180m/s',
      shrapnelCount: 11,
      shrapnelDmg: '8 per hit',
      shrapnelSpeed: '150m/s',
      falloffStart: '15m',
      falloffEnd: '30m',
      falloffMinDmg: '50%',
    },
  },

  // ── Captain America ──────────────────────────────────────────
  // Sentinel Strike is a two-mode primary: the melee swing sits in the primary
  // slot (4m reach); the ricocheting shield throw sits in the secondary slot
  // (25m reach). The hero popout's radio selector swaps between them so the
  // sphere of influence updates to match the active mode.
  {
    id: 'captain-america',
    name: 'Captain America',
    color: '#5082B8',
    hp: 575,
    role: 'Vanguard',
    playstyle: 'Melee',
    type: ['Dive', 'Brawl'],
    primary: {
      name: 'Sentinel Strike — Melee',
      type: 'Damage',
      casting: 'Melee',
      dmg: 45,
      range: '4m',
      crit: false,
      intervalHit1: '0.4s',
      intervalHit2: '0.5s',
    },
    secondary: {
      name: 'Sentinel Strike — Shield Throw',
      type: 'Damage',
      casting: 'Single-cast projectile that can ricochet',
      dmg: 45,
      range: '25m',
      projSpeed: '60m/s',
      ricochets: 4,
      ammo: '4 throws',
      crit: false,
      intervalHit1: '0.5s',
      intervalHit2: '0.57s',
    },
    abilities: [
      {
        name: 'Vibranium Energy Saw',
        key: 'E',
        desc: 'Hurl the energy-charged shield to strike enemies in a path.',
        casting: 'Single-cast projectile that can ricochet',
        projSpeed: '80m/s',
        range: '25m',
        ricochets: 3,
        dmg: 'Starts at 70, with a 20% reduction for each ricochet',
        cd: '6s',
      },
    ],
  },

  // ── Cloak & Dagger ───────────────────────────────────────────
  {
    id: 'cloak-and-dagger',
    name: 'Cloak & Dagger',
    color: '#8FA0F9',
    hp: 275,
    role: 'Strategist',
    playstyle: 'Midrange',
    type: ['Brawl'],
    healType: 'HOT',
    primary: {
      name: 'Darkforce Cloak',
      type: 'Damage',
      dmg: '80/s',
      range: '20m',
      ammo: 'Infinite',
      crit: false,
      casting: 'Cylindrical spell field',
      special: 'Auto-targets nearest enemy to crosshair',
    },
  },

  // ── Daredevil ────────────────────────────────────────────────
  {
    id: 'daredevil',
    name: 'Daredevil',
    color: '#DF5E85',
    hp: 300,
    role: 'Duelist',
    playstyle: 'Melee',
    type: ['Dive'],
    primary: {
      name: 'Justice Jab',
      type: 'Damage',
      dmg: 35,
      range: '4.5m',
      special: 'Gain 15 Fury on hit',
    },
    abilities: [
      {
        name: 'Let the Devil Out',
        tag: 'Ultimate',
        desc: 'Embrace the Beast within; enemies in line of sight take ramping damage and Blind. Continuously gain Fury while active.',
        dmg: '50/s, up to 85/s at max',
        range: '15m',
        duration: '8s',
        rampTime: '3s to reach max blind/damage',
        blindRangeStart: '35m',
        blindRangeMin: '10m',
        furyRecovery: '30/s',
        cost: 3400,
      },
      {
        name: 'Radar Sense',
        tag: 'Passive',
        desc: 'Detect enemy movements within a set radius.',
        range: '50m',
      },
    ],
  },

  // ── Deadpool (Strategist) ────────────────────────────────────
  {
    id: 'deadpool-strategist',
    name: 'Deadpool (Strategist)',
    color: '#E05B5E',
    hp: 250,
    role: 'Strategist',
    playstyle: 'Midrange',
    type: ['Brawl'],
    primary: {
      name: 'Dual Desert Eagles (Strategist)',
      type: 'Damage/Healing',
      dmg: '25 per round',
      heal: '45 per round',
      range: '80m',
      rof: '2.5 rps',
      ammo: 30,
    },
  },

  // ── Deadpool (Vanguard) ──────────────────────────────────────
  {
    id: 'deadpool-vanguard',
    name: 'Deadpool (Vanguard)',
    color: '#E05B5E',
    hp: 450,
    role: 'Vanguard',
    playstyle: 'Midrange',
    type: ['Brawl'],
    primary: {
      name: 'Dual Desert Eagles (Vanguard)',
      type: 'Damage',
      dmg: '36 per round',
      rof: '2.5 rps',
      ammo: 30,
      maxRange: '80m',
      falloffStart: '15m',
      falloffEnd: '30m',
      falloffMinDmg: '50%',
    },
  },

  // ── Deadpool (Duelist) ───────────────────────────────────────
  {
    id: 'deadpool-duelist',
    name: 'Deadpool (Duelist)',
    color: '#E05B5E',
    hp: 275,
    role: 'Duelist',
    playstyle: 'Midrange',
    type: ['Brawl'],
    primary: {
      name: 'Dual Desert Eagles (Duelist)',
      type: 'Damage',
      dmg: '38 per hit',
      rof: '2.5 rps',
      ammo: 30,
      maxRange: '80m',
      falloffStart: '18m',
      falloffEnd: '30m',
      falloffMinDmg: '80%',
    },
  },

  // ── Doctor Strange ───────────────────────────────────────────
  {
    id: 'doctor-strange',
    name: 'Doctor Strange',
    color: '#D0716D',
    hp: 575,
    role: 'Vanguard',
    playstyle: 'Midrange',
    type: ['Brawl'],
    primary: {
      name: 'Daggers of Denak',
      type: 'Damage',
      dmg: 16,
      projSpeed: '60m/s',
      rof: '5.56 rps (0.03s interval per 2 rounds)',
      ammo: 10,
      crit: false,
      maxRange: '80m',
      falloffStart: '10m',
      falloffEnd: '20m',
      falloffMinDmg: '80%',
    },
    abilities: [
      {
        name: 'Melee',
        range: '5m',
        special: 'Generates 10 Dark Magic per enemy hit',
      },
      {
        name: 'Eye of Agamotto',
        tag: 'Ultimate',
        desc: "Separate nearby enemies' Souls from their bodies; damage dealt to Souls transfers to physical bodies.",
        dmg: 60,
        range: '10m sphere',
        soulDuration: '3s',
        cost: 3100,
      },
      {
        name: 'Maelstrom of Madness',
        desc: 'Release Dark Magic to deal damage to nearby enemies; damage scales with Dark Magic stored.',
        dmg: '1.3 per Dark Magic point',
        range: '8m sphere',
        cd: '6s',
      },
    ],
  },

  // ── Elsa Bloodstone ──────────────────────────────────────────
  {
    id: 'elsa-bloodstone',
    name: 'Elsa Bloodstone',
    color: '#E5866E',
    hp: 250,
    role: 'Duelist',
    playstyle: 'Midrange',
    type: ['Poke'],
    primary: {
      name: 'Double-Barrel Blaster',
      type: 'Damage',
      dmg: '4.5 per round',
      bulletsPerCast: 10,
      rof: '0.12s between shots, 0.8s between rounds',
      ammo: 8,
      spreadAt10m: '0.13m radius',
      maxRange: '80m',
      falloffStart: '20m',
      falloffEnd: '30m',
      falloffMinDmg: '70%',
    },
  },

  // ── Emma Frost ───────────────────────────────────────────────
  {
    id: 'emma-frost',
    name: 'Emma Frost',
    color: '#63BAE5',
    hp: 600,
    role: 'Vanguard',
    playstyle: ['Midrange', 'Melee'],
    type: ['Poke', 'Brawl'],
    primary: {
      name: 'Telepathic Pulse',
      type: 'Damage',
      casting: 'Channeled',
      ammo: 70,
      ammoConsumption: '10/s',
      range: '18m',
      dmgMin: '70/s (0 energy)',
      dmgMid: '110/s (99 energy)',
      dmgMax: '140/s (full energy)',
      energyGainHero: '12/s',
      energyGainSentience: '18/s',
      energyGainCommon: '5/s',
      energyGainShield: '6/s',
      energyFalloff: 'begins 3s after not hitting, decays 30/s',
    },
  },

  // ── Gambit ───────────────────────────────────────────────────
  {
    id: 'gambit',
    name: 'Gambit',
    color: '#D477B4',
    hp: 250,
    role: 'Strategist',
    playstyle: 'Midrange',
    type: ['Dive', 'Brawl'],
    primary: {
      name: 'Kinetic Cards',
      type: 'Damage/Healing',
      dmg: '20 per card',
      heal: '28 per card',
      cardsPerCast: 3,
      cardSpreadAngle: '2° between side and center cards',
      rof: '0.45s per round',
      ammo: 21,
      projSpeed: '150m/s',
      maxRange: '60m',
      crit: false,
    },
    abilities: [
      {
        name: "Ragin' Royal Flush",
        tag: 'Ultimate',
        desc: "Lock onto an ally; unleash healing Aces that Purify both. Both gain Movement Speed, Jump Boost, enhanced attack damage, and the ally gains Ult Charge Acceleration.",
        cost: 4500,
        range: '40m cone, 110° angle',
        instantHeal: 100,
        hot: '55/s',
        speedBoost: '40%',
        dmgBoost: '25%',
        dmgInterval: '0.5s',
        ultAccel: '20%',
        duration: '8s',
        special: 'Purify and Jump Boost applied to both Gambit and target ally',
      },
    ],
  },

  // ── Groot ────────────────────────────────────────────────────
  {
    id: 'groot',
    name: 'Groot',
    color: '#8EAE72',
    hp: 700,
    role: 'Vanguard',
    playstyle: 'Midrange',
    type: ['Poke', 'Brawl'],
    primary: {
      name: 'Vine Strike',
      type: 'Damage',
      casting: 'Single-cast projectile with delayed impact',
      projSpeed: '120m/s',
      range: '22m',
      interval: '0.7s',
      dmg: 65,
      crit: false,
    },
    abilities: [
      {
        name: 'Furious Flora',
        desc: 'Perform a combo with his arms; the third strike slightly launches the hit enemy airborne.',
        range: 'Hits 1–2: 3m; hit 3: 4m',
        special: 'Third strike launches enemy airborne',
      },
    ],
  },

  // ── Hawkeye ──────────────────────────────────────────────────
  {
    id: 'hawkeye',
    name: 'Hawkeye',
    color: '#AE80CD',
    hp: 250,
    role: 'Duelist',
    playstyle: 'Ranged',
    type: ['Poke'],
    primary: {
      name: 'Piercing Arrow',
      type: 'Damage',
      casting: 'Charged projectile with an arced trajectory',
      chargeSlowRate: '-20%',
      chargeTimeMin: '0.7s',
      projSpeed: '120–180m/s (max at 0.9s charge)',
      dmg: '28–70 (max at 0.9s charge)',
      range: '80m',
      ammo: 'Infinite',
      crit: true,
    },
  },

  // ── Hela ─────────────────────────────────────────────────────
  {
    id: 'hela',
    name: 'Hela',
    color: '#60A3A0',
    hp: 250,
    role: 'Duelist',
    playstyle: 'Ranged',
    type: ['Poke'],
    primary: {
      name: 'Nightsword Thorn',
      type: 'Damage',
      casting: 'Single-cast direct hit',
      dmg: 70,
      maxRange: '80m',
      falloffStart: '18m',
      falloffEnd: '30m',
      falloffMinDmg: '70%',
      rof: '2 rps',
      ammo: 10,
      crit: true,
    },
  },

  // ── Hulk ─────────────────────────────────────────────────────
  {
    id: 'hulk',
    name: 'Hulk',
    color: '#558C6D',
    hp: 650,
    role: 'Vanguard',
    playstyle: 'Melee',
    type: ['Brawl', 'Dive'],
    primary: {
      name: 'Heavy Blow',
      type: 'Damage',
      casting: 'Single-cast Spell Field',
      dmg: 40,
      range: '4.5m',
      interval: '0.467s',
    },
  },

  // ── Human Torch ───────────────────────────────────────────────
  {
    id: 'human-torch',
    name: 'Human Torch',
    color: '#C16961',
    hp: 250,
    role: 'Duelist',
    playstyle: 'Midrange',
    type: ['Poke'],
    primary: {
      name: 'Fire Cluster',
      type: 'Damage',
      casting: 'Burst Projectile',
      charges: 6,
      interval: '0.5s per round',
      projSpeed: '150m/s',
      dmg: '5.5 per round',
      maxRange: '80m',
      falloffStart: '15m',
      falloffEnd: '20m',
      falloffMinDmg: '60%',
      special: 'Instantly recover all charges after 1s of not firing',
    },
  },

  // ── Invisible Woman ───────────────────────────────────────────
  {
    id: 'invisible-woman',
    name: 'Invisible Woman',
    color: '#71C8EC',
    hp: 275,
    role: 'Strategist',
    playstyle: 'Midrange',
    type: ['Brawl', 'Dive'],
    healType: 'Burst Healing',
    primary: {
      name: 'Orb Projection',
      type: 'Damage/Healing',
      casting: 'Single-cast projectile with delayed impact',
      dmg: '30 per hit outbound, 15 per hit returning',
      heal: '45 per hit outbound, 35 per hit returning',
      interval: '0.5s per hit',
      projSpeed: '150m/s',
      range: '35m',
      ammo: 10,
      crit: false,
      special: 'Orbs pierce heroes and return to Invisible Woman after reaching max distance',
    },
  },

  // ── Iron Fist ─────────────────────────────────────────────────
  {
    id: 'iron-fist',
    name: 'Iron Fist',
    color: '#429E9A',
    hp: 300,
    role: 'Duelist',
    playstyle: 'Melee',
    type: ['Dive', 'Brawl'],
    primary: {
      name: 'Jeet Kune Do',
      type: 'Damage',
      casting: 'Melee',
      dmg: 'Hits 1–4: 35 each; hit 5: 55',
      range: '3m',
      interval: 'Hits 1–4: 0.45s apart; hit 5: 0.67s from hit 4',
      pullInRange: '6m',
      special: "Each hit reduces Dragon's Defense cooldown by 1s",
    },
  },

  // ── Iron Man ──────────────────────────────────────────────────
  {
    id: 'iron-man',
    name: 'Iron Man',
    color: '#DC787C',
    hp: 250,
    role: 'Duelist',
    playstyle: 'Midrange',
    type: ['Poke'],
    primary: {
      name: 'Unibeam',
      type: 'Damage',
      casting: 'Channeled',
      dmg: '140/s',
      range: '25m',
      ammo: 100,
      ammoConsumption: '10/s',
      crit: false,
      special: 'Shares ammo pool with Repulsor Blast',
    },
  },

  // ── Jeff the Shark ────────────────────────────────────────────
  {
    id: 'jeff-the-shark',
    name: 'Jeff the Shark',
    color: '#6887AB',
    hp: 250,
    role: 'Strategist',
    playstyle: 'Ranged',
    type: ['Brawl', 'Poke'],
    healType: 'HOT',
    primary: {
      name: 'Joyful Splash',
      type: 'Damage/Healing',
      casting: 'Rapid-fire delayed projectile',
      heal: '130/s',
      dmg: '70/s',
      maxRange: '80m',
      falloffStart: '15m',
      falloffEnd: '30m',
      falloffMinDmg: '65%',
      rof: '20 rps',
      projSpeed: '100m/s',
      ammo: 100,
    },
  },

  // ── Loki ──────────────────────────────────────────────────────
  // Per v0.026 author decision: Loki's primary publishes maxRange:'80m' and
  // the visualiser ignores the in-game 3m-sphere AOE + 0.5–2.5m falloff. The
  // unmodelled data is preserved in `dataOnly` for archival/reference only.
  {
    id: 'loki',
    name: 'Loki',
    color: '#6FA087',
    hp: 275,
    role: 'Strategist',
    playstyle: 'Ranged',
    type: ['Brawl'],
    healType: 'Burst Healing',
    primary: {
      name: 'Mystical Missile',
      type: 'Damage/Healing',
      casting: 'Projectile with delayed impact, generates a spell field',
      dmg: '25 per cast (spell field only; projectile deals no damage)',
      maxRange: '80m',
      healAoE: '40 per hit',
      healDirect: '10 per hit',
      rof: '1.75 rps',
      projSpeed: '100m/s',
      ammo: 10,
      crit: false,
      // Preserved but not rendered — the 3m-sphere AOE and the 0.5–2.5m
      // falloff window are non-standard and don't fit the gradient model.
      dataOnly: {
        range: '3m sphere',
        falloffStart: '0.5m',
        falloffEnd: '2.5m',
        falloffMinDmg: '80%',
      },
    },
    abilities: [
      {
        name: 'Doppelganger',
        key: 'E',
        desc: "Project an Illusion that can cast some of Loki's abilities at a selected location.",
        casting: 'Targeted',
        range: '30m',
        cd: '2 charges @ 12s each',
        special: 'Project an Illusion at a selected location',
      },
    ],
  },

  // ── Luna Snow ─────────────────────────────────────────────────
  {
    id: 'luna-snow',
    name: 'Luna Snow',
    color: '#43A0D1',
    hp: 275,
    role: 'Strategist',
    playstyle: 'Ranged',
    type: ['Dive'],
    healType: 'Burst Healing',
    primary: {
      name: 'Light & Dark Ice',
      type: 'Damage/Healing',
      casting: 'Triple-shot, instant hit',
      dmg: '24 per round (72 per burst)',
      maxRange: '80m',
      falloffStart: '20m',
      falloffEnd: '40m',
      falloffMinDmg: '70%',
      heal: '24 per round (72 per burst)',
      interval: '0.5s per burst; 0.05s between rounds 1–2',
      ammo: 30,
      crit: true,
    },
    abilities: [
      {
        name: 'Ice Arts',
        desc: 'Fire ice shards for a short duration, damaging enemies or healing allies while restoring own Health. Replaces Light & Dark Ice while active.',
        dmg: '50 per round',
        heal: '75 per round',
        range: '1m radius × 40m cylinder',
        rof: '1.43 rps',
        duration: '6s',
      },
    ],
  },

  // ── Magik ─────────────────────────────────────────────────────
  {
    id: 'magik',
    name: 'Magik',
    color: '#9B7879',
    hp: 250,
    role: 'Duelist',
    playstyle: 'Melee',
    type: ['Dive', 'Brawl'],
    primary: {
      name: 'Soulsword',
      type: 'Damage',
      casting: 'Melee',
      dmg: 75,
      range: '6.5m',
      // Melee falloff: maxRange is anchored to falloffEnd (6.5m) so the
      // gradient stops at the sword's reach instead of running out to 80m.
      maxRange: '6.5m',
      falloffStart: '4.5m',
      falloffEnd: '6.5m',
      falloffMinDmg: '50%',
      interval: '0.83s per hit',
    },
    abilities: [
      {
        name: 'Umbral Incursion',
        desc: 'Dash forward and launch enemies airborne.',
        dmg: 85,
        range: '16m',
        cd: '8s',
        special: 'Average dash speed 46m/s',
      },
    ],
  },

  // ── Magneto ───────────────────────────────────────────────────
  {
    id: 'magneto',
    name: 'Magneto',
    color: '#6B878F',
    hp: 650,
    role: 'Vanguard',
    playstyle: 'Ranged',
    type: ['Poke'],
    primary: {
      name: 'Iron Volley',
      type: 'Damage',
      casting: 'Projectile with delayed impact, generates a spell field',
      dmgProj: 40,
      // Per v0.026 author decision: visualiser uses a clean 25m maxRange and
      // ignores the in-game on-impact explosion. The original expansion data
      // is preserved in `dataOnly` for reference.
      maxRange: '25m',
      projSpeed: '80m/s',
      charges: 10,
      interval: '0.8s',
      dataOnly: {
        dmgField: '40 at center, 50% at 3m radius',
        range: '1m sphere on impact, expanding to 3m sphere at max distance (25m)',
      },
    },
  },

  // ── Mantis ────────────────────────────────────────────────────
  {
    id: 'mantis',
    name: 'Mantis',
    color: '#849D82',
    hp: 250,
    role: 'Strategist',
    playstyle: 'Ranged',
    type: ['Brawl', 'Dive', 'Poke'],
    healType: 'HOT',
    primary: {
      name: 'Life Energy Blast',
      type: 'Damage',
      casting: 'Single-cast projectile with delayed impact',
      dmg: '55 per round',
      projSpeed: '150m/s',
      range: '80m',
      rof: '2.5 rps',
      ammo: 15,
      crit: true,
      special: 'Critical hit generates 1 Life Orb',
    },
  },

  // ── Mister Fantastic ─────────────────────────────────────────
  {
    id: 'mister-fantastic',
    name: 'Mister Fantastic',
    color: '#57D6E9',
    hp: 375,
    role: 'Duelist',
    playstyle: 'Midrange',
    type: ['Brawl'],
    primary: {
      name: 'Stretch Punch',
      type: 'Damage',
      casting: 'Straight Spell Field',
      dmg: 65,
      range: '15m',
      interval: '1.1s per hit',
      ammo: 'Infinite',
      crit: false,
      elasticityPerHit: 8,
      special: 'Can hit multiple targets simultaneously',
    },
    abilities: [
      {
        name: 'Elastic Strength',
        tag: 'Passive',
        desc: 'Abilities generate Elasticity, boosting attack power. At 100 Elasticity, enter Inflated state: increased damage and range, movement boost, and access to Reflexive Rubber.',
        elasticityMax: 100,
        inflatedDuration: '6s',
        inflatedDmg: 80,
        inflatedRange: '8m',
        inflatedInterval: '0.92s per hit',
        inflatedBonusHp: 350,
        inflatedHeal: '350 one-time',
        inflatedSpeedBoost: '20%',
      },
    ],
  },

  // ── Moon Knight ───────────────────────────────────────────────
  {
    id: 'moon-knight',
    name: 'Moon Knight',
    color: '#7B96AA',
    hp: 275,
    role: 'Duelist',
    playstyle: 'Ranged',
    type: ['Poke'],
    primary: {
      name: 'Crescent Dart',
      type: 'Damage',
      casting: 'Triple shot, straight trajectory',
      projSpeed: '150m/s',
      interval: '0.05s between shots; 0.57s between bursts',
      dmg: '25 per round',
      maxRange: '80m',
      falloffStart: '30m',
      falloffEnd: '50m',
      falloffMinDmg: '50%',
      bounceRange: '7m',
      bouncesMax: 3,
      dmgFalloffPerBounce: '-20%',
      ammo: 30,
      crit: true,
    },
  },

  // ── Namor ─────────────────────────────────────────────────────
  {
    id: 'namor',
    name: 'Namor',
    color: '#58ACA3',
    hp: 275,
    role: 'Duelist',
    playstyle: 'Ranged',
    type: ['Poke'],
    primary: {
      name: 'Trident of Neptune',
      type: 'Damage',
      casting: 'Projectile with an arced trajectory',
      dmg: 75,
      projSpeed: '150m/s',
      range: '80m',
      rof: '1.09 rps',
      ammo: 'Infinite',
      crit: true,
      dominionChargePerHit: 0.084,
      special: 'Hits reduce Aquatic Dominion cooldown; crits trigger Monstro Spawn berserk (increased Attack Speed)',
    },
  },

  // ── Peni Parker ───────────────────────────────────────────────
  {
    id: 'peni-parker',
    name: 'Peni Parker',
    color: '#DD6E61',
    hp: 650,
    role: 'Vanguard',
    playstyle: 'Midrange',
    type: ['Poke'],
    primary: {
      name: 'Cyber-Web Cluster',
      type: 'Damage',
      casting: 'Rapid-fire delayed projectile with spell field',
      projSpeed: '150m/s',
      // Per v0.026 author decision: treat Peni's primary as a no-range hero.
      // The in-game on-impact 1.5m-sphere is preserved in `dataOnly` only.
      maxRange: '80m',
      rof: '3.33 rps',
      dmgProj: 15,
      dmgField: 15,
      crit: true,
      special: '20% slowdown on release',
      dataOnly: {
        range: '1.5m sphere',
      },
    },
  },

  // ── Phoenix ───────────────────────────────────────────────────
  {
    id: 'phoenix',
    name: 'Phoenix',
    color: '#D8756E',
    hp: 250,
    role: 'Duelist',
    playstyle: 'Midrange',
    type: ['Poke'],
    primary: {
      name: 'Cosmic Flames',
      type: 'Damage',
      dmg: 50,
      maxRange: '80m',
      falloffStart: '10m',
      falloffEnd: '30m',
      falloffMinDmg: '75%',
      interval: '0.435s per round',
      dmgExplosionDirect: 40,
      dmgExplosionRange: 12,
      rangeExplosion: '4m sphere',
      healSelf: '10/s for 4s',
      special: 'Applies 1 Spark per hit (crits: 2); at 3 Sparks triggers explosion with Spark AoE and self HOT; explosion Sparks briefly cannot stack',
    },
  },

  // ── Psylocke ──────────────────────────────────────────────────
  {
    id: 'psylocke',
    name: 'Psylocke',
    color: '#A383BC',
    hp: 250,
    role: 'Duelist',
    playstyle: 'Midrange',
    type: ['Poke', 'Brawl'],
    primary: {
      name: 'Psionic Crossbow',
      type: 'Damage',
      casting: 'Double projectile with spread',
      dmg: '12 per round',
      maxRange: '80m',
      falloffStart: '15m',
      falloffEnd: '30m',
      falloffMinDmg: '70%',
      bulletsPerCast: 4,
      spreadRadius: '0.2m at 10m',
      interval: '0.2s between shots; 0.6s between bursts',
      ammo: 16,
      crit: true,
      special: 'Hits reduce cooldowns of all abilities',
    },
  },

  // ── Rocket Raccoon ────────────────────────────────────────────
  {
    id: 'rocket-raccoon',
    name: 'Rocket Raccoon',
    color: '#D48267',
    hp: 250,
    role: 'Strategist',
    playstyle: ['Ranged', 'Point Blank'],
    type: ['Brawl', 'Poke'],
    healType: 'HOT',
    primary: {
      name: 'Repair Mode',
      type: 'Healing',
      casting: 'Projectile with delayed impact, generates a spell field',
      healAlly: '50/s',
      healAllyInstant: 55,
      healSelf: '30/s',
      projSpeed: '80m/s',
      // Per v0.026 author decision: treat Rocket as a no-range hero. The in-game
      // 5m-sphere on-impact data is preserved in `dataOnly` only.
      maxRange: '80m',
      rof: '2 rps',
      ammo: 8,
      duration: '5s',
      special: 'Bounces off surfaces (max 10 bounces); slows to 7m/s near injured allies',
      dataOnly: {
        range: '5m sphere',
      },
    },
  },

  // ── Rogue ─────────────────────────────────────────────────────
  {
    id: 'rogue',
    name: 'Rogue',
    color: '#D4C056',
    hp: 675,
    role: 'Vanguard',
    playstyle: 'Melee',
    type: ['Brawl'],
    primary: {
      name: 'Power Surge Punch',
      type: 'Damage',
      casting: 'Melee',
      dmg: 'Hits 1–2: 35 each; hit 3: 45',
      range: '4.5m',
      interval: 'Hits 1–2: 0.33s/hit; hit 3: 0.73s/hit',
    },
    abilities: [
      {
        name: 'Fatal Attraction',
        desc: 'Dash forward launching enemies hit, then release a Chronovium burst dealing continuous damage. After a delay, energy retracts, pulling all enemies in.',
        dashRange: '10m',
        dmgDash: 30,
        range: '8m radius × 3m cylinder (expands to full radius after 0.8s)',
        dmg: '40/s',
        dmgRetract: 30,
        cd: '14s',
        special: 'Dash launches enemies hit',
      },
    ],
  },

  // ── Scarlet Witch ─────────────────────────────────────────────
  {
    id: 'scarlet-witch',
    name: 'Scarlet Witch',
    color: '#D45D70',
    hp: 250,
    role: 'Duelist',
    playstyle: 'Midrange',
    type: ['Brawl'],
    primary: {
      name: 'Chaos Control',
      type: 'Damage',
      casting: 'Cylindrical Spell Field',
      range: '3m radius × 20m cylinder',
      // Per v0.026 author decision: maxRange anchored at falloffEnd (20m) so
      // the gradient terminates at the cylinder's tip rather than extending
      // out to 80m. Cylindrical shape itself is preserved as the `range` text.
      maxRange: '20m',
      interval: '0.1s per hit',
      dmg: '8.5 per hit',
      falloffStart: '10m',
      falloffEnd: '20m',
      falloffMinDmg: '90%',
      ammo: 'Infinite',
      special: 'Each hit recharges Chthonian Burst by 0.15',
    },
    abilities: [
      {
        name: 'Reality Erasure',
        tag: 'Ultimate',
        desc: 'Enter free-flight while charging energy; release to deal massive damage and pull nearby enemies in.',
        range: '15m sphere',
        dmg: 9999,
        chargeTime: '4s',
        slowSelf: '-25% (onset at 1.5s, max by 3.5s)',
        bonusHpSelf: 100,
        cost: 3400,
        special: 'Pulls enemies within 15m at up to 3m/s during charge',
      },
    ],
  },

  // ── Spider-Man ────────────────────────────────────────────────
  // Spider-Power is a two-mode primary: standard punches live in the primary
  // slot (3m), the flying-kick finisher lives in the secondary slot (4m). The
  // popout's radio selector swaps between them.
  {
    id: 'spider-man',
    name: 'Spider-Man',
    color: '#DA8285',
    hp: 250,
    role: 'Duelist',
    playstyle: 'Melee',
    type: ['Dive'],
    primary: {
      name: 'Spider-Power — Punches',
      type: 'Damage',
      casting: 'Melee',
      dmg: 25,
      range: '3m',
      interval: '0.37s per hit',
      special: 'After 2 consecutive punches the next attack becomes a flying kick.',
    },
    secondary: {
      name: 'Spider-Power — Flying Kick',
      type: 'Damage',
      casting: 'Melee',
      dmg: 40,
      range: '4m',
      interval: '0.82s per hit',
      special: 'Deals extra damage to Spider-Tracer-tagged enemies.',
    },
    abilities: [
      {
        name: 'Spectacular Spin',
        tag: 'Ultimate',
        desc: 'Launch Web-Clusters all around to damage and slow enemies within range.',
        casting: 'Spherical Spell Field',
        range: '8m sphere',
        duration: '2.4s',
        interval: '0.08s per hit',
        dmg: '13.6 per hit',
        bonusHpSelf: 250,
        slowPerHit: '-3%',
      },
      {
        name: 'Get Over Here!',
        desc: 'Shoot webbing to reel in the hit enemy. If they carry a Spider-Tracer, Spider-Man is pulled to them instead and performs a flying kick.',
        casting: 'Projectile, straight trajectory',
        projSpeed: '80m/s',
        range: '20m',
        dmgProj: 25,
        kickDist: '24m',
        dmgKick: 55,
        cd: '8s',
      },
    ],
  },

  // ── Squirrel Girl ─────────────────────────────────────────────
  {
    id: 'squirrel-girl',
    name: 'Squirrel Girl',
    color: '#DFA25D',
    hp: 275,
    role: 'Duelist',
    playstyle: 'Ranged',
    type: ['Poke'],
    primary: {
      name: 'Burst Acorn',
      type: 'Damage',
      casting: 'Arced projectile, generates spell field on impact',
      projSpeed: '80m/s',
      // Per v0.026 author decision: treat Squirrel Girl as a no-range hero.
      // The in-game 3m-sphere explosion + 0–3m internal falloff is preserved
      // in `dataOnly` for reference but never reaches the renderer.
      maxRange: '80m',
      dmg: 110,
      rof: '1.49 rps',
      ammo: 12,
      crit: false,
      dataOnly: {
        range: '3m sphere',
        falloffStart: '0m',
        falloffEnd: '3m',
        falloffMinDmg: '70%',
      },
    },
  },

  // ── Star-Lord ─────────────────────────────────────────────────
  {
    id: 'star-lord',
    name: 'Star-Lord',
    color: '#72A3E1',
    hp: 250,
    role: 'Duelist',
    playstyle: 'Midrange',
    type: ['Brawl'],
    primary: {
      name: 'Element Guns',
      type: 'Damage',
      casting: 'Rapid-fire with spread',
      dmg: '6.5 per round',
      maxRange: '80m',
      falloffStart: '10m',
      falloffEnd: '25m',
      falloffMinDmg: '65%',
      spreadRadius: '0.075m; 0.15m after 2 shots; 0.24m after 5 shots',
      rof: '40 rps',
      ammo: 40,
      crit: true,
    },
    abilities: [
      {
        name: 'Galactic Legend',
        tag: 'Ultimate',
        desc: 'Enter free-flight and lock onto enemies in sight, firing at them continuously.',
        casting: 'Rapid-fire projectile',
        dmg: '6.5 per round',
        falloffStart: '25m',
        falloffEnd: '40m',
        falloffMinDmg: '75%',
        rof: '40 rps',
        ammo: 40,
        duration: '8s',
      },
      {
        name: 'Blaster Barrage',
        desc: 'Fire a frenzy of shots, causing damage to enemies within range.',
        casting: 'Spherical Spell Field',
        range: '8m sphere',
        duration: '3s',
        interval: '0.1s per hit',
        dmg: '7.5 per hit',
        falloffStart: '4m',
        falloffEnd: '8m',
        falloffMinDmg: '80%',
        cd: '8s',
      },
    ],
  },

  // ── Storm ─────────────────────────────────────────────────────
  {
    id: 'storm',
    name: 'Storm',
    color: '#5C6887',
    hp: 250,
    role: 'Duelist',
    playstyle: 'Ranged',
    type: ['Poke'],
    primary: {
      name: 'Wind Blade',
      type: 'Damage',
      desc: 'Launch forward-piercing Wind Blades.',
      casting: 'Projectile that fires in a straight trajectory',
      projSpeed: '150m/s',
      dmg: '55 per round',
      maxRange: '80m',
      falloffStart: '15m',
      falloffEnd: '30m',
      falloffMinDmg: '60%',
      rof: '2 rps',
      ammo: 12,
      crit: false,
      special: 'Wind Blade pierces through enemies',
    },
    abilities: [
      {
        name: 'Weather Control',
        desc: 'Toggle between Tornado and Thunder aura modes to empower self and nearby allies within 15m.',
        range: '15m sphere',
        tornadoSpeedBoostSelf: '16%',
        tornadoSpeedBoostAlly: '8%',
        tornadoSpecial: 'Wind Blade and Bolt Rush hits grant Bonus HP (25% dmg conv., max 75)',
        thunderDmgBoostSelf: '12%',
        thunderDmgBoostAlly: '8%',
        thunderSpecial: 'Wind Blade hits reduce Bolt Rush CD by 0.5s; Bolt Rush radius 1m → 1.5m',
      },
    ],
  },

  // ── The Punisher ──────────────────────────────────────────────
  {
    id: 'the-punisher',
    name: 'The Punisher',
    color: '#596A79',
    hp: 300,
    role: 'Duelist',
    playstyle: ['Ranged', 'Point Blank'],
    type: ['Poke'],
    primary: {
      name: 'Adjudication',
      type: 'Damage',
      casting: 'Rapid-fire projectile',
      dmg: '20 per round',
      maxRange: '80m',
      falloffStart: '20m',
      falloffEnd: '40m',
      falloffMinDmg: '85%',
      spreadRadius: '0.075m at 10m',
      rof: '10 rps',
      ammo: 40,
      crit: true,
    },
  },

  // ── The Thing ─────────────────────────────────────────────────
  {
    id: 'the-thing',
    name: 'The Thing',
    color: '#DAAF7B',
    hp: 700,
    role: 'Vanguard',
    playstyle: 'Melee',
    type: ['Brawl'],
    primary: {
      name: 'Rocky Jab',
      type: 'Damage',
      casting: 'Single-cast Spell Field',
      dmg: '40 per hit',
      hitsPerCast: 2,
      range: '4m',
      interval: '0.33s between hits; 1s between sets',
    },
    secondary: {
      name: 'Stone Haymaker',
      type: 'Damage',
      casting: 'Single-cast Spell Field',
      dmg: '55 + 10% of enemy max HP',
      range: '8m',
      special: 'Move forward 3m while punching; gain Bonus HP equal to damage dealt (max 100); knocks down flying enemies',
    },
    abilities: [
      {
        name: 'Yancy Street Charge',
        desc: 'Continuously charge forward launching enemies, then slam the ground and leave an immobilization zone at final position.',
        speedBoost: '100%',
        duration: '5s',
        dmg: 'Charge: 30; ground slam: 20; immobilization zone: 15/s',
        range: 'Ground slam: 8m × 2.5m cylinder; immobilization zone: 8m × 4m cylinder',
        cd: '10s',
        bonusHpSelf: 200,
        special: 'Launches enemies; zone prevents mobility abilities',
      },
    ],
  },

  // ── Thor ──────────────────────────────────────────────────────
  {
    id: 'thor',
    name: 'Thor',
    color: '#6B7EB8',
    hp: 600,
    role: 'Vanguard',
    playstyle: 'Melee',
    type: ['Brawl'],
    primary: {
      name: 'Mjolnir Bash',
      type: 'Damage',
      casting: 'Single-cast Spell Field',
      dmg: 45,
      range: '4m',
      interval: '0.6s',
      special: 'When Awakened, launches lightning arc waves',
    },
    abilities: [
      {
        name: 'Lightning Realm',
        desc: 'Summon a persistent lightning field; restores 1 Thorforce per enemy inside; enemies crossing the boundary are Slowed and grounded.',
        casting: 'Persistent Spell Field',
        range: '5m sphere',
        duration: '4s',
        dmg: '40 on boundary crossing',
        cd: '12s',
        special: 'Boundary crossers: 30% slow, aerial abilities restricted for 2s',
      },
      {
        name: 'God of Thunder',
        tag: 'Ultimate',
        desc: 'Soar upward then smite the ground, dealing damage in a sustained cylinder then a massive one-time sphere on impact. Stuns surrounding enemies on landing.',
        casting: 'Persistent spell field, then one-time spell field on expiration',
        range: 'Sustained: 8m × 20m cylinder; one-time: 8m sphere',
        height: '9m',
        duration: '1.5s',
        dmg: 'Sustained: 40 (0.5s); one-time: 220',
        stun: '1s',
        cost: 3100,
      },
    ],
  },

  // ── Ultron ────────────────────────────────────────────────────
  {
    id: 'ultron',
    name: 'Ultron',
    color: '#848FB0',
    hp: 250,
    role: 'Strategist',
    playstyle: 'Ranged',
    type: ['Poke'],
    primary: {
      name: 'Encephalo-Ray',
      type: 'Damage',
      casting: 'Rapid beam burst, then single-cast cylindrical spell field',
      dmgBeam: '12 per hit (6 hits in 0.5s)',
      dmgField: '75 per hit',
      maxRange: '80m',
      falloffStart: '20m',
      falloffEnd: '30m',
      falloffMinDmg: '75%',
      interval: '1.58s per round',
      ammo: 6,
    },
  },

  // ── Venom ─────────────────────────────────────────────────────
  {
    id: 'venom',
    name: 'Venom',
    color: '#484F5D',
    hp: 675,
    role: 'Vanguard',
    playstyle: 'Point Blank',
    type: ['Dive'],
    primary: {
      name: 'Dark Predation',
      type: 'Damage',
      casting: 'Quad-cast delayed spell field',
      range: '15m',
      interval: '0.9s per set; 0.1s between tendrils',
      dmg: 20,
      crit: true,
    },
    abilities: [
      {
        name: 'Feast of the Abyss',
        tag: 'Ultimate',
        desc: 'Burrow underground for free movement, then surface to devour enemies above, dealing % health damage and generating Bonus Health. Devoured enemies suffer Reduced Healing.',
        casting: 'Single-cast spell field surrounding caster',
        speedBoost: '80%',
        range: '7m sphere',
        duration: '4s',
        dmg: '50% of target current HP + 50 flat',
        bonusHpConversion: '130% of damage dealt',
        healReduction: '30%',
        healReductionDuration: '4s',
        cost: 2500,
      },
    ],
  },

  // ── White Fox ─────────────────────────────────────────────────
  {
    id: 'white-fox',
    name: 'White Fox',
    color: '#6FC5D2',
    hp: 275,
    role: 'Strategist',
    playstyle: ['Midrange', 'Melee'],
    type: ['Dive'],
    primary: {
      name: 'Yeowoo Guseul',
      type: 'Damage/Healing',
      // Per v0.026 author decision: only the direct-fire range drives the SOI.
      // The bounce-range data is kept below for reference but is not used.
      range: '35m',
      projSpeedDirect: '120m/s',
      projSpeedBounce: '80m/s',
      rangeDirect: '35m',
      rangeBounce: '6m',
      dmgDirect: '40 per round',
      dmgBounce: '25 per round',
      healDirect: '50 per round',
      healBounce: '35 per round',
      interval: '0.45s per round',
      special: 'Bounces off terrain and heroes, then homes in on nearby heroes',
    },
    secondary: {
      name: 'Claw Strike',
      type: 'Damage',
      casting: 'Melee',
      dmg: 35,
      range: '4m',
      interval: '0.45s per use',
      special: 'Available while Awakened',
    },
  },

  // ── Winter Soldier ────────────────────────────────────────────
  {
    id: 'winter-soldier',
    name: 'Winter Soldier',
    color: '#788854',
    hp: 275,
    role: 'Duelist',
    playstyle: 'Midrange',
    type: ['Brawl'],
    primary: {
      name: 'Roterstern',
      type: 'Damage',
      casting: 'Straight-line projectile, generates spell field on impact',
      projSpeed: '180m/s',
      dmgProj: 80,
      // Standard ranged-with-falloff treatment — the on-impact cone field
      // (rangeField/dmgField) is preserved as data only.
      maxRange: '80m',
      falloffStart: '20m',
      falloffEnd: '40m',
      falloffMinDmg: '70%',
      rangeField: '5m radius cone, 90° angle',
      dmgField: 45,
      rof: '2.5 rps',
    },
  },

  // ── Wolverine ─────────────────────────────────────────────────
  {
    id: 'wolverine',
    name: 'Wolverine',
    color: '#C7AF5C',
    hp: 350,
    role: 'Duelist',
    playstyle: 'Melee',
    type: ['Brawl'],
    primary: {
      name: 'Savage Claw',
      type: 'Damage',
      desc: 'Slash with Adamantium claws for a Claw Strike. Unleashing Feral Leap enhances it to Berserk Claw Strike for a brief period.',
      casting: 'Melee',
      dmg: '15 per strike',
      percentageDmg: "1.5% of target's Max HP per strike, +0.057% per Rage point",
      range: '3.5m',
      interval: 'Hits 1–3: 0.27s/hit; hit 4: 0.84s from hit 3',
    },
  },

];

// Look up a hero entry by id, returning a fully-defaulted clone.
// Missing fields are filled from HERO_DEFAULTS so callers never
// have to special-case a sparse roster entry.
window.heroById = function heroById(id) {
  const found = (window.HEROES || []).find(h => h.id === id);
  if (!found) return null;
  return Object.assign({}, window.HERO_DEFAULTS, found);
};

// Return the roster sorted A→Z by display name (case-insensitive).
// Used to populate the Add Hero dropdown.
window.rosterAlphabetised = function rosterAlphabetised() {
  return (window.HEROES || []).slice().sort((a, b) =>
    String(a.name).toLowerCase().localeCompare(String(b.name).toLowerCase())
  );
};
