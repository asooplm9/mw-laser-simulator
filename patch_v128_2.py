import io
def rw(p, fn):
    s = io.open(p, encoding='utf-8').read()
    n = fn(s)
    if n == s: raise SystemExit('no change: ' + p)
    io.open(p, 'w', encoding='utf-8', newline='\n').write(n)

OLD = r'''  function pickMimes(hasAudio) {
    const mp4A = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.4D4028,mp4a.40.2', 'video/mp4;codecs=avc1.4D401F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.42001E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2'];
    const mp4V = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.4D4028', 'video/mp4;codecs=avc1.4D401F', 'video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1.42001E', 'video/mp4;codecs=avc1'];'''
NEW = r'''  function pickMimes(hasAudio) {
    // v128: High profile levels 5.1/5.0/4.2 first, so large boosted frames encode at full quality.
    const mp4A = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.640033,opus', 'video/mp4;codecs=avc1.640032,mp4a.40.2', 'video/mp4;codecs=avc1.640032,opus', 'video/mp4;codecs=avc1.64002A,mp4a.40.2', 'video/mp4;codecs=avc1.64002A,opus', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.640028,opus', 'video/mp4;codecs=avc1.4D4033,mp4a.40.2', 'video/mp4;codecs=avc1.4D4028,mp4a.40.2', 'video/mp4;codecs=avc1.4D401F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.42001E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2'];
    const mp4V = ['video/mp4;codecs=avc1.640033', 'video/mp4;codecs=avc1.640032', 'video/mp4;codecs=avc1.64002A', 'video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.4D4033', 'video/mp4;codecs=avc1.4D4028', 'video/mp4;codecs=avc1.4D401F', 'video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1.42001E', 'video/mp4;codecs=avc1'];'''
def fix(s):
    if OLD not in s: raise SystemExit('pickMimes block missing')
    return s.replace(OLD, NEW)
rw('sim.js', fix)
print('p128_2 ok')
