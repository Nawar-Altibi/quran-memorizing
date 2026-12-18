/** Ayat shown as "آية اليوم" — references only; the text comes from the mushaf data. */
export const DAILY_AYAT: [number, number][] = [
  [54, 17], [29, 49], [87, 6], [73, 4], [20, 114], [2, 152], [13, 28], [94, 5],
  [65, 3], [2, 286], [29, 69], [39, 53], [17, 9], [15, 9], [2, 186], [3, 139],
  [16, 97], [59, 21], [38, 29], [25, 32], [75, 17], [8, 2], [2, 45], [12, 87],
  [93, 5], [47, 24], [3, 200], [33, 41], [18, 109], [9, 51],
];

export interface Hadith {
  text: string;
  source: string;
}

export const HADITH: Hadith[] = [
  { text: 'خيركم من تعلّم القرآن وعلّمه.', source: 'صحيح البخاري' },
  {
    text: 'الماهر بالقرآن مع السفرة الكرام البررة، والذي يقرأ القرآن ويتتعتع فيه وهو عليه شاقّ له أجران.',
    source: 'متفق عليه',
  },
  {
    text: 'يُقال لصاحب القرآن: اقرأ وارتقِ ورتّل كما كنت ترتّل في الدنيا، فإن منزلتك عند آخر آية تقرؤها.',
    source: 'سنن أبي داود والترمذي',
  },
  {
    text: 'تعاهدوا هذا القرآن، فوالذي نفس محمد بيده لهو أشدّ تفلّتًا من الإبل في عُقُلها.',
    source: 'متفق عليه',
  },
  { text: 'اقرؤوا القرآن، فإنه يأتي يوم القيامة شفيعًا لأصحابه.', source: 'صحيح مسلم' },
  {
    text: 'من قرأ حرفًا من كتاب الله فله به حسنة، والحسنة بعشر أمثالها.',
    source: 'سنن الترمذي',
  },
  { text: 'أحبّ الأعمال إلى الله أدومها وإن قلّ.', source: 'متفق عليه' },
];

/** Stable index for "today" so the same item shows all day. */
export function dayIndex(key: string, length: number) {
  const [y, m, d] = key.split('-').map(Number);
  const days = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  return ((days % length) + length) % length;
}
