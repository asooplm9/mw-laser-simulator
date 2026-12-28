// لایهٔ جغرافیای واقعی: پناهگاه و مرکز فرماندهی ایستگاه‌ها، صدای شبیه‌ساز و شهر واقعی قصر شیرین از دادهٔ OpenStreetMap
export function addGeography(THREE, scene, heightAt, borderR, landmarks) {
  const box = new THREE.BoxGeometry(1, 1, 1);
  const ST = 13;
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xb4bfb6 });

  // پناهگاه تونلی روی ریل
  {
    const rTun = t => borderR(t) - 7.4;
    const na = 160, pos = [], idx = [];
    for (let i = 0; i <= na; i++) {
      const t = i / na * Math.PI * 2, r = rTun(t);
      for (const dr of [-0.65, 0.65]) {
        const x = Math.cos(t) * (r + dr), z = Math.sin(t) * (r + dr);
        pos.push(x, heightAt(x, z) + 0.3, z);
      }
    }
    for (let i = 0; i < na; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bg.setIndex(idx); bg.computeVertexNormals();
    scene.add(new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: 0x3a4148, roughness: 0.9 })));
    for (const dr of [-0.36, 0.36]) {
      const rp = [];
      for (let i = 0; i <= 220; i++) {
        const t = i / 220 * Math.PI * 2, r = rTun(t) + dr;
        const x = Math.cos(t) * r, z = Math.sin(t) * r;
        rp.push(x, heightAt(x, z) + 0.42, z);
      }
      const rg = new THREE.BufferGeometry();
      rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
      scene.add(new THREE.Line(rg, new THREE.LineBasicMaterial({ color: 0xb8c6d4 })));
    }
    const conc = new THREE.MeshStandardMaterial({ color: 0x7c7f76, roughness: 0.8, metalness: 0.1 });
    const black = new THREE.MeshBasicMaterial({ color: 0x05080c });
    for (let i = 0; i < ST; i++) {
      const t = (i / ST) * Math.PI * 2, r = rTun(t);
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      const g = new THREE.Group();
      g.position.set(x, heightAt(x, z), z);
      const top = new THREE.Mesh(box, conc); top.scale.set(2.8, 0.35, 1.1); top.position.y = 1.75; g.add(top);
      for (const sx of [-1.25, 1.25]) { const s = new THREE.Mesh(box, conc); s.scale.set(0.35, 1.75, 1.1); s.position.set(sx, 0.87, 0); g.add(s); }
      const hole = new THREE.Mesh(box, black); hole.scale.set(2.1, 1.55, 0.9); hole.position.y = 0.85; g.add(hole);
      const lp = new THREE.Mesh(box, glowMat); lp.scale.set(0.7, 0.08, 0.12); lp.position.set(0, 1.78, 0.58); g.add(lp);
      g.rotation.y = -t + Math.PI / 2;
      scene.add(g);
    }
  }

  // مرکز فرماندهی کنار هر ایستگاه
  {
    const conc = new THREE.MeshStandardMaterial({ color: 0x8b8e85, roughness: 0.75, metalness: 0.15 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x55584f, roughness: 0.65, metalness: 0.3 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x232b2d, roughness: 0.25, metalness: 0.6, emissive: 0x06090a });
    const dishM = new THREE.MeshStandardMaterial({ color: 0xb9beb4, roughness: 0.45, metalness: 0.4, side: THREE.DoubleSide });
    for (let i = 0; i < ST; i++) {
      const t = (i / ST) * Math.PI * 2;
      const r = borderR(t) - 4.6;
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      const g = new THREE.Group();
      g.position.set(x, heightAt(x, z), z);
      const b1 = new THREE.Mesh(box, conc); b1.scale.set(3.2, 1.5, 2.4); b1.position.y = 0.75; g.add(b1);
      const b2 = new THREE.Mesh(box, dark); b2.scale.set(3.6, 0.25, 2.8); b2.position.y = 1.62; g.add(b2);
      const b3 = new THREE.Mesh(box, conc); b3.scale.set(1.5, 0.9, 1.3); b3.position.set(0.7, 2.15, 0); g.add(b3);
      const win = new THREE.Mesh(box, glass); win.scale.set(2.4, 0.45, 0.08); win.position.set(0, 0.95, 1.22); g.add(win);
      const strip = new THREE.Mesh(box, glowMat); strip.scale.set(2.6, 0.1, 0.12); strip.position.set(0, 1.46, 1.26); g.add(strip);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.6, 6), dark); mast.position.set(-1.1, 2.9, 0); g.add(mast);
      const dish = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 3), dishM); dish.position.set(-1.1, 4.0, 0.1); dish.rotation.x = -0.9; g.add(dish);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), glowMat); lamp.position.set(-1.1, 4.25, 0); g.add(lamp);
      g.rotation.y = -t + Math.PI / 2;
      scene.add(g);
    }
  }

  // صدا: باد، شلیک و انفجار (اختیاری با دکمه)
  const audio = { on: false, ctx: null, master: null, lastTop: '' };
  function initAudio() {
    if (audio.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ctx = new C();
    audio.ctx = ctx;
    const master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination); audio.master = master;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const wg = ctx.createGain(); wg.gain.value = 0.35;
    src.connect(lp); lp.connect(wg); wg.connect(master); src.start();
  }
  function boom(vol) {
    if (!audio.ctx || !audio.on) return;
    const ctx = audio.ctx, t = ctx.currentTime;
    const len = ctx.sampleRate * 1.1;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) { const x = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 2.2); }
    const s = ctx.createBufferSource(); s.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(40, t + 0.9);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol || 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    s.connect(lp); lp.connect(g); g.connect(audio.master); s.start();
  }
  function zap() {
    if (!audio.ctx || !audio.on) return;
    const ctx = audio.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(160, t + 0.3);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.03, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    o.connect(g); g.connect(audio.master); o.start(); o.stop(t + 0.33);
  }
  function whoosh() {
    if (!audio.ctx || !audio.on) return;
    const ctx = audio.ctx, t = ctx.currentTime;
    const len = ctx.sampleRate * 0.85;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) { const x = i / len; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * x); }
    const s = ctx.createBufferSource(); s.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(320, t); bp.frequency.exponentialRampToValueAtTime(1150, t + 0.55);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.12); g.gain.exponentialRampToValueAtTime(0.001, t + 0.84);
    s.connect(bp); bp.connect(g); g.connect(audio.master); s.start(); s.stop(t + 0.86);
  }
  function alarm() {
    if (!audio.ctx || !audio.on) return;
    const ctx = audio.ctx, t = ctx.currentTime;
    for (let k = 0; k < 2; k++) {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(540, t + k * 0.22); o.frequency.setValueAtTime(410, t + k * 0.22 + 0.12);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.001, t + k * 0.18); g.gain.exponentialRampToValueAtTime(0.045, t + k * 0.22 + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + k * 0.22 + 0.2);
      o.connect(g); g.connect(audio.master); o.start(t + k * 0.22); o.stop(t + k * 0.22 + 0.21);
    }
  }
  document.addEventListener('pointerdown', () => { if (audio.ctx && audio.on && audio.ctx.state === 'suspended') audio.ctx.resume(); }, true);
  const logEl = document.getElementById('logList');
  if (logEl) {
    new MutationObserver(() => {
      const top = (logEl.innerText.split('\n')[0] || '').trim();
      if (!top || top === audio.lastTop) return;
      audio.lastTop = top;
      if (top.includes('منهدم شد')) boom(top.includes('دیوار') ? 0.5 : 0.35);
      else if (top.includes('پیشنهاد شد') || top.includes('پشتیبان')) zap();
      else if (top.includes('شلیک')) whoosh();
      else if (top.includes('عبور کرد') || top.includes('نفوذ')) alarm();
    }).observe(logEl, { childList: true, subtree: true });
  }
  const actions = document.querySelector('.top-actions');
  if (actions) {
    const b = document.createElement('button');
    b.className = 'btn'; b.id = 'btnSound'; b.textContent = 'صدا: خاموش';
    b.onclick = () => {
      audio.on = !audio.on;
      if (audio.on) { initAudio(); if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume(); }
      b.textContent = audio.on ? 'صدا: روشن' : 'صدا: خاموش';
      if (audio.master) audio.master.gain.value = audio.on ? 0.6 : 0;
    };
    const pauseBtn = document.getElementById('btnPause');
    if (pauseBtn && pauseBtn.parentNode === actions) actions.insertBefore(b, pauseBtn.nextSibling);
    else actions.insertBefore(b, actions.children[1] || null);
  }
}

