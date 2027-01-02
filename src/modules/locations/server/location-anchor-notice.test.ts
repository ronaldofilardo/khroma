import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  emitGpsAnchorPendingNoticeIfNeeded,
  GPS_ANCHOR_WARNING_MESSAGE,
} from './location-anchor-notice';

const emitMock = vi.hoisted(() => ({ emitNotificationInTx: vi.fn(async () => undefined) }));
vi.mock('@/modules/notifications/server/notification-emitter', () => emitMock);

describe('emitGpsAnchorPendingNoticeIfNeeded (Decisão 8A)', () => {
  it('emite AVISO e retorna warning quando check-in indoor ocorre sem âncora GPS', async () => {
    emitMock.emitNotificationInTx.mockClear();

    const result = await emitGpsAnchorPendingNoticeIfNeeded({} as TenantTransaction, {
      organizationId: 'org-1',
      consumerAccountId: 'acc-1',
      locationId: 'loc-1',
      locationName: 'Subsolo A',
      hasAnchorCoords: false,
      outcome: 'INTERNAL_QR_ONLY',
      actorId: 'user-1',
    });

    expect(result.gpsAnchorPending).toBe(true);
    expect(result.gpsAnchorWarning).toBe(GPS_ANCHOR_WARNING_MESSAGE);
    expect(emitMock.emitNotificationInTx).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        type: 'LOCATION_VALIDATION_DUE',
        dedupeKey: 'location:anchor-pending:loc-1',
      }),
    );
  });

  it('não emite aviso quando o local já possui âncora GPS', async () => {
    emitMock.emitNotificationInTx.mockClear();

    const result = await emitGpsAnchorPendingNoticeIfNeeded({} as TenantTransaction, {
      organizationId: 'org-1',
      consumerAccountId: 'acc-1',
      locationId: 'loc-1',
      locationName: 'Fachada',
      hasAnchorCoords: true,
      outcome: 'INTERNAL_QR_ONLY',
      actorId: 'user-1',
    });

    expect(result).toEqual({ gpsAnchorPending: false, gpsAnchorWarning: null });
    expect(emitMock.emitNotificationInTx).not.toHaveBeenCalled();
  });
});
