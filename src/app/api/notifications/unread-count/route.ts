import { authenticateRequest } from '@/server/authenticate';
import { createCorrelationId } from '@/lib/logger';
import { successResponse, toHttpResponse } from '@/server/respond';
import { getNotificationCounts } from '@/modules/notifications/server/notification-read-service';

export async function GET(): Promise<Response> {
  const correlationId = createCorrelationId();
  try {
    const session = await authenticateRequest();
    const counts = await getNotificationCounts(session);
    return Response.json(successResponse(counts), {
      status: 200,
      headers: {
        'cache-control': 'no-store',
        'x-correlation-id': correlationId,
      },
    });
  } catch (thrown) {
    return toHttpResponse(thrown, correlationId);
  }
}
