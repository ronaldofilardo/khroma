import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './catalog-test-harness';
import { buildSession, PRODUCT_ID, productRecord } from './catalog-test-data';
import { archiveProduct, setProductActive } from './product-lifecycle-service';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  vi.clearAllMocks();
});

describe('product lifecycle (inativar/ativar e deletar)', () => {
  it('inativa e reativa produto com auditoria e exige config:product:manage', async () => {
    harness.tx.product.findFirst.mockResolvedValueOnce({ ...productRecord, active: true });
    harness.tx.product.update.mockResolvedValueOnce({ ...productRecord, active: false });

    const deactivated = await setProductActive(buildSession('SUPORTE'), {
      productId: PRODUCT_ID,
      active: false,
    });

    expect(deactivated.active).toBe(false);
    expect(harness.permissions).toEqual(['config:product:manage']);
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'DEACTIVATE_PRODUCT' }),
      }),
    );

    await expect(
      setProductActive(buildSession('GESTOR'), { productId: PRODUCT_ID, active: false }),
    ).rejects.toThrow();
  });

  it('bloqueia inativacao e exclusao da licenca automatica CRM-APP', async () => {
    harness.tx.product.findFirst
      .mockResolvedValueOnce({ ...productRecord, code: CRM_APP_SERVICE_CODE })
      .mockResolvedValueOnce({ ...productRecord, code: CRM_APP_SERVICE_CODE });

    await expect(
      setProductActive(buildSession('SUPORTE'), { productId: PRODUCT_ID, active: false }),
    ).rejects.toThrow('não pode ser inativada');

    await expect(
      archiveProduct(buildSession('SUPORTE'), {
        productId: PRODUCT_ID,
        confirmCode: CRM_APP_SERVICE_CODE,
      }),
    ).rejects.toThrow('não pode ser excluída');
  });

  it('exige codigo exato para deletar e bloqueia quando ha vinculos ativos', async () => {
    harness.tx.product.findFirst.mockResolvedValueOnce(productRecord);
    await expect(
      archiveProduct(buildSession('SUPORTE'), { productId: PRODUCT_ID, confirmCode: 'ERRADO' }),
    ).rejects.toThrow('código digitado não corresponde');

    harness.tx.product.findFirst.mockResolvedValueOnce(productRecord);
    harness.tx.contractItem.count.mockResolvedValueOnce(1);
    await expect(
      archiveProduct(buildSession('SUPORTE'), { productId: PRODUCT_ID, confirmCode: 'soft-1' }),
    ).rejects.toThrow('possui vínculos ativos');
  });

  it('aplica soft delete (R-33) quando nao ha vinculos ativos', async () => {
    harness.tx.product.findFirst.mockResolvedValueOnce(productRecord);
    harness.tx.product.update.mockResolvedValueOnce({
      ...productRecord,
      active: false,
      deletedAt: new Date('2026-12-09T12:00:00.000Z'),
    });

    const archived = await archiveProduct(buildSession('SUPORTE'), {
      productId: PRODUCT_ID,
      confirmCode: 'SOFT-1',
    });

    expect(archived.active).toBe(false);
    expect(harness.tx.product.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ active: false, deletedAt: expect.any(Date) }),
      }),
    );
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'ARCHIVE_PRODUCT' }),
      }),
    );
  });
});
