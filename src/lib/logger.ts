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

const MAX_REDACT_DEPTH = 5;

function redactValue(value: unknown, depth: number, seen: WeakSet<object>): unknown {
  if (value === null || typeof value !== 'object') return value;
  if (depth >= MAX_REDACT_DEPTH) return '[TRUNCATED]';
  if (seen.has(value)) return '[CIRCULAR]';
  seen.add(value);
  if (Array.isArray(value)) {
    return value.map((entry) => redactValue(entry, depth + 1, seen));
  }
  const clean: LogFields = {};
  for (const [key, entry] of Object.entries(value)) {
    const normalized = key.toLowerCase().replace(/[^a-z_]/g, '');
    clean[key] = SENSITIVE_KEYS.includes(normalized)
      ? '[REDACTED]'
      : redactValue(entry, depth + 1, seen);
  }
  return clean;
}

export function redactFields(fields: LogFields): LogFields {
  return redactValue(fields, 0, new WeakSet<object>()) as LogFields;
}

function emit(level: LogLevel, message: string, fields: LogFields): void {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    correlationId: fields['correlationId'] ?? createCorrelationId(),
    ...redactFields(fields),
  };
  const line = JSON.stringify(entry);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.info(line);
}

const LEVEL_NAMES: readonly LogLevel[] = ['debug', 'info', 'warn', 'error'];

function getMinLevel(): LogLevel {
  const raw = process.env['LOG_LEVEL']?.toLowerCase();
  if (raw === 'debug' || raw === 'info' || raw === 'warn' || raw === 'error') {
    return raw;
  }
  return 'info';
}

function shouldEmit(level: LogLevel): boolean {
  return LEVEL_NAMES.indexOf(level) >= LEVEL_NAMES.indexOf(getMinLevel());
}

export const logger = {
  debug(message: string, fields: LogFields = {}): void {
    if (shouldEmit('debug')) emit('debug', message, fields);
  },
  // eslint-disable-next-line id-denylist -- 'info' é o nome canônico do método de log
  info(message: string, fields: LogFields = {}): void {
    if (shouldEmit('info')) emit('info', message, fields);
  },
  warn(message: string, fields: LogFields = {}): void {
    if (shouldEmit('warn')) emit('warn', message, fields);
  },
  error(message: string, fields: LogFields = {}): void {
    if (shouldEmit('error')) emit('error', message, fields);
  },
};
