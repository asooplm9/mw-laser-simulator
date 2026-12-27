import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ================= مفاهیم پایه ================= */
const STATIONS = 13;
const ENGAGE_RANGE = 17;
const WEATHER = {
  clear: { fa: 'صاف', quality: 1.0 },
  dust:  { fa: 'گرد و غبار', quality: 0.72 },
  fog:   { fa: 'مه', quality: 0.64 },
  wind:  { fa: 'باد و تلاطم', quality: 0.55 },
};
const WEATHER_ORDER = ['clear', 'dust', 'fog', 'wind'];
const fa = n => new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 }).format(n);
const fa1 = n => new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format(n);

/* ================= شکل مرز و زمین ================= */
function borderR(t) {
  return 40 + 5 * Math.sin(3 * t + 0.4) + 2.5 * Math.sin(5 * t + 1.2) + 1.5 * Math.cos(7 * t);
}
function heightAt(x, z) {
  const r = Math.hypot(x, z), t = Math.atan2(z, x);
  const br = borderR(t), d = r - br;
  const hills = 1.1 * Math.sin(x * 0.11) * Math.cos(z * 0.09) + 0.7 * Math.sin(x * 0.23 + z * 0.17) + 0.35 * Math.sin(x * 0.5) * Math.sin(z * 0.43);
  const ridge = 6.5 * Math.exp(-(d * d) / (2 * 3.4 * 3.4));
  let out = 0;
  if (d > 4) out = Math.max(0, Math.sin(x * 0.09 + 1) * Math.cos(z * 0.08) + 0.5 * Math.sin(x * 0.2 + z * 0.1)) * 3.4 * Math.min(1, (d - 4) / 14);
  const drop = Math.max(0, r - 86) * 0.22;
  const base = d < 0 ? 0.4 + hills * 0.5 : 0.2 + out;
  return Math.max(-2, ridge + base - drop);
}

/* ================= رندر و صحنه ================= */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1b2e);
scene.fog = new THREE.FogExp2(0x0d2238, 0.0042);

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.5, 900);
camera.position.set(-38, 62, 92);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 3, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = 1.46;
controls.minDistance = 16;
controls.maxDistance = 200;
controls.autoRotateSpeed = 0.45;

scene.add(new THREE.HemisphereLight(0xa8d4ff, 0x1a2233, 0.95));
const sun = new THREE.DirectionalLight(0xffe2b8, 2.1);
sun.position.set(-70, 90, 55);
scene.add(sun);
const rim = new THREE.DirectionalLight(0x4fb8ff, 0.6);
rim.position.set(60, 30, -80);
scene.add(rim);

/* ================= زمین ================= */
const SIZE = 220, SEG = 180;
const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
geo.rotateX(-Math.PI / 2);
const pos = geo.attributes.position;
const colors = new Float32Array(pos.count * 3);
const cRock = new THREE.Color(0x4a5566), cSnow = new THREE.Color(0xe9f1ff), cGrass = new THREE.Color(0x2f5a45), cDry = new THREE.Color(0x4d5a46), cOut = new THREE.Color(0x26303f);
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), z = pos.getZ(i);
  const h = heightAt(x, z);
  pos.setY(i, h);
  const r = Math.hypot(x, z), d = r - borderR(Math.atan2(z, x));
  const c = new THREE.Color();
  if (h > 5.6) c.copy(cSnow).lerp(cRock, Math.max(0, (7 - h) / 1.6));
  else if (h > 3.4) c.copy(cRock).lerp(cSnow, Math.max(0, (h - 3.4) / 2.2));
  else if (d < 0) c.copy(cGrass).lerp(cDry, Math.min(1, (0.9 + 0.6 * Math.sin(x * 0.08) * Math.cos(z * 0.07)) * 0.6));
  else c.copy(cOut);
  colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
}
geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
geo.computeVertexNormals();
const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0.02 }));
scene.add(terrain);

/* ================= شهر، مرکز فرماندهی و خطوط داده ================= */
{
  const bGeo = new THREE.BoxGeometry(1, 1, 1);
  const bMat = new THREE.MeshStandardMaterial({ color: 0x9fb2c8, roughness: 0.6, metalness: 0.25, emissive: 0x11202e });
  const inst = new THREE.InstancedMesh(bGeo, bMat, 260);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < 260; i++) {
    const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * 8.5;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    const near = 1 - rr / 10;
    const w = 0.5 + Math.random() * 0.5, h = 0.4 + Math.random() * (1.2 + near * 3.2);
    p.set(x, heightAt(x, z) + h / 2, z);
    s.set(w, h, w * (0.7 + Math.random() * 0.6));
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI);
    m.compose(p, q, s);
    inst.setMatrixAt(i, m);
  }
  scene.add(inst);
}
const c2pos = new THREE.Vector3(0, heightAt(0, 0), 0);
const c2 = new THREE.Group();
c2.position.copy(c2pos);
scene.add(c2);
{
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 3.4, 8), new THREE.MeshStandardMaterial({ color: 0x8fa3ba, roughness: 0.5, metalness: 0.4 }));
  body.position.y = 1.9; c2.add(body);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.0, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0xdfe9f5, roughness: 0.4, metalness: 0.5 }));
  cap.position.y = 3.8; c2.add(cap);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 10, 0, Math.PI * 2, 0, Math.PI / 3), new THREE.MeshStandardMaterial({ color: 0xcfe0f0, roughness: 0.35, metalness: 0.5, side: THREE.DoubleSide }));
  dish.position.set(0.3, 4.9, 0.1); dish.rotation.x = -0.9; c2.add(dish);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.06, 6, 40), new THREE.MeshBasicMaterial({ color: 0x5fd8ff }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.25; c2.add(ring);
}

