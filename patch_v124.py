import io
s = io.open('sim.js', encoding='utf-8').read()

start = s.index("  if (S.autoShow) {\n    S.autoT = (S.autoT || 0) + dt;")
endmark = "\n    controls.update();\n    return;\n  }\n  if (S.followThreat) {"
end = s.index(endmark, start) + len("\n    controls.update();\n    return;\n  }")

new = r"""  if (S.autoShow) {
    S.autoT = (S.autoT || 0) + dt;
    // v124: aerial director. No close-ups of laser devices. Timeline: HQ from above, sweep the four
    // border sides, spin inside the garrison, frontal shot of the main HQ. Any attack overrides the
    // timeline from launch to destruction.
    let hotTh = null;
    if (S.autoTh2 && S.autoTh2.alive && threats.includes(S.autoTh2)) hotTh = S.autoTh2;
    if (!hotTh) {
      let bd = 1e9;
      for (const th of threats) {
        if (!th.alive) continue;
        const d = th.pos.distanceTo(th.target);
        if (d < bd) { bd = d; hotTh = th; }
      }
      if (hotTh) { S.autoTh2 = hotTh; S.autoCut = true; S.autoT = 0; }
      else { S.autoTh2 = null; }
    }
    const snap = !!S.autoCut;
    S.autoCut = false;
    if (hotTh) {
      _tmpB.copy(hotTh.pos);
      _tmpB.lerp(hotTh.target, 0.25);
      S.autoTA = (S.autoTA || 0) + dt * 0.15;
      const dist = hotTh.pos.distanceTo(hotTh.target);
      const hgt = Math.max(38, Math.min(105, dist * 0.9 + 34));
      _tmpA.set(_tmpB.x + Math.cos(S.autoTA) * hgt * 0.12, _tmpB.y + hgt, _tmpB.z + Math.sin(S.autoTA) * hgt * 0.12);
      camera.position.lerp(_tmpA, snap ? 1 : Math.min(1, dt * 2.4));
      controls.target.lerp(_tmpB, snap ? 1 : Math.min(1, dt * 2.8));
    } else {
      S.autoSeqT = (S.autoSeqT || 0) + dt;
      const tt = S.autoSeqT % 60;
      let ph, lc;
      if (tt < 10) { ph = 'hq'; lc = tt; }
      else if (tt < 34) { ph = 'sides'; lc = tt - 10; }
      else if (tt < 52) { ph = 'tour'; lc = tt - 34; }
      else { ph = 'front'; lc = tt - 52; }
      if (ph !== S.autoPh) { S.autoPh = ph; S.autoCutPh = true; }
      const sn = snap || S.autoCutPh;
      S.autoCutPh = false;
      if (ph === 'hq') {
        const a = lc * 0.25 + 0.5;
        _tmpA.set(Math.cos(a) * 18, 40, Math.sin(a) * 18);
        _tmpB.set(0, 8, 0);
      } else if (ph === 'sides') {
        const a = -Math.PI / 2 + (lc / 24) * Math.PI * 2;
        _tmpA.set(Math.cos(a) * 152, 88, Math.sin(a) * 152);
        _tmpB.set(Math.cos(a) * 116, 16, Math.sin(a) * 116);
      } else if (ph === 'tour') {
        const a = lc * (Math.PI * 2 / 18) + 0.5;
        _tmpA.set(Math.cos(a) * 78, 34, Math.sin(a) * 78);
        _tmpB.set(0, 8, 0);
      } else {
        const t = lc / 8;
        const cz = 32 - t * 11;
        _tmpA.set(0, heightAt(0, cz) + 4.2, cz);
        _tmpB.set(0, 8.5, 0);
      }
      camera.position.lerp(_tmpA, sn ? 1 : Math.min(1, dt * 2.0));
      controls.target.lerp(_tmpB, sn ? 1 : Math.min(1, dt * 2.4));
    }
    controls.update();
    return;
  }"""

s = s[:start] + new + s[end:]

a = "    S.autoShow = true; S.autoI = -1; S.autoPhase = null; S.autoT = 0; S.autoSide = 0; S.autoOA = 0; S.autoWA = 0; S.autoTA = 0; S.autoTh2 = null; S.autoCut = true; S.autoTourI = 0; S.autoTourT = null;"
b = "    S.autoShow = true; S.autoI = -1; S.autoPhase = null; S.autoT = 0; S.autoSide = 0; S.autoOA = 0; S.autoWA = 0; S.autoTA = 0; S.autoTh2 = null; S.autoCut = true; S.autoSeqT = 0; S.autoPh = null; S.autoCutPh = true;"
assert s.count(a) == 1, ('reset', s.count(a))
s = s.replace(a, b)

a = "    S.autoShow = false; S.autoPhase = null; S.zoom = null; S.tour = false; S.cine = false; S.followThreat = null; S.autoTh2 = null; S.autoCut = false; S.autoTourT = null;"
b = "    S.autoShow = false; S.autoPhase = null; S.zoom = null; S.tour = false; S.cine = false; S.followThreat = null; S.autoTh2 = null; S.autoCut = false; S.autoPh = null;"
assert s.count(a) == 1, ('stop', s.count(a))
s = s.replace(a, b)

io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patch v124 applied')
