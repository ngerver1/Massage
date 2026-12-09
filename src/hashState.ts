// The selection lives in the URL hash so Android's back gesture steps out of a
// muscle card, then out of a region, instead of leaving the app.

export type Selection = { regionId: string | null; muscleId: string | null };

export function parseHash(hash: string): Selection {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const sel: Selection = { regionId: null, muscleId: null };
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const value = decodeURIComponent(parts[i + 1]);
    if (parts[i] === 'region') sel.regionId = value;
    if (parts[i] === 'muscle') sel.muscleId = value;
  }
  return sel;
}

export function formatHash(sel: Selection): string {
  const parts: string[] = [];
  if (sel.regionId) parts.push('region', encodeURIComponent(sel.regionId));
  if (sel.muscleId) parts.push('muscle', encodeURIComponent(sel.muscleId));
  return parts.length ? `#/${parts.join('/')}` : '';
}
