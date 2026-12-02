// ============================================================================
// 11. GAMEPLAY FLOW, WAVE SPAWNING, PLOT TWIST & HUD UPDATES
// ============================================================================
function findSafeGroundX(desiredX, maxAllowedX) {
  const clamped = Math.min(maxAllowedX - 95, desiredX);
  for (const g of Game.world.grounds) {
    if (clamped >= g.x + 40 && clamped <= g.x + g.w - 90) {
      return clamped;
    }
  }
  const nextGround = Game.world.grounds.find(g => g.x >= clamped) || Game.world.grounds[0];
  return nextGround.x + 80;
}

Game.startNewGame = function(fromCheckpointId = 0, savedScore = 0, savedWaveIdx = 0) {
  this.world = createWorldGeometry();
  const charCfg = WARRIOR_CLASSES[this.selectedCharIndex];

  if (fromCheckpointId === 0) {
    this.upgrades = { dmgLevel: 1, hpLevel: 1, spdLevel: 1 };
    this.keysCount = 0;
    this.bloodMoonActive = false;
  }

  this.world.checkpoints.forEach(cp => {
    cp.activated = cp.id <= fromCheckpointId;
  });

  const spawnCp = this.world.checkpoints[fromCheckpointId] || this.world.checkpoints[0];
  this.player = new Player(spawnCp.x, GROUND_Y - 64, charCfg);
  this.score = savedScore;
  this.currentWaveIndex = savedWaveIdx;
  this.highestWaveReached = Math.max(1, savedWaveIdx + 1);
  this.enemies = [];
  this.enemyProjectiles = [];
  this.lavaPools = [];
  this.swordBeams = [];
  this.fallingRocks = [];
  this.particles = [];
  this.shockwaves = [];
  this.floatingTexts = [];
  this.boss = null;

  this.camera.x = Math.max(0, this.player.x - 320);
  this.spawnWave(this.currentWaveIndex);

  hideAllModals();
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
  document.getElementById('hud-layer').classList.remove('hidden');
  this.state = 'PLAYING';
  AudioSys.startMusic(this.bloodMoonActive ? 'bloodmoon' : 'explore');
  this.updateHud();
};

Game.spawnWave = function(waveIdx) {
  const waveDef = WAVE_CONFIG[waveIdx];
  if (!waveDef) return;

  this.enemies = [];
  let offset = 180;
  waveDef.spawns.forEach(group => {
    for (let i = 0; i < group.count; i++) {
      const rawX = Math.max(this.player.x + 170, waveDef.triggerX) + offset;
      const safeX = findSafeGroundX(rawX, waveDef.lockMaxX);
      offset += 155;
      this.enemies.push(new Enemy(group.type, safeX, GROUND_Y));
    }
  });

  if (waveDef.bossTier === 1) {
    this.boss = new GiantPigBoss(6850, GROUND_Y, 1);
    document.getElementById('hud-boss-tag').textContent = 'ACT I BOSS';
    document.getElementById('hud-boss-name').textContent = 'HOGZILLA, THE IRON TUSK GATEKEEPER';
    document.getElementById('hud-boss-container').classList.remove('hidden');
    AudioSys.startMusic('boss');
    this.triggerToast('👑 BOSS ARENA: HOGZILLA AWAKENS! 👑');
  } else if (waveDef.bossTier === 2) {
    this.boss = new GiantPigBoss(9950, GROUND_Y, 2);
    document.getElementById('hud-boss-tag').textContent = 'TRUE FINAL BOSS';
    document.getElementById('hud-boss-name').textContent = 'EMPEROR MALAKOR, THE CORRUPTED DEMON BOAR';
    document.getElementById('hud-boss-container').classList.remove('hidden');
    AudioSys.startMusic('boss');
    this.triggerToast('🌑 TRUE FINAL BOSS: EMPEROR MALAKOR AWAKENS! 🌑');
  } else {
    document.getElementById('hud-boss-container').classList.add('hidden');
    this.triggerToast(waveDef.label.toUpperCase());
  }
};

Game.triggerPlotTwist = function() {
  this.state = 'TWIST';
  this.bloodMoonActive = true;
  this.boss = null;
  document.getElementById('hud-boss-container').classList.add('hidden');
  document.getElementById('menu-twist').classList.remove('hidden');
  AudioSys.playSfx('bossRoar');
};

