import { authenticateRequest } from '@/server/authenticate';
import { createCorrelationId } from '@/lib/logger';
import { RateLimitedError } from '@/server/errors';
import { consumePersistent } from '@/server/rate-limit-pg';
import { successResponse, toHttpResponse } from '@/server/respond';
import { getNotificationCounts } from '@/modules/notifications/server/notification-read-service';

export async function GET(): Promise<Response> {
  const correlationId = createCorrelationId();
  const startedAt = performance.now();
  try {
    const authStartedAt = performance.now();
    const session = await authenticateRequest({ touchSession: false });
    const rate = await consumePersistent({
      key: `notifications:unread:${session.userId}`,
      limit: 120,
      windowMs: 60_000,
    });
    if (!rate.allowed) throw new RateLimitedError(rate.retryAfterSeconds);
    const authDuration = (performance.now() - authStartedAt).toFixed(1);
    const dbStartedAt = performance.now();
    const counts = await getNotificationCounts(session);
    const dbDuration = (performance.now() - dbStartedAt).toFixed(1);
    const totalDuration = (performance.now() - startedAt).toFixed(1);
    return Response.json(successResponse(counts), {
      status: 200,
      headers: {
        'cache-control': 'no-store',
        'x-correlation-id': correlationId,
        'server-timing': `auth;dur=${authDuration}, db;dur=${dbDuration}, total;dur=${totalDuration}`,
      },
    });
  } catch (thrown) {
    return toHttpResponse(thrown, correlationId);
  }
}
