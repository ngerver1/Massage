import { useEffect } from 'react';
import { BodyView, type BodyViewProps } from './BodyView';
import { usePinchZoom } from './usePinchZoom';

export type BodyMapProps = Omit<BodyViewProps, 'view' | 'label'>;

/** Front and back bodies side by side, with the soles inset; pinch to zoom, double-tap to reset. */
export function BodyMap({ onSelectRegion, ...rest }: BodyMapProps) {
  const zoom = usePinchZoom();
  const { reset } = zoom;
  // A new pain area resets the zoom, so the muscle to check is never off screen.
  useEffect(() => {
    reset();
  }, [rest.selectedRegionId, rest.focusedMuscleId]); // eslint-disable-line react-hooks/exhaustive-deps
  const select = (id: string) => {
    if (!zoom.wasGesture()) onSelectRegion(id);
  };
  const shared = { ...rest, onSelectRegion: select };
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
            <BodyView view="sole" label="Soles of the feet" {...shared} />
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
