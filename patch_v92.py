import io
s = io.open('sim.js', encoding='utf-8').read()

# 1) Audio engine after logLine function
a = "function borderR(t) {"
assert a in s
audio_code = r"""// ---------- v92: professional procedural audio ----------
let AC = null, SFX_MUTED = false, lastLaserSfx = 0, lastAlarmSfx = 0;
function audioCtx() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}
function sfxTone(f1, f2, dur, type, vol, delay) {
  const ac = audioCtx(); if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(f1, t0);
  if (f2 && f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(ac.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function sfxNoise(dur, cut, vol, delay) {
  const ac = audioCtx(); if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut || 400;
  const g = ac.createGain(); g.gain.value = vol || 0.2;
  src.connect(f); f.connect(g); g.connect(ac.destination);
  src.start(t0);
}
function sfx(name) {
  if (SFX_MUTED) return;
  if (name === 'laser') {
    if (S.time - lastLaserSfx < 0.28) return;
    lastLaserSfx = S.time;
    sfxTone(1700, 420, 0.09, 'sawtooth', 0.028, 0);
    sfxTone(900, 260, 0.07, 'sine', 0.03, 0.01);
  } else if (name === 'boom') {
    sfxNoise(0.55, 260, 0.35, 0);
    sfxTone(90, 35, 0.32, 'sine', 0.22, 0);
  } else if (name === 'alarm') {
    if (S.time - lastAlarmSfx < 1.2) return;
    lastAlarmSfx = S.time;
    sfxTone(740, 740, 0.12, 'square', 0.045, 0);
    sfxTone(560, 560, 0.14, 'square', 0.045, 0.16);
  } else if (name === 'ok') {
    sfxTone(660, 660, 0.1, 'triangle', 0.06, 0);
    sfxTone(990, 990, 0.16, 'triangle', 0.06, 0.11);
  } else if (name === 'click') {
    sfxTone(620, 620, 0.04, 'square', 0.035, 0);
  }
}
function borderR(t) {"""
s = s.replace(a, audio_code, 1)

# 2) hooks: spawnThreat alarm
b = "  logLine('رادار کوهستان: ' + KIND_FA[kind] + ' از پشت کوهستان (ضلع ' + MTN_SIDES[side] + ') به سمت ' + (tgt.kind === 'station' ? 'ایستگاه لیزری کوهستان' : 'مرکز فرماندهی کوهستان') + ' در حرکت است', 'radar');"
assert b in s
s = s.replace(b, b + "\n  sfx('alarm');", 1)

# explode boom
c = "function explode(pos, big) {"
assert c in s
s = s.replace(c, c + "\n  sfx('boom');", 1)

# damage smoke + alarm
d = "  st.lampMat.color.setHex(0xff4d5e);\n  S.damaged = (S.damaged || 0) + 1;"
assert d in s
s = s.replace(d, "  st.lampMat.color.setHex(0xff4d5e);\n  sfx('alarm');\n  explode((st.homePos ? st.homePos.clone() : st.pos.clone()).add(new THREE.Vector3(0, 3, 0)), true);\n  S.damaged = (S.damaged || 0) + 1;", 1)

# laser sfx while firing
e = "      st.beam.visible = true; st.glow.visible = true;"
assert e in s
s = s.replace(e, e + "\n      sfx('laser');", 1)

# finishWave ok + history
f = "  S.lastWave = { wave: S.wave, launched: S.waveSpawned, kS, kW, kM, leaked: lk, rate, dur };"
assert f in s
s = s.replace(f, f + "\n  S.waveHistory = S.waveHistory || []; S.waveHistory.unshift({ wave: S.wave, rate, leaked: lk, dur, kS, kW, kM, launched: S.waveSpawned }); if (S.waveHistory.length > 8) S.waveHistory.pop();\n  sfx('ok');", 1)

# jet evasive maneuver when targeted
g = "    if (th.kind === 'drone' && !th.inside) {"
assert g in s
jet_code = """    if (th.kind === 'jet' && th.assigned && !th.inside) {
      const sw = Math.sin(S.time * 3.6 + th.wob) * 0.45;
      const ox = tmpD.x, oz = tmpD.z;
      tmpD.x = ox - oz * sw; tmpD.z = oz + ox * sw;
      tmpD.normalize();
    }
    if (th.kind === 'drone' && !th.inside) {"""
