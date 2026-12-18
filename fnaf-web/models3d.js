import * as THREE from 'three';

const textureCache = {};

function makeCanvasTexture(key, width, height, drawFn) {
  if (textureCache[key]) return textureCache[key];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache[key] = tex;
  return tex;
}

function getStripedHoodieTex() {
  return makeCanvasTexture('bonnie_hoodie', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#162447';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(242, 246, 255, 0.92)';
    const stripes = [24, 62, 108, 148, 194, 230];
    for (const sx of stripes) {
      ctx.fillRect(sx, 0, 7, h);
    }
    ctx.fillStyle = 'rgba(8, 12, 28, 0.35)';
    ctx.fillRect(124, 0, 8, h);
  });
}

function getLeopardTex() {
  return makeCanvasTexture('freddy_leopard', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d49a3a';
    ctx.fillRect(0, 0, w, h);
    const spots = [
      [34, 38, 16], [92, 28, 14], [156, 44, 18], [218, 30, 15],
      [62, 92, 17], [128, 86, 15], [192, 98, 16], [28, 148, 15],
      [96, 144, 18], [164, 152, 14], [222, 148, 16], [48, 208, 17],
      [118, 212, 16], [186, 204, 18], [238, 218, 13]
    ];
    for (const [x, y, r] of spots) {
      ctx.fillStyle = '#3b2210';
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.78, (x % 5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9c6022';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.56, r * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function getAndoniGreyNikeTex() {
  return makeCanvasTexture('bonnie_greynike', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8f959f';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect((i * 47) % w, (i * 83) % h, 4, 4);
    }
    // Cuello de camiseta blanca asomando arriba
    ctx.fillStyle = '#f2f4f8';
    ctx.beginPath();
    ctx.arc(w * 0.5, 0, 34, 0, Math.PI);
    ctx.fill();
    // Pliegue sutil de bolsillo canguro abajo
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(46, 178, w - 92, 4);
    // Logo NIKE + swoosh blanco en pecho izquierdo
    ctx.fillStyle = '#f4f6fa';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NIKE', 176, 86);
    ctx.strokeStyle = '#f4f6fa';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(156, 98);
    ctx.quadraticCurveTo(170, 110, 200, 92);
    ctx.stroke();
  });
}

function getJoelTigerTeeTex() {
  return makeCanvasTexture('chica_tigertee', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1c1b20';
    ctx.fillRect(0, 0, w, h);
    // Estampado estilizado cabeza de tigre rosa-salmon y turquesa
    ctx.fillStyle = '#f0a3a8';
    ctx.beginPath();
    ctx.arc(w * 0.5, 110, 48, 0, Math.PI * 2);
    ctx.fill();
    // Orejas
    ctx.beginPath();
    ctx.arc(w * 0.5 - 38, 72, 16, 0, Math.PI * 2);
    ctx.arc(w * 0.5 + 38, 72, 16, 0, Math.PI * 2);
    ctx.fill();
    // Rayas oscuras y detalles turquesa
    ctx.strokeStyle = '#232028';
    ctx.lineWidth = 5;
    for (const y of [86, 102, 120]) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 32, y);
      ctx.lineTo(w * 0.5 - 12, y + 6);
      ctx.moveTo(w * 0.5 + 32, y);
      ctx.lineTo(w * 0.5 + 12, y + 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#4adbc8';
    ctx.fillRect(w * 0.5 - 22, 98, 12, 8);
    ctx.fillRect(w * 0.5 + 10, 98, 12, 8);
    ctx.fillStyle = '#e85d75';
    ctx.beginPath();
    ctx.arc(w * 0.5, 130, 11, 0, Math.PI);
    ctx.fill();
    // Letras amarillas debajo
    ctx.fillStyle = '#d4e23b';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('P A R I S', w * 0.5, 174);
  });
}

function getChelseaBeanieTex() {
  return makeCanvasTexture('axular_beanie', 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#0c45a8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#08337e';
    ctx.lineWidth = 4;
    for (let x = 8; x < w; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.fillStyle = '#1354c4';
    ctx.fillRect(0, h * 0.62, w, h * 0.38);

    const cx = w * 0.5;
    const cy = h * 0.81;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c45a8';
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c144';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  });
}

function getRatSuitTex() {
  return makeCanvasTexture('skin_rat_suit', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#6f6c74';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect((i * 53) % w, (i * 79) % h, 5, 5);
    }
    ctx.fillStyle = '#b6b2ba';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.56, 68, 92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,36,44,0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(30,28,34,0.45)';
    ctx.fillRect(w * 0.5 - 2, 0, 4, 46);
  });
}

function getNikeTechTex() {
  return makeCanvasTexture('skin_nike_tech', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9ca3ad';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect((i * 41) % w, (i * 67) % h, 4, 4);
    }
    ctx.strokeStyle = '#181a20';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(18, 72);
    ctx.lineTo(w * 0.5, 134);
    ctx.lineTo(w - 18, 72);
    ctx.stroke();
    ctx.fillStyle = '#14161b';
    ctx.fillRect(w * 0.5 - 3, 0, 6, h);
    ctx.strokeStyle = '#1a1d24';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(46, 152);
    ctx.lineTo(54, 214);
    ctx.moveTo(w - 46, 152);
    ctx.lineTo(w - 54, 214);
    ctx.stroke();
    ctx.fillStyle = '#14161b';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NIKE', 180, 56);
    ctx.strokeStyle = '#14161b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(164, 64);
    ctx.quadraticCurveTo(176, 74, 200, 60);
    ctx.stroke();
  });
}

function getMuslimThobeTex() {
  return makeCanvasTexture('skin_muslim_thobe', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f4f2eb';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.03)';
    for (let y = 0; y < h; y += 18) {
      ctx.fillRect(0, y, w, 2);
    }
    ctx.fillStyle = '#ece8dc';
    ctx.fillRect(w * 0.5 - 16, 0, 32, 138);
    ctx.strokeStyle = '#cfa548';
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.5 - 16, 2, 32, 136);
    ctx.fillStyle = '#d4af55';
    for (const by of [32, 66, 100]) {
      ctx.beginPath();
      ctx.arc(w * 0.5, by, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function getGoldenFreddyTorsoTex() {
  return makeCanvasTexture('skin_golden_freddy', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#cfa026';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,240,170,0.06)' : 'rgba(60,40,0,0.07)';
      ctx.fillRect((i * 43) % w, (i * 71) % h, 5, 5);
    }
    ctx.fillStyle = '#e5be4c';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.56, 68, 90, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

function getPrisonerTex() {
  return makeCanvasTexture('skin_prisoner', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#eef0f4';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#171920';
    for (let y = 0; y < h; y += 36) {
      ctx.fillRect(0, y, w, 18);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(150, 56, 62, 26);
    ctx.strokeStyle = '#171920';
    ctx.lineWidth = 2;
    ctx.strokeRect(150, 56, 62, 26);
    ctx.fillStyle = '#171920';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('#2807', 181, 74);
  });
}

function getUkDrillPufferTex() {
  return makeCanvasTexture('skin_uk_drill_puffer', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#14171f';
    ctx.fillRect(0, 0, w, h);
    // Franjas horizontales acolchadas estilo puffer brillante UK Drill
    for (let y = 0; y < h; y += 44) {
      const grad = ctx.createLinearGradient(0, y, 0, y + 42);
      grad.addColorStop(0, '#0b0d12');
      grad.addColorStop(0.35, '#252a38');
      grad.addColorStop(0.75, '#191d27');
      grad.addColorStop(1, '#090b0f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, w, 41);
      ctx.fillStyle = '#06070a';
      ctx.fillRect(0, y + 41, w, 3);
    }
    // Cremallera central plateada + bolsillos diagonales
    ctx.fillStyle = '#9aa4b6';
    ctx.fillRect(w * 0.5 - 3, 0, 6, h);
    ctx.strokeStyle = '#8b95a8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(42, 146);
    ctx.lineTo(58, 206);
    ctx.moveTo(w - 42, 146);
    ctx.lineTo(w - 58, 206);
    ctx.stroke();
    // Parche minimalista en el pecho izquierdo
    ctx.fillStyle = '#e8edf5';
    ctx.fillRect(164, 54, 42, 20);
    ctx.fillStyle = '#11141c';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DRILL', 185, 68);
  });
}

function createEyes(headGroup, y, z, sep, colorHex) {
  const socketMat = new THREE.MeshStandardMaterial({
    color: 0x050507,
    roughness: 0.9
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 3.3,
    roughness: 0.2
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const eyes = [];
  const eyeHalos = [];

  for (const side of [-1, 1]) {
    const socket = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.04), socketMat);
    socket.position.set(side * sep, y, z - 0.01);
    headGroup.add(socket);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), eyeMat);
    eye.position.set(side * sep, y, z + 0.008);
    headGroup.add(eye);
    eyes.push(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), pupilMat);
    pupil.position.set(side * sep, y, z + 0.024);
    headGroup.add(pupil);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), haloMat);
    halo.position.set(side * sep, y, z + 0.01);
    headGroup.add(halo);
    eyeHalos.push(halo);
  }

  return { eyes, eyeHalos, eyeMat, haloMat };
}

