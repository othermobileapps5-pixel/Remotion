# CODEMAP — remotion

> Avtomatik yasaladi (`scripts/codemap.py`). Qo'lda tahrirlamang.
> Claude: kodni o'qishdan oldin shu faylga qarang — kerakli faylni toping, keyin faqat o'shani o'qing.

## Papkalar

| Papka | Fayllar | Kod qatorlari |
|---|---|---|
| `.` | 7 | 12 |
| `.claude/skills/yt-chapters` | 3 | 76 |
| `.claude/skills/yt-edit` | 3 | 87 |
| `.claude/skills/yt-package` | 3 | 82 |
| `.claude/skills/yt-retention` | 3 | 91 |
| `.claude/skills/yt-script` | 4 | 130 |
| `.claude/skills/yt-viral` | 3 | 75 |
| `blender` | 4 | 1072 |
| `bot` | 9 | 2398 |
| `cloudflare/remotion-runner/src` | 1 | 101 |
| `scripts` | 34 | 4491 |
| `src` | 6 | 294 |
| `src/scenes` | 4 | 222 |
| `src/videos` | 2 | 114 |
| `src/videos/apollo13` | 5 | 1151 |
| `src/videos/bobil` | 2 | 596 |
| `src/videos/homepilot` | 4 | 718 |
| `src/videos/muqova` | 1 | 144 |
| `src/videos/shorts` | 1 | 161 |
| `src/videos/trading` | 1 | 385 |
| `src/videos/uzun` | 1 | 189 |
| `src/videos/venus` | 3 | 87 |

Kodsiz fayllar (rasm, ovoz, JSON, hujjat): 402 ta — xaritada ko'rsatilmagan.

## GitHub workflow'lar

| Fayl | Nomi | Ishga tushadi |
|---|---|---|
| `blender.yml` | Blender 3D | workflow_dispatch |
| `bot-ornatish.yml` | Bot o'rnatish | workflow_dispatch |
| `codemap.yml` | Kod xaritasi | push |
| `drive.yml` | Drive | workflow_dispatch |
| `faro-20s-render.yml` | Faro 20s render | push, workflow_dispatch |
| `kanal-statistika.yml` | Kanal statistikasi | workflow_dispatch |
| `musiqa-kutubxona.yml` | Musiqa kutubxona | workflow_dispatch |
| `qirqish.yml` | Qirqish | workflow_dispatch |
| `rasm.yml` | Rasm | workflow_dispatch |
| `referens.yml` | Referens tahlil | workflow_dispatch |
| `signal-skan.yml` | Signal skan | schedule, workflow_dispatch |
| `skill-tekshiruv.yml` | Skill tekshiruv | workflow_dispatch, push |
| `tadqiqot.yml` | Tadqiqot | workflow_dispatch |
| `tekshiruv.yml` | Tekshiruv | workflow_dispatch, pull_request, push |
| `ulash.yml` | Ulash | workflow_dispatch |
| `uzun-imzo.yml` | Uzun imzo | workflow_dispatch |
| `video-yasash.yml` | Video yasash | workflow_dispatch |
| `youtube-yuklash.yml` | YouTube yuklash | workflow_dispatch |

## Kod fayllari

`fayl` (qatorlar) — izoh · eksportlar


### .claude/skills/yt-chapters/
- `chapters.py` (76) · keywords, mmss, main

### .claude/skills/yt-edit/
- `deadair.py` (87) · parse_ts, load, norm, main

### .claude/skills/yt-package/
- `title.py` (82) · words, check, show, main

### .claude/skills/yt-retention/
- `retention.py` (91) · load_csv, main

### .claude/skills/yt-script/
- `hookscore.py` (130) · words, specificity, address, stakes, curiosity, brevity, classify, score, band, report, main

### .claude/skills/yt-viral/
- `swipe.py` (75) · classify, main

### blender/
- `beauty-lens-reklama.py` (435) — Beauty Lens — 15 s Shorts reklama (1080x1920, 30 fps), shisha 3D. Blender 4.2 LTS, glasskit. 0-2.8  HOOK: zardob shishasi + "WHAT'S INSIDE?"… · glow, tinted, text, lathe, arc, rrect, torus, curved_text, backdrop, show, mix, rakurs, +1
- `glasskit.py` (509) — glasskit — Blender 4.2 LTS uchun shisha 3D asboblari (bpy). Har bir blender/<nom>.py shuni import qiladi. Ishga tushirish: blender -b -P ble… · args, scene_setup, world_dark, material, emission, floor, empty, rounded_slab, blob, shape, glass_text, svg_logo, +20
- `tomy-logo.py` (54) — Namuna: shisha «TOMY» logosi — 6 s Shorts (1080×1920). glasskit bilan. Beatlar: 0–1.2 s matn pastdan ko'tariladi · 1.2–4 s sekin aylanish + … · pose
- `universal.py` (74) — Universal Blender generator — parametrlar GitHub Actions inputlaridan keladi. Bir marta yoziladi; keyingi videolar uchun yangi .py fayl kera… · pose

