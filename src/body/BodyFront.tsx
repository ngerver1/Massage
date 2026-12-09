import { Pair, VIEWBOX } from './geometry';
import { Silhouette } from './Silhouette';
import { Zone, type BodyProps } from './Zone';

// Shared with BodyBack: outer hip and thigh is tappable from both views.
export const OUTER_HIP_SHAPE = 'M 61 256 C 57 276, 56 300, 58 336 L 68 336 C 66 306, 66 280, 69 258 Z';
export const OUTER_HIP_HIT = 'M 46 252 L 69 252 L 69 342 L 46 342 Z';

export function BodyFront(props: BodyProps) {
  return (
    <svg viewBox={VIEWBOX} className="body-svg" role="group" aria-label="Body, front view">
      <Silhouette />
      <g className="zones">
        <Zone {...props} id="zone-temples-forehead" hit={<ellipse cx={100} cy={40} rx={28} ry={35} />}>
          <path d="M 76 52 C 73 40, 78 22, 100 20 C 122 22, 127 40, 124 52 C 121 50, 119 46, 118 42 C 112 39, 106 38, 100 38 C 94 38, 88 39, 82 42 C 81 46, 79 50, 76 52 Z" />
        </Zone>

        <Zone
          {...props}
          id="zone-front-shoulder"
          hit={
            <Pair>
              <ellipse cx={59} cy={116} rx={16} ry={18} />
            </Pair>
          }
        >
          <Pair>
            <ellipse cx={59} cy={116} rx={10} ry={12} />
          </Pair>
        </Zone>

        <Zone
          {...props}
          id="zone-outer-hip-front"
          hit={
            <Pair>
              <path d={OUTER_HIP_HIT} />
            </Pair>
          }
        >
          <Pair>
            <path d={OUTER_HIP_SHAPE} />
          </Pair>
        </Zone>

        <Zone
          {...props}
          id="zone-front-knee"
          hit={
            <Pair>
              <ellipse cx={79} cy={384} rx={15} ry={26} />
            </Pair>
          }
        >
          <Pair>
            <ellipse cx={79} cy={384} rx={11} ry={14} />
          </Pair>
        </Zone>
      </g>
    </svg>
  );
}
