import { describe, expect, it } from 'vitest';
import { buildRules, resolveCurrentLink } from './distribution-rule-builder';

type LinkArg = Parameters<typeof resolveCurrentLink>[0][number];
type RuleArg = Parameters<typeof buildRules>[0][number];

describe('distribution-rule-builder', () => {
  it('resolveCurrentLink retorna o vínculo mais recente vigente na data', () => {
    const links = [
      { productId: 'p-1', companyId: 'c-1', validFrom: new Date('2026-01-01'), validTo: null },
      { productId: 'p-1', companyId: 'c-2', validFrom: new Date('2026-06-01'), validTo: null },
      { productId: 'p-1', companyId: 'c-3', validFrom: new Date('2026-08-01'), validTo: new Date('2026-09-01') },
      { productId: 'p-2', companyId: 'c-4', validFrom: new Date('2026-01-01'), validTo: null },
    ] as unknown as LinkArg[];

    expect(resolveCurrentLink(links, 'p-1', new Date('2026-12-01'))?.companyId).toBe('c-2');
    expect(resolveCurrentLink(links, 'p-x', new Date('2026-12-01'))).toBeUndefined();
  });

  it('buildRules resolve label e companyId para FORNECEDOR e outros atores', () => {
    const rules = [
      { actor: 'FORNECEDOR', role: 'Fab', sharePercent: '20', shareAmount: '15.5', companyId: null, company: null },
      { actor: 'FORNECEDOR', role: 'Fab2', sharePercent: '10', shareAmount: null, companyId: 'c-9', company: { name: 'Fábrica 9' } },
      { actor: 'SUPORTE', role: 'Sup', sharePercent: '70', shareAmount: null, companyId: null, company: null },
    ] as unknown as RuleArg[];

    const currentLink = { productId: 'p-1', companyId: 'c-1' } as unknown as LinkArg;
    const built = buildRules(rules, currentLink, new Map([['c-1', 'Fábrica 1']]));
    expect(built[0]).toMatchObject({ companyId: 'c-1', label: 'Fábrica 1', shareAmount: 15.5 });
    expect(built[1]).toMatchObject({ companyId: 'c-9', label: 'Fábrica 9' });
    expect(built[2]).toMatchObject({ companyId: null, label: undefined });
  });
});
