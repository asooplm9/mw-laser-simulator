import io
s = io.open('sim.js', encoding='utf-8').read()
old = "  function getRecAudio() {"
assert s.count(old) == 1
new = r"""  function ebmlVint(u8, pos, isId) {
    if (pos >= u8.length) return null;
    const first = u8[pos];
    if (!first) return null;
    let len = 1, mask = 0x80;
    while (len <= 8 && !(first & mask)) { mask >>= 1; len++; }
    if (len > 8 || pos + len > u8.length) return null;
    if (isId) {
      let v = 0;
      for (let i = 0; i < len; i++) v = v * 256 + u8[pos + i];
      return { value: v, len: len, unknown: false };
    }
    let val = first & (mask - 1);
    let all = val === (mask - 1);
    for (let i = 1; i < len; i++) {
      const b = u8[pos + i];
      val = val * 256 + b;
      if (b !== 0xFF) all = false;
    }
    return { value: val, len: len, unknown: all };
  }
  function ebmlSize(n, fixedLen) {
    let len = fixedLen || 1;
    if (!fixedLen) { while (len < 8 && n >= Math.pow(2, 7 * len) - 1) len++; }
    const out = new Uint8Array(len);
    let v = n;
    for (let i = len - 1; i >= 0; i--) { out[i] = v % 256; v = Math.floor(v / 256); }
    out[0] |= (0x80 >> (len - 1));
    return out;
  }
  function getRecAudio() {"""
s = s.replace(old, new)
io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patched sim.js helpers 1')
