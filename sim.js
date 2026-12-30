import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { addGeography, addRealCity } from './geo.js?v=128';
import { addNeighbors } from './neighbors.js?v=128';
import { addMountainWall } from './mountainwall.js?v=128';
import { addCables } from './cables.js?v=128';
import { addTunnels } from './tunnels.js?v=128';
import { addMountainTunnels } from './mtntunnels.js?v=128';
import { addAllLabels } from './alllabels.js?v=128';
import { addTransmission } from './transmission.js?v=128';
import { addDefenseExtra } from './defense_extra.js?v=128';
import { addDrone } from './drone.js?v=128';
import { addAnalysis } from './analysis.js?v=128';
import { attachSpecsUI } from './specsui.js?v=128';
import { addCommandCenters } from './commandcenters.js?v=128';
import { addPowerPlants } from './powerplants.js?v=128';

const ATTACKS_PAUSED = false; // فعلاً هیچ حمله‌ای انجام نمی‌شود
const STATIONS = 13;
const ENGAGE_RANGE = 17;
const WEATHER = {
  clear: { fa: 'صاف', quality: 1.0 },
  dust:  { fa: 'گرد و غبار', quality: 0.72 },
  fog:   { fa: 'مه', quality: 0.64 },
  wind:  { fa: 'باد و تلاطم', quality: 0.55 },
  rain:  { fa: 'باران', quality: 0.8 },
  snow:  { fa: 'برف', quality: 0.6 },
};
const WEATHER_ORDER = ['clear', 'dust', 'fog', 'rain', 'snow', 'wind'];
const KIND_FA = { drone: 'پهپاد', jet: 'جت', missile: 'موشک' };
const fa = n => new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 }).format(n);
const fa1 = n => new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format(n);
const fa2 = n => new Intl.NumberFormat('fa-IR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const KM_PER_UNIT = 1.04;
const CENTER_LAT = 34.5128, CENTER_LON = 45.5783; // مرکز قصر شیرین
const logs = [];
const timeline = [];
let simTime = 0, tlVer = 0;
function simClock(t) {
  const sec = Math.max(0, Math.floor(t || 0));
  const m = Math.floor(sec / 60), r = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}
function logLine(text, kind) {
  logs.unshift({ text, kind: kind || '' });
  if (logs.length > 6) logs.pop();
  timeline.unshift({ t: simTime, text, kind: kind || '' });
  if (timeline.length > 200) timeline.pop();
  tlVer++;
  const el = document.getElementById('logList');
  if (!el) return;
  el.innerHTML = logs.map((l, i) => '<div class="logline ' + l.kind + '" style="opacity:' + (1 - i * 0.12).toFixed(2) + '">' + l.text + '</div>').join('');
}

// ---------- v92: professional procedural audio ----------
let AC = null, SFX_MUTED = false, lastLaserSfx = 0, lastAlarmSfx = 0;
function audioCtx() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}
window.__getSharedAudioCtx = audioCtx;
window.__audioTap = function (node) {
  try {
    const ac = audioCtx();
    if (!ac) return;
    node.connect(ac.destination);
    if (window.__recDest) node.connect(window.__recDest);
    else (window.__audioTapPending = window.__audioTapPending || []).push(node);
  } catch (e) {}
};
document.addEventListener('pointerdown', () => { const ac = audioCtx(); if (ac && ac.state === 'suspended') ac.resume(); try { loadBroadcastVoice(); } catch (e) {} }, true);
document.addEventListener('touchstart', () => { const ac = audioCtx(); if (ac && ac.state === 'suspended') ac.resume(); }, true);
function sfxTone(f1, f2, dur, type, vol, delay) {
  const ac = audioCtx(); if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(f1, t0);
  if (f2 && f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(ac.destination); if (window.__recDest) { try { g.connect(window.__recDest); } catch (e) {} }
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function sfxNoise(dur, cut, vol, delay) {
  const ac = audioCtx(); if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut || 400;
  const g = ac.createGain(); g.gain.value = vol || 0.2;
  src.connect(f); f.connect(g); g.connect(ac.destination); if (window.__recDest) { try { g.connect(window.__recDest); } catch (e) {} }
  src.start(t0);
}
function sfx(name) {
  if (SFX_MUTED) return;
  if (name === 'laser') {
    if (S.time - lastLaserSfx < 0.28) return;
    lastLaserSfx = S.time;
    sfxTone(1700, 420, 0.09, 'sawtooth', 0.028, 0);
    sfxTone(900, 260, 0.07, 'sine', 0.03, 0.01);
  } else if (name === 'boom') {
    sfxNoise(0.65, 320, 0.5, 0);
    sfxTone(110, 38, 0.38, 'sine', 0.32, 0);
  } else if (name === 'alarm') {
    if (S.time - lastAlarmSfx < 1.2) return;
    lastAlarmSfx = S.time;
    sfxTone(740, 740, 0.12, 'square', 0.045, 0);
    sfxTone(560, 560, 0.14, 'square', 0.045, 0.16);
  } else if (name === 'ok') {
    sfxTone(660, 660, 0.1, 'triangle', 0.06, 0);
    sfxTone(990, 990, 0.16, 'triangle', 0.06, 0.11);
  } else if (name === 'click') {
    sfxTone(620, 620, 0.04, 'square', 0.035, 0);
  }
}
function borderR(t) {
  return 40 + 5 * Math.sin(3 * t + 0.4) + 2.5 * Math.sin(5 * t + 1.2) + 1.5 * Math.cos(7 * t);
}
function heightAt(x, z) {
  const E = 150; // نیم‌ضلع مربع مرزی ایران؛ بیرونش کشورهای همسایه
  const e = Math.max(Math.abs(x), Math.abs(z));
  const s = E - e;
  const a = Math.abs(x) > Math.abs(z) ? z : x;
  const north = Math.abs(z) >= Math.abs(x) && z < 0;
  const west = Math.abs(x) > Math.abs(z) && x < 0;
  const east = Math.abs(x) > Math.abs(z) && x > 0;

  // زمین کشور همسایه پشت کوه‌ها
  if (s < 0) {
    const outD = -s;
    let h = 0;
    if (outD < 8) {
      const slope = 0.75 * (1 - outD / 8);
      const t1 = Math.pow(Math.abs(Math.sin(a * 0.16 + 0.6)), 1.2);
      const jag = 0.42 + 0.34 * t1;
      h = slope * (15 + 11 * jag) * 0.95 - 0.4;
    }
    let plain = 1.1 + 1.3 * Math.sin(x * 0.055 + 0.4) * Math.cos(z * 0.048 + 1.3) + 0.7 * Math.sin(x * 0.12 + z * 0.09 + 2.0) + 0.3 * Math.sin(x * 0.27 - z * 0.19 + 0.7);
    if (north) plain += 1.8 + 0.06 * outD + 1.2 * Math.sin(x * 0.09 + 0.3) * Math.cos(z * 0.07);
    else if (east) plain += 1.3 + 0.04 * outD + 1.0 * Math.sin(z * 0.08 + 1.0) * Math.cos(x * 0.06);
    else if (west) plain += 0.5 + 0.6 * Math.sin(z * 0.07 + 2.0) - 1.6 * Math.exp(-Math.pow((z - 22 * Math.sin(x * 0.028 + 0.5)) / 6, 2));
    else plain += 0.4 + 0.5 * Math.sin(x * 0.06 + 0.8);
    const blend = Math.min(1, outD / 8);
    plain *= blend * blend * (3 - 2 * blend);
    return h + plain;
  }

  const r = Math.hypot(x, z), t = Math.atan2(z, x);
  const br = borderR(t), d = r - br;
  const hills = 1.1 * Math.sin(x * 0.11) * Math.cos(z * 0.09) + 0.7 * Math.sin(x * 0.23 + z * 0.17) + 0.35 * Math.sin(x * 0.5) * Math.sin(z * 0.43);
  const rough = 0.55 * Math.sin(x * 0.37 + z * 0.21 + 1.1) * Math.cos(z * 0.33) + 0.3 * Math.sin(x * 0.71 - z * 0.53);
  const ridge = 6.5 * Math.exp(-(d * d) / (2 * 3.4 * 3.4));
  let out = 0;
  if (d > 4) out = Math.max(0, Math.sin(x * 0.09 + 1) * Math.cos(z * 0.08) + 0.5 * Math.sin(x * 0.2 + z * 0.1)) * 3.4 * Math.min(1, (d - 4) / 14);
  const drop = Math.max(0, r - 86) * 0.04;
  const base = d < 0 ? 0.4 + hills * 0.5 + rough * 0.22 : 0.2 + out + rough * 0.6 - Math.max(0, d - 14) * 0.035;
  // رشته‌کوه پیوسته و بلند روی چهار ضلع مربع مرزی
  let mount = 0;
  if (s < 31) {
    const prof = s < 2 ? 0.75 + 0.25 * (s / 2) : Math.pow(Math.max(0, Math.cos(((s - 2) / 29) * Math.PI * 0.5)), 1.15);
    const t1 = Math.pow(Math.abs(Math.sin(a * 0.16 + 0.6)), 1.2);
    const t2 = Math.pow(Math.abs(Math.sin(a * 0.37 + 2.1)), 1.5);
    const t3 = Math.pow(Math.abs(Math.sin(a * 0.81 + 0.2)), 1.9);
    const jag = 0.42 + 0.34 * t1 + 0.18 * t2 + 0.06 * t3;
    const along2 = 0.9 + 0.1 * Math.sin(a * 0.11 + 1.1);
    const spur = 1 + 0.12 * Math.sin(a * 0.9 + s * 0.5) * Math.sin(a * 0.43 + 2.3);
    mount = prof * (15 + 11 * jag) * along2 * spur;
  }
  const ground = Math.max(-6, ridge + base + mount - drop);
  return mount > 0 ? Math.max(ground, mount * 0.95 - 0.4) : ground;
}

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1b2e);
scene.fog = new THREE.FogExp2(0x0d2238, 0.0014);
const weatherBase = new THREE.Color(0x1b2c3f);
let weatherDensity = 0.0014;

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.8, 9000);
camera.position.set(-38, 62, 92);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 3, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = 1.46;
controls.minDistance = 16;
controls.maxDistance = 650;
controls.autoRotateSpeed = 0.22;

let composer = null, bloomPass = null;
try {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.1, 0.4, 0.9);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
} catch (e) { composer = null; }

// لایهٔ ابرهای نازک
const cloudsGroup = new THREE.Group();
{
  const cc = document.createElement('canvas'); cc.width = cc.height = 256;
  const cg = cc.getContext('2d');
  for (let i = 0; i < 16; i++) {
    const px = 60 + Math.random() * 136, py = 80 + Math.random() * 96, pr = 26 + Math.random() * 44;
    const gr = cg.createRadialGradient(px, py, 0, px, py, pr);
    gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    cg.fillStyle = gr; cg.beginPath(); cg.arc(px, py, pr, 0, Math.PI * 2); cg.fill();
  }
  const ct = new THREE.CanvasTexture(cc);
  const cm = new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: 0.16, depthWrite: false, fog: false });
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Sprite(cm);
    const a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 160;
    sp.position.set(Math.cos(a) * r, 66 + Math.random() * 30, Math.sin(a) * r);
    const sc = 38 + Math.random() * 42;
    sp.scale.set(sc, sc * 0.5, 1);
    cloudsGroup.add(sp);
  }
  cloudsGroup.visible = false;
}

const hemi = new THREE.HemisphereLight(0xc2d4e0, 0x1c1e1c, 0.8);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffeed6, 1.9);
sun.position.set(-70, 90, 55);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -95; sun.shadow.camera.right = 95;
sun.shadow.camera.top = 95; sun.shadow.camera.bottom = -95;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 320;
sun.shadow.bias = -0.0006;
scene.add(sun);
const rim = new THREE.DirectionalLight(0x9ab6c8, 0.35);
rim.position.set(60, 30, -80);
scene.add(rim);

// ---------- آسمان، خورشید، ماه، ستاره و چرخهٔ شب و روز ----------
const SKY_R = 2800;
const skyUniforms = {
  topColor: { value: new THREE.Color(0x2a6fae) },
  horizonColor: { value: new THREE.Color(0x9fc3dd) },
  bottomColor: { value: new THREE.Color(0x1a2a38) },
  hazeColor: { value: new THREE.Color(0x64788c) },
  hazeAmt: { value: 0 },
  sunDir: { value: new THREE.Vector3(0, 1, 0) },
  sunColor: { value: new THREE.Color(0xffe7bd) },
  sunAmt: { value: 0.8 },
};
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(SKY_R, 40, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyUniforms,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'varying vec3 vDir;',
      'uniform vec3 topColor; uniform vec3 horizonColor; uniform vec3 bottomColor; uniform vec3 hazeColor; uniform vec3 sunColor;',
      'uniform float hazeAmt; uniform float sunAmt;',
      'uniform vec3 sunDir;',
      'void main(){',
      '  float h = clamp(vDir.y, -1.0, 1.0);',
      '  float up = pow(clamp(h, 0.0, 1.0), 0.55);',
      '  vec3 col = mix(horizonColor, topColor, up);',
      '  col = mix(col, bottomColor, clamp(-h * 5.0, 0.0, 1.0));',
      '  float d = max(dot(normalize(vDir), normalize(sunDir)), 0.0);',
      '  col += sunColor * (pow(d, 320.0) * 0.55 + pow(d, 14.0) * 0.05) * sunAmt;',
      '  float band = pow(1.0 - abs(h), 6.0);',
      '  col = mix(col, hazeColor, clamp(hazeAmt * (0.35 + 0.65 * band), 0.0, 0.92));',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n')
  })
);
sky.frustumCulled = false;
scene.add(sky);

const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(8, 32), new THREE.MeshBasicMaterial({ color: 0xfff4d4, transparent: true, opacity: 0.7, fog: false, depthWrite: false }));
sunDisc.frustumCulled = false;
scene.add(sunDisc);
const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xdfe9ff, transparent: true, opacity: 0, fog: false, depthWrite: false }));
moonDisc.frustumCulled = false;
scene.add(moonDisc);

const starMat = new THREE.PointsMaterial({ color: 0xdfeaff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
const starGeo = new THREE.BufferGeometry();
{
  const N = 1400, arr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const u = Math.random() * Math.PI * 2, v = Math.acos(Math.random() * 0.98);
    const r = SKY_R * 0.96;
    arr[i * 3] = Math.cos(u) * Math.sin(v) * r;
    arr[i * 3 + 1] = Math.cos(v) * r;
    arr[i * 3 + 2] = Math.sin(u) * Math.sin(v) * r;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
}
const stars = new THREE.Points(starGeo, starMat);
stars.frustumCulled = false;
scene.add(stars);

const DAY_SECONDS = 240;
const SKY_COLORS = {
  dayTop: new THREE.Color(0x2f74b5),
  dayHorizon: new THREE.Color(0xa6c8de),
  duskHorizon: new THREE.Color(0xe2864f),
  nightTop: new THREE.Color(0x050d18),
  nightHorizon: new THREE.Color(0x12202e),
  nightGround: new THREE.Color(0x0b141d),
  hazeTwilight: new THREE.Color(0xd08a5e),
};
const sunColorLow = new THREE.Color(0xff8a4a);
const sunColorHigh = new THREE.Color(0xfff0d8);
const tmpSunDir = new THREE.Vector3();
const tmpCol = new THREE.Color();
function updateSky(raw) {
  if (S.todMode === 'auto') S.todHour = (S.todHour + raw * (24 / DAY_SECONDS)) % 24;
  const ang = ((S.todHour - 6) / 12) * Math.PI;
  const el = Math.sin(ang), horiz = Math.cos(ang);
  tmpSunDir.set(horiz, el, horiz * 0.55);
  if (tmpSunDir.lengthSq() < 1e-4) tmpSunDir.set(0, 1, 0);
  tmpSunDir.normalize();
  const dayAmt = THREE.MathUtils.clamp((el + 0.08) / 0.30, 0, 1);
  const nightAmt = 1 - THREE.MathUtils.clamp((el + 0.16) / 0.22, 0, 1);
  const twilight = Math.max(0, 1 - Math.abs(el) / 0.38);
  sun.position.copy(tmpSunDir).multiplyScalar(160);
  if (sun.position.y < 6) sun.position.y = 6;
  sun.intensity = 1.95 * THREE.MathUtils.smoothstep(el, 0.0, 0.22);
  sun.color.copy(sunColorLow).lerp(sunColorHigh, THREE.MathUtils.clamp(el / 0.4, 0, 1));
  const nightF = 1 - THREE.MathUtils.smoothstep(el, -0.12, 0.08);
  if (nightF > 0.01) {
    sun.intensity = Math.max(sun.intensity, 0.5 * nightF);
    sun.color.lerp(tmpCol.setHex(0x9fb2c8), nightF);
  }
  rim.intensity = 0.12 + 0.28 * dayAmt;
  rim.color.setHex(nightAmt > 0.5 ? 0x8a98ac : 0x9ab6c8);
  hemi.intensity = 0.36 + 0.5 * dayAmt;
  hemi.color.setHex(0xc2d4e0).lerp(tmpCol.setHex(0x3a4756), nightAmt * 0.85);
  hemi.groundColor.setHex(0x242422).lerp(tmpCol.setHex(0x0c0d0c), nightAmt * 0.8);
  skyUniforms.topColor.value.copy(SKY_COLORS.nightTop).lerp(SKY_COLORS.dayTop, dayAmt);
  skyUniforms.horizonColor.value.copy(SKY_COLORS.nightHorizon).lerp(SKY_COLORS.dayHorizon, dayAmt);
  skyUniforms.horizonColor.value.lerp(SKY_COLORS.duskHorizon, twilight * 0.75 * (1 - nightAmt * 0.4));
  skyUniforms.bottomColor.value.copy(SKY_COLORS.nightGround);
  skyUniforms.sunDir.value.copy(tmpSunDir);
  skyUniforms.sunColor.value.copy(sun.color);
  skyUniforms.sunAmt.value = 0.25 + 0.75 * dayAmt;
  scene.fog.density = weatherDensity * (0.35 + 0.65 * (1 - dayAmt));
  scene.fog.color.copy(weatherBase).multiplyScalar(0.16 + 0.84 * dayAmt);
  scene.fog.color.lerp(SKY_COLORS.dayHorizon, dayAmt * 0.18);
  scene.fog.color.lerp(SKY_COLORS.hazeTwilight, twilight * 0.16 * dayAmt);
  scene.background.copy(scene.fog.color).multiplyScalar(0.88);
  skyUniforms.hazeColor.value.copy(scene.fog.color);
  skyUniforms.hazeAmt.value = THREE.MathUtils.clamp((weatherDensity - 0.004) / 0.006, 0, 1) * 0.85;
  sunDisc.position.copy(tmpSunDir).multiplyScalar(SKY_R * 0.9);
  sunDisc.lookAt(camera.position);
  sunDisc.material.opacity = THREE.MathUtils.clamp((el + 0.06) / 0.12, 0, 1) * 0.7;
  sunDisc.visible = sunDisc.material.opacity > 0.01;
  moonDisc.position.set(-tmpSunDir.x * 0.95, Math.abs(tmpSunDir.y) * 0.9 + 0.25, -tmpSunDir.z * 0.95).normalize().multiplyScalar(SKY_R * 0.88);
  moonDisc.lookAt(camera.position);
  moonDisc.material.opacity = nightAmt * 0.9;
  moonDisc.visible = moonDisc.material.opacity > 0.02;
  starMat.opacity = nightAmt;
  stars.rotation.y += raw * 0.005;
}

const SIZE = 380, SEG = 240;
const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
geo.rotateX(-Math.PI / 2);
const pos = geo.attributes.position;
const colors = new Float32Array(pos.count * 3);
const cRock = new THREE.Color(0x4a453e), cSnow = new THREE.Color(0xe4e6e2), cGrass = new THREE.Color(0x56603e), cDry = new THREE.Color(0x6b6349), cOut = new THREE.Color(0x6d5c44), cSand = new THREE.Color(0xbfa575), cForest = new THREE.Color(0x3d4f35), cField = new THREE.Color(0x6e7b4a);
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), z = pos.getZ(i);
  const h = heightAt(x, z);
  pos.setY(i, h);
  const r = Math.hypot(x, z), d = r - borderR(Math.atan2(z, x));
  const c = new THREE.Color();
  const ang = Math.atan2(z, x);
  const eSq = Math.max(Math.abs(x), Math.abs(z)), sSq = 150 - eSq;
  const northSq = Math.abs(z) >= Math.abs(x) && z < 0;
  const westSq = Math.abs(x) > Math.abs(z) && x < 0;
  const eastSq = Math.abs(x) > Math.abs(z) && x > 0;
  if (sSq < 0) {
    const n1 = 0.5 + 0.5 * Math.sin(x * 0.06 + 0.9) * Math.cos(z * 0.07 + 0.3);
    const n2 = 0.5 + 0.5 * Math.sin(x * 0.19 + z * 0.13 + 2.0);
    if (northSq) c.copy(cGrass).lerp(cForest, Math.min(1, n1 * 0.85 + n2 * 0.25));
    else if (eastSq) c.copy(cDry).lerp(cGrass, Math.min(1, n1 * 0.45 + 0.1));
    else if (westSq) { c.copy(cSand).lerp(cDry, n1 * 0.5); if (n2 > 0.6) c.lerp(cField, 0.5); }
    else { c.copy(cSand).lerp(cDry, n1 * 0.4); if (n2 > 0.68) c.lerp(cField, 0.35); }
    if (sSq > -9) c.lerp(cRock, (1 + sSq / 9) * 0.5);
  }
  else if (h > 14.5) c.copy(cSnow).lerp(cRock, Math.max(0, (18 - h) / 3.5));
  else if (h > 6) c.copy(cRock).lerp(cSnow, Math.max(0, (h - 6) / 8.5));
  else if (h > 3.4) c.copy(cRock).lerp(cDry, 0.4);
  else if (d < -8) {
    const desert = Math.max(0, Math.cos(ang - 2.5));
    const forest = Math.max(0, Math.cos(ang - 0.3));
    const w = Math.min(1, desert * 1.7 + 0.22 * Math.sin(x * 0.07 + 1) * Math.cos(z * 0.09));
    c.copy(cGrass).lerp(cForest, Math.min(1, forest * 0.9)).lerp(cSand, w);
    if (d > -13) c.lerp(cSand, 0.75);
  }
  else if (d < 0) c.copy(cSand).lerp(cOut, 0.25);
  else if (h < -1.4) c.setHex(0x33484e);
  else c.copy(cSand).lerp(cOut, Math.min(1, Math.max(0, (d - 2) / 6)));
  colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
}
for (let i = 0; i < colors.length; i += 3) {
  const lum = colors[i] * 0.35 + colors[i + 1] * 0.45 + colors[i + 2] * 0.2;
  colors[i] = colors[i] * 0.3 + lum * 0.7; colors[i+1] = colors[i+1] * 0.3 + lum * 0.7; colors[i+2] = colors[i+2] * 0.3 + lum * 0.7;
  colors[i] = colors[i] * 0.42 + 0.56; colors[i+1] = colors[i+1] * 0.42 + 0.55; colors[i+2] = colors[i+2] * 0.42 + 0.52;
}
geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
geo.computeVertexNormals();
function makeGroundTex() {
  const S = 1536;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  const img = x.createImageData(S, S), d = img.data;
  const hash = (ix, iy) => { let n = (ix * 374761393 + iy * 668265263) | 0; n = ((n ^ (n >> 13)) * 1274126177) | 0; return ((n ^ (n >> 16)) >>> 0) / 4294967295; };
  const vn = (px, py) => { const ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy; const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const a = hash(ix, iy), b = hash(ix + 1, iy), e = hash(ix, iy + 1), f = hash(ix + 1, iy + 1); return a + (b - a) * sx + (e - a) * sy + (a - b - e + f) * sx * sy; };
  for (let y = 0; y < S; y++) for (let px = 0; px < S; px++) {
    let f = 0, amp = 0.5, fr = 0.03 * S / 512;
    for (let o = 0; o < 4; o++) { f += vn(px * fr + o * 17, y * fr + o * 31) * amp; amp *= 0.5; fr *= 2.1; }
    f /= 0.9375;
    const grain = (hash(px * 7 + 3, y * 13 + 5) - 0.5) * 0.1;
    const v = Math.max(0.62, Math.min(1.18, 0.78 + f * 0.34 + grain));
    const i = (y * S + px) * 4;
    d[i] = Math.min(255, v * 252); d[i + 1] = Math.min(255, v * 244); d[i + 2] = Math.min(255, v * 226); d[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); t.anisotropy = 4;
  return t;
}
const groundTex = makeGroundTex();
// نقشهٔ ماهواره‌ای واقعی Esri: کاشی‌ها دقیقاً روی گسترهٔ زمین صحنه (SIZE واحد) و با مرکز قصر شیرین منطبق می‌شوند
function loadSatellite(tex, onDone) {
  const z = 10, lat = CENTER_LAT, lon = CENTER_LON, tile = 256;
  const xn = Math.pow(2, z);
  const spanKm = SIZE * KM_PER_UNIT;
  const cosLat = Math.cos(lat * Math.PI / 180);
  const dLat = (spanKm / 2) / 111.32;
  const dLon = (spanKm / 2) / (111.32 * cosLat);
  const lonX = lo => (lo + 180) / 360 * xn;
  const latY = la => (1 - Math.log(Math.tan(la * Math.PI / 180) + 1 / Math.cos(la * Math.PI / 180)) / Math.PI) / 2 * xn;
  const latN = lat + dLat, latS = lat - dLat, lonW = lon - dLon, lonE = lon + dLon;
  const x0 = Math.floor(lonX(lonW)), x1 = Math.floor(lonX(lonE));
  const y0 = Math.floor(latY(latN)), y1 = Math.floor(latY(latS));
  const cols = x1 - x0 + 1, rows = y1 - y0 + 1;
  const c = document.createElement('canvas'); c.width = cols * tile; c.height = rows * tile;
  const g = c.getContext('2d');
  let left = cols * rows, failed = 0;
  const finish = () => {
    // نگاشت کاشی‌ها روی زمین: u از غرب به شرق، v از جنوب به شمال
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set((lonX(lonE) - lonX(lonW)) / cols, (latY(latS) - latY(latN)) / rows);
    tex.offset.set((lonX(lonW) - x0) / cols, 1 - (latY(latS) - y0) / rows);
    tex.image = c; tex.needsUpdate = true;
    if (window.__apronTex) { const at = window.__apronTex; at.image = c; at.wrapS = at.wrapT = THREE.MirroredRepeatWrapping; at.repeat.set(1, 1); at.offset.set(0, 0); at.needsUpdate = true; }
    if (onDone) onDone(cols * rows - failed, cols * rows);
  };
  for (let dy = 0; dy < rows; dy++) for (let dx = 0; dx < cols; dx++) {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      g.filter = 'brightness(1.12) saturate(0.96) contrast(1.03)';
      g.drawImage(img, dx * tile, dy * tile, tile, tile);
      g.filter = 'none';
      if (--left === 0) finish();
    };
    img.onerror = () => { failed++; if (--left === 0) finish(); };
    img.src = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' + z + '/' + (y0 + dy) + '/' + (x0 + dx);
  }
}
loadSatellite(groundTex, (ok, total) => { window.__satInfo = { ok, total }; });
const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: groundTex, bumpMap: groundTex, bumpScale: 0.35, roughness: 0.97, metalness: 0.02 }));
terrain.receiveShadow = true;
scene.add(terrain);
// far ground to horizon so top views blend into sky/fog instead of a dark void
const farGround = new THREE.Mesh(
  new THREE.CircleGeometry(6000, 64),
  new THREE.MeshBasicMaterial({ color: 0x6f6048, fog: true, depthWrite: true })
);
farGround.rotation.x = -Math.PI / 2;
farGround.position.y = -60;
farGround.frustumCulled = false;
scene.add(farGround);

