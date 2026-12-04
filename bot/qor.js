// ❄️ AQSh qor xaritasi — bot serverida (GET /qor). Ma'lumot: NOAA (rasm sifatida, CORS shart emas).
//  - Qor qalinligi: NOHRSC National Snow Analysis (kuniga 4 marta yangilanadi)
//  - Qishki ogohlantirishlar: NWS watch_warn_adv (jonli)
//  - Yo'l xavfi: WPC Winter Storm Severity Index (har 2 soatda), 1/2/3-kun
export const QOR_HTML = `<!DOCTYPE html>
<html lang="uz"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0b1220">
<title>AQSh qor xaritasi</title>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>
/* VOICE: sokin, aniq, haydovchi uchun. IDEA: tungi yo'l xaritasi, qor — yorug' qatlam.
   COLOUR: tun ko'ki #0b1220, qor oq-havorang, ogohlantirish pushti/qizil. TYPE: Overpass. LAYOUT: to'liq ekran xarita, pastda panel. */
:root{--bg:#0b1220;--panel:rgba(12,20,36,.92);--ink:#e8eef7;--mute:#9fb0c8;--acc:#7cc4ff;--line:rgba(255,255,255,.12)}
*{box-sizing:border-box;min-width:0}
html,body{margin:0;height:100%;background:var(--bg);color:var(--ink);font:15px/1.45 Overpass,system-ui,-apple-system,sans-serif;overflow:hidden}
#map{position:fixed;inset:0;background:var(--bg)}
.top{position:fixed;left:0;right:0;top:0;z-index:1000;padding:calc(env(safe-area-inset-top) + 10px) 14px 10px;background:linear-gradient(var(--bg),rgba(11,18,32,0));pointer-events:none}
.top h1{margin:0;font-size:20px;font-weight:800;letter-spacing:.2px}
.top p{margin:2px 0 0;color:var(--mute);font-size:13px}
.panel{position:fixed;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom) + 8px);z-index:1000;background:var(--panel);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid var(--line);border-radius:16px;padding:8px;max-width:560px;margin:0 auto}
.row{gap:6px}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.chip{flex:1 1 auto;min-height:44px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--ink);font:inherit;font-weight:700;font-size:13.5px;padding:6px 10px;cursor:pointer;white-space:nowrap}
.chip.ib{flex:0 0 44px;padding:0;font-size:18px}
.chip[aria-pressed=true]{background:var(--acc);color:#04121f;border-color:transparent}
.days{margin-top:8px}.days .chip{flex:1 1 20%;min-height:38px;font-size:13px}
.leg{margin-top:8px;display:flex;flex-direction:column;gap:6px;max-height:30vh;overflow:auto;padding:0 4px 4px}
.leg[hidden]{display:none}.mini{margin-top:6px;display:flex;align-items:center;gap:6px;font-size:11px;color:var(--mute);padding:0 4px}
.mini .bar{flex:1;height:8px;border-radius:4px;background:linear-gradient(90deg,#b4c8c8,#5cc7c0,#5aa7d6,#4f74d0,#4a3fd0,#6b2fd0,#8f10c8,#b020b0,#a8205a,#8a3b3b)}
.leg .t{font-size:12px;color:var(--mute);font-weight:700}
.sw{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12px;color:var(--ink)}
.sw span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.sw i{width:14px;height:10px;border-radius:3px;display:inline-block;border:1px solid rgba(255,255,255,.25)}
.sw img{width:16px;height:12px;image-rendering:pixelated}
.fab{position:fixed;right:12px;z-index:1000;width:46px;height:46px;border-radius:50%;border:1px solid var(--line);background:var(--panel);color:var(--ink);font-size:20px;cursor:pointer;top:calc(env(safe-area-inset-top) + 64px)}
.fab+.fab{top:calc(env(safe-area-inset-top) + 118px)}
.toast{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 64px);z-index:1001;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:8px 12px;font-size:13px;max-width:80vw;display:none}
.leaflet-container{background:var(--bg);font:inherit}
.leaflet-control-attribution{background:rgba(11,18,32,.7)!important;color:#8aa!important;font-size:10px}
.leaflet-control-attribution a{color:#9cf!important}
.leaflet-popup-content-wrapper,.leaflet-popup-tip{background:#0f1a2e;color:var(--ink)}
.leaflet-popup-content{margin:10px 12px;font-size:14px}
.leaflet-popup-content b{color:#ff9ed2}
.leaflet-control-zoom{display:none}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
</style></head>
<body>
<div id="map"></div>
<div class="top"><h1>❄️ AQSh qor xaritasi</h1><p id="vaqt">NOAA ma'lumoti · yuklanmoqda…</p></div>
<button class="fab" id="men" aria-label="Mening joyim">◎</button>
<button class="fab" id="yangila" aria-label="Yangilash">↻</button>
<div class="toast" id="toast"></div>
<div class="panel">
  <div class="row">
    <button class="chip" id="b-qor" aria-pressed="true">❄️ Qor</button>
    <button class="chip" id="b-ogoh" aria-pressed="true">⚠️ Ogohlantirish</button>
    <button class="chip" id="b-wssi" aria-pressed="false">🛣 Yo'l xavfi</button>
    <button class="chip ib" id="b-leg" aria-expanded="false" aria-label="Belgilar">ⓘ</button>
  </div>
  <div class="row days" id="kunlar" hidden>
    <button class="chip" data-k="1" aria-pressed="true">Bugun</button>
    <button class="chip" data-k="2" aria-pressed="false">Ertaga</button>
    <button class="chip" data-k="3" aria-pressed="false">3-kun</button>
    <button class="chip" data-k="4" aria-pressed="false">1–3 kun</button>
  </div>
  <div class="mini" id="mini"><span>yupqa</span><span class="bar"></span><span>qalin qor</span></div>
  <div class="leg" id="leg" hidden></div>
</div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
{
const NOAA = 'https://mapservices.weather.noaa.gov';
const SVC = {
  qor: NOAA + '/raster/rest/services/snow/NOHRSC_Snow_Analysis/MapServer',
  ogoh: NOAA + '/eventdriven/rest/services/WWA/watch_warn_adv/MapServer',
  wssi: NOAA + '/vector/rest/services/outlooks/wpc_wssi/MapServer',
};
// qishki ogohlantirishlar (NWS ranglari)
const QISH = [
  ['Blizzard Warning', '#ff4500', "Bo'ron (blizzard)"],
  ['Winter Storm Warning', '#ff69b4', "Qishki bo'ron"],
  ['Ice Storm Warning', '#8b008b', 'Muz yomg\\'iri'],
  ['Snow Squall Warning', '#c71585', 'Keskin qor shvali'],
  ['Lake Effect Snow Warning', '#008b8b', "Ko'l qori"],
  ['Winter Weather Advisory', '#7b68ee', 'Qishki ob-havo'],
  ['Winter Storm Watch', '#4682b4', "Bo'ron kutilmoqda"],
  ['Extreme Cold Warning', '#0000ff', 'Qattiq sovuq'],
  ['Cold Weather Advisory', '#afeeee', 'Sovuq'],
  ['Wind Chill Warning', '#b0c4de', 'Sovuq shamol'],
];
const WSSI_RANG = [['Winter Weather Area', '#a3c7ff', 'Ehtiyot bo\\'ling'], ['Minor', '#4f9dfb', 'Kichik'], ['Moderate', '#f6d04d', "O'rta"], ['Major', '#f28a2e', 'Kuchli'], ['Extreme', '#d93a3a', "Juda xavfli"]];

const map = L.map('map', { zoomControl: false, attributionControl: true, minZoom: 2, maxZoom: 10, zoomSnap: 0.25 }).setView([39.5, -98.5], 4);
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/';
L.tileLayer(ESRI + 'World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', { attribution: 'Esri, HERE, Garmin, © OpenStreetMap · NOAA/NWS', maxNativeZoom: 16 }).addTo(map);
map.createPane('yorliq'); map.getPane('yorliq').style.zIndex = 450; map.getPane('yorliq').style.pointerEvents = 'none';
L.tileLayer(ESRI + 'World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { pane: 'yorliq', maxNativeZoom: 16 }).addTo(map);
// butun AQSh (48 shtat) ekranga sig'sin — tepadagi sarlavha va pastdagi panelni hisobga olib
const AQSH = [[24.3, -124.9], [49.4, -66.9]];
function sigdir() { const ph = document.querySelector('.panel').offsetHeight; map.fitBounds(AQSH, { paddingTopLeft: [8, 70], paddingBottomRight: [8, ph + 16] }); }
requestAnimationFrame(sigdir);

// ArcGIS export → bitta rasm (ekran o'lchamida), xarita siljiganda yangilanadi
function arcLayer(url, params, opacity) {
  let img = null, on = false, tok = 0;
  const p = { ...params };
  function draw() {
    if (!on) return;
    const b = map.getBounds(), s = map.getSize();
    const sw = map.options.crs.project(b.getSouthWest()), ne = map.options.crs.project(b.getNorthEast());
    const q = new URLSearchParams({ bbox: [sw.x, sw.y, ne.x, ne.y].join(','), bboxSR: 3857, imageSR: 3857, size: s.x + ',' + s.y, format: 'png32', transparent: 'true', dpi: 96, f: 'image', _: tok, ...p });
    const src = url + '/export?' + q;
    const ni = L.imageOverlay(src, b, { opacity, interactive: false });
    ni.once('load', () => { if (img) map.removeLayer(img); img = ni; });
    ni.once('error', () => { map.removeLayer(ni); xabar('NOAA javob bermadi — ↻ bosing'); });
    ni.addTo(map);
  }
  map.on('moveend', draw);
  return {
    set(v) { on = v; if (on) draw(); else if (img) { map.removeLayer(img); img = null; } },
    param(k, v) { p[k] = v; draw(); },
    yangila() { tok = Date.now(); draw(); },
  };
}
const qor = arcLayer(SVC.qor, { layers: 'show:3' }, 0.82);
const ogoh = arcLayer(SVC.ogoh, { layers: 'show:1', layerDefs: JSON.stringify({ 1: "prod_type IN ('" + QISH.map((x) => x[0]).join("','") + "')" }) }, 0.55);
const wssi = arcLayer(SVC.wssi, { layers: 'show:1' }, 0.6);
const holat = { qor: true, ogoh: true, wssi: false, kun: 1 };

const $ = (id) => document.getElementById(id);
function xabar(t) { const e = $('toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(xabar.t); xabar.t = setTimeout(() => (e.style.display = 'none'), 3500); }
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// qor legendasi — NOAA'ning o'z legendasidan (bo'lmasa oddiy)
let qorLeg = '<div class="sw"><span><i style="background:#cfe8ff"></i>yupqa</span><span><i style="background:#6aa7e8"></i>o\\'rta</span><span><i style="background:#2c4fb3"></i>qalin</span><span><i style="background:#8a2be2"></i>juda qalin</span></div>';
fetch(SVC.qor + '/legend?f=json').then((r) => r.json()).then((j) => {
  const l = (j.layers || []).find((x) => x.layerId === 3) || (j.layers || [])[0];
  if (!l || !l.legend || !l.legend.length) return;
  qorLeg = '<div class="sw">' + l.legend.slice(0, 14).map((x) => '<span><img alt="" src="data:' + esc(x.contentType) + ';base64,' + esc(x.imageData) + '">' + esc(x.label) + '</span>').join('') + '</div>';
  legenda();
}).catch(() => {});

function legenda() {
  let h = '';
  if (holat.qor) h += '<div class="t">Qor qalinligi, dyuym (NOHRSC)</div>' + qorLeg;
  if (holat.ogoh) h += '<div class="t">Qishki ogohlantirishlar (NWS, jonli)</div><div class="sw">' + QISH.slice(0, 8).map((x) => '<span><i style="background:' + x[1] + '"></i>' + esc(x[2]) + '</span>').join('') + '</div>';
  if (holat.wssi) h += '<div class="t">Yo\\'l xavfi — Winter Storm Severity Index</div><div class="sw">' + WSSI_RANG.map((x) => '<span><i style="background:' + x[1] + '"></i>' + esc(x[2]) + '</span>').join('') + '</div>';
  $('leg').innerHTML = h || '<div class="t">Qatlam tanlang</div>';
}
function tugma(id, k, layer) {
  $(id).addEventListener('click', () => {
    holat[k] = !holat[k];
    $(id).setAttribute('aria-pressed', holat[k]);
    layer.set(holat[k]);
    if (k === 'wssi') $('kunlar').hidden = !holat.wssi;
    if (k === 'qor') $('mini').style.display = holat.qor ? '' : 'none';
    legenda(); saqla();
  });
}
$('b-leg').addEventListener('click', () => { const l = $('leg'), o = l.hidden; l.hidden = !o; $('b-leg').setAttribute('aria-expanded', o); $('b-leg').setAttribute('aria-pressed', o); });
tugma('b-qor', 'qor', qor); tugma('b-ogoh', 'ogoh', ogoh); tugma('b-wssi', 'wssi', wssi);
for (const b of document.querySelectorAll('#kunlar .chip')) b.addEventListener('click', () => {
  holat.kun = +b.dataset.k;
  for (const x of document.querySelectorAll('#kunlar .chip')) x.setAttribute('aria-pressed', x === b);
  wssi.param('layers', 'show:' + holat.kun); saqla();
});
function saqla() { try { localStorage.setItem('qor-holat', JSON.stringify(holat)); } catch {} }
try {
  const s = JSON.parse(localStorage.getItem('qor-holat') || 'null');
  if (s) for (const k of ['qor', 'ogoh', 'wssi']) if (typeof s[k] === 'boolean' && s[k] !== holat[k]) $('b-' + k).click();
  if (s && s.kun > 1) document.querySelector('#kunlar .chip[data-k="' + s.kun + '"]')?.click();
} catch {}
qor.set(holat.qor); ogoh.set(holat.ogoh); wssi.set(holat.wssi); legenda();

// xaritaga bosilganda: shu joydagi qishki ogohlantirishlar
map.on('click', async (e) => {
  const p = map.options.crs.project(e.latlng), b = map.getBounds(), s = map.getSize();
  const sw = map.options.crs.project(b.getSouthWest()), ne = map.options.crs.project(b.getNorthEast());
  const q = new URLSearchParams({ geometry: p.x + ',' + p.y, geometryType: 'esriGeometryPoint', sr: 3857, tolerance: 2, mapExtent: [sw.x, sw.y, ne.x, ne.y].join(','), imageDisplay: s.x + ',' + s.y + ',96', layers: 'all:1', returnGeometry: 'false', f: 'json' });
  try {
    const j = await (await fetch(SVC.ogoh + '/identify?' + q)).json();
    const r = (j.results || []).filter((x) => QISH.some((k) => k[0] === x.attributes.prod_type || k[0] === x.attributes['Hazard Type']));
    if (!r.length) return L.popup().setLatLng(e.latlng).setContent("Bu yerda qishki ogohlantirish yo'q").openOn(map);
    const uniq = [...new Map(r.map((x) => [x.attributes.prod_type || x.attributes['Hazard Type'], x.attributes])).values()];
    L.popup().setLatLng(e.latlng).setContent(uniq.map((a) => { const t = a.prod_type || a['Hazard Type']; const u = QISH.find((k) => k[0] === t); return '<b>' + esc(u ? u[2] : t) + '</b><br><small>' + esc(t) + (a.expiration || a.Expiration ? ' · tugaydi: ' + esc(a.expiration || a.Expiration) : '') + '</small>'; }).join('<hr style="border-color:#234">')).openOn(map);
  } catch { /* identify CORS bo'lmasa — jim */ }
});

$('men').addEventListener('click', () => {
  if (!navigator.geolocation) return xabar('Joylashuv mavjud emas');
  navigator.geolocation.getCurrentPosition((p) => {
    const ll = [p.coords.latitude, p.coords.longitude];
    map.setView(ll, 7);
    L.circleMarker(ll, { radius: 8, color: '#fff', weight: 2, fillColor: '#ffb000', fillOpacity: 1 }).addTo(map);
  }, () => xabar('Joylashuvga ruxsat berilmadi'), { enableHighAccuracy: false, timeout: 10000 });
});
$('yangila').addEventListener('click', () => { qor.yangila(); ogoh.yangila(); wssi.yangila(); vaqtYoz(); xabar('Yangilandi'); });
function vaqtYoz() { $('vaqt').textContent = 'NOAA · ' + new Date().toLocaleTimeString('uz', { hour: '2-digit', minute: '2-digit' }) + ' da yuklandi · qor kuniga 4 marta yangilanadi'; }
vaqtYoz();
setInterval(() => { ogoh.yangila(); wssi.yangila(); vaqtYoz(); }, 15 * 60 * 1000); // ogohlantirishlar har 15 daqiqada
}
</script>
</body></html>`;
