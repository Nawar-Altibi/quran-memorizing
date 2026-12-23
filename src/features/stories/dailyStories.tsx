import type { NavigateFunction } from 'react-router-dom';
import { ar, daysObj, pagesObj, type Quran } from '../../lib/quran';
import { addDays, type DailyPlan, type DayLog, type PageState } from '../../lib/scheduler';
import { DAILY_AYAT, HADITH, dayIndex } from '../../content/daily';
import { SURAH_NOTES, noteFor } from '../../content/surah-notes';
import { PROPHETS } from '../../content/prophets';
import { BeadsIcon, LanternIcon, MihrabIcon, PalmIcon, RahlIcon, StarIcon } from '../../icons/icons';
import type { Story } from './StoryViewer';

export function ayahText(q: Quran, surah: number, ayah: number) {
  for (const page of q.pages) {
    const a = page.find((x) => x.surah === surah && x.ayah === ayah);
    if (a) return a;
  }
  return null;
}

export function buildStories(args: {
  quran: Quran;
  plan: DailyPlan;
  pages: Record<number, PageState>;
  log: Record<string, DayLog>;
  today: string;
  streak: number;
  navigate: NavigateFunction;
}): Story[] {
  const { quran, plan, pages, log, today, streak, navigate } = args;
  const stories: Story[] = [];

  // 1. Ayah of the day
  const [s, a] = DAILY_AYAT[dayIndex(today, DAILY_AYAT.length)];
  const ayah = ayahText(quran, s, a);
  if (ayah) {
    stories.push({
      id: `${today}-ayah`,
      ring: 'آية اليوم',
      tone: 'glaze',
      icon: <StarIcon size={26} />,
      body: (
        <>
          <p className="story__ayah">﴿{ayah.text}﴾</p>
          <p className="story__ref">
            سورة {quran.surahs[s - 1].name}، الآية {ar(a)}
          </p>
        </>
      ),
      action: { label: 'افتح الصفحة', onClick: () => navigate(`/page/${ayah.page}`) },
    });
  }

  // 2. Today's ward
  const reviewCount = plan.near.length + plan.far.length;
  const newCount = plan.newPages.length;
  if (newCount || reviewCount) {
    const first = plan.newPages[0] ?? plan.near[0] ?? plan.far[0];
    stories.push({
      id: `${today}-ward`,
      ring: 'وردك',
      tone: 'lapis',
      icon: <MihrabIcon size={26} />,
      body: (
        <>
          <p className="story__title">وردك اليوم</p>
          <p className="story__text">
            {[
              newCount > 0 &&
                (plan.half
                  ? `حفظ ${plan.half === 'first' ? 'النصف الأول' : 'النصف الثاني'} من صفحة جديدة`
                  : `حفظ ${pagesObj(newCount)}`),
              reviewCount > 0 && `مراجعة ${pagesObj(reviewCount)}`,
            ]
              .filter(Boolean)
              .join('، و')}
            .
          </p>
          <p className="story__ref">أحبّ الأعمال إلى الله أدومها وإن قلّ.</p>
        </>
      ),
      action: { label: 'ابدأ الآن', onClick: () => navigate(`/page/${first}?mode=${plan.newPages.length ? 'new' : 'review'}`) },
    });
  }

  // 3. Achievement
  const total = Object.keys(pages).length;
  const yesterday = log[addDays(today, -1)];
  if (total > 0) {
    const yNew = yesterday?.newPages.length ?? 0;
    const yRev = yesterday?.reviewed.length ?? 0;
    stories.push({
      id: `${today}-progress-${total}`,
      ring: 'محفوظك',
      tone: 'saffron',
      icon: <LanternIcon size={26} lit={streak > 0} />,
      body: (
        <>
          <p className="story__big">{ar(total)}</p>
          <p className="story__text">
            {total >= 3 && total <= 10 ? 'صفحات' : 'صفحة'} من ٦٠٤ في صدرك
            {streak > 1 && `، وقنديلك مضيء منذ ${daysObj(streak)}`}.
          </p>
          {(yNew > 0 || yRev > 0) && (
            <p className="story__ref">
              أمس:{' '}
              {[yNew > 0 && `حفظت ${pagesObj(yNew)}`, yRev > 0 && `راجعت ${pagesObj(yRev)}`]
                .filter(Boolean)
                .join(' و')}
            </p>
          )}
        </>
      ),
      action: { label: 'شاهد رِواقك', onClick: () => navigate('/riwaq') },
    });
  }

  // 4. Surah note: the most recently memorized surah that has a note, else a daily one
  const lastPage = Object.entries(pages).sort((x, y) => y[1].memorizedAt.localeCompare(x[1].memorizedAt))[0]?.[0];
  const surahId = lastPage ? quran.pages[+lastPage][0]?.surah : undefined;
  const note = (surahId && noteFor(surahId)) || SURAH_NOTES[dayIndex(today, SURAH_NOTES.length)];
  stories.push({
    id: `${today}-surah-${note.surah}`,
    ring: quran.surahs[note.surah - 1].name,
    tone: 'glaze',
    icon: <RahlIcon size={26} />,
    body: (
      <>
        <p className="story__title">سورة {quran.surahs[note.surah - 1].name}</p>
        <p className="story__text">{note.theme}</p>
      </>
    ),
    action: { label: 'اقرأ الوقفة كاملة', onClick: () => navigate(`/stories?surah=${note.surah}`) },
  });

  // 5. Prophet story of the day
  const p = PROPHETS[dayIndex(today, PROPHETS.length)];
  stories.push({
    id: `${today}-prophet-${p.id}`,
    ring: p.name,
    tone: 'rose',
    icon: <PalmIcon size={26} />,
    body: (
      <>
        <p className="story__title">{p.id === 'muhammad' ? p.name : `${p.name} عليه السلام`}</p>
        <p className="story__text">{p.story}</p>
      </>
    ),
    action: { label: 'القصة والآيات', onClick: () => navigate(`/stories?prophet=${p.id}`) },
  });

  // 6. Hadith
  const h = HADITH[dayIndex(today, HADITH.length)];
  stories.push({
    id: `${today}-hadith`,
    ring: 'حديث',
    tone: 'lapis',
    icon: <BeadsIcon size={26} />,
    body: (
      <>
        <p className="story__text" style={{ fontSize: '1.35rem' }}>
          قال رسول الله ﷺ: «{h.text}»
        </p>
        <p className="story__ref">{h.source}</p>
      </>
    ),
  });

  return stories;
}
