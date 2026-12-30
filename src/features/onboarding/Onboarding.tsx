import { useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useStore, type Settings } from '../../store/store';
import { ar, juzPages, pagesObj } from '../../lib/quran';
import { dateKey, khatmDay } from '../../lib/scheduler';
import { isNight, hijriMonth } from '../../lib/hooks';
import { toneOf, type Period } from '../../lib/sky';
import { Arch, type ArchTile } from '../../components/Arch';
import { JuzPicker } from '../../components/JuzPicker';
import { Lamp } from '../../components/Lamp';
import { Sky } from '../../components/Sky';
import { BackIcon } from '../../icons/icons';
import { useAccount } from '../../lib/account';
import { SignIn } from '../account/SignIn';
import { tourWatched } from '../tour/Tour';
import './onboarding.css';

type Option<T> = { value: T; title: string; note: string };

const STARTS: Option<Settings['startMode']>[] = [
  { value: 'backward', title: 'من جزء عمّ صعودًا', note: 'سور قصيرة أولًا، ثم نحو البقرة. الأنسب لأغلب الناس.' },
  { value: 'forward', title: 'من البقرة', note: 'على ترتيب المصحف من أوله.' },
  { value: 'custom', title: 'من صفحة أختارها', note: 'لتكمل من حيث توقفت.' },
];

const AMOUNTS: Option<number>[] = [
  { value: 0.5, title: 'نصف صفحة', note: 'نحو سبعة أسطر. خفيفة وثابتة.' },
  { value: 1, title: 'صفحة', note: 'خمسة عشر سطرًا، على ثلاثة أو أربعة مقاطع.' },
  { value: 2, title: 'صفحتان', note: 'لمن عنده وقت أطول.' },
];

export const INTENTIONS = [
  'لأكون من أهل القرآن',
  'ليكون القرآن رفيقي كل يوم',
  'لأقرأ به في صلاتي',
  'هديّة لأمّي وأبي',
  'لأعلّمه أولادي',
];

export const ANCHORS = ['بعد الفجر', 'بعد الظهر', 'بعد العصر', 'بعد المغرب', 'بعد العشاء', 'قبل النوم'];

// night turns to morning as you go through the steps
const SKIES: Period[] = ['isha', 'fajr', 'duha', 'zuhr'];

