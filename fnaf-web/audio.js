(function () {
  'use strict';

  window.FNAF = window.FNAF || {};

  // Motivo de Toreador March (caja de musica de Freddy) en Hz y duraciones en beats
  var TOREADOR_NOTES = [
    [392.0, 0.5], [440.0, 0.5], [392.0, 0.5], [329.63, 0.5],
    [293.66, 0.5], [329.63, 0.5], [392.0, 1.0],
    [392.0, 0.5], [440.0, 0.5], [392.0, 0.5], [329.63, 0.5],
    [293.66, 1.0], [293.66, 1.0],
    [293.66, 0.5], [329.63, 0.5], [349.23, 0.5], [392.0, 0.5],
    [440.0, 0.5], [392.0, 0.5], [349.23, 0.5], [329.63, 0.5],
    [293.66, 1.0], [246.94, 1.0], [196.0, 1.5], [0, 0.5]
  ];

  function AudioEngine() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.noiseBuffer = null;
    this.muted = false;

    // Loops activos
    this.ambientNodes = null;
    this.lightNodes = null;
    this.staticNodes = null;
    this.phoneRingActive = false;
    this.phoneRingTimer = null;

    // Caja de musica
    this.musicBoxTimer = null;
    this.musicBoxActive = false;
    this.musicBoxIndex = 0;
    this.musicBoxGlow = 0;
    this.musicBoxLastNoteTime = 0;
    this._iosUnlocked = false;
  }

  AudioEngine.prototype._unlockIOS = function () {
    if (!this.ctx || this._iosUnlocked) return;
    try {
      var buf = this.ctx.createBuffer(1, 1, 22050);
      var src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.ctx.destination);
      src.start(0);
      this._iosUnlocked = true;
    } catch (e) {}
  };

  AudioEngine.prototype.init = function () {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        this.ctx.resume().catch(function () {});
      }
      this._unlockIOS();
      return true;
    }

    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return false;
    }

    try {
      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.005;
      this.compressor.release.value = 0.2;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this._createNoiseBuffer(2.0);
      this._unlockIOS();
      return true;
    } catch (e) {
      this.ctx = null;
      return false;
    }
  };

  AudioEngine.prototype._createNoiseBuffer = function (seconds) {
    var length = Math.floor(this.ctx.sampleRate * seconds);
    var buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  };

  AudioEngine.prototype._createDistortionCurve = function (amount) {
    var n = 256;
    var curve = new Float32Array(n);
    var deg = Math.PI / 180;
    for (var i = 0; i < n; i++) {
      var x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  };

  AudioEngine.prototype.toggleMute = function () {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.03);
    }
    return this.muted;
  };

  AudioEngine.prototype.isMuted = function () {
    return this.muted;
  };

  // --- LOOPS CONTINUOS ---

  AudioEngine.prototype.startAmbient = function () {
    if (!this.init() || this.ambientNodes) return;
    var now = this.ctx.currentTime;

    // Zumbido electrico base (55Hz + 110Hz)
    var humOsc1 = this.ctx.createOscillator();
    humOsc1.type = 'sawtooth';
    humOsc1.frequency.value = 55;

    var humOsc2 = this.ctx.createOscillator();
    humOsc2.type = 'sine';
    humOsc2.frequency.value = 110;

    var humFilter = this.ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 180;

    var humGain = this.ctx.createGain();
    humGain.gain.setValueAtTime(0.001, now);
    humGain.gain.linearRampToValueAtTime(0.075, now + 0.6);

    humOsc1.connect(humFilter);
    humOsc2.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(this.compressor);

    // Ventilador de escritorio (ruido filtrado suave con leve LFO)
    var fanNoise = this.ctx.createBufferSource();
    fanNoise.buffer = this.noiseBuffer;
    fanNoise.loop = true;

    var fanFilter = this.ctx.createBiquadFilter();
    fanFilter.type = 'bandpass';
    fanFilter.frequency.value = 260;
    fanFilter.Q.value = 1.4;

    var fanLfo = this.ctx.createOscillator();
    fanLfo.frequency.value = 6.5;
    var fanLfoGain = this.ctx.createGain();
    fanLfoGain.gain.value = 30;
    fanLfo.connect(fanLfoGain);
    fanLfoGain.connect(fanFilter.frequency);

    var fanGain = this.ctx.createGain();
    fanGain.gain.setValueAtTime(0.001, now);
    fanGain.gain.linearRampToValueAtTime(0.06, now + 0.6);

    fanNoise.connect(fanFilter);
    fanFilter.connect(fanGain);
    fanGain.connect(this.compressor);

    humOsc1.start(now);
    humOsc2.start(now);
    fanNoise.start(now);
    fanLfo.start(now);

    this.ambientNodes = {
      humOsc1: humOsc1,
      humOsc2: humOsc2,
      fanNoise: fanNoise,
      fanLfo: fanLfo,
      humGain: humGain,
      fanGain: fanGain
    };
  };

  AudioEngine.prototype.setAmbientDuck = function (ducked) {
    if (!this.ctx || !this.ambientNodes) return;
    var now = this.ctx.currentTime;
    this.ambientNodes.fanGain.gain.setTargetAtTime(ducked ? 0.02 : 0.06, now, 0.08);
    this.ambientNodes.humGain.gain.setTargetAtTime(ducked ? 0.035 : 0.075, now, 0.08);
  };

  AudioEngine.prototype.stopAmbient = function () {
    if (!this.ambientNodes) return;
    var n = this.ambientNodes;
    try {
      n.humOsc1.stop();
      n.humOsc2.stop();
      n.fanNoise.stop();
      n.fanLfo.stop();
    } catch (e) {}
    this.ambientNodes = null;
  };

  AudioEngine.prototype.setLightHum = function (active) {
    if (!this.ctx) return;
    if (active && !this.lightNodes) {
      var now = this.ctx.currentTime;
      var osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 60;

      var oscHarm = this.ctx.createOscillator();
      oscHarm.type = 'square';
      oscHarm.frequency.value = 120;

      var filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 2.0;

      // Chisporroteo electrico mediante ruido modulado
      var crackle = this.ctx.createBufferSource();
      crackle.buffer = this.noiseBuffer;
      crackle.loop = true;

      var crackleFilter = this.ctx.createBiquadFilter();
      crackleFilter.type = 'highpass';
      crackleFilter.frequency.value = 2200;

      var crackleLfo = this.ctx.createOscillator();
      crackleLfo.type = 'square';
      crackleLfo.frequency.value = 17;
      var crackleLfoGain = this.ctx.createGain();
      crackleLfoGain.gain.value = 0.018;

      var crackleGain = this.ctx.createGain();
      crackleGain.gain.value = 0.012;
      crackleLfo.connect(crackleLfoGain);
      crackleLfoGain.connect(crackleGain.gain);

      var humGain = this.ctx.createGain();
      humGain.gain.setValueAtTime(0.001, now);
      humGain.gain.linearRampToValueAtTime(0.085, now + 0.04);

      osc.connect(filter);
      oscHarm.connect(filter);
      filter.connect(humGain);
      humGain.connect(this.compressor);

      crackle.connect(crackleFilter);
      crackleFilter.connect(crackleGain);
      crackleGain.connect(this.compressor);

      osc.start(now);
      oscHarm.start(now);
      crackle.start(now);
      crackleLfo.start(now);

      this.lightNodes = {
        osc: osc,
        oscHarm: oscHarm,
        crackle: crackle,
        crackleLfo: crackleLfo
      };
    } else if (!active && this.lightNodes) {
      var l = this.lightNodes;
      try {
        l.osc.stop();
        l.oscHarm.stop();
        l.crackle.stop();
        l.crackleLfo.stop();
      } catch (e) {}
      this.lightNodes = null;
    }
  };

  AudioEngine.prototype.setCameraStatic = function (active) {
    if (!this.ctx) return;
    if (active && !this.staticNodes) {
      var now = this.ctx.currentTime;
      var noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      noise.loop = true;

      var bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;
      bp.Q.value = 0.8;

      var gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.05);

      noise.connect(bp);
      bp.connect(gain);
      gain.connect(this.compressor);

      noise.start(now);
      this.staticNodes = { noise: noise };
    } else if (!active && this.staticNodes) {
      try {
        this.staticNodes.noise.stop();
      } catch (e) {}
      this.staticNodes = null;
    }
  };

  AudioEngine.prototype.startMusicBox = function () {
    if (!this.init() || this.musicBoxActive) return;
    this.musicBoxActive = true;
    this.musicBoxIndex = 0;
    this.musicBoxGlow = 1;
    var self = this;

    function scheduleNext() {
      if (!self.musicBoxActive || !self.ctx) return;
      var item = TOREADOR_NOTES[self.musicBoxIndex % TOREADOR_NOTES.length];
      var freq = item[0];
      var beats = item[1];
      var beatMs = 310;
      var durSec = (beats * beatMs) / 1000;

      if (freq > 0) {
        self._playMusicBoxNote(freq, durSec * 1.35);
        self.musicBoxGlow = 1.0;
        self.musicBoxLastNoteTime = performance.now();
      }

      self.musicBoxIndex++;
      self.musicBoxTimer = window.setTimeout(scheduleNext, beats * beatMs);
    }

    scheduleNext();
  };

  AudioEngine.prototype._playMusicBoxNote = function (freq, dur) {
    if (!this.ctx) return;
    var now = this.ctx.currentTime;

    var osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    var osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.004, now);

    var gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    var g2 = this.ctx.createGain();
    g2.gain.value = 0.35;

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(this.compressor);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
  };

  AudioEngine.prototype.getMusicBoxGlow = function () {
    if (!this.musicBoxActive) return 0;
    var elapsed = (performance.now() - this.musicBoxLastNoteTime) / 280;
    var decay = Math.max(0, 1 - elapsed);
    return Math.min(1, decay * 0.85 + 0.15 * Math.sin(performance.now() * 0.025) * 0.5 + 0.1);
  };

  AudioEngine.prototype.stopMusicBox = function () {
    this.musicBoxActive = false;
    this.musicBoxGlow = 0;
    if (this.musicBoxTimer !== null) {
      window.clearTimeout(this.musicBoxTimer);
      this.musicBoxTimer = null;
    }
  };

  AudioEngine.prototype.stopAllLoops = function () {
    this.stopAmbient();
    this.setLightHum(false);
    this.setCameraStatic(false);
    this.stopMusicBox();
    this.stopPhoneRing();
  };

  // --- EFECTOS PUNTUALES (ONE-SHOTS) ---

  AudioEngine.prototype.playDoorSlam = function (closing) {
    if (!this.init()) return;
    var now = this.ctx.currentTime;

    // Golpe grave de impacto metalico
    var thud = this.ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(closing ? 135 : 105, now);
    thud.frequency.exponentialRampToValueAtTime(32, now + 0.18);

    var thudGain = this.ctx.createGain();
    thudGain.gain.setValueAtTime(0.45, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    thud.connect(thudGain);
    thudGain.connect(this.compressor);

    // Resonancia metalica
    var metal = this.ctx.createBufferSource();
    metal.buffer = this.noiseBuffer;

    var bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(closing ? 520 : 680, now);
    bp.Q.value = 4.5;

    var metalGain = this.ctx.createGain();
    metalGain.gain.setValueAtTime(0.28, now);
    metalGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    metal.connect(bp);
    bp.connect(metalGain);
    metalGain.connect(this.compressor);

    thud.start(now);
    thud.stop(now + 0.23);
    metal.start(now);
    metal.stop(now + 0.25);
  };

  AudioEngine.prototype.playLightSwitch = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;

    var osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(350, now + 0.035);

    var gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.045);
  };

  AudioEngine.prototype.playButtonError = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;

    var osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.setValueAtTime(78, now + 0.06);

    var filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 350;

    var gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.15);
  };

  AudioEngine.prototype.playMonitorToggle = function (opening) {
    if (!this.init()) return;
    var now = this.ctx.currentTime;

    // Servo/deslizamiento plastico
    var noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    var bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(opening ? 450 : 950, now);
    bp.frequency.exponentialRampToValueAtTime(opening ? 1300 : 380, now + 0.13);
    bp.Q.value = 2.0;

    var nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.16, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.compressor);
    noise.start(now);
    noise.stop(now + 0.16);

    // Pitido CRT breve
    var osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(opening ? 880 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(opening ? 1760 : 280, now + 0.09);

    var gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.11);
  };

  AudioEngine.prototype.playCamSwitchBlip = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;

    var noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    var hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 2400;
    var nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.15, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(this.compressor);
    noise.start(now);
    noise.stop(now + 0.08);

    var blip = this.ctx.createOscillator();
    blip.type = 'square';
    blip.frequency.setValueAtTime(1040, now);
    var bGain = this.ctx.createGain();
    bGain.gain.setValueAtTime(0.06, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    blip.connect(bGain);
    bGain.connect(this.compressor);
    blip.start(now);
    blip.stop(now + 0.055);
  };

  AudioEngine.prototype.playFootsteps = function (pan, volume) {
    if (!this.init()) return;
    var now = this.ctx.currentTime;
    var vol = typeof volume === 'number' ? volume : 0.22;
    var panVal = Math.max(-1, Math.min(1, pan || 0));
    var steps = 3;

    for (var i = 0; i < steps; i++) {
      var t = now + i * 0.22;
      var osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(88 - i * 4, t);
      osc.frequency.exponentialRampToValueAtTime(30, t + 0.14);

      var gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol * (0.7 + i * 0.15), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      if (this.ctx.createStereoPanner) {
        var panner = this.ctx.createStereoPanner();
        panner.pan.value = panVal;
        osc.connect(gain);
        gain.connect(panner);
        panner.connect(this.compressor);
      } else {
        osc.connect(gain);
        gain.connect(this.compressor);
      }

      osc.start(t);
      osc.stop(t + 0.17);
    }
  };

  AudioEngine.prototype.playFoxyRun = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;
    var count = 7;

    for (var i = 0; i < count; i++) {
      var t = now + i * 0.135;
      var osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(115 + i * 6, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.09);

      var gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.16 + i * 0.04, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

      if (this.ctx.createStereoPanner) {
        var panner = this.ctx.createStereoPanner();
        panner.pan.value = -0.35 - (i / count) * 0.55;
        osc.connect(gain);
        gain.connect(panner);
        panner.connect(this.compressor);
      } else {
        osc.connect(gain);
        gain.connect(this.compressor);
      }

      osc.start(t);
      osc.stop(t + 0.11);
    }
  };

  AudioEngine.prototype.playDoorBang = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;
    var hits = [0, 0.18, 0.36, 0.57];

    for (var i = 0; i < hits.length; i++) {
      var t = now + hits[i];
      var thud = this.ctx.createOscillator();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(160, t);
      thud.frequency.exponentialRampToValueAtTime(34, t + 0.14);

      var tGain = this.ctx.createGain();
      tGain.gain.setValueAtTime(0.55 - i * 0.06, t);
      tGain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      var clang = this.ctx.createBufferSource();
      clang.buffer = this.noiseBuffer;
      var bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 480;
      bp.Q.value = 5.0;
      var cGain = this.ctx.createGain();
      cGain.gain.setValueAtTime(0.32, t);
      cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

      if (this.ctx.createStereoPanner) {
        var pan = this.ctx.createStereoPanner();
        pan.pan.value = -0.82;
        thud.connect(tGain);
        tGain.connect(pan);
        clang.connect(bp);
        bp.connect(cGain);
        cGain.connect(pan);
        pan.connect(this.compressor);
      } else {
        thud.connect(tGain);
        tGain.connect(this.compressor);
        clang.connect(bp);
        bp.connect(cGain);
        cGain.connect(this.compressor);
      }

      thud.start(t);
      thud.stop(t + 0.17);
      clang.start(t);
      clang.stop(t + 0.16);
    }
  };

  AudioEngine.prototype.playFreddyLaugh = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;
    var pulses = [0, 0.24, 0.48, 0.74];

    for (var i = 0; i < pulses.length; i++) {
      var t = now + pulses[i];
      var baseFreq = 112 - i * 8;

      var carrier = this.ctx.createOscillator();
      carrier.type = 'sawtooth';
      carrier.frequency.setValueAtTime(baseFreq, t);
      carrier.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, t + 0.18);

      var mod = this.ctx.createOscillator();
      mod.type = 'sine';
      mod.frequency.value = 28;
      var modGain = this.ctx.createGain();
      modGain.gain.value = 24;
      mod.connect(modGain);
      modGain.connect(carrier.frequency);

      var lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;

      var gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.24 - i * 0.03, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.21);

      carrier.connect(lp);
      lp.connect(gain);
      gain.connect(this.compressor);

      carrier.start(t);
      mod.start(t);
      carrier.stop(t + 0.22);
      mod.stop(t + 0.22);
    }
  };

  AudioEngine.prototype.playWindowScare = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;
    var freqs = [220, 233.08, 311.13, 622.25];

    for (var i = 0; i < freqs.length; i++) {
      var osc = this.ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freqs[i], now);

      var gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.connect(gain);
      gain.connect(this.compressor);
      osc.start(now);
      osc.stop(now + 0.46);
    }
  };

  AudioEngine.prototype.playNoseHonk = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;

    var osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.13);

    var gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.16);
  };

  AudioEngine.prototype.playPowerDown = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;

    var osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 1.45);

    var lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1200, now);
    lp.frequency.exponentialRampToValueAtTime(90, now + 1.45);

    var gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 1.52);
  };

  AudioEngine.prototype.playJumpscare = function (animatronicId) {
    if (!this.init()) return;
    var now = this.ctx.currentTime;
    var dur = 1.65;

    var basePitch = 520;
    if (animatronicId === 'golden_freddy') basePitch = 270;
    else if (animatronicId === 'freddy') basePitch = 410;
    else if (animatronicId === 'foxy') basePitch = 620;
    else if (animatronicId === 'chica') basePitch = 560;

    // Shaper distorsionado
    var shaper = this.ctx.createWaveShaper();
    shaper.curve = this._createDistortionCurve(85);
    shaper.oversample = '2x';

    var masterScare = this.ctx.createGain();
    masterScare.gain.setValueAtTime(0.01, now);
    masterScare.gain.linearRampToValueAtTime(0.7, now + 0.03);
    masterScare.gain.setValueAtTime(0.65, now + dur * 0.72);
    masterScare.gain.exponentialRampToValueAtTime(0.001, now + dur);

    shaper.connect(masterScare);
    masterScare.connect(this.compressor);

    // Capa 1 y 2: dientes de sierra disonantes con FM rapida
    var ratios = [1, 1.13, 1.49];
    for (var i = 0; i < ratios.length; i++) {
      var osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(basePitch * ratios[i], now);
      osc.frequency.linearRampToValueAtTime(basePitch * ratios[i] * 0.86, now + dur);

      var fm = this.ctx.createOscillator();
      fm.type = 'square';
      fm.frequency.value = 42 + i * 19;
      var fmGain = this.ctx.createGain();
      fmGain.gain.value = 140;
      fm.connect(fmGain);
      fmGain.connect(osc.frequency);

      var g = this.ctx.createGain();
      g.gain.value = 0.34;

      osc.connect(g);
      g.connect(shaper);

      osc.start(now);
      fm.start(now);
      osc.stop(now + dur + 0.02);
      fm.stop(now + dur + 0.02);
    }

    // Capa 3: ruido agudo resonante (chillido mecanico)
    var noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    var bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, now);
    bp.frequency.linearRampToValueAtTime(920, now + dur);
    bp.Q.value = 3.2;

    var nGain = this.ctx.createGain();
    nGain.gain.value = 0.85;
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(shaper);
    noise.start(now);
    noise.stop(now + dur + 0.02);

    // Capa 4: sub-rugido grave
    var roar = this.ctx.createOscillator();
    roar.type = 'sawtooth';
    roar.frequency.setValueAtTime(95, now);
    roar.frequency.exponentialRampToValueAtTime(48, now + dur);
    var rGain = this.ctx.createGain();
    rGain.gain.value = 0.45;
    roar.connect(rGain);
    rGain.connect(this.compressor);
    roar.start(now);
    roar.stop(now + dur + 0.02);
  };

  AudioEngine.prototype.playSixAMChime = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;
    var chimeNotes = [523.25, 659.25, 783.99, 1046.5];

    for (var i = 0; i < chimeNotes.length; i++) {
      var t = now + i * 0.42;
      var osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(chimeNotes[i], t);

      var harm = this.ctx.createOscillator();
      harm.type = 'triangle';
      harm.frequency.setValueAtTime(chimeNotes[i] * 2, t);

      var gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 1.3);

      var hGain = this.ctx.createGain();
      hGain.gain.value = 0.25;

      osc.connect(gain);
      harm.connect(hGain);
      hGain.connect(gain);
      gain.connect(this.compressor);

      osc.start(t);
      harm.start(t);
      osc.stop(t + 1.35);
      harm.stop(t + 1.35);
    }
  };

  AudioEngine.prototype.playSmokePuff = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;

    // Fase 1 (0..0.55s): inhalacion con ruido paso-banda ascendente + leve chisporroteo de papel/brasa
    var inhaleNoise = this.ctx.createBufferSource();
    inhaleNoise.buffer = this.noiseBuffer;

    var inhaleBp = this.ctx.createBiquadFilter();
    inhaleBp.type = 'bandpass';
    inhaleBp.frequency.setValueAtTime(800, now);
    inhaleBp.frequency.linearRampToValueAtTime(1500, now + 0.52);
    inhaleBp.Q.value = 1.6;

    var inhaleGain = this.ctx.createGain();
    inhaleGain.gain.setValueAtTime(0.001, now);
    inhaleGain.gain.linearRampToValueAtTime(0.14, now + 0.12);
    inhaleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

    inhaleNoise.connect(inhaleBp);
    inhaleBp.connect(inhaleGain);
    inhaleGain.connect(this.compressor);
    inhaleNoise.start(now);
    inhaleNoise.stop(now + 0.58);

    // Chisporroteo agudo suave de papel/brasa
    var crackle = this.ctx.createBufferSource();
    crackle.buffer = this.noiseBuffer;
    var crackleHp = this.ctx.createBiquadFilter();
    crackleHp.type = 'highpass';
    crackleHp.frequency.value = 3400;
    var crackleGain = this.ctx.createGain();
    crackleGain.gain.setValueAtTime(0.035, now + 0.06);
    crackleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    crackle.connect(crackleHp);
    crackleHp.connect(crackleGain);
    crackleGain.connect(this.compressor);
    crackle.start(now + 0.05);
    crackle.stop(now + 0.5);

    // Fase 2 (0.65..1.45s): exhalacion suave de humo descendente
    var exhaleNoise = this.ctx.createBufferSource();
    exhaleNoise.buffer = this.noiseBuffer;

    var exhaleLp = this.ctx.createBiquadFilter();
    exhaleLp.type = 'bandpass';
    exhaleLp.frequency.setValueAtTime(620, now + 0.65);
    exhaleLp.frequency.exponentialRampToValueAtTime(240, now + 1.44);
    exhaleLp.Q.value = 1.1;

    var exhaleGain = this.ctx.createGain();
    exhaleGain.gain.setValueAtTime(0.001, now + 0.65);
    exhaleGain.gain.linearRampToValueAtTime(0.15, now + 0.8);
    exhaleGain.gain.exponentialRampToValueAtTime(0.001, now + 1.46);

    exhaleNoise.connect(exhaleLp);
    exhaleLp.connect(exhaleGain);
    exhaleGain.connect(this.compressor);
    exhaleNoise.start(now + 0.65);
    exhaleNoise.stop(now + 1.48);
  };

  AudioEngine.prototype.playChocoRestock = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;
    var pulses = [0, 0.22, 0.48];
    for (var i = 0; i < pulses.length; i++) {
      var t = now + pulses[i];
      var noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      var bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1200 + i * 350, t);
      bp.frequency.linearRampToValueAtTime(2400, t + 0.14);
      bp.Q.value = 1.8;

      var gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      noise.connect(bp);
      bp.connect(gain);
      gain.connect(this.compressor);
      noise.start(t);
      noise.stop(t + 0.17);
    }
  };

  AudioEngine.prototype.playSugarCrash = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;

    // Latidos acelerados antes del colapso por azucar
    var beats = [0, 0.20, 0.37, 0.52];
    for (var i = 0; i < beats.length; i++) {
      var bt = now + beats[i];
      var thud = this.ctx.createOscillator();
      var thudGain = this.ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(105, bt);
      thud.frequency.exponentialRampToValueAtTime(38, bt + 0.14);

      thudGain.gain.setValueAtTime(0.001, bt);
      thudGain.gain.linearRampToValueAtTime(0.36, bt + 0.015);
      thudGain.gain.exponentialRampToValueAtTime(0.001, bt + 0.16);

      thud.connect(thudGain);
      thudGain.connect(this.compressor);
      thud.start(bt);
      thud.stop(bt + 0.17);
    }

    // Pitido descendente y apagado tras el subidon
    var dropOsc = this.ctx.createOscillator();
    var dropGain = this.ctx.createGain();
    dropOsc.type = 'sawtooth';
    dropOsc.frequency.setValueAtTime(760, now + 0.54);
    dropOsc.frequency.exponentialRampToValueAtTime(110, now + 1.48);

    var lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1800, now + 0.54);
    lp.frequency.exponentialRampToValueAtTime(280, now + 1.48);

    dropGain.gain.setValueAtTime(0.001, now + 0.54);
    dropGain.gain.linearRampToValueAtTime(0.22, now + 0.60);
    dropGain.gain.exponentialRampToValueAtTime(0.001, now + 1.52);

    dropOsc.connect(lp);
    lp.connect(dropGain);
    dropGain.connect(this.compressor);
    dropOsc.start(now + 0.54);
    dropOsc.stop(now + 1.54);
  };

  AudioEngine.prototype.startPhoneRing = function () {
    if (!this.init() || this.phoneRingActive) return;
    this.phoneRingActive = true;
    var self = this;

    function playRingBurst() {
      if (!self.phoneRingActive || !self.ctx) return;
      var now = self.ctx.currentTime;
      var bursts = [0, 0.36];
      for (var i = 0; i < bursts.length; i++) {
        var t = now + bursts[i];
        var oscA = self.ctx.createOscillator();
        var oscB = self.ctx.createOscillator();
        oscA.type = 'sine';
        oscB.type = 'sine';
        oscA.frequency.setValueAtTime(440, t);
        oscB.frequency.setValueAtTime(480, t);

        var gain = self.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
        gain.gain.setValueAtTime(0.11, t + 0.22);
        gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.27);

        oscA.connect(gain);
        oscB.connect(gain);
        gain.connect(self.compressor);
        oscA.start(t);
        oscB.start(t);
        oscA.stop(t + 0.29);
        oscB.stop(t + 0.29);
      }
      self.phoneRingTimer = window.setTimeout(playRingBurst, 1750);
    }

    playRingBurst();
  };

  AudioEngine.prototype.stopPhoneRing = function () {
    this.phoneRingActive = false;
    if (this.phoneRingTimer !== null) {
      window.clearTimeout(this.phoneRingTimer);
      this.phoneRingTimer = null;
    }
  };

  AudioEngine.prototype.playHangup = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;
    var tones = [[620, 0], [420, 0.085]];
    for (var i = 0; i < tones.length; i++) {
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      var t = now + tones[i][1];
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(tones[i][0], t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.09);
    }
  };

  AudioEngine.prototype.playBreakerTrip = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;

    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.55);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(g);
    g.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.6);

    var snap = this.ctx.createBufferSource();
    snap.buffer = this.noiseBuffer;
    var bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(950, now);
    bp.Q.value = 1.6;
    var ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.32, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    snap.connect(bp);
    bp.connect(ng);
    ng.connect(this.compressor);
    snap.start(now);
    snap.stop(now + 0.15);
  };

  AudioEngine.prototype.playBreakerFlip = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;

    var clack = this.ctx.createOscillator();
    var cg = this.ctx.createGain();
    clack.type = 'square';
    clack.frequency.setValueAtTime(310, now);
    clack.frequency.exponentialRampToValueAtTime(110, now + 0.09);
    cg.gain.setValueAtTime(0.26, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    clack.connect(cg);
    cg.connect(this.compressor);
    clack.start(now);
    clack.stop(now + 0.11);

    var hum = this.ctx.createOscillator();
    var hg = this.ctx.createGain();
    hum.type = 'sine';
    hum.frequency.setValueAtTime(75, now + 0.05);
    hum.frequency.linearRampToValueAtTime(140, now + 0.35);
    hg.gain.setValueAtTime(0.001, now + 0.05);
    hg.gain.linearRampToValueAtTime(0.16, now + 0.12);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    hum.connect(hg);
    hg.connect(this.compressor);
    hum.start(now + 0.05);
    hum.stop(now + 0.44);
  };

  AudioEngine.prototype.playParanoiaWhisper = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;

    var noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    var bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(720, now);
    bp.frequency.exponentialRampToValueAtTime(1900, now + 0.35);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.72);
    bp.Q.value = 5.5;
    var ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.15, now + 0.12);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.compressor);
    noise.start(now);
    noise.stop(now + 0.78);

    var eerie = this.ctx.createOscillator();
    var eg = this.ctx.createGain();
    eerie.type = 'sine';
    eerie.frequency.setValueAtTime(165, now);
    eerie.frequency.exponentialRampToValueAtTime(118, now + 0.72);
    eg.gain.setValueAtTime(0.001, now);
    eg.gain.linearRampToValueAtTime(0.08, now + 0.15);
    eg.gain.exponentialRampToValueAtTime(0.001, now + 0.76);
    eerie.connect(eg);
    eg.connect(this.compressor);
    eerie.start(now);
    eerie.stop(now + 0.78);
  };

  AudioEngine.prototype._connectPanned = function (node, panVal) {
    if (typeof this.ctx.createStereoPanner === 'function') {
      var panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, panVal || 0));
      node.connect(panner);
      panner.connect(this.compressor);
    } else {
      node.connect(this.compressor);
    }
  };

  AudioEngine.prototype.playChismiVoice = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;

    // Doble pitido de notificacion movil paneado a la derecha
    var pings = [[880, 0], [1180, 0.08]];
    for (var i = 0; i < pings.length; i++) {
      var t = now + pings[i][1];
      var pOsc = this.ctx.createOscillator();
      var pGain = this.ctx.createGain();
      pOsc.type = 'sine';
      pOsc.frequency.setValueAtTime(pings[i][0], t);
      pGain.gain.setValueAtTime(0.001, t);
      pGain.gain.linearRampToValueAtTime(0.11, t + 0.01);
      pGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      pOsc.connect(pGain);
      this._connectPanned(pGain, 0.72);
      pOsc.start(t);
      pOsc.stop(t + 0.09);
    }

    // Voz apagada / murmullo tras la persiana
    var mum = this.ctx.createBufferSource();
    mum.buffer = this.noiseBuffer;
    var bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(460, now + 0.16);
    bp.frequency.linearRampToValueAtTime(760, now + 0.34);
    bp.frequency.linearRampToValueAtTime(390, now + 0.56);
    bp.Q.value = 4.2;
    var mg = this.ctx.createGain();
    mg.gain.setValueAtTime(0.001, now + 0.16);
    mg.gain.linearRampToValueAtTime(0.14, now + 0.22);
    mg.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    mum.connect(bp);
    bp.connect(mg);
    this._connectPanned(mg, 0.72);
    mum.start(now + 0.16);
    mum.stop(now + 0.60);

    var tone = this.ctx.createOscillator();
    var tg = this.ctx.createGain();
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(155, now + 0.18);
    tone.frequency.linearRampToValueAtTime(132, now + 0.54);
    tg.gain.setValueAtTime(0.001, now + 0.18);
    tg.gain.linearRampToValueAtTime(0.07, now + 0.25);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
    tone.connect(tg);
    this._connectPanned(tg, 0.72);
    tone.start(now + 0.18);
    tone.stop(now + 0.58);
  };

  AudioEngine.prototype.playChismiBang = function (intensity) {
    if (!this.init()) return;
    var now = this.ctx.currentTime;
    var lvl = Math.max(0.25, Math.min(1, intensity || 0.5));

    // Golpe grave hueco contra chapa de persiana
    var thud = this.ctx.createOscillator();
    var tg = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(125 + lvl * 35, now);
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.20);
    tg.gain.setValueAtTime(0.001, now);
    tg.gain.linearRampToValueAtTime(0.24 + lvl * 0.18, now + 0.01);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    thud.connect(tg);
    this._connectPanned(tg, 0.76);
    thud.start(now);
    thud.stop(now + 0.25);

    // Vibracion metalica de la persiana
    var metal = this.ctx.createBufferSource();
    metal.buffer = this.noiseBuffer;
    var bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(640 + lvl * 280, now);
    bp.Q.value = 5.0;
    var mg = this.ctx.createGain();
    mg.gain.setValueAtTime(0.001, now);
    mg.gain.linearRampToValueAtTime(0.20 + lvl * 0.16, now + 0.01);
    mg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    metal.connect(bp);
    bp.connect(mg);
    this._connectPanned(mg, 0.76);
    metal.start(now);
    metal.stop(now + 0.29);
  };

  AudioEngine.prototype.playChismiBreach = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;

    var slam = this.ctx.createOscillator();
    var sg = this.ctx.createGain();
    slam.type = 'sawtooth';
    slam.frequency.setValueAtTime(160, now);
    slam.frequency.exponentialRampToValueAtTime(32, now + 0.45);
    sg.gain.setValueAtTime(0.38, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    slam.connect(sg);
    this._connectPanned(sg, 0.45);
    slam.start(now);
    slam.stop(now + 0.50);

    var rattle = this.ctx.createBufferSource();
    rattle.buffer = this.noiseBuffer;
    var bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(2200, now + 0.36);
    bp.Q.value = 2.6;
    var rg = this.ctx.createGain();
    rg.gain.setValueAtTime(0.42, now);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    rattle.connect(bp);
    bp.connect(rg);
    this._connectPanned(rg, 0.45);
    rattle.start(now);
    rattle.stop(now + 0.44);
  };

  AudioEngine.prototype.playChismiYaVoy = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.linearRampToValueAtTime(690, now + 0.14);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.20);
  };

  AudioEngine.prototype.playChismiSlit = function () {
    if (!this.init()) return;
    var now = this.ctx.currentTime;
    var scr = this.ctx.createBufferSource();
    scr.buffer = this.noiseBuffer;
    var bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.linearRampToValueAtTime(1650, now + 0.18);
    bp.frequency.linearRampToValueAtTime(750, now + 0.38);
    bp.Q.value = 3.8;
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.40);
    scr.connect(bp);
    bp.connect(g);
    this._connectPanned(g, 0.72);
    scr.start(now);
    scr.stop(now + 0.42);
  };

  window.FNAF.AudioEngine = AudioEngine;
})();
