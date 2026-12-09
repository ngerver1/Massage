// Which muscles to work on for each pain area, ranked most likely first.
// Source: the v1 content table in SPEC.md, which was checked against the
// published referral patterns listed there. Not written from memory.
// Under SPEC D11 these become each muscle's `refersTo` list in milestone 2.

export type Target = {
  muscleId: string;
  rank: number;
  /** The spec flags this link as still needing a better source (D9). */
  sourcePending?: boolean;
};

export type Area = {
  id: string;
  label: string;
  /** Pain points (src/body/points.json) that belong to this area. */
  pointIds: string[];
  targets: Target[];
};

const t = (ids: string[], pending: string[] = []): Target[] =>
  ids.map((muscleId, i) => ({ muscleId, rank: i + 1, ...(pending.includes(muscleId) ? { sourcePending: true } : {}) }));

export const AREAS: Area[] = [
  {
    id: 'temples-forehead',
    label: 'Temples and forehead',
    pointIds: ['forehead', 'temple'],
    targets: t(['upper-trapezius', 'sternocleidomastoid', 'temporalis', 'suboccipitals']),
  },
  {
    id: 'neck-skull-base',
    label: 'Back of neck and base of skull',
    pointIds: ['back-head', 'skull-base', 'back-neck'],
    targets: t(['suboccipitals', 'upper-trapezius', 'splenius-cervicis', 'levator-scapulae']),
  },
  {
    id: 'between-shoulder-blades',
    label: 'Between the shoulder blades',
    pointIds: ['between-blades'],
    targets: t(['scalenes', 'rhomboids', 'thoracic-erector-spinae', 'levator-scapulae']),
  },
  {
    id: 'front-shoulder',
    label: 'Front of shoulder',
    pointIds: ['front-shoulder'],
    targets: t(['infraspinatus', 'pectoralis-major', 'anterior-deltoid'], ['anterior-deltoid']),
  },
  {
    id: 'outer-elbow-forearm',
    label: 'Outer elbow and forearm',
    pointIds: ['outer-elbow', 'back-forearm'],
    targets: t(['mobile-wad', 'extensor-digitorum', 'supinator'], ['supinator']),
  },
  {
    id: 'lower-back',
    label: 'Lower back',
    pointIds: ['lower-back-spine', 'flank', 'pelvic-rim'],
    targets: t(['quadratus-lumborum', 'gluteus-medius', 'iliopsoas', 'lumbar-erector-spinae']),
  },
  {
    id: 'buttock-sacrum',
    label: 'Buttock and sacrum',
    pointIds: ['sacrum', 'si-joint', 'upper-buttock', 'mid-buttock'],
    targets: t(['gluteus-medius', 'gluteus-maximus', 'quadratus-lumborum', 'piriformis']),
  },
  {
    id: 'outer-hip-thigh',
    label: 'Outer hip and thigh',
    pointIds: ['outer-hip', 'outer-thigh'],
    targets: t(['gluteus-minimus', 'tensor-fasciae-latae', 'vastus-lateralis', 'quadratus-lumborum']),
  },
  {
    id: 'front-knee',
    label: 'Front of knee',
    pointIds: ['kneecap', 'above-kneecap'],
    targets: t(['rectus-femoris', 'vastus-medialis', 'adductor-longus']),
  },
  {
    id: 'heel-arch',
    label: 'Heel and arch',
    pointIds: ['heel-pad', 'arch', 'heel-back'],
    targets: t(['soleus', 'abductor-hallucis', 'quadratus-plantae'], ['quadratus-plantae']),
  },
];

/** Display names, as written in the SPEC content table. */
export const MUSCLE_NAMES: Record<string, string> = {
  'upper-trapezius': 'Upper trapezius',
  sternocleidomastoid: 'Sternocleidomastoid',
  temporalis: 'Temporalis',
  suboccipitals: 'Suboccipitals',
  'splenius-cervicis': 'Splenius cervicis',
  'levator-scapulae': 'Levator scapulae',
  scalenes: 'Scalenes',
  rhomboids: 'Rhomboids',
  'thoracic-erector-spinae': 'Thoracic erector spinae',
  infraspinatus: 'Infraspinatus',
  'pectoralis-major': 'Pectoralis major',
  'anterior-deltoid': 'Anterior deltoid',
  'mobile-wad': 'Forearm extensors ("mobile wad")',
  'extensor-digitorum': 'Extensor digitorum',
  supinator: 'Supinator',
  'quadratus-lumborum': 'Quadratus lumborum',
  'gluteus-medius': 'Gluteus medius',
  iliopsoas: 'Iliopsoas',
  'lumbar-erector-spinae': 'Lumbar erector spinae',
  'gluteus-maximus': 'Gluteus maximus',
  piriformis: 'Piriformis',
  'gluteus-minimus': 'Gluteus minimus',
  'tensor-fasciae-latae': 'Tensor fasciae latae',
  'vastus-lateralis': 'Vastus lateralis',
  'rectus-femoris': 'Rectus femoris',
  'vastus-medialis': 'Vastus medialis',
  'adductor-longus': 'Adductor longus',
  soleus: 'Soleus',
  'abductor-hallucis': 'Abductor hallucis',
  'quadratus-plantae': 'Quadratus plantae',
};

/** Near the carotid artery and nerves, or reached through the abdomen (SPEC, "Two things the data must capture"). */
export const GENTLE_ONLY = new Set(['scalenes', 'sternocleidomastoid', 'iliopsoas']);

export function areaForPoint(pointId: string): Area | null {
  return AREAS.find((a) => a.pointIds.includes(pointId)) ?? null;
}

export function muscleName(id: string): string {
  return MUSCLE_NAMES[id] ?? id;
}
