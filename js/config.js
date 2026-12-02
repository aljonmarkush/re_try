// ============================================================================
// 3. REBALANCED WARRIOR CLASSES (150-175 HP, 2 SOUL HEARTS)
// ============================================================================
const WARRIOR_CLASSES = [
  {
    id: 'vanguard',
    badge: 'W1',
    name: 'Aethelgard Vanguard',
    desc: 'Balanced steel-forged warrior with 150 HP, reliable reach, and 2 Soul Hearts.',
    capeColor: '#f59e0b',
    slashColor: 'rgba(251, 191, 36, 0.85)',
    tintFilter: 'none',
    speedMult: 1.0,
    dmgMult: 1.0,
    maxHp: 150
  },
  {
    id: 'crimson',
    badge: 'W2',
    name: 'Crimson Berserker',
    desc: 'Fierce scarlet war-cloak. Deals +15% sword damage but starts with 140 HP.',
    capeColor: '#dc2626',
    slashColor: 'rgba(239, 68, 68, 0.9)',
    tintFilter: 'hue-rotate(-25deg) saturate(1.35)',
    speedMult: 1.03,
    dmgMult: 1.15,
    maxHp: 140
  },
  {
    id: 'emerald',
    badge: 'W3',
    name: 'Sylvan Ranger',
    desc: 'Cloaked in High Forest emerald. +10% movement agility and faster dash recovery.',
    capeColor: '#10b981',
    slashColor: 'rgba(52, 211, 153, 0.9)',
    tintFilter: 'hue-rotate(85deg) saturate(1.25)',
    speedMult: 1.10,
    dmgMult: 1.0,
    maxHp: 150
  },
  {
    id: 'phantom',
    badge: 'W4',
    name: 'Astral Knight',
    desc: 'Tempered in twilight cobalt armor. Grants 175 Max HP and arcane blade trails.',
    capeColor: '#6366f1',
    slashColor: 'rgba(56, 189, 248, 0.92)',
    tintFilter: 'hue-rotate(190deg) saturate(1.3)',
    speedMult: 0.97,
    dmgMult: 1.05,
    maxHp: 175
  }
];

function drawSpriteFrame(ctx, img, totalFrames, frameIndex, x, y, drawW, drawH, flipX = false, filterStr = 'none') {
  if (!img || !img.complete || img.naturalWidth === 0) return false;
  const fw = img.naturalWidth / totalFrames;
  const fh = img.naturalHeight;
  const safeFrame = Math.floor(frameIndex) % totalFrames;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x + drawW / 2, y + drawH / 2);
  if (flipX) ctx.scale(-1, 1);
  if (filterStr && filterStr !== 'none') ctx.filter = filterStr;

  ctx.drawImage(
    img,
    safeFrame * fw, 0, fw, fh,
    -drawW / 2, -drawH / 2, drawW, drawH
  );
  ctx.restore();
  return true;
}

// ============================================================================
// 5. EXPANDED 7-ISLAND WORLD & 8-WAVE CAMPAIGN (ACT I + ACT II BLOOD MOON TWIST)
// ============================================================================
const WORLD_WIDTH = 10400;
const GROUND_Y = 590;

