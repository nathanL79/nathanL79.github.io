import * as THREE from 'three';

/* =========================================================================
   Nathan the King — 3D hallway scene
   A white-minimal "architectural tunnel" you travel through on scroll,
   ending at a low-poly crowned portrait bust.
   ========================================================================= */

const canvas = document.getElementById('scene');

let renderer, scene, camera;
let bust, bustPivot;
let raf = null;

const mouse = { x: 0, y: 0 };
const target = { x: 0, y: 0 };
let progress = 0;
let smoothProgress = 0;

/* ------------------------------------------------------------------ */
function init() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf4f1ea);
  scene.fog = new THREE.Fog(0xf4f1ea, 26, 120);

  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 400);
  camera.position.set(0, 1.7, 22);

  addLights();
  buildHallway();
  buildBust();

  window.addEventListener('resize', onResize);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('touchmove', onTouchMove, { passive: true });

  animate();
}

/* ------------------------------------------------------------------ */
function addLights() {
  const hemi = new THREE.HemisphereLight(0xffffff, 0xe4ddd1, 1.15);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, 1.9);
  key.position.set(8, 16, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 90;
  key.shadow.camera.left = -22;
  key.shadow.camera.right = 22;
  key.shadow.camera.top = 22;
  key.shadow.camera.bottom = -22;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key);
  scene.add(key.target);
  key.target.position.set(0, 1, -12);

  const rim = new THREE.DirectionalLight(0xfff4dc, 0.7);
  rim.position.set(-10, 6, -8);
  scene.add(rim);
}

/* ------------------------------------------------------------------ */
function buildHallway() {
  const group = new THREE.Group();
  scene.add(group);

  const W = 12;           // corridor width
  const H = 9;            // corridor height
  const length = 150;     // total corridor length
  const ribEvery = 5.2;   // spacing between ribs
  const ribs = Math.floor(length / ribEvery);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.92, metalness: 0.02 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.95, metalness: 0 });
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.04 });

  // continuous tube: floor, ceiling, side walls
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, length + 40), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -length / 2);
  floor.receiveShadow = true;
  group.add(floor);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, length + 40), wallMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, H, -length / 2);
  ceil.receiveShadow = true;
  group.add(ceil);

  const sideGeo = new THREE.PlaneGeometry(length + 40, H);
  const left = new THREE.Mesh(sideGeo, wallMat);
  left.rotation.y = Math.PI / 2;
  left.position.set(-W / 2, H / 2, -length / 2);
  left.receiveShadow = true;
  group.add(left);

  const right = new THREE.Mesh(sideGeo, wallMat);
  right.rotation.y = -Math.PI / 2;
  right.position.set(W / 2, H / 2, -length / 2);
  right.receiveShadow = true;
  group.add(right);

  // repeating architectural ribs (doorframes)
  const jambGeo = new THREE.BoxGeometry(0.4, H, 0.42);
  const beamGeo = new THREE.BoxGeometry(W, 0.4, 0.42);
  const trimGeo = new THREE.BoxGeometry(W, 0.18, 0.44);
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd8c78f, roughness: 0.4, metalness: 0.55 });

  for (let i = 0; i <= ribs; i++) {
    const z = -i * ribEvery;
    const rib = new THREE.Group();

    const jl = new THREE.Mesh(jambGeo, ribMat);
    jl.position.set(-W / 2 + 0.2, H / 2, 0);
    const jr = new THREE.Mesh(jambGeo, ribMat);
    jr.position.set(W / 2 - 0.2, H / 2, 0);
    const top = new THREE.Mesh(beamGeo, ribMat);
    top.position.set(0, H - 0.2, 0);
    const sill = new THREE.Mesh(beamGeo, ribMat);
    sill.position.set(0, 0.2, 0);

    // a thin gold trim line under each lintel for a regal accent
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.set(0, H - 0.42, 0);

    rib.add(jl, jr, top, sill, trim);
    rib.position.z = z;

    rib.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    group.add(rib);
  }
}

/* ------------------------------------------------------------------ */
function buildBust() {
  bustPivot = new THREE.Group();
  bustPivot.position.set(0, 1.1, -20);
  scene.add(bustPivot);

  bust = new THREE.Group();
  bustPivot.add(bust);

  const stone = new THREE.MeshStandardMaterial({ color: 0xe7dfd0, roughness: 0.72, metalness: 0.04, flatShading: true });
  const gold = new THREE.MeshStandardMaterial({ color: 0xc0a24a, roughness: 0.28, metalness: 0.75 });
  const base = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.85, metalness: 0.03, flatShading: true });

  // pedestal
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.18, 1.15, 10), base);
  pedestal.position.y = 0.57;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  bustPivot.add(pedestal);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.3, 0.16, 12), base);
  plinth.position.y = 0.08;
  plinth.receiveShadow = true;
  bustPivot.add(plinth);

  // torso / shoulders
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.52, 1.5, 9), stone);
  chest.position.y = 1.15 + 0.75;
  chest.castShadow = true;
  chest.receiveShadow = true;
  bust.add(chest);

  // neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.42, 8), stone);
  neck.position.y = 1.15 + 1.5 + 0.21;
  neck.castShadow = true;
  bust.add(neck);

  // head (low-poly, slightly elongated)
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 1), stone);
  head.scale.set(1, 1.18, 1);
  head.position.y = 1.15 + 1.5 + 0.42 + 0.68;
  head.castShadow = true;
  head.receiveShadow = true;
  bust.add(head);

  // gold crown
  const crown = new THREE.Group();
  crown.position.y = 1.15 + 1.5 + 0.42 + 0.68 + 0.62;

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
  bust.add(crown);

  // a small gold gem on the band front
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), gold);
  gem.position.set(0, 0.0, 0.46);
  gem.scale.set(1, 1.4, 0.5);
  crown.add(gem);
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
    else o = 0;
    o = Math.max(0, Math.min(1, o));
    el.style.opacity = o;
    el.style.transform = `translateY(${(1 - o) * 28}px)`;
    el.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
  });
}

/* ------------------------------------------------------------------ */
function animate() {
  raf = requestAnimationFrame(animate);

  progress = getProgress();
  smoothProgress += (progress - smoothProgress) * 0.08;

  // camera travels forward through the hallway
  const camZ = THREE.MathUtils.lerp(22, -14, smoothProgress);
  const camY = THREE.MathUtils.lerp(1.7, 2.0, smoothProgress);

  // mouse parallax (eased)
  target.x += (mouse.x - target.x) * 0.06;
  target.y += (mouse.y - target.y) * 0.06;

  const px = target.x * 1.4;
  const py = -target.y * 0.9;

  camera.position.set(px, camY + py, camZ);
  camera.lookAt(px * 0.4, 1.9 + py * 0.5, camZ - 8);

  // the bust gently rotates and floats
  if (bust) {
    bust.rotation.y = Math.sin(performance.now() * 0.00025) * 0.5;
    bustPivot.position.y = 1.1 + Math.sin(performance.now() * 0.0012) * 0.08;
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
