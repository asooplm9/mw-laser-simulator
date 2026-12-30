import io
s = io.open('sim.js', encoding='utf-8').read()

start = s.index("  if (S.autoShow) {\n    S.autoT = (S.autoT || 0) + dt;")
endmark = "\n    controls.update();\n    return;\n  }\n  if (S.followThreat) {"
end = s.index(endmark, start) + len("\n    controls.update();\n    return;\n  }")

new = r"""  if (S.autoShow) {
    S.autoT = (S.autoT || 0) + dt;
    // v125: start very high and descend slowly, full 360 spin inside the garrison, frontal shot of the HQ.
    // Attacks override the timeline and the camera stays on the explosion after the kill.
    if (S.autoTh2 && (!S.autoTh2.alive || !threats.includes(S.autoTh2))) {
      S.autoKill = { pos: S.autoTh2.pos.clone(), t: 0 };
      S.autoTh2 = null;
      S.autoCut = true;
    }
    if (S.autoKill) {
      const ksnap = !!S.autoCut;
      S.autoCut = false;
      S.autoKill.t += dt;
      const p = S.autoKill.pos;
      const k = Math.min(1, S.autoKill.t / 5.5);
      S.autoTA = (S.autoTA || 0) + dt * 0.08;
      const hgt = 66 - k * 30;
      _tmpB.copy(p);
      _tmpA.set(p.x + Math.cos(S.autoTA) * hgt * 0.18, p.y + hgt, p.z + Math.sin(S.autoTA) * hgt * 0.18);
      camera.position.lerp(_tmpA, ksnap ? 1 : Math.min(1, dt * 1.6));
      controls.target.lerp(_tmpB, ksnap ? 1 : Math.min(1, dt * 2.4));
      if (S.autoKill.t > 5.5) { S.autoKill = null; S.autoCut = true; }
      controls.update();
      return;
    }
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
    }
    const snap = !!S.autoCut;
    S.autoCut = false;
    if (hotTh) {
      _tmpB.copy(hotTh.pos);
      _tmpB.lerp(hotTh.target, 0.25);
      S.autoTA = (S.autoTA || 0) + dt * 0.15;
      const dist = hotTh.pos.distanceTo(hotTh.target);
      const hgt = Math.max(40, Math.min(105, dist * 0.9 + 34));
      _tmpA.set(_tmpB.x + Math.cos(S.autoTA) * hgt * 0.12, _tmpB.y + hgt, _tmpB.z + Math.sin(S.autoTA) * hgt * 0.12);
      camera.position.lerp(_tmpA, snap ? 1 : Math.min(1, dt * 2.4));
      controls.target.lerp(_tmpB, snap ? 1 : Math.min(1, dt * 2.8));
    } else {
      S.autoSeqT = (S.autoSeqT || 0) + dt;
      const tt = S.autoSeqT % 44;
      let ph, lc;
      if (tt < 14) { ph = 'descend'; lc = tt; }
      else if (tt < 36) { ph = 'spin'; lc = tt - 14; }
      else { ph = 'front'; lc = tt - 36; }
      if (ph !== S.autoPh) { S.autoPh = ph; S.autoCutPh = true; }
      const sn = snap || S.autoCutPh;
      S.autoCutPh = false;
      if (ph === 'descend') {
        const k = lc / 14, e = k * k * (3 - 2 * k);
        const a = 0.5 + k * 0.8;
        _tmpA.set(Math.cos(a) * (185 - e * 101), 320 - e * 278, Math.sin(a) * (185 - e * 101));
        _tmpB.set(0, 8, 0);
      } else if (ph === 'spin') {
        const a = (lc / 22) * Math.PI * 2 + 1.3;
        _tmpA.set(Math.cos(a) * 84, 40, Math.sin(a) * 84);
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

a = """function playBroadcastVoice() {
  loadBroadcastVoice();
  try {
    const ac = audioCtx();
    if (ac && broadcastVoiceBuf) {
      const src = ac.createBufferSource(); src.buffer = broadcastVoiceBuf;
      const g = ac.createGain(); g.gain.value = 1.2;
      src.connect(g); g.connect(ac.destination); if (window.__recDest) { try { g.connect(window.__recDest); } catch (e) {} } src.start();
      return;
    }
    if (!bcastAudioEl) bcastAudioEl = new Audio('./broadcast_radio_v4.mp3?v=124');
    bcastAudioEl.currentTime = 0;
    const pr = bcastAudioEl.play();
    if (pr && pr.catch) pr.catch(() => speechFallbackVoice());
    return;
  } catch (e) {}
  speechFallbackVoice();
}"""
b = """let bcastRetryN = 0, bcastRetryT = 0;
function playBroadcastVoice() {
  loadBroadcastVoice();
  try {
    const ac = audioCtx();
    if (ac && broadcastVoiceBuf) {
      bcastRetryN = 0;
      const src = ac.createBufferSource(); src.buffer = broadcastVoiceBuf;
      const g = ac.createGain(); g.gain.value = 1.2;
      src.connect(g);
      if (window.__audioTap) window.__audioTap(g);
      else { g.connect(ac.destination); if (window.__recDest) { try { g.connect(window.__recDest); } catch (e) {} } }
      src.start();
      return;
    }
    if (ac && bcastRetryN < 24) {
      bcastRetryN++;
      clearTimeout(bcastRetryT);
      bcastRetryT = setTimeout(() => { try { playBroadcastVoice(); } catch (e) {} }, 250);
      return;
    }
    bcastRetryN = 0;
    if (!bcastAudioEl) bcastAudioEl = new Audio('./broadcast_radio_v4.mp3?v=124');
    bcastAudioEl.currentTime = 0;
    const pr = bcastAudioEl.play();
    if (pr && pr.catch) pr.catch(() => speechFallbackVoice());
    return;
  } catch (e) {}
  speechFallbackVoice();
}"""
assert s.count(a) == 1, ('voice', s.count(a))
s = s.replace(a, b)

a = """    setTimeout(() => { try { playBroadcastVoice(); } catch (e) {} }, 900);
    setTimeout(() => { try { if (S.autoShow && window.__recStart && !(window.__recIsOn && window.__recIsOn())) window.__recStart(); } catch (e) {} }, 1200);"""
b = """    setTimeout(() => { try { if (S.autoShow && window.__recStart && !(window.__recIsOn && window.__recIsOn())) window.__recStart(); } catch (e) {} }, 250);
    setTimeout(() => { try { playBroadcastVoice(); } catch (e) {} }, 1600);"""
assert s.count(a) == 1, ('timers', s.count(a))
s = s.replace(a, b)

a = "S.autoSeqT = 0; S.autoPh = null; S.autoCutPh = true;"
b = "S.autoSeqT = 0; S.autoPh = null; S.autoCutPh = true; S.autoKill = null;"
assert s.count(a) == 1, ('start state', s.count(a))
s = s.replace(a, b)

a = "S.autoTh2 = null; S.autoCut = false; S.autoPh = null;"
b = "S.autoTh2 = null; S.autoCut = false; S.autoPh = null; S.autoKill = null;"
assert s.count(a) == 1, ('stop state', s.count(a))
s = s.replace(a, b)

io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patch v125 applied')
