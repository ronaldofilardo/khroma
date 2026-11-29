import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as fixtures from './actions-test-fixtures';
import { ValidationError } from '@/server/errors';
import { createDelinquencyPolicy } from '@/modules/catalog/server/delinquency-policy-service';
import { createDelinquencyPolicyAction } from './actions/policy-actions';

beforeEach(fixtures.resetActionMocks);

describe('createDelinquencyPolicyAction (parte 2)', () => {
  it('propaga validação de dias com fieldErrors', async () => {
    vi.mocked(createDelinquencyPolicy).mockRejectedValueOnce(
      new ValidationError('Dados inválidos para política de inadimplência.', {
        blockAfterDays: ['Informe um número inteiro de dias.'],
      }),
    );
    const formData = fixtures.buildForm({
      blockAfterDays: 'abc',
      toleranceDays: '2',
      validFrom: '2026-12-01',
    });

    const result = await createDelinquencyPolicyAction({ ok: false, message: '' }, formData);

    expect(result.ok).toBe(false);
    expect(result.fieldErrors).toEqual({ blockAfterDays: ['Informe um número inteiro de dias.'] });
    expect(result.values).toEqual({
      blockAfterDays: 'abc',
      toleranceDays: '2',
      validFrom: '2026-12-01',
    });
  });
});
