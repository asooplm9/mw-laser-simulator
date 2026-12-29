import io
s = io.open('sim.js', encoding='utf-8').read()
import re as _re
s, _n = _re.subn(r"\n  \{ pos: new THREE\.Vector3\(stations\[0\]\.x, stations\[0\]\.y \+ 10, stations\[0\]\.z\), text: [^}]*\},", "", s, count=1)
assert _n == 1, 'mountain label not found'


anchor = "const mountainWall = addMountainWall(THREE, scene, heightAt);"
assert anchor in s, 'anchor not found'
snippet = anchor + """
// v87: HQ ring labels and border mountain labels
(function ringsLabels() {
  const names = ['مرکز کنترل عملیات','مرکز کنترل آتش','مرکز کنترل رادار و پدافند','مرکز کنترل ارتباطات','مرکز پشتیبانی و لجستیک','مرکز کنترل اضطراری','مرکز تحلیل داده و اطلاعات','مرکز کنترل سلاح لیزری'];
  const R = 21, n = names.length;
  names.forEach((nm, i) => {
    const a = (i / n) * Math.PI * 2 + 0.35;
    const x = Math.cos(a) * R, z = Math.sin(a) * R;
    const y = heightAt(x, z) + 9 + (i % 2 ? 3.2 : 0);
    landmarks.push({ pos: new THREE.Vector3(x, y, z), text: nm, color: '#9fd6e8', near: 90, small: true });
  });
  const bl = [{ x: 0, z: -146 }, { x: 0, z: 146 }, { x: -146, z: 0 }, { x: 146, z: 0 }];
  const blNames = ['کوه‌های مرزی · شمال', 'کوه‌های مرزی · جنوب', 'کوه‌های مرزی · غرب', 'کوه‌های مرزی · شرق'];
  bl.forEach((p, i) => {
    const y = Math.max(heightAt(p.x, p.z), 0) + 30;
    landmarks.push({ pos: new THREE.Vector3(p.x, y, p.z), text: blNames[i], color: '#d8d2c0', near: 220, small: true });
  });
})();
"""
s = s.replace(anchor, snippet, 1)

old2 = "    if (k.indexOf('مرکز کنترل') === 0 || k.indexOf('مرکز پشتیبانی') === 0 || k.indexOf('مرکز تحلیل') === 0) k = 'مرکز کنترل';\n"
assert old2 in s, 'collapse line not found'
s = s.replace(old2, "", 1)

old3 = "    let k = String(t || '').replace(/\\s*·.*$/, '').replace(/\\s*[۰-۹0-9]+\\s*$/, '').trim();"
assert old3 in s, 'norm line not found'
new3 = """    let raw = String(t || '');
    let k = (raw.indexOf('کوه‌های مرزی') === 0 || raw.indexOf('مرکز کنترل') === 0 || raw.indexOf('مرکز پشتیبانی') === 0 || raw.indexOf('مرکز تحلیل') === 0 || raw === 'مرکز فرماندهی اصلی') ? raw.trim() : raw.replace(/\\s*·.*$/, '').replace(/\\s*[۰-۹0-9]+\\s*$/, '').trim();"""
s = s.replace(old3, new3, 1)

io.open('sim.js', 'w', encoding='utf-8').write(s)
print('patched v87')
