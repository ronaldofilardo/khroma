import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError } from '@/server/errors';

const LINK_ID = '11111111-1111-4111-8111-111111111111';
const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  findUnique: vi.fn(),
  updateMany: vi.fn(),
  auditCreate: vi.fn(),
}));

vi.mock('@/lib/encrypt', () => ({
  normalizeDocument: (doc: string) => doc.replace(/\D/g, ''),
  encryptField: (doc: string) => `enc:${doc}`,
  hashDocument: (doc: string) => `hash:${doc}`,
  decryptField: (doc: string) => doc.replace('enc:', ''),
}));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(async (_session, _perm, cb) =>
    cb({
      guardianLink: { create: mocks.create, findUnique: mocks.findUnique, updateMany: mocks.updateMany },
      auditLog: { create: mocks.auditCreate },
    }),
  ),
}));

import { createGuardianLink, revokeGuardianLink, verifyGuardianLink } from './guardian-link-service';

const supportSession: Session = {
  sessionId: 's1', userId: 'u-sup', email: 'sup@khroma.test', role: 'SUPORTE',
  scope: 'SUPORTE', organizationId: 'org-sup', expiresAt: new Date('2027-01-01T00:00:00Z'),
};

beforeEach(() => vi.clearAllMocks());

describe('guardian-link-service', () => {
  it('normaliza, criptografa e gera hash ao criar vínculo sem PII no AuditLog', async () => {
    mocks.create.mockResolvedValue({ id: LINK_ID, relation: 'PAI', active: true, verifiedAt: null });
    await createGuardianLink(supportSession, {
      minorFullName: 'Menor Teste',
      minorDocument: '123.456.789-01',
      guardianFullName: 'Responsável Teste',
      guardianDocument: '987.654.321-00',
      relation: 'PAI',
    });
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        minorDocumentEncrypted: 'enc:12345678901',
        minorDocumentHash: 'hash:12345678901',
        guardianDocumentEncrypted: 'enc:98765432100',
        guardianDocumentHash: 'hash:98765432100',
        verifiedAt: null,
        active: true,
      }),
    }));
    expect(JSON.stringify(mocks.auditCreate.mock.calls)).not.toContain('12345678901');
  });

  it('verifica vínculo pendente e revoga vínculo ativo atomicamente', async () => {
    mocks.findUnique.mockResolvedValue({ id: LINK_ID, active: true, verifiedAt: null });
    mocks.updateMany.mockResolvedValue({ count: 1 });
    await verifyGuardianLink(supportSession, { linkId: LINK_ID });
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: LINK_ID, active: true, verifiedAt: null },
      data: expect.objectContaining({ verifiedAt: expect.any(Date), updatedBy: 'u-sup' }),
    });

    await revokeGuardianLink(supportSession, { linkId: LINK_ID });
    expect(mocks.updateMany).toHaveBeenLastCalledWith({
      where: { id: LINK_ID, active: true },
      data: { active: false, updatedBy: 'u-sup' },
    });
  });

  it('lança ConflictError ao tentar verificar vínculo revogado', async () => {
    mocks.findUnique.mockResolvedValue({ id: LINK_ID, active: false, verifiedAt: null });
    await expect(verifyGuardianLink(supportSession, { linkId: LINK_ID })).rejects.toThrow(ConflictError);
  });
});
