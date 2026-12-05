// ❄️ AQSh qor xaritasi — bot serverida (GET /qor). Ma'lumot: NOAA ArcGIS `export` rasmlari (CORS shart emas).
//  - Hozir: qor qalinligi — NOHRSC National Snow Analysis (kuniga 4 marta)
//  - Bugun/Ertaga/3-kun: WPC yangi qor prognozi — ≥4 dyuym qor ehtimoli (kuniga 2 marta)
//  - Qishki ogohlantirishlar: NWS watch_warn_adv (jonli); Yo'l xavfi: WPC WSSI (har 2 soat)
// Fon: Esri World Terrain (bo'rtma relyef, qumrang) + chegaralar/shaharlar.
export const QOR_HTML = `<!DOCTYPE html>
<html lang="uz"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#05070c">
<title>AQSh qor xaritasi</title>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>
/* VOICE: yo'l haydovchisi uchun sokin va aniq. IDEA: qog'oz relyef xarita, qor — yorqin, yumshoq dog'.
   PICTURE: butun ekran xarita. COLOUR: qum #d8cbb2 fon, tungi qahva panel #1d1813, qor muz-havorang/binafsha, ogohlantirish pushti.
   TYPE: Overpass. LAYOUT: tepada sarlavha, o'ngda 2 tugma, pastda vaqt chizig'i + qatlamlar. */
:root{--panel:rgba(6,10,20,.78);--ink:#f6efe3;--mute:#c9bca6;--acc:#8fd3ff;--line:rgba(255,255,255,.14)}
*{box-sizing:border-box;min-width:0}
[hidden]{display:none!important}
html,body{margin:0;height:100%;background:#05070c;color:var(--ink);font:15px/1.45 Overpass,system-ui,-apple-system,sans-serif;overflow:hidden}
#map{position:fixed;inset:0;background:#05070c}
.fon{filter:saturate(1.15) contrast(1.08) brightness(.82)}
.st{color:#fff;font:800 12px/1 Overpass,system-ui,sans-serif;letter-spacing:.06em;text-shadow:0 0 3px #000,0 0 6px #000;white-space:nowrap;pointer-events:none;text-align:center}
.soya{mix-blend-mode:multiply}
.qorq{filter:saturate(1.5) brightness(1.2) contrast(1.1) drop-shadow(0 0 4px rgba(190,230,255,.85))}
.yumshoq{filter:blur(1px) saturate(1.6) brightness(1.15)}
.yorqin{filter:blur(2.5px) saturate(1.3) drop-shadow(0 0 8px rgba(120,220,255,.8))}
.yogin{position:absolute;inset:0;z-index:450;pointer-events:none}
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
.row{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.chip{flex:1 1 auto;min-height:40px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--ink);font:inherit;font-weight:700;font-size:13px;padding:4px 8px;cursor:pointer;white-space:nowrap}
.chip[aria-pressed=true]{background:rgba(143,211,255,.22);border-color:var(--acc)}
.chip.ib{flex:0 0 40px;padding:0;font-size:17px}
.leg{margin-top:8px;display:flex;flex-direction:column;gap:6px;max-height:30vh;overflow:auto;padding:0 2px}
.leg .t{font-size:12px;color:var(--mute);font-weight:700}
.sw{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12px}
.sw span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.sw i{width:14px;height:10px;border-radius:3px;display:inline-block;border:1px solid rgba(255,255,255,.3)}
.sw img{width:16px;height:12px}
.yrl{margin-top:8px;max-height:17vh;overflow:auto;padding:0 2px}
.yrl .t{font-size:12px;color:var(--mute);font-weight:700;margin-bottom:4px}
.yrl button{display:flex;width:100%;align-items:center;gap:8px;min-height:40px;padding:2px 6px;border:0;border-bottom:1px solid var(--line);background:none;color:var(--ink);font:inherit;font-size:13.5px;text-align:left;cursor:pointer}
.yrl .m{margin-left:auto;font-weight:800;white-space:nowrap}
.yrl small{color:var(--mute)}
.sh{display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:22px;padding:0 4px;border-radius:5px 5px 9px 9px;background:#1e4fb8;border:2px solid #fff;border-top:5px solid #d22;color:#fff;font:800 11.5px/1 Overpass,system-ui,sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.6)}
.shm{background:none;border:0}
.leaflet-container{font:inherit}
.leaflet-control-attribution{background:rgba(6,10,20,.6)!important;color:#b8c4d6!important;font-size:9.5px}
.leaflet-control-attribution a{color:#bfe4ff!important}
.leaflet-popup-content-wrapper,.leaflet-popup-tip{background:#0b1222;color:var(--ink)}
.leaflet-popup-content{margin:10px 12px;font-size:14px}.leaflet-popup-content b{color:#ffa6d6}
.leaflet-control-zoom{display:none}
</style>
<div class="panel">
  <div class="tl">
    <button class="play" id="play" aria-label="Animatsiya">▶</button>
    <div class="kunlar" id="kunlar">
      <button class="kun" data-t="0" aria-pressed="false">Hozir<small>qor qalinligi</small></button>
      <button class="kun" data-t="1" aria-pressed="true">Bugun<small>qor + yog'ish</small></button>
      <button class="kun" data-t="2" aria-pressed="false">Ertaga<small>qor + yog'ish</small></button>
      <button class="kun" data-t="3" aria-pressed="false">3-kun<small>qor + yog'ish</small></button>
    </div>
  </div>
  <p class="tl-izoh" id="izoh"></p>
  <div class="row">
    <button class="chip" id="b-ogoh" aria-pressed="true">⚠️ Ogohlantirish</button>
    <button class="chip" id="b-yol" aria-pressed="false">🛣 Qorli yo'llar</button>
    <button class="chip" id="b-wssi" aria-pressed="false">🚧 Yo'l xavfi</button>
    <button class="chip" id="b-kos" aria-pressed="false">🛰 Bugungi surat</button>
    <button class="chip ib" id="b-leg" aria-pressed="false" aria-label="Belgilar">ⓘ</button>
  </div>
  <div class="yrl" id="yrl" hidden></div>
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
const IZOH = ["Hozir yerda turgan qor qalinligi (dyuym)", "Yerdagi qor + bugun yog'adigan qor (❄ parchalar)", "Yerdagi qor + ertaga yog'adigan qor (❄ parchalar)", "Yerdagi qor + 3-kuni yog'adigan qor (❄ parchalar)"];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function xabar(t) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(xabar.t); xabar.t = setTimeout(() => (e.hidden = true), 3500); }

const map = L.map('map', { zoomControl: false, minZoom: 2, maxZoom: 10, zoomSnap: 0.1 });
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
// fon: kosmik surat (Esri World Imagery) yoki NASA'ning kechagi haqiqiy surati (VIIRS, bulut va qor ko'rinadi)
map.createPane('fon'); map.getPane('fon').style.zIndex = 150; map.getPane('fon').className += ' fon';
const sunYol = L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', { pane: 'fon', attribution: 'Esri, Maxar · NASA GIBS · NOAA/NWS', maxNativeZoom: 17 }).addTo(map);
const kecha = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
const nasa = L.tileLayer('https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/' + kecha + '/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg', { pane: 'fon', maxNativeZoom: 9 });
map.createPane('chegara'); map.getPane('chegara').style.zIndex = 460; map.getPane('chegara').style.pointerEvents = 'none';
fetch('https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/states-10m.json').then((r) => r.json()).then((us) => {
  const g = topojson.feature(us, us.objects.states); shtatlar = g.features;
  L.geoJSON(g, { pane: 'chegara', interactive: false, style: { color: '#ffffff', weight: 0.9, opacity: 0.55, fill: false } }).addTo(map);
  // shtat qisqartmalari — eng katta bo'lak markazida
  for (const f of g.features) {
    const k = KOD[f.properties.name]; if (!k) continue;
    const c = markaz(f.geometry); if (!c) continue;
    yorliqlar.push([L.marker(c, { pane: 'chegara', interactive: false, icon: L.divIcon({ className: 'st', html: k, iconSize: [30, 14] }) }), KICHIK.includes(k)]);
  }
  yorliqKorsat();
}).catch(() => {});
const KOD = {Alabama:'AL',Arizona:'AZ',Arkansas:'AR',California:'CA',Colorado:'CO',Connecticut:'CT',Delaware:'DE',Florida:'FL',Georgia:'GA',Idaho:'ID',Illinois:'IL',Indiana:'IN',Iowa:'IA',Kansas:'KS',Kentucky:'KY',Louisiana:'LA',Maine:'ME',Maryland:'MD',Massachusetts:'MA',Michigan:'MI',Minnesota:'MN',Mississippi:'MS',Missouri:'MO',Montana:'MT',Nebraska:'NE',Nevada:'NV','New Hampshire':'NH','New Jersey':'NJ','New Mexico':'NM','New York':'NY','North Carolina':'NC','North Dakota':'ND',Ohio:'OH',Oklahoma:'OK',Oregon:'OR',Pennsylvania:'PA','Rhode Island':'RI','South Carolina':'SC','South Dakota':'SD',Tennessee:'TN',Texas:'TX',Utah:'UT',Vermont:'VT',Virginia:'VA',Washington:'WA','West Virginia':'WV',Wisconsin:'WI',Wyoming:'WY'};
let shtatlar = [];
const KICHIK = ['CT', 'DE', 'RI', 'NJ', 'MA', 'NH', 'VT', 'MD'];
const yorliqlar = [];
function markaz(geo) { // eng katta halqaning og'irlik markazi
  const pol = geo.type === 'Polygon' ? [geo.coordinates] : geo.coordinates;
  let best = null, bestA = 0;
  for (const p of pol) { const r = p[0]; let A = 0, x = 0, y = 0;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const t = r[j][0] * r[i][1] - r[i][0] * r[j][1]; A += t; x += (r[j][0] + r[i][0]) * t; y += (r[j][1] + r[i][1]) * t; }
    if (Math.abs(A) > bestA) { bestA = Math.abs(A); best = [y / (3 * A), x / (3 * A)]; } }
  return best;
}
function yorliqKorsat() { const z = map.getZoom(); for (const [m, kich] of yorliqlar) { const kerak = !kich || z >= 5.5; if (kerak && !map.hasLayer(m)) m.addTo(map); else if (!kerak && map.hasLayer(m)) map.removeLayer(m); } }
map.on('zoomend', yorliqKorsat);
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
function arcLayer(url, params, opacity, cls, sifat, maxM) {
  let img = null, on = false, tok = 0, op = opacity, qamrov = null, zoom = null, navbat = null;
  const p = { ...params }, k = sifat || 0.6;
  function draw(majburiy) {
    if (!on) return;
    const z = map.getZoom();
    if (!majburiy && qamrov && zoom === z && qamrov.contains(map.getBounds())) return; // hali qamrovda — so'ramaymiz
    const vb = map.getBounds().pad(0.35); let b = vb, s = map.getSize().multiplyBy(1.7 * k).round();
    if (maxM) { // qor: faqat AQSh to'rtburchagi (Kanada chetidagi kesik oq chiziq bo'lmasin)
      const c = L.latLngBounds([Math.max(b.getSouth(), 24), Math.max(b.getWest(), -126)], [Math.min(b.getNorth(), 49.6), Math.min(b.getEast(), -66)]);
      if (!c.isValid() || c.getSouth() >= c.getNorth() || c.getWest() >= c.getEast()) return;
      const pb = map.latLngToContainerPoint(c.getNorthEast()).subtract(map.latLngToContainerPoint(c.getSouthWest()));
      s = L.point(Math.max(16, Math.abs(pb.x)), Math.max(16, Math.abs(pb.y))).multiplyBy(k * 1.2).round(); b = c;
    }
    const sw = map.options.crs.project(b.getSouthWest()), ne = map.options.crs.project(b.getNorthEast());
    // NOHRSC uzoqda bo'sh rasm beradi (piksel > ~4 km): kerakli aniqlikda so'raymiz (≤ 4000 px)
    if (maxM) { const m = (ne.x - sw.x) / s.x; if (m > maxM) { const f = Math.min(m / maxM, 4000 / s.x, 4000 / s.y); s.x = Math.round(s.x * f); s.y = Math.round(s.y * f); } }
    const q = new URLSearchParams({ bbox: [sw.x, sw.y, ne.x, ne.y].join(','), bboxSR: 3857, imageSR: 3857, size: s.x + ',' + s.y, format: 'png32', transparent: 'true', dpi: 96, f: 'image', _: tok, ...p });
    const ni = L.imageOverlay(url + '/export?' + q, b, { opacity: 0, interactive: false, className: cls || '' });
    yuklanish(1);
    ni.once('load', () => { yuklanish(-1); if (img) map.removeLayer(img); img = ni; img.setOpacity(op); qamrov = vb; zoom = z; if (navbat) { const f = navbat; navbat = null; f(); } });
    ni.once('error', () => { yuklanish(-1); map.removeLayer(ni); xabar("NOAA javob bermadi — ↻ bosing"); });
    ni.addTo(map);
  }
  map.on('moveend', () => draw(false));
  return {
    set(v) { if (v && on) return; on = v; if (on) draw(true); else if (img) { map.removeLayer(img); img = null; qamrov = null; } },
    opacity(v) { op = v; if (img) img.setOpacity(v); },
    yangila() { tok = Date.now(); draw(true); },
    keyin(f) { if (img) f(); else navbat = f; },
    el() { return img && img.getElement() ? { e: img.getElement(), b: img.getBounds() } : null; }, // birinchi rasm kelgach — keyingisini boshlash
  };
}

// vaqt chizig'i kadrlari: hammasi oldindan yuklanadi, almashish — shaffoflik bilan (silliq animatsiya)
const kadr = [arcLayer(SVC.qor, { layers: 'show:3' }, 0, 'qorq', 0.6, 3500)];
// prognoz: NOAA faqat kontur chizadi — poligonlarni olib, o'zimiz oq-ko'k to'ldiramiz
const PRANG = { S: ['#8ff0ff', 0.6], M: ['#3f8cff', 0.68], H: ['#5a2bff', 0.72] }; // «Hozir» ranglari kabi: havorang → ko'k → binafsha
function progLayer(id) {
  const pane = 'prog' + id; map.createPane(pane); const pe = map.getPane(pane); pe.style.zIndex = 420; pe.className += ' yorqin'; pe.style.opacity = 0;
  let gj = null, on = false, ish = null, nav = null, tok = 0;
  function ol() {
    yuklanish(1);
    ish = fetch('/noaa/vector/rest/services/precip/wpc_prob_winter_precip/MapServer/' + id + '/query?where=1%3D1&outFields=outlook&outSR=4326&maxAllowableOffset=0.01&f=geojson&_=' + tok)
      .then((r) => r.json()).then((j) => {
        if (gj) map.removeLayer(gj);
        gj = L.geoJSON(j, { pane, interactive: false, style: (f) => { const k = String(f.properties.outlook || 'S')[0]; const c = PRANG[k] || PRANG.S; return { color: c[0], weight: 2, opacity: 0.9, fillColor: c[0], fillOpacity: c[1] }; } });
        if (on) gj.addTo(map);
        yolKesh = null; if (nav) { const f = nav; nav = null; f(); }
      }).catch(() => xabar("NOAA javob bermadi — ↻ bosing")).finally(() => { yuklanish(-1); ish = null; });
  }
  return {
    set(v) { if (v && on) return; on = v; if (on) { if (gj) gj.addTo(map); else if (!ish) ol(); } else if (gj) map.removeLayer(gj); },
    opacity(v) { pe.style.opacity = v; },
    yangila() { tok = Date.now(); if (on) ol(); },
    keyin(f) { if (gj) f(); else nav = f; },
    el() { return gj ? { gj } : null; },
  };
}
let yolKesh = null; // niqob yo'li (ekran koordinatalari) — xarita siljiganda qayta quriladi
for (const d of [1, 6, 11]) kadr.push(progLayer(d));
const ogoh = arcLayer(SVC.ogoh, { layers: 'show:1', layerDefs: JSON.stringify({ 1: "prod_type IN ('" + QISH.map((x) => x[0]).join("','") + "')" }) }, 0.38);
let wssiObj = null; // Yo'l xavfi: vaqt chizig'idagi kunga mos (Hozir/Bugun → 1-kun)
function wssiQayta() { if (wssiObj) wssiObj.set(false); wssiObj = holat.wssi ? arcLayer(SVC.wssi, { layers: 'show:' + (holat.t || 1) }, 0.55, 'yumshoq') : null; if (wssiObj) wssiObj.set(true); }
const holat = { t: 1, ogoh: true, wssi: false };
kadr[0].set(true);
kadr[0].keyin(() => { ogoh.set(holat.ogoh); kadr[1].set(true); kadr[1].keyin(() => { kadr[2].set(true); kadr[2].keyin(() => kadr[3].set(true)); }); });

// ── Yog'ayotgan qor animatsiyasi (Bugun/Ertaga/3-kun): parchalar faqat prognoz hududida ko'rinadi
const qc = document.createElement('canvas'); qc.className = 'yogin'; map.getContainer().appendChild(qc);
const qx = qc.getContext('2d'); let parcha = [], dpr = 1, harakat = false, oldingi = 0;
function olcham() {
  const s = map.getSize(); dpr = Math.min(2, window.devicePixelRatio || 1);
  qc.width = s.x * dpr; qc.height = s.y * dpr; qc.style.width = s.x + 'px'; qc.style.height = s.y + 'px';
  const n = Math.min(1100, Math.round(s.x * s.y / 520));
  parcha = Array.from({ length: n }, () => { const r = Math.random(); return { x: Math.random() * s.x, y: Math.random() * s.y, r: 1.2 + r * 2.6, v: 0.7 + r * 1.8, f: Math.random() * 6.28, a: 0.55 + r * 0.45 }; });
}
olcham(); map.on('resize', () => { olcham(); yolKesh = null; });
map.on('movestart zoomstart', () => { harakat = true; }); map.on('moveend zoomend', () => { harakat = false; });
function yogin(ts) {
  requestAnimationFrame(yogin);
  if (ts - oldingi < 30) return; oldingi = ts;
  const s = map.getSize(); qx.setTransform(dpr, 0, 0, dpr, 0, 0); qx.clearRect(0, 0, s.x, s.y);
  if (holat.t < 1 || harakat || document.hidden) return;
  const m = kadr[holat.t].el(); if (!m) return;
  const kalit = holat.t + ':' + map.getZoom() + ':' + map.getPixelOrigin().toString() + ':' + map.containerPointToLayerPoint([0, 0]).toString();
  if (!yolKesh || yolKesh.k !== kalit) {
    const pth = new Path2D(); const qut = []; let x1, y1, x2, y2;
    m.gj.eachLayer((l) => { const ll = l.getLatLngs(); const rings = []; (function yig(a) { if (a.length && a[0].lat !== undefined) rings.push(a); else a.forEach(yig); })(ll);
      for (const rg of rings) { x1 = 1e9; y1 = 1e9; x2 = -1e9; y2 = -1e9; rg.forEach((q, i) => { const c = map.latLngToContainerPoint(q); if (c.x < x1) x1 = c.x; if (c.x > x2) x2 = c.x; if (c.y < y1) y1 = c.y; if (c.y > y2) y2 = c.y; i ? pth.lineTo(c.x, c.y) : pth.moveTo(c.x, c.y); }); pth.closePath(); qut.push([x1, y1, x2, y2]); } });
    const sz = map.getSize();
    // har hudud o'z to'rtburchagida (ekranga kesilgan), parcha soni maydoniga qarab — kichik hududda ham zich
    const qb = qut.map((q) => [Math.max(q[0], -10), Math.max(q[1], -10), Math.min(q[2], sz.x + 10), Math.min(q[3], sz.y + 10)]).filter((q) => q[2] > q[0] && q[3] > q[1]);
    yolKesh = { k: kalit, p: pth, q: qb };
    parcha = [];
    for (let qi = 0; qi < qb.length; qi++) { const q = qb[qi], n = Math.max(6, Math.min(600, Math.round((q[2] - q[0]) * (q[3] - q[1]) / 220)));
      for (let i = 0; i < n && parcha.length < 1400; i++) { const r = Math.random(); parcha.push({ q: qi, x: q[0] + Math.random() * (q[2] - q[0]), y: q[1] + Math.random() * (q[3] - q[1]), r: 1.2 + r * 2.6, v: 0.7 + r * 1.8, f: Math.random() * 6.28, a: 0.55 + r * 0.45 }); } }
  }
  const t = ts / 1000;
  qx.globalCompositeOperation = 'source-over';
  for (const p of parcha) {
    p.y += p.v; p.x += Math.sin(t * 0.9 + p.f) * 0.35 + 0.15;
    const B = yolKesh.q[p.q]; if (!B) continue; if (p.y > B[3] + 4) { p.y = B[1] - 4; p.x = B[0] + Math.random() * (B[2] - B[0]); } if (p.x > B[2] + 4) p.x = B[0] - 4;
    if (p.r > 2.2) { qx.fillStyle = 'rgba(10,30,90,.35)'; qx.beginPath(); qx.arc(p.x + 0.6, p.y + 0.8, p.r * 1.25, 0, 6.283); qx.fill(); }
    qx.fillStyle = 'rgba(255,255,255,' + Math.min(1, p.a + 0.2) + ')'; qx.beginPath(); qx.arc(p.x, p.y, p.r, 0, 6.283); qx.fill();
  }
  // niqob: faqat prognoz rasmi bo'yalgan joylarda qoladi
  qx.globalCompositeOperation = 'destination-in'; qx.fillStyle = '#000'; qx.fill(yolKesh.p);
  qx.globalCompositeOperation = 'source-over';
}
requestAnimationFrame(yogin);

function korsat(t) {
  holat.t = t;
  kadr[0].set(true); kadr[t].set(true); // yerdagi qor har doim ostida, ustida yog'ayotgan qor
  kadr.forEach((k, i) => k.opacity(i === 0 ? 0.85 : i === t ? 0.8 : 0));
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
legOl('qor', SVC.qor, 3);
LEG.prog = '<div class="sw"><span><i style="background:#8ff0ff"></i>10–39%</span><span><i style="background:#3f8cff"></i>40–69%</span><span><i style="background:#5a2bff"></i>70%+</span></div>';
function legenda() {
  let h = '<div class="t">Yerdagi qor qalinligi, dyuym (NOHRSC)</div>' + (LEG.qor || '') + (holat.t === 0 ? '' : '<div class="t">Yog\\'adigan qor: 4+ dyuym ehtimoli (WPC)</div>' + (LEG.prog || '<div class="sw"><span><i style="background:#9fd8ff"></i>past</span><span><i style="background:#3d8bff"></i>o\\'rta</span><span><i style="background:#8a2be2"></i>yuqori</span></div>'));
  if (holat.ogoh) h += '<div class="t">Qishki ogohlantirishlar (NWS, jonli)</div><div class="sw">' + QISH.slice(0, 8).map((x) => '<span><i style="background:' + x[1] + '"></i>' + esc(x[2]) + '</span>').join('') + '</div>';
  if (holat.wssi) h += "<div class=\\"t\\">Yo'l xavfi — Winter Storm Severity Index</div><div class=\\"sw\\">" + WSSI_RANG.map((x) => '<span><i style="background:' + x[0] + '"></i>' + esc(x[1]) + '</span>').join('') + '</div>';
  $('leg').innerHTML = h;
}

// ── Qorli interstate yo'llar: NOHRSC qor rasmi (CONUS) har ~1 mil oralab tekshiriladi
const YD = ['#ffe14d', '#ffa52e', '#ff5a3c', '#ff2fa8'], YDN = ['2 dyuymgacha', '2–6 dyuym', '6–12 dyuym', '12+ dyuym'];
const yol = { on: false, qatlam: null, ish: null };
map.createPane('yol'); map.getPane('yol').style.zIndex = 455;
const R = 6378137, merX = (lon) => lon * Math.PI / 180 * R, merY = (lat) => R * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
function mil(a, b) { const t = Math.PI / 180, dl = (b[1] - a[1]) * t, dn = (b[0] - a[0]) * t, h = Math.sin(dl / 2) ** 2 + Math.cos(a[1] * t) * Math.cos(b[1] * t) * Math.sin(dn / 2) ** 2; return 7917.5 * Math.asin(Math.sqrt(h)); }
function ichida(pt, geo) { const pol = geo.type === 'Polygon' ? [geo.coordinates] : geo.coordinates; for (const p of pol) { const r = p[0]; let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > pt[1]) !== (r[j][1] > pt[1]) && pt[0] < (r[j][0] - r[i][0]) * (pt[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; if (c) return true; } return false; }
function shtatOl(pt) { for (const f of shtatlar) { const b = f._b || (f._b = L.geoJSON(f).getBounds()); if (b.contains([pt[1], pt[0]]) && ichida(pt, f.geometry)) return KOD[f.properties.name]; } return ''; }
async function rasmPiksel(src) { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data }; }
async function yolHisob() {
  const B = [-14000000, 2800000, -7300000, 6500000], W = 4000, H = Math.round(W * (B[3] - B[1]) / (B[2] - B[0]));
  const q = new URLSearchParams({ bbox: B.join(','), bboxSR: 3857, imageSR: 3857, size: W + ',' + H, format: 'png32', transparent: 'true', dpi: 96, layers: 'show:3', f: 'image', _: Math.floor(Date.now() / 9e5) });
  const [yj, rb, lj] = await Promise.all([
    fetch('/yollar').then((r) => r.json()),
    fetch('/qor-rasm?' + q).then((r) => { if (!r.ok) throw new Error('rasm'); return r.blob(); }),
    fetch(SVC.qor + '/legend?f=json').then((r) => r.json()).catch(() => ({})),
  ]);
  const img = await rasmPiksel(URL.createObjectURL(rb));
  // legenda ranglari → qalinlik darajasi (0..3)
  const lg = []; const l3 = (lj.layers || []).find((x) => x.layerId === 3) || (lj.layers || [])[0];
  for (const it of (l3 && l3.legend) || []) { try { const p = await rasmPiksel('data:' + it.contentType + ';base64,' + it.imageData); const i = 4 * (Math.floor(p.h / 2) * p.w + Math.floor(p.w / 2)); const n = (String(it.label).match(/[\\d.]+/g) || []).map(Number); if (!n.length || p.d[i + 3] < 50) continue; const lo = n[0]; lg.push([p.d[i], p.d[i + 1], p.d[i + 2], lo < 2 ? 0 : lo < 6 ? 1 : lo < 12 ? 2 : 3]); } catch {} }
  function daraja(lon, lat) {
    const c = Math.floor((merX(lon) - B[0]) / (B[2] - B[0]) * W), r = Math.floor((B[3] - merY(lat)) / (B[3] - B[1]) * H);
    if (c < 0 || r < 0 || c >= W || r >= H) return -1;
    const i = 4 * (r * W + c), d = img.d; if (d[i + 3] < 60) return -1;
    if (!lg.length) return 1;
    let best = 0, bd = 1e9; for (const g of lg) { const e = (g[0] - d[i]) ** 2 + (g[1] - d[i + 1]) ** 2 + (g[2] - d[i + 2]) ** 2; if (e < bd) { bd = e; best = g[3]; } } return best;
  }
  const natija = [], hammasi = L.layerGroup(), qorli = L.layerGroup(), belgi = L.layerGroup();
  for (const [nom, chiz] of Object.entries(yj)) {
    let jami = 0, maks = 0; const sht = new Set(), bo = [], qism = [];
    for (const ln of chiz) {
      L.polyline(ln.map((p) => [p[1], p[0]]), { pane: 'yol', color: '#fff', weight: 1.3, opacity: 0.45, interactive: false }).addTo(hammasi);
      let joriy = null;
      for (let i = 1; i < ln.length; i++) {
        const a = ln[i - 1], b = ln[i], dm = mil(a, b), n = Math.max(1, Math.ceil(dm));
        for (let k = 0; k < n; k++) {
          const t0 = k / n, t1 = (k + 1) / n, p0 = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], p1 = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
          const dz = daraja((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
          if (dz < 0) { joriy = null; continue; }
          jami += dm / n; maks = Math.max(maks, dz);
          if (!joriy || joriy.dz !== dz) { joriy = { dz, pts: [[p0[1], p0[0]]] }; qism.push(joriy); }
          joriy.pts.push([p1[1], p1[0]]);
          if (k % 15 === 0) bo.push(p1);
        }
      }
    }
    if (jami < 3) continue;
    for (const p of bo.filter((_, i) => i % 4 === 0)) { const s = shtatOl(p); if (s) sht.add(s); }
    const r = { nom, mil: Math.round(jami), maks, sht: [...sht], qism };
    const matn = '<b>' + esc(nom) + '</b> — ' + r.mil + ' mil qorli hududdan o\\'tadi<br><small>' + esc(r.sht.join(', ')) + ' · eng qalin: ' + YDN[maks] + '</small>';
    for (const q of qism) { L.polyline(q.pts, { pane: 'yol', color: '#000', weight: 7, opacity: 0.45, interactive: false }).addTo(qorli); L.polyline(q.pts, { pane: 'yol', color: YD[q.dz], weight: 4, opacity: 1 }).bindPopup(matn).addTo(qorli); }
    const eng = qism.reduce((x, y) => (y.pts.length > x.pts.length ? y : x));
    r.markaz = eng.pts[Math.floor(eng.pts.length / 2)]; r.chegara = L.latLngBounds(qism.flatMap((q) => q.pts));
    L.marker(r.markaz, { pane: 'yol', icon: L.divIcon({ className: 'shm', html: '<span class="sh">' + esc(nom.replace('I-', '')) + '</span>', iconSize: [34, 24] }) }).bindPopup(matn).addTo(belgi);
    natija.push(r);
  }
  natija.sort((a, b) => b.mil - a.mil);
  return { natija, hammasi, qorli, belgi };
}
function yolRoyxat(n) {
  const jami = n.reduce((s, r) => s + r.mil, 0);
  $('yrl').innerHTML = '<div class="t">Qorli interstate yo\\'llar — hozir (≈ ' + jami + ' mil)</div>' + (n.length ? n.map((r, i) => '<button data-i="' + i + '"><span class="sh">' + esc(r.nom.replace('I-', '')) + '</span><span>' + esc(r.nom) + '<br><small>' + esc(r.sht.join(', ')) + ' · ' + YDN[r.maks] + '</small></span><span class="m">' + r.mil + ' mil</span></button>').join('') : '<small>Hozir interstate yo\\'llarda qor yo\\'q</small>') + '<small>Yo\\'l bo\\'yida qor yotgan qism (NOHRSC). Yo\\'l tozalangan bo\\'lishi mumkin — 511 ni tekshiring.</small>';
  for (const b of $('yrl').querySelectorAll('button[data-i]')) b.addEventListener('click', () => map.fitBounds(n[+b.dataset.i].chegara, { padding: [30, 30], maxZoom: 8 }));
}
async function yolYoq(v) {
  yol.on = v; $('b-yol').setAttribute('aria-pressed', v); $('yrl').hidden = !v;
  if (!v) { if (yol.qatlam) for (const l of ['hammasi', 'qorli', 'belgi']) map.removeLayer(yol.qatlam[l]); return; }
  if (!yol.ish) { $('yrl').innerHTML = '<small>Yo\\'llar hisoblanmoqda…</small>'; yuklanish(1); yol.ish = yolHisob().finally(() => yuklanish(-1)); }
  try { yol.qatlam = await yol.ish; } catch { yol.ish = null; $('yrl').innerHTML = '<small>Hisoblab bo\\'lmadi — qayta bosing</small>'; return; }
  if (!yol.on) return;
  for (const l of ['hammasi', 'qorli', 'belgi']) yol.qatlam[l].addTo(map);
  yolRoyxat(yol.qatlam.natija);
}
$('b-yol').addEventListener('click', () => yolYoq(!yol.on));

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
$('b-kos').addEventListener('click', () => { const v = !map.hasLayer(nasa); $('b-kos').setAttribute('aria-pressed', v); if (v) { map.removeLayer(sunYol); nasa.addTo(map); xabar('NASA VIIRS · ' + kecha + ' (oq dog\\'lar — qor yoki bulut)'); } else { map.removeLayer(nasa); sunYol.addTo(map); } });
$('b-leg').addEventListener('click', () => { const l = $('leg'); l.hidden = !l.hidden; $('b-leg').setAttribute('aria-pressed', !l.hidden); });
korsat(1);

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
function hammasi() { if (yol.qatlam) { yolYoq(false); yol.ish = null; yol.qatlam = null; } kadr.forEach((k) => k.yangila()); ogoh.yangila(); if (wssiObj) wssiObj.yangila(); vaqtYoz(); }
$('yangila').addEventListener('click', () => { hammasi(); xabar('Yangilandi'); });
vaqtYoz();
setInterval(hammasi, 15 * 60 * 1000);
}
</script>
</body></html>`;
