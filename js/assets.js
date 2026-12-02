/**
 * ============================================================================
 * RE: TRY — V5 DIRECTOR'S CUT
 * ============================================================================
 * Key Upgrades in V5:
 * 1. Balanced Warrior Power (150 HP, 2 Soul Hearts, 22 Base Sword Dmg, Scaled Shop)
 * 2. Island-Bound Enemy AI: Enemies detect & respect island cliff edges—never fall
 *    into chasms and never cross to another island!
 * 3. New Elite Enemies: Crimson Dire Boar (Dash), Venom Queen Hornet (Ranged Stinger),
 *    Magma Shell Snail (Lava Pools & Front Shield).
 * 4. Post-Hogzilla Plot Twist: Defeating Hogzilla in Wave 5 triggers Act II (Blood Moon
 *    Sanctum, Waves 6-8) culminating in True Final Boss Emperor Malakor!
 */

const ASSET_MANIFEST = {
  background: 'Background.png',
  heroIdle:   'Idle-Sheet.png',
  heroRun:    'Run-Sheet.png',
  heroJump:   'Jump-All-Sheet.png',
  heroAttack: 'Attack-01-Sheet.png',
  heroDead:   'Dead-Sheet.png',
  boarIdle:   'Idle-Sheet_2.png',
  boarWalk:   'Walk-Base-Sheet.png',
  boarHit:    'Hit-Sheet.png',
  beeFly:     'Fly-Sheet.png',
  beeAttack:  'Attack-Sheet.png',
  beeHit:     'Hit-Sheet_2.png',
  snailWalk:  'walk-Sheet.png',
  snailHide:  'Hide-Sheet.png',
  snailDead:  'Dead-Sheet_2.png',
  goldenTree: 'Golden-Tree.png',
  darkTree:   'Dark-Tree.png',
  yellowTree: 'Yellow-Tree.png',
  tiles:      'Tiles.png',
  treeAssets: 'Tree-Assets.png',
  buildings:  'Buildings.png'
};

// Pixel-perfect tree sprite bounds verified from Dark-Tree.png, Golden-Tree.png & Yellow-Tree.png (1344x1200)
const TREE_SPRITE_RECTS = {
  tall: [
    { sx: 0,   sy: 0, sw: 107, sh: 368 },
    { sx: 112, sy: 0, sw: 107, sh: 318 },
    { sx: 224, sy: 0, sw: 107, sh: 368 }
  ],
  medium: [
    { sx: 2,   sy: 391, sw: 106, sh: 313 },
    { sx: 114, sy: 391, sw: 106, sh: 286 },
    { sx: 226, sy: 391, sw: 106, sh: 313 }
  ],
  small: [
    { sx: 4,   sy: 720, sw: 88, sh: 208 },
    { sx: 100, sy: 720, sw: 88, sh: 194 },
    { sx: 196, sy: 720, sw: 88, sh: 208 }
  ]
};

const Assets = {
  images: {},
  loadedCount: 0,
  totalCount: Object.keys(ASSET_MANIFEST).length,
  loadAll(onComplete) {
    Object.entries(ASSET_MANIFEST).forEach(([key, filename]) => {
      const candidates = [`./assets/${filename}`];
      if (filename.includes('_2.png')) {
        candidates.push(`./assets/${filename.replace('_2.png', '(1).png')}`);
      }
      candidates.push(`./${filename}`);
      if (filename.includes('_2.png')) {
        candidates.push(`./${filename.replace('_2.png', '(1).png')}`);
      }

      let attempt = 0;
      const img = new Image();
      const done = (loadedImg) => {
        Assets.images[key] = loadedImg;
        Assets.loadedCount++;
        if (Assets.loadedCount >= Assets.totalCount && onComplete) onComplete();
      };
      img.onload = () => done(img);
      img.onerror = () => {
        attempt++;
        if (attempt < candidates.length) {
          img.src = candidates[attempt];
        } else {
          done(null);
        }
      };
      img.src = candidates[0];
    });
  }
};
