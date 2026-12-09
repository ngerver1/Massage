import type { KeyboardEvent, ReactNode } from 'react';
import { zoneById, zoneLabel, type AreaId, type ZoneId } from './zones';

export type BodyProps = {
  /** The pain area currently selected; every zone in it is drawn as active. */
  activeAreaId: AreaId | null;
  onTap: (zoneId: ZoneId) => void;
};

type ZoneProps = BodyProps & {
  id: ZoneId;
  /** Optional larger invisible shape that also catches taps, for small zones. */
  hit?: ReactNode;
  /** The drawn shape. */
  children: ReactNode;
};

export function Zone({ id, hit, children, activeAreaId, onTap }: ZoneProps) {
  const active = zoneById(id).areaId === activeAreaId;
  const onKeyDown = (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onTap(id);
    }
  };
  return (
    <g
      id={id}
      className={active ? 'zone zone--active' : 'zone'}
      role="button"
      tabIndex={0}
      aria-label={zoneLabel(id)}
      aria-pressed={active}
      onClick={() => onTap(id)}
      onKeyDown={onKeyDown}
    >
      {hit ? <g className="zone__hit">{hit}</g> : null}
      <g className="zone__shape">{children}</g>
    </g>
  );
}
