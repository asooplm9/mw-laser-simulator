import io
s = io.open('sim.js', encoding='utf-8').read()

# 3) startRec: try MP4 candidates first, then WebM; fall back to default recorder
old = """      const mime = pickMime();
      chunks = [];
      rec = mime ? new MediaRecorder(recStream, { mimeType: mime, videoBitsPerSecond: 24000000, audioBitsPerSecond: 192000 }) : new MediaRecorder(recStream);
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = finishRec;
      rec.start(1000);
      recStart = Date.now();"""
new = """      const cands = pickMimes(recStream.getAudioTracks().length > 0);
      chunks = [];
      rec = null;
      for (const m of cands) {
        try { rec = new MediaRecorder(recStream, { mimeType: m, videoBitsPerSecond: 24000000, audioBitsPerSecond: 192000 }); break; } catch (e) { rec = null; }
      }
      if (!rec) { try { rec = new MediaRecorder(recStream); } catch (e) { rec = null; } }
      if (!rec) throw new Error('MediaRecorder failed');
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = finishRec;
      rec.start(1000);
      recStart = Date.now();
      recEnd = 0;"""
assert s.count(old) == 1
s = s.replace(old, new)

# 4) stopRec: remember stop time
old = """  function stopRec() {
    try { if (rec && rec.state !== 'inactive') rec.stop(); } catch (e) {}"""
new = """  function stopRec() {
    try { if (recStart && !recEnd) recEnd = Date.now(); } catch (e) {}
    try { if (rec && rec.state !== 'inactive') rec.stop(); } catch (e) {}"""
assert s.count(old) == 1
s = s.replace(old, new)

io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patched sim.js b')
