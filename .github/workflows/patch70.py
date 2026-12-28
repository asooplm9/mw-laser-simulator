import re

s = open('sim.js', encoding='utf-8').read()

new_radar = r'''function drawRadar() {
  const RW = radar.width, RH = radar.height;
  const k = RW / 380;
  rctx.setTransform(1, 0, 0, 1, 0, 0);
  rctx.clearRect(0, 0, RW, RH);
  rctx.setTransform(k, 0, 0, k, 0, 0);
  const W = 380, H = 380, cx = 190, cy = 190, R = 186;
  const sc = (R - 6) / 178;
  const px = x => cx + x * sc, py = z => cy + z * sc;
  rctx.save();
  rctx.beginPath(); rctx.arc(cx, cy, R, 0, Math.PI * 2); rctx.clip();
  const bg = rctx.createRadialGradient(cx, cy, 0, cx, cy, R);
  bg.addColorStop(0, 'rgba(11,34,44,.98)');
  bg.addColorStop(0.62, 'rgba(6,19,27,.98)');
  bg.addColorStop(1, 'rgba(3,9,13,.99)');
  rctx.fillStyle = bg; rctx.fillRect(0, 0, W, H);
  for (const km of [50, 100, 150]) {
    const rr = (km / KM_PER_UNIT) * sc;
    rctx.strokeStyle = 'rgba(110,190,220,.18)'; rctx.lineWidth = 0.9;
    rctx.beginPath(); rctx.arc(cx, cy, rr, 0, Math.PI * 2); rctx.stroke();
    rctx.fillStyle = 'rgba(150,212,235,.62)';
    rctx.font = '600 8.5px Tahoma'; rctx.textAlign = 'center'; rctx.textBaseline = 'bottom';
    rctx.fillText(fa(km) + ' km', cx, cy - rr - 3);
  }
  rctx.strokeStyle = 'rgba(110,190,220,.13)'; rctx.lineWidth = 0.9;
  rctx.beginPath(); rctx.moveTo(cx, cy - R); rctx.lineTo(cx, cy + R); rctx.moveTo(cx - R, cy); rctx.lineTo(cx + R, cy); rctx.stroke();
  rctx.strokeStyle = 'rgba(140,210,235,.38)'; rctx.lineWidth = 1;
  for (let b = 0; b < 360; b += 15) {
    const a = b * Math.PI / 180;
    const len = b % 45 === 0 ? 8 : 4;
    rctx.beginPath();
    rctx.moveTo(cx + Math.cos(a) * (R - len), cy + Math.sin(a) * (R - len));
    rctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    rctx.stroke();
  }
  rctx.font = '700 11px Tahoma'; rctx.fillStyle = 'rgba(196,228,242,.85)'; rctx.textAlign = 'center'; rctx.textBaseline = 'middle';
  rctx.fillText('شمال', cx, cy - R + 16);
  rctx.fillText('جنوب', cx, cy + R - 15);
  rctx.fillText('شرق', cx + R - 18, cy);
  rctx.fillText('غرب', cx - R + 18, cy);
  rctx.save();
  rctx.setLineDash([5, 4]);
  rctx.strokeStyle = 'rgba(160,220,255,.34)'; rctx.lineWidth = 1.1;
  rctx.strokeRect(px(-MTN_E), py(-MTN_E), 2 * MTN_E * sc, 2 * MTN_E * sc);
  rctx.restore();
  rctx.beginPath();
  for (let i = 0; i <= 180; i++) {
    const t = (i / 180) * Math.PI * 2, r = borderR(t);
    const x = px(Math.cos(t) * r), y = py(Math.sin(t) * r);
    if (i === 0) rctx.moveTo(x, y); else rctx.lineTo(x, y);
  }
  rctx.closePath();
  rctx.fillStyle = 'rgba(45,120,150,.10)'; rctx.fill();
  rctx.shadowColor = 'rgba(95,216,255,.65)'; rctx.shadowBlur = 5;
  rctx.strokeStyle = 'rgba(120,220,255,.88)'; rctx.lineWidth = 1.5; rctx.stroke();
  rctx.shadowBlur = 0;
  rctx.strokeStyle = 'rgba(95,216,255,.09)'; rctx.lineWidth = 0.8;
  for (const st of stations) { if (st.range) continue; rctx.beginPath(); rctx.moveTo(cx, cy); rctx.lineTo(px(st.x), py(st.z)); rctx.stroke(); }
  for (const st of stations) {
    if (st.beam.visible && st.target) {
      rctx.strokeStyle = 'rgba(127,233,255,.92)'; rctx.lineWidth = 1.5;
      rctx.shadowColor = 'rgba(127,233,255,.9)'; rctx.shadowBlur = 5;
      rctx.beginPath(); rctx.moveTo(px(st.x), py(st.z)); rctx.lineTo(px(st.target.pos.x), py(st.target.pos.z)); rctx.stroke();
      rctx.shadowBlur = 0;
    }
  }
  const pulse = 0.5 + 0.5 * Math.sin(S.time * 6);
  for (const th of threats) {
    if (!th.alive) continue;
    const x = px(th.pos.x), y = py(th.pos.z);
    let vx = 0, vy = 0;
    if (th.vel) { vx = th.vel.x; vy = th.vel.z; }
    else if (typeof th.vx === 'number') { vx = th.vx; vy = th.vz || 0; }
    const vl = Math.hypot(vx, vy);
    if (vl > 0.001) {
      const ux = vx / vl, uy = vy / vl;
      rctx.strokeStyle = 'rgba(255,95,109,.5)'; rctx.lineWidth = 1;
      rctx.beginPath(); rctx.moveTo(x, y); rctx.lineTo(x + ux * 12, y + uy * 12); rctx.stroke();
      rctx.fillStyle = '#ff5f6d';
      rctx.beginPath();
      rctx.moveTo(x + ux * 15, y + uy * 15);
      rctx.lineTo(x - ux * 4 + uy * 3.4, y - uy * 4 - ux * 3.4);
      rctx.lineTo(x - ux * 4 - uy * 3.4, y - uy * 4 + ux * 3.4);
      rctx.closePath(); rctx.fill();
    } else {
      rctx.fillStyle = '#ff5f6d';
      rctx.beginPath(); rctx.arc(x, y, 3, 0, Math.PI * 2); rctx.fill();
    }
    rctx.strokeStyle = 'rgba(255,95,109,' + (0.22 + 0.45 * pulse).toFixed(2) + ')'; rctx.lineWidth = 1;
    rctx.beginPath(); rctx.arc(x, y, 5.5 + pulse * 4, 0, Math.PI * 2); rctx.stroke();
  }
  for (const ms of missileSites) {
    const x = px(ms.x), y = py(ms.z);
    rctx.save(); rctx.translate(x, y); rctx.rotate(Math.PI / 4);
    rctx.fillStyle = ms.ready > 0 ? 'rgba(255,180,84,.45)' : '#ffb454';
    rctx.fillRect(-2.1, -2.1, 4.2, 4.2);
    rctx.restore();
  }
  for (const st of stations) {
    const x = px(st.x), y = py(st.z);
    const mt = !!st.range;
    rctx.fillStyle = st.offline ? '#ff4d5e' : st.state === 'firing' ? '#5fd8ff' : st.coop > 0 ? '#ffb454' : '#57e39b';
    rctx.beginPath(); rctx.arc(x, y, mt ? 1.9 : 3.0, 0, Math.PI * 2); rctx.fill();
    if (mt) {
      rctx.strokeStyle = 'rgba(87,227,155,.28)'; rctx.lineWidth = 0.8;
      rctx.beginPath(); rctx.arc(x, y, 4.2, 0, Math.PI * 2); rctx.stroke();
    }
    if (st.i === S.selected) {
      rctx.strokeStyle = '#ffffff'; rctx.lineWidth = 1.4;
      rctx.beginPath(); rctx.arc(x, y, 6.2, 0, Math.PI * 2); rctx.stroke();
    }
  }
  rctx.save(); rctx.translate(cx, cy);
  rctx.fillStyle = '#ffe6b0'; rctx.strokeStyle = 'rgba(199,164,94,.85)'; rctx.lineWidth = 1.2;
  rctx.beginPath(); rctx.moveTo(0, -6); rctx.lineTo(6, 0); rctx.lineTo(0, 6); rctx.lineTo(-6, 0); rctx.closePath(); rctx.fill(); rctx.stroke();
  rctx.restore();
  const sweep = (S.time * 0.9) % (Math.PI * 2);
  rctx.save(); rctx.translate(cx, cy); rctx.rotate(sweep);
  for (let j = 0; j < 14; j++) {
    const a0 = -j * 0.035, a1 = -(j + 1) * 0.035;
    rctx.fillStyle = 'rgba(110,220,255,' + (0.12 * (1 - j / 14)).toFixed(3) + ')';
    rctx.beginPath(); rctx.moveTo(0, 0); rctx.arc(0, 0, R, a0, a1, true); rctx.closePath(); rctx.fill();
  }
  rctx.strokeStyle = 'rgba(150,235,255,.85)'; rctx.lineWidth = 1.5;
  rctx.shadowColor = 'rgba(110,220,255,.8)'; rctx.shadowBlur = 6;
  rctx.beginPath(); rctx.moveTo(0, 0); rctx.lineTo(R, 0); rctx.stroke(); rctx.shadowBlur = 0;
  rctx.restore();
  rctx.strokeStyle = 'rgba(95,216,255,.5)'; rctx.lineWidth = 2.2;
  rctx.beginPath(); rctx.arc(cx, cy, R - 1.2, 0, Math.PI * 2); rctx.stroke();
  rctx.restore();
}

const $ = id'''
pat = re.compile(r'function drawRadar\(\) \{.*?\n\}\n\nconst \$ = id', re.S)
assert pat.search(s), 'radar block not found'
s = pat.sub(lambda m: new_radar, s, count=1)

