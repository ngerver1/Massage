import { useCallback, useEffect, useState } from 'react';
import { BodyMap } from './body/BodyMap';
import { ART, MUSCLE_IDS, REGIONS, groupedRegions, regionById } from './body/art';
import { MuscleCard } from './components/MuscleCard';
import { muscleById } from './data/muscles';
import { muscleName } from './data/names';
import { coveredRegionIds, rankMuscles, type RankedMuscle } from './data/ranking';
import type { Selection } from './hashState';
import { useSelection } from './useSelection';

type Tab = 'regions' | 'muscles';

const WHERE: Record<string, string> = { front: 'front view', back: 'back view', sole: 'soles' };
const COVERED = coveredRegionIds();

/** Drop ids that don't exist, so a stale or hand-typed link can't break the page. */
const validSelection = (sel: Selection): Selection => ({
  regionId: sel.regionId && REGIONS.some((r) => r.id === sel.regionId) ? sel.regionId : null,
  muscleId: sel.muscleId && muscleById(sel.muscleId) ? sel.muscleId : null,
});

function reasonLine(m: RankedMuscle): string {
  switch (m.reason) {
    case 'refers':
      return 'Often sends pain here';
    case 'pulls':
      return `Pulls on this area through the ${m.via}`;
    case 'spillover':
      return 'Sometimes sends pain here';
    case 'worksWith':
      return `Works with ${(m.worksWithIds ?? []).map((id) => muscleById(id)?.name ?? id).join(' and ')} · worth checking`;
  }
}

export function App() {
  const [sel, go, back] = useSelection(useCallback(validSelection, []));
  const [browseId, setBrowseId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('regions');
  const [step, setStep] = useState(0);

  const region = sel.regionId ? regionById(sel.regionId) ?? null : null;
  const ranked = sel.regionId ? rankMuscles(sel.regionId) : [];
  const card = sel.muscleId ? muscleById(sel.muscleId) ?? null : null;
  useEffect(() => setStep(0), [sel.regionId]);
  const current = ranked[Math.min(step, ranked.length - 1)];

  const selectRegion = (id: string) => {
    setBrowseId(null);
    setTab('regions');
    go({ regionId: id, muscleId: null });
  };
  const openMuscle = (id: string) => go({ regionId: sel.regionId, muscleId: id });
  const closeCard = () => back({ regionId: sel.regionId, muscleId: null });

  // One muscle on the body at a time: the open card's, else the current one in the list.
  const shownId = card?.id ?? current?.muscle.id ?? browseId;
  const dashed = card
    ? card.worksWith.map((w) => w.muscleId)
    : current?.reason === 'worksWith'
      ? [current.muscle.id]
      : [];
  const highlighted = shownId ? [shownId, ...(card ? card.worksWith.map((w) => w.muscleId) : [])] : [];

  return (
    <div className="app">
      <header className="app__header">
        <h1>Pain Map</h1>
        <p className="app__hint">Tap where it hurts</p>
      </header>

      <BodyMap
        selectedRegionId={sel.regionId}
        highlightedMuscleIds={highlighted}
        focusedMuscleId={card ? card.id : null}
        dashedMuscleIds={dashed}
        onSelectRegion={selectRegion}
      />

      <section className="sheet" aria-live="polite">
        {card ? (
          <MuscleCard
            muscle={card}
            rank={ranked.find((m) => m.muscle.id === card.id)?.rank}
            onClose={closeCard}
            onOpenMuscle={openMuscle}
          />
        ) : region ? (
          <div className="sheet__selection">
            <h2 className="sheet__title">{region.label}</h2>
            {current ? (
              <>
                <div className="steps" role="tablist" aria-label="Muscles to check, most likely first">
                  {ranked.map((m, i) => (
                    <button
                      key={m.muscle.id}
                      type="button"
                      role="tab"
                      aria-selected={i === step}
                      aria-label={`${m.rank}. ${m.muscle.name}`}
                      className={m.reason === 'worksWith' ? 'step step--neighbour' : 'step'}
                      onClick={() => setStep(i)}
                    >
                      {m.rank}
                    </button>
                  ))}
                </div>
                <div className="check">
                  <p className="check__count">
                    Muscle {current.rank} of {ranked.length}
                  </p>
                  <h3 className="check__name">{current.muscle.name}</h3>
                  <p className="check__meta">
                    {reasonLine(current)} · on the {WHERE[ART.muscles[current.muscle.id].view]}
                    {current.muscle.gentleOnly ? ' · gentle pressure only' : ''}
                  </p>
                  <p className="check__find">{current.muscle.pressTest ?? current.muscle.findIt}</p>
                  <div className="check__actions">
                    <button type="button" className="button button--primary" onClick={() => openMuscle(current.muscle.id)}>
                      How to treat it
                    </button>
                    {step < ranked.length - 1 ? (
                      <button type="button" className="button" onClick={() => setStep(step + 1)}>
                        Next muscle ›
                      </button>
                    ) : null}
                  </div>
                </div>
              </>
            ) : (
              <p className="sheet__note">
                Not covered yet. So far the app has the muscles behind the lower back, between the shoulder blades and
                the back of the neck; more are coming.
              </p>
            )}
          </div>
        ) : null}

        {card || region ? null : (
          <>
            <div className="tabs" role="tablist">
              <button type="button" role="tab" aria-selected={tab === 'regions'} onClick={() => setTab('regions')}>
                Where it hurts
              </button>
              <button type="button" role="tab" aria-selected={tab === 'muscles'} onClick={() => setTab('muscles')}>
                Muscles
              </button>
            </div>

            {tab === 'regions' ? (
              <div className="list">
                {groupedRegions().map(({ group, regions }) => (
                  <section key={group}>
                    <h3 className="list__group">{group}</h3>
                    <div className="chips">
                      {regions.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          className={COVERED.has(r.id) ? 'chip' : 'chip chip--empty'}
                          onClick={() => selectRegion(r.id)}
                        >
                          {r.label}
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
                          go({ regionId: null, muscleId: id });
                        } else {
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

        {region && !card ? (
          <button type="button" className="link sheet__change" onClick={() => back({ regionId: null, muscleId: null })}>
            Choose a different area
          </button>
        ) : null}
        {card ? null : <p className="sheet__footer">Suggestions to try, not a diagnosis.</p>}
        <p className="sheet__fine">{ART.credit}</p>
      </section>
    </div>
  );
}
