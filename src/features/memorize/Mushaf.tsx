import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../store/store';
import { usePlan, useQuran } from '../../lib/hooks';
import { ar, countOf, juzName, juzOf, juzPages, surahsOnPage } from '../../lib/quran';
import { SkyHead } from '../../components/SkyHead';
import { StarNum } from '../../components/StarNum';
import { NextPageIcon, SearchIcon } from '../../icons/icons';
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
  const guide = useStore((s) => s.guide);
  const { plan, order } = usePlan(quran);
  const [q, setQ] = useState('');

  const list = useMemo(() => {
    if (!quran) return [];
    const nq = norm(q);
    const asNumber = Number(q.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))));
    return quran.surahs.filter(
      (s) => !nq || norm(s.name).includes(nq) || s.latin.toLowerCase().includes(q.toLowerCase()) || s.id === asNumber,
    );
  }, [quran, q]);

  // the page to go on with: where the three steps stopped, else the next of today, else the next of all
  const here = guide && !pages[guide.page] ? guide.page : (plan.newPages[0] ?? order.find((p) => !pages[p]));
  const groups = useMemo(() => {
    const by = new Map<number, typeof list>();
    for (const s of list) {
      const j = juzOf(s.pages[0]);
      by.set(j, [...(by.get(j) ?? []), s]);
    }
    return [...by];
  }, [list]);

  return (
    <>
      <SkyHead title="المصحف" text="افتح أي سورة، ولون نجمتها يقول كم حفظت منها." period="fajr" />
      <div className="page index">
        <div className="index__top">
          <label className="index__search">
            <SearchIcon size={22} />
            <input type="search" className="field" placeholder="ابحث باسم السورة أو رقمها" value={q} onChange={(e) => setQ(e.target.value)} aria-label="البحث عن سورة" />
          </label>
          {quran && here && !q && (
            <Link className="index__here" to={`/page/${here}?mode=new`}>
              <span>
                <small>{guide?.page === here ? 'توقفت هنا' : 'صفحتك التالية'}</small>
                <strong>
                  {surahsOnPage(quran, here)[0].name}، صفحة {ar(here)}
                </strong>
              </span>
              <i aria-hidden="true">
                <NextPageIcon size={22} />
              </i>
            </Link>
          )}
        </div>
        {error && <p className="index__none">{error}</p>}
        {quran && list.length === 0 && <p className="index__none">لا توجد سورة بهذا الاسم. جرّب كتابته بدون تشكيل.</p>}
        <div className="index__all">
        {groups.map(([j, surahs]) => {
          const all = juzPages(j);
          const held = all.filter((p) => pages[p]).length;
          return (
            <section key={j} className="index__juz" style={{ '--n': surahs.length } as CSSProperties}>
              <header className="section__head">
                <h2>{juzName(j)}</h2>
                <span>{held === all.length ? 'مكتمل' : held ? `${ar(held)} من ${ar(all.length)}` : ''}</span>
              </header>
              <ul className="card index__list">
                {surahs.map((s) => {
                  const [a, b] = s.pages;
                  const span = b - a + 1;
                  let done = 0;
                  for (let p = a; p <= b; p++) if (pages[p]) done++;
                  return (
                    <li key={s.id}>
                      <Link to={`/page/${a}`} className="index__row">
                        <StarNum n={s.id} colour={done === span ? 's3' : done ? 's0' : undefined} />
                        <span className="index__name">
                          <strong>{s.name}</strong>
                          <small>
                            {s.place}، {countOf(s.ayahs, 'آية واحدة', 'آيتان', 'آيات', 'آية')}
                          </small>
                        </span>
                        <span className="index__at">
                          <span>
                            <span className="sr-only">الصفحة</span>
                            <span aria-hidden="true">ص</span> {ar(a)}
                          </span>
                          {done > 0 && <small>{done === span ? 'محفوظة' : `حفظت ${ar(done)} من ${ar(span)}`}</small>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      </div>
    </>
  );
}
