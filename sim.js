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
