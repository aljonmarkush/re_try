// ============================================================================
// 9. TWO-ACT BOSS SYSTEM: HOGZILLA (TIER 1) & EMPEROR MALAKOR (TIER 2 TRUE BOSS)
// ============================================================================
class GiantPigBoss {
  constructor(x, y, tier = 1) {
    this.tier = tier; // 1 = Hogzilla (Wave 5), 2 = Emperor Malakor (Wave 8 Final Boss)
    this.x = x;
    this.w = tier === 2 ? 190 : 165;
    this.h = tier === 2 ? 150 : 135;
    this.y = y - this.h;
    this.vx = 0;
    this.vy = 0;
    this.facing = -1;

    const bounds = getIslandBoundsForX(x);
    this.arenaMinX = bounds.minX + 20;
    this.arenaMaxX = bounds.maxX - this.w - 20;

    const mult = Game.diffMultipliers();
    this.maxHp = Math.round((tier === 2 ? 950 : 650) * mult.hp);
    this.hp = this.maxHp;
    this.dead = false;
    this.enraged = false;

    this.state = 'INTRO';
    this.stateTimer = 75;
    this.animFrame = 0;
    this.animTimer = 0;
    this.hitFlashTimer = 0;
  }

  takeDamage(amount) {
    if (this.dead || this.state === 'INTRO') return;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlashTimer = 10;
    AudioSys.playSfx('swordHit');
    Game.shakeCamera(7, 5);
    Game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#f43f5e', 14, 4.5);
    Game.spawnFloatingText(this.x + this.w / 2, this.y - 15, `-${amount}`, '#fbbf24');

    if (!this.enraged && this.hp <= this.maxHp * 0.5 && this.hp > 0) {
      this.enraged = true;
      Game.camera.lightningAlpha = 0.85;
      AudioSys.playSfx('bossRoar');
      Game.shakeCamera(25, 10);
      Game.triggerToast(this.tier === 2 ? '⚡ EMPEROR MALAKOR UNLEASHES DEMON FURY! ⚡' : '🔥 HOGZILLA ENTERS RAGE PHASE! 🔥');
      Game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ef4444', 32, 6);
      // Summon island-bound elite reinforcements
      Game.enemies.push(new Enemy('dire_boar', this.arenaMinX + 80, GROUND_Y));
      if (this.tier === 2) {
        Game.enemies.push(new Enemy('hornet', this.arenaMaxX - 80, GROUND_Y));
      }
    }

    if (this.hp <= 0) {
      this.dead = true;
      this.vx = 0;
      Game.score += this.tier === 2 ? 4000 : 1800;
      AudioSys.playSfx('bossRoar');
      Game.shakeCamera(35, 12);
      Game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#fbbf24', 55, 7);

      if (this.tier === 1) {
        // Trigger Plot Twist Cutscene instead of ending the game!
        setTimeout(() => Game.triggerPlotTwist(), 1300);
      } else {
        setTimeout(() => Game.triggerVictory(), 1500);
      }
    }
  }

  spawnFallingBoulders() {
    const count = (this.enraged ? 4 : 2) + (this.tier === 2 ? 2 : 0);
    for (let i = 0; i < count; i++) {
      const rx = this.arenaMinX + Math.random() * (this.arenaMaxX - this.arenaMinX);
      Game.fallingRocks.push({ x: rx, y: -40 - i * 65, vy: 5.8 + Math.random() * 2, r: 18 });
    }
  }

