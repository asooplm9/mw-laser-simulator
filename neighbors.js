// کشورهای همسایه: شهرها، خانه‌ها، خیابان‌ها، جنگل‌ها و نام کشورها در چهار طرف مربع مرزی
export function addNeighbors(THREE, scene, heightAt, landmarks) {
  const E = 150;
  const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  const sides = [
    { ux: 0, uz: -1, labels: [{ t: 'ترکیه', a: -95 }, { t: 'ارمنستان', a: 0 }, { t: 'آذربایجان', a: 95 }], color: '#e6d7b0', forest: 0x2f4a2c, houses: [0xc9b08a, 0xb89d78, 0xd2bd9a] },
    { ux: 0, uz: 1, labels: [{ t: 'عربستان', a: -100 }, { t: 'کویت', a: -35 }, { t: 'امارات', a: 35 }, { t: 'عمان', a: 100 }], color: '#9fd6e8', forest: 0x3d5533, houses: [0xc4ad88, 0xb59a74, 0xcdb692] },
    { ux: -1, uz: 0, labels: [{ t: 'سوریه', a: -105 }, { t: 'عراق', a: 0 }, { t: 'اردن', a: 105 }], color: '#e6d7b0', forest: 0x3f5a34, houses: [0xc6b08c, 0xb79c77, 0xd0bb98] },
    { ux: 1, uz: 0, labels: [{ t: 'ترکمنستان', a: -95 }, { t: 'افغانستان', a: 0 }, { t: 'پاکستان', a: 95 }], color: '#cfe8c0', forest: 0x445c38, houses: [0xc2b294, 0xb3a182, 0xcbbda0] },
  ];
  for (const s of sides) { s.tx = -s.uz; s.tz = s.ux; }

  const pt = (s, along, d) => ({ x: s.ux * (E + d) + s.tx * along, z: s.uz * (E + d) + s.tz * along });
  const hAt = (x, z) => heightAt(x, z);

  const houses = [], trees = [], roadLines = [];

  // نوار خیابان روی زمین
  function ribbon(pts, width, color) {
    if (pts.length < 2) return;
    const pos = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b.x - a.x, dz = b.z - a.z;
      const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const nx = -dz * width * 0.5, nz = dx * width * 0.5;
      const p = pts[i];
      pos.push(p.x + nx, hAt(p.x + nx, p.z + nz) + 0.07, p.z + nz, p.x - nx, hAt(p.x - nx, p.z - nz) + 0.07, p.z - nz);
    }
    const idx = [];
    for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.96, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }));
    m.receiveShadow = true;
    scene.add(m);
  }

  // ---------- ساخت شهرها و خیابان‌ها و خانه‌ها ----------
  sides.forEach((s, si) => {
    const towns = [];
    const townAlong = [-108, -36, 38, 108];
    townAlong.forEach((baseA, ti) => {
      const seed = si * 100 + ti * 17 + 3;
      const along0 = baseA + (rnd(seed) - 0.5) * 16;
      const R = 4.2 + rnd(seed + 1) * 3.4;
      const d0 = 11 + rnd(seed + 2) * 14;
      const streetsT = [-R * 0.55, 0, R * 0.55];
      const streetsN = [-R * 0.5, R * 0.5];
      for (const o of streetsT) {
        const pts = [];
        for (let k = -R; k <= R + 0.01; k += R / 3) { const p = pt(s, along0 + k, d0 + o); pts.push(p); }
        ribbon(pts, 0.34, 0x6f685c);
      }
      for (const o of streetsN) {
        const pts = [];
        for (let k = -R; k <= R + 0.01; k += R / 3) { const p = pt(s, along0 + o, d0 + k); pts.push(p); }
        ribbon(pts, 0.32, 0x6f685c);
      }
      roadLines.push({ s, along: along0, d: d0 });

      let hi = 0;
      for (let a = -R; a <= R; a += 1.15) {
        for (let dd = -R; dd <= R; dd += 1.15) {
          const j1 = (rnd(seed + hi * 3.1) - 0.5) * 0.35, j2 = (rnd(seed + hi * 5.3 + 9) - 0.5) * 0.35;
          const aa = a + j1, ddd = dd + j2;
          hi++;
          if (Math.hypot(aa, ddd) > R) continue;
          if (streetsT.some(o => Math.abs(ddd - o) < 0.32) || streetsN.some(o => Math.abs(aa - o) < 0.3)) continue;
          if (rnd(seed + hi * 7.7 + 2) < 0.18) {
            trees.push({ ...pt(s, along0 + aa, d0 + ddd), s: 0.55 + rnd(seed + hi) * 0.35, c: s.forest });
            continue;
          }
          const w = 0.42 + rnd(seed + hi * 2.3) * 0.3;
          const dp = 0.42 + rnd(seed + hi * 4.1) * 0.3;
          const hh = 0.26 + rnd(seed + hi * 6.3) * 0.3;
          const p = pt(s, along0 + aa, d0 + ddd);
          const baseC = s.houses[Math.floor(rnd(seed + hi * 8.9) * s.houses.length)];
          houses.push({ x: p.x, z: p.z, w, h: hh, d: dp, rot: rnd(seed + hi * 9.7) < 0.5 ? 0 : Math.PI / 2, c: baseC, shade: 0.82 + rnd(seed + hi * 11.3) * 0.3 });
        }
      }
      towns.push({ along: along0, d: d0, R });
    });

    const mainD = 23;
    const pts = [];
    for (let a = -146; a <= 146; a += 4) pts.push(pt(s, a, mainD + 2.6 * Math.sin(a * 0.038 + si * 1.7)));
    ribbon(pts, 0.52, 0x645d52);
    for (const t of towns) {
      const rd = mainD + 2.6 * Math.sin(t.along * 0.038 + si * 1.7);
      const sp = [];
      for (let k = 0; k <= 4; k++) sp.push(pt(s, t.along, t.d + (rd - t.d) * k / 4));
      ribbon(sp, 0.4, 0x675f54);
    }
    const side = [];
    for (let a = -146; a <= 146; a += 5) side.push(pt(s, a, 35 + 1.4 * Math.sin(a * 0.05 + si)));
    ribbon(side, 0.34, 0x746b5d);

    const patchN = s.uz === -1 ? 14 : 9;
    for (let pi = 0; pi < patchN; pi++) {
      const seed = si * 500 + pi * 29 + 7;
      const ca = -142 + rnd(seed) * 284;
      const cd = 8.5 + rnd(seed + 1) * 26;
      const pr = 3.5 + rnd(seed + 2) * 5.5;
      const count = Math.round(pr * pr * (1.7 + rnd(seed + 3) * 1.6));
      for (let k = 0; k < count; k++) {
        const ang = rnd(seed + k * 3.7) * Math.PI * 2;
        const rr = Math.sqrt(rnd(seed + k * 5.9)) * pr;
        const a = ca + Math.cos(ang) * rr, d = cd + Math.sin(ang) * rr * 0.85;
        if (d < 7.5 || d > 37 || Math.abs(a) > 145) continue;
        if (towns.some(t => Math.hypot(a - t.along, d - t.d) < t.R + 0.7)) continue;
        const p2 = pt(s, a, d);
        trees.push({ x: p2.x, z: p2.z, s: 0.6 + rnd(seed + k * 8.3) * 0.7, c: s.forest });
      }
    }
    for (const t of towns) {
      const seed = si * 900 + t.along + 50;
      for (let k = 0; k < 26; k++) {
        const ang = rnd(seed + k * 2.9) * Math.PI * 2, rr = t.R + 1.2 + rnd(seed + k * 4.7) * 3.4;
        const a = t.along + Math.cos(ang) * rr, d = t.d + Math.sin(ang) * rr;
        if (d < 8 || d > 37) continue;
        const p2 = pt(s, a, d);
        trees.push({ x: p2.x, z: p2.z, s: 0.55 + rnd(seed + k * 6.1) * 0.55, c: s.forest });
      }
    }

    for (const lb of s.labels) {
      const lp = pt(s, lb.a, 32);
      landmarks.push({ pos: new THREE.Vector3(lp.x, Math.max(heightAt(lp.x, lp.z), 0) + 8, lp.z), text: lb.t, color: s.color });
    }
  });

  {
    const g = new THREE.BoxGeometry(1, 1, 1);
    const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
    const inst = new THREE.InstancedMesh(g, m, houses.length);
    houses.forEach((h, i) => {
      dummy.position.set(h.x, hAt(h.x, h.z) + h.h * 0.5 - 0.03, h.z);
      dummy.rotation.set(0, h.rot, 0);
      dummy.scale.set(h.w, h.h, h.d);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      col.setHex(h.c).multiplyScalar(h.shade);
      inst.setColorAt(i, col);
    });
    inst.castShadow = true; inst.receiveShadow = true;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.name = 'neighbor-houses';
    scene.add(inst);
  }

  {
    const g = new THREE.ConeGeometry(0.5, 1, 6);
    g.translate(0, 0.5, 0);
    const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
    const inst = new THREE.InstancedMesh(g, m, trees.length);
    trees.forEach((t, i) => {
      const s = t.s;
      dummy.position.set(t.x, hAt(t.x, t.z) - 0.05, t.z);
      dummy.rotation.set(0, (i * 1.7) % 6.28, 0);
      dummy.scale.set(s * 1.15, s * 1.5, s * 1.15);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      col.setHex(t.c).multiplyScalar(0.82 + ((i * 0.37) % 0.3));
      inst.setColorAt(i, col);
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.name = 'neighbor-trees';
    scene.add(inst);
  }

  return { houses: houses.length, trees: trees.length, roads: roadLines.length };
}
