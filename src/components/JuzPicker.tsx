import { ar } from '../lib/quran';
import { Star } from './Tile';
import './juz-picker.css';

/** Thirty juz to tick, starting from juz Amma: the one most people already know. */
export function JuzPicker({ value, onChange, held = [] }: { value: number[]; onChange: (v: number[]) => void; held?: number[] }) {
  return (
    <div className="juz-pick" role="group" aria-label="الأجزاء المحفوظة">
      {Array.from({ length: 30 }, (_, i) => 30 - i).map((j) => {
        const kept = held.includes(j);
        const on = kept || value.includes(j);
        return (
          <button
            key={j}
            aria-pressed={on}
            disabled={kept}
            aria-label={`الجزء ${ar(j)}`}
            onClick={() => onChange(on ? value.filter((x) => x !== j) : [...value, j])}
          >
            <Star />
            <span>{ar(j)}</span>
          </button>
        );
      })}
    </div>
  );
}
