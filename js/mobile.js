// ============================================================================
// 14. MOBILE TOUCH CONTROLS & RESPONSIVE EXPERIENCE (ISOLATED FROM KEYBOARD)
// ============================================================================
const MobileControls = {
  mode: 'auto', // 'auto' | 'on' | 'off'
  isTouchDevice: ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.matchMedia('(pointer: coarse)').matches,
  rotateDismissed: false,
  isVisible: false,

  shouldShow() {
    if (this.mode === 'on') return true;
    if (this.mode === 'off') return false;
    return this.isTouchDevice || window.innerWidth <= 960;
  },

  syncVisibility() {
    const overlay = document.getElementById('mobile-controls');
    if (!overlay) return;
    const wantVisible = (Game.state === 'PLAYING') && this.shouldShow();
    if (wantVisible !== this.isVisible) {
      this.isVisible = wantVisible;
      if (wantVisible) {
        overlay.classList.remove('hidden');
      } else {
        overlay.classList.add('hidden');
        this.releaseAll();
      }
    }
    this.checkOrientation();
  },

  checkOrientation() {
    const hint = document.getElementById('mobile-rotate-hint');
    if (!hint) return;
    const isPortraitPhone = this.isTouchDevice && window.innerHeight > window.innerWidth && window.innerWidth < 680;
    if (isPortraitPhone && !this.rotateDismissed) {
      hint.classList.remove('hidden');
    } else {
      hint.classList.add('hidden');
    }
  },

  releaseAll() {
    Object.keys(Game.touchKeys).forEach(k => { Game.touchKeys[k] = false; });
    document.querySelectorAll('.touch-btn.pressed').forEach(b => b.classList.remove('pressed'));
  },

  bindHoldButton(btnId, touchKeyName, onPress = null) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    const press = (e) => {
      e.preventDefault();
      AudioSys.init();
      Game.touchKeys[touchKeyName] = true;
      btn.classList.add('pressed');
      if (onPress) onPress();
    };
    const release = (e) => {
      if (e) e.preventDefault();
      Game.touchKeys[touchKeyName] = false;
      btn.classList.remove('pressed');
    };
    btn.addEventListener('touchstart', press, { passive: false });
    btn.addEventListener('touchend', release, { passive: false });
    btn.addEventListener('touchcancel', release, { passive: false });
    btn.addEventListener('mousedown', press);
    btn.addEventListener('mouseup', release);
    btn.addEventListener('mouseleave', release);
  },

  init() {
    const dpadRow = document.getElementById('touch-dpad-row');
    const leftBtn = document.getElementById('touch-left');
    const rightBtn = document.getElementById('touch-right');

    const updateDpadFromClientX = (clientX) => {
      const rect = dpadRow.getBoundingClientRect();
      const midX = rect.left + rect.width / 2;
      const goLeft = clientX < midX;
      Game.touchKeys.left = goLeft;
      Game.touchKeys.right = !goLeft;
      leftBtn.classList.toggle('pressed', goLeft);
      rightBtn.classList.toggle('pressed', !goLeft);
    };

    const clearDpad = (e) => {
      if (e) e.preventDefault();
      Game.touchKeys.left = false;
      Game.touchKeys.right = false;
      leftBtn.classList.remove('pressed');
      rightBtn.classList.remove('pressed');
    };

    dpadRow.addEventListener('touchstart', (e) => {
      e.preventDefault();
      AudioSys.init();
      if (e.targetTouches[0]) updateDpadFromClientX(e.targetTouches[0].clientX);
    }, { passive: false });

    dpadRow.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (e.targetTouches[0]) updateDpadFromClientX(e.targetTouches[0].clientX);
    }, { passive: false });

    dpadRow.addEventListener('touchend', (e) => {
      if (e.targetTouches.length === 0) clearDpad(e);
    }, { passive: false });
    dpadRow.addEventListener('touchcancel', clearDpad, { passive: false });

    let mouseDpadDown = false;
    dpadRow.addEventListener('mousedown', (e) => {
      e.preventDefault();
      mouseDpadDown = true;
      updateDpadFromClientX(e.clientX);
    });
    window.addEventListener('mousemove', (e) => {
      if (mouseDpadDown) updateDpadFromClientX(e.clientX);
    });
    window.addEventListener('mouseup', () => {
      if (mouseDpadDown) { mouseDpadDown = false; clearDpad(); }
    });

    this.bindHoldButton('touch-down', 'down');
    this.bindHoldButton('touch-jump', 'jump');
    this.bindHoldButton('touch-attack', 'attack', () => {
      if (Game.state === 'PLAYING' && Game.player && Game.player.attackCooldown <= 0 && Game.player.attackTimer <= 0) {
        const holdDown = Game.keyBindings.down.some(k => Game.keys[k]) || Game.touchKeys.down;
        Game.player.startAttack(!Game.player.onGround && holdDown);
      }
    });
    this.bindHoldButton('touch-dash', 'dash', () => {
      if (Game.state === 'PLAYING' && Game.player && Game.player.dashCooldown <= 0 && Game.player.dashTimer <= 0) {
        Game.player.startDash();
      }
    });
    this.bindHoldButton('touch-ult', 'ultimate', () => {
      if (Game.state === 'PLAYING' && Game.player && Game.player.rage >= Game.player.maxRage) {
        Game.player.unleashUltimate();
      }
    });

    const toggleTouchBtn = document.getElementById('btn-toggle-touch');
    if (toggleTouchBtn) {
      toggleTouchBtn.onclick = () => {
        AudioSys.playSfx('uiClick');
        const nextMap = { auto: 'on', on: 'off', off: 'auto' };
        this.mode = nextMap[this.mode];
        const labelMap = { auto: '📱 Auto', on: '📱 Always On', off: '📱 Hidden' };
        toggleTouchBtn.textContent = labelMap[this.mode];
        this.syncVisibility();
      };
    }

    const dismissBtn = document.getElementById('btn-dismiss-rotate');
    if (dismissBtn) {
      dismissBtn.onclick = () => {
        this.rotateDismissed = true;
        document.getElementById('mobile-rotate-hint').classList.add('hidden');
      };
    }

    window.addEventListener('resize', () => this.syncVisibility());
    window.addEventListener('orientationchange', () => setTimeout(() => this.syncVisibility(), 150));
    window.addEventListener('touchstart', () => AudioSys.init(), { once: true, passive: true });
    this.checkOrientation();
  }
};

const _origMainLoop = mainLoop;
mainLoop = function(now) {
  MobileControls.syncVisibility();
  _origMainLoop(now);
};

MobileControls.init();

Assets.loadAll(() => {
  console.log('All RE: TRY V5 Director’s Cut sprite sheets loaded.');
});
Game.refreshSaveUI();
requestAnimationFrame(mainLoop);
