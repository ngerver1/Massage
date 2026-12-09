// The single list of pain areas and their tap zones.
// Zone ids are the `id` attributes of the tappable groups in BodyFront and BodyBack,
// and are what regions.json will reference in `svgZoneIds` (milestone 2).

export const AREAS = [
  { id: 'temples-forehead', label: 'Temples and forehead' },
  { id: 'neck-skull-base', label: 'Back of neck and base of skull' },
  { id: 'between-shoulder-blades', label: 'Between the shoulder blades' },
  { id: 'front-shoulder', label: 'Front of shoulder' },
  { id: 'outer-elbow-forearm', label: 'Outer elbow and forearm' },
  { id: 'lower-back', label: 'Lower back' },
  { id: 'buttock-sacrum', label: 'Buttock and sacrum' },
  { id: 'outer-hip-thigh', label: 'Outer hip and thigh' },
  { id: 'front-knee', label: 'Front of knee' },
  { id: 'heel-arch', label: 'Heel and arch' },
] as const;

export type AreaId = (typeof AREAS)[number]['id'];
export type ZoneView = 'front' | 'back' | 'sole';

export const ZONES = [
  { id: 'zone-temples-forehead', areaId: 'temples-forehead', view: 'front' },
  { id: 'zone-front-shoulder', areaId: 'front-shoulder', view: 'front' },
  { id: 'zone-outer-hip-front', areaId: 'outer-hip-thigh', view: 'front' },
  { id: 'zone-front-knee', areaId: 'front-knee', view: 'front' },
  { id: 'zone-neck-skull-base', areaId: 'neck-skull-base', view: 'back' },
  { id: 'zone-between-shoulder-blades', areaId: 'between-shoulder-blades', view: 'back' },
  { id: 'zone-outer-elbow-forearm', areaId: 'outer-elbow-forearm', view: 'back' },
  { id: 'zone-lower-back', areaId: 'lower-back', view: 'back' },
  { id: 'zone-buttock-sacrum', areaId: 'buttock-sacrum', view: 'back' },
  { id: 'zone-outer-hip-back', areaId: 'outer-hip-thigh', view: 'back' },
  { id: 'zone-heel-back', areaId: 'heel-arch', view: 'back' },
  { id: 'zone-sole-arch', areaId: 'heel-arch', view: 'sole' },
] as const satisfies readonly { id: string; areaId: AreaId; view: ZoneView }[];

export type ZoneId = (typeof ZONES)[number]['id'];
export type Zone = (typeof ZONES)[number];

const VIEW_LABEL: Record<ZoneView, string> = {
  front: 'front view',
  back: 'back view',
  sole: 'sole of foot',
};

export function zoneById(id: ZoneId): Zone {
  const zone = ZONES.find((z) => z.id === id);
  if (!zone) throw new Error(`Unknown zone id: ${id}`);
  return zone;
}

export function areaLabel(areaId: AreaId): string {
  const area = AREAS.find((a) => a.id === areaId);
  if (!area) throw new Error(`Unknown area id: ${areaId}`);
  return area.label;
}

/** Accessible name for a zone. Areas with more than one zone say which view this one is on. */
export function zoneLabel(id: ZoneId): string {
  const zone = zoneById(id);
  const label = areaLabel(zone.areaId);
  const zonesInArea = ZONES.filter((z) => z.areaId === zone.areaId).length;
  return zonesInArea > 1 ? `${label} (${VIEW_LABEL[zone.view]})` : label;
}
