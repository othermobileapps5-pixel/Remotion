#!/usr/bin/env python3
"""Tomy signallari — katta skaner va demo hisob («Signal skan» workflow, GitHub Actions, tekin).

Bazalar:
  aksiya — S&P 500 + S&P 400 + S&P 600 + Nasdaq-100 (Wikipedia ro'yxatlari, ~1500 ta; zaxira: ichki ro'yxat).
           S&P 400/600 kompaniyalari indeksga kirishda foydali bo'lishi shart — «yo'q bo'lib ketmaydigan» arzon aksiyalar shu yerdan.
  kripto — Coinbase'dagi USD juftliklari (stablecoin'larsiz), CoinGecko kapitalizatsiyasi bo'yicha eng yiriklari.
  opsion — likvid aksiyalar va ETF'lar; premiumlar HAQIQIY opsion zanjiridan (yfinance, bid/ask o'rtasi).
Signal: indikatorlar (EMA 20/50/200, MACD, RSI, momentum) + Yahoo RSS sarlavhalari kayfiyati (bot/signal.js bilan bir xil mantiq).
Filtr: ishonch ≥ 68, maqsadgacha ≥ 4% (kripto 6%), opsionda kutilgan foyda ≥ 50% tikilgan pulga, likvidlik.
Arzon o'sish: narx $2–30, 1 oy va 12 oyda o'sgan, 200 kunlik o'rtachadan yuqori, kunlik savdo ≥ $3M, S&P 400/600/500 a'zosi.
Demo hisob: $10,000 dan boshlab bot o'z signallari bo'yicha virtual order/kontrakt ochadi va yopadi (stop, maqsad, muddat).
Natija botga: POST {BOT_URL}/signal/yukla (X-Rasm-Kalit). Bu moliyaviy maslahat emas.
"""
import datetime as dt
import io
import json
import math
import os
import re
import sys
import time
import urllib.request

import numpy as np
import pandas as pd

BOT = os.environ.get('BOT_URL', 'https://faro-kanal-bot.othermobileapps5.workers.dev').rstrip('/')
KALIT = os.environ.get('RASM_KALIT', '')
UA = {'User-Agent': 'Mozilla/5.0 (compatible; TomyBot/1.0)'}
HOZIR = dt.datetime.now(dt.timezone.utc)
MIN_ISHONCH, MIN_POT, MIN_OPS_POT = 68, {'aksiya': 0.04, 'kripto': 0.06}, 0.5
ETF = ['SPY', 'QQQ', 'IWM', 'DIA', 'XLF', 'XLE', 'XLK', 'SMH', 'GLD', 'SLV', 'TLT', 'ARKK', 'XBI', 'KRE']
STABIL = {'USDT', 'USDC', 'DAI', 'FDUSD', 'TUSD', 'USDE', 'PYUSD', 'USDS', 'BUSD', 'GUSD', 'EURC', 'WBTC', 'CBBTC', 'STETH', 'WSTETH',
          'WETH', 'WEETH', 'USD1', 'RLUSD', 'PAX', 'PAXG', 'XAUT', 'USDP', 'LUSD', 'FRAX', 'EURT', 'GHO'}
ZAXIRA_AKSIYA = ('AAPL MSFT NVDA AMZN GOOGL META TSLA AMD NFLX JPM AVGO PLTR COIN UBER CRM ORCL INTC MU SMCI BA V MA UNH XOM CVX LLY '
                 'WMT COST HD PG KO PEP DIS NKE SBUX MCD ABNB PFE MRK ABBV TMO DHR BAC WFC C GS MS SCHW BLK PYPL SHOP SQ ROKU SNAP PINS '
                 'F GM RIVN LCID SOFI HOOD AFRM UPST DKNG RBLX U NET CRWD ZS DDOG SNOW MDB PANW FTNT ANET QCOM TXN ADI MRVL ON ARM ASML TSM').split()


def log(*a):
    print(*a, flush=True)


def http(url, data=None, headers=None, timeout=25):
    h = dict(UA, **(headers or {}))
    req = urllib.request.Request(url, data=data, headers=h, method='POST' if data is not None else 'GET')
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


# ---------- Ro'yxatlar ----------
SEKTOR = {}  # ticker -> GICS sektor (Wikipedia jadvallaridan)


def wiki_royxat(sahifa):
    html = http(f'https://en.wikipedia.org/wiki/{sahifa}').decode('utf-8', 'ignore')
    out = {}
    for t in pd.read_html(io.StringIO(html)):
        cols = {str(c).strip().lower(): c for c in t.columns}
        sym = cols.get('symbol') or cols.get('ticker')
        if not sym:
            continue
        nom = cols.get('security') or cols.get('company')
        sek = next((cols[k] for k in cols if 'sector' in k), None) or next((cols[k] for k in cols if 'industry' in k and 'sub' not in k), None)
        for _, r in t.iterrows():
            s = str(r[sym]).strip().replace('.', '-')
            if re.fullmatch(r'[A-Z][A-Z\-]{0,6}', s):
                out[s] = str(r[nom]).strip() if nom else s
                if sek is not None and str(r[sek]).strip() not in ('', 'nan'):
                    SEKTOR.setdefault(s, str(r[sek]).strip())
        if len(out) > 50:
            break
    return out