// ---------- شهر واقعی قصر شیرین از دادهٔ OpenStreetMap (city.json.gz) ----------
// چندضلعی‌ها، خیابان‌ها، درخت‌ها و بیشه‌ها از دادهٔ واقعی OSM می‌آیند.
// چون صحنه با مقیاس ۱ واحد = ۱٫۰۴ کیلومتر ساخته شده، نقشهٔ شهر برای دیده شدن افقی و ارتفاعی بزرگ‌نمایی می‌شود؛
// نسبت‌ها و جای‌گذاری نسبت به مرکز شهر واقعی است.
async function fetchCityData() {
  try {
    const res = await fetch(new URL('./city.json.gz', import.meta.url));
    if (!res.ok) throw new Error('city.json.gz: HTTP ' + res.status);
    const buf = await res.arrayBuffer();
    const head = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
    if (head[0] === 0x1f && head[1] === 0x8b) {
      if (typeof DecompressionStream !== 'undefined') {
        const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
        return JSON.parse(await new Response(stream).text());
      }
    } else {
      return JSON.parse(new TextDecoder().decode(buf));
    }
  } catch (err) { console.warn('city.json.gz خوانده نشد؛ تلاش با city.json:', err); }
  const res2 = await fetch(new URL('./city.json', import.meta.url));
  if (!res2.ok) throw new Error('city.json: HTTP ' + res2.status);
  return res2.json();
}