function addShoeAndLeg(parent, x, hipY, legLen, pantMat, shoeColor, pantWidth, isBaggy, shortsSkinMat = null) {
  const legPivot = new THREE.Group();
  legPivot.position.set(x, hipY, 0);

  if (shortsSkinMat) {
    const shortLen = legLen * 0.36;
    const shortMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(pantWidth * 1.12, pantWidth * 1.06, shortLen, 10),
      pantMat
    );
    shortMesh.position.y = -shortLen * 0.5;
    shortMesh.castShadow = true;
    legPivot.add(shortMesh);

    const bareLen = legLen * 0.46;
    const bareMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(pantWidth * 0.72, pantWidth * 0.64, bareLen, 10),
      shortsSkinMat
    );
    bareMesh.position.y = -shortLen - bareLen * 0.46;
    legPivot.add(bareMesh);

    const sockLen = legLen * 0.24;
    const sockMat = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.75 });
    const sockMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(pantWidth * 0.74, pantWidth * 0.70, sockLen, 10),
      sockMat
    );
    sockMesh.position.y = -legLen + sockLen * 0.5 + 0.04;
    legPivot.add(sockMesh);
  } else {
    const legGeo = isBaggy
      ? new THREE.CylinderGeometry(pantWidth * 1.18, pantWidth * 1.28, legLen, 10)
      : new THREE.CylinderGeometry(pantWidth, pantWidth * 0.86, legLen, 10);
    const legMesh = new THREE.Mesh(legGeo, pantMat);
    legMesh.position.y = -legLen * 0.5;
    legMesh.castShadow = true;
    legPivot.add(legMesh);
  }

  const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.7 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xe6e8ee, roughness: 0.8 });

  const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.25), shoeMat);
  shoe.position.set(0, -legLen + 0.045, 0.045);
  legPivot.add(shoe);

  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.146, 0.028, 0.256), soleMat);
  sole.position.set(0, -legLen + 0.014, 0.045);
  legPivot.add(sole);

  parent.add(legPivot);
  return legPivot;
}

function addArm(parent, x, shoulderY, armLen, sleeveMat, skinMat, radius, isShortSleeve = false) {
  const armPivot = new THREE.Group();
  armPivot.position.set(x, shoulderY, 0);

  if (isShortSleeve) {
    const upperLen = armLen * 0.42;
    const upperSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.06, radius * 0.98, upperLen, 10),
      sleeveMat
    );
    upperSleeve.position.y = -upperLen * 0.5;
    upperSleeve.castShadow = true;
    armPivot.add(upperSleeve);

    const forearmLen = armLen * 0.44;
    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.88, radius * 0.78, forearmLen, 10),
      skinMat
    );
    forearm.position.y = -upperLen - forearmLen * 0.48;
    forearm.castShadow = true;
    armPivot.add(forearm);
  } else {
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 0.86, armLen * 0.82, 10),
      sleeveMat
    );
    sleeve.position.y = -armLen * 0.41;
    sleeve.castShadow = true;
    armPivot.add(sleeve);
  }

  const hand = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.85, 10, 10), skinMat);
  hand.position.y = -armLen * 0.88;
  armPivot.add(hand);

  parent.add(armPivot);
  return armPivot;
}

