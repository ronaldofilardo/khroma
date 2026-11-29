import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as fixtures from './actions-test-fixtures';
import { revalidatePath } from 'next/cache';
import { createProductLink } from '@/modules/catalog/server/product-link-create-service';
import { createProductLinkAction } from './actions/link-actions';

beforeEach(fixtures.resetActionMocks);

describe('createProductLinkAction', () => {
  it('passa repasse e vigência ao serviço', async () => {
    const formData = fixtures.buildForm({
      productId: '11111111-1111-4111-8111-111111111111',
      companyId: '22222222-2222-4222-8222-222222222222',
      repassAmount: '10,00',
      validFrom: '2026-12-01',
    });

    const result = await createProductLinkAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createProductLink)).toHaveBeenCalledWith(fixtures.SESSION, {
      productId: '11111111-1111-4111-8111-111111111111',
      companyId: '22222222-2222-4222-8222-222222222222',
      repassAmount: '10,00',
      validFrom: '2026-12-01',
    });
    expect(result).toEqual({ ok: true, message: 'Vínculo produto × empresa criado com sucesso.' });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });

  it('omite repasse quando o campo está ausente', async () => {
    const formData = fixtures.buildForm({
      productId: '11111111-1111-4111-8111-111111111111',
      companyId: '22222222-2222-4222-8222-222222222222',
      validFrom: '2026-12-01',
    });

    await createProductLinkAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createProductLink)).toHaveBeenCalledWith(
      fixtures.SESSION,
      expect.objectContaining({ repassAmount: undefined }),
    );
  });
});
