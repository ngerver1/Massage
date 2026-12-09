import { useState } from 'react';
import { BodyMap } from './body/BodyMap';
import { ART, MUSCLE_IDS, groupedPoints, pointById } from './body/art';
import { GENTLE_ONLY, areaForPoint, muscleName } from './data/areas';

type Tab = 'points' | 'muscles';

const WHERE: Record<string, string> = { front: 'front view', back: 'back view', sole: 'soles' };

export function App() {
  const [pointId, setPointId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [browseId, setBrowseId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('points');
  const point = pointId ? pointById(pointId) : null;
  const area = pointId ? areaForPoint(pointId) : null;

  const selectPoint = (id: string) => {
    setPointId(id);
    setFocusId(null);
    setBrowseId(null);
    setTab('points');
  };

  const highlighted = area ? area.targets.map((t) => t.muscleId) : browseId ? [browseId] : [];
  const ranks = area ? Object.fromEntries(area.targets.map((t) => [t.muscleId, t.rank])) : {};

  return (
    <div className="app">
      <header className="app__header">
        <h1>Pain Map</h1>
        <p className="app__hint">Tap where it hurts</p>
      </header>

      <BodyMap
        selectedPointId={pointId}
        highlightedMuscleIds={highlighted}
        muscleRanks={ranks}
        focusedMuscleId={focusId}
        onSelectPoint={selectPoint}
      />

      <section className="sheet" aria-live="polite">
        {point ? (
          <div className="sheet__selection">
            <h2 className="sheet__title">{point.label}</h2>
            {area ? (
              <>
                <p className="sheet__note">Muscles that most often send pain here, most likely first:</p>
                <ol className="targets">
                  {area.targets.map((t) => (
                    <li key={t.muscleId}>
                      <button
                        type="button"
                        className="target"
                        aria-pressed={focusId === t.muscleId}
                        onClick={() => setFocusId(focusId === t.muscleId ? null : t.muscleId)}
                      >
                        <span className="target__rank">{t.rank}</span>
                        <span className="target__text">
                          <span className="target__name">{muscleName(t.muscleId)}</span>
                          <span className="target__meta">
                            Shown on the {WHERE[ART.muscles[t.muscleId].view]}
                            {GENTLE_ONLY.has(t.muscleId) ? ' · Gentle pressure only' : ''}
                            {t.sourcePending ? ' · Source still being checked' : ''}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
                <p className="sheet__fine">Tap a muscle to pick it out on the body. Massage and stretch cues come next.</p>
              </>
            ) : (
              <p className="sheet__note">This spot isn't covered yet. The first version covers 10 common pain areas.</p>
            )}
          </div>
        ) : null}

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
                      className={areaForPoint(p.id) ? 'chip' : 'chip chip--empty'}
                      aria-pressed={p.id === pointId}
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
            <p className="sheet__note">Tap a muscle to see its shape on the body.</p>
            <div className="chips">
              {MUSCLE_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="chip"
                  aria-pressed={id === browseId}
                  onClick={() => {
                    setPointId(null);
                    setFocusId(null);
                    setBrowseId(id === browseId ? null : id);
                  }}
                >
                  {muscleName(id)}
                  {ART.muscles[id].source === 'drawn' ? ' *' : ''}
                </button>
              ))}
            </div>
            <p className="sheet__fine">* Not in the scan data; drawn from its bony attachments.</p>
          </div>
        )}

        <p className="sheet__footer">Suggestions to try, not a diagnosis.</p>
        <p className="sheet__fine">{ART.credit}</p>
      </section>
    </div>
  );
}
