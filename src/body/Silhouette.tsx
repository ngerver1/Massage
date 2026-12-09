import { Pair } from './geometry';

// An original, stylised figure built from simple rounded shapes, standing with arms
// slightly away from the body. No anatomical detail: pain areas and muscles are drawn
// as separate zones on top. Limbs are drawn for the viewer's left side and mirrored.

const TORSO =
  'M 89 86 C 78 90, 64 91, 56 95 C 47 99, 44 108, 45 118 C 46 126, 52 131, 58 134 ' +
  'C 60 160, 64 190, 67 212 C 66 232, 60 250, 59 268 C 58 282, 62 294, 70 300 ' +
  'L 130 300 C 138 294, 142 282, 141 268 C 140 250, 134 232, 133 212 ' +
  'C 136 190, 140 160, 142 134 C 148 131, 154 126, 155 118 C 156 108, 153 99, 144 95 ' +
  'C 136 91, 122 90, 111 86 Z';

const ARM =
  'M 46 104 C 40 120, 38 140, 37 160 C 35 178, 34 192, 33 206 C 31 232, 26 260, 24 284 ' +
  'L 37 286 C 40 262, 46 234, 50 208 C 53 190, 57 168, 60 150 C 61 142, 62 134, 62 128 Z';

const HAND = 'M 23 280 C 17 292, 16 310, 21 322 C 25 330, 33 330, 37 322 C 41 310, 41 294, 38 282 Z';

const LEG =
  'M 60 262 C 56 290, 58 340, 66 382 C 64 400, 66 420, 68 440 C 70 456, 74 468, 76 478 ' +
  'L 92 478 C 93 462, 95 440, 95 420 C 95 404, 92 394, 92 384 C 93 350, 98 320, 100 300 ' +
  'L 100 262 Z';

const FOOT = 'M 76 474 C 72 488, 68 500, 70 508 C 72 514, 92 514, 95 506 C 96 496, 94 486, 92 474 Z';

function Shapes() {
  return (
    <>
      <ellipse cx={100} cy={40} rx={26} ry={33} />
      <rect x={88} y={60} width={24} height={34} rx={8} />
      <path d={TORSO} />
      <Pair>
        <path d={ARM} />
        <path d={HAND} />
        <path d={LEG} />
        <path d={FOOT} />
      </Pair>
    </>
  );
}

/** The body outline. Drawn twice (a thick outline layer, then the fill) so the outline follows the union of the shapes. */
export function Silhouette() {
  return (
    <g className="silhouette" aria-hidden="true">
      <g className="silhouette__outline">
        <Shapes />
      </g>
      <g className="silhouette__fill">
        <Shapes />
      </g>
    </g>
  );
}
