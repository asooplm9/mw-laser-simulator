// پدافند نقطه‌ای نیروگاه‌ها و تونل‌ها، رادار و برج دیدبانی، پناهگاه‌های زیرزمینی
export function addDefenseExtra(THREE, scene, heightAt, landmarks) {
  const metal = new THREE.MeshStandardMaterial({ color: 0x565a52, roughness: 0.65, metalness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3e433d, roughness: 0.7, metalness: 0.35 });
  const conc = new THREE.MeshStandardMaterial({ color: 0x9a9d92, roughness: 0.75, metalness: 0.08 });
  const dishM = new THREE.MeshStandardMaterial({ color: 0xb9beb4, roughness: 0.4, metalness: 0.45, side: THREE.DoubleSide });
  const glass = new THREE.MeshBasicMaterial({ color: 0xbfe6ff });
  const lampR = new THREE.MeshBasicMaterial({ color: 0xff5a4a });
  const lampG = new THREE.MeshBasicMaterial({ color: 0x57e39b });
  const hazard = new THREE.MeshBasicMaterial({ color: 0xd8b14a });

  const baseGeo = new THREE.CylinderGeometry(0.85, 1.0, 0.5, 10);
  const postGeo = new THREE.CylinderGeometry(0.22, 0.26, 1.0, 8);
  const headGeo = new THREE.BoxGeometry(1.1, 0.5, 1.2);
  const barrelGeo = new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6);
  barrelGeo.rotateX(Math.PI / 2);
  const smallDishGeo = new THREE.SphereGeometry(0.42, 10, 6, 0, Math.PI * 2, 0, Math.PI / 3);
  const lampGeo = new THREE.SphereGeometry(0.12, 8, 6);
  let turrets = 0;

  function buildTurret(x, z, rotY) {
    const y = heightAt(x, z);
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; scene.add(g);
    const b = new THREE.Mesh(baseGeo, dark); b.position.y = 0.25; g.add(b);
    const p = new THREE.Mesh(postGeo, metal); p.position.y = 1.0; g.add(p);
    const h = new THREE.Mesh(headGeo, metal); h.position.y = 1.75; g.add(h);
    const gun = new THREE.Group(); gun.position.set(0, 1.8, 0); gun.rotation.x = -0.5; g.add(gun);
    for (const sx of [-0.22, 0.22]) {
      const bar = new THREE.Mesh(barrelGeo, dark); bar.position.set(sx, 0, 1.0); gun.add(bar);
    }
    const d = new THREE.Mesh(smallDishGeo, dishM); d.position.set(-0.62, 2.1, 0.1); d.rotation.z = 0.9; g.add(d);
    const l = new THREE.Mesh(lampGeo, lampG); l.position.set(0.3, 2.05, -0.4); g.add(l);
    turrets++;
    landmarks.push({ pos: new THREE.Vector3(x, y + 3.4, z), text: 'پدافند نقطه‌ای ' + turrets, color: '#ffb454', near: 34, small: true });
  }

  const plants = [
    [107, -58], [107, 0], [107, 58], [-107, -58], [-107, 0], [-107, 58],
    [-58, 107], [0, 107], [58, 107], [-58, -107], [0, -107], [58, -107],
  ];
  for (const [px, pz] of plants) {
    const a = Math.atan2(pz, px);
    const tx = -Math.sin(a), tz = Math.cos(a);
    const rx = Math.cos(a), rz = Math.sin(a);
    buildTurret(px + tx * 9.5 + rx * 2.5, pz + tz * 9.5 + rz * 2.5, -a + Math.PI / 2);
    buildTurret(px + tx * 9.5 - rx * 2.5, pz + tz * 9.5 - rz * 2.5, -a + Math.PI / 2);
  }

  const along = [-88, -30, 30, 88];
  const sides = [
    { name: 'شرق', make: t => [112, t] }, { name: 'غرب', make: t => [-112, t] },
    { name: 'جنوب', make: t => [t, 112] }, { name: 'شمال', make: t => [t, -112] },
  ];
  for (const side of sides) {
    for (let i = 0; i < along.length; i++) {
      const [x, z] = side.make(along[i]);
      const a = Math.atan2(z, x);
      const tx = -Math.sin(a), tz = Math.cos(a);
      const inx = -Math.cos(a), inz = -Math.sin(a);
      buildTurret(x + tx * 6.0 + inx * 2.4, z + tz * 6.0 + inz * 2.4, -a - Math.PI / 2);
    }
  }

  const radars = [];
  let towers = 0;
  const rSides = [
    { name: 'شرق', x: 141, z: 0 }, { name: 'غرب', x: -141, z: 0 },
    { name: 'جنوب', x: 0, z: 141 }, { name: 'شمال', x: 0, z: -141 },
  ];
  for (const rs of rSides) {
    const y = heightAt(rs.x, rs.z);
    const a = Math.atan2(rs.z, rs.x);
    const g = new THREE.Group(); g.position.set(rs.x, y, rs.z); g.rotation.y = -a + Math.PI / 2; scene.add(g);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(8, 0.6, 8), conc); pad.position.y = 0.3; g.add(pad);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.7, 5.2, 8), conc); tower.position.set(-2.0, 3.0, 0); g.add(tower);
    const cabin = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.7, 10), metal); cabin.position.set(-2.0, 6.4, 0); g.add(cabin);
    const glassBand = new THREE.Mesh(new THREE.CylinderGeometry(1.92, 1.92, 0.5, 10, 1, true), glass); glassBand.position.set(-2.0, 6.6, 0); g.add(glassBand);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.0, 0.3, 10), dark); roof.position.set(-2.0, 7.4, 0); g.add(roof);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.8, 5.5, 8), metal); mast.position.set(2.0, 3.3, 0); g.add(mast);
    const yoke = new THREE.Group(); yoke.position.set(2.0, 6.3, 0); g.add(yoke);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.8, 0.35), dishM); panel.position.y = 0.9; panel.rotation.x = -0.25; yoke.add(panel);
    const back = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.18, 0.5), metal); back.position.set(0, 1.8, 0.1); yoke.add(back);
    const beacon = new THREE.Mesh(lampGeo, lampR); beacon.position.set(2.0, 8.6, 0); g.add(beacon);
    radars.push({ yoke, beacon });
    towers++;
    landmarks.push({ pos: new THREE.Vector3(rs.x, y + 10.5, rs.z), text: 'رادار بلندبرد و برج دیدبانی · ' + rs.name, color: '#ffd9a0' });
  }

  let bunkers = 0;
  const bPos = [
    [122, -55], [122, 55], [-122, -55], [-122, 55],
    [-55, 122], [55, 122], [-55, -122], [55, -122],
  ];
  for (const [bx, bz] of bPos) {
    const y = heightAt(bx, bz);
    const a = Math.atan2(bz, bx);
    const g = new THREE.Group(); g.position.set(bx, y, bz); g.rotation.y = -Math.PI / 2 - a; scene.add(g);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(12, 0.5, 5.6), conc); slab.position.set(0, 0.25, 0.4); g.add(slab);
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.4, 4.6), conc); p1.position.set(-4.9, 2.7, 0); g.add(p1);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.4, 4.6), conc); p2.position.set(4.9, 2.7, 0); g.add(p2);
    const top = new THREE.Mesh(new THREE.BoxGeometry(11.2, 1.3, 4.8), conc); top.position.set(0, 6.0, 0); g.add(top);
    const d1 = new THREE.Mesh(new THREE.BoxGeometry(4.1, 4.6, 0.5), dark); d1.position.set(-2.2, 2.5, -0.6); g.add(d1);
    const d2 = new THREE.Mesh(new THREE.BoxGeometry(4.1, 4.6, 0.5), dark); d2.position.set(2.2, 2.5, -0.6); g.add(d2);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.6, 0.56), metal); seam.position.set(0, 2.5, -0.6); g.add(seam);
    const band = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.3, 0.56), hazard); band.position.set(0, 4.4, -0.58); g.add(band);
    for (const hx of [-3.4, -1.2, 1.2, 3.4]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.3, 0.56), metal); rib.position.set(hx, 2.35, -0.6); g.add(rib);
    }
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.4, 6.0), conc); ramp.position.set(0, -0.1, 3.4); ramp.rotation.x = 0.18; g.add(ramp);
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 1.6, 10), metal); vent.position.set(-3.8, 7.4, -0.6); g.add(vent);
    const vent2 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 1.6, 10), metal); vent2.position.set(3.8, 7.4, -0.6); g.add(vent2);
    const l1 = new THREE.Mesh(lampGeo, lampG); l1.position.set(-5.9, 5.2, 1.4); g.add(l1);
    const l2 = new THREE.Mesh(lampGeo, lampG); l2.position.set(5.9, 5.2, 1.4); g.add(l2);
    bunkers++;
    landmarks.push({ pos: new THREE.Vector3(bx, y + 8.5, bz), text: 'پناهگاه زیرزمینی ' + bunkers, color: '#cfd8c8', near: 70, small: true });
  }

  function update(dt, t) {
    for (const r of radars) { r.yoke.rotation.y += dt * 0.45; r.beacon.material.color.setHex(Math.sin(t * 3) > 0 ? 0xff5a4a : 0x551a14); }
  }

  return { turrets, towers, bunkers, update };
}
