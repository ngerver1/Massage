import type { Muscle } from '../data/schema';
import { muscleById } from '../data/muscles';
import { systemsFor } from '../data/systems';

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
          {systemsFor(muscle.id).length ? (
            <p className="card__plain">
              Part of: {systemsFor(muscle.id).map((s) => s.name).join(', ')}
            </p>
          ) : null}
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

      {muscle.pressTest ? (
        <section className="card__section card__test">
          <h4>Press test</h4>
          <p>{muscle.pressTest}</p>
        </section>
      ) : null}

      <section className="card__section">
        <h4>Find it</h4>
        <p>{muscle.findIt}</p>
      </section>

      {muscle.gentleOnly ? [stretch, massage] : [massage, stretch]}

      {muscle.worksWith.length ? (
        <section className="card__section">
          <h4>Works with (worth checking)</h4>
          <p className="card__meta">Neighbours that share the load; also shown on the body.</p>
          <ul className="card__related">
            {muscle.worksWith.map((w) => (
              <li key={w.muscleId}>
                <button type="button" className="link" onClick={() => onOpenMuscle(w.muscleId)}>
                  {muscleById(w.muscleId)?.name ?? w.muscleId}
                </button>{' '}
                {w.note}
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
