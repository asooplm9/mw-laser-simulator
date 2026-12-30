import io
P = "sim.js"
s = io.open(P, encoding="utf-8").read()
A = "  function getRecAudio() {"
if s.count(A) != 1:
    raise SystemExit("anchor")
C = """          let startT = tr.lastEnd, hasTfdt = false;
          if (tfdt) {
            hasTfdt = true;
            startT = u8[tfdt.ds] === 1 ? mp4U32(u8, tfdt.ds + 4) * 4294967296 + mp4U32(u8, tfdt.ds + 8) : mp4U32(u8, tfdt.ds + 4);
          }
          let sum = 0;
          for (const e of els) {
            if (e.type !== 'trun') continue;
            const f = mp4U32(u8, e.ds) & 0xFFFFFF, n = mp4U32(u8, e.ds + 4);
            let r = e.ds + 8;
            if (f & 0x1) r += 4;
            if (f & 0x4) r += 4;
            let step = 0;
            if (f & 0x100) step += 4;
            if (f & 0x200) step += 4;
            if (f & 0x400) step += 4;
            if (f & 0x800) step += 4;
            if (f & 0x100) { for (let i = 0; i < n && r + 4 <= e.end; i++) { sum += mp4U32(u8, r); r += step; } }
            else sum += n * defDur;
          }
          if (tr.first < 0 && (hasTfdt || sum > 0)) tr.first = startT;
          const endT = startT + sum;
          tr.lastEnd = endT;
          if (endT > tr.fragEnd) tr.fragEnd = endT;
        }
      }
      const wallSec = Math.max(0, durMs || 0) / 1000;
      let maxSec = 0;
      for (const t of tracks) {
        let sec = 0;
        if (t.mdTs > 0 && t.fragEnd > 0) sec = Math.max(0, t.fragEnd - (t.first > 0 ? t.first : 0)) / t.mdTs;
        if (!(sec > 0)) sec = wallSec;
        t.sec = sec;
        if (sec > maxSec) maxSec = sec;
      }
      if (!(maxSec > 0)) return buf;
      const wDur = (pos, is64, val) => {
        val = Math.max(0, Math.round(val));
        if (is64) { dv.setUint32(pos, Math.floor(val / 4294967296), false); dv.setUint32(pos + 4, val >>> 0, false); }
"""
s = s.replace(A, C + A, 1)
io.open(P, "w", encoding="utf-8").write(s)
