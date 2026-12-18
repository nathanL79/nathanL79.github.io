import * as THREE from 'three';

/* =========================================================================
   Nathan the King — elegant bright hallway, radiant king
   A short, smooth white corridor (no pillars). It starts just a touch dim to
   invite you in, then brightens into a warm glow as the king emerges at the
   end — the crowned bust becomes the light source.
   ========================================================================= */

const canvas = document.getElementById('scene');

let renderer, scene, camera;
let bust, bustPivot;
let heroLight, glowMat, glowMesh, hemi;
let raf = null;

const mouse = { x: 0, y: 0 };
const target = { x: 0, y: 0 };
let smoothProgress = 0;

// bright, warm palette
const BG = new THREE.Color(0xf4f1ea);
const FOG = new THREE.Color(0xf4f1ea);
const HEMI_SKY = new THREE.Color(0xffffff);
const HEMI_GND = new THREE.Color(0xe4ddd1);

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp01(x) { return Math.min(1, Math.max(0, x)); }
function smoothstep(a, b, x) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/* ------------------------------------------------------------------ */
function init() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.78; // start just a touch dim

  scene = new THREE.Scene();
  scene.background = BG.clone();
  scene.fog = new THREE.Fog(FOG.clone(), 6, 26);

  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 300);
  camera.position.set(0, 1.7, 14);

  addLights();
  buildHallway();
  buildArtworks();
  buildBust();
  buildHeroGlow();

  window.addEventListener('resize', onResize);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('touchmove', onTouchMove, { passive: true });

  animate();
}

/* ------------------------------------------------------------------ */
function addLights() {
  // bright, airy ambient (dimmed at the start, ramps up in animate)
  hemi = new THREE.HemisphereLight(HEMI_SKY, HEMI_GND, 0.68);
  scene.add(hemi);

  // soft key for gentle form on the corridor
  const key = new THREE.DirectionalLight(0xffffff, 0.4);
  key.position.set(6, 12, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 80;
  key.shadow.camera.left = -16;
  key.shadow.camera.right = 16;
  key.shadow.camera.top = 16;
  key.shadow.camera.bottom = -16;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key);
  scene.add(key.target);
  key.target.position.set(0, 1, -8);

  // THE king's light
  heroLight = new THREE.PointLight(0xffdfa8, 10, 0, 1.6);
  heroLight.position.set(0, 3.4, -7);
  scene.add(heroLight);
}

/* ------------------------------------------------------------------ */
function buildHallway() {
  const W = 12;
  const H = 9;
  const L = 36;
  const center = -5; // spans z = +13 .. -23

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.9, metalness: 0.03 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.9, metalness: 0.03 });

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, H, center);
  scene.add(ceil);

  const sideGeo = new THREE.PlaneGeometry(L, H);
  const left = new THREE.Mesh(sideGeo, wallMat);
  left.rotation.y = Math.PI / 2;
  left.position.set(-W / 2, H / 2, center);
  scene.add(left);
  const right = new THREE.Mesh(sideGeo, wallMat);
  right.rotation.y = -Math.PI / 2;
  right.position.set(W / 2, H / 2, center);
  scene.add(right);

  // carpet floor (matte, no reflection)
  const carpetTex = makeCarpetTexture();
  carpetTex.wrapS = carpetTex.wrapT = THREE.RepeatWrapping;
  carpetTex.repeat.set(5, 9);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(W, L),
    new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 1, metalness: 0 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.01, center);
  floor.receiveShadow = true;
  scene.add(floor);
}

/* ------------------------------------------------------------------ */
function makeCarpetTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b6a992';
  ctx.fillRect(0, 0, 256, 256);
  // fine fiber noise for a soft woven look
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, 1, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGradientTexture(c1, c2) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 384);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 384);
  const v = ctx.createRadialGradient(256, 192, 90, 256, 192, 400);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 512, 384);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function loadPhotoTexture(url) {
  const tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildArtworks() {
  const W = 12;
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x211d18, roughness: 0.4, metalness: 0.2 });

  // Every frame shows your portrait for now; swap in individual work images later.
  const portrait = loadPhotoTexture('assets/portrait.jpg');
  const pieces = [
    { z: -4,  side: 1  },
    { z: -8,  side: -1 },
    { z: -12, side: 1  },
    { z: -16, side: -1 },
  ];

  pieces.forEach((p) => {
    const group = new THREE.Group();
    const backing = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.7), frameMat);
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 2.3),
      new THREE.MeshStandardMaterial({ map: portrait, roughness: 0.9, metalness: 0 })
    );
    art.position.z = 0.012;
    group.add(backing, art);

    group.rotation.y = -p.side * Math.PI / 2;
    group.position.set(p.side * (W / 2 - 0.03), 3.1, p.z);
    scene.add(group);
  });
}

