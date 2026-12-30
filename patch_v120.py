import io
s = io.open('sim.js', encoding='utf-8').read()

a = """  bRec.onclick = () => {
    try { sfx('click'); } catch (e) {}
    if (rec && rec.state === 'recording') stopRec(); else startRec();
  };
})();"""
b = """  bRec.onclick = () => {
    try { sfx('click'); } catch (e) {}
    if (rec && rec.state === 'recording') stopRec(); else startRec();
  };
  window.__recStart = startRec;
  window.__recStop = stopRec;
  window.__recIsOn = () => !!(rec && rec.state === 'recording');
})();

// v120: حالت نمایش خودکار؛ سیستم، صدا، پهپاد، دوربین و فیلم‌برداری همه خودکار
(function autoShow() {
  const tools = document.getElementById('dashTools');
  const btn = document.createElement('button');
  btn.className = 'btn'; btn.textContent = 'نمایش خودکار + فیلم';
  (tools || document.body).appendChild(btn);
  let timer = null, elapsed = 0;
  function stopShow(saveVideo) {
    S.autoShow = false; S.autoPhase = null; S.zoom = null; S.tour = false; S.cine = false; S.followThreat = null;
    if (timer) { clearInterval(timer); timer = null; }
    btn.classList.remove('primary'); btn.textContent = 'نمایش خودکار + فیلم';
    if (saveVideo) { try { if (window.__recIsOn && window.__recIsOn()) window.__recStop(); } catch (e) {} }
    showToast('نمایش خودکار پایان یافت');
  }
  btn.onclick = () => {
    if (S.autoShow) { stopShow(true); return; }
    if (!S.running) document.getElementById('btnStart').click();
    resetSim();
    S.running = true; S.paused = false;
    S.zoom = null; S.tour = false; S.followThreat = null;
    S.autoShow = true; S.autoI = -1; S.autoPhase = null; S.autoT = 0; S.autoSide = 0; S.autoOA = 0; S.autoWA = 0;
    try { audioCtx(); } catch (e) {}
    try { drone.setOn(true); btnDrone.classList.add('primary'); } catch (e) {}
    showLabels = true; try { btnLabels.textContent = 'اسم‌ها: روشن'; btnLabels.classList.add('primary'); } catch (e) {}
    btn.classList.add('primary'); btn.textContent = 'توقف نمایش خودکار';
    setTimeout(() => { try { playBroadcastVoice(); } catch (e) {} }, 900);
    setTimeout(() => { try { if (S.autoShow && window.__recStart && !(window.__recIsOn && window.__recIsOn())) window.__recStart(); } catch (e) {} }, 1200);
    elapsed = 0;
    timer = setInterval(() => { elapsed += 1; if (elapsed >= 180) stopShow(true); }, 1000);
    showToast('نمایش خودکار شروع شد؛ سیستم، پهپاد، دوربین و فیلم‌برداری فعال شدند');
  };
  window.__autoShowStop = () => { if (S.autoShow) stopShow(true); };
})();"""
assert s.count(a) == 1, ('rec', s.count(a))
s = s.replace(a, b)

a = """function updateCamera(dt) {
  if (S.followThreat) {"""
b = """function updateCamera(dt) {
  if (S.autoShow) {
    S.autoT = (S.autoT || 0) + dt;
    if (!S.autoPhase || S.autoT > S.autoDur) {
      S.autoT = 0;
      const seq = ['orbit', 'follow', 'engage', 'wide'];
      S.autoI = ((S.autoI == null ? -1 : S.autoI) + 1) % seq.length;
      S.autoPhase = seq[S.autoI];
      S.autoDur = S.autoPhase === 'follow' ? 11 : (S.autoPhase === 'engage' ? 9 : 12);
      if (S.autoPhase === 'orbit') S.autoSide = ((S.autoSide || 0) + 1) % 4;
      if (S.autoPhase === 'engage') {
        const act = stations.filter(st => st.beam && st.beam.visible && st.group.visible);
        const pool = act.length ? act : stations.filter(st => st.range && st.group.visible && !st.maintenance);
        S.autoStI = ((S.autoStI || 0) + 1);
        S.autoSt = pool.length ? pool[S.autoStI % pool.length] : stations[0];
      }
      if (S.autoPhase === 'follow') {
        const alive = threats.filter(t => t.alive);
        if (alive.length) { alive.sort((x, y) => y.pos.length() - x.pos.length()); S.autoTh = alive[S.autoI % alive.length]; }
        else S.autoTh = null;
      }
    }
    const kk = Math.min(1, dt * 1.8);
    if (S.autoPhase === 'follow' && S.autoTh && S.autoTh.alive && threats.includes(S.autoTh)) {
      const th = S.autoTh;
      tmpD.copy(th.target).sub(th.pos).normalize();
      _tmpA.copy(th.pos).addScaledVector(tmpD, -11).add(new THREE.Vector3(0, 5.5, 0));
      camera.position.lerp(_tmpA, Math.min(1, dt * 2.2));
      controls.target.lerp(th.pos, Math.min(1, dt * 3.0));
    } else if (S.autoPhase === 'engage' && S.autoSt) {
      const st = S.autoSt;
      const a = S.autoT * 0.5 + 1.1;
      _tmpA.set(st.x + Math.cos(a) * 13, st.y + 7.5 + Math.sin(a * 2) * 1.2, st.z + Math.sin(a) * 13);
      _tmpB.set(st.x, st.y + 2.4, st.z);
      camera.position.lerp(_tmpA, kk);
      controls.target.lerp(_tmpB, Math.min(1, dt * 2.6));
    } else if (S.autoPhase === 'wide') {
      S.autoWA = (S.autoWA || 0) + dt * 0.22;
      const r = 165, y = 118 + Math.sin(S.autoWA * 0.7) * 14;
      camera.position.lerp(_tmpA.set(Math.cos(S.autoWA) * r, y, Math.sin(S.autoWA) * r), kk);
      controls.target.lerp(_tmpB.set(0, 4, 0), Math.min(1, dt * 2));
    } else {
      S.autoOA = (S.autoOA || 0) + dt * 0.28;
      const side = S.autoSide || 0;
      const ang = side * Math.PI / 2 + S.autoOA * 0.55;
      _tmpA.set(Math.cos(ang) * 92, 46 + Math.sin(S.autoOA) * 8, Math.sin(ang) * 92);
      _tmpB.set(Math.cos(side * Math.PI / 2) * 26, 8, Math.sin(side * Math.PI / 2) * 26);
      camera.position.lerp(_tmpA, kk);
      controls.target.lerp(_tmpB, Math.min(1, dt * 1.8));
    }
    controls.update();
    return;
  }
  if (S.followThreat) {"""
assert s.count(a) == 1, ('cam', s.count(a))
s = s.replace(a, b)

io.open('sim.js', 'w', encoding='utf-8').write(s)
print('v120 ok')