export async function addRealCity(THREE, scene, heightAt, opts) {
  const kmPerUnit = (opts && opts.kmPerUnit) || 1.04;
  const HX = 6;    // بزرگ‌نمایی افقی نقشهٔ شهر
  const VY = 60;   // بزرگ‌نمایی ارتفاع ساختمان‌ها
  const BF = 5;    // بزرگ‌نمایی ابعاد هر خانه دور مرکز خودش (تا از دور دیده شود)
  const RF = 6;    // پهنای خیابان‌ها
  const W = m => m / (1000 * kmPerUnit);      // متر واقعی → واحد صحنه
  const px = m => m * HX * W(1), pz = m => m * HX * W(1);
  const hy = h => h * VY * W(1);

  let data;
  try { data = await fetchCityData(); }
  catch (err) { console.warn('شهر واقعی بارگذاری نشد:', err); return null; }

  const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const out = { buildings: data.buildings.length, roads: data.roads.length, trees: 0, woods: data.woods.length };

  // --- ساختمان‌ها: دیوار و بام از روی چندضلعی واقعی ---
  {
    const pos = [], col = [];
    const wallC = new THREE.Color(0xc9b9a2), roofC = new THREE.Color(0xdccfb8);
    const tmpC = new THREE.Color();
    for (let bi = 0; bi < data.buildings.length; bi++) {
      const ring = data.buildings[bi][0], h = data.buildings[bi][1];
      const n = ring.length - 1;
      if (n < 3) continue;
      const wx = [], wz = [], wy = [];
      let cmx = 0, cmz = 0;
      for (let i = 0; i < n; i++) { cmx += ring[i][0]; cmz += ring[i][1]; }
      cmx /= n; cmz /= n;
      for (let i = 0; i < n; i++) {
        const x = px(cmx + (ring[i][0] - cmx) * BF), z = pz(cmz + (ring[i][1] - cmz) * BF);
        wx.push(x); wz.push(z); wy.push(heightAt(x, z));
      }
      const cx = px(cmx), cz = pz(cmz);
      const base = heightAt(cx, cz) - 0.1;
      const hw = Math.max(0.18, hy(h));
      const top = base + hw + 0.1;
      const tint = 0.82 + 0.26 * rnd(bi * 3.7 + 1);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const x0 = wx[i], z0 = wz[i], x1 = wx[j], z1 = wz[j];
        const b0 = Math.min(wy[i], wy[j], base);
        pos.push(x0, b0, z0, x1, b0, z1, x1, top, z1);
        pos.push(x0, b0, z0, x1, top, z1, x0, top, z0);
        const shade = (0.78 + 0.22 * Math.abs(rnd(bi * 7.1 + i * 2.3))) * tint;
        tmpC.copy(wallC).multiplyScalar(shade);
        for (let k = 0; k < 6; k++) col.push(tmpC.r, tmpC.g, tmpC.b);
      }
      // بام: طرف‌سازی از مرکز چندضلعی
      const rc = roofC.clone().multiplyScalar(tint);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        pos.push(cx, top, cz, wx[i], top, wz[i], wx[j], top, wz[j]);
        for (let k = 0; k < 3; k++) col.push(rc.r, rc.g, rc.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0.0, side: THREE.DoubleSide }));
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.name = 'osm-buildings';
    scene.add(mesh);
  }

  // --- خیابان‌ها: نوار روی زمین ---
  {
    const ROAD = {
      trunk: [0.085, 0x4a4a48], primary: [0.08, 0x51504d], secondary: [0.07, 0x595855], tertiary: [0.06, 0x615f5b],
      residential: [0.046, 0x6b6862], unclassified: [0.044, 0x6f6b64], service: [0.032, 0x777268], services: [0.032, 0x777268],
      track: [0.028, 0x7d7667], construction: [0.03, 0x726d63],
      footway: [0.02, 0x8d8779], path: [0.018, 0x8d8779], steps: [0.02, 0x8d8779], pedestrian: [0.03, 0x8a8478],
    };
    const pos = [], col = [];
    const c = new THREE.Color();
    for (const [type, pts] of data.roads) {
      const spec = ROAD[type]; if (!spec || pts.length < 2) continue;
      const half = spec[0] * RF / 2;
      c.setHex(spec[1]);
      const wx = [], wz = [], wy = [];
      for (const [mx, mz] of pts) { const x = px(mx), z = pz(mz); wx.push(x); wz.push(z); wy.push(heightAt(x, z) + 0.04); }
      const nx = [], nz = [];
      for (let i = 0; i < wx.length; i++) {
        const a = Math.max(0, i - 1), b = Math.min(wx.length - 1, i + 1);
        let dx = wx[b] - wx[a], dz = wz[b] - wz[a];
        const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
        nx.push(-dz); nz.push(dx);
      }
      for (let i = 0; i < wx.length - 1; i++) {
        const aL = [wx[i] - nx[i] * half, wy[i], wz[i] - nz[i] * half], aR = [wx[i] + nx[i] * half, wy[i], wz[i] + nz[i] * half];
        const bL = [wx[i + 1] - nx[i + 1] * half, wy[i + 1], wz[i + 1] - nz[i + 1] * half], bR = [wx[i + 1] + nx[i + 1] * half, wy[i + 1], wz[i + 1] + nz[i + 1] * half];
        pos.push(...aL, ...aR, ...bR, ...aL, ...bR, ...bL);
        for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    mesh.receiveShadow = true;
    mesh.name = 'osm-roads';
    scene.add(mesh);
  }

  // --- بیشه‌ها و پارک‌ها: لکهٔ سبز روی زمین + درخت‌های داخل آن ---
  const trees = data.trees.slice();
  {
    const pos = [], col = [];
    const c = new THREE.Color(), g1 = new THREE.Color(0x3f5732), g2 = new THREE.Color(0x4d6540);
    for (let wi = 0; wi < data.woods.length; wi++) {
      const ring = data.woods[wi];
      const n = ring.length - 1;
      if (n < 3) continue;
      let cx = 0, cz = 0;
      const wx = [], wz = [], wy = [];
      for (let i = 0; i < n; i++) { const x = px(ring[i][0]), z = pz(ring[i][1]); wx.push(x); wz.push(z); wy.push(heightAt(x, z) + 0.015); cx += x; cz += z; }
      cx /= n; cz /= n;
      const cy = heightAt(cx, cz) + 0.015;
      c.copy(g1).lerp(g2, rnd(wi * 5.3 + 2));
      // بام سبز: طرف‌سازی از مرکز
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        pos.push(cx, cy, cz, wx[i], wy[i], wz[i], wx[j], wy[j], wz[j]);
        for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
      }
      // درخت‌های پراکنده در بیشه (نسبت به مساحت واقعی چندضلعی)
      let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9, ar = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        ar += ring[i][0] * ring[j][1] - ring[j][0] * ring[i][1];
        minx = Math.min(minx, ring[i][0]); maxx = Math.max(maxx, ring[i][0]);
        minz = Math.min(minz, ring[i][1]); maxz = Math.max(maxz, ring[i][1]);
      }
      ar = Math.abs(ar) / 2;
      const want = Math.round(Math.max(3, Math.min(150, ar / 170)));
      const step = Math.sqrt((maxx - minx) * (maxz - minz) / want);
      let placed = 0;
      const inside = (mx, mz) => {
        let ins = false;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
          if ((zi > mz) !== (zj > mz) && mx < (xj - xi) * (mz - zi) / (zj - zi) + xi) ins = !ins;
        }
        return ins;
      };
      let k = 0;
      for (let mx = minx; mx < maxx && placed < 150; mx += step) for (let mz = minz; mz < maxz && placed < 150; mz += step) {
        k++;
        const tx = mx + (rnd(wi * 131 + k * 3.1) - 0.5) * step * 0.8, tz = mz + (rnd(wi * 197 + k * 5.7) - 0.5) * step * 0.8;
        if (!inside(tx, tz)) continue;
        trees.push([tx, tz]); placed++;
      }
    }
    if (pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.98, metalness: 0.0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
      mesh.receiveShadow = true;
      mesh.name = 'osm-woods';
      scene.add(mesh);
    }
  }

  // --- درخت‌ها: تنه و تاج واقعی سه‌بعدی ---
  {
    const N = trees.length;
    out.trees = N;
    if (N > 0) {
      const trunkG = new THREE.CylinderGeometry(0.011, 0.016, 1, 5);
      trunkG.translate(0, 0.5, 0);
      const crownG = new THREE.IcosahedronGeometry(1, 1);
      crownG.translate(0, 1, 0);
      const trunkM = new THREE.MeshStandardMaterial({ color: 0x5b4633, roughness: 0.95 });
      const crownM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, flatShading: true });
      const trunks = new THREE.InstancedMesh(trunkG, trunkM, N);
      const crowns = new THREE.InstancedMesh(crownG, crownM, N);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
      const tc = new THREE.Color();
      for (let i = 0; i < N; i++) {
        const x = px(trees[i][0]), z = pz(trees[i][1]);
        const y = heightAt(x, z);
        const s = (0.075 + rnd(i * 9.3 + 4) * 0.055) * 3.2;
        const th = 0.1 + s * 0.95;
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(i * 2.7) * 6.28);
        pv.set(x, y - 0.01, z); sv.set(1, th, 1); m4.compose(pv, q, sv); trunks.setMatrixAt(i, m4);
        pv.set(x, y + th * 0.82, z);
        sv.set(s * (0.85 + rnd(i * 4.1) * 0.35), s * (1.05 + rnd(i * 6.7) * 0.55), s * (0.85 + rnd(i * 8.3) * 0.35));
        m4.compose(pv, q, sv); crowns.setMatrixAt(i, m4);
        tc.setHex(0x44603a).lerp(new THREE.Color(0x31492b), rnd(i * 3.3 + 1));
        crowns.setColorAt(i, tc);
      }
      trunks.castShadow = true; trunks.receiveShadow = true; crowns.castShadow = true; crowns.receiveShadow = true;
      trunks.name = 'osm-tree-trunks'; crowns.name = 'osm-tree-crowns';
      scene.add(trunks, crowns);
    }
  }
  return out;
}
