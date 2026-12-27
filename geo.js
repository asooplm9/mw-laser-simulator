// جغرافیای ایران و کشورهای همسایه: فقط افزوده، بدون تغییر دادن چیزهای قبلی
export function addGeography(THREE, scene, heightAt, borderR, landmarks) {
  const V = (t, r, dy) => {
    const x = Math.cos(t) * r, z = Math.sin(t) * r;
    return new THREE.Vector3(x, heightAt(x, z) + (dy || 0), z);
  };

  // دریاها: خزر در شمال، خلیج فارس و دریای عمان در جنوب
  function sea(a0, a1, r0, r1, level, color) {
    const na = 34, nr = 10, pos = [], idx = [];
    for (let i = 0; i <= na; i++) {
      const t = a0 + (a1 - a0) * i / na;
      const rs = Math.max(r0, borderR(t) + 2);
      for (let j = 0; j <= nr; j++) {
        const r = rs + (r1 - rs) * j / nr;
        pos.push(Math.cos(t) * r, level, Math.sin(t) * r);
      }
    }
    for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) {
      const a = i * (nr + 1) + j, b = a + 1, c = a + nr + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.18, metalness: 0.45, transparent: true, opacity: 0.93 }));
    scene.add(m);
    return m;
  }
  const north = -Math.PI / 2;
  sea(north - 0.6, north + 0.5, 0, 84, 3.6, 0x1d6ea6);   // دریای خزر
  sea(1.02, 1.78, 0, 84, 3.1, 0x1b6798);                  // خلیج فارس
  sea(0.52, 1.02, 0, 86, 3.1, 0x1e74a8);                  // دریای عمان

  // کویرها: لکه‌های شن روی زمین
  function disc(t, r, rad, color, nr, na) {
    nr = nr || 6; na = na || 30;
    const cx = Math.cos(t) * r, cz = Math.sin(t) * r;
    const pos = [], idx = [];
    for (let i = 0; i < na; i++) {
      const a = i / na * Math.PI * 2;
      for (let j = 0; j <= nr; j++) {
        const rr = rad * j / nr;
        const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
        pos.push(x, heightAt(x, z) + 0.16, z);
      }
    }
    for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) {
      const a = i * (nr + 1) + j, b = (i + 1) % na * (nr + 1) + j;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.96, metalness: 0.02 }));
    scene.add(m);
    return m;
  }
  disc(-1.1, 19, 7.5, 0xd8b06a);   // دشت کویر
  disc(0.72, 27, 8.5, 0xd3aa63);   // کویر لوت

  // کوه‌ها: البرز در شمال و زاگرس در غرب
  function ridge(t0, t1, r, n, hMax, radMax) {
    const rock = new THREE.MeshStandardMaterial({ color: 0x59647a, roughness: 0.9, metalness: 0.05 });
    const snow = new THREE.MeshStandardMaterial({ color: 0xeef5ff, roughness: 0.8 });
    for (let i = 0; i < n; i++) {
      const t = t0 + (t1 - t0) * (i / (n - 1)) + Math.sin(i * 7.3) * 0.03;
      const rr = r + Math.sin(i * 3.1) * 2.2;
      const x = Math.cos(t) * rr, z = Math.sin(t) * rr;
      const h = hMax * (0.62 + 0.38 * Math.abs(Math.sin(i * 1.7 + 0.5)));
      const rad = radMax * (0.75 + 0.35 * Math.abs(Math.cos(i * 2.3)));
      const y = heightAt(x, z);
      const c = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), rock);
      c.position.set(x, y + h / 2 - 0.3, z); c.rotation.y = i * 0.7; scene.add(c);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.42, h * 0.3, 7), snow);
      cap.position.set(x, y + h * 0.86, z); cap.rotation.y = i * 0.7; scene.add(cap);
    }
  }
  ridge(-1.95, -1.15, 30, 10, 8.5, 3.6);   // البرز
  ridge(1.75, 3.05, 30, 11, 8.0, 3.4);     // زاگرس

  // برچسب کشورهای همسایه و جاهای مهم
  const L = [
    [V(-1.5, 72, 7), 'دریای خزر (شمال)', '#9fe8ff'],
    [V(1.38, 72, 7), 'خلیج فارس (جنوب)', '#9fe8ff'],
    [V(0.76, 74, 7), 'دریای عمان (جنوب شرق)', '#9fe8ff'],
    [V(-1.1, 19, 4), 'دشت کویر', '#ffe0a3'],
    [V(0.72, 27, 4), 'کویر لوت', '#ffe0a3'],
    [V(-1.55, 30, 11), 'رشته‌کوه البرز', '#dfe9ff'],
    [V(2.4, 30, 11), 'رشته‌کوه زاگرس', '#dfe9ff'],
    [V(3.0, 66, 7), 'کشور عراق', '#ffcf8a'],
    [V(-2.6, 66, 7), 'کشور ترکیه', '#ffcf8a'],
    [V(-2.14, 66, 7), 'ارمنستان', '#ffcf8a'],
    [V(-1.92, 67, 7), 'آذربایجان', '#ffcf8a'],
    [V(-0.95, 66, 7), 'ترکمنستان', '#ffcf8a'],
    [V(-0.12, 66, 7), 'افغانستان', '#ffcf8a'],
    [V(0.45, 64, 7), 'پاکستان', '#ffcf8a'],
    [V(1.92, 66, 7), 'کویت و عربستان', '#ffcf8a'],
  ];
  for (const [pos, text, color] of L) landmarks.push({ pos, text, color });
}
