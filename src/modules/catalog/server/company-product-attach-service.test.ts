import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';

const mocks = vi.hoisted(() => ({ replacePrev: vi.fn(), recordAudit: vi.fn() }));
vi.mock('@/server/audit', () => ({ recordAudit: mocks.recordAudit }));
vi.mock('./company-link-replacement-service', () => ({ replacePreviousCompanyLink: mocks.replacePrev }));

import { attachCompanyProductLink } from './company-product-attach-service';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('attachCompanyProductLink', () => {
  const tx = {
    productCompanyLink: { create: vi.fn() },
    licensePrice: { findFirst: vi.fn() },
    productParticipation: { findFirst: vi.fn(), update: vi.fn(), create: vi.fn() },
  } as unknown as TenantTransaction;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(tx.productCompanyLink.create).mockResolvedValue({ id: 'lnk-1' } as never);
    vi.mocked(tx.productParticipation.update).mockResolvedValue({} as never);
    vi.mocked(tx.productParticipation.create).mockResolvedValue({} as never);
  });

  it('retorna cedo quando productId não é informado', async () => {
    await attachCompanyProductLink(tx, session, 'comp-1', {});
    expect(tx.productCompanyLink.create).not.toHaveBeenCalled();
  });

  it('cria vínculo e atualiza participação existente do fornecedor', async () => {
    vi.mocked(tx.licensePrice.findFirst).mockResolvedValueOnce({ amount: 100 } as never);
    vi.mocked(tx.productParticipation.findFirst).mockResolvedValueOnce({ id: 'part-1' } as never);
    await attachCompanyProductLink(tx, session, 'comp-1', {
      productId: 'prod-1', repassAmount: 20, supplierShareAmount: 25,
    });
    expect(tx.productParticipation.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ sharePercent: 25 }) }),
    );
  });

  it('cria nova participação do fornecedor com percentual 0 quando não há preço vigente', async () => {
    vi.mocked(tx.licensePrice.findFirst).mockResolvedValueOnce(null);
    vi.mocked(tx.productParticipation.findFirst).mockResolvedValueOnce(null);
    await attachCompanyProductLink(tx, session, 'comp-1', {
      productId: 'prod-1', supplierShareAmount: 15,
    });
    expect(tx.productParticipation.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ sharePercent: 0 }) }),
    );
  });
});
