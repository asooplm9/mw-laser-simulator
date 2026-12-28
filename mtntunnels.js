// تونل‌های پناه و نگهداری برای تمام سامانه‌های روی کوهستان
export function addMountainTunnels(THREE, scene, heightAt, mountainWall) {
  const mCon = new THREE.MeshStandardMaterial({ color: 0x9a9d92, roughness: 0.78, metalness: 0.08 });
  const mDark = new THREE.MeshStandardMaterial({ color: 0x4c5148, roughness: 0.8, metalness: 0.15 });
  const mLining = new THREE.MeshStandardMaterial({ color: 0x6a6f66, roughness: 0.85, metalness: 0.1, side: THREE.DoubleSide });
  const mBlack = new THREE.MeshBasicMaterial({ color: 0x04060a, side: THREE.DoubleSide });
  const mStrip = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });
  const mLamp = new THREE.MeshBasicMaterial({ color: 0xffc66a });
  const mWarn = new THREE.MeshBasicMaterial({ color: 0xffb43c });

  const geos = {
    pillar: new THREE.BoxGeometry(0.5, 2.4, 0.9),
    lintel: new THREE.BoxGeometry(3.0, 0.45, 1.05),
    cap: new THREE.BoxGeometry(3.3, 0.18, 1.25),
    ring: new THREE.TorusGeometry(0.93, 0.17, 8, 20),
    mouth: new THREE.CircleGeometry(0.9, 22),
    tube: (() => { const g = new THREE.CylinderGeometry(0.9, 0.9, 4.4, 14, 1, true); g.rotateX(Math.PI / 2); return g; })(),
    floor: new THREE.BoxGeometry(1.8, 0.1, 4.8),
    end: new THREE.CircleGeometry(0.92, 16),
    strip: new THREE.BoxGeometry(0.44, 0.07, 0.24),
    lamp: new THREE.SphereGeometry(0.14, 8, 6),
    warn: new THREE.BoxGeometry(2.4, 0.12, 0.06),
  };
  const mats = {
    pillar: mCon, lintel: mCon, cap: mDark, ring: mDark, mouth: mBlack, tube: mLining,
    floor: mDark, end: mBlack, strip: mStrip, lamp: mLamp, warn: mWarn,
  };
  const defs = {
    pillar: [{ p: [-0.98, 1.2, 0.15] }, { p: [0.98, 1.2, 0.15] }],
    lintel: [{ p: [0, 2.62, 0.15] }],
    cap: [{ p: [0, 2.93, 0.15] }],
    ring: [{ p: [0, 1.24, 0.62] }],
    mouth: [{ p: [0, 1.24, 0.6] }],
    tube: [{ p: [0, 1.24, -2.1] }],
    floor: [{ p: [0, 0.06, -2.2] }],
    end: [{ p: [0, 1.24, -4.25], r: [0, Math.PI, 0] }],
    strip: [{ p: [0, 2.02, -0.8] }, { p: [0, 2.02, -2.4] }],
    lamp: [{ p: [0, 3.08, 0.2] }],
    warn: [{ p: [0, 2.34, 0.69] }],
  };

  const portals = [];
  const pushIn = (x, z, inward, s) => {
    const len = Math.hypot(x, z) || 1;
    portals.push([x - (x / len) * inward, z - (z / len) * inward, s]);
  };
  for (const ms of mountainWall.stationObjs) pushIn(ms.x, ms.z, 3.0, 1.0);
  for (const h of mountainWall.hqPts) pushIn(h.x, h.z, 3.4, 0.74);
  for (const [tx, tz] of [[141, 0], [-141, 0], [0, 141], [0, -141]]) pushIn(tx, tz, 3.2, 0.74);

  const N = portals.length;
  const frame = new THREE.Object3D();
  const local = new THREE.Object3D();
  const full = new THREE.Matrix4();
  for (const key of Object.keys(geos)) {
    const d = defs[key];
    const im = new THREE.InstancedMesh(geos[key], mats[key], N * d.length);
    let idx = 0;
    for (const [px, pz, s] of portals) {
      frame.position.set(px, heightAt(px, pz), pz);
      frame.rotation.set(0, -Math.PI / 2 - Math.atan2(pz, px), 0);
      frame.scale.setScalar(s);
      frame.updateMatrix();
      for (const l of d) {
        local.position.set(l.p[0], l.p[1], l.p[2]);
        local.rotation.set(l.r ? l.r[0] : 0, l.r ? l.r[1] : 0, l.r ? l.r[2] : 0);
        local.scale.set(1, 1, 1);
        local.updateMatrix();
        full.multiplyMatrices(frame.matrix, local.matrix);
        im.setMatrixAt(idx++, full);
      }
    }
    im.instanceMatrix.needsUpdate = true;
    scene.add(im);
  }
  return { count: N };
}