s = s.replace(g, jet_code, 1)

# jet speed boost while locked
h = "    th.pos.addScaledVector(tmpD, th.speed * dt);"
assert h in s
s = s.replace(h, "    th.pos.addScaledVector(tmpD, th.speed * dt * ((th.kind === 'jet' && th.assigned) ? 1.12 : 1));", 1)

# follow camera branch in updateCamera
i = "function updateCamera(dt) {\n  if (S.zoom) {"
assert i in s
follow_code = """function updateCamera(dt) {
  if (S.followThreat) {
    const th = S.followThreat;
    if (!th.alive || !threats.includes(th)) { S.followThreat = null; }
    else {
      tmpD.copy(th.target).sub(th.pos).normalize();
      _tmpA.copy(th.pos).addScaledVector(tmpD, -10).add(new THREE.Vector3(0, 4.5, 0));
      camera.position.lerp(_tmpA, Math.min(1, dt * 2.2));
      controls.target.lerp(th.pos, Math.min(1, dt * 3.2));
      controls.update();
      return;
    }
  }
  if (S.zoom) {"""
s = s.replace(i, follow_code, 1)

# report enhancements
j = "    'شلیک موشکی: ' + fa(S.missilesFired) + ' · انرژی مصرفی: ' + fa(S.energy) + ' · آمادگی سامانه: ' + fa(S.readiness) + '٪';"
assert j in s
s = s.replace(j, """    'شلیک موشکی: ' + fa(S.missilesFired) + ' · انرژی مصرفی: ' + fa(S.energy) + ' واحد · آمادگی سامانه: ' + fa(S.readiness) + '٪<br>' +
    'انرژی به ازای هر هدف منهدم‌شده: ' + fa(tot > 0 ? S.energy / tot : 0) + ' واحد' +
    ((S.waveHistory && S.waveHistory.length > 1) ? '<br>تاریخچهٔ موج‌ها: ' + S.waveHistory.slice(0, 5).map(w => 'موج ' + fa(w.wave) + ': رهگیری ' + fa(w.rate) + '٪').join(' · ') : '');""", 1)

