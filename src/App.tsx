import { useCallback, useState } from 'react';
import { BodyMap } from './body/BodyMap';
import { ART, MUSCLE_IDS, REGIONS, groupedRegions, regionById } from './body/art';
import { MuscleCard } from './components/MuscleCard';
import { muscleById } from './data/muscles';
import { muscleName } from './data/names';
import { coveredRegionIds, rankSuspects, type Suspect } from './data/ranking';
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

function reasonLine(s: Suspect): string {
  const where = `on the ${WHERE[ART.muscles[s.muscle.id].view]}`;
  const gentle = s.muscle.gentleOnly ? ' · gentle pressure only' : '';
  switch (s.reason) {
    case 'refers':
      return `Refers pain here · ${where}${gentle}`;
    case 'pulls':
      return `Pulls on this area through the ${s.via} · ${where}${gentle}`;
    case 'spillover':
      return `Sometimes refers pain here · ${where}${gentle}`;
    case 'worksWith':
      return `Works with ${(s.worksWithIds ?? []).map((id) => muscleById(id)?.name ?? id).join(' and ')} · worth checking${gentle}`;
  }
}

export function App() {
  const [sel, go, back] = useSelection(useCallback(validSelection, []));
  const [browseId, setBrowseId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('regions');

  const region = sel.regionId ? regionById(sel.regionId) ?? null : null;
  const suspects = sel.regionId ? rankSuspects(sel.regionId) : [];
  const card = sel.muscleId ? muscleById(sel.muscleId) ?? null : null;
  const cardRank = suspects.find((s) => s.muscle.id === sel.muscleId)?.rank;

  const selectRegion = (id: string) => {
    setBrowseId(null);
    setTab('regions');
    go({ regionId: id, muscleId: null });
  };
  const openMuscle = (id: string) => go({ regionId: sel.regionId, muscleId: id });
  const closeCard = () => back({ regionId: sel.regionId, muscleId: null });

  const highlighted = suspects.length ? suspects.map((s) => s.muscle.id) : card ? [card.id] : browseId ? [browseId] : [];
  const dashed = [
    ...suspects.filter((s) => s.reason === 'worksWith').map((s) => s.muscle.id),
    ...(card ? card.worksWith.map((w) => w.muscleId) : []),
  ];
  const ranks = Object.fromEntries(suspects.map((s) => [s.muscle.id, s.rank]));

  return (
    <div className="app">
      <header className="app__header">
        <h1>Pain Map</h1>
        <p className="app__hint">Tap where it hurts</p>
      </header>

      <BodyMap
        selectedRegionId={sel.regionId}
        highlightedMuscleIds={card ? [...new Set([...highlighted, ...card.worksWith.map((w) => w.muscleId)])] : highlighted}
        muscleRanks={ranks}
        focusedMuscleId={card?.id ?? null}
        dashedMuscleIds={dashed}
        onSelectRegion={selectRegion}
      />

      <section className="sheet" aria-live="polite">
        {card ? (
          <MuscleCard muscle={card} rank={cardRank} onClose={closeCard} onOpenMuscle={openMuscle} />
        ) : region ? (
          <div className="sheet__selection">
            <h2 className="sheet__title">{region.label}</h2>
            {suspects.length ? (
              <>
                <p className="sheet__note">Suspects, most likely first. Test them in order:</p>
                <ol className="targets">
                  {suspects.map((s) => (
                    <li key={s.muscle.id}>
                      <button
                        type="button"
                        className={s.reason === 'worksWith' ? 'target target--neighbour' : 'target'}
                        onClick={() => openMuscle(s.muscle.id)}
                      >
                        <span className="target__rank">{s.rank}</span>
                        <span className="target__text">
                          <span className="target__name">{s.muscle.name}</span>
                          <span className="target__meta">{reasonLine(s)}</span>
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
                          aria-pressed={r.id === sel.regionId}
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
                          if (sel.regionId) go({ regionId: null, muscleId: null });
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
