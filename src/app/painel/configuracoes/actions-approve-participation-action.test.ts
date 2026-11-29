import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as fixtures from './actions-test-fixtures';
import { revalidatePath } from 'next/cache';
import { AppError } from '@/server/errors';
import { approveParticipation } from '@/modules/catalog/server/participation-approval-service';
import { approveParticipationAction } from './actions/participation-actions';

beforeEach(fixtures.resetActionMocks);

describe('approveParticipationAction', () => {
  it('aprova a regra informando o identificador como texto', async () => {
    const formData = fixtures.buildForm({
      participationId: '44444444-4444-4444-8444-444444444444',
    });

    const result = await approveParticipationAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(approveParticipation)).toHaveBeenCalledWith(
      fixtures.SESSION,
      '44444444-4444-4444-8444-444444444444',
    );
    expect(result).toEqual({
      ok: true,
      message: 'Participação aprovada e já utilizável na divisão de receita.',
    });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });

  it('devolve a falha do serviço preservando o formulário', async () => {
    vi.mocked(approveParticipation).mockRejectedValueOnce(
      new AppError('CONFLICT', 409, 'Participação já está aprovada.'),
    );
    const formData = fixtures.buildForm({
      participationId: '44444444-4444-4444-8444-444444444444',
    });

    const result = await approveParticipationAction({ ok: false, message: '' }, formData);

    expect(result).toEqual({
      ok: false,
      message: 'Participação já está aprovada.',
      values: { participationId: '44444444-4444-4444-8444-444444444444' },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