# inject pro tools UI before animate()
k = "function animate() {"
assert k in s
ui_code = r"""// ---------- v92: pro tools (sound, follow camera, system guide) ----------
(function proTools() {
  const css = document.createElement('style');
  css.textContent = '.pro-tools{position:fixed;right:14px;bottom:14px;display:flex;flex-direction:column;gap:8px;z-index:60;direction:rtl}' +
    '.pro-tools button{font-family:inherit;background:rgba(10,24,38,.86);color:#bfe4fa;border:1px solid rgba(110,180,230,.4);border-radius:9px;padding:9px 12px;font-size:12px;cursor:pointer;backdrop-filter:blur(6px);transition:.2s}' +
    '.pro-tools button:hover{background:rgba(24,52,78,.92)}' +
    '.pro-tools button.on{border-color:#5fd8ff;color:#eaf7ff;box-shadow:0 0 12px rgba(95,216,255,.35)}' +
    '.pro-guide{position:fixed;inset:0;z-index:70;background:rgba(3,9,16,.78);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;direction:rtl}' +
    '.pro-guide.hidden{display:none}' +
    '.pro-guide-box{width:min(720px,92vw);max-height:86vh;overflow:auto;background:#0a1622;border:1px solid rgba(110,180,230,.35);border-radius:14px;padding:20px 22px;color:#d7ecfa;font-size:13px;line-height:1.9}' +
    '.pro-guide-box h2{font-size:16px;margin:0 0 10px;color:#9fe4ff}' +
    '.pro-guide-box h3{font-size:13px;margin:14px 0 4px;color:#ffd9a0}' +
    '.pro-guide-box button{margin-top:14px;background:#18364e;color:#eaf7ff;border:1px solid #5fd8ff;border-radius:8px;padding:8px 18px;cursor:pointer;font-family:inherit}';
  document.head.appendChild(css);
  const bar = document.createElement('div'); bar.className = 'pro-tools';
  const bSound = document.createElement('button'); bSound.textContent = 'صدا: روشن'; bSound.className = 'on';
  const bFollow = document.createElement('button'); bFollow.textContent = 'دوربین تعقیب هدف';
  const bGuide = document.createElement('button'); bGuide.textContent = 'راهنمای سامانه';
  bar.append(bSound, bFollow, bGuide); document.body.appendChild(bar);
  bSound.onclick = () => { SFX_MUTED = !SFX_MUTED; bSound.textContent = SFX_MUTED ? 'صدا: خاموش' : 'صدا: روشن'; bSound.classList.toggle('on', !SFX_MUTED); if (!SFX_MUTED) { audioCtx(); sfx('click'); } };
  bFollow.onclick = () => {
    if (S.followThreat) { S.followThreat = null; bFollow.classList.remove('on'); bFollow.textContent = 'دوربین تعقیب هدف'; return; }
    const alive = threats.filter(t => t.alive); if (!alive.length) { bFollow.textContent = 'هدفی نیست'; setTimeout(() => { if (!S.followThreat) bFollow.textContent = 'دوربین تعقیب هدف'; }, 1500); return; }
    alive.sort((a, b) => a.pos.distanceTo(controls.target) - b.pos.distanceTo(controls.target));
    S.followThreat = alive[0]; S.tour = false; S.cine = false; S.zoom = null;
    bFollow.classList.add('on'); bFollow.textContent = 'لغو تعقیب هدف';
  };
  const guide = document.createElement('div'); guide.className = 'pro-guide hidden';
  guide.innerHTML = '<div class="pro-guide-box"><h2>راهنمای سامانهٔ لیزری همدوس ۱ مگاواتی</h2>' +
    '<h3>ایستگاه لیزری کوهستان</h3>روی دامنه‌های چهار رشته‌کوه مرزی مستقر است و اهداف را در برد حدود ۱۷ کیلومتر رهگیری می‌کند. با تابش پیوسته گرم می‌شود و کیفیت پرتو کاهش می‌یابد؛ با توقف، خنک می‌شود.' +
    '<h3>دیوار دفاعی</h3>لایهٔ پشتیبان پیرامون تأسیسات مرکزی است و اهداف نفوذکرده را پیش از رسیدن به مرکز منهدم می‌کند.' +
    '<h3>سایت موشکی و سایت‌های پدافندی</h3>حلقهٔ دفاعی دوم در برابر اهداف نزدیک و اهداف کم‌ارتفاع.' +
    '<h3>مرکز فرماندهی اصلی و مراکز کنترل</h3>فرماندهی، کنترل آتش، رادار و پدافند، ارتباطات، پشتیبانی، اضطراری، تحلیل داده و سلاح لیزری. در قطع ارتباط، ایستگاه‌ها خودکار عمل می‌کنند.' +
    '<h3>تونل‌ها و ریل خودکار</h3>سامانه‌ها برای تعمیر و نگهداری یا در امان ماندن، خودکار به داخل تونل می‌روند و برمی‌گردند.' +
    '<h3>نیروگاه‌ها و ذخیرهٔ انرژی</h3>برق پایدار سامانه و ذخیره‌ساز کنار هر نیروگاه.' +
    '<h3>چرخهٔ شب و روز و وضعیت جوی</h3>مه، گرد و غبار، باران، برف و باد روی کیفیت پرتو اثر می‌گذارند.' +
    '<h3>راهنمای کلیدها</h3>چرخ ماوس: بزرگ‌نمایی · کشیدن با کلیک چپ: چرخش · کلیک روی ایستگاه: نمای نزدیک · دکمه‌های پایین صفحه: سناریو، صدا، تعقیب هدف.' +
    '<button id="proGuideClose">بستن</button></div>';
  document.body.appendChild(guide);
  bGuide.onclick = () => { guide.classList.remove('hidden'); sfx('click'); };
  guide.addEventListener('click', e => { if (e.target === guide || e.target.id === 'proGuideClose') guide.classList.add('hidden'); });
})();

function animate() {"""
s = s.replace(k, ui_code, 1)

io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patched v92')
