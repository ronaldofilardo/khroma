import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, ForbiddenError } from '@/server/errors';

const DOC_ID = '11111111-1111-4111-8111-111111111111';
const VER_ID = '22222222-2222-4222-8222-222222222222';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  findUnique: vi.fn(),
  updateMany: vi.fn(),
  auditCreate: vi.fn(),
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(async (_session, _perm, cb) =>
    cb({
      legalDocumentVersion: {
        create: mocks.create,
        findUnique: mocks.findUnique,
        updateMany: mocks.updateMany,
      },
      auditLog: { create: mocks.auditCreate },
    }),
  ),
}));

import { createLegalVersionDraft, publishLegalVersion } from './legal-version-service';

const supportSession: Session = {
  sessionId: 's1', userId: 'u-sup', email: 'sup@khroma.test', role: 'SUPORTE',
  scope: 'SUPORTE', organizationId: 'org-sup', expiresAt: new Date('2027-01-01T00:00:00Z'),
};
const integratorSession: Session = {
  ...supportSession, role: 'INTEGRADOR', scope: 'INTEGRADOR', organizationId: 'org-int',
};

beforeEach(() => vi.clearAllMocks());

describe('legal-version-service', () => {
  it('bloqueia não-SUPORTE', async () => {
    await expect(publishLegalVersion(integratorSession, { versionId: VER_ID })).rejects.toThrow(ForbiddenError);
  });

  it('cria rascunho explicitamente como RASCUNHO e audita', async () => {
    mocks.create.mockResolvedValue({ id: VER_ID, documentId: DOC_ID, version: '2.0', status: 'RASCUNHO' });
    const created = await createLegalVersionDraft(supportSession, {
      documentId: DOC_ID, version: '2.0', content: 'Conteúdo jurídico válido com mais de 10 chars.',
    });
    expect(created.status).toBe('RASCUNHO');
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: 'RASCUNHO', createdBy: 'u-sup' }),
    }));
  });

  it('rebaixa VIGENTE anterior para SUBSTITUIDA antes de promover nova versão', async () => {
    mocks.findUnique.mockResolvedValue({ id: VER_ID, documentId: DOC_ID, version: '2.0', status: 'PENDENTE_VALIDACAO_JURIDICA' });
    mocks.updateMany.mockResolvedValue({ count: 1 });

    const res = await publishLegalVersion(supportSession, { versionId: VER_ID });
    expect(res).toEqual({ id: VER_ID, status: 'VIGENTE' });
    expect(mocks.updateMany).toHaveBeenNthCalledWith(1, {
      where: { documentId: DOC_ID, status: 'VIGENTE' },
      data: { status: 'SUBSTITUIDA', updatedBy: 'u-sup' },
    });
    expect(mocks.updateMany).toHaveBeenNthCalledWith(2, {
      where: { id: VER_ID, status: 'PENDENTE_VALIDACAO_JURIDICA' },
      data: expect.objectContaining({ status: 'VIGENTE', publishedBy: 'u-sup' }),
    });
  });

  it('rejeita publicação direta de RASCUNHO com ConflictError', async () => {
    mocks.findUnique.mockResolvedValue({ id: VER_ID, documentId: DOC_ID, version: '2.0', status: 'RASCUNHO' });
    await expect(publishLegalVersion(supportSession, { versionId: VER_ID })).rejects.toThrow(ConflictError);
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
});
