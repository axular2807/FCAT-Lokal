(function () {
  'use strict';

  window.FNAF = window.FNAF || {};

  var CAMERAS = [
    { id: 'CAM 1A', short: '1A', name: 'Zona Sofás', desc: 'Sofás y Tele con la Play' },
    { id: 'CAM 1B', short: '1B', name: 'Barra y Futbolín', desc: 'Zona de Barra y Futbolín' },
    { id: 'CAM 1C', short: '1C', name: 'Rincón VIP', desc: 'Cortina del Rincón VIP' },
    { id: 'CAM 2A', short: '2A', name: 'Pasillo Baños', desc: 'Pasillo Izquierdo (Baños)' },
    { id: 'CAM 2B', short: '2B', name: 'Esq. Nevera', desc: 'Esquina de la Nevera' },
    { id: 'CAM 3', short: '3', name: 'Puerta Entrada', desc: 'Acceso y Puerta Principal' },
    { id: 'CAM 4A', short: '4A', name: 'Pasillo Entrada', desc: 'Pasillo Derecho (Entrada)' },
    { id: 'CAM 4B', short: '4B', name: 'Esq. Altavoz', desc: 'Esquina del Altavoz' }
  ];

  var NIGHT_PRESETS = {
    1: { bonnie: 3, chica: 2, foxy: 1, freddy: 0, golden_freddy: 1, sinLlave: 1 },
    2: { bonnie: 5, chica: 4, foxy: 3, freddy: 1, golden_freddy: 2, sinLlave: 3 },
    3: { bonnie: 7, chica: 6, foxy: 5, freddy: 3, golden_freddy: 3, sinLlave: 5 },
    4: { bonnie: 10, chica: 9, foxy: 7, freddy: 6, golden_freddy: 5, sinLlave: 8 },
    5: { bonnie: 14, chica: 13, foxy: 11, freddy: 10, golden_freddy: 7, sinLlave: 11 }
  };

  function AIManager(audio) {
    this.audio = audio;
    this.levels = { bonnie: 0, chica: 0, foxy: 0, freddy: 0, golden_freddy: 0, sinLlave: 0 };
    this.isCustom = false;
    this.hourBonus = 0;
    this.camDisruptTimer = 0;

    this.reset({ bonnie: 3, chica: 2, foxy: 1, freddy: 0, golden_freddy: 1, sinLlave: 1 }, false);
  }

  AIManager.prototype.reset = function (levels, isCustom) {
    this.levels = {
      bonnie: Math.max(0, Math.min(20, levels.bonnie | 0)),
      chica: Math.max(0, Math.min(20, levels.chica | 0)),
      foxy: Math.max(0, Math.min(20, levels.foxy | 0)),
      freddy: Math.max(0, Math.min(20, levels.freddy | 0)),
      golden_freddy: Math.max(0, Math.min(20, levels.golden_freddy | 0)),
      sinLlave: Math.max(0, Math.min(20, (levels.sinLlave || 0) | 0))
    };
    this.isCustom = !!isCustom;
    this.hourBonus = 0;
    this.camDisruptTimer = 0;
    this.elapsedTime = 0;

    this.bonnie = {
      id: 'bonnie',
      name: 'Andonicat',
      location: 'CAM 1A',
      timer: 0,
      interval: 4.97,
      attackWait: 0,
      inOffice: false
    };

    this.chica = {
      id: 'chica',
      name: 'Joel',
      location: 'CAM 1A',
      timer: 0,
      interval: 4.98,
      attackWait: 0,
      inOffice: false
    };

    this.foxy = {
      id: 'foxy',
      name: 'Navajitas',
      location: 'CAM 1C',
      stage: 0, // 0: cerrada, 1: asomando, 2: fuera, 3: corriendo
      timer: 0,
      interval: 5.01,
      lockTimer: 0,
      running: false,
      runTimer: 0,
      seenRunningIn2A: false,
      hitCount: 0
    };

    this.freddy = {
      id: 'freddy',
      name: 'Rat',
      location: 'CAM 1A',
      timer: 0,
      interval: 5.4,
      moveCooldown: 0,
      inOffice: false,
      attackWait: 0,
      readyToSneak: false
    };

    this.goldenFreddy = {
      id: 'golden_freddy',
      name: 'Axular',
      posterActive: false,
      inOffice: false,
      killTimer: 0
    };

    this.sinLlave = {
      id: 'sinLlave',
      name: 'Chismi',
      location: 'CAM 3',
      paciencia: 100,
      phase: 1,
      yaVoyCooldown: 0,
      voiceTimer: 5.5,
      bangTimer: 2.2,
      bangShakeTimer: 0,
      slitOpenTimer: 0
    };
  };

  AIManager.prototype._effectiveLevel = function (id) {
    var base = this.levels[id] || 0;
    if (base === 0) return 0;
    var bonus = this.noiseAlert ? 2 : 0;
    if (this.isCustom) return Math.min(20, base + bonus);
    return Math.min(20, base + this.hourBonus + bonus);
  };

  AIManager.prototype._rollSuccess = function (effectiveLevel) {
    if (effectiveLevel <= 0) return false;
    var roll = Math.floor(Math.random() * 20) + 1;
    return roll <= effectiveLevel;
  };

  AIManager.prototype.applyHourRamp = function (hourIndex) {
    if (this.isCustom) return;
    // Incremento progresivo a las 2 AM, 3 AM y 4 AM
    if (hourIndex === 2 || hourIndex === 3 || hourIndex === 4) {
      this.hourBonus = Math.min(3, this.hourBonus + 1);
    }
  };

  AIManager.prototype.onMonitorOpened = function (gameState) {
    // Si Golden Freddy estaba en la oficina, subir el monitor lo ahuyenta
    if (this.goldenFreddy.inOffice) {
      this.goldenFreddy.inOffice = false;
      this.goldenFreddy.killTimer = 0;
    }

    // Si Freddy esta en CAM 4B mirando la esquina y el jugador abre otra camara sin cerrar la puerta derecha,
    // tiene una probabilidad escalada a su nivel de IA de colarse en la oficina.
    var freddyLvlOpen = this._effectiveLevel('freddy');
    if (
      this.freddy.location === 'CAM 4B' &&
      !this.freddy.inOffice &&
      gameState.currentCam !== 'CAM 4B' &&
      !gameState.rightDoorClosed &&
      this.freddy.moveCooldown <= 0 &&
      freddyLvlOpen > 0
    ) {
      if (this._rollSuccess(Math.max(1, Math.floor(freddyLvlOpen * 0.5)))) {
        this.freddy.inOffice = true;
        this.freddy.location = 'OFFICE_FREDDY_IN';
        this.freddy.attackWait = 0;
        this.audio.playFreddyLaugh();
      } else {
        this.freddy.moveCooldown = 4.0;
      }
    }
  };

  AIManager.prototype.onMonitorClosed = function (gameState) {
    // Al cerrar el monitor, Foxy recibe un breve bloqueo aleatorio (1-5s)
    if (!this.foxy.running) {
      this.foxy.lockTimer = 1.0 + Math.random() * 4.0;
    }

    // Si el poster de Golden Freddy estaba activo en CAM 2B, aparece en la oficina
    if (this.goldenFreddy.posterActive) {
      this.goldenFreddy.posterActive = false;
      this.goldenFreddy.inOffice = true;
      this.goldenFreddy.killTimer = 3.8;
    }

    // Si Bonnie, Chica o Freddy entraron a la oficina mientras estaba el monitor arriba, atacan al bajarlo
    if (this.bonnie.inOffice) {
      return { jumpscare: 'bonnie' };
    }
    if (this.chica.inOffice) {
      return { jumpscare: 'chica' };
    }
    if (this.freddy.inOffice) {
      return { jumpscare: 'freddy' };
    }
    return null;
  };

  AIManager.prototype.onCameraViewed = function (camId, gameState) {
    // Aparicion rara de Golden Freddy al mirar el poster de CAM 2B
    if (camId === 'CAM 2B' && !this.goldenFreddy.inOffice && !this.goldenFreddy.posterActive) {
      var gfLevel = this._effectiveLevel('golden_freddy');
      if (gfLevel > 0 && Math.random() * 20 < gfLevel * 0.45) {
        this.goldenFreddy.posterActive = true;
        this.audio.playWindowScare();
      }
    }

    // Si el jugador observa CAM 2A mientras Foxy viene corriendo, acelera la llegada con sonido
    if (camId === 'CAM 2A' && this.foxy.running && !this.foxy.seenRunningIn2A) {
      this.foxy.seenRunningIn2A = true;
      this.foxy.runTimer = Math.min(this.foxy.runTimer, 2.2);
      this.audio.playFoxyRun();
    }

    // Si Freddy esta en CAM 4B y el jugador cambia a otra camara con puerta derecha abierta
    var freddyLvlView = this._effectiveLevel('freddy');
    if (
      this.freddy.location === 'CAM 4B' &&
      !this.freddy.inOffice &&
      camId !== 'CAM 4B' &&
      gameState.monitorOpen &&
      !gameState.rightDoorClosed &&
      this.freddy.moveCooldown <= 0 &&
      freddyLvlView > 0
    ) {
      if (this._rollSuccess(Math.max(1, Math.floor(freddyLvlView * 0.5)))) {
        this.freddy.inOffice = true;
        this.freddy.location = 'OFFICE_FREDDY_IN';
        this.freddy.attackWait = 0;
        this.audio.playFreddyLaugh();
      } else {
        this.freddy.moveCooldown = 4.0;
      }
    }
  };

  AIManager.prototype._triggerDisruptIfWatched = function (oldLoc, newLoc, gameState) {
    if (gameState.monitorOpen && (gameState.currentCam === oldLoc || gameState.currentCam === newLoc)) {
      this.camDisruptTimer = 1.4;
    }
  };

  AIManager.prototype.update = function (dt, gameState) {
    this.noiseAlert = !!(gameState && gameState.noiseAlert);
    var aiDt = dt;
    if (gameState && gameState.breakersTripped) {
      aiDt = dt * 0.45;
    } else if (this.noiseAlert) {
      aiDt = dt * 1.42;
    }
    this.elapsedTime += aiDt;
    if (this.camDisruptTimer > 0) {
      this.camDisruptTimer = Math.max(0, this.camDisruptTimer - dt);
    }

    var result = {
      jumpscare: null,
      jamLeft: false,
      jamRight: false,
      powerDrainPenalty: 0,
      awakeDrainPenalty: 0,
      camDisrupted: this.camDisruptTimer > 0,
      bonnieEnteredDoor: false,
      chicaEnteredDoor: false
    };

    // 1. BONNIE (Lado Izquierdo)
    this._updateBonnie(aiDt, gameState, result);
    if (result.jumpscare) return result;

    // 2. CHICA (Lado Derecho)
    this._updateChica(aiDt, gameState, result);
    if (result.jumpscare) return result;

    // 3. FOXY (CAM 1C -> CAM 2A -> Puerta Izquierda)
    this._updateFoxy(aiDt, gameState, result);
    if (result.jumpscare) return result;

    // 4. FREDDY (Lado Derecho, congelado si se le observa)
    this._updateFreddy(aiDt, gameState, result);
    if (result.jumpscare) return result;

    // 5. GOLDEN FREDDY (En oficina hasta que se vuelva a subir el monitor)
    if (this.goldenFreddy.inOffice && !gameState.monitorOpen) {
      this.goldenFreddy.killTimer -= dt;
      if (this.goldenFreddy.killTimer <= 0) {
        result.jumpscare = 'golden_freddy';
        return result;
      }
    }

    // 6. CHISMI / EL SIN LLAVE (detras de la persiana de CAM 4A)
    this._updateSinLlave(aiDt, gameState, result);
    if (result.jumpscare) return result;

    result.camDisrupted = this.camDisruptTimer > 0;
    return result;
  };

  AIManager.prototype._updateSinLlave = function (dt, gameState, result) {
    var s = this.sinLlave;
    if (s.yaVoyCooldown > 0) s.yaVoyCooldown = Math.max(0, s.yaVoyCooldown - dt);
    if (s.bangShakeTimer > 0) s.bangShakeTimer = Math.max(0, s.bangShakeTimer - dt);
    if (s.slitOpenTimer > 0) s.slitOpenTimer = Math.max(0, s.slitOpenTimer - dt);

    var lvl = this._effectiveLevel('sinLlave');
    if (lvl <= 0) {
      s.paciencia = 100;
      s.phase = 1;
      return;
    }

    s.paciencia = Math.max(0, s.paciencia - (0.48 + lvl * 0.14) * dt);

    if (s.paciencia <= 0) {
      s.phase = 4;
      this.audio.playChismiBreach();
      result.jumpscare = 'sinLlave';
      return;
    }

    if (s.paciencia < 40) {
      s.phase = 3;
      s.bangTimer -= dt;
      if (s.bangTimer <= 0) {
        var intensity = Math.max(0.15, Math.min(1, (40 - s.paciencia) / 40));
        this.audio.playChismiBang(intensity);
        s.bangShakeTimer = 0.28;
        result.awakeDrainPenalty += 2.2;
        s.bangTimer = Math.max(1.05, 3.1 - intensity * 1.95);
      }
    } else if (s.paciencia < 70) {
      s.phase = 2;
      s.voiceTimer -= dt;
      if (s.voiceTimer <= 0) {
        this.audio.playChismiVoice();
        s.voiceTimer = 5.5 + Math.random() * 4.5;
      }
    } else {
      s.phase = 1;
    }
  };

  AIManager.prototype.sinLlaveSayYaVoy = function () {
    if (this._effectiveLevel('sinLlave') <= 0 || this.sinLlave.yaVoyCooldown > 0) {
      return { ok: false };
    }
    this.sinLlave.paciencia = Math.min(100, this.sinLlave.paciencia + 25);
    this.sinLlave.phase = this.sinLlave.paciencia < 40 ? 3 : this.sinLlave.paciencia < 70 ? 2 : 1;
    this.sinLlave.yaVoyCooldown = 5.0;
    this.audio.playChismiYaVoy();
    return { ok: true, powerCost: 1.0 };
  };

  AIManager.prototype.sinLlaveOpenSlit = function (gameState) {
    if (this._effectiveLevel('sinLlave') <= 0) {
      return { ok: false };
    }
    this.sinLlave.paciencia = 100;
    this.sinLlave.phase = 1;
    this.sinLlave.slitOpenTimer = 1.6;
    this.audio.playChismiSlit();

    var chicaEnteredDoor = false;
    var triggeredAlert = false;

    if (this.chica.location === 'CAM 3') {
      this.chica.location = 'CAM 4A';
      this.audio.playFootsteps(0.55, 0.14);
      triggeredAlert = true;
    } else if (this.chica.location === 'CAM 4A') {
      this.chica.location = 'CAM 4B';
      this.audio.playFootsteps(0.65, 0.16);
      triggeredAlert = true;
    } else if (this.chica.location === 'CAM 4B') {
      this.chica.location = 'RIGHT_DOOR';
      this.audio.playFootsteps(0.75, 0.22);
      chicaEnteredDoor = true;
      triggeredAlert = true;
    }

    if (this.freddy.location === 'CAM 3') {
      this.freddy.location = 'CAM 4A';
      this.audio.playFreddyLaugh();
      triggeredAlert = true;
    } else if (this.freddy.location === 'CAM 4A') {
      this.freddy.location = 'CAM 4B';
      this.audio.playFreddyLaugh();
      triggeredAlert = true;
    } else if (this.freddy.location === 'CAM 4B' && !this.freddy.inOffice) {
      if (gameState && !gameState.rightDoorClosed) {
        this.freddy.inOffice = true;
        this.freddy.location = 'OFFICE_FREDDY_IN';
        this.freddy.attackWait = 0;
      }
      this.audio.playFreddyLaugh();
      triggeredAlert = true;
    }

    return { ok: true, chicaEnteredDoor: chicaEnteredDoor, triggeredAlert: triggeredAlert };
  };

  AIManager.prototype._updateBonnie = function (dt, gameState, result) {
    var b = this.bonnie;
    if (b.inOffice) {
      result.jamLeft = true;
      b.attackWait += dt;
      // Si el jugador no sube/baja monitor, ataca tras 6-7s dentro
      if (!gameState.monitorOpen && b.attackWait > 6.5) {
        result.jumpscare = 'bonnie';
      }
      return;
    }

    b.timer += dt;
    if (b.timer < b.interval) return;
    b.timer -= b.interval;

    if (!this._rollSuccess(this._effectiveLevel('bonnie'))) return;

    var oldLoc = b.location;
    if (b.location === 'CAM 1A') {
      b.location = 'CAM 1B';
    } else if (b.location === 'CAM 1B') {
      b.location = Math.random() < 0.72 ? 'CAM 2A' : 'CAM 2B';
    } else if (b.location === 'CAM 2A') {
      b.location = Math.random() < 0.78 ? 'CAM 2B' : 'CAM 1B';
    } else if (b.location === 'CAM 2B') {
      b.location = 'LEFT_DOOR';
      result.bonnieEnteredDoor = true;
    } else if (b.location === 'LEFT_DOOR') {
      if (gameState.leftDoorClosed) {
        b.location = 'CAM 1B';
        this.audio.playFootsteps(-0.7, 0.16);
      } else {
        b.inOffice = true;
        b.location = 'OFFICE_LEFT_IN';
        b.attackWait = 0;
        result.jamLeft = true;
        this.audio.playFootsteps(-0.9, 0.3);
        if (!gameState.monitorOpen) {
          // Da un breve momento de tension con los botones bloqueados antes del jumpscare
          b.attackWait = 4.2;
        }
      }
    }

    if (oldLoc !== b.location) {
      this._triggerDisruptIfWatched(oldLoc, b.location, gameState);
      if (b.location === 'CAM 2A' || b.location === 'CAM 2B' || b.location === 'LEFT_DOOR') {
        this.audio.playFootsteps(-0.65, 0.14);
      }
    }
  };

  AIManager.prototype._updateChica = function (dt, gameState, result) {
    var c = this.chica;
    if (c.inOffice) {
      result.jamRight = true;
      c.attackWait += dt;
      if (!gameState.monitorOpen && c.attackWait > 6.5) {
        result.jumpscare = 'chica';
      }
      return;
    }

    c.timer += dt;
    if (c.timer < c.interval) return;
    c.timer -= c.interval;

    if (!this._rollSuccess(this._effectiveLevel('chica'))) return;

    var oldLoc = c.location;
    if (c.location === 'CAM 1A') {
      c.location = 'CAM 1B';
    } else if (c.location === 'CAM 1B') {
      c.location = Math.random() < 0.75 ? 'CAM 3' : 'CAM 4A';
    } else if (c.location === 'CAM 3') {
      c.location = Math.random() < 0.80 ? 'CAM 4A' : 'CAM 1B';
    } else if (c.location === 'CAM 4A') {
      c.location = Math.random() < 0.78 ? 'CAM 4B' : 'CAM 3';
    } else if (c.location === 'CAM 4B') {
      c.location = 'RIGHT_DOOR';
      result.chicaEnteredDoor = true;
    } else if (c.location === 'RIGHT_DOOR') {
      if (gameState.rightDoorClosed) {
        c.location = 'CAM 1B';
        this.audio.playFootsteps(0.7, 0.16);
      } else {
        c.inOffice = true;
        c.location = 'OFFICE_RIGHT_IN';
        c.attackWait = 0;
        result.jamRight = true;
        this.audio.playFootsteps(0.9, 0.3);
        if (!gameState.monitorOpen) {
          c.attackWait = 4.2;
        }
      }
    }

    if (oldLoc !== c.location) {
      this._triggerDisruptIfWatched(oldLoc, c.location, gameState);
      if (c.location === 'CAM 3' || c.location === 'CAM 4A' || c.location === 'CAM 4B' || c.location === 'RIGHT_DOOR') {
        this.audio.playFootsteps(0.65, 0.14);
      }
    }
  };

  AIManager.prototype._updateFoxy = function (dt, gameState, result) {
    var f = this.foxy;

    if (f.running) {
      f.runTimer -= dt;
      if (f.runTimer <= 0) {
        if (gameState.leftDoorClosed) {
          // Golpea la puerta cerrada y resta bateria
          f.hitCount += 1;
          result.powerDrainPenalty = 1 + 5 * (f.hitCount - 1);
          this.audio.playDoorBang();

          f.running = false;
          f.seenRunningIn2A = false;
          f.location = 'CAM 1C';
          f.stage = Math.random() < 0.5 ? 0 : 1;
          f.timer = 0;
          this._triggerDisruptIfWatched('CAM 2A', 'CAM 1C', gameState);
        } else {
          // Puerta abierta: mata al jugador
          result.jumpscare = 'foxy';
        }
      }
      return;
    }

    if (f.lockTimer > 0) {
      f.lockTimer = Math.max(0, f.lockTimer - dt);
    }

    f.timer += dt;
    if (f.timer < f.interval) return;
    f.timer -= f.interval;

    // Foxy no avanza mientras el monitor esta abierto o en el periodo de bloqueo reciente
    if (gameState.monitorOpen || f.lockTimer > 0) return;

    if (!this._rollSuccess(this._effectiveLevel('foxy'))) return;

    f.stage += 1;
    if (f.stage >= 3) {
      // Sale corriendo de la Ensenada Pirata
      f.stage = 3;
      f.running = true;
      f.seenRunningIn2A = false;
      f.runTimer = 15.0; // Si el jugador mira CAM 2A baja a ~2.2s
      f.location = 'CAM 2A_RUN';
      this._triggerDisruptIfWatched('CAM 1C', 'CAM 2A', gameState);
    }
  };

  AIManager.prototype._updateFreddy = function (dt, gameState, result) {
    var fr = this.freddy;

    if (fr.inOffice) {
      fr.attackWait += dt;
      if (!gameState.monitorOpen && fr.attackWait > 3.2) {
        result.jumpscare = 'freddy';
      }
      return;
    }

    // Regla principal de Freddy: NUNCA se mueve si el jugador lo esta mirando directamente en la camara
    var beingWatched = gameState.monitorOpen && gameState.currentCam === fr.location;
    if (beingWatched) {
      fr.moveCooldown = Math.max(fr.moveCooldown, 2.5);
      return;
    }

    if (fr.moveCooldown > 0) {
      fr.moveCooldown = Math.max(0, fr.moveCooldown - dt);
      return;
    }

    fr.timer += dt;
    if (fr.timer < fr.interval) return;
    fr.timer -= fr.interval;

    if (!this._rollSuccess(this._effectiveLevel('freddy'))) return;

    // En CAM 1A espera a que Bonnie y Chica hayan salido (o si ambos tienen IA 0 o pasaron 20s)
    if (fr.location === 'CAM 1A') {
      var othersOffStage =
        (this.bonnie.location !== 'CAM 1A' || this._effectiveLevel('bonnie') === 0) &&
        (this.chica.location !== 'CAM 1A' || this._effectiveLevel('chica') === 0);
      if (!othersOffStage && this.elapsedTime < 20) {
        return;
      }
    }

    var oldLoc = fr.location;
    if (fr.location === 'CAM 1A') {
      fr.location = 'CAM 1B';
    } else if (fr.location === 'CAM 1B') {
      fr.location = 'CAM 3';
    } else if (fr.location === 'CAM 3') {
      fr.location = 'CAM 4A';
    } else if (fr.location === 'CAM 4A') {
      fr.location = 'CAM 4B';
    } else if (fr.location === 'CAM 4B') {
      // Desde CAM 4B solo entra si el jugador sube el monitor en otra camara con puerta derecha abierta
      if (gameState.monitorOpen && gameState.currentCam !== 'CAM 4B' && !gameState.rightDoorClosed) {
        fr.inOffice = true;
        fr.location = 'OFFICE_FREDDY_IN';
        fr.attackWait = 0;
        this.audio.playFreddyLaugh();
      } else if (gameState.rightDoorClosed && Math.random() < 0.5) {
        // Si la puerta derecha esta cerrada durante su intento, retrocede a CAM 4A
        fr.location = 'CAM 4A';
      }
    }

    if (oldLoc !== fr.location) {
      var lvl = this._effectiveLevel('freddy');
      fr.moveCooldown = Math.max(4.5, 16.0 - lvl * 0.6);
      this._triggerDisruptIfWatched(oldLoc, fr.location, gameState);
      this.audio.playFreddyLaugh();
    }
  };

  AIManager.prototype.getAnimatronicsAt = function (camId) {
    var list = [];
    if (this.freddy.location === camId) list.push('freddy');
    if (this.bonnie.location === camId) list.push('bonnie');
    if (this.chica.location === camId) list.push('chica');
    if (camId === 'CAM 1C' && !this.foxy.running) {
      list.push('foxy');
    } else if (camId === 'CAM 2A' && this.foxy.running) {
      list.push('foxy_run');
    }
    if (camId === 'CAM 2B' && this.goldenFreddy.posterActive) {
      list.push('golden_freddy');
    }
    if (camId === 'CAM 3' && this._effectiveLevel('sinLlave') > 0) {
      list.push('sinLlave');
    }
    return list;
  };

  AIManager.prototype.getDebugSummary = function () {
    return {
      bonnie: this.bonnie.location,
      chica: this.chica.location,
      foxy: this.foxy.running ? 'CORRIENDO (CAM 2A)' : 'CAM 1C [Fase ' + this.foxy.stage + '/3]',
      freddy: this.freddy.location,
      sinLlave: 'CAM 3 [' + Math.round(this.sinLlave.paciencia) + '% · Fase ' + this.sinLlave.phase + ']',
      golden_freddy: this.goldenFreddy.inOffice
        ? 'OFICINA'
        : this.goldenFreddy.posterActive
        ? 'POSTER CAM 2B'
        : 'INACTIVO'
    };
  };

  window.FNAF.CAMERAS = CAMERAS;
  window.FNAF.NIGHT_PRESETS = NIGHT_PRESETS;
  window.FNAF.AIManager = AIManager;
})();
