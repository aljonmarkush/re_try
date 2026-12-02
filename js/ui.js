// ============================================================================
// 13. UI, SHOP, PLOT TWIST & MENU BINDINGS
// ============================================================================
function hideAllModals() {
  ['menu-main', 'menu-intro', 'menu-char-select', 'menu-howto', 'menu-settings', 'menu-credits', 'menu-pause', 'menu-shop', 'menu-twist', 'menu-death', 'menu-victory']
    .forEach(id => document.getElementById(id).classList.add('hidden'));
}

function renderMenuCharacterPreview() {
  const pctx = Game.previewCtx;
  pctx.clearRect(0, 0, 180, 180);
  const cfg = WARRIOR_CLASSES[Game.selectedCharIndex];
  const frame = Math.floor(Date.now() / 160) % 4;
  drawSpriteFrame(pctx, Assets.images.heroIdle, 4, frame, 26, 22, 128, 128, false, cfg.tintFilter);
}

function buildCharacterCards() {
  const grid = document.getElementById('char-cards-grid');
  grid.innerHTML = '';
  WARRIOR_CLASSES.forEach((c, idx) => {
    const selected = idx === Game.selectedCharIndex;
    const card = document.createElement('div');
    card.className = `p-4 rounded-xl cursor-pointer transition border-2 ${
      selected ? 'bg-amber-500/20 border-amber-400 shadow-lg' : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
    }`;
    card.innerHTML = `
      <div class="flex items-center justify-between mb-2">
        <span class="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-bold pixel-font text-[10px]">${c.badge}</span>
        ${selected ? '<span class="text-xs font-bold text-amber-400">✓ SELECTED</span>' : ''}
      </div>
      <div class="font-bold text-white text-sm mb-1">${c.name}</div>
      <p class="text-xs text-slate-300 mb-3 leading-relaxed">${c.desc}</p>
      <div class="text-[11px] text-slate-400 space-y-1 border-t border-slate-800 pt-2">
        <div>Max Health: <strong class="text-emerald-400">${c.maxHp} HP + 2 ❤️</strong></div>
        <div>Blade Damage: <strong class="text-amber-300">${Math.round(c.dmgMult * 100)}%</strong></div>
        <div>Speed: <strong class="text-sky-300">${Math.round(c.speedMult * 100)}%</strong></div>
      </div>
    `;
    card.onclick = () => {
      AudioSys.playSfx('uiClick');
      Game.selectedCharIndex = idx;
      document.getElementById('menu-preview-name').textContent = c.name;
      document.getElementById('menu-preview-desc').textContent = c.desc;
      buildCharacterCards();
    };
    grid.appendChild(card);
  });
}

function toggleFullScreenMode() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
}

window.addEventListener('keydown', e => {
  if (Game.remappingAction) {
    e.preventDefault();
    Game.keyBindings[Game.remappingAction] = [e.code];
    document.querySelector(`[data-remap="${Game.remappingAction}"]`).textContent = e.code;
    Game.remappingAction = null;
    AudioSys.playSfx('uiClick');
    return;
  }

  if ((Game.state === 'PLAYING' || Game.state === 'INTRO') && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }
  Game.keys[e.code] = true;

  if (e.code === 'KeyH' && Game.state === 'PLAYING') {
    Game.tryFieldHeal();
  }

  if (e.code === 'KeyB' && (Game.state === 'PLAYING' || Game.state === 'SHOP')) {
    Game.toggleShop();
  }

  if (e.code === 'Escape') {
    if (Game.state === 'SHOP') {
      Game.toggleShop();
    } else if (Game.state === 'PLAYING') {
      Game.state = 'PAUSED';
      document.getElementById('menu-pause').classList.remove('hidden');
      AudioSys.playSfx('uiClick');
    } else if (Game.state === 'PAUSED') {
      Game.state = 'PLAYING';
      document.getElementById('menu-pause').classList.add('hidden');
      AudioSys.playSfx('uiClick');
    }
  }

  if (Game.state === 'INTRO' && e.code === 'Space') {
    Game.startNewGame(0, 0, 0);
  }
});

window.addEventListener('keyup', e => {
  Game.keys[e.code] = false;
});
window.addEventListener('blur', () => {
  Game.keys = {};
  MobileControls.releaseAll();
});

Game.canvas.addEventListener('mousedown', e => {
  if (Game.state !== 'PLAYING' || !Game.player) return;
  if (e.button === 0) {
    const holdDown = Game.keyBindings.down.some(k => Game.keys[k]);
    if (Game.player.attackCooldown <= 0 && Game.player.attackTimer <= 0) {
      Game.player.startAttack(!Game.player.onGround && holdDown);
    }
  } else if (e.button === 2) {
    if (Game.player.dashCooldown <= 0 && Game.player.dashTimer <= 0) {
      Game.player.startDash();
    }
  }
});
Game.canvas.addEventListener('contextmenu', e => e.preventDefault());

