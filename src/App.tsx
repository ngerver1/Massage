import { useCallback, useEffect, useState } from 'react';
import { BodyMap } from './body/BodyMap';
import { ART, MUSCLE_IDS, REGIONS, groupedRegions, regionById } from './body/art';
import { MuscleCard } from './components/MuscleCard';
import { muscleById } from './data/muscles';
import { muscleName } from './data/names';
import { groupsForRegion, type Group, type GroupEntry } from './data/grouping';
import { coveredRegionIds } from './data/ranking';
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

function roleLine(e: GroupEntry): string {
  switch (e.role) {
    case 'refers':
      return 'Often sends pain here';
    case 'pulls':
      return `Pulls on this area through the ${e.via}`;
    case 'spillover':
      return 'Sometimes sends pain here';
    case 'sharesLoad':
      return 'Shares the load in this system: check it too';
  }
}

const groupTitle = (g: Group) => (g.kind === 'system' ? g.system.name : g.entries[0].muscle.name);

export function App() {
  const [sel, go, back] = useSelection(useCallback(validSelection, []));
  const [browseId, setBrowseId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('regions');
  const [groupIndex, setGroupIndex] = useState(0);
  const [step, setStep] = useState(0);

  const region = sel.regionId ? regionById(sel.regionId) ?? null : null;
  const groups = sel.regionId ? groupsForRegion(sel.regionId) : [];
  const card = sel.muscleId ? muscleById(sel.muscleId) ?? null : null;
  useEffect(() => {
    setGroupIndex(0);
    setStep(0);
  }, [sel.regionId]);
  const group = groups[Math.min(groupIndex, groups.length - 1)];
  const current = group?.entries[Math.min(step, group.entries.length - 1)];
  const pickGroup = (i: number) => {
    setGroupIndex(i);
    setStep(0);
  };
  const next = () => {
    if (group && step < group.entries.length - 1) setStep(step + 1);
    else if (groupIndex < groups.length - 1) pickGroup(groupIndex + 1);
  };
  const hasNext = Boolean(group && (step < group.entries.length - 1 || groupIndex < groups.length - 1));

  const selectRegion = (id: string) => {
    setBrowseId(null);
    setTab('regions');
    go({ regionId: id, muscleId: null });
  };
  const openMuscle = (id: string) => go({ regionId: sel.regionId, muscleId: id });
  const closeCard = () => back({ regionId: sel.regionId, muscleId: null });

  // The body shows the whole system being checked, with the current muscle strongest.
  const shownId = card?.id ?? current?.muscle.id ?? browseId;
  const groupIds = !card && group ? group.entries.map((e) => e.muscle.id) : [];
  const highlighted = card
    ? [card.id]
    : groupIds.length
      ? groupIds
      : shownId
        ? [shownId]
        : [];

  return (
    <div className="app">
      <header className="app__header">
        <h1>Pain Map</h1>
        <p className="app__hint">Tap where it hurts</p>
      </header>

      <BodyMap
        selectedRegionId={sel.regionId}
        highlightedMuscleIds={highlighted}
        focusedMuscleId={card ? null : groupIds.length > 1 ? (current?.muscle.id ?? null) : null}
        onSelectRegion={selectRegion}
      />

      <section className="sheet" aria-live="polite">
        {card ? (
          <MuscleCard
            muscle={card}
            rank={undefined}
            onClose={closeCard}
            onOpenMuscle={openMuscle}
          />
        ) : region ? (
          <div className="sheet__selection">
            <h2 className="sheet__title">{region.label}</h2>
            {group && current ? (
              <>
                <p className="list__group">What to check, most likely first</p>
                <div className="groups" role="tablist">
                  {groups.map((g, i) => (
                    <button
                      key={g.id}
                      type="button"
                      role="tab"
                      aria-selected={i === groupIndex}
                      className={g.kind === 'system' ? 'group-chip group-chip--system' : 'group-chip'}
                      onClick={() => pickGroup(i)}
                    >
                      <span className="group-chip__n">{i + 1}</span>
                      {groupTitle(g)}
                    </button>
                  ))}
                </div>
                <div className="check">
                  {group.kind === 'system' ? (
                    <>
                      <p className="check__count">System</p>
                      <h3 className="check__name">{group.system.name}</h3>
                      <p className="check__meta">{group.system.job}. When one of these is tight, the others take more load.</p>
                      <div className="steps" role="tablist" aria-label="Muscles in this system">
                        {group.entries.map((e, i) => (
                          <button
                            key={e.muscle.id}
                            type="button"
                            role="tab"
                            aria-selected={i === step}
                            className="member"
                            onClick={() => setStep(i)}
                          >
                            {e.muscle.name}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="check__count">On its own · no system mapped yet</p>
                  )}
                  <h3 className={group.kind === 'system' ? 'check__muscle' : 'check__name'}>{current.muscle.name}</h3>
                  <p className="check__meta">
                    {roleLine(current)} · on the {WHERE[ART.muscles[current.muscle.id].view]}
                    {current.muscle.gentleOnly ? ' · gentle pressure only' : ''}
                  </p>
                  <p className="check__find">{current.muscle.pressTest ?? current.muscle.findIt}</p>
                  <div className="check__actions">
                    <button type="button" className="button button--primary" onClick={() => openMuscle(current.muscle.id)}>
                      How to treat it
                    </button>
                    {hasNext ? (
                      <button type="button" className="button" onClick={next}>
                        Next ›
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
