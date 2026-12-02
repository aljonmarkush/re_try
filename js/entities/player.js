// ============================================================================
// 7. REBALANCED PLAYER WARRIOR CLASS
// ============================================================================
class Player {
  constructor(x, y, charConfig) {
    this.charConfig = charConfig;
    this.x = x;
    this.y = y;
    this.w = 44;
    this.h = 64;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.onGround = false;

    this.maxHp = charConfig.maxHp + (Game.upgrades.hpLevel - 1) * 25;
    this.hp = this.maxHp;
    this.maxLives = 3;
    this.lives = 2; // Starts with 2 Soul Hearts instead of 3

    this.rage = 0;
    this.maxRage = 100;
    this.chestDmgBonus = 0;

    this.state = 'IDLE';
    this.animFrame = 0;
    this.animTimer = 0;

    this.comboStep = 0;
    this.comboWindowTimer = 0;
    this.isDownSlash = false;
    this.attackCooldown = 0;
    this.attackMaxCooldown = 18;
    this.attackTimer = 0;
    this.currentAttackHitIds = new Set();

    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.afterimages = [];

    this.invulnTimer = 0;
    this.stepTimer = 0;
  }

  totalDmgMultiplier() {
    return this.charConfig.dmgMult * (1 + (Game.upgrades.dmgLevel - 1) * 0.12) + this.chestDmgBonus;
  }

  totalSpeedMultiplier() {
    return this.charConfig.speedMult * (1 + (Game.upgrades.spdLevel - 1) * 0.06);
  }

