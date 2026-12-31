export const TOTAL_PAGES = 604;

export interface Surah {
  id: number;
  name: string;
  latin: string;
  place: 'مكية' | 'مدنية';
  ayahs: number;
  pages: [number, number];
  bismillah: boolean;
}

export interface Ayah {
  surah: number;
  ayah: number;
  page: number;
  juz: number;
  text: string;
}

export interface Quran {
  surahs: Surah[];
  pages: Ayah[][]; // index 1..604
  juzOfPage: number[]; // index 1..604
}

type RawAyah = [number, number, number, number, string];

let cache: Promise<Quran> | null = null;

export function loadQuran(): Promise<Quran> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/quran.json`)
    .then((r) => {
      if (!r.ok) throw new Error('تعذّر تحميل نص المصحف');
      return r.json() as Promise<{ surahs: Surah[]; ayahs: RawAyah[] }>;
    })
    .then(({ surahs, ayahs }) => {
      const pages: Ayah[][] = Array.from({ length: TOTAL_PAGES + 1 }, () => []);
      const juzOfPage: number[] = new Array(TOTAL_PAGES + 1).fill(0);
      for (const [surah, ayah, page, juz, text] of ayahs) {
        pages[page].push({ surah, ayah, page, juz, text });
        juzOfPage[page] ||= juz;
      }
      return { surahs, pages, juzOfPage };
    })
    .catch((e) => {
      cache = null;
      throw e;
    });
  return cache;
}

/** Pages of each juz, from Madinah mushaf layout. Juz n starts at JUZ_START[n-1]. */
export const JUZ_START = [
  1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382,
  402, 422, 442, 462, 482, 502, 522, 542, 562, 582,
];

export function juzPages(juz: number): number[] {
  const start = JUZ_START[juz - 1];
  const end = juz === 30 ? TOTAL_PAGES : JUZ_START[juz] - 1;
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

export function juzOf(page: number): number {
  let j = 1;
  for (let i = 0; i < JUZ_START.length; i++) if (page >= JUZ_START[i]) j = i + 1;
  return j;
}

const ORDINALS = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
const UNITS = ['الحادي', ...ORDINALS.slice(1, 9)];

/** «الجزء الثامن والعشرون», the way it is written over a page. */
export function juzName(juz: number) {
  const word =
    juz <= 10
      ? ORDINALS[juz - 1]
      : juz < 20
        ? `${UNITS[juz - 11]} عشر`
        : juz === 20
          ? 'العشرون'
          : juz === 30
            ? 'الثلاثون'
            : `${UNITS[juz - 21]} والعشرون`;
  return `الجزء ${word}`;
}

/** Surahs that appear on a given page (a page can hold several). */
export function surahsOnPage(q: Quran, page: number): Surah[] {
  const ids = [...new Set(q.pages[page].map((a) => a.surah))];
  return ids.map((id) => q.surahs[id - 1]);
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const ar = (n: number | string) => String(n).replace(/\d/g, (d) => AR_DIGITS[+d]);

/** The file of an ayah within a host: see HOSTS in steady.ts. */
export function audioPath(reciter: string, surah: number, ayah: number) {
  const p = (n: number) => String(n).padStart(3, '0');
  return `${reciter}/${p(surah)}${p(ayah)}.mp3`;
}

/** Each has all 6236 ayahs, on both hosts. The pace comes from the length of the whole recording. */
export const RECITERS = [
  { id: 'Husary_Muallim_128kbps', name: 'الحصري، المصحف المعلّم', note: 'بطيء وواضح، الأنسب للحفظ' },
  { id: 'Minshawy_Murattal_128kbps', name: 'المنشاوي، مرتّل', note: 'هادئ وخاشع' },
  { id: 'Alafasy_128kbps', name: 'مشاري العفاسي', note: 'إيقاع متوسط' },
  { id: 'Husary_128kbps', name: 'الحصري، مرتّل', note: 'بطيء وواضح' },
  { id: 'Ayman_Sowaid_64kbps', name: 'أيمن سويد', note: 'بطيء وواضح' },
  { id: 'Abdul_Basit_Murattal_64kbps', name: 'عبد الباسط عبد الصمد، مرتّل', note: 'إيقاع متوسط' },
  { id: 'Muhammad_Ayyoub_128kbps', name: 'محمد أيوب', note: 'إيقاع متوسط' },
  { id: 'Hudhaify_128kbps', name: 'علي الحذيفي', note: 'إيقاع متوسط' },
  { id: 'Abdullah_Basfar_192kbps', name: 'عبد الله بصفر', note: 'إيقاع متوسط' },
  { id: 'Yasser_Ad-Dussary_128kbps', name: 'ياسر الدوسري', note: 'إيقاع متوسط' },
  { id: 'Ghamadi_40kbps', name: 'سعد الغامدي', note: 'إيقاع متوسط، والأخفّ على الاتصال الضعيف' },
  { id: 'Maher_AlMuaiqly_64kbps', name: 'ماهر المعيقلي', note: 'إيقاع سريع' },
  { id: 'Abdurrahmaan_As-Sudais_192kbps', name: 'عبد الرحمن السديس', note: 'إيقاع سريع' },
  { id: 'Saood_ash-Shuraym_128kbps', name: 'سعود الشريم', note: 'إيقاع سريع' },
] as const;

/**
 * Arabic count phrase: «صفحة واحدة»، «صفحتان»، «٣ صفحات»، «١١ يومًا»، «١٠٠ يوم»، «١٠٥ أيام».
 * `many` is the accusative form used after 11–99.
 */
export function countOf(n: number, one: string, two: string, few: string, many = one) {
  if (n === 1) return one;
  if (n === 2) return two;
  const tail = n % 100;
  if (tail >= 3 && tail <= 10) return `${ar(n)} ${few}`;
  if (tail >= 11) return `${ar(n)} ${many}`;
  return `${ar(n)} ${many.replace(/\u064B\u0627$/, '')}`;
}
/** "نصف صفحة", "٣ صفحات ونصف"… for a day that may include half a page. */
export const dayPages = (done: number, half: boolean) =>
  !half ? pagesCount(done) : done === 0 ? 'نصف صفحة' : `${pagesCount(done)} ونصف`;

export const pagesCount = (n: number) => countOf(n, 'صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة');
/** the same after a verb or preposition: «بعد صفحتين», «راجع صفحتين» */
export const pagesObj = (n: number) => countOf(n, 'صفحة واحدة', 'صفحتين', 'صفحات', 'صفحة');
export const daysCount = (n: number) => countOf(n, 'يوم واحد', 'يومان', 'أيام', 'يومًا');
export const daysObj = (n: number) => countOf(n, 'يوم واحد', 'يومين', 'أيام', 'يومًا');
