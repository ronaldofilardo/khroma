import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { buildSession } from './catalog-test-data';
import { listCatalog } from './catalog-read';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('listCatalog (Leitura)', () => {
  it('lê as seis coleções com permissão config:read', async () => {
    harness.tx.product.findMany.mockResolvedValue([]);
    harness.tx.responsibleCompany.findMany.mockResolvedValue([]);
    harness.tx.productCompanyLink.findMany.mockResolvedValue([]);
    harness.tx.licensePrice.findMany.mockResolvedValue([]);
    harness.tx.productParticipation.findMany.mockResolvedValue([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);
    harness.tx.comodatoPriceVersion.findMany.mockResolvedValue([]);

    const result = await listCatalog(buildSession());

    expect(result).toEqual({
      products: [],
      companies: [],
      links: [],
      prices: [],
      participations: [],
      policies: [],
      comodatoVersions: [],
    });
    expect(harness.permissions).toEqual(['config:read']);
  });

  it('filtra produtos excluídos na leitura (soft delete)', async () => {
    harness.tx.product.findMany.mockResolvedValue([]);
    harness.tx.responsibleCompany.findMany.mockResolvedValue([]);
    harness.tx.productCompanyLink.findMany.mockResolvedValue([]);
    harness.tx.licensePrice.findMany.mockResolvedValue([]);
    harness.tx.productParticipation.findMany.mockResolvedValue([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);
    harness.tx.comodatoPriceVersion.findMany.mockResolvedValue([]);

    await listCatalog(buildSession());

    expect(harness.tx.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { deletedAt: null } }),
    );
    expect(harness.tx.responsibleCompany.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { deletedAt: null } }),
    );
  });
});
