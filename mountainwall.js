// دیوار دفاعی نوری دوم: پیوسته و دقیقاً روی خط کوه‌های مرزی (مربع ۳۰۰ واحدی) بدون تغییر در کوه‌ها
export function addMountainWall(THREE, scene, heightAt) {
  const E = 150, H = 5.6;
  const N = 96, ROWS = 4;
  const corners = [[-E, -E], [E, -E], [E, E], [-E, E]];
  const pts = [];
  for (let c = 0; c < 4; c++) {
    const a = corners[c], b = corners[(c + 1) % 4];
    for (let i = 0; i < N; i++) {
      const k = i / N;
      pts.push({ x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k });
    }
  }
  const P = pts.length;
  const gy = pts.map(p => heightAt(p.x, p.z));
  const ty = gy.map(y => y + H);

  const linePts = [], meshPos = [];
  for (let i = 0; i < P; i++) {
    const j = (i + 1) % P;
    const a = pts[i], b = pts[j];
    const gridA = [], gridB = [];
    for (let row = 0; row <= ROWS; row++) {
      const f = row / ROWS;
      gridA.push([a.x, gy[i] + (ty[i] - gy[i]) * f, a.z]);
      gridB.push([b.x, gy[j] + (ty[j] - gy[j]) * f, b.z]);
    }
    for (let row = 0; row <= ROWS; row++) linePts.push(...gridA[row], ...gridB[row]);
    for (let row = 0; row < ROWS; row++) linePts.push(...gridA[row], ...gridA[row + 1]);
    for (let row = 0; row < ROWS; row++) {
      linePts.push(...gridA[row], ...gridB[row + 1]);
      linePts.push(...gridB[row], ...gridA[row + 1]);
    }
    for (let row = 0; row < ROWS; row++) {
      const p00 = gridA[row], p10 = gridB[row], p01 = gridA[row + 1], p11 = gridB[row + 1];
      meshPos.push(...p00, ...p10, ...p11, ...p00, ...p11, ...p01);
    }
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x8fc4dd, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(lines);
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.Float32BufferAttribute(meshPos, 3));
  const mesh = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: 0x6fa8c4, transparent: true, opacity: 0.02, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(mesh);

  // پایه‌ها و فرستنده‌های لیزری روی خط کوه
  const emitters = [];
  const pylonGeo = new THREE.CylinderGeometry(0.09, 0.14, 1.1, 6);
  const tipGeo = new THREE.SphereGeometry(0.17, 8, 6);
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0x4b5048, roughness: 0.65, metalness: 0.35 });
  const linkGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 5, 1, true);
  linkGeo.translate(0, 0.5, 0);
  for (let c = 0; c < 4; c++) {
    const a = corners[c], b = corners[(c + 1) % 4];
    for (let k = 0; k < 20; k++) {
      const t = (k + 0.5) / 20;
      const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      const g = heightAt(x, z);
      const p = new THREE.Mesh(pylonGeo, pylonMat);
      p.position.set(x, g + 0.55, z); scene.add(p);
      const tipMat = new THREE.MeshBasicMaterial({ color: 0xbfe0ee });
      const tip = new THREE.Mesh(tipGeo, tipMat);
      tip.position.set(x, g + 1.2, z); scene.add(tip);
      const linkMat = new THREE.MeshBasicMaterial({ color: 0x8fc4dd, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
      const link = new THREE.Mesh(linkGeo, linkMat);
      link.position.set(x, g + 1.2, z);
      link.scale.set(1, Math.max(0.6, H - 1.4), 1);
      scene.add(link);
      emitters.push({ tipMat, linkMat, phase: Math.random() * 6.28 });
    }
  }

  return { lines, mesh, emitters };
}
