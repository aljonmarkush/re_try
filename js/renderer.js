// ============================================================================
// 10. PARALLAX WORLD, INTERACTIVE PROPS & WEATHER RENDERER
// ============================================================================
function renderEnvironment(ctx, camX) {
  const playerCenter = Game.player ? Game.player.x : camX + 400;
  const currentArea = WORLD_AREAS.find(a => playerCenter >= a.startX && playerCenter <= a.endX) || WORLD_AREAS[0];

  const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  if (Game.bloodMoonActive) {
    skyGrad.addColorStop(0, '#1f0419');
    skyGrad.addColorStop(1, '#881337');
  } else {
    skyGrad.addColorStop(0, currentArea.skyTop);
    skyGrad.addColorStop(1, currentArea.skyBot);
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 1280, 720);

  // Blood Moon Celestial Orb during Act II
  if (Game.bloodMoonActive) {
    ctx.save();
    ctx.shadowColor = '#f43f5e';
    ctx.shadowBlur = 45;
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(980, 130, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const bgImg = Assets.images.background;
  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = (currentArea.id >= 4 || Game.bloodMoonActive) ? 0.25 : 0.75;
    const parallaxX = -((camX * 0.12) % 1280);
    ctx.drawImage(bgImg, parallaxX, 0, 1280, 520);
    ctx.drawImage(bgImg, parallaxX + 1280, 0, 1280, 520);
    ctx.restore();
  }

  // Distant Mountain Ridge (Far)
  ctx.fillStyle = (currentArea.id >= 5 || Game.bloodMoonActive) ? '#2d0610' : '#334155';
  for (let i = -1; i < 7; i++) {
    const mx = i * 480 - ((camX * 0.14) % 480);
    ctx.beginPath();
    ctx.moveTo(mx - 40, GROUND_Y);
    ctx.lineTo(mx + 220, 185 + (Math.abs(i) % 3) * 38);
    ctx.lineTo(mx + 500, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }

  // Closer Mountain Ridge (Mid-Far)
  ctx.fillStyle = (currentArea.id >= 5 || Game.bloodMoonActive) ? '#450a0a' : '#1e293b';
  for (let i = -1; i < 8; i++) {
    const mx = i * 420 - ((camX * 0.22) % 420);
    ctx.beginPath();
    ctx.moveTo(mx, GROUND_Y);
    ctx.lineTo(mx + 210, 235 + (Math.abs(i) % 2) * 45);
    ctx.lineTo(mx + 420, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }

  // Atmospheric Horizon Mist separating mountains from the forest canopy
  const mistGrad = ctx.createLinearGradient(0, GROUND_Y - 260, 0, GROUND_Y);
  mistGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
  mistGrad.addColorStop(1, Game.bloodMoonActive ? 'rgba(159, 18, 57, 0.34)' : (currentArea.id >= 4 ? 'rgba(30, 27, 75, 0.32)' : 'rgba(186, 230, 253, 0.32)'));
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, GROUND_Y - 260, 1280, 260);

  // ========================================================================
  // UPGRADED 3-LAYER PARALLAX FOREST (PIXEL-PERFECT SLICING + WIND SWAY)
  // ========================================================================
  const darkTree = Assets.images.darkTree;
  const goldTree = Assets.images.goldenTree;
  const yellowTree = Assets.images.yellowTree;
  const nowSec = Date.now() * 0.001;

  const isDarkBiome = Game.bloodMoonActive || currentArea.id >= 4;
  const farSheets  = [darkTree].filter(Boolean);
  const midSheets  = isDarkBiome
    ? [darkTree, darkTree, goldTree].filter(Boolean)
    : [darkTree, goldTree, yellowTree].filter(Boolean);
  const nearSheets = isDarkBiome
    ? [darkTree, goldTree].filter(Boolean)
    : [goldTree, yellowTree, darkTree].filter(Boolean);

  const forestLayers = [
    { parallax: 0.30, spacing: 148, baseScale: 0.68, alpha: 0.62, swayAmp: 0.012, sheets: farSheets,  rects: [...TREE_SPRITE_RECTS.tall, ...TREE_SPRITE_RECTS.medium], yOffset: 10 },
    { parallax: 0.46, spacing: 215, baseScale: 0.86, alpha: 0.84, swayAmp: 0.020, sheets: midSheets,  rects: [...TREE_SPRITE_RECTS.tall, ...TREE_SPRITE_RECTS.medium, ...TREE_SPRITE_RECTS.small], yOffset: 6 },
    { parallax: 0.64, spacing: 305, baseScale: 1.02, alpha: 0.94, swayAmp: 0.028, sheets: nearSheets, rects: [...TREE_SPRITE_RECTS.medium, ...TREE_SPRITE_RECTS.small, ...TREE_SPRITE_RECTS.tall], yOffset: 4 }
  ];

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  forestLayers.forEach((layer, layerIdx) => {
    if (layer.sheets.length === 0) return;
    ctx.globalAlpha = layer.alpha;

    const scrollX = camX * layer.parallax;
    const startIdx = Math.floor((scrollX - 240) / layer.spacing);
    const endIdx = Math.ceil((scrollX + 1280 + 240) / layer.spacing);

    for (let i = startIdx; i <= endIdx; i++) {
      const h1 = Math.abs(Math.sin(i * 127.1 + layerIdx * 311.7) * 43758.5453) % 1;
      const h2 = Math.abs(Math.sin(i * 269.5 + layerIdx * 183.3) * 19191.1234) % 1;
      const h3 = Math.abs(Math.sin(i * 419.2 + layerIdx * 571.9) * 28411.7891) % 1;

      if (layerIdx === 2 && h3 > 0.78) continue;

      const sheet = layer.sheets[Math.floor(h1 * layer.sheets.length) % layer.sheets.length];
      if (!sheet || !sheet.complete || sheet.naturalWidth === 0) continue;

      const rect = layer.rects[Math.floor(h2 * layer.rects.length) % layer.rects.length];
      const scale = layer.baseScale * (0.86 + h3 * 0.28);
      const drawW = Math.round(rect.sw * scale);
      const drawH = Math.round(rect.sh * scale);

      const jitterX = (h1 - 0.5) * (layer.spacing * 0.42);
      const screenX = Math.round(i * layer.spacing + jitterX - scrollX);
      const baseY = GROUND_Y + layer.yOffset;

      const sway = Math.sin(nowSec * 1.45 + i * 0.9 + layerIdx * 1.7) * layer.swayAmp;
      const flip = h2 > 0.5 ? -1 : 1;

      ctx.save();
      ctx.translate(screenX + drawW / 2, baseY);
      ctx.transform(1, 0, sway, 1, 0, 0);
      if (flip === -1) ctx.scale(-1, 1);
      ctx.drawImage(
        sheet,
        rect.sx, rect.sy, rect.sw, rect.sh,
        -drawW / 2, -drawH, drawW, drawH
      );
      ctx.restore();
    }
  });

  // Subtle forest-floor haze so foreground hero, enemies & hazards pop clearly
  const floorHaze = ctx.createLinearGradient(0, GROUND_Y - 120, 0, GROUND_Y + 20);
  floorHaze.addColorStop(0, 'rgba(15, 23, 42, 0)');
  floorHaze.addColorStop(1, Game.bloodMoonActive ? 'rgba(69, 10, 10, 0.35)' : 'rgba(15, 23, 42, 0.26)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = floorHaze;
  ctx.fillRect(0, GROUND_Y - 120, 1280, 140);
  ctx.restore();

  // World Grounds
  for (const g of Game.world.grounds) {
    const gx = g.x - camX;
    if (gx + g.w < -50 || gx > 1350) continue;

    ctx.fillStyle = currentArea.dirtColor;
    ctx.fillRect(gx, g.y, g.w, g.h);

    ctx.fillStyle = currentArea.groundColor;
    ctx.fillRect(gx, g.y, g.w, 18);

    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let tx = 0; tx < g.w; tx += 48) {
      ctx.fillRect(gx + tx + 6, g.y + 24, 34, 12);
    }
  }

  // Platforms & Bridges
  for (const p of Game.world.platforms) {
    const px = p.x - camX;
    if (px + p.w < -50 || px > 1350) continue;

    if (p.style === 'bridge') {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(px, p.y, p.w, p.h);
      ctx.fillStyle = '#b45309';
      for (let bx = 0; bx < p.w; bx += 22) {
        ctx.fillRect(px + bx + 2, p.y + 2, 16, p.h - 4);
      }
    } else {
      ctx.fillStyle = p.style === 'stone' ? '#475569' : '#451a03';
      ctx.fillRect(px, p.y, p.w, p.h);
      ctx.fillStyle = p.style === 'stone' ? '#94a3b8' : '#22c55e';
      ctx.fillRect(px, p.y, p.w, 7);
    }
  }

  // Magma Snail Lava Pools
  for (const pool of Game.lavaPools) {
    const px = pool.x - camX;
    ctx.save();
    ctx.fillStyle = '#ea580c';
    ctx.shadowColor = '#f97316';
    ctx.shadowBlur = 10;
    ctx.fillRect(px, pool.y, pool.w, pool.h);
    ctx.restore();
  }

  // Bouncy Mushrooms
  for (const mush of Game.world.mushrooms) {
    const mx = mush.x - camX;
    if (mx < -60 || mx > 1340) continue;
    const squash = mush.bounceAnim > 0 ? Math.sin(mush.bounceAnim * 0.6) * 6 : 0;

    ctx.save();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(mx + 14, mush.y + 12 + squash, 20, mush.h - 12 - squash);
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.ellipse(mx + 24, mush.y + 14 + squash, 26, 14, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.arc(mx + 14, mush.y + 8 + squash, 3.5, 0, Math.PI * 2);
    ctx.arc(mx + 25, mush.y + 5 + squash, 4, 0, Math.PI * 2);
    ctx.arc(mx + 35, mush.y + 9 + squash, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Treasure Chests
  for (const chest of Game.world.chests) {
    const cx = chest.x - camX;
    if (cx < -60 || cx > 1340) continue;
    ctx.save();
    ctx.fillStyle = chest.opened ? '#78350f' : '#b45309';
    ctx.fillRect(cx, chest.y + 10, chest.w, chest.h - 10);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx, chest.y + 10, chest.w, chest.h - 10);
    if (!chest.opened) {
      ctx.fillStyle = '#d97706';
      ctx.fillRect(cx - 2, chest.y, chest.w + 4, 12);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(cx + chest.w / 2 - 4, chest.y + 8, 8, 10);
      ctx.font = 'bold 10px Inter';
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'center';
      ctx.fillText('🗝️ CHEST', cx + chest.w / 2, chest.y - 6);
    } else {
      ctx.font = 'bold 10px Inter';
      ctx.fillStyle = '#34d399';
      ctx.textAlign = 'center';
      ctx.fillText('OPENED', cx + chest.w / 2, chest.y - 4);
    }
    ctx.restore();
  }

  // Destructible Crates, Barrels & Vases
  for (const brk of Game.world.breakables) {
    if (brk.broken) continue;
    const bx = brk.x - camX;
    if (bx < -50 || bx > 1330) continue;
    ctx.save();
    if (brk.type === 'crate') {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(bx, brk.y, brk.w, brk.h);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx + 2, brk.y + 2, brk.w - 4, brk.h - 4);
    } else if (brk.type === 'barrel') {
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.roundRect(bx + 2, brk.y, brk.w - 4, brk.h, 8);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.fillRect(bx + 2, brk.y + 8, brk.w - 4, 4);
      ctx.fillRect(bx + 2, brk.y + 26, brk.w - 4, 4);
    } else {
      ctx.fillStyle = '#c2410c';
      ctx.beginPath();
      ctx.arc(bx + 19, brk.y + 22, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(bx + 11, brk.y + 2, 16, 8);
    }
    ctx.restore();
  }

  // Hanging Beehives
  for (const hive of Game.world.beehives) {
    if (hive.destroyed) continue;
    const hx = hive.x - camX;
    if (hx < -60 || hx > 1340) continue;
    ctx.save();
    ctx.fillStyle = '#eab308';
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      ctx.ellipse(hx + 23, hive.y + 10 + r * 10, 22 - r * 3, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#422006';
    ctx.beginPath();
    ctx.arc(hx + 23, hive.y + 26, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 10px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(`HIVE (${hive.hp} HP)`, hx + 23, hive.y - 6);
    ctx.restore();
  }

  // Spike Hazards
  for (const h of Game.world.hazards) {
    const hx = h.x - camX;
    if (hx + h.w < -20 || hx > 1300) continue;
    ctx.fillStyle = '#dc2626';
    const spikes = Math.floor(h.w / 14);
    for (let i = 0; i < spikes; i++) {
      ctx.beginPath();
      ctx.moveTo(hx + i * 14, h.y + h.h);
      ctx.lineTo(hx + i * 14 + 7, h.y);
      ctx.lineTo(hx + (i + 1) * 14, h.y + h.h);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Checkpoints
  for (const cp of Game.world.checkpoints) {
    const cx = cp.x - camX;
    if (cx < -80 || cx > 1360) continue;

    ctx.save();
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx - 18, cp.y + 54, 36, 18);

    const glowColor = cp.activated ? '#10b981' : '#f59e0b';
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = cp.activated ? 20 : 8;
    ctx.fillStyle = glowColor;
    const floatY = Math.sin(Date.now() * 0.005 + cp.id) * 4;
    ctx.beginPath();
    ctx.moveTo(cx, cp.y + floatY);
    ctx.lineTo(cx + 14, cp.y + 26 + floatY);
    ctx.lineTo(cx, cp.y + 48 + floatY);
    ctx.lineTo(cx - 14, cp.y + 26 + floatY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 10px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(cp.activated ? '✓ SHRINE (B: SHOP)' : 'CHECKPOINT', cx, cp.y - 8);
    ctx.restore();
  }

  // Collectibles
  for (const item of Game.world.collectibles) {
    if (item.collected) continue;
    const ix = item.x - camX;
    if (ix < -40 || ix > 1320) continue;
    const bob = Math.sin(Date.now() * 0.006 + item.x) * 4;

    ctx.save();
    if (item.type === 'potion') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(ix, item.y + bob, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(ix - 4, item.y - 15 + bob, 8, 6);
    } else if (item.type === 'key') {
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(ix, item.y - 6 + bob, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(ix - 2, item.y + bob, 4, 14);
      ctx.fillRect(ix + 2, item.y + 8 + bob, 5, 3);
    } else {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(ix, item.y + bob, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  const activeWave = WAVE_CONFIG[Game.currentWaveIndex];
  if (activeWave && (Game.enemies.some(e => !e.dead) || (Game.boss && !Game.boss.dead))) {
    const bx = activeWave.lockMaxX - camX;
    if (bx > 0 && bx < 1280) {
      ctx.save();
      ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
      ctx.fillRect(bx - 6, 0, 12, GROUND_Y);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px "Press Start 2P"';
      ctx.fillText('⚔️ CLEAR WAVE TO ADVANCE', bx - 320, 140);
      ctx.restore();
    }
  }
}