/* ------------------------------------------------------------------ */
function buildBust() {
  bustPivot = new THREE.Group();
  bustPivot.position.set(0, 1.15, -8);
  scene.add(bustPivot);

  bust = new THREE.Group();
  bustPivot.add(bust);

  const stone = new THREE.MeshStandardMaterial({ color: 0xe7dfd0, roughness: 0.72, metalness: 0.04, flatShading: true });
  const gold  = new THREE.MeshStandardMaterial({ color: 0xc0a24a, roughness: 0.28, metalness: 0.75 });
  const base  = new THREE.MeshStandardMaterial({ color: 0xf0ece4, roughness: 0.8, metalness: 0.03, flatShading: true });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.18, 1.15, 10), base);
  pedestal.position.y = 0.57;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  bustPivot.add(pedestal);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.3, 0.16, 12), base);
  plinth.position.y = 0.08;
  plinth.receiveShadow = true;
  bustPivot.add(plinth);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.52, 1.5, 9), stone);
  chest.position.y = 1.9;
  chest.castShadow = true;
  chest.receiveShadow = true;
  bust.add(chest);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.42, 8), stone);
  neck.position.y = 2.86;
  neck.castShadow = true;
  bust.add(neck);

  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 1), stone);
  head.scale.set(1, 1.18, 1);
  head.position.y = 3.75;
  head.castShadow = true;
  head.receiveShadow = true;
  bust.add(head);

  // your portrait superimposed onto the king's face
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 1.15),
    new THREE.MeshStandardMaterial({
      map: loadPhotoTexture('assets/portrait-face.png'),
      transparent: true,
      roughness: 0.85,
      metalness: 0,
      depthWrite: false,
    })
  );
  face.position.set(0, 3.75, 0.6);
  bust.add(face);

  const crown = new THREE.Group();
  crown.position.y = 4.37;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.22, 9), gold);
  band.castShadow = true;
  crown.add(band);
  const spikeGeo = new THREE.ConeGeometry(0.06, 0.26, 5);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const spike = new THREE.Mesh(spikeGeo, gold);
    spike.position.set(Math.cos(a) * 0.34, 0.22, Math.sin(a) * 0.34);
    spike.castShadow = true;
    crown.add(spike);
  }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), gold);
  gem.position.set(0, 0, 0.46);
  gem.scale.set(1, 1.4, 0.5);
  crown.add(gem);
  bust.add(crown);
}

/* ------------------------------------------------------------------ */
function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255, 244, 214, 1)');
  g.addColorStop(0.3, 'rgba(255, 216, 140, 0.75)');
  g.addColorStop(1, 'rgba(255, 205, 120, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildHeroGlow() {
  glowMat = new THREE.MeshBasicMaterial({
    map: makeGlowTexture(),
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  glowMesh = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), glowMat);
  glowMesh.position.set(0, 3.2, -13);
  scene.add(glowMesh);
}

/* ------------------------------------------------------------------ */
function getProgress() {
  const el = document.getElementById('journey');
  if (!el) return 0;
  const total = el.offsetHeight - window.innerHeight;
  if (total <= 0) return 0;
  return clamp01(-el.getBoundingClientRect().top / total);
}

/* ------------------------------------------------------------------ */
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}

function onMouseMove(e) {
  mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
  mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
}

function onTouchMove(e) {
  if (e.touches && e.touches[0]) {
    mouse.x = (e.touches[0].clientX / window.innerWidth - 0.5) * 2;
    mouse.y = (e.touches[0].clientY / window.innerHeight - 0.5) * 2;
  }
}

/* ------------------------------------------------------------------ */
function updateOverlays(p) {
  document.querySelectorAll('[data-fade]').forEach((el) => {
    const a = parseFloat(el.dataset.in || '0');
    const b = parseFloat(el.dataset.out || '1');
    const win = parseFloat(el.dataset.win || '0.08');
    let o = 0;
    if (p < a) o = 0;
    else if (p < a + win) o = (p - a) / win;
    else if (p < b - win) o = 1;
    else if (p < b) o = (b - p) / win;
    o = clamp01(o);
    el.style.opacity = o;
    el.style.transform = `translateY(${(1 - o) * 26}px)`;
    el.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
  });
}

/* ------------------------------------------------------------------ */
function animate() {
  raf = requestAnimationFrame(animate);

  const progress = getProgress();
  smoothProgress += (progress - smoothProgress) * 0.08;

  // ease-in-out so the whole brighten feels gradual from start to finish
  const approach = smoothstep(0, 1, smoothProgress);

  renderer.toneMappingExposure = lerp(0.78, 1.4, approach);
  heroLight.intensity = lerp(10, 85, approach);
  hemi.intensity = lerp(0.68, 1.25, approach);
  glowMat.opacity = lerp(0.15, 1.0, approach);
  glowMesh.scale.setScalar(lerp(1.0, 1.6, approach));

  // camera glides forward — hero reaches the front early, then holds
  const camT = smoothstep(0, 0.6, smoothProgress);
  const camZ = THREE.MathUtils.lerp(5, -1, camT);
  const camY = THREE.MathUtils.lerp(2.0, 2.6, camT);

  target.x += (mouse.x - target.x) * 0.06;
  target.y += (mouse.y - target.y) * 0.06;
  const px = target.x * 1.2;
  const py = -target.y * 0.8;

  camera.position.set(px, camY + py, camZ);
  camera.lookAt(px * 0.35, 2.8 + py * 0.5, camZ - 7);

  if (bust) {
    bust.rotation.y = Math.sin(performance.now() * 0.00025) * 0.45;
    bustPivot.position.y = 1.15 + Math.sin(performance.now() * 0.0012) * 0.07;
  }

  updateOverlays(progress);
  renderer.render(scene, camera);
}

/* ------------------------------------------------------------------ */
try {
  init();
} catch (err) {
  console.error('WebGL init failed:', err);
  document.body.classList.add('no-webgl');
  if (raf) cancelAnimationFrame(raf);
}
