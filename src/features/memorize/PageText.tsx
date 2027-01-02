import { memo, useEffect, useRef, type CSSProperties } from 'react';
import { ar, type Ayah, type Quran } from '../../lib/quran';
import { hasReason } from '../../lib/tafsir';
import { STAR_POINTS } from '../../components/Tile';
import { isHidden, wordsOf, type Hide } from '../../lib/passages';

/** What a click does, for the keyboard too. */
const press = (act: () => void) => ({
  role: 'button',
  tabIndex: 0,
  onClick: act,
  onKeyDown: (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      act();
    }
  },
});

export const PageText = memo(function PageText({
  quran,
  ayahs,
  current,
  hide,
  shown,
  onAyah,
  onWord,
  onTafsir,
}: {
  quran: Quran;
  ayahs: Ayah[];
  current: number | null;
  hide: Hide;
  /** revealed words, as "ayahIndex:wordIndex"; "ayahIndex:*" reveals the whole ayah */
  shown: Set<string>;
  onAyah?: (i: number) => void;
  onWord?: (key: string) => void;
  /** the number of the ayah was pressed, or the reason the surah was revealed */
  onTafsir: (i: number, why?: boolean) => void;
}) {
  // group consecutive ayahs by surah so each surah opening gets its header
  const blocks: { surah: number; start: boolean; items: { a: Ayah; i: number }[] }[] = [];
  ayahs.forEach((a, i) => {
    const last = blocks.at(-1);
    if (!last || last.surah !== a.surah) blocks.push({ surah: a.surah, start: a.ayah === 1, items: [] });
    blocks.at(-1)!.items.push({ a, i });
  });
  const bismillah = quran.pages[1][0].text;

  // the page follows the reciter when the ayah is out of sight
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = current === null ? null : box.current?.querySelector('.is-playing');
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top > 110 && r.bottom < window.innerHeight - 210) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollBy({ top: r.top - window.innerHeight * 0.28, behavior: calm ? 'auto' : 'smooth' });
  }, [current]);

  return (
    <div ref={box}>
      {blocks.map((b) => {
        const s = quran.surahs[b.surah - 1];
        return (
          <section key={b.surah} className="mz__surah">
            {b.start && (
              <header className="surah-band">
                <span className="surah-band__name">سورة {s.name}</span>
                <span className="surah-band__meta">
                  {s.place}، آياتها {ar(s.ayahs)}
                </span>
                {hasReason(b.surah, 1) && (
                  <button className="surah-band__reason" onClick={() => onTafsir(b.items[0].i, true)}>
                    سبب النزول
                  </button>
                )}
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
                        ...press(() => onAyah(i)),
                        'aria-label': anyVeiled ? `الآية ${ar(a.ayah)} مخفية، انقر لكشفها` : undefined,
                      })}
                    >
                      {hide !== 'none'
                        ? words.map((w, k) => (
                            <span key={w.key}>
                              {k > 0 && ' '}
                              <span
                                className={`word ${w.veiled ? 'veil' : ''} ${open ? 'is-open' : ''}`}
                                style={{ '--w': Math.min(k, 24) } as CSSProperties}
                                aria-hidden={w.veiled || undefined}
                                onClick={w.veiled && onWord ? () => onWord(w.key) : undefined}
                              >
                                {w.text}
                              </span>
                            </span>
                          ))
                        : a.text}
                    </span>
                    <span
                      className={`ayah-end ${hasReason(a.surah, a.ayah) ? 'has-reason' : ''}`}
                      {...press(() => onTafsir(i))}
                      aria-haspopup="dialog"
                      aria-label={`تفسير الآية ${ar(a.ayah)}${hasReason(a.surah, a.ayah) ? '، ولها سبب نزول' : ''}`}
                    >
                      <svg viewBox="-54 -54 108 108" aria-hidden="true">
                        <polygon points={STAR_POINTS} />
                      </svg>
                      <span>{ar(a.ayah)}</span>
                    </span>{' '}
                  </span>
                );
              })}
            </p>
          </section>
        );
      })}
    </div>
  );
});