  update() {
    if (Game.state !== 'PLAYING') return;

    const moveLeft = Game.keyBindings.left.some(k => Game.keys[k]) || Game.touchKeys.left;
    const moveRight = Game.keyBindings.right.some(k => Game.keys[k]) || Game.touchKeys.right;
    const holdDown = Game.keyBindings.down.some(k => Game.keys[k]) || Game.touchKeys.down;
    const wantJump = Game.keyBindings.jump.some(k => Game.keys[k]) || Game.touchKeys.jump;
    const wantAttack = Game.keyBindings.attack.some(k => Game.keys[k]) || Game.touchKeys.attack;
    const wantDash = Game.keyBindings.dash.some(k => Game.keys[k]) || Game.touchKeys.dash;
    const wantUlt = Game.keyBindings.ultimate.some(k => Game.keys[k]) || Game.touchKeys.ultimate;

    if (wantDash && this.dashCooldown <= 0 && this.dashTimer <= 0) {
      this.startDash();
    }

    if (wantUlt && this.rage >= this.maxRage) {
      this.unleashUltimate();
    }

    if (this.dashCooldown > 0) this.dashCooldown--;
    if (this.comboWindowTimer > 0) {
      this.comboWindowTimer--;
      if (this.comboWindowTimer === 0) this.comboStep = 0;
    }

    const speed = 3.4 * this.totalSpeedMultiplier();

    if (this.dashTimer > 0) {
      this.dashTimer--;
      this.vx = this.facing * 8.2;
      this.vy = 0;
      if (this.dashTimer % 2 === 0) {
        this.afterimages.push({ x: this.x, y: this.y, facing: this.facing, alpha: 0.65 });
      }
    } else {
      if (moveLeft && !moveRight) {
        this.vx = -speed;
        if (this.attackTimer <= 0) this.facing = -1;
      } else if (moveRight && !moveLeft) {
        this.vx = speed;
        if (this.attackTimer <= 0) this.facing = 1;
      } else {
        this.vx *= 0.72;
        if (Math.abs(this.vx) < 0.15) this.vx = 0;
      }
    }

    this.afterimages.forEach(a => a.alpha -= 0.08);
    this.afterimages = this.afterimages.filter(a => a.alpha > 0);

    if (wantJump && this.onGround) {
      this.vy = -12.7 * (1 + (Game.upgrades.spdLevel - 1) * 0.025);
      this.onGround = false;
      this.animFrame = 0;
      AudioSys.playSfx('jump');
      Game.spawnParticles(this.x + this.w / 2, this.y + this.h, '#cbd5e1', 6, 2.2);
    }

    if (wantAttack && this.attackCooldown <= 0 && this.attackTimer <= 0) {
      this.startAttack(!this.onGround && holdDown);
    }

    if (this.attackCooldown > 0) this.attackCooldown--;
    if (this.invulnTimer > 0) this.invulnTimer--;

    if (this.attackTimer > 0) {
      this.attackTimer--;
      if (this.attackTimer >= 2 && this.attackTimer <= 14) {
        this.checkSwordHits();
      }
    }

    if (this.dashTimer <= 0) {
      this.vy += 0.56;
      if (this.vy > 14) this.vy = 14;
    }

    this.x += this.vx;
    if (this.x < 20) this.x = 20;

    const activeWave = WAVE_CONFIG[Game.currentWaveIndex];
    const maxAllowedX = activeWave ? activeWave.lockMaxX : WORLD_WIDTH - 80;
    if (this.x + this.w > maxAllowedX) {
      this.x = maxAllowedX - this.w;
    }

    const prevBottom = this.y + this.h;
    this.y += this.vy;
    const wasOnGround = this.onGround;
    this.onGround = false;

    const allSurfaces = [...Game.world.grounds, ...Game.world.platforms];
    for (const plat of allSurfaces) {
      if (this.x + this.w - 6 > plat.x && this.x + 6 < plat.x + plat.w) {
        if (this.vy >= 0 && prevBottom <= plat.y + 18 && this.y + this.h >= plat.y) {
          this.y = plat.y - this.h;
          this.vy = 0;
          this.onGround = true;
          this.isDownSlash = false;
          if (!wasOnGround) {
            AudioSys.playSfx('land');
            Game.spawnParticles(this.x + this.w / 2, this.y + this.h, '#d6d3d1', 5, 1.8);
          }
          break;
        }
      }
    }

    // Bouncy Mushrooms
    for (const mush of Game.world.mushrooms) {
      if (mush.bounceAnim > 0) mush.bounceAnim--;
      if (
        this.vy >= 0 &&
        this.x + this.w - 6 > mush.x &&
        this.x + 6 < mush.x + mush.w &&
        this.y + this.h >= mush.y &&
        this.y + this.h <= mush.y + mush.h + 14
      ) {
        this.vy = -17.2;
        this.onGround = false;
        mush.bounceAnim = 15;
        AudioSys.playSfx('mushroomBounce');
        Game.spawnParticles(mush.x + mush.w / 2, mush.y, '#f43f5e', 14, 4);
        Game.spawnFloatingText(mush.x + 10, mush.y - 12, 'BOING!', '#fb7185');
      }
    }

    // Treasure Chests
    for (const chest of Game.world.chests) {
      if (!chest.opened && Math.abs((this.x + this.w / 2) - (chest.x + chest.w / 2)) < 48 && Math.abs((this.y + this.h) - (chest.y + chest.h)) < 48) {
        if (Game.keysCount > 0) {
          Game.keysCount--;
          chest.opened = true;
          Game.score += 300;
          this.hp = Math.min(this.maxHp, this.hp + 50);
          this.rage = Math.min(this.maxRage, this.rage + 35);
          this.chestDmgBonus += 0.06;
          AudioSys.playSfx('chestOpen');
          Game.shakeCamera(12, 6);
          Game.spawnParticles(chest.x + 23, chest.y + 15, '#fbbf24', 30, 5.5);
          Game.triggerToast('🔓 CHEST UNLOCKED! +300 PTS, +50 HP & +6% BLADE DMG!');
        }
      }
    }

    if (this.onGround && Math.abs(this.vx) > 1.0) {
      this.stepTimer++;
      if (this.stepTimer >= 18) {
        this.stepTimer = 0;
        AudioSys.playSfx('footstep');
        Game.spawnParticles(this.x + this.w / 2, this.y + this.h, '#a8a29e', 2, 1.0);
      }
    }

    // Chasm Fall Check
    if (this.y > 730) {
      if (this.lives > 1) {
        this.lives--;
        this.hp = this.maxHp;
        this.invulnTimer = 80;
        const safeGround = Game.world.grounds.find(g => this.x >= g.x && this.x <= g.x + g.w) || Game.world.grounds[0];
        this.x = Math.max(safeGround.x + 40, Math.min(safeGround.x + safeGround.w - 80, this.x - 120));
        this.y = GROUND_Y - this.h;
        this.vx = 0;
        this.vy = 0;
        AudioSys.playSfx('soulRevive');
        Game.triggerToast(`❤️ SOUL HEART SAVED YOU FROM THE CHASM! (${this.lives} LEFT)`);
        Game.updateHud();
        return;
      } else {
        this.lives = 0;
        this.hp = 0;
        Game.triggerPlayerDeath();
        return;
      }
    }

    // Spike Hazards
    for (const haz of Game.world.hazards) {
      if (
        this.x + this.w - 8 > haz.x &&
        this.x + 8 < haz.x + haz.w &&
        this.y + this.h > haz.y + 4 &&
        this.y < haz.y + haz.h
      ) {
        this.takeDamage(18, this.facing * -3.5);
      }
    }

    // Collectibles
    for (const item of Game.world.collectibles) {
      if (!item.collected && Math.hypot((this.x + this.w / 2) - item.x, (this.y + this.h / 2) - item.y) < 46) {
        item.collected = true;
        AudioSys.playSfx('pickup');
        if (item.type === 'potion') {
          const heal = 45;
          this.hp = Math.min(this.maxHp, this.hp + heal);
          Game.spawnFloatingText(item.x, item.y - 10, `+${heal} HP`, '#34d399');
          Game.spawnParticles(item.x, item.y, '#34d399', 14, 3.0);
        } else if (item.type === 'key') {
          Game.keysCount++;
          Game.spawnFloatingText(item.x, item.y - 10, '🗝️ GOLDEN KEY!', '#fbbf24');
          Game.spawnParticles(item.x, item.y, '#fbbf24', 20, 4.0);
          Game.triggerToast('🗝️ GOLDEN KEY ACQUIRED! FIND A TREASURE CHEST!');
        } else {
          Game.score += 150;
          Game.spawnFloatingText(item.x, item.y - 10, '+150 PTS', '#fbbf24');
          Game.spawnParticles(item.x, item.y, '#fbbf24', 14, 3.0);
        }
      }
    }

    // Checkpoints
    for (const cp of Game.world.checkpoints) {
      if (!cp.activated && Math.abs((this.x + this.w / 2) - cp.x) < 55) {
        cp.activated = true;
        this.hp = this.maxHp;
        AudioSys.playSfx('checkpoint');
        Game.triggerToast(`SHRINE ACTIVATED! PRESS (B) FOR UPGRADE SHOP!`);
        Game.spawnParticles(cp.x, cp.y + 20, '#34d399', 24, 4.5);
        Game.saveProgress(cp.id);
      }
    }

    const prevState = this.state;
    if (this.attackTimer > 0) {
      this.state = 'ATTACK';
    } else if (!this.onGround) {
      this.state = this.vy < 0 ? 'JUMP' : 'FALL';
    } else if (Math.abs(this.vx) > 0.3) {
      this.state = 'RUN';
    } else {
      this.state = 'IDLE';
    }

    if (prevState !== this.state) {
      this.animFrame = 0;
      this.animTimer = 0;
    } else {
      this.animTimer++;
      const speedMap = { IDLE: 10, RUN: 6, JUMP: 7, FALL: 7, ATTACK: 2 };
      if (this.animTimer >= (speedMap[this.state] || 6)) {
        this.animTimer = 0;
        this.animFrame++;
      }
    }
  }

