import * as THREE from 'three';
import { createCharacterModel, updateCharacterPose } from './models3d.js';

const texCache = {};

function makeTex(key, w, h, drawFn, repeatX = 1, repeatY = 1) {
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
  }
  t.needsUpdate = true;
  texCache[key] = t;
  return t;
}

function getBrickWallTex() {
  return makeTex('wall_brick', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2a2a36';
    ctx.fillRect(0, 0, w, h);
    const bh = 32;
    const bw = 64;
    for (let row = 0; row < h / bh; row++) {
      const offset = (row % 2) * (bw / 2);
      for (let col = -1; col < w / bw + 1; col++) {
        const shade = 60 + ((row * 7 + col * 13) & 15);
        ctx.fillStyle = `rgb(${shade}, ${shade - 2}, ${shade + 12})`;
        ctx.fillRect(col * bw + offset + 2, row * bh + 2, bw - 4, bh - 4);
      }
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.20)';
    ctx.fillRect(0, h - 22, w, 22);
  }, 3, 2);
}

function getFloorTex() {
  return makeTex('floor_concrete', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#222430';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#323444';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      const p = (i * w) / 4;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
    }
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.16)';
      ctx.fillRect((i * 53) % w, (i * 97) % h, 5, 5);
    }
  }, 8, 10);
}

function getNeonSignTex(text, bg, stroke, fg) {
  return makeTex('sign_' + text, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = fg;
    ctx.font = 'bold 54px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2);
  });
}

function getPosterRatTex() {
  return makeTex('poster_rat', 256, 340, (ctx, w, h) => {
    ctx.fillStyle = '#171923';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3b4054';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#4de8ff';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LOKAL ANDONI', w / 2, 42);

    // Silueta estilizada de Rat con gorra de leopardo y nariz tocable
    ctx.fillStyle = '#1c1d24';
    ctx.fillRect(68, 195, 120, 125);
    ctx.fillStyle = '#dcb392';
    ctx.beginPath();
    ctx.arc(w / 2, 148, 52, 0, Math.PI * 2);
    ctx.fill();
    // Barba
    ctx.fillStyle = '#1c1512';
    ctx.beginPath();
    ctx.arc(w / 2, 158, 50, 0.15, Math.PI - 0.15);
    ctx.fill();
    // Gorra leopardo
    ctx.fillStyle = '#d49a3a';
    ctx.beginPath();
    ctx.arc(w / 2, 118, 50, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(72, 112, 112, 12);
    // Ojos cian
    ctx.fillStyle = '#36e8ff';
    ctx.fillRect(102, 134, 14, 10);
    ctx.fillRect(140, 134, 14, 10);
    // Nariz roja/oscura destacada
    ctx.fillStyle = '#241814';
    ctx.beginPath();
    ctx.arc(w / 2, 154, 10, 0, Math.PI * 2);
    ctx.fill();
  });
}

function getPosterAxularTex() {
  return makeTex('poster_axular', 256, 340, (ctx, w, h) => {
    ctx.fillStyle = '#160c10';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#ffe66b';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('IT\'S ME', w / 2, 46);
    ctx.fillStyle = '#e3bfa5';
    ctx.beginPath();
    ctx.arc(w / 2, 162, 46, 0, Math.PI * 2);
    ctx.fill();
    // Flequillo oscuro despeinado y cejas pobladas
    ctx.fillStyle = '#261b14';
    ctx.beginPath();
    ctx.arc(w / 2, 134, 48, Math.PI, 0);
    ctx.fill();
    for (let s = -3; s <= 3; s++) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + s * 12 - 6, 130);
      ctx.lineTo(w / 2 + s * 12, 149 + (s % 2) * 5);
      ctx.lineTo(w / 2 + s * 12 + 6, 130);
      ctx.fill();
    }
    ctx.fillStyle = '#181412';
    ctx.fillRect(92, 146, 28, 6);
    ctx.fillRect(136, 146, 28, 6);
    ctx.fillStyle = '#000';
    ctx.fillRect(96, 154, 22, 14);
    ctx.fillRect(138, 154, 22, 14);
    ctx.fillStyle = '#ffe66b';
    ctx.fillRect(104, 158, 8, 8);
    ctx.fillRect(146, 158, 8, 8);
    // Morritos
    ctx.fillStyle = '#c86460';
    ctx.fillRect(114, 186, 28, 10);
    // Cuello de sudadera negra + cordones
    ctx.fillStyle = '#111216';
    ctx.fillRect(72, 214, 112, 60);
    ctx.fillStyle = '#333642';
    ctx.fillRect(112, 218, 4, 34);
    ctx.fillRect(140, 218, 4, 34);
    ctx.fillStyle = '#ff4444';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('DAME CHOCO', w / 2, 298);
  });
}

function getRulesTex() {
  return makeTex('poster_rules', 256, 300, (ctx, w, h) => {
    ctx.fillStyle = '#d4cab0';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1c1d24';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NORMAS LOKAL', w / 2, 42);
    ctx.font = '18px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('1. Recoger latas', 22, 92);
    ctx.fillText('2. Pagar el bote', 22, 130);
    ctx.fillText('3. Cuidar la Play', 22, 168);
    ctx.fillStyle = '#8b1616';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('4. NO TOCAR EL', 22, 214);
    ctx.fillText('   CHOCOLATE', 22, 240);
  });
}