def aksiya_bazasi():
    baza, indeks = {}, {}
    for sahifa, nom in [('List_of_S%26P_500_companies', 'S&P 500'), ('Nasdaq-100', 'Nasdaq-100'),
                        ('List_of_S%26P_400_companies', 'S&P 400'), ('List_of_S%26P_600_companies', 'S&P 600')]:
        try:
            r = wiki_royxat(sahifa)
            log(f'{nom}: {len(r)} (sektor: {len(SEKTOR)})')
            for s, n in r.items():
                baza.setdefault(s, n)
                indeks.setdefault(s, nom)
        except Exception as e:
            log(f'{nom} olinmadi: {e}')
    if len(baza) < 100:
        for s in ZAXIRA_AKSIYA:
            baza.setdefault(s, s)
            indeks.setdefault(s, '')
    return baza, indeks


def kripto_bazasi(maks=150):
    prod = json.loads(http('https://api.exchange.coinbase.com/products'))
    usd = sorted({p['base_currency'] for p in prod if p.get('quote_currency') == 'USD' and p.get('status') == 'online'
                  and not p.get('trading_disabled') and p['base_currency'] not in STABIL})
    tartib = {}
    try:
        for sahifa in (1, 2):
            for c in json.loads(http(f'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page={sahifa}')):
                tartib.setdefault(c['symbol'].upper(), (len(tartib), c['name']))
    except Exception as e:
        log('CoinGecko olinmadi:', e)
    usd.sort(key=lambda s: tartib.get(s, (9999, s))[0])
    return {s: tartib.get(s, (0, s))[1] for s in usd[:maks]}


# ---------- Ma'lumot ----------
def aksiya_shamlar(tickers):
    import yfinance as yf
    out = {}
    for i in range(0, len(tickers), 250):
        bo = tickers[i:i + 250]
        for urinish in range(3):
            try:
                df = yf.download(bo, period='1y', interval='1d', group_by='ticker', auto_adjust=True, threads=True, progress=False)
                break
            except Exception as e:
                log('yf.download xato:', e)
                time.sleep(5 * (urinish + 1))
        else:
            continue
        for s in bo:
            try:
                d = df[s] if isinstance(df.columns, pd.MultiIndex) else df
                d = d.dropna(subset=['Close'])
                if len(d) >= 60:
                    out[s] = pd.DataFrame({'open': d['Open'], 'high': d['High'], 'low': d['Low'], 'close': d['Close'], 'volume': d['Volume']})
            except Exception:
                pass
        log(f'aksiya shamlari: {len(out)}/{min(i + 250, len(tickers))}')
        time.sleep(1)
    return out


def kripto_shamlar(syms):
    out = {}
    for s in syms:
        try:
            rows = json.loads(http(f'https://api.exchange.coinbase.com/products/{s}-USD/candles?granularity=86400', timeout=15))
            if len(rows) < 60:
                continue
            rows.sort(key=lambda r: r[0])
            idx = pd.to_datetime([r[0] for r in rows], unit='s')
            out[s] = pd.DataFrame({'low': [r[1] for r in rows], 'high': [r[2] for r in rows], 'open': [r[3] for r in rows],
                                   'close': [r[4] for r in rows], 'volume': [r[5] for r in rows]}, index=idx)
        except Exception:
            pass
        time.sleep(0.12)
    log(f'kripto shamlari: {len(out)}/{len(syms)}')
    return out


# ---------- Yangiliklar ----------
IJOBIY = set(('beat beats surge surges surged soar soars soared jump jumps jumped rally rallies rallied gain gains gained record upgrade upgrades upgraded '
               'bullish strong stronger growth profit profitable rise rises rising higher outperform outperforms approval approved approves partnership '
               'raises raised boost boosts tops topped wins win breakout inflows buyback dividend expands expansion rebound rebounds climbs climb '
               'upbeat optimistic undervalued accelerates accelerating deal contract award awarded launches milestone exceeds exceeded hike hikes '
               'buy outperformed momentum').split())
SALBIY = set(('miss misses missed plunge plunges plunged drop drops dropped fall falls falling fell slump slumps slumped crash crashes '
               'downgrade downgrades downgraded sell selloff sold bearish weak weaker weakness loss losses lawsuit lawsuits sued probe investigation '
               'subpoena recall lower lowers lowered underperform underperforms ban banned fraud hack hacked warning warns warned outflows layoffs '
               'tumble tumbles tumbled sink sinks sank slide slides slid decline declines declined bankruptcy default delisting halt halted '
               'delay delayed concern concerns fears plummet plummets slashes slashed disappoints disappointing scandal resigns overvalued').split())
INKOR = {'not', 'no', 'never', 'without', 'despite'}


def yangiliklar(sym):
    try:
        xml = http(f'https://feeds.finance.yahoo.com/rss/2.0/headline?s={sym}&region=US&lang=en-US', timeout=10).decode('utf-8', 'ignore')
    except Exception:
        return {'ball': 0, 'soni': 0, 'misol': None}
    jami, n, eng, eb = 0.0, 0, None, 0.0
    sar = []
    for m in re.finditer(r'<item>([\s\S]*?)</item>', xml):
        t = re.search(r'<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?</title>', m.group(1))
        d = re.search(r'<pubDate>([\s\S]*?)</pubDate>', m.group(1))
        if not t:
            continue
        try:
            if d and (HOZIR - pd.to_datetime(d.group(1), utc=True)).days > 4:
                continue
        except Exception:
            pass
        soz = re.findall(r'[a-z]+', t.group(1).lower())
        p = q = 0
        for j, w in enumerate(soz):
            ishora = 1 if w in IJOBIY else -1 if w in SALBIY else 0
            if ishora and INKOR & set(soz[max(0, j - 2):j]):
                ishora = -ishora  # «not under investigation» — teskari
            p, q = p + (ishora > 0), q + (ishora < 0)
        if not p and not q:
            continue
        b = (p - q) / (p + q)
        jami, n = jami + b, n + 1
        if abs(b) > abs(eb):
            eb, eng = b, t.group(1).strip()
        sar.append((b, t.group(1).strip()[:140]))
    sar.sort(key=lambda z: -abs(z[0]))
    return {'ball': round(jami / n, 2) if n else 0, 'soni': n, 'misol': eng, 'sar': [[t, 1 if b > 0 else -1 if b < 0 else 0] for b, t in sar[:2]]}