  startDash() {
    this.dashTimer = 10;
    this.dashCooldown = Math.max(30, 46 - (Game.upgrades.spdLevel - 1) * 4);
    this.invulnTimer = Math.max(this.invulnTimer, 12);
    AudioSys.playSfx('dash');
    Game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#38bdf8', 10, 3);
  }

  unleashUltimate() {
    this.rage = 0;
    this.attackTimer = 18;
    this.invulnTimer = 28;
    AudioSys.playSfx('ultimateBeam');
    Game.shakeCamera(14, 7);
    Game.triggerToast('⚡ WHIRLWIND BLADE ULTIMATE UNLEASHED! ⚡');

    const beamDmg = Math.round(62 * this.totalDmgMultiplier());
    Game.swordBeams.push({
      x: this.facing === 1 ? this.x + this.w : this.x - 60,
      y: this.y - 10,
      vx: this.facing * 11.0,
      w: 60,
      h: 80,
      facing: this.facing,
      dmg: beamDmg,
      life: 65,
      hitIds: new Set()
    });
  }

  startAttack(downSlash = false) {
    this.isDownSlash = downSlash;
    if (this.comboWindowTimer > 0) {
      this.comboStep = (this.comboStep % 3) + 1;
    } else {
      this.comboStep = 1;
    }
    this.comboWindowTimer = 36;
    this.attackTimer = 15;
    this.attackCooldown = this.comboStep === 3 ? 24 : 16;
    this.currentAttackHitIds.clear();
    this.animFrame = 0;

    if (this.comboStep === 3) {
      AudioSys.playSfx('comboFinisher');
      this.vx = this.facing * 4.2;
    } else {
      AudioSys.playSfx('swordSwing');
    }
  }

