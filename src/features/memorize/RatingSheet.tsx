import { RATING_LABEL, type Rating } from '../../lib/scheduler';
import { Sheet } from '../../components/Sheet';
import { Tile } from '../../components/Tile';

const RATINGS: { r: Rating; note: string; strength: number }[] = [
  { r: 'itqan', note: 'سمّعتها بلا خطأ تقريبًا', strength: 3 },
  { r: 'good', note: 'أخطاء قليلة صحّحتها بنفسي', strength: 1 },
  { r: 'weak', note: 'ما زالت تتفلّت، أعيدها غدًا', strength: 0 },
];

export function RatingSheet({ title, onPick, onClose }: { title: string; onPick: (r: Rating) => void; onClose: () => void }) {
  return (
    <Sheet label={title} onClose={onClose}>
      <h2 className="display sheet__title">{title}</h2>
      <div className="sheet__opts">
        {RATINGS.map(({ r, note, strength }) => (
          <button key={r} className={`rate rate--${r}`} onClick={() => onPick(r)}>
            <span className="rate__tile">
              <Tile state={{ strength, due: r === 'weak' }} />
            </span>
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