// ---------- v100: outer terrain in two quality bands (crisp near, wide far) ----------
{
  const cl = v => Math.max(-190, Math.min(190, v));
  const cc = new THREE.Color();
  const apronColor = (sx, sz) => {
    const northSq = Math.abs(sz) >= Math.abs(sx) && sz < 0;
    const westSq = Math.abs(sx) > Math.abs(sz) && sx < 0;
    const eastSq = Math.abs(sx) > Math.abs(sz) && sx > 0;
    const n1 = 0.5 + 0.5 * Math.sin(sx * 0.06 + 0.9) * Math.cos(sz * 0.07 + 0.3);
    const n2 = 0.5 + 0.5 * Math.sin(sx * 0.19 + sz * 0.13 + 2.0);
    if (northSq) cc.copy(cGrass).lerp(cForest, Math.min(1, n1 * 0.85 + n2 * 0.25));
    else if (eastSq) cc.copy(cDry).lerp(cGrass, Math.min(1, n1 * 0.45 + 0.1));
    else if (westSq) { cc.copy(cSand).lerp(cDry, n1 * 0.5); if (n2 > 0.6) cc.lerp(cField, 0.5); }
    else { cc.copy(cSand).lerp(cDry, n1 * 0.4); if (n2 > 0.68) cc.lerp(cField, 0.35); }
    const lum = cc.r * 0.35 + cc.g * 0.45 + cc.b * 0.2;
    cc.r = (cc.r * 0.3 + lum * 0.7) * 0.42 + 0.56;
    cc.g = (cc.g * 0.3 + lum * 0.7) * 0.42 + 0.55;
    cc.b = (cc.b * 0.3 + lum * 0.7) * 0.42 + 0.52;
    return cc;
  };
  const A = 2600, E = 190, M = 620;
  const latOf = zz => CENTER_LAT - (zz * KM_PER_UNIT) / 111.32;
  const lonOf = xx => CENTER_LON + (xx * KM_PER_UNIT) / (111.32 * Math.cos(CENTER_LAT * Math.PI / 180));
  const txAt = (z, lo) => (lo + 180) / 360 * Math.pow(2, z);
  const tyAt = (z, la) => (1 - Math.log(Math.tan(la * Math.PI / 180) + 1 / Math.cos(la * Math.PI / 180)) / Math.PI) / 2 * Math.pow(2, z);
  const mkZone = (z, minX, maxX, minZ, maxZ) => {
    const x0 = Math.floor(txAt(z, lonOf(minX))), x1 = Math.floor(txAt(z, lonOf(maxX)));
    const y0 = Math.floor(tyAt(z, latOf(minZ))), y1 = Math.floor(tyAt(z, latOf(maxZ)));
    return { z, x0, y0, cols: x1 - x0 + 1, rows: y1 - y0 + 1 };
  };
  const znNear = mkZone(8, -M, M, -M, M);
  const znFar = mkZone(5, -A, A, -A, A);
  const nearMats = [], farMats = [];
  const makeStrip = (x0, x1, z0, z1, nx, nz, zn, mats) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      uv.setXY(i, (txAt(zn.z, lonOf(x)) - zn.x0) / zn.cols, 1 - (tyAt(zn.z, latOf(z)) - zn.y0) / zn.rows);
      const sx = cl(x), sz = cl(z);
      const ext = Math.max(Math.abs(x), Math.abs(z)) - 190;
      let h = heightAt(sx, sz) - 0.06;
      if (ext > 4) h += (0.55 * Math.sin(x * 0.012 + z * 0.009) + 0.35 * Math.sin(z * 0.021 - x * 0.013)) * Math.min(1, (ext - 4) / 40);
      p.setY(i, h);
      const c = apronColor(sx, sz);
      const v = 0.95 + 0.05 * Math.sin(x * 0.05 + z * 0.04);
      col[i * 3] = c.r * v; col[i * 3 + 1] = c.g * v; col[i * 3 + 2] = c.b * v;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const amat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.98, metalness: 0 });
    mats.push(amat);
    const m = new THREE.Mesh(g, amat);
    m.frustumCulled = false;
    scene.add(m);
  };
  const buildTex = (zn, mats) => {
    const tile = 256;
    const c = document.createElement('canvas'); c.width = zn.cols * tile; c.height = zn.rows * tile;
    const g = c.getContext('2d');
    g.fillStyle = '#b9a98a'; g.fillRect(0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = 4;
    for (const am of mats) { am.map = t; am.needsUpdate = true; }
    let loaded = 0;
    for (let dy = 0; dy < zn.rows; dy++) for (let dx = 0; dx < zn.cols; dx++) {
      const img = new Image(); img.crossOrigin = 'anonymous';
      img.onload = () => {
        g.filter = 'brightness(1.12) saturate(0.96) contrast(1.03)';
        g.drawImage(img, dx * tile, dy * tile, tile, tile);
        g.filter = 'none';
        t.needsUpdate = true;
        loaded++;
      };
      img.onerror = () => {};
      img.src = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' + zn.z + '/' + (zn.y0 + dy) + '/' + (zn.x0 + dx);
    }
  };
  // near band: crisp real imagery around the terrain edge
  makeStrip(-M, M, -M, -E, 64, 12, znNear, nearMats);
  makeStrip(-M, M, E, M, 64, 12, znNear, nearMats);
  makeStrip(-M, -E, -E, E, 12, 12, znNear, nearMats);
  makeStrip(E, M, -E, E, 12, 12, znNear, nearMats);
  // far band: wider real imagery to the horizon
  makeStrip(-A, A, -A, -M, 80, 16, znFar, farMats);
  makeStrip(-A, A, M, A, 80, 16, znFar, farMats);
  makeStrip(-A, -M, -M, M, 16, 14, znFar, farMats);
  makeStrip(M, A, -M, M, 16, 14, znFar, farMats);
  buildTex(znNear, nearMats);
  buildTex(znFar, farMats);
}

const c2pos = new THREE.Vector3(0, heightAt(0, 0), 0);
const c2 = new THREE.Group();
c2.position.copy(c2pos);
scene.add(c2);
{
  const conc = new THREE.MeshStandardMaterial({ color: 0x8b9184, roughness: 0.62, metalness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x5c6158, roughness: 0.7, metalness: 0.3 });
  const glass = new THREE.MeshBasicMaterial({ color: 0xbfe6ff });
  const dishMat = new THREE.MeshStandardMaterial({ color: 0xb9beb4, roughness: 0.4, metalness: 0.4, side: THREE.DoubleSide });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const base = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.5, 10.5), dark); base.position.y = 0.25; c2.add(base);
  const main = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.2, 6.8), conc); main.position.y = 2.6; c2.add(main);
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.0, 5.2), conc); wingL.position.set(-5.6, 2.0, 0.4); c2.add(wingL);
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.0, 5.2), conc); wingR.position.set(5.6, 2.0, 0.4); c2.add(wingR);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 3.8), conc); upper.position.y = 5.8; c2.add(upper);
  const glass1 = new THREE.Mesh(new THREE.BoxGeometry(8.64, 0.4, 6.84), glass); glass1.position.y = 3.5; c2.add(glass1);
  const glass2 = new THREE.Mesh(new THREE.BoxGeometry(8.64, 0.3, 6.84), glass); glass2.position.y = 2.0; c2.add(glass2);
  const glass3 = new THREE.Mesh(new THREE.BoxGeometry(4.84, 0.3, 3.84), glass); glass3.position.y = 6.1; c2.add(glass3);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.9, 0.15), dark); door.position.set(0, 1.45, 3.45); c2.add(door);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.22, 7.4), dark); roof.position.y = 4.82; c2.add(roof);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 4.8, 6), dark); mast.position.set(2.4, 8.2, -1.4); c2.add(mast);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.1), dark); cross.position.set(2.4, 9.6, -1.4); c2.add(cross);
  const antLamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), lampMat); antLamp.position.set(2.4, 10.7, -1.4); c2.add(antLamp);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1.6, 18, 10, 0, Math.PI * 2, 0, Math.PI / 3), dishMat);
  dish.position.set(-1.9, 7.4, -0.8); dish.rotation.set(-0.8, 0.4, 0); c2.add(dish);
  const rad = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 8, 0, Math.PI * 2, 0, Math.PI / 3), dishMat);
  rad.position.set(4.6, 4.6, 2.2); rad.rotation.set(-1.0, -0.5, 0); c2.add(rad);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(7.1, 0.07, 6, 48), new THREE.MeshBasicMaterial({ color: 0xb08a48 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; c2.add(ring);
}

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
const matMetal = new THREE.MeshStandardMaterial({ color: 0x565a52, roughness: 0.68, metalness: 0.35 });
const matHead = new THREE.MeshStandardMaterial({ color: 0x8e9488, roughness: 0.45, metalness: 0.45, emissive: 0x0a0c0a });
const matDish = new THREE.MeshStandardMaterial({ color: 0xb9beb4, roughness: 0.45, metalness: 0.4, side: THREE.DoubleSide });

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
  const house = new THREE.Mesh(stationGeo.house, new THREE.MeshStandardMaterial({ color: 0x7a7a6c, roughness: 0.8, metalness: 0.1 }));
  house.position.set(-1.5, 0.45, 1.1); house.rotation.y = 0.4; g.add(house);
  const regional = (i === 3 || i === 7 || i === 11);
  if (regional) {
    const d2 = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 8, 0, Math.PI * 2, 0, Math.PI / 3), matDish);
    d2.position.set(-1.4, 1.7, -1.2); d2.rotation.x = -0.8; d2.rotation.y = 0.4; g.add(d2);
    const hq = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.4, 1.6), new THREE.MeshStandardMaterial({ color: 0x8f9184, roughness: 0.65, metalness: 0.2 }));
    hq.position.set(0, 0.75, -2.1); g.add(hq);
  }
  const beamGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 8, 1, true);
  beamGeo.translate(0, 0.5, 0);
  const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xd6efff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  beam.visible = false; scene.add(beam);
  const glowGeo = new THREE.CylinderGeometry(0.2, 0.2, 1, 8, 1, true);
  glowGeo.translate(0, 0.5, 0);
  const glow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color: 0x8fc4dc, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.visible = false; scene.add(glow);
  const headWorld = new THREE.Vector3(x, y + 3.9, z);
  return {
    i, angle: t, x, z, y, group: g, lampMat, dish, headWorld, regional,
    beam, glow, state: 'idle', target: null, killLeft: 0, coop: 0,
    weather: 'clear', quality: 1, effQ: 1, heat: 0, link: true, linkT: 0, offline: false, offT: 0,
    name: regional ? `ایستگاه ${fa(i + 1)} (مرکز منطقه‌ای)` : `ایستگاه ${fa(i + 1)}`,
  };
}
for (let i = 0; i < STATIONS; i++) stations.push(makeStation(i));

{
  const pts = [];
  for (const s of stations) { pts.push(c2pos.x, c2pos.y + 4.2, c2pos.z, s.headWorld.x, s.headWorld.y, s.headWorld.z); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x9fc4d8, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false })));
}

let wallLines, wallMesh;
{
  const linePts = [], meshPos = [];
  const ROWS = 4, ARC = 12;
  for (let i = 0; i < STATIONS; i++) {
    const a = stations[i], b = stations[(i + 1) % STATIONS];
    let a0 = a.angle, a1 = b.angle;
    if (a1 <= a0) a1 += Math.PI * 2;
    const grid = [];
    for (let s = 0; s <= ARC; s++) {
      const t = a0 + ((a1 - a0) * s) / ARC;
      const r = borderR(t), x = Math.cos(t) * r, z = Math.sin(t) * r;
      const gy = heightAt(x, z);
      const hf = s / ARC;
      const topY = THREE.MathUtils.lerp(a.headWorld.y + 1.4, b.headWorld.y + 1.4, hf);
      const col = [];
      for (let row = 0; row <= ROWS; row++) col.push([x, gy + (topY - gy) * (row / ROWS), z]);
      grid.push(col);
    }
    for (let row = 0; row <= ROWS; row++) for (let s = 0; s < ARC; s++) linePts.push(...grid[s][row], ...grid[s + 1][row]);
    for (let s = 0; s <= ARC; s++) for (let row = 0; row < ROWS; row++) linePts.push(...grid[s][row], ...grid[s][row + 1]);
    for (let s = 0; s < ARC; s++) for (let row = 0; row < ROWS; row++) {
      linePts.push(...grid[s][row], ...grid[s + 1][row + 1]);
      linePts.push(...grid[s + 1][row], ...grid[s][row + 1]);
    }
    for (let s = 0; s < ARC; s++) for (let row = 0; row < ROWS; row++) {
      const p00 = grid[s][row], p10 = grid[s + 1][row], p01 = grid[s][row + 1], p11 = grid[s + 1][row + 1];
      meshPos.push(...p00, ...p10, ...p11, ...p00, ...p11, ...p01);
    }
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
  wallLines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x8fc4dd, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(wallLines);
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.Float32BufferAttribute(meshPos, 3));
  wallMesh = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: 0x6fa8c4, transparent: true, opacity: 0.02, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(wallMesh);
}

const wallEmitters = [];
{
  const pylonGeo = new THREE.CylinderGeometry(0.09, 0.14, 1.1, 6);
  const tipGeo = new THREE.SphereGeometry(0.17, 8, 6);
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0x4b5048, roughness: 0.65, metalness: 0.35 });
  const linkGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 5, 1, true);
  linkGeo.translate(0, 0.5, 0);
  for (let i = 0; i < STATIONS; i++) {
    const a = stations[i], b = stations[(i + 1) % STATIONS];
    let a0 = a.angle, a1 = b.angle;
    if (a1 <= a0) a1 += Math.PI * 2;
    for (let s = 1; s <= 5; s++) {
      const t = a0 + ((a1 - a0) * s) / 6;
      const r = borderR(t), x = Math.cos(t) * r, z = Math.sin(t) * r;
      const gy = heightAt(x, z);
      const topY = THREE.MathUtils.lerp(a.headWorld.y + 1.4, b.headWorld.y + 1.4, s / 6);
      const p = new THREE.Mesh(pylonGeo, pylonMat);
      p.position.set(x, gy + 0.55, z); scene.add(p);
      const tipMat = new THREE.MeshBasicMaterial({ color: 0xbfe0ee });
      const tip = new THREE.Mesh(tipGeo, tipMat);
      tip.position.set(x, gy + 1.2, z); scene.add(tip);
      const linkMat = new THREE.MeshBasicMaterial({ color: 0x8fc4dd, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
      const link = new THREE.Mesh(linkGeo, linkMat);
      link.position.set(x, gy + 1.2, z);
      link.scale.set(1, Math.max(0.6, topY - gy - 1.4), 1);
      scene.add(link);
      wallEmitters.push({ tipMat, linkMat, phase: Math.random() * 6.28 });
    }
  }
}

{
  const pts = [];
  for (let i = 0; i <= 720; i++) {
    const t = (i / 720) * Math.PI * 2, r = borderR(t);
    const x = Math.cos(t) * r, z = Math.sin(t) * r;
    pts.push(x, heightAt(x, z) + 0.35, z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xb9d4e0, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending })));
}

const geoToWorld = (lat, lon) => ({ x: (lon - CENTER_LON) * 111.32 * Math.cos(CENTER_LAT * Math.PI / 180) / KM_PER_UNIT, z: -(lat - CENTER_LAT) * 111.32 / KM_PER_UNIT });
const cityLabels = [];
const cityLandmarks = cityLabels.map(([lat, lon, text, color]) => {
  const w = geoToWorld(lat, lon);
  const y = Math.max(heightAt(w.x, w.z), -1) + 2.5;
  return { pos: new THREE.Vector3(w.x, y, w.z), text, color };
});
const landmarks = [
  ...cityLandmarks,
  { pos: new THREE.Vector3(0, 16, 0), text: 'مرکز فرماندهی اصلی', color: '#ffd9a0' },
];
addGeography(THREE, scene, heightAt, borderR, landmarks);
window.__neighborInfo = addNeighbors(THREE, scene, heightAt, landmarks);
window.__commandCenters = addCommandCenters(THREE, scene, heightAt, landmarks);
window.__powerPlants = addPowerPlants(THREE, scene, heightAt, landmarks);
const mountainWall = addMountainWall(THREE, scene, heightAt);
// v87: HQ ring labels and border mountain labels
(function ringsLabels() {
  const names = ['مرکز کنترل عملیات','مرکز کنترل آتش','مرکز کنترل رادار و پدافند','مرکز کنترل ارتباطات','مرکز پشتیبانی و لجستیک','مرکز کنترل اضطراری','مرکز تحلیل داده و اطلاعات','مرکز کنترل سلاح لیزری'];
  const R = 21, n = names.length;
  names.forEach((nm, i) => {
    const a = (i / n) * Math.PI * 2 + 0.35;
    const x = Math.cos(a) * R, z = Math.sin(a) * R;
    const y = heightAt(x, z) + 9 + (i % 2 ? 3.2 : 0);
    landmarks.push({ pos: new THREE.Vector3(x, y, z), text: nm, color: '#9fd6e8', near: 90, small: true });
  });
  const bl = [{ x: 0, z: -146 }, { x: 0, z: 146 }, { x: -146, z: 0 }, { x: 146, z: 0 }];
  const blNames = ['کوه‌های مرزی · شمال', 'کوه‌های مرزی · جنوب', 'کوه‌های مرزی · غرب', 'کوه‌های مرزی · شرق'];
  bl.forEach((p, i) => {
    const y = Math.max(heightAt(p.x, p.z), 0) + 30;
    landmarks.push({ pos: new THREE.Vector3(p.x, y, p.z), text: blNames[i], color: '#d8d2c0', near: 220, small: true });
  });
})();

