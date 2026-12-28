import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../../store/store';
import { useQuran, useWide } from '../../lib/hooks';
import { ar, type Quran } from '../../lib/quran';
import { SURAH_NOTES } from '../../content/surah-notes';
import { PROPHETS } from '../../content/prophets';
import { Head } from '../../components/Head';
import { Pick } from '../../components/Pick';
import { StarNum } from '../../components/StarNum';
import { NextPageIcon } from '../../icons/icons';
import { ayahText } from './dailyStories';
import { Tales } from './Tales';
import './stories-page.css';

type Tab = 'tales' | 'prophets' | 'surahs';
export const STORY_TABS: [Tab, string][] = [
  ['tales', 'أهل القرآن'],
  ['prophets', 'الأنبياء'],
  ['surahs', 'السور'],
];

const ABOUT: Record<Tab, string> = {
  tales: 'قصص حقيقية من كتب الحديث، لأناس عاشوا مع القرآن.',
  prophets: 'من آدم إلى محمد عليهم الصلاة والسلام، ومواضع ذكرهم.',
  surahs: 'وقفات قصيرة تعين على فهم ما تحفظ.',
};

/** The open part of the stories, for an address that may name only a prophet or a surah. */
export const storyTab = (q: URLSearchParams): Tab => (q.get('tab') as Tab) ?? (q.get('prophet') ? 'prophets' : Number(q.get('surah')) ? 'surahs' : 'tales');

export function Stories() {
  const { quran } = useQuran();
  const [params, setParams] = useSearchParams();
  const focusSurah = Number(params.get('surah')) || null;
  const focusProphet = params.get('prophet');
  const tab = storyTab(params);

  return (
    <div className="page page--wide stories">
      <Head title="الحكايات">
        <p>{ABOUT[tab]}</p>
      </Head>
      <div className="stories__tabs">
        <Pick role="tab" label="أبواب الحكايات" value={tab} onChange={(id) => setParams({ tab: id }, { replace: true })} options={STORY_TABS} />
      </div>

      {tab === 'tales' && <Tales focus={params.get('tale')} />}
      {quran && tab === 'surahs' && <SurahNotes quran={quran} focus={focusSurah} />}
      {quran && tab === 'prophets' && <Prophets quran={quran} focus={focusProphet} />}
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
    <>
      <p className="stories__intro muted">للتوسع ارجع إلى تفسير موثوق كتفسير ابن كثير أو السعدي.</p>
      <div className="notes">
        {SURAH_NOTES.map((n) => {
          const s = quran.surahs[n.surah - 1];
          const mine = (() => {
            for (let p = s.pages[0]; p <= s.pages[1]; p++) if (pages[p]) return true;
            return false;
          })();
          return (
            <article key={n.surah} ref={n.surah === focus ? focusRef : undefined} className={`note card ${n.surah === focus ? 'is-focus' : ''}`}>
              <header className="note__head">
                <StarNum n={n.surah} on={mine} />
                <h2 className="display">سورة {s.name}</h2>
                {mine && <span className="note__seal">من محفوظك</span>}
              </header>
              <p className="note__theme">{n.theme}</p>
              <div className="note__pause">
                <strong className="display">وقفة</strong>
                <p>{n.pause}</p>
                {n.source && <cite>{n.source}</cite>}
              </div>
              <Link to={`/page/${s.pages[0]}`} className="note__open">
                افتح السورة في المصحف <NextPageIcon size={16} />
              </Link>
            </article>
          );
        })}
      </div>
    </>
  );
}

function Prophets({ quran, focus }: { quran: Quran; focus: string | null }) {
  // side by side on a wide screen, one under the other on a phone
  const wide = useWide();
  const [open, setOpen] = useState<string | null>(focus);
  const focusRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    focusRef.current?.scrollIntoView({ block: wide ? 'nearest' : 'start', behavior: 'smooth' });
  }, [focus, wide]);
  const shown = wide ? (open ?? PROPHETS[0].id) : open;
  const told = PROPHETS.find((p) => p.id === shown);

  return (
    <div className="prophets">
      <ol className="prophets__list card">
        {PROPHETS.map((p, i) => {
          const isOpen = shown === p.id;
          return (
            <li key={p.id} ref={p.id === focus ? focusRef : undefined} className={`prophet ${isOpen ? 'is-open' : ''}`}>
              <button className="prophet__head" aria-expanded={isOpen} onClick={() => setOpen(isOpen && !wide ? null : p.id)}>
                <StarNum n={i + 1} on={isOpen} />
                <span className="prophet__name display">{p.name}</span>
                <span className="prophet__chev" aria-hidden="true" />
              </button>
              {!wide && (
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      className="prophet__body"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                    >
                      <Told p={p} quran={quran} />
                    </motion.div>
                  )}
                </AnimatePresence>
              )}
            </li>
          );
        })}
      </ol>
      {wide && told && (
        <motion.article key={told.id} className="prophets__pane card" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}>
          <h2 className="display">{told.name}</h2>
          <Told p={told} quran={quran} />
        </motion.article>
      )}
    </div>
  );
}

function Told({ p, quran }: { p: (typeof PROPHETS)[number]; quran: Quran }) {
  return (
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
  );
}
