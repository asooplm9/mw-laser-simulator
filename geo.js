// جغرافیای ایران و کشورهای همسایه: فقط افزوده، بدون تغییر دادن دیوار و بقیهٔ چیزها
export function addGeography(THREE, scene, heightAt, borderR, landmarks) {
  const V = (t, r, dy) => {
    const x = Math.cos(t) * r, z = Math.sin(t) * r;
    return new THREE.Vector3(x, heightAt(x, z) + (dy || 0), z);
  };

  // دریاها
  function sea(a0, a1, r0, r1, level, color) {
    const na = 34, nr = 10, pos = [], idx = [];
    for (let i = 0; i <= na; i++) {
      const t = a0 + (a1 - a0) * i / na;
      const rs = Math.max(r0, borderR(t) + 2);
      for (let j = 0; j <= nr; j++) {
        const r = rs + (r1 - rs) * j / nr;
        pos.push(Math.cos(t) * r, level, Math.sin(t) * r);
      }
    }
    for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) {
      const a = i * (nr + 1) + j, b = a + 1, c = a + nr + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.18, metalness: 0.45, transparent: true, opacity: 0.93 })));
  }
  const north = -Math.PI / 2;
  sea(north - 0.38, north + 0.5, 0, 84, 3.6, 0x1d6ea6);
  sea(1.05, 1.75, 0, 84, 3.1, 0x1b6798);
  sea(0.56, 1.05, 0, 86, 3.1, 0x1e74a8);

  // کویرهای داخل کشور
  function disc(t, r, rad, color) {
    const nr = 6, na = 30;
    const cx = Math.cos(t) * r, cz = Math.sin(t) * r;
    const pos = [], idx = [];
    for (let i = 0; i < na; i++) {
      const a = i / na * Math.PI * 2;
      for (let j = 0; j <= nr; j++) {
        const rr = rad * j / nr;
        const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
        pos.push(x, heightAt(x, z) + 0.16, z);
      }
    }
    for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) {
      const a = i * (nr + 1) + j, b = (i + 1) % na * (nr + 1) + j;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.96, metalness: 0.02 })));
  }
  disc(-1.1, 19, 7.5, 0xd8b06a);
  disc(0.72, 27, 8.5, 0xd3aa63);

  const box = new THREE.BoxGeometry(1, 1, 1);
  const ST = 13;
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x5fd8ff });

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
    const conc = new THREE.MeshStandardMaterial({ color: 0x7d8a98, roughness: 0.7, metalness: 0.2 });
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
    const conc = new THREE.MeshStandardMaterial({ color: 0x9aa8b8, roughness: 0.6, metalness: 0.3 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x55657a, roughness: 0.5, metalness: 0.5 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x2a4a66, roughness: 0.2, metalness: 0.7, emissive: 0x0e3246 });
    const dishM = new THREE.MeshStandardMaterial({ color: 0xd4e4f4, roughness: 0.3, metalness: 0.55, side: THREE.DoubleSide });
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

  // منابع برق و برج خنک‌کاری
  const steam = [];
  {
    const bodyM = new THREE.MeshStandardMaterial({ color: 0xb8c2cc, roughness: 0.6, metalness: 0.3 });
    const towerM = new THREE.MeshStandardMaterial({ color: 0xd4dbe2, roughness: 0.8 });
    const redM = new THREE.MeshStandardMaterial({ color: 0xc5534a, roughness: 0.6 });
    const puffG = new THREE.SphereGeometry(0.42, 8, 6);
    for (let i = 0; i < ST; i++) {
      const t = (i / ST) * Math.PI * 2 + 0.05;
      const r = borderR(t) - 9.6;
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      const y = heightAt(x, z);
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const hall = new THREE.Mesh(box, bodyM); hall.scale.set(1.9, 1.1, 1.4); hall.position.y = 0.55; g.add(hall);
      const strip = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: 0x6ef2a0 })); strip.scale.set(0.5, 0.16, 0.06); strip.position.set(0.5, 0.7, 0.72); g.add(strip);
      for (let k = 0; k < 2; k++) {
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 1.9 + k * 0.3, 10), towerM);
        tw.position.set(-0.5 + k * 1.0, 1.0 + k * 0.15, -0.85 - k * 0.3); g.add(tw);
      }
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 2.7, 6), redM); ch.position.set(1.15, 1.35, -0.6); g.add(ch);
      g.rotation.y = -t + Math.PI / 2;
      scene.add(g);
      for (let k = 0; k < 3; k++) {
        const pm = new THREE.MeshBasicMaterial({ color: 0xe8f1fa, transparent: true, opacity: 0.4, depthWrite: false });
        const pf = new THREE.Mesh(puffG, pm);
        scene.add(pf);
        steam.push({ pf, x, z, y: y + 2.1, ph: (i * 0.37 + k / 3) % 1 });
      }
    }
  }

  // جادهٔ حلقه‌ای، ماشین‌ها و آدم‌ها
  const cars = [], walkers = [];
  {
    const na = 140, pos = [], idx = [];
    for (let i = 0; i <= na; i++) {
      const t = i / na * Math.PI * 2, r = borderR(t) - 11.8;
      for (const dr of [-0.7, 0.7]) {
        const x = Math.cos(t) * (r + dr), z = Math.sin(t) * (r + dr);
        pos.push(x, heightAt(x, z) + 0.26, z);
      }
    }
    for (let i = 0; i < na; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2f343a, roughness: 0.9 })));
    const carCols = [0xd94c4c, 0xf0f0f0, 0x4c8fd9, 0xf0c34c, 0x3fbf7f];
    for (let i = 0; i < 30; i++) {
      const m = new THREE.MeshStandardMaterial({ color: carCols[i % carCols.length], roughness: 0.4, metalness: 0.4 });
      const g2 = new THREE.Group();
      const b = new THREE.Mesh(box, m); b.scale.set(0.62, 0.28, 0.34); b.position.y = 0.2; g2.add(b);
      const top = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: 0x22303c, roughness: 0.2, metalness: 0.6 })); top.scale.set(0.34, 0.2, 0.3); top.position.y = 0.42; g2.add(top);
      const lm = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: 0xfff2b0 })); lm.scale.set(0.08, 0.1, 0.26); lm.position.set(0.32, 0.22, 0); g2.add(lm);
      scene.add(g2);
      cars.push({ g: g2, t0: i / 30 * Math.PI * 2, dir: i % 2 ? 1 : -1, lane: i % 2 ? 0.34 : -0.34, sp: 0.09 + (i % 5) * 0.02 });
    }
    const pMats = [0xe8b48a, 0x7fb2e0, 0x8fd08f, 0xf0d07f];
    for (let i = 0; i < 24; i++) {
      const m = new THREE.MeshStandardMaterial({ color: pMats[i % pMats.length], roughness: 0.7 });
      const g2 = new THREE.Group();
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.5, 5), m); b.position.y = 0.25; g2.add(b);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), new THREE.MeshStandardMaterial({ color: 0xd9b08a, roughness: 0.7 })); h.position.y = 0.57; g2.add(h);
      scene.add(g2);
      walkers.push({ g: g2, t0: i / 24 * Math.PI * 2, r: 9.6 + (i % 4) * 0.9, sp: 0.04 + (i % 3) * 0.015, dir: i % 2 ? 1 : -1 });
    }
  }

  // کشورهای همسایه: زمین محو در محیط، کوه طبیعی، درخت، ساختمان
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const peakMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0.03, flatShading: true });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e6b45, roughness: 0.9 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x3f7d4c, roughness: 0.9 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4330, roughness: 0.95 });
  const bMats = [0xd9c7a3, 0xcdb894, 0xb9a98f, 0xe6dcc6].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8a5a44, roughness: 0.8 });
  const roofG = new THREE.ConeGeometry(0.85, 0.6, 4);
  const trunkG = new THREE.CylinderGeometry(0.12, 0.16, 0.7, 5);
  const leafG = new THREE.ConeGeometry(0.7, 1.9, 6);
  const leafG2 = new THREE.SphereGeometry(0.75, 7, 6);
  const seaRanges = [[north - 0.4, north + 0.52], [0.54, 1.76]];
  const inSea = t => seaRanges.some(([a, b]) => t > a && t < b);

  // کوه طبیعی: بدنهٔ ناهموار با قلهٔ برفی
  function makePeak(seed, rad, h) {
    const g = new THREE.ConeGeometry(rad, h, 12, 5);
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    const rock = new THREE.Color(0x6b6f75), dark = new THREE.Color(0x4c525c), snow = new THREE.Color(0xf0f6ff);
    for (let i = 0; i < p.count; i++) {
      const k = (p.getY(i) + h / 2) / h;
      const ang = Math.atan2(p.getZ(i), p.getX(i));
      const n = Math.sin(ang * 3 + seed) * 0.2 + Math.sin(ang * 5 + seed * 2.1) * 0.12 + Math.sin(ang * 2 + seed * 0.7) * 0.12;
      const rr = 1 + n * (1 - k * 0.55);
      p.setX(i, p.getX(i) * rr);
      p.setZ(i, p.getZ(i) * rr);
      const c = new THREE.Color();
      if (k > 0.6) c.copy(snow).lerp(rock, Math.max(0, (0.9 - k) / 0.3));
      else c.copy(rock).lerp(dark, 0.45 * (1 - k));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }

  function country(name, c, hw, landColor, opts, seed) {
    const na = 18, nr = 8, pos = [], col = [], idx = [];
    const rEdge = borderR(c) + 2.2;
    const rEnd = rEdge + 30;
    const cc = new THREE.Color(landColor), ccOut = new THREE.Color(0x26303f);
    for (let i = 0; i <= na; i++) {
      const u = i / na, t = c - hw + (2 * hw) * u;
      const r0 = borderR(t) + 2.2;
      const fadeT = Math.min(1, Math.min(u, 1 - u) * 6);
      for (let j = 0; j <= nr; j++) {
        const v = j / nr, r = r0 + (rEnd - r0) * v;
        const x = Math.cos(t) * r, z = Math.sin(t) * r;
        pos.push(x, heightAt(x, z) + 0.07, z);
        const a = Math.min(fadeT, Math.min(1, Math.min(v, 1 - v) * 5));
        const c2 = ccOut.clone().lerp(cc, a);
        col.push(c2.r, c2.g, c2.b, a);
      }
    }
    for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) {
      const a = i * (nr + 1) + j, b = a + 1, cc2 = a + nr + 1, d = cc2 + 1;
      idx.push(a, cc2, b, b, cc2, d);
    }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    gg.setIndex(idx); gg.computeVertexNormals();
    scene.add(new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.95, depthWrite: false })));

    const place = (t, r, obj) => {
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      obj.position.set(x, heightAt(x, z), z);
      scene.add(obj);
    };

    const nb = opts.city || 8;
    for (let i = 0; i < nb; i++) {
      const t = c + (rnd(seed + i * 3.1) - 0.5) * hw * 1.3;
      const r = borderR(t) + 8 + rnd(seed + i * 5.7) * 8;
      const w = 1.1 + rnd(seed + i) * 0.9, h = 1.2 + rnd(seed + i * 2.3) * 2.4;
      const g = new THREE.Group();
      const b = new THREE.Mesh(box, bMats[i % bMats.length]); b.scale.set(w, h, w); b.position.y = h / 2; g.add(b);
      const rf = new THREE.Mesh(roofG, roofMat); rf.scale.set(w, w * 0.8, w); rf.position.y = h + w * 0.28; rf.rotation.y = Math.PI / 4; g.add(rf);
      g.rotation.y = rnd(seed + i * 9) * 3;
      place(t, r, g);
    }

    const nt = opts.trees || 10;
    for (let i = 0; i < nt; i++) {
      const t = c + (rnd(seed + 40 + i * 2.9) - 0.5) * hw * 1.7;
      const r = borderR(t) + 5 + rnd(seed + 60 + i * 4.1) * 20;
      const g = new THREE.Group();
      const tr = new THREE.Mesh(trunkG, trunkMat); tr.position.y = 0.35; g.add(tr);
      const lf = new THREE.Mesh(i % 2 ? leafG : leafG2, i % 2 ? leafMat : leafMat2);
      lf.position.y = i % 2 ? 1.55 : 1.35; g.add(lf);
      const s = 0.8 + rnd(seed + 80 + i) * 0.7; g.scale.setScalar(s);
      place(t, r, g);
    }

    const nm = opts.mountains || 0;
    for (let i = 0; i < nm; i++) {
      const t = c + (rnd(seed + 100 + i * 3.7) - 0.5) * hw * 1.5;
      if (inSea(t)) continue;
      const r = borderR(t) + 18 + rnd(seed + 120 + i * 2.2) * 10;
      const h = 4 + rnd(seed + 140 + i) * 5.2, rad = 1.9 + rnd(seed + 160 + i) * 1.8;
      const pk = new THREE.Mesh(makePeak(seed + i * 2.3, rad, h), peakMat);
      pk.rotation.y = rnd(seed + 180 + i) * 3;
      place(t, r, pk);
      pk.position.y -= 0.4;
    }
  }

  country('ترکیه', -2.65, 0.24, 0x4d6b52, { city: 9, trees: 14, mountains: 6 }, 11);
  country('ارمنستان', -2.24, 0.13, 0x5a7060, { city: 5, trees: 6, mountains: 5 }, 23);
  country('آذربایجان', -1.95, 0.16, 0x58735a, { city: 8, trees: 9, mountains: 4 }, 37);
  country('ترکمنستان', -0.62, 0.26, 0xb9a477, { city: 8, trees: 5, mountains: 2 }, 41);
  country('افغانستان', -0.08, 0.3, 0x9c8f78, { city: 7, trees: 4, mountains: 8 }, 53);
  country('پاکستان', 0.4, 0.14, 0x8d8a70, { city: 7, trees: 7, mountains: 6 }, 67);
  country('عراق', 3.05, 0.32, 0xb29f78, { city: 10, trees: 10, mountains: 4 }, 71);
  country('کویت و عربستان', 1.95, 0.15, 0xcbb07c, { city: 7, trees: 3, mountains: 0 }, 83);

  // برچسب کشورهای همسایه و جاهای مهم
  const L = [
    [V(-1.45, 74, 8), 'دریای خزر (شمال)', '#9fe8ff'],
    [V(1.38, 74, 8), 'خلیج فارس (جنوب)', '#9fe8ff'],
    [V(0.8, 76, 8), 'دریای عمان (جنوب شرق)', '#9fe8ff'],
    [V(-1.1, 19, 4), 'دشت کویر', '#ffe0a3'],
    [V(0.72, 27, 4), 'کویر لوت', '#ffe0a3'],
    [V(3.0, 62, 8), 'کشور عراق', '#ffcf8a'],
    [V(-2.62, 62, 8), 'کشور ترکیه', '#ffcf8a'],
    [V(-2.24, 60, 8), 'ارمنستان', '#ffcf8a'],
    [V(-1.95, 60, 8), 'آذربایجان', '#ffcf8a'],
    [V(-0.65, 62, 8), 'ترکمنستان', '#ffcf8a'],
    [V(-0.08, 64, 8), 'افغانستان', '#ffcf8a'],
    [V(0.4, 60, 8), 'پاکستان', '#ffcf8a'],
    [V(1.95, 62, 8), 'کویت و عربستان', '#ffcf8a'],
  ];
  for (const [pos, text, color] of L) landmarks.push({ pos, text, color });

  // سایه برای همهٔ اجسام صحنه
  scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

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
    const len = ctx.sampleRate * 0.7;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) { const x = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 2.2); }
    const s = ctx.createBufferSource(); s.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(45, t + 0.6);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol || 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    s.connect(lp); lp.connect(g); g.connect(audio.master); s.start();
  }
  function zap() {
    if (!audio.ctx || !audio.on) return;
    const ctx = audio.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(180, t + 0.22);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    o.connect(g); g.connect(audio.master); o.start(); o.stop(t + 0.25);
  }
  function whoosh() {
    if (!audio.ctx || !audio.on) return;
    const ctx = audio.ctx, t = ctx.currentTime;
    const len = ctx.sampleRate * 0.65;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) { const x = i / len; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * x); }
    const s = ctx.createBufferSource(); s.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(1900, t + 0.45);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.08); g.gain.exponentialRampToValueAtTime(0.001, t + 0.64);
    s.connect(bp); bp.connect(g); g.connect(audio.master); s.start(); s.stop(t + 0.66);
  }
  function alarm() {
    if (!audio.ctx || !audio.on) return;
    const ctx = audio.ctx, t = ctx.currentTime;
    for (let k = 0; k < 2; k++) {
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(880, t + k * 0.18); o.frequency.setValueAtTime(660, t + k * 0.18 + 0.09);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.001, t + k * 0.18); g.gain.exponentialRampToValueAtTime(0.07, t + k * 0.18 + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + k * 0.18 + 0.16);
      o.connect(g); g.connect(audio.master); o.start(t + k * 0.18); o.stop(t + k * 0.18 + 0.17);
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
    b.className = 'btn'; b.textContent = 'صدا: خاموش';
    b.onclick = () => {
      audio.on = !audio.on;
      if (audio.on) { initAudio(); if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume(); }
      b.textContent = audio.on ? 'صدا: روشن' : 'صدا: خاموش';
      if (audio.master) audio.master.gain.value = audio.on ? 0.6 : 0;
    };
    actions.insertBefore(b, actions.children[1] || null);
  }

  // حرکت بخار، ماشین‌ها و آدم‌ها
  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    const tt = now / 1000;
    for (const s of steam) {
      const k = (tt * 0.55 + s.ph) % 1;
      s.pf.position.set(s.x + Math.sin(tt + s.ph * 12) * 0.25 * k, s.y + k * 3.2, s.z + k * 0.4);
      s.pf.scale.setScalar(0.5 + k * 2.2);
      s.pf.material.opacity = (1 - k) * 0.45;
    }
    for (const c of cars) {
      c.t0 += c.dir * c.sp * dt;
      const t = c.t0, r = borderR(t) - 11.8 + c.lane;
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      c.g.position.set(x, heightAt(x, z) + 0.22, z);
      c.g.rotation.y = -t + (c.dir > 0 ? 0 : Math.PI);
    }
    for (const w of walkers) {
      w.t0 += w.dir * w.sp * dt;
      const t = w.t0;
      const x = Math.cos(t) * w.r, z = Math.sin(t) * w.r;
      w.g.position.set(x, heightAt(x, z) + Math.abs(Math.sin(tt * 6 + w.r)) * 0.06, z);
    }
  }
  requestAnimationFrame(tick);
}
