import { authenticateRequest } from '@/server/authenticate';
import { createCorrelationId } from '@/lib/logger';
import { successResponse, toHttpResponse } from '@/server/respond';
import { getNotificationCounts } from '@/modules/notifications/server/notification-read-service';

export async function GET(): Promise<Response> {
  const correlationId = createCorrelationId();
  const startedAt = performance.now();
  try {
    const authStartedAt = performance.now();
    const session = await authenticateRequest({ touchSession: false });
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