export function createCharacterModel(id, skin = 'default') {
  const root = new THREE.Group();
  root.name = 'char_' + id;
  root.userData.skin = skin;

  const isBonnie = id === 'bonnie';
  const isFreddy = id === 'freddy';
  const isChica = id === 'chica';
  const isFoxy = id === 'foxy';
  const isGolden = id === 'golden_freddy';
  const isSinLlave = id === 'sinLlave';

  const isRatSuit = isFreddy && skin === 'rat_suit';
  const isJoelTech = isChica && skin === 'nike_tech';
  const isAndoniMuslim = isBonnie && skin === 'muslim_classic';
  const isNavajitasVape = isFoxy && skin === 'shades_vape';
  const isAxularGolden = isGolden && skin === 'golden_suit';
  const isChismiPrisoner = isSinLlave && skin === 'prisoner';

  const bodyScaleW = isChica ? 1.12 : isBonnie || isGolden ? 0.88 : isFreddy ? 1.06 : isSinLlave ? 0.96 : 0.98;
  const heightScale = isFoxy ? 1.07 : isGolden ? 0.98 : isSinLlave ? 0.99 : 1.0;

  const skinColor = isBonnie ? 0xe8cab6 : isChica ? 0xe8c4ae : isGolden ? 0xe3bfa5 : isFoxy ? 0xd3a482 : isSinLlave ? 0xe0b79d : 0xdcb392;
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72 });
  const handMat = isAxularGolden
    ? new THREE.MeshStandardMaterial({ color: 0xd4a428, roughness: 0.78 })
    : skinMat;

  const bodyGroup = new THREE.Group();
  bodyGroup.scale.set(bodyScaleW, heightScale, 1);
  root.add(bodyGroup);

  // Materiales de ropa segun personaje y skin
  let torsoMat;
  let sleeveMat;
  let pantMat;
  let shoeColor = 0x161820;

  if (isAndoniMuslim) {
    torsoMat = new THREE.MeshStandardMaterial({ map: getMuslimThobeTex(), roughness: 0.84 });
    sleeveMat = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.84 });
    pantMat = new THREE.MeshStandardMaterial({ color: 0xeae8e2, roughness: 0.86 });
    shoeColor = 0x5c3e26;
  } else if (isBonnie) {
    torsoMat = new THREE.MeshStandardMaterial({ map: getAndoniGreyNikeTex(), roughness: 0.8 });
    sleeveMat = new THREE.MeshStandardMaterial({ color: 0x8d939e, roughness: 0.82 });
    pantMat = new THREE.MeshStandardMaterial({ color: 0x1b1e28, roughness: 0.84 });
    shoeColor = 0xdce2ef;
  } else if (isRatSuit) {
    torsoMat = new THREE.MeshStandardMaterial({ map: getRatSuitTex(), roughness: 0.86 });
    sleeveMat = new THREE.MeshStandardMaterial({ color: 0x6f6c74, roughness: 0.86 });
    pantMat = new THREE.MeshStandardMaterial({ color: 0x6f6c74, roughness: 0.86 });
    shoeColor = 0x5c5860;
  } else if (isFreddy) {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0x1c1d24, roughness: 0.82 });
    sleeveMat = new THREE.MeshStandardMaterial({ color: 0x181920, roughness: 0.82 });
    pantMat = new THREE.MeshStandardMaterial({ color: 0x12141a, roughness: 0.85 });
    shoeColor = 0x261d17;
  } else if (isJoelTech) {
    torsoMat = new THREE.MeshStandardMaterial({ map: getNikeTechTex(), roughness: 0.78 });
    sleeveMat = new THREE.MeshStandardMaterial({ color: 0x9ba2ac, roughness: 0.8 });
    pantMat = new THREE.MeshStandardMaterial({ color: 0x9299a4, roughness: 0.8 });
    shoeColor = 0xeff2f7;
  } else if (isChica) {
    torsoMat = new THREE.MeshStandardMaterial({ map: getJoelTigerTeeTex(), roughness: 0.78 });
    sleeveMat = new THREE.MeshStandardMaterial({ color: 0x1c1b20, roughness: 0.8 });
    pantMat = new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: 0.84 });
    shoeColor = 0x22252e;
  } else if (isNavajitasVape) {
    torsoMat = new THREE.MeshStandardMaterial({ map: getUkDrillPufferTex(), roughness: 0.34, metalness: 0.22 });
    sleeveMat = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.36, metalness: 0.22 });
    pantMat = new THREE.MeshStandardMaterial({ color: 0x111319, roughness: 0.78 });
    shoeColor = 0x141720;
  } else if (isFoxy) {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0x131418, roughness: 0.78 });
    sleeveMat = new THREE.MeshStandardMaterial({ color: 0x131418, roughness: 0.78 });
    pantMat = new THREE.MeshStandardMaterial({ color: 0x181a22, roughness: 0.82 });
    shoeColor = 0xc93535;
  } else if (isChismiPrisoner) {
    const prisTex = getPrisonerTex();
    torsoMat = new THREE.MeshStandardMaterial({ map: prisTex, roughness: 0.82 });
    sleeveMat = new THREE.MeshStandardMaterial({ map: prisTex, roughness: 0.82 });
    pantMat = new THREE.MeshStandardMaterial({ map: prisTex, roughness: 0.84 });
    shoeColor = 0x1a1c22;
  } else if (isSinLlave) {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0xf6d32d, roughness: 0.78 });
    sleeveMat = new THREE.MeshStandardMaterial({ color: 0xf6d32d, roughness: 0.78 });
    pantMat = new THREE.MeshStandardMaterial({ color: 0x1b3466, roughness: 0.82 });
    shoeColor = 0x3e9ef5;
  } else if (isAxularGolden) {
    torsoMat = new THREE.MeshStandardMaterial({ map: getGoldenFreddyTorsoTex(), roughness: 0.82 });
    sleeveMat = new THREE.MeshStandardMaterial({ color: 0xd4a428, roughness: 0.82 });
    pantMat = new THREE.MeshStandardMaterial({ color: 0xd4a428, roughness: 0.84 });
    shoeColor = 0xc99622;
  } else {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0x121318, roughness: 0.88 });
    sleeveMat = new THREE.MeshStandardMaterial({ color: 0x121318, roughness: 0.88 });
    pantMat = new THREE.MeshStandardMaterial({ color: 0x181a22, roughness: 0.88 });
    shoeColor = 0x1c1d24;
  }

  const hipY = 0.82;
  const legLen = 0.82;
  const useShorts = isSinLlave && !isChismiPrisoner;
  const leftLeg = addShoeAndLeg(bodyGroup, -0.14, hipY, legLen, pantMat, shoeColor, 0.088, isGolden || isNavajitasVape, useShorts ? skinMat : null);
  const rightLeg = addShoeAndLeg(bodyGroup, 0.14, hipY, legLen, pantMat, shoeColor, 0.088, isGolden || isNavajitasVape, useShorts ? skinMat : null);

  if (isNavajitasVape) {
    // Bolsillos cargo UK Drill en ambos muslos con tira reflectante plateada
    const cargoPocketMat = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.72 });
    const reflectMat = new THREE.MeshStandardMaterial({ color: 0xd0d8e6, metalness: 0.75, roughness: 0.25 });
    for (const [legP, lx] of [[leftLeg, -0.095], [rightLeg, 0.095]]) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.18, 0.15), cargoPocketMat);
      pocket.position.set(lx, -0.28, 0.01);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.022, 0.152), reflectMat);
      stripe.position.set(lx, -0.21, 0.01);
      legP.add(pocket, stripe);
    }
  }

  // Pelvis + Torso
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.24), pantMat);
  pelvis.position.set(0, hipY + 0.04, 0);
  bodyGroup.add(pelvis);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.26), torsoMat);
  torso.position.set(0, 1.15, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  if (isAndoniMuslim) {
    // Tunica tradicional (thobe) cubriendo parte superior de las piernas + cuello mao dorado
    const robeSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.72, 14),
      new THREE.MeshStandardMaterial({ color: 0xf4f2eb, roughness: 0.84 })
    );
    robeSkirt.position.set(0, 0.50, 0);
    bodyGroup.add(robeSkirt);

    const maoCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.105, 0.06, 12),
      new THREE.MeshStandardMaterial({ color: 0xf4f2eb, roughness: 0.8 })
    );
    maoCollar.position.set(0, 1.44, 0);
    const goldTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.098, 0.014, 12),
      new THREE.MeshStandardMaterial({ color: 0xcfa548, metalness: 0.65, roughness: 0.3 })
    );
    goldTrim.position.set(0, 1.465, 0);
    bodyGroup.add(maoCollar, goldTrim);
  } else if (isBonnie) {
    // Capucha gris plegada detras del cuello, cuello camiseta blanca y cordones grises
    const greyFoldMat = new THREE.MeshStandardMaterial({ color: 0x858b96, roughness: 0.84 });
    const whiteTee = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.095, 0.05, 10),
      new THREE.MeshStandardMaterial({ color: 0xf2f4f8, roughness: 0.8 })
    );
    whiteTee.position.set(0, 1.425, 0.01);
    bodyGroup.add(whiteTee);

    const backHood = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.24), greyFoldMat);
    backHood.position.set(0, 1.435, -0.06);
    bodyGroup.add(backHood);

    for (const side of [-1, 1]) {
      const sideFold = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.24), greyFoldMat);
      sideFold.position.set(side * 0.145, 1.42, 0.02);
      sideFold.rotation.z = side * 0.22;
      bodyGroup.add(sideFold);

      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, 0.25, 6),
        new THREE.MeshStandardMaterial({ color: 0x6f7580, roughness: 0.85 })
      );
      cord.position.set(side * 0.068, 1.25, 0.142);
      cord.rotation.z = side * -0.08;
      bodyGroup.add(cord);
    }
  } else if (isFoxy) {
    if (isNavajitasVape) {
      // Estilo UK Drill: cuello alto acolchado de puffer, capucha negra atras y bolso cruzado (crossbody)
      const pufferMat = new THREE.MeshStandardMaterial({ color: 0x181c26, roughness: 0.35, metalness: 0.22 });
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.138, 0.11, 14), pufferMat);
      collar.position.set(0, 1.445, 0.005);
      const backHood = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.22), pufferMat);
      backHood.position.set(0, 1.44, -0.08);
      bodyGroup.add(collar, backHood);

      // Correa diagonal y bolso cruzado en el pecho estilo UK Drill
      const bagStrapMat = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.6 });
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.68, 0.275), bagStrapMat);
      strap.position.set(0, 1.16, 0);
      strap.rotation.z = 0.62;
      bodyGroup.add(strap);

      const slingBag = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.20, 0.075),
        new THREE.MeshStandardMaterial({ color: 0x101218, roughness: 0.48, metalness: 0.18 })
      );
      slingBag.position.set(-0.11, 1.04, 0.15);
      slingBag.rotation.z = 0.12;
      const bagBuckle = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.025, 0.080),
        new THREE.MeshStandardMaterial({ color: 0xc8d0de, metalness: 0.88, roughness: 0.22 })
      );
      bagBuckle.position.set(-0.11, 1.08, 0.155);
      bagBuckle.rotation.z = 0.12;
      bodyGroup.add(slingBag, bagBuckle);
    } else {
      // Cintura blanca de pantalon asomando en la cadera
      const waistTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.425, 0.04, 0.25),
        new THREE.MeshStandardMaterial({ color: 0xdcdad2, roughness: 0.8 })
      );
      waistTrim.position.set(0, 0.86, 0);
      bodyGroup.add(waistTrim);
    }

    // Chain cubana dorada con diamantes + cruz de diamantes en el pecho
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xdfb84c, metalness: 0.88, roughness: 0.2 });
    const diamondMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xc8f4ff,
      emissiveIntensity: 2.4,
      metalness: 0.85,
      roughness: 0.08
    });

    const chainZ = isNavajitasVape ? 0.162 : 0.142;
    const chain = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.014, 10, 24, Math.PI),
      goldMat
    );
    chain.position.set(0, 1.37, chainZ);
    chain.rotation.z = Math.PI;
    bodyGroup.add(chain);

    for (let d = 0; d < 13; d++) {
      const ang = Math.PI + (d / 12) * Math.PI;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 0), diamondMat);
      gem.position.set(Math.cos(ang) * 0.115, 1.37 + Math.sin(ang) * 0.115, chainZ + 0.012);
      gem.scale.set(1.0, 1.0, 0.6);
      bodyGroup.add(gem);
    }

    // Cruz grande iced-out colgada en el centro
    const crossGroup = new THREE.Group();
    crossGroup.position.set(0, 1.24, chainZ + 0.013);
    bodyGroup.add(crossGroup);

    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.115, 0.016), goldMat);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.030, 0.016), goldMat);
    hBar.position.y = 0.016;
    crossGroup.add(vBar, hBar);

    const crossGemCoords = [
      [0, 0.044], [0, 0.016], [0, -0.014], [0, -0.042],
      [-0.028, 0.016], [0.028, 0.016]
    ];
    for (const [cx, cy] of crossGemCoords) {
      const cg = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 0), diamondMat);
      cg.scale.set(0.95, 0.95, 0.55);
      cg.position.set(cx, cy, 0.010);
      crossGroup.add(cg);
    }
  } else if (isChismiPrisoner) {
    // Cuello redondo del uniforme de preso
    const prisCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.115, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0xeef0f4, roughness: 0.82 })
    );
    prisCollar.position.set(0, 1.43, 0.01);
    bodyGroup.add(prisCollar);
  } else if (isSinLlave) {
    // Ropa de Nobita: cuello blanco de polo con solapas y botones + mochila oscura con correas
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xf5f7fb, roughness: 0.75 });
    const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.055, 12), collarMat);
    neckCollar.position.set(0, 1.43, 0.01);
    bodyGroup.add(neckCollar);

    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.15, 0.025), collarMat);
    placket.position.set(0, 1.32, 0.132);
    bodyGroup.add(placket);
    for (const by of [1.35, 1.29]) {
      const btn = new THREE.Mesh(
        new THREE.SphereGeometry(0.010, 6, 6),
        new THREE.MeshStandardMaterial({ color: 0xd0d6e2, roughness: 0.5 })
      );
      btn.position.set(0, by, 0.146);
      bodyGroup.add(btn);
    }

    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.055, 0.032), collarMat);
      lapel.position.set(side * 0.062, 1.40, 0.128);
      lapel.rotation.z = -side * 0.34;
      bodyGroup.add(lapel);
    }

    const packMat = new THREE.MeshStandardMaterial({ color: 0x1c202a, roughness: 0.85 });
    const packZipMat = new THREE.MeshStandardMaterial({ color: 0x4de8ff, emissive: 0x1a7a99, emissiveIntensity: 0.4 });
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.18), packMat);
    backpack.position.set(0, 1.15, -0.21);
    bodyGroup.add(backpack);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.20, 0.06), packMat);
    pocket.position.set(0, 1.05, -0.31);
    bodyGroup.add(pocket);
    const zipLine = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.015, 0.015), packZipMat);
    zipLine.position.set(0, 1.16, -0.335);
    bodyGroup.add(zipLine);

    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.48, 0.04), packMat);
      strap.position.set(side * 0.165, 1.18, 0.135);
      bodyGroup.add(strap);
      const topStrap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.28), packMat);
      topStrap.position.set(side * 0.165, 1.43, 0.0);
      bodyGroup.add(topStrap);
    }
  } else if (isAxularGolden) {
    // Pajarita negra clasica de Golden Freddy en el pecho
    const bowMat = new THREE.MeshStandardMaterial({ color: 0x0e0f14, roughness: 0.65 });
    const bowCenter = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.032, 0.026), bowMat);
    bowCenter.position.set(0, 1.38, 0.14);
    bodyGroup.add(bowCenter);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.046, 0.022), bowMat);
      wing.position.set(side * 0.052, 1.38, 0.138);
      wing.rotation.z = side * 0.16;
      bodyGroup.add(wing);
    }
  } else if (isGolden) {
    // Capucha plegada alrededor del cuello, ojales metalicos y cordones de sudadera negra
    const hoodieCollarMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.9 });
    const backHoodFold = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.24), hoodieCollarMat);
    backHoodFold.position.set(0, 1.435, -0.06);
    bodyGroup.add(backHoodFold);

    for (const side of [-1, 1]) {
      const sideFold = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.24), hoodieCollarMat);
      sideFold.position.set(side * 0.145, 1.42, 0.02);
      sideFold.rotation.z = side * 0.22;
      bodyGroup.add(sideFold);

      const eyelet = new THREE.Mesh(
        new THREE.TorusGeometry(0.011, 0.003, 6, 12),
        new THREE.MeshStandardMaterial({ color: 0x9aa2b2, metalness: 0.85, roughness: 0.25 })
      );
      eyelet.position.set(side * 0.056, 1.375, 0.136);
      bodyGroup.add(eyelet);

      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, 0.24, 6),
        new THREE.MeshStandardMaterial({ color: 0x22242c, roughness: 0.85 })
      );
      cord.position.set(side * 0.068, 1.25, 0.142);
      cord.rotation.z = side * -0.10;
      bodyGroup.add(cord);
    }
  } else if (isRatSuit) {
    // Cola larga rosada de rata saliendo por detras de la pelvis
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xdc8c9c, roughness: 0.68 });
    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.020, 0.34, 8), tailMat);
    seg1.position.set(0, 0.84, -0.26);
    seg1.rotation.x = -1.15;
    const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.014, 0.32, 8), tailMat);
    seg2.position.set(0.06, 0.94, -0.52);
    seg2.rotation.x = -0.85;
    seg2.rotation.z = -0.35;
    const seg3 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.008, 0.24, 8), tailMat);
    seg3.position.set(0.16, 1.10, -0.68);
    seg3.rotation.x = -0.45;
    seg3.rotation.z = -0.45;
    bodyGroup.add(seg1, seg2, seg3);
  } else if (isJoelTech) {
    // Cuello alto + capucha gris plegada del Nike Tech + puños negros en tobillos
    const techHoodMat = new THREE.MeshStandardMaterial({ color: 0x9097a2, roughness: 0.82 });
    const techTrimMat = new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.78 });
    const highCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.115, 0.075, 12), techHoodMat);
    highCollar.position.set(0, 1.44, 0.01);
    const backHood = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.14, 0.22), techHoodMat);
    backHood.position.set(0, 1.43, -0.06);
    bodyGroup.add(highCollar, backHood);
    for (const legP of [leftLeg, rightLeg]) {
      const ankleCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.045, 10), techTrimMat);
      ankleCuff.position.y = -legLen + 0.11;
      legP.add(ankleCuff);
    }
  }

  const shoulderY = 1.39;
  const shortSleeve = (isChica && !isJoelTech) || (isFoxy && !isNavajitasVape) || (isSinLlave && !isChismiPrisoner);
  const leftArm = addArm(bodyGroup, -0.30, shoulderY, 0.58, sleeveMat, handMat, 0.068, shortSleeve);
  const rightArm = addArm(bodyGroup, 0.30, shoulderY, 0.58, sleeveMat, handMat, 0.068, shortSleeve);

  if (isNavajitasVape) {
    // Anillos acolchados de plumifero UK Drill en ambas mangas
    const puffSleeveMat = new THREE.MeshStandardMaterial({ color: 0x1a1e29, roughness: 0.35, metalness: 0.22 });
    for (const armP of [leftArm, rightArm]) {
      for (const py of [-0.14, -0.31]) {
        const puffRing = new THREE.Mesh(new THREE.CylinderGeometry(0.080, 0.080, 0.14, 10), puffSleeveMat);
        puffRing.position.y = py;
        armP.add(puffRing);
      }
    }
  }

  if (isJoelTech) {
    const cuffMat = new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.78 });
    for (const armP of [leftArm, rightArm]) {
      const wristBand = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.060, 0.036, 10), cuffMat);
      wristBand.position.y = -0.45;
      armP.add(wristBand);
    }
  }

  if (isFoxy) {
    // Pulsera de diamantes y dos anillos dorados en brazo/mano derecha
    const wristMat = new THREE.MeshStandardMaterial({ color: 0xe6f6ff, emissive: 0x9fe4ff, emissiveIntensity: 1.0, metalness: 0.9, roughness: 0.15 });
    const bracelet = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.010, 8, 16), wristMat);
    bracelet.rotation.x = Math.PI / 2;
    bracelet.position.set(0, -0.42, 0);
    rightArm.add(bracelet);

    const ringMat = new THREE.MeshStandardMaterial({ color: 0xdfb84c, metalness: 0.9, roughness: 0.2 });
    for (const [rx, rz] of [[-0.022, 0.044], [0.020, 0.045]]) {
      const ring = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), ringMat);
      ring.position.set(rx, -0.51, rz);
      rightArm.add(ring);
    }

    if (isNavajitasVape) {
      // Vapeador box/pod llamativo bien visible en la mano derecha + boquilla + LED cian + vapor blanco
      const vapeGroup = new THREE.Group();
      vapeGroup.position.set(0.02, -0.53, 0.055);
      vapeGroup.rotation.x = 0.88;
      rightArm.add(vapeGroup);

      const vapeBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.052, 0.145, 0.034),
        new THREE.MeshStandardMaterial({
          color: 0x18c4e8,
          emissive: 0x0a5e78,
          emissiveIntensity: 0.7,
          metalness: 0.65,
          roughness: 0.2
        })
      );
      const vapeTip = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, 0.045, 0.022),
        new THREE.MeshStandardMaterial({ color: 0x0e1015, roughness: 0.4 })
      );
      vapeTip.position.set(0, 0.095, 0);
      const vapeLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, 0.065, 0.038),
        new THREE.MeshStandardMaterial({ color: 0xb8fbff, emissive: 0x52f2ff, emissiveIntensity: 2.8 })
      );
      vapeLed.position.set(0, 0.01, 0);
      vapeGroup.add(vapeBody, vapeTip, vapeLed);

      const vaporMat = new THREE.MeshBasicMaterial({
        color: 0xe6f8ff,
        transparent: true,
        opacity: 0.38,
        depthWrite: false
      });
      for (const [vx, vy, vr] of [[0, 0.14, 0.024], [0.012, 0.195, 0.032], [-0.008, 0.255, 0.038]]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(vr, 8, 8), vaporMat);
        puff.position.set(vx, vy, 0.005);
        vapeGroup.add(puff);
      }
    }
  } else if (isAxularGolden) {
    // Microfono negro/metalico en mano derecha para Golden Freddy
    const micHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.014, 0.15, 8),
      new THREE.MeshStandardMaterial({ color: 0x14151a, roughness: 0.5 })
    );
    micHandle.rotation.x = Math.PI / 2 - 0.35;
    micHandle.position.set(0, -0.52, 0.06);
    const micHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x8a92a0, metalness: 0.85, roughness: 0.3 })
    );
    micHead.position.set(0, -0.495, 0.13);
    rightArm.add(micHandle, micHead);
  } else if (isSinLlave) {
    if (isChismiPrisoner) {
      // Esposas metalicas de preso en ambas muñecas
      const cuffMetal = new THREE.MeshStandardMaterial({ color: 0xa4acb8, metalness: 0.88, roughness: 0.28 });
      for (const armP of [leftArm, rightArm]) {
        const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.011, 8, 16), cuffMetal);
        shackle.rotation.x = Math.PI / 2;
        shackle.position.set(0, -0.46, 0);
        armP.add(shackle);
      }
    }
    // Movil en mano derecha con pantalla fria brillante
    const phoneBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.058, 0.014, 0.11),
      new THREE.MeshStandardMaterial({ color: 0x11131a, roughness: 0.4 })
    );
    phoneBody.position.set(0, -0.54, 0.055);
    rightArm.add(phoneBody);
    const phoneGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.048, 0.095),
      new THREE.MeshStandardMaterial({ color: 0xb8eeff, emissive: 0x5ed2ff, emissiveIntensity: 2.3 })
    );
    phoneGlow.rotation.x = -Math.PI / 2;
    phoneGlow.position.set(0, -0.532, 0.055);
    rightArm.add(phoneGlow);
  }

  // Cuello y Cabeza
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 10), skinMat);
  neck.position.set(0, 1.46, 0);
  bodyGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.63, 0);
  bodyGroup.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.30), skinMat);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Cejas oscuras
  const browMat = new THREE.MeshStandardMaterial({ color: isBonnie ? 0x5c4f3b : 0x1c1714, roughness: 0.8 });
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.03), browMat);
  browL.position.set(-0.075, 0.065, 0.145);
  const browR = browL.clone();
  browR.position.x = 0.075;
  headGroup.add(browL, browR);

  // Nariz sutil
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, 0.04), skinMat);
  nose.position.set(0, -0.01, 0.158);
  headGroup.add(nose);

  // Boca / expresion
  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.02, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x261212, roughness: 0.9 })
  );
  mouth.position.set(0, -0.085, 0.148);
  headGroup.add(mouth);

  // Detalles especificos por personaje
  let eyeColor = 0xffffff;

  if (isAndoniMuslim) {
    eyeColor = 0xff2236;
    // Mantiene cara, piercings y media sonrisa de Andoni + keffiyeh blanco clasico con agal negro doble
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.085, 0.055), skinMat);
      ear.position.set(side * 0.166, -0.005, 0.0);
      headGroup.add(ear);
    }
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xe6eaf2, metalness: 0.9, roughness: 0.2 });
    const noseStud = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), silverMat);
    noseStud.position.set(-0.028, -0.022, 0.164);
    const earStud = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), silverMat);
    earStud.position.set(0.175, -0.042, 0.015);
    headGroup.add(noseStud, earStud);
    mouth.rotation.z = 0.07;
    mouth.position.y = -0.088;

    const ghutraMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.84 });
    const agalMat = new THREE.MeshStandardMaterial({ color: 0x141418, roughness: 0.65 });

    const ghutraCrown = new THREE.Mesh(new THREE.BoxGeometry(0.365, 0.14, 0.355), ghutraMat);
    ghutraCrown.position.set(0, 0.16, -0.005);
    headGroup.add(ghutraCrown);

    const ghutraBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.08), ghutraMat);
    ghutraBack.position.set(0, -0.03, -0.145);
    headGroup.add(ghutraBack);

    for (const side of [-1, 1]) {
      const drape = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.30, 0.22), ghutraMat);
      drape.position.set(side * 0.172, -0.02, -0.04);
      headGroup.add(drape);
    }

    for (const ay of [0.168, 0.194]) {
      const agal = new THREE.Mesh(new THREE.TorusGeometry(0.186, 0.016, 8, 22), agalMat);
      agal.rotation.x = Math.PI / 2;
      agal.position.set(0, ay, -0.004);
      headGroup.add(agal);
    }
  } else if (isBonnie) {
    eyeColor = 0xff2236;
    // Andoni (Foto 1): sin capucha en cabeza, pelo rubio ceniza / castaño claro despeinado, piercing nariz/oreja y media sonrisa
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.085, 0.055), skinMat);
      ear.position.set(side * 0.166, -0.005, 0.0);
      headGroup.add(ear);
    }
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xe6eaf2, metalness: 0.9, roughness: 0.2 });
    const noseStud = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), silverMat);
    noseStud.position.set(-0.028, -0.022, 0.164);
    const earStud = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), silverMat);
    earStud.position.set(0.175, -0.042, 0.015);
    headGroup.add(noseStud, earStud);

    // Media sonrisa pícara
    mouth.rotation.z = 0.07;
    mouth.position.y = -0.088;

    const blondAsh = new THREE.MeshStandardMaterial({ color: 0x8e7954, roughness: 0.78 });
    const blondLight = new THREE.MeshStandardMaterial({ color: 0xa89268, roughness: 0.75 });

    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.34), blondAsh);
    crown.position.set(0, 0.165, -0.005);
    headGroup.add(crown);

    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.18, 0.10), blondAsh);
    hairBack.position.set(0, 0.05, -0.135);
    headGroup.add(hairBack);

    for (const side of [-1, 1]) {
      const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.16), blondAsh);
      sideTrim.position.set(side * 0.162, 0.088, 0.02);
      headGroup.add(sideTrim);
    }

    const messyTop = [
      [-0.08, 0.215, 0.02, 0.085], [0.02, 0.228, 0.0, 0.095], [0.10, 0.21, 0.01, 0.082]
    ];
    for (const [tx, ty, tz, tr] of messyTop) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(tr, 8, 8), blondLight);
      puff.scale.set(1.2, 0.65, 1.15);
      puff.position.set(tx, ty, tz);
      headGroup.add(puff);
    }

    const andoniBangs = [
      [-0.13, 0.112, 0.145, 0.026, 0.105, 0.22],
      [-0.095, 0.104, 0.156, 0.028, 0.122, 0.12],
      [-0.055, 0.098, 0.160, 0.028, 0.128, -0.06],
      [-0.015, 0.105, 0.162, 0.027, 0.118, 0.15],
      [0.028, 0.100, 0.160, 0.028, 0.125, -0.10],
      [0.068, 0.104, 0.156, 0.026, 0.118, 0.08],
      [0.108, 0.110, 0.148, 0.025, 0.105, -0.16]
    ];
    for (let k = 0; k < andoniBangs.length; k++) {
      const [bx, by, bz, br, blen, rz] = andoniBangs[k];
      const lock = new THREE.Mesh(
        new THREE.ConeGeometry(br, blen, 6),
        k % 2 === 0 ? blondLight : blondAsh
      );
      lock.position.set(bx, by, bz);
      lock.rotation.set(Math.PI + 0.16, 0, rz);
      headGroup.add(lock);
    }
  } else if (isFreddy) {
    eyeColor = 0x36e8ff;
    // Barba recortada dejando piel visible en pomulos y bigote marcado en relieve
    const beardMat = new THREE.MeshStandardMaterial({ color: 0x1a1310, roughness: 0.92 });
    const jawBeard = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.072, 0.23), beardMat);
    jawBeard.position.set(0, -0.145, 0.045);
    headGroup.add(jawBeard);

    const chinGoatee = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.058, 0.04), beardMat);
    chinGoatee.position.set(0, -0.132, 0.148);
    headGroup.add(chinGoatee);

    for (const side of [-1, 1]) {
      const sideJaw = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.10, 0.14), beardMat);
      sideJaw.position.set(side * 0.152, -0.105, -0.01);
      headGroup.add(sideJaw);
    }

    const mustacheCenter = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.028, 0.042), beardMat);
    mustacheCenter.position.set(0, -0.046, 0.164);
    headGroup.add(mustacheCenter);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.030, 0.042), beardMat);
      wing.position.set(side * 0.044, -0.054, 0.162);
      wing.rotation.z = -side * 0.26;
      headGroup.add(wing);
    }

    if (!isRatSuit) {
      // Gorra estampada de leopardo (amarilla/marron)
      const leoMat = new THREE.MeshStandardMaterial({ map: getLeopardTex(), roughness: 0.75 });
      const capCrown = new THREE.Mesh(
        new THREE.SphereGeometry(0.20, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
        leoMat
      );
      capCrown.position.set(0, 0.09, 0);
      headGroup.add(capCrown);

      const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.22), leoMat);
      capBrim.position.set(0, 0.10, 0.18);
      capBrim.rotation.x = 0.08;
      headGroup.add(capBrim);
    } else {
      // Capucha gris de traje de rata rodeando cabeza sin tapar barba, bigote ni gafas + orejas, bigotes y nariz rosa
      const ratFurMat = new THREE.MeshStandardMaterial({ color: 0x6f6c74, roughness: 0.86 });
      const ratPinkMat = new THREE.MeshStandardMaterial({ color: 0xf08c9e, roughness: 0.72 });

      const ratHood = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.345), ratFurMat);
      ratHood.position.set(0, 0.165, -0.006);
      const ratBack = new THREE.Mesh(new THREE.BoxGeometry(0.355, 0.34, 0.095), ratFurMat);
      ratBack.position.set(0, 0.01, -0.14);
      headGroup.add(ratHood, ratBack);

      for (const side of [-1, 1]) {
        const ratSide = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.30, 0.20), ratFurMat);
        ratSide.position.set(side * 0.168, 0.01, -0.05);
        headGroup.add(ratSide);

        const earOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 14), ratFurMat);
        earOuter.rotation.x = Math.PI / 2;
        earOuter.position.set(side * 0.195, 0.24, -0.01);
        const earInner = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.034, 12), ratPinkMat);
        earInner.rotation.x = Math.PI / 2;
        earInner.position.set(side * 0.195, 0.24, -0.005);
        headGroup.add(earOuter, earInner);
      }

      const ratNoseTip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), ratPinkMat);
      ratNoseTip.position.set(0, -0.01, 0.178);
      headGroup.add(ratNoseTip);

      const whiskerMat = new THREE.MeshStandardMaterial({ color: 0x1e1b22, roughness: 0.8 });
      for (const side of [-1, 1]) {
        for (const wy of [-0.025, -0.040, -0.055]) {
          const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.002, 0.16, 5), whiskerMat);
          wMesh.rotation.z = Math.PI / 2 + side * (wy + 0.040) * 3.0;
          wMesh.position.set(side * 0.135, wy, 0.16);
          headGroup.add(wMesh);
        }
      }
    }

    // Gafas oscuras sobre los ojos brillantes
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x111216, metalness: 0.7, roughness: 0.3 });
    const lensMat = new THREE.MeshBasicMaterial({
      color: 0xaad8ff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false
    });
    for (const side of [-1, 1]) {
      const lx = side * 0.072;
      const ly = 0.015;
      const lz = 0.172;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.016), frameMat);
      topBar.position.set(lx, ly + 0.036, lz);
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.016), frameMat);
      botBar.position.set(lx, ly - 0.034, lz);
      const outBar = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.076, 0.016), frameMat);
      outBar.position.set(lx + side * 0.052, ly + 0.001, lz);
      const inBar = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.076, 0.016), frameMat);
      inBar.position.set(lx - side * 0.052, ly + 0.001, lz);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.095, 0.062), lensMat);
      glass.position.set(lx, ly, lz - 0.002);
      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.22), frameMat);
      temple.position.set(side * 0.162, ly + 0.01, lz - 0.11);
      headGroup.add(topBar, botBar, outBar, inBar, glass, temple);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.014, 0.016), frameMat);
    bridge.position.set(0, 0.022, 0.174);
    headGroup.add(bridge);
  } else if (isChica) {
    eyeColor = 0xff38d6;
    // Joel (Foto 2): cara mas llena sin barba, pelo corto ondulado oscuro, lunar en mejilla y papada con 3 pelos
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.086, 0.055), skinMat);
      ear.position.set(side * 0.168, -0.005, 0.0);
      headGroup.add(ear);
    }
    const mole = new THREE.Mesh(
      new THREE.SphereGeometry(0.007, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0x3b261d, roughness: 0.9 })
    );
    mole.position.set(0.088, -0.024, 0.151);
    headGroup.add(mole);

    const hairMat = new THREE.MeshStandardMaterial({ color: 0x26201c, roughness: 0.86 });
    const hairWaveMat = new THREE.MeshStandardMaterial({ color: 0x342c27, roughness: 0.84 });
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.115, 0.33), hairMat);
    hairTop.position.set(0, 0.162, -0.005);
    headGroup.add(hairTop);

    for (const [wx, wy, wz, wr] of [
      [-0.09, 0.215, 0.05, 0.055], [-0.02, 0.222, 0.08, 0.062],
      [0.05, 0.218, 0.07, 0.058], [0.11, 0.208, 0.03, 0.052],
      [-0.05, 0.195, -0.04, 0.060], [0.06, 0.195, -0.04, 0.058]
    ]) {
      const wave = new THREE.Mesh(new THREE.SphereGeometry(wr, 8, 8), hairWaveMat);
      wave.scale.set(1.15, 0.65, 1.1);
      wave.position.set(wx, wy, wz);
      headGroup.add(wave);
    }

    const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.325, 0.042, 0.07), hairMat);
    fringe.position.set(0, 0.125, 0.132);
    headGroup.add(fringe);

    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.335, 0.20, 0.12), hairMat);
    hairBack.position.set(0, 0.06, -0.115);
    headGroup.add(hairBack);

    // Papada redondeada con 3 pelos sueltos debajo de la barbilla
    const papada = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), skinMat);
    papada.scale.set(1.18, 0.56, 0.92);
    papada.position.set(0, -0.165, 0.055);
    headGroup.add(papada);

    const chinHairMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.9 });
    const chinHairXs = [-0.042, 0.0, 0.044];
    for (let h = 0; h < chinHairXs.length; h++) {
      const chHair = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.002, 0.055, 6), chinHairMat);
      chHair.position.set(chinHairXs[h], -0.195, 0.135);
      chHair.rotation.x = 0.65;
      chHair.rotation.z = (h - 1) * 0.18;
      headGroup.add(chHair);
    }
  } else if (isFoxy) {
    eyeColor = 0xff6a24;
    // Navajitas (Foto 3): orejas con pendiente de diamante, corte en ceja, gesto serio y pelo rizado brocoli
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.085, 0.055), skinMat);
      ear.position.set(side * 0.166, -0.005, 0.0);
      headGroup.add(ear);
    }
    const earGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.015, 0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbff2ff, emissiveIntensity: 2.0 })
    );
    earGem.position.set(-0.176, -0.042, 0.015);
    headGroup.add(earGem);

    // Corte en la ceja + gesto serio
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.035), skinMat);
    slit.position.set(-0.088, 0.066, 0.146);
    headGroup.add(slit);
    mouth.scale.set(0.85, 0.85, 1);
    mouth.position.y = -0.092;

    // Pelo largo rizado estilo "brocoli": base degradada + copa alta/ancha de rizos + flequillo rizado
    const curlMat = new THREE.MeshStandardMaterial({ color: 0x241712, roughness: 0.88 });
    const curlHiMat = new THREE.MeshStandardMaterial({ color: 0x362219, roughness: 0.86 });
    const fadeMat = new THREE.MeshStandardMaterial({ color: 0x1b120e, roughness: 0.9 });

    const fadeBack = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.18, 0.10), fadeMat);
    fadeBack.position.set(0, 0.07, -0.12);
    headGroup.add(fadeBack);

    const broccoliClusters = [
      // Capa media ensanchada
      [-0.17, 0.18, 0.06, 0.072], [-0.09, 0.21, 0.12, 0.078], [0.0, 0.22, 0.13, 0.082],
      [0.09, 0.21, 0.12, 0.078], [0.17, 0.18, 0.06, 0.072],
      [-0.18, 0.19, -0.04, 0.074], [-0.09, 0.22, -0.06, 0.080], [0.0, 0.22, -0.10, 0.076],
      [0.09, 0.22, -0.06, 0.080], [0.18, 0.19, -0.04, 0.074],
      [-0.12, 0.18, -0.13, 0.068], [0.12, 0.18, -0.13, 0.068],
      // Capa superior alta estilo brocoli
      [-0.15, 0.27, 0.08, 0.082], [-0.05, 0.31, 0.10, 0.088], [0.06, 0.31, 0.10, 0.088],
      [0.16, 0.27, 0.07, 0.080], [-0.14, 0.29, -0.03, 0.082], [0.0, 0.34, 0.02, 0.090],
      [0.14, 0.29, -0.03, 0.082], [-0.07, 0.35, -0.05, 0.084], [0.07, 0.35, -0.05, 0.084],
      [0.0, 0.38, 0.04, 0.076],
      // Rizos largos cayendo por la frente (flequillo brocoli)
      [-0.13, 0.145, 0.165, 0.062], [-0.05, 0.13, 0.185, 0.068],
      [0.04, 0.135, 0.188, 0.066], [0.12, 0.145, 0.165, 0.062]
    ];
    for (let i = 0; i < broccoliClusters.length; i++) {
      const [cx, cy, cz, cr] = broccoliClusters[i];
      const curl = new THREE.Mesh(
        new THREE.SphereGeometry(cr, 9, 9),
        i % 3 === 0 ? curlHiMat : curlMat
      );
      curl.position.set(cx, cy, cz);
      headGroup.add(curl);
    }
    // Ceja ligeramente levantada
    browL.rotation.z = -0.12;
    browR.rotation.z = 0.06;

    if (isNavajitasVape) {
      // Gafas de sol oscuras estilizadas sobre los ojos de Navajitas
      const shadeFrameMat = new THREE.MeshStandardMaterial({ color: 0x0e1016, metalness: 0.72, roughness: 0.25 });
      const shadeLensMat = new THREE.MeshStandardMaterial({ color: 0x07090e, metalness: 0.9, roughness: 0.08 });
      for (const side of [-1, 1]) {
        const sx = side * 0.072;
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.066, 0.016), shadeLensMat);
        lens.position.set(sx, 0.015, 0.175);
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.014, 0.020), shadeFrameMat);
        rim.position.set(sx, 0.046, 0.175);
        const temple = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.22), shadeFrameMat);
        temple.position.set(side * 0.164, 0.024, 0.068);
        headGroup.add(lens, rim, temple);
      }
      const shadeBridge = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.014, 0.018), shadeFrameMat);
      shadeBridge.position.set(0, 0.028, 0.176);
      headGroup.add(shadeBridge);

      // Braga / pasamontañas negro (shiesty) cubriendo parte baja de cara y cuello
      const shiestyMat = new THREE.MeshStandardMaterial({ color: 0x111319, roughness: 0.85 });
      const shiesty = new THREE.Mesh(new THREE.BoxGeometry(0.335, 0.155, 0.32), shiestyMat);
      shiesty.position.set(0, -0.105, 0.008);
      headGroup.add(shiesty);
    }
  } else if (isGolden) {
    eyeColor = 0xffe66b;
    // Rasgos faciales fieles a la referencia: mandibula marcada, orejas con piercing, cejas pobladas, morritos y flequillo despeinado oscuro

    // Mandibula definida + punta nasal ligeramente rosada
    const jawAccent = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.06, 0.24), skinMat);
    jawAccent.position.set(0, -0.155, 0.015);
    headGroup.add(jawAccent);

    const noseTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xdca596, roughness: 0.72 })
    );
    noseTip.position.set(0, -0.025, 0.165);
    headGroup.add(noseTip);

    // Orejas + pendiente negro en oreja izquierda
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.088, 0.055), skinMat);
      ear.position.set(side * 0.168, -0.005, 0.0);
      headGroup.add(ear);
    }
    const stud = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.3, metalness: 0.4 })
    );
    stud.position.set(-0.175, -0.044, 0.014);
    headGroup.add(stud);

    // Cejas pobladas oscuras ligeramente fruncidas
    browL.scale.set(1.22, 1.65, 1.15);
    browR.scale.set(1.22, 1.65, 1.15);
    browL.position.y = 0.058;
    browR.position.y = 0.058;
    browL.rotation.z = -0.06;
    browR.rotation.z = 0.06;

    // Boca con gesto de morritos rosados-rojizos
    mouth.visible = false;
    const upperLip = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.022, 0.032),
      new THREE.MeshStandardMaterial({ color: 0xc86460, roughness: 0.62 })
    );
    upperLip.position.set(0, -0.081, 0.158);
    const lowerLip = new THREE.Mesh(
      new THREE.BoxGeometry(0.076, 0.024, 0.030),
      new THREE.MeshStandardMaterial({ color: 0xb85250, roughness: 0.64 })
    );
    lowerLip.position.set(0, -0.097, 0.157);
    const lipCrease = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.005, 0.034),
      new THREE.MeshStandardMaterial({ color: 0x6b2c2a, roughness: 0.85 })
    );
    lipCrease.position.set(0, -0.089, 0.160);
    headGroup.add(upperLip, lowerLip, lipCrease);

    // Pelo castaño oscuro con flequillo desfilado cayendo sobre la frente
    const axHairMat = new THREE.MeshStandardMaterial({ color: 0x261b14, roughness: 0.82 });
    const axHairHiMat = new THREE.MeshStandardMaterial({ color: 0x38281d, roughness: 0.78 });

    const axHairTop = new THREE.Mesh(new THREE.BoxGeometry(0.345, 0.115, 0.34), axHairMat);
    axHairTop.position.set(0, 0.168, -0.005);
    headGroup.add(axHairTop);

    const axTopLayer = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.28), axHairHiMat);
    axTopLayer.position.set(0, 0.215, 0.01);
    headGroup.add(axTopLayer);

    const axHairBack = new THREE.Mesh(new THREE.BoxGeometry(0.335, 0.18, 0.10), axHairMat);
    axHairBack.position.set(0, 0.055, -0.135);
    headGroup.add(axHairBack);

    for (const side of [-1, 1]) {
      const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.105, 0.15), axHairMat);
      sideTrim.position.set(side * 0.162, 0.085, 0.02);
      headGroup.add(sideTrim);
    }

    // 11 mechones afilados cayendo hacia las cejas
    const strands = [
      [-0.135, 0.112, 0.146, 0.024, 0.105, 0.18],
      [-0.105, 0.106, 0.155, 0.026, 0.115, 0.08],
      [-0.075, 0.102, 0.158, 0.028, 0.125, -0.06],
      [-0.048, 0.098, 0.160, 0.024, 0.120, 0.12],
      [-0.020, 0.104, 0.162, 0.029, 0.115, -0.10],
      [0.008, 0.096, 0.162, 0.026, 0.130, 0.05],
      [0.036, 0.102, 0.160, 0.028, 0.118, 0.14],
      [0.064, 0.098, 0.158, 0.025, 0.126, -0.08],
      [0.092, 0.104, 0.156, 0.027, 0.115, 0.06],
      [0.118, 0.110, 0.150, 0.023, 0.108, -0.14],
      [0.140, 0.116, 0.144, 0.022, 0.100, -0.20]
    ];
    for (let s = 0; s < strands.length; s++) {
      const [sx, sy, sz, sr, slen, rz] = strands[s];
      const strand = new THREE.Mesh(
        new THREE.ConeGeometry(sr, slen, 6),
        s % 3 === 1 ? axHairHiMat : axHairMat
      );
      strand.position.set(sx, sy, sz);
      strand.rotation.set(Math.PI + 0.18, 0, rz);
      headGroup.add(strand);
    }

    if (isAxularGolden) {
      // Capucha dorada de Golden Freddy rodeando cabeza/cuello sin tapar cara ni flequillo + orejas de oso y chistera
      const gfGoldHood = new THREE.MeshStandardMaterial({ color: 0xd4a428, roughness: 0.82 });
      const gfGoldLight = new THREE.MeshStandardMaterial({ color: 0xe5be4e, roughness: 0.8 });
      const gfDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f1016, roughness: 0.6 });

      const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.075, 0.355), gfGoldHood);
      hoodTop.position.set(0, 0.205, -0.008);
      const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(0.365, 0.34, 0.095), gfGoldHood);
      hoodBack.position.set(0, 0.02, -0.142);
      headGroup.add(hoodTop, hoodBack);

      for (const side of [-1, 1]) {
        const hoodSide = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.30, 0.21), gfGoldHood);
        hoodSide.position.set(side * 0.172, 0.02, -0.045);
        headGroup.add(hoodSide);

        const bearEar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.038, 14), gfGoldHood);
        bearEar.rotation.x = Math.PI / 2;
        bearEar.position.set(side * 0.185, 0.25, -0.005);
        const earIn = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.042, 12), gfGoldLight);
        earIn.rotation.x = Math.PI / 2;
        earIn.position.set(side * 0.185, 0.25, 0.0);
        headGroup.add(bearEar, earIn);
      }

      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.018, 14), gfDarkMat);
      hatBrim.position.set(0, 0.24, -0.005);
      const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.11, 14), gfDarkMat);
      hatCrown.position.set(0, 0.30, -0.005);
      headGroup.add(hatBrim, hatCrown);
    }
  } else if (isSinLlave) {
    eyeColor = 0xffe135;
    // Chismi / El Sin Llave (Foto): pelo corto oscuro, degradado con raya izquierda marcada, flequillo corto desfilado y corte en la ceja
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.088, 0.058), skinMat);
      ear.position.set(side * 0.168, -0.005, 0.0);
      headGroup.add(ear);
    }

    // Corte (eyebrow slit) en su ceja izquierda (+X desde su cara)
    const slitPatch = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.024, 0.034), skinMat);
    slitPatch.position.set(0.095, 0.066, 0.146);
    headGroup.add(slitPatch);

    // Media sonrisa sutil + bigote y perilla marcados
    mouth.scale.set(1.15, 0.85, 1);
    mouth.position.y = -0.082;

    const facialHairMat = new THREE.MeshStandardMaterial({ color: 0x1d1614, roughness: 0.90 });
    const mustacheMid = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.022, 0.032), facialHairMat);
    mustacheMid.position.set(0, -0.048, 0.160);
    headGroup.add(mustacheMid);
    for (const side of [-1, 1]) {
      const mWing = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.022, 0.030), facialHairMat);
      mWing.position.set(side * 0.038, -0.055, 0.158);
      mWing.rotation.z = -side * 0.22;
      headGroup.add(mWing);
    }

    const soulPatch = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.020, 0.028), facialHairMat);
    soulPatch.position.set(0, -0.102, 0.152);
    const goateeFront = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.056, 0.036), facialHairMat);
    goateeFront.position.set(0, -0.130, 0.148);
    const goateeUnder = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.026, 0.065), facialHairMat);
    goateeUnder.position.set(0, -0.158, 0.118);
    headGroup.add(soulPatch, goateeFront, goateeUnder);

    const chHairMat = new THREE.MeshStandardMaterial({ color: 0x281f1b, roughness: 0.78 });
    const chHairHiMat = new THREE.MeshStandardMaterial({ color: 0x382c26, roughness: 0.76 });
    const chHairFadeMat = new THREE.MeshStandardMaterial({ color: 0x3a2f2a, roughness: 0.84 });
    const chTop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.115, 0.335), chHairMat);
    chTop.position.set(0, 0.175, 0.004);
    headGroup.add(chTop);

    const chCrownCap = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.045, 0.29), chHairHiMat);
    chCrownCap.position.set(0, 0.228, 0.008);
    headGroup.add(chCrownCap);

    const chForeheadLine = new THREE.Mesh(new THREE.BoxGeometry(0.332, 0.064, 0.064), chHairMat);
    chForeheadLine.position.set(0, 0.122, 0.142);
    headGroup.add(chForeheadLine);

    const chBack = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.18, 0.065), chHairFadeMat);
    chBack.position.set(0, 0.075, -0.138);
    headGroup.add(chBack);

    for (const side of [-1, 1]) {
      const sideFade = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.115, 0.27), chHairFadeMat);
      sideFade.position.set(side * 0.165, 0.105, -0.006);
      headGroup.add(sideFade);
    }

    // Raya/linea marcada en el lado izquierdo del degradado (+X)
    const fadeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.21), skinMat);
    fadeStripe.position.set(0.174, 0.115, -0.015);
    fadeStripe.rotation.x = 0.28;
    headGroup.add(fadeStripe);

    // Flequillo corto desfilado/recto con picos visibles bajando hacia las cejas
    const fringe = [
      [-0.125, 0.092, 0.164, 0.026, 0.105, 0.08],
      [-0.082, 0.086, 0.170, 0.028, 0.116, 0.02],
      [-0.040, 0.084, 0.172, 0.027, 0.120, -0.04],
      [0.002, 0.082, 0.173, 0.028, 0.122, 0.03],
      [0.044, 0.085, 0.172, 0.027, 0.116, -0.05],
      [0.084, 0.088, 0.169, 0.027, 0.112, 0.04],
      [0.125, 0.093, 0.164, 0.025, 0.102, -0.08]
    ];
    for (let fIdx = 0; fIdx < fringe.length; fIdx++) {
      const [fx, fy, fz, fr, flen, rz] = fringe[fIdx];
      const fMesh = new THREE.Mesh(
        new THREE.ConeGeometry(fr, flen, 6),
        fIdx % 2 === 1 ? chHairHiMat : chHairMat
      );
      fMesh.position.set(fx, fy, fz);
      fMesh.rotation.set(Math.PI + 0.15, 0, rz);
      headGroup.add(fMesh);
    }
  }

  const eyeRig = createEyes(headGroup, 0.015, 0.15, 0.072, eyeColor);

  root.userData.parts = {
    body: bodyGroup,
    head: headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    eyes: eyeRig.eyes,
    eyeHalos: eyeRig.eyeHalos,
    eyeMat: eyeRig.eyeMat,
    haloMat: eyeRig.haloMat,
    baseBodyScale: [bodyScaleW, heightScale, 1]
  };

  return root;
}

