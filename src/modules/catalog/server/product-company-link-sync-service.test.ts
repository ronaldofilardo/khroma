import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { attachInitialLink, syncFullProductCompanyLink } from './product-company-link-sync-service';

const mockTx = {
  productCompanyLink: { findFirst: vi.fn(), update: vi.fn(), create: vi.fn() },
} as unknown as TenantTransaction;

describe('product-company-link-sync-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('ignora sync quando targetCompanyId é undefined', async () => {
    await syncFullProductCompanyLink(mockTx, 'prod-1', undefined);
    expect(mockTx.productCompanyLink.findFirst).not.toHaveBeenCalled();
  });

  it('encerra vínculo atual quando targetCompanyId é null', async () => {
    vi.mocked(mockTx.productCompanyLink.findFirst).mockResolvedValueOnce({ id: 'lnk-1' } as never);
    await syncFullProductCompanyLink(mockTx, 'prod-1', null);
    expect(mockTx.productCompanyLink.update).toHaveBeenCalledTimes(1);

    vi.mocked(mockTx.productCompanyLink.findFirst).mockResolvedValueOnce(null);
    await syncFullProductCompanyLink(mockTx, 'prod-1', null);
    expect(mockTx.productCompanyLink.update).toHaveBeenCalledTimes(1);
  });

  it('não recria quando empresa e repasse permanecem iguais', async () => {
    vi.mocked(mockTx.productCompanyLink.findFirst).mockResolvedValue({
      id: 'lnk-1', companyId: 'comp-1', repassAmount: 10,
    } as never);
    await syncFullProductCompanyLink(mockTx, 'prod-1', 'comp-1', 10);
    expect(mockTx.productCompanyLink.update).not.toHaveBeenCalled();
    expect(mockTx.productCompanyLink.create).not.toHaveBeenCalled();
  });

  it('fecha vínculo anterior e cria novo quando empresa ou repasse mudam', async () => {
    vi.mocked(mockTx.productCompanyLink.findFirst).mockResolvedValue({
      id: 'lnk-1', companyId: 'comp-1', repassAmount: 10,
    } as never);
    await syncFullProductCompanyLink(mockTx, 'prod-1', 'comp-2', 20);
    expect(mockTx.productCompanyLink.update).toHaveBeenCalledTimes(1);
    expect(mockTx.productCompanyLink.create).toHaveBeenCalledTimes(1);
  });

  it('anexa vínculo inicial apenas quando companyId é informado', async () => {
    await attachInitialLink(mockTx, 'prod-1', {});
    expect(mockTx.productCompanyLink.create).not.toHaveBeenCalled();

    await attachInitialLink(mockTx, 'prod-1', { companyId: 'comp-1' });
    expect(mockTx.productCompanyLink.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ productId: 'prod-1', companyId: 'comp-1', repassAmount: 0 }),
    });
  });
});