# ---------- Indikatorlar (bot/signal.js bilan bir xil) ----------
def ema(a, n):
    return pd.Series(a).ewm(span=n, adjust=False).mean().to_numpy()


def rsi(a, n=14):
    g = l = 0.0
    for d in np.diff(a):
        g = (g * (n - 1) + max(d, 0)) / n
        l = (l * (n - 1) + max(-d, 0)) / n
    return 100.0 if l == 0 else 100 - 100 / (1 + g / l)


def atr(d, n=14):
    h, l, c = d['high'].to_numpy(), d['low'].to_numpy(), d['close'].to_numpy()
    v = h[0] - l[0]
    for i in range(1, len(c)):
        tr = max(h[i] - l[i], abs(h[i] - c[i - 1]), abs(l[i] - c[i - 1]))
        v = (v * (n - 1) + tr) / n
    return v


def hv_va_rank(c, kunlar):
    r = pd.Series(np.log(c[1:] / c[:-1]))
    roll = (r.rolling(20).std() * math.sqrt(kunlar)).dropna().to_numpy()
    if not len(roll):
        return 0.3, 50
    tanlov = roll[::5].tolist() + [roll[-1]]
    lo, hi = min(tanlov), max(tanlov)
    return float(roll[-1]), int(round((roll[-1] - lo) / (hi - lo) * 100)) if hi > lo else 50


def texnik(c):
    px = c[-1]
    e20, e50 = ema(c, 20)[-1], ema(c, 50)[-1]
    e200 = ema(c, 200)[-1] if len(c) >= 200 else None
    mL = ema(c, 12) - ema(c, 26)
    mS = ema(mL, 9)
    hist = mL - mS
    r = rsi(c)
    mom = px / c[-21] - 1
    ovoz = [1 if px > e50 else -1, 1 if e20 > e50 else -1, 0 if e200 is None else (1 if e50 > e200 else -1),
            1 if mL[-1] > mS[-1] else -1, 1 if hist[-1] > hist[-2] else -1,
            1 if 52 <= r <= 70 else (-1 if 30 <= r <= 48 else 0), 1 if mom > 0.01 else (-1 if mom < -0.01 else 0)]
    ball = round(sum(ovoz) / len(ovoz) * 100)
    trend = ('trend yuqoriga' if e20 > e50 else 'trend pastga') if e200 is None else ('uzoq trend yuqoriga' if e50 > e200 else 'uzoq trend pastga')
    sabab = [trend, f"RSI {r:.0f}{' (qizigan)' if r > 70 else ' (ortiqcha sotilgan)' if r < 30 else ''}", f"20 kunda {'+' if mom >= 0 else ''}{mom * 100:.1f}%"]
    return {'ball': ball, 'rsi': r, 'mom': mom, 'sabab': sabab, 'px': float(px), 'e200': e200}


def birlashtir(tex, yan):
    ball = max(-100, min(100, round(tex['ball'] * 0.8 + yan['ball'] * 20 * min(1, yan['soni'] / 3))))
    tomon = 'BUY' if ball >= 25 else 'SELL' if ball <= -25 else None
    return ball, tomon, min(90, 50 + round(abs(ball) / 2))


# ---------- Aksiya/kripto tahlili ----------
def tahlil(shamlar, kind, nomlar, indeks=None):
    kunlar = 365 if kind == 'kripto' else 252
    rows = []
    for s, d in shamlar.items():
        c = d['close'].to_numpy(dtype=float)
        if len(c) < 60 or c[-1] <= 0:
            continue
        dollar = float((d['close'] * d['volume']).tail(50).mean())
        if kind == 'aksiya' and (c[-1] < 2 or dollar < 5e6):
            continue
        if kind == 'kripto' and dollar < 1e6:
            continue
        tex = texnik(c)
        hv, rank = hv_va_rank(c, kunlar)
        oy = c[-1] / c[-22] - 1 if len(c) > 22 else 0
        yil = c[-1] / c[0] - 1
        arzon = bool(kind == 'aksiya' and 2 <= c[-1] <= 30 and oy > 0 and yil > 0.10 and tex['e200'] is not None and c[-1] > tex['e200']
                     and dollar >= 3e6 and (indeks or {}).get(s) in ('S&P 400', 'S&P 600', 'S&P 500', 'Nasdaq-100'))
        rows.append({'s': s, 'nom': nomlar.get(s, s), 'px': float(c[-1]), 'atr': float(atr(d)), 'tex': tex, 'hv': hv, 'rank': rank,
                     'oy': float(oy), 'yil': float(yil), 'arzon': arzon, 'dollar': dollar, 'yan': {'ball': 0, 'soni': 0, 'misol': None}})
    # Yangiliklar — signal bo'lishi mumkin bo'lgan BARCHA nomzodlarga (yangilik ±20 ball qo'shadi, ishonch 68 uchun |ball| ≥ 36 kerak)
    nomz = [x for x in rows if abs(x['tex']['ball']) * 0.8 >= 16 and 3 * x['atr'] / x['px'] >= MIN_POT[kind]]
    top = sorted(nomz, key=lambda x: -abs(x['tex']['ball']))[:300] + [x for x in sorted(rows, key=lambda x: -x['tex']['ball']) if x['arzon']][:15]
    tanlov = list({x['s']: x for x in top}.values())
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(8) as ex:
        for x, y in zip(tanlov, ex.map(lambda x: yangiliklar(f"{x['s']}-USD" if kind == 'kripto' else x['s']), tanlov)):
            x['yan'] = y
    log(f"{kind}: yangilik tekshirildi {len(tanlov)}, sarlavhali {sum(1 for x in tanlov if x['yan']['soni'])}")
    for x in rows:
        x['ball'], x['tomon'], x['ishonch'] = birlashtir(x['tex'], x['yan'])
    return rows


