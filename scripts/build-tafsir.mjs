// Turns the Tafsir Center's database into the three files the app reads. Run it when the source is updated:
//   1. download quran.db from https://huggingface.co/datasets/tafsircenter/tafsir-mcp-data (CC BY 4.0, 234 MB)
//   2. node scripts/build-tafsir.mjs path/to/quran.db
// The wording is never touched. What changes is only where a text is filed; see blocksOf().
import { readFile, writeFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';

const path = process.argv[2];
if (!path) throw new Error('usage: node scripts/build-tafsir.mjs path/to/quran.db');
const db = new DatabaseSync(path, { readOnly: true });
const data = new URL('../public/data/', import.meta.url);
const { surahs, ayahs } = JSON.parse(await readFile(new URL('quran.json', data), 'utf8'));
const write = (url, value) => writeFile(url, JSON.stringify(value) + '\n');

/* ---------- the two tafsirs: [surah, first ayah, last ayah, text], ayahs explained together kept together ---------- */
function tafsir(sql) {
  const rows = db.prepare(sql).all();
  if (rows.length !== ayahs.length) throw new Error(`${rows.length} rows for ${ayahs.length} ayahs`);
  const out = [];
  rows.forEach(({ s, a, t }, i) => {
    if (s !== ayahs[i][0] || a !== ayahs[i][1]) throw new Error(`row ${i} is ${s}:${a}`);
    const text = t
      ?.replace(/\r\n?/g, '\n')
      .replace(/ \(\*\)(.*?)\s*_{5,}\s*\(\*\) قال [^:]*للشاملة:.*$/s, '$1') // a remark of whoever typed the book in, not of the book
      .trim();
    if (!text) throw new Error(`no text for ${s}:${a}`);
    const last = out.at(-1);
    if (last && last[0] === s && last[3] === text) last[2] = a;
    else out.push([s, a, a, text]);
  });
  return out;
}
const mukhtasar = tafsir('select surahNo s, ayahNo a, Mukhtasarar t from QuranTafseer order by 1, 2');
const muyassar = tafsir('select sura s, aya a, tafsir t from tafsir_moyassar order by 1, 2');

/* ---------- reasons of revelation: { s: surah, a: [ayahs], t: text }, notes left between ¬ and ¥ as in the source ---------- */
// bare letters, doubled ones once («ٱلَّيْلِ» is «الليل»), so the plain spelling of the source meets the Uthmani one
const bare = (s) => s.replace(/[\u0621-\u0627\u0648-\u064a\u0671]/g, '').replace(/[^\u0628-\u063a\u0641-\u0647]/g, '').replace(/(.)\1+/g, '$1');
const plain = (s) => s.replace(/[^\u0621-\u063a\u0641-\u064a]/g, '').replace(/[أإآ]/g, 'ا');
const ayahText = new Map(ayahs.map(([s, a, , , t]) => [`${s}:${a}`, t]));
const surahId = new Map(surahs.map((s) => [plain(s.name), s.id]));
const HEAD = /^(?:\d+\s*-\s*)?و?(?:قال|قوله)\s+(?:الله\s+)?تعالى\s*:?\s*\{([^}]*)\}\s*\.?\s*(?:\[([^\]:]+):\s*([^\]]+)\]\s*\.?)?/;
const POINTER = /انظر [^.{]*الحديث السابق\.?$/;

/**
 * An entry of the source may hold the reasons of several places, each opened by «قال تعالى: {…} [البقرة: 113].», and some
 * are filed under a neighbouring ayah. So each is filed by the place it names itself, and the quote must be there.
 */
function blocksOf(s, a, raw) {
  const text = raw.replace(/\r\n?/g, '\n').trim();
  const blocks = [];
  let open = null; // places named, still waiting for their text
  let inNote = false;
  for (const line of text.split('\n')) {
    const head = !inNote && line.trim().match(HEAD);
    for (const c of line) inNote = c === '¬' ? true : c === '¥' ? false : inNote;
    if (head) {
      const [whole, quote, name, nums] = head;
      const at = surahId.get(plain(name ?? '')) ?? s; // a name left out or misspelt means this surah; the quote settles it
      let list = [...quote.matchAll(/\(\s*(\d+)\s*\)/g)].map((m) => Number(m[1])); // each ayah in the quote ends with its number
      if (!list.length) list = [a];
      if (nums) {
        const [from, to] = nums.match(/\d+/g).map(Number);
        list = nums.includes('-') ? Array.from({ length: to - from + 1 }, (_, i) => from + i) : to ? [from, to] : [from];
      }
      const said = bare(quote);
      const there = bare(list.map((n) => ayahText.get(`${at}:${n}`)).join(''));
      if (!there.includes(said)) throw new Error(`the quote in ${s}:${a} is not in ${at}:${list}: ${quote}`);
      open ??= { s: at, a: [], lines: [] };
      if (open.s !== at) throw new Error(`two surahs opened together in ${s}:${a}`);
      open.a.push(...list);
      const rest = line.trim().slice(whole.length).trim();
      if (rest) open.lines.push(rest);
      continue;
    }
    if (!line.trim() || (!blocks.length && !open && /^سورة \S+( \S+)?$/.test(line.trim()))) continue;
    if (open) {
      blocks.push(open);
      open = null;
    }
    if (!blocks.length) blocks.push({ s, a: [a], lines: [] });
    blocks.at(-1).lines.push(line.trim());
  }
  return blocks.map((b) => ({ s: b.s, a: b.a, t: b.lines.join('\n') })); // a place named last with nothing after it has its own entry
}

let nuzul = [];
for (const { s, a, t } of db.prepare('select surahNo s, ayahNo a, nozoolInfo t from ayah_content_nozool order by 1, 2').all()) {
  for (const b of blocksOf(s, a, t)) {
    const same = nuzul.find((x) => x.s === b.s && x.t === b.t);
    const before = nuzul.at(-1);
    if (same) same.a.push(...b.a);
    // «see the previous hadith»: these ayahs belong with it
    else if (POINTER.test(b.t) && b.t.length < 140 && before.s === b.s) before.a.push(...b.a);
    else nuzul.push(b);
  }
}
for (const b of nuzul) b.a = [...new Set(b.a)].sort((x, y) => x - y);
nuzul.sort((x, y) => x.s - y.s || x.a[0] - y.a[0]);

await write(new URL('mukhtasar.json', data), mukhtasar);
await write(new URL('muyassar.json', data), muyassar);
await write(new URL('nuzul.json', data), nuzul);
// which ayahs have one, small enough to come with the app: the page marks them before any of this is downloaded
const marked = {};
for (const b of nuzul) marked[b.s] = [...new Set([...(marked[b.s] ?? []), ...b.a])].sort((x, y) => x - y);
await write(new URL('../src/content/nuzul-ayahs.json', import.meta.url), marked);
console.log(`${mukhtasar.length} + ${muyassar.length} passages of tafsir, ${nuzul.length} reasons for ${Object.values(marked).flat().length} ayahs`);
