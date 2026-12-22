import { z } from 'zod';

export const hardwareCategorySchema = z.enum([
  'CAMERA',
  'CONECTIVIDADE',
  'TOTEM',
  'PAINEL',
  'OUTRO',
]);
