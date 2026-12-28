// پهپاد گشتی؛ فقط وقتی روشن شود دور محل می‌چرخد
export function addDrone(THREE, scene, heightAt) {
  const mBody = new THREE.MeshStandardMaterial({ color: 0x6f766e, roughness: 0.5, metalness: 0.45 });
  const mDark = new THREE.MeshStandardMaterial({ color: 0x33383a, roughness: 0.6, metalness: 0.4 });
  const lampL = new THREE.MeshBasicMaterial({ color: 0xff5a4a });
  const lampR = new THREE.MeshBasicMaterial({ color: 0x57e39b });
  const lampW = new THREE.MeshBasicMaterial({ color: 0xcfe8ff });

  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, 2.6), mBody); g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 8), mBody); nose.rotation.x = Math.PI / 2; nose.position.z = 1.7; g.add(nose);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.1, 1.0), mBody); wing.position.z = 0.1; g.add(wing);
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.9), mBody); tailL.position.set(-0.5, 0.35, -1.3); tailL.rotation.z = 0.35; g.add(tailL);
  const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.9), mBody); tailR.position.set(0.5, 0.35, -1.3); tailR.rotation.z = -0.35; g.add(tailR);
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.7, 8), mDark); pod.rotation.x = Math.PI / 2; pod.position.set(0, -0.32, 0.9); g.add(pod);
  const sensor = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mDark); sensor.position.set(0, -0.45, 1.1); g.add(sensor);
  const lL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), lampL); lL.position.set(-3.2, 0, 0.1); g.add(lL);
  const lR = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), lampR); lR.position.set(3.2, 0, 0.1); g.add(lR);
  const lTail = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), lampW); lTail.position.set(0, 0.7, -1.5); g.add(lTail);

  g.visible = false;
  scene.add(g);

  const baseY = heightAt(0, 0) + 46;
  const state = { on: false, a: 0 };
  const tmp = new THREE.Vector3();

  function setOn(v) { state.on = v; g.visible = v; }

  function update(dt, t) {
    if (!state.on) return;
    state.a += dt * 0.11;
    const r = 86 + Math.sin(t * 0.2) * 14;
    const x = Math.cos(state.a) * r, z = Math.sin(state.a) * r;
    const y = baseY + Math.sin(t * 0.6) * 3;
    g.position.set(x, y, z);
    tmp.set(-Math.sin(state.a), 0, Math.cos(state.a));
    g.lookAt(x + tmp.x * 10, y, z + tmp.z * 10);
    lampW.color.setHex(Math.sin(t * 5) > 0 ? 0xffffff : 0x557799);
  }

  return { group: g, setOn, update, get on() { return state.on; } };
}
