// ============================================================================
// 2. WEB AUDIO SYNTHESIZER
// ============================================================================
class SoundSystem {
  constructor() {
    this.ctx = null;
    this.masterVol = 0.8;
    this.bgmVol = 0.7;
    this.sfxVol = 0.85;
    this.muted = false;
    this.currentTrack = null;
    this.bgmTimer = null;
    this.stepIndex = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  effectiveSfxGain() {
    if (this.muted) return 0;
    return this.masterVol * this.sfxVol;
  }

  effectiveBgmGain() {
    if (this.muted) return 0;
    return this.masterVol * this.bgmVol * 0.18;
  }

  playTone(freq, type, duration, vol = 0.3, slideFreq = null) {
    this.init();
    const gainVal = this.effectiveSfxGain() * vol;
    if (gainVal <= 0.001 || !this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideFreq), now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playSfx(name) {
    switch (name) {
      case 'uiClick':
        this.playTone(660, 'triangle', 0.07, 0.35, 880);
        break;
      case 'footstep':
        this.playTone(110 + Math.random() * 25, 'triangle', 0.05, 0.12, 60);
        break;
      case 'jump':
        this.playTone(220, 'square', 0.16, 0.25, 520);
        break;
      case 'mushroomBounce':
        this.playTone(180, 'sine', 0.28, 0.45, 780);
        break;
      case 'dash':
        this.playTone(340, 'sine', 0.14, 0.35, 110);
        break;
      case 'land':
        this.playTone(130, 'triangle', 0.08, 0.25, 65);
        break;
      case 'swordSwing':
        this.playTone(420, 'sawtooth', 0.11, 0.3, 140);
        break;
      case 'comboFinisher':
        this.playTone(580, 'sawtooth', 0.18, 0.45, 120);
        break;
      case 'ultimateBeam':
        [330, 440, 660, 880].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 'sawtooth', 0.22, 0.5, f * 1.4), i * 45);
        });
        break;
      case 'swordHit':
        this.playTone(190, 'square', 0.12, 0.45, 75);
        setTimeout(() => this.playTone(520, 'sawtooth', 0.08, 0.3, 290), 25);
        break;
      case 'shieldBlock':
        this.playTone(820, 'triangle', 0.09, 0.4, 300);
        break;
      case 'stingerShoot':
        this.playTone(680, 'sawtooth', 0.1, 0.28, 220);
        break;
      case 'crateBreak':
        this.playTone(140, 'square', 0.12, 0.4, 55);
        break;
      case 'chestOpen':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 'triangle', 0.22, 0.5), i * 80);
        });
        break;
      case 'playerHurt':
        this.playTone(160, 'sawtooth', 0.22, 0.45, 55);
        break;
      case 'soulRevive':
        [330, 440, 587.33, 880].forEach((f, idx) => {
          setTimeout(() => this.playTone(f, 'triangle', 0.25, 0.5), idx * 70);
        });
        break;
      case 'boarAlert':
        this.playTone(150, 'sawtooth', 0.16, 0.32, 260);
        break;
      case 'beeAggro':
        this.playTone(580, 'sawtooth', 0.18, 0.3, 760);
        break;
      case 'enemyDefeat':
        this.playTone(300, 'square', 0.1, 0.35, 600);
        setTimeout(() => this.playTone(600, 'square', 0.15, 0.35, 900), 70);
        break;
      case 'pickup':
        this.playTone(523.25, 'sine', 0.1, 0.4, 659.25);
        setTimeout(() => this.playTone(783.99, 'sine', 0.18, 0.4, 1046.5), 80);
        break;
      case 'checkpoint':
        [440, 554.37, 659.25, 880].forEach((f, idx) => {
          setTimeout(() => this.playTone(f, 'triangle', 0.22, 0.4), idx * 75);
        });
        break;
      case 'playerDeath':
        [300, 250, 200, 130].forEach((f, idx) => {
          setTimeout(() => this.playTone(f, 'sawtooth', 0.25, 0.45, f * 0.8), idx * 140);
        });
        break;
      case 'respawn':
        [261.6, 329.6, 392.0, 523.2].forEach((f, idx) => {
          setTimeout(() => this.playTone(f, 'sine', 0.18, 0.4), idx * 65);
        });
        break;
      case 'bossRoar':
        this.playTone(95, 'sawtooth', 0.65, 0.6, 42);
        setTimeout(() => this.playTone(130, 'square', 0.45, 0.5, 55), 120);
        break;
      case 'bossStomp':
        this.playTone(85, 'square', 0.38, 0.6, 30);
        break;
      case 'victory':
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, idx) => {
          setTimeout(() => this.playTone(f, 'square', 0.22, 0.45), idx * 130);
        });
        break;
    }
  }

  startMusic(trackName) {
    if (this.currentTrack === trackName && this.bgmTimer) return;
    this.stopMusic();
    this.currentTrack = trackName;
    this.stepIndex = 0;

    const tracks = {
      menu:      { tempo: 260, notes: [261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 293.66, 349.23] },
      explore:   { tempo: 220, notes: [220.00, 261.63, 329.63, 293.66, 261.63, 329.63, 392.00, 329.63] },
      bloodmoon: { tempo: 165, notes: [146.83, 174.61, 220.00, 207.65, 146.83, 220.00, 233.08, 220.00] },
      boss:      { tempo: 130, notes: [110.00, 130.81, 146.83, 155.56, 146.83, 130.81, 110.00, 98.00] }
    };

    const selected = tracks[trackName] || tracks.explore;
    this.bgmTimer = setInterval(() => {
      if (this.muted || Game.state === 'PAUSED' || Game.state === 'SHOP' || Game.state === 'TWIST') return;
      this.init();
      if (!this.ctx) return;
      const gainVal = this.effectiveBgmGain();
      if (gainVal <= 0.001) return;

      const freq = selected.notes[this.stepIndex % selected.notes.length];
      this.stepIndex++;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = (trackName === 'boss' || trackName === 'bloodmoon') ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (selected.tempo / 1000) * 0.9);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + (selected.tempo / 1000));
    }, selected.tempo);
  }

  stopMusic() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.currentTrack = null;
  }
}

const AudioSys = new SoundSystem();
