import io
s = io.open('sim.js', encoding='utf-8').read()
a = "  scene.fog.color.lerp(SKY_COLORS.dayHorizon, dayAmt * 0.72);"
assert a in s
s = s.replace(a, "  scene.fog.color.lerp(SKY_COLORS.dayHorizon, dayAmt * 0.18);", 1)
b = "  scene.background.copy(scene.fog.color).multiplyScalar(0.96);"
assert b in s
s = s.replace(b, "  scene.background.copy(scene.fog.color).multiplyScalar(0.88);", 1)
c = "  scene.fog.color.copy(weatherBase).multiplyScalar(0.16 + 0.84 * dayAmt);"
assert c in s
s = s.replace(c, """  scene.fog.density = weatherDensity * (0.35 + 0.65 * (1 - dayAmt));
  scene.fog.color.copy(weatherBase).multiplyScalar(0.16 + 0.84 * dayAmt);""", 1)
io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patched v91')
