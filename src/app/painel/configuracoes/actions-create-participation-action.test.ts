import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as fixtures from './actions-test-fixtures';
import { revalidatePath } from 'next/cache';
import { createParticipation } from '@/modules/catalog/server/participation-create-service';
import { createParticipationAction } from './actions/participation-actions';

beforeEach(fixtures.resetActionMocks);

describe('createParticipationAction', () => {
  it('cria regra como RASCUNHO com a mensagem de aprovação', async () => {
    const formData = fixtures.buildForm({
      productId: '11111111-1111-4111-8111-111111111111',
      actor: 'FORNECEDOR',
      role: 'Fornecedor Fornecedor',
      sharePercent: '10',
      validFrom: '2026-12-01',
    });

    const result = await createParticipationAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createParticipation)).toHaveBeenCalledWith(fixtures.SESSION, {
      productId: '11111111-1111-4111-8111-111111111111',
      actor: 'FORNECEDOR',
      role: 'Fornecedor Fornecedor',
      shareAmount: undefined,
      sharePercent: '10',
      validFrom: '2026-12-01',
    });
    expect(result).toEqual({
      ok: true,
      message: 'Participação criada como RASCUNHO. Aprove para usá-la na divisão.',
    });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });

  it('omite parcela em R$ quando o campo está vazio', async () => {
    const formData = fixtures.buildForm({
      productId: '11111111-1111-4111-8111-111111111111',
      actor: 'FORNECEDOR',
      role: 'Fornecedor Fornecedor',
      shareAmount: '',
      sharePercent: '10',
      validFrom: '2026-12-01',
    });

    await createParticipationAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createParticipation)).toHaveBeenCalledWith(
      fixtures.SESSION,
      expect.objectContaining({ shareAmount: undefined, sharePercent: '10' }),
    );
  });
});
