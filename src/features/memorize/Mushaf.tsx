import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../store/store';
import { useQuran } from '../../lib/hooks';
import { ar, countOf } from '../../lib/quran';
import { Head } from '../../components/Head';
import { STAR_POINTS } from '../../components/Tile';
import { SearchIcon } from '../../icons/icons';
import './mushaf.css';

/** Strip Arabic diacritics and unify alef forms so "الاخلاص" finds «الإخلاص». */
const norm = (s: string) =>
  s
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();

export function Mushaf() {
  const { quran, error } = useQuran();
  const pages = useStore((s) => s.pages);
  const [q, setQ] = useState('');

  const list = useMemo(() => {
    if (!quran) return [];
    const nq = norm(q);
    const asNumber = Number(q.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))));
    return quran.surahs.filter(
      (s) => !nq || norm(s.name).includes(nq) || s.latin.toLowerCase().includes(q.toLowerCase()) || s.id === asNumber,
    );
  }, [quran, q]);

  return (
    <div className="page page--wide index">
      <Head title="المصحف">
        <p>افتح أي سورة، ونجمتها تمتلئ بقدر ما حفظت منها.</p>
      </Head>
      <div className="index__search">
        <SearchIcon size={20} />
        <input type="search" placeholder="ابحث باسم السورة أو رقمها" value={q} onChange={(e) => setQ(e.target.value)} aria-label="البحث عن سورة" />
      </div>
      {error && <p className="muted index__none">{error}</p>}
      {quran && list.length === 0 && <p className="muted index__none">لا توجد سورة بهذا الاسم. جرّب كتابته بدون تشكيل.</p>}
      <ul className="index__list card" hidden={!list.length}>
        {list.map((s) => {
          const [a, b] = s.pages;
          const span = b - a + 1;
          let done = 0;
          for (let p = a; p <= b; p++) if (pages[p]) done++;
          const whole = done === span;
          return (
            <li key={s.id}>
              <Link to={`/page/${a}`} className={`index__row ${whole ? 'is-whole' : ''}`}>
                <span className="index__num">
                  <svg viewBox="-52 -52 104 104" aria-hidden="true">
                    <polygon points={STAR_POINTS} className="index__star" />
                    {done > 0 && <polygon points={STAR_POINTS} className="index__fill" style={{ clipPath: `inset(${100 - (done / span) * 100}% 0 0 0)` }} />}
                  </svg>
                  <span>{ar(s.id)}</span>
                </span>
                <span className="index__name">
                  <strong className="display">{s.name}</strong>
                  <small>
                    {s.place}، {countOf(s.ayahs, 'آية واحدة', 'آيتان', 'آيات', 'آية')}
                  </small>
                </span>
                <span className="index__at">
                  <span>
                    <span className="sr-only">الصفحة</span>
                    <span aria-hidden="true">ص</span> {ar(a)}
                  </span>
                  {done > 0 && <small>{whole ? 'محفوظة' : `حفظت ${ar(done)} من ${ar(span)}`}</small>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
