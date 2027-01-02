import { useMemo, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../../store/store';
import { useJuzTiles, usePlan, useQuran, useRail } from '../../lib/hooks';
import { ar, countOf, juzOf, juzPages, TOTAL_PAGES } from '../../lib/quran';
import { MiniArch } from '../../components/Arch';
import { MINI, MINI_WIDE } from '../../components/arch-shape';
import { SkyHead } from '../../components/SkyHead';
import { Juz } from './Juz';
import './riwaq.css';

/** The whole Quran as one building: thirty arches, one per juz, shelf over shelf. `?juz=` walks up to one of them. */
export function Riwaq() {
  const { quran } = useQuran();
  const { order, plan } = usePlan(quran);
  const pages = useStore((s) => s.pages);
  const startMode = useStore((s) => s.settings.startMode);
  const [params, setParams] = useSearchParams();
  const asked = Number(params.get('juz'));
  const open = asked >= 1 && asked <= 30 ? asked : null;

  const held = Object.keys(pages).length;
  const list = useMemo(() => {
    const all = Array.from({ length: 30 }, (_, i) => i + 1);
    return startMode === 'backward' ? all.reverse() : all;
  }, [startMode]);
  const whole = list.filter((j) => juzPages(j).every((p) => pages[p])).length;
  const next = plan.newPages[0] ?? order.find((p) => !pages[p]);

  if (open !== null)
    return quran && <Juz juz={open} list={list} quran={quran} order={order} next={next} onGo={(j) => setParams({ juz: String(j) }, { replace: true })} />;

  const here = next ? juzOf(next) : null;
  return (
    <div className="riwaq">
      <SkyHead
        title="الرِّواق"
        period="duha"
        text={
          held === 0
            ? 'ثلاثون قوسًا، وكل صفحة تحفظها نجمة في قوس جزئها.'
            : `${countOf(held, 'نجمة واحدة', 'نجمتان', 'نجوم', 'نجمة')} من ${ar(TOTAL_PAGES)}${
                whole ? `، واكتمل ${countOf(whole, 'قوس واحد', 'قوسان', 'أقواس', 'قوسًا')} من ثلاثين` : ''
              }.`
        }
      />
      <div className="page">
        <ul className="arcade">
          {list.map((j, i) => (
            <li key={j} style={{ '--i': i } as CSSProperties}>
              <JuzArch juz={j} order={order} here={j === here} onOpen={() => setParams({ juz: String(j) })} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function JuzArch({ juz, order, here, onOpen }: { juz: number; order: number[]; here: boolean; onOpen: () => void }) {
  const tiles = useJuzTiles(juz, order);
  const rail = useRail();
  const held = tiles.filter((t) => t.state).length;
  const whole = held === tiles.length;
  return (
    <button className={`arcade__arch ${here ? 'is-here' : ''} ${whole ? 'is-whole' : ''} ${held ? '' : 'is-bare'} ${tiles.length > 20 ? 'is-tall' : ''}`} onClick={onOpen}>
      <span className="arcade__bay">
        <MiniArch tiles={tiles} geo={rail ? MINI_WIDE : MINI} period={whole ? 'maghrib' : 'duha'} />
        <span className="arcade__no">{ar(juz)}</span>
      </span>
      <span className="arcade__state" aria-hidden="true">
        {whole ? 'مكتمل' : here ? 'أنت هنا' : held ? `${ar(held)} من ${ar(tiles.length)}` : ''}
      </span>
      <span className="sr-only">
        الجزء {ar(juz)}، محفوظ {ar(held)} من {ar(tiles.length)}
      </span>
    </button>
  );
}
