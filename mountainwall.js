// دیوار دفاعی نوری دوم: پیوسته و دقیقاً روی تیغهٔ کوه‌های مرزی بدون تغییر در کوه‌ها
export function addMountainWall(THREE, scene, heightAt) {
  const E = 148, H = 15;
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
  const topFlat = Math.max(...gy) + 8;
  const ty = gy.map(() => topFlat);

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
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xe2f4ff, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(lines);
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.Float32BufferAttribute(meshPos, 3));
  const mesh = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: 0x9fd2ec, transparent: true, opacity: 0.07, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(mesh);

  // پایه‌ها و فرستنده‌های لیزری روی تیغهٔ کوه
  const emitters = [];
  const pylonGeo = new THREE.CylinderGeometry(0.09, 0.14, 1.1, 6);
  const tipGeo = new THREE.SphereGeometry(0.17, 8, 6);
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0x4b5048, roughness: 0.65, metalness: 0.35 });
  const linkGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 5, 1, true);
  linkGeo.translate(0, 0.5, 0);
  // ایستگاه‌های لیزری همانند دیوار وسط: پایه، دکل، سر، بشقاب، لامپ و اتاقک
  const stGeo = {
    base: new THREE.BoxGeometry(2.4, 0.7, 2.4),
    mast: new THREE.CylinderGeometry(0.16, 0.24, 3.3, 6),
    head: new THREE.BoxGeometry(0.95, 0.55, 0.95),
    dish: new THREE.SphereGeometry(0.75, 14, 8, 0, Math.PI * 2, 0, Math.PI / 3),
    aux: new THREE.CylinderGeometry(0.1, 0.12, 1.5, 6),
    lamp: new THREE.SphereGeometry(0.16, 10, 8),
    house: new THREE.BoxGeometry(1.5, 0.9, 1.1),
  };
  const stMetal = new THREE.MeshStandardMaterial({ color: 0x565a52, roughness: 0.68, metalness: 0.35 });
  const stHead = new THREE.MeshStandardMaterial({ color: 0x8e9488, roughness: 0.45, metalness: 0.45, emissive: 0x0a0c0a });
  const stDish = new THREE.MeshStandardMaterial({ color: 0xb9beb4, roughness: 0.45, metalness: 0.4, side: THREE.DoubleSide });
  const stHouse = new THREE.MeshStandardMaterial({ color: 0x7a7a6c, roughness: 0.8, metalness: 0.1 });
  const stHQ = new THREE.MeshStandardMaterial({ color: 0x8f9184, roughness: 0.65, metalness: 0.2 });
  const stLamp = new THREE.MeshBasicMaterial({ color: 0x57e39b });
  const beamGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 8, 1, true);
  beamGeo.translate(0, 0.5, 0);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xd6efff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const glowGeo = new THREE.CylinderGeometry(0.2, 0.2, 1, 8, 1, true);
  glowGeo.translate(0, 0.5, 0);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x8fc4dc, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false });
  const stationPts = [];
  const stationObjs = [];
  let stationCount = 0;
  function buildStation(x, z, g, rotY) {
    const grp = new THREE.Group();
    grp.position.set(x, g, z);
    grp.rotation.y = rotY;
    scene.add(grp);
    const base = new THREE.Mesh(stGeo.base, stMetal); base.position.y = 0.35; grp.add(base);
    const mast = new THREE.Mesh(stGeo.mast, stMetal); mast.position.y = 2.1; grp.add(mast);
    const head = new THREE.Mesh(stGeo.head, stHead); head.position.y = 3.85; grp.add(head);
    const dish = new THREE.Mesh(stGeo.dish, stDish); dish.position.set(0.95, 2.9, 0.6); dish.rotation.set(-0.9, 0.5, 0); grp.add(dish);
    const aux1 = new THREE.Mesh(stGeo.aux, stMetal); aux1.position.set(-0.8, 0.95, -0.6); aux1.rotation.z = 0.5; aux1.rotation.x = -0.4; grp.add(aux1);
    const aux2 = new THREE.Mesh(stGeo.aux, stMetal); aux2.position.set(0.7, 0.95, -0.8); aux2.rotation.z = -0.45; aux2.rotation.x = -0.4; grp.add(aux2);
    const lampMat = new THREE.MeshBasicMaterial({ color: 0x57e39b });
    const lamp = new THREE.Mesh(stGeo.lamp, lampMat); lamp.position.y = 4.35; grp.add(lamp);
    const house = new THREE.Mesh(stGeo.house, stHouse); house.position.set(-1.5, 0.45, 1.1); house.rotation.y = 0.4; grp.add(house);
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.visible = false; scene.add(beam);
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.visible = false; scene.add(glow);
    const headWorld = new THREE.Vector3(x, g + 3.9, z);
    stationPts.push(new THREE.Vector3(x, g + 4.4, z));
    stationObjs.push({
      i: stationCount, angle: Math.atan2(z, x), x, z, y: g, group: grp, lampMat, dish, headWorld, regional: false,
      beam, glow, state: 'idle', target: null, killLeft: 0, coop: 0,
      weather: 'clear', quality: 1, effQ: 1, heat: 0, link: true, linkT: 0, offline: false, offT: 0,
      range: 34, name: '',
    });
    stationCount++;
  }

  // مرکز فرماندهی هر ایستگاه: روی دامنهٔ کوه، پایین‌تر از تیغهٔ قله
  const hqPts = [];
  function buildHQ(x, z, g, rotY) {
    const grp = new THREE.Group();
    grp.position.set(x, g, z);
    grp.rotation.y = rotY;
    scene.add(grp);
    const hq = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 2.9), stHQ); hq.position.y = 1.1; grp.add(hq);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 3.3), stMetal); roof.position.y = 2.29; grp.add(roof);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.2, 5), stMetal); ant.position.set(1.3, 3.95, -0.4); grp.add(ant);
    const antLamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), stLamp); antLamp.position.set(1.3, 5.55, -0.4); grp.add(antLamp);
    const sat = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 8, 0, Math.PI * 2, 0, Math.PI / 3), stDish); sat.position.set(-1.1, 3.0, -1.1); sat.rotation.x = -0.8; sat.rotation.y = 0.4; grp.add(sat);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.3, 0.1), stMetal); door.position.set(-0.4, 0.65, 1.46); grp.add(door);
    hqPts.push({ x, z, y: g });
    hqCount++;
  }
  let hqCount = 0;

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
      const linkMat = new THREE.MeshBasicMaterial({ color: 0xaee0f6, transparent: true, opacity: 0.55, depthWrite: false });
      const link = new THREE.Mesh(linkGeo, linkMat);
      link.position.set(x, g + 1.2, z);
      link.scale.set(1, Math.max(0.6, topFlat - g - 1.2), 1);
      scene.add(link);
      emitters.push({ tipMat, linkMat, phase: Math.random() * 6.28 });
      if (k % 2 === 0) {
        const slen = Math.hypot(x, z) || 1;
        const stD = 5 + ((k + c) % 2) * 1.5;
        const sx = x - (x / slen) * stD, sz = z - (z / slen) * stD;
        buildStation(sx, sz, heightAt(sx, sz), Math.atan2(sx, sz));
      }
      if (k % 2 === 0) {
        const len = Math.hypot(x, z) || 1;
        const inD = 12 + ((k + c) % 3) * 2;
        const hx = x - (x / len) * inD, hz = z - (z / len) * inD;
        buildHQ(hx, hz, heightAt(hx, hz), Math.atan2(x, z));
      }
    }
  }

  return { lines, mesh, emitters, stations: stationCount, hq: hqCount, stationPts, stationObjs, hqPts };
}
