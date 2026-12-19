import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from '@/modules/billing/server/billing-test-harness';
import { buildSession } from '@/modules/billing/server/billing-test-data';
import { acceptLegalDocuments, listPendingAcceptances } from './acceptance-service';
import { listAcceptanceReport } from './acceptance-report-service';

const TERMS_ID = 'aaaaaaaa-1111-4111-8111-111111111111';
const PRIVACY_ID = 'bbbbbbbb-2222-4222-8222-222222222222';
const currentVersions = [
  { id: TERMS_ID, version: '2.0', content: 'Termos', document: { type: 'TERMOS_DE_USO', title: 'Termos de uso' } },
  { id: PRIVACY_ID, version: '1.0', content: 'Política', document: { type: 'POLITICA_PRIVACIDADE', title: 'Política' } },
];

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  harness.tx.organization.findUnique.mockResolvedValue({ managerId: null });
  vi.clearAllMocks();
});

describe('listPendingAcceptances', () => {
  it('lista as versões vigentes que o integrador ainda não aceitou', async () => {
    harness.tx.legalDocumentVersion.findMany.mockResolvedValue(currentVersions);
    harness.tx.acceptance.findMany.mockResolvedValue([{ versionId: TERMS_ID }]);

    const pending = await listPendingAcceptances(buildSession('INTEGRADOR'));

    expect(pending.map((version) => version.id)).toEqual([PRIVACY_ID]);
    expect(harness.permissions).toEqual(['compliance:accept']);
  });

  it('não pede aceite ao ESTOQUISTA', async () => {
    expect(await listPendingAcceptances(buildSession('ESTOQUISTA'))).toEqual([]);
    expect(harness.tx.legalDocumentVersion.findMany).not.toHaveBeenCalled();
  });

  it('retorna vazio sem buscar content quando todas as versões vigentes já foram aceitas', async () => {
    harness.tx.legalDocumentVersion.findMany.mockResolvedValue([{ id: TERMS_ID }, { id: PRIVACY_ID }]);
    harness.tx.acceptance.findMany.mockResolvedValue([{ versionId: TERMS_ID }, { versionId: PRIVACY_ID }]);

    expect(await listPendingAcceptances(buildSession('GESTOR'))).toEqual([]);
    expect(harness.tx.legalDocumentVersion.findMany).toHaveBeenCalledTimes(1);
    expect(harness.tx.legalDocumentVersion.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ select: { id: true } }),
    );
  });
});

describe('acceptLegalDocuments', () => {
  it('grava o aceite das versões pendentes com IP e navegador, e audita', async () => {
    harness.tx.legalDocumentVersion.findMany.mockResolvedValue(currentVersions);
    harness.tx.acceptance.findMany.mockResolvedValue([]);

    const result = await acceptLegalDocuments(buildSession('GESTOR'), {
      versionIds: [TERMS_ID, PRIVACY_ID],
      ipAddress: '189.1.1.1',
      userAgent: 'Chrome',
    });

    expect(result).toEqual({ accepted: 2 });
    expect(harness.tx.acceptance.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ versionId: TERMS_ID, userId: 'actor-1', subjectEmail: 'teste@khroma.app', ipAddress: '189.1.1.1', userAgent: 'Chrome' }),
        expect.objectContaining({ versionId: PRIVACY_ID, userId: 'actor-1' }),
      ],
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'ACCEPT_LEGAL_DOCUMENTS' }),
    });
  });

  it('recusa aceite que não confirma uma versão atualizada', async () => {
    harness.tx.legalDocumentVersion.findMany.mockResolvedValue(currentVersions);
    harness.tx.acceptance.findMany.mockResolvedValue([]);

    await expect(
      acceptLegalDocuments(buildSession('GESTOR'), { versionIds: [TERMS_ID] }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(harness.tx.acceptance.createMany).not.toHaveBeenCalled();
  });
});

describe('listAcceptanceReport', () => {
  it('mostra as pendências de cada perfil ativo com aceite', async () => {
    harness.tx.legalDocumentVersion.findMany.mockResolvedValue(currentVersions);
    harness.tx.user.findMany.mockResolvedValue([
      {
        id: 'user-a',
        fullName: 'Ana',
        email: 'ana@x.app',
        role: 'GESTOR',
        organization: { name: 'Gestor Sul', managerId: null },
      },
    ]);
    harness.tx.acceptance.findMany.mockResolvedValue([{ userId: 'user-a', versionId: TERMS_ID }]);

    const rows = await listAcceptanceReport(buildSession('SUPORTE'));

    expect(rows).toEqual([
      {
        userId: 'user-a',
        fullName: 'Ana',
        email: 'ana@x.app',
        role: 'GESTOR',
        organizationName: 'Gestor Sul',
        pendingTypes: ['POLITICA_PRIVACIDADE'],
      },
    ]);
  });

  it('recusa o relatório ao gestor', async () => {
    await expect(listAcceptanceReport(buildSession('GESTOR'))).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