def rr_tanla(ishonch):
    """Risk:foyda nisbati tahlilga qarab: kuchli signal 1:4, o'rtacha 1:3, qolgani 1:2."""
    return 4 if ishonch >= 80 else 3 if ishonch >= 74 else 2


def signal_items(rows, kind):
    ok = [x for x in rows if x['tomon'] and x['ishonch'] >= MIN_ISHONCH and 3 * x['atr'] / x['px'] >= MIN_POT[kind]]
    ok.sort(key=lambda x: -(3 * x['atr'] / x['px']) * x['ishonch'])
    items = []
    for x in ok[:100 if kind == 'aksiya' else 60]:
        buy = x['tomon'] == 'BUY'
        rr = rr_tanla(x['ishonch'])
        items.append({'s': x['s'], 'nom': x['nom'][:40], 'px': round(x['px'], 6), 'tomon': x['tomon'], 'ishonch': x['ishonch'], 'rr': rr,
                      'stop': round(x['px'] - 1.5 * x['atr'] if buy else x['px'] + 1.5 * x['atr'], 6),
                      'maq': round(x['px'] + rr * 1.5 * x['atr'] if buy else x['px'] - rr * 1.5 * x['atr'], 6),
                      'sabab': x['tex']['sabab'], 'yan': x['yan'], 'arzon': x['arzon'], 'oy': round(x['oy'], 4), 'yil': round(x['yil'], 4),
                      'sektor': SEKTOR.get(x['s'])})
    return items


def arzon_items(rows):
    """Arzon o'sish: uzoqroq (oylar) ushlab turish uchun — signal shart emas, lekin pastga signali bo'lmasin."""
    a = [x for x in rows if x['arzon'] and x['tomon'] != 'SELL']
    a.sort(key=lambda x: -(x['oy'] * 0.4 + x['yil'] * 0.2 + x['tex']['ball'] / 400))
    out = []
    for x in a[:40]:
        out.append({'s': x['s'], 'nom': x['nom'][:40], 'px': round(x['px'], 4), 'tomon': 'BUY', 'ishonch': x['ishonch'],
                    'stop': round(x['px'] - 2.5 * x['atr'], 4), 'maq': round(x['px'] * (1 + max(0.12, x['oy'] * 3)), 4),
                    'sabab': x['tex']['sabab'], 'yan': x['yan'], 'arzon': True, 'oy': round(x['oy'], 4), 'yil': round(x['yil'], 4),
                    'uzoq': True, 'sektor': SEKTOR.get(x['s'])})
    return out


# ---------- Opsionlar (haqiqiy zanjir) ----------
def ncdf(x):
    return 0.5 * (1 + math.erf(x / math.sqrt(2)))


def bs(tur, s, k, t, v, r=0.04):
    if t <= 0 or v <= 0:
        return max(0.0, s - k) if tur == 'C' else max(0.0, k - s)
    d1 = (math.log(s / k) + (r + v * v / 2) * t) / (v * math.sqrt(t))
    d2 = d1 - v * math.sqrt(t)
    return s * ncdf(d1) - k * math.exp(-r * t) * ncdf(d2) if tur == 'C' else k * math.exp(-r * t) * ncdf(-d2) - s * ncdf(-d1)


def ustida(s, x, t, v, r=0.04):
    return ncdf((math.log(s / x) + (r - v * v / 2) * t) / (v * math.sqrt(t)))


def mid(row):
    b, a, l = float(row.get('bid') or 0), float(row.get('ask') or 0), float(row.get('lastPrice') or 0)
    if b > 0 and a > 0 and a >= b:
        return (a + b) / 2, (a - b) / ((a + b) / 2)
    return (l, 1.0) if l > 0 else (0.0, 9.9)


def zanjir(sym, dte_min=21, dte_max=50):
    import yfinance as yf
    tk = yf.Ticker(sym)
    sanalar = list(tk.options or [])
    bugun = HOZIR.date()
    tanlov = [(abs((dt.date.fromisoformat(d) - bugun).days - 30), d) for d in sanalar if dte_min <= (dt.date.fromisoformat(d) - bugun).days <= dte_max]
    if not tanlov:
        return None
    sana = min(tanlov)[1]
    ch = tk.option_chain(sana)
    return sana, ch.calls, ch.puts


def eng_yaqin(df, k):
    i = (df['strike'] - k).abs().idxmin()
    return df.loc[i]