/* ================= ایستگاه‌ها ================= */
const stations = [];
const stationGeo = {
  base: new THREE.BoxGeometry(2.4, 0.7, 2.4),
  mast: new THREE.CylinderGeometry(0.16, 0.24, 3.3, 6),
  head: new THREE.BoxGeometry(0.95, 0.55, 0.95),
  dish: new THREE.SphereGeometry(0.75, 14, 8, 0, Math.PI * 2, 0, Math.PI / 3),
  aux: new THREE.CylinderGeometry(0.1, 0.12, 1.5, 6),
  lamp: new THREE.SphereGeometry(0.16, 10, 8),
  house: new THREE.BoxGeometry(1.5, 0.9, 1.1),
};
const matMetal = new THREE.MeshStandardMaterial({ color: 0x455566, roughness: 0.55, metalness: 0.5 });
const matHead = new THREE.MeshStandardMaterial({ color: 0xa9c4dc, roughness: 0.3, metalness: 0.6, emissive: 0x0e3246 });
const matDish = new THREE.MeshStandardMaterial({ color: 0xd4e4f4, roughness: 0.3, metalness: 0.55, side: THREE.DoubleSide });

function makeStation(i) {
  const t = (i / STATIONS) * Math.PI * 2;
  const r = borderR(t);
  const x = Math.cos(t) * r, z = Math.sin(t) * r;
  const y = heightAt(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  scene.add(g);
  const base = new THREE.Mesh(stationGeo.base, matMetal); base.position.y = 0.35; g.add(base);
  const mast = new THREE.Mesh(stationGeo.mast, matMetal); mast.position.y = 2.1; g.add(mast);
  const head = new THREE.Mesh(stationGeo.head, matHead); head.position.y = 3.85; g.add(head);
  const dish = new THREE.Mesh(stationGeo.dish, matDish); dish.position.set(0.95, 2.9, 0.6); dish.rotation.set(-0.9, 0.5, 0); g.add(dish);
  const aux1 = new THREE.Mesh(stationGeo.aux, matMetal); aux1.position.set(-0.8, 0.95, -0.6); aux1.rotation.z = 0.5; aux1.rotation.x = -0.4; g.add(aux1);
  const aux2 = new THREE.Mesh(stationGeo.aux, matMetal); aux2.position.set(0.7, 0.95, -0.8); aux2.rotation.z = -0.45; aux2.rotation.x = -0.4; g.add(aux2);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0x57e39b });
  const lamp = new THREE.Mesh(stationGeo.lamp, lampMat); lamp.position.y = 4.35; g.add(lamp);
  const house = new THREE.Mesh(stationGeo.house, new THREE.MeshStandardMaterial({ color: 0x62748a, roughness: 0.7, metalness: 0.2 }));
  house.position.set(-1.5, 0.45, 1.1); house.rotation.y = 0.4; g.add(house);
  const regional = (i === 3 || i === 7 || i === 11);
  if (regional) {
    const d2 = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 8, 0, Math.PI * 2, 0, Math.PI / 3), matDish);
    d2.position.set(-1.4, 1.7, -1.2); d2.rotation.x = -0.8; d2.rotation.y = 0.4; g.add(d2);
    const hq = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.4, 1.6), new THREE.MeshStandardMaterial({ color: 0x8fa3ba, roughness: 0.5, metalness: 0.3 }));
    hq.position.set(0, 0.75, -2.1); g.add(hq);
  }
  const beamGeo = new THREE.CylinderGeometry(0.14, 0.14, 1, 8, 1, true);
  beamGeo.translate(0, 0.5, 0);
  const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0x7fe9ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
  beam.visible = false; scene.add(beam);
  const glowGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1, true);
  glowGeo.translate(0, 0.5, 0);
  const glow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color: 0x3fb6ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.visible = false; scene.add(glow);
  const headWorld = new THREE.Vector3(x, y + 3.9, z);
  return {
    i, angle: t, x, z, y, group: g, lampMat, dish, headWorld, regional,
    beam, glow, state: 'idle', target: null, killLeft: 0, coop: 0,
    weather: 'clear', quality: 1,
    name: regional ? `ایستگاه ${fa(i + 1)} (مرکز منطقه‌ای)` : `ایستگاه ${fa(i + 1)}`,
  };
}
for (let i = 0; i < STATIONS; i++) stations.push(makeStation(i));

{
  const pts = [];
  for (const s of stations) { pts.push(c2pos.x, c2pos.y + 4.2, c2pos.z, s.headWorld.x, s.headWorld.y, s.headWorld.z); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x5fd8ff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })));
}
