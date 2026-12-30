import io
P = "sim.js"
s = io.open(P, encoding="utf-8").read()
a = "          startTT = u8[tfdt.ds] === 1 ? mp4U32(u8, tfdt.ds + 4) * 4294967296 > mp4U32(u8, tfdt.ds + 8) : mp4U32(u8, tfdt.ds + 4);"
b = "            startT = u8[tfdt.ds] === 1 ? mp4U32(u8, tfdt.ds + 4) * 4294967296 + mp4U32(u8, tfdt.ds + 8) : mp4U32(u8, tfdt.ds + 4);"
if s.count(a) != 1:
    raise SystemExit("fix4 anchor a %d" % s.count(a))
s = s.replace(a, b, 1)
c = "          tr.lastEnd = endTT;"
e = "          tr.lastEnd = endT;"
if s.count(c) != 1:
    raise SystemExit("fix4 anchor c %d" % s.count(c))
s = s.replace(c, e, 1)
io.open(P, "w", encoding="utf-8").write(s)
