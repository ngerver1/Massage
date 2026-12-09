import { BodyView } from './BodyView';
import { usePinchZoom } from './usePinchZoom';

export type BodyMapProps = {
  selectedPointId: string | null;
  highlightedMuscleIds: string[];
  muscleRanks?: Record<string, number>;
  focusedMuscleId?: string | null;
  relatedMuscleIds?: string[];
  onSelectPoint: (id: string) => void;
};

/** Front and back bodies side by side, with the soles inset; pinch to zoom, double-tap to reset. */
export function BodyMap({
  selectedPointId,
  highlightedMuscleIds,
  muscleRanks,
  focusedMuscleId,
  relatedMuscleIds,
  onSelectPoint,
}: BodyMapProps) {
  const zoom = usePinchZoom();
  const select = (id: string) => {
    if (!zoom.wasGesture()) onSelectPoint(id);
  };
  const shared = { selectedPointId, highlightedMuscleIds, muscleRanks, focusedMuscleId, relatedMuscleIds, onSelectPoint: select };
  const { scale, x, y } = zoom.transform;

  return (
    <div className="body-map" {...zoom.handlers}>
      <div className="body-map__inner" style={{ transform: `translate(${x}px, ${y}px) scale(${scale})` }}>
        <figure className="body">
          <figcaption>Front</figcaption>
          <BodyView view="front" label="Body, front view" {...shared} />
        </figure>
        <figure className="body body--back">
          <figcaption>Back</figcaption>
          <BodyView view="back" label="Body, back view" {...shared} />
          <div className="sole-inset">
            <span className="sole-inset__label">Soles</span>
            <BodyView view="sole" label="Soles of the feet" tapRadiusPx={14} {...shared} />
          </div>
        </figure>
      </div>
      {scale > 1 ? (
        <button type="button" className="body-map__reset" onClick={zoom.reset} data-ignore-tap>
          Reset zoom
        </button>
      ) : (
        <p className="body-map__hint" aria-hidden="true">
          Pinch to zoom
        </p>
      )}
    </div>
  );
}
