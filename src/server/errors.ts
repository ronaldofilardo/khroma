/**
 * Erros de aplicação com código semântico e status HTTP (R-35).
 * A borda traduz o erro em envelope. Nenhuma mensagem expõe dado interno.
 */

type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'RATE_LIMIT_UNAVAILABLE'
  | 'PAYLOAD_TOO_LARGE'
  | 'INTERNAL_SERVER_ERROR';

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: ErrorCode, status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    if (details !== undefined) this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super('VALIDATION_ERROR', 400, message, details);
    this.name = 'ValidationError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Sessão ausente ou inválida.') {
    super('UNAUTHORIZED', 401, message);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Permissão insuficiente.') {
    super('FORBIDDEN', 403, message);
    this.name = 'ForbiddenError';
  }
}

/**
 * Recurso alheio retorna 404 por política (docs/ste-dev.md §3.2).
 * Não revela a existência de registro de outro tenant.
 */
export class NotFoundError extends AppError {
  constructor(message = 'Recurso não encontrado.') {
    super('NOT_FOUND', 404, message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message = 'O registro foi modificado concorrentemente.') {
    super('CONFLICT', 409, message);
    this.name = 'ConflictError';
  }
}

export class RateLimitedError extends AppError {
  constructor(retryAfterSeconds: number) {
    super('RATE_LIMITED', 429, 'Muitas requisições. Tente novamente em instantes.', {
      retryAfterSeconds,
    });
    this.name = 'RateLimitedError';
  }
}

export class RateLimitUnavailableError extends AppError {
  constructor() {
    super('RATE_LIMIT_UNAVAILABLE', 503, 'Serviço temporariamente indisponível. Tente novamente.');
    this.name = 'RateLimitUnavailableError';
  }
}
