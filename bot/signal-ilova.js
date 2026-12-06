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
.tik{margin-top:12px;display:flex;align-items:center;gap:12px;background:linear-gradient(0deg,rgba(63,191,79,.14),rgba(63,191,79,.14)),#15171b;border:1.5px solid var(--g);border-radius:14px;padding:10px 12px}
.tik.warn{border-color:var(--o);background:rgba(242,154,56,.12)}
.tik .tl{font-size:11px;font-weight:800;letter-spacing:.08em;color:var(--g)}
.tik.warn .tl{color:var(--o)}
.tik .tv{font-size:28px;font-weight:800;line-height:1.1;white-space:nowrap}
.tik .tq{color:var(--mute);font-size:13px}
.tik .tr{margin-left:auto;text-align:right;font-size:13px;font-weight:700;line-height:1.5;white-space:nowrap}
.stake{margin-top:10px;background:rgba(63,191,79,.1);border:1px solid rgba(63,191,79,.35);border-radius:12px;padding:9px 11px;font-size:13.5px}
.stake.warn{background:rgba(242,154,56,.1);border-color:rgba(242,154,56,.4)}
.conf{height:5px;border-radius:9px;background:var(--line);overflow:hidden;margin-top:10px}.conf b{display:block;height:100%;background:var(--g)}
nav{position:fixed;left:0;right:0;bottom:0;display:grid;grid-template-columns:repeat(3,1fr);background:#101215;border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom);z-index:6}
nav button{background:none;border:0;color:var(--mute);font:600 12px Inter,sans-serif;min-height:62px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
nav button.on{color:var(--g)}
nav svg{width:22px;height:22px}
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
  <div class="sub"><span><b id="title">Aksiyalar</b> · <span id="jami">20</span> ta tekshirildi · faqat aniq yurishlilari</span><span><span id="vaqt"></span> <button class="refresh" id="yangila">Yangilash</button></span></div>
</header>
<main id="list"><div class="sk"></div><div class="sk"></div><div class="sk"></div></main>
<nav role="tablist">
  <button data-k="opsion" role="tab"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 4v16h18"/><path d="M6 8l4 8 4-6 5 6"/></svg>Optionlar</button>
  <button data-k="aksiya" role="tab"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>Aksiyalar</button>
  <button data-k="kripto" role="tab"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9.5 8h4a2 2 0 010 4h-4m0 0h4.5a2 2 0 010 4H9.5V8m1.5-2v2m0 8v2m2.5-12v2m0 8v2"/></svg>Kripto</button>
</nav>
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
const NOM = { opsion: 'Optionlar', aksiya: 'Aksiyalar', kripto: 'Kripto' };
const RANG = { BTC: '#f7931a', ETH: '#627eea', SOL: '#14f195', XRP: '#9aa0aa', DOGE: '#c2a633', ADA: '#3b6fe0', AVAX: '#e84142', LINK: '#2a5ada' };
let kind = 'aksiya', soz = { bal: 1000, xavf: 1 };
try { const s = JSON.parse(localStorage.getItem('tomy-signal') || 'null'); if (s && s.bal > 0) soz = s; } catch (e) {}
try { kind = localStorage.getItem('tomy-signal-tab') || kind; } catch (e) {}
const $ = (id) => document.getElementById(id);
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

function opsionKarta(x) {
  const yon = x.tomon === 'BUY' ? ['Yuqoriga', '#3fbf4f'] : x.tomon === 'SELL' ? ['Pastga', '#e5534b'] : ['Volatil', '#9b6cf2'];
  const lim = soz.bal * soz.xavf / 100, son = Math.floor(lim / x.debet);
  const be = typeof x.be === 'number' ? '$' + x.be.toFixed(2) : '$' + x.be;
  return '<article class="c"><div class="h"><div class="ic" style="background:#9b6cf2;color:#fff" aria-hidden="true">' +
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2.2"><path d="M3 4v16h18"/><path d="M6 15l4-5 3 3 6-7"/></svg></div>' +
    '<div class="t">' + esc(x.nom) + ' <small style="color:#9b6cf2">· ' + esc(x.s) + '</small></div><span class="pill" style="border-color:' + yon[1] + ';color:' + yon[1] + '">' + yon[0] + '</span></div>' +
    (son ? '<div class="tik"><div><div class="tl">TIKISH</div><div class="tv">' + pul(son * x.debet) + '</div><div class="tq">' + son + ' kontrakt</div></div><div class="tr"><span class="g">+' + pul(son * Math.max(0, x.maqsadda)) + '</span><br><span class="r">−' + pul(son * x.debet) + '</span></div></div>'
      : '<div class="tik warn"><div><div class="tl">TIKISH</div><div class="tv">' + pul(x.debet) + '</div><div class="tq">1 kontrakt — xavf limitingizdan (' + pul(lim) + ') yuqori</div></div></div>') +
    '<div class="chart">' + grafik(x.grafik, x.px, x.be) + '<div><div class="lbl g">Max foyda</div><div class="big g">' + (x.maxFoyda == null ? 'Cheksiz' : pul(x.maxFoyda)) + '</div>' +
    '<div class="lbl r" style="margin-top:8px">Max zarar</div><div class="big r">' + pul(x.debet) + '</div></div></div>' +
    '<div class="foot"><div><div class="m">Strategiya</div><b>' + esc(x.oyoq) + '</b></div><div><div class="m">Muddat</div><b>' + esc(x.muddat.sana) + ' (' + x.muddat.kun + ' kun)</b></div>' +
    '<div><div class="m">Zararsizlik</div><b>' + esc(be) + '</b></div><div><div class="m">Foyda ehtimoli</div><b>~' + Math.round(x.pop * 100) + '% (model)</b></div></div>' +
    '<div class="why">' + esc(x.sabab.join(', ')) + '; volatillik ' + Math.round(x.hv * 100) + '% (daraja ' + x.rank + '/100)' + esc(yanMatn(x.yan)) + '</div>' +
    '<div class="conf" title="Ishonch"><b style="width:' + x.ishonch + '%"></b></div></article>';
}

function oddiyKarta(x, kripto) {
  const buy = x.tomon === 'BUY', q = miqdor(x.px, x.stop, x.maq, kripto);
  const rang = kripto ? (RANG[x.s] || '#f29a38') : (buy ? '#3fbf4f' : '#e5534b');
  return '<article class="c"><div class="h"><div class="ic" style="background:' + rang + ';color:#0b0c0f;font-size:' + (x.s.length > 3 ? 10 : 13) + 'px">' + esc(x.s.slice(0, 5)) + '</div>' +
    '<div class="t">' + esc(x.s) + ' <small>' + (buy ? (kripto ? 'Long' : 'Yuqoriga') : (kripto ? 'Short' : 'Pastga')) + '</small></div>' +
    '<span style="font-size:24px" class="' + (buy ? 'g' : 'r') + '" aria-label="' + (buy ? 'yuqoriga' : 'pastga') + '">' + (buy ? '↑' : '↓') + '</span></div>' +
    '<div class="tik"><div><div class="tl">TIKISH</div><div class="tv">' + pul(q.narx) + '</div><div class="tq">' + q.q + ' ' + (kripto ? esc(x.s) : 'dona') + (buy ? '' : ' · short') + '</div></div><div class="tr"><span class="g">+' + pul(q.foyda) + '</span><br><span class="r">−' + pul(q.zarar) + '</span></div></div>' +
    '<div class="row"><div><div class="lbl g">Potensial foyda</div><div class="big g">' + foiz(x.px, x.maq).replace('-', '+') + ' (' + pul(q.foyda) + ')</div>' +
    '<div class="lbl r" style="margin-top:8px">Max zarar</div><div class="big r">−' + Math.abs((x.stop / x.px - 1) * 100).toFixed(1) + '% (' + pul(q.zarar) + ')</div></div>' +
    '<div class="sep"><div class="kv"><span class="m">Kirish</span><b>$' + narx(x.px) + '</b></div><div class="kv"><span class="m">Maqsad</span><b>$' + narx(x.maq) + '</b></div>' +
    '<div class="kv"><span class="m">Stop</span><b>$' + narx(x.stop) + '</b></div><div class="kv"><span class="m">Xavf:foyda</span><b>1:2</b></div></div></div>' +
    '<div class="why">' + esc(x.sabab.join(', ')) + esc(yanMatn(x.yan)) + '</div>' +
    '<div class="conf" title="Ishonch ' + x.ishonch + '/100"><b style="width:' + x.ishonch + '%"></b></div></article>';
}

let oxirgi = null;
function chiz() {
  const d = oxirgi; if (!d || d.kind !== kind) return;
  const L = $('list');
  if (!d.items.length) { L.innerHTML = '<div class="c" style="text-align:center"><b>Hozir aniq signal yo\\'q</b><div class="m" style="margin-top:6px">Tekshirilgan aktivlarning birortasida aniq, foydali yurish yo\\'q. Keyinroq yangilang.</div></div>'; }
  else L.innerHTML = d.items.map((x) => kind === 'opsion' ? opsionKarta(x) : oddiyKarta(x, kind === 'kripto')).join('');
  if (d.xato && d.xato.length) L.insertAdjacentHTML('beforeend', '<p class="note">Ma\\'lumot olinmadi: ' + esc(d.xato.join(', ')) + '</p>');
  if (kind === 'opsion') L.insertAdjacentHTML('beforeend', '<p class="note">Premiumlar taxminiy (Black-Scholes) — brokerdagi narx farq qiladi.</p>');
  L.insertAdjacentHTML('beforeend', '<p class="note">⚠️ Moliyaviy maslahat emas: indikator va yangiliklar bo\\'yicha taxminiy hisob. Savdo qilinmaydi — faqat signal. Qaror va xavf o\\'zingizda.</p>');
  $('jami').textContent = d.jami || 20;
  $('vaqt').textContent = new Date(d.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
async function yukla(yangi) {
  $('title').textContent = NOM[kind];
  document.querySelectorAll('nav button').forEach((b) => { const on = b.dataset.k === kind; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $('list').innerHTML = '<div class="sk"></div><div class="sk"></div><div class="sk"></div>';
  const k = kind;
  try {
    const r = await fetch('/signal/data?kind=' + k + (yangi ? '&yangi=1' : ''));
    if (!r.ok) throw new Error(r.status);
    const d = await r.json(); if (k !== kind) return;
    oxirgi = d; chiz();
  } catch (e) {
    if (k === kind) $('list').innerHTML = '<div class="c" style="text-align:center"><b>Ma\\'lumot kelmadi</b><div class="m" style="margin:6px 0 10px">Internetni tekshirib, qayta urinib ko\\'ring.</div><button class="btn" id="qayta">Qayta urinish</button></div>';
    const q = $('qayta'); if (q) q.onclick = () => yukla(false);
  }
}
document.querySelectorAll('nav button').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.k; try { localStorage.setItem('tomy-signal-tab', kind); } catch (e) {} yukla(false); }));
$('yangila').onclick = () => yukla(true);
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
