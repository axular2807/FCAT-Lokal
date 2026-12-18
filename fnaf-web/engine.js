(function () {
  'use strict';

  window.FNAF = window.FNAF || {};

  var STATES = {
    MENU: 'MENU',
    NIGHT_INTRO: 'NIGHT_INTRO',
    PLAYING: 'PLAYING',
    JUMPSCARE: 'JUMPSCARE',
    POWER_OUTAGE: 'POWER_OUTAGE',
    NIGHT_WIN: 'NIGHT_WIN',
    GAME_OVER: 'GAME_OVER'
  };

  var STORAGE_KEY = 'fnaf_web_unlocked_night_v1';
  var QUALITY_STORAGE_KEY = 'fnaf_web_quality_v1';
  var SKINS_STORAGE_KEY = 'fnaf_web_skins_v1';
  var DEFAULT_SKINS = {
    bonnie: 'default',
    chica: 'default',
    foxy: 'default',
    freddy: 'default',
    golden_freddy: 'default',
    sinLlave: 'default',
    choco: 'default'
  };
  var HOUR_DURATION_SEC = 60; // 1 hora del juego = 60s reales (total 6 minutos = 360s)
  var CHOCO_MAX = 5;
  var RESTOCK_DURATION = 2.8;
  var CHOCO_EFFECT_DURATION = 6.5;
  var SUGAR_PER_PUFF = 28;
  var SUGAR_DECAY_PER_SEC = 1.35;

  function GameEngine() {
    this.canvas = document.getElementById('game-canvas');
    this.audio = new window.FNAF.AudioEngine();
    this.ai = new window.FNAF.AIManager(this.audio);
    this.renderer = new window.FNAF.Renderer(this.canvas);

    this.state = STATES.MENU;
    this.unlockedNight = this._loadUnlockedNight();
    this.graphicsQuality = this._loadQuality();
    if (typeof this.renderer.setQuality === 'function') {
      this.renderer.setQuality(this.graphicsQuality);
    }
    this.skins = this._loadSkins();
    if (typeof this.renderer.setSkins === 'function') {
      this.renderer.setSkins(this.skins);
    }
    this.selectedNight = Math.min(5, this.unlockedNight);
    this.isCustomNight = false;
    this.timeScale = 1; // 1 = real (6 min), 4 = pruebas (1.5 min)
    this.radarEnabled = false;

    this.customLevels = { bonnie: 3, chica: 2, foxy: 1, freddy: 0, golden_freddy: 1, sinLlave: 1 };
    this.galleryOpen = false;
    this.galleryDarkMode = false;
    this.activeModelTab = 'bonnie';

    // Estado de partida
    this.nightElapsed = 0; // segundos de juego escalados (0..360)
    this.currentHour = 0; // 0 = 12 AM .. 5 = 5 AM, 6 = 6 AM
    this.power = 100.0;
    this.usageBars = 1;

    this.leftDoorClosed = false;
    this.rightDoorClosed = false;
    this.leftDoorAnim = 0;
    this.rightDoorAnim = 0;
    this.leftLightOn = false;
    this.rightLightOn = false;
    this.jamLeft = false;
    this.jamRight = false;

    this.monitorOpen = false;
    this.currentCam = 'CAM 1A';
    this.camDisrupted = false;
    this.camLightOn = false;

    // Sistema de vigilia (sueno), azucar y 5 chocolates con reposicion
    this.awake = 100.0;
    this.sugar = 0;
    this.sugarOverdose = false;
    this.chocoStock = CHOCO_MAX;
    this.smokeAnim = 0;
    this.chocoEffectTimer = 0;
    this.restocking = false;
    this.restockTimer = 0;
    this.fellAsleep = false;

    // Plomos, llamada Kebab Lokal y paranoia
    this.lookingBack = false;
    this.breakersTripped = false;
    this.breakerTripsCount = 0;
    this.breakerNextCheckTimer = 50;
    this.autoTurnBackTimer = 0;
    this.kebabCallActive = false;
    this.kebabCallDuration = 0;
    this.kebabNextCallTimer = 35;
    this.paranoiaLevel = 0;
    this.paranoiaEventTimer = 5.0;
    this.paranoiaFlashTimer = 0;
    this.paranoiaFlashText = '';
    this.paranoiaPhantomTimer = 0;
    this.paranoiaPhantomSide = null;

    // Susto en ventana al alumbrar por primera vez
    this.bonnieWindowScared = false;
    this.chicaWindowScared = false;

    // Paneo horizontal de oficina
    this.panOffset = 0; // -240..240
    this.touchPanActive = false;
    this.touchPanId = null;
    this.touchPanNormX = 0.5;
    this.touchStartX = 0;
    this.touchStartY = 0;
    this.touchStartTime = 0;
    this.touchOnInteractable = false;
    this.touchDragged = false;
    this.touchPannedDist = 0;
    this.mouseNormX = 0.5;
    this.mouseNormY = 0.5;
    this.mouseInside = false;
    this.keysDown = {};
    this.deferredInstallPrompt = null;
    this.userExitedFullscreen = false;
    this.lastTouchTime = 0;
    this.touchState = { active: false, startX: 0, startY: 0, lastX: 0, moved: 0 };

    // Timers de transicion de estado
    this.introTimer = 0;
    this.jumpscareTimer = 0;
    this.jumpscareBy = 'freddy';
    this.winTimer = 0;

    // Apagon (POWER_OUTAGE)
    this.outagePhase = 0; // 0: pasos/oscuridad, 1: caja musica + ojos, 2: silencio final
    this.outageTimer = 0;

    this.lastFrameTime = performance.now();
    this.lastRenderTime = performance.now();
    this.totalTime = 0;
    this.hudThrottleTimer = 0;

    this._cacheDOM();
    this._bindEvents();
    this._applyNightPreset(this.selectedNight);
    this._syncMenuUI();
    this._setState(STATES.MENU);

    var self = this;
    function tick(now) {
      window.requestAnimationFrame(tick);
      if (document.hidden) {
        self.lastFrameTime = now;
        return;
      }
      if (self.graphicsQuality === 'low' && now - self.lastRenderTime < 31) {
        return;
      }
      var dt = Math.min(0.1, Math.max(0.001, (now - self.lastFrameTime) / 1000));
      self.lastFrameTime = now;
      self.lastRenderTime = now;
      self.totalTime += dt;
      self._update(dt);
      self._render();
    }
    window.requestAnimationFrame(tick);
  }

  GameEngine.prototype._loadSkins = function () {
    var result = Object.assign({}, DEFAULT_SKINS);
    try {
      var raw = window.localStorage.getItem(SKINS_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          for (var k in DEFAULT_SKINS) {
            if (typeof parsed[k] === 'string' && parsed[k]) {
              result[k] = parsed[k];
            }
          }
        }
      }
    } catch (e) {}
    return result;
  };

  GameEngine.prototype._saveSkins = function () {
    try {
      window.localStorage.setItem(SKINS_STORAGE_KEY, JSON.stringify(this.skins));
    } catch (e) {}
  };

  GameEngine.prototype._loadQuality = function () {
    try {
      var raw = window.localStorage.getItem(QUALITY_STORAGE_KEY);
      if (raw === 'auto' || raw === 'low' || raw === 'high') return raw;
    } catch (e) {}
    return 'auto';
  };

  GameEngine.prototype._saveQuality = function (q) {
    try {
      window.localStorage.setItem(QUALITY_STORAGE_KEY, String(q));
    } catch (e) {}
  };

  GameEngine.prototype._loadUnlockedNight = function () {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      var parsed = parseInt(raw, 10);
      if (!isNaN(parsed) && parsed >= 1 && parsed <= 6) return parsed;
    } catch (e) {}
    return 1;
  };

  GameEngine.prototype._saveUnlockedNight = function (n) {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(n));
    } catch (e) {}
  };

  GameEngine.prototype._cacheDOM = function () {
    this.dom = {
      screenMenu: document.getElementById('screen-menu'),
      screenModels: document.getElementById('screen-models'),
      screenIntro: document.getElementById('screen-intro'),
      hudPlaying: document.getElementById('hud-playing'),
      cctvOverlay: document.getElementById('cctv-overlay'),
      screenWin: document.getElementById('screen-win'),
      screenGameover: document.getElementById('screen-gameover'),

      unlockedInfo: document.getElementById('unlocked-info'),
      menuStarBadge: document.getElementById('menu-star-badge'),
      btnStart: document.getElementById('btn-start-game'),
      btnShowModels: document.getElementById('btn-show-models'),
      configModal: document.getElementById('config-modal'),
      btnOpenConfig: document.getElementById('btn-open-config'),
      btnCloseConfig: document.getElementById('btn-close-config'),
      btnConfigPlay: document.getElementById('btn-config-play'),
      btnCloseModels: document.getElementById('btn-close-models'),
      btnGalleryLighting: document.getElementById('btn-gallery-lighting'),
      btnInstallApp: document.getElementById('btn-install-app'),
      btnMenuMute: document.getElementById('btn-menu-mute'),
      selectQuality: document.getElementById('select-quality'),
      selectTimescale: document.getElementById('select-timescale'),
      chkRadar: document.getElementById('chk-radar'),

      sliderBonnie: document.getElementById('ai-bonnie'),
      sliderChica: document.getElementById('ai-chica'),
      sliderFoxy: document.getElementById('ai-foxy'),
      sliderFreddy: document.getElementById('ai-freddy'),
      sliderGolden: document.getElementById('ai-golden'),
      sliderSinLlave: document.getElementById('ai-sinllave'),
      valBonnie: document.getElementById('val-bonnie'),
      valChica: document.getElementById('val-chica'),
      valFoxy: document.getElementById('val-foxy'),
      valFreddy: document.getElementById('val-freddy'),
      valGolden: document.getElementById('val-golden'),
      valSinLlave: document.getElementById('val-sinllave'),

      introTime: document.getElementById('intro-time'),
      introNight: document.getElementById('intro-night'),

      btnHudMute: document.getElementById('btn-hud-mute'),
      btnHudFullscreen: document.getElementById('btn-hud-fullscreen'),
      btnHudMenu: document.getElementById('btn-hud-menu'),
      portraitWarning: document.getElementById('portrait-warning'),
      btnDismissPortrait: document.getElementById('btn-dismiss-portrait'),
      iosInstallModal: document.getElementById('ios-install-modal'),
      btnCloseIosModal: document.getElementById('btn-close-ios-modal'),
      hudClock: document.getElementById('hud-clock'),
      hudNight: document.getElementById('hud-night'),
      hudDate: document.getElementById('hud-date'),
      hudPower: document.getElementById('hud-power'),
      usageBars: document.getElementById('usage-bars'),
      awakeFill: document.getElementById('awake-fill'),
      hudAwake: document.getElementById('hud-awake'),
      sugarFill: document.getElementById('sugar-fill'),
      hudSugar: document.getElementById('hud-sugar'),
      hudChoco: document.getElementById('hud-choco'),
      btnUseChoco: document.getElementById('btn-use-choco'),
      btnMonitorToggle: document.getElementById('btn-monitor-toggle'),
      btnTurnAround: document.getElementById('btn-turn-around'),
      restockBanner: document.getElementById('restock-banner'),
      restockText: document.getElementById('restock-text'),
      restockFill: document.getElementById('restock-fill'),
      kebabCallBanner: document.getElementById('kebab-call-banner'),
      btnHangupCall: document.getElementById('btn-hangup-call'),
      breakerBanner: document.getElementById('breaker-banner'),
      breakerBannerText: document.getElementById('breaker-banner-text'),
      chismiDoorAlert: document.getElementById('chismi-door-alert'),
      chismiAlertTime: document.getElementById('chismi-alert-time'),
      chismiAlertSub: document.getElementById('chismi-alert-sub'),
      hallucinationFlash: document.getElementById('hallucination-flash'),

      cctvCamTitle: document.getElementById('cctv-cam-title'),
      cctvCamSubtitle: document.getElementById('cctv-cam-subtitle'),
      cctvDisrupted: document.getElementById('cctv-disrupted'),
      btnCamLight: document.getElementById('btn-cam-light'),
      chismiCamPanel: document.getElementById('chismi-cam-panel'),
      chismiPhaseBadge: document.getElementById('chismi-phase-badge'),
      chismiPatienceFill: document.getElementById('chismi-patience-fill'),
      chismiPatienceVal: document.getElementById('chismi-patience-val'),
      btnChismiGiveChoco: document.getElementById('btn-chismi-give-choco'),
      cam3ChismiAlert: document.getElementById('cam3-chismi-alert'),

      winClock: document.getElementById('win-clock'),
      winSubtitle: document.getElementById('win-subtitle'),
      btnNextNight: document.getElementById('btn-next-night'),
      btnWinMenu: document.getElementById('btn-win-menu'),

      gameoverTitle: document.getElementById('gameover-title'),
      gameoverReason: document.getElementById('gameover-reason'),
      gameoverTime: document.getElementById('gameover-time'),
      btnRetryNight: document.getElementById('btn-retry-night'),
      btnGameoverMenu: document.getElementById('btn-gameover-menu')
    };

    this.nightButtons = Array.prototype.slice.call(document.querySelectorAll('.night-btn'));
    this.presetButtons = Array.prototype.slice.call(document.querySelectorAll('.btn-mini'));
    this.camButtons = Array.prototype.slice.call(document.querySelectorAll('.cam-node'));
    this.modelCanvases = Array.prototype.slice.call(document.querySelectorAll('.model-canvas'));
    this.modelTabButtons = Array.prototype.slice.call(document.querySelectorAll('.model-tab-btn'));
    this.modelDossierCards = Array.prototype.slice.call(document.querySelectorAll('.model-dossier-card'));
    this.skinButtons = Array.prototype.slice.call(document.querySelectorAll('.skin-btn'));
    this.radarNodes = {};
    var radarSpans = document.querySelectorAll('.radar-dots');
    for (var i = 0; i < radarSpans.length; i++) {
      var camId = radarSpans[i].getAttribute('data-radar');
      this.radarNodes[camId] = radarSpans[i];
    }
  };

  GameEngine.prototype._bindEvents = function () {
    var self = this;

    // Seleccion de noche
    for (var i = 0; i < this.nightButtons.length; i++) {
      this.nightButtons[i].addEventListener('click', function () {
        var val = this.getAttribute('data-night');
        if (val === 'custom') {
          self.isCustomNight = true;
          self.selectedNight = 5;
          if (self.dom.configModal) {
            self.dom.configModal.classList.remove('hidden');
          }
        } else {
          var nightNum = parseInt(val, 10);
          if (nightNum > self.unlockedNight) {
            if (self.audio.ctx) self.audio.playButtonError();
            return;
          }
          self.isCustomNight = false;
          self.selectedNight = nightNum;
          self._applyNightPreset(self.selectedNight);
        }
        self._syncMenuUI();
      });
    }

    // Sliders de IA
    var sliderPairs = [
      ['bonnie', this.dom.sliderBonnie],
      ['chica', this.dom.sliderChica],
      ['foxy', this.dom.sliderFoxy],
      ['freddy', this.dom.sliderFreddy],
      ['golden_freddy', this.dom.sliderGolden],
      ['sinLlave', this.dom.sliderSinLlave]
    ];
    for (var s = 0; s < sliderPairs.length; s++) {
      if (!sliderPairs[s][1]) continue;
      (function (id, el) {
        el.addEventListener('input', function () {
          self.customLevels[id] = parseInt(el.value, 10) || 0;
          self.isCustomNight = true;
          self._syncMenuUI();
        });
      })(sliderPairs[s][0], sliderPairs[s][1]);
    }

    // Presets rapidos de dificultad
    for (var p = 0; p < this.presetButtons.length; p++) {
      this.presetButtons[p].addEventListener('click', function () {
        var parts = this.getAttribute('data-preset').split(',');
        self.customLevels.bonnie = parseInt(parts[0], 10) || 0;
        self.customLevels.chica = parseInt(parts[1], 10) || 0;
        self.customLevels.foxy = parseInt(parts[2], 10) || 0;
        self.customLevels.freddy = parseInt(parts[3], 10) || 0;
        self.customLevels.golden_freddy = parseInt(parts[4], 10) || 0;
        self.customLevels.sinLlave = parseInt(parts[5], 10) || 0;
        self.isCustomNight = true;
        self._syncMenuUI();
      });
    }

    if (this.dom.selectQuality) {
      this.dom.selectQuality.value = this.graphicsQuality;
      this.dom.selectQuality.addEventListener('change', function () {
        var val = this.value;
        if (val !== 'auto' && val !== 'low' && val !== 'high') val = 'auto';
        self.graphicsQuality = val;
        self._saveQuality(val);
        if (typeof self.renderer.setQuality === 'function') {
          self.renderer.setQuality(val);
        }
      });
    }

    this.dom.selectTimescale.addEventListener('change', function () {
      self.timeScale = parseInt(this.value, 10) || 1;
    });

    this.dom.chkRadar.addEventListener('change', function () {
      self.radarEnabled = !!this.checked;
    });

    this.dom.btnStart.addEventListener('click', function () {
      self.audio.init();
      if (self._isTouchDevice() && !self.userExitedFullscreen) {
        self._enterFullscreen();
      }
      self._startNight();
    });

    this.dom.btnShowModels.addEventListener('click', function () {
      self._setGalleryOpen(true);
    });

    if (this.dom.btnOpenConfig && this.dom.configModal) {
      this.dom.btnOpenConfig.addEventListener('click', function () {
        self.dom.configModal.classList.remove('hidden');
      });
    }
    if (this.dom.btnCloseConfig && this.dom.configModal) {
      this.dom.btnCloseConfig.addEventListener('click', function () {
        self.dom.configModal.classList.add('hidden');
      });
      this.dom.configModal.addEventListener('click', function (e) {
        if (e.target === self.dom.configModal) {
          self.dom.configModal.classList.add('hidden');
        }
      });
    }
    if (this.dom.btnConfigPlay && this.dom.configModal) {
      this.dom.btnConfigPlay.addEventListener('click', function () {
        self.dom.configModal.classList.add('hidden');
        self.audio.init();
        if (self._isTouchDevice() && !self.userExitedFullscreen) {
          self._enterFullscreen();
        }
        self._startNight();
      });
    }

    this.dom.btnCloseModels.addEventListener('click', function () {
      self._setGalleryOpen(false);
    });

    for (var mt = 0; mt < this.modelTabButtons.length; mt++) {
      this.modelTabButtons[mt].addEventListener('click', function () {
        var tabId = this.getAttribute('data-model-tab');
        self._selectModelTab(tabId);
      });
    }

    for (var sk = 0; sk < this.skinButtons.length; sk++) {
      this.skinButtons[sk].addEventListener('click', function () {
        var charId = this.getAttribute('data-skin-char');
        var skinId = this.getAttribute('data-skin-id');
        self._setSkin(charId, skinId);
      });
    }

    this.dom.btnGalleryLighting.addEventListener('click', function () {
      self.galleryDarkMode = !self.galleryDarkMode;
      self.dom.btnGalleryLighting.textContent = self.galleryDarkMode
        ? 'Iluminación: MODO OSCURO'
        : 'Iluminación: NORMAL';
      self._renderModelsGallery();
    });

    this.dom.btnMenuMute.addEventListener('click', function () {
      self.audio.init();
      self.audio.toggleMute();
      self._updateMuteButtons();
    });

    this.dom.btnHudMute.addEventListener('click', function () {
      self.audio.init();
      self.audio.toggleMute();
      self._updateMuteButtons();
    });

    this.dom.btnHudMenu.addEventListener('click', function () {
      self.audio.stopAllLoops();
      self._syncMenuUI();
      self._setState(STATES.MENU);
    });

    this.dom.btnHudFullscreen.addEventListener('click', function () {
      self._toggleFullscreen();
    });

    document.addEventListener('touchstart', function () {
      self.audio.init();
    }, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && self.audio.ctx) {
        self.audio.init();
      }
    });

    if (this._isIOS() && !this._isStandalone()) {
      this.dom.btnInstallApp.textContent = '📲 INSTALAR EN IPHONE';
      this.dom.btnInstallApp.classList.remove('hidden');
    }
    if (!this._supportsFullscreen() && this._isStandalone() && this.dom.btnHudFullscreen) {
      this.dom.btnHudFullscreen.classList.add('hidden');
    }

    this.dom.btnInstallApp.addEventListener('click', function () {
      if (self.deferredInstallPrompt) {
        self.deferredInstallPrompt.prompt();
        self.deferredInstallPrompt.userChoice.catch(function () {}).then(function () {
          self.deferredInstallPrompt = null;
          self.dom.btnInstallApp.classList.add('hidden');
        });
      } else if (self._isIOS() && !self._isStandalone() && self.dom.iosInstallModal) {
        self.dom.iosInstallModal.classList.remove('hidden');
      }
    });

    if (this.dom.btnCloseIosModal && this.dom.iosInstallModal) {
      this.dom.btnCloseIosModal.addEventListener('click', function () {
        self.dom.iosInstallModal.classList.add('hidden');
      });
    }

    this.dom.btnDismissPortrait.addEventListener('click', function () {
      self.dom.portraitWarning.classList.add('dismissed');
    });

    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      self.deferredInstallPrompt = e;
      self.dom.btnInstallApp.classList.remove('hidden');
    });

    window.addEventListener('appinstalled', function () {
      self.deferredInstallPrompt = null;
      self.dom.btnInstallApp.classList.add('hidden');
    });

    this.dom.btnMonitorToggle.addEventListener('click', function () {
      if (self.state === STATES.PLAYING) {
        self._toggleMonitor();
      }
    });

    this.dom.btnUseChoco.addEventListener('click', function () {
      self.audio.init();
      if (self.chocoStock <= 0) {
        self._startChocoRestock();
      } else {
        self._useRolledChoco();
      }
    });

    if (this.dom.btnCamLight) {
      this.dom.btnCamLight.addEventListener('click', function () {
        self.audio.init();
        self._toggleCamLight();
      });
    }

    if (this.dom.btnChismiGiveChoco) {
      this.dom.btnChismiGiveChoco.addEventListener('click', function () {
        self.audio.init();
        if (self.state !== STATES.PLAYING || !self.monitorOpen || self.currentCam !== 'CAM 3') return;
        if (self.chocoStock <= 0) return;
        var res = self.ai.sinLlaveGiveChoco();
        if (res && res.ok) {
          self.chocoStock = 0;
          self.restocking = false;
          self.restockTimer = 0;
          self._updateHUD();
        }
      });
    }

    if (this.dom.btnHangupCall) {
      this.dom.btnHangupCall.addEventListener('click', function () {
        self.audio.init();
        self._hangupKebabCall();
      });
    }

    if (this.dom.btnTurnAround) {
      this.dom.btnTurnAround.addEventListener('click', function () {
        self.audio.init();
        if (self.state === STATES.PLAYING && !self.monitorOpen) {
          self._toggleLookBack();
        }
      });
    }

    // Botones del minimapa CCTV
    for (var c = 0; c < this.camButtons.length; c++) {
      this.camButtons[c].addEventListener('click', function () {
        if (self.state === STATES.PLAYING && self.monitorOpen) {
          var camId = this.getAttribute('data-cam');
          self._selectCamera(camId);
        }
      });
    }

    // Botones de fin de noche / Game Over
    this.dom.btnNextNight.addEventListener('click', function () {
      self.audio.init();
      if (self._isTouchDevice() && !self.userExitedFullscreen) {
        self._enterFullscreen();
      }
      if (!self.isCustomNight && self.selectedNight < 5) {
        self.selectedNight = Math.min(5, Math.min(self.unlockedNight, self.selectedNight + 1));
        self._applyNightPreset(self.selectedNight);
      }
      self._startNight();
    });

    this.dom.btnWinMenu.addEventListener('click', function () {
      self.audio.stopAllLoops();
      self._syncMenuUI();
      self._setState(STATES.MENU);
    });

    this.dom.btnRetryNight.addEventListener('click', function () {
      self.audio.init();
      if (self._isTouchDevice() && !self.userExitedFullscreen) {
        self._enterFullscreen();
      }
      self._startNight();
    });

    this.dom.btnGameoverMenu.addEventListener('click', function () {
      self.audio.stopAllLoops();
      self._syncMenuUI();
      self._setState(STATES.MENU);
    });

    // Eventos del raton sobre el canvas (paneo + botones fisicos en oficina)
    this.canvas.addEventListener('mousemove', function (e) {
      if (Date.now() - self.lastTouchTime < 700) return;
      var rect = self.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      self.mouseNormX = (e.clientX - rect.left) / rect.width;
      self.mouseNormY = (e.clientY - rect.top) / rect.height;
      self.mouseInside = true;
      self._updateCanvasCursor();
    });

    this.canvas.addEventListener('mouseleave', function () {
      self.mouseInside = false;
      self.canvas.style.cursor = 'default';
    });

    this.canvas.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      if (Date.now() - self.lastTouchTime < 500) return;
      self._handleOfficeTap(e.clientX, e.clientY);
    });

    // Soporte tactil: mantener el dedo para girar la camara progresivamente + tap en botones 3D
    function findTouchById(touchList, id) {
      if (!touchList) return null;
      for (var i = 0; i < touchList.length; i++) {
        if (touchList[i].identifier === id) return touchList[i];
      }
      return null;
    }

    this.canvas.addEventListener(
      'touchstart',
      function (e) {
        self.audio.init();
        self.lastTouchTime = Date.now();
        self.mouseInside = false;
        if (e.target !== self.canvas) return;
        if (self.state !== STATES.PLAYING || self.monitorOpen) return;
        e.preventDefault();

        if (self.touchPanActive) return;
        var t = e.changedTouches && e.changedTouches[0];
        if (!t) return;

        var rect = self.canvas.getBoundingClientRect();
        var normX = rect.width > 0 ? Math.max(0, Math.min(1, (t.clientX - rect.left) / rect.width)) : 0.5;
        var hit =
          typeof self.renderer.raycastOffice === 'function'
            ? self.renderer.raycastOffice(t.clientX, t.clientY, true)
            : null;

        self.touchPanActive = true;
        self.touchPanId = t.identifier;
        self.touchPanNormX = normX;
        self.touchStartX = t.clientX;
        self.touchStartY = t.clientY;
        self.touchStartTime = Date.now();
        self.touchOnInteractable = !!hit;
        self.touchDragged = false;
        self.touchPannedDist = 0;
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchmove',
      function (e) {
        if (!self.touchPanActive || self.state !== STATES.PLAYING || self.monitorOpen) return;
        var t = findTouchById(e.touches, self.touchPanId);
        if (!t) return;
        self.lastTouchTime = Date.now();
        var rect = self.canvas.getBoundingClientRect();
        if (rect.width > 0) {
          self.touchPanNormX = Math.max(0, Math.min(1, (t.clientX - rect.left) / rect.width));
        }
        if (Math.hypot(t.clientX - self.touchStartX, t.clientY - self.touchStartY) > 14) {
          self.touchDragged = true;
        }
        e.preventDefault();
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchend',
      function (e) {
        self.lastTouchTime = Date.now();
        self.mouseInside = false;
        if (e.target !== self.canvas || !self.touchPanActive) return;
        var t = findTouchById(e.changedTouches, self.touchPanId);
        if (!t) return;

        var wasInteractable = self.touchOnInteractable;
        var wasDragged = self.touchDragged;
        var pannedDist = self.touchPannedDist;
        var elapsed = Date.now() - self.touchStartTime;
        self._resetTouchPan();

        if (
          self.state === STATES.PLAYING &&
          !self.monitorOpen &&
          !wasDragged &&
          pannedDist < 18 &&
          (wasInteractable || elapsed < 280)
        ) {
          self._handleOfficeTap(t.clientX, t.clientY, true);
        }
        e.preventDefault();
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchcancel',
      function (e) {
        if (!self.touchPanActive) return;
        if (findTouchById(e.changedTouches, self.touchPanId) || !e.touches || e.touches.length === 0) {
          self._resetTouchPan();
        }
      },
      { passive: true }
    );

    // Atajos de teclado
    window.addEventListener('keydown', function (e) {
      self.keysDown[e.code] = true;
      if (self.state !== STATES.PLAYING) return;

      if (e.code === 'Space') {
        e.preventDefault();
        self._toggleMonitor();
      } else if (e.code === 'KeyQ' && !self.monitorOpen) {
        self._toggleDoor('left');
      } else if (e.code === 'KeyA' && !self.monitorOpen) {
        self._toggleLight('left');
      } else if (e.code === 'KeyE' && !self.monitorOpen) {
        self._toggleDoor('right');
      } else if (e.code === 'KeyD' && !self.monitorOpen) {
        self._toggleLight('right');
      } else if (e.code === 'KeyF' && !self.monitorOpen) {
        self._useRolledChoco();
      } else if (e.code === 'KeyR' && !self.monitorOpen) {
        self._startChocoRestock();
      } else if (e.code === 'KeyL' && self.monitorOpen) {
        self._toggleCamLight();
      } else if (e.code === 'KeyC' && self.kebabCallActive) {
        self._hangupKebabCall();
      } else if ((e.code === 'KeyS' || e.code === 'ArrowDown') && !self.monitorOpen) {
        e.preventDefault();
        self._toggleLookBack();
      } else if (e.code === 'KeyM') {
        self.audio.toggleMute();
        self._updateMuteButtons();
      }
    });

    window.addEventListener('keyup', function (e) {
      self.keysDown[e.code] = false;
    });
  };

  GameEngine.prototype._resetTouchPan = function () {
    this.touchPanActive = false;
    this.touchPanId = null;
    this.touchOnInteractable = false;
    this.touchDragged = false;
    this.touchPannedDist = 0;
  };

  GameEngine.prototype._handleOfficeTap = function (clientX, clientY, isTouch) {
    this.audio.init();
    if (this.state !== STATES.PLAYING || this.monitorOpen) return false;

    if (typeof this.renderer.raycastOffice === 'function') {
      var hit = this.renderer.raycastOffice(clientX, clientY, !!isTouch);
      if (hit === 'leftDoor') {
        this._toggleDoor('left');
        return true;
      } else if (hit === 'leftLight') {
        this._toggleLight('left');
        return true;
      } else if (hit === 'rightDoor') {
        this._toggleDoor('right');
        return true;
      } else if (hit === 'rightLight') {
        this._toggleLight('right');
        return true;
      } else if (hit === 'freddyNose') {
        this.audio.playNoseHonk();
        return true;
      } else if (hit === 'breakerSwitch') {
        if (this.breakersTripped) {
          this._fixBreakers();
        } else {
          this.audio.playLightSwitch();
        }
        return true;
      }
      return false;
    }

    var pt = this._clientToLogical(clientX, clientY);
    var boxes = this.renderer.getOfficeHitboxes(this.panOffset);

    if (this._pointInBox(pt, boxes.leftDoorBtn)) {
      this._toggleDoor('left');
      return true;
    } else if (this._pointInBox(pt, boxes.leftLightBtn)) {
      this._toggleLight('left');
      return true;
    } else if (this._pointInBox(pt, boxes.rightDoorBtn)) {
      this._toggleDoor('right');
      return true;
    } else if (this._pointInBox(pt, boxes.rightLightBtn)) {
      this._toggleLight('right');
      return true;
    } else if (this._pointInBox(pt, boxes.freddyNose)) {
      this.audio.playNoseHonk();
      return true;
    }
    return false;
  };

  GameEngine.prototype._isTouchDevice = function () {
    return (
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      'ontouchstart' in window ||
      (navigator.maxTouchPoints && navigator.maxTouchPoints > 0)
    );
  };

  GameEngine.prototype._isIOS = function () {
    return (
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    );
  };

  GameEngine.prototype._isStandalone = function () {
    return (
      window.navigator.standalone === true ||
      !!(
        window.matchMedia &&
        (window.matchMedia('(display-mode: standalone)').matches ||
          window.matchMedia('(display-mode: fullscreen)').matches)
      )
    );
  };

  GameEngine.prototype._supportsFullscreen = function () {
    var el = document.documentElement || document.getElementById('game-container');
    return !!(el && (el.requestFullscreen || el.webkitRequestFullscreen));
  };

  GameEngine.prototype._enterFullscreen = function () {
    var el = document.documentElement || document.getElementById('game-container');
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!document.fullscreenElement && !document.webkitFullscreenElement && req) {
      var lockLandscape = function () {
        if (window.screen && window.screen.orientation && window.screen.orientation.lock) {
          window.screen.orientation.lock('landscape').catch(function () {});
        }
      };
      try {
        var p = req.call(el, { navigationUI: 'hide' });
        if (p && typeof p.then === 'function') {
          p.then(lockLandscape).catch(function () {});
        } else {
          lockLandscape();
        }
      } catch (e) {
        try {
          var pFallback = req.call(el);
          if (pFallback && typeof pFallback.then === 'function') {
            pFallback.then(lockLandscape).catch(function () {});
          }
        } catch (err) {}
      }
    }
  };

  GameEngine.prototype._toggleFullscreen = function () {
    if (!this._supportsFullscreen()) {
      if (this._isIOS() && !this._isStandalone() && this.dom.iosInstallModal) {
        this.dom.iosInstallModal.classList.remove('hidden');
      }
      return;
    }
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      this.userExitedFullscreen = false;
      this._enterFullscreen();
    } else {
      this.userExitedFullscreen = true;
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    }
  };

  GameEngine.prototype._clientToLogical = function (clientX, clientY) {
    var rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * this.renderer.width,
      y: ((clientY - rect.top) / rect.height) * this.renderer.height
    };
  };

  GameEngine.prototype._pointInBox = function (pt, box) {
    return pt.x >= box.x && pt.x <= box.x + box.w && pt.y >= box.y && pt.y <= box.y + box.h;
  };

  GameEngine.prototype._updateCanvasCursor = function () {
    if (this.state !== STATES.PLAYING || this.monitorOpen) {
      this.canvas.style.cursor = 'default';
      return;
    }
    if (typeof this.renderer.raycastOfficeNormalized === 'function') {
      var hit = this.renderer.raycastOfficeNormalized(this.mouseNormX, this.mouseNormY);
      this.canvas.style.cursor = hit ? 'pointer' : 'default';
      return;
    }
    var pt = {
      x: this.mouseNormX * this.renderer.width,
      y: this.mouseNormY * this.renderer.height
    };
    var boxes = this.renderer.getOfficeHitboxes(this.panOffset);
    var hover =
      this._pointInBox(pt, boxes.leftDoorBtn) ||
      this._pointInBox(pt, boxes.leftLightBtn) ||
      this._pointInBox(pt, boxes.rightDoorBtn) ||
      this._pointInBox(pt, boxes.rightLightBtn) ||
      this._pointInBox(pt, boxes.freddyNose);
    this.canvas.style.cursor = hover ? 'pointer' : 'default';
  };

  GameEngine.prototype._applyNightPreset = function (nightNum) {
    var preset = window.FNAF.NIGHT_PRESETS[nightNum] || window.FNAF.NIGHT_PRESETS[1];
    this.customLevels.bonnie = preset.bonnie;
    this.customLevels.chica = preset.chica;
    this.customLevels.foxy = preset.foxy;
    this.customLevels.freddy = preset.freddy;
    this.customLevels.golden_freddy = preset.golden_freddy || 0;
    this.customLevels.sinLlave = preset.sinLlave || 0;
  };

  GameEngine.prototype._syncMenuUI = function () {
    for (var i = 0; i < this.nightButtons.length; i++) {
      var btn = this.nightButtons[i];
      var attr = btn.getAttribute('data-night');
      if (attr === 'custom') {
        btn.disabled = false;
        btn.classList.remove('locked', 'completed');
        btn.classList.toggle('active', this.isCustomNight);
      } else {
        var num = parseInt(attr, 10);
        var locked = num > this.unlockedNight;
        var completed = num < this.unlockedNight;
        btn.disabled = locked;
        btn.classList.toggle('locked', locked);
        btn.classList.toggle('completed', completed);
        btn.textContent = locked ? '🔒 Noche ' + num : completed ? '✓ Noche ' + num : 'Noche ' + num;
        btn.title = locked ? 'Completa la Noche ' + (num - 1) + ' para desbloquear' : '';
        btn.classList.toggle('active', !this.isCustomNight && !locked && num === this.selectedNight);
      }
    }

    this.dom.sliderBonnie.value = this.customLevels.bonnie;
    this.dom.sliderChica.value = this.customLevels.chica;
    this.dom.sliderFoxy.value = this.customLevels.foxy;
    this.dom.sliderFreddy.value = this.customLevels.freddy;
    this.dom.sliderGolden.value = this.customLevels.golden_freddy;
    if (this.dom.sliderSinLlave) this.dom.sliderSinLlave.value = this.customLevels.sinLlave;

    this.dom.valBonnie.textContent = String(this.customLevels.bonnie);
    this.dom.valChica.textContent = String(this.customLevels.chica);
    this.dom.valFoxy.textContent = String(this.customLevels.foxy);
    this.dom.valFreddy.textContent = String(this.customLevels.freddy);
    this.dom.valGolden.textContent = String(this.customLevels.golden_freddy);
    if (this.dom.valSinLlave) this.dom.valSinLlave.textContent = String(this.customLevels.sinLlave);

    this.dom.unlockedInfo.textContent = this.unlockedNight >= 6
      ? 'Progreso: ¡Todas las noches completadas! (5 / 5 ★)'
      : 'Progreso desbloqueado: Noche ' + this.unlockedNight + ' / 5';
    if (this.dom.menuStarBadge) {
      this.dom.menuStarBadge.classList.toggle('hidden', this.unlockedNight < 6);
    }
    this._syncSkinButtons();
    this._updateMuteButtons();
  };

  GameEngine.prototype._syncSkinButtons = function () {
    for (var i = 0; i < this.skinButtons.length; i++) {
      var btn = this.skinButtons[i];
      var charId = btn.getAttribute('data-skin-char');
      var skinId = btn.getAttribute('data-skin-id');
      btn.classList.toggle('active', (this.skins[charId] || 'default') === skinId);
    }
  };

  GameEngine.prototype._setSkin = function (charId, skinId) {
    if (!charId || !skinId) return;
    this.skins[charId] = skinId;
    this._saveSkins();
    if (charId === 'choco') {
      if (typeof this.renderer.setChocoSkin === 'function') {
        this.renderer.setChocoSkin(skinId);
      }
    } else if (typeof this.renderer.setCharacterSkin === 'function') {
      this.renderer.setCharacterSkin(charId, skinId);
    }
    this._syncSkinButtons();
    if (this.galleryOpen) {
      this._renderModelsGallery();
    }
  };

  GameEngine.prototype._setGalleryOpen = function (open) {
    this.galleryOpen = !!open;
    this.dom.screenModels.classList.toggle('hidden', !this.galleryOpen);
    this.dom.screenMenu.classList.toggle('hidden', this.galleryOpen || this.state !== STATES.MENU);
    if (this.galleryOpen) {
      this._syncSkinButtons();
      this._renderModelsGallery();
    }
  };

  GameEngine.prototype._selectModelTab = function (modelId) {
    if (!modelId) return;
    this.activeModelTab = modelId;
    for (var i = 0; i < this.modelTabButtons.length; i++) {
      var btn = this.modelTabButtons[i];
      btn.classList.toggle('active', btn.getAttribute('data-model-tab') === modelId);
    }
    for (var j = 0; j < this.modelDossierCards.length; j++) {
      var card = this.modelDossierCards[j];
      card.classList.toggle('hidden', card.getAttribute('data-model-panel') !== modelId);
    }
    this._renderModelsGallery();
  };

  GameEngine.prototype._renderModelsGallery = function () {
    for (var i = 0; i < this.modelCanvases.length; i++) {
      var c = this.modelCanvases[i];
      var modelId = c.getAttribute('data-model');
      if (modelId !== this.activeModelTab) continue;
      this.renderer.renderModelPreview(c, modelId, {
        dark: this.galleryDarkMode,
        time: this.totalTime
      });
    }
  };

  GameEngine.prototype._updateMuteButtons = function () {
    var muted = this.audio.isMuted();
    this.dom.btnMenuMute.textContent = muted ? '🔇 Sin sonido' : '🔊 Sonido';
    this.dom.btnHudMute.textContent = muted ? '🔇 Silencio' : '🔊 Audio';
  };

  GameEngine.prototype._setState = function (newState) {
    this.state = newState;
    if (newState !== STATES.PLAYING) {
      this._resetTouchPan();
    }
    if (newState !== STATES.MENU) {
      this.galleryOpen = false;
      this.dom.screenModels.classList.add('hidden');
      if (this.dom.configModal) {
        this.dom.configModal.classList.add('hidden');
      }
    }

    this.dom.screenMenu.classList.toggle('hidden', newState !== STATES.MENU || this.galleryOpen);
    this.dom.screenIntro.classList.toggle('hidden', newState !== STATES.NIGHT_INTRO);
    this.dom.hudPlaying.classList.toggle(
      'hidden',
      newState !== STATES.PLAYING && newState !== STATES.POWER_OUTAGE
    );
    this.dom.screenWin.classList.toggle('hidden', newState !== STATES.NIGHT_WIN);
    this.dom.screenGameover.classList.toggle('hidden', newState !== STATES.GAME_OVER);

    if (newState === STATES.POWER_OUTAGE) {
      this.dom.cctvOverlay.classList.add('hidden');
      this.dom.btnMonitorToggle.classList.add('hidden');
    } else if (newState === STATES.PLAYING) {
      this.dom.btnMonitorToggle.classList.remove('hidden');
    }

    this._updateCanvasCursor();
  };

  GameEngine.prototype._startNight = function () {
    if (!this.isCustomNight && this.selectedNight > this.unlockedNight) {
      this.selectedNight = Math.min(5, this.unlockedNight);
      this._applyNightPreset(this.selectedNight);
    }
    this.audio.stopAllLoops();

    this.nightElapsed = 0;
    this.currentHour = 0;
    this.power = 100.0;
    this.usageBars = 1;

    this.leftDoorClosed = false;
    this.rightDoorClosed = false;
    this.leftDoorAnim = 0;
    this.rightDoorAnim = 0;
    this.leftLightOn = false;
    this.rightLightOn = false;
    this.jamLeft = false;
    this.jamRight = false;

    this.monitorOpen = false;
    this.currentCam = 'CAM 1A';
    this.camDisrupted = false;
    this.camLightOn = false;
    this.bonnieWindowScared = false;
    this.chicaWindowScared = false;
    this.panOffset = 0;
    this._resetTouchPan();

    this.awake = 100.0;
    this.chocoStock = CHOCO_MAX;
    this.smokeAnim = 0;
    this.chocoEffectTimer = 0;
    this.restocking = false;
    this.restockTimer = 0;
    this.fellAsleep = false;
    this.sugar = 0;
    this.sugarOverdose = false;
    this.lookingBack = false;
    this.breakersTripped = false;
    this.breakerTripsCount = 0;
    this.breakerNextCheckTimer = 46 + Math.random() * 28;
    this.autoTurnBackTimer = 0;
    this.kebabCallActive = false;
    this.kebabCallDuration = 0;
    this.kebabNextCallTimer = 30 + Math.random() * 22;
    this.paranoiaLevel = 0;
    this.paranoiaEventTimer = 5.0;
    this.paranoiaFlashTimer = 0;
    this.paranoiaFlashText = '';
    this.paranoiaPhantomTimer = 0;
    this.paranoiaPhantomSide = null;
    if (typeof this.renderer.resetSmoke === 'function') {
      this.renderer.resetSmoke();
    } else {
      this.renderer.smokeParticles = [];
    }

    this.ai.reset(this.customLevels, this.isCustomNight);

    this.dom.introTime.textContent = '12:00 AM';
    this.dom.introNight.textContent = this.isCustomNight
      ? 'NOCHE PERSONALIZADA'
      : 'NOCHE ' + this.selectedNight;

    this.introTimer = 2.0;
    this._setState(STATES.NIGHT_INTRO);
  };

  GameEngine.prototype._beginPlaying = function () {
    this.audio.startAmbient();
    this._selectCamera('CAM 1A', true);
    this._updateHUD();
    this._setState(STATES.PLAYING);
  };

  GameEngine.prototype._useRolledChoco = function () {
    if (this.state !== STATES.PLAYING || this.monitorOpen) return;
    if (this.restocking || this.smokeAnim > 0.35) return;

    if (this.chocoStock <= 0) {
      this._startChocoRestock();
      return;
    }

    this.chocoStock -= 1;
    this.smokeAnim = 1.8;
    this.chocoEffectTimer = CHOCO_EFFECT_DURATION;
    this.awake = Math.min(100, this.awake + 42);
    this.sugar = Math.min(100, this.sugar + SUGAR_PER_PUFF);
    this.audio.playSmokePuff();
    this.renderer.spawnSmokeBurst(26);
    if (this.sugar >= 100) {
      this._triggerSugarOverdose();
      return;
    }
    this._updateHUD();
  };

  GameEngine.prototype._triggerSugarOverdose = function () {
    this.sugarOverdose = true;
    this.audio.stopAllLoops();
    this.audio.playSugarCrash();
    this.monitorOpen = false;
    this.camLightOn = false;
    this.lookingBack = false;
    this.breakersTripped = false;
    this.kebabCallActive = false;
    this.leftLightOn = false;
    this.rightLightOn = false;
    this._triggerGameOver();
  };

  GameEngine.prototype._toggleLookBack = function () {
    if (this.state !== STATES.PLAYING || this.monitorOpen) return;
    this.lookingBack = !this.lookingBack;
    this._resetTouchPan();
    this.autoTurnBackTimer = 0;
    if (this.lookingBack && this.restocking) {
      this.restocking = false;
      this.restockTimer = 0;
    }
    this._updateHUD();
    this._updateCanvasCursor();
  };

  GameEngine.prototype._tripBreakers = function () {
    if (this.state !== STATES.PLAYING || this.breakersTripped) return;
    this.breakersTripped = true;
    this.breakerTripsCount += 1;
    if (this.monitorOpen) {
      this.monitorOpen = false;
      this.camLightOn = false;
      this.audio.setCameraStatic(false);
      this.audio.setAmbientDuck(false);
      this.dom.cctvOverlay.classList.add('hidden');
      this.dom.btnMonitorToggle.textContent = '▲ ABRIR MONITOR [ESPACIO]';
    }
    this.leftLightOn = false;
    this.rightLightOn = false;
    this.audio.setLightHum(false);
    this.audio.playBreakerTrip();
    this._recomputeUsage();
    this._updateHUD();
    this._updateCanvasCursor();
  };

  GameEngine.prototype._fixBreakers = function () {
    if (this.state !== STATES.PLAYING || !this.breakersTripped) return;
    this.breakersTripped = false;
    this.audio.playBreakerFlip();
    this.autoTurnBackTimer = 0.38;
    this._recomputeUsage();
    this._updateHUD();
  };

  GameEngine.prototype._startKebabCall = function () {
    if (this.state !== STATES.PLAYING || this.kebabCallActive) return;
    this.kebabCallActive = true;
    this.kebabCallDuration = 0;
    this.audio.startPhoneRing();
    this._updateHUD();
  };

  GameEngine.prototype._hangupKebabCall = function () {
    if (!this.kebabCallActive) return;
    this.kebabCallActive = false;
    this.kebabCallDuration = 0;
    this.kebabNextCallTimer = 48 + Math.random() * 30;
    this.audio.stopPhoneRing();
    this.audio.playHangup();
    this._updateHUD();
  };

  GameEngine.prototype._startChocoRestock = function () {
    if (this.state !== STATES.PLAYING || this.monitorOpen) return;
    if (this.restocking || this.chocoStock >= CHOCO_MAX) return;
    this.restocking = true;
    this.restockTimer = RESTOCK_DURATION;
    this.audio.playChocoRestock();
    this._updateHUD();
  };

  GameEngine.prototype._toggleDoor = function (side) {
    if (this.breakersTripped) {
      this.audio.playButtonError();
      return;
    }
    if (side === 'left') {
      if (this.jamLeft) {
        this.audio.playButtonError();
        return;
      }
      this.leftDoorClosed = !this.leftDoorClosed;
      this.audio.playDoorSlam(this.leftDoorClosed);
    } else {
      if (this.jamRight) {
        this.audio.playButtonError();
        return;
      }
      this.rightDoorClosed = !this.rightDoorClosed;
      this.audio.playDoorSlam(this.rightDoorClosed);
    }
    this._recomputeUsage();
  };

  GameEngine.prototype._toggleLight = function (side) {
    if (this.breakersTripped) {
      this.audio.playButtonError();
      return;
    }
    if (side === 'left') {
      if (this.jamLeft) {
        this.audio.playButtonError();
        return;
      }
      this.leftLightOn = !this.leftLightOn;
      if (this.leftLightOn) {
        this.rightLightOn = false;
        if (this.ai.bonnie.location === 'LEFT_DOOR' && !this.bonnieWindowScared) {
          this.bonnieWindowScared = true;
          this.audio.playWindowScare();
        }
      }
    } else {
      if (this.jamRight) {
        this.audio.playButtonError();
        return;
      }
      this.rightLightOn = !this.rightLightOn;
      if (this.rightLightOn) {
        this.leftLightOn = false;
        if (this.ai.chica.location === 'RIGHT_DOOR' && !this.chicaWindowScared) {
          this.chicaWindowScared = true;
          this.audio.playWindowScare();
        }
      }
    }
    this.audio.playLightSwitch();
    this.audio.setLightHum(this.leftLightOn || this.rightLightOn);
    this._recomputeUsage();
  };

  GameEngine.prototype._toggleCamLight = function () {
    if (this.state !== STATES.PLAYING || !this.monitorOpen) return;
    this.camLightOn = !this.camLightOn;
    this.audio.playLightSwitch();
    this.audio.setLightHum(this.camLightOn);
    this._recomputeUsage();
    this._updateHUD();
  };

  GameEngine.prototype._toggleMonitor = function () {
    if (!this.monitorOpen && this.breakersTripped) {
      this.audio.playButtonError();
      return;
    }
    if (!this.monitorOpen && this.lookingBack) {
      this.lookingBack = false;
    }
    this.monitorOpen = !this.monitorOpen;
    this.audio.playMonitorToggle(this.monitorOpen);

    if (this.monitorOpen) {
      this._resetTouchPan();
      // Cancelar reposicion si sube el monitor
      this.restocking = false;
      this.restockTimer = 0;
      // Apaga las luces de pasillo al levantar el monitor (como en FNAF 1)
      this.leftLightOn = false;
      this.rightLightOn = false;
      this.camLightOn = false;
      this.audio.setLightHum(false);
      this.audio.setCameraStatic(true);
      this.audio.setAmbientDuck(true);

      this.dom.cctvOverlay.classList.remove('hidden');
      this.dom.btnMonitorToggle.textContent = '▼ CERRAR MONITOR [ESPACIO]';
      this.ai.onMonitorOpened(this._buildGameStateSnapshot());
      this.ai.onCameraViewed(this.currentCam, this._buildGameStateSnapshot());
    } else {
      this.camLightOn = false;
      this.audio.setLightHum(false);
      this.audio.setCameraStatic(false);
      this.audio.setAmbientDuck(false);
      this.dom.cctvOverlay.classList.add('hidden');
      this.dom.btnMonitorToggle.textContent = '▲ ABRIR MONITOR [ESPACIO]';

      var closeRes = this.ai.onMonitorClosed(this._buildGameStateSnapshot());
      if (closeRes && closeRes.jumpscare) {
        this._triggerJumpscare(closeRes.jumpscare);
        return;
      }
    }

    this._recomputeUsage();
    this._updateCanvasCursor();
    this._updateHUD();
  };

  GameEngine.prototype._selectCamera = function (camId, silent) {
    this.currentCam = camId;
    if (!silent) {
      this.audio.playCamSwitchBlip();
    }

    var camMeta = null;
    for (var i = 0; i < window.FNAF.CAMERAS.length; i++) {
      if (window.FNAF.CAMERAS[i].id === camId) {
        camMeta = window.FNAF.CAMERAS[i];
        break;
      }
    }

    this.dom.cctvCamTitle.textContent = camMeta ? camMeta.id + ' — ' + camMeta.name : camId;
    this.dom.cctvCamSubtitle.textContent = camMeta ? camMeta.desc.toUpperCase() : 'TRANSMISIÓN EN VIVO';

    for (var b = 0; b < this.camButtons.length; b++) {
      var isAct = this.camButtons[b].getAttribute('data-cam') === camId;
      this.camButtons[b].classList.toggle('active', isAct);
    }

    if (!silent && this.monitorOpen) {
      this.ai.onCameraViewed(camId, this._buildGameStateSnapshot());
      this._updateHUD();
    }
  };

  GameEngine.prototype._recomputeUsage = function () {
    var bars = 1;
    if (this.leftDoorClosed) bars++;
    if (this.rightDoorClosed) bars++;
    if (this.leftLightOn) bars++;
    if (this.rightLightOn) bars++;
    if (this.monitorOpen) bars++;
    if (this.monitorOpen && this.camLightOn) bars++;
    this.usageBars = bars;
  };

  GameEngine.prototype._buildGameStateSnapshot = function () {
    return {
      leftDoorClosed: this.leftDoorClosed,
      rightDoorClosed: this.rightDoorClosed,
      leftLightOn: this.leftLightOn,
      rightLightOn: this.rightLightOn,
      monitorOpen: this.monitorOpen,
      currentCam: this.currentCam,
      breakersTripped: this.breakersTripped,
      noiseAlert: this.kebabCallActive && this.kebabCallDuration > 2.2
    };
  };

  GameEngine.prototype._triggerPowerOutage = function () {
    this.audio.stopAllLoops();
    this.audio.playPowerDown();

    this.power = 0;
    this.leftDoorClosed = false;
    this.rightDoorClosed = false;
    this.leftLightOn = false;
    this.rightLightOn = false;
    this.monitorOpen = false;
    this.camLightOn = false;
    this.lookingBack = false;
    this.breakersTripped = false;
    this.kebabCallActive = false;
    this.usageBars = 0;

    this.outagePhase = 0;
    this.outageTimer = 3.2 + Math.random() * 2.5;
    this._setState(STATES.POWER_OUTAGE);
    this._updateHUD();
  };

  GameEngine.prototype._triggerJumpscare = function (animatronicId) {
    this.audio.stopAllLoops();
    this.monitorOpen = false;
    this.camLightOn = false;
    this.lookingBack = false;
    this.breakersTripped = false;
    this.kebabCallActive = false;
    this.leftLightOn = false;
    this.rightLightOn = false;
    this.jumpscareBy = animatronicId || 'freddy';
    this.jumpscareTimer = 1.65;

    this.audio.playJumpscare(this.jumpscareBy);
    this._setState(STATES.JUMPSCARE);
  };

  GameEngine.prototype._triggerNightWin = function () {
    this.audio.stopAllLoops();
    this.audio.playSixAMChime();
    this.lookingBack = false;
    this.breakersTripped = false;
    this.kebabCallActive = false;

    var newlyUnlocked = 0;
    if (!this.isCustomNight && this.selectedNight >= this.unlockedNight && this.unlockedNight <= 5) {
      this.unlockedNight = this.selectedNight + 1;
      this._saveUnlockedNight(this.unlockedNight);
      newlyUnlocked = this.unlockedNight;
    }

    var deskRewards = {
      2: 'Cenicero en el escritorio',
      3: 'Nintendo en el escritorio',
      4: 'Auriculares RGB en el escritorio',
      5: 'Mini-balón en el escritorio',
      6: 'Trofeo Dorado y ★ en el Menú'
    };

    this.winTimer = 0;
    this.dom.winClock.textContent = '5:59 AM';
    if (this.isCustomNight) {
      this.dom.winSubtitle.textContent = '¡CHOCOLATE A SALVO — PERSONALIZADA!';
    } else if (newlyUnlocked >= 2 && newlyUnlocked <= 5) {
      this.dom.winSubtitle.textContent =
        '¡NOCHE ' + newlyUnlocked + ' DESBLOQUEADA! · Nuevo: ' + deskRewards[newlyUnlocked];
    } else if (newlyUnlocked === 6) {
      this.dom.winSubtitle.textContent =
        '¡5 NOCHES COMPLETADAS! · Desbloqueado: ' + deskRewards[6];
    } else {
      this.dom.winSubtitle.textContent = '¡SALVASTE EL CHOCOLATE — NOCHE ' + this.selectedNight + '!';
    }

    this.dom.btnNextNight.classList.toggle('hidden', this.isCustomNight || this.selectedNight >= 5);
    this._setState(STATES.NIGHT_WIN);
  };

  GameEngine.prototype._triggerGameOver = function () {
    this.audio.stopAllLoops();
    var names = {
      bonnie: 'Andonicat',
      chica: 'Joel',
      foxy: 'Navajitas',
      freddy: 'Rat',
      golden_freddy: 'Axular',
      sinLlave: 'Chismi'
    };
    var attacker = names[this.jumpscareBy] || 'un animatrónico';
    var hourText = this.currentHour === 0 ? '12:00 AM' : this.currentHour + ':00 AM';

    if (this.sugarOverdose) {
      if (this.dom.gameoverTitle) this.dom.gameoverTitle.textContent = 'SUBIDÓN DE AZÚCAR';
      this.dom.gameoverReason.textContent = '¡Consumiste demasiado chocolate y te mató el azúcar!';
    } else if (this.jumpscareBy === 'sinLlave') {
      if (this.dom.gameoverTitle) this.dom.gameoverTitle.textContent = 'SIN CHOCOLATE';
      this.dom.gameoverReason.textContent = '¡Chismi forzó la puerta de entrada y se llevó tu chocolate!';
    } else {
      if (this.dom.gameoverTitle) this.dom.gameoverTitle.textContent = 'SIN CHOCOLATE';
      this.dom.gameoverReason.textContent = this.fellAsleep
        ? '¡Te quedaste dormido y ' + attacker + ' se llevó el chocolate!'
        : '¡' + attacker + ' se llevó tu chocolate!';
    }
    this.dom.gameoverTime.textContent = 'Hora alcanzada: ' + hourText;
    this._setState(STATES.GAME_OVER);
  };

  GameEngine.prototype._update = function (dt) {
    this.renderer.updateSmoke(dt);

    if (this.smokeAnim > 0) {
      this.smokeAnim = Math.max(0, this.smokeAnim - dt);
      if (this.smokeAnim > 0.45 && Math.random() < 0.7) {
        this.renderer.spawnSmokeBurst(1);
      }
    }

    if (this.chocoEffectTimer > 0) {
      this.chocoEffectTimer = Math.max(0, this.chocoEffectTimer - dt);
    }

    if (this.state === STATES.NIGHT_INTRO) {
      this.introTimer -= dt;
      if (this.introTimer <= 0) {
        this._beginPlaying();
      }
      return;
    }

    if (this.state === STATES.JUMPSCARE) {
      this.jumpscareTimer -= dt;
      if (this.jumpscareTimer <= 0) {
        this._triggerGameOver();
      }
      return;
    }

    if (this.state === STATES.NIGHT_WIN) {
      this.winTimer += dt;
      if (this.winTimer >= 1.1) {
        this.dom.winClock.textContent = '6:00 AM';
      }
      return;
    }

    if (this.state !== STATES.PLAYING && this.state !== STATES.POWER_OUTAGE) {
      return;
    }

    // 1. AVANCE DEL RELOJ (60s reales por hora en modo estandar, escalado si modo pruebas)
    var scaledDt = dt * this.timeScale;
    this.nightElapsed += scaledDt;
    var newHour = Math.floor(this.nightElapsed / HOUR_DURATION_SEC);
    if (newHour > this.currentHour) {
      this.currentHour = newHour;
      if (this.currentHour >= 6) {
        this._triggerNightWin();
        return;
      }
      this.ai.applyHourRamp(this.currentHour);
    }

    // Animacion suave de puertas metalicas
    var targetLeft = this.leftDoorClosed ? 1 : 0;
    var targetRight = this.rightDoorClosed ? 1 : 0;
    this.leftDoorAnim += (targetLeft - this.leftDoorAnim) * Math.min(1, dt * 16);
    this.rightDoorAnim += (targetRight - this.rightDoorAnim) * Math.min(1, dt * 16);

    // 2. LOGICA DE APAGON (POWER_OUTAGE)
    if (this.state === STATES.POWER_OUTAGE) {
      this.outageTimer -= dt;
      if (this.outagePhase === 0 && this.outageTimer <= 0) {
        this.outagePhase = 1;
        this.outageTimer = 8.0 + Math.random() * 7.0;
        this.audio.startMusicBox();
      } else if (this.outagePhase === 1 && this.outageTimer <= 0) {
        this.outagePhase = 2;
        this.outageTimer = 2.0 + Math.random() * 3.5;
        this.audio.stopMusicBox();
      } else if (this.outagePhase === 2 && this.outageTimer <= 0) {
        this._triggerJumpscare('freddy');
      }
      this.hudThrottleTimer += dt;
      if (this.hudThrottleTimer >= 0.08) {
        this.hudThrottleTimer = 0;
        this._updateHUD();
      }
      return;
    }

    // 3. PANEO HORIZONTAL EN OFICINA (bordes del raton, flechas o toque en movil)
    if (this.autoTurnBackTimer > 0) {
      this.autoTurnBackTimer -= dt;
      if (this.autoTurnBackTimer <= 0) {
        this.autoTurnBackTimer = 0;
        this.lookingBack = false;
        this._updateCanvasCursor();
      }
    }

    if (!this.monitorOpen && !this.lookingBack) {
      var panMax = this.renderer.getPanMax();
      var panSpeed = 0;

      if (this.keysDown.ArrowLeft) {
        panSpeed -= 640;
      }
      if (this.keysDown.ArrowRight) {
        panSpeed += 640;
      }

      if (this.mouseInside) {
        if (this.mouseNormX < 0.28) {
          var strengthL = (0.28 - this.mouseNormX) / 0.28;
          panSpeed -= strengthL * 700;
        } else if (this.mouseNormX > 0.72) {
          var strengthR = (this.mouseNormX - 0.72) / 0.28;
          panSpeed += strengthR * 700;
        }
      }

      if (this.touchPanActive) {
        var allowTouchPan = !this.touchOnInteractable || this.touchDragged || (Date.now() - this.touchStartTime > 150);
        if (allowTouchPan) {
          var tSpeed = 0;
          if (this.touchPanNormX < 0.44) {
            var ratioL = (0.44 - this.touchPanNormX) / 0.44;
            tSpeed = -(190 + ratioL * 450);
          } else if (this.touchPanNormX > 0.56) {
            var ratioR = (this.touchPanNormX - 0.56) / 0.44;
            tSpeed = 190 + ratioR * 450;
          }
          if (tSpeed !== 0) {
            panSpeed += tSpeed;
            this.touchPannedDist += Math.abs(tSpeed * dt);
          }
        }
      }

      if (panSpeed !== 0) {
        this.panOffset = Math.max(-panMax, Math.min(panMax, this.panOffset + panSpeed * dt));
        this._updateCanvasCursor();
      }
    }

    // 3B. PROGRESO DE REPOSICION DE CHOCOLATES
    if (this.restocking) {
      this.restockTimer -= dt;
      if (this.restockTimer <= 0) {
        this.restocking = false;
        this.restockTimer = 0;
        this.chocoStock = CHOCO_MAX;
        this.audio.playLightSwitch();
      }
    }

    // 4. DRENAJE DE BATERIA
    this._recomputeUsage();
    var nightDrainExtra = Math.max(0, this.selectedNight - 1) * 0.008;
    var drainPerSec = (this.usageBars * 0.135 + nightDrainExtra) * this.timeScale;
    this.power = Math.max(0, this.power - drainPerSec * dt);

    if (this.power <= 0) {
      this._triggerPowerOutage();
      return;
    }

    // 4B. DRENAJE DE VIGILIA (si llega a 0% te duermes) Y REDUCCION DE AZUCAR
    this.awake = Math.max(0, this.awake - 1.55 * scaledDt);
    if (this.awake <= 0) {
      this.fellAsleep = true;
      this._triggerJumpscare('freddy');
      return;
    }
    this.sugar = Math.max(0, this.sugar - SUGAR_DECAY_PER_SEC * scaledDt);

    // 4C. PLOMOS ALEATORIOS, LLAMADA KEBAB LOKAL Y PARANOIA DE BAJA VIGILIA
    if (!this.breakersTripped && !this.kebabCallActive) {
      var maxTrips = this.isCustomNight ? 3 : this.selectedNight === 1 ? 1 : this.selectedNight <= 3 ? 2 : 3;
      if (this.breakerTripsCount < maxTrips) {
        this.breakerNextCheckTimer -= scaledDt;
        if (this.breakerNextCheckTimer <= 0) {
          var tripChance = this.selectedNight === 1 && !this.isCustomNight ? 0.6 : 0.78;
          if (Math.random() < tripChance) {
            this._tripBreakers();
          }
          this.breakerNextCheckTimer = 72 + Math.random() * 34;
        }
      }
    }

    if (this.kebabCallActive) {
      this.kebabCallDuration += dt;
      if (this.kebabCallDuration >= 15.0) {
        this.kebabCallActive = false;
        this.kebabCallDuration = 0;
        this.kebabNextCallTimer = 52 + Math.random() * 28;
        this.audio.stopPhoneRing();
      }
    } else if (!this.breakersTripped) {
      this.kebabNextCallTimer -= scaledDt;
      if (this.kebabNextCallTimer <= 0) {
        this._startKebabCall();
      }
    }

    this.paranoiaLevel = this.awake < 55 ? (55 - this.awake) / 55 : 0;
    if (this.paranoiaFlashTimer > 0) {
      this.paranoiaFlashTimer = Math.max(0, this.paranoiaFlashTimer - dt);
    }
    if (this.paranoiaPhantomTimer > 0) {
      this.paranoiaPhantomTimer = Math.max(0, this.paranoiaPhantomTimer - dt);
      if (this.paranoiaPhantomTimer <= 0) {
        this.paranoiaPhantomSide = null;
      }
    }
    if (this.paranoiaLevel > 0.05) {
      this.paranoiaEventTimer -= dt;
      if (this.paranoiaEventTimer <= 0) {
        var halluMsgs = ['¿ESTÁN AHÍ?', 'NO TE DUERMAS', 'DETRÁS DE TI', 'VIENEN A POR TI', 'ALGUIEN ENTRA'];
        this.paranoiaFlashText = halluMsgs[Math.floor(Math.random() * halluMsgs.length)];
        this.paranoiaFlashTimer = 0.55 + Math.random() * 0.35;
        this.audio.playParanoiaWhisper();
        if (this.awake < 42 && !this.monitorOpen && !this.lookingBack && Math.random() < 0.65) {
          var sides = ['left', 'right', 'center'];
          this.paranoiaPhantomSide = sides[Math.floor(Math.random() * sides.length)];
          this.paranoiaPhantomTimer = 0.60 + Math.random() * 0.35;
        }
        this.paranoiaEventTimer = 4.0 + (1 - this.paranoiaLevel) * 6.5 + Math.random() * 3.0;
      }
    } else {
      this.paranoiaEventTimer = Math.min(this.paranoiaEventTimer, 4.5);
    }

    // 5. ACTUALIZACION DE IA
    var aiResult = this.ai.update(scaledDt, this._buildGameStateSnapshot());
    this.camDisrupted = aiResult.camDisrupted;

    if (aiResult.bonnieEnteredDoor) {
      this.bonnieWindowScared = false;
    }
    if (aiResult.chicaEnteredDoor) {
      this.chicaWindowScared = false;
    }

    if (aiResult.jamLeft && !this.jamLeft) {
      this.jamLeft = true;
      this.leftDoorClosed = false;
      this.leftLightOn = false;
      this.audio.setLightHum(this.rightLightOn);
    }
    if (aiResult.jamRight && !this.jamRight) {
      this.jamRight = true;
      this.rightDoorClosed = false;
      this.rightLightOn = false;
      this.audio.setLightHum(this.leftLightOn);
    }

    if (aiResult.powerDrainPenalty > 0) {
      this.power = Math.max(0, this.power - aiResult.powerDrainPenalty);
      if (this.power <= 0) {
        this._triggerPowerOutage();
        return;
      }
    }

    if (aiResult.awakeDrainPenalty > 0) {
      this.awake = Math.max(0, this.awake - aiResult.awakeDrainPenalty);
      if (this.awake <= 0) {
        this.fellAsleep = true;
        this._triggerJumpscare('sinLlave');
        return;
      }
    }

    if (aiResult.jumpscare) {
      this._triggerJumpscare(aiResult.jumpscare);
      return;
    }

    this.hudThrottleTimer += dt;
    if (this.hudThrottleTimer >= 0.08) {
      this.hudThrottleTimer = 0;
      this._updateHUD();
    }
  };

  GameEngine.prototype._updateHUD = function () {
    var hourDisplay = this.currentHour === 0 ? '12 AM' : this.currentHour + ' AM';
    this.dom.hudClock.textContent = hourDisplay;
    this.dom.hudNight.textContent = this.isCustomNight
      ? 'Noche Personalizada'
      : 'Noche ' + this.selectedNight;
    var dayNum = 12 + (this.isCustomNight ? 6 : this.selectedNight);
    this.dom.hudDate.textContent = dayNum + ' NOV 2026';

    this.dom.hudPower.textContent = Math.ceil(this.power) + '%';

    if (this.dom.hudAwake && this.dom.awakeFill) {
      var awakePct = Math.ceil(this.awake);
      this.dom.hudAwake.textContent = awakePct + '%';
      this.dom.awakeFill.style.width = Math.max(0, Math.min(100, this.awake)) + '%';
      this.dom.awakeFill.className = 'awake-fill';
      if (this.awake < 25) this.dom.awakeFill.classList.add('crit');
      else if (this.awake < 55) this.dom.awakeFill.classList.add('warn');
    }

    if (this.dom.hudSugar && this.dom.sugarFill) {
      var sugarPct = Math.round(this.sugar);
      this.dom.hudSugar.textContent = sugarPct + '%';
      this.dom.sugarFill.style.width = Math.max(0, Math.min(100, this.sugar)) + '%';
      this.dom.sugarFill.className = 'sugar-fill';
      if (this.sugar >= 80) this.dom.sugarFill.classList.add('crit');
      else if (this.sugar >= 55) this.dom.sugarFill.classList.add('warn');
    }

    if (this.dom.hudChoco) {
      var chocoDanger = this.ai.goldenFreddy.inOffice || this.jamLeft || this.jamRight || this.chocoStock <= 1;
      this.dom.hudChoco.innerHTML = chocoDanger
        ? '🍫 Choco: <strong class="danger">' + this.chocoStock + '/' + CHOCO_MAX + '</strong>'
        : '🍫 Choco: <strong>' + this.chocoStock + '/' + CHOCO_MAX + '</strong>';
    }

    if (this.dom.btnUseChoco) {
      if (this.restocking) {
        this.dom.btnUseChoco.textContent = '📦 Agarrando...';
        this.dom.btnUseChoco.className = 'btn-choco pointer-auto restock';
        this.dom.btnUseChoco.disabled = true;
      } else if (this.chocoStock <= 0) {
        this.dom.btnUseChoco.textContent = '📦 Agarrar +5 [R]';
        this.dom.btnUseChoco.className = 'btn-choco pointer-auto restock';
        this.dom.btnUseChoco.disabled = this.state !== STATES.PLAYING || this.monitorOpen;
      } else {
        this.dom.btnUseChoco.textContent = '💨 Calada [F]';
        this.dom.btnUseChoco.className = 'btn-choco pointer-auto';
        this.dom.btnUseChoco.disabled =
          this.state !== STATES.PLAYING || this.monitorOpen || this.smokeAnim > 0.35;
      }
    }

    if (this.dom.btnCamLight) {
      var camLit = this.monitorOpen && this.camLightOn;
      this.dom.btnCamLight.classList.toggle('on', camLit);
      this.dom.btnCamLight.textContent = camLit ? '🔦 Linterna: ON [L]' : '🔦 Linterna [L]';
    }

    var sinActive = this.ai && this.ai.levels && this.ai.levels.sinLlave > 0;
    var sinState = this.ai ? this.ai.sinLlave : null;
    var sinPresent = sinActive && !!(sinState && sinState.present);
    var secsLeft = sinPresent ? Math.max(0, Math.ceil(sinState.timeLeft)) : 0;

    if (this.dom.chismiDoorAlert) {
      var showDoorAlert =
        this.state === STATES.PLAYING && sinPresent && !(this.monitorOpen && this.currentCam === 'CAM 3');
      this.dom.chismiDoorAlert.classList.toggle('hidden', !showDoorAlert);
      if (showDoorAlert) {
        this.dom.chismiDoorAlert.classList.toggle('crit', secsLeft <= 7 || sinState.phase >= 3);
        if (this.dom.chismiAlertTime) {
          this.dom.chismiAlertTime.textContent = secsLeft + 's';
        }
        if (this.dom.chismiAlertSub) {
          this.dom.chismiAlertSub.textContent =
            this.chocoStock > 0
              ? 'Ve a CAM 3 y dale tus chocolates'
              : '¡Repón chocolates [R] y ve a CAM 3!';
        }
      }
    }

    if (this.dom.cam3ChismiAlert) {
      var showAlert3 = this.state === STATES.PLAYING && this.monitorOpen && sinPresent;
      this.dom.cam3ChismiAlert.classList.toggle('hidden', !showAlert3);
    }

    if (this.dom.chismiCamPanel && sinState) {
      var showChismiPanel = this.state === STATES.PLAYING && this.monitorOpen && this.currentCam === 'CAM 3' && sinPresent;
      this.dom.chismiCamPanel.classList.toggle('hidden', !showChismiPanel);
      if (showChismiPanel) {
        var pac = Math.round(sinState.paciencia);
        if (this.dom.chismiPatienceVal) this.dom.chismiPatienceVal.textContent = secsLeft + 's';
        if (this.dom.chismiPatienceFill) {
          this.dom.chismiPatienceFill.style.width = Math.max(0, Math.min(100, sinState.paciencia)) + '%';
          this.dom.chismiPatienceFill.className = 'chismi-fill';
          if (pac < 35) this.dom.chismiPatienceFill.classList.add('crit');
          else if (pac < 68) this.dom.chismiPatienceFill.classList.add('warn');
        }
        if (this.dom.chismiPhaseBadge) {
          this.dom.chismiPhaseBadge.textContent =
            sinState.phase >= 3 ? '¡GOLPEANDO!' : sinState.phase === 2 ? 'IMPACIENTE' : 'TRANQUILO';
          this.dom.chismiPhaseBadge.className = sinState.phase >= 3 ? 'crit' : sinState.phase === 2 ? 'warn' : '';
        }
        if (this.dom.btnChismiGiveChoco) {
          this.dom.btnChismiGiveChoco.disabled = this.chocoStock <= 0;
          this.dom.btnChismiGiveChoco.textContent =
            this.chocoStock > 0
              ? '🍫 Dar tus ' + this.chocoStock + ' chocolates (Se va)'
              : '🍫 Sin chocolates — repón en oficina [R]';
        }
      }
    }

    if (this.dom.kebabCallBanner) {
      this.dom.kebabCallBanner.classList.toggle('hidden', this.state !== STATES.PLAYING || !this.kebabCallActive);
    }

    if (this.dom.breakerBanner) {
      this.dom.breakerBanner.classList.toggle('hidden', this.state !== STATES.PLAYING || !this.breakersTripped);
      if (this.breakersTripped && this.dom.breakerBannerText) {
        this.dom.breakerBannerText.textContent = this.lookingBack
          ? '⚡ PULSA EL INTERRUPTOR EN LA PARED PARA SUBIR LOS PLOMOS'
          : '⚡ ¡SALTARON LOS PLOMOS! Gírate [S] y sube el interruptor';
      }
    }

    if (this.dom.btnTurnAround) {
      var showTurn = this.state === STATES.PLAYING && !this.monitorOpen;
      this.dom.btnTurnAround.classList.toggle('hidden', !showTurn);
      this.dom.btnTurnAround.classList.toggle('alert', this.breakersTripped);
      this.dom.btnTurnAround.classList.toggle('back', this.lookingBack);
      this.dom.btnTurnAround.textContent = this.lookingBack
        ? '↩ Volver al frente [S]'
        : this.breakersTripped
          ? '⚡ Girarse a Plomos [S]'
          : '🔄 Plomos [S]';
    }

    var barEls = this.dom.usageBars.children;
    for (var i = 0; i < barEls.length; i++) {
      var active = i < this.usageBars;
      barEls[i].className = 'bar';
      if (active) {
        barEls[i].classList.add('active');
        if (i <= 1) barEls[i].classList.add('lvl-low');
        else if (i <= 2) barEls[i].classList.add('lvl-mid');
        else if (i <= 3) barEls[i].classList.add('lvl-high');
        else barEls[i].classList.add('lvl-max');
      }
    }

    // Radar IA opcional en minimapa (para pruebas)
    var colorMap = {
      bonnie: '#8e6bff',
      chica: '#ffd447',
      foxy: '#ff5247',
      foxy_run: '#ff1f1f',
      freddy: '#c47b47',
      golden_freddy: '#ffd700',
      sinLlave: '#5ed2ff'
    };
    var cams = window.FNAF.CAMERAS;
    for (var c = 0; c < cams.length; c++) {
      var id = cams[c].id;
      var span = this.radarNodes[id];
      if (!span) continue;
      if (!this.radarEnabled || !this.monitorOpen) {
        span.innerHTML = '';
        continue;
      }
      var list = this.ai.getAnimatronicsAt(id);
      if (list.length === 0) {
        span.innerHTML = '';
      } else {
        var html = '';
        for (var k = 0; k < list.length; k++) {
          var col = colorMap[list[k]] || '#ffffff';
          html += '<span style="color:' + col + '">●</span>';
        }
        span.innerHTML = html;
      }
    }
  };

  GameEngine.prototype._render = function () {
    if (this.state === STATES.MENU) {
      if (this.galleryOpen) {
        this._renderModelsGallery();
        return;
      }
      this.renderer.renderMenuBackground(this.totalTime);
      return;
    }

    if (this.state === STATES.NIGHT_INTRO) {
      if (typeof this.renderer.renderNightIntro === 'function') {
        this.renderer.renderNightIntro();
      } else {
        var ctx = this.canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#000';
          ctx.fillRect(0, 0, this.renderer.width, this.renderer.height);
        }
      }
      return;
    }

    if (this.state === STATES.JUMPSCARE) {
      var progress = 1 - Math.max(0, this.jumpscareTimer) / 1.65;
      this.renderer.renderJumpscare(this.jumpscareBy, progress, this.totalTime);
      return;
    }

    if (this.state === STATES.NIGHT_WIN) {
      this.renderer.renderNightWinBackground(this.totalTime);
      return;
    }

    if (this.state === STATES.GAME_OVER) {
      this.renderer.renderGameOverBackground(this.totalTime);
      return;
    }

    var chocoEffect = 0;
    if (this.chocoEffectTimer > 0) {
      var elapsedFx = CHOCO_EFFECT_DURATION - this.chocoEffectTimer;
      var rampIn = Math.min(1, elapsedFx / 0.28);
      var fadeOut = Math.pow(this.chocoEffectTimer / CHOCO_EFFECT_DURATION, 0.72);
      chocoEffect = rampIn * fadeOut;
    }
    var chocoBurst = this.smokeAnim > 1.25 ? (this.smokeAnim - 1.25) / 0.55 : 0;

    if (this.state === STATES.PLAYING && this.monitorOpen) {
      if (this.dom.cctvDisrupted) {
        this.dom.cctvDisrupted.classList.toggle('hidden', !this.camDisrupted);
      }
      if (this.dom.restockBanner) this.dom.restockBanner.classList.add('hidden');
      if (this.dom.hallucinationFlash) {
        var showCctvParanoia = this.paranoiaFlashTimer > 0;
        this.dom.hallucinationFlash.classList.toggle('hidden', !showCctvParanoia);
        if (showCctvParanoia) {
          this.dom.hallucinationFlash.textContent = this.paranoiaFlashText || 'NO TE DUERMAS';
        }
      }
      this.renderer.renderCameraScene(
        {
          currentCam: this.currentCam,
          camDisrupted: this.camDisrupted,
          camLightOn: this.camLightOn,
          unlockedNight: this.unlockedNight,
          kebabCallActive: this.kebabCallActive,
          awake: this.awake,
          sugar: this.sugar,
          paranoia: this.paranoiaLevel,
          chocoEffect: chocoEffect,
          chocoBurst: chocoBurst
        },
        this.ai,
        this.totalTime
      );
      return;
    }

    if (this.dom.restockBanner) {
      var showRestock = this.state === STATES.PLAYING && this.restocking;
      this.dom.restockBanner.classList.toggle('hidden', !showRestock);
      if (showRestock) {
        var rp = Math.max(0.02, 1 - this.restockTimer / RESTOCK_DURATION);
        var pct = Math.min(100, Math.round(rp * 100));
        if (this.dom.restockText) {
          this.dom.restockText.textContent = 'AGARRANDO CHOCOLATES NUEVOS... ' + pct + '%';
        }
        if (this.dom.restockFill) {
          this.dom.restockFill.style.width = pct + '%';
        }
      }
    }
    if (this.dom.hallucinationFlash) {
      var showGolden = this.state === STATES.PLAYING && this.ai.goldenFreddy.inOffice && Math.random() < 0.24;
      var showParanoia = this.state === STATES.PLAYING && this.paranoiaFlashTimer > 0;
      this.dom.hallucinationFlash.classList.toggle('hidden', !showGolden && !showParanoia);
      if (showGolden) {
        this.dom.hallucinationFlash.textContent = Math.random() < 0.6 ? 'DAME CHOCOLATE' : "IT'S ME";
      } else if (showParanoia) {
        this.dom.hallucinationFlash.textContent = this.paranoiaFlashText || 'NO TE DUERMAS';
      }
    }

    // Oficina (PLAYING sin monitor o POWER_OUTAGE)
    this.renderer.renderOffice(
      {
        mode: this.state,
        panOffset: this.panOffset,
        lookingBack: this.lookingBack,
        breakersTripped: this.breakersTripped,
        kebabCallActive: this.kebabCallActive,
        unlockedNight: this.unlockedNight,
        leftDoorClosed: this.leftDoorClosed,
        rightDoorClosed: this.rightDoorClosed,
        leftDoorAnim: this.leftDoorAnim,
        rightDoorAnim: this.rightDoorAnim,
        leftLightOn: this.leftLightOn,
        rightLightOn: this.rightLightOn,
        jamLeft: this.jamLeft,
        jamRight: this.jamRight,
        bonnieAtDoor: this.ai.bonnie.location === 'LEFT_DOOR',
        chicaAtDoor: this.ai.chica.location === 'RIGHT_DOOR',
        goldenFreddyInOffice: this.ai.goldenFreddy.inOffice,
        awake: this.awake,
        sugar: this.sugar,
        paranoia: this.paranoiaLevel,
        paranoiaPhantom: this.paranoiaPhantomTimer > 0 ? this.paranoiaPhantomSide : null,
        smokeAnim: this.smokeAnim,
        chocoEffect: chocoEffect,
        chocoBurst: chocoBurst,
        chocoStock: this.chocoStock,
        restockProgress: this.restocking ? Math.max(0.02, 1 - this.restockTimer / RESTOCK_DURATION) : 0,
        outageFreddyVisible: this.state === STATES.POWER_OUTAGE && this.outagePhase === 1,
        outageGlow: this.audio.getMusicBoxGlow()
      },
      this.totalTime
    );
  };

  window.FNAF.STATES = STATES;
  window.FNAF.GameEngine = GameEngine;

  window.FNAF.startApp = function () {
    if (window.FNAF.game) return;
    window.FNAF.game = new GameEngine();

    // Registro seguro de Service Worker para PWA (solo en HTTPS o localhost, sin errores en file://)
    var canRegisterSW =
      'serviceWorker' in navigator &&
      (window.location.protocol === 'https:' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1');
    if (canRegisterSW) {
      var hadController = !!navigator.serviceWorker.controller;
      var swReloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (hadController && !swReloaded) {
          swReloaded = true;
          window.location.reload();
        }
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
        if (reg && reg.update) reg.update().catch(function () {});
      }).catch(function () {});
    }
  };

  window.addEventListener('DOMContentLoaded', function () {
    if (window.FNAF.Renderer) {
      window.FNAF.startApp();
    }
  });
})();
