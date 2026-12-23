// Downloads the Uthmani Quran text with page/juz metadata from api.quran.com
// and writes a compact JSON to public/data/quran.json. Run once: `npm run data`.
import { writeFile, mkdir } from 'node:fs/promises';

const API = 'https://api.quran.com/api/v4';
const out = new URL('../public/data/quran.json', import.meta.url);

async function get(path) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(API + path);
    if (res.ok) return res.json();
    if (attempt >= 4) throw new Error(`${res.status} on ${path}`);
    await new Promise((r) => setTimeout(r, 800 * attempt));
  }
}

// spellings the API gets wrong or gives in an inflected form
const NAMES = { 14: 'إبراهيم', 34: 'سبأ', 76: 'الإنسان', 78: 'النبأ', 82: 'الانفطار', 84: 'الانشقاق' };

const { chapters } = await get('/chapters?language=ar');
const surahs = chapters.map((c) => ({
  id: c.id,
  name: NAMES[c.id] ?? c.name_arabic,
  latin: c.name_simple,
  place: c.revelation_place === 'makkah' ? 'مكية' : 'مدنية',
  ayahs: c.verses_count,
  pages: c.pages,
  bismillah: c.bismillah_pre,
}));

// ayah tuple: [surah, ayah, page, juz, text]
const ayahs = [];
for (const c of chapters) {
  const { verses } = await get(
    `/verses/by_chapter/${c.id}?per_page=300&fields=text_uthmani&words=false`,
  );
  for (const v of verses) {
    ayahs.push([c.id, v.verse_number, v.page_number, v.juz_number, v.text_uthmani]);
  }
  process.stdout.write(`\r${c.id}/114`);
}

if (ayahs.length !== 6236) throw new Error(`Expected 6236 ayahs, got ${ayahs.length}`);

await mkdir(new URL('.', out), { recursive: true });
await writeFile(out, JSON.stringify({ surahs, ayahs }));
console.log(`\nWrote ${ayahs.length} ayahs.`);