const MTN_E = 148;
const MTN_SIDES = ['شمال', 'شرق', 'جنوب', 'غرب'];
const mtnTargets = [];
for (const ms of mountainWall.stationObjs) mtnTargets.push({ pos: new THREE.Vector3(ms.x, ms.y + 3.0, ms.z), kind: 'station' });
for (const h of mountainWall.hqPts) mtnTargets.push({ pos: new THREE.Vector3(h.x, h.y + 2.0, h.z), kind: 'hq' });
function mtnSide(x, z) { return Math.abs(x) > Math.abs(z) ? (x > 0 ? 1 : 3) : (z > 0 ? 2 : 0); }
{
  const central = stations.length;
  for (const ms of mountainWall.stationObjs) {
    ms.i = stations.length;
    ms.name = 'ایستگاه کوهستانی ' + fa(stations.length - central + 1);
    const len = Math.hypot(ms.x, ms.z) || 1;
    const dx = ms.x / len, dz = ms.z / len;
    const tx = -dz, tz = dx;
    let ddx = tx, ddz = tz;
    const endE = (sg) => Math.max(Math.abs(ms.x + ddx * sg * 13.7), Math.abs(ms.z + ddz * sg * 13.7));
    const sgn = endE(-1) < endE(1) ? -1 : 1;
    const px = ms.x + ddx * sgn * 5.2, pz = ms.z + ddz * sgn * 5.2;
    const py = heightAt(px, pz);
    ms.homePos = new THREE.Vector3(ms.x, ms.y, ms.z);
    ms.portalPos = new THREE.Vector3(px, py, pz);
    ms.insidePos = new THREE.Vector3(px + ddx * sgn * 4.2, py, pz + ddz * sgn * 4.2);
    ms.hideInTunnel = true;
    ms.retract = 0; ms.retractTarget = 0; ms.maintenance = false; ms.maintLeft = 0;
    ms.maintT = 50 + Math.random() * 90;
    stations.push(ms);
  }
}
window.__mountainTunnels = addMountainTunnels(THREE, scene, heightAt, mountainWall);
addAllLabels(THREE, heightAt, landmarks, { stations, mountainWall });
window.__cables = addCables(THREE, scene, new THREE.Vector3(2.4, c2pos.y + 10.7, -1.4), mountainWall.stationPts);
window.__tunnels = addTunnels(THREE, scene, heightAt, landmarks);
window.__transmission = addTransmission(THREE, scene, heightAt, landmarks);
const extraDef = addDefenseExtra(THREE, scene, heightAt, landmarks);

// v86: فقط یک برچسب برای هر نوع دستگاه (حذف نام‌های تکراری)
(function dedupeLabels() {
  const seen = new Set();
  const keep = [];
  const norm = (t) => {
    let raw = String(t || '');
    let k = (raw.indexOf('کوه‌های مرزی') === 0 || raw.indexOf('مرکز کنترل') === 0 || raw.indexOf('مرکز پشتیبانی') === 0 || raw.indexOf('مرکز تحلیل') === 0 || raw === 'مرکز فرماندهی اصلی') ? raw.trim() : raw.replace(/\s*·.*$/, '').replace(/\s*[۰-۹0-9]+\s*$/, '').trim();
    return k;
  };
  const groups = new Map();
  for (const lm of landmarks) {
    const k = norm(lm.text);
    if (!k) { keep.push(lm); continue; }
    lm.text = k;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(lm);
  }
  let gi = 0;
  for (const arr of groups.values()) {
    let best = arr[0];
    if (arr.length > 1) {
      const target = gi * 2.39996;
      let bd = 1e9;
      for (const lm of arr) {
        const a = Math.atan2(lm.pos.z, lm.pos.x);
        const d = Math.abs(Math.atan2(Math.sin(a - target), Math.cos(a - target)));
        if (d < bd) { bd = d; best = lm; }
      }
    }
    keep.push(best);
    gi++;
  }
  landmarks.length = 0;
  for (const lm of keep) landmarks.push(lm);
  window.__labelCount = landmarks.length;
})();
const drone = addDrone(THREE, scene, heightAt);
const analysisLayer = addAnalysis(THREE, scene, stations.slice(0, STATIONS), mountainWall.stationPts);
// شهر واقعی قصر شیرین از دادهٔ OpenStreetMap
addRealCity(THREE, scene, heightAt, { kmPerUnit: KM_PER_UNIT }).then(res => { window.__cityInfo = res; });

// ---------- سایت‌های موشکی پدافندی (پشت دیوار لیزری و داخل کشور) ----------
const missileSites = [];
const missiles = [];
const tmpMissileV = new THREE.Vector3();
let missileGeo, missileMat, missileTailMat;
{
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x565a50, roughness: 0.75, metalness: 0.25 });
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0x72776a, roughness: 0.6, metalness: 0.35 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x9aa093, roughness: 0.5, metalness: 0.3 });
  function makeSite(t, rr) {
    const x = Math.cos(t) * rr, z = Math.sin(t) * rr;
    const y = heightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    scene.add(g);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 2.2), baseMat); base.position.y = 0.25; g.add(base);
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 1.4), baseMat); rack.position.y = 0.85; g.add(rack);
    const launcher = new THREE.Group(); launcher.position.set(0, 1.5, 0); launcher.rotation.x = -0.6; g.add(launcher);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.6, 10), tubeMat);
      tube.position.set(k ? 0.32 : -0.32, 0, -0.42 + i * 0.28);
      launcher.add(tube);
    }
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 1.5), baseMat); frame.position.y = -0.28; launcher.add(frame);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.9), baseMat); cab.position.set(0.9, 0.55, -0.5); g.add(cab);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.1, 6), tubeMat); mast.position.set(-0.85, 1.9, -0.8); g.add(mast);
    const rdr = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.1), domeMat); rdr.position.set(-0.85, 2.45, -0.8); rdr.rotation.y = 0.6; g.add(rdr);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), domeMat); dome.position.set(-1.0, 0.9, -0.9); g.add(dome);
    const lampMat = new THREE.MeshBasicMaterial({ color: 0x57e39b });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), lampMat); lamp.position.y = 2.7; g.add(lamp);
    missileSites.push({ x, z, y, g, launcher, lampMat, pos: new THREE.Vector3(x, y + 1.8, z), ready: 0, target: null });
  }
  for (let i = 0; i < 8; i++) { const t = ((i + 0.5) / 8) * Math.PI * 2; makeSite(t, borderR(t) - 7.5); }
  for (const t of [0.6, 2.2, 3.7, 5.2]) makeSite(t, 24);
  missileGeo = new THREE.CylinderGeometry(0.3, 0.3, 2.6, 8); missileGeo.rotateX(Math.PI / 2);
  missileMat = new THREE.MeshStandardMaterial({ color: 0xd8d5c6, roughness: 0.5, metalness: 0.3, emissive: 0x1a1612 });
  missileTailMat = new THREE.MeshBasicMaterial({ color: 0xff8a3c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
}

// ---------- نمایش فنی: حلقه‌های پوشش و برچسب اهداف ----------
const techGroup = new THREE.Group();
techGroup.visible = false;
scene.add(techGroup);
{
  const mkRing = (cx, cz, rad, color, op) => {
    const pts = [];
    for (let i = 0; i <= 72; i++) {
      const a = i / 72 * Math.PI * 2;
      const x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad;
      pts.push(new THREE.Vector3(x, heightAt(x, z) + 0.45, z));
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    techGroup.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: op })));
  };
  for (const st of stations) mkRing(st.x, st.z, st.range || ENGAGE_RANGE, 0xc7a45e, 0.4);
  for (const ms of missileSites) mkRing(ms.x, ms.z, 30, 0xa8906a, 0.26);
}
const techTagsEl = document.getElementById('techTags');
const techTagPool = [];
const tmpTgtA = new THREE.Vector3(), tmpTgtB = new THREE.Vector3(), tmpRight = new THREE.Vector3();
function updateTechTags() {
  if (!techGroup.visible) { techTagsEl.style.display = 'none'; return; }
  techTagsEl.style.display = 'block';
  let n = 0;
  for (const th of threats) {
    if (!th.alive) continue;
    projV.copy(th.pos).project(camera);
    if (projV.z > 1 || Math.abs(projV.x) > 1.05 || Math.abs(projV.y) > 1.05) continue;
    let el = techTagPool[n];
    if (!el) { el = document.createElement('div'); el.className = 'techtag'; techTagsEl.appendChild(el); techTagPool[n] = el; }
    const kpm = th.kind === 'drone' ? 82 : th.kind === 'jet' ? 260 : 420;
    el.textContent = KIND_FA[th.kind] + ' · ' + fa(Math.round(th.speed * kpm)) + ' km/h';
    el.style.display = 'block';
    el.style.left = ((projV.x * 0.5 + 0.5) * innerWidth) + 'px';
    el.style.top = ((-projV.y * 0.5 + 0.5) * innerHeight - 16) + 'px';
    n++;
  }
  for (let i = n; i < techTagPool.length; i++) techTagPool[i].style.display = 'none';
}
const scaleLine = document.getElementById('scaleLine');
const miCoord = document.getElementById('miCoord');
const northArrow = document.getElementById('northArrow');
const miTime = document.getElementById('miTime');
function updateMapInfo() {
  const tgt = controls.target;
  tmpTgtA.copy(tgt).project(camera);
  tmpRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  tmpTgtB.copy(tgt).addScaledVector(tmpRight, 20 / KM_PER_UNIT).project(camera);
  if (scaleLine) scaleLine.style.width = Math.max(24, Math.min(200, Math.abs(tmpTgtB.x - tmpTgtA.x) * 0.5 * innerWidth)) + 'px';
  if (miCoord) {
    const lat = CENTER_LAT + (-tgt.z * KM_PER_UNIT) / 111.32;
    const lon = CENTER_LON + (tgt.x * KM_PER_UNIT) / (111.32 * Math.cos(CENTER_LAT * Math.PI / 180));
    miCoord.textContent = fa2(lat) + '° شمالی · ' + fa2(lon) + '° شرقی';
  }
  if (northArrow) {
    tmpTgtB.copy(tgt).add(new THREE.Vector3(0, 0, -10)).project(camera);
    const dx = (tmpTgtB.x - tmpTgtA.x) * innerWidth, dy = -(tmpTgtB.y - tmpTgtA.y) * innerHeight;
    northArrow.style.transform = 'rotate(' + Math.atan2(dx, dy).toFixed(3) + 'rad)';
  }
  if (miTime) {
    const sec = Math.floor(S.time), hh = String(Math.floor(sec / 3600)).padStart(2, '0'), mm = String(Math.floor(sec / 60) % 60).padStart(2, '0'), ss = String(sec % 60).padStart(2, '0');
    miTime.textContent = hh + ':' + mm + ':' + ss;
    if ($('pHudTime')) $('pHudTime').textContent = hh + ':' + mm + ':' + ss;
  }
}
function launchMissile(site, th) {
  site.ready = 6.5;
  site.target = th;
  const m = new THREE.Group();
  m.add(new THREE.Mesh(missileGeo, missileMat));
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.6, 8), missileTailMat);
  tail.rotation.x = Math.PI / 2; tail.position.z = -2.2; m.add(tail);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), missileTailMat);
  glow.position.z = -1.6; m.add(glow);
  m.position.copy(site.pos);
  m.lookAt(th.pos);
  scene.add(m);
  missiles.push({ m, site, th, speed: 18, age: 0, trail: 0 });
  spawnSmoke(site.pos, 5, 1.2, true);
  spawnShock(site.pos, 4);
  S.missilesFired++; S.kMissilesUsed = (S.kMissilesUsed || 0);
  logLine('سایت موشکی: شلیک به سمت ' + KIND_FA[th.kind] + ' که از دیوار لیزری عبور کرد', 'radar');
}
function tryMissile(th) {
  let best = null, bd = 1e9;
  for (const s of missileSites) {
    if (s.ready > 0 || s.target) continue;
    const d = Math.hypot(th.pos.x - s.x, th.pos.z - s.z);
    if (d < bd) { bd = d; best = s; }
  }
  if (!best) return false;
  launchMissile(best, th);
  return true;
}
function updateMissiles(dt) {
  for (const s of missileSites) {
    if (s.ready > 0) s.ready = Math.max(0, s.ready - dt);
    s.lampMat.color.setHex(s.ready > 0 ? 0xffb454 : 0x57e39b);
    if (s.target) { if (s.target.alive && threats.includes(s.target)) s.launcher.lookAt(s.target.pos); else s.target = null; }
  }
  for (let i = missiles.length - 1; i >= 0; i--) {
    const ms = missiles[i];
    ms.age += dt;
    const alive = ms.th.alive && threats.includes(ms.th);
    if (!alive || ms.age > 6) {
      scene.remove(ms.m);
      if (ms.site.target === ms.th) ms.site.target = null;
      missiles.splice(i, 1);
      continue;
    }
    tmpMissileV.copy(ms.th.pos).sub(ms.m.position);
    const d = tmpMissileV.length();
    if (d < 2.2) {
      explode(ms.th.pos, true);
      ms.th.alive = false; scene.remove(ms.th.g); threats.splice(threats.indexOf(ms.th), 1);
      S.killed++; S.energy += 2; S.waveMissileKills++; S.kMissiles++;
      logLine('سایت موشکی: ' + KIND_FA[ms.th.kind] + ' منهدم شد', 'ok');
      scene.remove(ms.m);
      if (ms.site.target === ms.th) ms.site.target = null;
      missiles.splice(i, 1);
      continue;
    }
    tmpMissileV.divideScalar(d);
    ms.m.position.addScaledVector(tmpMissileV, ms.speed * dt);
    ms.m.lookAt(ms.th.pos);
    ms.trail -= dt;
    if (ms.trail <= 0) { ms.trail = 0.06; spawnSmoke(ms.m.position, 2, 0.5, true); }
  }
}

let dust;
{
  const N = 700;
  const p = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, rr = Math.random() * 80;
    p[i * 3] = Math.cos(a) * rr; p[i * 3 + 1] = 1 + Math.random() * 26; p[i * 3 + 2] = Math.sin(a) * rr;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfe4ff, size: 0.28, transparent: true, opacity: 0.35, depthWrite: false }));
  scene.add(dust);
}

let rainSnow;
{
  const N = 1400;
  const p = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, rr = Math.random() * 95;
    p[i * 3] = Math.cos(a) * rr; p[i * 3 + 1] = Math.random() * 42; p[i * 3 + 2] = Math.sin(a) * rr;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  rainSnow = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xbcd8ff, size: 0.3, transparent: true, opacity: 0.6, depthWrite: false }));
  rainSnow.visible = false;
  scene.add(rainSnow);
}

const threats = [];
const threatGeo = {
  fuse: (() => { const g = new THREE.CylinderGeometry(0.1, 0.2, 1.5, 10); g.rotateX(Math.PI / 2); return g; })(),
  wing: new THREE.BoxGeometry(2.8, 0.05, 0.5),
  tailWing: new THREE.BoxGeometry(1.1, 0.04, 0.3),
  fin: new THREE.BoxGeometry(0.04, 0.4, 0.4),
  sensor: new THREE.SphereGeometry(0.13, 10, 8),
  prop: new THREE.BoxGeometry(0.05, 0.05, 0.8),
  jetBody: (() => { const g = new THREE.CylinderGeometry(0.14, 0.22, 2.2, 12); g.rotateX(Math.PI / 2); return g; })(),
  jetNose: (() => { const g = new THREE.ConeGeometry(0.14, 0.9, 12); g.rotateX(Math.PI / 2); return g; })(),
  canopy: new THREE.SphereGeometry(0.15, 10, 8),
  jetWing: new THREE.BoxGeometry(2.4, 0.06, 1.1),
  jetTail: new THREE.BoxGeometry(1.2, 0.05, 0.5),
  mslBody: (() => { const g = new THREE.CylinderGeometry(0.11, 0.11, 1.9, 10); g.rotateX(Math.PI / 2); return g; })(),
  mslNose: (() => { const g = new THREE.ConeGeometry(0.11, 0.55, 10); g.rotateX(Math.PI / 2); return g; })(),
  mslFin: new THREE.BoxGeometry(0.03, 0.34, 0.36),
};
const threatMats = {
  body: new THREE.MeshStandardMaterial({ color: 0x4a4f48, roughness: 0.7, metalness: 0.25 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x262b2a, roughness: 0.55, metalness: 0.35 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x141b1d, roughness: 0.2, metalness: 0.6 }),
};
function spawnThreat(wave, sector, forceKind) {
  const kind = forceKind || ((S.waveKind && S.waveKind !== 'mix') ? S.waveKind : ['drone', 'missile', 'jet'][Math.floor(Math.random() * 3)]);
  let a = sector != null ? sector + (Math.random() - 0.5) * 0.95 : Math.random() * Math.PI * 2;
  a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const side = Math.min(3, Math.floor(a / (Math.PI / 2)));
  const face = mtnTargets.filter(t => mtnSide(t.pos.x, t.pos.z) === side);
  const tgt = face[Math.floor(Math.random() * face.length)] || mtnTargets[0];
  const target = tgt.pos.clone();
  // فقط از پشت کوه، هم‌راستا با هدف روی دامنه یا تاج کوهستان
  const lat = (side === 0 || side === 2) ? target.x : target.z;
  const u = lat + (Math.random() - 0.5) * 16;
  const D = MTN_E + 34 + Math.random() * 14;
  let sx, sz;
  if (side === 0) { sx = u; sz = -D; } else if (side === 1) { sx = D; sz = u; } else if (side === 2) { sx = u; sz = D; } else { sx = -D; sz = u; }
  const rx = Math.max(-MTN_E, Math.min(MTN_E, sx)), rz = Math.max(-MTN_E, Math.min(MTN_E, sz));
  const ridgeY = heightAt(rx, rz);
  const start = new THREE.Vector3(sx, Math.max(ridgeY, 2) + 5 + Math.random() * 5, sz);
  const g = new THREE.Group();
  const M = threatMats;
  if (kind === 'drone') {
    g.add(new THREE.Mesh(threatGeo.fuse, M.body));
    const w = new THREE.Mesh(threatGeo.wing, M.dark); w.position.z = 0.1; g.add(w);
    const tw = new THREE.Mesh(threatGeo.tailWing, M.dark); tw.position.z = -0.72; g.add(tw);
    for (const sx of [-0.42, 0.42]) { const f = new THREE.Mesh(threatGeo.fin, M.dark); f.position.set(sx, 0.12, -0.74); f.rotation.z = sx > 0 ? 0.35 : -0.35; g.add(f); }
    const sn = new THREE.Mesh(threatGeo.sensor, M.glass); sn.position.set(0, -0.15, 0.55); g.add(sn);
    const pr = new THREE.Mesh(threatGeo.prop, M.dark); pr.position.z = -0.82; g.add(pr);
  } else if (kind === 'jet') {
    g.add(new THREE.Mesh(threatGeo.jetBody, M.body));
    const n = new THREE.Mesh(threatGeo.jetNose, M.body); n.position.z = 1.5; g.add(n);
    const c = new THREE.Mesh(threatGeo.canopy, M.glass); c.position.set(0, 0.14, 0.6); c.scale.set(1, 0.7, 2.2); g.add(c);
    const w = new THREE.Mesh(threatGeo.jetWing, M.dark); w.position.z = -0.15; g.add(w);
    const tw = new THREE.Mesh(threatGeo.jetTail, M.dark); tw.position.z = -0.95; g.add(tw);
    for (const sx of [-0.36, 0.36]) { const f = new THREE.Mesh(threatGeo.fin, M.dark); f.scale.set(1, 1.3, 1.2); f.position.set(sx, 0.3, -0.9); g.add(f); }
  } else {
    g.add(new THREE.Mesh(threatGeo.mslBody, M.body));
    const n = new THREE.Mesh(threatGeo.mslNose, M.dark); n.position.z = 1.2; g.add(n);
    for (let k = 0; k < 4; k++) {
      const f = new THREE.Mesh(threatGeo.mslFin, M.dark);
      const a = k * Math.PI / 2;
      f.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, -0.78);
      f.rotation.z = a + Math.PI / 2; g.add(f);
    }
  }
  const speed = kind === 'drone' ? 2.2 : kind === 'jet' ? 3.3 : 3.8;
  g.scale.setScalar(kind === 'drone' ? 2.8 : kind === 'jet' ? 2.6 : 3.0);
  g.position.copy(start);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false }));
  g.add(halo);
  scene.add(g);
  const th = { kind, g, pos: start.clone(), target, speed, alive: true, assigned: null, helpers: [], wave, atStation: false, runner: false, eo: false, stealth: false, inside: false, missileOut: false, wob: Math.random() * 6.28, side, tgtKind: tgt.kind };
  g.lookAt(target);
  threats.push(th);
  S.waveSpawned = (S.waveSpawned || 0) + 1;
  logLine('رادار کوهستان: ' + KIND_FA[kind] + ' از پشت کوهستان (ضلع ' + MTN_SIDES[side] + ') به سمت ' + (tgt.kind === 'station' ? 'ایستگاه لیزری کوهستان' : 'مرکز فرماندهی کوهستان') + ' در حرکت است', 'radar');
  sfx('alarm');
  return th;
}

