// Gemini Omni video generation through the Gemini Developer API.
// Required secret: GEMINI_API_KEY
// Usage: node scripts/gemini-video.mjs videos/<name>.json [16:9|9:16] [max_clips]
import fs from 'node:fs';
import path from 'node:path';
import { geminiOmniVideo } from './gemini-omni.mjs';

const [, , file, aspect = '16:9', maxArg = '10'] = process.argv;
const apiKey = process.env.GEMINI_API_KEY;
const maxClips = Number(maxArg) || 10;
if (!apiKey) throw new Error('GEMINI_API_KEY secret yo\'q. GitHub repo Settings → Secrets and variables → Actions ichida qo\'shing.');
if (!file || !fs.existsSync(file)) throw new Error(`Ssenariy topilmadi: ${file || '(file)'}`);

const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const model = data.geminiModel || 'gemini-omni-1.2-flash';
const scenes = data.scenes.map((scene, index) => ({ scene, index }))
  .filter(({ scene }) => (scene.type === 'video' || scene.type === 'custom') && scene.prompt && !scene.src);
if (!scenes.length) {
  console.log('Gemini uchun yangi video sahnasi yo\'q (src allaqachon mavjud).');
  process.exit(0);
}
if (scenes.length > maxClips) throw new Error(`${scenes.length} ta klip kerak, max_klip=${maxClips}. Xarajatni cheklash uchun to\'xtatildi.`);

// So'rov va javobni o'qish — scripts/gemini-omni.mjs (fal.mjs bilan bir xil standart)
const request = (scene) =>
  geminiOmniVideo({
    key: apiKey, model, prompt: scene.prompt, image: scene.image, imageEnd: scene.image_end, aspect,
    onUsage: (u) => console.log('  sarf:', JSON.stringify(u)),
    resolution: data.resolution || '720p', duration: Number(scene.duration) || 8,
  });

fs.mkdirSync('public/gemini', { recursive: true });
for (const { scene, index } of scenes) {
  console.log(`Gemini ${model}: ${index + 1}-sahna generatsiya qilinmoqda...`);
  const mp4 = await request(scene);
  if (mp4.length < 10000) throw new Error('Gemini qaytargan video fayli juda kichik yoki noto\'g\'ri.');
  const relative = `gemini/${path.basename(file, '.json')}-${index + 1}.mp4`;
  fs.writeFileSync(path.join('public', relative), mp4);
  scene.src = relative;
  scene.model = model;
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
  console.log(`✓ public/${relative} — ${(mp4.length / 1e6).toFixed(2)} MB`);
}
console.log('Gemini video kliplar tayyor.');
