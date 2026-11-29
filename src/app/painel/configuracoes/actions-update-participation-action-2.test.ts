import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as fixtures from './actions-test-fixtures';
import { updateParticipation } from '@/modules/catalog/server/participation-update-service';
import { updateParticipationAction } from './actions/participation-actions';

beforeEach(fixtures.resetActionMocks);

describe('updateParticipationAction (parte 2)', () => {
  it('repasse em R$ vazio vira undefined', async () => {
    const formData = fixtures.buildForm({
      participationId: '44444444-4444-4444-8444-444444444444',
      shareAmount: '',
      sharePercent: '10',
    });

    await updateParticipationAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(updateParticipation)).toHaveBeenCalledWith(
      fixtures.SESSION,
      expect.objectContaining({ shareAmount: undefined, sharePercent: '10' }),
    );
  });
});
