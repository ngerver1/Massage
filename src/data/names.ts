/** Display names for every drawn muscle (SPEC content table), used before a muscle has an entry in muscles.json. */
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

export function muscleName(id: string): string {
  return MUSCLE_NAMES[id] ?? id;
}
