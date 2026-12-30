import io
s = io.open('sim.js', encoding='utf-8').read()

start = s.index("  if (S.autoShow) {\n    S.autoT = (S.autoT || 0) + dt;")
endmark = "\n    controls.update();\n    return;\n  }\n  if (S.followThreat) {"
end = s.index(endmark, start) + len("\n    controls.update();\n    return;\n  }")

new = r"""  if (S.autoShow) {
    S.autoT = (S.autoT || 0) + dt;
    // v123: aerial-only director; continuous top view of each engagement from launch to destruction
    let hotSt = null, hotTh = null;
    if (S.autoTh2 && S.autoTh2.alive && threats.includes(S.autoTh2) && S.autoSt && S.autoSt.group.visible) { hotTh = S.autoTh2; hotSt = S.autoSt; }
    if (!hotTh) {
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
      if (hotTh) {
        S.autoTh2 = hotTh; S.autoSt = hotSt;
        S.autoCut = true; S.autoT = 0; S.autoTourT = null;
      } else { S.autoTh2 = null; }
    }
    const snap = !!S.autoCut;
    S.autoCut = false;
    if (hotTh) {
      const st = S.autoSt;
      _tmpB.copy(st.headWorld);
      _tmpB.lerp(hotTh.pos, 0.5);
      S.autoTA = (S.autoTA || 0) + dt * 0.2;
      const dist = st.headWorld.distanceTo(hotTh.pos);
      const hgt = Math.max(46, Math.min(115, dist * 0.78 + 40));
      _tmpA.set(_tmpB.x + Math.cos(S.autoTA) * hgt * 0.14, _tmpB.y + hgt, _tmpB.z + Math.sin(S.autoTA) * hgt * 0.14);
      camera.position.lerp(_tmpA, snap ? 1 : Math.min(1, dt * 2.4));
      controls.target.lerp(_tmpB, snap ? 1 : Math.min(1, dt * 2.8));
    } else {
      // aerial tour over real buildings along the four sides of the border while waiting
      if (!S.autoTourL) {
        const order = ['نیروگاه پیشرفته', 'ایستگاه کوهستانی', 'مرکز کنترل', 'مرکز پشتیبانی', 'مرکز تحلیل', 'مرکز فرماندهی اصلی'];
        const pts = [];
        for (const lm of landmarks) {
          const tx2 = lm.text || '';
          if (!order.some(p => tx2.indexOf(p) === 0)) continue;
          pts.push({ x: lm.pos.x, z: lm.pos.z, w: (tx2.indexOf('نیروگاه پیشرفته') === 0 || tx2.indexOf('ایستگاه کوهستانی') === 0) ? 0 : 1, a: Math.atan2(lm.pos.z, lm.pos.x) });
        }
        pts.sort((p, q) => (p.w - q.w) || (p.a - q.a));
        S.autoTourL = pts;
      }
      const L = S.autoTourL || [];
      if (L.length) {
        let sn = snap;
        if (S.autoTourT == null) { S.autoTourT = 0; sn = true; }
        S.autoTourT += dt;
        if (S.autoTourT > 6.5) { S.autoTourT = 0; S.autoTourI = ((S.autoTourI || 0) + 1) % L.length; sn = true; }
        const p = L[(S.autoTourI || 0) % L.length];
        const gy = heightAt(p.x, p.z);
        const ang = S.autoTourT * 0.28 + 0.6;
        const h = p.w ? 34 : 27;
        _tmpA.set(p.x + Math.cos(ang) * h * 0.30, gy + h, p.z + Math.sin(ang) * h * 0.30);
        _tmpB.set(p.x, gy + 2.0, p.z);
        camera.position.lerp(_tmpA, sn ? 1 : Math.min(1, dt * 1.6));
        controls.target.lerp(_tmpB, sn ? 1 : Math.min(1, dt * 2.2));
      }
    }
    controls.update();
    return;
  }"""

s = s[:start] + new + s[end:]

a = "    S.autoShow = true; S.autoI = -1; S.autoPhase = null; S.autoT = 0; S.autoSide = 0; S.autoOA = 0; S.autoWA = 0; S.autoTA = 0; S.autoTh2 = null; S.autoEv = null; S.autoShot = null; S.autoShotI = -1; S.autoCut = true; S.autoAid = 0;"
b = "    S.autoShow = true; S.autoI = -1; S.autoPhase = null; S.autoT = 0; S.autoSide = 0; S.autoOA = 0; S.autoWA = 0; S.autoTA = 0; S.autoTh2 = null; S.autoCut = true; S.autoTourI = 0; S.autoTourT = null;"
assert s.count(a) == 1, ('reset', s.count(a))
s = s.replace(a, b)

a = "    S.autoShow = false; S.autoPhase = null; S.zoom = null; S.tour = false; S.cine = false; S.followThreat = null; S.autoTh2 = null; S.autoEv = null; S.autoShot = null; S.autoCut = false;"
b = "    S.autoShow = false; S.autoPhase = null; S.zoom = null; S.tour = false; S.cine = false; S.followThreat = null; S.autoTh2 = null; S.autoCut = false; S.autoTourT = null;"
assert s.count(a) == 1, ('stop', s.count(a))
s = s.replace(a, b)

io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patch v123 applied')
