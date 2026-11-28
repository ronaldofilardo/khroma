import { randomUUID } from 'node:crypto';

/**
 * Logger JSON com correlation_id (R-44, R-08, SB-20).
 * Proibido registrar senha, hash, token, cookie, cartão ou documento completo.
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

type LogFields = Record<string, unknown>;

const SENSITIVE_KEYS = [
  'password',
  'passwordhash',
  'password_hash',
  'token',
  'tokenhash',
  'token_hash',
  'authorization',
  'cookie',
  'secret',
  'mfasecret',
  'mfa_secret',
  'document',
  'cpf',
  'cnpj',
  'cardnumber',
];

export function createCorrelationId(): string {
  return randomUUID();
}

function redact(fields: LogFields): LogFields {
  const clean: LogFields = {};
  for (const [key, value] of Object.entries(fields)) {
    const normalized = key.toLowerCase().replace(/[^a-z_]/g, '');
    clean[key] = SENSITIVE_KEYS.includes(normalized) ? '[REDACTED]' : value;
  }
  return clean;
}

function emit(level: LogLevel, message: string, fields: LogFields): void {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    correlationId: fields['correlationId'] ?? createCorrelationId(),
    ...redact(fields),
  };
  const line = JSON.stringify(entry);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.info(line);
}

export const logger = {
  debug(message: string, fields: LogFields = {}): void {
    if (process.env.NODE_ENV !== 'production') emit('debug', message, fields);
  },
  // eslint-disable-next-line id-denylist -- 'info' é o nome canônico do método de log
  info(message: string, fields: LogFields = {}): void {
    emit('info', message, fields);
  },
  warn(message: string, fields: LogFields = {}): void {
    emit('warn', message, fields);
  },
  error(message: string, fields: LogFields = {}): void {
    emit('error', message, fields);
  },
};
