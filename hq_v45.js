{
  const conc = new THREE.MeshStandardMaterial({ color: 0x8b9184, roughness: 0.62, metalness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x5c6158, roughness: 0.7, metalness: 0.3 });
  const glass = new THREE.MeshBasicMaterial({ color: 0xbfe6ff });
  const dishMat = new THREE.MeshStandardMaterial({ color: 0xb9beb4, roughness: 0.4, metalness: 0.4, side: THREE.DoubleSide });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const base = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.5, 10.5), dark); base.position.y = 0.25; c2.add(base);
  const main = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.2, 6.8), conc); main.position.y = 2.6; c2.add(main);
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.0, 5.2), conc); wingL.position.set(-5.6, 2.0, 0.4); c2.add(wingL);
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.0, 5.2), conc); wingR.position.set(5.6, 2.0, 0.4); c2.add(wingR);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 3.8), conc); upper.position.y = 5.8; c2.add(upper);
  const glass1 = new THREE.Mesh(new THREE.BoxGeometry(8.64, 0.4, 6.84), glass); glass1.position.y = 3.5; c2.add(glass1);
  const glass2 = new THREE.Mesh(new THREE.BoxGeometry(8.64, 0.3, 6.84), glass); glass2.position.y = 2.0; c2.add(glass2);
  const glass3 = new THREE.Mesh(new THREE.BoxGeometry(4.84, 0.3, 3.84), glass); glass3.position.y = 6.1; c2.add(glass3);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.9, 0.15), dark); door.position.set(0, 1.45, 3.45); c2.add(door);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.22, 7.4), dark); roof.position.y = 4.82; c2.add(roof);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 4.8, 6), dark); mast.position.set(2.4, 8.2, -1.4); c2.add(mast);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.1), dark); cross.position.set(2.4, 9.6, -1.4); c2.add(cross);
  const antLamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), lampMat); antLamp.position.set(2.4, 10.7, -1.4); c2.add(antLamp);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1.6, 18, 10, 0, Math.PI * 2, 0, Math.PI / 3), dishMat);
  dish.position.set(-1.9, 7.4, -0.8); dish.rotation.set(-0.8, 0.4, 0); c2.add(dish);
  const rad = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 8, 0, Math.PI * 2, 0, Math.PI / 3), dishMat);
  rad.position.set(4.6, 4.6, 2.2); rad.rotation.set(-1.0, -0.5, 0); c2.add(rad);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(7.1, 0.07, 6, 48), new THREE.MeshBasicMaterial({ color: 0xb08a48 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; c2.add(ring);
}