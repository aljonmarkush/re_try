// ============================================================================
// 8. ISLAND-BOUND ENEMY AI & NEW ELITE VARIANTS (DIRE BOAR, HORNET, MAGMA SNAIL)
// ============================================================================
let NEXT_ENEMY_UID = 1;

class Enemy {
  constructor(type, x, y) {
    this.uid = NEXT_ENEMY_UID++;
    this.type = type; // 'boar', 'dire_boar', 'bee', 'hornet', 'snail', 'magma_snail'
    this.x = x;
    this.y = y - 50;
    this.vx = 0;
    this.vy = 0;
    this.facing = -1;
    this.onGround = false;
    this.dead = false;
    this.deathTimer = 0;
    this.hitFlashTimer = 0;
    this.knockbackTimer = 0;
    this.animFrame = 0;
    this.animTimer = 0;
    this.attackCooldown = 0;
    this.specialTimer = 110 + Math.floor(Math.random() * 60);

    // Bind ground enemies strictly to the island they spawn on!
    const bounds = getIslandBoundsForX(x);
    this.islandMinX = bounds.minX;
    this.islandMaxX = bounds.maxX;

    const mult = Game.diffMultipliers();
    const waveScale = 1 + Game.currentWaveIndex * 0.12;

    if (type === 'boar' || type === 'dire_boar') {
      const isDire = type === 'dire_boar';
      this.w = isDire ? 64 : 54;
      this.h = isDire ? 44 : 38;
      this.maxHp = Math.round((isDire ? 130 : 85) * mult.hp * waveScale);
      this.hp = this.maxHp;
      this.damage = Math.round((isDire ? 20 : 15) * mult.dmg);
      this.scoreValue = isDire ? 220 : 120;
      this.aiState = 'CHASE';
    } else if (type === 'bee' || type === 'hornet') {
      const isHornet = type === 'hornet';
      this.w = isHornet ? 52 : 46;
      this.h = isHornet ? 52 : 46;
      this.y = y - 140;
      this.maxHp = Math.round((isHornet ? 95 : 65) * mult.hp * waveScale);
      this.hp = this.maxHp;
      this.damage = Math.round((isHornet ? 18 : 14) * mult.dmg);
      this.scoreValue = isHornet ? 240 : 150;
      this.aiState = 'AGGRESSIVE';
      this.hoverPhase = Math.random() * Math.PI * 2;
    } else if (type === 'snail' || type === 'magma_snail') {
      const isMagma = type === 'magma_snail';
      this.w = isMagma ? 60 : 52;
      this.h = isMagma ? 42 : 36;
      this.maxHp = Math.round((isMagma ? 175 : 130) * mult.hp * waveScale);
      this.hp = this.maxHp;
      this.damage = Math.round((isMagma ? 22 : 16) * mult.dmg);
      this.scoreValue = isMagma ? 280 : 200;
      this.aiState = 'CHASE';
    }
  }

  onHitByPlayer(dmg, hitDir, isHeavyFinisher = false) {
    if (this.dead) return;

    let actualDmg = dmg;
    // Magma Snail front-shell armor reduces non-finisher frontal hits by 40%
    if (this.type === 'magma_snail' && !isHeavyFinisher && hitDir !== this.facing) {
      actualDmg = Math.max(4, Math.round(dmg * 0.6));
      AudioSys.playSfx('shieldBlock');
      Game.spawnFloatingText(this.x + this.w / 2, this.y - 14, `ARMORED -${actualDmg}`, '#94a3b8');
    } else {
      AudioSys.playSfx('swordHit');
      Game.spawnFloatingText(this.x + this.w / 2, this.y - 12, isHeavyFinisher ? `CRIT -${actualDmg}!` : `-${actualDmg}`, isHeavyFinisher ? '#f43f5e' : '#fbbf24');
    }

    this.hp -= actualDmg;
    this.hitFlashTimer = 12;
    Game.shakeCamera(isHeavyFinisher ? 8 : 4, isHeavyFinisher ? 5 : 3);
    Game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#fbbf24', 9, 3.5);

    if (this.hp <= 0) {
      this.defeatEnemy();
      return;
    }

    // 50% Knockback Resistance so enemies aren't effortlessly juggled
    this.knockbackTimer = isHeavyFinisher ? 10 : 6;
    this.vx = hitDir * (isHeavyFinisher ? 4.2 : 2.5);
  }

