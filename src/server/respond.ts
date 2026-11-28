import { AppError } from '@/server/errors';

/**
 * Envelope canônico de resposta (R-35, standards/api/response-format).
 * `success: true` com `data`; `success: false` com `error`.
 */

type ApiSuccess<T> = {
  success: true;
  data: T;
  message?: string;
};

type ApiFailure = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};


export function successResponse<T>(data: T, message?: string): ApiSuccess<T> {
  return message === undefined ? { success: true, data } : { success: true, data, message };
}

function failureResponse(error: AppError): ApiFailure {
  return {
    success: false,
    error: {
      code: error.code,
      message: error.message,
      ...(error.details === undefined ? {} : { details: error.details }),
    },
  };
}

/** Converte qualquer exceção em resposta HTTP com envelope. Nunca vaza stack. */
export function toHttpResponse(thrown: unknown, correlationId: string): Response {
  const error =
    thrown instanceof AppError
      ? thrown
      : new AppError('INTERNAL_SERVER_ERROR', 500, 'Erro interno. Informe o código de correlação.');

  return Response.json(failureResponse(error), {
    status: error.status,
    headers: {
      'x-correlation-id': correlationId,
      'cache-control': 'no-store',
    },
  });
}
