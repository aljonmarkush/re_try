// ============================================================================
// 12. 60-FPS LOCKED MAIN GAME LOOP
// ============================================================================
let lastFrameTime = performance.now();
const STEP_MS = 1000 / 60;
let accumulator = 0;

function updateSimulationStep() {
  if (Game.state === 'PLAYING') {
    Game.player.update();

    // Beehive Spawners
    Game.world.beehives.forEach(hive => {
      if (hive.destroyed) return;
      if (Math.abs(Game.player.x - hive.x) < 520) {
        hive.spawnTimer--;
        if (hive.spawnTimer <= 0) {
          hive.spawnTimer = 320;
          const activeBees = Game.enemies.filter(e => !e.dead && (e.type === 'bee' || e.type === 'hornet')).length;
          if (activeBees < 4) {
            const bee = new Enemy('bee', hive.x, hive.y + 135);
            Game.enemies.push(bee);
            Game.spawnFloatingText(hive.x, hive.y - 10, '🐝 BEE SPAWNED!', '#facc15');
          }
        }
      }
    });

    // Enemy Ranged Stinger Projectiles
    Game.enemyProjectiles.forEach(proj => {
      proj.x += proj.vx;
      proj.y += proj.vy;
      proj.life--;
      if (
        proj.x > Game.player.x &&
        proj.x < Game.player.x + Game.player.w &&
        proj.y > Game.player.y &&
        proj.y < Game.player.y + Game.player.h
      ) {
        Game.player.takeDamage(proj.dmg, proj.vx > 0 ? 3.5 : -3.5);
        proj.life = 0;
      }
    });
    Game.enemyProjectiles = Game.enemyProjectiles.filter(p => p.life > 0);

    // Magma Snail Lava Pools
    Game.lavaPools.forEach(pool => {
      pool.life--;
      if (
        Game.player.onGround &&
        Game.player.x + Game.player.w > pool.x &&
        Game.player.x < pool.x + pool.w &&
        Math.abs((Game.player.y + Game.player.h) - (pool.y + pool.h)) < 14
      ) {
        Game.player.takeDamage(12, 0);
      }
    });
    Game.lavaPools = Game.lavaPools.filter(p => p.life > 0);

    // Ultimate Sword Beams
    Game.swordBeams.forEach(beam => {
      beam.x += beam.vx;
      beam.life--;
      Game.spawnParticles(beam.x + beam.w / 2, beam.y + beam.h / 2, '#fde047', 1, 2);

      Game.enemies.forEach(e => {
        if (!e.dead && !beam.hitIds.has(e.uid)) {
          if (beam.x < e.x + e.w && beam.x + beam.w > e.x && beam.y < e.y + e.h && beam.y + beam.h > e.y) {
            beam.hitIds.add(e.uid);
            e.onHitByPlayer(beam.dmg, beam.facing, true);
          }
        }
      });

      if (Game.boss && !Game.boss.dead && !beam.hitIds.has('BOSS')) {
        const b = Game.boss;
        if (beam.x < b.x + b.w && beam.x + beam.w > b.x && beam.y < b.y + b.h && beam.y + beam.h > b.y) {
          beam.hitIds.add('BOSS');
          b.takeDamage(beam.dmg);
        }
      }
    });
    Game.swordBeams = Game.swordBeams.filter(b => b.life > 0);

    // Boss Falling Boulders
    Game.fallingRocks.forEach(rock => {
      rock.y += rock.vy;
      rock.vy += 0.22;
      if (Math.hypot((Game.player.x + 22) - rock.x, (Game.player.y + 32) - rock.y) < rock.r + 22) {
        Game.player.takeDamage(18, 0);
        rock.y = 900;
      }
      if (rock.y >= GROUND_Y) {
        Game.spawnParticles(rock.x, GROUND_Y, '#78716c', 8, 3);
      }
    });
    Game.fallingRocks = Game.fallingRocks.filter(r => r.y < GROUND_Y);

    Game.enemies.forEach(e => e.update(Game.player));
    Game.enemies = Game.enemies.filter(e => !(e.dead && e.deathTimer <= 0));

    // Wave Advancement (Only advance if non-boss wave is cleared)
    const currentWaveCfg = WAVE_CONFIG[Game.currentWaveIndex];
    const activeEnemies = Game.enemies.filter(e => !e.dead).length;
    if (activeEnemies === 0 && !currentWaveCfg.bossTier && Game.currentWaveIndex < WAVE_CONFIG.length - 1) {
      Game.currentWaveIndex++;
      Game.highestWaveReached = Math.max(Game.highestWaveReached, Game.currentWaveIndex + 1);
      Game.spawnWave(Game.currentWaveIndex);
    }

    if (Game.boss) {
      Game.boss.update(Game.player);
    }

    Game.shockwaves.forEach(sw => {
      sw.x += sw.vx;
      sw.life--;
      if (
        Game.player.x + Game.player.w - 8 > sw.x &&
        Game.player.x + 8 < sw.x + sw.w &&
        Game.player.y + Game.player.h > sw.y
      ) {
        Game.player.takeDamage(18, sw.vx > 0 ? 4.2 : -4.2);
        sw.life = 0;
      }
    });
    Game.shockwaves = Game.shockwaves.filter(sw => sw.life > 0);

    // Weather Particles
    if (Math.random() < 0.35) {
      const areaId = (WORLD_AREAS.find(a => Game.player.x >= a.startX && Game.player.x <= a.endX) || WORLD_AREAS[0]).id;
      const wx = Game.camera.x + Math.random() * 1350;
      if (areaId === 1) {
        Game.weatherParticles.push({ x: wx, y: -10, vx: -0.6, vy: 1.2, size: 3, color: 'rgba(255,255,255,0.6)', life: 180 });
      } else if (areaId === 2) {
        Game.weatherParticles.push({ x: wx, y: -10, vx: -1.2 + Math.sin(Date.now() * 0.003), vy: 1.8, size: 5, color: '#f59e0b', life: 180 });
      } else if (areaId === 3) {
        Game.weatherParticles.push({ x: wx, y: -10, vx: -2.5, vy: 8.5, size: 2, color: '#93c5fd', life: 90 });
      } else {
        Game.weatherParticles.push({ x: wx, y: GROUND_Y, vx: (Math.random() - 0.5) * 1.2, vy: -1.8 - Math.random() * 1.5, size: 4, color: '#f43f5e', life: 120 });
      }
    }
    Game.weatherParticles.forEach(wp => {
      wp.x += wp.vx;
      wp.y += wp.vy;
      wp.life--;
    });
    Game.weatherParticles = Game.weatherParticles.filter(wp => wp.life > 0);

  } else if (Game.state === 'DYING') {
    Game.player.animTimer++;
    if (Game.player.animTimer >= 7) {
      Game.player.animTimer = 0;
      Game.player.animFrame++;
    }
  }

  if (Game.camera.lightningAlpha > 0) {
    Game.camera.lightningAlpha = Math.max(0, Game.camera.lightningAlpha - 0.04);
  }

  if (Game.player) {
    const targetCamX = Game.player.x - 420 + Game.player.facing * 75;
    Game.camera.x += (targetCamX - Game.camera.x) * 0.09;
    Game.camera.x = Math.max(0, Math.min(WORLD_WIDTH - 1280, Game.camera.x));
  }

  Game.particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.14;
    p.life--;
  });
  Game.particles = Game.particles.filter(p => p.life > 0);

  Game.floatingTexts.forEach(ft => {
    ft.y -= 1.0;
    ft.life--;
  });
  Game.floatingTexts = Game.floatingTexts.filter(ft => ft.life > 0);

  Game.updateHud();
}