function getLabelTex(key, text, bg, fg, fontPx = 42) {
  return makeTex('lbl_' + key, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = fg;
    ctx.font = `bold ${fontPx}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2);
  });
}

function addBox(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

export function createLokalScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06070c);
  scene.fog = new THREE.FogExp2(0x07080f, 0.018);

  const wallMat = new THREE.MeshStandardMaterial({ map: getBrickWallTex(), roughness: 0.85, metalness: 0.04 });
  const darkWallMat = new THREE.MeshStandardMaterial({ color: 0x353746, roughness: 0.88 });
  const floorMat = new THREE.MeshStandardMaterial({ map: getFloorTex(), roughness: 0.82, metalness: 0.06 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x20222d, roughness: 0.9 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x54596b, roughness: 0.42, metalness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x8fb8d6,
    transparent: true,
    opacity: 0.14,
    roughness: 0.15,
    metalness: 0.1
  });

  // Iluminacion base ambiental
  const hemi = new THREE.HemisphereLight(0xaec2eb, 0x3e4257, 0.34);
  scene.add(hemi);

  // Suelo y techo general cubriendo todo el Lokal (-13.5..12.5 en X, -26..4 en Z)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 30), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(-0.5, 0, -11);
  scene.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(26, 30), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(-0.5, 3.25, -11);
  scene.add(ceiling);

  const interactables = [];

  // =========================================================
  // 1. OFICINA ("TÚ / CHOCOLATE", X: -3.1..3.1, Z: -2.2..2.1)
  // =========================================================
  const officeGroup = new THREE.Group();
  scene.add(officeGroup);

  const officeLight = new THREE.PointLight(0xeef3ff, 4.5, 8.0, 1.1);
  officeLight.position.set(0, 2.75, -0.35);
  officeGroup.add(officeLight);

  // Pared frontal (Z = -2.2) y trasera (Z = 2.1)
  addBox(officeGroup, 6.2, 3.25, 0.18, wallMat, 0, 1.625, -2.2);
  addBox(officeGroup, 6.2, 3.25, 0.18, darkWallMat, 0, 1.625, 2.15);

  // Tiras LED neon en pared frontal
  const purpleLedMat = new THREE.MeshStandardMaterial({
    color: 0xb774ff,
    emissive: 0x9b4dff,
    emissiveIntensity: 2.2
  });
  const cyanLedMat = new THREE.MeshStandardMaterial({
    color: 0x4de8ff,
    emissive: 0x26d4ff,
    emissiveIntensity: 2.0
  });
  addBox(officeGroup, 5.8, 0.05, 0.04, purpleLedMat, 0, 2.95, -2.09);
  addBox(officeGroup, 5.8, 0.045, 0.04, cyanLedMat, 0, 1.15, -2.09);

  // Cartel neon LOKAL ANDONI
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 0.52),
    new THREE.MeshBasicMaterial({ map: getNeonSignTex('LOKAL ANDONI', '#111018', '#ff4488', '#ffd1e3') })
  );
  signMesh.position.set(0, 2.52, -2.09);
  officeGroup.add(signMesh);

  // Poster de Rat (con hitbox en la nariz)
  const posterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 1.0),
    new THREE.MeshStandardMaterial({ map: getPosterRatTex(), roughness: 0.75 })
  );
  posterMesh.position.set(-1.35, 1.88, -2.09);
  officeGroup.add(posterMesh);

  const noseHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.22, 0.12),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  noseHit.position.set(-1.35, 1.90, -2.04);
  noseHit.userData.action = 'freddyNose';
  officeGroup.add(noseHit);
  interactables.push(noseHit);

  // Cartel Normas del Lokal
  const rulesMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.78),
    new THREE.MeshStandardMaterial({ map: getRulesTex(), roughness: 0.85 })
  );
  rulesMesh.position.set(1.38, 1.88, -2.09);
  officeGroup.add(rulesMesh);

  // Escritorio de control
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x454354, roughness: 0.72 });
  addBox(officeGroup, 3.8, 0.08, 1.05, deskMat, 0, 0.86, -1.42);
  addBox(officeGroup, 3.4, 0.82, 0.82, darkWallMat, 0, 0.41, -1.48);

  // 3 monitores retro sobre el escritorio
  for (const [mx, mz, ry] of [[-1.35, -1.62, 0.25], [1.32, -1.60, -0.22], [1.46, -1.35, -0.45]]) {
    addBox(officeGroup, 0.46, 0.36, 0.34, metalMat, mx, 1.08, mz, 0, ry, 0);
    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x0b161a, emissive: 0x16424a, emissiveIntensity: 0.9 })
    );
    scr.position.set(mx + Math.sin(ry) * 0.175, 1.09, mz + Math.cos(ry) * 0.175);
    scr.rotation.y = ry;
    officeGroup.add(scr);
  }

  // Ventilador animado en el centro-derecha del escritorio
  const fanGroup = new THREE.Group();
  fanGroup.position.set(0.32, 0.90, -1.32);
  officeGroup.add(fanGroup);
  addBox(fanGroup, 0.24, 0.04, 0.22, metalMat, 0, 0.02, 0);
  addBox(fanGroup, 0.06, 0.22, 0.06, metalMat, 0, 0.14, 0);
  const fanCage = new THREE.Mesh(
    new THREE.TorusGeometry(0.20, 0.015, 8, 24),
    metalMat
  );
  fanCage.position.set(0, 0.30, 0);
  fanGroup.add(fanCage);
  const fanBlades = new THREE.Group();
  fanBlades.position.set(0, 0.30, 0.01);
  fanGroup.add(fanBlades);
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.17, 0.01), metalMat);
    blade.rotation.z = (b * Math.PI) / 2;
    blade.position.set(Math.sin(blade.rotation.z) * 0.09, Math.cos(blade.rotation.z) * 0.09, 0);
    fanBlades.add(blade);
  }

  // Caja de Chocolate (clicable) con 5 tabletas
  const chocoBoxGroup = new THREE.Group();
  chocoBoxGroup.position.set(-0.45, 0.90, -1.30);
  officeGroup.add(chocoBoxGroup);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5d371c, roughness: 0.8 });
  addBox(chocoBoxGroup, 0.56, 0.20, 0.34, woodMat, 0, 0.10, 0);
  const chocoLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.12),
    new THREE.MeshBasicMaterial({ map: getLabelTex('CHOCO_BOX', 'CHOCOLATE', '#e8cfa4', '#3a1d0b', 38) })
  );
  chocoLabel.position.set(0, 0.10, 0.172);
  chocoBoxGroup.add(chocoLabel);

  const chocoBars = [];
  const barColors = [0xd9b038, 0xc42b38, 0x4de8ff, 0x9b4dff, 0x39e663];
  for (let cb = 0; cb < 5; cb++) {
    const bar = new THREE.Group();
    bar.position.set(-0.18 + cb * 0.09, 0.23, 0);
    addBox(bar, 0.072, 0.10, 0.035, new THREE.MeshStandardMaterial({ color: barColors[cb], roughness: 0.5 }), 0, 0, 0);
    addBox(bar, 0.062, 0.06, 0.03, new THREE.MeshStandardMaterial({ color: 0x4a2411, roughness: 0.7 }), 0, 0.07, 0);
    chocoBoxGroup.add(bar);
    chocoBars.push(bar);
  }

  // Tarro de crema de cacao + lata energética
  addBox(officeGroup, 0.16, 0.22, 0.16, new THREE.MeshStandardMaterial({ color: 0x3b1c0c, roughness: 0.7 }), -0.08, 1.01, -1.28);
  addBox(officeGroup, 0.18, 0.04, 0.18, new THREE.MeshStandardMaterial({ color: 0xf2ede2, roughness: 0.6 }), -0.08, 1.13, -1.28);
  const can = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.21, 12),
    new THREE.MeshStandardMaterial({ color: 0x1a1e22, emissive: 0x124422, emissiveIntensity: 0.4 })
  );
  can.position.set(0.84, 1.005, -1.25);
  officeGroup.add(can);

  // Telefono movil de Kebab Lokal sobre el escritorio
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(0.74, 0.905, -1.10);
  phoneGroup.rotation.y = -0.25;
  officeGroup.add(phoneGroup);
  addBox(phoneGroup, 0.13, 0.018, 0.24, new THREE.MeshStandardMaterial({ color: 0x15171e, roughness: 0.45 }), 0, 0.01, 0);
  const phoneScreenMat = new THREE.MeshStandardMaterial({
    color: 0x16241d,
    emissive: 0x28ff68,
    emissiveIntensity: 0.08,
    roughness: 0.25
  });
  const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.19), phoneScreenMat);
  phoneScreen.rotation.x = -Math.PI / 2;
  phoneScreen.position.set(0, 0.02, 0);
  phoneGroup.add(phoneScreen);

  // Objetos progresivos desbloqueables sobre el escritorio (1 por noche superada)
  const deskUnlocks = {};

  // Noche 1 superada -> Cenicero metalico con ceniza y colilla decorativa
  const ashtrayGroup = new THREE.Group();
  ashtrayGroup.position.set(-0.92, 0.90, -1.16);
  ashtrayGroup.visible = false;
  officeGroup.add(ashtrayGroup);
  const ashMetal = new THREE.MeshStandardMaterial({ color: 0x5c6270, metalness: 0.72, roughness: 0.3 });
  const ashRim = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.05, 16), ashMetal);
  ashRim.position.y = 0.025;
  ashtrayGroup.add(ashRim);
  const ashPit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.012, 16),
    new THREE.MeshStandardMaterial({ color: 0x2a2b30, roughness: 0.95 })
  );
  ashPit.position.y = 0.048;
  ashtrayGroup.add(ashPit);
  deskUnlocks.ashtray = ashtrayGroup;

  // Noche 2 superada -> Nintendo Switch con Joy-Con azul/rojo
  const nintendoGroup = new THREE.Group();
  nintendoGroup.position.set(0.86, 0.96, -1.52);
  nintendoGroup.rotation.set(-0.18, -0.32, 0);
  nintendoGroup.visible = false;
  officeGroup.add(nintendoGroup);
  addBox(nintendoGroup, 0.25, 0.14, 0.025, new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.5 }), 0, 0, 0);
  addBox(nintendoGroup, 0.055, 0.14, 0.027, new THREE.MeshStandardMaterial({ color: 0x18a8ff, roughness: 0.4 }), -0.15, 0, 0);
  addBox(nintendoGroup, 0.055, 0.14, 0.027, new THREE.MeshStandardMaterial({ color: 0xff3848, roughness: 0.4 }), 0.15, 0, 0);
  const nintendoScr = new THREE.Mesh(
    new THREE.PlaneGeometry(0.21, 0.115),
    new THREE.MeshStandardMaterial({ color: 0x142636, emissive: 0x22a8ee, emissiveIntensity: 0.9 })
  );
  nintendoScr.position.set(0, 0, 0.014);
  nintendoGroup.add(nintendoScr);
  deskUnlocks.nintendo = nintendoGroup;

  // Noche 3 superada -> Soporte + Auriculares gaming RGB
  const headsetGroup = new THREE.Group();
  headsetGroup.position.set(-1.04, 0.90, -1.55);
  headsetGroup.rotation.y = 0.35;
  headsetGroup.visible = false;
  officeGroup.add(headsetGroup);
  addBox(headsetGroup, 0.16, 0.025, 0.14, metalMat, 0, 0.012, 0);
  addBox(headsetGroup, 0.03, 0.32, 0.03, metalMat, 0, 0.17, 0);
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x1c1e26, roughness: 0.5 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 18, Math.PI), bandMat);
  band.position.set(0, 0.25, 0);
  headsetGroup.add(band);
  const rgbMat = new THREE.MeshStandardMaterial({ color: 0x38ffaa, emissive: 0x24e08a, emissiveIntensity: 1.4 });
  for (const sx of [-0.11, 0.11]) {
    addBox(headsetGroup, 0.045, 0.09, 0.075, bandMat, sx, 0.19, 0);
    addBox(headsetGroup, 0.012, 0.06, 0.05, rgbMat, sx + (sx > 0 ? 0.024 : -0.024), 0.19, 0);
  }
  deskUnlocks.headset = headsetGroup;

  // Noche 4 superada -> Trofeo Mini-Balon del futbolin
  const miniBallGroup = new THREE.Group();
  miniBallGroup.position.set(0.04, 0.90, -1.66);
  miniBallGroup.visible = false;
  officeGroup.add(miniBallGroup);
  addBox(miniBallGroup, 0.14, 0.05, 0.14, metalMat, 0, 0.025, 0);
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0xf4f4f8, roughness: 0.4 })
  );
  ball.position.y = 0.12;
  miniBallGroup.add(ball);
  deskUnlocks.miniBall = miniBallGroup;

  // Noche 5 superada -> Estrella / Copa Dorada de Lokal Andoni
  const goldTrophyGroup = new THREE.Group();
  goldTrophyGroup.position.set(-0.45, 0.90, -1.68);
  goldTrophyGroup.visible = false;
  officeGroup.add(goldTrophyGroup);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd740,
    emissive: 0x9e720a,
    emissiveIntensity: 0.55,
    metalness: 0.85,
    roughness: 0.22
  });
  addBox(goldTrophyGroup, 0.16, 0.06, 0.16, new THREE.MeshStandardMaterial({ color: 0x1a1510, roughness: 0.6 }), 0, 0.03, 0);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.12, 12), goldMat);
  stem.position.y = 0.11;
  goldTrophyGroup.add(stem);
  const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
  starCore.position.y = 0.24;
  goldTrophyGroup.add(starCore);
  deskUnlocks.goldTrophy = goldTrophyGroup;

  // Cuadro de Plomos en pared trasera (girarse 180 grados para subir interruptor)
  const breakerGroup = new THREE.Group();
  breakerGroup.position.set(0, 1.52, 2.04);
  breakerGroup.rotation.y = Math.PI;
  officeGroup.add(breakerGroup);

  addBox(breakerGroup, 0.72, 0.92, 0.14, metalMat, 0, 0, 0);
  addBox(breakerGroup, 0.60, 0.76, 0.03, new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.75 }), 0, -0.02, 0.075);

  const breakerLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.15),
    new THREE.MeshBasicMaterial({ map: getLabelTex('BREAKER_LBL', '⚡ PLOMOS', '#14171f', '#ffd84d', 42) })
  );
  breakerLabel.position.set(0, 0.30, 0.095);
  breakerGroup.add(breakerLabel);

  const breakerLedMat = new THREE.MeshStandardMaterial({
    color: 0x22ee66,
    emissive: 0x22ee66,
    emissiveIntensity: 1.4
  });
  const breakerLed = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), breakerLedMat);
  breakerLed.position.set(0.20, 0.14, 0.095);
  breakerGroup.add(breakerLed);

  const breakerLeverGroup = new THREE.Group();
  breakerLeverGroup.position.set(0, -0.06, 0.09);
  breakerLeverGroup.rotation.x = -0.45; // -0.45 = arriba (ON), 0.58 = saltado (OFF)
  breakerGroup.add(breakerLeverGroup);
  addBox(breakerLeverGroup, 0.10, 0.24, 0.06, new THREE.MeshStandardMaterial({ color: 0x454a56, metalness: 0.7, roughness: 0.35 }), 0, 0.10, 0.03);
  addBox(breakerLeverGroup, 0.24, 0.07, 0.08, new THREE.MeshStandardMaterial({ color: 0xd93030, emissive: 0x440808, emissiveIntensity: 0.6 }), 0, 0.22, 0.05);

  const breakerHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.05, 0.45),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  breakerHit.position.set(0, 0, 0.14);
  breakerHit.userData.action = 'breakerSwitch';
  breakerGroup.add(breakerHit);
  interactables.push(breakerHit);

  // Silueta fantasma no letal para alucinaciones de paranoia
  const phantomGroup = new THREE.Group();
  phantomGroup.visible = false;
  officeGroup.add(phantomGroup);
  const phantomDarkMat = new THREE.MeshStandardMaterial({ color: 0x0b0c12, roughness: 0.9, transparent: true, opacity: 0.78 });
  addBox(phantomGroup, 0.44, 0.78, 0.24, phantomDarkMat, 0, 1.12, 0);
  addBox(phantomGroup, 0.28, 0.30, 0.26, phantomDarkMat, 0, 1.66, 0);
  const phantomEyeMat = new THREE.MeshBasicMaterial({ color: 0xffd8d8 });
  addBox(phantomGroup, 0.05, 0.03, 0.03, phantomEyeMat, -0.06, 1.69, 0.14);
  addBox(phantomGroup, 0.05, 0.03, 0.03, phantomEyeMat, 0.06, 1.69, 0.14);

  // Paredes laterales de oficina con puerta (Z: -1.1..0.3) y ventana (Z: -1.95..-1.25)
  function buildSideWall(side) {
    const x = side === 'left' ? -3.1 : 3.1;
    // Pilar trasero junto a la puerta (Z: 0.3..2.15)
    addBox(officeGroup, 0.18, 3.25, 1.85, wallMat, x, 1.625, 1.225);
    // Dintel superior sobre puerta (Z: -1.1..0.3, Y: 2.35..3.25)
    addBox(officeGroup, 0.18, 0.90, 1.40, wallMat, x, 2.80, -0.40);
    // Pilar entre puerta y ventana (Z: -1.25..-1.1)
    addBox(officeGroup, 0.18, 3.25, 0.15, wallMat, x, 1.625, -1.175);
    // Pared debajo de ventana (Z: -2.2..-1.25, Y: 0..0.95)
    addBox(officeGroup, 0.18, 0.95, 0.95, wallMat, x, 0.475, -1.725);
    // Pared encima de ventana (Y: 2.15..3.25)
    addBox(officeGroup, 0.18, 1.10, 0.95, wallMat, x, 2.70, -1.725);
    // Pilar frontal junto a esquina (Z: -2.2..-1.95)
    addBox(officeGroup, 0.18, 3.25, 0.25, wallMat, x, 1.625, -2.075);

    // Cristal de ventana lateral
    const winPane = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.20, 0.70), glassMat);
    winPane.position.set(x, 1.55, -1.60);
    officeGroup.add(winPane);

    // Marco metalico de puerta
    addBox(officeGroup, 0.22, 2.35, 0.08, metalMat, x, 1.175, -1.08);
    addBox(officeGroup, 0.22, 2.35, 0.08, metalMat, x, 1.175, 0.28);
    addBox(officeGroup, 0.22, 0.10, 1.44, metalMat, x, 2.35, -0.40);

    // Puerta metalica deslizable
    const doorGroup = new THREE.Group();
    const doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 2.34, 1.32),
      new THREE.MeshStandardMaterial({ color: 0x3f4350, metalness: 0.75, roughness: 0.35 })
    );
    doorGroup.add(doorMesh);
    for (let s = -0.8; s <= 0.8; s += 0.4) {
      addBox(doorGroup, 0.125, 0.09, 1.28, new THREE.MeshStandardMaterial({ color: 0xd4a428, roughness: 0.5 }), 0, s, 0);
    }
    doorGroup.position.set(x, 3.50, -0.40); // abierta arriba
    officeGroup.add(doorGroup);

    // Panel fisico 3D de control (Puerta + Luz) junto a la puerta
    const panel = new THREE.Group();
    const px = side === 'left' ? -2.96 : 2.96;
    panel.position.set(px, 1.36, 0.44);
    panel.rotation.y = side === 'left' ? Math.PI / 2 - 0.22 : -Math.PI / 2 + 0.22;
    officeGroup.add(panel);

    addBox(panel, 0.44, 0.86, 0.10, metalMat, 0, 0, 0);

    const doorBtnMat = new THREE.MeshStandardMaterial({
      color: 0xc92a2a,
      emissive: 0xc92a2a,
      emissiveIntensity: 0.8,
      roughness: 0.4
    });
    const doorBtn = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.08), doorBtnMat);
    doorBtn.position.set(0, 0.18, 0.07);
    panel.add(doorBtn);

    const doorBtnLbl = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.12),
      new THREE.MeshBasicMaterial({ map: getLabelTex('BTN_DOOR', 'PUERTA', '#00000000', '#ffffff', 44), transparent: true })
    );
    doorBtnLbl.position.set(0, 0.18, 0.112);
    panel.add(doorBtnLbl);

    const doorHit = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.40, 0.28),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    doorHit.position.set(0, 0.18, 0.10);
    doorHit.userData.action = side === 'left' ? 'leftDoor' : 'rightDoor';
    panel.add(doorHit);
    interactables.push(doorHit);

    const lightBtnMat = new THREE.MeshStandardMaterial({
      color: 0xd8dce6,
      emissive: 0x333640,
      emissiveIntensity: 0.3,
      roughness: 0.35
    });
    const lightBtn = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.08), lightBtnMat);
    lightBtn.position.set(0, -0.18, 0.07);
    panel.add(lightBtn);

    const lightBtnLbl = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.12),
      new THREE.MeshBasicMaterial({ map: getLabelTex('BTN_LIGHT', 'LUZ', '#00000000', '#181a20', 48), transparent: true })
    );
    lightBtnLbl.position.set(0, -0.18, 0.112);
    panel.add(lightBtnLbl);

    const lightHit = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.40, 0.28),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    lightHit.position.set(0, -0.18, 0.10);
    lightHit.userData.action = side === 'left' ? 'leftLight' : 'rightLight';
    panel.add(lightHit);
    interactables.push(lightHit);

    const hallLight = new THREE.PointLight(0xfff1c4, 0, 8.5, 1.2);
    hallLight.position.set(side === 'left' ? -3.72 : 3.72, 2.05, -1.20);
    officeGroup.add(hallLight);

    // Cortina negra exterior para mantener pasillo y ventana 100% oscuros sin luz
    const darkMask = new THREE.Mesh(
      new THREE.PlaneGeometry(2.65, 2.95),
      new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide })
    );
    darkMask.rotation.y = Math.PI / 2;
    darkMask.position.set(side === 'left' ? -3.20 : 3.20, 1.50, -0.85);
    officeGroup.add(darkMask);

    return { doorGroup, doorBtnMat, lightBtnMat, hallLight, darkMask };
  }

  const leftSide = buildSideWall('left');
  const rightSide = buildSideWall('right');

  // =========================================================
  // 2. SALAS DEL PLANO LOKAL ANDONI
  // =========================================================

  // --- CAM 1A: Zona Sofas + Tele + Consola (X: -5..5, Z: -24..-18) ---
  const cam1aGroup = new THREE.Group();
  scene.add(cam1aGroup);
  addBox(cam1aGroup, 10, 3.25, 0.2, wallMat, 0, 1.625, -24.0);
  addBox(cam1aGroup, 0.2, 3.25, 6.0, wallMat, -5.0, 1.625, -21.0);
  addBox(cam1aGroup, 0.2, 3.25, 6.0, wallMat, 5.0, 1.625, -21.0);
  // Tira LED morada fondo
  addBox(cam1aGroup, 9.6, 0.06, 0.05, purpleLedMat, 0, 2.95, -23.88);
  // Tele colgada proyectando luz azulada
  addBox(cam1aGroup, 1.9, 1.15, 0.12, new THREE.MeshStandardMaterial({ color: 0x111218 }), 0, 2.15, -23.84);
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.72, 0.98),
    new THREE.MeshStandardMaterial({ color: 0x266cff, emissive: 0x2a7bff, emissiveIntensity: 2.2 })
  );
  tvScreen.position.set(0, 2.15, -23.77);
  cam1aGroup.add(tvScreen);

  const tvBlueLight = new THREE.PointLight(0x4a8eff, 4.8, 13.0, 1.4);
  tvBlueLight.position.set(0, 2.1, -22.8);
  cam1aGroup.add(tvBlueLight);

  // Sofas oscuros en L
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x2a233b, roughness: 0.85 });
  addBox(cam1aGroup, 3.6, 0.45, 0.95, sofaMat, 0, 0.225, -23.2);
  addBox(cam1aGroup, 3.6, 0.55, 0.22, sofaMat, 0, 0.65, -23.58);
  addBox(cam1aGroup, 0.95, 0.45, 2.2, sofaMat, -2.6, 0.225, -21.7);
  addBox(cam1aGroup, 0.22, 0.55, 2.2, sofaMat, -2.98, 0.65, -21.7);

  // Mesa baja con consola emitiendo luz verde
  addBox(cam1aGroup, 1.5, 0.36, 0.85, new THREE.MeshStandardMaterial({ color: 0x222026 }), 0.2, 0.18, -21.3);
  addBox(cam1aGroup, 0.44, 0.10, 0.32, new THREE.MeshStandardMaterial({ color: 0x101218 }), 0.2, 0.41, -21.3);
  const consoleLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.03, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x29ff6e, emissive: 0x24ff66, emissiveIntensity: 3.0 })
  );
  consoleLed.position.set(0.2, 0.46, -21.14);
  cam1aGroup.add(consoleLed);

  const consoleGreenLight = new THREE.PointLight(0x28ff6e, 2.8, 7.0, 1.5);
  consoleGreenLight.position.set(0.2, 0.72, -21.1);
  cam1aGroup.add(consoleGreenLight);

  // --- CAM 1B: Barra y Futbolin (X: -6..6, Z: -18..-9) ---
  const cam1bGroup = new THREE.Group();
  scene.add(cam1bGroup);
  addBox(cam1bGroup, 0.2, 3.25, 9.0, wallMat, -6.0, 1.625, -13.5);
  addBox(cam1bGroup, 0.2, 3.25, 6.5, wallMat, 6.0, 1.625, -14.75);
  // Futbolin 3D en (-1.3, 0, -14.2)
  const foosGroup = new THREE.Group();
  foosGroup.position.set(-1.3, 0, -14.2);
  cam1bGroup.add(foosGroup);
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x4f2c16, roughness: 0.72 });
  for (const [lx, lz] of [[-0.95, -0.52], [0.95, -0.52], [-0.95, 0.52], [0.95, 0.52]]) {
    addBox(foosGroup, 0.12, 0.82, 0.12, metalMat, lx, 0.41, lz);
  }
  addBox(foosGroup, 2.2, 0.24, 1.24, woodDarkMat, 0, 0.90, 0);
  addBox(
    foosGroup, 1.98, 0.04, 1.04,
    new THREE.MeshStandardMaterial({ color: 0x167838, roughness: 0.75 }),
    0, 1.03, 0
  );
  addBox(foosGroup, 0.04, 0.05, 1.04, new THREE.MeshStandardMaterial({ color: 0xffffff }), 0, 1.04, 0);
  const redTeam = new THREE.MeshStandardMaterial({ color: 0xd93636, roughness: 0.5 });
  const blueTeam = new THREE.MeshStandardMaterial({ color: 0x2c6dff, roughness: 0.5 });
  for (let r = 0; r < 6; r++) {
    const rx = -0.75 + r * 0.30;
    addBox(foosGroup, 0.025, 0.025, 1.56, metalMat, rx, 1.12, 0);
    const pMat = r % 2 === 0 ? redTeam : blueTeam;
    for (let p = -1; p <= 1; p++) {
      addBox(foosGroup, 0.05, 0.14, 0.07, pMat, rx, 1.09, p * 0.28);
    }
  }
  // Barra de bar a la derecha
  addBox(cam1bGroup, 1.1, 1.08, 4.6, woodDarkMat, 4.2, 0.54, -13.6);
  addBox(cam1bGroup, 1.28, 0.08, 4.8, deskMat, 4.15, 1.10, -13.6);
  for (let s = 0; s < 4; s++) {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.74, 12), metalMat);
    stool.position.set(3.2, 0.37, -15.0 + s * 0.95);
    cam1bGroup.add(stool);
  }
  const cam1bLight = new THREE.PointLight(0xffcf8f, 4.0, 14.0, 1.5);
  cam1bLight.position.set(0.2, 2.85, -13.8);
  cam1bGroup.add(cam1bLight);

  // --- CAM 1C: Rincon VIP (X: -11.5..-6, Z: -15..-9) ---
  const cam1cGroup = new THREE.Group();
  scene.add(cam1cGroup);
  addBox(cam1cGroup, 5.5, 3.25, 0.2, wallMat, -8.75, 1.625, -15.0);
  addBox(cam1cGroup, 0.2, 3.25, 6.0, wallMat, -11.5, 1.625, -12.0);
  addBox(cam1cGroup, 5.5, 3.25, 0.2, wallMat, -8.75, 1.625, -9.0);
  // Letrero VIP + cartel FUERA DE SERVICIO
  const vipSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 0.45),
    new THREE.MeshBasicMaterial({ map: getNeonSignTex('RINCÓN VIP', '#160922', '#b354ff', '#f3c4ff') })
  );
  vipSign.position.set(-9.1, 2.75, -11.95);
  cam1cGroup.add(vipSign);

  // Cortinas moradas animadas por fases de Navajitas (stage 0..3)
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0x521d6b, roughness: 0.9 });
  const leftCurtain = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.9, 0.14), curtainMat);
  leftCurtain.position.set(-10.05, 1.45, -12.0);
  const rightCurtain = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.9, 0.14), curtainMat);
  rightCurtain.position.set(-8.15, 1.45, -12.0);
  cam1cGroup.add(leftCurtain, rightCurtain);

  const vipLight = new THREE.PointLight(0xb254ff, 4.2, 11.0, 1.5);
  vipLight.position.set(-8.6, 2.75, -10.8);
  cam1cGroup.add(vipLight);

  // --- CAM 2A: Pasillo Banos Oeste (X: -6.5..-3.5, Z: -9..-3.5) ---
  const cam2aGroup = new THREE.Group();
  scene.add(cam2aGroup);
  addBox(cam2aGroup, 0.2, 3.25, 5.5, wallMat, -6.5, 1.625, -6.25);
  addBox(cam2aGroup, 0.2, 3.25, 5.5, wallMat, -3.5, 1.625, -6.25);
  // Puertas WC laterales + cartel ASEOS
  addBox(cam2aGroup, 0.12, 2.25, 1.05, new THREE.MeshStandardMaterial({ color: 0x262933 }), -6.38, 1.125, -7.2);
  const wcSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.34),
    new THREE.MeshBasicMaterial({ map: getLabelTex('WC', 'ASEOS', '#141a24', '#8ce8ff', 44) })
  );
  wcSign.position.set(-6.36, 2.48, -7.2);
  wcSign.rotation.y = Math.PI / 2;
  cam2aGroup.add(wcSign);
  const westHallLight = new THREE.PointLight(0x9fc4ff, 3.8, 12.0, 1.5);
  westHallLight.position.set(-5.0, 2.85, -6.4);
  cam2aGroup.add(westHallLight);

  // --- CAM 2B: Esquina Nevera (X: -6.5..-3.1, Z: -3.5..2.1) ---
  const cam2bGroup = new THREE.Group();
  scene.add(cam2bGroup);
  addBox(cam2bGroup, 0.2, 3.25, 5.6, wallMat, -6.5, 1.625, -0.7);
  addBox(cam2bGroup, 3.4, 3.25, 0.2, wallMat, -4.8, 1.625, 2.1);
  // Nevera iluminada con puerta de cristal y latas dentro
  const fridgeGroup = new THREE.Group();
  fridgeGroup.position.set(-5.85, 0, 1.25);
  cam2bGroup.add(fridgeGroup);
  addBox(fridgeGroup, 1.02, 2.10, 0.85, metalMat, 0, 1.05, 0);
  const fridgeBackGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 1.78),
    new THREE.MeshStandardMaterial({ color: 0xbef5ff, emissive: 0x5cd8ff, emissiveIntensity: 1.8 })
  );
  fridgeBackGlow.position.set(0, 1.08, -0.43);
  fridgeBackGlow.rotation.y = Math.PI;
  fridgeGroup.add(fridgeBackGlow);
  // Botellas de colores dentro (visibles desde la camara mirando al sur)
  const bottleColors = [0x29e35d, 0x3b8eff, 0xff4c5b, 0xffc83b];
  for (let sh = 0; sh < 3; sh++) {
    const sy = 0.55 + sh * 0.52;
    addBox(fridgeGroup, 0.84, 0.04, 0.65, metalMat, 0, sy, 0);
    for (let bt = 0; bt < 4; bt++) {
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.24, 8),
        new THREE.MeshStandardMaterial({
          color: bottleColors[(sh + bt) % 4],
          emissive: bottleColors[(sh + bt) % 4],
          emissiveIntensity: 0.35
        })
      );
      bottle.position.set(-0.28 + bt * 0.18, sy + 0.14, -0.18);
      fridgeGroup.add(bottle);
    }
  }
  const fridgeLight = new THREE.PointLight(0x88ebff, 4.2, 11.0, 1.5);
  fridgeLight.position.set(-5.45, 1.45, 0.55);
  cam2bGroup.add(fridgeLight);

  // Poster en CAM 2B que cambia a Axular al activarse goldenFreddy.posterActive
  const cam2bPosterMat = new THREE.MeshStandardMaterial({ map: getPosterRatTex(), roughness: 0.8 });
  const cam2bPoster = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.08), cam2bPosterMat);
  cam2bPoster.position.set(-6.38, 1.72, -1.25);
  cam2bPoster.rotation.y = Math.PI / 2;
  cam2bGroup.add(cam2bPoster);

  // --- CAM 3: Puerta de Entrada con cristal translucido y calle exterior (X: 6.0..12.2, Z: -11.5..-7.5) ---
  const cam3Group = new THREE.Group();
  scene.add(cam3Group);
  addBox(cam3Group, 4.2, 3.25, 0.2, wallMat, 8.1, 1.625, -11.5);
  addBox(cam3Group, 3.7, 3.25, 0.2, wallMat, 8.35, 1.625, -7.5);
  // Pared este (X = 10.2) con vano central para la puerta principal (Z: -10.35..-8.65, Y: 0..2.45)
  addBox(cam3Group, 0.2, 3.25, 1.15, wallMat, 10.2, 1.625, -10.925);
  addBox(cam3Group, 0.2, 3.25, 1.15, wallMat, 10.2, 1.625, -8.075);
  addBox(cam3Group, 0.2, 0.80, 1.70, wallMat, 10.2, 2.85, -9.5);

  // Exterior oscuro fuera del local donde espera Chismi (X: 10.2..12.2, Z: -11.6..-7.4)
  const sidewalk = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 4.2),
    new THREE.MeshStandardMaterial({ color: 0x161820, roughness: 0.92 })
  );
  sidewalk.rotation.x = -Math.PI / 2;
  sidewalk.position.set(11.2, 0.008, -9.5);
  cam3Group.add(sidewalk);
  addBox(cam3Group, 0.16, 3.25, 4.2, darkWallMat, 12.2, 1.625, -9.5);
  addBox(cam3Group, 2.0, 3.25, 0.16, darkWallMat, 11.2, 1.625, -11.55);
  addBox(cam3Group, 2.0, 3.25, 0.16, darkWallMat, 11.2, 1.625, -7.45);

  // Marco fijo del vano + felpudo + cartel verde ENTRADA
  addBox(cam3Group, 0.24, 2.48, 0.08, metalMat, 10.16, 1.24, -10.35);
  addBox(cam3Group, 0.24, 2.48, 0.08, metalMat, 10.16, 1.24, -8.65);
  addBox(cam3Group, 0.24, 0.10, 1.78, metalMat, 10.16, 2.46, -9.5);
  addBox(cam3Group, 0.72, 0.02, 1.25, new THREE.MeshStandardMaterial({ color: 0x181a22, roughness: 0.95 }), 9.45, 0.01, -9.5);

  // Puerta principal pivotante con amplio cristal translucido (bisagra en Z = -10.32)
  const entranceDoorPivot = new THREE.Group();
  entranceDoorPivot.position.set(10.12, 0, -10.32);
  cam3Group.add(entranceDoorPivot);

  const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e222c, metalness: 0.65, roughness: 0.45 });
  const translucentGlassMat = new THREE.MeshStandardMaterial({
    color: 0xaad8f0,
    transparent: true,
    opacity: 0.34,
    roughness: 0.32,
    metalness: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const frostBandMat = new THREE.MeshBasicMaterial({
    color: 0xcbe9f8,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  // Bastidor perimetral + zocalo inferior + tirador + paño translucido
  addBox(entranceDoorPivot, 0.08, 2.38, 0.09, doorFrameMat, 0, 1.19, 0.045);
  addBox(entranceDoorPivot, 0.08, 2.38, 0.09, doorFrameMat, 0, 1.19, 1.595);
  addBox(entranceDoorPivot, 0.08, 0.10, 1.64, doorFrameMat, 0, 2.36, 0.82);
  addBox(entranceDoorPivot, 0.08, 0.68, 1.64, doorFrameMat, 0, 0.34, 0.82);
  addBox(entranceDoorPivot, 0.06, 0.06, 1.12, metalMat, -0.05, 1.06, 0.82);

  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.62, 1.46), translucentGlassMat);
  doorGlass.position.set(0, 1.50, 0.82);
  entranceDoorPivot.add(doorGlass);
  for (const gy of [1.14, 1.92]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.09, 1.45), frostBandMat);
    band.position.set(0, gy, 0.82);
    entranceDoorPivot.add(band);
  }

  // Luz fria azulada de la pantalla del movil sobre la cara de Chismi fuera del local
  const chismiPhoneLight = new THREE.PointLight(0x5ec8ff, 0, 4.4, 1.4);
  chismiPhoneLight.position.set(10.42, 1.54, -9.5);
  cam3Group.add(chismiPhoneLight);

  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.30),
    new THREE.MeshBasicMaterial({ map: getLabelTex('ENTRADA', 'ENTRADA', '#0c2414', '#4dff88', 40) })
  );
  exitSign.position.set(10.02, 2.74, -9.5);
  exitSign.rotation.y = -Math.PI / 2;
  cam3Group.add(exitSign);
  const cam3Light = new THREE.PointLight(0xc8ffe0, 2.0, 11.5, 1.5);
  cam3Light.position.set(8.2, 2.75, -9.5);
  cam3Group.add(cam3Light);

  // --- CAM 4A: Pasillo Entrada Este (X: 3.5..6.5, Z: -9..-3.5) ---
  const cam4aGroup = new THREE.Group();
  scene.add(cam4aGroup);
  addBox(cam4aGroup, 0.2, 3.25, 5.5, wallMat, 3.5, 1.625, -6.25);
  addBox(cam4aGroup, 0.2, 3.25, 4.0, wallMat, 6.5, 1.625, -5.5);
  const hallPoster = new THREE.Mesh(
    new THREE.PlaneGeometry(0.74, 0.96),
    new THREE.MeshStandardMaterial({ map: getPosterRatTex(), roughness: 0.8 })
  );
  hallPoster.position.set(3.62, 1.72, -5.6);
  hallPoster.rotation.y = Math.PI / 2;
  cam4aGroup.add(hallPoster);
  const cam4aLight = new THREE.PointLight(0xd8e2ff, 3.6, 11.5, 1.5);
  cam4aLight.position.set(5.0, 2.85, -6.4);
  cam4aGroup.add(cam4aLight);

  // --- CAM 4B: Esquina Altavoz (X: 3.1..6.5, Z: -3.5..2.1) ---
  const cam4bGroup = new THREE.Group();
  scene.add(cam4bGroup);
  addBox(cam4bGroup, 0.2, 3.25, 5.6, wallMat, 6.5, 1.625, -0.7);
  addBox(cam4bGroup, 3.4, 3.25, 0.2, wallMat, 4.8, 1.625, 2.1);

  // Altavoz grande de fiesta en la esquina
  const speakerGroup = new THREE.Group();
  speakerGroup.position.set(5.72, 0, 1.15);
  speakerGroup.rotation.y = -Math.PI * 0.78;
  cam4bGroup.add(speakerGroup);
  addBox(speakerGroup, 0.98, 2.05, 0.78, new THREE.MeshStandardMaterial({ color: 0x121318, roughness: 0.75 }), 0, 1.025, 0);
  const wooferRingMat = new THREE.MeshStandardMaterial({
    color: 0xff3ec4,
    emissive: 0xff28b8,
    emissiveIntensity: 1.8
  });
  const wooferCones = [];
  for (const wy of [0.64, 1.44]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.028, 10, 24), wooferRingMat);
    ring.position.set(0, wy, 0.40);
    speakerGroup.add(ring);
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.14, 0.10, 18),
      new THREE.MeshStandardMaterial({ color: 0x262834, roughness: 0.6 })
    );
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0, wy, 0.36);
    speakerGroup.add(cone);
    wooferCones.push(cone);
  }
  const eastLight = new THREE.PointLight(0xffb8e6, 4.2, 13.0, 1.5);
  eastLight.position.set(4.95, 2.65, -0.8);
  cam4bGroup.add(eastLight);

  // =========================================================
  // 3. 7 CAMARAS DE SEGURIDAD CCTV (PerspectiveCamera)
  // =========================================================
  function makeCam(pos, target) {
    const cam = new THREE.PerspectiveCamera(58, 1280 / 720, 0.1, 45);
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.userData.baseTarget = new THREE.Vector3(target[0], target[1], target[2]);
    cam.lookAt(cam.userData.baseTarget);
    return cam;
  }

  const cameras = {
    'CAM 1A': makeCam([-4.3, 2.75, -18.5], [0.5, 1.15, -22.2]),
    'CAM 1B': makeCam([5.1, 2.8, -9.5], [-0.4, 0.95, -14.2]),
    'CAM 1C': makeCam([-6.5, 2.55, -9.4], [-9.3, 1.15, -12.8]),
    'CAM 2A': makeCam([-5.0, 2.65, -3.8], [-5.0, 1.1, -8.2]),
    'CAM 2B': makeCam([-6.0, 2.58, -3.1], [-4.8, 1.05, 0.3]),
    'CAM 3': makeCam([5.1, 2.65, -9.5], [10.0, 1.32, -9.5]),
    'CAM 4A': makeCam([5.0, 2.65, -3.8], [5.0, 1.1, -8.2]),
    'CAM 4B': makeCam([6.0, 2.58, -3.1], [4.8, 1.05, 0.3])
  };

  // Linterna unica reutilizable para la camara CCTV activa
  const camFlashlight = new THREE.SpotLight(0xeef8ff, 0, 22, Math.PI / 4.4, 0.48, 1.0);
  scene.add(camFlashlight);
  scene.add(camFlashlight.target);

  // =========================================================
  // 4. MODELOS 3D DE PERSONAJES EN EL MUNDO
  // =========================================================
  const characters = {
    bonnie: createCharacterModel('bonnie'),
    chica: createCharacterModel('chica'),
    foxy: createCharacterModel('foxy'),
    freddy: createCharacterModel('freddy'),
    golden_freddy: createCharacterModel('golden_freddy'),
    sinLlave: createCharacterModel('sinLlave')
  };
  for (const k of Object.keys(characters)) {
    scene.add(characters[k]);
  }

  const spotCoords = {
    bonnie: {
      'CAM 1A': { x: -1.45, z: -22.0, ry: -0.35 },
      'CAM 1B': { x: -2.95, z: -13.6, ry: 0.72 },
      'CAM 2A': { x: -5.25, z: -6.5, ry: 0.12 },
      'CAM 2B': { x: -4.65, z: -0.65, ry: -2.45 },
      'LEFT_DOOR': { x: -3.58, z: -1.58, ry: Math.PI / 2 }
    },
    chica: {
      'CAM 1A': { x: 1.75, z: -22.0, ry: -0.78 },
      'CAM 1B': { x: 1.35, z: -12.8, ry: 0.55 },
      'CAM 3': { x: 8.65, z: -9.85, ry: -Math.PI / 2 - 0.15 },
      'CAM 4A': { x: 5.25, z: -6.6, ry: -0.12 },
      'CAM 4B': { x: 4.75, z: -0.75, ry: 2.45 },
      'RIGHT_DOOR': { x: 3.58, z: -1.58, ry: -Math.PI / 2 }
    },
    freddy: {
      'CAM 1A': { x: 0.15, z: -22.25, ry: -0.58 },
      'CAM 1B': { x: 0.25, z: -15.6, ry: 0.45 },
      'CAM 3': { x: 8.45, z: -9.05, ry: -Math.PI / 2 + 0.18 },
      'CAM 4A': { x: 4.60, z: -7.4, ry: 0.18 },
      'CAM 4B': { x: 4.18, z: -1.55, ry: 2.15 }
    }
  };

  const roomGroups = {
    office: officeGroup,
    'CAM 1A': cam1aGroup,
    'CAM 1B': cam1bGroup,
    'CAM 1C': cam1cGroup,
    'CAM 2A': cam2aGroup,
    'CAM 2B': cam2bGroup,
    'CAM 3': cam3Group,
    'CAM 4A': cam4aGroup,
    'CAM 4B': cam4bGroup
  };
  const cctvVisibleRooms = {
    'CAM 1A': ['CAM 1A', 'CAM 1B'],
    'CAM 1B': ['CAM 1B', 'CAM 1A', 'CAM 1C'],
    'CAM 1C': ['CAM 1C', 'CAM 1B'],
    'CAM 2A': ['CAM 2A', 'CAM 1B', 'CAM 1C'],
    'CAM 2B': ['CAM 2B', 'office'],
    'CAM 3': ['CAM 3', 'CAM 1B', 'CAM 4A'],
    'CAM 4A': ['CAM 4A', 'CAM 1B', 'CAM 3'],
    'CAM 4B': ['CAM 4B', 'office']
  };

  let lastPosterAxular = false;

  function updateWorld(state, ai, time) {
    const isOutage = state.mode === 'POWER_OUTAGE';
    const inCctv = !!state.inCctv;
    const activeCamId = state.currentCam || 'CAM 1A';
    const camLightOn = inCctv && !isOutage && !!state.camLightOn;
    const breakersTripped = !isOutage && !!state.breakersTripped;

    // Culling de salas: oculta habitaciones que no estan en vista para reducir draw calls en dispositivos antiguos
    const visibleList = inCctv
      ? cctvVisibleRooms[activeCamId] || [activeCamId]
      : ['office', 'CAM 2B', 'CAM 4B'];
    for (const key of Object.keys(roomGroups)) {
      roomGroups[key].visible = visibleList.includes(key);
    }

    // Objetos desbloqueados en escritorio segun noches superadas
    const nightsBeat = Math.max(0, (state.unlockedNight || 1) - 1);
    deskUnlocks.ashtray.visible = nightsBeat >= 1;
    deskUnlocks.nintendo.visible = nightsBeat >= 2;
    deskUnlocks.headset.visible = nightsBeat >= 3;
    deskUnlocks.miniBall.visible = nightsBeat >= 4;
    deskUnlocks.goldTrophy.visible = nightsBeat >= 5;
    if (deskUnlocks.goldTrophy.visible) {
      deskUnlocks.goldTrophy.rotation.y = time * 0.9;
    }

    // Telefono 3D Kebab Lokal parpadea y vibra durante llamada
    if (!isOutage && state.kebabCallActive) {
      phoneScreenMat.emissiveIntensity = 1.4 + Math.sin(time * 18) * 0.8;
      phoneGroup.position.x = 0.74 + Math.sin(time * 55) * 0.008;
    } else {
      phoneScreenMat.emissiveIntensity = isOutage ? 0 : 0.08;
      phoneGroup.position.x = 0.74;
    }

    // Cuadro de plomos trasero (palanca y LED)
    if (isOutage) {
      breakerLedMat.emissiveIntensity = 0;
      breakerLeverGroup.rotation.x = 0.58;
    } else if (breakersTripped) {
      const blinkRed = Math.sin(time * 14) > 0;
      breakerLedMat.color.setHex(0xff2222);
      breakerLedMat.emissive.setHex(0xff2222);
      breakerLedMat.emissiveIntensity = blinkRed ? 1.8 : 0.25;
      breakerLeverGroup.rotation.x = 0.58;
    } else {
      breakerLedMat.color.setHex(0x22ee66);
      breakerLedMat.emissive.setHex(0x22ee66);
      breakerLedMat.emissiveIntensity = 1.4;
      breakerLeverGroup.rotation.x = -0.45;
    }

    // Luces por modo de vista (en oficina los pasillos no reciben luz de las salas CCTV)
    hemi.intensity = isOutage ? 0.06 : inCctv ? (camLightOn ? 0.58 : 0.42) : breakersTripped ? 0.20 : 0.34;
    if (isOutage || inCctv) {
      officeLight.intensity = 0;
    } else if (breakersTripped) {
      officeLight.color.setHex(0xff3344);
      officeLight.intensity = 1.2 + Math.sin(time * 9) * 0.35;
    } else {
      officeLight.color.setHex(0xeef3ff);
      officeLight.intensity = 4.5;
    }
    purpleLedMat.emissiveIntensity = isOutage ? 0 : breakersTripped ? 0.18 : 2.2;
    cyanLedMat.emissiveIntensity = isOutage ? 0 : breakersTripped ? 0.14 : 2.0;

    tvBlueLight.intensity = inCctv && cam1aGroup.visible ? 2.2 : 0;
    consoleGreenLight.intensity = inCctv && cam1aGroup.visible ? 1.4 : 0;
    cam1bLight.intensity = inCctv && cam1bGroup.visible ? 1.6 : 0;
    vipLight.intensity = inCctv && cam1cGroup.visible ? 1.7 : 0;
    westHallLight.intensity = inCctv && cam2aGroup.visible ? 1.5 : 0;
    fridgeLight.intensity = inCctv && cam2bGroup.visible ? 1.8 : 0;
    cam3Light.intensity = inCctv && cam3Group.visible ? 2.0 : 0;
    cam4aLight.intensity = inCctv && cam4aGroup.visible ? 1.5 : 0;
    eastLight.intensity = inCctv && cam4bGroup.visible ? 1.8 : 0;
    if (!isOutage && !breakersTripped) {
      fanBlades.rotation.z = -time * 18;
    }

    // Silueta fantasma de paranoia (alucinacion visual no letal)
    if (!inCctv && !isOutage && state.paranoiaPhantom) {
      phantomGroup.visible = Math.sin(time * 36) > -0.4;
      if (state.paranoiaPhantom === 'left') {
        phantomGroup.position.set(-2.35, 0, -1.15);
        phantomGroup.rotation.y = 0.55;
      } else if (state.paranoiaPhantom === 'right') {
        phantomGroup.position.set(2.35, 0, -1.15);
        phantomGroup.rotation.y = -0.55;
      } else {
        phantomGroup.position.set(0, 0, -0.75);
        phantomGroup.rotation.y = 0;
      }
    } else {
      phantomGroup.visible = false;
    }

    // Stock de 5 chocolates sobre el escritorio
    const stock = typeof state.chocoStock === 'number' ? state.chocoStock : 5;
    for (let i = 0; i < 5; i++) {
      chocoBars[i].visible = !isOutage && i < stock;
    }

    // Puertas deslizantes (0 abierta Y=3.50, 1 cerrada Y=1.18)
    const lAnim = state.leftDoorAnim || 0;
    const rAnim = state.rightDoorAnim || 0;
    leftSide.doorGroup.position.y = 3.50 - lAnim * 2.32;
    rightSide.doorGroup.position.y = 3.50 - rAnim * 2.32;

    // Luces de pasillo exteriores con parpadeo sutil + mascaras oscuras totales sin luz
    const leftLit = !isOutage && !!state.leftLightOn && Math.random() > 0.08;
    const rightLit = !isOutage && !!state.rightLightOn && Math.random() > 0.08;
    leftSide.hallLight.intensity = leftLit ? 7.2 : 0;
    rightSide.hallLight.intensity = rightLit ? 7.2 : 0;
    leftSide.darkMask.visible = !inCctv && !leftLit && !(isOutage && state.outageFreddyVisible);
    rightSide.darkMask.visible = !inCctv && !rightLit;

    // Colores de botones fisicos 3D
    function updateButtonMats(sideObj, doorClosed, lightOn, jammed) {
      if (isOutage) {
        sideObj.doorBtnMat.color.setHex(0x1b1518);
        sideObj.doorBtnMat.emissive.setHex(0x000000);
        sideObj.lightBtnMat.color.setHex(0x202228);
        sideObj.lightBtnMat.emissive.setHex(0x000000);
        return;
      }
      if (jammed) {
        const blink = Math.sin(time * 16) > 0;
        sideObj.doorBtnMat.color.setHex(blink ? 0x451212 : 0x1a0808);
        sideObj.doorBtnMat.emissive.setHex(0xaa1111);
        sideObj.doorBtnMat.emissiveIntensity = blink ? 1.2 : 0.25;
        sideObj.lightBtnMat.color.setHex(0x3a2020);
        sideObj.lightBtnMat.emissive.setHex(0x440808);
        sideObj.lightBtnMat.emissiveIntensity = 0.4;
      } else {
        const dCol = doorClosed ? 0x1ec95b : 0xc92a2a;
        sideObj.doorBtnMat.color.setHex(dCol);
        sideObj.doorBtnMat.emissive.setHex(dCol);
        sideObj.doorBtnMat.emissiveIntensity = 0.85;

        sideObj.lightBtnMat.color.setHex(lightOn ? 0xffe45e : 0xd6d9e0);
        sideObj.lightBtnMat.emissive.setHex(lightOn ? 0xffd02b : 0x22252e);
        sideObj.lightBtnMat.emissiveIntensity = lightOn ? 1.25 : 0.25;
      }
    }
    updateButtonMats(leftSide, state.leftDoorClosed, state.leftLightOn, state.jamLeft);
    updateButtonMats(rightSide, state.rightDoorClosed, state.rightLightOn, state.jamRight);

    // Pulso de woofers en el altavoz grande (CAM 4B)
    const pulse = 1 + Math.sin(time * 9) * 0.06;
    for (const cone of wooferCones) {
      cone.scale.set(pulse, 1, pulse);
    }

    // Poster de Axular en CAM 2B
    const posterActive = !!(ai && ai.goldenFreddy && ai.goldenFreddy.posterActive);
    if (posterActive !== lastPosterAxular) {
      lastPosterAxular = posterActive;
      cam2bPosterMat.map = posterActive ? getPosterAxularTex() : getPosterRatTex();
      cam2bPosterMat.needsUpdate = true;
    }

    // Cortinas del Rincon VIP segun fase de Foxy (0..3)
    const foxy = ai ? ai.foxy : null;
    const foxyStage = foxy ? (foxy.running ? 3 : foxy.stage) : 0;
    const openFrac = foxyStage === 0 ? 0 : foxyStage === 1 ? 0.35 : foxyStage === 2 ? 0.72 : 0.88;
    leftCurtain.position.x = -10.05 - openFrac * 0.88;
    leftCurtain.scale.x = 1 - openFrac * 0.45;
    rightCurtain.position.x = -8.15 + openFrac * 0.88;
    rightCurtain.scale.x = 1 - openFrac * 0.45;

    // Barrido automatico suave en la camara CCTV activa + linterna + puerta de cristal de Chismi en CAM 3
    const sweep = Math.sin(time * 0.55) * 0.85;
    const sinObj = ai ? ai.sinLlave : null;
    const sinActive = !isOutage && !!(ai && ai.levels && ai.levels.sinLlave > 0);
    const sinPresent = sinActive && !!(sinObj && sinObj.present);
    const chismiShake = sinPresent && sinObj.bangShakeTimer > 0 ? Math.min(1, sinObj.bangShakeTimer / 0.28) : 0;

    chismiPhoneLight.intensity = inCctv && activeCamId === 'CAM 3' && sinPresent
      ? (sinObj.phase >= 3 ? 2.6 : 1.95) + Math.sin(time * 12) * 0.2
      : 0;

    if (sinPresent && sinObj.phase === 4) {
      entranceDoorPivot.rotation.y = -1.25;
      entranceDoorPivot.position.set(10.12, 0, -10.32);
    } else if (chismiShake > 0) {
      entranceDoorPivot.rotation.y = (Math.random() - 0.5) * 0.08 * chismiShake;
      entranceDoorPivot.position.set(10.12 + (Math.random() - 0.5) * 0.03 * chismiShake, 0, -10.32);
    } else {
      entranceDoorPivot.rotation.y = 0;
      entranceDoorPivot.position.set(10.12, 0, -10.32);
    }

    if (inCctv) {
      const c = cameras[activeCamId];
      if (c) {
        const bt = c.userData.baseTarget;
        let tx = bt.x;
        let ty = bt.y;
        let tz = bt.z;
        if (activeCamId === 'CAM 3') {
          tz = bt.z + sweep * 0.45;
          if (chismiShake > 0) {
            ty += (Math.random() - 0.5) * 0.11 * chismiShake;
            tz += (Math.random() - 0.5) * 0.14 * chismiShake;
          }
        } else {
          const sx = activeCamId === 'CAM 2A' || activeCamId === 'CAM 4A' ? sweep * 0.35 : sweep;
          tx = bt.x + sx;
        }
        c.lookAt(tx, ty, tz);
        if (camLightOn) {
          camFlashlight.position.copy(c.position);
          camFlashlight.target.position.set(tx, ty, tz);
          camFlashlight.target.updateMatrixWorld();
        }
      }
    }
    camFlashlight.intensity = camLightOn ? (Math.random() > 0.06 ? 15.0 : 5.5) : 0;

    // Posicion y pose de cada personaje segun la IA
    if (ai) {
      // Andonicat (bonnie)
      const bSpot = spotCoords.bonnie[ai.bonnie.location];
      if (bSpot) {
        characters.bonnie.visible = ai.bonnie.location === 'LEFT_DOOR' ? !inCctv && leftLit : inCctv;
        characters.bonnie.position.set(bSpot.x, 0, bSpot.z);
        characters.bonnie.rotation.y = bSpot.ry;
        updateCharacterPose(characters.bonnie, 'bonnie', 'idle', time, 1);
      } else {
        characters.bonnie.visible = false;
      }

      // Joel (chica)
      const cSpot = spotCoords.chica[ai.chica.location];
      if (cSpot) {
        characters.chica.visible = ai.chica.location === 'RIGHT_DOOR' ? !inCctv && rightLit : inCctv;
        characters.chica.position.set(cSpot.x, 0, cSpot.z);
        characters.chica.rotation.y = cSpot.ry;
        updateCharacterPose(characters.chica, 'chica', 'idle', time, 1);
      } else {
        characters.chica.visible = false;
      }

      // Rat (freddy) - o aparicion en puerta izquierda durante apagon
      if (isOutage && state.outageFreddyVisible && (state.outageGlow || 0) > 0.05) {
        characters.freddy.visible = true;
        characters.freddy.position.set(-3.55, 0, -0.45);
        characters.freddy.rotation.y = Math.PI / 2;
        updateCharacterPose(characters.freddy, 'freddy', 'idle', time, state.outageGlow);
      } else {
        const fSpot = spotCoords.freddy[ai.freddy.location];
        if (fSpot && !isOutage) {
          characters.freddy.visible = inCctv;
          characters.freddy.position.set(fSpot.x, 0, fSpot.z);
          characters.freddy.rotation.y = fSpot.ry;
          updateCharacterPose(characters.freddy, 'freddy', 'idle', time, 1);
        } else {
          characters.freddy.visible = false;
        }
      }

      // Navajitas (foxy) en CAM 1C o corriendo por CAM 2A
      if (foxy && foxy.running) {
        characters.foxy.visible = inCctv;
        const progress = Math.max(0, Math.min(1, 1 - foxy.runTimer / 2.6));
        characters.foxy.position.set(-5.0, 0, -8.5 + progress * 4.2);
        characters.foxy.rotation.y = 0;
        updateCharacterPose(characters.foxy, 'foxy', 'running', time, 1);
      } else {
        characters.foxy.visible = inCctv;
        if (foxyStage === 0) {
          characters.foxy.position.set(-9.1, 0, -13.1);
          characters.foxy.rotation.y = 0.28;
          updateCharacterPose(characters.foxy, 'foxy', 'idle', time, 1);
        } else if (foxyStage === 1) {
          characters.foxy.position.set(-9.1, 0, -12.35);
          characters.foxy.rotation.y = 0.35;
          updateCharacterPose(characters.foxy, 'foxy', 'peeking', time, 1);
        } else {
          characters.foxy.position.set(-8.85, 0, -11.45);
          characters.foxy.rotation.y = 0.42;
          updateCharacterPose(characters.foxy, 'foxy', 'idle', time, 1);
        }
      }

      // Axular (golden_freddy) sentado dentro de la oficina
      if (!isOutage && state.goldenFreddyInOffice) {
        characters.golden_freddy.visible = true;
        characters.golden_freddy.position.set(0, 0, -0.35);
        characters.golden_freddy.rotation.y = 0;
        updateCharacterPose(characters.golden_freddy, 'golden_freddy', 'seated', time, 1);
      } else {
        characters.golden_freddy.visible = false;
      }

      // Chismi / El Sin Llave (sinLlave) fuera de la puerta translucida de CAM 3 solo cuando ha llegado
      if (!isOutage && sinPresent && (!inCctv || cam3Group.visible)) {
        characters.sinLlave.visible = true;
        const sinPhase = sinObj.phase || 1;
        const sinX = sinPhase === 1 ? 10.88 : sinPhase === 2 ? 10.68 : 10.50;
        characters.sinLlave.position.set(sinX, 0, -9.50);
        characters.sinLlave.rotation.y = -Math.PI / 2;
        const sinPose = sinPhase >= 3 ? 'chismi_banging' : sinPhase === 2 ? 'chismi_impatient' : 'chismi_calm';
        const sinGlow = sinPhase >= 3 ? 1.0 : sinPhase === 2 ? 0.85 : 0.60;
        updateCharacterPose(characters.sinLlave, 'sinLlave', sinPose, time, sinGlow);
      } else {
        characters.sinLlave.visible = false;
      }
    }
  }

  function setCharacterSkin(id, skinId = 'default') {
    const oldModel = characters[id];
    if (!oldModel) return;
    const wasVisible = oldModel.visible;
    const oldPos = oldModel.position.clone();
    const oldRotY = oldModel.rotation.y;
    scene.remove(oldModel);

    const nextModel = createCharacterModel(id, skinId);
    nextModel.visible = wasVisible;
    nextModel.position.copy(oldPos);
    nextModel.rotation.y = oldRotY;
    scene.add(nextModel);
    characters[id] = nextModel;
  }

  return {
    scene,
    cameras,
    characters,
    interactables,
    setCharacterSkin,
    updateWorld
  };
}
