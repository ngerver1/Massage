import { useCallback, useState } from 'react';
import { BodyMap } from './body/BodyMap';
import { ART, MUSCLE_IDS, POINTS, groupedPoints } from './body/art';
import { MuscleCard } from './components/MuscleCard';
import { muscleById } from './data/muscles';
import { muscleName } from './data/names';
import { coveredPointIds, rankMusclesForPoint } from './data/ranking';
import type { Selection } from './hashState';
import { useSelection } from './useSelection';

type Tab = 'points' | 'muscles';

const WHERE: Record<string, string> = { front: 'front view', back: 'back view', sole: 'soles' };
const COVERED = coveredPointIds();

/** Drop ids that don't exist, so a stale or hand-typed link can't break the page. */
const validSelection = (sel: Selection): Selection => ({
  pointId: sel.pointId && POINTS.some((p) => p.id === sel.pointId) ? sel.pointId : null,
  muscleId: sel.muscleId && muscleById(sel.muscleId) ? sel.muscleId : null,
});

export function App() {
  const [sel, go, back] = useSelection(useCallback(validSelection, []));
  const [browseId, setBrowseId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('points');

  const point = sel.pointId ? POINTS.find((p) => p.id === sel.pointId) ?? null : null;
  const ranked = sel.pointId ? rankMusclesForPoint(sel.pointId) : [];
  const card = sel.muscleId ? muscleById(sel.muscleId) ?? null : null;
  const cardRank = ranked.find((r) => r.muscle.id === sel.muscleId)?.rank;

  const selectPoint = (id: string) => {
    setBrowseId(null);
    setTab('points');
    go({ pointId: id, muscleId: null });
  };
  const openMuscle = (id: string) => go({ pointId: sel.pointId, muscleId: id });
  const closeCard = () => back({ pointId: sel.pointId, muscleId: null });

  const highlighted = ranked.length
    ? ranked.map((r) => r.muscle.id)
    : card
      ? [card.id]
      : browseId
        ? [browseId]
        : [];
  const ranks = Object.fromEntries(ranked.map((r) => [r.muscle.id, r.rank]));
  const related = card ? card.related.map((r) => r.muscleId) : [];

  return (
    <div className="app">
      <header className="app__header">
        <h1>Pain Map</h1>
        <p className="app__hint">Tap where it hurts</p>
      </header>

      <BodyMap
        selectedPointId={sel.pointId}
        highlightedMuscleIds={highlighted}
        muscleRanks={ranks}
        focusedMuscleId={card?.id ?? null}
        relatedMuscleIds={related}
        onSelectPoint={selectPoint}
      />

      <section className="sheet" aria-live="polite">
        {card ? (
          <MuscleCard muscle={card} rank={cardRank} onClose={closeCard} onOpenMuscle={openMuscle} />
        ) : point ? (
          <div className="sheet__selection">
            <h2 className="sheet__title">{point.label}</h2>
            {ranked.length ? (
              <>
                <p className="sheet__note">Muscles that can send pain here, most likely first:</p>
                <ol className="targets">
                  {ranked.map((r) => (
                    <li key={r.muscle.id}>
                      <button type="button" className="target" onClick={() => openMuscle(r.muscle.id)}>
                        <span className="target__rank">{r.rank}</span>
                        <span className="target__text">
                          <span className="target__name">{r.muscle.name}</span>
                          <span className="target__meta">
                            {r.muscle.plainName} · on the {WHERE[ART.muscles[r.muscle.id].view]}
                            {r.strength === 'spillover' ? ' · less common' : ''}
                            {r.muscle.gentleOnly ? ' · gentle pressure only' : ''}
                          </span>
                        </span>
                        <span className="target__chevron" aria-hidden="true">
                          ›
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <p className="sheet__note">
                Not covered yet. So far the app has the muscles behind the lower back, between the shoulder blades and
                the back of the neck; more are coming.
              </p>
            )}
          </div>
        ) : null}

        {card ? null : (
          <>
            <div className="tabs" role="tablist">
              <button type="button" role="tab" aria-selected={tab === 'points'} onClick={() => setTab('points')}>
                Pain points
              </button>
              <button type="button" role="tab" aria-selected={tab === 'muscles'} onClick={() => setTab('muscles')}>
                Muscles
              </button>
            </div>

            {tab === 'points' ? (
              <div className="list">
                {groupedPoints().map(({ group, points }) => (
                  <section key={group}>
                    <h3 className="list__group">{group}</h3>
                    <div className="chips">
                      {points.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className={COVERED.has(p.id) ? 'chip' : 'chip chip--empty'}
                          aria-pressed={p.id === sel.pointId}
                          onClick={() => selectPoint(p.id)}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <div className="list">
                <p className="sheet__note">Tap a muscle to see its shape; ones with a card open it.</p>
                <div className="chips">
                  {MUSCLE_IDS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className={muscleById(id) ? 'chip' : 'chip chip--empty'}
                      aria-pressed={id === browseId}
                      onClick={() => {
                        if (muscleById(id)) {
                          setBrowseId(null);
                          go({ pointId: null, muscleId: id });
                        } else {
                          if (sel.pointId) go({ pointId: null, muscleId: null });
                          setBrowseId(id === browseId ? null : id);
                        }
                      }}
                    >
                      {muscleName(id)}
                      {ART.muscles[id].source === 'drawn' ? ' *' : ''}
                    </button>
                  ))}
                </div>
                <p className="sheet__fine">
                  * Not in the scan data; drawn from its bony attachments. Greyed muscles have no card yet.
                </p>
              </div>
            )}
          </>
        )}

        {card ? null : <p className="sheet__footer">Suggestions to try, not a diagnosis.</p>}
        <p className="sheet__fine">{ART.credit}</p>
      </section>
    </div>
  );
}
