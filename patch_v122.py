import io
s = io.open('sim.js', encoding='utf-8').read()

start = s.index("  if (S.autoShow) {\n    S.autoT = (S.autoT || 0) + dt;")
endmark = "\n    controls.update();\n    return;\n  }\n  if (S.followThreat) {"
end = s.index(endmark, start) + len("\n    controls.update();\n    return;\n  }")

new = r"""  if (S.autoShow) {
    S.autoT = (S.autoT || 0) + dt;
    // v122: event-driven director; only films real engagements
    let hotSt = null, hotTh = null, firing = false;
    for (const st of stations) {
      if (st.beam && st.beam.visible && st.group.visible && st.target && st.target.alive) { hotSt = st; hotTh = st.target; firing = true; break; }
    }
    if (!hotSt) {
      let bd = 1e9;
      for (const th of threats) {
        if (!th.alive) continue;
        let bs = null, d0 = 1e9;
        for (const st of stations) {
          if (!st.range || !st.group.visible || st.maintenance || st.offline) continue;
          const d = th.pos.distanceTo(st.headWorld);
          if (d < d0) { d0 = d; bs = st; }
        }
        if (bs && d0 < bd) { bd = d0; hotSt = bs; hotTh = th; }
      }
    }
    const aid = hotTh ? (hotTh.__aid || (hotTh.__aid = (S.autoAid = (S.autoAid || 0) + 1))) : -1;
    const evKey = hotSt ? ((hotSt.i != null ? hotSt.i : 0) + '|' + aid) : 'idle';
    const kinds = ['top', 'ground', 'engage', 'follow'];
    const kdur = { top: 6, ground: 6, engage: 5, follow: 4 };
    if (evKey !== S.autoEv) {
      S.autoEv = evKey;
      S.autoT = 0;
      S.autoCut = true;
      if (hotSt) {
        S.autoSt = hotSt; S.autoTh2 = hotTh;
        S.autoShotI = ((S.autoShotI == null ? -1 : S.autoShotI) + 1) % kinds.length;
        S.autoShot = firing ? 'engage' : kinds[S.autoShotI];
      } else { S.autoShot = null; S.autoTh2 = null; }
    } else if (hotSt && S.autoShot && S.autoT > kdur[S.autoShot]) {
      S.autoT = 0;
      S.autoShotI = ((S.autoShotI == null ? -1 : S.autoShotI) + 1) % kinds.length;
      S.autoShot = kinds[S.autoShotI];
      S.autoCut = true;
    }
    const snap = !!S.autoCut;
    S.autoCut = false;
    const kp = snap ? 1 : Math.min(1, dt * 2.2);
    const kt = snap ? 1 : Math.min(1, dt * 3.0);
    if (hotSt && S.autoShot) {
      const st = S.autoSt || hotSt;
      const th = S.autoTh2 && S.autoTh2.alive ? S.autoTh2 : (hotTh && hotTh.alive ? hotTh : null);
      if (S.autoShot === 'top') {
        _tmpB.copy(st.headWorld);
        if (th) _tmpB.lerp(th.pos, 0.5);
        S.autoTA = (S.autoTA || 0) + dt * 0.25;
        const hgt = th ? Math.max(55, Math.min(125, st.headWorld.distanceTo(th.pos) * 0.8 + 40)) : 72;
        _tmpA.set(_tmpB.x + Math.cos(S.autoTA) * hgt * 0.18, _tmpB.y + hgt, _tmpB.z + Math.sin(S.autoTA) * hgt * 0.18);
      } else if (S.autoShot === 'ground') {
        const m = Math.hypot(st.x, st.z) || 1;
        const jig = Math.sin(S.autoT * 0.8) * 1.6 + (((st.i || 0) % 3) - 1) * 2.2;
        const gx = st.x - (st.x / m) * 11 + (st.z / m) * jig;
        const gz = st.z - (st.z / m) * 11 - (st.x / m) * jig;
        _tmpA.set(gx, heightAt(gx, gz) + 1.75, gz);
        _tmpB.copy(st.headWorld);
        if (th) _tmpB.lerp(th.pos, 0.3); else _tmpB.y += 3.5;
      } else if (S.autoShot === 'follow' && th) {
        tmpD.copy(st.headWorld).sub(th.pos).normalize();
        _tmpA.copy(th.pos).addScaledVector(tmpD, -12).add(new THREE.Vector3(0, 4.5, 0));
        _tmpB.copy(th.pos).lerp(st.headWorld, 0.35);
      } else {
        const a = S.autoT * 0.5 + 1.1;
        _tmpA.set(st.x + Math.cos(a) * 13, st.y + 7.5 + Math.sin(a * 2) * 1.2, st.z + Math.sin(a) * 13);
        _tmpB.set(st.x, st.y + 2.4, st.z);
      }
      camera.position.lerp(_tmpA, kp);
      controls.target.lerp(_tmpB, kt);
    } else {
      // standby: calm high view along the border while waiting for the next wave
      S.autoWA = (S.autoWA || 0) + dt * 0.05;
      const base = S.autoWA;
      _tmpA.set(Math.cos(base) * 132, 58 + Math.sin(S.autoWA * 2.2) * 6, Math.sin(base) * 132);
      _tmpB.set(Math.cos(base) * 108, 16, Math.sin(base) * 108);
      camera.position.lerp(_tmpA, snap ? 1 : Math.min(1, dt * 0.8));
      controls.target.lerp(_tmpB, snap ? 1 : Math.min(1, dt * 0.8));
    }
    controls.update();
    return;
  }"""

s = s[:start] + new + s[end:]

a = "    S.autoShow = true; S.autoI = -1; S.autoPhase = null; S.autoT = 0; S.autoSide = 0; S.autoOA = 0; S.autoWA = 0; S.autoTA = 0; S.autoTh2 = null;"
b = "    S.autoShow = true; S.autoI = -1; S.autoPhase = null; S.autoT = 0; S.autoSide = 0; S.autoOA = 0; S.autoWA = 0; S.autoTA = 0; S.autoTh2 = null; S.autoEv = null; S.autoShot = null; S.autoShotI = -1; S.autoCut = true; S.autoAid = 0;"
assert s.count(a) == 1, ('reset', s.count(a))
s = s.replace(a, b)

a = "    S.autoShow = false; S.autoPhase = null; S.zoom = null; S.tour = false; S.cine = false; S.followThreat = null; S.autoTh2 = null;"
b = "    S.autoShow = false; S.autoPhase = null; S.zoom = null; S.tour = false; S.cine = false; S.followThreat = null; S.autoTh2 = null; S.autoEv = null; S.autoShot = null; S.autoCut = false;"
assert s.count(a) == 1, ('stop', s.count(a))
s = s.replace(a, b)

io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patch v122 applied')