const explosions = [];
const smokeGeo = new THREE.SphereGeometry(1, 8, 6);
const smokeFx = [];
const shockGeo = new THREE.RingGeometry(0.55, 0.85, 28);
const shockFx = [];
function spawnSmoke(pos, n, spread, quick) {
  for (let i = 0; i < n; i++) {
    const dark = Math.random() < (quick ? 0.45 : 0.6);
    const mat = new THREE.MeshBasicMaterial({ color: dark ? 0x2f343c : 0x8a6f52, transparent: true, opacity: 0.5, depthWrite: false });
    const m = new THREE.Mesh(smokeGeo, mat);
    m.position.copy(pos);
    if (spread) {
      m.position.x += (Math.random() - 0.5) * spread * 0.7;
      m.position.y += (Math.random() - 0.5) * spread * 0.4;
      m.position.z += (Math.random() - 0.5) * spread * 0.7;
    }
    const s = 0.22 + Math.random() * 0.35;
    m.scale.setScalar(s);
    scene.add(m);
    smokeFx.push({ m, t: 0, life: quick ? 0.7 + Math.random() * 0.5 : 1.6 + Math.random() * 1.4, s, vx: (Math.random() - 0.5) * (quick ? 0.6 : 2.4), vy: (quick ? 0.3 : 0.9) + Math.random() * (quick ? 0.4 : 1.7), vz: (Math.random() - 0.5) * (quick ? 0.6 : 2.4), grow: quick ? 2.4 + Math.random() * 1.4 : 1.5 + Math.random() * 1.6 });
  }
}
function spawnShock(pos, size) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.7, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const m = new THREE.Mesh(shockGeo, mat);
  m.position.copy(pos);
  m.rotation.x = -Math.PI / 2;
  scene.add(m);
  shockFx.push({ m, t: 0, life: 0.5, size });
}
function explode(pos, big) {
  sfx('boom');
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffb454, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.copy(pos);
  scene.add(m);
  explosions.push({ m, t: 0, size: big ? 2.4 : 1.4 });
  spawnSmoke(pos, big ? 8 : 4, big ? 2.6 : 1.4, false);
  spawnShock(pos, big ? 9 : 5);
}
function updateFx(raw) {
  for (let i = explosions.length - 1; i >= 0; i--) {
    const ex = explosions[i];
    ex.t += raw;
    const k = ex.t / 0.7;
    if (k >= 1) { scene.remove(ex.m); ex.m.geometry.dispose(); ex.m.material.dispose(); explosions.splice(i, 1); continue; }
    ex.m.scale.setScalar(0.4 + k * ex.size);
    ex.m.material.opacity = (1 - k) * 0.9;
    ex.m.material.color.setHex(k < 0.4 ? 0xffe6a8 : 0xff8a3c);
  }
  for (let i = smokeFx.length - 1; i >= 0; i--) {
    const p = smokeFx[i]; p.t += raw;
    const k = p.t / p.life;
    if (k >= 1) { scene.remove(p.m); p.m.material.dispose(); smokeFx.splice(i, 1); continue; }
    p.m.position.x += p.vx * raw; p.m.position.y += p.vy * raw; p.m.position.z += p.vz * raw;
    p.vy *= 1 - raw * 0.5; p.vx *= 1 - raw * 0.8; p.vz *= 1 - raw * 0.8;
    p.m.scale.setScalar(p.s * (1 + k * p.grow));
    p.m.material.opacity = 0.5 * (1 - k) * (1 - k);
  }
  for (let i = shockFx.length - 1; i >= 0; i--) {
    const s = shockFx[i]; s.t += raw;
    const k = s.t / s.life;
    if (k >= 1) { scene.remove(s.m); s.m.material.dispose(); shockFx.splice(i, 1); continue; }
    s.m.scale.setScalar(0.4 + k * s.size);
    s.m.material.opacity = 0.7 * (1 - k);
  }
}

const S = {
  running: false, paused: false, speed: 1.5, count: 6,
  wave: 0, killed: 0, leaked: 0, energy: 0, readiness: 100,
  weatherMode: 'auto', selected: 0, cine: false, nextWaveIn: 3, time: 0, wallFlash: 0,
  waveStationKills: 0, waveWallKills: 0, waveMissileKills: 0, waveReported: false, dayT: 0, todHour: 15.2, todMode: 'auto', missilesFired: 0,
  kStations: 0, kWall: 0, kMissiles: 0, leakPenalty: 0,
  satT: 20, linkT: 10, downT: 18,
  waveKind: 'mix', waveStart: 0, waveLeaked: 0, waveSpawned: 0, waveExpected: 0, lastWave: null, damaged: 0,
};
let raycaster;
const pointer = new THREE.Vector2();

