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
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.18, metalness: 0.45, transparent: true, opacity: 0.93 }));
    scene.add(m);
    return m;
  }
  const north = -Math.PI / 2;
  sea(north - 0.38, north + 0.5, 0, 84, 3.6, 0x1d6ea6);   // دریای خزر
  sea(1.05, 1.75, 0, 84, 3.1, 0x1b6798);                  // خلیج فارس
  sea(0.56, 1.05, 0, 86, 3.1, 0x1e74a8);                  // دریای عمان

  // کویرهای داخل کشور
  function disc(t, r, rad, color, nr, na) {
    nr = nr || 6; na = na || 30;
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
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.96, metalness: 0.02 }));
    scene.add(m);
    return m;
  }
  disc(-1.1, 19, 7.5, 0xd8b06a);   // دشت کویر
  disc(0.72, 27, 8.5, 0xd3aa63);   // کویر لوت

  // مرکز فرماندهی کنار هر ایستگاه
  {
    const conc = new THREE.MeshStandardMaterial({ color: 0x9aa8b8, roughness: 0.6, metalness: 0.3 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x55657a, roughness: 0.5, metalness: 0.5 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x2a4a66, roughness: 0.2, metalness: 0.7, emissive: 0x0e3246 });
    const glow = new THREE.MeshBasicMaterial({ color: 0x5fd8ff });
    const dishM = new THREE.MeshStandardMaterial({ color: 0xd4e4f4, roughness: 0.3, metalness: 0.55, side: THREE.DoubleSide });
    const box = new THREE.BoxGeometry(1, 1, 1);
    const ST = 13;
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
      const strip = new THREE.Mesh(box, glow); strip.scale.set(2.6, 0.1, 0.12); strip.position.set(0, 1.46, 1.26); g.add(strip);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.6, 6), dark); mast.position.set(-1.1, 2.9, 0); g.add(mast);
      const dish = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 3), dishM); dish.position.set(-1.1, 4.0, 0.1); dish.rotation.x = -0.9; g.add(dish);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), glow); lamp.position.set(-1.1, 4.25, 0); g.add(lamp);
      g.rotation.y = -t + Math.PI / 2;
      scene.add(g);
    }
  }

  // کشورهای همسایه: زمین، کوه، درخت، ساختمان
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6a6f78, roughness: 0.95 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xeef5ff, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e6b45, roughness: 0.9 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x3f7d4c, roughness: 0.9 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4330, roughness: 0.95 });
  const bMats = [0xd9c7a3, 0xcdb894, 0xb9a98f, 0xe6dcc6].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8a5a44, roughness: 0.8 });
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  const roofG = new THREE.ConeGeometry(0.85, 0.6, 4);
  const peakG = new THREE.ConeGeometry(1, 1, 8);
  const capG = new THREE.ConeGeometry(0.42, 0.3, 8);
  const trunkG = new THREE.CylinderGeometry(0.12, 0.16, 0.7, 5);
  const leafG = new THREE.ConeGeometry(0.7, 1.9, 6);
  const leafG2 = new THREE.SphereGeometry(0.75, 7, 6);

  const seaRanges = [[north - 0.4, north + 0.52], [0.54, 1.76]];
  const inSea = t => seaRanges.some(([a, b]) => t > a && t < b);

  function country(name, c, hw, landColor, opts, seed) {
    const na = 16, nr = 7, pos = [], idx = [];
    const rStart = borderR(c) + 2.6, rEnd = rStart + 30;
    for (let i = 0; i <= na; i++) {
      const t = c - hw + (2 * hw) * i / na;
      const r0 = borderR(t) + 2.6;
      for (let j = 0; j <= nr; j++) {
        const r = r0 + (rEnd - r0) * j / nr;
        const x = Math.cos(t) * r, z = Math.sin(t) * r;
        pos.push(x, heightAt(x, z) + 0.2, z);
      }
    }
    for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) {
      const a = i * (nr + 1) + j, b = a + 1, cc = a + nr + 1, d = cc + 1;
      idx.push(a, cc, b, b, cc, d);
    }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gg.setIndex(idx); gg.computeVertexNormals();
    scene.add(new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ color: landColor, roughness: 0.95 })));

    const place = (t, r, obj) => {
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      obj.position.set(x, heightAt(x, z) + (obj.userData.lift || 0), z);
      scene.add(obj);
    };

    const nb = opts.city || 8;
    for (let i = 0; i < nb; i++) {
      const t = c + (rnd(seed + i * 3.1) - 0.5) * hw * 1.3;
      const r = borderR(t) + 8 + rnd(seed + i * 5.7) * 8;
      const w = 1.1 + rnd(seed + i) * 0.9, h = 1.2 + rnd(seed + i * 2.3) * 2.4;
      const g = new THREE.Group();
      const b = new THREE.Mesh(boxG, bMats[i % bMats.length]); b.scale.set(w, h, w); b.position.y = h / 2; g.add(b);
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
      const h = 4 + rnd(seed + 140 + i) * 4.5, rad = 1.8 + rnd(seed + 160 + i) * 1.6;
      const g = new THREE.Group();
      const pk = new THREE.Mesh(peakG, rockMat); pk.scale.set(rad, h, rad); pk.position.y = h / 2; g.add(pk);
      if (h > 6) { const cp = new THREE.Mesh(capG, snowMat); cp.scale.set(rad, h, rad); cp.position.y = h * 0.86; g.add(cp); }
      g.rotation.y = rnd(seed + 180 + i) * 3;
      place(t, r, g);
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
}
