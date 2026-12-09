// The selection lives in the URL hash so Android's back gesture steps out of a
// muscle card, then out of a point, instead of leaving the app.

export type Selection = { pointId: string | null; muscleId: string | null };

export function parseHash(hash: string): Selection {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const sel: Selection = { pointId: null, muscleId: null };
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const value = decodeURIComponent(parts[i + 1]);
    if (parts[i] === 'point') sel.pointId = value;
    if (parts[i] === 'muscle') sel.muscleId = value;
  }
  return sel;
}

export function formatHash(sel: Selection): string {
  const parts: string[] = [];
  if (sel.pointId) parts.push('point', encodeURIComponent(sel.pointId));
  if (sel.muscleId) parts.push('muscle', encodeURIComponent(sel.muscleId));
  return parts.length ? `#/${parts.join('/')}` : '';
}
