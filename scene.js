import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

/* =========================================================================
   Nathan the King — elegant 3D hallway
   A short, clean architectural corridor with a soft mirrored floor.
   As you glide toward the crowned portrait bust, the light warms into a
   golden halo behind it.
   ========================================================================= */

const canvas = document.getElementById('scene');

let renderer, scene, camera;
let bust, bustPivot;
let reflector;
let haloLight, glowMat, hemi;
let raf = null;

const mouse = { x: 0, y: 0 };
const target = { x: 0, y: 0 };
let smoothProgress = 0;

// palette
const BG_START = new THREE.Color(0xf5f2eb);
const BG_END   = new THREE.Color(0xdfc895);
const FOG_START = new THREE.Color(0xf5f2eb);
const FOG_END   = new THREE.Color(0xddc38e);
const HEMI_SKY  = new THREE.Color(0xffffff);
const HEMI_GND  = new THREE.Color(0xe6dfd2);
const HEMI_GND_WARM = new THREE.Color(0xe8c98a);

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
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
  renderer.toneMappingExposure = 1.05;

  scene = new THREE.Scene();
  scene.background = BG_START.clone();
  scene.fog = new THREE.Fog(FOG_START.clone(), 14, 58);

  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 300);
  camera.position.set(0, 1.7, 16);

  addLights();
  buildHallway();
  buildArtworks();
  buildBust();
  buildHalo();

  window.addEventListener('resize', onResize);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('touchmove', onTouchMove, { passive: true });

  animate();
}

/* ------------------------------------------------------------------ */
function addLights() {
  hemi = new THREE.HemisphereLight(HEMI_SKY, HEMI_GND, 1.05);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(7, 14, 7);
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
  key.target.position.set(0, 1, -18);
}

/* ------------------------------------------------------------------ */
function buildHallway() {
  const W = 12;
  const H = 9;
  const L = 80;
  const center = -35;

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.92, metalness: 0.02 });
  const ribMat  = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.04 });

  // ceiling
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, L), wallMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, H, center);
  scene.add(ceil);

  // side walls
  const sideGeo = new THREE.PlaneGeometry(L, H);
  const left = new THREE.Mesh(sideGeo, wallMat);
  left.rotation.y = Math.PI / 2;
  left.position.set(-W / 2, H / 2, center);
  scene.add(left);
  const right = new THREE.Mesh(sideGeo, wallMat);
  right.rotation.y = -Math.PI / 2;
  right.position.set(W / 2, H / 2, center);
  scene.add(right);

  // soft mirrored floor
  reflector = new Reflector(new THREE.PlaneGeometry(W, L), {
    clipBias: 0.003,
    textureWidth: Math.max(512, Math.floor(window.innerWidth / 2)),
    textureHeight: Math.max(512, Math.floor(window.innerHeight / 2)),
    color: 0x9c9486,
  });
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.set(0, 0.004, center);
  scene.add(reflector);

  // shadow catcher (only the shadow, so it sits atop the reflection)
  const shadowCatcher = new THREE.Mesh(
    new THREE.PlaneGeometry(W, L),
    new THREE.ShadowMaterial({ opacity: 0.28 })
  );
  shadowCatcher.rotation.x = -Math.PI / 2;
  shadowCatcher.position.set(0, 0.012, center);
  shadowCatcher.receiveShadow = true;
  scene.add(shadowCatcher);

  // a few clean arch frames
  const jambGeo = new THREE.BoxGeometry(0.34, H, 0.4);
  const beamGeo = new THREE.BoxGeometry(W, 0.34, 0.4);
  const sillGeo = new THREE.BoxGeometry(W, 0.2, 0.4);

  for (const z of [0, -6, -12, -18, -24]) {
    const arch = new THREE.Group();

    const jl = new THREE.Mesh(jambGeo, ribMat);
    jl.position.set(-W / 2 + 0.17, H / 2, 0);
    const jr = new THREE.Mesh(jambGeo, ribMat);
    jr.position.set(W / 2 - 0.17, H / 2, 0);
    const top = new THREE.Mesh(beamGeo, ribMat);
    top.position.set(0, H - 0.17, 0);
    const sill = new THREE.Mesh(sillGeo, ribMat);
    sill.position.set(0, 0.1, 0);

    arch.add(jl, jr, top, sill);
    arch.position.z = z;
    scene.add(arch);
  }
}

