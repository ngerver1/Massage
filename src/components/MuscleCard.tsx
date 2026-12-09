import type { Muscle } from '../data/schema';
import { muscleById } from '../data/muscles';

const TOOL: Record<Muscle['massage']['tool'], string> = {
  fingers: 'Fingers or thumb',
  ball: 'Massage ball',
  roller: 'Foam roller',
};

type Props = {
  muscle: Muscle;
  rank?: number;
  onClose: () => void;
  onOpenMuscle: (id: string) => void;
};

export function MuscleCard({ muscle, rank, onClose, onOpenMuscle }: Props) {
  const massage = (
    <section className="card__section" key="massage">
      <h4>Massage</h4>
      <p className="card__meta">
        {TOOL[muscle.massage.tool]} · {muscle.massage.duration}
      </p>
      <p>{muscle.massage.cue}</p>
    </section>
  );
  const stretch = (
    <section className="card__section" key="stretch">
      <h4>Stretch: {muscle.stretch.name}</h4>
      <p className="card__meta">Hold {muscle.stretch.hold}</p>
      <p>{muscle.stretch.cue}</p>
    </section>
  );

  return (
    <article className="card" aria-labelledby="card-title">
      <header className="card__header">
        {rank ? <span className="target__rank">{rank}</span> : null}
        <div>
          <h3 id="card-title" className="card__title">
            {muscle.name}
          </h3>
          <p className="card__plain">{muscle.plainName}</p>
        </div>
        <button type="button" className="card__close" onClick={onClose} aria-label="Close card">
          ×
        </button>
      </header>

      {muscle.gentleOnly ? (
        <p className="card__warning" role="note">
          Gentle pressure only: this muscle sits near major blood vessels and nerves, or is reached through the
          abdomen. Start with the stretch.
        </p>
      ) : null}

      <section className="card__section">
        <h4>Find it</h4>
        <p>{muscle.findIt}</p>
      </section>

      {muscle.gentleOnly ? [stretch, massage] : [massage, stretch]}

      {muscle.related.length ? (
        <section className="card__section">
          <h4>Also check</h4>
          <p className="card__meta">Shown with a dashed outline on the body.</p>
          <ul className="card__related">
            {muscle.related.map((r) => (
              <li key={r.muscleId}>
                <button type="button" className="link" onClick={() => onOpenMuscle(r.muscleId)}>
                  {muscleById(r.muscleId)?.name ?? r.muscleId}
                </button>{' '}
                <span className="card__meta">
                  ({r.kind === 'synergist' ? 'shares the work' : 'often knots up with it'})
                </span>{' '}
                {r.note}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <details className="card__sources">
        <summary>Sources ({muscle.sources.length})</summary>
        <ul>
          {muscle.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </details>

      <p className="card__footer">Suggestions to try, not a diagnosis.</p>
    </article>
  );
}
