import io
def rw(p, fn):
    s = io.open(p, encoding='utf-8').read()
    n = fn(s)
    if n == s: raise SystemExit('no change: ' + p)
    io.open(p, 'w', encoding='utf-8', newline='\n').write(n)

OLD = r'''  // v127: draw the WebGL scene and the HTML name labels onto one 2D canvas, so names appear in the video too.
  function lblCss(el) {
    let c = lblStyle.get(el);
    if (c) return c;
    const cs = getComputedStyle(el);
    c = { bg: cs.backgroundColor, bc: cs.borderTopColor, bw: parseFloat(cs.borderTopWidth) || 0, br: parseFloat(cs.borderRadius) || 0, col: cs.color, font: cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily, px: parseFloat(cs.fontSize) || 8 };
    lblStyle.set(el, c);
    return c;
  }'''
NEW = r'''  // v128: draw the WebGL scene and the HTML name labels onto one 2D canvas at full canvas pixels.
  // Labels get bold text, a dark outline and a stronger background only in the video; the page stays the same.
  function parseCol(s) {
    const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/.exec(s || '');
    if (!m) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
  }
  function mixWhite(c, t) { return { r: Math.round(c.r + (255 - c.r) * t), g: Math.round(c.g + (255 - c.g) * t), b: Math.round(c.b + (255 - c.b) * t), a: c.a }; }
  function cssRgba(c) { return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + (Math.round(c.a * 100) / 100) + ')'; }
  function lblCss(el) {
    let c = lblStyle.get(el);
    if (c) return c;
    const cs = getComputedStyle(el);
    const bg = parseCol(cs.backgroundColor) || { r: 12, g: 15, b: 16, a: 0.72 };
    const bc = parseCol(cs.borderTopColor) || { r: 170, g: 178, b: 172, a: 0.22 };
    const col = parseCol(cs.color) || { r: 220, g: 223, b: 216, a: 1 };
    bg.a = Math.max(bg.a, 0.92);
    bc.a = Math.max(bc.a, 0.55);
    c = { bg: cssRgba(bg), bc: cssRgba(bc), bw: Math.max(parseFloat(cs.borderTopWidth) || 0, 1), br: parseFloat(cs.borderRadius) || 0,
      col: cssRgba(mixWhite(col, 0.35)), outline: 'rgba(0,0,0,.85)', weight: Math.max(700, parseFloat(cs.fontWeight) || 400),
      family: cs.fontFamily || 'sans-serif', px: parseFloat(cs.fontSize) || 8 };
    lblStyle.set(el, c);
    return c;
  }'''
def fix(s):
    if OLD not in s: raise SystemExit('lblCss block missing')
    return s.replace(OLD, NEW)
rw('sim.js', fix)
print('p128_3 ok')
