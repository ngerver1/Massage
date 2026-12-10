import { describe, expect, it } from 'vitest';
import { REGIONS } from '../body/art';
import { groupsForRegion } from './grouping';
import { MUSCLES } from './muscles';
import { SYSTEMS, validateSystems, worksWithLinked } from './systems';

const ids = new Set(MUSCLES.map((m) => m.id));

describe('systems.json', () => {
  it('is valid: real members, each joined to another by a sourced works-with link', () => {
    expect(validateSystems(SYSTEMS, ids, worksWithLinked)).toEqual([]);
  });

  it('rejects a member with no sourced link and an unknown muscle', () => {
    const bad = [{ id: 'made-up', name: 'Made up', job: 'Nothing', members: ['scalenes', 'gluteus-medius', 'nope'] }];
    const errors = validateSystems(bad, ids, worksWithLinked).join('\n');
    expect(errors).toMatch(/no sourced works-with link/);
    expect(errors).toMatch(/not in muscles\.json/);
  });
});

describe('groupsForRegion (SPEC D25)', () => {
  it('orders groups by their best muscle, so a strong referrer with no system is not pushed down', () => {
    const groups = groupsForRegion('between-blades');
    expect(groups[0].kind).toBe('single');
    expect(groups[0].entries[0].muscle.id).toBe('scalenes');
  });

  it('leads the lower back with a system, its referrers before members that share the load', () => {
    const [first] = groupsForRegion('lower-back-spine');
    expect(first.kind).toBe('system');
    const roles = first.entries.map((e) => e.role);
    const firstShare = roles.indexOf('sharesLoad');
    if (firstShare >= 0) expect(roles.slice(firstShare).every((r) => r === 'sharesLoad')).toBe(true);
  });

  it('only lists a system when one of its members refers pain to the region', () => {
    for (const r of REGIONS) {
      for (const g of groupsForRegion(r.id)) {
        expect(g.entries.some((e) => e.role !== 'sharesLoad'), `${r.id} ${g.id}`).toBe(true);
      }
    }
  });
});
