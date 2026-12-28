// نیروگاه‌های پیشرفته روی زمین در چهار طرف کوه‌ها
export function addPowerPlants(THREE, scene, heightAt, landmarks) {
  const conc = new THREE.MeshStandardMaterial({ color: 0x9a9e94, roughness: 0.6, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x5c6158, roughness: 0.7, metalness: 0.3 });
  const towerM = new THREE.MeshStandardMaterial({ color: 0xb8bcb2, roughness: 0.75, metalness: 0.1, side: THREE.DoubleSide });
  const domeM = new THREE.MeshStandardMaterial({ color: 0xa7ada2, roughness: 0.4, metalness: 0.45 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x5fd0ff });
  const glow2 = new THREE.MeshBasicMaterial({ color: 0x8fe8ff });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffd27a });

  const spots = [
    { x: 107, z: -58, side: 'شرق', label: false }, { x: 107, z: 0, side: 'شرق', label: true }, { x: 107, z: 58, side: 'شرق', label: false },
    { x: -107, z: -58, side: 'غرب', label: false }, { x: -107, z: 0, side: 'غرب', label: true }, { x: -107, z: 58, side: 'غرب', label: false },
    { x: -58, z: 107, side: 'جنوب', label: false }, { x: 0, z: 107, side: 'جنوب', label: true }, { x: 58, z: 107, side: 'جنوب', label: false },
    { x: -58, z: -107, side: 'شمال', label: false }, { x: 0, z: -107, side: 'شمال', label: true }, { x: 58, z: -107, side: 'شمال', label: false },
  ];
  let count = 0;
  let storageCount = 0;
  let pi = 0;

  for (const sp of spots) {
    const x = sp.x, z = sp.z;
    const a = Math.atan2(z, x);
    const y = heightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = -a + Math.PI / 2;
    g.scale.setScalar(1.8);
    scene.add(g);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.4, 5.8), dark); pad.position.y = 0.2; g.add(pad);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 3.0, 16), conc); body.position.set(-1.5, 1.9, -0.8); g.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.55, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), domeM); dome.position.set(-1.5, 3.4, -0.8); g.add(dome);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.62, 0.22, 16, 1, true), glow); band.position.set(-1.5, 2.9, -0.8); g.add(band);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.06, 6, 28), glow); ring.rotation.x = Math.PI / 2; ring.position.set(-1.5, 0.42, -0.8); g.add(ring);

    const hall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 2.8), conc); hall.position.set(1.5, 1.05, 0.9); g.add(hall);
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.2, 2.82), glow2); win.position.set(1.5, 1.45, 0.9); g.add(win);

    for (const [tx, tz] of [[-1.9, 1.6], [0.2, 2.0]]) {
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.45, 3.6, 14, 1, true), towerM);
      tw.position.set(tx, 2.2, tz); g.add(tw);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.07, 6, 18), dark);
      rim.rotation.x = Math.PI / 2; rim.position.set(tx, 4.0, tz); g.add(rim);
    }

    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 5.6, 10), dark); stack.position.set(2.4, 3.0, -1.8); g.add(stack);
    const stackTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.5, 10), conc); stackTop.position.set(2.4, 5.6, -1.8); g.add(stackTop);
    const stackLamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lamp); stackLamp.position.set(2.4, 6.0, -1.8); g.add(stackLamp);

    const tr1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.7), dark); tr1.position.set(2.6, 0.75, 0.4); g.add(tr1);
    const tr2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.7), dark); tr2.position.set(2.6, 0.75, 1.3); g.add(tr2);
    const pylon1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.4, 5), dark); pylon1.position.set(2.9, 1.4, -0.6); g.add(pylon1);
    const pylon2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.4, 5), dark); pylon2.position.set(-2.8, 1.4, 0.2); g.add(pylon2);
    const wire = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.04, 0.04), dark); wire.position.set(0.05, 2.55, -0.2); g.add(wire);

    // مجتمع ذخیره انرژی کنار نیروگاه: کانتینرهای باتری، اینورتر و پست
    const sx = 5.6;
    const spad = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 5.6), dark); spad.position.set(sx, 0.15, 0); g.add(spad);
    for (let b = 0; b < 4; b++) {
      const cont = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 1.0), conc); cont.position.set(sx - 0.9, 0.95, -1.9 + b * 1.25); g.add(cont);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 1.02), glow2); stripe.position.set(sx - 0.9, 1.25, -1.9 + b * 1.25); g.add(stripe);
    }
    for (let b = 0; b < 4; b++) {
      const cont = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 1.0), conc); cont.position.set(sx + 0.8, 0.95, -1.9 + b * 1.25); g.add(cont);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 1.02), glow); stripe.position.set(sx + 0.8, 1.25, -1.9 + b * 1.25); g.add(stripe);
    }
    const inv = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 1.6), dark); inv.position.set(sx + 2.0, 0.85, 1.6); g.add(inv);
    const sub = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 1.2), conc); sub.position.set(sx - 1.0, 1.1, 2.6); g.add(sub);
    const subLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), lamp); subLamp.position.set(sx - 1.0, 2.0, 2.6); g.add(subLamp);
    storageCount++;
    count++;
    pi++;
    landmarks.push({ pos: new THREE.Vector3(x, y + 15, z), text: 'نیروگاه پیشرفته ' + pi + ' · ' + sp.side, color: '#8fe8ff', near: 115, small: true });
  }

  return { count, storage: storageCount };
}
