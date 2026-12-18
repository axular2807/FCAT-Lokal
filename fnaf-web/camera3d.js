import * as THREE from 'three';
import { createCharacterModel, updateCharacterPose } from './models3d.js';
import { createLokalScene } from './scene3d.js';

const LOGICAL_W = 1280;
const LOGICAL_H = 720;
const PAN_MAX = 240;

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif
  uniform sampler2D tDiffuse;
  uniform float uTime;
  uniform float uCctvMode;
  uniform float uStaticAmount;
  uniform float uDisrupted;
  uniform float uVignette;
  uniform float uAwake;
  uniform float uSugar;
  uniform float uChocoEffect;
  uniform float uChocoBurst;
  uniform float uParanoia;
  varying vec2 vUv;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec2 uv = vUv;

    // Suave distorsion de onda y aberracion cromatica por efecto de chocolate o paranoia
    if (uChocoEffect > 0.005) {
      uv.x += sin(uv.y * 10.0 + uTime * 3.8) * 0.004 * uChocoEffect;
    }
    if (uParanoia > 0.02) {
      float glitchRow = step(0.92, hash12(vec2(floor(uv.y * 24.0), floor(uTime * 16.0))));
      uv.x += (hash12(vec2(uTime * 31.0, floor(uv.y * 18.0))) - 0.5) * 0.028 * uParanoia * glitchRow;
    }

    vec3 col;
    if (uChocoEffect > 0.005 || uParanoia > 0.02) {
      float edge = length(uv - 0.5) * (0.012 * uChocoEffect + 0.009 * uParanoia);
      col.r = texture2D(tDiffuse, clamp(uv + vec2(edge, 0.0), 0.0, 1.0)).r;
      col.g = texture2D(tDiffuse, clamp(uv, 0.0, 1.0)).g;
      col.b = texture2D(tDiffuse, clamp(uv - vec2(edge, 0.0), 0.0, 1.0)).b;
    } else {
      col = texture2D(tDiffuse, clamp(uv, 0.0, 1.0)).rgb;
    }

    // Modo CCTV: vision nocturna verdosa + barras de interferencia + estatica fuerte
    if (uCctvMode > 0.5) {
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, vec3(lum * 0.85, lum * 1.32, lum * 0.92), 0.50);

      float barBand = step(0.96, hash12(vec2(floor(uv.y * 28.0), floor(uTime * 14.0))));
      col += vec3(barBand * (uDisrupted > 0.5 ? 0.35 : 0.12));
    }

    // Grano / estatica animada
    float n = hash12(uv * vec2(320.0, 180.0) + vec2(fract(uTime * 23.7), fract(uTime * 11.3)));
    float grainStrength = uStaticAmount + uDisrupted * 0.62 + uParanoia * 0.09;
    col = mix(col, vec3(n), clamp(grainStrength, 0.0, 0.88));

    // Scanlines CRT
    float scan = 0.94 + 0.06 * sin(uv.y * 720.0 * 1.57);
    col *= scan;

    // Aura de color al consumir chocolate + destello inicial
    if (uChocoBurst > 0.005) {
      float flashDist = length(uv - vec2(0.52, 0.85));
      float flash = smoothstep(0.75, 0.0, flashDist) * uChocoBurst * 0.32;
      col += vec3(1.0, 0.72, 0.32) * flash;
    }
    if (uChocoEffect > 0.005) {
      float p = uTime * 1.4;
      vec3 auraCol = vec3(
        0.55 + 0.45 * sin(p),
        0.35 + 0.45 * sin(p + 2.094),
        0.55 + 0.45 * sin(p + 4.188)
      );
      float edgeGlow = smoothstep(0.26, 0.78, length(uv - 0.5));
      col += auraCol * edgeGlow * (0.34 * uChocoEffect);
    }

    // Viñeta oscura progresiva
    float dist = distance(uv, vec2(0.5));
    float vig = smoothstep(0.32, 0.86, dist);
    col *= 1.0 - vig * uVignette;

    // Parpados y somnolencia de Vigilia (uAwake < 65)
    if (uAwake < 65.0) {
      float d = clamp((65.0 - uAwake) / 65.0, 0.0, 1.0);
      float blinkPulse = max(0.0, sin(uTime * (2.6 + d * 3.8)));
      float lidFrac = min(0.46, d * 0.25 + d * blinkPulse * 0.22);
      float edgeDist = min(uv.y, 1.0 - uv.y);
      float lidMask = smoothstep(lidFrac, lidFrac + 0.06, edgeDist);
      col *= mix(1.0 - d * 0.45, 1.0, lidMask);
      col *= lidMask;
    }

    // Pulso de peligro por exceso de azucar (uSugar > 60)
    if (uSugar > 60.0) {
      float s = clamp((uSugar - 60.0) / 40.0, 0.0, 1.0);
      float beat = 0.5 + 0.5 * sin(uTime * (6.0 + s * 8.0));
      float rush = smoothstep(0.28, 0.85, length(uv - 0.5));
      col += vec3(0.95, 0.10, 0.30) * rush * s * (0.28 + beat * 0.42);
    }

    // Sombra rojiza sutil en los bordes por paranoia de baja vigilia
    if (uParanoia > 0.02) {
      float pEdge = smoothstep(0.25, 0.88, length(uv - 0.5));
      float pPulse = 0.6 + 0.4 * sin(uTime * 7.5);
      col = mix(col, col * vec3(0.75, 0.35, 0.40) + vec3(0.14, 0.01, 0.03), pEdge * uParanoia * 0.48 * pPulse);
    }

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

function createSmokeTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(235, 240, 248, 0.85)');
  g.addColorStop(0.5, 'rgba(198, 206, 222, 0.35)');
  g.addColorStop(1, 'rgba(170, 180, 198, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function detectLowEndDevice() {
  const cores = navigator.hardwareConcurrency || 0;
  const mem = navigator.deviceMemory || 0;
  const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  return (cores > 0 && cores <= 4) || (mem > 0 && mem <= 4) || coarse;
}

export class Renderer3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.width = LOGICAL_W;
    this.height = LOGICAL_H;
    this.autoLowEnd = detectLowEndDevice();
    this.qualityMode = 'auto';
    this.rtWidth = LOGICAL_W;
    this.rtHeight = LOGICAL_H;
    this.maxSmoke = 48;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.autoLowEnd,
      powerPreference: this.autoLowEnd ? 'low-power' : 'high-performance'
    });
    this.renderer.setSize(LOGICAL_W, LOGICAL_H, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.26;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // RenderTarget para post-proceso CRT / CCTV / Vigilia / Choco
    this.renderTarget = new THREE.WebGLRenderTarget(this.rtWidth, this.rtHeight, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat
    });

    this.postScene = new THREE.Scene();
    this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.postMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.renderTarget.texture },
        uTime: { value: 0 },
        uCctvMode: { value: 0 },
        uStaticAmount: { value: 0.04 },
        uDisrupted: { value: 0 },
        uVignette: { value: 0.65 },
        uAwake: { value: 100 },
        uSugar: { value: 0 },
        uChocoEffect: { value: 0 },
        uChocoBurst: { value: 0 },
        uParanoia: { value: 0 }
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false
    });
    this.postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMat);
    this.postScene.add(this.postQuad);

    // Escena principal del Lokal Andoni 3D
    this.world = createLokalScene();
    this.skins = {
      bonnie: 'default',
      chica: 'default',
      foxy: 'default',
      freddy: 'default',
      golden_freddy: 'default',
      sinLlave: 'default',
      choco: 'default'
    };

    // Camara primera persona del jugador en la oficina
    this.playerCam = new THREE.PerspectiveCamera(62, LOGICAL_W / LOGICAL_H, 0.08, 45);
    this.playerCam.position.set(0, 1.52, 1.15);
    this.playerCam.rotation.order = 'YXZ';
    this.world.scene.add(this.playerCam);
    this.currentYaw = 0;

    // Canuto / chocolate enrolado en primera persona pegado a la camara
    this.chocoRig = this._createFirstPersonChoco();
    this.playerCam.add(this.chocoRig.group);

    // Humo 3D frente a la camara
    this.smokeParticles = [];
    this.smokeTex = createSmokeTexture();
    this.smokeGroup = new THREE.Group();
    this.playerCam.add(this.smokeGroup);

    // Raycaster para interaccion en 3D
    this.raycaster = new THREE.Raycaster();
    this.ndcMouse = new THREE.Vector2();

    // Escena dedicada para Jumpscares 3D
    this._initJumpscareScene();
    // Escena dedicada para Menu, Victoria y Previews de Modelos
    this._initOverlayScenes();

    this.setQuality('auto');
  }

  _detectLowEndDevice() {
    return detectLowEndDevice();
  }

  setQuality(mode = 'auto') {
    const valid = mode === 'low' || mode === 'high' ? mode : 'auto';
    const effectiveLow = valid === 'low' || (valid === 'auto' && this.autoLowEnd);
    this.qualityMode = valid;

    const dpr = window.devicePixelRatio || 1;
    const targetPr =
      valid === 'low'
        ? Math.min(dpr, 0.85)
        : effectiveLow
        ? Math.min(dpr, 1.0)
        : Math.min(dpr, 1.35);

    this.renderer.setPixelRatio(targetPr);
    this.renderer.setSize(LOGICAL_W, LOGICAL_H, false);

    this.rtWidth = valid === 'low' ? 768 : effectiveLow ? 854 : LOGICAL_W;
    this.rtHeight = valid === 'low' ? 432 : effectiveLow ? 480 : LOGICAL_H;
    this.renderTarget.setSize(this.rtWidth, this.rtHeight);

    this.maxSmoke = valid === 'low' ? 20 : effectiveLow ? 28 : 48;
    while (this.smokeParticles.length > this.maxSmoke) {
      const old = this.smokeParticles.shift();
      this.smokeGroup.remove(old.sprite);
      old.sprite.material.dispose();
    }
  }

  getEffectiveQuality() {
    if (this.qualityMode === 'low') return 'low';
    const effectiveLow = this.qualityMode === 'auto' && this.autoLowEnd;
    return effectiveLow ? 'balanced' : 'high';
  }

  _buildChocoMeshGroup() {
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xb08354, roughness: 0.85, metalness: 0.04 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.010, 0.24, 12), bodyMat);
    body.rotation.z = Math.PI / 2;
    group.add(body);

    const filterMat = new THREE.MeshStandardMaterial({ color: 0xdec49e, roughness: 0.9 });
    const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.009, 0.045, 10), filterMat);
    filter.rotation.z = Math.PI / 2;
    filter.position.x = 0.14;
    group.add(filter);

    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xff6220,
      emissive: 0xff5a18,
      emissiveIntensity: 2.2
    });
    const ember = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), emberMat);
    ember.position.x = -0.122;
    group.add(ember);

    // Adornos exclusivos para skin Dorado
    const goldRingsGroup = new THREE.Group();
    const goldRingMat = new THREE.MeshStandardMaterial({
      color: 0xffe47a,
      emissive: 0x8c5c00,
      emissiveIntensity: 0.45,
      metalness: 0.95,
      roughness: 0.12
    });
    for (const gx of [-0.07, 0.03, 0.115]) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0024, 8, 16), goldRingMat);
      r.rotation.y = Math.PI / 2;
      r.position.x = gx;
      goldRingsGroup.add(r);
    }
    goldRingsGroup.visible = false;
    group.add(goldRingsGroup);

    // Facetas brillantes para skin Diamante
    const diamondGemsGroup = new THREE.Group();
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x72f0ff,
      emissiveIntensity: 1.65,
      metalness: 0.88,
      roughness: 0.06
    });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const gx = -0.09 + (i % 4) * 0.055;
      const rad = 0.0145;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.0058, 0), gemMat);
      gem.position.set(gx, Math.cos(ang) * rad, Math.sin(ang) * rad);
      diamondGemsGroup.add(gem);
    }
    diamondGemsGroup.visible = false;
    group.add(diamondGemsGroup);

    return { group, bodyMat, filterMat, emberMat, goldRingsGroup, diamondGemsGroup };
  }

  _applyChocoSkinToRig(rig, skinId = 'default') {
    if (!rig) return;
    if (skinId === 'gold') {
      rig.bodyMat.color.setHex(0xffd24a);
      rig.bodyMat.emissive.setHex(0x6b4400);
      rig.bodyMat.emissiveIntensity = 0.38;
      rig.bodyMat.metalness = 0.92;
      rig.bodyMat.roughness = 0.16;

      rig.filterMat.color.setHex(0xffe788);
      rig.filterMat.metalness = 0.85;
      rig.filterMat.roughness = 0.2;

      rig.emberMat.color.setHex(0xffbb33);
      rig.emberMat.emissive.setHex(0xff9911);
      rig.goldRingsGroup.visible = true;
      rig.diamondGemsGroup.visible = false;
    } else if (skinId === 'diamond') {
      rig.bodyMat.color.setHex(0xc8f8ff);
      rig.bodyMat.emissive.setHex(0x32d4ff);
      rig.bodyMat.emissiveIntensity = 0.55;
      rig.bodyMat.metalness = 0.78;
      rig.bodyMat.roughness = 0.08;

      rig.filterMat.color.setHex(0xe2fbff);
      rig.filterMat.metalness = 0.85;
      rig.filterMat.roughness = 0.15;

      rig.emberMat.color.setHex(0x8cf6ff);
      rig.emberMat.emissive.setHex(0x3de8ff);
      rig.goldRingsGroup.visible = false;
      rig.diamondGemsGroup.visible = true;
    } else {
      rig.bodyMat.color.setHex(0xb08354);
      rig.bodyMat.emissive.setHex(0x000000);
      rig.bodyMat.emissiveIntensity = 0;
      rig.bodyMat.metalness = 0.04;
      rig.bodyMat.roughness = 0.85;

      rig.filterMat.color.setHex(0xdec49e);
      rig.filterMat.metalness = 0.0;
      rig.filterMat.roughness = 0.9;

      rig.emberMat.color.setHex(0xff6220);
      rig.emberMat.emissive.setHex(0xff5a18);
      rig.goldRingsGroup.visible = false;
      rig.diamondGemsGroup.visible = false;
    }
  }

  _createFirstPersonChoco() {
    const rig = this._buildChocoMeshGroup();
    rig.group.position.set(0.32, -0.28, -0.52);
    rig.group.rotation.set(0.25, -0.35, 0.45);
    return rig;
  }

  _initJumpscareScene() {
    this.jumpscareScene = new THREE.Scene();
    this.jumpscareScene.background = new THREE.Color(0x050203);
    this.jumpscareCam = new THREE.PerspectiveCamera(58, LOGICAL_W / LOGICAL_H, 0.05, 15);
    this.jumpscareCam.position.set(0, 1.58, 0.78);

    this.jumpscareHemi = new THREE.HemisphereLight(0x552222, 0x050203, 0.6);
    this.jumpscareLight = new THREE.PointLight(0xff4433, 6.0, 8);
    this.jumpscareLight.position.set(0, 1.85, 0.9);
    this.jumpscareScene.add(this.jumpscareHemi, this.jumpscareLight);

    this.jumpscareModels = {};
    for (const id of ['bonnie', 'chica', 'foxy', 'freddy', 'golden_freddy', 'sinLlave']) {
      const m = createCharacterModel(id);
      m.visible = false;
      this.jumpscareScene.add(m);
      this.jumpscareModels[id] = m;
    }
  }

  _initOverlayScenes() {
    // Menu principal con Rat (freddy) a la derecha
    this.menuScene = new THREE.Scene();
    this.menuScene.background = new THREE.Color(0x030306);
    this.menuCam = new THREE.PerspectiveCamera(50, LOGICAL_W / LOGICAL_H, 0.1, 20);
    this.menuCam.position.set(0, 1.35, 1.65);

    this.menuHemi = new THREE.HemisphereLight(0x4b5c82, 0x11131a, 0.95);
    this.menuLight = new THREE.PointLight(0x6bdcff, 4.8, 10);
    this.menuLight.position.set(0.3, 2.2, 0.8);
    this.menuRimLight = new THREE.PointLight(0xff3848, 2.2, 6);
    this.menuRimLight.position.set(1.25, 1.85, -0.95);
    this.menuScene.add(this.menuHemi, this.menuLight, this.menuRimLight);

    this.menuFreddy = createCharacterModel('freddy');
    this.menuFreddy.position.set(0.68, -0.10, -0.30);
    this.menuFreddy.rotation.y = -0.36;
    this.menuScene.add(this.menuFreddy);

    // Escena victoria con particulas doradas 3D
    this.winScene = new THREE.Scene();
    this.winScene.background = new THREE.Color(0x040409);
    this.winCam = new THREE.PerspectiveCamera(60, LOGICAL_W / LOGICAL_H, 0.1, 20);
    this.winCam.position.set(0, 0, 5);

    const pCount = 80;
    const positions = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({ color: 0xffd76a, size: 0.09, transparent: true, opacity: 0.78 });
    this.winParticles = new THREE.Points(pGeo, pMat);
    this.winScene.add(this.winParticles);

    // Escena Game Over vacia (shader mete ruido fuerte)
    this.overScene = new THREE.Scene();
    this.overScene.background = new THREE.Color(0x060304);

    // Escena compartida para previsualizacion de modelos 3D en galeria
    this.previewScene = new THREE.Scene();
    this.previewScene.background = new THREE.Color(0x08090e);
    this.previewCam = new THREE.PerspectiveCamera(44, 200 / 270, 0.1, 15);
    this.previewCam.position.set(0, 1.05, 3.05);
    this.previewCam.lookAt(0, 0.94, 0);

    this.previewHemi = new THREE.HemisphereLight(0x8fa8d6, 0x181a24, 1.0);
    this.previewSpot = new THREE.PointLight(0xfff0dd, 3.6, 10);
    this.previewSpot.position.set(1.2, 2.5, 2.2);
    this.previewScene.add(this.previewHemi, this.previewSpot);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.7, 0.06, 24),
      new THREE.MeshStandardMaterial({ color: 0x1a1d29, roughness: 0.6 })
    );
    disc.position.y = -0.03;
    this.previewScene.add(disc);

    this.previewModels = {};
    for (const id of ['bonnie', 'chica', 'foxy', 'freddy', 'golden_freddy', 'sinLlave']) {
      const pm = createCharacterModel(id);
      pm.visible = false;
      this.previewScene.add(pm);
      this.previewModels[id] = pm;
    }

    this.chocoPreviewRig = this._buildChocoMeshGroup();
    this.chocoPreviewRig.group.scale.setScalar(3.4);
    this.chocoPreviewRig.group.position.set(0, 0.96, 0);
    this.chocoPreviewRig.group.rotation.set(0.18, 0.4, 0.25);
    this.chocoPreviewRig.group.visible = false;
    this.previewScene.add(this.chocoPreviewRig.group);
  }

  setCharacterSkin(id, skinId = 'default') {
    this.skins[id] = skinId;
    if (this.world && typeof this.world.setCharacterSkin === 'function') {
      this.world.setCharacterSkin(id, skinId);
    }
    if (this.jumpscareModels && this.jumpscareModels[id]) {
      this.jumpscareScene.remove(this.jumpscareModels[id]);
      const jm = createCharacterModel(id, skinId);
      jm.visible = false;
      this.jumpscareScene.add(jm);
      this.jumpscareModels[id] = jm;
    }
    if (this.previewModels && this.previewModels[id]) {
      const wasVis = this.previewModels[id].visible;
      this.previewScene.remove(this.previewModels[id]);
      const pm = createCharacterModel(id, skinId);
      pm.visible = wasVis;
      this.previewScene.add(pm);
      this.previewModels[id] = pm;
    }
    if (id === 'freddy' && this.menuFreddy) {
      this.menuScene.remove(this.menuFreddy);
      this.menuFreddy = createCharacterModel('freddy', skinId);
      this.menuFreddy.position.set(0.68, -0.10, -0.30);
      this.menuFreddy.rotation.y = -0.36;
      this.menuScene.add(this.menuFreddy);
    }
  }

  setChocoSkin(skinId = 'default') {
    this.skins.choco = skinId;
    this._applyChocoSkinToRig(this.chocoRig, skinId);
    this._applyChocoSkinToRig(this.chocoPreviewRig, skinId);
  }

  setSkins(skinsMap) {
    if (!skinsMap) return;
    for (const key of Object.keys(skinsMap)) {
      if (key === 'choco') {
        this.setChocoSkin(skinsMap[key] || 'default');
      } else {
        this.setCharacterSkin(key, skinsMap[key] || 'default');
      }
    }
  }

  _renderWithPost(scene, cam, opts) {
    this.postMat.uniforms.uTime.value = (opts.time || 0) % 60.0;
    this.postMat.uniforms.uCctvMode.value = opts.cctv ? 1.0 : 0.0;
    this.postMat.uniforms.uStaticAmount.value = opts.staticAmount !== undefined ? opts.staticAmount : 0.03;
    this.postMat.uniforms.uDisrupted.value = opts.disrupted ? 1.0 : 0.0;
    this.postMat.uniforms.uVignette.value = opts.vignette !== undefined ? opts.vignette : 0.62;
    this.postMat.uniforms.uAwake.value = opts.awake !== undefined ? opts.awake : 100.0;
    this.postMat.uniforms.uSugar.value = opts.sugar !== undefined ? opts.sugar : 0.0;
    this.postMat.uniforms.uChocoEffect.value = opts.chocoEffect || 0.0;
    this.postMat.uniforms.uChocoBurst.value = opts.chocoBurst || 0.0;
    this.postMat.uniforms.uParanoia.value = opts.paranoia || 0.0;

    this.renderer.setScissorTest(false);
    this.renderer.setRenderTarget(this.renderTarget);
    this.renderer.clear();
    this.renderer.render(scene, cam);

    this.renderer.setRenderTarget(null);
    this.renderer.setViewport(0, 0, LOGICAL_W, LOGICAL_H);
    this.renderer.render(this.postScene, this.postCam);
  }

  getPanMax() {
    return PAN_MAX;
  }

  // Compatibilidad con engine.js
  getOfficeHitboxes() {
    const empty = { x: -9999, y: -9999, w: 0, h: 0 };
    return {
      leftDoorBtn: empty,
      leftLightBtn: empty,
      rightDoorBtn: empty,
      rightLightBtn: empty,
      freddyNose: empty,
      chocoBox: empty
    };
  }

  raycastOffice(clientX, clientY, isTouch = false) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const normX = (clientX - rect.left) / rect.width;
    const normY = (clientY - rect.top) / rect.height;
    const directHit = this.raycastOfficeNormalized(normX, normY);
    if (directHit || !isTouch) return directHit;

    // En pantalla tactil probamos un pequeno radio alrededor del dedo para facilitar la pulsacion
    const offsets = [
      [18, 0], [-18, 0], [0, 18], [0, -18],
      [13, 13], [-13, 13], [13, -13], [-13, -13]
    ];
    for (let i = 0; i < offsets.length; i++) {
      const ox = (clientX + offsets[i][0] - rect.left) / rect.width;
      const oy = (clientY + offsets[i][1] - rect.top) / rect.height;
      const hit = this.raycastOfficeNormalized(ox, oy);
      if (hit) return hit;
    }
    return null;
  }

  raycastOfficeNormalized(normX, normY) {
    this.ndcMouse.set(normX * 2 - 1, -(normY * 2 - 1));
    this.playerCam.updateMatrixWorld(true);
    this.raycaster.setFromCamera(this.ndcMouse, this.playerCam);
    const hits = this.raycaster.intersectObjects(this.world.interactables, false);
    if (hits.length > 0 && hits[0].object && hits[0].object.userData) {
      return hits[0].object.userData.action || null;
    }
    return null;
  }

  spawnSmokeBurst(count = 1) {
    if (this.maxSmoke <= 28) {
      count = Math.max(1, Math.round(count * 0.55));
    }
    for (let i = 0; i < count; i++) {
      const life = 2.6 + Math.random() * 1.4;
      const mat = new THREE.SpriteMaterial({
        map: this.smokeTex,
        transparent: true,
        opacity: 0.48,
        depthWrite: false
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(
        0.16 + (Math.random() - 0.5) * 0.14,
        -0.16 + (Math.random() - 0.5) * 0.08,
        -0.55 - Math.random() * 0.18
      );
      const baseScale = 0.12 + Math.random() * 0.10;
      sprite.scale.set(baseScale, baseScale, 1);
      this.smokeGroup.add(sprite);
      this.smokeParticles.push({
        sprite,
        vx: -0.05 + (Math.random() - 0.5) * 0.10,
        vy: 0.18 + Math.random() * 0.14,
        vz: -0.16 - Math.random() * 0.12,
        grow: 0.24 + Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2,
        life,
        maxLife: life
      });
    }
    while (this.smokeParticles.length > this.maxSmoke) {
      const old = this.smokeParticles.shift();
      this.smokeGroup.remove(old.sprite);
      old.sprite.material.dispose();
    }
  }

  updateSmoke(dt) {
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const p = this.smokeParticles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.smokeGroup.remove(p.sprite);
        p.sprite.material.dispose();
        this.smokeParticles.splice(i, 1);
        continue;
      }
      const age = p.maxLife - p.life;
      p.sprite.position.x += (p.vx + Math.sin(p.phase + age * 3.0) * 0.06) * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      const s = p.sprite.scale.x + p.grow * dt;
      p.sprite.scale.set(s, s, 1);
      const t = p.life / p.maxLife;
      p.sprite.material.opacity = 0.45 * Math.sin(t * Math.PI);
    }
  }

  resetSmoke() {
    for (const p of this.smokeParticles) {
      this.smokeGroup.remove(p.sprite);
      p.sprite.material.dispose();
    }
    this.smokeParticles = [];
  }

  _updateFirstPersonChoco(smokeAnim, time, visible) {
    this.chocoRig.group.visible = visible;
    if (!visible) return;
    const puff = Math.max(0, Math.min(1, (smokeAnim || 0) / 1.8));
    const lift = Math.sin(puff * Math.PI);
    const sway = Math.sin(time * 2.1) * 0.008;

    this.chocoRig.group.position.set(0.32 - lift * 0.16, -0.28 + lift * 0.12 + sway, -0.52 + lift * 0.14);
    this.chocoRig.group.rotation.set(0.25 - lift * 0.18, -0.35 + lift * 0.25, 0.45 + lift * 0.22);
    this.chocoRig.emberMat.emissiveIntensity = 1.6 + puff * 3.2;
  }

  renderOffice(state, time) {
    const isOutage = state.mode === 'POWER_OUTAGE';
    const panNorm = (state.panOffset || 0) / PAN_MAX; // -1..1
    const targetYaw = state.lookingBack ? Math.PI : -panNorm * 0.98;
    this.currentYaw += (targetYaw - this.currentYaw) * 0.28;

    const fx = !isOutage ? state.chocoEffect || 0 : 0;
    const awakeDrowsy = state.awake < 65 ? (65 - state.awake) / 65 : 0;
    const sugarHigh = !isOutage && (state.sugar || 0) > 65 ? ((state.sugar || 0) - 65) / 35 : 0;
    const sugarShake = sugarHigh * (0.008 + Math.max(0, Math.sin(time * 11.0)) * 0.008);

    const swayY = fx * Math.sin(time * 1.9) * 0.03 + awakeDrowsy * Math.sin(time * 1.1) * 0.02 + Math.sin(time * 31) * sugarShake;
    const swayPitch = fx * Math.sin(time * 2.2) * 0.025 - awakeDrowsy * 0.05 + Math.cos(time * 27) * sugarShake;
    const swayRoll = fx * Math.sin(time * 1.7) * 0.022 + Math.sin(time * 23) * sugarShake * 0.8;

    this.playerCam.rotation.y = this.currentYaw + swayY;
    this.playerCam.rotation.x = swayPitch;
    this.playerCam.rotation.z = swayRoll;
    this.playerCam.fov = 62 - fx * (1.8 + Math.sin(time * 2.6) * 0.9);
    this.playerCam.updateProjectionMatrix();

    this.smokeGroup.visible = !state.lookingBack;
    this._updateFirstPersonChoco(state.smokeAnim, time, !isOutage && !state.lookingBack);
    this.world.updateWorld(
      Object.assign({}, state, { inCctv: false }),
      window.FNAF && window.FNAF.game ? window.FNAF.game.ai : null,
      time
    );

    this._renderWithPost(this.world.scene, this.playerCam, {
      time,
      cctv: false,
      staticAmount: isOutage ? 0.08 : 0.02,
      disrupted: 0,
      vignette: isOutage ? 0.86 : state.breakersTripped ? 0.62 : 0.45,
      awake: state.awake,
      sugar: !isOutage ? state.sugar || 0 : 0,
      chocoEffect: fx,
      chocoBurst: !isOutage ? state.chocoBurst : 0,
      paranoia: !isOutage ? state.paranoia || 0 : 0
    });
  }

  renderCameraScene(state, ai, time) {
    this._updateFirstPersonChoco(0, time, false);
    this.smokeGroup.visible = false;

    this.world.updateWorld(
      {
        mode: 'PLAYING',
        inCctv: true,
        currentCam: state.currentCam,
        camLightOn: !!state.camLightOn,
        unlockedNight: state.unlockedNight,
        kebabCallActive: !!state.kebabCallActive,
        chocoStock: window.FNAF && window.FNAF.game ? window.FNAF.game.chocoStock : 5
      },
      ai,
      time
    );

    const cam = this.world.cameras[state.currentCam] || this.world.cameras['CAM 1A'];
    this._renderWithPost(this.world.scene, cam, {
      time,
      cctv: true,
      staticAmount: state.camDisrupted ? 0.52 : state.camLightOn ? 0.08 : 0.12,
      disrupted: state.camDisrupted ? 1.0 : 0.0,
      vignette: state.camLightOn ? 0.44 : 0.62,
      awake: state.awake,
      sugar: state.sugar || 0,
      chocoEffect: (state.chocoEffect || 0) * 0.6,
      chocoBurst: (state.chocoBurst || 0) * 0.5,
      paranoia: (state.paranoia || 0) * 0.75
    });
  }

  renderJumpscare(animatronicId, progress, time) {
    const id = animatronicId || 'freddy';
    for (const k of Object.keys(this.jumpscareModels)) {
      this.jumpscareModels[k].visible = k === id;
    }
    const m = this.jumpscareModels[id];
    if (m) {
      m.position.set(0, 0, -0.28 + Math.min(0.46, progress * 0.70));
      m.rotation.y = Math.sin(time * 28) * 0.08;
      updateCharacterPose(m, id, 'jumpscare', time, 1);
    }

    const strobe = Math.random() < 0.45 ? 0xff4433 : 0xffffff;
    this.jumpscareLight.color.setHex(strobe);
    this.jumpscareLight.intensity = 4.5 + Math.random() * 5.5;
    this.jumpscareCam.position.set((Math.random() - 0.5) * 0.09, 1.56 + (Math.random() - 0.5) * 0.07, 0.78);
    this.jumpscareCam.rotation.z = (Math.random() - 0.5) * 0.12;

    this._renderWithPost(this.jumpscareScene, this.jumpscareCam, {
      time,
      cctv: false,
      staticAmount: 0.18,
      disrupted: 0,
      vignette: 0.72,
      awake: 100
    });
  }

  renderMenuBackground(time) {
    const darkFlicker = Math.sin(time * 2.3) > 0.85;
    this.menuLight.intensity = darkFlicker ? 1.2 : 4.8;
    this.menuFreddy.position.x = 0.68 + (Math.sin(time * 3.1) > 0.94 ? (Math.random() - 0.5) * 0.05 : 0);
    updateCharacterPose(this.menuFreddy, 'freddy', 'idle', time, 0.8 + Math.sin(time * 5) * 0.2);

    this._renderWithPost(this.menuScene, this.menuCam, {
      time,
      cctv: false,
      staticAmount: 0.08,
      disrupted: 0,
      vignette: 0.55,
      awake: 100
    });
  }

  renderNightIntro() {
    this.renderer.setRenderTarget(null);
    this.renderer.setViewport(0, 0, LOGICAL_W, LOGICAL_H);
    this.renderer.setScissorTest(false);
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.clear(true, true, true);
  }

  renderNightWinBackground(time) {
    this.winParticles.rotation.y = time * 0.06;
    this.winParticles.position.y = Math.sin(time * 0.5) * 0.15;
    this._renderWithPost(this.winScene, this.winCam, {
      time,
      cctv: false,
      staticAmount: 0.04,
      disrupted: 0,
      vignette: 0.68,
      awake: 100
    });
  }

  renderGameOverBackground(time = 0) {
    this._renderWithPost(this.overScene, this.winCam, {
      time,
      cctv: false,
      staticAmount: 0.62,
      disrupted: 1.0,
      vignette: 0.82,
      awake: 100
    });
  }

  renderModelPreview(targetCanvas, id, opts = {}) {
    if (!targetCanvas) return;
    const w = targetCanvas.width || 200;
    const h = targetCanvas.height || 270;
    const pCtx = targetCanvas.getContext('2d');
    if (!pCtx) return;

    const dark = !!opts.dark;
    this.previewScene.background.setHex(dark ? 0x040407 : 0x10131e);
    this.previewHemi.intensity = dark ? 0.28 : 1.45;
    this.previewSpot.intensity = dark ? 1.0 : 4.8;

    for (const k of Object.keys(this.previewModels)) {
      this.previewModels[k].visible = k === id;
    }
    if (this.chocoPreviewRig) {
      this.chocoPreviewRig.group.visible = id === 'choco';
    }
    if (id === 'choco' && this.chocoPreviewRig) {
      const t = opts.time || 0;
      this.chocoPreviewRig.group.position.set(0, 0.96 + Math.sin(t * 1.8) * 0.05, 0);
      this.chocoPreviewRig.group.rotation.set(0.22, t * 0.9, 0.25 + Math.sin(t * 1.4) * 0.1);
    } else {
      const pm = this.previewModels[id];
      if (pm) {
        pm.position.set(0, 0, 0);
        pm.rotation.y = Math.sin((opts.time || 0) * 0.7) * 0.45;
        updateCharacterPose(pm, id, 'idle', opts.time || 0, 1);
      }
    }

    this.renderer.setRenderTarget(null);
    this.renderer.setScissorTest(true);
    this.renderer.setViewport(0, LOGICAL_H - h, w, h);
    this.renderer.setScissor(0, LOGICAL_H - h, w, h);
    this.renderer.render(this.previewScene, this.previewCam);
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, LOGICAL_W, LOGICAL_H);

    const pr = this.renderer.getPixelRatio();
    const vpY = Math.floor((LOGICAL_H - h) * pr);
    const srcW = Math.min(this.canvas.width, Math.max(0, Math.floor(w * pr)));
    const srcH = Math.min(this.canvas.height, Math.max(0, Math.floor(h * pr)));
    const srcY = Math.max(0, this.canvas.height - vpY - srcH);
    pCtx.clearRect(0, 0, w, h);
    if (srcW > 0 && srcH > 0) {
      pCtx.drawImage(this.canvas, 0, srcY, srcW, srcH, 0, 0, w, h);
    }
  }
}

window.FNAF = window.FNAF || {};
window.FNAF.Renderer = Renderer3D;