// Plot Twist Modal Continue Button -> Launches Wave 6 (Act II Blood Moon)
document.getElementById('btn-continue-twist').onclick = () => {
  AudioSys.playSfx('uiClick');
  document.getElementById('menu-twist').classList.add('hidden');
  Game.currentWaveIndex = 5; // Wave 6 (index 5)
  Game.highestWaveReached = 6;
  Game.state = 'PLAYING';
  AudioSys.startMusic('bloodmoon');
  Game.spawnWave(Game.currentWaveIndex);
  Game.updateHud();
};

// RPG Upgrade Shop Buttons (With Level Caps & Scaling Costs)
document.getElementById('btn-hud-shop').onclick = () => Game.toggleShop();
document.getElementById('btn-close-shop').onclick = () => Game.toggleShop();

document.getElementById('btn-buy-dmg').onclick = () => {
  const cost = 350 + (Game.upgrades.dmgLevel - 1) * 200;
  if (Game.upgrades.dmgLevel < 5 && Game.score >= cost) {
    Game.score -= cost;
    Game.upgrades.dmgLevel++;
    AudioSys.playSfx('chestOpen');
    Game.refreshShopUI();
    Game.updateHud();
  } else {
    AudioSys.playSfx('playerHurt');
  }
};
document.getElementById('btn-buy-hp').onclick = () => {
  const cost = 300 + (Game.upgrades.hpLevel - 1) * 180;
  if (Game.upgrades.hpLevel < 5 && Game.score >= cost && Game.player) {
    Game.score -= cost;
    Game.upgrades.hpLevel++;
    Game.player.maxHp += 25;
    Game.player.hp = Math.min(Game.player.maxHp, Game.player.hp + 40);
    AudioSys.playSfx('chestOpen');
    Game.refreshShopUI();
    Game.updateHud();
  } else {
    AudioSys.playSfx('playerHurt');
  }
};
document.getElementById('btn-buy-spd').onclick = () => {
  const cost = 300 + (Game.upgrades.spdLevel - 1) * 180;
  if (Game.upgrades.spdLevel < 5 && Game.score >= cost) {
    Game.score -= cost;
    Game.upgrades.spdLevel++;
    AudioSys.playSfx('chestOpen');
    Game.refreshShopUI();
    Game.updateHud();
  } else {
    AudioSys.playSfx('playerHurt');
  }
};
document.getElementById('btn-buy-heart').onclick = () => {
  if (Game.player && Game.score >= 600 && Game.player.lives < 3) {
    Game.score -= 600;
    Game.player.lives++;
    AudioSys.playSfx('soulRevive');
    Game.refreshShopUI();
    Game.updateHud();
  } else {
    AudioSys.playSfx('playerHurt');
  }
};

document.getElementById('btn-new-game').onclick = () => {
  AudioSys.playSfx('uiClick');
  hideAllModals();
  Game.state = 'INTRO';
  document.getElementById('menu-intro').classList.remove('hidden');
  AudioSys.startMusic('menu');
};

document.getElementById('btn-skip-intro').onclick = () => {
  AudioSys.playSfx('uiClick');
  Game.startNewGame(0, 0, 0);
};

document.getElementById('btn-continue').onclick = () => {
  const saved = Game.loadSavedGame();
  if (!saved) return;
  AudioSys.playSfx('uiClick');
  Game.selectedCharIndex = saved.charIndex || 0;
  Game.difficulty = saved.difficulty || 'Normal';
  if (saved.upgrades) Game.upgrades = saved.upgrades;
  Game.keysCount = saved.keysCount || 0;
  Game.bloodMoonActive = !!saved.bloodMoonActive;
  Game.startNewGame(saved.checkpointId || 0, saved.score || 0, saved.waveIndex || 0);
};

document.getElementById('btn-open-char').onclick = () => {
  AudioSys.playSfx('uiClick');
  buildCharacterCards();
  document.getElementById('menu-char-select').classList.remove('hidden');
};
document.getElementById('btn-close-char').onclick = () => {
  AudioSys.playSfx('uiClick');
  document.getElementById('menu-char-select').classList.add('hidden');
};
document.getElementById('btn-confirm-char').onclick = () => {
  AudioSys.playSfx('uiClick');
  document.getElementById('menu-char-select').classList.add('hidden');
};

document.getElementById('btn-open-howto').onclick = () => {
  AudioSys.playSfx('uiClick');
  document.getElementById('menu-howto').classList.remove('hidden');
};
document.getElementById('btn-close-howto').onclick = () => {
  AudioSys.playSfx('uiClick');
  document.getElementById('menu-howto').classList.add('hidden');
};

document.querySelectorAll('.remap-btn').forEach(btn => {
  btn.onclick = () => {
    Game.remappingAction = btn.dataset.remap;
    btn.textContent = 'Press any key...';
  };
});

