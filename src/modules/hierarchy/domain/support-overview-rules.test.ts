import { describe, expect, it } from 'vitest';
import { aggregateSupportRegions } from './support-overview-rules';

describe('aggregateSupportRegions', () => {
  it('agrupa organizações por DDD e ordena por total faturado decrescente', () => {
    const result = aggregateSupportRegions(
      [
        { id: 'org-1', phone: '(11) 99999-0001' },
        { id: 'org-2', phone: '(11) 98888-0002' },
        { id: 'org-3', phone: '(21) 97777-0003' },
        { id: 'org-4', phone: null },
      ],
      {
        consumersByOrg: new Map([['org-1', 2], ['org-2', 3], ['org-3', 5]]),
        licensesOnByOrg: new Map([['org-1', 4], ['org-3', 1]]),
        licensesOffByOrg: new Map([['org-2', 1]]),
        billedByOrg: new Map([['org-1', 100], ['org-2', 150], ['org-3', 400]]),
      },
    );

    expect(result.map((row) => row.ddd)).toEqual(['21', '11', 'SEM_DDD']);
    expect(result[0]).toMatchObject({ integratorsCount: 1, consumersCount: 5, licensesOn: 1, totalBilled: 400 });
    expect(result[1]).toMatchObject({ integratorsCount: 2, consumersCount: 5, licensesOn: 4, licensesOff: 1, totalBilled: 250 });
    expect(result[2]).toMatchObject({ integratorsCount: 1, consumersCount: 0, totalBilled: 0 });
  });

  it('retorna lista vazia quando não há organizações', () => {
    const empty = new Map<string, number>();
    expect(
      aggregateSupportRegions([], {
        consumersByOrg: empty,
        licensesOnByOrg: empty,
        licensesOffByOrg: empty,
        billedByOrg: empty,
      }),
    ).toEqual([]);
  });
});
