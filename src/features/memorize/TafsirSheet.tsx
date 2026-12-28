import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../store/store';
import { ar, type Ayah, type Quran } from '../../lib/quran';
import { ayahsName, bookNow, hasReason, loadBook, passageOf, piecesOf, reasonsOf, reportsOf, TAFSIRS, type Books, type Piece, type Tafsir } from '../../lib/tafsir';
import { Pick } from '../../components/Pick';
import { Sheet } from '../../components/Sheet';
import { BackIcon, NextPageIcon } from '../../icons/icons';
import './tafsir.css';

/** The tafsir of one ayah, and why it was revealed when the source says so. */
export function TafsirSheet({
  quran,
  ayahs,
  at,
  hidden,
  onMove,
  onClose,
}: {
  quran: Quran;
  ayahs: Ayah[];
  at: number;
  /** the ayah is being recited from memory: its words must not be shown here either */
  hidden: (i: number) => boolean;
  onMove: (i: number) => void;
  onClose: () => void;
}) {
  const { surah, ayah, text } = ayahs[at];
  const kind = useStore((s) => s.settings.tafsir);
  const scale = useStore((s) => s.settings.fontScale);
  const update = useStore((s) => s.updateSettings);
  const top = useRef<HTMLDivElement>(null);
  const reason = hasReason(surah, ayah);
  const tafsir = useBook(kind);
  const nuzul = useBook('nuzul', reason);

  useEffect(() => {
    top.current?.closest('.sheet__in')?.scrollTo({ top: 0 });
  }, [at]);

  const passage = tafsir.book && passageOf(tafsir.book, surah, ayah);
  const together = passage && passage[2] > passage[1];
  const reasons = reason && nuzul.book ? reasonsOf(nuzul.book, surah, ayah) : [];

  return (
    <Sheet label={`تفسير الآية ${ar(ayah)} من سورة ${quran.surahs[surah - 1].name}`} onClose={onClose} className="sheet--read">
      <div className="tafsir" ref={top} style={{ '--read': scale } as React.CSSProperties}>
        <header className="tafsir__head">
          <button className="mz__icon-btn" disabled={at === 0} onClick={() => onMove(at - 1)} aria-label="الآية السابقة">
            <BackIcon />
          </button>
          <h2 className="display" aria-live="polite">
            {quran.surahs[surah - 1].name}، الآية {ar(ayah)}
          </h2>
          <button className="mz__icon-btn" disabled={at === ayahs.length - 1} onClick={() => onMove(at + 1)} aria-label="الآية التالية">
            <NextPageIcon />
          </button>
        </header>

        {!hidden(at) && <p className="tafsir__ayah">{text}</p>}

        <Pick<Tafsir>
          label="التفسير"
          value={kind}
          onChange={(k) => update({ tafsir: k })}
          options={[
            ['mukhtasar', TAFSIRS.mukhtasar.name],
            ['muyassar', TAFSIRS.muyassar.name],
          ]}
        />

        <section className="tafsir__text">
          {together && <p className="tafsir__span">تفسير {ayahsName(Array.from({ length: passage[2] - passage[1] + 1 }, (_, i) => passage[1] + i), true)} معًا</p>}
          {passage ? passage[3].split('\n').map((l, i) => l.trim() && <Line key={i} pieces={piecesOf(l)} />) : <Waiting of={tafsir} what="التفسير" />}
        </section>

        {reason && (
          <section className="tafsir__reason">
            <h3 className="display">سبب النزول</h3>
            {!nuzul.book && <Waiting of={nuzul} what="سبب النزول" />}
            {reasons.map((r) => (
              <div key={r.a[0] + r.t.slice(0, 40)}>
                {r.a.length > 1 && <p className="tafsir__span">في {ayahsName(r.a, true)}</p>}
                {reportsOf(r.t).map((report, i) => (
                  <article key={i} className="report">
                    {report.lines.map((l, k) => (
                      <Line key={k} pieces={l} />
                    ))}
                    {report.notes.length > 0 && (
                      <details>
                        <summary>التخريج والحواشي</summary>
                        <ol>
                          {report.notes.map((n, k) => (
                            <li key={k}>{words(n)}</li>
                          ))}
                        </ol>
                      </details>
                    )}
                  </article>
                ))}
              </div>
            ))}
          </section>
        )}

        <footer className="tafsir__source">
          {TAFSIRS[kind].by}.{reason && ' وأسباب النزول من مركز تفسير.'} النصوص من قاعدة بيانات{' '}
          <a href="https://tafsir.net" target="_blank" rel="noreferrer">
            مركز تفسير للدراسات القرآنية
          </a>{' '}
          برخصة{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/deed.ar" target="_blank" rel="noreferrer" dir="ltr">
            CC BY 4.0
          </a>
        </footer>
      </div>
    </Sheet>
  );
}

const words = (pieces: Piece[]) =>
  pieces.map((p, i) => {
    if ('note' in p) return <sup key={i}>{ar(p.note)}</sup>;
    if (p.as === 'quran') return <q key={i}>{p.text}</q>;
    return p.as === 'word' ? <b key={i}>{p.text}</b> : p.text;
  });

const Line = ({ pieces }: { pieces: Piece[] }) => <p>{words(pieces)}</p>;

interface Loading {
  failed: boolean;
  retry: () => void;
}

function Waiting({ of, what }: { of: Loading; what: string }) {
  if (!of.failed) return <div className="tafsir__wait" role="status" aria-label={`جارٍ تحميل ${what}`} />;
  return (
    <div className="tafsir__failed" role="alert">
      <p>تعذّر تحميل {what}. يحتاج إلى الإنترنت أول مرة فقط، ثم يبقى على جهازك.</p>
      <button className="btn btn--quiet" onClick={of.retry}>
        أعد المحاولة
      </button>
    </div>
  );
}

function useBook<K extends keyof Books>(name: K, wanted = true): Loading & { book?: Books[K] } {
  const [, redraw] = useState(0);
  const [failed, setFailed] = useState<K | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!wanted || bookNow(name)) return;
    let here = true;
    setFailed(null);
    loadBook(name).then(
      () => here && redraw((n) => n + 1),
      () => here && setFailed(name),
    );
    return () => {
      here = false;
    };
  }, [name, wanted, tries]);
  return { book: bookNow(name), failed: failed === name, retry: () => setTries((n) => n + 1) };
}
