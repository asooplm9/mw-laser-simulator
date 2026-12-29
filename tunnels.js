// تونل‌های مستحکم تأسیسات زیرزمینی داخل کوه‌های چهار طرف
export function addTunnels(THREE, scene, heightAt, landmarks) {
  const conc = new THREE.MeshStandardMaterial({ color: 0x9a9d92, roughness: 0.75, metalness: 0.08 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x5c6158, roughness: 0.8, metalness: 0.15 });
  const lining = new THREE.MeshStandardMaterial({ color: 0x555a52, roughness: 0.85, metalness: 0.1, side: THREE.DoubleSide });
  const black = new THREE.MeshBasicMaterial({ color: 0x05070a });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const strip = new THREE.MeshBasicMaterial({ color: 0xbfe6ff });

  const tubeGeo = new THREE.CylinderGeometry(2.0, 2.0, 22, 16, 1, true);
  tubeGeo.rotateX(Math.PI / 2);
  const ribGeo = new THREE.TorusGeometry(2.06, 0.2, 6, 20);

  // دهانه داخل کوه و تیوب کاملاً زیر کوه؛ انتهای تیوب ۱۴۴ است و به دیوار دفاعی روی تیغه (۱۴۸) نمی‌رسد
  const along = [-88, -30, 30, 88];
  const DEPTH = 122;
  let count = 0;

  const sides = [
    { name: 'شرق', make: t => [DEPTH, t], rot: -Math.PI / 2 },
    { name: 'غرب', make: t => [-DEPTH, t], rot: Math.PI / 2 },
    { name: 'جنوب', make: t => [t, DEPTH], rot: Math.PI },
    { name: 'شمال', make: t => [t, -DEPTH], rot: 0 },
  ];

  for (const side of sides) {
    for (let i = 0; i < along.length; i++) {
      const [x, z] = side.make(along[i]);
      const y = heightAt(x, z);
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = side.rot;
      scene.add(g);

      const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.8, 2.2), conc); p1.position.set(-3.1, 1.9, 0); g.add(p1);
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.8, 2.2), conc); p2.position.set(3.1, 1.9, 0); g.add(p2);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.1, 2.3), conc); lintel.position.set(0, 4.25, 0); g.add(lintel);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.3, 2.7), dark); cap.position.set(0, 4.9, 0); g.add(cap);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.34, 8, 22), dark); ring.position.set(0, 1.9, 0.6); g.add(ring);

      const mouth = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24), black); mouth.position.set(0, 1.9, 0.08); g.add(mouth);
      const tube = new THREE.Mesh(tubeGeo, lining); tube.position.set(0, 1.9, -11.2); g.add(tube);
      const end = new THREE.Mesh(new THREE.CircleGeometry(1.98, 20), black); end.position.set(0, 1.9, -22.1); end.rotation.y = Math.PI; g.add(end);
      const floor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 22), dark); floor.position.set(0, 0.08, -11); g.add(floor);

      // پی و زیرسازی که در دامنه فرو می‌رود تا دهانه روی شیب شناور نباشد
      const base = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.6, 3.2), dark); base.position.set(0, -2.2, 0.2); g.add(base);

      for (let r = 1; r <= 5; r++) {
        const rib = new THREE.Mesh(ribGeo, dark); rib.position.set(0, 1.9, -r * 3.8); g.add(rib);
      }
      for (let l = 1; l <= 5; l++) {
        const light = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.35), strip); light.position.set(0, 3.55, -l * 3.8 + 1.0); g.add(light);
      }
      const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lamp); l1.position.set(-3.1, 4.15, 1.2); g.add(l1);
      const l2 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lamp); l2.position.set(3.1, 4.15, 1.2); g.add(l2);

      const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.4, 10), dark); vent.position.set(-2.2, 5.5, -0.4); g.add(vent);
      const ventCap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.9), conc); ventCap.position.set(-2.2, 6.2, -0.4); g.add(ventCap);

      count++;
      landmarks.push({ pos: new THREE.Vector3(x, y + 7.5, z), text: 'تونل تأسیسات زیرزمینی · ' + side.name + ' ' + ['۱', '۲', '۳', '۴'][i], color: '#cfd8c8', near: 95, small: true });
    }
  }

  return { count };
}
