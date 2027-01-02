import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Sky } from '../../components/Sky';
import { BackIcon } from '../../icons/icons';
import { isNight, useQuran, useTop } from '../../lib/hooks';
import { OUT_CURVE } from '../../lib/motion';
import { daysObj } from '../../lib/quran';
import { afterMemorize, dateKey, daysBetween, RATING_LABEL, type Rating } from '../../lib/scheduler';
import { toneOf, type Period } from '../../lib/sky';
import { useStore } from '../../store/store';
import { STEPS } from '../memorize/Guide';
import { RatingSheet } from '../memorize/RatingSheet';
import { DayArc } from './DayArc';
import { Doors, FirstStar, Leaf, Practice, Reviews } from './scenes';
import './tour.css';

/** Who sent them here: the welcome, the end of the set-up, or the settings for another look. */
export type TourFrom = 'welcome' | 'setup' | 'settings';

// one day with وِرد, from dawn to the next dawn
const HOURS: Period[] = ['fajr', 'duha', 'zuhr', 'asr', 'maghrib', 'isha', 'fajr'];
const LAST = HOURS.length - 1;

const DAILY: Record<number, string> = { 0.5: 'كل يوم نصف صفحة', 1: 'كل يوم صفحة', 2: 'كل يوم صفحتان' };

let watched = false;
/** Seen from the welcome already: the set-up then leads straight to the first page. */
export const tourWatched = () => watched;

export function Tour() {
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: TourFrom } | null)?.from;
  const { quran, error } = useQuran();
  const { onboarded, dailyNew } = useStore((s) => s.settings);
  const [step, setStep] = useState(0);
  const [rating, setRating] = useState<Rating>('good');
  const [asking, setAsking] = useState(false);
  const [ready, setReady] = useState(false); // what the scene asks for is done: the way on lights up
  const onReady = useCallback(() => setReady(true), []);
  useTop(HOURS[step]);

  useEffect(() => {
    setReady(false);
    window.scrollTo({ top: 0 });
  }, [step]);

  const leave = () => {
    watched = true;
    if (from === 'settings') return navigate(-1);
    navigate('/', { replace: true, state: onboarded ? undefined : { step: 1 } });
  };

  const back = daysBetween(dateKey(), afterMemorize(rating, dateKey()).nextDue);
  const scenes: { title: string; text: ReactNode; next: string }[] = [
    {
      title: DAILY[dailyNew] ?? DAILY[1],
      text: 'نقسمها لك مقاطع قصيرة، فلا تحفظ في كل مرة إلا بضعة أسطر. تعال نجرّب مقطعًا معًا، من سورة تعرفها.',
      next: 'لنجرّب',
    },
    ...STEPS.map((s) => ({ title: s.name, text: s.hint, next: s.next })),
    {
      title: 'هذه نجمتك',
      text: 'كل صفحة تحفظها نجمة في قوس جزئها. وحين تتمّ وِرد يومك يضيء القنديل، ولك يوم راحة كل أسبوع لا يقطع التوالي.',
      next: 'التالي',
    },
    {
      title: ready ? 'هكذا يبقى الحفظ حيًّا' : 'نعيدها عليك قبل أن تنساها',
      text: ready
        ? 'كل مراجعة متقنة تزيد لون النجمة عمقًا، وتباعد موعدها التالي.'
        : `قلتَ «${RATING_LABEL[rating]}»، فتعود إليك ${back === 1 ? 'غدًا' : `بعد ${daysObj(back)}`}. والنقطة على النجمة تعني أن موعدها حان: انقر عليها لتراجعها.`,
      next: 'التالي',
    },
    {
      title: 'ولك خمسة أبواب',
      text: 'يبدأ يوم جديد، وتجد كل شيء في مكانه.',
      next: from === 'settings' ? 'تمّت الجولة' : onboarded ? 'إلى وِرد اليوم' : 'لنبدأ',
    },
  ];
  const { title, text, next } = scenes[step];
  const practising = step >= 1 && step <= 3;

  const go = () => {
    if (step === 3) return setAsking(true);
    if (step === LAST) return leave();
    setStep(step + 1);
  };

  return (
    <div className={`tour ${step === 4 || step === 6 ? 'is-starless' : ''}`}>
      <Sky tone={toneOf(HOURS[step], isNight())} orb={false} />
      <header className="tour__bar">
        <button className="btn btn--sky" onClick={() => setStep(step - 1)} disabled={step === 0} aria-label="الخطوة السابقة">
          <BackIcon size={20} />
        </button>
        <DayArc step={step} hours={HOURS} />
        <button className="btn btn--sky" onClick={leave} disabled={step === LAST}>
          تخطَّ
        </button>
      </header>

      {/* no exit animation: the words must never lag behind the button */}
      <div className="tour__words" aria-live="polite">
        <motion.div key={title} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.34, ease: OUT_CURVE }}>
          <h1>{title}</h1>
          <p>{text}</p>
        </motion.div>
      </div>

      <main className={`tour__stage ${step < 4 ? 'is-held' : ''}`}>
        {step === 0 && <Leaf />}
        {practising && (quran ? <Practice quran={quran} step={step - 1} onReady={onReady} /> : <div className="practice">{error ? <p className="mz__error">{error}</p> : <div className="mz__loading" />}</div>)}
        {step === 4 && <FirstStar strength={afterMemorize(rating, dateKey()).strength} />}
        {step === 5 && <Reviews onReady={onReady} />}
        {step === 6 && <Doors />}
      </main>

      <footer className="tour__go">
        <button className={`btn btn--primary btn--big ${ready ? 'is-ready' : ''}`} onClick={go}>
          {next}
        </button>
      </footer>

      <AnimatePresence>
        {asking && (
          <RatingSheet
            title="كيف كان حفظك؟"
            onPick={(r) => {
              setRating(r);
              setAsking(false);
              setStep(4);
            }}
            onClose={() => setAsking(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
