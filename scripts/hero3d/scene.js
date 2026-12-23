// Rewards home page: the 3D hero. Three savings cards (store sale, Rakuten, card reward) fall into a fanned stack,
// follow the pointer, and spread apart as the hero scrolls away. Colors come from the page's CSS tokens.
// Built to public/home/hero3d.js by scripts/build-hero3d.mjs. Without WebGL the phone screenshot stays.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Shape, ExtrudeGeometry, ShapeGeometry,
  MeshPhysicalMaterial, Mesh, CanvasTexture, SRGBColorSpace, PMREMGenerator, DirectionalLight,
  PlaneGeometry, MeshBasicMaterial, Color, NeutralToneMapping, MathUtils,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const stage = document.querySelector('.hero__stage');
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function token(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
// resolve any CSS color (oklch included) to sRGB through a 1px canvas
const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
function rgb(css) {
  probe.clearRect(0, 0, 1, 1); probe.fillStyle = '#000'; probe.fillStyle = css; probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return new Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, SRGBColorSpace);
}

const W = 3.4, H = 2.14, R = 0.2, D = 0.05, BEVEL = 0.02;
function rounded(w, h, r) {
  const s = new Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function faceTexture(spec, renderer) {
  const cw = 1024, ch = Math.round(1024 * H / W);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d');
  g.fillStyle = token(spec.bg); g.fillRect(0, 0, cw, ch);
  // a faint sheen band, like printed card stock
  const sheen = g.createLinearGradient(0, 0, cw, ch);
  sheen.addColorStop(0, 'rgba(255,255,255,0.10)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(0,0,0,0.06)');
  g.fillStyle = sheen; g.fillRect(0, 0, cw, ch);
  const ink = token(spec.ink), pad = 72;
  g.fillStyle = ink; g.textBaseline = 'alphabetic';
  g.font = '600 46px Sora'; g.fillText(spec.label, pad, pad + 40);
  g.globalAlpha = 0.75; g.font = '500 42px Sora'; g.textAlign = 'right'; g.fillText(spec.tag, cw - pad, pad + 40);
  g.globalAlpha = 1; g.textAlign = 'left'; g.font = '700 150px Sora';
  g.fillText(spec.amount, pad - 6, pad + 40 + 170);
  if (spec.foot) { g.font = '500 42px Sora'; g.globalAlpha = 0.75; g.fillText(spec.foot[0], pad, ch - pad); g.globalAlpha = 1; g.font = '700 64px Sora'; g.textAlign = 'right'; g.fillText(spec.foot[1], cw - pad, ch - pad + 4); }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

function makeCard(spec, renderer) {
  const shape = rounded(W, H, R);
  const bodyGeo = new ExtrudeGeometry(shape, { depth: D, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 4, curveSegments: 16 });
  bodyGeo.translate(0, 0, -D / 2);
  const body = new Mesh(bodyGeo, new MeshPhysicalMaterial({ color: rgb(token(spec.bg)), roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.18 }));
  const faceGeo = new ShapeGeometry(shape, 16);
  const uv = faceGeo.attributes.uv, pos = faceGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / W + 0.5, pos.getY(i) / H + 0.5);
  const face = new Mesh(faceGeo, new MeshPhysicalMaterial({ map: faceTexture(spec, renderer), roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.2 }));
  face.position.z = D / 2 + BEVEL + 0.002;
  const card = new Group(); card.add(body, face);
  return card;
}

function start() {
  const host = document.createElement('div');
  host.className = 'hero__3d'; host.setAttribute('aria-hidden', 'true');
  stage.appendChild(host);

  let renderer;
  try { renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { host.remove(); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 0.95;
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 0, 13);

  const sun = new DirectionalLight(0xffffff, 1.2);
  sun.position.set(-3, 7, 6);
  scene.add(sun);
  const blob = document.createElement('canvas'); blob.width = blob.height = 128;
  const bg = blob.getContext('2d'), grad = bg.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(20,24,32,0.34)'); grad.addColorStop(1, 'rgba(20,24,32,0)');
  bg.fillStyle = grad; bg.fillRect(0, 0, 128, 128);
  const floor = new Mesh(new PlaneGeometry(5, 1.6), new MeshBasicMaterial({ map: new CanvasTexture(blob), transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0.5, -2.75, 0.6);
  scene.add(floor);

  const specs = [
    { bg: '--color-dark', ink: '--color-on-dark', label: 'Store sale', tag: 'Best Buy 20%', amount: '\u2212$50.00',
      at: [-0.7, 1.25, -0.5], rot: [0.32, -0.5, 0.2] },
    { bg: '--color-mint', ink: '--color-ink', label: 'Rakuten cash back', tag: '1%', amount: '\u2212$1.99',
      at: [0.05, 0.0, 0], rot: [0.26, -0.4, 0.09] },
    { bg: '--color-coral', ink: '--color-ink', label: 'Blue Cash Everyday', tag: '3%', amount: '\u2212$5.97', foot: ['After rewards', '$191.04'],
      at: [0.7, -1.25, 0.5], rot: [0.2, -0.3, -0.03] },
  ];
  const rig = new Group(); scene.add(rig);
  const cards = specs.map((s, i) => {
    const c = makeCard(s, renderer); c.userData = { spec: s, i }; rig.add(c); return c;
  });

  // layout: fit the fan to the box it sits in
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the 5.6-unit-wide fan inside the view whatever the box's shape
    const needW = 5.8, needH = 6.4;
    const vh = Math.max(needH, needW / camera.aspect);
    camera.position.z = vh / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2));
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  let px = 0, py = 0, tx = 0, ty = 0, scroll = 0;
  if (!still && window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; }, { passive: true });
  }
  function readScroll() { scroll = MathUtils.clamp(window.scrollY / Math.max(1, stage.offsetHeight), 0, 1); }
  window.addEventListener('scroll', readScroll, { passive: true }); readScroll();

  const t0 = performance.now();
  const easeOutBack = (k) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
  function pose(now) {
    const t = (now - t0) / 1000;
    px += (tx - px) * 0.06; py += (ty - py) * 0.06;
    rig.rotation.y = px * 0.5 + scroll * 0.35;
    rig.rotation.x = py * 0.3 + scroll * 0.5;
    rig.position.y = scroll * 1.2;
    floor.material.opacity = 1 - scroll;
    cards.forEach((c) => {
      const { spec, i } = c.userData;
      const k = still ? 1 : MathUtils.clamp((t - 0.35 - i * 0.22) / 0.9, 0, 1);
      const e = easeOutBack(k);
      const bob = still ? 0 : Math.sin(t * 1.1 + i * 1.7) * 0.06;
      const spread = scroll * (i - 1) * 1.1;
      c.position.set(spec.at[0], spec.at[1] + (1 - e) * 7 + bob - spread, spec.at[2] + scroll * (i - 1) * 0.8);
      c.rotation.set(spec.rot[0] + (1 - e) * 1.2, spec.rot[1] - (1 - e) * 0.8, spec.rot[2] + (1 - e) * (i - 1) * 0.9);
    });
  }

  let visible = true, raf = 0;
  function frame(now) {
    raf = 0;
    pose(now);
    renderer.render(scene, camera);
    if (!still && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) kick(); }).observe(host);
  document.addEventListener('visibilitychange', kick);
  if (still) window.addEventListener('resize', kick);
  kick();
  stage.classList.add('has-3d');
}

(document.fonts && document.fonts.load
  ? Promise.all(['600 46px Sora', '500 42px Sora', '700 150px Sora'].map((f) => document.fonts.load(f)))
  : Promise.resolve()
).then(() => { if (stage) start(); });
