// ⚡ Demo hisobni tez tekshirish (mini-ilova «Orderlarni tekshir»): faqat ochiq pozitsiyalar narxi, stop/maqsad, foyda/zarar.
// scripts/signal_skan.py → demo_yangila() ning yopish qismini takrorlaydi; yangi order ochmaydi (bu — to'liq skan ishi).
// Opsion qiymati: asosiy aksiya narxi + saqlangan IV bilan Black-Scholes (zanjir Cloudflare'dan olinmaydi).
import { yahooParse, stooqParse, coinbaseParse, bs } from './signal.js';

const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; TomyBot/1.0)' };
async function olish(url, turi = 'json') {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(7000) });
  if (!r.ok) throw new Error(String(r.status));
  return turi === 'json' ? r.json() : r.text();
}
async function shamlar(tur, s) {
  if (tur === 'kripto') return coinbaseParse(await olish(`https://api.exchange.coinbase.com/products/${s}-USD/candles?granularity=86400`));
  try {
    const b = yahooParse(await olish(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?range=3mo&interval=1d`));
    if (b.length) return b;
  } catch {}
  return stooqParse(await olish(`https://stooq.com/q/d/l/?s=${s.toLowerCase()}.us&i=d`, 'text'));
}
const kun = (t, tur) => new Date(t * 1000).toLocaleDateString('en-CA', { timeZone: tur === 'kripto' ? 'UTC' : 'America/New_York' });
const opsQiymat = (p, px) => {
  const t = Math.max((Date.parse(p.muddat + 'T21:00:00Z') - Date.now()) / 864e5, 0) / 365;
  const v = (tr, k) => (t <= 0 || !(p.iv > 0) ? Math.max(0, tr === 'C' ? px - k : k - px) : bs(tr, px, k, t, p.iv));
  return Math.max(0, p.oyoqlar.reduce((a, [tr, k, n]) => a + n * v(tr, k), 0));
};

export async function demoTekshir(d) {
  if (!d || !Array.isArray(d.ochiq)) return d;
  const hozir = new Date(), iso = hozir.toISOString();
  const yop = (p, narx, sabab) => {
    let natija, asos;
    if (p.tur === 'opsion') {
      const q = narx * 100 * p.son; natija = q - p.debet * p.son; d.naqd += q; asos = p.debet * p.son;
    } else {
      natija = (p.tomon === 'BUY' ? narx - p.kirish : p.kirish - narx) * p.q; d.naqd += p.kirish * p.q + natija; asos = p.kirish * p.q;
    }
    d.yopiq.unshift({ id: p.id, tur: p.tur, s: p.s, tomon: p.tomon, ochildi: p.ochildi, nom: p.nom ?? null, kirish: p.kirish ?? null,
      chiqish: +narx.toFixed(6), natija: +natija.toFixed(2), foiz: asos ? +((natija / asos) * 100).toFixed(1) : 0, sabab, yopildi: iso });
  };
  const keshi = {};
  const ol = (tur, s) => (keshi[tur + s] ??= shamlar(tur === 'kripto' ? 'kripto' : 'aksiya', s).catch(() => null));
  const qoldi = [];
  let xato = 0;
  for (const p of d.ochiq) {
    const b = await ol(p.tur, p.s);
    if (!b || !b.length) { xato++; qoldi.push(p); continue; }
    const px = b[b.length - 1].close;
    const asos = p.tur === 'opsion' ? null : p.kirish;
    if (asos && !(px > asos * 0.3 && px < asos * 3)) { xato++; qoldi.push(p); continue; } // shubhali narx — tegmaymiz
    if (p.tur === 'opsion') {
      const q = opsQiymat(p, px), deb = p.debet / 100;
      p.hozir = +q.toFixed(4);
      const tp = p.maxFoyda ? (p.maxFoyda / 100 + deb) * 0.8 : deb * 2;
      const qolgan = (Date.parse(p.muddat) - Date.parse(iso.slice(0, 10))) / 864e5;
      if (q >= tp) yop(p, q, 'maqsad'); else if (q <= deb * 0.5) yop(p, q, 'stop (−50%)'); else if (qolgan <= 5) yop(p, q, 'muddat yaqin'); else qoldi.push(p);
      continue;
    }
    const kirKun = String(p.ochildi).slice(0, 10), keyin = b.filter((x) => kun(x.time, p.tur) > kirKun);
    let yopildi = false;
    for (const x of keyin) {
      const buy = p.tomon === 'BUY';
      if (buy ? x.low <= p.stop : x.high >= p.stop) { yop(p, p.stop, 'stop'); yopildi = true; break; }
      if (buy ? x.high >= p.maq : x.low <= p.maq) { yop(p, p.maq, 'maqsad'); yopildi = true; break; }
    }
    if (yopildi) continue;
    p.hozir = px;
    if (keyin.length >= 25) { yop(p, px, 'muddat (25 kun)'); continue; }
    qoldi.push(p);
  }
  d.ochiq = qoldi;
  let kapital = d.naqd;
  for (const p of d.ochiq) {
    if (p.tur === 'opsion') kapital += (p.hozir || p.debet / 100) * 100 * p.son;
    else { const h = p.hozir || p.kirish; kapital += p.kirish * p.q + (p.tomon === 'BUY' ? h - p.kirish : p.kirish - h) * p.q; }
  }
  d.tarix = [...(d.tarix || []), [iso.slice(0, 16), +kapital.toFixed(2)]].slice(-400);
  d.yopiq = d.yopiq.slice(0, 300);
  const y = d.yopiq, yut = y.filter((x) => x.natija > 0);
  const tur = (t) => ({ soni: y.filter((x) => x.tur === t).length, natija: +y.filter((x) => x.tur === t).reduce((a, x) => a + x.natija, 0).toFixed(2) });
  d.stat = { kapital: +kapital.toFixed(2), foyda: +(kapital - d.start).toFixed(2), foiz: +((kapital / d.start - 1) * 100).toFixed(2),
    yopilgan: y.length, yutuq: yut.length, winrate: y.length ? +((yut.length / y.length) * 100).toFixed(1) : null,
    ochiq: d.ochiq.length, naqd: +d.naqd.toFixed(2), turlar: { aksiya: tur('aksiya'), kripto: tur('kripto'), opsion: tur('opsion') } };
  d.yangilandi = iso;
  d.tez = { at: iso, xato };
  return d;
}
