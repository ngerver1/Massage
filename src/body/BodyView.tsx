import type { PointerEvent } from 'react';
import { ART, MUSCLE_IDS, POINTS, muscleBadgeSpots, nearestPoint, pointById, type ViewId } from './art';

export type BodyViewProps = {
  view: ViewId;
  selectedPointId: string | null;
  highlightedMuscleIds: string[];
  /** Rank numbers to show on highlighted muscles, by muscle id. */
  muscleRanks?: Record<string, number>;
  /** The muscle picked from the list: drawn stronger, others fade back. */
  focusedMuscleId?: string | null;
  /** Related muscles ("Also check"): drawn with a dashed outline. */
  relatedMuscleIds?: string[];
  onSelectPoint: (id: string) => void;
  /** Tap radius in on-screen pixels; converted to image pixels at the current size. */
  tapRadiusPx?: number;
  label: string;
};

/** One view of the body: the illustration, any highlighted muscles, and the pain point markers. */
export function BodyView({
  view,
  selectedPointId,
  highlightedMuscleIds,
  muscleRanks = {},
  focusedMuscleId = null,
  relatedMuscleIds = [],
  onSelectPoint,
  tapRadiusPx = 22,
  label,
}: BodyViewProps) {
  const art = ART.views[view];
  const selected = selectedPointId ? pointById(selectedPointId) : null;
  const muscles = MUSCLE_IDS.filter((id) => ART.muscles[id].view === view && highlightedMuscleIds.includes(id));
  const related = MUSCLE_IDS.filter(
    (id) => ART.muscles[id].view === view && relatedMuscleIds.includes(id) && !highlightedMuscleIds.includes(id),
  );

  const onPointerUp = (event: PointerEvent<SVGSVGElement>) => {
    if ((event.target as Element).closest('[data-ignore-tap]')) return;
    const svg = event.currentTarget;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse());
    const pxPerImagePx = Math.hypot(ctm.a, ctm.b);
    const hit = nearestPoint(view, pt.x, pt.y, tapRadiusPx / pxPerImagePx);
    if (hit) onSelectPoint(hit.id);
  };

  const dot = art.height / 160;

  return (
    <svg
      className={`body-svg body-svg--${view}`}
      viewBox={`0 0 ${art.width} ${art.height}`}
      role="group"
      aria-label={label}
      onPointerUp={onPointerUp}
    >
      <image href={`${import.meta.env.BASE_URL}${art.src}`} width={art.width} height={art.height} />
      <g className="muscles" aria-hidden="true">
        {related.map((id) => (
          <path key={id} id={`muscle-${id}`} className="muscle muscle--related" d={ART.muscles[id].d} fillRule="evenodd" />
        ))}
        {muscles.map((id) => (
          <path
            key={id}
            id={`muscle-${id}`}
            className={
              focusedMuscleId === id ? 'muscle muscle--focused' : focusedMuscleId ? 'muscle muscle--faded' : 'muscle'
            }
            d={ART.muscles[id].d}
            fillRule="evenodd"
          />
        ))}
        {muscles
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
      <g className="points">
        {POINTS.filter((p) => p.view === view).map((p) =>
          p.spots.map(([x, y], i) => (
            <circle
              key={`${p.id}-${i}`}
              className={selected?.id === p.id ? 'point point--selected' : 'point'}
              cx={x}
              cy={y}
              r={selected?.id === p.id ? dot * 1.5 : dot}
              role={i === 0 ? 'button' : undefined}
              tabIndex={i === 0 ? 0 : -1}
              aria-label={i === 0 ? p.label : undefined}
              aria-hidden={i === 0 ? undefined : true}
              aria-pressed={i === 0 ? selected?.id === p.id : undefined}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPoint(p.id);
                }
              }}
            />
          )),
        )}
      </g>
    </svg>
  );
}