Game.triggerPlayerDeath = function() {
  if (this.state === 'DYING' || this.state === 'DEAD') return;
  this.state = 'DYING';
  this.player.state = 'DEAD';
  this.player.animFrame = 0;
  AudioSys.playSfx('playerDeath');

  setTimeout(() => {
    this.state = 'DEAD';
    const latestCp = [...this.world.checkpoints].reverse().find(c => c.activated) || this.world.checkpoints[0];
    document.getElementById('death-cp-name').textContent = latestCp.name;
    document.getElementById('death-score').textContent = this.score;
    document.getElementById('death-wave').textContent = `Wave ${this.highestWaveReached} / 8`;
    document.getElementById('menu-death').classList.remove('hidden');
  }, 1100);
};

Game.respawnAtCheckpoint = function() {
  const latestCp = [...this.world.checkpoints].reverse().find(c => c.activated) || this.world.checkpoints[0];
  this.player.x = latestCp.x;
  this.player.y = GROUND_Y - this.player.h;
  this.player.vx = 0;
  this.player.vy = 0;
  this.player.hp = this.player.maxHp;
  this.player.lives = Math.max(2, this.player.lives);
  this.player.state = 'IDLE';
  this.player.invulnTimer = 85;

  this.shockwaves = [];
  this.enemyProjectiles = [];
  this.lavaPools = [];
  this.fallingRocks = [];
  this.camera.x = Math.max(0, Math.min(WORLD_WIDTH - 1280, this.player.x - 350));

  this.spawnWave(this.currentWaveIndex);

  document.getElementById('menu-death').classList.add('hidden');
  document.getElementById('menu-pause').classList.add('hidden');
  this.state = 'PLAYING';
  AudioSys.playSfx('respawn');
  this.triggerToast(`RESPAWNED AT ${latestCp.name.toUpperCase()}`);
  this.updateHud();
};

Game.triggerVictory = function() {
  this.state = 'VICTORY';
  AudioSys.stopMusic();
  AudioSys.playSfx('victory');
  document.getElementById('vic-score').textContent = this.score;
  document.getElementById('vic-waves').textContent = '8 / 8';
  document.getElementById('menu-victory').classList.remove('hidden');
};

Game.updateHud = function() {
  if (!this.player) return;
  const charCfg = this.player.charConfig;
  document.getElementById('hud-char-name').textContent = charCfg.name;
  document.getElementById('hud-combo-badge').textContent = `C${this.player.comboStep || 1}`;
  document.getElementById('hud-hp-text').textContent = `${this.player.hp} / ${this.player.maxHp}`;
  document.getElementById('hud-hp-bar').style.width = `${(this.player.hp / this.player.maxHp) * 100}%`;

  const livesContainer = document.getElementById('hud-lives-container');
  let heartsHtml = '';
  for (let i = 0; i < this.player.maxLives; i++) {
    if (i < this.player.lives) {
      heartsHtml += '<span class="text-rose-500 text-xs heart-active">❤️</span>';
    }
  }
  livesContainer.innerHTML = heartsHtml;

  const ragePct = Math.round((this.player.rage / this.player.maxRage) * 100);
  document.getElementById('hud-rage-pct').textContent = `${ragePct}%`;
  document.getElementById('hud-rage-bar').style.width = `${ragePct}%`;
  document.getElementById('hud-rage-label').textContent = ragePct >= 100 ? '🔥 PRESS Q/K ULTIMATE!' : '⚡ ULTIMATE (Q/K)';
  const touchUltBtn = document.getElementById('touch-ult');
  if (touchUltBtn) touchUltBtn.classList.toggle('touch-btn-ult-ready', ragePct >= 100);

  document.getElementById('hud-keys-count').textContent = this.keysCount;

  const area = WORLD_AREAS.find(a => this.player.x >= a.startX && this.player.x <= a.endX) || WORLD_AREAS[0];
  document.getElementById('hud-area-title').textContent = area.name;
  document.getElementById('hud-wave-num').textContent = `${Math.min(8, this.currentWaveIndex + 1)} / 8`;

  const aliveEnemies = this.enemies.filter(e => !e.dead).length + (this.boss && !this.boss.dead ? 1 : 0);
  document.getElementById('hud-enemies-left').textContent = aliveEnemies;

  const latestCp = [...this.world.checkpoints].reverse().find(c => c.activated) || this.world.checkpoints[0];
  document.getElementById('hud-checkpoint-name').textContent = latestCp.name;
  document.getElementById('hud-score').textContent = String(this.score).padStart(6, '0');

  const progressPct = Math.max(2, Math.min(100, (this.player.x / (WORLD_WIDTH - 200)) * 100));
  document.getElementById('hud-world-progress').style.width = `${progressPct}%`;

  if (this.boss) {
    document.getElementById('hud-boss-hp-text').textContent = `${this.boss.hp} / ${this.boss.maxHp}`;
    document.getElementById('hud-boss-bar').style.width = `${(this.boss.hp / this.boss.maxHp) * 100}%`;
  }
};
