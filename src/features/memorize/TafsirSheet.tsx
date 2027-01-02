import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../store/store';
import { ar, type Ayah, type Quran } from '../../lib/quran';
import { ayahsName, bookNow, hasReason, loadBook, passageOf, piecesOf, reasonsOf, reportsOf, TAFSIRS, type Books, type Piece, type Tafsir as Kind } from '../../lib/tafsir';
import { Pick } from '../../components/Pick';
import { Sheet } from '../../components/Sheet';
import { BackIcon, CloseIcon, NextPageIcon, PlayIcon } from '../../icons/icons';
import './tafsir.css';

interface Props {
  quran: Quran;
  ayahs: Ayah[];
  at: number;
  /** open on the reason of revelation */
  why?: boolean;
  /** the ayah is being recited from memory: its words must not be shown here either */
  hidden: (i: number) => boolean;
  onMove: (i: number) => void;
  onListen?: (i: number) => void;
  onClose: () => void;
}

/** The tafsir of one ayah, and why it was revealed when the source says so. */
export function TafsirSheet(props: Props) {
  const { surah, ayah } = props.ayahs[props.at];
  return (
    <Sheet label={`تفسير الآية ${ar(ayah)} من سورة ${props.quran.surahs[surah - 1].name}`} onClose={props.onClose} className="sheet--read">
      <Tafsir {...props} />
    </Sheet>
  );
}

/** The same beside the page on a wide screen, where the page stays in sight. */
export function TafsirSide(props: Props) {
  const { surah, ayah } = props.ayahs[props.at];
  const ref = useRef<HTMLElement>(null);
  const close = useRef(props.onClose);
  close.current = props.onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('.scrim') && close.current();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      before?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <section ref={ref} tabIndex={-1} className="card tafsir-side" aria-label={`تفسير الآية ${ar(ayah)} من سورة ${props.quran.surahs[surah - 1].name}`}>
      <button className="icon-btn tafsir-side__close" onClick={props.onClose} aria-label="إغلاق التفسير">
        <CloseIcon size={20} />
      </button>
      <Tafsir {...props} />
    </section>
  );
}

function Tafsir({ quran, ayahs, at, why, hidden, onMove, onListen, onClose }: Props) {
  const { surah, ayah, text } = ayahs[at];
  const kind = useStore((s) => s.settings.tafsir);
  const scale = useStore((s) => s.settings.fontScale);
  const update = useStore((s) => s.updateSettings);
  const top = useRef<HTMLDivElement>(null);
  const reason = hasReason(surah, ayah);
  const [asking, setAsking] = useState(!!why); // the reason of revelation is the open part
  const showing = asking && reason;
  const tafsir = useBook(kind);
  const nuzul = useBook('nuzul', reason);

  useEffect(() => {
    top.current?.closest('.sheet__in, .tafsir-side')?.scrollTo({ top: 0 });
  }, [at]);

  const passage = tafsir.book && passageOf(tafsir.book, surah, ayah);
  const together = passage && passage[2] > passage[1];
  const reasons = reason && nuzul.book ? reasonsOf(nuzul.book, surah, ayah) : [];
  const source = showing ? 'أسباب النزول من مركز تفسير' : TAFSIRS[kind].by;

  return (
    <div className="tafsir" ref={top} style={{ '--q-scale': scale } as React.CSSProperties}>
      <header className="tafsir__head">
        <button className="icon-btn is-filled" disabled={at === 0} onClick={() => onMove(at - 1)} aria-label="الآية السابقة">
          <BackIcon size={22} />
        </button>
        <div aria-live="polite">
          <h2>
            الآية {ar(ayah)} من {quran.surahs[surah - 1].name}
          </h2>
          <small>{showing ? 'سبب النزول' : `التفسير ${TAFSIRS[kind].name}`}</small>
        </div>
        <button className="icon-btn is-filled" disabled={at === ayahs.length - 1} onClick={() => onMove(at + 1)} aria-label="الآية التالية">
          <NextPageIcon size={22} />
        </button>
      </header>

      {!hidden(at) && <p className="tafsir__ayah">{text}</p>}

      <Pick<Kind | 'why'>
        label="التفسير"
        value={showing ? 'why' : kind}
        onChange={(k) => {
          setAsking(k === 'why');
          if (k !== 'why') update({ tafsir: k });
        }}
        options={[
          ['mukhtasar', TAFSIRS.mukhtasar.name],
          ['muyassar', TAFSIRS.muyassar.name],
          ...(reason ? ([['why', 'سبب النزول']] as [Kind | 'why', string][]) : []),
        ]}
      />

      {showing ? (
        <section className="tafsir__reason" key="why">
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
      ) : (
        <section className="tafsir__text" key={kind}>
          {together && <p className="tafsir__span">تفسير {ayahsName(Array.from({ length: passage[2] - passage[1] + 1 }, (_, i) => passage[1] + i), true)} معًا</p>}
          {passage ? passage[3].split('\n').map((l, i) => l.trim() && <Line key={i} pieces={piecesOf(l)} />) : <Waiting of={tafsir} what="التفسير" />}
        </section>
      )}

      {onListen && (
        <button
          className="btn btn--quiet btn--big"
          onClick={() => {
            onClose();
            onListen(at);
          }}
        >
          <PlayIcon size={21} /> استمع من هذه الآية
        </button>
      )}

      <footer className="tafsir__source">
        {source}. النصوص من قاعدة بيانات{' '}
        <a href="https://tafsir.net" target="_blank" rel="noreferrer">
          مركز تفسير للدراسات القرآنية
        </a>{' '}
        برخصة{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/deed.ar" target="_blank" rel="noreferrer" dir="ltr">
          CC BY 4.0
        </a>
      </footer>
    </div>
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
