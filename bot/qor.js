// ❄️ AQSh qor xaritasi — bot serverida (GET /qor). Ma'lumot: NOAA ArcGIS `export` rasmlari (CORS shart emas).
//  - Hozir: qor qalinligi — NOHRSC National Snow Analysis (kuniga 4 marta)
//  - Bugun/Ertaga/3-kun: WPC yangi qor prognozi — ≥4 dyuym qor ehtimoli (kuniga 2 marta)
//  - Qishki ogohlantirishlar: NWS watch_warn_adv (jonli); Yo'l xavfi: WPC WSSI (har 2 soat)
// Fon: Esri World Terrain (bo'rtma relyef, qumrang) + chegaralar/shaharlar.
export const QOR_HTML = `<!DOCTYPE html>
<html lang="uz"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#2a241c">
<title>AQSh qor xaritasi</title>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>
/* VOICE: yo'l haydovchisi uchun sokin va aniq. IDEA: qog'oz relyef xarita, qor — yorqin, yumshoq dog'.
   PICTURE: butun ekran xarita. COLOUR: qum #d8cbb2 fon, tungi qahva panel #1d1813, qor muz-havorang/binafsha, ogohlantirish pushti.
   TYPE: Overpass. LAYOUT: tepada sarlavha, o'ngda 2 tugma, pastda vaqt chizig'i + qatlamlar. */
:root{--panel:rgba(29,24,19,.9);--ink:#f6efe3;--mute:#c9bca6;--acc:#8fd3ff;--line:rgba(255,255,255,.14)}
*{box-sizing:border-box;min-width:0}
[hidden]{display:none!important}
html,body{margin:0;height:100%;background:#d8cbb2;color:var(--ink);font:15px/1.45 Overpass,system-ui,-apple-system,sans-serif;overflow:hidden}
#map{position:fixed;inset:0;background:#d8cbb2}
.fon{filter:sepia(.5) saturate(1.3) hue-rotate(-10deg) brightness(.93) contrast(1.3)}
.soya{mix-blend-mode:multiply}
.yumshoq{filter:blur(1.2px) saturate(2.2) contrast(1.35) brightness(.92)}
.yorqin{filter:blur(2.2px) saturate(1.5) drop-shadow(0 0 6px rgba(255,255,255,.55))}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
</style></head>
<body>
<style>
.top{position:fixed;left:8px;top:calc(env(safe-area-inset-top) + 8px);z-index:1000;padding:8px 14px;background:var(--panel);border:1px solid var(--line);border-radius:14px;pointer-events:none;max-width:calc(100% - 76px)}
.top h1{margin:0;font-size:18px;font-weight:800;line-height:1.15}
.top p{margin:3px 0 0;color:var(--mute);font-size:12.5px}
.fab{position:fixed;right:10px;z-index:1000;width:46px;height:46px;border-radius:50%;border:1px solid var(--line);background:var(--panel);color:var(--ink);font-size:20px;cursor:pointer}
#men{top:calc(env(safe-area-inset-top) + 10px)}#yangila{top:calc(env(safe-area-inset-top) + 62px)}
.yuk{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 76px);z-index:1001;background:var(--panel);border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-size:12.5px;display:flex;align-items:center;gap:8px}
.yuk span{width:12px;height:12px;border-radius:50%;border:2px solid var(--acc);border-top-color:transparent;animation:aylan .8s linear infinite}
@keyframes aylan{to{transform:rotate(360deg)}}
.toast{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 70px);z-index:1001;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:8px 12px;font-size:13px;max-width:80vw}
</style>
<div id="map"></div>
<div class="top"><h1>❄️ AQSh qor xaritasi</h1><p id="vaqt">NOAA · yuklanmoqda…</p></div>
<button class="fab" id="men" aria-label="Mening joyim">◎</button>
<button class="fab" id="yangila" aria-label="Yangilash">↻</button>
<div class="toast" id="toast" hidden></div>
<div class="yuk" id="yuk" hidden><span></span>NOAA'dan yuklanmoqda…</div>

<style>
.panel{position:fixed;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom) + 8px);z-index:1000;background:var(--panel);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid var(--line);border-radius:18px;padding:10px;max-width:560px;margin:0 auto;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.tl{display:flex;align-items:center;gap:8px}
.play{flex:0 0 48px;height:48px;border-radius:50%;border:0;background:var(--acc);color:#10202c;font-size:20px;cursor:pointer}
.kunlar{flex:1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;position:relative}
.kun{min-height:44px;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--ink);font:inherit;font-weight:700;font-size:13px;cursor:pointer;padding:2px}
.kun small{display:block;font-weight:500;font-size:10.5px;color:var(--mute)}
.kun[aria-pressed=true]{background:#fff;color:#1d1813;border-color:#fff}.kun[aria-pressed=true] small{color:#5d5040}
.tl-izoh{margin:6px 2px 0;font-size:12px;color:var(--mute);min-height:1.4em}
.row{display:flex;gap:6px;margin-top:8px}
.chip{flex:1 1 auto;min-height:40px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--ink);font:inherit;font-weight:700;font-size:13px;padding:4px 8px;cursor:pointer;white-space:nowrap}
.chip[aria-pressed=true]{background:rgba(143,211,255,.22);border-color:var(--acc)}
.chip.ib{flex:0 0 40px;padding:0;font-size:17px}
.leg{margin-top:8px;display:flex;flex-direction:column;gap:6px;max-height:30vh;overflow:auto;padding:0 2px}
.leg .t{font-size:12px;color:var(--mute);font-weight:700}
.sw{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12px}
.sw span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.sw i{width:14px;height:10px;border-radius:3px;display:inline-block;border:1px solid rgba(255,255,255,.3)}
.sw img{width:16px;height:12px}
.leaflet-container{font:inherit}
.leaflet-control-attribution{background:rgba(29,24,19,.6)!important;color:#d8cbb2!important;font-size:9.5px}
.leaflet-control-attribution a{color:#bfe4ff!important}
.leaflet-popup-content-wrapper,.leaflet-popup-tip{background:#1d1813;color:var(--ink)}
.leaflet-popup-content{margin:10px 12px;font-size:14px}.leaflet-popup-content b{color:#ffa6d6}
.leaflet-control-zoom{display:none}
</style>
<div class="panel">
  <div class="tl">
    <button class="play" id="play" aria-label="Animatsiya">▶</button>
    <div class="kunlar" id="kunlar">
      <button class="kun" data-t="0" aria-pressed="true">Hozir<small>qor qalinligi</small></button>
      <button class="kun" data-t="1" aria-pressed="false">Bugun<small>yangi qor</small></button>
      <button class="kun" data-t="2" aria-pressed="false">Ertaga<small>yangi qor</small></button>
      <button class="kun" data-t="3" aria-pressed="false">3-kun<small>yangi qor</small></button>
    </div>
  </div>
  <p class="tl-izoh" id="izoh"></p>
  <div class="row">
    <button class="chip" id="b-ogoh" aria-pressed="true">⚠️ Ogohlantirish</button>
    <button class="chip" id="b-wssi" aria-pressed="false">🛣 Yo'l xavfi</button>
    <button class="chip ib" id="b-leg" aria-pressed="false" aria-label="Belgilar">ⓘ</button>
  </div>
  <div class="leg" id="leg" hidden></div>
</div>

<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script src="https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js"></script>
<script>
{
const NOAA = 'https://mapservices.weather.noaa.gov';
const SVC = {
  qor: NOAA + '/raster/rest/services/snow/NOHRSC_Snow_Analysis/MapServer',
  prog: NOAA + '/vector/rest/services/precip/wpc_prob_winter_precip/MapServer',
  ogoh: NOAA + '/eventdriven/rest/services/WWA/watch_warn_adv/MapServer',
  wssi: NOAA + '/vector/rest/services/outlooks/wpc_wssi/MapServer',
};
const QISH = [
  ['Blizzard Warning', '#ff4500', "Bo'ron (blizzard)"], ['Winter Storm Warning', '#ff69b4', "Qishki bo'ron"],
  ['Ice Storm Warning', '#8b008b', "Muz yomg'iri"], ['Snow Squall Warning', '#c71585', 'Keskin qor shvali'],
  ['Lake Effect Snow Warning', '#008b8b', "Ko'l qori"], ['Winter Weather Advisory', '#7b68ee', 'Qishki ob-havo'],
  ['Winter Storm Watch', '#4682b4', "Bo'ron kutilmoqda"], ['Extreme Cold Warning', '#0000ff', 'Qattiq sovuq'],
  ['Cold Weather Advisory', '#afeeee', 'Sovuq'], ['Wind Chill Warning', '#b0c4de', 'Sovuq shamol'],
];
const WSSI_RANG = [['#a3c7ff', "Ehtiyot bo'ling"], ['#4f9dfb', 'Kichik'], ['#f6d04d', "O'rta"], ['#f28a2e', 'Kuchli'], ['#d93a3a', 'Juda xavfli']];
const KUN = [0, 1, 6, 11]; // prognoz qatlami: Day1/2/3 — ≥4 dyuym qor ehtimoli
const IZOH = ["Hozir yerda turgan qor qalinligi (dyuym)", "Bugun 4+ dyuym yangi qor yog'ish ehtimoli", "Ertaga 4+ dyuym yangi qor yog'ish ehtimoli", "3-kuni 4+ dyuym yangi qor yog'ish ehtimoli"];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function xabar(t) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(xabar.t); xabar.t = setTimeout(() => (e.hidden = true), 3500); }

const map = L.map('map', { zoomControl: false, minZoom: 2, maxZoom: 10, zoomSnap: 0.1 });
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
// fon: qumrang relyef + kuchli tog' soyalari (3D ko'rinish) + nozik yozuvlar
map.createPane('fon'); map.getPane('fon').style.zIndex = 150; map.getPane('fon').className += ' fon';
L.tileLayer(ESRI + 'World_Terrain_Base/MapServer/tile/{z}/{y}/{x}', { pane: 'fon', attribution: 'Esri, USGS · NOAA/NWS', maxNativeZoom: 13 }).addTo(map);
L.tileLayer(ESRI + 'Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}', { pane: 'fon', maxNativeZoom: 16, opacity: 1, className: 'soya' }).addTo(map);
map.createPane('yorliq'); map.getPane('yorliq').style.zIndex = 450; map.getPane('yorliq').style.pointerEvents = 'none';
L.tileLayer(ESRI + 'Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { pane: 'yorliq', maxNativeZoom: 16 }).addTo(map);
map.createPane('chegara'); map.getPane('chegara').style.zIndex = 460; map.getPane('chegara').style.pointerEvents = 'none';
fetch('https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/states-10m.json').then((r) => r.json()).then((us) => {
  const g = topojson.feature(us, us.objects.states);
  L.geoJSON(g, { pane: 'chegara', interactive: false, style: { color: '#4a3726', weight: 1.1, opacity: 0.75, fill: false } }).addTo(map);
}).catch(() => {});
// butun AQSh (48 shtat): telefon tor — bir oz qirqib bo'lsa ham kattaroq ko'rsatamiz
function sigdir() {
  const w = innerWidth, ph = document.querySelector('.panel').offsetHeight;
  if (w < 600) map.setView([38.2, -96.2], Math.log2(w / 256 * 360 / 60));
  else map.fitBounds([[24.3, -124.9], [49.4, -66.9]], { paddingTopLeft: [10, 60], paddingBottomRight: [10, ph + 10] });
}
sigdir();

// ArcGIS export → bitta rasm: ekrandan kengroq (surganda qayta yuklanmaydi), kichikroq o'lchamda (tezroq; qatlam baribir yumshoq)
let kutilmoqda = 0;
function yuklanish(d) { kutilmoqda = Math.max(0, kutilmoqda + d); $('yuk').hidden = kutilmoqda === 0; }
function arcLayer(url, params, opacity, cls, sifat) {
  let img = null, on = false, tok = 0, op = opacity, qamrov = null, zoom = null, navbat = null;
  const p = { ...params }, k = sifat || 0.6;
  function draw(majburiy) {
    if (!on) return;
    const z = map.getZoom();
    if (!majburiy && qamrov && zoom === z && qamrov.contains(map.getBounds())) return; // hali qamrovda — so'ramaymiz
    const b = map.getBounds().pad(0.35), s = map.getSize().multiplyBy(1.7 * k).round();
    const sw = map.options.crs.project(b.getSouthWest()), ne = map.options.crs.project(b.getNorthEast());
    const q = new URLSearchParams({ bbox: [sw.x, sw.y, ne.x, ne.y].join(','), bboxSR: 3857, imageSR: 3857, size: s.x + ',' + s.y, format: 'png32', transparent: 'true', dpi: 96, f: 'image', _: tok, ...p });
    const ni = L.imageOverlay(url + '/export?' + q, b, { opacity: 0, interactive: false, className: cls || '' });
    yuklanish(1);
    ni.once('load', () => { yuklanish(-1); if (img) map.removeLayer(img); img = ni; img.setOpacity(op); qamrov = b; zoom = z; if (navbat) { const f = navbat; navbat = null; f(); } });
    ni.once('error', () => { yuklanish(-1); map.removeLayer(ni); xabar("NOAA javob bermadi — ↻ bosing"); });
    ni.addTo(map);
  }
  map.on('moveend', () => draw(false));
  return {
    set(v) { if (v && on) return; on = v; if (on) draw(true); else if (img) { map.removeLayer(img); img = null; qamrov = null; } },
    opacity(v) { op = v; if (img) img.setOpacity(v); },
    yangila() { tok = Date.now(); draw(true); },
    keyin(f) { if (img) f(); else navbat = f; }, // birinchi rasm kelgach — keyingisini boshlash
  };
}

// vaqt chizig'i kadrlari: hammasi oldindan yuklanadi, almashish — shaffoflik bilan (silliq animatsiya)
const kadr = [arcLayer(SVC.qor, { layers: 'show:3' }, 0, 'yumshoq')];
for (const d of [1, 6, 11]) kadr.push(arcLayer(SVC.prog, { layers: 'show:' + d }, 0, 'yorqin'));
const ogoh = arcLayer(SVC.ogoh, { layers: 'show:1', layerDefs: JSON.stringify({ 1: "prod_type IN ('" + QISH.map((x) => x[0]).join("','") + "')" }) }, 0.38);
let wssiObj = null; // Yo'l xavfi: vaqt chizig'idagi kunga mos (Hozir/Bugun → 1-kun)
function wssiQayta() { if (wssiObj) wssiObj.set(false); wssiObj = holat.wssi ? arcLayer(SVC.wssi, { layers: 'show:' + (holat.t || 1) }, 0.55, 'yumshoq') : null; if (wssiObj) wssiObj.set(true); }
const holat = { t: 0, ogoh: true, wssi: false };
kadr[0].set(true);
kadr[0].keyin(() => { ogoh.set(holat.ogoh); kadr[1].set(true); kadr[1].keyin(() => { kadr[2].set(true); kadr[2].keyin(() => kadr[3].set(true)); }); });

function korsat(t) {
  holat.t = t;
  kadr[t].set(true);
  kadr.forEach((k, i) => k.opacity(i === t ? 0.9 : 0));
  for (const b of document.querySelectorAll('.kun')) b.setAttribute('aria-pressed', +b.dataset.t === t);
  $('izoh').textContent = IZOH[t];
  if (holat.wssi && (wssiObj?.kun !== (t || 1))) { wssiQayta(); wssiObj.kun = t || 1; }
  legenda();
}

// legendalar — NOAA'ning o'z legendasidan
const LEG = {};
function legOl(nom, url, id) {
  fetch(url + '/legend?f=json').then((r) => r.json()).then((j) => {
    const l = (j.layers || []).find((x) => x.layerId === id) || (j.layers || [])[0];
    if (!l || !l.legend) return;
    LEG[nom] = '<div class="sw">' + l.legend.slice(0, 14).map((x) => '<span><img alt="" src="data:' + esc(x.contentType) + ';base64,' + esc(x.imageData) + '">' + esc(x.label) + '</span>').join('') + '</div>';
    legenda();
  }).catch(() => {});
}
legOl('qor', SVC.qor, 3); legOl('prog', SVC.prog, 1);
function legenda() {
  let h = holat.t === 0 ? '<div class="t">Qor qalinligi, dyuym (NOHRSC)</div>' + (LEG.qor || '') : '<div class="t">4+ dyuym qor ehtimoli (WPC)</div>' + (LEG.prog || '<div class="sw"><span><i style="background:#9fd8ff"></i>past</span><span><i style="background:#3d8bff"></i>o\\'rta</span><span><i style="background:#8a2be2"></i>yuqori</span></div>');
  if (holat.ogoh) h += '<div class="t">Qishki ogohlantirishlar (NWS, jonli)</div><div class="sw">' + QISH.slice(0, 8).map((x) => '<span><i style="background:' + x[1] + '"></i>' + esc(x[2]) + '</span>').join('') + '</div>';
  if (holat.wssi) h += "<div class=\\"t\\">Yo'l xavfi — Winter Storm Severity Index</div><div class=\\"sw\\">" + WSSI_RANG.map((x) => '<span><i style="background:' + x[0] + '"></i>' + esc(x[1]) + '</span>').join('') + '</div>';
  $('leg').innerHTML = h;
}

// tugmalar
for (const b of document.querySelectorAll('.kun')) b.addEventListener('click', () => { toxta(); korsat(+b.dataset.t); });
let anim = null;
function toxta() { clearInterval(anim); anim = null; $('play').textContent = '▶'; }
$('play').addEventListener('click', () => {
  if (anim) return toxta();
  $('play').textContent = '❚❚';
  korsat((holat.t + 1) % 4);
  anim = setInterval(() => korsat((holat.t + 1) % 4), 1600);
});
$('b-ogoh').addEventListener('click', () => { holat.ogoh = !holat.ogoh; $('b-ogoh').setAttribute('aria-pressed', holat.ogoh); ogoh.set(holat.ogoh); legenda(); });
$('b-wssi').addEventListener('click', () => { holat.wssi = !holat.wssi; $('b-wssi').setAttribute('aria-pressed', holat.wssi); wssiQayta(); if (wssiObj) wssiObj.kun = holat.t || 1; legenda(); });
$('b-leg').addEventListener('click', () => { const l = $('leg'); l.hidden = !l.hidden; $('b-leg').setAttribute('aria-pressed', !l.hidden); });
korsat(0);

// bosilgan joydagi qishki ogohlantirishlar
map.on('click', async (e) => {
  const p = map.options.crs.project(e.latlng), b = map.getBounds(), s = map.getSize();
  const sw = map.options.crs.project(b.getSouthWest()), ne = map.options.crs.project(b.getNorthEast());
  const q = new URLSearchParams({ geometry: p.x + ',' + p.y, geometryType: 'esriGeometryPoint', sr: 3857, tolerance: 2, mapExtent: [sw.x, sw.y, ne.x, ne.y].join(','), imageDisplay: s.x + ',' + s.y + ',96', layers: 'all:1', returnGeometry: 'false', f: 'json' });
  try {
    const j = await (await fetch(SVC.ogoh + '/identify?' + q)).json();
    const r = (j.results || []).map((x) => x.attributes).filter((a) => QISH.some((k) => k[0] === (a.prod_type || a['Hazard Type'])));
    if (!r.length) return L.popup().setLatLng(e.latlng).setContent("Bu yerda qishki ogohlantirish yo'q").openOn(map);
    const uniq = [...new Map(r.map((a) => [a.prod_type || a['Hazard Type'], a])).values()];
    L.popup().setLatLng(e.latlng).setContent(uniq.map((a) => { const t = a.prod_type || a['Hazard Type']; const u = QISH.find((k) => k[0] === t); const tug = a.expiration || a.Expiration; return '<b>' + esc(u ? u[2] : t) + '</b><br><small>' + esc(t) + (tug ? ' · tugaydi: ' + esc(tug) : '') + '</small>'; }).join('<hr style="border-color:#3a3026">')).openOn(map);
  } catch { /* jim */ }
});

$('men').addEventListener('click', () => {
  if (!navigator.geolocation) return xabar('Joylashuv mavjud emas');
  navigator.geolocation.getCurrentPosition((p) => {
    const ll = [p.coords.latitude, p.coords.longitude];
    map.setView(ll, 7);
    L.circleMarker(ll, { radius: 8, color: '#fff', weight: 2, fillColor: '#ff8a00', fillOpacity: 1 }).addTo(map);
  }, () => xabar('Joylashuvga ruxsat berilmadi'), { timeout: 10000 });
});
function vaqtYoz() { $('vaqt').textContent = 'NOAA · ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' da yangilandi'; }
function hammasi() { kadr.forEach((k) => k.yangila()); ogoh.yangila(); if (wssiObj) wssiObj.yangila(); vaqtYoz(); }
$('yangila').addEventListener('click', () => { hammasi(); xabar('Yangilandi'); });
vaqtYoz();
setInterval(hammasi, 15 * 60 * 1000);
}
</script>
</body></html>`;
