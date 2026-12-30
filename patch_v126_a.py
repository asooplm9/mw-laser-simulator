import io
s = io.open('sim.js', encoding='utf-8').read()

# 1) state vars: add recEnd
old = "let rec = null, chunks = [], recStream = null, recTimer = null, recStart = 0, origRatio = 0;"
new = "let rec = null, chunks = [], recStream = null, recTimer = null, recStart = 0, recEnd = 0, origRatio = 0;"
assert s.count(old) == 1
s = s.replace(old, new)

# 2) replace pickMime with MP4-first candidate list
pick = "  function " + "pickMime" + "() {"
a = s.index(pick)
b = s.index("  function getRecAudio() {")
assert a < b
mime_new = r"""  function pickMimes(hasAudio) {
    const mp4A = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.4D4028,mp4a.40.2', 'video/mp4;codecs=avc1.4D401F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.42001E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2'];
    const mp4V = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.4D4028', 'video/mp4;codecs=avc1.4D401F', 'video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1.42001E', 'video/mp4;codecs=avc1'];
    const webm = hasAudio ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'] : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const list = (hasAudio ? mp4A.concat(mp4V) : mp4V).concat(['video/mp4'], webm);
    const out = [];
    for (const m of list) { try { if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) out.push(m); } catch (e) {} }
    return out;
  }
"""
s = s[:a] + mime_new + s[b:]

io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patched sim.js a')
