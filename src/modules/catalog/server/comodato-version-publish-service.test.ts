import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PRODUCT_ID, buildSession } from './catalog-test-data';
import { publishComodatoVersion } from './comodato-version-publish-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('publishComodatoVersion', () => {
  it('recusa papel sem permissão config:license-price:manage', async () => {
    await expect(
      publishComodatoVersion(buildSession('INTEGRADOR'), {
        effectiveFrom: '2026-12-20T00:00:00.000Z',
        entries: [{ productId: PRODUCT_ID, price24: 100, price36: 80, price48: 60 }],
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa publicação quando nenhum valor foi alterado', async () => {
    harness.tx.product.findMany.mockResolvedValue([{ id: PRODUCT_ID }]);
    harness.tx.comodatoPriceVersion.findFirst.mockResolvedValue(null);
    harness.tx.comodatoPriceVersion.aggregate.mockResolvedValue({ _max: { version: null } });
    harness.tx.licensePrice.findMany.mockResolvedValue([
      { id: 'lp-24', productId: PRODUCT_ID, termMonths: 24, amount: 100 },
      { id: 'lp-36', productId: PRODUCT_ID, termMonths: 36, amount: 80 },
      { id: 'lp-48', productId: PRODUCT_ID, termMonths: 48, amount: 60 },
    ]);

    await expect(
      publishComodatoVersion(buildSession(), {
        effectiveFrom: '2026-12-20T00:00:00.000Z',
        entries: [{ productId: PRODUCT_ID, price24: 100, price36: 80, price48: 60 }],
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: expect.stringContaining('Nenhuma alteração') });
  });

  it('incrementa versão, fecha anterior, sincroniza licensePrices e registra auditoria', async () => {
    const effective = new Date('2026-12-20T00:00:00.000Z');
    harness.tx.product.findMany.mockResolvedValue([{ id: PRODUCT_ID }]);
    harness.tx.comodatoPriceVersion.findFirst.mockResolvedValue({
      id: 'ver-1',
      version: 1,
      effectiveFrom: new Date('2026-12-01T00:00:00.000Z'),
    });
    harness.tx.comodatoPriceVersion.aggregate.mockResolvedValue({ _max: { version: 1 } });
    harness.tx.licensePrice.findMany.mockResolvedValue([
      { id: 'lp-24', productId: PRODUCT_ID, termMonths: 24, amount: 100 },
    ]);
    harness.tx.licensePrice.findFirst.mockResolvedValueOnce({ id: 'lp-24', amount: 100 });
    harness.tx.licensePrice.findFirst.mockResolvedValueOnce(null);
    harness.tx.licensePrice.findFirst.mockResolvedValueOnce(null);
    harness.tx.comodatoPriceVersion.create.mockResolvedValue({
      id: 'ver-2',
      version: 2,
      effectiveFrom: effective,
    });

    const result = await publishComodatoVersion(buildSession(), {
      effectiveFrom: effective,
      notes: 'Reajuste Dez/2026',
      entries: [{ productId: PRODUCT_ID, price24: 110, price36: 85, price48: 65 }],
    });

    expect(result).toEqual({ id: 'ver-2', version: 2, effectiveFrom: effective, changedCount: 1 });
    expect(harness.tx.comodatoPriceVersion.update).toHaveBeenCalledWith({
      where: { id: 'ver-1' },
      data: { validTo: effective, updatedBy: expect.any(String) },
    });
    expect(harness.tx.licensePrice.update).toHaveBeenCalledWith({
      where: { id: 'lp-24' },
      data: { validTo: effective },
    });
    expect(harness.tx.licensePrice.create).toHaveBeenCalledTimes(3);
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'PUBLISH_COMODATO_PRICE_VERSION', entityType: 'ComodatoPriceVersion' }),
    });
  });
});
