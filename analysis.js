// لایه تحلیل: پوشش مؤثر ایستگاه‌ها و نقاط کور
export function addAnalysis(THREE, scene, stations, stationPts) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  function ring(x, y, z, r, color, opacity, segs) {
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new THREE.Vector3(x + Math.cos(a) * r, y, z + Math.sin(a) * r));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.LineLoop(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
    group.add(line);
  }

  let central = 0;
  if (stations) {
    for (const st of stations) { ring(st.x, st.y + 0.5, st.z, 17, 0x6fd2ff, 0.5, 48); central++; }
  }
  let mountain = 0;
  if (stationPts) {
    for (const p of stationPts) { ring(p.x, p.y + 0.6, p.z, 24, 0x9fe8c8, 0.35, 40); mountain++; }
  }
  ring(0, 1.0, 0, 56, 0xff8a6a, 0.35, 96);

  return { group, central, mountain };
}