  getSwordHitbox() {
    if (this.isDownSlash) {
      return {
        x: this.x - 14,
        y: this.y + this.h - 10,
        w: this.w + 28,
        h: 54
      };
    }
    const reach = this.comboStep === 3 ? 88 : 74;
    return {
      x: this.facing === 1 ? this.x + this.w - 10 : this.x - reach + 10,
      y: this.y - 10,
      w: reach,
      h: this.h + 18
    };
  }

  checkSwordHits() {
    const box = this.getSwordHitbox();
    // Rebalanced Combo Multipliers (22 base dmg, 1.35x on 3rd hit)
    const comboMult = this.comboStep === 3 ? 1.35 : (this.comboStep === 2 ? 1.15 : 1.0);
    const baseDmg = Math.round(22 * this.totalDmgMultiplier() * comboMult);
    let landedHit = false;

    for (const enemy of Game.enemies) {
      if (enemy.dead || this.currentAttackHitIds.has(enemy.uid)) continue;
      if (
        box.x < enemy.x + enemy.w &&
        box.x + box.w > enemy.x &&
        box.y < enemy.y + enemy.h &&
        box.y + box.h > enemy.y
      ) {
        this.currentAttackHitIds.add(enemy.uid);
        enemy.onHitByPlayer(baseDmg, this.facing, this.comboStep === 3);
        landedHit = true;
      }
    }

    for (const brk of Game.world.breakables) {
      if (brk.broken || this.currentAttackHitIds.has(brk.uid)) continue;
      if (
        box.x < brk.x + brk.w &&
        box.x + box.w > brk.x &&
        box.y < brk.y + brk.h &&
        box.y + box.h > brk.y
      ) {
        this.currentAttackHitIds.add(brk.uid);
        brk.broken = true;
        AudioSys.playSfx('crateBreak');
        Game.spawnParticles(brk.x + 19, brk.y + 19, '#b45309', 14, 4);
        Game.score += 50;
        Game.world.collectibles.push({
          x: brk.x + 19,
          y: brk.y + 12,
          type: Math.random() < 0.35 ? 'potion' : 'coin',
          collected: false
        });
        landedHit = true;
      }
    }

    for (const hive of Game.world.beehives) {
      if (hive.destroyed || this.currentAttackHitIds.has(hive.uid)) continue;
      if (
        box.x < hive.x + hive.w &&
        box.x + box.w > hive.x &&
        box.y < hive.y + hive.h &&
        box.y + box.h > hive.y
      ) {
        this.currentAttackHitIds.add(hive.uid);
        hive.hp -= baseDmg;
        AudioSys.playSfx('swordHit');
        Game.spawnParticles(hive.x + 23, hive.y + 26, '#facc15', 12, 4);
        Game.spawnFloatingText(hive.x + 10, hive.y - 10, `-${baseDmg}`, '#fbbf24');
        if (hive.hp <= 0) {
          hive.destroyed = true;
          Game.score += 250;
          Game.spawnFloatingText(hive.x, hive.y - 25, 'HIVE SMASHED! +250', '#34d399');
        }
        landedHit = true;
      }
    }

    if (Game.boss && !Game.boss.dead && !this.currentAttackHitIds.has('BOSS')) {
      const b = Game.boss;
      if (
        box.x < b.x + b.w &&
        box.x + box.w > b.x &&
        box.y < b.y + b.h &&
        box.y + box.h > b.y
      ) {
        this.currentAttackHitIds.add('BOSS');
        b.takeDamage(baseDmg);
        landedHit = true;
      }
    }

    if (landedHit) {
      this.rage = Math.min(this.maxRage, this.rage + 8);
      if (this.isDownSlash) {
        this.vy = -11.2;
        Game.spawnFloatingText(this.x, this.y - 15, 'POGO!', '#38bdf8');
      }
    }
  }