function autoWeather(t) {
  const a = ((t % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return WEATHER_ORDER[Math.floor(a / (Math.PI * 2) * WEATHER_ORDER.length) % WEATHER_ORDER.length];
}
function updateWeather() {
  if (S.weatherMode === 'auto') {
    for (const st of stations) st.weather = autoWeather(st.angle);
    scene.fog.color.setHex(0x1b2c3f);
    scene.fog.density = 0.0014;
    scene.background.setHex(0x0a1b2e);
  } else {
    for (const st of stations) st.weather = S.weatherMode;
    if (S.weatherMode === 'dust') { scene.fog.color.setHex(0x6b5a44); scene.fog.density = 0.0062; }
    else if (S.weatherMode === 'fog') { scene.fog.color.setHex(0x64788c); scene.fog.density = 0.0085; }
    else if (S.weatherMode === 'wind') { scene.fog.color.setHex(0x2d4258); scene.fog.density = 0.0042; }
    else if (S.weatherMode === 'rain') { scene.fog.color.setHex(0x27394d); scene.fog.density = 0.0055; }
    else if (S.weatherMode === 'snow') { scene.fog.color.setHex(0x8aa0b8); scene.fog.density = 0.0062; }
    else { scene.fog.color.setHex(0x0f2438); scene.fog.density = 0.0014; }
    scene.background.copy(scene.fog.color).multiplyScalar(0.85);
  }
  for (const st of stations) st.quality = WEATHER[st.weather].quality;
  weatherBase.copy(scene.fog.color);
  weatherDensity = scene.fog.density;
  document.querySelectorAll('.chip[data-w]').forEach(c => c.classList.toggle('on', c.dataset.w === S.weatherMode));
}
updateWeather();

let broadcastVoiceBuf = null, broadcastVoiceLoading = false, bcastAudioEl = null;
function loadBroadcastVoice() {
  if (broadcastVoiceBuf || broadcastVoiceLoading) return;
  broadcastVoiceLoading = true;
  try {
    fetch('./broadcast_radio_v4.mp3?v=128').then(r => r.arrayBuffer()).then(ab => {
      const ac = audioCtx();
      if (!ac) { broadcastVoiceLoading = false; return; }
      ac.decodeAudioData(ab, b => { broadcastVoiceBuf = b; }, () => { broadcastVoiceLoading = false; });
    }).catch(() => { broadcastVoiceLoading = false; });
  } catch (e) { broadcastVoiceLoading = false; }
}
function speechFallbackVoice() {
  try {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance('به همه مراکز فرماندهی مرزی. اعلام آماده باش. همه مراکز در حالت آماده باش و دفاع قرار بگیرید.');
    u.lang = 'fa-IR'; u.rate = 0.95; u.pitch = 1;
    const vs = window.speechSynthesis.getVoices() || [];
    const v = vs.find(x => /^fa/i.test(x.lang)) || vs.find(x => /^ar/i.test(x.lang));
    if (v) u.voice = v;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch (e) {}
}
let bcastRetryN = 0, bcastRetryT = 0;
function playBroadcastVoice() {
  loadBroadcastVoice();
  try {
    const ac = audioCtx();
    if (ac && broadcastVoiceBuf) {
      bcastRetryN = 0;
      const src = ac.createBufferSource(); src.buffer = broadcastVoiceBuf;
      const g = ac.createGain(); g.gain.value = 1.2;
      src.connect(g);
      if (window.__audioTap) window.__audioTap(g);
      else { g.connect(ac.destination); if (window.__recDest) { try { g.connect(window.__recDest); } catch (e) {} } }
      src.start();
      return;
    }
    if (ac && bcastRetryN < 24) {
      bcastRetryN++;
      clearTimeout(bcastRetryT);
      bcastRetryT = setTimeout(() => { try { playBroadcastVoice(); } catch (e) {} }, 250);
      return;
    }
    bcastRetryN = 0;
    if (!bcastAudioEl) bcastAudioEl = new Audio('./broadcast_radio_v4.mp3?v=128');
    bcastAudioEl.currentTime = 0;
    const pr = bcastAudioEl.play();
    if (pr && pr.catch) pr.catch(() => speechFallbackVoice());
    return;
  } catch (e) {}
  speechFallbackVoice();
}

let lastBroadcastAt = 0;
function broadcastStandby() {
  const nowMs = Date.now();
  if (nowMs - lastBroadcastAt < 2000) return;
  lastBroadcastAt = nowMs;
  logLine('مرکز فرماندهی اصلی: ارتباط سراسری با همه مراکز فرماندهی مرزی برقرار شد', 'ai');
  logLine('اعلام سراسری: همه مراکز در حالت آماده‌باش و دفاع · آمادهٔ مقابله با تهدید', 'ok');
  sfx('alarm'); sfx('ok');
  playBroadcastVoice();
  if (typeof spawnShock === 'function' && typeof c2pos !== 'undefined') spawnShock(c2pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 26);
  if (typeof showToast === 'function') showToast('اعلام سراسری: همه مراکز در حالت آماده‌باش و دفاع');
}
let bcastOncePlayed = false;
function bcastOnOpenOnce() {
  if (bcastOncePlayed) return;
  bcastOncePlayed = true;
  try { broadcastStandby(); } catch (e) {}
}
document.addEventListener('pointerdown', bcastOnOpenOnce, { once: true, capture: true });
function startWave() {
  if (ATTACKS_PAUSED) { S.nextWaveIn = 6; return; }
  S.wave++;
  S.waveStationKills = 0;
  S.waveWallKills = 0;
  S.waveMissileKills = 0;
  S.waveReported = false;
  const n = S.count;
  S.waveStart = S.time; S.waveLeaked = 0; S.waveSpawned = 0; S.waveExpected = n; S.lastWave = null;
  const nsec = n >= 12 ? 3 : 2;
  const base = Math.random() * Math.PI * 2;
  const secs = [];
  for (let k = 0; k < nsec; k++) secs.push(base + k * (Math.PI * 2 / nsec) + (Math.random() - 0.5) * 0.5);
  if (nsec > 1) logLine('رادار: حملهٔ همزمان از ' + fa(nsec) + ' جهت شناسایی شد', 'radar');
  const wv = S.wave; const wq = (S.waveSeq = (S.waveSeq || 0) + 1);
  const pat = ['drone', 'missile', 'jet'];
  const forced = (S.waveKind && S.waveKind !== 'mix') ? S.waveKind : null;
  for (let i = 0; i < n; i++) {
    const sec = secs[i % nsec];
    const kd = forced || pat[i % 3];
    setTimeout(() => { if (S.running && !S.paused && S.waveSeq === wq && S.wave === wv && !S.waveReported) spawnThreat(wv, sec, kd); }, i * 250);
  }
  S.nextWaveIn = 6;
}
function resetSim() {
  for (const th of threats) scene.remove(th.g);
  threats.length = 0;
  for (const ms of missiles) scene.remove(ms.m);
  missiles.length = 0;
  for (const s of missileSites) { s.ready = 0; s.target = null; s.lampMat.color.setHex(0x57e39b); }
  for (const st of stations) {
    st.state = 'idle'; st.target = null; st.killLeft = 0; st.coop = 0;
    st.heat = 0; st.effQ = st.quality; st.link = true; st.linkT = 0; st.offline = false; st.offT = 0;
    st.beam.visible = false; st.glow.visible = false; st.lampMat.color.setHex(0x57e39b); st.damageLeft = 0; st.damageTotal = 0;
    if (st.homePos) { st.retract = 0; st.retractTarget = 0; st.maintenance = false; st.maintLeft = 0; st.maintT = 50 + Math.random() * 90; st.group.position.copy(st.homePos); st.group.visible = true; }
  }
  S.wave = 0; S.killed = 0; S.leaked = 0; S.energy = 0; S.readiness = 100; S.nextWaveIn = 3; S.wallFlash = 0;
  S.waveStationKills = 0; S.waveWallKills = 0; S.waveMissileKills = 0; S.waveReported = false; S.dayT = 0; S.missilesFired = 0;
  S.kStations = 0; S.kWall = 0; S.kMissiles = 0; S.leakPenalty = 0;
  S.satT = 20; S.linkT = 10; S.downT = 18;
  S.waveKind = 'mix'; S.waveLeaked = 0; S.waveSpawned = 0; S.waveExpected = 0; S.waveStart = 0; S.lastWave = null; S.damaged = 0; simTime = 0;
  logs.length = 0; timeline.length = 0; tlVer++;
  logLine('رصد خودکار ۲۴ ساعته فعال شد · رادارها و حسگرها در حال پایش مرز', 'radar');
}

const clock = new THREE.Clock();
const up = new THREE.Vector3(0, 1, 0);
const tmpD = new THREE.Vector3();

function releaseStation(st, color, coop) {
  st.target = null; st.state = 'idle';
  st.beam.visible = false; st.glow.visible = false;
  st.coop = coop || 0;
  st.lampMat.color.setHex(color);
}
function wallKill(th) {
  if (th.helpers) for (const h of th.helpers) { if (h.target === th) releaseStation(h, 0x57e39b, 0); }
  if (th.assigned && th.assigned.target === th) releaseStation(th.assigned, 0x57e39b, 0);
  explode(th.pos, true);
  S.killed++;
  S.energy += 1.5;
  S.wallFlash = 1;
  S.waveWallKills++; S.kWall++;
  logLine('دیوار دفاعی: ' + KIND_FA[th.kind] + ' در برخورد با دیوار منهدم شد', 'ok');
  th.alive = false; scene.remove(th.g); threats.splice(threats.indexOf(th), 1);
}

function gapBonus(th) {
  let a = Math.atan2(th.pos.z, th.pos.x); if (a < 0) a += Math.PI * 2;
  const idx = Math.round(a / (Math.PI * 2) * STATIONS) % STATIONS;
  return stations[idx].offline ? 8 : 0;
}
const rangeOf = st => st.range || ENGAGE_RANGE;
function slideStation(st, dt) {
  if (!st.homePos) return;
  const diff = st.retractTarget - st.retract;
  if (diff !== 0) {
    st.retract += Math.sign(diff) * Math.min(Math.abs(diff), dt * 0.6);
    st.retract = Math.max(0, Math.min(1, st.retract));
  }
  const t = st.retract, h = st.homePos, p = st.portalPos, q = st.insidePos;
  if (t <= 0.42) {
    const k = t / 0.42;
    st.group.position.set(h.x + (p.x - h.x) * k, h.y + (p.y - h.y) * k, h.z + (p.z - h.z) * k);
  } else {
    const k = (t - 0.42) / 0.58;
    st.group.position.set(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, p.z + (q.z - p.z) * k);
  }
  st.group.visible = !st.hideInTunnel || t < 0.55;
}
function nearestStation(th) {
  let best = null, bd = 1e9;
  for (const st of stations) { const d = th.pos.distanceTo(st.headWorld); if (d < bd) { bd = d; best = st; } }
  return { st: best, d: bd };
}
function damageStation(st, dur) {
  if (!st || st.offline || !st.homePos) return false;
  if (st.target) { if (st.target.assigned === st) st.target.assigned = null; if (st.target.helpers) st.target.helpers = st.target.helpers.filter(h => h !== st); }
  st.target = null; st.state = 'idle'; st.coop = 0;
  st.offline = true; st.offT = dur; st.damageLeft = dur; st.damageTotal = dur;
  st.heat = 0; st.effQ = 0; st.beam.visible = false; st.glow.visible = false; st.retractTarget = 1;
  st.lampMat.color.setHex(0xff4d5e);
  sfx('alarm');
  explode((st.homePos ? st.homePos.clone() : st.pos.clone()).add(new THREE.Vector3(0, 3, 0)), true);
  S.damaged = (S.damaged || 0) + 1;
  logLine('آسیب: ' + st.name + ' از مدار خارج شد · ورود خودکار به تونل پناه و آغاز تعمیر', 'bad');
  return true;
}
function finishWave() {
  const kS = S.waveStationKills, kW = S.waveWallKills, kM = S.waveMissileKills, lk = S.waveLeaked || 0;
  const tot = kS + kW + kM + lk;
  const rate = tot > 0 ? Math.round(((kS + kW + kM) / tot) * 100) : 100;
  const dur = Math.max(0, S.time - (S.waveStart || 0));
  S.lastWave = { wave: S.wave, launched: S.waveSpawned, kS, kW, kM, leaked: lk, rate, dur };
  S.waveHistory = S.waveHistory || []; S.waveHistory.unshift({ wave: S.wave, rate, leaked: lk, dur, kS, kW, kM, launched: S.waveSpawned }); if (S.waveHistory.length > 8) S.waveHistory.pop();
  sfx('ok');
  S.waveKind = 'mix';
  logLine('پایان موج ' + fa(S.wave) + ': ایستگاه‌ها ' + fa(kS) + ' · دیوار دفاعی ' + fa(kW) + ' · موشکی ' + fa(kM) + ' · نفوذ ' + fa(lk) + ' · نرخ رهگیری ' + fa(rate) + '٪', 'ok');
  renderWaveSummary();
}
function layers(dt) {
  S.satT -= dt;
  if (S.satT <= 0) {
    S.satT = 22 + Math.random() * 10;
    const n = threats.filter(t => t.alive).length;
    if (n > 0) logLine('ماهواره: پایش سراسری مرز انجام شد · ' + fa(n) + ' اثر گرمایی شناسایی شد', 'radar');
  }
  for (const th of threats) {
    if (!th.alive || th.eo) continue;
    const ns = nearestStation(th);
    if (ns.d < 26 && !ns.st.offline) { th.eo = true; if (Math.random() < 0.45) logLine('حسگر نوری ' + ns.st.name + ': هدف تایید شد · داده‌ها در مرکز ادغام شد', 'ai'); }
  }
  S.linkT -= dt;
  if (S.linkT <= 0 && S.wave > 0) {
    S.linkT = 14 + Math.random() * 12;
    const st = stations[STATIONS + Math.floor(Math.random() * (stations.length - STATIONS))];
    if (st.link && !st.offline) { st.link = false; st.linkT = 6 + Math.random() * 5; logLine('مرکز فرماندهی: ارتباط ' + st.name + ' قطع شد · ایستگاه وارد حالت خودکار شد', 'ai'); }
  }
  S.downT -= dt;
  if (S.downT <= 0 && S.wave > 0) {
    S.downT = 32 + Math.random() * 18;
    const st = stations[STATIONS + Math.floor(Math.random() * (stations.length - STATIONS))];
    if (!st.offline && st.state !== 'firing') damageStation(st, 9 + Math.random() * 5);
  }
  for (const st of stations) {
    if (!st.link) { st.linkT -= dt; if (st.linkT <= 0) { st.link = true; logLine('مرکز فرماندهی: ارتباط ' + st.name + ' دوباره برقرار شد', 'ai'); } }
    if (st.offline) {
      st.offT -= dt; if (st.damageLeft > 0) st.damageLeft = Math.max(0, st.damageLeft - dt);
      if (st.offT <= 0) { st.offline = false; st.damageLeft = 0; st.retractTarget = 0; st.lampMat.color.setHex(0x57e39b); logLine(st.name + ': تعمیر پایان یافت · خروج از تونل و بازگشت به شبکهٔ پدافند', 'ok'); }
    }
  }
}
function simulate(dt) {
  S.time += dt; simTime = S.time;
  layers(dt);
  for (let i = threats.length - 1; i >= 0; i--) {
    const th = threats[i];
    if (!th.alive) continue;
    tmpD.copy(th.target).sub(th.pos);
    const dist = tmpD.length();
    if (dist < 0.8) {
      if (th.inside) {
        S.leaked++; S.waveLeaked = (S.waveLeaked || 0) + 1; S.leakPenalty += 12;
        explode(th.target.clone(), true);
        spawnSmoke(th.target.clone(), 9, 3, false);
        logLine('نفوذ: ' + KIND_FA[th.kind] + ' به تأسیسات کوهستانی رسید · خسارت ثبت شد', 'bad');
        if (th.tgtKind === 'station') {
          let hitSt = null, hd = 1e9;
          for (const st of stations) { if (!st.range || !st.homePos) continue; const dd = th.target.distanceTo(st.homePos); if (dd < hd) { hd = dd; hitSt = st; } }
          if (hitSt && hd < 9) damageStation(hitSt, 14 + Math.random() * 10);
        }
      }
      th.alive = false; scene.remove(th.g); threats.splice(i, 1); continue;
    }
    tmpD.divideScalar(dist);
    if (th.kind === 'jet' && th.assigned && !th.inside) {
      const sw = Math.sin(S.time * 3.6 + th.wob) * 0.45;
      const ox = tmpD.x, oz = tmpD.z;
      tmpD.x = ox - oz * sw; tmpD.z = oz + ox * sw;
      tmpD.normalize();
    }
    if (th.kind === 'drone' && !th.inside) {
      const sw = Math.sin(S.time * 2.2 + th.wob) * 0.5;
      const ox = tmpD.x, oz = tmpD.z;
      tmpD.x = ox - oz * sw; tmpD.z = oz + ox * sw;
      tmpD.normalize();
    }
    th.pos.addScaledVector(tmpD, th.speed * dt * ((th.kind === 'jet' && th.assigned) ? 1.12 : 1));
    th.g.position.copy(th.pos);
    th.g.lookAt(th.target);
    const eM = Math.max(Math.abs(th.pos.x), Math.abs(th.pos.z));
    if (!th.inside && eM < MTN_E - 4) {
      th.inside = true;
      logLine('رادار کوهستان: ' + KIND_FA[th.kind] + ' از تاج کوهستان گذشت · هدف: ' + (th.tgtKind === 'station' ? 'ایستگاه لیزری کوهستان' : 'مرکز فرماندهی کوهستان'), 'radar');
      wallKill(th);
      continue;
    }
  }
  updateMissiles(dt);
  for (const st of stations) {
    if (st.homePos) {
      slideStation(st, dt);
      if (st.maintT > 0) st.maintT -= dt;
      if (!st.offline && !st.maintenance && st.state !== 'firing' && st.retract === 0 && st.maintT <= 0) {
        st.maintenance = true; st.retractTarget = 1; st.maintLeft = 8;
        st.lampMat.color.setHex(0xffb454);
        logLine(st.name + ': توقف برای تعمیر و نگهداری · ورود خودکار به تونل', 'ai');
      }
      if (st.maintenance) {
        st.maintLeft -= dt;
        if (st.maintLeft <= 0 || threats.some(t => t.alive && t.pos.distanceTo(st.headWorld) < 40)) {
          st.maintenance = false; st.retractTarget = 0; st.maintT = 60 + Math.random() * 90;
          logLine(st.name + ': پایان تعمیر · خروج از تونل و بازگشت به مقابله', 'ok');
        }
      }
    }
    if (st.state !== 'firing') { st.heat = Math.max(0, st.heat - dt * (st.coop > 0 ? 0.3 : 0.11)); }
    st.effQ = st.offline ? 0 : Math.max(0.2, st.quality * (1 - 0.55 * st.heat));
    if (st.coop > 0) { st.coop -= dt; if (st.coop <= 0) { st.coop = 0; st.state = 'idle'; st.lampMat.color.setHex(0x57e39b); } }
    if (st.offline || st.maintenance || st.retract > 0.02) continue;
    if (st.state === 'firing' && st.target) {
      const th = st.target;
      if (!th.alive || !threats.includes(th)) { releaseStation(st, 0x57e39b, 0); continue; }
      tmpD.copy(th.pos).sub(st.headWorld);
      const d = tmpD.length();
      if (d > rangeOf(st) + 2) {
        if (th.assigned === st) th.assigned = null;
        if (th.helpers) th.helpers = th.helpers.filter(h => h !== st);
        releaseStation(st, 0x57e39b, 0);
        continue;
      }
      st.beam.visible = true; st.glow.visible = true;
      sfx('laser');
      st.beam.position.copy(st.headWorld); st.glow.position.copy(st.headWorld);
      tmpD.normalize();
      st.beam.quaternion.setFromUnitVectors(up, tmpD);
      st.glow.quaternion.copy(st.beam.quaternion);
      st.beam.scale.set(1, d, 1); st.glow.scale.set(1, d, 1);
      st.heat = Math.min(1, st.heat + dt * (0.1 + (st.weather === 'dust' ? 0.05 : 0)));
      st.effQ = Math.max(0.2, st.quality * (1 - 0.55 * st.heat));
      st.killLeft -= dt * Math.max(0.35, 1 - 0.6 * st.heat);
      S.energy += 0.55 * dt;
      if (st.killLeft <= 0) {
        const helpers = (th.helpers || []).slice();
        const primary = th.assigned;
        explode(th.pos, true);
        if (primary && primary !== st && primary.target === th) releaseStation(primary, 0x57e39b, 0.6);
        for (const h of helpers) { if (h !== st && h.target === th) releaseStation(h, 0x57e39b, 0.6); }
        releaseStation(st, 0xffb454, 1.0);
        th.alive = false; scene.remove(th.g); threats.splice(threats.indexOf(th), 1);
        S.killed++;
        S.energy += 4;
        S.waveStationKills++; S.kStations++;
        logLine(st.name + (helpers.length ? ' با همکاری ' + helpers[0].name : '') + ': هدف منهدم شد', 'ok');
      }
    } else if (st.state === 'idle' && st.coop <= 0 && !st.offline && !st.maintenance && st.retract <= 0.02) {
      let best = null, bestD = rangeOf(st);
      for (const th of threats) {
        if (!th.alive || th.runner || th.assigned === st) continue;
        if (th.assigned && (th.kind === 'drone' || (th.helpers && th.helpers.length >= 1))) continue;
        if (th.helpers && th.helpers.includes(st)) continue;
        const d = th.pos.distanceTo(st.headWorld);
        const lim = rangeOf(st);
        if (d < lim && d < bestD) { bestD = d; best = th; }
      }
      if (best) {
        const isHelper = !!best.assigned;
        if (isHelper) best.helpers.push(st); else best.assigned = st;
        st.target = best; st.state = 'firing';
        st.killLeft = (0.16 / Math.max(0.5, st.effQ)) * (isHelper ? 1.5 : 1);
        if (!st.link) logLine(st.name + ': رهگیری در حالت خودکار (بدون مرکز)', 'ai');
        st.lampMat.color.setHex(0x5fd8ff);
        logLine('هوش مصنوعی: ' + st.name + (isHelper ? ' به عنوان پشتیبان به کمک آمد' : ' پیشنهاد شد') + (isHelper ? '' : ' (اطمینان ' + fa(Math.round(70 + st.quality * 25 + Math.random() * 5)) + '٪) · مرکز تایید کرد'), 'ai');
      }
    }
  }
  if (threats.length === 0) {
    if (S.wave > 0 && !S.waveReported && S.waveExpected > 0 && S.waveSpawned >= S.waveExpected) {
      S.waveReported = true;
      finishWave();
    }
    S.nextWaveIn -= dt;
    if (S.nextWaveIn <= 0) startWave();
  }
  S.readiness = Math.max(0, 100 - S.energy * 0.012 - S.leakPenalty);
}

let cineT = 0;
const _tmpA = new THREE.Vector3(), _tmpB = new THREE.Vector3();
function focusStation(st) {
  const m = Math.hypot(st.x, st.z) || 1;
  S.zoom = { t: 0, dur: 1.5, c0: camera.position.clone(), t0: controls.target.clone(),
    c1: new THREE.Vector3(st.x + st.x / m * 11, st.y + 7.5, st.z + st.z / m * 11),
    t1: new THREE.Vector3(st.x, st.y + 2.6, st.z) };
}
function updateCamera(dt) {
  if (S.autoShow) {
    S.autoT = (S.autoT || 0) + dt;
    // v125: start very high and descend slowly, full 360 spin inside the garrison, frontal shot of the HQ.
    // Attacks override the timeline and the camera stays on the explosion after the kill.
    if (S.autoTh2 && (!S.autoTh2.alive || !threats.includes(S.autoTh2))) {
      S.autoKill = { pos: S.autoTh2.pos.clone(), t: 0 };
      S.autoTh2 = null;
      S.autoCut = true;
    }
    if (S.autoKill) {
      const ksnap = !!S.autoCut;
      S.autoCut = false;
      S.autoKill.t += dt;
      const p = S.autoKill.pos;
      const k = Math.min(1, S.autoKill.t / 5.5);
      S.autoTA = (S.autoTA || 0) + dt * 0.08;
      const hgt = 66 - k * 30;
      _tmpB.copy(p);
      _tmpA.set(p.x + Math.cos(S.autoTA) * hgt * 0.18, p.y + hgt, p.z + Math.sin(S.autoTA) * hgt * 0.18);
      camera.position.lerp(_tmpA, ksnap ? 1 : Math.min(1, dt * 1.6));
      controls.target.lerp(_tmpB, ksnap ? 1 : Math.min(1, dt * 2.4));
      if (S.autoKill.t > 5.5) { S.autoKill = null; S.autoCut = true; }
      controls.update();
      return;
    }
    let hotTh = null;
    if (S.autoTh2 && S.autoTh2.alive && threats.includes(S.autoTh2)) hotTh = S.autoTh2;
    if (!hotTh) {
      let bd = 1e9;
      for (const th of threats) {
        if (!th.alive) continue;
        const d = th.pos.distanceTo(th.target);
        if (d < bd) { bd = d; hotTh = th; }
      }
      if (hotTh) { S.autoTh2 = hotTh; S.autoCut = true; S.autoT = 0; }
    }
    const snap = !!S.autoCut;
    S.autoCut = false;
    if (hotTh) {
      _tmpB.copy(hotTh.pos);
      _tmpB.lerp(hotTh.target, 0.25);
      S.autoTA = (S.autoTA || 0) + dt * 0.15;
      const dist = hotTh.pos.distanceTo(hotTh.target);
      const hgt = Math.max(40, Math.min(105, dist * 0.9 + 34));
      _tmpA.set(_tmpB.x + Math.cos(S.autoTA) * hgt * 0.12, _tmpB.y + hgt, _tmpB.z + Math.sin(S.autoTA) * hgt * 0.12);
      camera.position.lerp(_tmpA, snap ? 1 : Math.min(1, dt * 2.4));
      controls.target.lerp(_tmpB, snap ? 1 : Math.min(1, dt * 2.8));
    } else {
      S.autoSeqT = (S.autoSeqT || 0) + dt;
      const tt = S.autoSeqT % 44;
      let ph, lc;
      if (tt < 14) { ph = 'descend'; lc = tt; }
      else if (tt < 36) { ph = 'spin'; lc = tt - 14; }
      else { ph = 'front'; lc = tt - 36; }
      if (ph !== S.autoPh) { S.autoPh = ph; S.autoCutPh = true; }
      const sn = snap || S.autoCutPh;
      S.autoCutPh = false;
      if (ph === 'descend') {
        const k = lc / 14, e = k * k * (3 - 2 * k);
        const a = 0.5 + k * 0.8;
        _tmpA.set(Math.cos(a) * (185 - e * 101), 320 - e * 278, Math.sin(a) * (185 - e * 101));
        _tmpB.set(0, 8, 0);
      } else if (ph === 'spin') {
        const a = (lc / 22) * Math.PI * 2 + 1.3;
        _tmpA.set(Math.cos(a) * 84, 40, Math.sin(a) * 84);
        _tmpB.set(0, 8, 0);
      } else {
        const t = lc / 8;
        const cz = 32 - t * 11;
        _tmpA.set(0, heightAt(0, cz) + 4.2, cz);
        _tmpB.set(0, 8.5, 0);
      }
      camera.position.lerp(_tmpA, sn ? 1 : Math.min(1, dt * 2.0));
      controls.target.lerp(_tmpB, sn ? 1 : Math.min(1, dt * 2.4));
    }
    controls.update();
    return;
  }
  if (S.followThreat) {
    const th = S.followThreat;
    if (!th.alive || !threats.includes(th)) { S.followThreat = null; }
    else {
      tmpD.copy(th.target).sub(th.pos).normalize();
      _tmpA.copy(th.pos).addScaledVector(tmpD, -10).add(new THREE.Vector3(0, 4.5, 0));
      camera.position.lerp(_tmpA, Math.min(1, dt * 2.2));
      controls.target.lerp(th.pos, Math.min(1, dt * 3.2));
      controls.update();
      return;
    }
  }
  if (S.zoom) {
    const z = S.zoom; z.t += dt;
    let k = Math.min(1, z.t / z.dur); k = k * k * (3 - 2 * k);
    camera.position.lerpVectors(z.c0, z.c1, k);
    controls.target.lerpVectors(z.t0, z.t1, k);
    if (z.t >= z.dur) S.zoom = null;
  } else if (S.tour) {
    S.tourT = (S.tourT || 0) + dt;
    const st = stations[(S.tourI || 0) % STATIONS];
    const ang = S.tourT * 0.45;
    _tmpA.set(st.x + Math.cos(ang) * 15, st.y + 8 + Math.sin(ang * 2) * 1.5, st.z + Math.sin(ang) * 15);
    _tmpB.set(st.x, st.y + 2.6, st.z);
    camera.position.lerp(_tmpA, Math.min(1, dt * 1.6));
    controls.target.lerp(_tmpB, Math.min(1, dt * 2.5));
    if (S.tourT > 7) { S.tourT = 0; S.tourI = ((S.tourI || 0) + 1) % STATIONS; }
  } else if (S.cine) {
    cineT += dt * 0.18;
    const r = 47;
    camera.position.set(Math.cos(cineT) * r, 20 + Math.sin(cineT * 1.3) * 4, Math.sin(cineT) * r);
    controls.target.set(0, 6, 0);
  }
  controls.update();
}

const labelsEl = document.getElementById('labels');
const labelRank = (t) => {
  if (t.indexOf('مرکز فرماندهی اصلی') === 0) return 0;
  if (t.indexOf('مرکز کنترل') === 0 || t.indexOf('مرکز پشتیبانی') === 0 || t.indexOf('مرکز تحلیل') === 0) return 1;
  if (t.indexOf('کوه‌های مرزی') === 0) return 2;
  if (t.indexOf('ایستگاه') === 0) return 3;
  if (t.indexOf('تونل') === 0) return 5;
  return 4;
};
let labelIdx = 0;
for (const lm of landmarks) {
  const d = document.createElement('div');
  d.className = 'maplabel';
  d.textContent = lm.text;
  if (lm.color) { d.style.color = lm.color; d.style.borderColor = lm.color; }
  if (lm.small) { d.style.fontSize = '10px'; d.style.padding = '1px 6px'; }
  labelsEl.appendChild(d);
  lm.el = d;
  lm.pri = labelRank(lm.text);
  lm.idx = labelIdx++;
  lm.w = 0; lm.h = 0;
}
const projV = new THREE.Vector3();

const radar = document.getElementById('radar');
const rctx = radar.getContext('2d');
function drawRadar() {
  const RW = radar.width, RH = radar.height;
  const k = RW / 380;
  rctx.setTransform(1, 0, 0, 1, 0, 0);
  rctx.clearRect(0, 0, RW, RH);
  rctx.setTransform(k, 0, 0, k, 0, 0);
  rctx.direction = 'ltr';
  const W = 380, H = 380, cx = 190, cy = 190, R = 186;
  const sc = (R - 6) / 178;
  const px = x => cx + x * sc, py = z => cy + z * sc;
  rctx.save();
  rctx.beginPath(); rctx.arc(cx, cy, R, 0, Math.PI * 2); rctx.clip();
  const bg = rctx.createRadialGradient(cx, cy, 0, cx, cy, R);
  bg.addColorStop(0, 'rgba(11,34,44,.98)');
  bg.addColorStop(0.62, 'rgba(6,19,27,.98)');
  bg.addColorStop(1, 'rgba(3,9,13,.99)');
  rctx.fillStyle = bg; rctx.fillRect(0, 0, W, H);
  for (const km of [50, 100, 150]) {
    const rr = (km / KM_PER_UNIT) * sc;
    rctx.strokeStyle = 'rgba(110,190,220,.18)'; rctx.lineWidth = 0.9;
    rctx.beginPath(); rctx.arc(cx, cy, rr, 0, Math.PI * 2); rctx.stroke();
    rctx.fillStyle = 'rgba(150,212,235,.62)';
    rctx.font = '600 8.5px Tahoma'; rctx.textAlign = 'center'; rctx.textBaseline = 'bottom';
    rctx.fillText(km + ' km', cx, cy - rr - 3);
  }
  rctx.strokeStyle = 'rgba(110,190,220,.13)'; rctx.lineWidth = 0.9;
  rctx.beginPath(); rctx.moveTo(cx, cy - R); rctx.lineTo(cx, cy + R); rctx.moveTo(cx - R, cy); rctx.lineTo(cx + R, cy); rctx.stroke();
  rctx.strokeStyle = 'rgba(140,210,235,.38)'; rctx.lineWidth = 1;
  for (let b = 0; b < 360; b += 15) {
    const a = b * Math.PI / 180;
    const len = b % 45 === 0 ? 8 : 4;
    rctx.beginPath();
    rctx.moveTo(cx + Math.cos(a) * (R - len), cy + Math.sin(a) * (R - len));
    rctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    rctx.stroke();
  }
  rctx.font = '700 11px Tahoma'; rctx.fillStyle = 'rgba(196,228,242,.85)'; rctx.textAlign = 'center'; rctx.textBaseline = 'middle';
  rctx.fillText('شمال', cx, cy - R + 16);
  rctx.fillText('جنوب', cx, cy + R - 15);
  rctx.fillText('شرق', cx + R - 18, cy);
  rctx.fillText('غرب', cx - R + 18, cy);
  rctx.save();
  rctx.setLineDash([5, 4]);
  rctx.strokeStyle = 'rgba(160,220,255,.34)'; rctx.lineWidth = 1.1;
  rctx.strokeRect(px(-MTN_E), py(-MTN_E), 2 * MTN_E * sc, 2 * MTN_E * sc);
  rctx.restore();
  rctx.beginPath();
  for (let i = 0; i <= 180; i++) {
    const t = (i / 180) * Math.PI * 2, r = borderR(t);
    const x = px(Math.cos(t) * r), y = py(Math.sin(t) * r);
    if (i === 0) rctx.moveTo(x, y); else rctx.lineTo(x, y);
  }
  rctx.closePath();
  rctx.fillStyle = 'rgba(45,120,150,.10)'; rctx.fill();
  rctx.shadowColor = 'rgba(95,216,255,.65)'; rctx.shadowBlur = 5;
  rctx.strokeStyle = 'rgba(120,220,255,.88)'; rctx.lineWidth = 1.5; rctx.stroke();
  rctx.shadowBlur = 0;
  rctx.strokeStyle = 'rgba(95,216,255,.09)'; rctx.lineWidth = 0.8;
  for (const st of stations) { if (st.range) continue; rctx.beginPath(); rctx.moveTo(cx, cy); rctx.lineTo(px(st.x), py(st.z)); rctx.stroke(); }
  for (const st of stations) {
    if (st.beam.visible && st.target) {
      rctx.strokeStyle = 'rgba(127,233,255,.92)'; rctx.lineWidth = 1.5;
      rctx.shadowColor = 'rgba(127,233,255,.9)'; rctx.shadowBlur = 5;
      rctx.beginPath(); rctx.moveTo(px(st.x), py(st.z)); rctx.lineTo(px(st.target.pos.x), py(st.target.pos.z)); rctx.stroke();
      rctx.shadowBlur = 0;
    }
  }
  const pulse = 0.5 + 0.5 * Math.sin(S.time * 6);
  for (const th of threats) {
    if (!th.alive) continue;
    const x = px(th.pos.x), y = py(th.pos.z);
    let vx = 0, vy = 0;
    if (th.vel) { vx = th.vel.x; vy = th.vel.z; }
    else if (typeof th.vx === 'number') { vx = th.vx; vy = th.vz || 0; }
    const vl = Math.hypot(vx, vy);
    if (vl > 0.001) {
      const ux = vx / vl, uy = vy / vl;
      rctx.strokeStyle = 'rgba(255,95,109,.5)'; rctx.lineWidth = 1;
      rctx.beginPath(); rctx.moveTo(x, y); rctx.lineTo(x + ux * 12, y + uy * 12); rctx.stroke();
      rctx.fillStyle = '#ff5f6d';
      rctx.beginPath();
      rctx.moveTo(x + ux * 15, y + uy * 15);
      rctx.lineTo(x - ux * 4 + uy * 3.4, y - uy * 4 - ux * 3.4);
      rctx.lineTo(x - ux * 4 - uy * 3.4, y - uy * 4 + ux * 3.4);
      rctx.closePath(); rctx.fill();
    } else {
      rctx.fillStyle = '#ff5f6d';
      rctx.beginPath(); rctx.arc(x, y, 3, 0, Math.PI * 2); rctx.fill();
    }
    rctx.strokeStyle = 'rgba(255,95,109,' + (0.22 + 0.45 * pulse).toFixed(2) + ')'; rctx.lineWidth = 1;
    rctx.beginPath(); rctx.arc(x, y, 5.5 + pulse * 4, 0, Math.PI * 2); rctx.stroke();
  }
  for (const ms of missileSites) {
    const x = px(ms.x), y = py(ms.z);
    rctx.save(); rctx.translate(x, y); rctx.rotate(Math.PI / 4);
    rctx.fillStyle = ms.ready > 0 ? 'rgba(255,180,84,.45)' : '#ffb454';
    rctx.fillRect(-2.1, -2.1, 4.2, 4.2);
    rctx.restore();
  }
  for (const st of stations) {
    const x = px(st.x), y = py(st.z);
    const mt = !!st.range;
    rctx.fillStyle = st.offline ? '#ff4d5e' : st.state === 'firing' ? '#5fd8ff' : st.coop > 0 ? '#ffb454' : '#57e39b';
    rctx.beginPath(); rctx.arc(x, y, mt ? 1.9 : 3.0, 0, Math.PI * 2); rctx.fill();
    if (mt) {
      rctx.strokeStyle = 'rgba(87,227,155,.28)'; rctx.lineWidth = 0.8;
      rctx.beginPath(); rctx.arc(x, y, 4.2, 0, Math.PI * 2); rctx.stroke();
    }
    if (st.i === S.selected) {
      rctx.strokeStyle = '#ffffff'; rctx.lineWidth = 1.4;
      rctx.beginPath(); rctx.arc(x, y, 6.2, 0, Math.PI * 2); rctx.stroke();
    }
  }
  rctx.save(); rctx.translate(cx, cy);
  rctx.fillStyle = '#ffe6b0'; rctx.strokeStyle = 'rgba(199,164,94,.85)'; rctx.lineWidth = 1.2;
  rctx.beginPath(); rctx.moveTo(0, -6); rctx.lineTo(6, 0); rctx.lineTo(0, 6); rctx.lineTo(-6, 0); rctx.closePath(); rctx.fill(); rctx.stroke();
  rctx.restore();
  const sweep = (S.time * 0.9) % (Math.PI * 2);
  rctx.save(); rctx.translate(cx, cy); rctx.rotate(sweep);
  for (let j = 0; j < 14; j++) {
    const a0 = -j * 0.035, a1 = -(j + 1) * 0.035;
    rctx.fillStyle = 'rgba(110,220,255,' + (0.12 * (1 - j / 14)).toFixed(3) + ')';
    rctx.beginPath(); rctx.moveTo(0, 0); rctx.arc(0, 0, R, a0, a1, true); rctx.closePath(); rctx.fill();
  }
  rctx.strokeStyle = 'rgba(150,235,255,.85)'; rctx.lineWidth = 1.5;
  rctx.shadowColor = 'rgba(110,220,255,.8)'; rctx.shadowBlur = 6;
  rctx.beginPath(); rctx.moveTo(0, 0); rctx.lineTo(R, 0); rctx.stroke(); rctx.shadowBlur = 0;
  rctx.restore();
  rctx.strokeStyle = 'rgba(95,216,255,.5)'; rctx.lineWidth = 2.2;
  rctx.beginPath(); rctx.arc(cx, cy, R - 1.2, 0, Math.PI * 2); rctx.stroke();
  rctx.restore();
}

const $ = id => document.getElementById(id);
const startEl = $('start'), helpEl = $('help'), tipEl = $('tip'), dot = $('dot'), stateText = $('stateText');
const btnPause = $('btnPause');


const teleHist = { power: [], temp: [] };
function drawTelemetry(st) {
  const c = $('teleChart'); if (!c) return;
  const g = c.getContext('2d'), W = c.width, H = c.height;
  g.clearRect(0, 0, W, H);
  g.strokeStyle = 'rgba(170,178,172,.25)'; g.lineWidth = 1;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, i * H / 4); g.lineTo(W, i * H / 4); g.stroke(); }
  const draw = (arr, col, max) => {
    if (arr.length < 2) return;
    g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath();
    arr.forEach((v, i) => {
      const x = i / (arr.length - 1) * W, y = H - Math.min(1, v / max) * (H - 4) - 2;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    });
    g.stroke();
  };
  draw(teleHist.power, '#c7a45e', 1000);
  draw(teleHist.temp, '#9fc4d8', 85);
  g.font = '9px Tahoma'; g.fillStyle = '#c7a45e'; g.textAlign = 'right'; g.fillText('توان', W - 4, 10);
  g.fillStyle = '#9fc4d8'; g.fillText('دما', W - 34, 10);
}
const stRows = [];
function buildStationTable() {
  const tb = $('stTableBody'); if (!tb) return;
  stations.forEach((st, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td class="stnm">' + st.name + '</td><td class="ststate"></td><td class="num"></td><td class="num"></td><td class="num"></td>';
    tr.onclick = () => { S.selected = idx; if (!S.cine && !S.tour) focusStation(st); stRows.forEach(r => r.tr.classList.toggle('sel', r.st === st)); };
    tb.appendChild(tr);
    stRows.push({ st, tr, state: tr.children[1], pw: tr.children[2], q: tr.children[3], tmp: tr.children[4] });
  });
}
function stationStateText(st) {
  if (st.offline) return st.damageLeft > 0 ? 'تونل · تعمیر ' + fa(Math.ceil(st.damageLeft)) + ' ث' : 'خارج از مدار';
  if (st.maintenance) return 'تونل · نگهداری';
  if (st.state === 'firing') return st.link ? 'درگیر' : 'درگیر (خودکار)';
  if (st.coop > 0) return 'خنک‌سازی';
  return st.link ? 'آماده' : 'آماده (خودکار)';
}
function updateStationTable() {
  if (!stRows.length) return;
  for (const r of stRows) {
    const st = r.st;
    r.state.textContent = stationStateText(st);
    r.state.className = 'ststate ' + (st.offline ? 'bad' : st.maintenance ? 'warn' : st.state === 'firing' ? 'fire' : st.coop > 0 ? 'warn' : 'ok');
    r.pw.textContent = fa(Math.round(st.offline ? 0 : st.effQ * 1000));
    r.q.textContent = fa(Math.round(st.effQ * 100));
    r.tmp.textContent = fa(Math.round(28 + st.heat * 52));
  }
  if ($('sTableCount')) {
    const act = stations.filter(st => !st.offline && !st.maintenance).length;
    const tun = stations.filter(st => st.offline || st.maintenance || st.retract > 0.02).length;
    const fire = stations.filter(st => st.state === 'firing').length;
    $('sTableCount').textContent = 'فعال ' + fa(act) + ' · درگیر ' + fa(fire) + ' · در تونل ' + fa(tun);
  }
}
function renderTimeline() {
  const el = $('timeline'); if (!el) return;
  const list = timeline.slice(0, 40);
  el.innerHTML = list.length ? list.map(e => '<div class="tlev ' + (e.kind || '') + '"><span>' + simClock(e.t) + '</span><b>' + e.text + '</b></div>').join('') : '<div class="tlev muted2">هنوز رخدادی ثبت نشده است</div>';
  tlVer = -1;
}
function renderWaveSummary() {
  if (!$('wSumWave')) return;
  const w = S.lastWave;
  if (!w) {
    $('wSumWave').textContent = '—'; $('wSumDur').textContent = '—'; $('wSumLau').textContent = '—';
    $('wSumKill').textContent = '—'; $('wSumLeak').textContent = '—'; $('wSumRate').textContent = '—';
    return;
  }
  $('wSumWave').textContent = 'موج ' + fa(w.wave);
  $('wSumDur').textContent = fa(Math.round(w.dur)) + ' ثانیه';
  $('wSumLau').textContent = fa(w.launched) + ' هدف';
  $('wSumKill').textContent = 'لیزر ' + fa(w.kS) + ' · دیوار ' + fa(w.kW) + ' · موشک ' + fa(w.kM);
  $('wSumLeak').textContent = fa(w.leaked) + ' هدف';
  $('wSumRate').textContent = fa(w.rate) + '٪';
}
function updateTimeline() {
  if (tlVer !== 0) renderTimeline();
}
function updateUI() {
  $('sWave').textContent = fa(S.wave);
  $('sActive').textContent = fa(threats.filter(t => t.alive).length);
  if ($('radarCount')) $('radarCount').textContent = fa(threats.filter(t => t.alive).length) + ' هدف';
  $('sKilled').textContent = fa(S.killed);
  $('sLeaked').textContent = fa(S.leaked);
  $('sEnergy').textContent = fa(S.energy);
  $('sReady').textContent = fa(S.readiness) + '٪';
  if ($('sMissiles')) $('sMissiles').textContent = fa(S.missilesFired);
  const st = stations[S.selected];
  $('sStName').textContent = st.name;
  $('sStDist').textContent = fa1(Math.hypot(st.x, st.z)) + ' کیلومتر';
  $('sStWeather').textContent = WEATHER[st.weather].fa;
  $('sStQuality').textContent = fa(Math.round(st.effQ * 100)) + '٪';
  $('sStState').textContent = st.offline ? 'خارج از مدار' : st.state === 'firing' ? (st.link ? 'در حال رهگیری' : 'رهگیری خودکار') : st.coop > 0 ? 'خنک‌سازی' : st.link ? 'آماده' : 'آماده (خودکار)';
  const firing = stations.some(s => s.state === 'firing');
  dot.className = !S.running ? '' : S.paused ? 'off' : firing ? 'busy' : '';
  stateText.textContent = !S.running ? 'آماده' : S.paused ? 'متوقف' : firing ? 'در حال مقابله' : 'رصد';
  btnPause.textContent = S.paused ? 'ادامه' : 'توقف';
  if ($('sStPower')) {
    const pw = st.offline ? 0 : st.effQ * 1000;
    const tmp = 28 + st.heat * 52;
    $('sStPower').textContent = fa(Math.round(pw)) + ' kW';
    $('sStTemp').textContent = fa(Math.round(tmp)) + ' °C';
    $('sStRange').textContent = fa1(rangeOf(st) * KM_PER_UNIT) + ' km';
    $('sStTime').textContent = st.state === 'firing' ? fa1(Math.max(0.1, st.killLeft)) + ' s' : '—';
    teleHist.power.push(pw); teleHist.temp.push(tmp);
    if (teleHist.power.length > 48) { teleHist.power.shift(); teleHist.temp.shift(); }
    drawTelemetry(st);
  }
  updateStationTable();
  updateTimeline();
  if ($('pHudWave')) {
    $('pHudWave').textContent = fa(S.wave);
    $('pHudActive').textContent = fa(threats.filter(t => t.alive).length);
    $('pHudKilled').textContent = fa(S.killed);
    $('pHudLeaked').textContent = fa(S.leaked);
    $('pHudReady').textContent = fa(S.readiness) + '٪';
  }
}

$('btnStart').onclick = () => {
  startEl.classList.add('hidden');
  S.running = true;
  resetSim();
  startWave();
};
$('btnHelp').onclick = () => helpEl.classList.remove('hidden');
$('btnHelpClose').onclick = () => helpEl.classList.add('hidden');
btnPause.onclick = () => { if (S.running) S.paused = !S.paused; };
$('btnWave').onclick = () => { if (S.running) { S.nextWaveIn = 0; if (threats.length === 0) startWave(); } };
if ($('btnBroadcast')) $('btnBroadcast').onclick = () => broadcastStandby();
$('btnCine').onclick = () => {
  S.cine = !S.cine;
  $('btnCine').classList.toggle('primary', S.cine);
  if (!S.cine) { camera.position.set(-38, 62, 92); controls.target.set(0, 3, 0); }
};
const btnTour = document.createElement('button');
btnTour.className = 'btn'; btnTour.textContent = 'بازدید ایستگاه‌ها';
$('btnCine').insertAdjacentElement('afterend', btnTour);
btnTour.onclick = () => {
  S.tour = !S.tour; S.tourT = 0; S.zoom = null;
  if (S.tour) { S.cine = false; $('btnCine').classList.remove('primary'); S.tourI = S.selected != null ? S.selected : 0; }
  btnTour.classList.toggle('primary', S.tour);
};
$('btnReset').onclick = () => { S.tour = false; S.zoom = null; btnTour.classList.remove('primary'); resetSim(); };
attachSpecsUI(document);
const btnDrone = document.createElement('button');
btnDrone.className = 'btn'; btnDrone.textContent = 'پهپاد گشتی';
document.getElementById('dashTools').appendChild(btnDrone);
btnDrone.onclick = () => { drone.setOn(!drone.on); btnDrone.classList.toggle('primary', drone.on); };
const btnAnalysis = document.createElement('button');
btnAnalysis.className = 'btn'; btnAnalysis.textContent = 'لایه تحلیل';
document.getElementById('dashTools').appendChild(btnAnalysis);
const analysisInfo = document.createElement('div');
analysisInfo.className = 'dash-note';
analysisInfo.style.display = 'none';
analysisInfo.innerHTML = '<b style="color:#8fe8ff">لایه تحلیل پوشش</b><br>پوشش کوهستانی: ۴۰ ایستگاه × ۳۵ کیلومتر<br>پوشش مرکزی (پشتیبان): ۱۳ ایستگاه × ۱۸ کیلومتر<br>حمله‌ها فقط از پشت کوهستان می‌آیند و مرکز فرماندهی هدف نیست<br>ظرفیت ذخیره انرژی: ۱۲ مجتمع × ۴۰ مگاوات‌ساعت = ۴۸۰ مگاوات‌ساعت';
document.getElementById('dashTools').appendChild(analysisInfo);
btnAnalysis.onclick = () => {
  analysisLayer.group.visible = !analysisLayer.group.visible;
  btnAnalysis.classList.toggle('primary', analysisLayer.group.visible);
  analysisInfo.style.display = analysisLayer.group.visible ? 'block' : 'none';
};
const btnTech = document.createElement('button');
btnTech.className = 'btn'; btnTech.textContent = 'نمایش فنی';
document.getElementById('dashTools').appendChild(btnTech);
btnTech.onclick = () => {
  techGroup.visible = !techGroup.visible;
  btnTech.classList.toggle('primary', techGroup.visible);
};
let toastT = null;
function showToast(text) {
  const el = $('toast'); if (!el) return;
  el.textContent = text; el.classList.remove('hidden');
  if (toastT) clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.add('hidden'), 3400);
}
function manualInfo() {
  const el = $('mSelInfo'); if (!el) return;
  const cnt = $('mCount') ? (parseInt($('mCount').value) || 6) : 6;
  const kc = document.querySelector('.chip.kind.on');
  const k = kc ? kc.dataset.k : 'mix';
  el.textContent = 'انتخاب: ' + fa(cnt) + ' هدف · نوع ' + (k === 'mix' ? 'ترکیبی' : KIND_FA[k]);
}
let showLabels = true;
const btnLabels = document.createElement('button');
btnLabels.className = 'btn primary'; btnLabels.textContent = 'اسم‌ها: روشن';
document.getElementById('dashTools').appendChild(btnLabels);
btnLabels.onclick = () => {
  showLabels = !showLabels;
  btnLabels.textContent = showLabels ? 'اسم‌ها: روشن' : 'اسم‌ها: خاموش';
  btnLabels.classList.toggle('primary', showLabels);
};
const btnPresent = document.createElement('button');
btnPresent.className = 'btn'; btnPresent.textContent = 'حالت ارائه';
document.getElementById('dashTools').appendChild(btnPresent);
btnPresent.onclick = () => {
  const on = document.body.classList.toggle('present');
  btnPresent.textContent = on ? 'خروج از ارائه' : 'حالت ارائه';
};
const dashEl = $('dashboard'), dashBackdrop = $('dashBackdrop');
const setDash = on => {
  dashEl.classList.toggle('hidden', !on);
  dashBackdrop.classList.toggle('hidden', !on);
};
$('btnDash').onclick = () => setDash(true);
$('btnDashClose').onclick = () => setDash(false);
dashBackdrop.onclick = () => setDash(false);
addEventListener('keydown', e => { if (e.key === 'Escape') setDash(false); });
document.querySelectorAll('.dtab').forEach(tab => {
  tab.onclick = () => {
    document.querySelectorAll('.dtab').forEach(t => t.classList.toggle('on', t === tab));
    document.querySelectorAll('.dtab-panel').forEach(p => p.classList.toggle('on', p.dataset.panel === tab.dataset.tab));
  };
});
$('speed').oninput = e => { S.speed = parseFloat(e.target.value); $('speedVal').textContent = '×' + fa1(S.speed); };
$('count').oninput = e => { S.count = parseInt(e.target.value); $('countVal').textContent = fa(S.count); };
document.querySelectorAll('.chip[data-w]').forEach(c => c.onclick = () => { S.weatherMode = c.dataset.w; updateWeather(); });
document.querySelectorAll('.chip[data-t]').forEach(c => c.onclick = () => {
  S.todMode = c.dataset.t;
  if (c.dataset.t === 'day') S.todHour = 11.5;
  else if (c.dataset.t === 'sunset') S.todHour = 17.9;
  else if (c.dataset.t === 'night') S.todHour = 0.6;
  document.querySelectorAll('.chip[data-t]').forEach(x => x.classList.toggle('on', x === c));
});
function setTodChip(t) { document.querySelectorAll('.chip[data-t]').forEach(x => x.classList.toggle('on', x.dataset.t === t)); }
function applyScenario(name) {
  S.tour = false; S.zoom = null; S.cine = false;
  const spEl = $('speed'), ctEl = $('count');
  if (name === 'night') { S.weatherMode = 'clear'; S.todMode = 'night'; S.todHour = 0.6; spEl.value = '1.5'; S.speed = 1.5; ctEl.value = '8'; S.count = 8; }
  else if (name === 'storm') { S.weatherMode = 'dust'; S.todMode = 'day'; S.todHour = 16.5; spEl.value = '1.5'; S.speed = 1.5; ctEl.value = '10'; S.count = 10; }
  else if (name === 'heavy') { S.weatherMode = 'auto'; S.todMode = 'auto'; S.todHour = 18.5; spEl.value = '2'; S.speed = 2; ctEl.value = '16'; S.count = 16; }
  $('speedVal').textContent = '×' + fa1(S.speed);
  $('countVal').textContent = fa(S.count);
  updateWeather();
  setTodChip(name === 'night' ? 'night' : name === 'storm' ? 'day' : 'auto');
  document.querySelectorAll('.chip[data-s]').forEach(x => x.classList.toggle('on', x.dataset.s === name));
  startEl.classList.add('hidden');
  S.running = true; S.paused = false;
  S.waveKind = 'mix';
  resetSim();
  startWave();
  S.todMode = name === 'night' ? 'night' : name === 'storm' ? 'day' : 'auto';
}
document.querySelectorAll('.chip[data-s]').forEach(c => c.onclick = () => applyScenario(c.dataset.s));

