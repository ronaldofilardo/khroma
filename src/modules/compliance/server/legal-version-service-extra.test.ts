import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';

const mockTx = {
  legalDocumentVersion: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
};

const mocks = vi.hoisted(() => ({
  recordAudit: vi.fn(),
  isUnique: vi.fn(() => false),
}));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/audit', () => ({ recordAudit: mocks.recordAudit }));
vi.mock('@/server/persistence-errors', () => ({ isUniqueConstraintError: mocks.isUnique }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));

import {
  createLegalVersionDraft,
  publishLegalVersion,
  returnLegalVersionToDraft,
  submitLegalVersionForReview,
} from './legal-version-service';

const docId = '11111111-1111-4111-8111-111111111111';
const verId = '22222222-2222-4222-8222-222222222222';
const supportSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('legal-version-service extra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('bloqueia não-SUPORTE e valida payload de rascunho/versão', async () => {
    await expect(
      createLegalVersionDraft({ ...supportSession, role: 'GESTOR' }, {}),
    ).rejects.toThrow(ForbiddenError);

    await expect(
      createLegalVersionDraft(supportSession, { documentId: 'bad', version: '', content: 'curto' }),
    ).rejects.toThrow(ValidationError);

    await expect(submitLegalVersionForReview(supportSession, { versionId: 'bad' })).rejects.toThrow(ValidationError);
  });

  it('trata conflito de unicidade e erro inesperado ao criar rascunho', async () => {
    mocks.isUnique.mockReturnValueOnce(true);
    mockTx.legalDocumentVersion.create.mockRejectedValueOnce(new Error('dup'));
    await expect(
      createLegalVersionDraft(supportSession, { documentId: docId, version: '1.0', content: 'Texto juridico valido.' }),
    ).rejects.toThrow(ConflictError);

    mockTx.legalDocumentVersion.create.mockRejectedValueOnce(new Error('db down'));
    await expect(
      createLegalVersionDraft(supportSession, { documentId: docId, version: '1.0', content: 'Texto juridico valido.' }),
    ).rejects.toThrow('db down');
  });

  it('cobre ausência, conflito concorrente e retorno para rascunho', async () => {
    mockTx.legalDocumentVersion.findUnique.mockResolvedValueOnce(null);
    await expect(publishLegalVersion(supportSession, { versionId: verId })).rejects.toThrow(NotFoundError);

    mockTx.legalDocumentVersion.findUnique.mockResolvedValueOnce({
      id: verId, documentId: docId, version: '1.0', status: 'PENDENTE_VALIDACAO_JURIDICA',
    });
    mockTx.legalDocumentVersion.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(returnLegalVersionToDraft(supportSession, { versionId: verId })).rejects.toThrow(ConflictError);
  });
});
