import { ar, juzName } from '../lib/quran';
import { Arch, type ArchTile } from './Arch';
import { Lamp } from './Lamp';
import './iwan.css';

/**
 * The great arch in the middle of the wall: the juz being built now.
 * Its frieze is the whole riwaq in small, thirty niches that fill as the juz are finished.
 */
export function Iwan({
  juz,
  tiles,
  light,
  current,
  riwaq,
  orb,
  arriving,
  fresh,
  label,
}: {
  juz: number;
  tiles: ArchTile[];
  light: number;
  current?: number;
  /** every juz in the order it is memorized, with how much of it is held */
  riwaq: { juz: number; fill: number }[];
  orb?: boolean;
  arriving?: boolean;
  /** the page whose star is being set right now */
  fresh?: number;
  label?: string;
}) {
  const held = tiles.filter((t) => t.state).length;
  return (
    <span className={`iwan ${light >= 1 ? 'is-lit' : ''}`}>
      <i className="roof iwan__roof" aria-hidden="true" />
      <span className="iwan__body">
        <svg className="iwan__frieze" viewBox="0 0 300 15" aria-hidden="true">
          {riwaq.map((r, i) => (
            <path
              key={r.juz}
              d={`M${291 - i * 10} 15V7.500q0-4 4-6.500 4 2.500 4 6.500V15z`}
              className={r.fill === 1 ? 'is-full' : r.juz === juz ? 'is-here' : r.fill > 0 ? 'is-begun' : undefined}
            />
          ))}
        </svg>
        <span className="iwan__name display">{juzName(juz)}</span>
        <span className="bay">
          <Arch
            tiles={tiles}
            current={current}
            orb={orb}
            arriving={arriving}
            fresh={fresh}
            label={label ?? `${juzName(juz)}: محفوظ ${ar(held)} من ${ar(tiles.length)} صفحة. افتح الرِّواق.`}
          />
          <Lamp light={light} />
        </span>
      </span>
    </span>
  );
}
