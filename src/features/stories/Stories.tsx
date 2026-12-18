import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../../store/store';
import { useQuran } from '../../lib/hooks';
import { ar, type Quran } from '../../lib/quran';
import { SURAH_NOTES } from '../../content/surah-notes';
import { PROPHETS } from '../../content/prophets';
import { ayahText } from './dailyStories';
import './stories-page.css';

type Tab = 'surahs' | 'prophets';

export function Stories() {
  const { quran } = useQuran();
  const [params, setParams] = useSearchParams();
  const focusSurah = Number(params.get('surah')) || null;
  const focusProphet = params.get('prophet');
  const tab: Tab = (params.get('tab') as Tab) ?? (focusProphet ? 'prophets' : 'surahs');

  return (
    <div className="page stories">
      <header className="stories__head">
        <h1 className="display">القصص</h1>
        <p className="muted">وقفات قصيرة تعين على فهم ما تحفظ. للتوسع ارجع إلى تفسير موثوق كتفسير ابن كثير أو السعدي.</p>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'surahs'} onClick={() => setParams({ tab: 'surahs' })}>
            مع السور
          </button>
          <button role="tab" aria-selected={tab === 'prophets'} onClick={() => setParams({ tab: 'prophets' })}>
            قصص الأنبياء
          </button>
        </div>
      </header>

      {quran && (tab === 'surahs' ? <SurahNotes quran={quran} focus={focusSurah} /> : <Prophets quran={quran} focus={focusProphet} />)}
    </div>
  );
}

function SurahNotes({ quran, focus }: { quran: Quran; focus: number | null }) {
  const pages = useStore((s) => s.pages);
  const focusRef = useRef<HTMLElement>(null);
  useEffect(() => {
    focusRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [focus]);

  return (
    <div className="notes">
      {SURAH_NOTES.map((n) => {
        const s = quran.surahs[n.surah - 1];
        const mine = (() => {
          for (let p = s.pages[0]; p <= s.pages[1]; p++) if (pages[p]) return true;
          return false;
        })();
        return (
          <article
            key={n.surah}
            ref={n.surah === focus ? focusRef : undefined}
            className={`note ${n.surah === focus ? 'is-focus' : ''}`}
          >
            <header className="note__head">
              <h2 className="display">سورة {s.name}</h2>
              {mine && <span className="note__seal">من محفوظك</span>}
            </header>
            <p className="note__theme">{n.theme}</p>
            <div className="note__pause">
              <span className="note__pause-label">وقفة</span>
              <p>{n.pause}</p>
              {n.source && <cite>{n.source}</cite>}
            </div>
            <Link to={`/page/${s.pages[0]}`} className="note__open">
              افتح السورة في المصحف
            </Link>
          </article>
        );
      })}
    </div>
  );
}

function Prophets({ quran, focus }: { quran: Quran; focus: string | null }) {
  const [open, setOpen] = useState<string | null>(focus);
  const focusRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    focusRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [focus]);

  return (
    <ol className="prophets">
      {PROPHETS.map((p, i) => {
        const isOpen = open === p.id;
        return (
          <li key={p.id} ref={p.id === focus ? focusRef : undefined} className={`prophet ${isOpen ? 'is-open' : ''}`}>
            <button className="prophet__head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : p.id)}>
              <span className="prophet__num">{ar(i + 1)}</span>
              <span className="prophet__name display">{p.name}</span>
              <span className="prophet__chev" aria-hidden="true" />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  className="prophet__body"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.28 }}
                >
                  <div className="prophet__inner">
                    <p>{p.story}</p>
                    <p className="prophet__lesson">{p.lesson}</p>
                    <p className="prophet__where muted">ذُكرت قصته في:</p>
                    <ul className="prophet__refs">
                      {p.refs.map(([s, a]) => {
                        const ay = ayahText(quran, s, a);
                        return (
                          <li key={`${s}:${a}`}>
                            <Link to={`/page/${ay?.page ?? quran.surahs[s - 1].pages[0]}`}>
                              {quran.surahs[s - 1].name}، الآية {ar(a)}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ol>
  );
}
