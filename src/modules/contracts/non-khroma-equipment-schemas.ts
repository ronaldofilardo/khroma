import { z } from 'zod';

/** Entrada de pedido de equipamento Não Khroma para homologação (Sprint D). */

export const requestNonKhromaEquipmentInputSchema = z.object({
  consumerAccountId: z.string().uuid('ID de conta inválido.'),
  name: z.string().trim().min(2, 'Nome do equipamento deve ter ao menos 2 caracteres.').max(160),
  manufacturer: z.string().trim().min(2, 'Fabricante deve ter ao menos 2 caracteres.').max(100),
  suggestedCode: z.string().trim().max(40).optional(),
  serialNumber: z.string().trim().max(100).optional(),
  serviceIds: z
    .array(z.string().uuid('ID de serviço inválido.'))
    .min(1, 'Selecione ao menos um serviço Khroma.'),
  technicalRequirementConfirmed: z.literal(true, {
    message:
      'Confirme que o equipamento atende à condição mínima (câmera IP 2MP / 1080p com lente mínima de 2,8mm).',
  }),
  description: z.string().trim().max(500).optional(),
  installationLocation: z
    .string()
    .trim()
    .min(2, 'Local de instalação deve ter ao menos 2 caracteres.')
    .max(200),
});