/* ------------------------------------------------------------------ */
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
  v.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 512, 384);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildArtworks() {
  const W = 12;
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1f1c18, roughness: 0.45, metalness: 0.2 });

  const pieces = [
    { c1: '#d8c78f', c2: '#a8842f', z: -3,  side: 1  },
    { c1: '#b8b3aa', c2: '#6b6a66', z: -9,  side: -1 },
    { c1: '#c9c2b4', c2: '#8a8375', z: -15, side: 1  },
    { c1: '#e0d6c3', c2: '#c0a24a', z: -21, side: -1 },
  ];

  pieces.forEach((p) => {
    const group = new THREE.Group();
    const backing = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.7), frameMat);
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 2.3),
      new THREE.MeshStandardMaterial({ map: makeGradientTexture(p.c1, p.c2), roughness: 0.95, metalness: 0 })
    );
    art.position.z = 0.012;
    group.add(backing, art);

    // face the center of the corridor; side -1 = left wall, +1 = right wall
    group.rotation.y = -p.side * Math.PI / 2;
    group.position.set(p.side * (W / 2 - 0.03), 3.1, p.z);
    scene.add(group);
  });
}

/* ------------------------------------------------------------------ */
function buildBust() {
  bustPivot = new THREE.Group();
  bustPivot.position.set(0, 1.15, -30);
  scene.add(bustPivot);

  bust = new THREE.Group();
  bustPivot.add(bust);

  const stone = new THREE.MeshStandardMaterial({ color: 0xe7dfd0, roughness: 0.72, metalness: 0.04, flatShading: true });
  const gold  = new THREE.MeshStandardMaterial({ color: 0xc0a24a, roughness: 0.28, metalness: 0.75 });
  const base  = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.85, metalness: 0.03, flatShading: true });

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
  g.addColorStop(0, 'rgba(255, 234, 190, 1)');
  g.addColorStop(0.35, 'rgba(238, 196, 116, 0.6)');
  g.addColorStop(1, 'rgba(238, 196, 116, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildHalo() {
  // warm light behind / above the bust
  haloLight = new THREE.PointLight(0xffc76b, 0, 30, 1.8);
  haloLight.position.set(0, 4.2, -34);
  scene.add(haloLight);

  // soft glow disc behind the bust
  glowMat = new THREE.MeshBasicMaterial({
    map: makeGlowTexture(),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), glowMat);
  glow.position.set(0, 3.2, -36);
  scene.add(glow);
}

/* ------------------------------------------------------------------ */
function getProgress() {
  const el = document.getElementById('journey');
  if (!el) return 0;
  const total = el.offsetHeight - window.innerHeight;
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, -el.getBoundingClientRect().top / total));
}

/* ------------------------------------------------------------------ */
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  if (reflector) {
    reflector.getRenderTarget().setSize(
      Math.max(512, Math.floor(window.innerWidth / 2)),
      Math.max(512, Math.floor(window.innerHeight / 2))
    );
  }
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
    o = Math.max(0, Math.min(1, o));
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

  const warm = smoothstep(0.05, 1.0, smoothProgress);   // overall warmth
  const halo = smoothstep(0.55, 1.0, smoothProgress);   // the golden reveal

  // camera glides forward
  const camZ = THREE.MathUtils.lerp(16, -20, smoothProgress);
  const camY = THREE.MathUtils.lerp(1.7, 2.1, smoothProgress);

  target.x += (mouse.x - target.x) * 0.06;
  target.y += (mouse.y - target.y) * 0.06;
  const px = target.x * 1.2;
  const py = -target.y * 0.8;

  camera.position.set(px, camY + py, camZ);
  camera.lookAt(px * 0.35, 2.2 + py * 0.5, camZ - 7);

  // warm the shade as we approach
  scene.background.copy(BG_START).lerp(BG_END, warm);
  scene.fog.color.copy(FOG_START).lerp(FOG_END, warm);
  hemi.color.copy(HEMI_SKY);
  hemi.groundColor.copy(HEMI_GND).lerp(HEMI_GND_WARM, warm);

  haloLight.intensity = halo * 6.5;
  glowMat.opacity = halo * 0.85;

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