function drawReportChart(rate) {
  const c = $('repChart'); if (!c) return;
  const g = c.getContext('2d');
  const W = c.width, H = c.height;
  g.clearRect(0, 0, W, H);
  const bars = [['ایستگاه لیزری', S.kStations, '#5fd8ff'], ['دیوار دفاعی', S.kWall, '#7fe9ff'], ['سایت موشکی', S.kMissiles, '#ffb454'], ['نفوذ', S.leaked, '#ff5f6d']];
  const max = Math.max(1, ...bars.map(b => b[1]));
  const bw = (W - 70) / bars.length;
  g.font = '13px Tahoma'; g.textAlign = 'center';
  bars.forEach((b, i) => {
    const h = (b[1] / max) * (H - 80);
    const x = 45 + i * bw + bw * 0.2, w = bw * 0.6;
    g.fillStyle = b[2];
    g.fillRect(x, H - 40 - h, w, h);
    g.fillStyle = '#cfe6fa';
    g.fillText(fa(b[1]), x + w / 2, H - 46 - h);
    g.fillText(b[0], x + w / 2, H - 18);
  });
  g.textAlign = 'right';
  g.fillStyle = '#8fb0cc';
  g.fillText('نرخ رهگیری ' + fa(rate) + '٪', W - 12, 22);
}
function openReport() {
  const tot = S.kStations + S.kWall + S.kMissiles;
  const rate = (tot + S.leaked) > 0 ? Math.round((tot / (tot + S.leaked)) * 100) : 100;
  if ($('repHead')) $('repHead').innerHTML =
    '<table class="engtbl">' +
    '<tr><th>عنوان پروژه</th><td>سامانهٔ لیزری همدوس ۱ مگاواتی</td><th>کد سند</th><td>CB-1MW-1405-001</td></tr>' +
    '<tr><th>نوع گزارش</th><td>جمع‌بندی شبیه‌سازی مقابله</td><th>تاریخ</th><td>۱ دی ۱۴۰۵ · بازبینی ۱٫۳</td></tr>' +
    '<tr><th>ایستگاه‌ها</th><td>۱۳ ایستگاه · فاصله ۲۰ km</td><th>توان هر ایستگاه</th><td>۱۰۰۰ kW (مفهومی)</td></tr>' +
    '<tr><th>برد درگیری</th><td>≈ ۱۷٫۷ km</td><th>وضعیت جوی</th><td>' + (S.weatherMode === 'auto' ? 'شش منطقه (خودکار)' : WEATHER[S.weatherMode].fa) + '</td></tr>' +
    '</table>';
  $('repStats').innerHTML =
    'موج‌ها: ' + fa(S.wave) + ' · اهداف مقابله‌شده: ' + fa(tot + S.leaked) + ' · باقی‌مانده: ' + fa(threats.filter(t => t.alive).length) + '<br>' +
    'انهدام با ایستگاه لیزری: ' + fa(S.kStations) + ' · با دیوار دفاعی: ' + fa(S.kWall) + ' · با موشک: ' + fa(S.kMissiles) + '<br>' +
    'نفوذکرده: ' + fa(S.leaked) + ' · نرخ رهگیری: ' + fa(rate) + '٪<br>' +
    'شلیک موشکی: ' + fa(S.missilesFired) + ' · انرژی مصرفی: ' + fa(S.energy) + ' واحد · آمادگی سامانه: ' + fa(S.readiness) + '٪<br>' +
    'انرژی به ازای هر هدف منهدم‌شده: ' + fa(tot > 0 ? S.energy / tot : 0) + ' واحد' +
    ((S.waveHistory && S.waveHistory.length > 1) ? '<br>تاریخچهٔ موج‌ها: ' + S.waveHistory.slice(0, 5).map(w => 'موج ' + fa(w.wave) + ': رهگیری ' + fa(w.rate) + '٪').join(' · ') : '');
  const weak = [];
  if (S.leaked > 0) weak.push('نفوذ به تأسیسات کوهستانی رخ داد؛ پوشش ایستگاه‌های کوهستان و رفع نقاط کور لازم است.');
  if (S.weatherMode === 'dust' || S.weatherMode === 'fog' || S.weatherMode === 'rain' || S.weatherMode === 'snow') weak.push('شرایط جوی کیفیت پرتو ایستگاه‌ها را کم کرد.');
  if (S.readiness < 80) weak.push('مصرف انرژی و خسارت واردشده آمادگی سامانه را کاهش داد.');
  $('repWeak').textContent = weak.length ? 'نقاط قابل بهبود: ' + weak.join(' ') : 'نقطه‌ضعف شاخصی ثبت نشد.';
  drawReportChart(rate);
  $('report').classList.remove('hidden');
}
if ($('btnReport')) $('btnReport').onclick = openReport;
if ($('btnRepClose')) $('btnRepClose').onclick = () => $('report').classList.add('hidden');
if ($('btnPrint')) $('btnPrint').onclick = () => window.print();

// ---------- سناریوی دستی، آسیب و تعمیر، گزارش پایان موج، جدول و خط زمان ----------
buildStationTable();
renderTimeline();
renderWaveSummary();
let mCountPrev = 6;
if ($('mCount')) $('mCount').oninput = e => { mCountPrev = parseInt(e.target.value) || 6; if ($('mCountVal')) $('mCountVal').textContent = fa(mCountPrev); manualInfo(); };
document.querySelectorAll('.chip.kind').forEach(c => c.onclick = () => {
  document.querySelectorAll('.chip.kind').forEach(x => x.classList.toggle('on', x === c));
  manualInfo();
});
manualInfo();
function runCustomWave() {
  const cnt = $('mCount') ? (parseInt($('mCount').value) || 6) : 6;
  const kc = document.querySelector('.chip.kind.on');
  S.tour = false; S.zoom = null; S.cine = false;
  if ($('btnCine')) $('btnCine').classList.remove('primary');
  S.running = true; S.paused = false;
  startEl.classList.add('hidden');
  resetSim();
  S.waveKind = kc ? kc.dataset.k : 'mix';
  S.count = cnt; if ($('count')) $('count').value = cnt; if ($('countVal')) $('countVal').textContent = fa(cnt);
  startWave();
  const label = S.waveKind === 'mix' ? 'ترکیبی (پهپاد، موشک، جت)' : KIND_FA[S.waveKind];
  logLine('سناریوی دستی: ' + fa(cnt) + ' هدف · نوع ' + label, 'ai');
  showToast('سناریوی دستی اجرا شد: ' + fa(cnt) + ' هدف · ' + label);
  if (typeof setDash === 'function') setDash(false);
}
if ($('btnCustom')) $('btnCustom').onclick = runCustomWave;
if ($('btnDamage')) $('btnDamage').onclick = () => {
  const st = stations[S.selected];
  if (!st || !st.homePos) { logLine('شبیه‌سازی آسیب: فقط ایستگاه‌های کوهستانی تونل پناه دارند', 'bad'); return; }
  if (!damageStation(st, 16 + Math.random() * 8)) logLine('شبیه‌سازی آسیب: ' + st.name + ' هم‌اکنون در حال تعمیر است', 'bad');
};
function openWaveReport() {
  const w = S.lastWave || { wave: S.wave, launched: S.waveSpawned, kS: S.waveStationKills, kW: S.waveWallKills, kM: S.waveMissileKills, leaked: S.waveLeaked || 0, rate: 0, dur: 0 };
  const tot = w.kS + w.kW + w.kM + w.leaked;
  const rate = S.lastWave ? w.rate : (tot > 0 ? Math.round(((w.kS + w.kW + w.kM) / tot) * 100) : 100);
  if ($('repHead')) $('repHead').innerHTML =
    '<table class="engtbl">' +
    '<tr><th>عنوان پروژه</th><td>سامانهٔ لیزری همدوس ۱ مگاواتی</td><th>کد سند</th><td>CB-1MW-1405-001</td></tr>' +
    '<tr><th>نوع گزارش</th><td>گزارش پایان موج ' + fa(w.wave) + '</td><th>وضعیت جوی</th><td>' + (S.weatherMode === 'auto' ? 'شش منطقه (خودکار)' : WEATHER[S.weatherMode].fa) + '</td></tr>' +
    '<tr><th>اهداف موج</th><td>' + fa(w.launched) + ' هدف</td><th>مدت موج</th><td>' + fa(Math.round(w.dur)) + ' ثانیه</td></tr>' +
    '<tr><th>نرخ رهگیری</th><td>' + fa(rate) + '٪</td><th>آمادگی سامانه</th><td>' + fa(S.readiness) + '٪</td></tr>' +
    '</table>';
  $('repStats').innerHTML =
    'انهدام با ایستگاه لیزری: ' + fa(w.kS) + ' · با دیوار دفاعی: ' + fa(w.kW) + ' · با موشک: ' + fa(w.kM) + '<br>' +
    'نفوذکرده: ' + fa(w.leaked) + ' · مجموع مقابله‌شده: ' + fa(tot) + ' · نرخ رهگیری: ' + fa(rate) + '٪<br>' +
    'شلیک موشکی (کل آزمون): ' + fa(S.missilesFired) + ' · انرژی مصرفی: ' + fa(S.energy) + ' · ایستگاه‌های آسیب‌دیده: ' + fa(S.damaged || 0);
  const weak = [];
  if (w.leaked > 0) weak.push('در این موج نفوذ به تأسیسات کوهستانی رخ داد؛ تقویت پوشش ایستگاه‌های کوهستان لازم است.');
  if (S.damaged > 0) weak.push('آسیب به ایستگاه‌ها ثبت شد و سامانهٔ تعمیر خودکار فعال شد.');
  if (S.readiness < 80) weak.push('آمادگی سامانه کاهش یافته است.');
  $('repWeak').textContent = weak.length ? 'نقاط قابل بهبود: ' + weak.join(' ') : 'نقطه‌ضعف شاخصی در این موج ثبت نشد.';
  drawReportChart(rate);
  $('report').classList.remove('hidden');
}
if ($('btnWaveReport')) $('btnWaveReport').onclick = openWaveReport;

