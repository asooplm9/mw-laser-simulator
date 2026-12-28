#!/usr/bin/env python3
"""Build city.json.gz (real OpenStreetMap data for Qasr-e Shirin) for the simulator.

Output structure:
  {center:[lat,lon], credit, buildings:[[polygon, height],...], roads:[[highwayType, [[x,z],...]],...],
   trees:[[x,z],...], woods:[[[x,z],...]]}
Coordinates are metres relative to the city centre, x east and z south.
"""
import collections
import gzip
import json
import math
import sys
import time
import urllib.parse
import urllib.request

LAT0, LON0 = 34.5128, 45.5783
KX = 111320.0 * math.cos(math.radians(LAT0))
KZ = 110574.0
OUT = "city.json.gz"
ENDPOINTS = [
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.osm.jp/api/interpreter",
]
QUERIES = [
    # buildings and roads of the city
    """[out:json][timeout:90];
(
  nwr["building"](34.470,45.535,34.555,45.630);
  way["highway"](34.470,45.535,34.555,45.630);
);
out geom;""",
    # trees, woods, forests, parks around the city
    """[out:json][timeout:90];
(
  nwr["natural"="tree"](34.44,45.50,34.58,45.68);
  nwr["natural"="wood"](34.44,45.50,34.58,45.68);
  nwr["landuse"="forest"](34.44,45.50,34.58,45.68);
  nwr["leisure"="park"](34.44,45.50,34.58,45.68);
);
out geom;""",
]


def overpass(query):
    last = None
    for attempt in range(4):
        for url in ENDPOINTS:
            try:
                req = urllib.request.Request(
                    url,
                    data=urllib.parse.urlencode({"data": query}).encode(),
                    headers={"User-Agent": "mw-laser-simulator city data builder (OpenStreetMap ODbL)",
                             "Accept": "application/json"},
                )
                with urllib.request.urlopen(req, timeout=120) as res:
                    data = json.loads(res.read().decode("utf-8"))
                if "elements" in data:
                    return data
            except Exception as exc:  # try the next mirror
                last = exc
        time.sleep(5 + attempt * 5)
    raise RuntimeError("Overpass request failed: %r" % (last,))


def xy(p):
    return [round((p["lon"] - LON0) * KX, 1), round(-(p["lat"] - LAT0) * KZ, 1)]


def dp(pts, eps):
    if len(pts) < 4:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, az = pts[a]
        bx, bz = pts[b]
        dx, dz = bx - ax, bz - az
        length = math.hypot(dx, dz)
        im, md = 0, -1.0
        for i in range(a + 1, b):
            px, pz = pts[i]
            d = abs((px - ax) * dz - (pz - az) * dx) / length if length > 1e-9 else math.hypot(px - ax, pz - az)
            if d > md:
                md, im = d, i
        if md > eps:
            keep[im] = True
            stack.append((a, im))
            stack.append((im, b))
    return [p for p, k in zip(pts, keep) if k]


def area(ring):
    a = 0.0
    for i in range(len(ring) - 1):
        a += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
    return abs(a) / 2


def ring_of(geom, eps):
    r = [xy(p) for p in geom]
    if r and r[0] == r[-1]:
        r = dp(r, eps)
    return r


def height_for(tags, ar):
    levels = tags.get("building:levels")
    if levels:
        try:
            return round(float(levels) * 3.1 + 0.6, 1)
        except ValueError:
            pass
    b = tags.get("building", "yes")
    if b == "apartments":
        h = 13.5 + min(6.0, math.sqrt(ar) * 0.12)
    elif b == "house":
        h = 5.6 + min(1.6, ar / 200.0)
    elif b == "palace":
        h = 11.0
    elif b in ("school", "industrial", "warehouse", "hospital"):
        h = 8.0 + min(3.0, ar / 600.0)
    elif b == "construction":
        h = 5.0
    else:
        h = 5.8 + min(4.2, ar / 190.0)
    return round(h, 1)


def main():
    d1 = overpass(QUERIES[0])
    d2 = overpass(QUERIES[1])
    buildings, roads = [], []
    for e in d1["elements"]:
        t = e.get("tags", {})
        if e["type"] != "way" or "geometry" not in e:
            continue
        if "building" in t:
            r = ring_of(e["geometry"], 0.45)
            if len(r) < 4 or r[0] != r[-1]:
                continue
            ar = area(r)
            if ar < 9:
                continue
            buildings.append([[[x, z] for x, z in r], height_for(t, ar)])
        elif "highway" in t:
            r = ring_of(e["geometry"], 0.8)
            if len(r) >= 2:
                roads.append([t["highway"], [[x, z] for x, z in r]])

    trees, woods, seen = [], [], set()
    for d in (d1, d2):
        for e in d["elements"]:
            t = e.get("tags", {})
            if e["type"] == "node" and t.get("natural") == "tree" and "lon" in e:
                p = xy(e)
                if tuple(p) not in seen:
                    seen.add(tuple(p))
                    trees.append(p)
    for e in d2["elements"]:
        t = e.get("tags", {})
        if e["type"] == "way" and "geometry" in e and (t.get("natural") or t.get("landuse") or t.get("leisure")) in ("wood", "forest", "park"):
            r = ring_of(e["geometry"], 1.2)
            if len(r) >= 4 and r[0] == r[-1] and area(r) > 400:
                woods.append([[x, z] for x, z in r])

    out = {
        "center": [LAT0, LON0],
        "credit": "OpenStreetMap contributors (ODbL), bbox 34.44-34.58 N, 45.50-45.68 E; satellite imagery Esri World Imagery",
        "buildings": buildings,
        "roads": roads,
        "trees": trees,
        "woods": woods,
    }
    raw = json.dumps(out, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    with open(OUT, "wb") as f:
        f.write(gzip.compress(raw, 9, mtime=0))
    types = collections.Counter(r[0] for r in roads)
    print("buildings", len(buildings), "roads", len(roads), dict(types), "trees", len(trees), "woods", len(woods))
    print("raw KB", round(len(raw) / 1024), "gz KB", round(len(gzip.compress(raw, 9)) / 1024), "->", OUT)


if __name__ == "__main__":
    sys.exit(main())
