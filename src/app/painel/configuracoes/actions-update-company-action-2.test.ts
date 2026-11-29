import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as fixtures from './actions-test-fixtures';
import { ValidationError } from '@/server/errors';
import { updateCompany } from '@/modules/catalog/server/company-update-service';
import { updateCompanyAction } from './actions/company-actions';

beforeEach(fixtures.resetActionMocks);

describe('updateCompanyAction (parte 2)', () => {
  it('propaga a recusa de substituição de fornecedor', async () => {
    vi.mocked(updateCompany).mockRejectedValueOnce(
      new ValidationError(
        'O produto Software Alpha já possui a empresa Fornecedor Antigo SA como fornecedora vigente.',
        { confirmReplacement: ['Confirmação de substituição obrigatória.'] },
      ),
    );
    const formData = fixtures.buildForm({
      companyId: '22222222-2222-4222-8222-222222222222',
      name: 'Empresa Renomeada',
    });

    const result = await updateCompanyAction({ ok: false, message: '' }, formData);

    expect(result.ok).toBe(false);
    expect(result.fieldErrors).toEqual({ confirmReplacement: ['Confirmação de substituição obrigatória.'] });
    expect(result.values).toEqual({
      companyId: '22222222-2222-4222-8222-222222222222',
      name: 'Empresa Renomeada',
    });
  });
});
