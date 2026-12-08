// 📈 Signallar (Tomy) — Optionlar, Aksiyalar, Kripto. Tekin, kalitsiz manbalar:
//   aksiya shamlari — Yahoo chart (zaxira: Stooq CSV), kripto — Coinbase Exchange, yangiliklar — Yahoo Finance RSS.
// Har aktiv: indikatorlar (EMA 20/50/200, MACD, RSI, momentum) + so'nggi sarlavhalar kayfiyati → yo'nalish va ishonch.
// Kirish/stop/maqsad ATR bo'yicha (1.5 / 3 ATR, xavf:foyda 1:2). Miqdor: balans × xavf % (/signal → 💰 Balans).
// Opsion premiumlari taxminiy (Black-Scholes, volatillik tarixiy ma'lumotdan). Bu moliyaviy maslahat emas.

// Har bo'limda 20 ta aktiv. Yangiliklar faqat texnik jihatdan eng kuchli 8 tasiga olinadi (Cloudflare: so'rovda ≤50 tashqi murojaat).
export const AKSIYALAR = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA', 'AMD', 'NFLX', 'JPM',
  'AVGO', 'PLTR', 'COIN', 'UBER', 'CRM', 'ORCL', 'INTC', 'MU', 'SMCI', 'BA'];
export const KRIPTO = ['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'ADA', 'AVAX', 'LINK', 'DOT', 'LTC',
  'BCH', 'SHIB', 'UNI', 'ATOM', 'NEAR', 'APT', 'ARB', 'SUI', 'PEPE', 'AAVE'];
export const OPSION = ['SPY', 'QQQ', 'IWM', 'AAPL', 'NVDA', 'TSLA', 'AMZN', 'META', 'MSFT', 'AMD',
  'GOOGL', 'NFLX', 'PLTR', 'COIN', 'AVGO', 'SMCI', 'MU', 'UBER', 'BA', 'JPM'];
// Faqat aniq yurishi bor, potensial foydali signallar chiqadi:
const MIN_ISHONCH = 68;                          // |ball| ≥ ~36
const MIN_POT = { aksiya: 0.04, kripto: 0.06 };  // maqsadgacha kamida 4% (kripto 6%)
const MIN_OPS_POT = 0.5;                         // opsion: kutilgan harakatda ≥ 50% tikilgan pulga
const KESH_MIN = 20; // sahifa ma'lumoti shu daqiqa saqlanadi (manbalarga ortiqcha so'rov ketmasin)
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; TomyBot/1.0)' };
const OGOH = "⚠️ <i>Moliyaviy maslahat emas: indikator va yangiliklar bo'yicha taxminiy hisob. Qaror va xavf — o'zingizda.</i>";

// ---------- Ma'lumot ----------
async function olish(url, turi = 'json', ms = 8000) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(`${r.status} ${url.split('?')[0]}`);
  return turi === 'json' ? r.json() : r.text();
}

export function yahooParse(j) {
  const res = j?.chart?.result?.[0];
  const q = res?.indicators?.quote?.[0];
  if (!res || !q) return [];
  return res.timestamp.map((t, i) => ({ time: t, open: q.open[i], high: q.high[i], low: q.low[i], close: q.close[i], volume: q.volume[i] }))
    .filter((b) => [b.open, b.high, b.low, b.close].every((x) => typeof x === 'number'));
}

export function stooqParse(csv) {
  return csv.trim().split('\n').slice(1).map((l) => l.split(','))
    .map(([d, o, h, lo, c, v]) => ({ time: Date.parse(d) / 1000, open: +o, high: +h, low: +lo, close: +c, volume: +v || 0 }))
    .filter((b) => b.close > 0).slice(-300);
}

export function coinbaseParse(rows) {
  // [[time, low, high, open, close, volume], ...] — yangidan eskiga
  return (rows || []).map(([t, lo, h, o, c, v]) => ({ time: t, open: o, high: h, low: lo, close: c, volume: v })).reverse();
}

