import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, type Settings } from '../../store/store';
import { RECITERS, ar } from '../../lib/quran';
import { STAR_POINTS } from '../../components/Tile';
import { BackIcon } from '../../icons/icons';
import './onboarding.css';

type Option<T> = { value: T; title: string; note: string };

const STARTS: Option<Settings['startMode']>[] = [
  { value: 'backward', title: 'من جزء عمّ صعودًا', note: 'تبدأ بالناس والفلق والسور القصيرة، ثم تتجه نحو البقرة. الطريقة الأشيع للمبتدئين.' },
  { value: 'forward', title: 'من الفاتحة والبقرة', note: 'ترتيب المصحف من أوله. يناسب من يريد البدء بالسور الطويلة.' },
  { value: 'custom', title: 'من صفحة أختارها', note: 'لو كنت حافظًا جزءًا من قبل وتريد الإكمال من مكان معيّن.' },
];

const AMOUNTS: Option<number>[] = [
  { value: 0.5, title: 'نصف صفحة', note: 'نحو ٧ أسطر يوميًا. صفحة كل يومين، ثابتة ومريحة.' },
  { value: 1, title: 'صفحة واحدة', note: '١٥ سطرًا يوميًا. تختم الحفظ في أقل من سنتين بإذن الله.' },
  { value: 2, title: 'صفحتان', note: 'لمن عنده وقت أطول ونَفَس طويل.' },
];

export function Onboarding() {
  const update = useStore((s) => s.updateSettings);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState({ name: '', startMode: 'backward' as Settings['startMode'], startPage: 1, dailyNew: 1, reciter: RECITERS[0].id as string });
  const set = (p: Partial<typeof draft>) => setDraft((d) => ({ ...d, ...p }));

  const finish = () => update({ ...draft, onboarded: true });

  const steps = [
    <section key="start" className="ob__step">
      <h2 className="ob__q display">من وين حابب تبلّش؟</h2>
      <label className="ob__name">
        <span>اسمك (اختياري)</span>
        <input value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="ليناديك الموقع به" maxLength={30} />
      </label>
      <Choices options={STARTS} value={draft.startMode} onChange={(startMode) => set({ startMode })} name="start" />
      {draft.startMode === 'custom' && (
        <label className="ob__name">
          <span>رقم الصفحة (١–٦٠٤)</span>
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
    </section>,
    <section key="amount" className="ob__step">
      <h2 className="ob__q display">كم بدك تحفظ كل يوم؟</h2>
      <p className="muted">القليل الدائم خير من الكثير المنقطع. تقدر تغيّرها بعدين من «تقدّمي».</p>
      <Choices options={AMOUNTS} value={draft.dailyNew} onChange={(dailyNew) => set({ dailyNew })} name="amount" />
    </section>,
    <section key="reciter" className="ob__step">
      <h2 className="ob__q display">بصوت مين بتحب تسمع؟</h2>
      <p className="muted">التكرار بالسماع يثبّت الحفظ. القارئ يُحمَّل آيةً آية ويُحفظ للاستماع بدون إنترنت.</p>
      <Choices
        options={RECITERS.map((r) => ({ value: r.id as string, title: r.name, note: r.note }))}
        value={draft.reciter}
        onChange={(reciter) => set({ reciter })}
        name="reciter"
      />
    </section>,
  ];

  return (
    <div className="ob">
      <header className="ob__hero">
        <svg className="ob__star" viewBox="-55 -55 110 110" aria-hidden="true">
          <motion.polygon
            points={STAR_POINTS}
            fill="none"
            stroke="var(--saffron)"
            strokeWidth="2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2.2, ease: 'easeInOut' }}
          />
          <motion.polygon
            points={STAR_POINTS}
            fill="var(--glaze)"
            transform="scale(.72)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.6, duration: 0.8 }}
          />
        </svg>
        <h1 className="ob__title display">فسيفساء</h1>
        <p className="ob__lede">كل صفحة تحفظها بلاطة. وبعد ستمئة وأربع بلاطات، يكتمل المصحف في صدرك.</p>
      </header>

      <div className="ob__dots" aria-label={`الخطوة ${ar(step + 1)} من ٣`}>
        {[0, 1, 2].map((i) => (
          <span key={i} className={i <= step ? 'on' : ''} />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.25 }}
        >
          {steps[step]}
        </motion.div>
      </AnimatePresence>

      <footer className="ob__actions">
        {step > 0 && (
          <button className="btn btn--quiet" onClick={() => setStep(step - 1)}>
            <BackIcon size={18} /> رجوع
          </button>
        )}
        {step < 2 ? (
          <button className="btn btn--primary" onClick={() => setStep(step + 1)}>
            التالي
          </button>
        ) : (
          <button className="btn btn--primary" onClick={finish}>
            بسم الله، نبدأ
          </button>
        )}
      </footer>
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
