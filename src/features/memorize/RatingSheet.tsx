import { RATING_LABEL, type Rating } from '../../lib/scheduler';
import { Sheet } from '../../components/Sheet';
import { Star } from '../../components/Tile';

const RATINGS: { r: Rating; note: string; colour: string }[] = [
  { r: 'itqan', note: 'سمّعتها بلا خطأ تقريبًا', colour: 's4' },
  { r: 'good', note: 'أخطاء قليلة صحّحتها بنفسي', colour: 's2' },
  { r: 'weak', note: 'ما زالت تتفلّت، أعيدها غدًا', colour: 's0' },
];

export function RatingSheet({ title, onPick, onClose }: { title: string; onPick: (r: Rating) => void; onClose: () => void }) {
  return (
    <Sheet label={title} onClose={onClose}>
      <h2 className="sheet__title">{title}</h2>
      <div className="rates">
        {RATINGS.map(({ r, note, colour }) => (
          <button key={r} className="rate" onClick={() => onPick(r)}>
            <Star colour={colour} />
            <span>
              <strong>{RATING_LABEL[r]}</strong>
              <small>{note}</small>
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
