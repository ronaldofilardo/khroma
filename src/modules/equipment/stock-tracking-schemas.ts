import { z } from 'zod';
import { EQUIPMENT_STATUSES } from './domain/equipment-status';
import {
  ACTIVATION_STATUSES,
  STOCK_COMODATO_STATES,
  STOCK_KIT_ROLES,
  STOCK_LICENSE_STATES,
  STOCK_LIFECYCLE_STAGES,
  STOCK_LOCATION_PRECISIONS,
} from './domain/stock-tracking-stage-types';

const STOCK_KPI_BUCKETS = [
  'ALL',
  'CENTRAL_STOCK',
  'IN_TRANSIT',
  'WITH_PARTNER',
  'IN_TRANSIT_MANAGER',
  'WITH_MANAGER',
  'WITH_INTEGRATORS',
  'ACTIVE_AT_CLIENT',
  'INSTALLED_AWAITING_LICENSE',
  'COMODATO_ATTENTION',
  'LICENSE_OVERDUE',
  'ALERT',
  'RMA',
  'WRITTEN_OFF',
] as const;

export const stockTrackingQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
  search: z.string().trim().max(100).default(''),
  bucket: z.enum(STOCK_KPI_BUCKETS).default('ALL'),
  stage: z.enum(STOCK_LIFECYCLE_STAGES).optional(),
  kitRole: z.enum(STOCK_KIT_ROLES).optional(),
  comodatoState: z.enum(STOCK_COMODATO_STATES).optional(),
  licenseState: z.enum(STOCK_LICENSE_STATES).optional(),
  productId: z.string().uuid().optional(),
  distributorId: z.string().uuid().optional(),
  integratorId: z.string().uuid().optional(),
  batchCode: z.string().trim().max(100).optional(),
  inventoryStatus: z.enum(EQUIPMENT_STATUSES).optional(),
  activationStatus: z.enum(ACTIVATION_STATUSES).optional(),
  locationPrecision: z.enum(STOCK_LOCATION_PRECISIONS).optional(),
});

export const stockSerialDetailInputSchema = z.string().trim().min(1).max(100);

export type StockTrackingQueryInput = z.infer<typeof stockTrackingQuerySchema>;
