import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as fixtures from './actions-test-fixtures';
import { revalidatePath } from 'next/cache';
import { endProductLink } from '@/modules/catalog/server/product-link-end-service';
import { endProductLinkAction } from './actions/link-actions';

beforeEach(fixtures.resetActionMocks);

describe('endProductLinkAction', () => {
  it('encerra o vínculo com a data informada', async () => {
    const formData = fixtures.buildForm({
      linkId: '33333333-3333-4333-8333-333333333333',
      validTo: '2026-12-01',
    });

    const result = await endProductLinkAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(endProductLink)).toHaveBeenCalledWith(fixtures.SESSION, {
      linkId: '33333333-3333-4333-8333-333333333333',
      validTo: '2026-12-01',
    });
    expect(result).toEqual({ ok: true, message: 'Vínculo com a empresa (Fornecedor) encerrado com sucesso.' });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });

  it('omite a data final quando o campo está ausente', async () => {
    const formData = fixtures.buildForm({ linkId: '33333333-3333-4333-8333-333333333333' });

    await endProductLinkAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(endProductLink)).toHaveBeenCalledWith(
      fixtures.SESSION,
      expect.objectContaining({ validTo: undefined }),
    );
  });
});