  takeDamage(amount, knockbackVx = 0) {
    if (this.invulnTimer > 0 || this.dashTimer > 0 || Game.state !== 'PLAYING') return;
    const dmg = Math.max(1, Math.round(amount * Game.diffMultipliers().dmg));
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 42;
    this.vx = knockbackVx;
    this.vy = -4.5;

    AudioSys.playSfx('playerHurt');
    Game.shakeCamera(8, 5);
    Game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ef4444', 12, 3.8);
    Game.spawnFloatingText(this.x + this.w / 2, this.y - 10, `-${dmg} HP`, '#f87171');

    if (this.hp <= 0) {
      if (this.lives > 1) {
        this.lives--;
        this.hp = this.maxHp;
        this.invulnTimer = 85;
        AudioSys.playSfx('soulRevive');
        Game.shakeCamera(14, 7);
        Game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#fbbf24', 28, 6);
        Game.triggerToast(`❤️ SOUL HEART REVIVED YOU! (${this.lives} LEFT)`);
      } else {
        this.lives = 0;
        Game.triggerPlayerDeath();
      }
    }
  }

  draw(ctx, camX) {
    const drawX = this.x - camX;
    const drawY = this.y;

    this.afterimages.forEach(img => {
      ctx.save();
      ctx.globalAlpha = img.alpha * 0.6;
      drawSpriteFrame(
        ctx,
        Assets.images.heroRun,
        8,
        2,
        (img.x - camX) - 30,
        img.y - 14,
        104,
        96,
        img.facing === -1,
        'hue-rotate(180deg) brightness(1.6)'
      );
      ctx.restore();
    });

    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer / 3) % 2 === 0) {
      ctx.globalAlpha = 0.48;
    }

    if (this.onGround) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.beginPath();
      ctx.ellipse(drawX + this.w / 2, drawY + this.h, 20, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.fillStyle = this.charConfig.capeColor;
    const capeWave = Math.sin(Date.now() * 0.01) * 4;
    ctx.beginPath();
    const shoulderX = this.facing === 1 ? drawX + 14 : drawX + this.w - 14;
    const tailX = this.facing === 1 ? drawX - 13 - Math.abs(this.vx) * 1.6 : drawX + this.w + 13 + Math.abs(this.vx) * 1.6;
    ctx.moveTo(shoulderX, drawY + 18);
    ctx.lineTo(tailX, drawY + 46 + capeWave);
    ctx.lineTo(shoulderX, drawY + 54);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    let sheet = Assets.images.heroIdle;
    let totalFrames = 4;
    let frameIdx = this.animFrame;
    let spriteW = 96;
    let spriteH = 96;
    let footOffsetY = 18;

    if (this.state === 'DEAD') {
      sheet = Assets.images.heroDead;
      totalFrames = 8;
      frameIdx = Math.min(7, this.animFrame);
      footOffsetY = 14;
    } else if (this.state === 'ATTACK') {
      sheet = Assets.images.heroAttack;
      totalFrames = 8;
      spriteW = 126;
      spriteH = 100;
      footOffsetY = 19;
    } else if (this.state === 'RUN') {
      sheet = Assets.images.heroRun;
      totalFrames = 8;
      spriteW = 104;
      spriteH = 96;
      footOffsetY = 18;
    } else if (this.state === 'JUMP' || this.state === 'FALL') {
      sheet = Assets.images.heroJump;
      totalFrames = 15;
      frameIdx = this.state === 'JUMP' ? Math.min(6, this.animFrame) : 7 + (this.animFrame % 6);
      footOffsetY = 16;
    }

    const drawn = drawSpriteFrame(
      ctx,
      sheet,
      totalFrames,
      frameIdx,
      drawX - (spriteW - this.w) / 2,
      drawY - (spriteH - this.h) + footOffsetY,
      spriteW,
      spriteH,
      this.facing === -1,
      this.charConfig.tintFilter
    );

    if (!drawn) {
      ctx.fillStyle = this.charConfig.capeColor;
      ctx.fillRect(drawX, drawY, this.w, this.h);
    }

    if (this.attackTimer > 0) {
      ctx.save();
      ctx.strokeStyle = this.comboStep === 3 ? '#f43f5e' : (this.isDownSlash ? '#38bdf8' : this.charConfig.slashColor);
      ctx.lineWidth = this.comboStep === 3 ? 11 : 7;
      ctx.beginPath();
      if (this.isDownSlash) {
        ctx.arc(drawX + this.w / 2, drawY + this.h, 42, 0.2, Math.PI - 0.2);
      } else {
        const cx = drawX + this.w / 2 + this.facing * 24;
        const cy = drawY + this.h / 2;
        const startAngle = this.facing === 1 ? -0.95 : Math.PI - 0.85;
        const endAngle = this.facing === 1 ? 0.95 : Math.PI + 0.95;
        ctx.arc(cx, cy, this.comboStep === 3 ? 58 : 46, startAngle, endAngle);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.globalAlpha = 1;
  }
}
