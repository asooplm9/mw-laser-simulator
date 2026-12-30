import io
s = io.open('sim.js', encoding='utf-8').read()

# 5) finishRec: fix WebM header duration, correct file type/extension
a = s.index("  function finishRec() {")
b = s.index("  bRec.onclick = () => {")
assert a < b
fin_new = r"""  async function finishRec() {
    if (recTimer) { clearInterval(recTimer); recTimer = null; }
    bRec.classList.remove('rec-on'); bRec.textContent = 'ضبط ویدیو';
    try { if (recStream) recStream.getTracks().forEach(t => { if (t.kind === 'video') t.stop(); }); } catch (e) {}
    restoreRes();
    const durMs = Math.max(0, (recEnd || Date.now()) - recStart);
    recEnd = 0;
    const type = (rec && rec.mimeType) || 'video/webm';
    const baseType = type.split(';')[0] || 'video/webm';
    const ext = /mp4/i.test(type) ? 'mp4' : 'webm';
    let blob = new Blob(chunks, { type: baseType });
    chunks = [];
    if (!blob.size) { tipShow('چیزی ضبط نشد'); return; }
    if (ext === 'webm') {
      try {
        const fixed = fixWebmDuration(await blob.arrayBuffer(), durMs);
        blob = new Blob([fixed], { type: baseType });
      } catch (e) {}
    }
    const d = new Date(), p2 = n => String(n).padStart(2, '0');
    const name = 'mw-laser-simulator-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds()) + '.' + ext;
    let file = null;
    try { file = new File([blob], name, { type: baseType }); } catch (e) { file = null; }
    const dl = () => {
      try {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = name; a.style.display = 'none';
        document.body.appendChild(a); a.click();
        setTimeout(() => { try { a.remove(); URL.revokeObjectURL(url); } catch (e) {} }, 5000);
        tipShow('ویدیو در پوشهٔ دانلود ذخیره شد');
      } catch (e) { tipShow('ذخیرهٔ ویدیو انجام نشد'); }
    };
    if (file && navigator.canShare && navigator.share) {
      let can = false;
      try { can = navigator.canShare({ files: [file] }); } catch (e) {}
      if (can) {
        tipShow('ویدیو ضبط شد؛ گزینهٔ گالری یا Photos را بزنید');
        navigator.share({ files: [file], title: name }).catch(() => dl());
        return;
      }
    }
    dl();
  }
"""
s = s[:a] + fin_new + s[b:]

io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patched sim.js')
