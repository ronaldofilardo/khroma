import { z } from 'zod';
import { EQUIPMENT_STATUSES } from './domain/equipment-status';
import { MAP_LOCATION_SCOPES, MAP_PRECISION_FILTERS } from './domain/equipment-map-types';
import { ACTIVATION_STATUSES } from './domain/stock-tracking-stage-types';

export const equipmentMapQuerySchema = z.object({
  locationKind: z.enum(MAP_LOCATION_SCOPES).default('ALL'),
  distributorId: z.string().uuid().optional(),
  integratorId: z.string().uuid().optional(),
  inventoryStatus: z.enum(EQUIPMENT_STATUSES).optional(),
  activationStatus: z.enum(ACTIVATION_STATUSES).optional(),
  locationPrecision: z.enum(MAP_PRECISION_FILTERS).optional(),
  search: z.string().trim().max(100).default(''),
});

export type EquipmentMapQueryInput = z.infer<typeof equipmentMapQuerySchema>;
