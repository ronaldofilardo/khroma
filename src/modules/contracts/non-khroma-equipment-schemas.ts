import { z } from 'zod';
import { contractTermMonthsSchema } from '@/modules/catalog/product-commercial-schema';
import { hardwareCategorySchema } from '@/modules/catalog/hardware-category-schema';

/** Entrada de pedido de equipamento Não Khroma para homologação (Sprint D). */

export const requestNonKhromaEquipmentInputSchema = z.object({
  consumerAccountId: z.string().uuid('ID de conta inválido.'),
  name: z.string().trim().min(2, 'Modelo do equipamento deve ter ao menos 2 caracteres.').max(160),
  manufacturer: z.string().trim().min(2, 'Marca/Fabricante deve ter ao menos 2 caracteres.').max(100),
  serialNumber: z.string().trim().min(2, 'Número de série deve ter ao menos 2 caracteres.').max(100),
  thirdPartyCategory: hardwareCategorySchema.default('CAMERA'),
  serviceIds: z
    .array(z.string().uuid('ID de serviço inválido.'))
    .default([]),
  technicalRequirementConfirmed: z.literal(true, {
    message:
      'Confirme que o equipamento atende à condição mínima (câmera IP 2MP / 1080p com lente mínima de 2,8mm).',
  }),
  installationLocation: z
    .string()
    .trim()
    .min(2, 'Local de instalação deve ter ao menos 2 caracteres.')
    .max(200),
  contractTermMonths: contractTermMonthsSchema,
});
