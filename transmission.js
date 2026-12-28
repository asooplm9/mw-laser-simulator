// جاده‌های دسترسی نظامی و خطوط انتقال برق از نیروگاه‌ها
export function addTransmission(THREE, scene, heightAt, landmarks) {
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x7a6f5d, roughness: 0.95, metalness: 0.02 });
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0x4b5048, roughness: 0.65, metalness: 0.4 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x2b302c, transparent: true, opacity: 0.75, depthWrite: false });
  const insulMat = new THREE.MeshBasicMaterial({ color: 0xbfe0ee });

  {
    const pts = [];
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const x = Math.cos(a) * 96, z = Math.sin(a) * 96;
      pts.push(new THREE.Vector3(x, heightAt(x, z) + 0.15, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.2);
    const geo = new THREE.TubeGeometry(curve, 200, 0.5, 5, true);
    const road = new THREE.Mesh(geo, roadMat); scene.add(road);
  }
  for (const a of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const r = 54 + (i / 24) * (107 - 54);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      pts.push(new THREE.Vector3(x, heightAt(x, z) + 0.15, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 60, 0.45, 5, false);
    const road = new THREE.Mesh(geo, roadMat); scene.add(road);
  }

  const spots = [
    [107, -58], [107, 0], [107, 58], [-107, -58], [-107, 0], [-107, 58],
    [-58, 107], [0, 107], [58, 107], [-58, -107], [0, -107], [58, -107],
  ];
  const pylonPts = [];
  const headGeo = new THREE.SphereGeometry(0.12, 8, 6);
  const armGeo = new THREE.BoxGeometry(3.2, 0.12, 0.12);
  const legGeo = new THREE.CylinderGeometry(0.16, 0.55, 8.6, 6);
  const topGeo = new THREE.BoxGeometry(0.8, 0.12, 0.8);

  function buildPylon(x, z) {
    const y = heightAt(x, z);
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    const leg = new THREE.Mesh(legGeo, pylonMat); leg.position.y = 4.3; g.add(leg);
    const ang = Math.atan2(z, x);
    const armDir = new THREE.Vector3(-Math.sin(ang), 0, Math.cos(ang));
    for (const ay of [5.8, 6.9, 8.0]) {
      const arm = new THREE.Mesh(armGeo, pylonMat); arm.position.y = ay; arm.rotation.y = ang; g.add(arm);
      for (const sx of [-1.5, 1.5]) {
        const ins = new THREE.Mesh(headGeo, insulMat);
        ins.position.set(armDir.x * sx, ay, armDir.z * sx);
        g.add(ins);
      }
    }
    const top = new THREE.Mesh(topGeo, pylonMat); top.position.y = 8.65; g.add(top);
    return new THREE.Vector3(x, y + 8.4, z);
  }

  function wire(a, b, sag) {
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    mid.y = mid.y - sag;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const geo = new THREE.TubeGeometry(curve, 20, 0.06, 4, false);
    scene.add(new THREE.Mesh(geo, wireMat));
  }

  spots.forEach(([px, pz]) => {
    const ang = Math.atan2(pz, px);
    const rx = Math.cos(ang) * 88, rz = Math.sin(ang) * 88;
    const top = buildPylon(rx, rz);
    pylonPts.push({ ang, top });
    const plantTop = new THREE.Vector3(px, heightAt(px, pz) + 10.5, pz);
    wire(plantTop, top, 2.2);
  });

  pylonPts.sort((a, b) => a.ang - b.ang);
  for (let i = 0; i < pylonPts.length; i++) {
    wire(pylonPts[i].top, pylonPts[(i + 1) % pylonPts.length].top, 2.5);
  }

  const hqTop = new THREE.Vector3(2.4, heightAt(0, 0) + 10.9, -1.4);
  for (const target of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
    let best = pylonPts[0];
    for (const p of pylonPts) if (Math.abs(Math.atan2(Math.sin(p.ang - target), Math.cos(p.ang - target))) < Math.abs(Math.atan2(Math.sin(best.ang - target), Math.cos(best.ang - target)))) best = p;
    wire(best.top, hqTop, 9);
  }

  return { pylons: pylonPts.length };
}
