/**
 * Main Game Engine, UI Controller, Input Handler, HUD, and Bootstrap.
 */
window.JetpackRace = window.JetpackRace || {};

(function (JR) {
  'use strict';

  const GAME_STATES = Object.freeze({
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    VICTORY: 'VICTORY',
    GAME_OVER: 'GAME_OVER'
  });

  const COLORS = Object.freeze({
    CYAN: '#00F0FF',
    PURPLE: '#A855F7',
    ORANGE: '#FF6B00',
    GOLD: '#FFD166',
    RED: '#FF3366'
  });

  const STORAGE_KEY = 'jetpack_race_phase01_save_v1';

  const DEFAULT_SAVE = {
    bestScore: 0,
    totalCoins: 0,
    settings: {
      muted: false,
      volume: 0.7,
      screenShake: true
    }
  };

  function loadSaveData() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_SAVE));
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number(parsed.bestScore) || 0,
        totalCoins: Number(parsed.totalCoins) || 0,
        settings: {
          muted: Boolean(parsed.settings && parsed.settings.muted),
          volume:
            parsed.settings && typeof parsed.settings.volume === 'number'
              ? Math.max(0, Math.min(1, parsed.settings.volume))
              : 0.7,
          screenShake:
            parsed.settings && typeof parsed.settings.screenShake === 'boolean'
              ? parsed.settings.screenShake
              : true
        }
      };
    } catch (_) {
      return JSON.parse(JSON.stringify(DEFAULT_SAVE));
    }
  }

  function saveData(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      // Ignore storage quota or private-mode errors
    }
  }

  class UIController {
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.settingsReturnTarget = 'menu';

      this.screens = {
        menu: document.getElementById('screen-menu'),
        levels: document.getElementById('screen-levels'),
        howto: document.getElementById('screen-howto'),
        settings: document.getElementById('screen-settings'),
        pause: document.getElementById('screen-pause'),
        victory: document.getElementById('screen-victory'),
        gameover: document.getElementById('screen-gameover')
      };

      this.hud = document.getElementById('game-hud');
      this.touchControls = document.getElementById('touch-controls');
      this.launchBanner = document.getElementById('launch-banner');
      this.launchSectorName = document.getElementById('launch-sector-name');
      this._launchTimer = null;

      this.hudRefs = {
        level: document.getElementById('hud-level'),
        fuelPct: document.getElementById('hud-fuel-pct'),
        fuelBar: document.getElementById('hud-fuel-bar'),
        shieldText: document.getElementById('hud-shield-text'),
        shieldPips: Array.from(document.querySelectorAll('#hud-shield-pips .shield-pip')),
        distance: document.getElementById('hud-distance'),
        distanceBar: document.getElementById('hud-distance-bar'),
        score: document.getElementById('hud-score'),
        coins: document.getElementById('hud-coins-count')
      };

      this._bindEvents();
      this._renderCampaignLevels();
    }

    _bindEvents() {
      const click = (id, fn) => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('click', () => {
            this.callbacks.onClickSound();
            fn();
          });
        }
      };

      click('btn-play', () => this.callbacks.onStartLevel(1));
      click('btn-levels', () => this.showScreen('levels'));
      click('btn-howto', () => this.showScreen('howto'));
      click('btn-settings', () => {
        this.settingsReturnTarget = 'menu';
        this.showScreen('settings');
      });

      click('btn-levels-back', () => this.showScreen('menu'));
      click('btn-howto-back', () => this.showScreen('menu'));
      click('btn-howto-play', () => this.callbacks.onStartLevel(1));
      click('btn-settings-back', () => this.showScreen(this.settingsReturnTarget));

      click('btn-pause', () => this.callbacks.onTogglePause());
      click('btn-resume', () => this.callbacks.onResume());
      click('btn-pause-restart', () => this.callbacks.onRestart());
      click('btn-pause-settings', () => {
        this.settingsReturnTarget = 'pause';
        this.showScreen('settings');
      });
      click('btn-pause-menu', () => this.callbacks.onQuitToMenu());

      click('btn-victory-restart', () => this.callbacks.onRestart());
      click('btn-victory-levels', () => {
        this.callbacks.onQuitToMenu();
        this.showScreen('levels');
      });
      click('btn-victory-menu', () => this.callbacks.onQuitToMenu());

      click('btn-gameover-restart', () => this.callbacks.onRestart());
      click('btn-gameover-menu', () => this.callbacks.onQuitToMenu());

      const muteToggle = document.getElementById('toggle-mute');
      const volumeRange = document.getElementById('range-volume');
      const volumeLabel = document.getElementById('volume-label');
      const shakeToggle = document.getElementById('toggle-shake');
      const resetSaveBtn = document.getElementById('btn-reset-save');

      muteToggle.addEventListener('change', () => {
        this.callbacks.onUpdateSettings({ muted: muteToggle.checked });
      });

      volumeRange.addEventListener('input', () => {
        const val = Number(volumeRange.value) / 100;
        volumeLabel.textContent = `${volumeRange.value}%`;
        this.callbacks.onUpdateSettings({ volume: val });
      });

      shakeToggle.addEventListener('change', () => {
        this.callbacks.onUpdateSettings({ screenShake: shakeToggle.checked });
      });

      resetSaveBtn.addEventListener('click', () => {
        this.callbacks.onClickSound();
        this.callbacks.onResetSave();
      });
    }

    _renderCampaignLevels() {
      const grid = document.getElementById('levels-grid');
      const hint = document.getElementById('levels-hint');
      grid.innerHTML = '';

      for (const lvl of JR.CAMPAIGN_LEVELS) {
        const card = document.createElement('article');
        card.className = `level-card ${lvl.playable ? 'unlocked' : 'locked'}`;

        const accent = document.createElement('div');
        accent.className = 'level-accent-bar';
        accent.style.background = `linear-gradient(90deg, ${lvl.palette.primary}, ${lvl.palette.accent})`;

        const top = document.createElement('div');
        top.className = 'level-card-top';

        const num = document.createElement('span');
        num.className = 'level-num';
        num.style.color = lvl.palette.primary;
        num.textContent = lvl.code;

        const badge = document.createElement('span');
        badge.className = `level-badge ${lvl.playable ? 'ready' : 'soon'}`;
        badge.textContent = lvl.statusLabel;

        top.append(num, badge);

        const title = document.createElement('h3');
        title.className = 'level-name';
        title.textContent = `${lvl.id}. ${lvl.name}`;

        const desc = document.createElement('p');
        desc.className = 'level-desc';
        desc.textContent = lvl.description;

        const meta = document.createElement('div');
        meta.className = 'level-meta';
        meta.innerHTML = `<span>DIST: <strong>${lvl.targetDistance}m</strong></span><span>DIFF: <strong>${lvl.difficulty}</strong></span>`;

        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.className = lvl.playable
          ? 'cyber-btn cyber-btn-primary compact-btn'
          : 'cyber-btn cyber-btn-ghost compact-btn';

        if (lvl.playable) {
          actionBtn.textContent = `▶ PLAY LEVEL ${lvl.id}`;
          actionBtn.addEventListener('click', () => {
            this.callbacks.onClickSound();
            this.callbacks.onStartLevel(lvl.id);
          });
        } else {
          actionBtn.textContent = `🔒 LOCKED (${lvl.statusLabel})`;
          actionBtn.addEventListener('click', () => {
            this.callbacks.onClickSound();
            if (hint) {
              hint.textContent = `${lvl.name} unlocks in ${lvl.statusLabel} — Sector 01 is ready to race!`;
            }
          });
        }

        card.append(accent, top, title, desc, meta, actionBtn);
        grid.appendChild(card);
      }
    }

    syncSaveAndSettings(data) {
      document.getElementById('menu-best-score').textContent = data.bestScore.toLocaleString();
      document.getElementById('menu-total-coins').textContent = data.totalCoins.toLocaleString();

      document.getElementById('toggle-mute').checked = data.settings.muted;
      const pct = Math.round(data.settings.volume * 100);
      document.getElementById('range-volume').value = String(pct);
      document.getElementById('volume-label').textContent = `${pct}%`;
      document.getElementById('toggle-shake').checked = data.settings.screenShake;
    }

    showScreen(name) {
      Object.entries(this.screens).forEach(([key, el]) => {
        if (!el) return;
        if (key === name) {
          el.classList.remove('hidden');
          el.classList.add('active');
        } else {
          el.classList.add('hidden');
          el.classList.remove('active');
        }
      });
    }

    hideAllScreens() {
      this.showScreen(null);
    }

    setHudVisible(visible) {
      this.hud.classList.toggle('hud-hidden', !visible);
      if (this.touchControls) {
        this.touchControls.classList.toggle('hidden', !visible);
      }
    }

    showLaunchBanner(level) {
      if (!this.launchBanner || !this.launchSectorName) return;
      this.launchSectorName.textContent = `LVL 0${level.id} · ${level.name.toUpperCase()}`;
      this.launchBanner.classList.add('show');
      if (this._launchTimer) clearTimeout(this._launchTimer);
      this._launchTimer = setTimeout(() => {
        this.launchBanner.classList.remove('show');
      }, 1100);
    }

    updateHud(state) {
      const { level, fuel, shield, maxShield, distance, targetDistance, score, coins } = state;

      this.hudRefs.level.textContent = `LVL 0${level.id} · ${level.name.toUpperCase()}`;

      const fuelPct = Math.max(0, Math.min(100, Math.round(fuel)));
      this.hudRefs.fuelPct.textContent = `${fuelPct}%`;
      this.hudRefs.fuelBar.style.width = `${fuelPct}%`;
      this.hudRefs.fuelBar.classList.toggle('low', fuelPct < 25);

      this.hudRefs.shieldText.textContent = `${shield} / ${maxShield}`;
      this.hudRefs.shieldPips.forEach((pip, idx) => {
        pip.classList.toggle('active', idx < shield);
      });

      const clampedDist = Math.min(targetDistance, Math.max(0, Math.floor(distance)));
      const distPct = Math.min(100, (clampedDist / targetDistance) * 100);
      this.hudRefs.distance.textContent = `${clampedDist}m / ${targetDistance}m`;
      this.hudRefs.distanceBar.style.width = `${distPct.toFixed(1)}%`;

      this.hudRefs.score.textContent = String(Math.floor(score)).padStart(6, '0');
      this.hudRefs.coins.textContent = String(coins);
    }

    showPause(distance, targetDistance) {
      document.getElementById('pause-progress').textContent = `Distance: ${Math.floor(distance)}m / ${targetDistance}m`;
      this.showScreen('pause');
    }

    showVictory(stats) {
      document.getElementById('victory-subtitle').textContent = `${stats.levelName} Completed`;
      document.getElementById('victory-score').textContent = stats.score.toLocaleString();
      document.getElementById('victory-coins').textContent = String(stats.coins);
      document.getElementById('victory-time').textContent = `${stats.elapsed.toFixed(1)}s`;
      document.getElementById('victory-best').textContent = stats.bestScore.toLocaleString();
      this.showScreen('victory');
    }

    showGameOver(stats) {
      document.getElementById('gameover-distance').textContent = `${Math.floor(stats.distance)}m / ${stats.targetDistance}m`;
      document.getElementById('gameover-score').textContent = stats.score.toLocaleString();
      document.getElementById('gameover-coins').textContent = String(stats.coins);
      document.getElementById('gameover-best').textContent = stats.bestScore.toLocaleString();
      this.showScreen('gameover');
    }

    getActiveScreenName() {
      for (const [key, el] of Object.entries(this.screens)) {
        if (el && !el.classList.contains('hidden')) return key;
      }
      return null;
    }
  }

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.saveData = loadSaveData();

      this.audio = new JR.AudioEngine(this.saveData.settings);
      this.particles = new JR.ParticleSystem();
      this.renderer = new JR.WorldRenderer();
      this.player = new JR.Player();
      this.entities = null;

      this.state = GAME_STATES.MENU;
      this.currentLevel = JR.CAMPAIGN_LEVELS[0];
      this.cameraX = 0;
      this.worldWidth = 1280;
      this.scale = 1;
      this.menuTime = 0;
      this.runElapsed = 0;
      this.shakeTimer = 0;
      this.shakeMagnitude = 0;

      this.startX = 180;
      this.distanceMeters = 0;
      this.coinScore = 0;
      this.coinsCollected = 0;
      this.coinCombo = 0;
      this.coinComboTimer = 0;
      this.score = 0;

      this.input = { up: false, down: false, left: false, right: false, space: false };

      this.ui = new UIController({
        onClickSound: () => this.audio.playClick(),
        onStartLevel: (id) => this.startLevel(id),
        onTogglePause: () => this.togglePause(),
        onResume: () => this.resumeGame(),
        onRestart: () => this.restartLevel(),
        onQuitToMenu: () => this.returnToMenu(),
        onUpdateSettings: (partial) => this.updateSettings(partial),
        onResetSave: () => this.resetSaveData()
      });

      this.ui.syncSaveAndSettings(this.saveData);
      this.ui.showScreen('menu');
      this.ui.setHudVisible(false);

      this._bindInput();
      this._handleResize();
      window.addEventListener('resize', () => this._handleResize());

      this._lastTimestamp = performance.now();
      requestAnimationFrame((ts) => this._loop(ts));
    }

    _handleResize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(320, this.canvas.clientWidth || window.innerWidth);
      const ch = Math.max(240, this.canvas.clientHeight || window.innerHeight);

      this.canvas.width = Math.floor(cw * dpr);
      this.canvas.height = Math.floor(ch * dpr);
      this.scale = this.canvas.height / JR.WORLD.HEIGHT;
      this.worldWidth = this.canvas.width / this.scale;
    }

    _bindInput() {
      const updateKey = (code, isDown, event) => {
        switch (code) {
          case 'KeyW':
          case 'ArrowUp':
            this.input.up = isDown;
            if (this.state === GAME_STATES.PLAYING) event.preventDefault();
            break;
          case 'KeyS':
          case 'ArrowDown':
            this.input.down = isDown;
            if (this.state === GAME_STATES.PLAYING) event.preventDefault();
            break;
          case 'KeyA':
          case 'ArrowLeft':
            this.input.left = isDown;
            if (this.state === GAME_STATES.PLAYING) event.preventDefault();
            break;
          case 'KeyD':
          case 'ArrowRight':
            this.input.right = isDown;
            if (this.state === GAME_STATES.PLAYING) event.preventDefault();
            break;
          case 'Space':
            this.input.space = isDown;
            if (this.state === GAME_STATES.PLAYING) event.preventDefault();
            break;
          default:
            break;
        }
      };

      window.addEventListener('keydown', (e) => {
        if (e.code === 'Escape') {
          if (this.state === GAME_STATES.PAUSED && this.ui.getActiveScreenName() === 'settings') {
            e.preventDefault();
            this.ui.showScreen('pause');
          } else if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED) {
            e.preventDefault();
            this.togglePause();
          } else if (this.state === GAME_STATES.MENU) {
            const active = this.ui.getActiveScreenName();
            if (active && active !== 'menu') this.ui.showScreen('menu');
          }
          return;
        }

        if (e.code === 'KeyP' && (this.state === GAME_STATES.PLAYING || (this.state === GAME_STATES.PAUSED && this.ui.getActiveScreenName() === 'pause'))) {
          e.preventDefault();
          this.togglePause();
          return;
        }

        if (this.state === GAME_STATES.PLAYING) this.audio.ensureContext();
        updateKey(e.code, true, e);
      });

      window.addEventListener('keyup', (e) => updateKey(e.code, false, e));

      // Pointer/touch support for jetpack thrust and mobile flight buttons
      const bindTouchHold = (btnId, inputKey) => {
        const btn = document.getElementById(btnId);
        if (!btn) return;
        const setHold = (active, e) => {
          if (e) e.stopPropagation();
          if (this.state === GAME_STATES.PLAYING) {
            if (active) this.audio.ensureContext();
            this.input[inputKey] = active;
            btn.classList.toggle('pressed', active);
          } else {
            this.input[inputKey] = false;
            btn.classList.remove('pressed');
          }
        };
        btn.addEventListener('pointerdown', (e) => setHold(true, e));
        btn.addEventListener('pointerup', (e) => setHold(false, e));
        btn.addEventListener('pointerleave', (e) => setHold(false, e));
        btn.addEventListener('pointercancel', (e) => setHold(false, e));
      };

      bindTouchHold('btn-touch-up', 'up');
      bindTouchHold('btn-touch-thrust', 'space');
      bindTouchHold('btn-touch-down', 'down');

      this.canvas.addEventListener('pointerdown', () => {
        if (this.state === GAME_STATES.PLAYING) {
          this.audio.ensureContext();
          this.input.space = true;
        }
      });
      window.addEventListener('pointerup', () => {
        if (this.state === GAME_STATES.PLAYING) this.input.space = false;
      });
      window.addEventListener('pointercancel', () => {
        if (this.state === GAME_STATES.PLAYING) this.input.space = false;
      });

      window.addEventListener('blur', () => {
        this._clearInput();
        if (this.state === GAME_STATES.PLAYING) this.pauseGame();
      });
    }

    _clearInput() {
      this.input.up = false;
      this.input.down = false;
      this.input.left = false;
      this.input.right = false;
      this.input.space = false;
    }

    startLevel(levelId) {
      const level = JR.CAMPAIGN_LEVELS.find((l) => l.id === levelId);
      if (!level || !level.playable || typeof level.buildCourse !== 'function') return;

      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }

      this.audio.ensureContext();
      this.currentLevel = level;
      this.entities = new JR.CourseEntities(level.buildCourse(level));
      this.particles.clear();
      this._clearInput();

      this.player.reset(level.baseSpeed);
      this.startX = this.player.x;
      this.cameraX = 0;
      this.runElapsed = 0;
      this.shakeTimer = 0;
      this.distanceMeters = 0;
      this.coinScore = 0;
      this.coinsCollected = 0;
      this.coinCombo = 0;
      this.coinComboTimer = 0;
      this.score = 0;

      this.state = GAME_STATES.PLAYING;
      this.ui.hideAllScreens();
      this.ui.setHudVisible(true);
      this.ui.showLaunchBanner(level);
      this._syncHud();
    }

    restartLevel() {
      this.startLevel(this.currentLevel.id);
    }

    pauseGame() {
      if (this.state !== GAME_STATES.PLAYING) return;
      this.state = GAME_STATES.PAUSED;
      this.audio.stopThrust();
      this._clearInput();
      this.ui.showPause(this.distanceMeters, this.currentLevel.targetDistance);
    }

    resumeGame() {
      if (this.state !== GAME_STATES.PAUSED) return;
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      this.state = GAME_STATES.PLAYING;
      this.ui.hideAllScreens();
      this._lastTimestamp = performance.now();
    }

    togglePause() {
      if (this.state === GAME_STATES.PLAYING) this.pauseGame();
      else if (this.state === GAME_STATES.PAUSED) this.resumeGame();
    }

    returnToMenu() {
      this.audio.stopThrust();
      this._clearInput();
      this.particles.clear();
      this.player.reset(300);
      this.cameraX = 0;
      this.state = GAME_STATES.MENU;
      this.ui.setHudVisible(false);
      this.ui.syncSaveAndSettings(this.saveData);
      this.ui.showScreen('menu');
    }

    updateSettings(partial) {
      this.saveData.settings = Object.assign({}, this.saveData.settings, partial);
      saveData(this.saveData);
      this.audio.applySettings(this.saveData.settings.muted, this.saveData.settings.volume);
    }

    resetSaveData() {
      this.saveData = JSON.parse(JSON.stringify(DEFAULT_SAVE));
      saveData(this.saveData);
      this.audio.applySettings(this.saveData.settings.muted, this.saveData.settings.volume);
      this.ui.syncSaveAndSettings(this.saveData);
    }

    _loop(timestamp) {
      const rawDt = (timestamp - this._lastTimestamp) / 1000;
      this._lastTimestamp = timestamp;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      this._update(dt);
      this._render();

      requestAnimationFrame((ts) => this._loop(ts));
    }

    _update(dt) {
      this.menuTime += dt;
      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

      if (this.state === GAME_STATES.MENU) {
        this.player.updateDemo(dt, this.particles);
        this.cameraX = this.player.x - this.worldWidth * 0.25;
        this.particles.spawnSpeedLine(this.cameraX, this.worldWidth, false);
        this.particles.update(dt, this.cameraX);
        return;
      }

      if (this.state === GAME_STATES.VICTORY || this.state === GAME_STATES.GAME_OVER) {
        this.particles.update(dt, this.cameraX);
        return;
      }

      if (this.state !== GAME_STATES.PLAYING) return;

      this.runElapsed += dt;
      if (this.coinComboTimer > 0) {
        this.coinComboTimer = Math.max(0, this.coinComboTimer - dt);
        if (this.coinComboTimer === 0) this.coinCombo = 0;
      }
      this.player.update(dt, this.input, this.cameraX, this.worldWidth, this.particles);
      this.audio.updateThrust(this.player.thrustPower, dt);

      const targetCamX = Math.max(0, this.player.x - this.worldWidth * 0.24);
      this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 10);

      this.entities.update(dt, this.player);
      this.particles.spawnSpeedLine(this.cameraX, this.worldWidth, this.player.isThrusting);
      this.particles.update(dt, this.cameraX);

      this.distanceMeters = Math.max(
        this.distanceMeters,
        (this.player.x - this.startX) / JR.WORLD.PIXELS_PER_METER
      );
      this.score = Math.floor(this.distanceMeters * 5) + this.coinScore;

      const hits = this.entities.checkCollisions(this.player);
      for (const coin of hits.collectedCoins) {
        this.coinsCollected += 1;
        this.coinCombo = this.coinComboTimer > 0 ? Math.min(5, this.coinCombo + 1) : 1;
        this.coinComboTimer = 1.4;
        const pts = 100 + (this.coinCombo - 1) * 25;
        this.coinScore += pts;
        this.player.fuel = Math.min(this.player.maxFuel, this.player.fuel + 14);
        this.audio.playCoin();
        this.particles.spawnBurst(coin.x, coin.y, COLORS.GOLD, 14, 210);
        const label = this.coinCombo > 1 ? `+${pts} x${this.coinCombo}` : `+${pts}`;
        this.particles.spawnPopup(coin.x, coin.y - 16, label, COLORS.GOLD);
      }

      if (hits.hitObstacle && this.player.takeDamage()) {
        this.audio.playHit();
        this.particles.spawnBurst(this.player.x, this.player.y, COLORS.RED, 22, 280);
        this.particles.spawnPopup(this.player.x, this.player.y - 28, 'HULL HIT!', COLORS.RED);
        if (this.saveData.settings.screenShake) {
          this.shakeTimer = 0.28;
          this.shakeMagnitude = 11;
        }
        if (this.player.shield <= 0) {
          this._triggerGameOver();
          return;
        }
      }

      if (this.player.x >= this.entities.finishX) {
        this._triggerVictory();
        return;
      }

      this._syncHud();
    }

    _syncHud() {
      this.ui.updateHud({
        level: this.currentLevel,
        fuel: this.player.fuel,
        shield: this.player.shield,
        maxShield: this.player.maxShield,
        distance: this.distanceMeters,
        targetDistance: this.currentLevel.targetDistance,
        score: this.score,
        coins: this.coinsCollected
      });
    }

    _triggerVictory() {
      this.state = GAME_STATES.VICTORY;
      this.audio.stopThrust();
      this.audio.playVictory();
      this._clearInput();

      this.score += 500 + this.player.shield * 200;
      this.distanceMeters = this.currentLevel.targetDistance;
      this._syncHud();
      this.particles.spawnVictoryFireworks(this.player.x + 20, this.player.y - 40);

      this.saveData.totalCoins += this.coinsCollected;
      if (this.score > this.saveData.bestScore) this.saveData.bestScore = this.score;
      saveData(this.saveData);

      this.ui.showVictory({
        levelName: this.currentLevel.name,
        score: this.score,
        coins: this.coinsCollected,
        elapsed: this.runElapsed,
        bestScore: this.saveData.bestScore
      });
    }

    _triggerGameOver() {
      this.state = GAME_STATES.GAME_OVER;
      this.audio.stopThrust();
      this.audio.playGameOver();
      this._clearInput();
      this._syncHud();

      this.saveData.totalCoins += this.coinsCollected;
      if (this.score > this.saveData.bestScore) this.saveData.bestScore = this.score;
      saveData(this.saveData);

      this.ui.showGameOver({
        distance: this.distanceMeters,
        targetDistance: this.currentLevel.targetDistance,
        score: this.score,
        coins: this.coinsCollected,
        bestScore: this.saveData.bestScore
      });
    }

    _render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.scale, this.scale);

      if (this.shakeTimer > 0) {
        const mag = this.shakeMagnitude * (this.shakeTimer / 0.28);
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      this.renderer.renderBackground(ctx, this.cameraX, this.worldWidth, this.menuTime, this.currentLevel.palette);
      if (this.state !== GAME_STATES.MENU && this.entities) {
        this.entities.render(ctx, this.cameraX, this.worldWidth);
      }

      this.particles.render(ctx, this.cameraX);
      this.player.render(ctx, this.cameraX);
      ctx.restore();
    }
  }

  JR.GAME_STATES = GAME_STATES;
  JR.Game = Game;

  function init() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) throw new Error('Jetpack Race: #game-canvas element not found.');
    window.jetpackGame = new Game(canvas);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window.JetpackRace);
