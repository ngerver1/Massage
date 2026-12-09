import { ART, MUSCLE_IDS, REGIONS, muscleBadgeSpots, type ViewId } from './art';

export type BodyViewProps = {
  view: ViewId;
  selectedRegionId: string | null;
  highlightedMuscleIds: string[];
  /** Rank numbers to show on highlighted muscles, by muscle id. */
  muscleRanks?: Record<string, number>;
  /** The muscle whose card is open: drawn stronger, others fade back. */
  focusedMuscleId?: string | null;
  /** "Works with" likely muscles and neighbours: drawn with a dashed outline. */
  dashedMuscleIds?: string[];
  onSelectRegion: (id: string) => void;
  label: string;
};

/** One view of the body: the illustration, tappable regions, and highlighted muscles. */
export function BodyView({
  view,
  selectedRegionId,
  highlightedMuscleIds,
  muscleRanks = {},
  focusedMuscleId = null,
  dashedMuscleIds = [],
  onSelectRegion,
  label,
}: BodyViewProps) {
  const art = ART.views[view];
  const shown = MUSCLE_IDS.filter((id) => ART.muscles[id].view === view && highlightedMuscleIds.includes(id));
  const dot = art.height / 160;

  const muscleClass = (id: string) =>
    [
      'muscle',
      dashedMuscleIds.includes(id) ? 'muscle--dashed' : '',
      focusedMuscleId === id ? 'muscle--focused' : focusedMuscleId ? 'muscle--faded' : '',
    ]
      .filter(Boolean)
      .join(' ');

  return (
    <svg
      className={`body-svg body-svg--${view}${selectedRegionId ? ' body-svg--has-selection' : ''}`}
      viewBox={`0 0 ${art.width} ${art.height}`} role="group" aria-label={label}>
      <image href={`${import.meta.env.BASE_URL}${art.src}`} width={art.width} height={art.height} />
      <g className="regions">
        {REGIONS.filter((r) => r.view === view).map((r) => (
          <path
            key={r.id}
            id={`region-${r.id}`}
            className={selectedRegionId === r.id ? 'region region--selected' : 'region'}
            d={r.shape}
            fillRule="evenodd"
            role="button"
            tabIndex={0}
            aria-label={r.label}
            aria-pressed={selectedRegionId === r.id}
            onClick={() => onSelectRegion(r.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectRegion(r.id);
              }
            }}
          />
        ))}
      </g>
      <g className="muscles" aria-hidden="true">
        {shown.map((id) => (
          <path key={id} id={`muscle-${id}`} className={muscleClass(id)} d={ART.muscles[id].d} fillRule="evenodd" />
        ))}
        {shown
          .filter((id) => muscleRanks[id])
          .flatMap((id) =>
            muscleBadgeSpots(id).map(([x, y], i) => (
              <g key={`${id}-badge-${i}`} className="badge" transform={`translate(${x} ${y})`}>
                <circle r={dot * 2.6} />
                <text dy="0.35em" fontSize={dot * 3.2}>
                  {muscleRanks[id]}
                </text>
              </g>
            )),
          )}
      </g>
      {/* The pain area's outline sits above the muscles so it never disappears under them. */}
      <g className="region-outline" aria-hidden="true">
        {REGIONS.filter((r) => r.view === view && r.id === selectedRegionId).map((r) => (
          <path key={r.id} d={r.shape} fillRule="evenodd" />
        ))}
      </g>
    </svg>
  );
}
