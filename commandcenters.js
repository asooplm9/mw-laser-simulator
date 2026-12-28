// مراکز کنترل اصلی داخل دیوار وسط
export function addCommandCenters(THREE, scene, heightAt, landmarks) {
  const metal = new THREE.MeshStandardMaterial({ color: 0x565a52, roughness: 0.68, metalness: 0.35 });
  const wallM = new THREE.MeshStandardMaterial({ color: 0x8f9184, roughness: 0.65, metalness: 0.2 });
  const slabM = new THREE.MeshStandardMaterial({ color: 0x6e736a, roughness: 0.8, metalness: 0.15 });
  const dishM = new THREE.MeshStandardMaterial({ color: 0xb9beb4, roughness: 0.45, metalness: 0.4, side: THREE.DoubleSide });
  const lampG = new THREE.MeshBasicMaterial({ color: 0x57e39b });
  const lampB = new THREE.MeshBasicMaterial({ color: 0x6fd2ff });
  const winM = new THREE.MeshBasicMaterial({ color: 0xbfe6ff });

  const centers = [
    { name: 'مرکز کنترل عملیات', ang: 0.45, r: 24 },
    { name: 'مرکز کنترل آتش', ang: 1.50, r: 25 },
    { name: 'مرکز کنترل رادار و پدافند', ang: 2.55, r: 25 },
    { name: 'مرکز کنترل ارتباطات', ang: 3.60, r: 26 },
    { name: 'مرکز پشتیبانی و لجستیک', ang: 4.65, r: 24 },
    { name: 'مرکز کنترل اضطراری', ang: 5.70, r: 25 },
    { name: 'مرکز تحلیل داده و اطلاعات', ang: 0.98, r: 26 },
    { name: 'مرکز کنترل سلاح لیزری', ang: 4.12, r: 26 },
  ];

  centers.forEach((c, i) => {
    const x = Math.cos(c.ang) * c.r, z = Math.sin(c.ang) * c.r;
    const y = heightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = -c.ang + Math.PI / 2;
    scene.add(g);

    const slab = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.4, 5.6), slabM); slab.position.y = 0.2; g.add(slab);
    const body = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.6, 4.4), wallM); body.position.y = 1.7; g.add(body);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 2.8), wallM); upper.position.y = 3.55; g.add(upper);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.18, 4.8), metal); roof.position.y = 3.05; g.add(roof);
    const win = new THREE.Mesh(new THREE.BoxGeometry(5.82, 0.28, 4.42), winM); win.position.y = 2.35; g.add(win);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.5, 0.12), metal); door.position.set(-1.2, 0.95, 2.24); g.add(door);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.0, 5), metal); ant.position.set(1.9, 5.2, -1.3); g.add(ant);
    const antLamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), i % 2 ? lampG : lampB); antLamp.position.set(1.9, 7.3, -1.3); g.add(antLamp);
    const sat = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 8, 0, Math.PI * 2, 0, Math.PI / 3), dishM);
    sat.position.set(-1.7, 4.35, -1.0); sat.rotation.set(-0.8, 0.5, 0); g.add(sat);
    const rad = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8, 0, Math.PI * 2, 0, Math.PI / 3), dishM);
    rad.position.set(0.2, 4.7, 1.0); rad.rotation.set(-1.1, -0.4, 0); g.add(rad);
    const cool = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 1.0), slabM); cool.position.set(3.8, 0.95, 1.2); g.add(cool);

    landmarks.push({ pos: new THREE.Vector3(x, y + 9, z), text: c.name, color: '#9fd6e8' });
  });

  return { count: centers.length };
}
