import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PARTICIPATION_ID, buildSession } from './catalog-test-data';
import { approveParticipation } from './participation-approval-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('approveParticipation (Participações)', () => {
  it('aprova regra em RASCUNHO e audita a transição', async () => {
    harness.tx.productParticipation.findUnique.mockResolvedValue({
      id: PARTICIPATION_ID,
      status: 'RASCUNHO',
      sharePercent: 10,
    });
    harness.tx.productParticipation.update.mockResolvedValue({
      id: PARTICIPATION_ID,
      status: 'APROVADA',
      sharePercent: 10,
    });

    const result = await approveParticipation(buildSession(), PARTICIPATION_ID);

    expect(result.status).toBe('APROVADA');
    expect(harness.tx.productParticipation.update).toHaveBeenCalledWith({
      where: { id: PARTICIPATION_ID },
      data: { status: 'APROVADA' },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'APPROVE_PARTICIPATION',
        before: expect.objectContaining({ status: 'RASCUNHO' }),
        after: expect.objectContaining({ status: 'APROVADA' }),
      }),
    });
  });

  it('recusa identificador fora do formato UUID', async () => {
    await expect(approveParticipation(buildSession(), 'x')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Participação não encontrada.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa participação inexistente', async () => {
    harness.tx.productParticipation.findUnique.mockResolvedValue(null);

    await expect(
      approveParticipation(buildSession(), PARTICIPATION_ID),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Participação não encontrada.' });
  });

  it('recusa aprovação repetida', async () => {
    harness.tx.productParticipation.findUnique.mockResolvedValue({
      id: PARTICIPATION_ID,
      status: 'APROVADA',
      sharePercent: 10,
    });

    await expect(approveParticipation(buildSession(), PARTICIPATION_ID)).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Participação já está aprovada.',
    });
  });

  it('recusa papel sem config:participation:manage', async () => {
    await expect(
      approveParticipation(buildSession('COORDENADOR'), PARTICIPATION_ID),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});
