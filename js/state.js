// ============================================================================
// 6. MAIN GAME STATE CONTROLLER
// ============================================================================
const Game = {
  canvas: document.getElementById('gameCanvas'),
  ctx: document.getElementById('gameCanvas').getContext('2d'),
  previewCanvas: document.getElementById('previewCanvas'),
  previewCtx: document.getElementById('previewCanvas').getContext('2d'),

  state: 'MENU', // MENU, INTRO, PLAYING, SHOP, TWIST, PAUSED, DYING, DEAD, VICTORY
  difficulty: 'Normal',
  selectedCharIndex: 0,
  score: 0,
  keysCount: 0,
  currentWaveIndex: 0,
  highestWaveReached: 1,
  bloodMoonActive: false,

  upgrades: {
    dmgLevel: 1,
    hpLevel: 1,
    spdLevel: 1
  },

  camera: { x: 0, y: 0, shakeTimer: 0, shakeIntensity: 0, lightningAlpha: 0 },
  world: createWorldGeometry(),
  player: null,
  enemies: [],
  enemyProjectiles: [],
  lavaPools: [],
  swordBeams: [],
  fallingRocks: [],
  particles: [],
  weatherParticles: [],
  shockwaves: [],
  floatingTexts: [],
  boss: null,

  keys: {},
  touchKeys: { left: false, right: false, down: false, jump: false, attack: false, dash: false, ultimate: false },
  keyBindings: {
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    down: ['KeyS', 'ArrowDown'],
    jump: ['Space', 'KeyW', 'ArrowUp'],
    attack: ['KeyJ'],
    dash: ['ShiftLeft', 'ShiftRight'],
    ultimate: ['KeyQ', 'KeyK']
  },
  remappingAction: null,

  diffMultipliers() {
    if (this.difficulty === 'Easy') return { hp: 0.85, dmg: 0.75, speed: 0.9 };
    if (this.difficulty === 'Hard') return { hp: 1.35, dmg: 1.3,  speed: 1.12 };
    return { hp: 1.0, dmg: 1.0, speed: 1.0 };
  },

  triggerToast(msg) {
    const toast = document.getElementById('hud-toast');
    const text = document.getElementById('hud-toast-text');
    text.textContent = msg;
    toast.classList.remove('opacity-0', '-translate-y-4');
    toast.classList.add('opacity-100', 'translate-y-0');
    clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      toast.classList.add('opacity-0', '-translate-y-4');
      toast.classList.remove('opacity-100', 'translate-y-0');
    }, 2600);
  },

  shakeCamera(duration = 12, intensity = 7) {
    this.camera.shakeTimer = duration;
    this.camera.shakeIntensity = intensity;
  },

  spawnParticles(x, y, color, count = 10, speed = 3.5) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 1.0,
        size: 3 + Math.random() * 4,
        color,
        life: 20 + Math.random() * 18
      });
    }
  },

  spawnFloatingText(x, y, text, color = '#fbbf24') {
    this.floatingTexts.push({ x, y, text, color, life: 44, maxLife: 44 });
  },

  tryFieldHeal() {
    if (this.state !== 'PLAYING' || !this.player) return;
    if (this.player.hp >= this.player.maxHp) {
      this.triggerToast('VITALITY IS ALREADY FULL!');
      return;
    }
    if (this.score < 250) {
      this.triggerToast('NEED 250 SCORE FOR FIELD HEAL!');
      return;
    }
    this.score -= 250;
    const heal = 45;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
    AudioSys.playSfx('pickup');
    this.spawnFloatingText(this.player.x + 20, this.player.y - 12, `+${heal} HP!`, '#34d399');
    this.spawnParticles(this.player.x + 22, this.player.y + 30, '#34d399', 18, 4);
    this.updateHud();
  },

  toggleShop() {
    if (this.state === 'PLAYING') {
      this.state = 'SHOP';
      this.refreshShopUI();
      document.getElementById('menu-shop').classList.remove('hidden');
      AudioSys.playSfx('uiClick');
    } else if (this.state === 'SHOP') {
      this.state = 'PLAYING';
      document.getElementById('menu-shop').classList.add('hidden');
      AudioSys.playSfx('uiClick');
    }
  },

  refreshShopUI() {
    if (!this.player) return;
    document.getElementById('shop-score-display').textContent = this.score;

    const dmgCost = 350 + (this.upgrades.dmgLevel - 1) * 200;
    const hpCost  = 300 + (this.upgrades.hpLevel - 1) * 180;
    const spdCost = 300 + (this.upgrades.spdLevel - 1) * 180;

    document.getElementById('shop-lvl-dmg').textContent = `Lv. ${this.upgrades.dmgLevel} / 5`;
    document.getElementById('btn-buy-dmg').textContent = this.upgrades.dmgLevel >= 5 ? 'MAXED' : `Upgrade (${dmgCost} PTS)`;

    document.getElementById('shop-lvl-hp').textContent = `Lv. ${this.upgrades.hpLevel} / 5`;
    document.getElementById('btn-buy-hp').textContent = this.upgrades.hpLevel >= 5 ? 'MAXED' : `Upgrade (${hpCost} PTS)`;

    document.getElementById('shop-lvl-spd').textContent = `Lv. ${this.upgrades.spdLevel} / 5`;
    document.getElementById('btn-buy-spd').textContent = this.upgrades.spdLevel >= 5 ? 'MAXED' : `Upgrade (${spdCost} PTS)`;

    document.getElementById('shop-lvl-heart').textContent = `${this.player.lives} / 3`;
  },

  saveProgress(checkpointId) {
    const saveObj = {
      checkpointId,
      score: this.score,
      keysCount: this.keysCount,
      upgrades: this.upgrades,
      charIndex: this.selectedCharIndex,
      difficulty: this.difficulty,
      waveIndex: this.currentWaveIndex,
      bloodMoonActive: this.bloodMoonActive,
      timestamp: Date.now()
    };
    try {
      localStorage.setItem('RETRY_SAVE_V5', JSON.stringify(saveObj));
    } catch (e) {}
    this.refreshSaveUI();
  },

  loadSavedGame() {
    try {
      const raw = localStorage.getItem('RETRY_SAVE_V5');
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  },

  refreshSaveUI() {
    const saved = this.loadSavedGame();
    const btnContinue = document.getElementById('btn-continue');
    const lblSave = document.getElementById('menu-save-label');
    if (saved && typeof saved.checkpointId === 'number') {
      btnContinue.disabled = false;
      const cp = this.world.checkpoints[saved.checkpointId] || this.world.checkpoints[0];
      lblSave.textContent = `${cp.name} (${saved.score} pts)`;
      lblSave.className = 'text-emerald-400';
    } else {
      btnContinue.disabled = true;
      lblSave.textContent = 'None';
      lblSave.className = 'text-slate-400';
    }
  }
};
