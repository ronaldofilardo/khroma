import { describe, expect, it } from 'vitest';
import { buildOrgStatsMaps } from './support-overview-stats';

describe('buildOrgStatsMaps', () => {
  it('agrega contagens de consumidores, licenças ON/OFF e total faturado por organização', () => {
    const maps = buildOrgStatsMaps({
      consumerCounts: [{ organizationId: 'org-1', _count: { _all: 3 } }],
      itemCounts: [
        { organizationId: 'org-1', status: 'LIGADO', _count: { _all: 4 } },
        { organizationId: 'org-1', status: 'LIGADO', _count: { _all: 2 } },
        { organizationId: 'org-1', status: 'DESLIGADO', _count: { _all: 1 } },
      ],
      chargeSums: [
        { organizationId: 'org-1', _sum: { totalAmount: { toString: () => '250.5' } } },
        { organizationId: 'org-2', _sum: { totalAmount: null } },
      ],
    });

    expect(maps.consumersByOrg.get('org-1')).toBe(3);
    expect(maps.licensesOnByOrg.get('org-1')).toBe(6);
    expect(maps.licensesOffByOrg.get('org-1')).toBe(1);
    expect(maps.billedByOrg.get('org-1')).toBe(250.5);
    expect(maps.billedByOrg.get('org-2')).toBe(0);
  });
});
