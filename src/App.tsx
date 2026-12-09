import { useState } from 'react';
import { BodyMap } from './body/BodyMap';
import { ART, MUSCLE_IDS, groupedPoints, muscleTitle, pointById } from './body/art';

type Tab = 'points' | 'muscles';

export function App() {
  const [pointId, setPointId] = useState<string | null>(null);
  const [muscleId, setMuscleId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('points');
  const point = pointId ? pointById(pointId) : null;

  const selectPoint = (id: string) => {
    console.log('[pain-map] point', id);
    setPointId(id);
    setTab('points');
  };

  return (
    <div className="app">
      <header className="app__header">
        <h1>Pain Map</h1>
        <p className="app__hint">Tap where it hurts</p>
      </header>

      <BodyMap
        selectedPointId={pointId}
        highlightedMuscleIds={muscleId ? [muscleId] : []}
        onSelectPoint={selectPoint}
      />

      <section className="sheet" aria-live="polite">
        {point ? (
          <div className="sheet__selection">
            <h2 className="sheet__title">{point.label}</h2>
            <p className="sheet__note">Muscles to work on arrive in milestone 3.</p>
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
                      className="chip"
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
                  aria-pressed={id === muscleId}
                  onClick={() => setMuscleId(id === muscleId ? null : id)}
                >
                  {muscleTitle(id)}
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