### bot/
- `demo-tekshir.js` (87) — ⚡ Demo hisobni tez tekshirish (mini-ilova «Orderlarni tekshir»): faqat ochiq pozitsiyalar narxi, stop/maqsad, foyda/zarar. scripts/signal_sk… · demoTekshir
- `qor.js` (437) — ❄️ AQSh qor xaritasi — bot serverida (GET /qor). Ma'lumot: NOAA ArcGIS `export` rasmlari (CORS shart emas). - Hozir: qor qalinligi — NOHRSC … · QOR_HTML
- `signal-ilova.js` (411) — 📈 Tomy signallari — Telegram mini-ilova (GET /signal). Ma'lumot: GET /signal/data?kind=opsion|aksiya|kripto (bot/signal.js). Faqat signal ko… · SIGNAL_HTML
- `signal.js` (309) — 📈 Signallar (Tomy) — Optionlar, Aksiyalar, Kripto. Tekin, kalitsiz manbalar: aksiya shamlari — Yahoo chart (zaxira: Stooq CSV), kripto — Coi… · AKSIYALAR, KRIPTO, OPSION, yahooParse, stooqParse, coinbaseParse, rssSarlavhalar, kayfiyat, ema, rsi, atr, volatillik, +14
- `worker.js` (1151) · default
- `yollar.js` (3) — AQSh interstate yo'llari (Natural Earth 10m, public domain) — scripts/yollar.py bilan yasalgan · YOLLAR

### cloudflare/remotion-runner/src/
- `index.js` (101) · default

### ./
- `remotion.config.ts` (12)