export function Onboarding() {
  const update = useStore((s) => s.updateSettings);
  const importPages = useStore((s) => s.importPages);
  const navigate = useNavigate();
  // back from the tour, the welcome has been said
  const [step, setStep] = useState((useLocation().state as { step?: number } | null)?.step ?? 0);
  const user = useAccount((s) => s.user);
  const [juz, setJuz] = useState<number[]>([]);
  const [draft, setDraft] = useState({
    name: '',
    intention: '',
    startMode: 'backward' as Settings['startMode'],
    startPage: 1,
    dailyNew: 1,
    anchor: '',
  });
  const set = (p: Partial<typeof draft>) => setDraft((d) => ({ ...d, ...p }));

  const known = useMemo(() => juz.flatMap(juzPages), [juz]);
  const finish = () => {
    if (known.length) importPages(known);
    update({ ...draft, name: draft.name.trim(), intention: draft.intention.trim(), onboarded: true });
    if (!tourWatched()) navigate('/tour', { replace: true, state: { from: 'setup' } });
  };

  // the arch fills a little with every step, before a single page is memorized
  const tiles = useMemo<ArchTile[]>(
    () =>
      Array.from({ length: 20 }, (_, i) => ({
        page: i,
        state: i < step * 5 ? { strength: 1 + (i % 3), memorizedAt: '', lastReviewed: '', nextDue: '9', reviews: 0 } : null,
      })),
    [step],
  );

  // the question stands in the sky, the answers under it on the wall
  const steps: { title: string; hint: ReactNode; body: ReactNode }[] = [
    {
      title: 'وِرد',
      hint: 'كل صفحة تحفظها نجمة، وكل جزء قوس. وحين تكتمل الأقواس الثلاثون، يكون المصحف كلّه في صدرك.',
      body: null,
    },
    {
      title: 'لماذا تريد أن تحفظ؟',
      hint: 'سنذكّرك بها حين يثقل عليك الطريق.',
      body: (
        <>
          <div className="chips" role="radiogroup" aria-label="النيّة">
            {INTENTIONS.map((t) => (
              <button key={t} role="radio" aria-checked={draft.intention === t} onClick={() => set({ intention: draft.intention === t ? '' : t })}>
                {t}
              </button>
            ))}
          </div>
          <label className="field">
            <span>أو اكتبها بكلماتك</span>
            <input value={draft.intention} onChange={(e) => set({ intention: e.target.value })} maxLength={80} enterKeyHint="done" />
          </label>
          <label className="field">
            <span>بماذا نناديك؟ (اختياري)</span>
            <input value={draft.name} onChange={(e) => set({ name: e.target.value })} maxLength={30} enterKeyHint="done" autoComplete="given-name" />
          </label>
        </>
      ),
    },
    {
      title: 'ماذا تحفظ الآن؟',
      hint: known.length
        ? `سنضع ${pagesObj(known.length)} في رِواقك، ونوزّع مراجعتها على الأيام القادمة.`
        : 'اختر الأجزاء التي تحفظها، أو تابع إن كنت تبدأ من الصفر.',
      body: (
        <>
          <JuzPicker value={juz} onChange={setJuz} />
          <h2 className="ob__sub">ومن أين تكمل؟</h2>
          <Choices options={STARTS} value={draft.startMode} onChange={(startMode) => set({ startMode })} name="start" />
          {draft.startMode === 'custom' && (
            <label className="field">
              <span>رقم الصفحة، من ١ إلى ٦٠٤</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={604}
                value={draft.startPage}
                onChange={(e) => set({ startPage: Math.min(604, Math.max(1, Number(e.target.value) || 1)) })}
              />
            </label>
          )}
        </>
      ),
    },
    {
      title: 'كم تحفظ كل يوم؟',
      hint: (
        <span aria-live="polite">
          على هذا المقدار تختم في <strong>{hijriMonth(khatmDay(known.length, draft.dailyNew, dateKey()))}</strong> بإذن الله.
        </span>
      ),
      body: (
        <>
          <Choices options={AMOUNTS} value={draft.dailyNew} onChange={(dailyNew) => set({ dailyNew })} name="amount" />
          <h2 className="ob__sub">ومتى يكون وقتك مع القرآن؟</h2>
          <p className="muted">اربطه بشيء تفعله كل يوم، فيسهل عليك أن تداوم.</p>
          <div className="chips" role="radiogroup" aria-label="وقت الورد">
            {ANCHORS.map((t) => (
              <button key={t} role="radio" aria-checked={draft.anchor === t} onClick={() => set({ anchor: draft.anchor === t ? '' : t })}>
                {t}
              </button>
            ))}
          </div>
        </>
      ),
    },
  ];
  const last = steps.length - 1;
  const { title, hint, body } = steps[step];

  return (
    <div className={`ob ${step === 0 ? 'ob--hi' : ''}`}>
      <div className="ob__sky">
        <Sky size="full" tone={toneOf(SKIES[step], isNight())} />
        <motion.header key={step} className="ob__head" initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}>
          <h1 className="display">{title}</h1>
          <p>{hint}</p>
        </motion.header>
        <div className="ob__arch bay">
          <Arch tiles={tiles} period={SKIES[step]} orb={false} label={`الخطوة ${ar(step + 1)} من ${ar(steps.length)}`} />
          <Lamp light={step / last} />
        </div>
        <i className="roof ob__roof" aria-hidden="true" />
      </div>

      <div className="ob__body">
        {body && (
          <motion.div key={step} className="ob__step" initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}>
            {body}
          </motion.div>
        )}

        <footer className="ob__actions">
          {step > 0 && (
            <button className="btn btn--quiet" onClick={() => setStep(step - 1)}>
              <BackIcon size={18} /> رجوع
            </button>
          )}
          <button
            className="btn btn--primary btn--big"
            onClick={() => {
              if (step === last) return finish();
              setStep(step + 1);
              window.scrollTo({ top: 0 });
            }}
          >
            {step === 0 ? 'لنبدأ' : step === last ? 'بسم الله' : 'التالي'}
          </button>
        </footer>
        {step === 0 && (
          <button className="ob__tour" onClick={() => navigate('/tour', { state: { from: 'welcome' } })}>
            كيف يعمل وِرد؟
          </button>
        )}
        {step === 0 && (user ? <p className="ob__account">دخلت بحسابك. لا يوجد فيه حفظ سابق، فلنبدأ معًا.</p> : <SignIn quiet />)}
      </div>
    </div>
  );
}

function Choices<T extends string | number>({
  options,
  value,
  onChange,
  name,
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  name: string;
}) {
  return (
    <div className="choices" role="radiogroup">
      {options.map((o) => (
        <label key={String(o.value)} className={`choice ${o.value === value ? 'is-on' : ''}`}>
          <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} className="sr-only" />
          <span className="choice__mark" aria-hidden="true" />
          <span>
            <strong>{o.title}</strong>
            <small>{o.note}</small>
          </span>
        </label>
      ))}
    </div>
  );
}
