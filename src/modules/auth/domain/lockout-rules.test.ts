import { describe, expect, it } from 'vitest';
import {
  LOCKOUT_WINDOW_MS,
  MAX_FAILED_ATTEMPTS,
  decideLockout,
  nextStateAfterFailure,
  nextStateAfterSuccess,
} from '@/modules/auth/domain/lockout-rules';

/**
 * Regras de bloqueio (SB-02). Domínio puro: sem banco, sem relógio real.
 * Padrão AAA — cada teste tem uma única razão para falhar.
 */

const NOW = new Date('2026-11-16T12:00:00.000Z');

describe('decideLockout', () => {
  it('libera quando nunca houve bloqueio', () => {
    const decision = decideLockout({ failedLoginCount: 3, lockedUntil: null }, NOW);

    expect(decision).toEqual({ kind: 'ALLOW' });
  });

  it('cobre exatamente a janela', () => {
    const lockedUntil = new Date(NOW.getTime() - LOCKOUT_WINDOW_MS);

    const decision = decideLockout({ failedLoginCount: MAX_FAILED_ATTEMPTS, lockedUntil }, NOW);

    expect(decision).toEqual({ kind: 'ALLOW' });
  });

  it('nega enquanto o bloqueio está vigente e informa a espera em segundos', () => {
    const lockedUntil = new Date(NOW.getTime() + 90_000);

    const decision = decideLockout({ failedLoginCount: MAX_FAILED_ATTEMPTS, lockedUntil }, NOW);

    expect(decision).toEqual({ kind: 'DENY', retryAfterSeconds: 90 });
  });

  it('nunca informa espera menor que 1 segundo', () => {
    const lockedUntil = new Date(NOW.getTime() + 1);

    const decision = decideLockout({ failedLoginCount: MAX_FAILED_ATTEMPTS, lockedUntil }, NOW);

    expect(decision).toEqual({ kind: 'DENY', retryAfterSeconds: 1 });
  });
});

describe('nextStateAfterFailure', () => {
  it('incrementa o contador sem bloquear antes do limite', () => {
    const next = nextStateAfterFailure({ failedLoginCount: 0, lockedUntil: null }, NOW);

    expect(next).toEqual({ failedLoginCount: 1, lockedUntil: null });
  });

  it('não bloqueia na penúltima falha', () => {
    const next = nextStateAfterFailure(
      { failedLoginCount: MAX_FAILED_ATTEMPTS - 2, lockedUntil: null },
      NOW,
    );

    expect(next.failedLoginCount).toBe(MAX_FAILED_ATTEMPTS - 1);
    expect(next.lockedUntil).toBeNull();
  });

  it('trava a conta na quinta falha, por 15 minutos a partir de agora', () => {
    const next = nextStateAfterFailure(
      { failedLoginCount: MAX_FAILED_ATTEMPTS - 1, lockedUntil: null },
      NOW,
    );

    expect(next.failedLoginCount).toBe(MAX_FAILED_ATTEMPTS);
    expect(next.lockedUntil?.toISOString()).toBe('2026-11-16T12:15:00.000Z');
  });

  it('reconta a janela quando falha após bloqueio expirado', () => {
    const expired = new Date(NOW.getTime() - 1_000);

    const next = nextStateAfterFailure(
      { failedLoginCount: MAX_FAILED_ATTEMPTS, lockedUntil: expired },
      NOW,
    );

    expect(next.failedLoginCount).toBeGreaterThanOrEqual(MAX_FAILED_ATTEMPTS);
    expect(next.lockedUntil?.getTime()).toBe(NOW.getTime() + LOCKOUT_WINDOW_MS);
  });
});

describe('nextStateAfterSuccess', () => {
  it('zera contador e bloqueio', () => {
    const next = nextStateAfterSuccess();

    expect(next).toEqual({ failedLoginCount: 0, lockedUntil: null });
  });
});