  defeatEnemy() {
    if (this.dead) return;
    this.hp = 0;
    this.dead = true;
    this.deathTimer = 26;
    Game.score += this.scoreValue;
    AudioSys.playSfx('enemyDefeat');
    Game.spawnFloatingText(this.x + this.w / 2, Math.min(560, this.y - 20), `+${this.scoreValue} PTS`, '#34d399');
    Game.spawnParticles(this.x + this.w / 2, Math.min(560, this.y + this.h / 2), '#f97316', 16, 4.5);

    const remainingAlive = Game.enemies.filter(e => !e.dead && e !== this).length;
    if (remainingAlive === 0) {
      const safeKeyX = Math.max(this.islandMinX + 20, Math.min(this.islandMaxX - 40, this.x));
      Game.world.collectibles.push({
        x: safeKeyX,
        y: GROUND_Y - 32,
        type: 'key',
        collected: false
      });
    } else if (Math.random() < 0.25) {
      Game.world.collectibles.push({
        x: this.x + this.w / 2,
        y: this.y + 10,
        type: 'potion',
        collected: false
      });
    }
  }

  update(player) {
    if (this.dead) {
      this.deathTimer--;
      return;
    }

    if (this.hitFlashTimer > 0) this.hitFlashTimer--;
    if (this.attackCooldown > 0) this.attackCooldown--;
    this.specialTimer--;

    const spdMult = Game.diffMultipliers().speed;
    const dx = (player.x + player.w / 2) - (this.x + this.w / 2);
    const dy = (player.y + player.h / 2) - (this.y + this.h / 2);
    const distToPlayer = Math.hypot(dx, dy);
    const isFlying = (this.type === 'bee' || this.type === 'hornet');

    // Check if player is on the same island as this ground enemy
    const playerOnSameIsland = (player.x + player.w > this.islandMinX - 20 && player.x < this.islandMaxX + 20);

    if (this.knockbackTimer > 0) {
      this.knockbackTimer--;
    } else {
      // ---------------- BOAR & CRIMSON DIRE BOAR ----------------
      if (this.type === 'boar' || this.type === 'dire_boar') {
        const isDire = this.type === 'dire_boar';
        if (playerOnSameIsland) {
          if (Math.abs(dx) > 10) this.facing = dx >= 0 ? 1 : -1;
          let moveSpd = (isDire ? 2.95 : 2.6) * spdMult;
          // Dire Boar Tusker Dash burst!
          if (isDire && this.specialTimer <= 0 && Math.abs(dx) < 340) {
            this.specialTimer = 140;
            this.vx = this.facing * 6.2 * spdMult;
            AudioSys.playSfx('boarAlert');
            Game.spawnFloatingText(this.x, this.y - 18, '⚡ TUSKER DASH!', '#f43f5e');
          } else {
            this.vx = this.facing * moveSpd;
          }
        } else {
          // Player is on another island: patrol island safely without falling off
          if (this.vx === 0) this.vx = 1.6 * spdMult;
          if (this.x <= this.islandMinX + 10) { this.facing = 1; this.vx = 1.6 * spdMult; }
          if (this.x + this.w >= this.islandMaxX - 10) { this.facing = -1; this.vx = -1.6 * spdMult; }
        }
      }

      // ---------------- BEE & VENOM QUEEN HORNET ----------------
      else if (isFlying) {
        this.hoverPhase += 0.08;
        const normDist = distToPlayer || 1;
        const isHornet = this.type === 'hornet';
        const chaseSpeed = (isHornet ? 2.4 : 2.85) * spdMult;

        if (isHornet && distToPlayer < 460) {
          // Hornet hovers slightly above player and shoots Venom Stingers
          const targetY = player.y - 110;
          this.vx += ((dx / normDist) * chaseSpeed - this.vx) * 0.08;
          this.vy += (((targetY - this.y) * 0.05) - this.vy) * 0.1;
          if (this.specialTimer <= 0) {
            this.specialTimer = 115;
            AudioSys.playSfx('stingerShoot');
            Game.enemyProjectiles.push({
              x: this.x + this.w / 2,
              y: this.y + this.h / 2,
              vx: (dx / normDist) * 5.6,
              vy: (dy / normDist) * 5.6,
              r: 7,
              dmg: 16,
              color: '#c084fc',
              life: 110
            });
          }
        } else {
          this.vx += ((dx / normDist) * chaseSpeed - this.vx) * 0.1;
          this.vy += ((dy / normDist) * chaseSpeed - this.vy) * 0.1;
        }
        if (Math.abs(dx) > 8) this.facing = dx >= 0 ? 1 : -1;
      }

      // ---------------- SNAIL & MAGMA SHELL SNAIL ----------------
      else if (this.type === 'snail' || this.type === 'magma_snail') {
        const isMagma = this.type === 'magma_snail';
        if (playerOnSameIsland) {
          if (Math.abs(dx) > 8) this.facing = dx >= 0 ? 1 : -1;
          this.vx = this.facing * (isMagma ? 1.45 : 1.25) * spdMult;
        } else {
          if (this.vx === 0) this.vx = 1.0 * spdMult;
          if (this.x <= this.islandMinX + 10) { this.facing = 1; this.vx = 1.0 * spdMult; }
          if (this.x + this.w >= this.islandMaxX - 10) { this.facing = -1; this.vx = -1.0 * spdMult; }
        }
        // Magma Snail leaves temporary burning lava pools
        if (isMagma && this.specialTimer <= 0) {
          this.specialTimer = 130;
          Game.lavaPools.push({ x: this.x + 8, y: GROUND_Y - 8, w: 42, h: 8, life: 180 });
        }
      }
    }

    // Anti-Stacking Separation
    for (const other of Game.enemies) {
      if (other === this || other.dead || other.type !== this.type) continue;
      const sepX = this.x - other.x;
      if (Math.abs(sepX) < 46 && Math.abs(this.y - other.y) < 40) {
        this.x += (sepX >= 0 ? 1.3 : -1.3);
      }
    }

    if (isFlying) {
      this.x += this.vx;
      this.y += this.vy;
      // Keep flying enemies within current wave arena bounds
      const activeWave = WAVE_CONFIG[Game.currentWaveIndex];
      if (activeWave) {
        this.x = Math.max(40, Math.min(activeWave.lockMaxX - this.w - 20, this.x));
      }
    } else {
      this.vy += 0.58;
      if (this.vy > 14) this.vy = 14;

      this.x += this.vx;

      // STRICT ISLAND CLIFF CLAMP: Ground enemies NEVER fall off cliffs or cross to another island!
      if (this.x < this.islandMinX) {
        this.x = this.islandMinX;
        this.vx = 0;
        this.facing = 1;
      }
      if (this.x + this.w > this.islandMaxX) {
        this.x = this.islandMaxX - this.w;
        this.vx = 0;
        this.facing = -1;
      }

      const prevBottom = this.y + this.h;
      this.y += this.vy;
      this.onGround = false;

      const allSurfaces = [...Game.world.grounds, ...Game.world.platforms];
      for (const plat of allSurfaces) {
        if (this.x + this.w - 6 > plat.x && this.x + 6 < plat.x + plat.w) {
          if (this.vy >= 0 && prevBottom <= plat.y + 18 && this.y + this.h >= plat.y) {
            this.y = plat.y - this.h;
            this.vy = 0;
            this.onGround = true;
            break;
          }
        }
      }

      // Safety ground snap so ground enemies never sink below GROUND_Y
      if (this.y + this.h > GROUND_Y) {
        this.y = GROUND_Y - this.h;
        this.vy = 0;
        this.onGround = true;
      }
    }

    // Contact Attack on Player
    if (this.attackCooldown <= 0) {
      if (
        player.x + player.w - 8 > this.x &&
        player.x + 8 < this.x + this.w &&
        player.y + player.h - 8 > this.y &&
        player.y + 8 < this.y + this.h
      ) {
        this.attackCooldown = 45;
        const knockDir = player.x < this.x ? -1 : 1;
        player.takeDamage(this.damage, knockDir * 4.0);
      }
    }

    this.animTimer++;
    if (this.animTimer >= 6) {
      this.animTimer = 0;
      this.animFrame++;
    }
  }

