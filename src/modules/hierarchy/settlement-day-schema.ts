import { z } from 'zod';

/** Dia do mês em que o integrador acerta com o KHROMA (F36.3). */
export const settlementDaySchema = z.coerce
  .number()
  .int('Dia de acerto deve ser um número inteiro.')
  .min(1, 'Dia de acerto deve estar entre 1 e 31.')
  .max(31, 'Dia de acerto deve estar entre 1 e 31.');
