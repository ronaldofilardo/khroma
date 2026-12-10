import { describe, expect, it } from 'vitest';
import { buildChargeLines, toPrismaChargeItemCreates } from './charge-lines-builder';

describe('charge-lines-builder', () => {
  it('mantém linha unitária com contractItemId quando há apenas 1 ativo por produto', () => {
    const result = buildChargeLines({
      organizationId: 'org-1',
      items: [{ id: 'ci-1', productId: 'prod-1', description: 'Licença Cloud' }],
      prices: [50],
      factor: 1,
      fee: 2,
    });

    expect(result.total).toBe(52);
    expect(result.lines).toHaveLength(2);
    expect(result.lines[0]).toEqual({
      type: 'SERVICO',
      organizationId: 'org-1',
      contractItemId: 'ci-1',
      productId: 'prod-1',
      description: 'Licença Cloud',
      quantity: 1,
      amount: 50,
      linkedContractItemIds: ['ci-1'],
    });
  });

  it('aglutina múltiplos ativos do mesmo produto em 1 ChargeItem com quantity e vínculos', () => {
    const result = buildChargeLines({
      organizationId: 'org-1',
      items: [
        { id: 'ci-1', productId: 'prod-cam', description: 'Licença Câmera #1' },
        { id: 'ci-2', productId: 'prod-cam', description: 'Licença Câmera #2' },
        { id: 'ci-3', productId: 'prod-crm', description: 'CRM App' },
      ],
      prices: [25, 25, 10],
      factor: 1,
      fee: 2,
    });

    expect(result.total).toBe(62);
    expect(result.lines).toHaveLength(3);
    expect(result.lines[0]).toEqual({
      type: 'SERVICO',
      organizationId: 'org-1',
      contractItemId: null,
      productId: 'prod-cam',
      description: 'Licença Câmera — 2 un.',
      quantity: 2,
      amount: 50,
      linkedContractItemIds: ['ci-1', 'ci-2'],
    });
    expect(result.lines[1]?.contractItemId).toBe('ci-3');
    expect(result.lines[2]?.type).toBe('FEE');
  });

  it('serializa contractItemLinks no formato nested create do Prisma', () => {
    const { lines } = buildChargeLines({
      organizationId: 'org-1',
      items: [
        { id: 'ci-1', productId: 'prod-cam', description: 'Licença Câmera #1' },
        { id: 'ci-2', productId: 'prod-cam', description: 'Licença Câmera #2' },
      ],
      prices: [20, 20],
      factor: 1,
      fee: 0,
    });

    const prismaRows = toPrismaChargeItemCreates(lines);
    expect(prismaRows[0]?.contractItemLinks).toEqual({
      create: [
        { organizationId: 'org-1', contractItemId: 'ci-1' },
        { organizationId: 'org-1', contractItemId: 'ci-2' },
      ],
    });
  });
});
