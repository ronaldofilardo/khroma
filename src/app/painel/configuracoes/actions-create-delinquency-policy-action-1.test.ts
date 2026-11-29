import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as fixtures from './actions-test-fixtures';
import { revalidatePath } from 'next/cache';
import { createDelinquencyPolicy } from '@/modules/catalog/server/delinquency-policy-service';
import { createDelinquencyPolicyAction } from './actions/policy-actions';

beforeEach(fixtures.resetActionMocks);

describe('createDelinquencyPolicyAction (parte 1)', () => {
  it('passa dias e vigência ao serviço', async () => {
    const formData = fixtures.buildForm({
      blockAfterDays: '5',
      toleranceDays: '2',
      validFrom: '2026-12-01',
    });

    const result = await createDelinquencyPolicyAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createDelinquencyPolicy)).toHaveBeenCalledWith(fixtures.SESSION, {
      blockAfterDays: '5',
      toleranceDays: '2',
      validFrom: '2026-12-01',
    });
    expect(result).toEqual({ ok: true, message: 'Política de inadimplência versionada com sucesso.' });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });
});
