import io
def rw(p, fn):
    s = io.open(p, encoding='utf-8').read()
    n = fn(s)
    if n == s: raise SystemExit('no change: ' + p)
    io.open(p, 'w', encoding='utf-8', newline='\n').write(n)

OLD = r'''        const st = lblCss(el);
        const x = r.left * sx, y = r.top * sy, w = r.width * sx, h = r.height * sy;
        cx.beginPath();
        if (cx.roundRect) cx.roundRect(x, y, w, h, st.br * k); else cx.rect(x, y, w, h);
        cx.fillStyle = st.bg || 'rgba(12,15,16,.72)';
        cx.fill();
        if (st.bw > 0) { cx.lineWidth = Math.max(1, st.bw * k); cx.strokeStyle = st.bc; cx.stroke(); }
        const fpx = st.px * k;
        cx.font = st.font.replace(/(\d+(?:\.\d+)?)px/, fpx.toFixed(1) + 'px');
        cx.fillStyle = st.col || '#dcdfd8';
        cx.fillText(el.textContent, x + w / 2, y + h / 2 + fpx * 0.03);'''
NEW = r'''        const st = lblCss(el);
        const x = Math.round((r.left - ox) * sx), y = Math.round((r.top - oy) * sy);
        const w = Math.round(r.width * sx), h = Math.round(r.height * sy);
        cx.beginPath();
        if (cx.roundRect) cx.roundRect(x, y, w, h, st.br * sy); else cx.rect(x, y, w, h);
        cx.fillStyle = st.bg;
        cx.fill();
        if (st.bw > 0) { cx.lineWidth = Math.max(1.5, st.bw * sy); cx.strokeStyle = st.bc; cx.stroke(); }
        const fpx = st.px * sy;
        cx.font = st.weight + ' ' + fpx.toFixed(2) + 'px ' + st.family;
        const txt = el.textContent, tx = x + w / 2, ty = y + h / 2;
        cx.lineWidth = Math.max(1.5, fpx * 0.16);
        cx.strokeStyle = st.outline;
        cx.strokeText(txt, tx, ty);
        cx.fillStyle = st.col;
        cx.fillText(txt, tx, ty);'''
def fix(s):
    if OLD not in s: raise SystemExit('label loop block missing')
    return s.replace(OLD, NEW)
rw('sim.js', fix)
print('p128_5 ok')