document.getElementById('btn-open-settings').onclick = () => {
  AudioSys.playSfx('uiClick');
  document.getElementById('menu-settings').classList.remove('hidden');
};
document.getElementById('btn-close-settings').onclick = () => {
  AudioSys.playSfx('uiClick');
  document.getElementById('menu-settings').classList.add('hidden');
};

document.getElementById('btn-open-credits').onclick = () => {
  AudioSys.playSfx('uiClick');
  document.getElementById('menu-credits').classList.remove('hidden');
};
document.getElementById('btn-close-credits').onclick = () => {
  AudioSys.playSfx('uiClick');
  document.getElementById('menu-credits').classList.add('hidden');
};

document.getElementById('btn-exit-game').onclick = () => {
  AudioSys.playSfx('uiClick');
  Game.triggerToast('Thanks for playing RE: TRY! Close tab or press New Game anytime.');
};

document.getElementById('btn-hud-heal').onclick = () => Game.tryFieldHeal();
document.getElementById('btn-hud-pause').onclick = () => {
  if (Game.state === 'PLAYING') {
    Game.state = 'PAUSED';
    document.getElementById('menu-pause').classList.remove('hidden');
    AudioSys.playSfx('uiClick');
  }
};
document.getElementById('btn-hud-fullscreen').onclick = toggleFullScreenMode;
document.getElementById('btn-fullscreen').onclick = toggleFullScreenMode;

document.getElementById('btn-pause-resume').onclick = () => {
  AudioSys.playSfx('uiClick');
  document.getElementById('menu-pause').classList.add('hidden');
  Game.state = 'PLAYING';
};
document.getElementById('btn-pause-checkpoint').onclick = () => {
  AudioSys.playSfx('uiClick');
  Game.respawnAtCheckpoint();
};
document.getElementById('btn-pause-settings').onclick = () => {
  AudioSys.playSfx('uiClick');
  document.getElementById('menu-settings').classList.remove('hidden');
};
document.getElementById('btn-pause-restart').onclick = () => {
  AudioSys.playSfx('uiClick');
  Game.startNewGame(0, 0, 0);
};
document.getElementById('btn-pause-mainmenu').onclick = () => {
  AudioSys.playSfx('uiClick');
  hideAllModals();
  document.getElementById('hud-layer').classList.add('hidden');
  document.getElementById('menu-main').classList.remove('hidden');
  Game.state = 'MENU';
  Game.refreshSaveUI();
  AudioSys.startMusic('menu');
};

document.getElementById('btn-respawn-cp').onclick = () => {
  AudioSys.playSfx('uiClick');
  Game.respawnAtCheckpoint();
};
document.getElementById('btn-death-restart').onclick = () => {
  AudioSys.playSfx('uiClick');
  Game.startNewGame(0, 0, 0);
};
document.getElementById('btn-death-mainmenu').onclick = () => {
  AudioSys.playSfx('uiClick');
  hideAllModals();
  document.getElementById('hud-layer').classList.add('hidden');
  document.getElementById('menu-main').classList.remove('hidden');
  Game.state = 'MENU';
  Game.refreshSaveUI();
};
document.getElementById('btn-vic-playagain').onclick = () => {
  AudioSys.playSfx('uiClick');
  Game.startNewGame(0, 0, 0);
};
document.getElementById('btn-vic-mainmenu').onclick = () => {
  AudioSys.playSfx('uiClick');
  hideAllModals();
  document.getElementById('hud-layer').classList.add('hidden');
  document.getElementById('menu-main').classList.remove('hidden');
  Game.state = 'MENU';
  Game.refreshSaveUI();
};

document.getElementById('rng-vol-master').oninput = e => {
  AudioSys.masterVol = Number(e.target.value) / 100;
  document.getElementById('lbl-vol-master').textContent = `${e.target.value}%`;
};
document.getElementById('rng-vol-bgm').oninput = e => {
  AudioSys.bgmVol = Number(e.target.value) / 100;
  document.getElementById('lbl-vol-bgm').textContent = `${e.target.value}%`;
};
document.getElementById('rng-vol-sfx').oninput = e => {
  AudioSys.sfxVol = Number(e.target.value) / 100;
  document.getElementById('lbl-vol-sfx').textContent = `${e.target.value}%`;
};
document.getElementById('btn-toggle-mute').onclick = e => {
  AudioSys.muted = !AudioSys.muted;
  e.target.textContent = AudioSys.muted ? '🔇 Audio Muted' : '🔊 Audio Active';
};
document.querySelectorAll('.diff-btn').forEach(btn => {
  btn.onclick = () => {
    AudioSys.playSfx('uiClick');
    Game.difficulty = btn.dataset.diff;
    document.getElementById('menu-diff-label').textContent = Game.difficulty;
    document.querySelectorAll('.diff-btn').forEach(b => {
      b.className = b === btn
        ? 'diff-btn px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold border border-amber-400'
        : 'diff-btn px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-bold border border-slate-700';
    });
  };
});
