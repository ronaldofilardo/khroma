import { z } from 'zod';

const optionalText = (max: number) => z.string().trim().max(max).optional().nullable();

export const updateGeolocationPolicySchema = z.object({
  maxRegisterAccuracyMeters: z.coerce.number().int().min(5).max(200),
  defaultPointRadiusMeters: z.coerce.number().int().min(5).max(500),
  maxPointRadiusMeters: z.coerce.number().int().min(10).max(5000),
  largeRadiusWarningMeters: z.coerce.number().int().min(10).max(5000),
  pendingLocationSlaHours: z.coerce.number().int().min(1).max(720),
  offlineQueueMaxHours: z.coerce.number().int().min(1).max(168),
});

export const createLocationSchema = z.object({
  consumerAccountId: z.string().uuid('ID de cliente inválido.'),
  name: z.string().trim().min(2, 'Informe o nome do local.').max(160),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  accuracyMeters: z.coerce.number().positive().max(10000).optional().nullable(),
  radiusMeters: z.coerce.number().int().min(5).max(5000).optional(),
  addressSnapshot: optionalText(300),
  expiresAt: z.string().datetime().optional().nullable(),
});

export const createSubdivisionSchema = z.object({
  locationId: z.string().uuid('ID de local inválido.'),
  name: z.string().trim().min(2, 'Informe o nome da subdivisão.').max(120),
  kind: z.enum(['TORRE', 'BLOCO', 'ANDAR', 'SUBSOLO', 'SETOR', 'OUTRO']).default('OUTRO'),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const createPointSchema = z.object({
  locationId: z.string().uuid('ID de local inválido.'),
  subdivisionId: z.string().uuid('ID de subdivisão inválido.').optional().nullable(),
  name: z.string().trim().min(2, 'Informe o nome do ponto.').max(160),
  isIndoor: z.boolean().default(false),
});

const checkinEntrySchema = z.object({
  contractItemId: z.string().uuid('ID de equipamento inválido.'),
  relocationReason: optionalText(500),
});

export const recordLocationCheckinSchema = z.object({
  consumerAccountId: z.string().uuid('ID de cliente inválido.'),
  locationId: z.string().uuid('ID de local inválido.').optional().nullable(),
  locationName: optionalText(160),
  subdivisionName: optionalText(120),
  pointId: z.string().uuid('ID de ponto inválido.').optional().nullable(),
  pointName: optionalText(160),
  isIndoor: z.boolean().optional(),
  kind: z.enum(['REGISTER', 'VALIDATE']),
  proofMethod: z.enum(['QR_CODE', 'SERIAL_MANUAL', 'BATCH_LIST']),
  noSignal: z.boolean().default(false),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  accuracyMeters: z.coerce.number().positive().max(10000).optional().nullable(),
  reason: optionalText(500),
  capturedAt: z.string().datetime().optional(),
  wasOffline: z.boolean().default(false),
  clientEventId: z.string().trim().min(1).max(64).optional(),
  entries: z.array(checkinEntrySchema).length(1, 'Selecione exatamente um equipamento por check-in.'),
}).refine((val) => Boolean(val.locationId || val.locationName?.trim()), {
  message: 'Informe ou selecione o local de instalação.',
  path: ['locationId'],
});

export type RecordLocationCheckinInput = z.infer<typeof recordLocationCheckinSchema>;
