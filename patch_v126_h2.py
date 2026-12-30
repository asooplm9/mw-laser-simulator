import io
s = io.open('sim.js', encoding='utf-8').read()
old = "  function getRecAudio() {"
assert s.count(old) == 1
new = r"""  // Write the real duration into Segment/Info/Duration so players and Telegram show the full length.
  function fixWebmDuration(buf, durMs) {
    try {
      const u8 = new Uint8Array(buf);
      let top = 0, sid = null;
      while (top < u8.length) {
        const id = ebmlVint(u8, top, true);
        if (!id) break;
        const sz = ebmlVint(u8, top + id.len, false);
        if (!sz) break;
        if (id.value === 0x18538067) { sid = { pos: top, len: id.len }; break; }
        if (sz.unknown) break;
        top = top + id.len + sz.len + sz.value;
      }
      if (!sid) return buf;
      const ssz = ebmlVint(u8, sid.pos + sid.len, false);
      if (!ssz) return buf;
      const segSizePos = sid.pos + sid.len, segData = segSizePos + ssz.len;
      let p = segData, info = null;
      while (p < u8.length) {
        const id = ebmlVint(u8, p, true);
        if (!id) break;
        const sz = ebmlVint(u8, p + id.len, false);
        if (!sz) break;
        const ds = p + id.len + sz.len;
        if (id.value === 0x1549A966 && !sz.unknown) { info = { start: p, ds: ds, end: ds + sz.value }; break; }
        if (sz.unknown) break;
        p = ds + sz.value;
      }
      if (!info || info.end > u8.length) return buf;
      let tc = 1e6, durPos = -1, durSize = 0, q = info.ds;
      while (q < info.end) {
        const id = ebmlVint(u8, q, true);
        if (!id) break;
        const sz = ebmlVint(u8, q + id.len, false);
        if (!sz) break;
        const ds = q + id.len + sz.len, de = ds + sz.value;
        if (de > info.end) break;
        if (id.value === 0x2AD7B1) { let v = 0; for (let i = ds; i < de; i++) v = v * 256 + u8[i]; if (v > 0) tc = v; }
        if (id.value === 0x4489) { durPos = q; durSize = de - q; }
        q = de;
      }
      const newDur = new Uint8Array(11);
      newDur[0] = 0x44; newDur[1] = 0x89; newDur[2] = 0x88;
      new DataView(newDur.buffer).setFloat64(3, (durMs > 0 ? durMs : 1) * 1e6 / tc, false);
      const content = [];
      let q2 = info.ds;
      while (q2 < info.end) {
        if (q2 === durPos) { content.push(newDur); q2 += durSize; continue; }
        const id = ebmlVint(u8, q2, true);
        if (!id) break;
        const sz = ebmlVint(u8, q2 + id.len, false);
        if (!sz) break;
        const de = q2 + id.len + sz.len + sz.value;
        if (de > info.end) break;
        content.push(u8.subarray(q2, de));
        q2 = de;
      }
      if (durPos < 0) content.push(newDur);
      let clen = 0;
      for (const c of content) clen += c.length;
      const isz = ebmlSize(clen);
      const infoOut = new Uint8Array(4 + isz.length + clen);
      infoOut.set([0x15, 0x49, 0xA9, 0x66], 0);
      infoOut.set(isz, 4);
      let o = 4 + isz.length;
      for (const c of content) { infoOut.set(c, o); o += c.length; }
      const delta = infoOut.length - (info.end - info.start);
      const out = new Uint8Array(u8.length + delta);
      out.set(u8.subarray(0, info.start), 0);
      out.set(infoOut, info.start);
      out.set(u8.subarray(info.end), info.start + infoOut.length);
      if (!ssz.unknown) {
        const ns = ssz.value + delta;
        if (ns >= 0) { try { out.set(ebmlSize(ns, ssz.len), segSizePos); } catch (e) {} }
      }
      return out.buffer;
    } catch (e) { return buf; }
  }
  function getRecAudio() {"""
s = s.replace(old, new)
io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patched sim.js helpers 2')
