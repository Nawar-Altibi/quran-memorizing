import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../store/store';
import { useQuran } from '../../lib/hooks';
import { ar, countOf } from '../../lib/quran';
import { Tile } from '../../components/Tile';
import './memorize.css';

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
    <div className="page">
      <header className="index__head">
        <h1>المصحف</h1>
        <p className="muted">افتح أي سورة للقراءة أو الحفظ. الشريط يبيّن ما حفظت منها.</p>
        <input
          className="index__search"
          type="search"
          placeholder="ابحث باسم السورة أو رقمها"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="البحث عن سورة"
        />
      </header>
      {error && <p className="muted">{error}</p>}
      <ul className="index__list">
        {list.map((s) => {
          const [a, b] = s.pages;
          const span = b - a + 1;
          let done = 0;
          for (let p = a; p <= b; p++) if (pages[p]) done++;
          const pct = done / span;
          return (
            <li key={s.id}>
              <Link to={`/page/${a}`} className="index__row">
                <span className="index__num">
                  <Tile state={pct === 1 ? { strength: 3, due: false } : null} />
                  <span style={pct === 1 ? { color: 'var(--glaze-ink)' } : undefined}>{ar(s.id)}</span>
                </span>
                <span className="index__name">
                  <strong>{s.name}</strong>
                  <small>
                    {s.place}، {countOf(s.ayahs, 'آية واحدة', 'آيتان', 'آيات', 'آية')}، من الصفحة {ar(a)}
                  </small>
                </span>
                <span className="index__bar" aria-label={`محفوظ ${ar(done)} من ${ar(span)} صفحة`}>
                  {done > 0 && `${ar(done)}/${ar(span)}`}
                  <span>
                    <span style={{ width: `${pct * 100}%` }} />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
        {quran && list.length === 0 && <p className="muted">لا توجد سورة بهذا الاسم. جرّب كتابته بدون تشكيل.</p>}
      </ul>
    </div>
  );
}
