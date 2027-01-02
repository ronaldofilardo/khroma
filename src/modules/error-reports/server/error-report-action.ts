'use server';

import { headers } from 'next/headers';
import type { Prisma } from '@prisma/client';
import { createCorrelationId, logger, redactFields } from '@/lib/logger';
import { translateErrorMessage } from '@/lib/error-translator';
import { authenticateRequest } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { RateLimitedError, ValidationError } from '@/server/errors';
import { RATE_LIMITS } from '@/server/rate-limit';
import { consumePersistent } from '@/server/rate-limit-pg';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import {
  buildErrorReportPayload,
  errorReportInputSchema,
} from '@/modules/error-reports/domain/error-report-rules';

type ErrorReportActionResult =
  | { readonly success: true; readonly correlationId: string }
  | { readonly success: false; readonly message: string };

/**
 * Enfileira reporte de erro do usuário em `outbox_events` (sem screenshot, Zero Imagem/LGPD).
 * Identidade vem exclusivamente da sessão do servidor (R-39).
 */
export async function submitErrorReportAction(
  rawInput: unknown,
): Promise<ErrorReportActionResult> {
  const correlationId = createCorrelationId();
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'session:read-own');
    const rate = await consumePersistent({
      ...RATE_LIMITS.sensitive,
      key: `error-report:user:${session.userId}`,
    });
    if (!rate.allowed) {
      throw new RateLimitedError(rate.retryAfterSeconds);
    }

    const parsed = errorReportInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0]?.message ?? 'Dados do reporte inválidos.',
      );
    }

    const requestHeaders = await headers();
    const rawPayload = buildErrorReportPayload(parsed.data, {
      organizationId: session.organizationId,
      userId: session.userId,
      role: session.role,
      userAgent: requestHeaders.get('user-agent'),
      correlationId,
      reportedAt: new Date().toISOString(),
    });
    const redacted = redactFields(rawPayload);
    const payload = JSON.parse(JSON.stringify(redacted)) as Prisma.InputJsonObject;

    await executeTenantTransaction(session, 'session:read-own', async (tx) => {
      await tx.outboxEvent.create({
        data: {
          eventType: 'USER_ERROR_REPORT',
          targetSystem: 'SUPPORT_QUEUE',
          payload,
          status: 'PENDING',
        },
      });
    });

    logger.warn('Reporte de erro enfileirado pelo usuário.', {
      correlationId,
      route: redacted['route'],
      userId: session.userId,
    });
    return { success: true, correlationId };
  } catch (error) {
    logger.error('Falha ao registrar reporte de erro.', {
      correlationId,
      error: error instanceof Error ? error.message : String(error),
    });
    return {
      success: false,
      message: translateErrorMessage(error),
    };
  }
}
