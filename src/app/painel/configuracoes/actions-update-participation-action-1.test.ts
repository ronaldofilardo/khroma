import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as fixtures from './actions-test-fixtures';
import { revalidatePath } from 'next/cache';
import { updateParticipation } from '@/modules/catalog/server/participation-update-service';
import { updateParticipationAction } from './actions/participation-actions';

beforeEach(fixtures.resetActionMocks);

describe('updateParticipationAction (parte 1)', () => {
  it('passa apenas os campos preenchidos', async () => {
    const formData = fixtures.buildForm({
      participationId: '44444444-4444-4444-8444-444444444444',
      role: 'Fornecedor Revisado',
    });

    const result = await updateParticipationAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(updateParticipation)).toHaveBeenCalledWith(fixtures.SESSION, {
      participationId: '44444444-4444-4444-8444-444444444444',
      shareAmount: undefined,
      sharePercent: undefined,
      role: 'Fornecedor Revisado',
    });
    expect(result).toEqual({ ok: true, message: 'Regra de participação atualizada com sucesso.' });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });
});
