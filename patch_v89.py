import io, re
s = io.open('sim.js', encoding='utf-8').read()

a = "const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.5, 900);"
assert a in s
s = s.replace(a, "const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.5, 14000);", 1)

b = "const SKY_R = 420;"
assert b in s
s = s.replace(b, "const SKY_R = 5000;", 1)

c = "  scene.background.copy(scene.fog.color).multiplyScalar(0.7);"
assert c in s
s = s.replace(c, "  scene.background.copy(scene.fog.color).multiplyScalar(0.92);", 1)

d = "    scene.background.copy(scene.fog.color).multiplyScalar(0.45);"
assert d in s
s = s.replace(d, "    scene.background.copy(scene.fog.color).multiplyScalar(0.85);", 1)

e = "terrain.receiveShadow = true;\nscene.add(terrain);"
assert e in s
s = s.replace(e, """terrain.receiveShadow = true;
scene.add(terrain);
// far ground to horizon so top views blend into sky/fog instead of a dark void
const farGround = new THREE.Mesh(
  new THREE.CircleGeometry(9000, 64),
  new THREE.MeshBasicMaterial({ color: 0x6f6048, fog: true, depthWrite: true })
);
farGround.rotation.x = -Math.PI / 2;
farGround.position.y = -1.6;
farGround.frustumCulled = false;
scene.add(farGround);""", 1)

io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patched v89')