  draw(ctx, camX) {
    const drawX = this.x - camX;
    if (drawX < -150 || drawX > 1450) return;

    ctx.save();
    if (this.dead) {
      ctx.globalAlpha = Math.max(0, this.deathTimer / 26);
    }

    if (this.onGround && this.type !== 'bee' && this.type !== 'hornet') {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(drawX + this.w / 2, this.y + this.h, 22, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const flipX = this.facing === 1;

    if (this.type === 'boar' || this.type === 'dire_boar') {
      const isDire = this.type === 'dire_boar';
      const isMoving = Math.abs(this.vx) > 0.2;
      let sheet = isMoving ? Assets.images.boarWalk : Assets.images.boarIdle;
      let frames = isMoving ? 6 : 4;
      if (this.hitFlashTimer > 0 && Assets.images.boarHit) {
        sheet = Assets.images.boarHit;
        frames = 4;
      }
      const filter = isDire ? 'hue-rotate(-35deg) saturate(1.75) contrast(1.15)' : 'none';
      const ok = drawSpriteFrame(ctx, sheet, frames, this.animFrame, drawX - 11, this.y - 12, isDire ? 88 : 76, isDire ? 62 : 54, flipX, filter);
      if (!ok) {
        ctx.fillStyle = isDire ? '#991b1b' : '#78350f';
        ctx.fillRect(drawX, this.y, this.w, this.h);
      }
    } else if (this.type === 'bee' || this.type === 'hornet') {
      const isHornet = this.type === 'hornet';
      let sheet = Assets.images.beeAttack || Assets.images.beeFly;
      let frames = 4;
      if (this.hitFlashTimer > 0 && Assets.images.beeHit) {
        sheet = Assets.images.beeHit;
      }
      const filter = isHornet ? 'hue-rotate(210deg) saturate(1.8)' : 'none';
      const ok = drawSpriteFrame(ctx, sheet, frames, this.animFrame, drawX - 9, this.y - 9, isHornet ? 72 : 64, isHornet ? 72 : 64, flipX, filter);
      if (!ok) {
        ctx.fillStyle = isHornet ? '#a855f7' : '#facc15';
        ctx.fillRect(drawX, this.y, this.w, this.h);
      }
    } else if (this.type === 'snail' || this.type === 'magma_snail') {
      const isMagma = this.type === 'magma_snail';
      let sheet = Assets.images.snailWalk;
      if (this.dead && Assets.images.snailDead) sheet = Assets.images.snailDead;
      const filter = isMagma ? 'hue-rotate(-20deg) saturate(2.0) brightness(1.1)' : 'none';
      const ok = drawSpriteFrame(ctx, sheet, 8, this.animFrame, drawX - 9, this.y - 10, isMagma ? 78 : 70, isMagma ? 56 : 50, flipX, filter);
      if (!ok) {
        ctx.fillStyle = isMagma ? '#ea580c' : '#dc2626';
        ctx.fillRect(drawX, this.y, this.w, this.h);
      }
    }

    if (!this.dead) {
      const barW = 48;
      const bx = drawX + (this.w - barW) / 2;
      const by = this.y - 12;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(bx - 1, by - 1, barW + 2, 7);
      const isElite = this.type === 'dire_boar' || this.type === 'hornet' || this.type === 'magma_snail';
      ctx.fillStyle = isElite ? '#a855f7' : '#ef4444';
      ctx.fillRect(bx, by, barW * (this.hp / this.maxHp), 5);
    }

    ctx.restore();
  }
}
