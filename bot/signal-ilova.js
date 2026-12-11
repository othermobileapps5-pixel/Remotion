// 📈 Tomy signallari — Telegram mini-ilova (GET /signal). Ma'lumot: GET /signal/data?kind=opsion|aksiya|kripto (bot/signal.js).
// Faqat signal ko'rsatadi, savdo qilmaydi. Balans va xavf % telefonda (localStorage) saqlanadi, tikish shundan hisoblanadi.
// Diqqat: sahifa JS ichida backtick va "${" ishlatilmaydi (bu fayl o'zi template literal).
export const SIGNAL_HTML = `<!DOCTYPE html>
<html lang="uz"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0b0c0f">
<title>Tomy signallari</title>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
/* VOICE: savdo terminali — qorong'i, aniq raqamlar. IDEA: har signal — bitta karta, opsionda foyda/zarar grafigi.
   COLOUR: qora #0b0c0f, karta #15171b, yashil #3fbf4f, qizil #e5534b, binafsha #9b6cf2.
   TYPE: Inter. LAYOUT: tepada sarlavha va balans, kartalar, pastda 3 ta tab. */
:root{--bg:#0b0c0f;--card:#15171b;--line:#2a2d34;--ink:#f3f4f6;--mute:#9aa0aa;--g:#3fbf4f;--r:#e5534b;--p:#9b6cf2;--o:#f29a38}
*{box-sizing:border-box;min-width:0}
html,body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 Inter,system-ui,-apple-system,sans-serif}
header{position:sticky;top:0;z-index:5;background:rgba(11,12,15,.94);backdrop-filter:blur(8px);padding:calc(10px + env(safe-area-inset-top)) 16px 10px;border-bottom:1px solid var(--line)}
.top{display:flex;align-items:center;gap:10px}
.logo{width:38px;height:38px;border-radius:50%;border:2px solid var(--g);display:grid;place-items:center;color:var(--g);font-weight:800}
h1{font-size:20px;margin:0;flex:1;font-weight:800}
.bal{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:8px 12px;font:600 13px Inter,sans-serif;min-height:40px}
.sub{display:flex;justify-content:space-between;color:var(--mute);font-size:12px;margin-top:6px}
main{padding:12px 12px calc(96px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px;max-width:640px;margin:0 auto}
.c{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px}
.h{display:flex;align-items:center;gap:10px}
.ic{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:13px;flex:none}
.t{font-weight:700;font-size:17px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.t small{color:var(--mute);font-weight:600}
.pill{border:1.5px solid var(--p);color:var(--p);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700;white-space:nowrap}
.g{color:var(--g)}.r{color:var(--r)}.m{color:var(--mute)}
.row{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}
.lbl{font-size:12px;font-weight:600}
.big{font-size:20px;font-weight:800;white-space:nowrap}
.kv{display:flex;justify-content:space-between;gap:8px;font-size:14px;padding:2px 0}
.kv b{font-weight:700;white-space:nowrap}
.sep{border-left:1px solid var(--line);padding-left:12px}
.chart{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:10px;margin-top:10px;align-items:center}
.chart svg{width:100%;height:130px;display:block}
.foot{border-top:1px solid var(--line);margin-top:12px;padding-top:10px;display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;font-size:13px}
.why{color:var(--mute);font-size:12.5px;margin-top:8px}
.tik{margin-top:0;display:flex;flex-direction:column;justify-content:center;min-height:44px;background:linear-gradient(0deg,rgba(63,191,79,.14),rgba(63,191,79,.14)),#15171b;border:1.5px solid var(--g);border-radius:10px;padding:4px 9px}
.tik.warn{border-color:var(--o);background:rgba(242,154,56,.12)}
.tik .tl{font-size:9.5px;font-weight:800;letter-spacing:.08em;color:var(--g)}
.tik.warn .tl{color:var(--o)}
.tik .tv{font-size:14px;font-weight:800;line-height:1.1;white-space:nowrap}
.tik .tq{color:var(--mute);font-size:11px;line-height:1.25}
.tik .tr{font-size:11px;font-weight:700;line-height:1.25;white-space:nowrap}
.stake{margin-top:10px;background:rgba(63,191,79,.1);border:1px solid rgba(63,191,79,.35);border-radius:12px;padding:9px 11px;font-size:13.5px}
.stake.warn{background:rgba(242,154,56,.1);border-color:rgba(242,154,56,.4)}
.conf{height:5px;border-radius:9px;background:var(--line);overflow:hidden;margin-top:10px}.conf b{display:block;height:100%;background:var(--g)}
nav{position:fixed;left:0;right:0;bottom:0;display:grid;grid-template-columns:repeat(4,1fr);background:#101215;border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom);z-index:6}
nav button{background:none;border:0;color:var(--mute);font:600 12px Inter,sans-serif;min-height:62px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
nav button.on{color:var(--g)}
nav svg{width:22px;height:22px}
.duo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;margin-top:8px}
.badge{border-radius:10px;padding:4px 9px;color:#fff;display:flex;flex-direction:column;justify-content:center;min-height:44px}
.badge b{font-size:14px;font-weight:800;white-space:nowrap}
.badge span{font-size:11px;font-weight:600;line-height:1.25}
.badge.buy{background:#1f8f3a}.badge.sell{background:#c23b34}.badge.vol{background:#7a4fd6}.badge.uzoq{background:#1d6fb8}
.nm{color:var(--mute);font-size:12.5px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chips{display:flex;gap:8px}
.chip{flex:1;min-height:42px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--mute);font:700 14px Inter,sans-serif}
.chip.on{background:var(--g);border-color:var(--g);color:#06210a}
.sek{display:flex;gap:6px;overflow-x:auto;padding:2px 0 4px;scrollbar-width:none}.sek::-webkit-scrollbar{display:none}
.sek button{flex:none;min-height:36px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--mute);font:600 13px Inter,sans-serif;padding:0 12px;white-space:nowrap}
.sek button.on{background:#1d6fb8;border-color:#1d6fb8;color:#fff}
.nega{margin-top:10px;width:100%;min-height:40px;border-radius:10px;border:1px solid var(--line);background:#1b1e23;color:var(--ink);font:600 13.5px Inter,sans-serif}
.sabl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;font-size:14px}.sabl li{display:flex;gap:8px}
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.tile{border-radius:16px;padding:12px;color:#fff}
.tile .tl{font-size:12px;font-weight:700;opacity:.9}.tile .tv{font-size:24px;font-weight:800;line-height:1.2}
.pos{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line)}
.pos:first-of-type{border-top:0}
.pos .tag{font-size:11px;font-weight:800;border-radius:8px;padding:3px 7px;color:#fff;flex:none}
.pos .info{flex:1}.pos .info b{font-size:15px}.pos .pl{text-align:right;font-weight:800;white-space:nowrap}
.eq svg{width:100%;height:140px;display:block}
.note{color:var(--mute);font-size:12px;text-align:center;padding:4px 8px}
.sk{height:150px;border-radius:18px;background:linear-gradient(90deg,#15171b,#1c1f24,#15171b);background-size:200% 100%;animation:sh 1.2s infinite}
@keyframes sh{to{background-position:-200% 0}}
@media(prefers-reduced-motion:reduce){.sk{animation:none}}
dialog{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:18px;padding:16px;width:min(92vw,360px)}
dialog::backdrop{background:rgba(0,0,0,.6)}
label{display:block;font-size:13px;color:var(--mute);margin:10px 0 4px}
input{width:100%;font:16px Inter,sans-serif;background:#0f1114;color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:10px;min-height:44px}
.btn{width:100%;margin-top:14px;min-height:46px;border:0;border-radius:12px;background:var(--g);color:#06210a;font:700 16px Inter,sans-serif}
.refresh{background:none;border:1px solid var(--line);color:var(--mute);border-radius:999px;padding:4px 10px;font:600 12px Inter,sans-serif}
button:focus-visible,input:focus-visible{outline:2px solid var(--g);outline-offset:2px}
</style></head>
<body>
<header>
  <div class="top"><div class="logo" aria-hidden="true">T</div><h1>Tomy signallari</h1><button class="bal" id="balBtn" aria-label="Balans va xavf">$1,000 · 1%</button></div>
  <div class="sub"><span><b id="title">Aksiyalar</b> · <span id="jami">20</span><span id="subt"> ta tekshirildi · faqat aniq yurishlilari</span></span><span><span id="vaqt"></span> <button class="refresh" id="yangila">Yangilash</button></span></div>
</header>
<main id="list"><div class="sk"></div><div class="sk"></div><div class="sk"></div></main>
<nav role="tablist">
  <button data-k="opsion" role="tab"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 4v16h18"/><path d="M6 8l4 8 4-6 5 6"/></svg>Optionlar</button>
  <button data-k="aksiya" role="tab"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>Aksiyalar</button>
  <button data-k="kripto" role="tab"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9.5 8h4a2 2 0 010 4h-4m0 0h4.5a2 2 0 010 4H9.5V8m1.5-2v2m0 8v2m2.5-12v2m0 8v2"/></svg>Kripto</button>
  <button data-k="demo" role="tab"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 15l3-3 3 2 4-5"/></svg>Demo hisob</button>
</nav>
<dialog id="sab" aria-labelledby="sabT"><b id="sabT" style="font-size:16px;display:block;margin-bottom:8px"></b><ul id="sabL" class="sabl"></ul><form method="dialog"><button class="btn">Yopish</button></form></dialog>
<dialog id="dlg"><form method="dialog" id="frm">
  <b style="font-size:17px">Balans va xavf</b>
  <label for="bal">Savdoga ajratgan pulingiz ($)</label><input id="bal" inputmode="decimal" placeholder="5000">
  <label for="xavf">Bitta savdoda xavf (%) — stopgacha yo'qotish</label><input id="xavf" inputmode="decimal" placeholder="1">
  <p id="err" class="r" style="font-size:13px;margin:8px 0 0" role="alert"></p>
  <button class="btn" value="ok">Saqlash</button>
</form></dialog>
<script>
{
const tg = window.Telegram && Telegram.WebApp; if (tg) { tg.ready(); tg.expand(); }
const NOM = { opsion: 'Optionlar', aksiya: 'Aksiyalar', kripto: 'Kripto', demo: 'Demo hisob' };
let bolim = 'sig', sektor = '';
const SEK = { 'Information Technology': 'Texnologiya', Technology: 'Texnologiya', 'Health Care': 'Sog\\'liq', Financials: 'Moliya', Financial: 'Moliya',
  'Consumer Discretionary': 'Iste\\'mol', 'Consumer Staples': 'Kundalik tovar', Industrials: 'Sanoat', Energy: 'Energetika', Materials: 'Xomashyo',
  'Basic Materials': 'Xomashyo', 'Real Estate': 'Ko\\'chmas mulk', Utilities: 'Kommunal', 'Communication Services': 'Aloqa va media', Telecommunications: 'Aloqa va media' };
const sekNom = (x) => (x ? SEK[x] || x : '');
const RANG = { BTC: '#f7931a', ETH: '#627eea', SOL: '#14f195', XRP: '#9aa0aa', DOGE: '#c2a633', ADA: '#3b6fe0', AVAX: '#e84142', LINK: '#2a5ada' };
let kind = 'aksiya', soz = { bal: 1000, xavf: 1 };
try { const s = JSON.parse(localStorage.getItem('tomy-signal') || 'null'); if (s && s.bal > 0) soz = s; } catch (e) {}
try { kind = localStorage.getItem('tomy-signal-tab') || kind; } catch (e) {}
const $ = (id) => document.getElementById(id);
const vaqtFmt = (v) => v ? new Date(v + 'Z').toLocaleString('uz-UZ', { timeZone: 'America/Chicago', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' (Chicago)' : '';
let STAT = null;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pul = (x) => (Math.abs(x) >= 1000 ? '$' + Math.round(x).toLocaleString('en-US') : '$' + x.toFixed(2));
const narx = (x) => (x >= 1000 ? x.toLocaleString('en-US', { maximumFractionDigits: 0 }) : x >= 1 ? x.toFixed(2) : x.toPrecision(3));
const foiz = (a, b) => (b >= a ? '+' : '') + ((b / a - 1) * 100).toFixed(1) + '%';
function balYoz() { $('balBtn').textContent = pul(soz.bal) + ' · ' + soz.xavf + '%'; }
balYoz();

function miqdor(kirish, stop, maq, kripto) {
  const birlik = Math.abs(kirish - stop);
  let q = Math.min((soz.bal * soz.xavf / 100) / birlik, soz.bal / kirish);
  q = q >= 1 && !kripto ? Math.floor(q) : +q.toPrecision(3);
  return { q: q, narx: q * kirish, foyda: q * Math.abs(maq - kirish), zarar: q * birlik };
}
function yanMatn(y) { return y && y.soni ? '; yangiliklar ' + (y.ball > 0.15 ? 'ijobiy' : y.ball < -0.15 ? 'salbiy' : 'aralash') + ' (' + y.soni + ')' : ''; }

function badge(x, opsion) {
  if (x.uzoq) return '<div class="badge uzoq"><b>💎 BUY ↑</b><span>Oylab ushlash</span></div>';
  if (opsion) {
    if (x.tomon === 'BUY') return '<div class="badge buy"><b>CALL ↑</b><span>Narx oshishiga</span></div>';
    if (x.tomon === 'SELL') return '<div class="badge sell"><b>PUT ↓</b><span>Narx tushishiga</span></div>';
    return '<div class="badge vol"><b>STRADDLE ↕</b><span>Katta yurishga</span></div>';
  }
  return x.tomon === 'BUY' ? '<div class="badge buy"><b>BUY ↑</b><span>Sotib oling</span></div>'
    : '<div class="badge sell"><b>SELL ↓</b><span>Soting / short</span></div>';
}

function grafik(pts, px, be) {
  const W = 300, H = 130, P = 8;
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
  const y0 = Math.min(0, Math.min.apply(null, ys)), y1 = Math.max(0, Math.max.apply(null, ys));
  const X = (v) => P + (v - x0) / (x1 - x0) * (W - 2 * P), Y = (v) => P + (y1 - v) / ((y1 - y0) || 1) * (H - 2 * P);
  const line = pts.map((p) => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ');
  const zero = Y(0).toFixed(1);
  const fillUp = 'M' + X(x0) + ',' + zero + ' L' + line.split(' ').join(' L') + ' L' + X(x1) + ',' + zero + 'Z';
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Muddat oxiridagi foyda va zarar grafigi">' +
    '<defs><clipPath id="up' + px + '"><rect x="0" y="0" width="' + W + '" height="' + zero + '"/></clipPath><clipPath id="dn' + px + '"><rect x="0" y="' + zero + '" width="' + W + '" height="' + H + '"/></clipPath></defs>' +
    '<path d="' + fillUp + '" fill="rgba(63,191,79,.18)" clip-path="url(#up' + px + ')"/>' +
    '<path d="' + fillUp + '" fill="rgba(229,83,75,.18)" clip-path="url(#dn' + px + ')"/>' +
    '<line x1="' + P + '" x2="' + (W - P) + '" y1="' + zero + '" y2="' + zero + '" stroke="#5b616b" stroke-dasharray="4 4"/>' +
    '<polyline points="' + line + '" fill="none" stroke="#9b6cf2" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<line x1="' + X(px) + '" x2="' + X(px) + '" y1="' + P + '" y2="' + (H - P) + '" stroke="#f3f4f6" stroke-opacity=".35"/>' +
    '<text x="' + Math.min(W - 78, X(px) + 4) + '" y="' + (P + 10) + '" fill="#c9ced6" font-size="11">hozir $' + narx(px) + '</text></svg>';
}

const NEGA = [];
function negaBtn(x) { NEGA.push(x); return '<button class="nega" data-i="' + (NEGA.length - 1) + '">💡 Nega bu signal?</button>'; }
const STRAT = {
  'Long Call': 'Call sotib olinadi: narx oshsa foyda, tushsa zarar faqat tikilgan pul bilan cheklangan.',
  'Long Put': 'Put sotib olinadi: narx tushsa foyda, oshsa zarar faqat tikilgan pul bilan cheklangan.',
  'Bull Call Spread': 'Arzonroq call olinib, qimmatrog\\'i sotiladi: narx o\\'rtacha oshishiga tikish, xarajat va foyda ikkalasi ham cheklangan.',
  'Bear Put Spread': 'Bir put olinib, pastrog\\'i sotiladi: narx o\\'rtacha tushishiga tikish, xarajat va foyda ikkalasi ham cheklangan.',
  'Long Straddle': 'Bir xil narxdagi call va put olinadi: narx qaysi tomonga bo\\'lsa ham kuchli yursa foyda.' };
function negaOch(x) {
  const o = kind === 'opsion', li = [];
  const tur = o ? (x.tomon === 'BUY' ? 'CALL ↑ — narx oshishi kutilmoqda' : x.tomon === 'SELL' ? 'PUT ↓ — narx tushishi kutilmoqda' : 'STRADDLE — katta yurish kutilmoqda')
    : x.uzoq ? 'BUY — oylab ushlash uchun' : x.tomon === 'BUY' ? 'BUY ↑ — narx oshishi kutilmoqda' : 'SELL ↓ — narx tushishi kutilmoqda';
  (x.sabab || []).forEach((s) => li.push(['📊', s]));
  if (x.yan && x.yan.soni) li.push(['📰', 'Yangiliklar ' + (x.yan.ball > 0.15 ? 'ijobiy' : x.yan.ball < -0.15 ? 'salbiy' : 'aralash') + ' (' + x.yan.soni + ' ta sarlavha)']);
  ((x.yan && x.yan.sar) || []).forEach((z) => li.push([z[1] > 0 ? '🟢' : z[1] < 0 ? '🔴' : '⚪', '«' + z[0] + '»']));
  if (x.arzon) li.push(['📅', '1 oyda ' + (x.oy >= 0 ? '+' : '') + (x.oy * 100).toFixed(1) + '%, 1 yilda ' + (x.yil >= 0 ? '+' : '') + (x.yil * 100).toFixed(0) + '%']);
  if (x.sektor) li.push(['🏭', 'Sektor: ' + sekNom(x.sektor)]);
  if (o) {
    li.push(['🧩', (STRAT[x.nom] || x.nom) + ' (' + x.oyoq + ')']);
    li.push(['🌡️', 'Volatillik ' + Math.round(x.hv * 100) + '% (yil davomidagi darajasi ' + x.rank + '/100)']);
    li.push(['🎯', 'Foyda ehtimoli ~' + Math.round(x.pop * 100) + '% (model), muddat ' + x.muddat.kun + ' kun']);
  } else {
    const fz = Math.abs(x.maq / x.px - 1) * 100, zr = Math.abs(x.stop / x.px - 1) * 100;
    li.push(['🎯', 'Maqsad ' + fz.toFixed(1) + '%, stop ' + zr.toFixed(1) + '% — foyda zarardan ' + (fz / zr).toFixed(1) + ' barobar katta']);
  }
  li.push(['✅', 'Ishonch ' + x.ishonch + '/100 (68 dan past signallar ko\\'rsatilmaydi)']);
  $('sabT').textContent = x.s + ' — ' + tur;
  $('sabL').innerHTML = li.map((r) => '<li><span aria-hidden="true">' + r[0] + '</span><span>' + esc(r[1]) + '</span></li>').join('');
  $('sab').showModal();
}

function opsionKarta(x) {
  const lim = soz.bal * soz.xavf / 100, son = Math.floor(lim / x.debet);
  const be = typeof x.be === 'number' ? '$' + x.be.toFixed(2) : '$' + x.be;
  return '<article class="c">' + (x.vaqt ? '<div class="m" style="font-size:12px;margin-bottom:6px">Signal: ' + vaqtFmt(x.vaqt) + '</div>' : '') + '<div class="h"><div class="ic" style="background:#9b6cf2;color:#fff" aria-hidden="true">' +
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2.2"><path d="M3 4v16h18"/><path d="M6 15l4-5 3 3 6-7"/></svg></div>' +
    '<div class="t">' + esc(x.s) + ' <small style="color:#9b6cf2">· ' + esc(x.nom) + '</small>' + (x.nom_k ? '<div class="nm">' + esc(x.nom_k) + '</div>' : '') + '</div></div><div class="duo">' + badge(x, true) +
    (son ? '<div class="tik"><div class="tl">TIKISH</div><div class="tv">' + pul(son * x.debet) + '</div><div class="tr"><span class="m">' + son + ' kontrakt</span> <span class="g">+' + pul(son * Math.max(0, x.maqsadda)) + '</span></div></div></div>'
      : '<div class="tik warn"><div class="tl">TIKISH</div><div class="tv">' + pul(x.debet) + '</div><div class="tq" style="white-space:nowrap">1 kontrakt · limitdan katta</div></div></div>') +
    '<div class="chart">' + grafik(x.grafik, x.px, x.be) + '<div><div class="lbl g">Max foyda</div><div class="big g">' + (x.maxFoyda == null ? 'Cheksiz' : pul(x.maxFoyda)) + '</div>' +
    '<div class="lbl r" style="margin-top:8px">Max zarar</div><div class="big r">' + pul(x.debet) + '</div></div></div>' +
    '<div class="foot"><div><div class="m">Strategiya</div><b>' + esc(x.oyoq) + '</b></div><div><div class="m">Muddat</div><b>' + esc(x.muddat.sana) + ' (' + x.muddat.kun + ' kun)</b></div>' +
    '<div><div class="m">Zararsizlik</div><b>' + esc(be) + '</b></div><div><div class="m">Foyda ehtimoli</div><b>~' + Math.round(x.pop * 100) + '% (model)</b></div></div>' +
    negaBtn(x) +
    '<div class="conf" title="Ishonch"><b style="width:' + x.ishonch + '%"></b></div></article>';
}

function oddiyKarta(x, kripto) {
  const buy = x.tomon === 'BUY', q = miqdor(x.px, x.stop, x.maq, kripto);
  const rang = kripto ? (RANG[x.s] || '#f29a38') : (buy ? '#3fbf4f' : '#e5534b');
  return '<article class="c">' + (x.vaqt ? '<div class="m" style="font-size:12px;margin-bottom:6px">Signal: ' + vaqtFmt(x.vaqt) + '</div>' : '') + '<div class="h"><div class="ic" style="background:' + rang + ';color:#0b0c0f;font-size:' + (x.s.length > 3 ? 10 : 13) + 'px">' + esc(x.s.slice(0, 5)) + '</div>' +
    '<div class="t">' + esc(x.s) + (x.nom && x.nom !== x.s ? '<div class="nm">' + esc(x.nom) + '</div>' : '') + '</div>' +
    '<span style="font-size:24px" class="' + (buy ? 'g' : 'r') + '" aria-hidden="true">' + (buy ? '↑' : '↓') + '</span></div><div class="duo">' + badge(x, false) +
    '<div class="tik"><div class="tl">TIKISH</div><div class="tv">' + pul(q.narx) + '</div><div class="tr"><span class="m">' + q.q + ' ' + (kripto ? esc(x.s) : 'dona') + '</span> <span class="g">+' + pul(q.foyda) + '</span></div></div></div>' +
    (x.arzon ? '<div class="row" style="margin-top:8px"><div><span class="m">1 oyda</span> <b class="' + (x.oy >= 0 ? 'g' : 'r') + '">' + (x.oy >= 0 ? '+' : '') + (x.oy * 100).toFixed(1) + '%</b></div><div><span class="m">1 yilda</span> <b class="' + (x.yil >= 0 ? 'g' : 'r') + '">' + (x.yil >= 0 ? '+' : '') + (x.yil * 100).toFixed(0) + '%</b></div></div>' : '') +
    '<div class="row"><div><div class="lbl g">Potensial foyda</div><div class="big g">' + foiz(x.px, x.maq).replace('-', '+') + ' (' + pul(q.foyda) + ')</div>' +
    '<div class="lbl r" style="margin-top:8px">Max zarar</div><div class="big r">−' + Math.abs((x.stop / x.px - 1) * 100).toFixed(1) + '% (' + pul(q.zarar) + ')</div></div>' +
    '<div class="sep"><div class="kv"><span class="m">Kirish</span><b>$' + narx(x.px) + '</b></div><div class="kv"><span class="m">Maqsad</span><b>$' + narx(x.maq) + '</b></div>' +
    '<div class="kv"><span class="m">Stop</span><b>$' + narx(x.stop) + '</b></div><div class="kv"><span class="m">Xavf:foyda</span><b>1:' + (Math.abs(x.maq - x.px) / Math.abs(x.px - x.stop)).toFixed(1) + '</b></div></div></div>' +
    negaBtn(x) +
    '<div class="conf" title="Ishonch ' + x.ishonch + '/100"><b style="width:' + x.ishonch + '%"></b></div></article>';
}

let oxirgi = null;
function chiz() {
  const d = oxirgi; if (!d || d.kind !== kind) return;
  if (kind === 'demo') return chizDemo(d);
  $('subt').textContent = ' ta tekshirildi · faqat aniq yurishlilari';
  const L = $('list'); NEGA.length = 0;
  const arz = kind === 'aksiya' && bolim === 'arzon';
  const hamma = arz ? (d.arzon || []) : d.items;
  const sanoq = {}; if (kind === 'aksiya') hamma.forEach((x) => { const n = sekNom(x.sektor); if (n) sanoq[n] = (sanoq[n] || 0) + 1; });
  const sekList = Object.keys(sanoq).sort((a, b) => sanoq[b] - sanoq[a]);
  if (sektor && !sanoq[sektor]) sektor = '';
  const items = sektor ? hamma.filter((x) => sekNom(x.sektor) === sektor) : hamma;
  const sekRow = sekList.length ? '<div class="sek" role="tablist" aria-label="Sektorlar"><button data-s=""' + (sektor ? '' : ' class="on"') + '>Hammasi (' + hamma.length + ')</button>' + sekList.map((n) => '<button data-s="' + esc(n) + '"' + (n === sektor ? ' class="on"' : '') + '>' + esc(n) + ' (' + sanoq[n] + ')</button>').join('') + '</div>' : '';
  const st = STAT && STAT[kind];
  const statH = st ? '<div class="c" style="padding:10px"><b>Natija (kuzatilgan)</b><div class="m" style="font-size:13px;margin-top:4px">Ishladi ' + st.ishladi + ' · ishlamadi ' + st.ishlamadi + ' · muddati tugadi ' + st.muddati_tugadi + ' · ochiq ' + st.ochiq + (st.foiz == null ? '' : " · g'alaba " + st.foiz + '%') + '</div></div>' : '';
  const chips = (kind === 'aksiya' && d.arzon ? '<div class="chips" role="tablist"><button class="chip' + (arz ? '' : ' on') + '" data-b="sig">Signallar (' + d.items.length + ')</button><button class="chip' + (arz ? ' on' : '') + '" data-b="arzon">💎 Arzon o\\'sish (' + d.arzon.length + ')</button></div>' : '') + sekRow + statH;
  if (arz && !items.length) { L.innerHTML = chips + '<div class="c" style="text-align:center"><b>Hozir mos arzon aksiya yo\\'q</b></div>'; }
  else if (arz) { L.innerHTML = chips + '<p class="note">$2–30 oralig\\'idagi, oylik va yillik o\\'sishda, 200 kunlik o\\'rtachadan yuqori, indeksdagi (S&amp;P 400/600/500) aksiyalar — oylab ushlash uchun.</p>' + items.map((x) => oddiyKarta(x, false)).join(''); }
  else if (!items.length) { L.innerHTML = chips + '<div class="c" style="text-align:center"><b>Hozir aniq signal yo\\'q</b><div class="m" style="margin-top:6px">Tekshirilgan aktivlarning birortasida aniq, foydali yurish yo\\'q. Keyinroq yangilang.</div></div>'; }
  else L.innerHTML = chips + items.map((x) => kind === 'opsion' ? opsionKarta(x) : oddiyKarta(x, kind === 'kripto')).join('');
  L.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => { bolim = b.dataset.b; sektor = ''; chiz(); window.scrollTo(0, 0); }));
  L.querySelectorAll('.nega').forEach((b) => b.addEventListener('click', () => negaOch(NEGA[b.dataset.i])));
  L.querySelectorAll('.sek button').forEach((b) => b.addEventListener('click', () => { sektor = b.dataset.s; chiz(); }));
  if (d.xato && d.xato.length) L.insertAdjacentHTML('beforeend', '<p class="note">Ma\\'lumot olinmadi: ' + esc(d.xato.join(', ')) + '</p>');
  if (kind === 'opsion') L.insertAdjacentHTML('beforeend', '<p class="note">' + (d.skan ? 'Premiumlar opsion zanjiridagi o\\'rta narx (bid/ask) — brokerda biroz farq qilishi mumkin.' : 'Premiumlar taxminiy (Black-Scholes) — brokerdagi narx farq qiladi.') + '</p>');
  L.insertAdjacentHTML('beforeend', '<p class="note">⚠️ Moliyaviy maslahat emas: indikator va yangiliklar bo\\'yicha taxminiy hisob. Savdo qilinmaydi — faqat signal. Qaror va xavf o\\'zingizda.</p>');
  $('jami').textContent = (d.jami || 20).toLocaleString('en-US');
  $('vaqt').textContent = new Date(d.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
const TUR = { aksiya: ['Aksiya', '#1d6fb8'], kripto: ['Kripto', '#c47a12'], opsion: ['Opsion', '#7a4fd6'] };
function egri(t) {
  if (!t || t.length < 2) return '<p class="m" style="margin:6px 0 0;font-size:13px">Grafik bir necha kundan keyin chiqadi.</p>';
  const W = 320, H = 140, P = 10, v = t.map((x) => x[1]);
  const a = Math.min.apply(null, v.concat([10000])), b = Math.max.apply(null, v.concat([10000]));
  const X = (i) => P + i / (t.length - 1) * (W - 2 * P), Y = (y) => P + (b - y) / ((b - a) || 1) * (H - 2 * P);
  const pts = v.map((y, i) => X(i).toFixed(1) + ',' + Y(y).toFixed(1)).join(' ');
  const rang = v[v.length - 1] >= 10000 ? '#3fbf4f' : '#e5534b';
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Demo hisob kapitali grafigi">' +
    '<line x1="' + P + '" x2="' + (W - P) + '" y1="' + Y(10000) + '" y2="' + Y(10000) + '" stroke="#5b616b" stroke-dasharray="4 4"/>' +
    '<text x="' + P + '" y="' + (Y(10000) - 4) + '" fill="#9aa0aa" font-size="10">start $10,000</text>' +
    '<polyline points="' + pts + '" fill="none" stroke="' + rang + '" stroke-width="2.5" stroke-linejoin="round"/></svg>';
}
function posOch(p) {
  const o = p.tur === 'opsion', li = [];
  (p.sabab || []).forEach((s) => li.push(['📊', s]));
  if (!p.sabab) li.push(['ℹ️', 'Sabab saqlanmagan (eski order)']);
  if (!o && p.kirish && p.stop && p.maq) {
    const rr = Math.abs(p.maq - p.kirish) / Math.abs(p.kirish - p.stop);
    li.push(['⚖️', 'Risk:foyda 1:' + rr.toFixed(1) + ' (stop ' + Math.abs((p.stop / p.kirish - 1) * 100).toFixed(1) + '%, maqsad ' + Math.abs((p.maq / p.kirish - 1) * 100).toFixed(1) + '%)']);
  }
  if (o) li.push(['🧩', (STRAT[p.nom] || p.nom || '') + ' (' + (p.oyoq || '') + ')']);
  if (p.ishonch) li.push(['✅', 'Ishonch ' + p.ishonch + '/100']);
  ((p.yan && p.yan.sar) || []).forEach((z) => li.push([z[1] > 0 ? '🟢' : z[1] < 0 ? '🔴' : '⚪', '«' + z[0] + '»']));
  $('sabT').textContent = p.s + ' — ochiq order';
  $('sabL').innerHTML = li.map((r) => '<li><span aria-hidden="true">' + r[0] + '</span><span>' + esc(r[1]) + '</span></li>').join('');
  $('sab').showModal();
}
function posQator(p, yopiq) {
  const tr = TUR[p.tur] || ['?', '#555'], o = p.tur === 'opsion';
  let pl, fz, sub;
  if (yopiq) { pl = p.natija; fz = p.foiz; sub = (p.sabab || '') + ' · ' + String(p.yopildi || '').slice(0, 10); }
  else if (o) { pl = ((p.hozir || p.kirish) - p.kirish) * 100 * p.son; fz = p.kirish ? ((p.hozir || p.kirish) / p.kirish - 1) * 100 : 0; sub = p.son + ' kontrakt · ' + esc(p.oyoq || '') + ' · ' + esc(p.muddat || ''); }
  else { const k = p.tomon === 'BUY' ? 1 : -1; pl = k * ((p.hozir || p.kirish) - p.kirish) * p.q; fz = k * ((p.hozir || p.kirish) / p.kirish - 1) * 100; sub = '$' + narx(p.kirish) + ' → $' + narx(p.hozir || p.kirish) + ' · stop $' + narx(p.stop) + ' · maqsad $' + narx(p.maq); }
  const yon = o ? (p.tomon === 'BUY' ? 'CALL ↑' : p.tomon === 'SELL' ? 'PUT ↓' : 'STRADDLE') : (p.tomon === 'BUY' ? 'BUY ↑' : 'SELL ↓');
  const yr = p.tomon === 'BUY' ? '#1f8f3a' : p.tomon === 'SELL' ? '#c23b34' : '#7a4fd6';
  const dp = yopiq ? '' : ' pos-btn" data-p="' + (POSL.push(p) - 1);
  return '<div class="pos' + dp + '"><span class="tag" style="background:' + yr + '">' + yon + '</span><div class="info"><b>' + esc(p.s) + '</b> <span class="tag" style="background:' + tr[1] + ';font-size:10px">' + tr[0] + '</span><div class="m" style="font-size:12px">' + (yopiq ? esc(sub) : sub) + '</div></div>' +
    '<div class="pl ' + (pl >= 0 ? 'g' : 'r') + '">' + (pl >= 0 ? '+' : '−') + pul(Math.abs(pl)) + '<div style="font-size:12px">' + (fz >= 0 ? '+' : '') + fz.toFixed(1) + '%</div></div></div>';
}
const POSL = [];
function chizDemo(d) {
  POSL.length = 0;
  const L = $('list');
  $('vaqt').textContent = d.yangilandi ? new Date(d.yangilandi).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
  $('jami').textContent = d.stat ? d.stat.ochiq + d.stat.yopilgan : 0;
  $('subt').textContent = ' ta savdo · $10,000 dan boshlangan';
  if (!d.stat) { L.innerHTML = '<div class="c" style="text-align:center"><b>Demo hisob hali boshlanmagan</b><div class="m" style="margin-top:6px">Birinchi skan o\\'tgach (ish kunlari kuniga bir necha marta) Tomy o\\'z signallari bo\\'yicha $10,000 lik demo hisobda pozitsiya ochadi. Shu yerda natijasini ko\\'rasiz.</div></div>'; return; }
  const s = d.stat;
  const tez = d.tez ? '<div class="m" style="font-size:12px;text-align:center">Narxlar tekshirildi: ' + new Date(d.tez.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) + (d.tez.xato ? ' · ' + d.tez.xato + ' tasining narxi olinmadi' : '') + '</div>' : '';
  const tile = (n, v, bg, ink) => '<div class="tile" style="background:' + bg + ';color:' + (ink || '#fff') + '"><div class="tl">' + n + '</div><div class="tv">' + v + '</div></div>';
  let h = '<div class="chips"><button class="chip on" id="tezBtn">⚡ Orderlarni tekshir</button><button class="chip" id="skanBtn">🔍 To\\'liq skan</button></div>' + tez + '<div class="tiles">' + tile('Kapital', pul(s.kapital), '#2a2d34') +
    tile('Foyda', (s.foyda >= 0 ? '+' : '−') + pul(Math.abs(s.foyda)) + ' <span style="font-size:15px">(' + (s.foiz >= 0 ? '+' : '') + s.foiz.toFixed(1) + '%)</span>', s.foyda >= 0 ? '#1f8f3a' : '#c23b34') +
    tile('Yutuq foizi', s.yopilgan ? Math.round(s.winrate) + '%' : '—', '#1d6fb8') +
    tile('Yopilgan / ochiq', s.yopilgan + ' / ' + s.ochiq, '#7a4fd6') + '</div>';
  h += '<div class="c eq"><b>Kapital o\\'zgarishi</b>' + egri(d.tarix) + '</div>';
  if (s.turlar) h += '<div class="c"><b>Bo\\'limlar bo\\'yicha (yopilganlar)</b>' + ['aksiya', 'kripto', 'opsion'].map((t) => { const x = s.turlar[t] || { soni: 0, natija: 0 }; return '<div class="kv"><span class="m">' + TUR[t][0] + ' · ' + x.soni + ' ta</span><b class="' + (x.natija >= 0 ? 'g' : 'r') + '">' + (x.natija >= 0 ? '+' : '−') + pul(Math.abs(x.natija)) + '</b></div>'; }).join('') + '</div>';
  h += '<div class="c"><b>Ochiq pozitsiyalar (' + d.ochiq.length + ')</b>' + (d.ochiq.length ? d.ochiq.map((p) => posQator(p, false)).join('') : '<div class="m" style="font-size:13px;margin-top:6px">Hozir ochiq pozitsiya yo\\'q.</div>') + '</div>';
  h += '<div class="c"><b>Yopilganlar (' + d.yopiq.length + ')</b>' + (d.yopiq.length ? d.yopiq.slice(0, 40).map((p) => posQator(p, true)).join('') : '<div class="m" style="font-size:13px;margin-top:6px">Hali yopilgan savdo yo\\'q.</div>') + '</div>';
  h += '<p class="note">Bu demo (qog\\'ozdagi) hisob: haqiqiy pul yo\\'q, savdo brokerda qilinmaydi. Qoidalar: aksiya/kripto — har savdoda kapitalning 1% xavfi (ko\\'pi bilan 10% pozitsiya), stop yoki maqsadda yopiladi, 25 kundan keyin vaqt bo\\'yicha; opsion — 3% kapital, +100% foyda yoki −50% zarar yoki muddatga 5 kun qolganda yopiladi. Komissiya hisobga olinmagan.</p>';
  h += '<p class="note">⚠️ Moliyaviy maslahat emas. O\\'tgan natija kelajakni kafolatlamaydi.</p>';
  L.innerHTML = h;
  L.querySelectorAll('.pos-btn').forEach((b) => b.addEventListener('click', () => posOch(POSL[+b.dataset.p])));
  $('tezBtn').onclick = tezTekshir; $('skanBtn').onclick = toliqSkan;
}
async function yukla(yangi) {
  $('title').textContent = NOM[kind];
  $('subt').textContent = kind === 'demo' ? ' ta savdo · $10,000 dan boshlangan' : ' ta tekshirildi · faqat aniq yurishlilari';
  document.querySelectorAll('nav button').forEach((b) => { const on = b.dataset.k === kind; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $('list').innerHTML = '<div class="sk"></div><div class="sk"></div><div class="sk"></div>';
  const k = kind;
  try {
    const r = await fetch(k === 'demo' ? '/signal/demo' : '/signal/data?kind=' + k + (yangi ? '&yangi=1' : ''));
    if (!r.ok) throw new Error(r.status);
    const d = await r.json(); if (k !== kind) return;
    if (k === 'demo') d.kind = 'demo';
    oxirgi = d;
    if (k !== 'demo') STAT = await fetch('/signal/stat').then((r) => r.json()).catch(() => null);
  } catch (e) {
    if (k === kind) $('list').innerHTML = '<div class="c" style="text-align:center"><b>Ma\\'lumot kelmadi</b><div class="m" style="margin:6px 0 10px">Internetni tekshirib, qayta urinib ko\\'ring.</div><button class="btn" id="qayta">Qayta urinish</button></div>';
    const q = $('qayta'); if (q) q.onclick = () => yukla(false);
    return;
  }
  if (oxirgi && oxirgi.kind === k && k === kind) {
    try { chiz(); } catch (e) { $('list').innerHTML = '<div class="c" style="text-align:center"><b>Ko\\'rsatishda xato</b><div class="m" style="margin-top:6px">' + esc(e.message) + '</div></div>'; }
  }
}
document.querySelectorAll('nav button').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.k; try { localStorage.setItem('tomy-signal-tab', kind); } catch (e) {} yukla(false); }));
let kuzat = null;
function xabar(t) { let el = $('toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(74px + env(safe-area-inset-bottom));z-index:7;background:#1f2329;border:1px solid #2a2d34;border-radius:12px;padding:10px 12px;font-size:13.5px;text-align:center'; document.body.appendChild(el); } el.textContent = t; el.hidden = !t; }
async function tezTekshir() {
  const b = $('tezBtn');
  if (!(tg && tg.initData)) { yukla(false); return; }
  if (b) { b.disabled = true; b.textContent = 'Tekshirilmoqda…'; }
  try {
    const r = await fetch('/signal/tekshir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: tg.initData }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.xato || r.status);
    j.demo.kind = 'demo'; oxirgi = j.demo;
    if (kind === 'demo') chiz();
    xabar('Orderlar tekshirildi ✓'); setTimeout(() => xabar(''), 3000);
  } catch (e) {
    const c = $('tezBtn'); if (c) { c.disabled = false; c.textContent = '⚡ Orderlarni tekshir'; }
    xabar('Tekshirib bo\\'lmadi: ' + e.message); setTimeout(() => xabar(''), 5000);
  }
}
const toliqSkan = () => yangilaBos(true);
async function yangilaBos(toliq) {
  if (kind === 'demo' && toliq !== true) return tezTekshir();
  const b = $('yangila');
  if (!(tg && tg.initData)) { yukla(true); return; }
  b.disabled = true; b.textContent = 'Yuborilmoqda…';
  try {
    const avval = await fetch('/signal/demo').then((r) => r.json()).then((d) => d.yangilandi || '').catch(() => '');
    const r = await fetch('/signal/yangila', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: tg.initData }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.xato || r.status);
    b.textContent = 'Yangilanmoqda…';
    xabar(j.ketyapti ? 'Skan allaqachon ketyapti — natija bir necha daqiqada keladi.' : 'Skan boshlandi: narxlar, signallar va demo orderlar ~4 daqiqada yangilanadi.');
    const t0 = Date.now(); clearInterval(kuzat);
    kuzat = setInterval(async () => {
      const d = await fetch('/signal/demo').then((r) => r.json()).catch(() => ({}));
      if ((d.yangilandi && d.yangilandi !== avval) || Date.now() - t0 > 9 * 60e3) {
        clearInterval(kuzat); b.disabled = false; b.textContent = 'Yangilash';
        xabar(d.yangilandi !== avval ? 'Yangilandi ✓' : 'Hali tugamadi — birozdan keyin qayta oching.'); setTimeout(() => xabar(''), 4000);
        yukla(false);
      }
    }, 20000);
  } catch (e) {
    b.disabled = false; b.textContent = 'Yangilash';
    xabar('Yangilab bo\\'lmadi: ' + e.message); setTimeout(() => xabar(''), 5000);
  }
}
$('yangila').onclick = yangilaBos;
$('balBtn').onclick = () => { $('bal').value = soz.bal; $('xavf').value = soz.xavf; $('err').textContent = ''; $('dlg').showModal(); };
['bal', 'xavf'].forEach((id) => $(id).addEventListener('input', () => { $('err').textContent = ''; }));
$('frm').addEventListener('submit', (e) => {
  const bal = Number(String($('bal').value).replace(/[,$\\s]/g, '')), xavf = Number($('xavf').value);
  if (!(bal >= 10)) { e.preventDefault(); $('err').textContent = 'Balansni kiriting (kamida $10).'; return; }
  if (!(xavf > 0 && xavf <= 5)) { e.preventDefault(); $('err').textContent = 'Xavf 0.1% dan 5% gacha bo\\'lsin.'; return; }
  soz = { bal: bal, xavf: xavf }; try { localStorage.setItem('tomy-signal', JSON.stringify(soz)); } catch (err) {}
  balYoz(); chiz();
});
yukla(false);
}
</script>
</body></html>`;
