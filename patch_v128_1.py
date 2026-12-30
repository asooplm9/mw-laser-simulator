import io, os
def rw(p, fn):
    s = io.open(p, encoding='utf-8').read()
    n = fn(s)
    if n == s: raise SystemExit('no change: ' + p)
    io.open(p, 'w', encoding='utf-8', newline='\n').write(n)

def fix1(s):
    s = s.replace('?v=127', '?v=128')
    return s.replace(
        "      const target = Math.min(3, Math.max(origRatio, 2560 / longSide));",
        "      const target = Math.min(3.25, Math.max(origRatio, 2560 / longSide));")
rw('sim.js', fix1)
rw('index.html', lambda s: s.replace('?v=127', '?v=128'))

OLD_BR = r'''      const cands = pickMimes(recStream.getAudioTracks().length > 0);
      chunks = [];
      rec = null;
      for (const m of cands) {
        try { rec = new MediaRecorder(recStream, { mimeType: m, videoBitsPerSecond: 24000000, audioBitsPerSecond: 192000 }); break; } catch (e) { rec = null; }
      }
      if (!rec) { try { rec = new MediaRecorder(recStream); } catch (e) { rec = null; } }'''
NEW_BR = r'''      // v128: higher bitrate for sharp text and detail; fall back to the old 24 Mbps if a value is rejected.
      let vbps = 40000000;
      if (comp.width * comp.height > 5000000) vbps = 32000000;
      if (navigator.deviceMemory && navigator.deviceMemory <= 3) vbps = Math.min(vbps, 28000000);
      const brList = [vbps, 32000000, 24000000, 0];
      const cands = pickMimes(recStream.getAudioTracks().length > 0);
      chunks = [];
      rec = null;
      mloop: for (const m of cands) {
        for (const b of brList) {
          try {
            rec = new MediaRecorder(recStream, b ? { mimeType: m, videoBitsPerSecond: b, audioBitsPerSecond: 192000 } : { mimeType: m, audioBitsPerSecond: 192000 });
            break mloop;
          } catch (e) { rec = null; }
        }
      }
      if (!rec) { try { rec = new MediaRecorder(recStream); } catch (e) { rec = null; } }'''
def fix3(s):
    if OLD_BR not in s: raise SystemExit('bitrate block missing')
    return s.replace(OLD_BR, NEW_BR)
rw('sim.js', fix3)
print('p128_1 ok')
