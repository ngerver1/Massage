import { Pair, VIEWBOX } from './geometry';
import { OUTER_HIP_HIT, OUTER_HIP_SHAPE } from './BodyFront';
import { Silhouette } from './Silhouette';
import { Zone, type BodyProps } from './Zone';

// The sole inset sits in the empty space beside the right foot. Local coordinates: 46 x 108.
const SOLE_INSET = 'translate(150 406)';
const SOLE_FOOT =
  'M 23 102 C 15 102, 12 95, 13 86 C 14 77, 18 70, 18 60 C 18 50, 9 42, 9 31 ' +
  'C 9 18, 15 9, 24 8 C 33 7, 38 15, 38 26 C 38 38, 36 50, 35 62 C 34 76, 34 90, 31 98 ' +
  'C 29 101, 26 102, 23 102 Z';

export function BodyBack(props: BodyProps) {
  return (
    <svg viewBox={VIEWBOX} className="body-svg" role="group" aria-label="Body, back view, with sole of foot">
      <Silhouette />

      <g className="inset" transform={SOLE_INSET} aria-hidden="true">
        <text className="inset__label" x={23} y={-6}>
          Sole
        </text>
        <rect className="inset__frame" x={0} y={0} width={46} height={108} rx={8} />
        <g className="silhouette__outline">
          <path d={SOLE_FOOT} />
        </g>
        <g className="silhouette__fill">
          <path d={SOLE_FOOT} />
        </g>
      </g>

      <g className="zones">
        <Zone {...props} id="zone-neck-skull-base" hit={<rect x={74} y={34} width={52} height={64} rx={16} />}>
          <path d="M 86 58 C 90 54, 110 54, 114 58 L 112 92 C 106 95, 94 95, 88 92 Z" />
        </Zone>

        <Zone
          {...props}
          id="zone-between-shoulder-blades"
          hit={<rect x={80} y={100} width={40} height={82} rx={12} />}
        >
          <rect x={86} y={104} width={28} height={74} rx={10} />
        </Zone>

        <Zone
          {...props}
          id="zone-outer-elbow-forearm"
          hit={
            <Pair>
              <path d="M 28 180 L 60 180 L 46 272 L 18 272 Z" />
            </Pair>
          }
        >
          <Pair>
            <path d="M 36 190 C 41 188, 47 188, 52 190 L 41 258 C 37 260, 32 260, 29 258 Z" />
          </Pair>
        </Zone>

        <Zone {...props} id="zone-lower-back" hit={<rect x={70} y={184} width={60} height={64} rx={14} />}>
          <rect x={76} y={190} width={48} height={54} rx={12} />
        </Zone>

        <Zone {...props} id="zone-buttock-sacrum">
          <path d="M 76 252 C 88 248, 112 248, 124 252 C 131 268, 132 294, 126 312 C 117 320, 104 316, 100 308 C 96 316, 83 320, 74 312 C 68 294, 69 268, 76 252 Z" />
        </Zone>

        <Zone
          {...props}
          id="zone-outer-hip-back"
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
          id="zone-heel-back"
          hit={
            <Pair>
              <ellipse cx={84} cy={492} rx={14} ry={22} />
            </Pair>
          }
        >
          <Pair>
            <ellipse cx={84} cy={498} rx={8} ry={9} />
          </Pair>
        </Zone>

        <g transform={SOLE_INSET}>
          <Zone {...props} id="zone-sole-arch" hit={<rect x={0} y={0} width={46} height={108} rx={8} />}>
            <path d="M 15 90 C 15 80, 18 72, 19 58 L 30 58 C 31 72, 32 84, 30 94 C 27 100, 18 100, 15 90 Z" />
          </Zone>
        </g>
      </g>
    </svg>
  );
}
