// تونل‌های پناه و نگهداری ریلی برای سامانه‌های روی کوهستان
export function addMountainTunnels(THREE, scene, heightAt, mountainWall) {
  const mCon = new THREE.MeshStandardMaterial({ color: 0x9a9d92, roughness: 0.78, metalness: 0.08 });
  const mDark = new THREE.MeshStandardMaterial({ color: 0x4c5148, roughness: 0.8, metalness: 0.15 });
  const mLining = new THREE.MeshStandardMaterial({ color: 0x6a6f66, roughness: 0.85, metalness: 0.1, side: THREE.DoubleSide });
  const mBlack = new THREE.MeshBasicMaterial({ color: 0x04060a, side: THREE.DoubleSide });
  const mStrip = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });
  const mLamp = new THREE.MeshBasicMaterial({ color: 0xffc66a });
  const mWarn = new THREE.MeshBasicMaterial({ color: 0xffb43c });
  const mRail = new THREE.MeshStandardMaterial({ color: 0xb8c2c8, roughness: 0.35, metalness: 0.75 });
  const mSkid = new THREE.MeshStandardMaterial({ color: 0x3a3f42, roughness: 0.7, metalness: 0.3 });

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
    const px = x - (x / len) * inward, pz = z - (z / len) * inward;
    portals.push([px, pz, s, -Math.PI / 2 - Math.atan2(pz, px)]);
  };
  for (const h of mountainWall.hqPts) pushIn(h.x, h.z, 3.4, 0.74);
  for (const [tx, tz] of [[141, 0], [-141, 0], [0, 141], [0, -141]]) pushIn(tx, tz, 3.2, 0.74);

  // دهانهٔ بزرگ ریلی برای هر ایستگاه لیزری، در امتداد خط الرأس
  // v117: جهت تونل طوری انتخاب می‌شود که انتهای تونل از خط دفاعی (e=148) بیرون نزند
  const skidGeo = new THREE.BoxGeometry(3.0, 22 / 100, 2.8);
  const OFF = 0.78, P_OUT = 5.2, P_IN = 4.2;
  const BORE = 13.7;
  const railSegs = [];
  let stCount = 0;
  for (const ms of mountainWall.stationObjs) {
    const len = Math.hypot(ms.x, ms.z) || 1;
    const dx = ms.x / len, dz = ms.z / len;
    let tx = -dz, tz = dx;
    const endE = (sg) => Math.max(Math.abs(ms.x + tx * sg * BORE), Math.abs(ms.z + tz * sg * BORE));
    const sgn = endE(-1) < endE(1) ? -1 : 1;
    tx *= sgn; tz *= sgn;
    const px = ms.x + tx * P_OUT, pz = ms.z + tz * P_OUT;
    const py = heightAt(px, pz);
    portals.push([px, pz, 2.0, Math.atan2(-tx, -tz)]);
    // ریل‌ها: از زیر ایستگاه تا دهانه و سپس داخل تونل
    for (const side of [-1, 1]) {
      const ox = dx * OFF * side, oz = dz * OFF * side;
      let prev = null;
      for (let i = 0; i <= 4; i++) {
        const k = i / 4;
        const x = ms.x + tx * P_OUT * k + ox, z = ms.z + tz * P_OUT * k + oz;
        const p = new THREE.Vector3(x, heightAt(x, z) + 0.14, z);
        if (prev) railSegs.push([prev, p]);
        prev = p;
      }
      const a = new THREE.Vector3(px + ox, py + 0.14, pz + oz);
      const b = new THREE.Vector3(px + tx * P_IN + ox, py + 0.14, pz + tz * P_IN + oz);
      railSegs.push([a, b]);
    }
    // صفحهٔ ریلی زیر ایستگاه
    const skid = new THREE.Mesh(skidGeo, mSkid);
    skid.position.y = 0.02; skid.rotation.y = Math.atan2(tx, tz);
    ms.group.add(skid);
    stCount++;
  }
  // ریل‌ها به صورت نمونه‌سازی‌شده (یک بار ترسیم برای همه)
  const railGeo = new THREE.CylinderGeometry(0.075, 0.075, 1, 6);
  const railIm = new THREE.InstancedMesh(railGeo, mRail, railSegs.length);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  railSegs.forEach(([a, b], i) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const L = dir.length() || 0.001;
    dummy.position.copy(a).addScaledVector(dir, 0.5);
    dummy.quaternion.setFromUnitVectors(up, dir.normalize());
    dummy.scale.set(1, Math.max(L, 0.01), 1);
    dummy.updateMatrix();
    railIm.setMatrixAt(i, dummy.matrix);
  });
  railIm.instanceMatrix.needsUpdate = true;
  scene.add(railIm);

  const N = portals.length;
  const frame = new THREE.Object3D();
  const local = new THREE.Object3D();
  const full = new THREE.Matrix4();
  for (const key of Object.keys(geos)) {
    const d = defs[key];
    const im = new THREE.InstancedMesh(geos[key], mats[key], N * d.length);
    let idx = 0;
    for (const [px, pz, s, rot] of portals) {
      frame.position.set(px, heightAt(px, pz), pz);
      frame.rotation.set(0, rot, 0);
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
  return { count: N, stationTunnels: stCount };
}