const WORLD_AREAS = [
  { id: 1, name: 'AREA 1: EMERALD GRASSLAND',      startX: 0,    endX: 1450,  skyTop: '#38bdf8', skyBot: '#bae6fd', groundColor: '#15803d', dirtColor: '#451a03' },
  { id: 2, name: 'AREA 2: WHISPERING HIGH FOREST',  startX: 1450, endX: 2950,  skyTop: '#0284c7', skyBot: '#7dd3fc', groundColor: '#166534', dirtColor: '#3f2e21' },
  { id: 3, name: 'AREA 3: CRAGGY ROCKY HILLS',     startX: 2950, endX: 4500,  skyTop: '#475569', skyBot: '#94a3b8', groundColor: '#4d7c0f', dirtColor: '#334155' },
  { id: 4, name: 'AREA 4: SHADOW MINE PASS',       startX: 4500, endX: 6000,  skyTop: '#1e1b4b', skyBot: '#4338ca', groundColor: '#374151', dirtColor: '#1f2937' },
  { id: 5, name: 'AREA 5: HOGZILLA GATEWAY ARENA', startX: 6000, endX: 7380,  skyTop: '#450a0a', skyBot: '#991b1b', groundColor: '#7f1d1d', dirtColor: '#27272a' },
  { id: 6, name: 'AREA 6: BLOOD MOON OUTLANDS',    startX: 7380, endX: 8850,  skyTop: '#3b0764', skyBot: '#9f1239', groundColor: '#881337', dirtColor: '#18181b' },
  { id: 7, name: 'AREA 7: EMPEROR MALAKOR SANCTUM',startX: 8850, endX: 10400, skyTop: '#090d16', skyBot: '#7f1d1d', groundColor: '#991b1b', dirtColor: '#09090b' }
];

// 8 Progressive Waves with Elite Enemy Variants & Two Bosses
const WAVE_CONFIG = [
  {
    wave: 1, triggerX: 350, lockMaxX: 1420,
    label: 'Wave 1: Grassland Boar Pack',
    spawns: [{ type: 'boar', count: 3 }, { type: 'bee', count: 1 }]
  },
  {
    wave: 2, triggerX: 1650, lockMaxX: 2920,
    label: 'Wave 2: High Forest Ambush',
    spawns: [{ type: 'boar', count: 2 }, { type: 'dire_boar', count: 1 }, { type: 'bee', count: 2 }]
  },
  {
    wave: 3, triggerX: 3150, lockMaxX: 4450,
    label: 'Wave 3: Rocky Outcrop & Venom Hornet',
    spawns: [{ type: 'dire_boar', count: 2 }, { type: 'snail', count: 2 }, { type: 'hornet', count: 1 }]
  },
  {
    wave: 4, triggerX: 4700, lockMaxX: 5950,
    label: 'Wave 4: Shadow Mine Magma Guard',
    spawns: [{ type: 'dire_boar', count: 2 }, { type: 'magma_snail', count: 2 }, { type: 'hornet', count: 2 }]
  },
  {
    wave: 5, triggerX: 6180, lockMaxX: 7340,
    label: 'Wave 5: Gatekeeper Boss — Hogzilla!',
    spawns: [{ type: 'boar', count: 2 }, { type: 'snail', count: 1 }],
    bossTier: 1
  },
  {
    wave: 6, triggerX: 7550, lockMaxX: 8820,
    label: 'Wave 6: Blood Moon Elite Pack',
    spawns: [{ type: 'dire_boar', count: 3 }, { type: 'hornet', count: 2 }, { type: 'magma_snail', count: 1 }]
  },
  {
    wave: 7, triggerX: 8980, lockMaxX: 9550,
    label: 'Wave 7: Emperor’s Royal Praetorians',
    spawns: [{ type: 'dire_boar', count: 2 }, { type: 'magma_snail', count: 2 }, { type: 'hornet', count: 2 }]
  },
  {
    wave: 8, triggerX: 9600, lockMaxX: 10350,
    label: 'FINAL WAVE 8: EMPEROR MALAKOR!',
    spawns: [{ type: 'dire_boar', count: 1 }, { type: 'hornet', count: 2 }],
    bossTier: 2
  }
];

