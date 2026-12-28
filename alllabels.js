// برچسب نام همهٔ سامانه‌ها و تونل‌ها
export function addAllLabels(THREE, heightAt, landmarks, ctx) {
  const fa = n => new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 }).format(n);
  const stations = ctx.stations || [];
  const mw = ctx.mountainWall;

  // ایستگاه‌های مرکزی
  let ci = 0;
  for (const st of stations) {
    if (st.range) continue;
    ci++;
    landmarks.push({ pos: new THREE.Vector3(st.x, st.y + 6.5, st.z), text: 'ایستگاه مرکزی ' + fa(ci), color: '#9fd6e8', near: 170, small: true });
  }

  // ایستگاه‌های لیزری کوهستان و تونل ریلی هر کدام
  let mi = 0;
  for (const ms of stations) {
    if (!ms.range) continue;
    mi++;
    landmarks.push({ pos: new THREE.Vector3(ms.x, ms.y + 8.5, ms.z), text: 'ایستگاه کوهستانی ' + fa(mi), color: '#8fe8ff', near: 95, small: true });
    const len = Math.hypot(ms.x, ms.z) || 1;
    const tx = -(ms.z / len), tz = (ms.x / len);
    const px = ms.x + tx * 5.2, pz = ms.z + tz * 5.2;
    landmarks.push({ pos: new THREE.Vector3(px, heightAt(px, pz) + 6.5, pz), text: 'تونل ریلی ایستگاه کوهستانی ' + fa(mi), color: '#cfd8c8', near: 48, small: true });
  }

  // مراکز فرماندهی روی دامنه و تونل پناه هر کدام
  if (mw && mw.hqPts) {
    mw.hqPts.forEach((h, i) => {
      landmarks.push({ pos: new THREE.Vector3(h.x, h.y + 4.8, h.z), text: 'مرکز فرماندهی دامنه ' + fa(i + 1), color: '#ffd9a0', near: 60, small: true });
      const len = Math.hypot(h.x, h.z) || 1;
      const px = h.x - (h.x / len) * 3.4, pz = h.z - (h.z / len) * 3.4;
      landmarks.push({ pos: new THREE.Vector3(px, heightAt(px, pz) + 4.2, pz), text: 'تونل پناه مرکز دامنه ' + fa(i + 1), color: '#cfd8c8', near: 42, small: true });
    });
  }

  // تونل پناه برج‌های رادار
  const radars = [['شرق', 141, 0], ['غرب', -141, 0], ['جنوب', 0, 141], ['شمال', 0, -141]];
  for (const [name, rx, rz] of radars) {
    const len = Math.hypot(rx, rz) || 1;
    const px = rx - (rx / len) * 3.2, pz = rz - (rz / len) * 3.2;
    landmarks.push({ pos: new THREE.Vector3(px, heightAt(px, pz) + 4.2, pz), text: 'تونل پناه برج رادار · ' + name, color: '#cfd8c8', near: 45, small: true });
  }
}
