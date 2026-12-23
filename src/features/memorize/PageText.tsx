import { memo } from 'react';
import { ar, type Ayah, type Quran } from '../../lib/quran';
import { wordsOf } from '../../lib/passages';

/** none: everything shows. gaps: every third word is hidden. starts: only first words show. all: everything is hidden. */
export type Hide = 'none' | 'gaps' | 'starts' | 'all';

const isHidden = (hide: Hide, i: number, w: number) => {
  if (hide === 'none') return false;
  if (hide === 'gaps') return (w + i) % 3 === 2;
  if (hide === 'starts') return w > 0;
  return !(i === 0 && w === 0); // the very first word is always given, to start from
};

export const PageText = memo(function PageText({
  quran,
  ayahs,
  current,
  hide,
  shown,
  onAyah,
  onWord,
}: {
  quran: Quran;
  ayahs: Ayah[];
  current: number | null;
  hide: Hide;
  /** revealed words, as "ayahIndex:wordIndex"; "ayahIndex:*" reveals the whole ayah */
  shown: Set<string>;
  onAyah?: (i: number) => void;
  onWord?: (key: string) => void;
}) {
  // group consecutive ayahs by surah so each surah opening gets its header
  const blocks: { surah: number; start: boolean; items: { a: Ayah; i: number }[] }[] = [];
  ayahs.forEach((a, i) => {
    const last = blocks.at(-1);
    if (!last || last.surah !== a.surah) blocks.push({ surah: a.surah, start: a.ayah === 1, items: [] });
    blocks.at(-1)!.items.push({ a, i });
  });
  const bismillah = quran.pages[1][0].text;

  return (
    <>
      {blocks.map((b) => {
        const s = quran.surahs[b.surah - 1];
        return (
          <section key={b.surah} className="mz__surah">
            {b.start && (
              <header className="surah-band">
                <span className="surah-band__name display">سورة {s.name}</span>
                <span className="surah-band__meta">
                  {s.place}، آياتها {ar(s.ayahs)}
                </span>
              </header>
            )}
            {b.start && s.bismillah && <p className="mz__bismillah">{bismillah}</p>}
            <p className="mz__text">
              {b.items.map(({ a, i }) => {
                const open = shown.has(`${i}:*`);
                const words = wordsOf(a.text).map((text, w) => ({
                  text,
                  key: `${i}:${w}`,
                  veiled: !open && isHidden(hide, i, w) && !shown.has(`${i}:${w}`),
                }));
                const anyVeiled = words.some((w) => w.veiled);
                return (
                  <span key={a.ayah}>
                    <span
                      className={`ayah ${current === i ? 'is-playing' : ''} ${onAyah ? 'is-live' : ''}`}
                      {...(onAyah && {
                        role: 'button',
                        tabIndex: 0,
                        'aria-label': anyVeiled ? `الآية ${ar(a.ayah)} مخفية، انقر لكشفها` : undefined,
                        onClick: () => onAyah(i),
                        onKeyDown: (e: React.KeyboardEvent) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onAyah(i);
                          }
                        },
                      })}
                    >
                      {anyVeiled
                        ? words.map((w, k) => (
                            <span key={w.key}>
                              {k > 0 && ' '}
                              <span
                                className={w.veiled ? 'veil' : undefined}
                                aria-hidden={w.veiled || undefined}
                                onClick={w.veiled && onWord ? () => onWord(w.key) : undefined}
                              >
                                {w.text}
                              </span>
                            </span>
                          ))
                        : a.text}
                    </span>
                    <span className="ayah-end">{'۝' + ar(a.ayah)}</span>{' '}
                  </span>
                );
              })}
            </p>
          </section>
        );
      })}
    </>
  );
});