function createWorldGeometry() {
  // 6 Distinct Islands Separated by Chasm Gaps (Enemies are strictly bound to their island!)
  const grounds = [
    { id: 'island1', x: 0,    y: GROUND_Y, w: 2150, h: 200 },
    { id: 'island2', x: 2260, y: GROUND_Y, w: 1280, h: 200 },
    { id: 'island3', x: 3660, y: GROUND_Y, w: 1420, h: 200 },
    { id: 'island4', x: 5200, y: GROUND_Y, w: 2150, h: 200 }, // Act 1 Boss Island
    { id: 'island5', x: 7470, y: GROUND_Y, w: 1350, h: 200 }, // Act 2 Blood Moon Outlands
    { id: 'island6', x: 8940, y: GROUND_Y, w: 1460, h: 200 }  // Act 2 True Final Boss Sanctum
  ];

  const platforms = [
    { x: 480,  y: 485, w: 180, h: 24, style: 'grass' },
    { x: 760,  y: 380, w: 210, h: 24, style: 'grass' },
    { x: 1120, y: 475, w: 210, h: 24, style: 'grass' },
    { x: 1700, y: 470, w: 200, h: 24, style: 'wood' },
    { x: 2135, y: 530, w: 140, h: 20, style: 'bridge' },
    { x: 2460, y: 450, w: 220, h: 24, style: 'wood' },
    { x: 2750, y: 340, w: 200, h: 24, style: 'wood' },
    { x: 3220, y: 475, w: 180, h: 24, style: 'stone' },
    { x: 3515, y: 495, w: 160, h: 24, style: 'stone' },
    { x: 3920, y: 440, w: 220, h: 24, style: 'stone' },
    { x: 4220, y: 340, w: 210, h: 24, style: 'stone' },
    { x: 4820, y: 475, w: 190, h: 24, style: 'stone' },
    { x: 5055, y: 500, w: 160, h: 24, style: 'bridge' },
    { x: 5450, y: 450, w: 220, h: 24, style: 'stone' },
    { x: 6350, y: 465, w: 190, h: 24, style: 'wood' },
    { x: 6880, y: 465, w: 190, h: 24, style: 'wood' },
    // Act II Platforms & Bridges
    { x: 7330, y: 515, w: 155, h: 20, style: 'bridge' },
    { x: 7780, y: 455, w: 210, h: 24, style: 'stone' },
    { x: 8250, y: 380, w: 220, h: 24, style: 'stone' },
    { x: 8800, y: 510, w: 155, h: 20, style: 'bridge' },
    { x: 9280, y: 460, w: 200, h: 24, style: 'stone' },
    { x: 9880, y: 460, w: 200, h: 24, style: 'stone' }
  ];

  const checkpoints = [
    { id: 0, name: 'Start Camp',          x: 140,  y: GROUND_Y - 72, activated: true },
    { id: 1, name: 'Forest Edge Shrine',  x: 1480, y: GROUND_Y - 72, activated: false },
    { id: 2, name: 'Rocky Ridge Crystal', x: 2980, y: GROUND_Y - 72, activated: false },
    { id: 3, name: 'Mine Gate Lantern',   x: 4530, y: GROUND_Y - 72, activated: false },
    { id: 4, name: 'Hogzilla Altar',      x: 6040, y: GROUND_Y - 72, activated: false },
    { id: 5, name: 'Blood Moon Shrine',   x: 7540, y: GROUND_Y - 72, activated: false },
    { id: 6, name: 'Emperor Sanctum Gate',x: 9020, y: GROUND_Y - 72, activated: false }
  ];

  const hazards = [
    { x: 1980, y: GROUND_Y - 22, w: 70, h: 22 },
    { x: 3820, y: GROUND_Y - 22, w: 80, h: 22 },
    { x: 4720, y: GROUND_Y - 22, w: 75, h: 22 },
    { x: 5720, y: GROUND_Y - 22, w: 80, h: 22 },
    { x: 8080, y: GROUND_Y - 22, w: 85, h: 22 }
  ];

  const mushrooms = [
    { x: 680,  y: GROUND_Y - 34, w: 48, h: 34, bounceAnim: 0 },
    { x: 2680, y: GROUND_Y - 34, w: 48, h: 34, bounceAnim: 0 },
    { x: 4140, y: GROUND_Y - 34, w: 48, h: 34, bounceAnim: 0 },
    { x: 6260, y: GROUND_Y - 34, w: 48, h: 34, bounceAnim: 0 },
    { x: 8160, y: GROUND_Y - 34, w: 48, h: 34, bounceAnim: 0 },
    { x: 9760, y: GROUND_Y - 34, w: 48, h: 34, bounceAnim: 0 }
  ];

  const chests = [
    { id: 1, x: 1330, y: GROUND_Y - 40, w: 46, h: 40, opened: false },
    { id: 2, x: 2820, y: 340 - 40,      w: 46, h: 40, opened: false },
    { id: 3, x: 4300, y: 340 - 40,      w: 46, h: 40, opened: false },
    { id: 4, x: 5860, y: GROUND_Y - 40, w: 46, h: 40, opened: false },
    { id: 5, x: 8320, y: 380 - 40,      w: 46, h: 40, opened: false }
  ];

  const breakables = [
    { uid: 'b1', x: 410,  y: GROUND_Y - 38, w: 38, h: 38, type: 'crate',  hp: 1, broken: false },
    { uid: 'b2', x: 920,  y: GROUND_Y - 38, w: 38, h: 38, type: 'barrel', hp: 1, broken: false },
    { uid: 'b3', x: 1620, y: GROUND_Y - 38, w: 38, h: 38, type: 'crate',  hp: 1, broken: false },
    { uid: 'b4', x: 2520, y: 450 - 38,      w: 38, h: 38, type: 'vase',   hp: 1, broken: false },
    { uid: 'b5', x: 3380, y: GROUND_Y - 38, w: 38, h: 38, type: 'barrel', hp: 1, broken: false },
    { uid: 'b6', x: 4920, y: 475 - 38,      w: 38, h: 38, type: 'crate',  hp: 1, broken: false },
    { uid: 'b7', x: 5600, y: GROUND_Y - 38, w: 38, h: 38, type: 'vase',   hp: 1, broken: false },
    { uid: 'b8', x: 7900, y: GROUND_Y - 38, w: 38, h: 38, type: 'crate',  hp: 1, broken: false }
  ];

  const beehives = [
    { uid: 'hive1', x: 1850, y: 290, w: 46, h: 52, hp: 80, maxHp: 80, spawnTimer: 220, destroyed: false },
    { uid: 'hive2', x: 2580, y: 260, w: 46, h: 52, hp: 80, maxHp: 80, spawnTimer: 260, destroyed: false },
    { uid: 'hive3', x: 7850, y: 270, w: 46, h: 52, hp: 100, maxHp: 100, spawnTimer: 210, destroyed: false }
  ];

  const collectibles = [
    { x: 550,  y: 445,           type: 'coin',   collected: false },
    { x: 840,  y: 340,           type: 'potion', collected: false },
    { x: 1780, y: 430,           type: 'coin',   collected: false },
    { x: 2550, y: 410,           type: 'potion', collected: false },
    { x: 3290, y: 435,           type: 'coin',   collected: false },
    { x: 4010, y: 400,           type: 'potion', collected: false },
    { x: 4900, y: 435,           type: 'coin',   collected: false },
    { x: 5540, y: 410,           type: 'potion', collected: false },
    { x: 6090, y: GROUND_Y - 32, type: 'potion', collected: false },
    { x: 7850, y: 415,           type: 'potion', collected: false },
    { x: 9120, y: GROUND_Y - 32, type: 'potion', collected: false }
  ];

  return { grounds, platforms, checkpoints, hazards, mushrooms, chests, breakables, beehives, collectibles };
}

// Helper: Find the exact island boundaries [minX, maxX] for any X coordinate
function getIslandBoundsForX(x) {
  for (const g of Game.world.grounds) {
    if (x >= g.x && x <= g.x + g.w) {
      return { minX: g.x + 14, maxX: g.x + g.w - 14 };
    }
  }
  const first = Game.world.grounds[0];
  return { minX: first.x + 14, maxX: first.x + first.w - 14 };
}
