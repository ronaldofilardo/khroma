import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { assignLead, updateLeadStatus } from './lead-assignment-service';

const LEAD_ID = '11111111-1111-4111-8111-111111111111';
const ORG_ID = '22222222-2222-4222-8222-222222222222';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    lead: { findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    leadEvent: { create: vi.fn() },
    organization: { findUnique: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('./lead-notification-hooks', () => ({
  notifyLeadAssigned: vi.fn(),
  resolveLeadNotifications: vi.fn(),
}));

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'sup-org',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

describe('lead-assignment-service', () => {
  it('assignLead trata ausente, terminal, parceiro inválido e atribuição válida', async () => {
    mockTx.lead.findUnique.mockResolvedValueOnce(null);
    await expect(assignLead(SUPORTE, { leadId: LEAD_ID, assignedOrgId: ORG_ID })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.lead.findUnique.mockResolvedValueOnce({ id: LEAD_ID, status: 'CONVERTED' });
    await expect(assignLead(SUPORTE, { leadId: LEAD_ID, assignedOrgId: ORG_ID })).rejects.toMatchObject({ code: 'CONFLICT' });

    mockTx.lead.findUnique.mockResolvedValueOnce({ id: LEAD_ID, status: 'NEW', name: 'Ana', assignedOrgId: null });
    mockTx.organization.findUnique.mockResolvedValueOnce(null);
    await expect(assignLead(SUPORTE, { leadId: LEAD_ID, assignedOrgId: ORG_ID })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    mockTx.lead.findUnique.mockResolvedValueOnce({ id: LEAD_ID, status: 'NEW', name: 'Ana', assignedOrgId: null });
    mockTx.organization.findUnique.mockResolvedValueOnce({ id: ORG_ID, name: 'Gestor', kind: 'PARCEIRA', deletedAt: null, users: [{ id: 'g-1' }] });
    mockTx.lead.updateMany.mockResolvedValueOnce({ count: 1 });
    expect((await assignLead(SUPORTE, { leadId: LEAD_ID, assignedOrgId: ORG_ID, reason: 'DDD' })).assignedOrgId).toBe(ORG_ID);
  });

  it('updateLeadStatus trata ausente, terminal, sem permissão e sucesso', async () => {
    mockTx.lead.findUnique.mockResolvedValueOnce(null);
    await expect(updateLeadStatus(SUPORTE, { leadId: LEAD_ID, status: 'CONVERTED' })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.lead.findUnique.mockResolvedValueOnce({ id: LEAD_ID, status: 'DISCARDED' });
    await expect(updateLeadStatus(SUPORTE, { leadId: LEAD_ID, status: 'CONVERTED' })).rejects.toMatchObject({ code: 'CONFLICT' });

    mockTx.lead.findUnique.mockResolvedValueOnce({ id: LEAD_ID, status: 'ASSIGNED', assignedOrgId: 'other-org' });
    await expect(updateLeadStatus({ ...SUPORTE, role: 'INTEGRADOR', scope: 'INTEGRADOR', organizationId: ORG_ID }, { leadId: LEAD_ID, status: 'CONVERTED' })).rejects.toMatchObject({ code: 'FORBIDDEN' });

    mockTx.lead.findUnique.mockResolvedValueOnce({ id: LEAD_ID, status: 'ASSIGNED', assignedOrgId: ORG_ID });
    mockTx.lead.update.mockResolvedValueOnce({ id: LEAD_ID, status: 'CONVERTED' });
    expect((await updateLeadStatus(SUPORTE, { leadId: LEAD_ID, status: 'CONVERTED', details: 'OK' })).status).toBe('CONVERTED');
  });

  it('bloqueia GESTOR ao converter lead e permite descartar na própria fila', async () => {
    const gestor: Session = { ...SUPORTE, role: 'GESTOR', scope: 'GESTOR', organizationId: ORG_ID };
    await expect(updateLeadStatus(gestor, { leadId: LEAD_ID, status: 'CONVERTED' })).rejects.toMatchObject({ code: 'FORBIDDEN' });

    mockTx.lead.findUnique.mockResolvedValueOnce({ id: LEAD_ID, status: 'ASSIGNED', assignedOrgId: ORG_ID });
    mockTx.lead.update.mockResolvedValueOnce({ id: LEAD_ID, status: 'DISCARDED' });
    expect((await updateLeadStatus(gestor, { leadId: LEAD_ID, status: 'DISCARDED' })).status).toBe('DISCARDED');
  });
});