async function aksiyaShamlari(s, zaxira) {
  try {
    const b = yahooParse(await olish(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?range=1y&interval=1d`));
    if (b.length > 60) return b;
  } catch {}
  if (zaxira && zaxira.n-- <= 0) throw new Error('Yahoo javob bermadi');
  return stooqParse(await olish(`https://stooq.com/q/d/l/?s=${s.toLowerCase()}.us&i=d`, 'text'));
}
const kriptoShamlari = async (c) => coinbaseParse(await olish(`https://api.exchange.coinbase.com/products/${c}-USD/candles?granularity=86400`));

// ---------- Yangiliklar kayfiyati ----------
const IJOBIY = ['beat', 'beats', 'surge', 'surges', 'soar', 'soars', 'jump', 'jumps', 'rally', 'rallies', 'gain', 'gains', 'record', 'upgrade', 'upgraded',
  'buy', 'bullish', 'strong', 'growth', 'profit', 'rise', 'rises', 'higher', 'outperform', 'approval', 'approved', 'partnership', 'raises', 'boost', 'tops', 'wins', 'breakout', 'inflows'];
const SALBIY = ['miss', 'misses', 'plunge', 'plunges', 'drop', 'drops', 'fall', 'falls', 'slump', 'crash', 'downgrade', 'downgraded', 'sell', 'bearish', 'weak',
  'loss', 'losses', 'lawsuit', 'probe', 'investigation', 'recall', 'cut', 'cuts', 'lower', 'underperform', 'ban', 'fraud', 'hack', 'warning', 'outflows', 'layoffs', 'tumble', 'sinks'];

export function rssSarlavhalar(xml, kun = 4, hozir = Date.now()) {
  const out = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const t = (m[1].match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/) || [])[1];
    const d = Date.parse((m[1].match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || '');
    if (t && (!d || hozir - d < kun * 86400e3)) out.push(t.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').trim());
  }
  return out.slice(0, 12);
}

export function kayfiyat(sarlavhalar) {
  let jami = 0, n = 0, eng = null, engBall = 0;
  for (const s of sarlavhalar) {
    const soz = s.toLowerCase().match(/[a-z]+/g) || [];
    const p = soz.filter((w) => IJOBIY.includes(w)).length;
    const q = soz.filter((w) => SALBIY.includes(w)).length;
    if (!p && !q) continue;
    const b = (p - q) / (p + q);
    jami += b; n++;
    if (Math.abs(b) > Math.abs(engBall)) { engBall = b; eng = s; }
  }
  return { ball: n ? jami / n : 0, soni: n, jami: sarlavhalar.length, misol: eng };
}

async function yangiliklar(sym) {
  try {
    return kayfiyat(rssSarlavhalar(await olish(`https://feeds.finance.yahoo.com/rss/2.0/headline?s=${encodeURIComponent(sym)}&region=US&lang=en-US`, 'text', 6000)));
  } catch { return { ball: 0, soni: 0, jami: 0, misol: null }; }
}

// ---------- Indikatorlar ----------
export function ema(a, n) { const k = 2 / (n + 1); const o = [a[0]]; for (let i = 1; i < a.length; i++) o.push(a[i] * k + o[i - 1] * (1 - k)); return o; }
export function rsi(a, n = 14) {
  let g = 0, l = 0;
  for (let i = 1; i < a.length; i++) {
    const d = a[i] - a[i - 1];
    g = (g * (n - 1) + Math.max(d, 0)) / n;
    l = (l * (n - 1) + Math.max(-d, 0)) / n;
  }
  return l === 0 ? 100 : 100 - 100 / (1 + g / l);
}
export function atr(b, n = 14) {
  let v = b[0].high - b[0].low;
  for (let i = 1; i < b.length; i++) {
    const tr = Math.max(b[i].high - b[i].low, Math.abs(b[i].high - b[i - 1].close), Math.abs(b[i].low - b[i - 1].close));
    v = (v * (n - 1) + tr) / n;
  }
  return v;
}
export function volatillik(c, kunlar = 252, oyna = 20) {
  const r = []; for (let i = Math.max(1, c.length - oyna); i < c.length; i++) r.push(Math.log(c[i] / c[i - 1]));
  const m = r.reduce((s, x) => s + x, 0) / r.length;
  return Math.sqrt(r.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, r.length - 1) * kunlar);
}
export function volRank(c, kunlar) {
  const v = []; for (let e = 40; e <= c.length; e += 5) v.push(volatillik(c.slice(0, e), kunlar));
  const hoz = v[v.length - 1], lo = Math.min(...v), hi = Math.max(...v);
  return hi > lo ? Math.round((hoz - lo) / (hi - lo) * 100) : 50;
}

// Texnik ball -100..+100 va sabablar
export function texnik(b) {
  const c = b.map((x) => x.close);
  const px = c[c.length - 1];
  const e20 = ema(c, 20).at(-1), e50 = ema(c, 50).at(-1), e200 = c.length >= 200 ? ema(c, 200).at(-1) : null;
  const e26 = ema(c, 26);
  const mL = ema(c, 12).map((x, i) => x - e26[i]);
  const mS = ema(mL, 9);
  const hist = mL.map((x, i) => x - mS[i]);
  const r = rsi(c);
  const mom = px / c[c.length - 21] - 1;
  const ovoz = [
    px > e50 ? 1 : -1,
    e20 > e50 ? 1 : -1,
    e200 == null ? 0 : e50 > e200 ? 1 : -1,
    mL.at(-1) > mS.at(-1) ? 1 : -1,
    hist.at(-1) > hist.at(-2) ? 1 : -1,
    r >= 52 && r <= 70 ? 1 : r <= 48 && r >= 30 ? -1 : 0,
    mom > 0.01 ? 1 : mom < -0.01 ? -1 : 0,
  ];
  const ball = Math.round(ovoz.reduce((s, x) => s + x, 0) / ovoz.length * 100);
  const sabab = [
    e200 == null ? (e20 > e50 ? 'trend yuqoriga' : 'trend pastga') : e50 > e200 ? 'uzoq trend yuqoriga' : 'uzoq trend pastga',
    `RSI ${r.toFixed(0)}${r > 70 ? ' (qizigan)' : r < 30 ? ' (ortiqcha sotilgan)' : ''}`,
    `20 kunda ${mom >= 0 ? '+' : ''}${(mom * 100).toFixed(1)}%`,
  ];
  return { ball, rsi: r, mom, sabab, px };
}

export function birlashtir(tex, yan) {
  const ball = Math.max(-100, Math.min(100, Math.round(tex.ball * 0.8 + yan.ball * 20 * Math.min(1, yan.soni / 3))));
  const tomon = ball >= 25 ? 'BUY' : ball <= -25 ? 'SELL' : null;
  return { ball, tomon, ishonch: Math.min(90, 50 + Math.round(Math.abs(ball) / 2)) };
}

// ---------- Miqdor: balans × xavf % ----------
export function miqdor({ bal, xavf }, kirish, stop, maqsad, kasr = 3) {
  const birlik = Math.abs(kirish - stop);
  let q = Math.min((bal * xavf / 100) / birlik, bal / kirish); // kaldirmasiz: pozitsiya balansdan oshmaydi
  q = q >= 1 && kasr <= 3 ? Math.floor(q) : +q.toPrecision(3);
  return { q, narx: q * kirish, foyda: q * Math.abs(maqsad - kirish), zarar: q * birlik };
}

// ---------- Opsionlar (Black-Scholes, taxminiy) ----------
const R = 0.04;
const ncdf = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)); const d = 0.3989423 * Math.exp(-x * x / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
export function bs(tur, s, k, t, v) {
  const d1 = (Math.log(s / k) + (R + v * v / 2) * t) / (v * Math.sqrt(t)), d2 = d1 - v * Math.sqrt(t);
  return tur === 'C' ? s * ncdf(d1) - k * Math.exp(-R * t) * ncdf(d2) : k * Math.exp(-R * t) * ncdf(-d2) - s * ncdf(-d1);
}
// S_T > x ehtimoli (lognormal, model bo'yicha)
const ustida = (s, x, t, v) => ncdf((Math.log(s / x) + (R - v * v / 2) * t) / (v * Math.sqrt(t)));
const qadam = (p) => (p < 25 ? 0.5 : p < 100 ? 1 : p < 250 ? 2.5 : p < 600 ? 5 : 10);
export function muddat(bugun = new Date()) {
  const d = new Date(Date.UTC(bugun.getUTCFullYear(), bugun.getUTCMonth(), bugun.getUTCDate() + 28));
  while (d.getUTCDay() !== 5) d.setUTCDate(d.getUTCDate() + 1);
  return { sana: d.toISOString().slice(0, 10), kun: Math.round((d - bugun) / 86400e3) };
}

export function opsionTanla(px, tomon, ball, hv, rank, m) {
  const t = m.kun / 365, v = Math.max(0.15, hv * 1.1), st = qadam(px), atm = Math.round(px / st) * st;
  const harakat = px * v * Math.sqrt(t); // kutilgan harakat (1σ)
  const yuqori = Math.round((atm + harakat) / st) * st, past = Math.round((atm - harakat) / st) * st;
  let s;
  if (tomon === 'BUY' && rank < 50) {
    const p = bs('C', px, atm, t, v);
    s = { nom: 'Long Call', oyoqlar: [['C', atm, 1]], oyoq: `BUY ${atm} Call`, debet: p, maxFoyda: null, be: atm + p, pop: ustida(px, atm + p, t, v), maqsadda: Math.max(0, px + harakat - atm) - p };
  } else if (tomon === 'BUY') {
    const d = bs('C', px, atm, t, v) - bs('C', px, yuqori, t, v);
    s = { nom: 'Bull Call Spread', oyoqlar: [['C', atm, 1], ['C', yuqori, -1]], oyoq: `BUY ${atm} Call / SELL ${yuqori} Call`, debet: d, maxFoyda: yuqori - atm - d, be: atm + d, pop: ustida(px, atm + d, t, v), maqsadda: Math.min(yuqori - atm, Math.max(0, px + harakat - atm)) - d };
  } else if (tomon === 'SELL' && rank < 50) {
    const p = bs('P', px, atm, t, v);
    s = { nom: 'Long Put', oyoqlar: [['P', atm, 1]], oyoq: `BUY ${atm} Put`, debet: p, maxFoyda: atm - p, be: atm - p, pop: 1 - ustida(px, atm - p, t, v), maqsadda: Math.max(0, atm - (px - harakat)) - p };
  } else if (tomon === 'SELL') {
    const d = bs('P', px, atm, t, v) - bs('P', px, past, t, v);
    s = { nom: 'Bear Put Spread', oyoqlar: [['P', atm, 1], ['P', past, -1]], oyoq: `BUY ${atm} Put / SELL ${past} Put`, debet: d, maxFoyda: atm - past - d, be: atm - d, pop: 1 - ustida(px, atm - d, t, v), maqsadda: Math.min(atm - past, Math.max(0, atm - (px - harakat))) - d };
  } else if (Math.abs(ball) < 25 && rank < 30) {
    const d = bs('C', px, atm, t, v) + bs('P', px, atm, t, v);
    s = { nom: 'Long Straddle', oyoqlar: [['C', atm, 1], ['P', atm, 1]], oyoq: `BUY ${atm} Call + BUY ${atm} Put`, debet: d, maxFoyda: null, be: `${(atm - d).toFixed(2)} / ${(atm + d).toFixed(2)}`,
      pop: 1 - ustida(px, atm - d, t, v) + ustida(px, atm + d, t, v), maqsadda: harakat - d };
  } else return null;
  // Muddat oxiridagi foyda/zarar grafigi (1 kontrakt, $): [narx, natija]
  const lo = px - 2.5 * harakat, hi = px + 2.5 * harakat;
  const grafik = Array.from({ length: 41 }, (_, i) => {
    const S = lo + (hi - lo) * i / 40;
    const q = s.oyoqlar.reduce((sum, [tur, k, n]) => sum + n * Math.max(0, tur === 'C' ? S - k : k - S), 0);
    return [+S.toFixed(2), Math.round((q - s.debet) * 100)];
  });
  return { ...s, v, harakat, grafik };
}

// ---------- Tartib: eng yuqori potensial foyda birinchi ----------
// Aksiya/kripto: maqsadgacha foiz (3 ATR) × ishonch. Opsion: kutilgan harakatdagi foyda / tikilgan pul × ishonch.
const potAksiya = (x) => (3 * x.atr / x.px) * x.ishonch;
function opsionlar(ok, m) {
  return ok.map((x) => ({ x, o: opsionTanla(x.px, x.tomon, x.ball, x.hv, x.rank, m) }))
    .filter(({ x, o }) => o && o.debet > 0 && o.maqsadda / o.debet >= MIN_OPS_POT && (x.ishonch >= MIN_ISHONCH || !x.tomon))
    .sort((a, b) => (b.o.maqsadda / b.o.debet) * b.x.ishonch - (a.o.maqsadda / a.o.debet) * a.x.ishonch);
}

// ---------- Sahifalar ----------
const pul = (x) => (Math.abs(x) >= 1000 ? `$${Math.round(x).toLocaleString('en-US')}` : `$${x.toFixed(2)}`);
const narx = (x) => (x >= 1000 ? x.toFixed(0) : x >= 1 ? x.toFixed(2) : x.toPrecision(3));
const foiz = (a, b) => `${b >= a ? '+' : ''}${((b / a - 1) * 100).toFixed(1)}%`;

async function hisobla(kind) {
  const ret = [], zaxira = { n: 8 };
  const roy = kind === 'kripto' ? KRIPTO : kind === 'opsion' ? OPSION : AKSIYALAR;
  const kunlar = kind === 'kripto' ? 365 : 252;
  const bosh = { ball: 0, soni: 0, jami: 0, misol: null };
  await Promise.all(roy.map(async (s) => {
    try {
      const b = kind === 'kripto' ? await kriptoShamlari(s) : await aksiyaShamlari(s, zaxira);
      if (b.length < 60) return;
      const tex = texnik(b), c = b.map((x) => x.close);
      ret.push({ s, px: tex.px, atr: atr(b), tex, yan: bosh, hv: volatillik(c, kunlar), rank: volRank(c, kunlar) });
    } catch (e) { ret.push({ s, xato: String(e.message || e).slice(0, 60) }); }
  }));
  // Yangiliklar — texnik jihatdan eng kuchli 8 tasiga
  const top = ret.filter((x) => !x.xato).sort((a, b) => Math.abs(b.tex.ball) - Math.abs(a.tex.ball)).slice(0, 8);
  await Promise.all(top.map(async (x) => { x.yan = await yangiliklar(kind === 'kripto' ? `${x.s}-USD` : x.s); }));
  for (const x of ret) if (!x.xato) Object.assign(x, birlashtir(x.tex, x.yan));
  return ret;
}

const roySoni = (kind) => (kind === 'kripto' ? KRIPTO : kind === 'opsion' ? OPSION : AKSIYALAR).length;
// Filtr: aniq yo'nalish, yetarli ishonch va potensial
const aksiyaSaral = (ok, kind) => ok.filter((x) => x.tomon && x.ishonch >= MIN_ISHONCH && 3 * x.atr / x.px >= MIN_POT[kind])
  .sort((a, b) => potAksiya(b) - potAksiya(a));

// Signal turi — yaqqol: aksiya/kripto BUY (sotib oling) yoki SELL (soting / short); opsion CALL (oshishiga) yoki PUT (tushishiga)
export function turBelgi(kind, x) {
  if (kind === 'opsion') {
    if (/Call/.test(x.nom)) return { kod: 'CALL', matn: '🟢 <b>CALL · narx OSHISHIGA</b>', rang: 'g' };
    if (/Put/.test(x.nom)) return { kod: 'PUT', matn: '🔴 <b>PUT · narx TUSHISHIGA</b>', rang: 'r' };
    return { kod: 'STRADDLE', matn: '🟣 <b>STRADDLE · katta harakatga</b>', rang: 'p' };
  }
  return x.tomon === 'BUY' ? { kod: 'BUY', matn: '🟢 <b>BUY · SOTIB OLING</b>', rang: 'g' } : { kod: 'SELL', matn: '🔴 <b>SELL · SOTING / short</b>', rang: 'r' };
}
const yanMatn = (y) => (y && y.soni ? `; yangiliklar ${y.ball > 0.15 ? 'ijobiy' : y.ball < -0.15 ? 'salbiy' : 'aralash'} (${y.soni})` : '');

function matnItems(kind, d, soz) {
  const sar = { opsion: '📊 <b>Optionlar</b>', aksiya: '📈 <b>Aksiyalar</b>', kripto: '🪙 <b>Kripto</b>' }[kind];
  const lim = soz.bal * soz.xavf / 100;
  const q = [`${sar} — ${d.jami} ta tekshirildi, ${d.items.length} ta aniq signal${d.skan ? '' : ' (tezkor rejim)'}
<i>Eng potensial foydalisi birinchi</i>
💰 Balans ${pul(soz.bal)} · xavf ${soz.xavf}% (${pul(lim)})${soz.ozi ? '' : ' — <i>namuna</i>'}`];
  for (const x of d.items.slice(0, 6)) {
    const t = turBelgi(kind, x);
    if (kind === 'opsion') {
      const son = Math.floor(lim / x.debet);
      q.push(`\n${t.matn}
<b>${x.s}</b> ($${narx(x.px)}) · ${x.nom} · ishonch ${x.ishonch}/100
${son ? `💵 <b>TIKISH: ${pul(son * x.debet)}</b> (${son} kontrakt) → foyda ~+${pul(son * Math.max(0, x.maqsadda))} / max zarar −${pul(son * x.debet)}` : `💵 <b>TIKISH: ${pul(x.debet)}</b> (1 kontrakt) — ⚠️ xavf limitingizdan (${pul(lim)}) yuqori`}
${x.oyoq} · muddat ${x.muddat.sana} (${x.muddat.kun} kun)${x.haqiqiy ? ' · <i>haqiqiy narx</i>' : ''}
Max foyda ${x.maxFoyda == null ? 'cheksiz' : pul(x.maxFoyda)} · zararsizlik $${typeof x.be === 'number' ? x.be.toFixed(2) : x.be} · foyda ehtimoli ~${Math.round(x.pop * 100)}%
<i>${x.sabab.join(', ')}${yanMatn(x.yan)}</i>`);
    } else {
      const mq = miqdor(soz, x.px, x.stop, x.maq, kind === 'kripto' ? 6 : 3);
      q.push(`\n${t.matn}
<b>${x.s}</b>${x.nom && x.nom !== x.s ? ` · ${x.nom}` : ''} · ishonch ${x.ishonch}/100${x.arzon ? ' · 💎 arzon o\'sish' : ''}
💵 <b>TIKISH: ${pul(mq.narx)}</b> (${mq.q} ${kind === 'kripto' ? x.s : 'dona'}) → foyda <b>+${pul(mq.foyda)}</b> / zarar −${pul(mq.zarar)}
Kirish $${narx(x.px)} · Maqsad $${narx(x.maq)} (${foiz(x.px, x.maq)}) · Stop $${narx(x.stop)} (${foiz(x.px, x.stop)})
<i>${x.sabab.join(', ')}${yanMatn(x.yan)}</i>`);
    }
  }
  if (kind === 'aksiya' && d.arzon && d.arzon.length) {
    q.push(`\n💎 <b>Arzon o'sish</b> ($2–30, oy va yil davomida o'sgan, S&P indeks a'zolari) — oylar uchun:`);
    for (const x of d.arzon.slice(0, 5)) {
      const mq = miqdor(soz, x.px, x.stop, x.maq);
      q.push(`🟢 <b>BUY ${x.s}</b> $${narx(x.px)} · oy ${foiz(1, 1 + x.oy)} · yil ${foiz(1, 1 + x.yil)} · 💵 <b>${pul(mq.narx)}</b> (${mq.q} dona)`);
    }
  }
  if (!d.items.length) q.push(`\nHozir ${d.jami} ta aktivdan birortasida aniq, foydali yurish yo'q. Keyinroq yangilang.`);
  q.push('\n' + OGOH + '\n<i>To\'liq ro\'yxat — 📱 Kartalar ko\'rinishida</i>');
  return q.join('\n');
}

export function demoMatn(d) {
  if (!d || !d.stat) return "📒 <b>Demo hisob</b>\nHali boshlanmagan — birinchi «Signal skan»dan keyin $10,000 bilan ochiladi.";
  const s = d.stat;
  const q = [`📒 <b>Demo hisob</b> — bot o'z signallari bo'yicha virtual savdo qiladi
Boshlang'ich ${pul(d.start)} → hozir <b>${pul(s.kapital)}</b> (${s.foyda >= 0 ? '🟢 +' : '🔴 '}${pul(s.foyda).replace('-', '−')}, ${s.foiz >= 0 ? '+' : ''}${s.foiz}%)
Yopilgan: ${s.yopilgan} · yutgan ${s.yutuq}${s.winrate != null ? ` (${s.winrate}%)` : ''} · ochiq: ${s.ochiq} · naqd ${pul(s.naqd)}`];
  if (d.ochiq?.length) {
    q.push('\n<b>Ochiq pozitsiyalar</b>');
    for (const p of d.ochiq.slice(0, 12)) {
      const nat = p.tur === 'opsion' ? ((p.hozir ?? p.kirish) - p.kirish) * 100 * p.son : (p.tomon === 'BUY' ? (p.hozir - p.kirish) : (p.kirish - p.hozir)) * p.q;
      q.push(`${p.tomon === 'BUY' ? '🟢' : '🔴'} ${p.tur === 'opsion' ? `${p.s} ${p.nom} ×${p.son}` : `${p.tomon} ${p.s}`} · ${nat >= 0 ? '+' : '−'}${pul(Math.abs(nat))}`);
    }
  }
  if (d.yopiq?.length) {
    q.push('\n<b>Oxirgi yopilganlar</b>');
    for (const x of d.yopiq.slice(0, 8)) q.push(`${x.natija >= 0 ? '✅' : '❌'} ${x.tur === 'opsion' ? `${x.s} ${x.nom || ''}` : `${x.tomon} ${x.s}`} · ${x.natija >= 0 ? '+' : '−'}${pul(Math.abs(x.natija))} (${x.sabab})`);
  }
  q.push('\n<i>Virtual pul, komissiyasiz. Signallar sifatini ko\'rish uchun.</i>');
  return q.join('\n');
}

export const SIGNAL_URL = 'https://faro-kanal-bot.othermobileapps5.workers.dev/signal';
export const signalTugma = (joriy) => ({ inline_keyboard: [
  [{ text: '📱 Kartalar ko\'rinishida ochish', web_app: { url: SIGNAL_URL } }],
  [['opsion', '📊 Optionlar'], ['aksiya', '📈 Aksiyalar'], ['kripto', '🪙 Kripto']].map(([k, t]) => ({ text: (k === joriy ? '● ' : '') + t, callback_data: `sg:${k}` })),
  [{ text: (joriy === 'demo' ? '● ' : '') + '📒 Demo hisob', callback_data: 'sg:demo' }, { text: '🔄 Yangilash', callback_data: `sg:${joriy && joriy !== 'demo' ? joriy : 'aksiya'}:yangi` }, { text: '💰 Balans', callback_data: 'sg:balans' }],
] });

export const signalMenyu = (soz) => `📈 <b>Tomy signallari</b>
Optionlar, aksiyalar va kripto: indikatorlar + so'nggi yangiliklar. Har signalda kirish, maqsad, stop va balansingizga qarab <b>qancha tikish</b>, foyda va zarar.

💰 Balans ${pul(soz.bal)} · xavf ${soz.xavf}%${soz.ozi ? '' : ' (namuna)'}
Bo'limni tanlang 👇`;

export const BALANS_YORDAM = `💰 <b>Balans va xavf</b>
Yozing: <code>Balans 5000</code> yoki <code>Balans 5000 2%</code>
• Balans — savdoga ajratgan pulingiz ($)
• Xavf — bitta savdoda stopgacha yo'qotishga tayyor ulush (standart 1%, ko'pi bilan 5%)`;

export function balansParse(text) {
  const m = String(text).match(/^\s*balans\s*:?\s*\$?\s*([\d][\d,\s]*(?:\.\d+)?)\s*(?:\$)?\s*(?:(?:xavf\s*)?(\d+(?:\.\d+)?)\s*%?)?\s*$/i);
  if (!m) return null;
  const bal = Number(m[1].replace(/[,\s]/g, ''));
  const xavf = m[2] ? Number(m[2]) : null;
  if (!(bal >= 10 && bal <= 1e8)) return null;
  return { bal, xavf: xavf == null ? null : Math.min(5, Math.max(0.1, xavf)) };
}

// kv: { ol(key), yoz(key, v, ttl) }
export async function sozOl(kv, chat) {
  const s = await kv.ol(`signal/${chat}`);
  return s ? { bal: s.bal, xavf: s.xavf || 1, ozi: true } : { bal: 1000, xavf: 1, ozi: false };
}
export async function sozYoz(kv, chat, bal, xavf) {
  const old = await sozOl(kv, chat);
  const s = { bal, xavf: xavf ?? old.xavf };
  await kv.yoz(`signal/${chat}`, s, 365 * 86400);
  return { ...s, ozi: true };
}

export async function sahifa(kv, chat, kind, yangi = false) {
  if (kind === 'demo') return demoMatn(await kv.ol('signal/demo'));
  const soz = await sozOl(kv, chat);
  const d = await ilovaData(kv, kind, yangi);
  const vaqt = new Date(d.at).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' });
  return matnItems(kind, d, soz) + `\n<i>Yangilangan: ${vaqt} (NY)</i>`;
}

// ---------- Mini-ilova (GET /signal, /signal/data) ----------
const SKAN_SOAT = 14; // «Signal skan» natijasi shu soatgacha yangi hisoblanadi
export async function ilovaData(kv, kind, yangi = false) {
  const skan = await kv.ol(`signal/skan/${kind}`);
  if (skan && Date.now() - skan.at < SKAN_SOAT * 3600e3) return skan;
  const key = `signal/sahifa/${kind}`;
  let k = await kv.ol(key);
  const eski = !k || Date.now() - k.at > KESH_MIN * 60e3 || (yangi && Date.now() - k.at > 5 * 60e3);
  if (eski) { k = { at: Date.now(), data: await hisobla(kind) }; await kv.yoz(key, k, 3600); }
  const ok = k.data.filter((x) => !x.xato);
  const yan = (x) => ({ ball: +x.yan.ball.toFixed(2), soni: x.yan.soni, misol: x.yan.misol });
  let items = [];
  if (kind === 'opsion') {
    const m = muddat(new Date(k.at));
    for (const { x, o } of opsionlar(ok, m)) {
      items.push({ s: x.s, px: x.px, tomon: x.tomon, ishonch: x.ishonch, nom: o.nom, oyoq: o.oyoq, debet: o.debet * 100,
        maxFoyda: o.maxFoyda == null ? null : o.maxFoyda * 100, be: o.be, pop: o.pop, maqsadda: o.maqsadda * 100,
        pot: o.maqsadda / o.debet, muddat: m, hv: x.hv, rank: x.rank, sabab: x.tex.sabab, yan: yan(x), grafik: o.grafik });
      if (items.length >= 20) break;
    }
  } else {
    items = aksiyaSaral(ok, kind).slice(0, 20).map((x) => {
      const buy = x.tomon === 'BUY';
      return { s: x.s, px: x.px, tomon: x.tomon, ishonch: x.ishonch, stop: buy ? x.px - 1.5 * x.atr : x.px + 1.5 * x.atr,
        maq: buy ? x.px + 3 * x.atr : x.px - 3 * x.atr, sabab: x.tex.sabab, yan: yan(x) };
    });
  }
  return { kind, at: k.at, jami: roySoni(kind), items, xato: k.data.filter((x) => x.xato).map((x) => x.s) };
}
