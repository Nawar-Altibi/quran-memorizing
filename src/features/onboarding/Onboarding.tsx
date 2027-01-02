import { useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useStore, type Settings } from '../../store/store';
import { ar, juzPages, pagesObj } from '../../lib/quran';
import { dateKey, khatmDay } from '../../lib/scheduler';
import { hijriMonth, useTop } from '../../lib/hooks';
import { spring } from '../../lib/motion';
import type { Period } from '../../lib/sky';
import { useStage } from '../../lib/stage';
import type { ArchTile } from '../../components/Arch';
import { JuzPicker } from '../../components/JuzPicker';
import { Scene } from '../../components/Scene';
import { Sky } from '../../components/Sky';
import { Star } from '../../components/Tile';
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

// the day breaks as you go through the steps
const SKIES: Period[] = ['fajr', 'fajr', 'duha', 'duha'];

/** The strengths of the stars on the first screen, from the floor up, and of an arch two weeks old. */
const HELLO = [4, 3, 4, 3, 4, 2, 3, 2, 3, 2, 1, 2, 1, 2, 1, 0, 1, 0, 1, 0];
const GROWN = [3, 2, 2, 1, 2, 1, 1];

export function Onboarding() {
  const update = useStore((s) => s.updateSettings);
  const importPages = useStore((s) => s.importPages);
  const navigate = useNavigate();
  // back from the tour, the welcome has been said
  const [step, setStep] = useState((useLocation().state as { step?: number } | null)?.step ?? 0);
  const user = useAccount((s) => s.user);
  const stage = useStage(270);
  const { wide } = stage;
  useTop(step > 0 && !wide ? SKIES[step] : 'wall');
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

  // the arch fills a little with every step, before a single page is memorized; the last one is a promise
  const filled = step === 0 ? HELLO : step === 3 ? Array.from({ length: Math.min(20, draft.dailyNew * 14) }, (_, i) => GROWN[i % 7]) : HELLO.slice(0, step * 5);
  const lit = filled.join('');
  const tiles = useMemo<ArchTile[]>(
    () =>
      Array.from({ length: 20 }, (_, i) => ({
        page: i,
        state: i < lit.length ? { strength: Number(lit[i]), memorizedAt: '', lastReviewed: '', nextDue: '9', reviews: 0 } : null,
      })),
    [lit],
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
          <label className="labelled">
            <span>أو اكتبها بكلماتك</span>
            <input className="field" value={draft.intention} onChange={(e) => set({ intention: e.target.value })} maxLength={80} enterKeyHint="done" />
          </label>
          <label className="labelled">
            <span>بماذا نناديك؟ (اختياري)</span>
            <input className="field" value={draft.name} onChange={(e) => set({ name: e.target.value })} maxLength={30} enterKeyHint="done" autoComplete="given-name" />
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
            <label className="labelled">
              <span>رقم الصفحة، من ١ إلى ٦٠٤</span>
              <input
                className="field"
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
      hint: 'القليل الدائم يثبت. تغيّره متى شئت من الإعدادات.',
      body: (
        <>
          <Choices options={AMOUNTS} value={draft.dailyNew} onChange={(dailyNew) => set({ dailyNew })} name="amount" />
          <p className="ob__khatm" aria-live="polite">
            على هذا المقدار تختم في <Turned text={hijriMonth(khatmDay(known.length, draft.dailyNew, dateKey()))} /> بإذن الله
          </p>
          <h2 className="ob__sub">ومتى يكون وقتك مع القرآن؟</h2>
          <p className="ob__note">اربطه بشيء تفعله كل يوم، فيسهل عليك أن تداوم.</p>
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
  const onward = () => {
    if (step === last) return finish();
    setStep(step + 1);
    window.scrollTo({ top: 0 });
  };
  const marks = (
    <span className="ob__marks" role="img" aria-label={`الخطوة ${ar(step)} من ${ar(last)}`}>
      {steps.slice(1).map((s, i) => (
        <Star key={s.title} size={16} className={i < step ? 'is-on' : ''} />
      ))}
    </span>
  );
  const back = (
    <button className="icon-btn" onClick={() => setStep(step - 1)} aria-label="رجوع">
      <BackIcon size={23} />
    </button>
  );
  const ways = (
    <div className="ob__ways">
      <button className="btn btn--text" onClick={() => navigate('/tour', { state: { from: 'welcome' } })}>
        كيف يعمل وِرد؟
      </button>
      {user ? <p className="ob__note">دخلت بحسابك. لا يوجد فيه حفظ سابق، فلنبدأ معًا.</p> : <SignIn quiet />}
    </div>
  );
  const answers = (
    <div key={step} className="ob__step rise">
      {body}
    </div>
  );
  const go = (
    <footer className="ob__go">
      <button className="btn btn--primary btn--big" onClick={onward}>
        {step === last ? 'بسم الله' : 'التالي'}
      </button>
    </footer>
  );

  if (step > 0 && !wide)
    return (
      <div className="ob ob--ask">
        <header className={`sky-head ${step > 1 ? 'is-day' : ''}`}>
          <Sky period={SKIES[step]} orb={false} />
          <div className="ob__bar">
            {back}
            {marks}
          </div>
          <div key={`q${step}`} className="ob__q rise">
            <h1>{title}</h1>
            <p>{hint}</p>
          </div>
        </header>
        <main className="ob__body">{answers}</main>
        {go}
      </div>
    );

  return (
    <div className="ob">
      <Scene
        stage={stage}
        tiles={tiles}
        arriving={step === 0 || step === last}
        key={step === last ? `last-${draft.dailyNew}` : undefined}
        period={SKIES[step]}
        orb={false}
        light={step === 0 ? 0.9 : step / last}
        label=""
        words={!wide ? <h1>وِرد</h1> : step === last ? <p>قوسك بعد أسبوعين</p> : undefined}
      >
        {step === 0 ? (
          <div className="ob__hi">
            {wide && <h1 className="rise">وِرد</h1>}
            <p className="rise">{hint}</p>
            <button className="btn btn--primary btn--big rise" onClick={onward}>
              ابدأ
            </button>
            {ways}
          </div>
        ) : (
          <>
            <div className="ob__bar">
              {back}
              {marks}
            </div>
            <div key={`q${step}`} className="ob__q rise">
              <h1>{title}</h1>
              <p>{hint}</p>
            </div>
            {answers}
            {go}
          </>
        )}
      </Scene>
    </div>
  );
}

/** The month changes under the finger. */
function Turned({ text }: { text: string }) {
  return (
    <motion.strong key={text} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={spring(460)}>
      {text}
    </motion.strong>
  );
}

function Choices<T extends string | number>({ options, value, onChange, name }: { options: Option<T>[]; value: T; onChange: (v: T) => void; name: string }) {
  return (
    <div className="choices" role="radiogroup">
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <label key={String(o.value)} className={`opt ${on ? 'is-on' : ''}`}>
            <input type="radio" name={name} checked={on} onChange={() => onChange(o.value)} className="sr-only" />
            <motion.span className="choice__star" initial={false} animate={on ? { rotate: [-60, 0], scale: [0.7, 1] } : { rotate: 0, scale: 1 }} transition={spring(560, true)}>
              <Star colour={`s${i * 2}`} />
            </motion.span>
            <span>
              <strong>{o.title}</strong>
              <small>{o.note}</small>
            </span>
          </label>
        );
      })}
    </div>
  );
}
