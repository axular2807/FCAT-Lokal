(function () {
  'use strict';

  window.FNAF = window.FNAF || {};

  var LOGICAL_W = 1280;
  var LOGICAL_H = 720;
  var WORLD_W = 1760;
  var PAN_MAX = 240;

  function Renderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = LOGICAL_W;
    this.height = LOGICAL_H;

    // Buffer pequeno para estatica fluida a 60 FPS
    this.noiseCanvas = document.createElement('canvas');
    this.noiseCanvas.width = 240;
    this.noiseCanvas.height = 135;
    this.noiseCtx = this.noiseCanvas.getContext('2d');
    this.noiseImg = this.noiseCtx.createImageData(240, 135);
    this.lastNoiseTime = 0;

    // Particulas de humo de chocolate enrolado
    this.smokeParticles = [];

    // Particulas sutiles para menu/victoria
    this.dust = [];
    for (var i = 0; i < 36; i++) {
      this.dust.push({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        r: 1 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 18,
        a: 0.12 + Math.random() * 0.35
      });
    }
  }

  Renderer.prototype.getPanMax = function () {
    return PAN_MAX;
  };

  // Devuelve las cajas clicables en coordenadas logicas 1280x720
  Renderer.prototype.getOfficeHitboxes = function (panOffset) {
    var worldShift = -PAN_MAX - panOffset; // panOffset en [-240, 240]
    return {
      leftDoorBtn: { x: 82 + worldShift, y: 318, w: 56, h: 66 },
      leftLightBtn: { x: 82 + worldShift, y: 400, w: 56, h: 66 },
      rightDoorBtn: { x: 1622 + worldShift, y: 318, w: 56, h: 66 },
      rightLightBtn: { x: 1622 + worldShift, y: 400, w: 56, h: 66 },
      freddyNose: { x: 644 + worldShift, y: 204, w: 26, h: 24 },
      chocoBox: { x: 675 + worldShift, y: 416, w: 120, h: 82 }
    };
  };

  Renderer.prototype.spawnSmokeBurst = function (count) {
    var n = count || 1;
    for (var i = 0; i < n; i++) {
      var life = 2.8 + Math.random() * 1.4;
      this.smokeParticles.push({
        x: 920 + Math.random() * 120,
        y: 490 + Math.random() * 70,
        vx: -24 + (Math.random() - 0.5) * 32,
        vy: -55 - Math.random() * 45,
        r: 14 + Math.random() * 16,
        grow: 18 + Math.random() * 16,
        wobblePhase: Math.random() * Math.PI * 2,
        life: life,
        maxLife: life
      });
    }
    if (this.smokeParticles.length > 140) {
      this.smokeParticles.splice(0, this.smokeParticles.length - 140);
    }
  };

  Renderer.prototype.updateSmoke = function (dt) {
    for (var i = this.smokeParticles.length - 1; i >= 0; i--) {
      var p = this.smokeParticles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.smokeParticles.splice(i, 1);
        continue;
      }
      p.x += (p.vx + Math.sin(p.wobblePhase + (p.maxLife - p.life) * 3.2) * 18) * dt;
      p.y += p.vy * dt;
      p.r += p.grow * dt;
    }
  };

  Renderer.prototype._drawSmokeParticles = function (ctx, alphaScale) {
    if (this.smokeParticles.length === 0) return;
    var scale = alphaScale !== undefined ? alphaScale : 1;
    ctx.save();
    for (var i = 0; i < this.smokeParticles.length; i++) {
      var p = this.smokeParticles[i];
      var t = p.life / p.maxLife;
      var fade = Math.sin(Math.min(1, 1 - t) * Math.PI);
      var alpha = Math.max(0, Math.min(0.45, fade * 0.42 * scale));
      var grad = ctx.createRadialGradient(p.x, p.y, p.r * 0.12, p.x, p.y, p.r);
      grad.addColorStop(0, 'rgba(205, 222, 240, ' + alpha.toFixed(3) + ')');
      grad.addColorStop(0.6, 'rgba(165, 185, 210, ' + (alpha * 0.48).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(130, 150, 175, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  Renderer.prototype._drawFirstPersonRolledChoco = function (ctx, smokeAnim, time) {
    if (!smokeAnim || smokeAnim <= 0) return;
    // Progreso 0..1 dentro de la animacion de 1.8s
    var progress = 1 - Math.min(1, smokeAnim / 1.8);
    var lift = Math.sin(progress * Math.PI);

    ctx.save();
    var baseX = 1015 - lift * 68;
    var baseY = 735 - lift * 195;
    ctx.translate(baseX, baseY);
    ctx.rotate(-0.42 - lift * 0.16);

    // Mano sujetando el papel enrolado
    ctx.fillStyle = '#cfa07a';
    ctx.beginPath();
    ctx.ellipse(24, 34, 38, 28, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Dedos alrededor de la boquilla
    ctx.fillStyle = '#b88660';
    ctx.beginPath();
    ctx.ellipse(-2, 16, 16, 9, -0.3, 0, Math.PI * 2);
    ctx.ellipse(6, 28, 17, 9, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Cono de papel blanco enrolado con chocolate
    ctx.fillStyle = '#ede8dc';
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(-125, -42);
    ctx.lineTo(-116, -60);
    ctx.lineTo(-2, -10);
    ctx.closePath();
    ctx.fill();

    // Boquilla de carton marron claro
    ctx.fillStyle = '#c4a678';
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(-30, -3);
    ctx.lineTo(-23, -19);
    ctx.lineTo(-2, -10);
    ctx.closePath();
    ctx.fill();

    // Manchitas marrones sutiles de chocolate en el papel
    ctx.fillStyle = 'rgba(105, 58, 25, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-62, -23, 8, 3.5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(-86, -34, 6, 3, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Ceniza y brasa naranja/roja brillante en la punta
    ctx.fillStyle = '#4e4b52';
    ctx.beginPath();
    ctx.ellipse(-122, -51, 5, 9, 0.4, 0, Math.PI * 2);
    ctx.fill();

    var emberGlow = 0.72 + Math.sin(time * 24) * 0.28;
    ctx.save();
    ctx.shadowColor = '#ff5a1f';
    ctx.shadowBlur = 18 * emberGlow;
    ctx.fillStyle = 'rgba(255, 110, 28, ' + emberGlow.toFixed(2) + ')';
    ctx.beginPath();
    ctx.ellipse(-125, -52, 5.5, 8.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(-125, -52, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  };

  Renderer.prototype._drawSleepEyelids = function (ctx, awake, time) {
    if (awake === undefined || awake >= 45) return;
    var sleepFactor = Math.max(0, Math.min(1, (45 - awake) / 45));
    var blinkPulse = Math.max(0, Math.sin(time * 2.2)) * 0.14 * sleepFactor;
    var lidHeight = LOGICAL_H * (0.34 * sleepFactor + blinkPulse);

    ctx.save();
    // Oscurecimiento general por cansancio
    ctx.fillStyle = 'rgba(2, 2, 6, ' + (sleepFactor * 0.36).toFixed(2) + ')';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Parpado superior difuminado
    var topGrad = ctx.createLinearGradient(0, 0, 0, lidHeight + 48);
    topGrad.addColorStop(0, 'rgba(2, 2, 5, 0.98)');
    topGrad.addColorStop(0.75, 'rgba(2, 2, 5, 0.92)');
    topGrad.addColorStop(1, 'rgba(2, 2, 5, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, LOGICAL_W, lidHeight + 48);

    // Parpado inferior difuminado
    var botY = LOGICAL_H - lidHeight - 48;
    var botGrad = ctx.createLinearGradient(0, LOGICAL_H, 0, botY);
    botGrad.addColorStop(0, 'rgba(2, 2, 5, 0.98)');
    botGrad.addColorStop(0.75, 'rgba(2, 2, 5, 0.92)');
    botGrad.addColorStop(1, 'rgba(2, 2, 5, 0)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, botY, LOGICAL_W, lidHeight + 48);

    if (awake < 25 && Math.sin(time * 4) > 0) {
      ctx.fillStyle = 'rgba(255, 196, 112, 0.85)';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('¡TE ESTÁS DURMIENDO! PULSA [F] O HAZ CLIC EN EL CHOCOLATE', LOGICAL_W / 2, 92);
    }
    ctx.restore();
  };

  Renderer.prototype._updateStaticBuffer = function (intensity) {
    var now = performance.now();
    if (now - this.lastNoiseTime < 40) return;
    this.lastNoiseTime = now;

    var data = this.noiseImg.data;
    var len = data.length;
    var alphaBase = Math.floor(255 * intensity);
    for (var i = 0; i < len; i += 4) {
      var v = (Math.random() * 255) | 0;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = Math.random() < 0.72 ? alphaBase : (alphaBase * 0.35) | 0;
    }
    this.noiseCtx.putImageData(this.noiseImg, 0, 0);
  };

  Renderer.prototype._drawStaticOverlay = function (alpha) {
    if (alpha <= 0.01) return;
    this._updateStaticBuffer(Math.min(1, alpha));
    var ctx = this.ctx;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(this.noiseCanvas, 0, 0, LOGICAL_W, LOGICAL_H);

    // Bandas horizontales de interferencia
    ctx.fillStyle = 'rgba(255,255,255,' + (alpha * 0.22).toFixed(2) + ')';
    for (var b = 0; b < 3; b++) {
      if (Math.random() < 0.45) {
        var y = Math.random() * LOGICAL_H;
        var h = 2 + Math.random() * 14;
        ctx.fillRect(0, y, LOGICAL_W, h);
      }
    }
    ctx.restore();
  };

  Renderer.prototype._drawCRTAndVignette = function (alpha) {
    var ctx = this.ctx;
    ctx.save();
    // Viñeta oscura en bordes
    var grad = ctx.createRadialGradient(
      LOGICAL_W / 2, LOGICAL_H / 2, LOGICAL_H * 0.32,
      LOGICAL_W / 2, LOGICAL_H / 2, LOGICAL_W * 0.68
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,' + (alpha || 0.72) + ')');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Scanlines muy sutiles en canvas
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (var y = 0; y < LOGICAL_H; y += 4) {
      ctx.fillRect(0, y, LOGICAL_W, 1);
    }
    ctx.restore();
  };

  Renderer.prototype._drawChocoScreenEffect = function (ctx, intensity, burst, time, isCamera) {
    if ((!intensity || intensity <= 0.005) && (!burst || burst <= 0.005)) return;

    var k = isCamera ? (intensity || 0) * 0.65 : (intensity || 0);
    var b = isCamera ? (burst || 0) * 0.55 : (burst || 0);

    ctx.save();

    // 1. Destello inicial calido desde abajo al dar la calada
    if (b > 0.01) {
      var flash = ctx.createRadialGradient(
        LOGICAL_W * 0.52, LOGICAL_H * 0.9, 20,
        LOGICAL_W * 0.52, LOGICAL_H * 0.65, LOGICAL_W * 0.72
      );
      flash.addColorStop(0, 'rgba(255, 200, 105, ' + (b * 0.28).toFixed(3) + ')');
      flash.addColorStop(0.55, 'rgba(218, 125, 48, ' + (b * 0.14).toFixed(3) + ')');
      flash.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = flash;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }

    if (k > 0.005) {
      // 2. Aura cambiante ambar / violeta / cian en los bordes
      var phase = time * 1.4;
      var wGold = 0.5 + 0.5 * Math.sin(phase);
      var wViolet = 0.5 + 0.5 * Math.sin(phase + 2.094);
      var wCyan = 0.5 + 0.5 * Math.sin(phase + 4.188);
      var wSum = wGold + wViolet + wCyan || 1;
      var rCol = Math.round((255 * wGold + 188 * wViolet + 68 * wCyan) / wSum);
      var gCol = Math.round((165 * wGold + 72 * wViolet + 232 * wCyan) / wSum);
      var bCol = Math.round((52 * wGold + 255 * wViolet + 255 * wCyan) / wSum);

      var aura = ctx.createRadialGradient(
        LOGICAL_W / 2, LOGICAL_H / 2, LOGICAL_H * 0.24,
        LOGICAL_W / 2, LOGICAL_H / 2, LOGICAL_W * 0.68
      );
      aura.addColorStop(0, 'rgba(' + rCol + ',' + gCol + ',' + bCol + ',0)');
      aura.addColorStop(0.65, 'rgba(' + rCol + ',' + gCol + ',' + bCol + ',' + (0.14 * k).toFixed(3) + ')');
      aura.addColorStop(1, 'rgba(' + rCol + ',' + gCol + ',' + bCol + ',' + (0.34 * k).toFixed(3) + ')');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // 3. Aberracion cromatica lateral y ondas suaves en modo screen
      ctx.globalCompositeOperation = 'screen';

      var leftChroma = ctx.createLinearGradient(0, 0, 160, 0);
      leftChroma.addColorStop(0, 'rgba(255, 70, 165, ' + (0.15 * k).toFixed(3) + ')');
      leftChroma.addColorStop(1, 'rgba(255, 70, 165, 0)');
      ctx.fillStyle = leftChroma;
      ctx.fillRect(0, 0, 160, LOGICAL_H);

      var rightChroma = ctx.createLinearGradient(LOGICAL_W - 160, 0, LOGICAL_W, 0);
      rightChroma.addColorStop(0, 'rgba(60, 230, 255, 0)');
      rightChroma.addColorStop(1, 'rgba(60, 230, 255, ' + (0.15 * k).toFixed(3) + ')');
      ctx.fillStyle = rightChroma;
      ctx.fillRect(LOGICAL_W - 160, 0, 160, LOGICAL_H);

      for (var w = 0; w < 3; w++) {
        var wy = ((time * (48 + w * 18) + w * 240) % (LOGICAL_H + 140)) - 70;
        var waveGrad = ctx.createLinearGradient(0, wy - 45, 0, wy + 45);
        waveGrad.addColorStop(0, 'rgba(' + rCol + ',' + gCol + ',' + bCol + ',0)');
        waveGrad.addColorStop(0.5, 'rgba(' + rCol + ',' + gCol + ',' + bCol + ',' + (0.07 * k).toFixed(3) + ')');
        waveGrad.addColorStop(1, 'rgba(' + rCol + ',' + gCol + ',' + bCol + ',0)');
        ctx.fillStyle = waveGrad;
        ctx.fillRect(0, wy - 45, LOGICAL_W, 90);
      }

      // 4. Orbes bokeh flotantes suaves
      var orbColors = ['255, 185, 78', '192, 95, 255', '82, 235, 255'];
      for (var o = 0; o < 10; o++) {
        var ox = ((o * 137 + Math.sin(time * 0.9 + o * 1.3) * 58) % LOGICAL_W + LOGICAL_W) % LOGICAL_W;
        var oy = ((LOGICAL_H - ((time * (34 + (o % 4) * 11) + o * 85) % (LOGICAL_H + 90))) + 45);
        var orad = 14 + (o % 4) * 6;
        var oc = orbColors[o % orbColors.length];
        var orbGrad = ctx.createRadialGradient(ox, oy, 1, ox, oy, orad);
        orbGrad.addColorStop(0, 'rgba(' + oc + ',' + (0.11 * k).toFixed(3) + ')');
        orbGrad.addColorStop(1, 'rgba(' + oc + ',0)');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(ox, oy, orad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  };

  // --- DIBUJO DE ANIMATRONICOS VECTORIALES ---

  Renderer.prototype._drawGlowingEyes = function (ctx, x, y, sep, r, color, glow) {
    ctx.save();
    var g = glow !== undefined ? glow : 1;
    ctx.globalAlpha = Math.max(0.05, Math.min(1, g));
    ctx.shadowColor = color || '#ffffff';
    ctx.shadowBlur = 14 * g;
    ctx.fillStyle = color || '#ffffff';
    ctx.beginPath();
    ctx.arc(x - sep, y, r, 0, Math.PI * 2);
    ctx.arc(x + sep, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Pupila brillante central
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - sep, y, r * 0.45, 0, Math.PI * 2);
    ctx.arc(x + sep, y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  Renderer.prototype._drawAnimatronicSilhouette = function (ctx, id, cx, cy, scale, opts) {
    opts = opts || {};
    var dark = !!opts.dark;
    var time = opts.time || 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    if (id === 'bonnie') {
      var trackMain = dark ? '#12151f' : '#2b3347';
      var trackHoodIn = dark ? '#08090d' : '#12151e';
      var trackStripe = dark ? '#2f3545' : '#9ba6bd';
      var bSkin = dark ? '#4a433d' : '#efe2d5';
      var bSkinShade = dark ? '#38322e' : '#d6c4b4';
      var blondeMain = dark ? '#5e4f24' : '#e3c464';
      var blondeLight = dark ? '#78652e' : '#f2db8c';
      var blondeBrow = dark ? '#4a3e1d' : '#b59746';

      var shoeCol = dark ? '#3e424d' : '#d2d6e0';
      var shoeSole = dark ? '#1f2128' : '#7b8090';

      // Pantalon de chandal ajustado con franjas deportivas (y: 160..248)
      ctx.fillStyle = trackMain;
      ctx.beginPath();
      ctx.moveTo(-36, 158);
      ctx.lineTo(-40, 246);
      ctx.lineTo(-10, 246);
      ctx.lineTo(-4, 174);
      ctx.lineTo(4, 174);
      ctx.lineTo(10, 246);
      ctx.lineTo(40, 246);
      ctx.lineTo(36, 158);
      ctx.closePath();
      ctx.fill();

      // Dobles franjas laterales en ambas piernas
      ctx.strokeStyle = trackStripe;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-36, 168);
      ctx.lineTo(-39, 244);
      ctx.moveTo(-31, 168);
      ctx.lineTo(-34, 244);
      ctx.moveTo(36, 168);
      ctx.lineTo(39, 244);
      ctx.moveTo(31, 168);
      ctx.lineTo(34, 244);
      ctx.stroke();

      // Punos ajustados en tobillos y zapatillas claras
      ctx.fillStyle = trackHoodIn;
      ctx.fillRect(-40, 240, 30, 6);
      ctx.fillRect(10, 240, 30, 6);
      ctx.fillStyle = shoeCol;
      ctx.beginPath();
      ctx.ellipse(-25, 251, 18, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(25, 251, 18, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shoeSole;
      ctx.fillRect(-41, 254, 32, 3);
      ctx.fillRect(9, 254, 32, 3);

      // Torso mas delgado con chandal azul marino/pizarra y franjas deportivas
      ctx.fillStyle = trackMain;
      ctx.beginPath();
      ctx.ellipse(0, 108, 52, 68, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 108, 52, 68, 0, 0, Math.PI * 2);
      ctx.clip();

      // Franjas laterales deportivas en hombros/mangas
      ctx.strokeStyle = trackStripe;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-44, 46);
      ctx.lineTo(-40, 174);
      ctx.moveTo(-36, 46);
      ctx.lineTo(-32, 174);
      ctx.moveTo(44, 46);
      ctx.lineTo(40, 174);
      ctx.moveTo(36, 46);
      ctx.lineTo(32, 174);
      ctx.stroke();

      // Costura/cremallera central
      ctx.strokeStyle = trackHoodIn;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 44);
      ctx.lineTo(0, 176);
      ctx.stroke();
      ctx.restore();

      // Capucha puesta envolviendo cabeza y cuello
      ctx.fillStyle = trackMain;
      ctx.beginPath();
      ctx.moveTo(-48, 56);
      ctx.quadraticCurveTo(-56, -42, 0, -62);
      ctx.quadraticCurveTo(56, -42, 48, 56);
      ctx.quadraticCurveTo(0, 66, -48, 56);
      ctx.closePath();
      ctx.fill();

      // Interior sombreado de la capucha
      ctx.fillStyle = trackHoodIn;
      ctx.beginPath();
      ctx.ellipse(0, 2, 39, 49, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cordones claros de la capucha cayendo sobre el pecho
      ctx.strokeStyle = trackStripe;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-13, 52);
      ctx.quadraticCurveTo(-15, 78, -12, 98);
      ctx.moveTo(13, 52);
      ctx.quadraticCurveTo(15, 78, 12, 98);
      ctx.stroke();

      // Cuello fino y rostro estrecho y palido
      ctx.fillStyle = bSkinShade;
      ctx.fillRect(-11, 34, 22, 20);

      ctx.fillStyle = bSkin;
      ctx.beginPath();
      ctx.ellipse(0, 4, 34, 44, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sombreado lateral de pomulos delgados
      ctx.fillStyle = bSkinShade;
      ctx.beginPath();
      ctx.moveTo(-33, 6);
      ctx.quadraticCurveTo(-30, 34, -14, 43);
      ctx.quadraticCurveTo(-24, 26, -26, 8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(33, 6);
      ctx.quadraticCurveTo(30, 34, 14, 43);
      ctx.quadraticCurveTo(24, 26, 26, 8);
      ctx.closePath();
      ctx.fill();

      // Pelo rubio asomando bajo la capucha sobre la frente
      ctx.fillStyle = blondeMain;
      ctx.beginPath();
      ctx.moveTo(-34, -12);
      ctx.quadraticCurveTo(-32, -40, 0, -43);
      ctx.quadraticCurveTo(32, -40, 34, -12);
      ctx.lineTo(27, -23);
      ctx.lineTo(18, -16);
      ctx.lineTo(10, -25);
      ctx.lineTo(1, -15);
      ctx.lineTo(-9, -24);
      ctx.lineTo(-19, -15);
      ctx.lineTo(-27, -23);
      ctx.closePath();
      ctx.fill();

      // Reflejo claro en el flequillo rubio
      ctx.fillStyle = blondeLight;
      ctx.beginPath();
      ctx.moveTo(-18, -32);
      ctx.quadraticCurveTo(0, -39, 18, -32);
      ctx.lineTo(10, -27);
      ctx.lineTo(-10, -27);
      ctx.closePath();
      ctx.fill();

      // Nariz fina
      ctx.fillStyle = bSkinShade;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(-4.5, 9);
      ctx.quadraticCurveTo(0, 11.5, 4.5, 9);
      ctx.closePath();
      ctx.fill();

      // Boca oscura discreta con dientes tenues
      ctx.fillStyle = '#120b0e';
      ctx.beginPath();
      ctx.ellipse(0, 25, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark ? '#4d485c' : '#e0dbe3';
      ctx.fillRect(-6, 21.5, 3, 3);
      ctx.fillRect(-1.5, 21.5, 3, 3);
      ctx.fillRect(3, 21.5, 3, 3);

      // Cuencas sombreadas, cejas rubias y ojos brillantes
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(-13.5, -6, 9.5, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(13.5, -6, 9.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = blondeBrow;
      ctx.fillRect(-22, -16, 15, 3.5);
      ctx.fillRect(7, -16, 15, 3.5);

      this._drawGlowingEyes(ctx, 0, -6, 13.5, 4.8, '#e33b6a', opts.eyeGlow || 1);
    } else if (id === 'chica') {
      var techGrey = dark ? '#23262b' : '#7f858f';
      var techPanel = dark ? '#101116' : '#262930';
      var techSeam = dark ? '#090a0d' : '#15171d';
      var cSkin = dark ? '#3b2c22' : '#d8a782';
      var cSkinShade = dark ? '#2b2018' : '#ba855f';
      var cHair = dark ? '#09080b' : '#181519';

      var cShoe = dark ? '#0b0c10' : '#1b1d24';
      var cSole = dark ? '#363942' : '#d8dde8';

      // Pantalon jogger Nike Tech gris con bolsillo termosellado y punos oscuros
      ctx.fillStyle = techGrey;
      ctx.beginPath();
      ctx.moveTo(-44, 158);
      ctx.lineTo(-44, 244);
      ctx.lineTo(-10, 244);
      ctx.lineTo(-4, 174);
      ctx.lineTo(4, 174);
      ctx.lineTo(10, 244);
      ctx.lineTo(44, 244);
      ctx.lineTo(44, 158);
      ctx.closePath();
      ctx.fill();

      // Bolsillo lateral termosellado caracteristico del Tech Fleece
      ctx.strokeStyle = techSeam;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(36, 174);
      ctx.lineTo(39, 212);
      ctx.moveTo(-36, 174);
      ctx.lineTo(-39, 212);
      ctx.stroke();

      // Punos oscuros y zapatillas deportivas
      ctx.fillStyle = techPanel;
      ctx.fillRect(-44, 238, 34, 8);
      ctx.fillRect(10, 238, 34, 8);
      ctx.fillStyle = cShoe;
      ctx.beginPath();
      ctx.ellipse(-27, 250, 20, 8.5, 0, 0, Math.PI * 2);
      ctx.ellipse(27, 250, 20, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cSole;
      ctx.fillRect(-45, 253, 36, 3.5);
      ctx.fillRect(9, 253, 36, 3.5);

      // Torso con sudadera Nike Tech Fleece gris jaspeado y paneles oscuros
      ctx.fillStyle = techGrey;
      ctx.beginPath();
      ctx.ellipse(0, 108, 64, 68, 0, 0, Math.PI * 2);
      ctx.fill();

      // Capucha recogida y paneles superiores oscuros en hombros
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 108, 64, 68, 0, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = techPanel;
      ctx.beginPath();
      ctx.moveTo(-68, 34);
      ctx.lineTo(-22, 54);
      ctx.lineTo(-48, 114);
      ctx.lineTo(-68, 114);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(68, 34);
      ctx.lineTo(22, 54);
      ctx.lineTo(48, 114);
      ctx.lineTo(68, 114);
      ctx.closePath();
      ctx.fill();

      // Clasica costura en V (chevron) del Nike Tech en el pecho
      ctx.strokeStyle = techSeam;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-62, 84);
      ctx.lineTo(0, 110);
      ctx.lineTo(62, 84);
      ctx.stroke();

      // Lineas laterales termoselladas
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-36, 124);
      ctx.lineTo(-42, 174);
      ctx.moveTo(36, 124);
      ctx.lineTo(42, 174);
      ctx.stroke();
      ctx.restore();

      // Cuello alto tipo funnel neck del Tech Fleece
      ctx.fillStyle = techPanel;
      ctx.beginPath();
      ctx.moveTo(-25, 36);
      ctx.lineTo(25, 36);
      ctx.lineTo(31, 62);
      ctx.lineTo(-31, 62);
      ctx.closePath();
      ctx.fill();

      // Cremallera central negra vertical y tirador
      ctx.strokeStyle = techSeam;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 38);
      ctx.lineTo(0, 174);
      ctx.stroke();
      ctx.fillStyle = dark ? '#3a3d45' : '#cfd4de';
      ctx.fillRect(-3, 52, 6, 9);

      // Swoosh estilizado en pecho derecho del espectador
      ctx.fillStyle = dark ? '#5a5f6b' : '#f2f4f8';
      ctx.beginPath();
      ctx.moveTo(16, 76);
      ctx.quadraticCurveTo(23, 84, 38, 72);
      ctx.quadraticCurveTo(25, 80, 19, 73);
      ctx.closePath();
      ctx.fill();

      // Cuello humano limpio
      ctx.fillStyle = cSkinShade;
      ctx.fillRect(-14, 28, 28, 20);

      // Orejas laterales
      ctx.beginPath();
      ctx.ellipse(-41, 1, 7.5, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(41, 1, 7.5, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cabeza joven ovalada sin barba ni bigote
      ctx.fillStyle = cSkin;
      ctx.beginPath();
      ctx.ellipse(0, 0, 41, 48, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pelo oscuro corto en los lados (sienes/patillas cortas) y por arriba de las cejas
      ctx.fillStyle = cHair;
      ctx.beginPath();
      ctx.moveTo(-42, -6);
      ctx.quadraticCurveTo(-45, -48, 0, -52);
      ctx.quadraticCurveTo(45, -48, 42, -6);
      ctx.lineTo(36, -6);
      // Patilla corta derecha
      ctx.lineTo(35, -24);
      // Flequillo corto texturizado claramente por encima de las cejas (y ~ -27)
      ctx.lineTo(24, -28);
      ctx.lineTo(14, -26);
      ctx.lineTo(4, -30);
      ctx.lineTo(-8, -26);
      ctx.lineTo(-19, -29);
      ctx.lineTo(-35, -24);
      // Patilla corta izquierda
      ctx.lineTo(-36, -6);
      ctx.closePath();
      ctx.fill();

      // Nariz discreta
      ctx.fillStyle = cSkinShade;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(-5.5, 7);
      ctx.quadraticCurveTo(0, 10, 5.5, 7);
      ctx.closePath();
      ctx.fill();

      // Boca entreabierta oscura con dientes sutiles (sin barba ni bigote)
      ctx.fillStyle = '#120b0c';
      ctx.beginPath();
      ctx.ellipse(0, 23, 13, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark ? '#45403e' : '#dbd5cc';
      ctx.fillRect(-8, 19, 3.5, 3.5);
      ctx.fillRect(-2, 19, 4, 3.5);
      ctx.fillRect(4.5, 19, 3.5, 3.5);

      // Cuencas sombreadas, cejas en y=-21 y ojos brillantes
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(-15.5, -10, 10.5, 6.5, 0, 0, Math.PI * 2);
      ctx.ellipse(15.5, -10, 10.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = cHair;
      ctx.fillRect(-25, -21, 17, 4);
      ctx.fillRect(8, -21, 17, 4);

      this._drawGlowingEyes(ctx, 0, -10, 15.5, 5.2, '#ff4fd8', opts.eyeGlow || 1);
    } else if (id === 'foxy' || id === 'foxy_run') {
      var nJacket = dark ? '#0e0f15' : '#1e202b';
      var nShirt = dark ? '#282b33' : '#cfd4de';
      var nSkin = dark ? '#382920' : '#d5a37e';
      var nSkinShade = dark ? '#291d16' : '#b8835d';
      var nCurl = dark ? '#0e0907' : '#241610';
      var nCurlHi = dark ? '#1c120d' : '#3d271c';
      var nChain = dark ? '#4d525e' : '#d8dee8';

      var runBob = id === 'foxy_run' ? Math.sin(time * 22) * 8 : 0;
      ctx.translate(0, runBob);
      if (id === 'foxy_run') {
        ctx.rotate(Math.sin(time * 18) * 0.08);
      }

      var nJeans = dark ? '#0e1017' : '#212633';
      var nJeansShade = dark ? '#090a0f' : '#161a24';
      var nSneaker = dark ? '#383c47' : '#e2e6f0';

      // Vaqueros oscuros slim (con zancada animada si viene corriendo)
      var stride = id === 'foxy_run' ? Math.sin(time * 22) * 16 : 0;
      ctx.fillStyle = nJeans;
      ctx.beginPath();
      ctx.moveTo(-36, 152);
      ctx.lineTo(-36 - stride * 0.4, 250 + stride * 0.25);
      ctx.lineTo(-10 - stride * 0.4, 250 + stride * 0.25);
      ctx.lineTo(-3, 170);
      ctx.lineTo(3, 170);
      ctx.lineTo(10 + stride * 0.4, 250 - stride * 0.25);
      ctx.lineTo(36 + stride * 0.4, 250 - stride * 0.25);
      ctx.lineTo(36, 152);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = nJeansShade;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-22, 172);
      ctx.lineTo(-22 - stride * 0.4, 246 + stride * 0.25);
      ctx.moveTo(22, 172);
      ctx.lineTo(22 + stride * 0.4, 246 - stride * 0.25);
      ctx.stroke();

      // Zapatillas urbanas claras
      ctx.fillStyle = nSneaker;
      ctx.beginPath();
      ctx.ellipse(-23 - stride * 0.4, 255 + stride * 0.25, 17, 7.5, 0, 0, Math.PI * 2);
      ctx.ellipse(23 + stride * 0.4, 255 - stride * 0.25, 17, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Torso alto y estilizado con chaqueta bomber abierta sobre camiseta clara
      ctx.fillStyle = nJacket;
      ctx.beginPath();
      ctx.ellipse(0, 100, 54, 72, 0, 0, Math.PI * 2);
      ctx.fill();

      // Camiseta interior clara en V
      ctx.fillStyle = nShirt;
      ctx.beginPath();
      ctx.moveTo(-22, 34);
      ctx.lineTo(22, 34);
      ctx.lineTo(14, 168);
      ctx.lineTo(-14, 168);
      ctx.closePath();
      ctx.fill();

      // Solapas oscuras de la bomber y cuello levantado
      ctx.fillStyle = dark ? '#090a0e' : '#14161f';
      ctx.beginPath();
      ctx.moveTo(-28, 32);
      ctx.lineTo(-16, 168);
      ctx.lineTo(-34, 168);
      ctx.lineTo(-42, 48);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(28, 32);
      ctx.lineTo(16, 168);
      ctx.lineTo(34, 168);
      ctx.lineTo(42, 48);
      ctx.closePath();
      ctx.fill();

      // Cadena fina plateada al cuello
      ctx.strokeStyle = nChain;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 44, 18, 0.15, Math.PI - 0.15);
      ctx.stroke();

      // Cuello esbelto
      ctx.fillStyle = nSkinShade;
      ctx.fillRect(-13, 18, 26, 24);

      // Orejas laterales
      ctx.beginPath();
      ctx.ellipse(-38, -14, 7, 11.5, 0, 0, Math.PI * 2);
      ctx.ellipse(38, -14, 7, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cabeza elevada y mandibula marcada
      ctx.fillStyle = nSkin;
      ctx.beginPath();
      ctx.moveTo(-36, -34);
      ctx.quadraticCurveTo(0, -64, 36, -34);
      ctx.lineTo(34, 4);
      ctx.quadraticCurveTo(22, 27, 0, 31);
      ctx.quadraticCurveTo(-22, 27, -34, 4);
      ctx.closePath();
      ctx.fill();

      // Pomulos definidos
      ctx.fillStyle = nSkinShade;
      ctx.beginPath();
      ctx.moveTo(-32, -4);
      ctx.lineTo(-18, 12);
      ctx.lineTo(-27, 15);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(32, -4);
      ctx.lineTo(18, 12);
      ctx.lineTo(27, 15);
      ctx.closePath();
      ctx.fill();

      // Corona tupida de pelo rizado castano oscuro
      ctx.fillStyle = nCurl;
      var curls = [
        [-32, -38, 12], [-22, -52, 14], [-8, -60, 15], [8, -60, 15], [22, -52, 14], [32, -38, 12],
        [-35, -26, 10], [35, -26, 10], [-16, -44, 13], [0, -48, 14], [16, -44, 13],
        [-25, -34, 10], [-9, -36, 10], [7, -35, 10], [23, -34, 10]
      ];
      for (var cr = 0; cr < curls.length; cr++) {
        ctx.beginPath();
        ctx.arc(curls[cr][0], curls[cr][1], curls[cr][2], 0, Math.PI * 2);
        ctx.fill();
      }
      // Reflejos y rizos sueltos cayendo sobre la frente
      ctx.fillStyle = nCurlHi;
      var hiCurls = [[-14, -55, 7], [4, -58, 8], [20, -48, 7], [-26, -42, 6], [10, -41, 6], [-5, -37, 5]];
      for (var hc = 0; hc < hiCurls.length; hc++) {
        ctx.beginPath();
        ctx.arc(hiCurls[hc][0], hiCurls[hc][1], hiCurls[hc][2], 0, Math.PI * 2);
        ctx.fill();
      }

      // Nariz recta
      ctx.fillStyle = nSkinShade;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(-5, -6);
      ctx.quadraticCurveTo(0, -3.5, 5, -6);
      ctx.closePath();
      ctx.fill();

      // Sonrisa ladeada confiada (smirk) haciendose el guapo
      ctx.strokeStyle = dark ? '#0a0708' : '#261412';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, 11);
      ctx.quadraticCurveTo(4, 15, 16, 6);
      ctx.stroke();
      // Pequeño brillo blanco en la esquina de la sonrisa
      ctx.fillStyle = dark ? '#45403e' : '#eee8de';
      ctx.fillRect(6, 9, 5, 2.5);

      // Cuencas sombreadas y ojos brillantes ambar con mirada intensa
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(-14.5, -22, 10, 5.5, 0, 0, Math.PI * 2);
      ctx.ellipse(14.5, -22, 10, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Una ceja arqueada chulesca (izq) y otra recta/entrecerrada (der)
      ctx.strokeStyle = nCurl;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(-24, -30);
      ctx.quadraticCurveTo(-15, -37, -6, -30);
      ctx.moveTo(6, -29);
      ctx.lineTo(24, -32);
      ctx.stroke();

      this._drawGlowingEyes(ctx, 0, -22, 14.5, 4.9, '#ffae2b', opts.eyeGlow || 1);

      // Pose presumida: brazo izquierdo levantado con la mano junto a la barbilla
      if (id !== 'foxy_run') {
        ctx.strokeStyle = nJacket;
        ctx.lineWidth = 17;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-46, 78);
        ctx.lineTo(-56, 124);
        ctx.lineTo(-22, 46);
        ctx.stroke();

        // Mano posando bajo la barbilla
        ctx.fillStyle = nSkin;
        ctx.beginPath();
        ctx.ellipse(-16, 36, 10, 7.5, -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = nSkinShade;
        ctx.fillRect(-13, 27, 4, 11);
        ctx.fillRect(-8, 29, 4, 10);
      }

      // Destello de "guapo" junto a la mejilla cuando esta iluminado
      if (!dark && id !== 'foxy_run') {
        ctx.fillStyle = '#ffe999';
        ctx.save();
        ctx.translate(46, -2);
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(2.6, -2.6);
        ctx.lineTo(10, 0);
        ctx.lineTo(2.6, 2.6);
        ctx.lineTo(0, 10);
        ctx.lineTo(-2.6, 2.6);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-2.6, -2.6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (id === 'freddy') {
      var jacketCol = dark ? '#111218' : '#232630';
      var shirtCol = dark ? '#181a22' : '#3c4150';
      var skinCol = dark ? '#3a2a20' : '#d6a37c';
      var skinShade = dark ? '#2a1e16' : '#b8825b';
      var hairCol = dark ? '#120c08' : '#2b1c14';
      var stacheCol = dark ? '#0a0604' : '#1c110c';
      var capBase = dark ? '#473312' : '#d69e3a';
      var capBrim = dark ? '#33240c' : '#b57e22';
      var spotRing = dark ? '#120a04' : '#261509';
      var spotCore = dark ? '#2b1808' : '#8a5018';

      var rJeans = dark ? '#0e131c' : '#222c3d';
      var rJeansShade = dark ? '#080b12' : '#171f2c';
      var rBoot = dark ? '#0a090c' : '#181414';
      var rSole = dark ? '#2d2b30' : '#736c68';

      // Vaqueros casuales oscuros y calzado (y: 160..248)
      ctx.fillStyle = rJeans;
      ctx.beginPath();
      ctx.moveTo(-46, 158);
      ctx.lineTo(-44, 246);
      ctx.lineTo(-10, 246);
      ctx.lineTo(-4, 174);
      ctx.lineTo(4, 174);
      ctx.lineTo(10, 246);
      ctx.lineTo(44, 246);
      ctx.lineTo(46, 158);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = rJeansShade;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-27, 174);
      ctx.lineTo(-27, 244);
      ctx.moveTo(27, 174);
      ctx.lineTo(27, 244);
      ctx.stroke();

      ctx.fillStyle = rBoot;
      ctx.beginPath();
      ctx.ellipse(-27, 250, 21, 8.5, 0, 0, Math.PI * 2);
      ctx.ellipse(27, 250, 21, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rSole;
      ctx.fillRect(-46, 253, 38, 3.5);
      ctx.fillRect(8, 253, 38, 3.5);

      // Torso humano (chaqueta oscura y camiseta interior)
      ctx.fillStyle = jacketCol;
      ctx.beginPath();
      ctx.ellipse(0, 108, 68, 68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shirtCol;
      ctx.beginPath();
      ctx.moveTo(-26, 46);
      ctx.lineTo(26, 46);
      ctx.lineTo(18, 168);
      ctx.lineTo(-18, 168);
      ctx.closePath();
      ctx.fill();
      // Cuello
      ctx.fillStyle = skinShade;
      ctx.fillRect(-16, 36, 32, 24);

      // Orejas laterales
      ctx.fillStyle = skinShade;
      ctx.beginPath();
      ctx.ellipse(-43, 2, 8, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(43, 2, 8, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cabeza ovalada humana
      ctx.fillStyle = skinCol;
      ctx.beginPath();
      ctx.ellipse(0, 2, 43, 50, 0, 0, Math.PI * 2);
      ctx.fill();

      // Patillas y pelo oscuro saliendo bajo la gorra
      ctx.fillStyle = hairCol;
      ctx.fillRect(-43, -24, 9, 34);
      ctx.fillRect(34, -24, 9, 34);

      // Barba completa cubriendo mejillas bajas, mandibula y menton
      ctx.fillStyle = hairCol;
      ctx.beginPath();
      ctx.moveTo(-42, 4);
      ctx.quadraticCurveTo(-40, 48, 0, 56);
      ctx.quadraticCurveTo(40, 48, 42, 4);
      ctx.lineTo(35, 2);
      ctx.quadraticCurveTo(26, 20, 14, 21);
      ctx.lineTo(-14, 21);
      ctx.quadraticCurveTo(-26, 20, -35, 2);
      ctx.closePath();
      ctx.fill();

      // Boca oscura con dientes tenues entre barba y bigote
      ctx.fillStyle = '#090708';
      ctx.beginPath();
      ctx.ellipse(0, 27, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark ? '#3e3a38' : '#d6d0c7';
      ctx.fillRect(-10, 22, 4, 4);
      ctx.fillRect(-3, 22, 6, 4);
      ctx.fillRect(6, 22, 4, 4);

      // Bigote poblado con forma de manillar/arco grueso
      ctx.fillStyle = stacheCol;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.bezierCurveTo(-12, 8, -26, 13, -30, 24);
      ctx.quadraticCurveTo(-18, 22, -6, 19);
      ctx.lineTo(0, 18);
      ctx.lineTo(6, 19);
      ctx.quadraticCurveTo(18, 22, 30, 24);
      ctx.bezierCurveTo(26, 13, 12, 8, 0, 12);
      ctx.closePath();
      ctx.fill();

      // Nariz humana centrada
      ctx.fillStyle = skinShade;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(-7, 8);
      ctx.quadraticCurveTo(0, 12, 7, 8);
      ctx.closePath();
      ctx.fill();

      // Cuencas sombreadas, cejas expresivas y ojos brillantes
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(-16, -10, 11, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(16, -10, 11, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = stacheCol;
      ctx.fillRect(-27, -21, 18, 4.5);
      ctx.fillRect(9, -21, 18, 4.5);

      this._drawGlowingEyes(ctx, 0, -10, 16, 5.4, '#8be9ff', opts.eyeGlow || 1);

      // Gorra de leopardo (copa + visera curva con estampado recortado)
      ctx.save();
      // Sombra bajo la visera
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, -23, 47, 8, 0, 0, Math.PI);
      ctx.fill();

      // Copa de la gorra
      ctx.beginPath();
      ctx.moveTo(-44, -24);
      ctx.bezierCurveTo(-45, -66, 45, -66, 44, -24);
      ctx.closePath();
      ctx.fillStyle = capBase;
      ctx.fill();

      // Estampado de leopardo en la copa
      ctx.save();
      ctx.clip();
      var crownSpots = [
        [-24, -44, 7], [0, -50, 8], [22, -43, 7],
        [-34, -31, 6], [-11, -35, 7], [13, -34, 7], [34, -30, 6]
      ];
      for (var cs = 0; cs < crownSpots.length; cs++) {
        var sp = crownSpots[cs];
        ctx.fillStyle = spotRing;
        ctx.beginPath();
        ctx.ellipse(sp[0], sp[1], sp[2], sp[2] * 0.78, cs * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = spotCore;
        ctx.beginPath();
        ctx.arc(sp[0] + 1, sp[1], sp[2] * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = spotRing;
      var crownDots = [[-16, -53], [14, -53], [-3, -40], [-27, -38], [26, -37]];
      for (var cd = 0; cd < crownDots.length; cd++) {
        ctx.beginPath();
        ctx.arc(crownDots[cd][0], crownDots[cd][1], 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Costura lateral de paneles y boton superior
      ctx.strokeStyle = spotRing;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -58);
      ctx.quadraticCurveTo(-14, -42, -16, -25);
      ctx.moveTo(0, -58);
      ctx.quadraticCurveTo(14, -42, 16, -25);
      ctx.stroke();

      ctx.fillStyle = spotRing;
      ctx.beginPath();
      ctx.ellipse(0, -59, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Visera curva de la gorra
      ctx.beginPath();
      ctx.moveTo(-45, -24);
      ctx.quadraticCurveTo(0, -32, 45, -24);
      ctx.quadraticCurveTo(50, -15, 0, -17);
      ctx.quadraticCurveTo(-50, -15, -45, -24);
      ctx.closePath();
      ctx.fillStyle = capBrim;
      ctx.fill();

      ctx.save();
      ctx.clip();
      var brimSpots = [[-26, -21, 5], [-6, -23, 5.5], [16, -22, 5], [33, -20, 4.5]];
      for (var bs = 0; bs < brimSpots.length; bs++) {
        var bp = brimSpots[bs];
        ctx.fillStyle = spotRing;
        ctx.beginPath();
        ctx.ellipse(bp[0], bp[1], bp[2], bp[2] * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = spotCore;
        ctx.beginPath();
        ctx.arc(bp[0], bp[1], bp[2] * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
    } else if (id === 'golden_freddy') {
      var gfHoodie = dark ? '#09090d' : '#14151b';
      var gfHoodieShade = dark ? '#050508' : '#0b0c10';
      var gfPants = dark ? '#14161d' : '#2f3442';
      var gfPantsShade = dark ? '#0d0f14' : '#222633';
      var gfShoe = dark ? '#08080a' : '#121318';
      var gfSkin = dark ? '#3e342c' : '#dec2a8';
      var gfSkinShade = dark ? '#2d251e' : '#bfa085';
      var gfHair = dark ? '#09080a' : '#1b181c';
      var chelseaBlue = dark ? '#07244d' : '#0b4ea2';
      var chelseaFold = dark ? '#051a38' : '#083b7d';
      var chelseaRib = dark ? '#0a3066' : '#1663c7';
      var crestWhite = dark ? '#4d525c' : '#eef2f8';
      var crestGold = dark ? '#61511e' : '#e6c24a';

      // Pantalones anchos (baggy) debajo de la sudadera
      if (opts.seated) {
        // Piernas abiertas/desplomadas sentado en la oficina
        ctx.fillStyle = gfPants;
        ctx.beginPath();
        ctx.moveTo(-42, 152);
        ctx.lineTo(-82, 205);
        ctx.lineTo(-42, 218);
        ctx.lineTo(-10, 172);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(42, 152);
        ctx.lineTo(82, 205);
        ctx.lineTo(42, 218);
        ctx.lineTo(10, 172);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = gfShoe;
        ctx.beginPath();
        ctx.ellipse(-66, 214, 20, 11, -0.35, 0, Math.PI * 2);
        ctx.ellipse(66, 214, 20, 11, 0.35, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Piernas holgadas anchas de pie (ideal para galeria y vista completa)
        ctx.fillStyle = gfPants;
        ctx.beginPath();
        ctx.moveTo(-42, 160);
        ctx.lineTo(-56, 250);
        ctx.lineTo(-8, 250);
        ctx.lineTo(-4, 174);
        ctx.lineTo(4, 174);
        ctx.lineTo(8, 250);
        ctx.lineTo(56, 250);
        ctx.lineTo(42, 160);
        ctx.closePath();
        ctx.fill();

        // Pliegues sueltos de pantalon ancho
        ctx.strokeStyle = gfPantsShade;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-36, 176);
        ctx.quadraticCurveTo(-40, 212, -46, 246);
        ctx.moveTo(-19, 182);
        ctx.lineTo(-22, 246);
        ctx.moveTo(36, 176);
        ctx.quadraticCurveTo(40, 212, 46, 246);
        ctx.moveTo(19, 182);
        ctx.lineTo(22, 246);
        ctx.stroke();

        // Zapatillas oscuras
        ctx.fillStyle = gfShoe;
        ctx.beginPath();
        ctx.ellipse(-32, 254, 22, 9, 0, 0, Math.PI * 2);
        ctx.ellipse(32, 254, 22, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Torso delgadito con sudadera negra
      ctx.fillStyle = gfHoodie;
      ctx.beginPath();
      ctx.ellipse(0, 108, 50, 68, 0, 0, Math.PI * 2);
      ctx.fill();

      // Mangas finas caidas a los lados
      ctx.beginPath();
      ctx.ellipse(-48, 112, 13, 46, 0.14, 0, Math.PI * 2);
      ctx.ellipse(48, 112, 13, 46, -0.14, 0, Math.PI * 2);
      ctx.fill();

      // Bolsillo canguro delantero de la sudadera negra
      ctx.fillStyle = gfHoodieShade;
      ctx.beginPath();
      ctx.moveTo(-28, 128);
      ctx.lineTo(28, 128);
      ctx.lineTo(34, 160);
      ctx.lineTo(-34, 160);
      ctx.closePath();
      ctx.fill();

      // Capucha bajada alrededor del cuello y cordones
      ctx.fillStyle = gfHoodieShade;
      ctx.beginPath();
      ctx.ellipse(0, 48, 34, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dark ? '#242630' : '#4a4e5c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-10, 52);
      ctx.lineTo(-12, 86);
      ctx.moveTo(10, 52);
      ctx.lineTo(12, 86);
      ctx.stroke();

      // Cuello delgado y cabeza estrecha ligeramente ladeada
      ctx.fillStyle = gfSkinShade;
      ctx.fillRect(-10, 32, 20, 20);

      ctx.save();
      if (opts.seated) {
        ctx.rotate(-0.14);
      }

      ctx.fillStyle = gfSkin;
      ctx.beginPath();
      ctx.ellipse(0, 2, 33, 43, 0, 0, Math.PI * 2);
      ctx.fill();

      // Mechones oscuros asomando a los lados bajo el gorro
      ctx.fillStyle = gfHair;
      ctx.beginPath();
      ctx.moveTo(-34, -14);
      ctx.lineTo(-37, 4);
      ctx.lineTo(-29, -4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(34, -14);
      ctx.lineTo(37, 4);
      ctx.lineTo(29, -4);
      ctx.closePath();
      ctx.fill();

      // Nariz fina y boca sombria inquietante
      ctx.fillStyle = gfSkinShade;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(-4.5, 8);
      ctx.quadraticCurveTo(0, 10.5, 4.5, 8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#070608';
      ctx.beginPath();
      ctx.ellipse(0, 24, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark ? '#4a463c' : '#d8d2c5';
      ctx.fillRect(-6, 20.5, 3, 3);
      ctx.fillRect(-1.5, 20.5, 3, 3);
      ctx.fillRect(3, 20.5, 3, 3);

      // Cuencas negras profundas y ojos brillantes dorado-blanquecinos
      ctx.fillStyle = '#060608';
      ctx.beginPath();
      ctx.ellipse(-13, -8, 10, 6.5, 0, 0, Math.PI * 2);
      ctx.ellipse(13, -8, 10, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      this._drawGlowingEyes(ctx, 0, -8, 13, 4.8, '#ffe66b', opts.eyeGlow || 1);

      // Gorro de lana del Chelsea (copa tejida + doblez + escudo circular)
      ctx.fillStyle = chelseaBlue;
      ctx.beginPath();
      ctx.moveTo(-36, -18);
      ctx.bezierCurveTo(-38, -62, 38, -62, 36, -18);
      ctx.closePath();
      ctx.fill();

      // Pompon azul de lana arriba
      ctx.fillStyle = chelseaRib;
      ctx.beginPath();
      ctx.arc(0, -56, 8, 0, Math.PI * 2);
      ctx.fill();

      // Lineas verticales de punto de lana
      ctx.strokeStyle = chelseaRib;
      ctx.lineWidth = 1.6;
      for (var kr = -22; kr <= 22; kr += 11) {
        ctx.beginPath();
        ctx.moveTo(kr * 0.65, -50);
        ctx.quadraticCurveTo(kr, -36, kr, -22);
        ctx.stroke();
      }

      // Borde doblado del gorro
      ctx.fillStyle = chelseaFold;
      ctx.beginPath();
      ctx.roundRect(-38, -28, 76, 17, 6);
      ctx.fill();

      // Escudo circular del Chelsea centrado en el doblez
      ctx.fillStyle = crestWhite;
      ctx.beginPath();
      ctx.arc(0, -19.5, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = chelseaBlue;
      ctx.beginPath();
      ctx.arc(0, -19.5, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crestGold;
      ctx.beginPath();
      ctx.arc(0, -19.5, 2.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    ctx.restore();
  };

  // --- OFICINA PANORAMICA ---

  Renderer.prototype.renderOffice = function (state, time) {
    var ctx = this.ctx;
    var panOffset = state.panOffset || 0;
    var isOutage = state.mode === 'POWER_OUTAGE';
    var leftFlicker = state.leftLightOn && Math.random() > 0.08;
    var rightFlicker = state.rightLightOn && Math.random() > 0.08;

    ctx.save();
    ctx.fillStyle = '#050507';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Balanceo y respiracion suave al consumir chocolate
    if (!isOutage && state.chocoEffect && state.chocoEffect > 0.005) {
      var fx = state.chocoEffect;
      var swayZoom = 1 + fx * (0.022 + Math.sin(time * 2.6) * 0.012);
      var swayRot = Math.sin(time * 1.9) * 0.014 * fx;
      var swayX = Math.sin(time * 2.3) * 10 * fx;
      var swayY = Math.cos(time * 1.7) * 6 * fx;
      ctx.translate(LOGICAL_W / 2 + swayX, LOGICAL_H / 2 + swayY);
      ctx.rotate(swayRot);
      ctx.scale(swayZoom, swayZoom);
      ctx.translate(-LOGICAL_W / 2, -LOGICAL_H / 2);
    }

    // Traslacion panoramica del mundo (1760px dentro de 1280px)
    var worldShift = -PAN_MAX - panOffset;
    ctx.translate(worldShift, 0);

    // 1. PASILLOS DETRAS DE LAS PUERTAS
    // Pasillo izquierdo (x: 165..335, y: 120..610)
    this._drawHallwayBackdrop(ctx, 165, 120, 170, 490, leftFlicker, 'left', state, time);
    // Pasillo derecho (x: 1425..1595, y: 120..610)
    this._drawHallwayBackdrop(ctx, 1425, 120, 170, 490, rightFlicker, 'right', state, time);

    // 2. PAREDES PRINCIPALES DE LA OFICINA
    var wallGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    wallGrad.addColorStop(0, isOutage ? '#07070a' : '#1b1a22');
    wallGrad.addColorStop(0.55, isOutage ? '#0b0b0f' : '#26242f');
    wallGrad.addColorStop(1, isOutage ? '#050507' : '#14131a');
    ctx.fillStyle = wallGrad;

    // Pared central entre las puertas
    ctx.fillRect(335, 0, 1090, LOGICAL_H);
    // Paredes laterales exteriores para los paneles de botones
    ctx.fillRect(0, 0, 165, LOGICAL_H);
    ctx.fillRect(1595, 0, 165, LOGICAL_H);
    // Dinteles superiores e inferiores sobre las puertas
    ctx.fillRect(165, 0, 170, 120);
    ctx.fillRect(165, 610, 170, 110);
    ctx.fillRect(1425, 0, 170, 120);
    ctx.fillRect(1425, 610, 170, 110);

    // Tiras LED neon urbanas en la pared del lokal (sustituyen al ajedrezado)
    if (!isOutage) {
      ctx.save();
      // Tira LED techo morada/cian
      ctx.shadowColor = '#9b4dff';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#c48bff';
      ctx.fillRect(340, 14, 1080, 5);

      // Tira LED media cian
      ctx.shadowColor = '#2ee6ff';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#4de8ff';
      ctx.fillRect(340, 392, 1080, 5);
      ctx.restore();

      // Cartel neon luminoso LOKAL ANDONI arriba en el centro
      ctx.save();
      ctx.fillStyle = '#111018';
      ctx.fillRect(745, 42, 270, 52);
      ctx.strokeStyle = '#ff4488';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#ff4488';
      ctx.shadowBlur = 14;
      ctx.strokeRect(745, 42, 270, 52);
      ctx.fillStyle = '#ffd1e3';
      ctx.font = 'bold 26px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LOKAL ANDONI', 880, 77);
      ctx.restore();
    }

    // Suelo en perspectiva oscura
    ctx.fillStyle = isOutage ? '#040406' : '#100f14';
    ctx.fillRect(0, 610, WORLD_W, 110);

    // Ventanas interiores de cristal junto a las puertas
    this._drawSideWindow(ctx, 355, 165, 130, 200, leftFlicker, 'left', state, time);
    this._drawSideWindow(ctx, 1275, 165, 130, 200, rightFlicker, 'right', state, time);

    // 3. PUERTAS METALICAS PESADAS (animadas 0..1)
    this._drawBlastDoor(ctx, 165, 120, 170, 490, state.leftDoorAnim || 0, isOutage);
    this._drawBlastDoor(ctx, 1425, 120, 170, 490, state.rightDoorAnim || 0, isOutage);

    // Marcos metalicos de las puertas
    ctx.strokeStyle = isOutage ? '#111116' : '#3d3e47';
    ctx.lineWidth = 8;
    ctx.strokeRect(165, 120, 170, 490);
    ctx.strokeRect(1425, 120, 170, 490);

    // 4. DECORACION CENTRAL DE LA OFICINA (Poster, cables, escritorio, monitores, ventilador)
    this._drawOfficeDecor(ctx, isOutage, time, state.chocoStock);

    // 5. PANELES DE BOTONES FISICOS (Izquierdo y Derecho)
    this._drawControlPanel(ctx, 64, 290, state.leftDoorClosed, state.leftLightOn, state.jamLeft, isOutage, 'IZQ');
    this._drawControlPanel(ctx, 1604, 290, state.rightDoorClosed, state.rightLightOn, state.jamRight, isOutage, 'DER');

    // 6. OSCURIDAD DE APAGON Y OJOS DE FREDDY
    if (isOutage) {
      ctx.fillStyle = 'rgba(0,0,0,0.68)';
      ctx.fillRect(0, 0, WORLD_W, LOGICAL_H);

      if (state.outageFreddyVisible && state.outageGlow > 0.05) {
        this._drawAnimatronicSilhouette(ctx, 'freddy', 250, 325, 1.05, {
          dark: true,
          eyeGlow: state.outageGlow
        });
      }
    } else {
      if (state.goldenFreddyInOffice) {
        this._drawAnimatronicSilhouette(ctx, 'golden_freddy', 880, 398, 1.25, {
          dark: false,
          eyeGlow: 1,
          seated: true,
          time: time
        });
      }

      // Sombra ambiental en la oficina si luz del techo parpadea levemente
      var lightBoost = leftFlicker || rightFlicker ? 0.08 : 0.24;
      ctx.fillStyle = 'rgba(0,0,0,' + lightBoost + ')';
      ctx.fillRect(0, 0, WORLD_W, LOGICAL_H);
    }

    ctx.restore();

    // Alucinaciones "DAME CHOCOLATE" / "IT'S ME" si Axular esta sentado en la oficina
    if (!isOutage && state.goldenFreddyInOffice && Math.random() < 0.24) {
      ctx.save();
      ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255, 255, 255, 0.86)' : 'rgba(210, 28, 28, 0.86)';
      ctx.font = 'bold 64px monospace';
      ctx.textAlign = 'center';
      var halluText = Math.random() < 0.6 ? 'DAME CHOCOLATE' : "IT'S ME";
      ctx.fillText(halluText, LOGICAL_W / 2 + (Math.random() - 0.5) * 40, LOGICAL_H / 2 + (Math.random() - 0.5) * 30);
      ctx.restore();
    }

    // Papel enrolado en primera persona, humo y barra de reposicion en la oficina
    if (!isOutage) {
      this._drawFirstPersonRolledChoco(ctx, state.smokeAnim, time);
      if (state.restockProgress && state.restockProgress > 0) {
        var pct = Math.min(100, Math.round(state.restockProgress * 100));
        ctx.save();
        ctx.fillStyle = 'rgba(8, 10, 16, 0.88)';
        ctx.fillRect(LOGICAL_W / 2 - 210, 104, 420, 56);
        ctx.strokeStyle = '#d99b52';
        ctx.lineWidth = 2;
        ctx.strokeRect(LOGICAL_W / 2 - 210, 104, 420, 56);

        ctx.fillStyle = '#ffe5b4';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('AGARRANDO CHOCOLATES NUEVOS... ' + pct + '%', LOGICAL_W / 2, 126);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fillRect(LOGICAL_W / 2 - 180, 136, 360, 12);
        ctx.fillStyle = '#4de8ff';
        ctx.fillRect(LOGICAL_W / 2 - 180, 136, 360 * Math.min(1, state.restockProgress), 12);
        ctx.restore();
      }
    }
    this._drawSmokeParticles(ctx, 1.0);
    if (!isOutage) {
      this._drawChocoScreenEffect(ctx, state.chocoEffect, state.chocoBurst, time, false);
    }
    this._drawSleepEyelids(ctx, state.awake, time);

    // Efecto CRT sutil sobre la vista
    this._drawCRTAndVignette(isOutage ? 0.86 : 0.62);
  };

  Renderer.prototype._drawHallwayBackdrop = function (ctx, x, y, w, h, lit, side, state, time) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    if (lit) {
      var g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, '#5d5b49');
      g.addColorStop(0.6, '#39382e');
      g.addColorStop(1, '#181814');
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = '#050508';
    }
    ctx.fillRect(x, y, w, h);

    // Lineas de perspectiva del pasillo
    if (lit) {
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w * 0.22, y + h * 0.2);
      ctx.lineTo(x + w * 0.22, y + h * 0.85);
      ctx.lineTo(x, y + h);
      ctx.moveTo(x + w, y);
      ctx.lineTo(x + w * 0.78, y + h * 0.2);
      ctx.lineTo(x + w * 0.78, y + h * 0.85);
      ctx.lineTo(x + w, y + h);
      ctx.stroke();

      // Animatronico acechando en la puerta al encender la luz
      if (side === 'left' && state.bonnieAtDoor) {
        this._drawAnimatronicSilhouette(ctx, 'bonnie', x + w * 0.52, y + 255, 1.38, {
          dark: false,
          eyeGlow: 1,
          time: time
        });
      } else if (side === 'right' && state.chicaAtDoor) {
        this._drawAnimatronicSilhouette(ctx, 'chica', x + w * 0.48, y + 255, 1.38, {
          dark: false,
          eyeGlow: 1,
          time: time
        });
      }
    }
    ctx.restore();
  };

  Renderer.prototype._drawSideWindow = function (ctx, x, y, w, h, lit, side, state, time) {
    ctx.save();
    ctx.fillStyle = lit ? '#2d2d25' : '#08080c';
    ctx.fillRect(x, y, w, h);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    if (lit) {
      if (side === 'left' && state.bonnieAtDoor) {
        this._drawAnimatronicSilhouette(ctx, 'bonnie', x + w * 0.45, y + 110, 0.88, {
          dark: false,
          eyeGlow: 0.9,
          time: time
        });
      } else if (side === 'right' && state.chicaAtDoor) {
        this._drawAnimatronicSilhouette(ctx, 'chica', x + w * 0.55, y + 110, 0.88, {
          dark: false,
          eyeGlow: 0.9,
          time: time
        });
      }
    }
    ctx.restore();

    // Persiana / reja y marco de cristal
    ctx.strokeStyle = '#33343e';
    ctx.lineWidth = 5;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.beginPath();
    ctx.moveTo(x + 10, y + h);
    ctx.lineTo(x + w - 20, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + 30, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  Renderer.prototype._drawBlastDoor = function (ctx, x, y, w, h, anim, isOutage) {
    if (anim <= 0.01) return;
    var dropH = h * anim;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    var doorGrad = ctx.createLinearGradient(x, y, x + w, y);
    doorGrad.addColorStop(0, isOutage ? '#18191e' : '#3b3e48');
    doorGrad.addColorStop(0.5, isOutage ? '#22242b' : '#575b68');
    doorGrad.addColorStop(1, isOutage ? '#15161b' : '#32353e');
    ctx.fillStyle = doorGrad;
    ctx.fillRect(x, y, w, dropH);

    // Paneles y remaches
    ctx.strokeStyle = '#1f2027';
    ctx.lineWidth = 3;
    for (var py = y + 40; py < y + dropH - 35; py += 70) {
      ctx.strokeRect(x + 14, py, w - 28, 48);
    }

    // Franja amarilla/negra inferior de peligro
    var hazardY = y + dropH - 26;
    ctx.fillStyle = '#c89b1c';
    ctx.fillRect(x, hazardY, w, 26);
    ctx.fillStyle = '#141418';
    for (var sx = x - 20; sx < x + w + 20; sx += 26) {
      ctx.beginPath();
      ctx.moveTo(sx, hazardY);
      ctx.lineTo(sx + 13, hazardY);
      ctx.lineTo(sx + 3, hazardY + 26);
      ctx.lineTo(sx - 10, hazardY + 26);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  Renderer.prototype._drawOfficeDecor = function (ctx, isOutage, time, chocoStock) {
    // Cables colgantes del techo
    ctx.save();
    ctx.strokeStyle = '#0c0c10';
    ctx.lineWidth = 4;
    var cables = [
      [480, 0, 520, 120, 560, 0],
      [1120, 0, 1180, 150, 1230, 0],
      [920, 0, 960, 90, 990, 0]
    ];
    for (var i = 0; i < cables.length; i++) {
      ctx.beginPath();
      ctx.moveTo(cables[i][0], cables[i][1]);
      ctx.quadraticCurveTo(cables[i][2], cables[i][3], cables[i][4], cables[i][5]);
      ctx.stroke();
    }

    // Poster de Rat ("LOKAL ANDONI") en la pared izquierda-central (conserva hitbox freddyNose)
    ctx.fillStyle = isOutage ? '#121116' : '#231f2e';
    ctx.fillRect(585, 115, 145, 195);
    ctx.strokeStyle = '#0d0c10';
    ctx.lineWidth = 4;
    ctx.strokeRect(585, 115, 145, 195);

    if (!isOutage) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(585, 115, 145, 195);
      ctx.clip();
      ctx.fillStyle = '#6beeff';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LOKAL ANDONI', 657, 138);
      this._drawAnimatronicSilhouette(ctx, 'freddy', 657, 208, 0.56, {
        dark: false,
        eyeGlow: 0.35
      });
      ctx.restore();
    }

    // Notas del lokal en pared derecha
    ctx.fillStyle = isOutage ? '#15151a' : '#cfc9b4';
    ctx.fillRect(1045, 145, 102, 120);
    ctx.fillRect(1165, 170, 72, 90);
    if (!isOutage) {
      ctx.fillStyle = '#1f1d1b';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('NORMAS LOKAL:', 1052, 163);
      ctx.fillText('1. Recoger latas', 1052, 180);
      ctx.fillText('2. Pagar el bote', 1052, 195);
      ctx.fillText('3. Cuidar la Play', 1052, 210);
      ctx.fillText('4. NO TOCAR EL', 1052, 225);
      ctx.fillText('   CHOCOLATE', 1052, 238);

      ctx.fillStyle = '#733818';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('RESERVA', 1176, 205);
      ctx.fillText('CHOCO', 1182, 222);
    }

    // Monitores / pantallas y altavoz detras del escritorio
    var monitorPositions = [
      [530, 415, 110, 86],
      [1095, 410, 120, 92],
      [1110, 330, 92, 74]
    ];
    for (var m = 0; m < monitorPositions.length; m++) {
      var mp = monitorPositions[m];
      ctx.fillStyle = '#20222b';
      ctx.fillRect(mp[0], mp[1], mp[2], mp[3]);
      ctx.fillStyle = isOutage ? '#07080a' : '#10181b';
      ctx.fillRect(mp[0] + 10, mp[1] + 10, mp[2] - 20, mp[3] - 24);
      if (!isOutage && Math.sin(time * 4 + m) > -0.3) {
        ctx.fillStyle = m === 1 ? '#b26bff' : '#27d968';
        ctx.fillRect(mp[0] + mp[2] - 18, mp[1] + mp[3] - 10, 6, 4);
      }
    }

    // Escritorio del lokal
    ctx.fillStyle = isOutage ? '#0e0e13' : '#27242e';
    ctx.fillRect(495, 495, 770, 26);
    ctx.fillStyle = isOutage ? '#08080b' : '#17151c';
    ctx.fillRect(525, 521, 710, 199);

    // RESERVA DE CHOCOLATE EN EL ESCRITORIO (0..5 piezas visibles)
    if (!isOutage) {
      var stockCount = typeof chocoStock === 'number' ? chocoStock : 5;
      // Caja abierta con reserva de chocolate (izq del ventilador)
      ctx.fillStyle = '#633c1e';
      ctx.fillRect(675, 446, 118, 49);
      ctx.strokeStyle = stockCount <= 0 && Math.sin(time * 8) > 0 ? '#ff5252' : '#3b210e';
      ctx.lineWidth = 3;
      ctx.strokeRect(675, 446, 118, 49);

      // Etiqueta frontal "CHOCOLATE" o "VACIO"
      ctx.fillStyle = stockCount <= 0 ? '#ffd6d6' : '#e8cfa4';
      ctx.fillRect(690, 463, 88, 22);
      ctx.fillStyle = stockCount <= 0 ? '#a81212' : '#3a1d0b';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(stockCount <= 0 ? 'VACÍO' : 'CHOCOLATE', 734, 478);

      // Hasta 5 tabletas/piezas asomando por arriba de la caja segun chocoStock
      var barWrappers = ['#d9b038', '#c42b38', '#4de8ff', '#9b4dff', '#39e663'];
      for (var ch = 0; ch < Math.min(5, stockCount); ch++) {
        var bx = 681 + ch * 21;
        ctx.fillStyle = barWrappers[ch % barWrappers.length];
        ctx.fillRect(bx, 426, 18, 22);
        ctx.fillStyle = '#4a2411';
        ctx.fillRect(bx + 2, 417, 14, 15);
        ctx.strokeStyle = '#2d1408';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 4, 419, 4, 5);
        ctx.strokeRect(bx + 10, 419, 4, 5);
      }

      // Tarro de crema de cacao junto a la caja
      ctx.fillStyle = '#3b1c0c';
      ctx.fillRect(798, 452, 34, 43);
      ctx.fillStyle = '#f2ede2';
      ctx.fillRect(796, 445, 38, 8);
      ctx.fillStyle = '#e6c68a';
      ctx.fillRect(801, 462, 28, 20);
      ctx.fillStyle = '#3b1c0c';
      ctx.font = 'bold 8px monospace';
      ctx.fillText('CHOCO', 815, 475);

      // Mando de consola (Play) y lata de bebida energetica a la derecha
      ctx.fillStyle = '#181a22';
      ctx.beginPath();
      ctx.roundRect(948, 480, 46, 14, 5);
      ctx.fill();
      ctx.fillStyle = '#4de8ff';
      ctx.fillRect(966, 482, 10, 3);

      // Lata energetica negra/verde neon
      ctx.fillStyle = '#14161a';
      ctx.fillRect(1025, 448, 24, 47);
      ctx.fillStyle = '#39e663';
      ctx.fillRect(1025, 458, 24, 18);
      ctx.fillStyle = '#cfd4de';
      ctx.fillRect(1027, 445, 20, 3);
    }

    // Ventilador de escritorio animado
    var fanX = 880;
    var fanY = 420;
    ctx.fillStyle = '#181920';
    ctx.fillRect(fanX - 24, 482, 48, 13);
    ctx.fillRect(fanX - 7, 456, 14, 28);
    // Jaula
    ctx.strokeStyle = isOutage ? '#181920' : '#3a3d47';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(fanX, fanY, 46, 0, Math.PI * 2);
    ctx.stroke();

    // Aspas girando
    var bladeAngle = isOutage ? 0.5 : time * 18;
    ctx.save();
    ctx.translate(fanX, fanY);
    ctx.rotate(bladeAngle);
    ctx.fillStyle = isOutage ? '#111216' : '#2a2d36';
    for (var b = 0; b < 4; b++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, -22, 11, 20, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  };

  Renderer.prototype._drawControlPanel = function (ctx, x, y, doorClosed, lightOn, jammed, isOutage, sideLabel) {
    ctx.save();
    // Caja metalica del panel
    ctx.fillStyle = isOutage ? '#101014' : '#292b33';
    ctx.fillRect(x, y, 92, 198);
    ctx.strokeStyle = '#0e0f12';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, 92, 198);

    // Etiqueta superior
    ctx.fillStyle = isOutage ? '#25252c' : '#8b909e';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(sideLabel, x + 46, y + 18);

    // Boton de PUERTA (arriba: y + 28, 56x66)
    var doorColor = '#211518';
    var doorText = '#aa4444';
    if (!isOutage) {
      if (jammed) {
        doorColor = Math.sin(performance.now() * 0.025) > 0 ? '#3d1515' : '#1c0b0b';
        doorText = '#ff5252';
      } else if (doorClosed) {
        doorColor = '#1ec95b';
        doorText = '#072b12';
      } else {
        doorColor = '#c92a2a';
        doorText = '#ffd4d4';
      }
    }
    ctx.fillStyle = doorColor;
    ctx.fillRect(x + 18, y + 28, 56, 66);
    ctx.strokeStyle = '#0b0c0e';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 18, y + 28, 56, 66);
    ctx.fillStyle = doorText;
    ctx.font = 'bold 11px monospace';
    ctx.fillText('PUERTA', x + 46, y + 65);

    // Boton de LUZ (abajo: y + 110, 56x66)
    var lightColor = '#1b1c20';
    var lightText = '#777b85';
    if (!isOutage) {
      if (jammed) {
        lightColor = '#1b1616';
        lightText = '#7a3333';
      } else if (lightOn) {
        lightColor = '#ffe45e';
        lightText = '#332800';
      } else {
        lightColor = '#d6d9e0';
        lightText = '#23262e';
      }
    }
    ctx.fillStyle = lightColor;
    ctx.fillRect(x + 18, y + 110, 56, 66);
    ctx.strokeStyle = '#0b0c0e';
    ctx.strokeRect(x + 18, y + 110, 56, 66);
    ctx.fillStyle = lightText;
    ctx.fillText('LUZ', x + 46, y + 147);

    ctx.restore();
  };

  // --- ESCENAS DE CAMARAS CCTV ---

  Renderer.prototype.renderCameraScene = function (state, ai, time) {
    var ctx = this.ctx;
    var camId = state.currentCam;
    var sweep = Math.sin(time * 0.55) * 42;
    var present = ai.getAnimatronicsAt(camId);

    ctx.save();
    ctx.fillStyle = '#040506';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    ctx.save();
    ctx.translate(sweep, 0);

    if (camId === 'CAM 1A') {
      this._drawCamStage(ctx, present, time);
    } else if (camId === 'CAM 1B') {
      this._drawCamDining(ctx, present, time);
    } else if (camId === 'CAM 1C') {
      this._drawCamPirateCove(ctx, ai.foxy, time);
    } else if (camId === 'CAM 2A') {
      this._drawCamHallway(ctx, 'west', present, time);
    } else if (camId === 'CAM 2B') {
      this._drawCamCorner(ctx, 'west', present, time);
    } else if (camId === 'CAM 4A') {
      this._drawCamHallway(ctx, 'east', present, time);
    } else if (camId === 'CAM 4B') {
      this._drawCamCorner(ctx, 'east', present, time);
    }
    ctx.restore();

    // Desaturado/tono verdoso nocturno de camara CCTV
    ctx.fillStyle = 'rgba(20, 40, 28, 0.2)';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Estatica animada e interferencia si un animatronico se movio en la camara vista
    var staticAlpha = state.camDisrupted ? 0.85 : 0.24;
    this._drawStaticOverlay(staticAlpha);

    if (state.camDisrupted) {
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = 'bold 28px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('- SEÑAL INTERRUMPIDA -', LOGICAL_W / 2, LOGICAL_H / 2);
    }

    // Borde del monitor y punto rojo REC
    this._drawCRTAndVignette(0.8);
    ctx.strokeStyle = 'rgba(210, 225, 210, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, LOGICAL_W - 48, LOGICAL_H - 48);

    if (Math.floor(time * 2) % 2 === 0) {
      ctx.fillStyle = '#e02424';
      ctx.beginPath();
      ctx.arc(62, 62, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f0f0f0';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('REC', 84, 69);
    }

    ctx.restore();

    this._drawSmokeParticles(ctx, 0.45);
    this._drawChocoScreenEffect(ctx, state.chocoEffect, state.chocoBurst, time, true);
    this._drawSleepEyelids(ctx, state.awake, time);
  };

  Renderer.prototype._drawCamStage = function (ctx, present, time) {
    // CAM 1A: Zona de Sofas y Tele con la Play
    var g = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    g.addColorStop(0, '#0a0914');
    g.addColorStop(1, '#191526');
    ctx.fillStyle = g;
    ctx.fillRect(-100, 0, LOGICAL_W + 200, LOGICAL_H);

    // Tira LED morada en la pared del fondo y tele colgada arriba
    ctx.fillStyle = '#9b4dff';
    ctx.fillRect(-60, 74, LOGICAL_W + 120, 4);
    ctx.fillStyle = '#14161e';
    ctx.fillRect(510, 92, 260, 130);
    ctx.fillStyle = '#18344d';
    ctx.fillRect(522, 102, 236, 108);

    // Sofa grande del lokal atras
    ctx.fillStyle = '#2a2233';
    ctx.fillRect(240, 355, 800, 125);
    ctx.fillStyle = '#382d44';
    ctx.fillRect(225, 395, 45, 95);
    ctx.fillRect(1010, 395, 45, 95);
    ctx.fillRect(270, 425, 740, 65);

    // Suelo oscuro y mesa baja con mandos/latas
    ctx.fillStyle = '#17151d';
    ctx.fillRect(-100, 485, LOGICAL_W + 200, 235);
    ctx.fillStyle = '#29221e';
    ctx.fillRect(460, 540, 360, 42);
    ctx.fillStyle = '#39e663';
    ctx.fillRect(520, 520, 14, 20);
    ctx.fillStyle = '#4de8ff';
    ctx.fillRect(670, 528, 34, 12);

    // Cuadrilla en la zona de sofas
    if (present.indexOf('bonnie') !== -1) {
      this._drawAnimatronicSilhouette(ctx, 'bonnie', 380, 320, 1.45, { dark: false, eyeGlow: 0.75, time: time });
    }
    if (present.indexOf('freddy') !== -1) {
      this._drawAnimatronicSilhouette(ctx, 'freddy', 640, 305, 1.52, { dark: false, eyeGlow: 0.8, time: time });
    }
    if (present.indexOf('chica') !== -1) {
      this._drawAnimatronicSilhouette(ctx, 'chica', 900, 320, 1.45, { dark: false, eyeGlow: 0.75, time: time });
    }
  };

  Renderer.prototype._drawCamDining = function (ctx, present, time) {
    // CAM 1B: Barra casera y Futbolin
    ctx.fillStyle = '#111218';
    ctx.fillRect(-100, 0, LOGICAL_W + 200, LOGICAL_H);

    // Barra de bar casera al fondo con cartel BAR
    ctx.fillStyle = '#1e1918';
    ctx.fillRect(140, 240, 1000, 140);
    ctx.fillStyle = '#362922';
    ctx.fillRect(120, 230, 1040, 18);
    ctx.strokeStyle = '#ff5492';
    ctx.lineWidth = 2;
    ctx.strokeRect(565, 110, 150, 56);
    ctx.fillStyle = '#ff9ec2';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BAR', 640, 148);

    // Suelo
    ctx.fillStyle = '#191a21';
    ctx.fillRect(-100, 380, LOGICAL_W + 200, 340);

    // Mesa de futbolin en primer plano (izquierda) y barra auxiliar (derecha)
    ctx.fillStyle = '#25262e';
    ctx.fillRect(150, 460, 390, 130);
    ctx.fillStyle = '#1b5e34';
    ctx.fillRect(172, 474, 346, 86);
    ctx.strokeStyle = '#9aa0ad';
    ctx.lineWidth = 3;
    for (var rx = 215; rx <= 475; rx += 52) {
      ctx.beginPath();
      ctx.moveTo(rx, 452);
      ctx.lineTo(rx, 574);
      ctx.stroke();
    }

    // Mesa alta con taburetes y vasos a la derecha
    ctx.fillStyle = '#2b2c35';
    ctx.fillRect(780, 470, 310, 28);
    ctx.fillRect(830, 498, 22, 110);
    ctx.fillRect(1020, 498, 22, 110);

    if (present.indexOf('bonnie') !== -1) {
      this._drawAnimatronicSilhouette(ctx, 'bonnie', 430, 315, 1.15, { dark: true, eyeGlow: 1, time: time });
    }
    if (present.indexOf('chica') !== -1) {
      this._drawAnimatronicSilhouette(ctx, 'chica', 830, 315, 1.15, { dark: true, eyeGlow: 1, time: time });
    }
    if (present.indexOf('freddy') !== -1) {
      this._drawAnimatronicSilhouette(ctx, 'freddy', 640, 260, 0.92, { dark: true, eyeGlow: 1, time: time });
    }
  };

  Renderer.prototype._drawCamPirateCove = function (ctx, foxy, time) {
    // CAM 1C: Rincon VIP con cortina y puff
    ctx.fillStyle = '#0d0b14';
    ctx.fillRect(-100, 0, LOGICAL_W + 200, LOGICAL_H);

    // Suelo y tira LED calida del rincon VIP
    ctx.fillStyle = '#1b1416';
    ctx.fillRect(-100, 500, LOGICAL_W + 200, 220);
    ctx.fillStyle = '#ff9c3b';
    ctx.fillRect(190, 36, 900, 4);

    // Cortina oscura del Rincon VIP (se abre segun foxy.stage: 0, 1, 2, 3)
    var gap = foxy.stage === 0 ? 12 : foxy.stage === 1 ? 130 : foxy.stage === 2 ? 260 : 340;
    ctx.fillStyle = '#2d1638';
    ctx.fillRect(190, 40, Math.max(80, 440 - gap / 2), 460);
    ctx.fillRect(650 + gap / 2, 40, Math.max(80, 440 - gap / 2), 460);

    // Navajitas segun su fase
    if (!foxy.running) {
      if (foxy.stage === 1) {
        this._drawAnimatronicSilhouette(ctx, 'foxy', 640, 310, 1.25, { dark: true, eyeGlow: 0.95, time: time });
      } else if (foxy.stage === 2) {
        this._drawAnimatronicSilhouette(ctx, 'foxy', 610, 330, 1.55, { dark: false, eyeGlow: 1.0, time: time });
      } else if (foxy.stage === 0) {
        this._drawGlowingEyes(ctx, 640, 290, 0, 3, '#ffae2b', 0.25);
      }
    }

    // Cartel "RINCON VIP" o "VOY A POR EL CHOCOLATE"
    ctx.save();
    ctx.translate(240, 430);
    ctx.rotate(-0.07);
    ctx.fillStyle = '#c8bea8';
    ctx.fillRect(0, 0, 230, 110);
    ctx.strokeStyle = '#302920';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, 230, 110);
    ctx.fillStyle = '#1b1714';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    if (foxy.running) {
      ctx.fillStyle = '#851010';
      ctx.fillText('VOY A POR EL', 115, 50);
      ctx.fillText('CHOCOLATE', 115, 78);
    } else {
      ctx.fillText('RINCÓN VIP', 115, 44);
      ctx.fillText('NO MOLESTAR', 115, 68);
      ctx.fillText('(PRIVADO)', 115, 92);
    }
    ctx.restore();
  };

  Renderer.prototype._drawCamHallway = function (ctx, side, present, time) {
    // CAM 2A (Pasillo Banos) y CAM 4A (Pasillo Entrada)
    ctx.fillStyle = '#09090f';
    ctx.fillRect(-100, 0, LOGICAL_W + 200, LOGICAL_H);

    // Tunel de pasillo del lokal
    ctx.fillStyle = '#171822';
    ctx.beginPath();
    ctx.moveTo(140, 0);
    ctx.lineTo(430, 160);
    ctx.lineTo(430, 520);
    ctx.lineTo(140, LOGICAL_H);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(1140, 0);
    ctx.lineTo(850, 160);
    ctx.lineTo(850, 520);
    ctx.lineTo(1140, LOGICAL_H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#111118';
    ctx.fillRect(430, 160, 420, 360);

    // Cartel WC (oeste) o SALIDA (este) + zocalo LED sutil
    ctx.fillStyle = side === 'west' ? '#243a4d' : '#1b4228';
    ctx.fillRect(580, 190, 120, 44);
    ctx.fillStyle = '#e5eef5';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(side === 'west' ? 'BAÑOS' : 'SALIDA', 640, 219);

    ctx.fillStyle = side === 'west' ? '#4de8ff' : '#9b4dff';
    ctx.fillRect(160, 516, 960, 4);

    // Suelo y cajas de refrescos apiladas
    ctx.fillStyle = '#1b1c24';
    ctx.fillRect(140, 520, 1000, 200);
    ctx.fillStyle = '#332822';
    ctx.fillRect(215, 455, 76, 65);
    ctx.fillRect(225, 405, 60, 50);

    if (present.indexOf('foxy_run') !== -1) {
      var runScale = 0.8 + ((time * 1.4) % 1) * 1.3;
      this._drawAnimatronicSilhouette(ctx, 'foxy_run', 640, 360, runScale, {
        dark: false,
        eyeGlow: 1,
        time: time
      });
    } else if (present.indexOf('bonnie') !== -1) {
      this._drawAnimatronicSilhouette(ctx, 'bonnie', 620, 355, 1.3, { dark: true, eyeGlow: 1, time: time });
    } else if (present.indexOf('chica') !== -1) {
      this._drawAnimatronicSilhouette(ctx, 'chica', 660, 355, 1.3, { dark: true, eyeGlow: 1, time: time });
    } else if (present.indexOf('freddy') !== -1) {
      this._drawAnimatronicSilhouette(ctx, 'freddy', 680, 340, 1.2, { dark: true, eyeGlow: 1, time: time });
    }
  };

  Renderer.prototype._drawCamCorner = function (ctx, side, present, time) {
    // CAM 2B (Esq. Nevera) y CAM 4B (Esq. Altavoz)
    ctx.fillStyle = '#0c0c12';
    ctx.fillRect(-100, 0, LOGICAL_W + 200, LOGICAL_H);

    // Paredes de esquina cercana a la oficina
    ctx.fillStyle = '#1a1a24';
    ctx.fillRect(160, 40, 960, 540);
    ctx.fillStyle = '#121118';
    ctx.fillRect(0, 550, LOGICAL_W, 170);

    if (side === 'west') {
      // Mini-nevera con pegatinas en CAM 2B
      ctx.fillStyle = '#2d323d';
      ctx.fillRect(195, 295, 155, 255);
      ctx.strokeStyle = '#14161c';
      ctx.lineWidth = 4;
      ctx.strokeRect(195, 295, 155, 255);
      ctx.fillStyle = '#687082';
      ctx.fillRect(326, 360, 10, 62);
      ctx.fillStyle = '#39e663';
      ctx.fillRect(220, 330, 36, 22);
      ctx.fillStyle = '#ff4488';
      ctx.fillRect(272, 410, 42, 26);
    } else {
      // Altavoz torre de fiesta (subwoofer) en CAM 4B
      ctx.fillStyle = '#14151a';
      ctx.fillRect(205, 270, 145, 280);
      ctx.strokeStyle = '#3a3d4a';
      ctx.lineWidth = 3;
      ctx.strokeRect(205, 270, 145, 280);
      ctx.strokeStyle = '#4de8ff';
      ctx.beginPath();
      ctx.arc(277, 355, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(277, 465, 52, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Poster distinto en esquina oeste (con aparicion rara de Axular) vs normas en esquina este
    ctx.fillStyle = '#282332';
    ctx.fillRect(420, 120, 180, 220);
    if (side === 'west' && present.indexOf('golden_freddy') !== -1) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(420, 120, 180, 220);
      ctx.clip();
      this._drawAnimatronicSilhouette(ctx, 'golden_freddy', 510, 220, 1.08, {
        dark: false,
        eyeGlow: 1,
        time: time
      });
      ctx.fillStyle = '#e02424';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DAME CHOCOLATE', 510, 326);
      ctx.restore();
    } else {
      ctx.fillStyle = '#b4ac98';
      ctx.font = 'bold 15px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(side === 'west' ? 'LOKAL ANDONI' : 'NORMAS DEL LOKAL', 510, 165);
      if (side !== 'west') {
        ctx.font = 'bold 11px monospace';
        ctx.fillText('PROHIBIDO ROBAR', 510, 215);
        ctx.fillText('EL CHOCOLATE', 510, 238);
      }
    }

    if (present.indexOf('bonnie') !== -1) {
      this._drawAnimatronicSilhouette(ctx, 'bonnie', 690, 330, 1.95, { dark: false, eyeGlow: 1, time: time });
    }
    if (present.indexOf('chica') !== -1) {
      this._drawAnimatronicSilhouette(ctx, 'chica', 660, 330, 1.95, { dark: false, eyeGlow: 1, time: time });
    }
    if (present.indexOf('freddy') !== -1) {
      this._drawAnimatronicSilhouette(ctx, 'freddy', 760, 350, 2.05, { dark: false, eyeGlow: 1, time: time });
    }
  };

  // --- JUMPSCARE Y FONDOS DE ESTADO ---

  Renderer.prototype.renderJumpscare = function (animatronicId, progress, time) {
    var ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = progress % 0.14 < 0.07 ? '#180507' : '#050507';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    var shakeX = (Math.random() - 0.5) * 78;
    var shakeY = (Math.random() - 0.5) * 68;
    var zoom = 2.6 + Math.min(1.8, progress * 2.5);

    ctx.translate(LOGICAL_W / 2 + shakeX, LOGICAL_H / 2 + 10 + shakeY);
    this._drawAnimatronicSilhouette(ctx, animatronicId || 'freddy', 0, -10, zoom, {
      dark: false,
      eyeGlow: 1,
      time: time
    });

    // Flashes estroboscopicos
    if (Math.random() < 0.35) {
      ctx.fillStyle = 'rgba(255, 220, 220, 0.14)';
      ctx.fillRect(-LOGICAL_W, -LOGICAL_H, LOGICAL_W * 2, LOGICAL_H * 2);
    }
    ctx.restore();

    this._drawStaticOverlay(0.28);
    this._drawCRTAndVignette(0.75);
  };

  Renderer.prototype.renderMenuBackground = function (time) {
    var ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = '#040407';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Freddy grande a la derecha temblando sutilmente con estatica
    var twitch = Math.sin(time * 3.1) > 0.94 ? (Math.random() - 0.5) * 18 : 0;
    this._drawAnimatronicSilhouette(ctx, 'freddy', 960 + twitch, 350, 2.4, {
      dark: Math.sin(time * 2.3) > 0.85,
      eyeGlow: 0.75 + Math.sin(time * 5) * 0.25,
      time: time
    });

    this._drawStaticOverlay(0.24);
    this._drawCRTAndVignette(0.82);
    ctx.restore();
  };

  Renderer.prototype.renderNightWinBackground = function (time) {
    var ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = '#05050a';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Particulas doradas suaves
    for (var i = 0; i < this.dust.length; i++) {
      var p = this.dust[i];
      var py = (p.y + time * p.vy * 2) % LOGICAL_H;
      if (py < 0) py += LOGICAL_H;
      ctx.fillStyle = 'rgba(255, 215, 110, ' + p.a + ')';
      ctx.beginPath();
      ctx.arc((p.x + time * p.vx) % LOGICAL_W, py, p.r * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    this._drawCRTAndVignette(0.72);
    ctx.restore();
  };

  Renderer.prototype.renderGameOverBackground = function () {
    var ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = '#060304';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    this._drawStaticOverlay(0.68);
    this._drawCRTAndVignette(0.84);
    ctx.restore();
  };

  Renderer.prototype.renderModelPreview = function (targetCanvas, id, opts) {
    if (!targetCanvas) return;
    var pCtx = targetCanvas.getContext('2d');
    var w = targetCanvas.width;
    var h = targetCanvas.height;
    opts = opts || {};

    pCtx.save();
    // Fondo de vitrina oscura con foco superior
    var bg = pCtx.createRadialGradient(w * 0.5, 48, 12, w * 0.5, h * 0.55, h * 0.85);
    if (opts.dark) {
      bg.addColorStop(0, '#141720');
      bg.addColorStop(1, '#040407');
    } else {
      bg.addColorStop(0, '#232736');
      bg.addColorStop(1, '#08090e');
    }
    pCtx.fillStyle = bg;
    pCtx.fillRect(0, 0, w, h);

    // Suelo sutil de escenario
    pCtx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    pCtx.fillRect(0, h - 30, w, 30);
    pCtx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    pCtx.lineWidth = 1;
    pCtx.beginPath();
    pCtx.moveTo(0, h - 30);
    pCtx.lineTo(w, h - 30);
    pCtx.stroke();

    // Dibujo centrado de cuerpo entero
    this._drawAnimatronicSilhouette(pCtx, id, w * 0.5, 76, 0.68, {
      dark: !!opts.dark,
      eyeGlow: 1,
      time: opts.time || 0
    });

    // Scanlines suaves en tarjeta
    pCtx.fillStyle = 'rgba(0,0,0,0.16)';
    for (var y = 0; y < h; y += 4) {
      pCtx.fillRect(0, y, w, 1);
    }
    pCtx.restore();
  };

  window.FNAF.Renderer = Renderer;
})();
