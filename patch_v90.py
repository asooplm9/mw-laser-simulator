import io
s = io.open('sim.js', encoding='utf-8').read()

a = "const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.5, 14000);"
assert a in s
s = s.replace(a, "const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.8, 9000);", 1)

b = "const SKY_R = 5000;"
assert b in s
s = s.replace(b, "const SKY_R = 2800;", 1)

c = "  new THREE.CircleGeometry(9000, 64)," 
assert c in s
s = s.replace(c, "  new THREE.CircleGeometry(6000, 64),", 1)

d = "farGround.position.y = -1.6;"
assert d in s
s = s.replace(d, "farGround.position.y = -60;", 1)

e = "  scene.fog.color.copy(weatherBase).multiplyScalar(0.16 + 0.84 * dayAmt);\n  scene.fog.color.lerp(SKY_COLORS.hazeTwilight, twilight * 0.22 * dayAmt);"
assert e in s
s = s.replace(e, """  scene.fog.color.copy(weatherBase).multiplyScalar(0.16 + 0.84 * dayAmt);
  scene.fog.color.lerp(SKY_COLORS.dayHorizon, dayAmt * 0.72);
  scene.fog.color.lerp(SKY_COLORS.hazeTwilight, twilight * 0.16 * dayAmt);""", 1)

f = "  scene.background.copy(scene.fog.color).multiplyScalar(0.92);"
assert f in s
s = s.replace(f, "  scene.background.copy(scene.fog.color).multiplyScalar(0.96);", 1)

io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patched v90')