export function updateCharacterPose(model, id, pose, time, eyeGlow = 1) {
  if (!model || !model.userData || !model.userData.parts) return;
  const p = model.userData.parts;

  // Reset base transforms
  p.body.position.set(0, 0, 0);
  p.body.rotation.set(0, 0, 0);
  p.head.rotation.set(0, 0, 0);
  p.leftArm.rotation.set(0, 0, 0);
  p.rightArm.rotation.set(0, 0, 0);
  p.leftLeg.rotation.set(0, 0, 0);
  p.rightLeg.rotation.set(0, 0, 0);

  const glow = Math.max(0.02, Math.min(1, eyeGlow));
  p.eyeMat.emissiveIntensity = 3.4 * glow;
  p.haloMat.opacity = 0.42 * glow;

  if (pose === 'idle') {
    const breath = Math.sin(time * 2.2 + (id.length || 0)) * 0.012;
    p.body.position.y = breath;
    p.head.rotation.z = Math.sin(time * 1.1) * 0.06;
    p.head.rotation.y = Math.sin(time * 0.7) * 0.08;
    p.leftArm.rotation.z = 0.08;
    p.rightArm.rotation.z = -0.08;
    if (id === 'foxy') {
      p.leftArm.rotation.x = -0.35;
      if (model.userData.skin === 'shades_vape') {
        p.rightArm.rotation.x = -0.88;
        p.rightArm.rotation.z = 0.12;
      } else {
        p.rightArm.rotation.z = -0.18;
      }
      p.head.rotation.z = -0.08;
    }
  } else if (pose === 'peeking') {
    p.body.rotation.x = 0.14;
    p.body.rotation.z = -0.12;
    p.head.rotation.y = 0.18;
    p.leftArm.rotation.x = -0.65;
    p.rightArm.rotation.x = -0.25;
  } else if (pose === 'running') {
    const stride = Math.sin(time * 18);
    p.body.position.y = Math.abs(Math.cos(time * 18)) * 0.08;
    p.body.rotation.x = 0.28;
    p.leftLeg.rotation.x = stride * 0.85;
    p.rightLeg.rotation.x = -stride * 0.85;
    p.leftArm.rotation.x = -stride * 0.95 - 0.35;
    p.rightArm.rotation.x = stride * 0.95 - 0.35;
    p.head.rotation.x = -0.18;
  } else if (pose === 'seated') {
    p.body.position.y = -0.52;
    p.leftLeg.rotation.x = -1.42;
    p.rightLeg.rotation.x = -1.42;
    p.leftLeg.rotation.z = 0.18;
    p.rightLeg.rotation.z = -0.18;
    p.leftArm.rotation.x = -0.45;
    p.rightArm.rotation.x = -0.45;
    p.head.rotation.z = 0.18;
    p.head.rotation.x = 0.12 + Math.sin(time * 14) * 0.03;
  } else if (pose === 'chismi_calm') {
    p.body.position.y = Math.sin(time * 1.8) * 0.01;
    p.leftArm.rotation.z = 0.10;
    p.rightArm.rotation.x = -0.82;
    p.rightArm.rotation.z = -0.18;
    p.head.rotation.x = 0.18;
    p.head.rotation.y = Math.sin(time * 0.8) * 0.07;
  } else if (pose === 'chismi_impatient') {
    p.body.position.y = Math.sin(time * 3.8) * 0.018;
    p.body.rotation.z = Math.sin(time * 2.2) * 0.04;
    p.leftArm.rotation.x = -0.35 + Math.sin(time * 5.0) * 0.12;
    p.rightArm.rotation.x = -0.95 + Math.sin(time * 7.5) * 0.16;
    p.head.rotation.x = 0.04;
    p.head.rotation.y = Math.sin(time * 3.2) * 0.22;
  } else if (pose === 'chismi_banging') {
    const bang = Math.sin(time * 22);
    p.body.position.y = Math.abs(bang) * 0.025;
    p.body.rotation.x = 0.10 + bang * 0.06;
    p.leftArm.rotation.x = -1.15 - bang * 0.55;
    p.rightArm.rotation.x = -1.15 + bang * 0.55;
    p.head.rotation.z = Math.sin(time * 18) * 0.10;
    p.head.rotation.x = -0.05;
    p.eyeMat.emissiveIntensity = 4.2;
    p.haloMat.opacity = 0.55;
  } else if (pose === 'jumpscare') {
    p.body.position.y = Math.sin(time * 42) * 0.04;
    p.body.rotation.x = 0.16;
    p.leftArm.rotation.x = -1.45 + Math.sin(time * 36) * 0.22;
    p.rightArm.rotation.x = -1.45 - Math.sin(time * 36) * 0.22;
    p.leftArm.rotation.z = 0.24;
    p.rightArm.rotation.z = -0.24;
    p.head.rotation.z = Math.sin(time * 48) * 0.18;
    p.head.rotation.y = Math.cos(time * 39) * 0.14;
    p.eyeMat.emissiveIntensity = 4.5;
    p.haloMat.opacity = 0.65;
  }
}
