// تارهای باریک ارتباطی از مرکز فرماندهی اصلی به سیستم‌های روی کوه
export function addCables(THREE, scene, from, targets) {
  const mat = new THREE.MeshBasicMaterial({ color: 0x9fd9ee, transparent: true, opacity: 0.16, depthWrite: false });
  const fromV = from.clone ? from.clone() : new THREE.Vector3(from.x, from.y, from.z);
  targets.forEach((t, i) => {
    const end = t.clone ? t.clone() : new THREE.Vector3(t.x, t.y, t.z);
    const mid = new THREE.Vector3().addVectors(fromV, end).multiplyScalar(0.5);
    mid.y = mid.y - 10 - (i % 3) * 2;
    const curve = new THREE.QuadraticBezierCurve3(fromV, mid, end);
    const geo = new THREE.TubeGeometry(curve, 28, 0.032, 4, false);
    const tube = new THREE.Mesh(geo, mat);
    scene.add(tube);
  });
  return { count: targets.length };
}