def opsion_strategiya(x, sana, calls, puts):
    px = x['px']
    kun = (dt.date.fromisoformat(sana) - HOZIR.date()).days
    t = max(kun, 1) / 365
    atm_c = eng_yaqin(calls, px)
    atm = float(atm_c['strike'])
    iv = float(atm_c.get('impliedVolatility') or 0) or x['hv']
    iv = min(max(iv, 0.1), 3.0)
    harakat = px * iv * math.sqrt(t)
    qimmat = iv > x['hv'] * 1.25  # premium qimmat → spred
    tomon = x['tomon']
    if tomon == 'BUY':
        c1 = atm_c
        m1, sp1 = mid(c1)
        if not qimmat:
            oy, debet = [['C', atm, 1]], m1
            nom, maxf, be = 'Long Call', None, atm + debet
            maqsadda = max(0, px + harakat - atm) - debet
            pop = ustida(px, be, t, iv)
            liq = [c1]
        else:
            c2 = eng_yaqin(calls, atm + harakat)
            k2 = float(c2['strike'])
            if k2 <= atm:
                return None
            m2, _ = mid(c2)
            oy, debet = [['C', atm, 1], ['C', k2, -1]], m1 - m2
            nom, maxf, be = 'Bull Call Spread', (k2 - atm) - (m1 - m2), atm + (m1 - m2)
            maqsadda = min(k2 - atm, max(0, px + harakat - atm)) - debet
            pop = ustida(px, be, t, iv)
            liq = [c1, c2]
    elif tomon == 'SELL':
        p1 = eng_yaqin(puts, px)
        atm = float(p1['strike'])
        m1, sp1 = mid(p1)
        if not qimmat:
            oy, debet = [['P', atm, 1]], m1
            nom, maxf, be = 'Long Put', atm - m1, atm - m1
            maqsadda = max(0, atm - (px - harakat)) - debet
            pop = 1 - ustida(px, be, t, iv)
            liq = [p1]
        else:
            p2 = eng_yaqin(puts, atm - harakat)
            k2 = float(p2['strike'])
            if k2 >= atm:
                return None
            m2, _ = mid(p2)
            oy, debet = [['P', atm, 1], ['P', k2, -1]], m1 - m2
            nom, maxf, be = 'Bear Put Spread', (atm - k2) - (m1 - m2), atm - (m1 - m2)
            maqsadda = min(atm - k2, max(0, atm - (px - harakat))) - debet
            pop = 1 - ustida(px, be, t, iv)
            liq = [p1, p2]
    else:
        return None
    # Likvidlik: ochiq pozitsiya va spred
    for r in liq:
        m, sp = mid(r)
        if m <= 0 or sp > 0.35 or float(r.get('openInterest') or 0) < 50:
            return None
    if debet <= 0.05:
        return None
    lo, hi = px - 2.5 * harakat, px + 2.5 * harakat
    grafik = []
    for i in range(41):
        S = lo + (hi - lo) * i / 40
        q = sum(n * max(0, (S - k) if tr == 'C' else (k - S)) for tr, k, n in oy)
        grafik.append([round(S, 2), round((q - debet) * 100)])
    oyoq = ' / '.join(f"{'BUY' if n > 0 else 'SELL'} {k:g} {'Call' if tr == 'C' else 'Put'}" for tr, k, n in oy)
    return {'nom': nom, 'oyoqlar': oy, 'oyoq': oyoq, 'debet': round(debet * 100, 2), 'maxFoyda': None if maxf is None else round(maxf * 100, 2),
            'be': round(be, 2), 'pop': round(pop, 3), 'maqsadda': round(maqsadda * 100, 2), 'muddat': {'sana': sana, 'kun': kun},
            'iv': round(iv, 3), 'grafik': grafik}


def opsion_items(rows):
    import yfinance  # noqa: F401
    nomz = [x for x in rows if x['tomon'] and x['ishonch'] >= MIN_ISHONCH and (x['dollar'] >= 50e6 or x['s'] in ETF)]
    nomz.sort(key=lambda x: -(3 * x['atr'] / x['px']) * x['ishonch'])
    items = []
    for x in nomz[:45]:
        try:
            z = zanjir(x['s'])
            if not z:
                continue
            o = opsion_strategiya(x, *z)
            if not o or o['maqsadda'] / o['debet'] < MIN_OPS_POT:
                continue
            items.append({'s': x['s'], 'nom_k': x['nom'][:40], 'px': round(x['px'], 2), 'tomon': x['tomon'], 'ishonch': x['ishonch'],
                          'pot': round(o['maqsadda'] / o['debet'], 3), 'hv': round(x['hv'], 3), 'rank': x['rank'], 'sabab': x['tex']['sabab'],
                          'yan': x['yan'], 'haqiqiy': True, **{k: v for k, v in o.items() if k != 'oyoqlar'}, 'oyoqlar': o['oyoqlar']})
        except Exception as e:
            log('opsion', x['s'], e)
        time.sleep(0.3)
    items.sort(key=lambda i: -i['pot'] * i['ishonch'])
    log(f'opsion signallari: {len(items)}')
    return items[:30]


# ---------- Demo hisob ----------
START = 10000.0


