@@ -517,7 +511,6 @@ const wallEmitters = [];
 
 const geoToWorld = (lat, lon) => ({ x: (lon - CENTER_LON) * 111.32 * Math.cos(CENTER_LAT * Math.PI / 180) / KM_PER_UNIT, z: -(lat - CENTER_LAT) * 111.32 / KM_PER_UNIT });
 const cityLabels = [
-  [34.5128, 45.5783, 'قصر شیرین', '#ffd9a0'],
   [34.4614, 45.8622, 'سرپل ذهاب', '#ffd9a0'],
   [34.1406, 45.9203, 'گیلانغرب', '#ffd9a0'],
   [34.2833, 46.2333, 'کرند غرب', '#ffd9a0'],
@@ -534,13 +527,12 @@ const cityLandmarks = cityLabels.map(([lat, lon, text, color]) => {
 });
 const landmarks = [
   ...cityLandmarks,
-  { pos: new THREE.Vector3(0, 9, 0), text: 'شهر مرکزی · مرکز فرماندهی' },
-  { pos: new THREE.Vector3(Math.cos(2.5) * 24, heightAt(Math.cos(2.5) * 24, Math.sin(2.5) * 24) + 4, Math.sin(2.5) * 24), text: 'بیابان خشک' },
-  { pos: new THREE.Vector3(Math.cos(0.3) * 25, heightAt(Math.cos(0.3) * 25, Math.sin(0.3) * 25) + 4, Math.sin(0.3) * 25), text: 'دشت و جنگل' },
-  { pos: new THREE.Vector3(Math.cos(-1.6) * 68, 1, Math.sin(-1.6) * 68), text: 'دریا' },
+  { pos: new THREE.Vector3(0, 11, 0), text: 'قصر شیرین · مرکز فرماندهی اصلی', color: '#ffd9a0' },
   { pos: new THREE.Vector3(stations[0].x, stations[0].y + 10, stations[0].z), text: 'کوه‌های مرزی · حلقهٔ ایستگاه‌ها' },
 ];
 addGeography(THREE, scene, heightAt, borderR, landmarks);
+// شهر واقعی قصر شیرین از دادهٔ OpenStreetMap
+addRealCity(THREE, scene, heightAt, { kmPerUnit: KM_PER_UNIT }).then(res => { window.__cityInfo = res; });
 
 // ---------- سایت‌های موشکی پدافندی (پشت دیوار لیزری و داخل کشور) ----------
 const missileSites = [];
@@ -1483,7 +1475,6 @@ function animate() {
       p2.needsUpdate = true;
     }
   }
-  water.position.y = -1.5 + Math.sin(t * 0.5) * 0.06;
   for (const st of stations) st.dish.rotation.y += raw * 0.6;
   updateFx(raw);
   updateCamera(raw);