raycaster = new THREE.Raycaster();
const stationMeshes = [];
for (const st of stations) st.group.traverse(o => { if (o.isMesh) { o.userData.station = st; stationMeshes.push(o); } });
canvas.addEventListener('pointerdown', e => {
  if (!S.running) return;
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(stationMeshes, false)[0];
  if (hit && hit.object.userData.station) {
    const st = hit.object.userData.station;
    S.selected = st.i;
    if (!S.cine && !S.tour && (S.zoomSt !== st.i || !S.zoom)) { S.zoomSt = st.i; focusStation(st); }
  }
});
canvas.addEventListener('pointermove', e => {
  if (!S.running) return;
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(stationMeshes, false)[0];
  if (hit && hit.object.userData.station) {
    const st = hit.object.userData.station;
    tipEl.classList.remove('hidden');
    tipEl.innerHTML = `<b>${st.name}</b><br>جوی: ${WEATHER[st.weather].fa} · کیفیت پرتو: ${fa(Math.round(st.quality * 100))}٪`;
    tipEl.style.left = Math.min(innerWidth - tipEl.offsetWidth - 10, e.clientX + 14) + 'px';
    tipEl.style.top = Math.max(10, e.clientY - 10) + 'px';
  } else tipEl.classList.add('hidden');
});

let uiTick = 0;
// ---------- v93: pro tools inside dashboard (sound, follow camera, system guide) ----------
(function proTools() {
  const css = document.createElement('style');
  css.textContent = '.pro-guide{position:fixed;inset:0;z-index:70;background:rgba(3,9,16,.78);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;direction:rtl}' +
    '.pro-guide.hidden{display:none}' +
    '.pro-guide-box{width:min(720px,92vw);max-height:86vh;overflow:auto;background:#0a1622;border:1px solid rgba(110,180,230,.35);border-radius:14px;padding:20px 22px;color:#d7ecfa;font-size:13px;line-height:1.9}' +
    '.pro-guide-box h2{font-size:16px;margin:0 0 10px;color:#9fe4ff}' +
    '.pro-guide-box h3{font-size:13px;margin:14px 0 4px;color:#ffd9a0}' +
    '.pro-guide-box button{margin-top:14px;background:#18364e;color:#eaf7ff;border:1px solid #5fd8ff;border-radius:8px;padding:8px 18px;cursor:pointer;font-family:inherit}';
  document.head.appendChild(css);
  const tools = document.getElementById('dashTools');
  const bSound = document.createElement('button'); bSound.textContent = 'صدا: روشن'; bSound.className = 'btn primary';
  const bFollow = document.createElement('button'); bFollow.textContent = 'دوربین تعقیب هدف'; bFollow.className = 'btn';
  const bGuide = document.createElement('button'); bGuide.textContent = 'راهنمای سامانه'; bGuide.className = 'btn';
  if (tools) tools.append(bSound, bFollow, bGuide); else document.body.append(bSound, bFollow, bGuide);
  if (window.__geoAudioCtl) window.__geoAudioCtl.setOn(true);
  bSound.onclick = () => { SFX_MUTED = !SFX_MUTED; bSound.textContent = SFX_MUTED ? 'صدا: خاموش' : 'صدا: روشن'; bSound.classList.toggle('primary', !SFX_MUTED); if (window.__geoAudioCtl) window.__geoAudioCtl.setOn(!SFX_MUTED); if (!SFX_MUTED) { audioCtx(); sfx('click'); } };
  bFollow.onclick = () => {
    if (S.followThreat) { S.followThreat = null; bFollow.classList.remove('primary'); bFollow.textContent = 'دوربین تعقیب هدف'; return; }
    const alive = threats.filter(t => t.alive); if (!alive.length) { bFollow.textContent = 'هدفی نیست'; setTimeout(() => { if (!S.followThreat) bFollow.textContent = 'دوربین تعقیب هدف'; }, 1500); return; }
    alive.sort((a, b) => a.pos.distanceTo(controls.target) - b.pos.distanceTo(controls.target));
    S.followThreat = alive[0]; S.tour = false; S.cine = false; S.zoom = null;
    bFollow.classList.add('primary'); bFollow.textContent = 'لغو تعقیب هدف';
  };
  const guide = document.createElement('div'); guide.className = 'pro-guide hidden';
  guide.innerHTML = '<div class="pro-guide-box"><h2>راهنمای سامانهٔ لیزری همدوس ۱ مگاواتی</h2>' +
    '<h3>ایستگاه لیزری کوهستان</h3>روی دامنه‌های چهار رشته‌کوه مرزی مستقر است و اهداف را در برد حدود ۱۷ کیلومتر رهگیری می‌کند. با تابش پیوسته گرم می‌شود و کیفیت پرتو کاهش می‌یابد؛ با توقف، خنک می‌شود.' +
    '<h3>دیوار دفاعی</h3>لایهٔ پشتیبان پیرامون تأسیسات مرکزی است و اهداف نفوذکرده را پیش از رسیدن به مرکز منهدم می‌کند.' +
    '<h3>سایت موشکی و سایت‌های پدافندی</h3>حلقهٔ دفاعی دوم در برابر اهداف نزدیک و اهداف کم‌ارتفاع.' +
    '<h3>مرکز فرماندهی اصلی و مراکز کنترل</h3>فرماندهی، کنترل آتش، رادار و پدافند، ارتباطات، پشتیبانی، اضطراری، تحلیل داده و سلاح لیزری. در قطع ارتباط، ایستگاه‌ها خودکار عمل می‌کنند.' +
    '<h3>تونل‌ها و ریل خودکار</h3>سامانه‌ها برای تعمیر و نگهداری یا در امان ماندن، خودکار به داخل تونل می‌روند و برمی‌گردند.' +
    '<h3>نیروگاه‌ها و ذخیرهٔ انرژی</h3>برق پایدار سامانه و ذخیره‌ساز کنار هر نیروگاه.' +
    '<h3>چرخهٔ شب و روز و وضعیت جوی</h3>مه، گرد و غبار، باران، برف و باد روی کیفیت پرتو اثر می‌گذارند.' +
    '<h3>راهنمای کلیدها</h3>چرخ ماوس: بزرگ‌نمایی · کشیدن با کلیک چپ: چرخش · کلیک روی ایستگاه: نمای نزدیک · دکمه‌های داشبورد مدیریتی › نمایش و ابزار: صدا، تعقیب هدف، راهنما.' +
    '<button id="proGuideClose">بستن</button></div>';
  document.body.appendChild(guide);
  bGuide.onclick = () => { guide.classList.remove('hidden'); sfx('click'); };
  guide.addEventListener('click', e => { if (e.target === guide || e.target.id === 'proGuideClose') guide.classList.add('hidden'); });
})();