def demo_yangila(demo, shamlar, sig):
    """sig: {'aksiya': items, 'kripto': items, 'opsion': items}; shamlar: {'aksiya': {...}, 'kripto': {...}}"""
    d = demo if demo and 'naqd' in demo else {'start': START, 'naqd': START, 'ochiq': [], 'yopiq': [], 'tarix': [], 'boshlandi': HOZIR.isoformat()}
    bugun = HOZIR.date().isoformat()

    def oxirgi(tur, s):
        df = shamlar.get(tur, {}).get(s)
        return None if df is None else df

    def yop(p, narx, sabab):
        if p['tur'] == 'opsion':
            qiymat = narx * 100 * p['son']
            natija = qiymat - p['debet'] * p['son']
            d['naqd'] += qiymat
            asos = p['debet'] * p['son']
        else:
            q = p['q']
            natija = (narx - p['kirish']) * q if p['tomon'] == 'BUY' else (p['kirish'] - narx) * q
            d['naqd'] += p['kirish'] * q + natija
            asos = p['kirish'] * q
        d['yopiq'].insert(0, {**{k: p[k] for k in ('id', 'tur', 's', 'tomon', 'ochildi') if k in p}, 'nom': p.get('nom'), 'kirish': p.get('kirish'),
                              'chiqish': round(narx, 6), 'natija': round(natija, 2), 'foiz': round(natija / asos * 100, 1) if asos else 0,
                              'sabab': sabab, 'yopildi': HOZIR.isoformat()})

    qoldi = []
    for p in d['ochiq']:
        try:
            if p['tur'] == 'opsion':
                qiymat, sabab = opsion_qiymat(p, shamlar)
                if qiymat is None:
                    qoldi.append(p)
                    continue
                p['hozir'] = round(qiymat, 4)
                kun = (dt.date.fromisoformat(p['muddat']) - HOZIR.date()).days
                deb = p['debet'] / 100
                tp = (p['maxFoyda'] / 100 + deb) * 0.8 if p.get('maxFoyda') else deb * 2
                if qiymat >= tp:
                    yop(p, qiymat, 'maqsad')
                elif qiymat <= deb * 0.5:
                    yop(p, qiymat, 'stop (−50%)')
                elif kun <= 5:
                    yop(p, qiymat, 'muddat yaqin')
                else:
                    qoldi.append(p)
                continue
            df = oxirgi(p['tur'], p['s'])
            if df is None:
                qoldi.append(p)
                continue
            keyin = df[df.index.date > dt.date.fromisoformat(p['ochildi'][:10])]
            yopildi = False
            for _, b in keyin.iterrows():
                if p['tomon'] == 'BUY':
                    if b['low'] <= p['stop']:
                        yop(p, p['stop'], 'stop'); yopildi = True; break
                    if b['high'] >= p['maq']:
                        yop(p, p['maq'], 'maqsad'); yopildi = True; break
                else:
                    if b['high'] >= p['stop']:
                        yop(p, p['stop'], 'stop'); yopildi = True; break
                    if b['low'] <= p['maq']:
                        yop(p, p['maq'], 'maqsad'); yopildi = True; break
            if yopildi:
                continue
            p['hozir'] = float(df['close'].iloc[-1])
            if len(keyin) >= 25:
                yop(p, p['hozir'], 'muddat (25 kun)')
                continue
            qoldi.append(p)
        except Exception as e:
            log('demo pozitsiya xato', p.get('s'), e)
            qoldi.append(p)
    d['ochiq'] = qoldi

    def qiymat_hozir():
        v = d['naqd']
        for p in d['ochiq']:
            if p['tur'] == 'opsion':
                v += (p.get('hozir') or p['debet'] / 100) * 100 * p['son']
            else:
                h = p.get('hozir') or p['kirish']
                v += p['kirish'] * p['q'] + ((h - p['kirish']) * p['q'] if p['tomon'] == 'BUY' else (p['kirish'] - h) * p['q'])
        return v

    kapital = qiymat_hozir()
    # Yangi pozitsiyalar: aksiya 5, kripto 3, opsion 3 — eng potensiallilari
    bor = {(p['tur'], p['s']) for p in d['ochiq']}
    for tur, soni in (('aksiya', 5), ('kripto', 3), ('opsion', 3)):
        for x in sig.get(tur, [])[:12]:
            if soni <= 0 or len(d['ochiq']) >= 25:
                break
            if (tur, x['s']) in bor or x.get('uzoq'):
                continue
            if tur == 'opsion':
                son = int(kapital * 0.03 // x['debet'])
                narx = son * x['debet']
                if son < 1 or narx > d['naqd']:
                    continue
                d['naqd'] -= narx
                d['ochiq'].append({'id': f"{tur}-{x['s']}-{bugun}", 'tur': tur, 's': x['s'], 'tomon': x['tomon'], 'nom': x['nom'], 'oyoq': x['oyoq'],
                                   'oyoqlar': x['oyoqlar'], 'muddat': x['muddat']['sana'], 'debet': x['debet'], 'maxFoyda': x.get('maxFoyda'),
                                   'son': son, 'iv': x['iv'], 'kirish': x['debet'] / 100, 'hozir': x['debet'] / 100, 'ochildi': HOZIR.isoformat(),
                                   'sabab': x.get('sabab'), 'ishonch': x.get('ishonch')})
            else:
                birlik = abs(x['px'] - x['stop'])
                q = min(kapital * 0.01 / birlik, kapital * 0.10 / x['px'])
                if q * x['px'] > d['naqd'] or q <= 0:
                    continue
                d['naqd'] -= q * x['px']
                d['ochiq'].append({'id': f"{tur}-{x['s']}-{bugun}", 'tur': tur, 's': x['s'], 'tomon': x['tomon'], 'kirish': x['px'], 'stop': x['stop'],
                                   'maq': x['maq'], 'q': round(q, 6), 'hozir': x['px'], 'ochildi': HOZIR.isoformat(),
                                   'sabab': x.get('sabab'), 'ishonch': x.get('ishonch'), 'rr': x.get('rr'), 'yan': x.get('yan')})
            bor.add((tur, x['s']))
            soni -= 1
    kapital = qiymat_hozir()
    d['tarix'].append([HOZIR.isoformat()[:16], round(kapital, 2)])
    d['tarix'] = d['tarix'][-400:]
    d['yopiq'] = d['yopiq'][:300]
    yop_ = d['yopiq']
    yutuq = [x for x in yop_ if x['natija'] > 0]
    d['stat'] = {'kapital': round(kapital, 2), 'foyda': round(kapital - d['start'], 2), 'foiz': round((kapital / d['start'] - 1) * 100, 2),
                 'yopilgan': len(yop_), 'yutuq': len(yutuq), 'winrate': round(len(yutuq) / len(yop_) * 100, 1) if yop_ else None,
                 'ochiq': len(d['ochiq']), 'naqd': round(d['naqd'], 2),
                 'turlar': {t: {'soni': len([x for x in yop_ if x['tur'] == t]), 'natija': round(sum(x['natija'] for x in yop_ if x['tur'] == t), 2)}
                            for t in ('aksiya', 'kripto', 'opsion')}}
    d['yangilandi'] = HOZIR.isoformat()
    return d


def opsion_qiymat(p, shamlar):
    """Ochiq opsion pozitsiyaning hozirgi qiymati (1 dona aksiya uchun, $): haqiqiy zanjir, bo'lmasa Black-Scholes."""
    import yfinance as yf
    try:
        ch = yf.Ticker(p['s']).option_chain(p['muddat'])
        v = 0.0
        for tr, k, n in p['oyoqlar']:
            df = ch.calls if tr == 'C' else ch.puts
            r = df[df['strike'] == k]
            if r.empty:
                raise ValueError('strike yo\'q')
            m, _ = mid(r.iloc[0])
            v += n * m
        return max(v, 0.0), 'zanjir'
    except Exception:
        df = shamlar.get('aksiya', {}).get(p['s'])
        if df is None:
            return None, None
        px = float(df['close'].iloc[-1])
        t = max((dt.date.fromisoformat(p['muddat']) - HOZIR.date()).days, 0) / 365
        return max(sum(n * bs(tr, px, k, t, p['iv']) for tr, k, n in p['oyoqlar']), 0.0), 'model'


# ---------- Asosiy ----------
KUZAT_MUDDAT = {'aksiya': 10, 'kripto': 5}  # signal muddati — savdo kunlari (bar); opsionda — muddat sanasi
KUZAT_SAQLASH_KUN, KUZAT_CAP = 60, 3000


def _naiv_indeks(df):
    idx = pd.DatetimeIndex(df.index)
    if idx.tz is not None:
        idx = idx.tz_localize(None)
    return idx.normalize()


def kuzat_yuklash():
    try:
        return json.loads(http(f'{BOT}/signal/kuzat', headers={'X-Rasm-Kalit': KALIT}))
    except Exception as e:
        log('kuzat olinmadi (yangi boshlanadi):', e)
        return []


def kuzat_bahola(kuzat, ash, ksh):
    """Ochiq signallarni signal kunidan keyingi kunlik narxlar bo'yicha baholaydi."""
    for r in kuzat:
        if r['holat'] != 'ochiq' or r['tomon'] not in ('BUY', 'SELL'):
            continue
        df = (ksh if r['kind'] == 'kripto' else ash).get(r['s'])
        if df is None or not len(df):
            continue
        idx, buy, sana, n = _naiv_indeks(df), r['tomon'] == 'BUY', pd.Timestamp(r['sana']), 0
        for ts, b in zip(idx, df.itertuples()):
            if ts <= sana:
                continue
            n += 1
            if r['kind'] == 'opsion':
                if buy and b.high >= r['be'] or not buy and b.low <= r['be']:
                    r.update(holat='ishladi', yopildi=str(ts.date())); break
                if ts.date() >= dt.date.fromisoformat(r['muddat_sana']):
                    r.update(holat='ishlamadi', yopildi=str(ts.date())); break
                continue
            stop_hit = b.low <= r['stop'] if buy else b.high >= r['stop']
            maq_hit = b.high >= r['maq'] if buy else b.low <= r['maq']
            if stop_hit or maq_hit:  # bir kunda ikkalasi bo'lsa — konservativ: stop
                r.update(holat='ishlamadi' if stop_hit else 'ishladi', yopildi=str(ts.date())); break
            if n >= KUZAT_MUDDAT[r['kind']]:
                r.update(holat='muddati_tugadi', yopildi=str(ts.date())); break


def kechikdi(tomon, px0, maq, cur):
    """Narx maqsad yo'lining yarmidan ko'pini bosib o'tgan bo'lsa — signal kechikkan."""
    yol = maq - px0
    return yol != 0 and (cur - px0) / yol >= 0.5


def kuzat_qoshish(kuzat, grup, ash, ksh, endi):
    """Yangi signallarni kuzatuvga yozadi. Ochiq signal asl parametrlari bilan qaytadi; kechikkanlar ro'yxatdan chiqadi."""
    vaqt, bugun = endi.isoformat(timespec='minutes'), endi.date().isoformat()
    ochiq = {(r['kind'], r['s'], r['tomon']): r for r in kuzat if r['holat'] == 'ochiq'}
    natija = {}
    for kind, items in grup.items():
        chiqdi = []
        for x in items:
            x['vaqt'] = vaqt
            manba = ksh if kind == 'kripto' else ash
            cur = float(manba[x['s']]['close'].iloc[-1]) if x['s'] in manba and len(manba[x['s']]) else x['px']
            r = ochiq.get((kind, x['s'], x['tomon']))
            if r is None and (kind != 'opsion' or x['tomon'] in ('BUY', 'SELL')):
                r = {'id': f"{kind}-{x['s']}-{endi:%Y%m%d%H%M}", 'kind': kind, 's': x['s'], 'tomon': x['tomon'], 'px': x['px'],
                     'vaqt': vaqt, 'sana': bugun, 'holat': 'ochiq'}
                if kind == 'opsion':
                    r.update(be=x['be'], muddat_sana=x['muddat']['sana'])
                else:
                    r.update(stop=x['stop'], maq=x['maq'])
                kuzat.append(r); ochiq[(kind, x['s'], x['tomon'])] = r
            elif r is not None:  # ochiq signal o'zgarmaydi: asl kirish, stop va maqsad bilan ko'rsatiladi
                x['vaqt'], x['px'] = r['vaqt'], r['px']
                if kind == 'opsion':
                    x['be'] = r['be']
                else:
                    x['stop'], x['maq'] = r['stop'], r['maq']
                    if kechikdi(x['tomon'], r['px'], r['maq'], cur):
                        chiqdi.append(x['s']); continue
            natija.setdefault(kind, []).append(x)
        if chiqdi:
            log(kind, 'kechikkan signallar chiqarildi:', len(chiqdi))
    return natija


def kuzat_stat(kuzat):
    st = {}
    for kind in ('aksiya', 'kripto', 'opsion'):
        rs = [r for r in kuzat if r['kind'] == kind]
        ish = sum(r['holat'] == 'ishladi' for r in rs)
        ishl = sum(r['holat'] == 'ishlamadi' for r in rs)
        st[kind] = {'ishladi': ish, 'ishlamadi': ishl, 'muddati_tugadi': sum(r['holat'] == 'muddati_tugadi' for r in rs),
                    'ochiq': sum(r['holat'] == 'ochiq' for r in rs), 'jami': len(rs),
                    'foiz': round(100 * ish / (ish + ishl), 1) if ish + ishl else None}
    return st


def kuzat_tozalash(kuzat, endi):
    chegara = (endi - dt.timedelta(days=KUZAT_SAQLASH_KUN)).isoformat(timespec='minutes')
    yangi = [r for r in kuzat if r['vaqt'] >= chegara or r['holat'] == 'ochiq']
    return yangi[-KUZAT_CAP:]


def main():
    import yfinance  # noqa: F401  (o'rnatilganini tekshirish)
    t0 = time.time()
    baza, indeks = aksiya_bazasi()
    tickers = sorted(set(baza) | set(ETF))
    log(f'aksiya bazasi: {len(tickers)}')
    ash = aksiya_shamlar(tickers)
    ar = tahlil(ash, 'aksiya', baza, indeks)
    kb = kripto_bazasi()
    ksh = kripto_shamlar(list(kb))
    kr = tahlil(ksh, 'kripto', kb)

    ak_items = signal_items(ar, 'aksiya')
    arz = arzon_items(ar)
    kr_items = signal_items(kr, 'kripto')
    op_items = opsion_items(ar)

    endi = dt.datetime.now(dt.timezone.utc).replace(tzinfo=None)
    kuzat = kuzat_yuklash()
    kuzat_bahola(kuzat, ash, ksh)
    grup = kuzat_qoshish(kuzat, {'aksiya': ak_items, 'kripto': kr_items, 'opsion': op_items}, ash, ksh, endi)
    ak_items, kr_items, op_items = grup.get('aksiya', []), grup.get('kripto', []), grup.get('opsion', [])
    stat = kuzat_stat(kuzat)
    kuzat = kuzat_tozalash(kuzat, endi)
    log('kuzat:', json.dumps(stat, ensure_ascii=False))

    vaqt = int(time.time() * 1000)
    paket = {
        'aksiya': {'kind': 'aksiya', 'at': vaqt, 'jami': len(ar), 'items': ak_items, 'arzon': arz, 'skan': True},
        'kripto': {'kind': 'kripto', 'at': vaqt, 'jami': len(kr), 'items': kr_items, 'skan': True},
        'opsion': {'kind': 'opsion', 'at': vaqt, 'jami': len([x for x in ar if x['dollar'] >= 50e6 or x['s'] in ETF]), 'items': op_items, 'skan': True},
    }
    try:
        eski = json.loads(http(f'{BOT}/signal/demo'))
    except Exception as e:
        log('demo holati olinmadi (yangi hisob):', e)
        eski = None
    if os.environ.get('DEMO_YANGI') == '1':
        eski = None
    paket['demo'] = demo_yangila(eski, {'aksiya': ash, 'kripto': ksh}, {'aksiya': ak_items, 'kripto': kr_items, 'opsion': op_items})

    summary = (f"### Signal skan\n- Aksiya: {len(ar)} tahlil, {len(ak_items)} signal, {len(arz)} arzon o'sish\n"
               f"- Kripto: {len(kr)} tahlil, {len(kr_items)} signal\n- Opsion: {len(op_items)} signal (haqiqiy zanjir)\n"
               f"- Demo: kapital ${paket['demo']['stat']['kapital']:,.2f} ({paket['demo']['stat']['foiz']:+.2f}%), ochiq {paket['demo']['stat']['ochiq']}, "
               f"yopilgan {paket['demo']['stat']['yopilgan']}\n- Vaqt: {time.time() - t0:.0f} s\n")
    log(summary)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        open(os.environ['GITHUB_STEP_SUMMARY'], 'a').write(summary)
    paket['kuzat'] = {'kuzat': kuzat, 'stat': stat}
    tana = json.dumps(paket, separators=(',', ':'), default=float).encode()
    log(f'hajm: {len(tana) / 1024:.0f} KB')
    if os.environ.get('QURUQ') == '1':
        open('signal-skan.json', 'wb').write(tana)
        return
    r = http(f'{BOT}/signal/yukla', data=tana, headers={'Content-Type': 'application/json', 'X-Rasm-Kalit': KALIT}, timeout=60)
    log('bot javobi:', r.decode()[:200])


if __name__ == '__main__':
    main()
