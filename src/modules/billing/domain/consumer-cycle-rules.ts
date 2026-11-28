import { addDays, daysBetween, endOfDay, round2, startOfDay } from './billing-date-utils';

export type CyclePlan =
  | {
      readonly ok: true;
      readonly amount: number;
      readonly dueDate: Date;
      /** Fator aplicado ao preço cheio (1 = integral; ponte/30 no 2º ciclo). */
      readonly factor: number;
    }
  | { readonly ok: false; readonly reason: string };

/**
 * Rota dos 3 ciclos (D-33, "mês cheio + ponte").
 * 1ª: valor integral, vencimento imediato (no ato da ativação).
 * 2ª: exige a quitação da 1ª; alinhamento = 1º pagamento + 30 dias; a ponte
 *     até o vencimento escolhido é cobrada proporcionalmente (dias/30).
 * 3ª+ : valor integral recorrente na data escolhida.
 */
export function planConsumerCharge(input: {
  readonly sequence: number;
  readonly monthlyTotal: number;
  readonly firstPaymentAt: Date | null;
  readonly requestedDueDate: Date;
  readonly today: Date;
}): CyclePlan {
  if (!(input.monthlyTotal > 0)) {
    return { ok: false, reason: 'Nenhum ativo ligado com preço vigente: nada a faturar.' };
  }

  if (input.sequence <= 1) {
    return { ok: true, amount: round2(input.monthlyTotal), dueDate: endOfDay(input.today), factor: 1 };
  }

  if (input.sequence === 2) {
    if (input.firstPaymentAt === null) {
      return {
        ok: false,
        reason:
          'A 2ª cobrança exige a quitação da 1ª: o pró-rata conta os dias a partir do 1º pagamento.',
      };
    }
    const alignDate = addDays(startOfDay(input.firstPaymentAt), 30);
    if (input.requestedDueDate.getTime() <= alignDate.getTime()) {
      const until = alignDate.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
      return {
        ok: false,
        reason: `Período ainda coberto pela 1ª cobrança (até ${until}). Gere a cobrança no próximo vencimento.`,
      };
    }
    const bridgeDays = daysBetween(alignDate, input.requestedDueDate);
    const factor = bridgeDays / 30;
    return { ok: true, amount: round2(input.monthlyTotal * factor), dueDate: input.requestedDueDate, factor };
  }

  return { ok: true, amount: round2(input.monthlyTotal), dueDate: input.requestedDueDate, factor: 1 };
}

/**
 * Escala os preços por um fator (pró-rata) preservando a soma exata:
 * o último item absorve a diferença de arredondamento.
 */
export function scaleAmounts(prices: readonly number[], factor: number): number[] {
  if (prices.length === 0) return [];
  const target = round2(prices.reduce((sum, price) => sum + price, 0) * factor);
  const scaled = prices.map((price) => round2(price * factor));
  const scaledSum = round2(scaled.reduce((sum, amount) => sum + amount, 0));
  const diff = round2(target - scaledSum);
  const lastIndex = scaled.length - 1;
  scaled[lastIndex] = round2((scaled[lastIndex] ?? 0) + diff);
  return scaled;
}

/** Soma arredondada em 2 casas (total = soma das linhas). */
export function sumAmounts(amounts: readonly number[]): number {
  return round2(amounts.reduce((sum, amount) => sum + amount, 0));
}