  update(player) {
    if (this.dead) return;
    if (this.hitFlashTimer > 0) this.hitFlashTimer--;

    const rageMult = (this.enraged ? 1.28 : 1.0) * (this.tier === 2 ? 1.15 : 1.0);
    const dx = (player.x + player.w / 2) - (this.x + this.w / 2);

    this.stateTimer--;

    switch (this.state) {
      case 'INTRO':
        if (this.stateTimer === 65) {
          AudioSys.playSfx('bossRoar');
          Game.shakeCamera(20, 8);
        }
        if (this.stateTimer <= 0) {
          this.state = 'STALK';
          this.stateTimer = 45;
        }
        break;

      case 'STALK':
        this.facing = dx >= 0 ? 1 : -1;
        this.vx = this.facing * 2.2 * rageMult;
        if (this.stateTimer <= 0) {
          const roll = Math.random();
          if (roll < 0.4) {
            this.state = 'CHARGE_WARN';
            this.stateTimer = Math.round(36 / rageMult);
          } else if (roll < 0.72) {
            this.state = 'STOMP_WARN';
            this.stateTimer = Math.round(34 / rageMult);
          } else {
            this.state = 'JUMP_ATTACK';
            this.stateTimer = 55;
            this.vy = -14.8;
            this.vx = Math.max(-8.0, Math.min(8.0, dx * 0.024 * rageMult));
            AudioSys.playSfx('jump');
          }
        }
        break;

      case 'CHARGE_WARN':
        this.vx = 0;
        this.facing = dx >= 0 ? 1 : -1;
        if (this.stateTimer <= 0) {
          this.state = 'CHARGE';
          this.stateTimer = 58;
          this.vx = this.facing * 8.2 * rageMult;
          AudioSys.playSfx('bossRoar');
        }
        break;

      case 'CHARGE':
        Game.spawnParticles(this.x + this.w / 2, this.y + this.h, '#d6d3d1', 2, 2);
        if (this.x <= this.arenaMinX || this.x >= this.arenaMaxX || this.stateTimer <= 0) {
          this.vx = 0;
          this.state = 'STALK';
          this.stateTimer = Math.round(46 / rageMult);
        }
        break;

      case 'STOMP_WARN':
        this.vx = 0;
        if (this.stateTimer === 24) this.vy = -7;
        if (this.stateTimer <= 0) {
          this.state = 'STOMP';
          this.stateTimer = 25;
          AudioSys.playSfx('bossStomp');
          Game.shakeCamera(18, 9);
          Game.shockwaves.push({ x: this.x + 20, y: GROUND_Y - 28, vx: -6.5 * rageMult, w: 38, h: 28, life: 95 });
          Game.shockwaves.push({ x: this.x + this.w - 40, y: GROUND_Y - 28, vx: 6.5 * rageMult, w: 38, h: 28, life: 95 });
          this.spawnFallingBoulders();
        }
        break;

      case 'STOMP':
        if (this.stateTimer <= 0) {
          this.state = 'STALK';
          this.stateTimer = Math.round(45 / rageMult);
        }
        break;

      case 'JUMP_ATTACK':
        if (this.y + this.h >= GROUND_Y && this.vy >= 0) {
          this.y = GROUND_Y - this.h;
          this.vy = 0;
          this.vx = 0;
          AudioSys.playSfx('bossStomp');
          Game.shakeCamera(20, 10);
          Game.shockwaves.push({ x: this.x + 20, y: GROUND_Y - 28, vx: -7.2 * rageMult, w: 42, h: 28, life: 90 });
          Game.shockwaves.push({ x: this.x + this.w - 40, y: GROUND_Y - 28, vx: 7.2 * rageMult, w: 42, h: 28, life: 90 });
          this.spawnFallingBoulders();
          this.state = 'STALK';
          this.stateTimer = Math.round(48 / rageMult);
        }
        break;
    }

    this.vy += 0.58;
    this.x += this.vx;
    this.y += this.vy;

    // Boss is also strictly clamped to its island arena
    if (this.x < this.arenaMinX) this.x = this.arenaMinX;
    if (this.x > this.arenaMaxX) this.x = this.arenaMaxX;
    if (this.y + this.h > GROUND_Y) {
      this.y = GROUND_Y - this.h;
      this.vy = 0;
    }

    if (
      player.x + player.w - 12 > this.x &&
      player.x + 12 < this.x + this.w &&
      player.y + player.h - 12 > this.y &&
      player.y + 12 < this.y + this.h
    ) {
      const dir = player.x < this.x + this.w / 2 ? -1 : 1;
      const contactDmg = this.tier === 2 ? (this.enraged ? 30 : 24) : (this.enraged ? 24 : 18);
      player.takeDamage(contactDmg, dir * 5.8);
    }

    this.animTimer++;
    if (this.animTimer >= 5) {
      this.animTimer = 0;
      this.animFrame++;
    }
  }

  draw(ctx, camX) {
    const drawX = this.x - camX;
    const drawY = this.y;

    ctx.save();
    if (this.enraged || this.tier === 2) {
      ctx.shadowColor = this.tier === 2 ? '#a855f7' : '#ef4444';
      ctx.shadowBlur = 30;
    }

    const flipX = this.facing === 1;
    const isMoving = Math.abs(this.vx) > 0.2;
    let sheet = isMoving ? Assets.images.boarWalk : Assets.images.boarIdle;
    let frames = isMoving ? 6 : 4;
    if (this.hitFlashTimer > 0 && Assets.images.boarHit) {
      sheet = Assets.images.boarHit;
      frames = 4;
    }

    let filter = this.enraged ? 'hue-rotate(-35deg) saturate(1.8) contrast(1.15)' : 'saturate(1.3) contrast(1.1)';
    if (this.tier === 2) {
      filter = 'hue-rotate(240deg) saturate(2.1) contrast(1.25)';
    }

    const drawn = drawSpriteFrame(ctx, sheet, frames, this.animFrame, drawX - 24, drawY - 14, this.w + 48, this.h + 26, flipX, filter);
    if (!drawn) {
      ctx.fillStyle = this.tier === 2 ? '#581c87' : '#991b1b';
      ctx.fillRect(drawX, drawY, this.w, this.h);
    }

    const crownX = drawX + this.w / 2 + (this.facing * 26);
    const crownY = drawY + 2;
    ctx.fillStyle = this.tier === 2 ? '#c084fc' : '#fbbf24';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(crownX - 22, crownY);
    ctx.lineTo(crownX - 26, crownY - 22);
    ctx.lineTo(crownX - 10, crownY - 10);
    ctx.lineTo(crownX, crownY - 26);
    ctx.lineTo(crownX + 10, crownY - 10);
    ctx.lineTo(crownX + 26, crownY - 22);
    ctx.lineTo(crownX + 22, crownY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (this.state === 'CHARGE_WARN') {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 14px "Press Start 2P"';
      ctx.fillText('⚠️ CHARGE INCOMING!', drawX - 25, drawY - 35);
    } else if (this.state === 'STOMP_WARN') {
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 14px "Press Start 2P"';
      ctx.fillText('⚠️ SHOCKWAVE STOMP!', drawX - 25, drawY - 35);
    }

    ctx.restore();
  }
}