### scripts/
- `codemap.py` (196) · files, read, first_comment, symbols, route_of, workflow_info, main
- `cutout.py` (19) — Kadrdan qahramonni (odam/hayvon/asosiy obyekt) ajratish — rembg, bepul, mahalliy. python3 scripts/cutout.py <kadr.png> <chiqish.png>   → "OK…
- `drive.mjs` (156) — Google Drive bilan ishlash (egasining Drive'i, OAuth refresh token orqali). Secret'lar: GDRIVE_CLIENT_ID, GDRIVE_CLIENT_SECRET, GDRIVE_REFRE…
- `fal.mjs` (185) — AI video kliplar yasash: fal.ai (standart) yoki Runway. Ishlatish: FAL_KEY=... RUNWAY_KEY=... node scripts/fal.mjs videos/<nom>.json [16:9|9…
- `gemini-omni.mjs` (99) — Gemini Omni video (Interactions API) — fal.mjs ("model": "google/...") va gemini-video.mjs ("provider": "gemini") uchun YAGONA so'rov va jav… · findVideo, geminiOmniVideo
- `gemini-video.mjs` (44) — Gemini Omni video generation through the Gemini Developer API. Required secret: GEMINI_API_KEY Usage: node scripts/gemini-video.mjs videos/<…
- `graf-ts.cjs` (151)
- `graf.py` (477) · F, files, alias_roots, resolve, resolve_py, parse_py, ts_helper, parse_js_ast, parse_js_regex, build, origin, callers, +4
- `kadrlar.mjs` (32) — Tekshiruv uchun kadrlar: har sahnadan 2 ta kadr (o'rtasi va oxiriga yaqin), kichik o'lchamda. Ishlatish: node scripts/kadrlar.mjs videos/<no…
- `kanal-statistika.mjs` (19) — THROUGH TIME kanal statistikasi (Aron agenti uchun). node scripts/kanal-statistika.mjs → JSON (stdout)
- `kutubxona.mjs` (46) — Musiqa kutubxonasi: egasi yuklagan tekin treklar (Pixabay, YouTube Audio Library...). node scripts/kutubxona.mjs qosh <fayl.mp3> "<nom>" "<t…
- `lemo.sh` (32) — /bin/sh Lemo-Opuscar uslublar kutubxonasini yuklaydi (repoga qo'shilmaydi, ext/ — .gitignore). sh scripts/lemo.sh              → kutubxona t…
- `muqova.mjs` (85) — YouTube muqovasi: rasm (Gemini yoki tekin Cloudflare FLUX) + 2 ta dizayn (Remotion still). node scripts/muqova.mjs videos/<nom>.json out/   …
- `musiqa-tanla.mjs` (64) — Mavzuga qarab fon musiqasi: avval kutubxonadan (public/musiqa/kutubxona.json), mosi bo'lmasa Pixabay'dan qidirib. node scripts/musiqa-tanla.…
- `musiqa.mjs` (39) — Video uchun bitta umumiy kuy (Google Lyria 3.5, GEMINI_API_KEY; ~$0.08 bir kuy). Ssenariyda: "musiqa": { "prompt": "...", "rasm": "venus/pos…
- `ovoz-bot.mjs` (217) — Sahnalar uchun ovoz. • Tekin, mahalliy (limitsiz): "ovozchi": "chatterbox" (MIT, eng sifatli; ixtiyoriy "chatterbox:public/ovoz-namuna.wav" …
- `ovoz-gemini.mjs` (193) — Sahnalar uchun hikoya ovozi. • Gemini TTS (standart emas, ssenariyda "ovozXizmat": "gemini"): GEMINI_API_KEY. Har qanday til (ingliz, o'zbek…
- `ovoz.mjs` (15) — Sahnalar uchun hikoya ovozi — ssenariyga qarab ikki yo'ldan biri: • "ovozXizmat": "gemini" (Apollo-13, Bobil kabi): scripts/ovoz-gemini.mjs …
- `pixabay_musiqa.py` (133) · yangi_sessiya, ol, qidir, bot_orqali, main
- `qirq.mjs` (372) — Qirqish: uzun videodan eng yaxshi 2–3 sahnani topib, har biriga ball (1–10) qo'yadi va Shorts uchun tayyorlaydi. • Nutq — Whisper (bepul, sc…
- `sahna-rasm.mjs` (67) — Sahna rasmlari: ssenariydagi har sahnaning "rasm" (inglizcha tavsif) maydonidan rasm yasab, sahnani yozuvsiz rasmli sahnaga aylantiradi (sek…
- `serial.py` (119) — Serial epizodini yig'adi: qahramonlar va joylar har epizodda bir xil chiqishi uchun. Ishlatish: python3 scripts/serial.py videos/serial/<epi… · ref_image, order_of, last_frame
- `sfx.py` (88) — Opus 5.5 videosi uchun original SFX trek (sintez, litsenziya kerak emas). Ishga tushirish: python3 scripts/sfx.py src/videos/<nom>/timeline.… · env, key, enter, pop, ding, whoosh, put
- `sfx_track.py` (68) — Uzun video uchun SFX yo'lagi: sahna almashganda «whoosh», ovoz keskin ko'tarilgan urg'u joylarda «pop». python3 scripts/sfx_track.py <to'liq… · load, in_window, free
- `signal_skan.py` (790) · log, http, wiki_royxat, aksiya_bazasi, kripto_bazasi, aksiya_shamlar, kripto_shamlar, yangiliklar, ema, rsi, atr, hv_va_rank, +23
- `subject.py` (74) — Mavzudagi qahramonni topish va ajratish (bepul, mahalliy): CLIPSeg (matn bo'yicha) + rembg (aniq chegaralar). python3 scripts/subject.py fin… · masks, score
- `subtitr.mjs` (183) — Shorts tahlili: videodan nutq matni (so'z vaqtlari bilan) va 2–3 ta zoom joyi. • Standart — Whisper (bepul, GitHub serverida): so'zlar + ovo…
- `trading-sfx.py` (68) — Trading Shorts uchun SFX va fon musiqasi (o'zimiz sintez qilamiz, litsenziya muammosi yo'q). Ishlatish: python3 scripts/trading-sfx.py  → pu… · save, env, lp
- `tts_local.py` (53) — Tekin mahalliy ovoz (GitHub serverida, limitsiz): Chatterbox (MIT) va Kokoro (Apache 2.0) — tijorat uchun ruxsat. python3 scripts/tts_local.… · save_wav
- `ula.mjs` (106) — Ulash: bir nechta videoni berilgan tartibda silliq o'tishlar bilan bitta videoga ulaydi va Imzo uchun ssenariy yozadi. • Format: "auto" — ko…
- `uzun-imzo.mjs` (168) — Uzun videoga imzo — butun videoni render qilmasdan. Remotion faqat 3 ta qisqa oynani yasaydi: boshi (hook + subtitr), o'rtasi (obuna eslatma…
- `whisper_words.py` (51) — Whisper (bepul, mahalliy): videodan so'zlar va vaqtlari + ovoz eng baland 2–3 joy (zoom uchun). python3 scripts/whisper_words.py <16kHz mono…
- `yollar.py` (33) — AQSh interstate yo'llari -> bot/yollar.json (qor xaritasi uchun). Manba: Natural Earth 10m roads (public domain). · dp
- `youtube.mjs` (49) — Tayyor videoni YouTube'ga yuklash (YouTube Data API, resumable upload). Kerak: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN. Nom/tavsif/…

### src/
- `Root.tsx` (81) · Root
- `ScriptVideo.tsx` (78) · ScriptVideo
- `fonts.ts` (8)
- `index.ts` (5)

### src/scenes/
- `Caption.tsx` (50) · Caption
- `MediaScenes.tsx` (51) · ImageSceneView, VideoSceneView
- `TextSceneView.tsx` (52) · TextSceneView
- `TitleSceneView.tsx` (69) · TitleSceneView

### src/
- `types.ts` (99) — Video ssenariysi: videos/<nom>.json fayli shu ko'rinishda bo'ladi. Hamma vaqtlar SEKUNDDA. Fayl yo'llari public/ papkasiga nisbatan (masalan… · Theme, Voice, TitleScene, TextScene, ImageScene, VideoScene, CustomScene, Scene, VideoProps, DEFAULT_THEME, FPS
- `util.ts` (23) · resolveSrc, themeOf, transitionFrames, sceneFrames, totalFrames

### src/videos/
- `AiClips.tsx` (84) · AiClipsProps, aiClipsMetadata, AiClips

### src/videos/apollo13/
- `Scenes1.tsx` (179) · Hook, Title, Crew, Ship
- `Scenes2.tsx` (278) · Explosion, Damage, Lifeboat, Trajectory, Record
- `Scenes3.tsx` (386) · Co2, Cold, Reentry, Blackout, Splashdown, Cause, Outro
- `Spacecraft.tsx` (121) · Part, Spacecraft, Pt, Seg, bez, pathOf, pointOn
- `kit.tsx` (187) · C, ease, useScene, lerp, Sfx, Stars, Hud, TypeText, TypeSfx, Count, Words, Tag, +3

### src/videos/bobil/
- `index.tsx` (408) · BOBIL
- `kit.tsx` (188) · B, BSfx, Dusk, Skyline, ClipBg, Era, Beat, ClipText, ClipScene

### src/videos/homepilot/
- `HomePilotAd.tsx` (571) · C, S, G, Icon, TopBar, HomeScreen, SystemsScreen, TasksScreen, MoneyScreen, Wordmark, HomePilotProps, HomePilotAd
- `HomePilotWhip.tsx` (147) · HomePilotWhip

### src/videos/muqova/
- `Muqova.tsx` (144) — YouTube muqovasi (thumbnail) 1280×720 — 2 xil dizayn. `npx remotion still ... Muqova` bilan yasaladi. Qoidalar: 2–4 katta so'z, kuchli kontr… · MuqovaProps, MUQOVA_DEFAULT, Muqova

### src/videos/
- `registry.tsx` (30) · CUSTOM_SCENES

### src/videos/shorts/
- `Klip.tsx` (161) · Klip

### src/videos/trading/
- `TradingShort.tsx` (385) · TradingProps, tradingMetadata, TradingShort

### src/videos/uzun/
- `UzunImzo.tsx` (189) · UzunProps, UZUN_DEFAULT, UzunImzo

### src/videos/venus/
- `VenusDialog.tsx` (36) · DIALOG_CLIP, DIALOG_TOTAL, VenusDialog
- `VenusRomance.tsx` (51) · VenusProps, VenusRomance

## Eng ko'p import qilinadigan modullar

`types` ×11, `fonts` ×10, `kit` ×7, `util` ×6, `timeline.json` ×4, `Spacecraft` ×3, `signal.js` ×2, `gemini-omni.mjs` ×2, `HomePilotAd` ×2, `whip-timeline.json` ×2, `qor.js` ×1, `yollar.js` ×1, `signal-ilova.js` ×1, `demo-tekshir.js` ×1, `ScriptVideo` ×1
