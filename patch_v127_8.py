import io,json,base64
P="sim.js"
s=io.open(P,encoding="utf-8").read()
B="""
W1siICAgICAgICB0aXBTaG93KCfZiNuM2K/bjNmIINi22KjYtyDYtNiv2Jsg2q/YstuM2YbZh9mUINqv2KfZhNix24wg24zY
pyBQaG90b3Mg2LHYpyDYqNiy2YbbjNivJyk7XG4iLCAiICAgICAgICB0aXBTaG93KCfZiNuM2K/bjNmIINi22KjYtyDYtNiv
ICgnICsgaW5mb1R4dCArICcp2Jsg2q/YstuM2YbZh9mUINqv2KfZhNix24wg24zYpyBQaG90b3Mg2LHYpyDYqNiy2YbbjNiv
Jyk7XG4iXSwgWyIgIHdpbmRvdy5fX3JlY0lzT24gPSAoKSA9PiAhIShyZWMgJiYgcmVjLnN0YXRlID09PSAncmVjb3JkaW5n
Jyk7XG59KSgpO1xuIiwgIiAgd2luZG93Ll9fcmVjQ29tcEZyYW1lID0gZHJhd0NvbXA7XG4gIHdpbmRvdy5fX3JlY0lzT24g
PSAoKSA9PiAhIShyZWMgJiYgcmVjLnN0YXRlID09PSAncmVjb3JkaW5nJyk7XG59KSgpO1xuIl0sIFsiICBpZiAoY29tcG9z
ZXIpIGNvbXBvc2VyLnJlbmRlcigpOyBlbHNlIHJlbmRlcmVyLnJlbmRlcihzY2VuZSwgY2FtZXJhKTtcbn1cbiIsICIgIGlm
IChjb21wb3NlcikgY29tcG9zZXIucmVuZGVyKCk7IGVsc2UgcmVuZGVyZXIucmVuZGVyKHNjZW5lLCBjYW1lcmEpO1xuICBp
ZiAod2luZG93Ll9fcmVjQ29tcEZyYW1lKSB3aW5kb3cuX19yZWNDb21wRnJhbWUoKTtcbn1cbiJdXQ==
"""
R=json.loads(base64.b64decode("".join(B.split())).decode("utf-8"))
for o,n in R:
    if s.count(o)!=1: raise SystemExit("bad anchor")
    s=s.replace(o,n,1)
io.open(P,"w",encoding="utf-8").write(s)