n = s.count("document.querySelector('.top-actions').appendChild(")
assert n >= 4, n
s = s.replace("document.querySelector('.top-actions').appendChild(", "document.getElementById('dashTools').appendChild(")

a = "analysisInfo.className = 'panel';\nanalysisInfo.style.cssText = 'position:fixed;top:84px;left:14px;z-index:6;padding:10px 12px;font-size:12px;line-height:1.9;color:#cfe6fa;display:none;max-width:270px';"
b = "analysisInfo.className = 'dash-note';\nanalysisInfo.style.display = 'none';"
assert a in s, 'analysis css'
s = s.replace(a, b, 1)
a = "document.body.appendChild(analysisInfo);"
assert a in s, 'analysis append'
s = s.replace(a, "document.getElementById('dashTools').appendChild(analysisInfo);", 1)

anchor = "btnPresent.onclick = () => {\n  const on = document.body.classList.toggle('present');\n  btnPresent.textContent = on ? 'خروج از ارائه' : 'حالت ارائه';\n};"
assert anchor in s, 'present anchor'
dash = anchor + r'''
const dashEl = $('dashboard'), dashBackdrop = $('dashBackdrop');
const setDash = on => {
  dashEl.classList.toggle('hidden', !on);
  dashBackdrop.classList.toggle('hidden', !on);
};
$('btnDash').onclick = () => setDash(true);
$('btnDashClose').onclick = () => setDash(false);
dashBackdrop.onclick = () => setDash(false);
addEventListener('keydown', e => { if (e.key === 'Escape') setDash(false); });
document.querySelectorAll('.dtab').forEach(tab => {
  tab.onclick = () => {
    document.querySelectorAll('.dtab').forEach(t => t.classList.toggle('on', t === tab));
    document.querySelectorAll('.dtab-panel').forEach(p => p.classList.toggle('on', p.dataset.panel === tab.dataset.tab));
  };
});'''
s = s.replace(anchor, dash, 1)

a = "  $('sActive').textContent = fa(threats.filter(t => t.alive).length);"
assert a in s, 'sActive'
s = s.replace(a, a + "\n  if ($('radarCount')) $('radarCount').textContent = fa(threats.filter(t => t.alive).length) + ' هدف';", 1)

open('sim.js', 'w', encoding='utf-8').write(s)
print('patched ok')