function mainLoop(now) {
  requestAnimationFrame(mainLoop);

  const delta = Math.min(100, now - lastFrameTime);
  lastFrameTime = now;
  accumulator += delta;

  const ctx = Game.ctx;
  ctx.clearRect(0, 0, 1280, 720);

  if (Game.state === 'MENU') {
    Game.camera.x = (now * 0.03) % 2400;
    renderEnvironment(ctx, Game.camera.x);
    renderMenuCharacterPreview();
    accumulator = 0;
    return;
  }

  while (accumulator >= STEP_MS) {
    if (Game.state === 'PLAYING' || Game.state === 'DYING') {
      updateSimulationStep();
    }
    accumulator -= STEP_MS;
  }

  ctx.save();
  let shakeX = 0;
  let shakeY = 0;
  if (Game.camera.shakeTimer > 0) {
    Game.camera.shakeTimer--;
    shakeX = (Math.random() - 0.5) * Game.camera.shakeIntensity * 2;
    shakeY = (Math.random() - 0.5) * Game.camera.shakeIntensity * 2;
  }
  ctx.translate(shakeX, shakeY);

  renderEnvironment(ctx, Game.camera.x);

  Game.weatherParticles.forEach(wp => {
    ctx.fillStyle = wp.color;
    ctx.fillRect(wp.x - Game.camera.x, wp.y, wp.size, wp.size);
  });

  Game.enemies.forEach(e => e.draw(ctx, Game.camera.x));
  if (Game.boss) Game.boss.draw(ctx, Game.camera.x);

  // Draw Hornet Venom Projectiles
  Game.enemyProjectiles.forEach(proj => {
    ctx.save();
    ctx.fillStyle = proj.color;
    ctx.shadowColor = proj.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(proj.x - Game.camera.x, proj.y, proj.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Draw Falling Boss Boulders
  Game.fallingRocks.forEach(rock => {
    const rx = rock.x - Game.camera.x;
    ctx.fillStyle = '#57534e';
    ctx.beginPath();
    ctx.arc(rx, rock.y, rock.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.5)';
    ctx.fillRect(rx - 14, GROUND_Y - 5, 28, 5);
  });

  // Draw Shockwaves
  Game.shockwaves.forEach(sw => {
    const sx = sw.x - Game.camera.x;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(sx, sw.y + sw.h);
    ctx.lineTo(sx + sw.w / 2, sw.y);
    ctx.lineTo(sx + sw.w, sw.y + sw.h);
    ctx.closePath();
    ctx.fill();
  });

  // Draw Ultimate Sword Beams
  Game.swordBeams.forEach(beam => {
    const bx = beam.x - Game.camera.x;
    ctx.save();
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 22;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 10;
    ctx.beginPath();
    const startA = beam.facing === 1 ? -1.1 : Math.PI - 1.1;
    const endA = beam.facing === 1 ? 1.1 : Math.PI + 1.1;
    ctx.arc(bx + beam.w / 2, beam.y + beam.h / 2, 42, startA, endA);
    ctx.stroke();
    ctx.restore();
  });

  if (Game.player) Game.player.draw(ctx, Game.camera.x);

  Game.particles.forEach(p => {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life / 30);
    ctx.fillRect(p.x - Game.camera.x, p.y, p.size, p.size);
  });
  ctx.globalAlpha = 1;

  Game.floatingTexts.forEach(ft => {
    ctx.save();
    ctx.font = 'bold 13px "Press Start 2P"';
    ctx.fillStyle = ft.color;
    ctx.globalAlpha = ft.life / ft.maxLife;
    ctx.fillText(ft.text, ft.x - Game.camera.x - 20, ft.y);
    ctx.restore();
  });

  if (Game.camera.lightningAlpha > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Game.camera.lightningAlpha})`;
    ctx.fillRect(0, 0, 1280, 720);
  }

  ctx.restore();
}