(function videoRecorder() {
  const css = document.createElement('style');
  css.textContent = '@keyframes recPulse{0%,100%{opacity:1}50%{opacity:.55}}' +
    '.rec-on{background:#7a1c1c !important;border-color:#ff6b6b !important;color:#fff !important;animation:recPulse 1s infinite}' +
    '.rec-tip{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:80;background:rgba(8,20,32,.92);border:1px solid rgba(110,180,230,.4);color:#d7ecfa;padding:10px 16px;border-radius:10px;font-size:12px;display:none;max-width:88vw;text-align:center;direction:rtl}' +
    '.rec-tip.show{display:block}';
  document.head.appendChild(css);
  const tools = document.getElementById('dashTools');
  const bRec = document.createElement('button'); bRec.textContent = 'ضبط ویدیو'; bRec.className = 'btn';
  if (tools) tools.appendChild(bRec); else document.body.appendChild(bRec);
  const tip = document.createElement('div'); tip.className = 'rec-tip'; document.body.appendChild(tip);
  let rec = null, chunks = [], recStream = null, recTimer = null, recStart = 0, recEnd = 0, origRatio = 0, comp = null, compCtx = null, compStream = null, lblStyle = new WeakMap();
  // v128: draw the WebGL scene and the HTML name labels onto one 2D canvas at full canvas pixels.
  // Labels get bold text, a dark outline and a stronger background only in the video; the page stays the same.
  function parseCol(s) {
    const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/.exec(s || '');
    if (!m) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
  }
  function mixWhite(c, t) { return { r: Math.round(c.r + (255 - c.r) * t), g: Math.round(c.g + (255 - c.g) * t), b: Math.round(c.b + (255 - c.b) * t), a: c.a }; }
  function cssRgba(c) { return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + (Math.round(c.a * 100) / 100) + ')'; }
  function lblCss(el) {
    let c = lblStyle.get(el);
    if (c) return c;
    const cs = getComputedStyle(el);
    const bg = parseCol(cs.backgroundColor) || { r: 12, g: 15, b: 16, a: 0.72 };
    const bc = parseCol(cs.borderTopColor) || { r: 170, g: 178, b: 172, a: 0.22 };
    const col = parseCol(cs.color) || { r: 220, g: 223, b: 216, a: 1 };
    bg.a = Math.max(bg.a, 0.92);
    bc.a = Math.max(bc.a, 0.55);
    c = { bg: cssRgba(bg), bc: cssRgba(bc), bw: Math.max(parseFloat(cs.borderTopWidth) || 0, 1), br: parseFloat(cs.borderRadius) || 0,
      col: cssRgba(mixWhite(col, 0.35)), outline: 'rgba(0,0,0,.85)', weight: Math.max(700, parseFloat(cs.fontWeight) || 400),
      family: cs.fontFamily || 'sans-serif', px: parseFloat(cs.fontSize) || 8 };
    lblStyle.set(el, c);
    return c;
  }
  let compLast = 0;
  function drawComp() {
    if (!comp || !compCtx) return;
    try {
      const now = performance.now ? performance.now() : Date.now();
      if (compLast && now - compLast < 30) return;
      compLast = now;
      const cw = canvas.width, ch = canvas.height;
      if (!cw || !ch) return;
      if (comp.width !== cw || comp.height !== ch) { comp.width = cw; comp.height = ch; }
      const cx = compCtx;
      cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.globalAlpha = 1;
      cx.imageSmoothingEnabled = false;
      cx.drawImage(canvas, 0, 0, cw, ch);
      cx.imageSmoothingEnabled = true;
      if (!showLabels || !S.running) return;
      // Map CSS pixels to real canvas pixels (devicePixelRatio and boostRes included).
      const cr = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      const ox = (cr && cr.left) || 0, oy = (cr && cr.top) || 0;
      const vw = (cr && cr.width) || innerWidth || cw, vh = (cr && cr.height) || innerHeight || ch;
      const sx = cw / vw, sy = ch / vh;
      cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.miterLimit = 2;
      try { cx.fontKerning = 'normal'; cx.letterSpacing = '0px'; cx.wordSpacing = '0px'; } catch (e) {}
      try { cx.direction = 'rtl'; } catch (e) {}
      try { cx.textRendering = 'geometricPrecision'; } catch (e) {}
      for (const lm of landmarks) {
        const el = lm.el;
        if (!el || el.style.display === 'none') continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        const st = lblCss(el);
        const x = Math.round((r.left - ox) * sx), y = Math.round((r.top - oy) * sy);
        const w = Math.round(r.width * sx), h = Math.round(r.height * sy);
        cx.beginPath();
        if (cx.roundRect) cx.roundRect(x, y, w, h, st.br * sy); else cx.rect(x, y, w, h);
        cx.fillStyle = st.bg;
        cx.fill();
        if (st.bw > 0) { cx.lineWidth = Math.max(1.5, st.bw * sy); cx.strokeStyle = st.bc; cx.stroke(); }
        const fpx = st.px * sy;
        cx.font = st.weight + ' ' + fpx.toFixed(2) + 'px ' + st.family;
        const txt = el.textContent, tx = x + w / 2, ty = y + h / 2;
        cx.lineWidth = Math.max(1.5, fpx * 0.16);
        cx.strokeStyle = st.outline;
        cx.strokeText(txt, tx, ty);
        cx.fillStyle = st.col;
        cx.fillText(txt, tx, ty);
      }
    } catch (e) {}
  }
  function boostRes() {
    try {
      const longSide = Math.max(innerWidth, innerHeight);
      origRatio = renderer.getPixelRatio();
      const target = Math.min(3.25, Math.max(origRatio, 2560 / longSide));
      renderer.setPixelRatio(target); renderer.setSize(innerWidth, innerHeight);
      if (composer) { composer.setPixelRatio(target); composer.setSize(innerWidth, innerHeight); }
    } catch (e) { origRatio = 0; }
  }
  function restoreRes() {
    try {
      if (origRatio) {
        renderer.setPixelRatio(origRatio); renderer.setSize(innerWidth, innerHeight);
        if (composer) { composer.setPixelRatio(origRatio); composer.setSize(innerWidth, innerHeight); }
      }
    } catch (e) {}
    origRatio = 0;
  }
  function tipShow(t) { tip.textContent = t; tip.classList.add('show'); setTimeout(() => { if (tip.textContent === t) tip.classList.remove('show'); }, 4500); }
  function fmtTime(ms) { const sec = Math.floor(ms / 1000); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  function pickMimes(hasAudio) {
    // v128: High profile levels 5.1/5.0/4.2 first, so large boosted frames encode at full quality.
    const mp4A = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.640033,opus', 'video/mp4;codecs=avc1.640032,mp4a.40.2', 'video/mp4;codecs=avc1.640032,opus', 'video/mp4;codecs=avc1.64002A,mp4a.40.2', 'video/mp4;codecs=avc1.64002A,opus', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.640028,opus', 'video/mp4;codecs=avc1.4D4033,mp4a.40.2', 'video/mp4;codecs=avc1.4D4028,mp4a.40.2', 'video/mp4;codecs=avc1.4D401F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.42001E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2'];
    const mp4V = ['video/mp4;codecs=avc1.640033', 'video/mp4;codecs=avc1.640032', 'video/mp4;codecs=avc1.64002A', 'video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.4D4033', 'video/mp4;codecs=avc1.4D4028', 'video/mp4;codecs=avc1.4D401F', 'video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1.42001E', 'video/mp4;codecs=avc1'];
    const webm = hasAudio ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'] : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const list = (hasAudio ? mp4A.concat(mp4V) : mp4V).concat(['video/mp4'], webm);
    const out = [];
    for (const m of list) { try { if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) out.push(m); } catch (e) {} }
    return out;
  }
  function ebmlVint(u8, pos, isId) {
    if (pos >= u8.length) return null;
    const first = u8[pos];
    if (!first) return null;
    let len = 1, mask = 0x80;
    while (len <= 8 && !(first & mask)) { mask >>= 1; len++; }
    if (len > 8 || pos + len > u8.length) return null;
    if (isId) {
      let v = 0;
      for (let i = 0; i < len; i++) v = v * 256 + u8[pos + i];
      return { value: v, len: len, unknown: false };
    }
    let val = first & (mask - 1);
    let all = val === (mask - 1);
    for (let i = 1; i < len; i++) {
      const b = u8[pos + i];
      val = val * 256 + b;
      if (b !== 0xFF) all = false;
    }
    return { value: val, len: len, unknown: all };
  }
  function ebmlSize(n, fixedLen) {
    let len = fixedLen || 1;
    if (!fixedLen) { while (len < 8 && n >= Math.pow(2, 7 * len) - 1) len++; }
    const out = new Uint8Array(len);
    let v = n;
    for (let i = len - 1; i >= 0; i--) { out[i] = v % 256; v = Math.floor(v / 256); }
    out[0] |= (0x80 >> (len - 1));
    return out;
  }
  // Write the real duration into Segment/Info/Duration so players and Telegram show the full length.
  function fixWebmDuration(buf, durMs) {
    try {
      const u8 = new Uint8Array(buf);
      let top = 0, sid = null;
      while (top < u8.length) {
        const id = ebmlVint(u8, top, true);
        if (!id) break;
        const sz = ebmlVint(u8, top + id.len, false);
        if (!sz) break;
        if (id.value === 0x18538067) { sid = { pos: top, len: id.len }; break; }
        if (sz.unknown) break;
        top = top + id.len + sz.len + sz.value;
      }
      if (!sid) return buf;
      const ssz = ebmlVint(u8, sid.pos + sid.len, false);
      if (!ssz) return buf;
      const segSizePos = sid.pos + sid.len, segData = segSizePos + ssz.len;
      let p = segData, info = null;
      while (p < u8.length) {
        const id = ebmlVint(u8, p, true);
        if (!id) break;
        const sz = ebmlVint(u8, p + id.len, false);
        if (!sz) break;
        const ds = p + id.len + sz.len;
        if (id.value === 0x1549A966 && !sz.unknown) { info = { start: p, ds: ds, end: ds + sz.value }; break; }
        if (sz.unknown) break;
        p = ds + sz.value;
      }
      if (!info || info.end > u8.length) return buf;
      let tc = 1e6, durPos = -1, durSize = 0, q = info.ds;
      while (q < info.end) {
        const id = ebmlVint(u8, q, true);
        if (!id) break;
        const sz = ebmlVint(u8, q + id.len, false);
        if (!sz) break;
        const ds = q + id.len + sz.len, de = ds + sz.value;
        if (de > info.end) break;
        if (id.value === 0x2AD7B1) { let v = 0; for (let i = ds; i < de; i++) v = v * 256 + u8[i]; if (v > 0) tc = v; }
        if (id.value === 0x4489) { durPos = q; durSize = de - q; }
        q = de;
      }
      const newDur = new Uint8Array(11);
      newDur[0] = 0x44; newDur[1] = 0x89; newDur[2] = 0x88;
      new DataView(newDur.buffer).setFloat64(3, (durMs > 0 ? durMs : 1) * 1e6 / tc, false);
      const content = [];
      let q2 = info.ds;
      while (q2 < info.end) {
        if (q2 === durPos) { content.push(newDur); q2 += durSize; continue; }
        const id = ebmlVint(u8, q2, true);
        if (!id) break;
        const sz = ebmlVint(u8, q2 + id.len, false);
        if (!sz) break;
        const de = q2 + id.len + sz.len + sz.value;
        if (de > info.end) break;
        content.push(u8.subarray(q2, de));
        q2 = de;
      }
      if (durPos < 0) content.push(newDur);
      let clen = 0;
      for (const c of content) clen += c.length;
      const isz = ebmlSize(clen);
      const infoOut = new Uint8Array(4 + isz.length + clen);
      infoOut.set([0x15, 0x49, 0xA9, 0x66], 0);
      infoOut.set(isz, 4);
      let o = 4 + isz.length;
      for (const c of content) { infoOut.set(c, o); o += c.length; }
      const delta = infoOut.length - (info.end - info.start);
      const out = new Uint8Array(u8.length + delta);
      out.set(u8.subarray(0, info.start), 0);
      out.set(infoOut, info.start);
      out.set(u8.subarray(info.end), info.start + infoOut.length);
      if (!ssz.unknown) {
        const ns = ssz.value + delta;
        if (ns >= 0) { try { out.set(ebmlSize(ns, ssz.len), segSizePos); } catch (e) {} }
      }
      return out.buffer;
    } catch (e) { return buf; }
  }
  function mp4U32(u8, p) { return ((u8[p] << 24) >>> 0) + (u8[p + 1] << 16) + (u8[p + 2] << 8) + u8[p + 3]; }
  function mp4Kids(u8, start, end) {
    const out = [];
    let p = start;
    while (p + 8 <= end) {
      let size = mp4U32(u8, p), hl = 8;
      const type = String.fromCharCode(u8[p + 4], u8[p + 5], u8[p + 6], u8[p + 7]);
      if (size === 1) { if (p + 16 > end) break; size = mp4U32(u8, p + 8) * 4294967296 + mp4U32(u8, p + 12); hl = 16; }
      else if (size === 0) size = end - p;
      if (size < hl || p + size > end) break;
      out.push({ type: type, start: p, hl: hl, size: size, ds: p + hl, end: p + size });
      p += size;
    }
    return out;
  }
  // v127: Chrome MediaRecorder MP4 is fragmented and leaves mvhd/tkhd/mdhd/mehd duration wrong or empty.
  // Read real length from moof/tfdt/trun samples (fallback: wall clock) and write it into the header boxes.
  function fixMp4Duration(buf, durMs) {
    try {
      const u8 = new Uint8Array(buf), dv = new DataView(buf);
      const top = mp4Kids(u8, 0, u8.length);
      let moov = null;
      for (const b of top) if (b.type === 'moov') { moov = b; break; }
      if (!moov) return buf;
      let mvhd = null, mvex = null;
      const traks = [];
      for (const b of mp4Kids(u8, moov.ds, moov.end)) {
        if (b.type === 'mvhd') mvhd = b;
        else if (b.type === 'mvex') mvex = b;
        else if (b.type === 'trak') traks.push(b);
      }
      if (!mvhd) return buf;
      const mvV = u8[mvhd.ds];
      const movieTs = mp4U32(u8, mvhd.ds + (mvV === 1 ? 20 : 12)) || 1000;
      const movieDurPos = mvhd.ds + (mvV === 1 ? 24 : 16), movieDur64 = mvV === 1;
      const tracks = [];
      for (const tr of traks) {
        let tkhd = null, mdia = null;
        for (const k of mp4Kids(u8, tr.ds, tr.end)) { if (k.type === 'tkhd') tkhd = k; else if (k.type === 'mdia') mdia = k; }
        if (!tkhd) continue;
        const tV = u8[tkhd.ds];
        const tid = mp4U32(u8, tkhd.ds + (tV === 1 ? 20 : 12));
        const tkDurPos = tkhd.ds + (tV === 1 ? 28 : 20), tkDur64 = tV === 1;
        let mdhd = null;
        if (mdia) for (const k of mp4Kids(u8, mdia.ds, mdia.end)) if (k.type === 'mdhd') { mdhd = k; break; }
        let mdTs = 0, mdDurPos = -1, mdDur64 = false;
        if (mdhd) {
          const mV = u8[mdhd.ds];
          mdTs = mp4U32(u8, mdhd.ds + (mV === 1 ? 20 : 12));
          mdDurPos = mdhd.ds + (mV === 1 ? 24 : 16); mdDur64 = mV === 1;
        }
        tracks.push({ id: tid, tkDurPos: tkDurPos, tkDur64: tkDur64, mdTs: mdTs, mdDurPos: mdDurPos, mdDur64: mdDur64, fragEnd: 0, first: -1, lastEnd: 0 });
      }
      const byId = {};
      for (const t of tracks) byId[t.id] = t;
      for (const b of top) {
        if (b.type !== 'moof') continue;
        for (const traf of mp4Kids(u8, b.ds, b.end)) {
          if (traf.type !== 'traf') continue;
          const els = mp4Kids(u8, traf.ds, traf.end);
          let tfhd = null, tfdt = null;
          for (const e of els) { if (e.type === 'tfhd') tfhd = e; else if (e.type === 'tfdt') tfdt = e; }
          if (!tfhd) continue;
          const hf = mp4U32(u8, tfhd.ds) & 0xFFFFFF;
          const tr = byId[mp4U32(u8, tfhd.ds + 4)];
          if (!tr) continue;
          let q = tfhd.ds + 8, defDur = 0;
          if (hf & 0x1) q += 8;
          if (hf & 0x2) q += 4;
          if (hf & 0x8) { defDur = mp4U32(u8, q); }
          let startT = tr.lastEnd, hasTfdt = false;
          if (tfdt) {
            hasTfdt = true;
            startT = u8[tfdt.ds] === 1 ? mp4U32(u8, tfdt.ds + 4) * 4294967296 + mp4U32(u8, tfdt.ds + 8) : mp4U32(u8, tfdt.ds + 4);
          }
          let sum = 0;
          for (const e of els) {
            if (e.type !== 'trun') continue;
            const f = mp4U32(u8, e.ds) & 0xFFFFFF, n = mp4U32(u8, e.ds + 4);
            let r = e.ds + 8;
            if (f & 0x1) r += 4;
            if (f & 0x4) r += 4;
            let step = 0;
            if (f & 0x100) step += 4;
            if (f & 0x200) step += 4;
            if (f & 0x400) step += 4;
            if (f & 0x800) step += 4;
            if (f & 0x100) { for (let i = 0; i < n && r + 4 <= e.end; i++) { sum += mp4U32(u8, r); r += step; } }
            else sum += n * defDur;
          }
          if (tr.first < 0 && (hasTfdt || sum > 0)) tr.first = startT;
          const endT = startT + sum;
          tr.lastEnd = endT;
          if (endT > tr.fragEnd) tr.fragEnd = endT;
        }
      }
      const wallSec = Math.max(0, durMs || 0) / 1000;
      let maxSec = 0;
      for (const t of tracks) {
        let sec = 0;
        if (t.mdTs > 0 && t.fragEnd > 0) sec = Math.max(0, t.fragEnd - (t.first > 0 ? t.first : 0)) / t.mdTs;
        if (!(sec > 0)) sec = wallSec;
        t.sec = sec;
        if (sec > maxSec) maxSec = sec;
      }
      if (!(maxSec > 0)) return buf;
      const wDur = (pos, is64, val) => {
        val = Math.max(0, Math.round(val));
        if (is64) { dv.setUint32(pos, Math.floor(val / 4294967296), false); dv.setUint32(pos + 4, val >>> 0, false); }
        else dv.setUint32(pos, Math.min(val, 4294967295), false);
      };
      const movieDur = Math.round(maxSec * movieTs);
      for (const t of tracks) {
        wDur(t.tkDurPos, t.tkDur64, t.sec * movieTs);
        if (t.mdDurPos >= 0 && t.mdTs > 0) wDur(t.mdDurPos, t.mdDur64, t.sec * t.mdTs);
      }
      wDur(movieDurPos, movieDur64, movieDur);
      if (!mvex) return buf;
      let mehd = null;
      for (const k of mp4Kids(u8, mvex.ds, mvex.end)) if (k.type === 'mehd') { mehd = k; break; }
      if (mehd) {
        wDur(mehd.ds + 4, u8[mehd.ds] === 1, movieDur);
        return buf;
      }
      // No mehd: insert one at the end of mvex, grow mvex and moov, keep moof data offsets valid.
      const need64 = movieDur > 4294967295;
      const bl = need64 ? 20 : 16;
      const box = new Uint8Array(bl), bdv = new DataView(box.buffer);
      bdv.setUint32(0, bl, false);
      box[4] = 0x6d; box[5] = 0x65; box[6] = 0x68; box[7] = 0x64;
      bdv.setUint32(8, need64 ? 0x01000000 : 0, false);
      if (need64) { bdv.setUint32(12, Math.floor(movieDur / 4294967296), false); bdv.setUint32(16, movieDur >>> 0, false); }
      else bdv.setUint32(12, movieDur, false);
      const ins = mvex.end;
      const res = new Uint8Array(u8.length + bl);
      res.set(u8.subarray(0, ins), 0);
      res.set(box, ins);
      res.set(u8.subarray(ins), ins + bl);
      const rdv = new DataView(res.buffer);
      const setSz = (bx, ns) => {
        if (bx.hl === 16) { rdv.setUint32(bx.start + 8, Math.floor(ns / 4294967296), false); rdv.setUint32(bx.start + 12, ns >>> 0, false); }
        else rdv.setUint32(bx.start, ns, false);
      };
      setSz(mvex, mvex.size + bl);
      const newMoov = moov.size + bl;
      if (moov.hl !== 16 && newMoov > 4294967295) return buf;
      setSz(moov, newMoov);
      if (moov.start < ins) {
        for (const b of mp4Kids(new Uint8Array(res.buffer), 0, res.length)) {
          if (b.type !== 'moof' || b.start < ins) continue;
          for (const traf of mp4Kids(new Uint8Array(res.buffer), b.ds, b.end)) {
            if (traf.type !== 'traf') continue;
            for (const e of mp4Kids(new Uint8Array(res.buffer), traf.ds, traf.end)) {
              if (e.type !== 'tfhd') continue;
              const hf = rdv.getUint32(e.ds, false) & 0xFFFFFF;
              if (!(hf & 0x1)) continue;
              const p = e.ds + 8;
              const nv = rdv.getUint32(p, false) * 4294967296 + rdv.getUint32(p + 4, false) + bl;
              rdv.setUint32(p, Math.floor(nv / 4294967296), false); rdv.setUint32(p + 4, nv >>> 0, false);
            }
          }
        }
      }
      return res.buffer;
    } catch (e) { return buf; }
  }
  function getRecAudio() {
    try {
      const ac = audioCtx();
      if (!ac) return null;
      if (!window.__recDest) {
        window.__recDest = ac.createMediaStreamDestination();
        const pend = window.__audioTapPending || [];
        for (const n of pend) { try { n.connect(window.__recDest); } catch (e) {} }
        window.__audioTapPending = [];
      }
      return window.__recDest.stream;
    } catch (e) { return null; }
  }
  function startRec() {
    if (!window.MediaRecorder || !canvas.captureStream) { tipShow('مرورگر شما از ضبط ویدیو پشتیبانی نمی‌کند'); return; }
    try {
      audioCtx();
      boostRes();
      lblStyle = new WeakMap();
      compLast = 0;
      comp = document.createElement('canvas');
      comp.width = canvas.width || innerWidth; comp.height = canvas.height || innerHeight;
      compCtx = comp.getContext('2d');
      if (!compCtx || !comp.captureStream) throw new Error('2d capture failed');
      compStream = comp.captureStream(30);
      recStream = compStream;
      const au = getRecAudio();
      if (au) for (const tr of au.getAudioTracks()) recStream.addTrack(tr);
      // v128: higher bitrate for sharp text and detail; fall back to the old 24 Mbps if a value is rejected.
      let vbps = 40000000;
      if (comp.width * comp.height > 5000000) vbps = 32000000;
      if (navigator.deviceMemory && navigator.deviceMemory <= 3) vbps = Math.min(vbps, 28000000);
      const brList = [vbps, 32000000, 24000000, 0];
      const cands = pickMimes(recStream.getAudioTracks().length > 0);
      chunks = [];
      rec = null;
      mloop: for (const m of cands) {
        for (const b of brList) {
          try {
            rec = new MediaRecorder(recStream, b ? { mimeType: m, videoBitsPerSecond: b, audioBitsPerSecond: 192000 } : { mimeType: m, audioBitsPerSecond: 192000 });
            break mloop;
          } catch (e) { rec = null; }
        }
      }
      if (!rec) { try { rec = new MediaRecorder(recStream); } catch (e) { rec = null; } }
      if (!rec) throw new Error('MediaRecorder failed');
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = finishRec;
      rec.start(1000);
      recStart = Date.now();
      recEnd = 0;
      bRec.textContent = 'توقف ضبط ● ۰:۰۰';
      bRec.classList.add('rec-on');
      recTimer = setInterval(() => { bRec.textContent = 'توقف ضبط ● ' + fmtTime(Date.now() - recStart); }, 500);
      tipShow('ضبط ویدیو شروع شد');
    } catch (e) { comp = null; compCtx = null; compStream = null; restoreRes(); try { bRec.classList.remove('rec-on'); bRec.textContent = 'ضبط ویدیو'; } catch (e2) {} tipShow('ضبط ویدیو شروع نشد'); }
  }
  function stopRec() {
    try { if (recStart && !recEnd) recEnd = Date.now(); } catch (e) {}
    try { if (rec && rec.state !== 'inactive') rec.stop(); } catch (e) {}
    if (recTimer) { clearInterval(recTimer); recTimer = null; }
  }
  async function finishRec() {
    if (recTimer) { clearInterval(recTimer); recTimer = null; }
    bRec.classList.remove('rec-on'); bRec.textContent = 'ضبط ویدیو';
    try { if (recStream) recStream.getTracks().forEach(t => { if (t.kind === 'video') t.stop(); }); } catch (e) {}
    comp = null; compCtx = null; compStream = null;
    restoreRes();
    const durMs = Math.max(0, (recEnd || Date.now()) - recStart);
    recEnd = 0;
    const type = (rec && rec.mimeType) || 'video/webm';
    const baseType = type.split(';')[0] || 'video/webm';
    const ext = /mp4/i.test(type) ? 'mp4' : 'webm';
    let blob = new Blob(chunks, { type: baseType });
    chunks = [];
    if (!blob.size) { tipShow('چیزی ضبط نشد'); return; }
    if (ext === 'webm') {
      try {
        const fixed = fixWebmDuration(await blob.arrayBuffer(), durMs);
        blob = new Blob([fixed], { type: baseType });
      } catch (e) {}
    } else {
      try {
        const fixed = fixMp4Duration(await blob.arrayBuffer(), durMs);
        blob = new Blob([fixed], { type: baseType });
      } catch (e) {}
    }
    const mb = blob.size / 1048576;
    const infoTxt = ext + '، ' + (mb >= 0.05 ? fa1(mb) : fa2(mb)) + ' مگابایت';
    const d = new Date(), p2 = n => String(n).padStart(2, '0');
    const name = 'mw-laser-simulator-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds()) + '.' + ext;
    let file = null;
    try { file = new File([blob], name, { type: baseType }); } catch (e) { file = null; }
    const dl = () => {
      try {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = name; a.style.display = 'none';
        document.body.appendChild(a); a.click();
        setTimeout(() => { try { a.remove(); URL.revokeObjectURL(url); } catch (e) {} }, 5000);
        tipShow('ویدیو ذخیره شد: ' + infoTxt);
      } catch (e) { tipShow('ذخیرهٔ ویدیو انجام نشد'); }
    };
    if (file && navigator.canShare && navigator.share) {
      let can = false;
      try { can = navigator.canShare({ files: [file] }); } catch (e) {}
      if (can) {
        tipShow('ویدیو ضبط شد (' + infoTxt + ')؛ گزینهٔ گالری یا Photos را بزنید');
        navigator.share({ files: [file], title: name }).catch(() => dl());
        return;
      }
    }
    dl();
  }
  bRec.onclick = () => {
    try { sfx('click'); } catch (e) {}
    if (rec && rec.state === 'recording') stopRec(); else startRec();
  };
  window.__recStart = startRec;
  window.__recStop = stopRec;
  window.__recCompFrame = drawComp;
  window.__recIsOn = () => !!(rec && rec.state === 'recording');
})();

// v120: حالت نمایش خودکار؛ سیستم، صدا، پهپاد، دوربین و فیلم‌برداری همه خودکار
(function autoShow() {
  const tools = document.getElementById('dashTools');
  const btn = document.createElement('button');
  btn.className = 'btn'; btn.textContent = 'نمایش خودکار + فیلم';
  (tools || document.body).appendChild(btn);
  let timer = null, elapsed = 0;
  function stopShow(saveVideo) {
    S.autoShow = false; S.autoPhase = null; S.zoom = null; S.tour = false; S.cine = false; S.followThreat = null; S.autoTh2 = null; S.autoCut = false; S.autoPh = null; S.autoKill = null;
    try { controls.maxPolarAngle = 1.46; } catch (e) {}
    if (timer) { clearInterval(timer); timer = null; }
    btn.classList.remove('primary'); btn.textContent = 'نمایش خودکار + فیلم';
    if (saveVideo) { try { if (window.__recIsOn && window.__recIsOn()) window.__recStop(); } catch (e) {} }
    showToast('نمایش خودکار پایان یافت');
  }
  btn.onclick = () => {
    if (S.autoShow) { stopShow(true); return; }
    if (!S.running) document.getElementById('btnStart').click();
    resetSim();
    S.running = true; S.paused = false;
    S.zoom = null; S.tour = false; S.followThreat = null;
    S.autoShow = true; S.autoI = -1; S.autoPhase = null; S.autoT = 0; S.autoSide = 0; S.autoOA = 0; S.autoWA = 0; S.autoTA = 0; S.autoTh2 = null; S.autoCut = true; S.autoSeqT = 0; S.autoPh = null; S.autoCutPh = true; S.autoKill = null;
    try { controls.maxPolarAngle = 2.35; } catch (e) {}
    try { audioCtx(); } catch (e) {}
    try { drone.setOn(true); btnDrone.classList.add('primary'); } catch (e) {}
    showLabels = true; try { btnLabels.textContent = 'اسم‌ها: روشن'; btnLabels.classList.add('primary'); } catch (e) {}
    btn.classList.add('primary'); btn.textContent = 'توقف نمایش خودکار';
    setTimeout(() => { try { if (S.autoShow && window.__recStart && !(window.__recIsOn && window.__recIsOn())) window.__recStart(); } catch (e) {} }, 250);
    setTimeout(() => { try { playBroadcastVoice(); } catch (e) {} }, 1600);
    elapsed = 0;
    timer = setInterval(() => { elapsed += 1; if (elapsed >= 180) stopShow(true); }, 1000);
    showToast('نمایش خودکار شروع شد؛ دوربین از بالا و از روی زمین فیلم می‌گیرد');
  };
  window.__autoShowStop = () => { if (S.autoShow) stopShow(true); };
})();

function animate() {
  requestAnimationFrame(animate);
  const raw = Math.min(clock.getDelta(), 0.05);
  const dt = raw * (S.running && !S.paused ? S.speed : 0);
  if (S.running && !S.paused) simulate(dt);

  const t = clock.elapsedTime;
  if (S.wallFlash > 0) S.wallFlash = Math.max(0, S.wallFlash - raw * 2);
  if (wallLines) {
    wallLines.material.opacity = 0.16 + 0.06 * Math.sin(t * 2.2) + S.wallFlash * 0.38;
    wallMesh.material.opacity = 0.018 + 0.01 * Math.sin(t * 2.2 + 1) + S.wallFlash * 0.16;
  }
  if (mountainWall) {
    mountainWall.lines.material.opacity = 0.46 + 0.1 * Math.sin(t * 2.2 + 0.7) + S.wallFlash * 0.34;
    mountainWall.mesh.material.opacity = 0.06 + 0.025 * Math.sin(t * 2.2 + 1.7) + S.wallFlash * 0.16;
    for (const we of mountainWall.emitters) {
      const k = 0.6 + 0.4 * Math.sin(t * 3 + we.phase);
      we.tipMat.color.setRGB(0.3 + 0.4 * k, 0.75 + 0.2 * k, 1);
      we.linkMat.opacity = 0.45 + 0.4 * k;
    }
  }
  for (const we of wallEmitters) {
    const k = 0.6 + 0.4 * Math.sin(t * 3 + we.phase);
    we.tipMat.color.setRGB(0.3 + 0.4 * k, 0.75 + 0.2 * k, 1);
    we.linkMat.opacity = 0.3 + 0.35 * k;
  }
  S.dayT += raw;
  updateSky(raw);
  if (dust) {
    dust.rotation.y += raw * (S.weatherMode === 'wind' ? 0.02 : 0.006);
    dust.visible = S.weatherMode === 'dust' || S.weatherMode === 'wind' || S.weatherMode === 'auto';
    dust.material.opacity = S.weatherMode === 'dust' ? 0.6 : 0.3;
    dust.material.size = S.weatherMode === 'wind' ? 0.4 : 0.28;
  }
  if (rainSnow) {
    const mode = S.weatherMode;
    const showRS = (mode === 'rain' || mode === 'snow');
    rainSnow.visible = showRS;
    if (showRS) {
      rainSnow.material.color.setHex(mode === 'snow' ? 0xffffff : 0x9fc8ff);
      rainSnow.material.size = mode === 'snow' ? 0.36 : 0.26;
      const p2 = rainSnow.geometry.attributes.position;
      const speedY = mode === 'snow' ? 4.5 : 26;
      for (let i = 0; i < p2.count; i++) {
        let y = p2.getY(i) - speedY * raw;
        let x = p2.getX(i) + (mode === 'rain' ? 1.5 : 0.4) * raw;
        if (y < -1.5) y = 40 + Math.random() * 4;
        p2.setY(i, y); p2.setX(i, x);
      }
      p2.needsUpdate = true;
    }
  }
  for (const st of stations) st.dish.rotation.y += raw * 0.6;
  updateFx(raw);
  extraDef.update(raw, S.time);
  drone.update(raw, S.time);
  updateCamera(raw);
  if (S.running) drawRadar();
  // v118: چیدمان برچسب‌ها تا نام‌ها روی هم نیفتند و به هم نچسبند
  const lCand = [];
  for (const lm of landmarks) {
    projV.copy(lm.pos).project(camera);
    const vis = S.running && showLabels && projV.z < 1 && Math.abs(projV.x) < 1.05 && Math.abs(projV.y) < 1.05;
    if (!vis) { lm.el.style.display = 'none'; continue; }
    if (!lm.w) { lm.w = lm.el.offsetWidth || 60; lm.h = lm.el.offsetHeight || 14; }
    lCand.push({ lm, x: (projV.x * 0.5 + 0.5) * innerWidth, y: (-projV.y * 0.5 + 0.5) * innerHeight });
  }
  lCand.sort((a, b) => (a.lm.pri - b.lm.pri) || (a.lm.idx - b.lm.idx));
  const lPlaced = [];
  for (const c of lCand) {
    const lm = c.lm, w = lm.w, h = lm.h, pad = 2;
    const tries = [[0, 0], [0, -(h + pad)], [0, h + pad], [-(w / 2 + 5), 0], [w / 2 + 5, 0], [-(w / 2 + 5), -(h + pad)], [w / 2 + 5, h + pad]];
    let ok = false;
    for (const [ox, oy] of tries) {
      const x = c.x + ox, y = c.y + oy;
      if (x < w / 2 || x > innerWidth - w / 2 || y < h / 2 || y > innerHeight - h / 2) continue;
      const l = x - w / 2 - pad, r = x + w / 2 + pad, t = y - h / 2 - pad, bt = y + h / 2 + pad;
      let hit = false;
      for (const q of lPlaced) { if (l < q.r && r > q.l && t < q.b && bt > q.t) { hit = true; break; } }
      if (hit) continue;
      lPlaced.push({ l, r, t, b: bt });
      lm.el.style.display = 'block';
      lm.el.style.left = x + 'px';
      lm.el.style.top = y + 'px';
      ok = true;
      break;
    }
    if (!ok) lm.el.style.display = 'none';
  }
  uiTick += raw;
  updateTechTags();
  if (uiTick > 0.12) { uiTick = 0; updateUI(); updateMapInfo(); }
  cloudsGroup.rotation.y += raw * 0.004;
  if (composer) composer.render(); else renderer.render(scene, camera);
  if (window.__recCompFrame) window.__recCompFrame();
}

addEventListener('resize', () => {
  for (const lm of landmarks) { lm.w = 0; lm.h = 0; }
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if (composer) composer.setSize(innerWidth, innerHeight);
  renderer.setSize(innerWidth, innerHeight);
});

camera.position.set(-38, 62, 92);
updateUI();
drawRadar();
animate();
