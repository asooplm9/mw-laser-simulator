import io
s = io.open('sim.js', encoding='utf-8').read()

# 1) sequence: add aerial (top) and ground human-eye phases
a = "      const seq = ['orbit', 'follow', 'engage', 'wide'];"
b = "      const seq = ['orbit', 'top', 'engage', 'ground', 'follow', 'wide'];"
assert s.count(a) == 1, ('seq', s.count(a))
s = s.replace(a, b)

a = "      S.autoDur = S.autoPhase === 'follow' ? 11 : (S.autoPhase === 'engage' ? 9 : 12);"
b = "      S.autoDur = S.autoPhase === 'follow' ? 10 : (S.autoPhase === 'engage' ? 9 : (S.autoPhase === 'top' ? 10 : (S.autoPhase === 'ground' ? 10 : 11)));"
assert s.count(a) == 1, ('dur', s.count(a))
s = s.replace(a, b)

# 2) pick the station closest to an alive threat for engage/top/ground
a = """      if (S.autoPhase === 'engage') {
        const act = stations.filter(st => st.beam && st.beam.visible && st.group.visible);
        const pool = act.length ? act : stations.filter(st => st.range && st.group.visible && !st.maintenance);
        S.autoStI = ((S.autoStI || 0) + 1);
        S.autoSt = pool.length ? pool[S.autoStI % pool.length] : stations[0];
      }"""
b = """      if (S.autoPhase === 'engage' || S.autoPhase === 'top' || S.autoPhase === 'ground') {
        let pair = null, pd = 1e9;
        for (const th of threats) {
          if (!th.alive) continue;
          let bs = null, bd = 1e9;
          for (const st of stations) {
            if (!st.range || !st.group.visible || st.maintenance || st.offline) continue;
            const d = th.pos.distanceTo(st.headWorld);
            if (d < bd) { bd = d; bs = st; }
          }
          if (bs && bd < pd) { pd = bd; pair = { st: bs, th }; }
        }
        if (pair) { S.autoSt = pair.st; S.autoTh2 = pair.th; }
        else {
          S.autoTh2 = null;
          const act = stations.filter(st => st.beam && st.beam.visible && st.group.visible);
          const pool = act.length ? act : stations.filter(st => st.range && st.group.visible && !st.maintenance);
          S.autoStI = ((S.autoStI || 0) + 1);
          S.autoSt = pool.length ? pool[S.autoStI % pool.length] : stations[0];
        }
      }"""
assert s.count(a) == 1, ('pool', s.count(a))
s = s.replace(a, b)

# 3) camera moves for top and ground phases
a = """      camera.position.lerp(_tmpA, kk);
      controls.target.lerp(_tmpB, Math.min(1, dt * 2.6));
    } else if (S.autoPhase === 'wide') {"""
b = """      camera.position.lerp(_tmpA, kk);
      controls.target.lerp(_tmpB, Math.min(1, dt * 2.6));
    } else if (S.autoPhase === 'top' && S.autoSt) {
      const st = S.autoSt;
      const th = S.autoTh2 && S.autoTh2.alive ? S.autoTh2 : null;
      _tmpB.copy(st.headWorld);
      if (th) _tmpB.lerp(th.pos, 0.5);
      S.autoTA = (S.autoTA || 0) + dt * 0.3;
      const hgt = th ? Math.max(55, Math.min(130, st.headWorld.distanceTo(th.pos) * 0.8 + 40)) : 72;
      _tmpA.set(_tmpB.x + Math.cos(S.autoTA) * hgt * 0.18, _tmpB.y + hgt, _tmpB.z + Math.sin(S.autoTA) * hgt * 0.18);
      camera.position.lerp(_tmpA, Math.min(1, dt * 1.7));
      controls.target.lerp(_tmpB, Math.min(1, dt * 2.4));
    } else if (S.autoPhase === 'ground' && S.autoSt) {
      const st = S.autoSt;
      const m = Math.hypot(st.x, st.z) || 1;
      const th = S.autoTh2 && S.autoTh2.alive ? S.autoTh2 : null;
      const jig = Math.sin(S.autoT * 0.8) * 1.6 + (((st.i || 0) % 3) - 1) * 2.2;
      const gx = st.x - (st.x / m) * 11 + (st.z / m) * jig;
      const gz = st.z - (st.z / m) * 11 - (st.x / m) * jig;
      _tmpA.set(gx, heightAt(gx, gz) + 1.75, gz);
      _tmpB.copy(st.headWorld);
      if (th) _tmpB.lerp(th.pos, 0.3);
      else _tmpB.y += 3.5;
      camera.position.lerp(_tmpA, Math.min(1, dt * 2.2));
      controls.target.lerp(_tmpB, Math.min(1, dt * 2.6));
    } else if (S.autoPhase === 'wide') {"""
assert s.count(a) == 1, ('cam', s.count(a))
s = s.replace(a, b)

# 4) reset state + allow looking up in ground view
a = "    S.autoShow = true; S.autoI = -1; S.autoPhase = null; S.autoT = 0; S.autoSide = 0; S.autoOA = 0; S.autoWA = 0;"
b = "    S.autoShow = true; S.autoI = -1; S.autoPhase = null; S.autoT = 0; S.autoSide = 0; S.autoOA = 0; S.autoWA = 0; S.autoTA = 0; S.autoTh2 = null;\n    try { controls.maxPolarAngle = 2.35; } catch (e) {}"
assert s.count(a) == 1, ('reset', s.count(a))
s = s.replace(a, b)

a = "    S.autoShow = false; S.autoPhase = null; S.zoom = null; S.tour = false; S.cine = false; S.followThreat = null;"
b = "    S.autoShow = false; S.autoPhase = null; S.zoom = null; S.tour = false; S.cine = false; S.followThreat = null; S.autoTh2 = null;\n    try { controls.maxPolarAngle = 1.46; } catch (e) {}"
assert s.count(a) == 1, ('stop', s.count(a))
s = s.replace(a, b)

# 5) toast text
a = "showToast('نمایش خودکار شروع شد؛ سیستم، پهپاد، دوربین و فیلم‌برداری فعال شدند');"
b = "showToast('نمایش خودکار شروع شد؛ دوربین از بالا و از روی زمین فیلم می‌گیردا');"
assert s.count(a) == 1, ('toast', s.count(a))
s = s.replace(a, b)

io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patch v121 applied')
