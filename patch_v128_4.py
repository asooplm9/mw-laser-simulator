import io
def rw(p, fn):
    s = io.open(p, encoding='utf-8').read()
    n = fn(s)
    if n == s: raise SystemExit('no change: ' + p)
    io.open(p, 'w', encoding='utf-8', newline='\n').write(n)

OLD = r'''      if (compLast && now - compLast < 28) return;
      compLast = now;
      const cw = canvas.width, ch = canvas.height;
      if (!cw || !ch) return;
      if (comp.width !== cw || comp.height !== ch) { comp.width = cw; comp.height = ch; }
      const cx = compCtx;
      cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.globalAlpha = 1;
      cx.drawImage(canvas, 0, 0, cw, ch);
      if (!showLabels || !S.running) return;
      const sx = cw / (innerWidth || cw), sy = ch / (innerHeight || ch);
      const k = Math.max(sx, sy);
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      try { cx.direction = 'rtl'; } catch (e) {}'''
NEW = r'''      if (compLast && now - compLast < 30) return;
      compLast = now;
      const cw = canvas.width, ch = canvas.height;
      if (!cw || !ch) return;
      if (comp.width !== cw || comp.height !== ch) { comp.width = cw; comp.height = ch; }
      const cx = compCtx;
      cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.globalAlpha = 1;
      cx.imageSmoothingEnabled = false;
      cx.drawImage(canvas, 0, 0, cw, ch);
      cx.imageSmoothingEnabled = true;
      if (!showLabels || !S.running) return;
      // Map CSS pixels to real canvas pixels (devicePixelRatio and boostRes included).
      const cr = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      const ox = (cr && cr.left) || 0, oy = (cr && cr.top) || 0;
      const vw = (cr && cr.width) || innerWidth || cw, vh = (cr && cr.height) || innerHeight || ch;
      const sx = cw / vw, sy = ch / vh;
      cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.miterLimit = 2;
      try { cx.fontKerning = 'normal'; cx.letterSpacing = '0px'; cx.wordSpacing = '0px'; } catch (e) {}
      try { cx.direction = 'rtl'; } catch (e) {}
      try { cx.textRendering = 'geometricPrecision'; } catch (e) {}'''
def fix(s):
    if OLD not in s: raise SystemExit('drawComp head block missing')
    return s.replace(OLD, NEW)
rw('sim.js', fix)
print('p128_4 ok')
