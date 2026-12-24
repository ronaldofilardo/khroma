import { NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import {
  findEquipmentBySerial,
  createEquipmentRecord,
  executeRmaTransfer,
  type CreateEquipmentInput,
} from './equipment-repository';
import { calculateRmaComodatoTransfer, validateRmaSerials } from '../domain/rma-comodato-rules';

export async function registerEquipment(
  tx: TenantTransaction,
  session: Session,
  input: CreateEquipmentInput,
) {
  assertAuthorized(session, 'config:product:manage');
  return createEquipmentRecord(tx, input);
}

export async function executeRmaReplacement(
  tx: TenantTransaction,
  session: Session,
  oldSerial: string,
  newSerial: string,
) {
  assertAuthorized(session, 'config:product:manage');
  const validation = validateRmaSerials(oldSerial, newSerial);
  if (!validation.valid) throw new ValidationError(validation.error ?? 'Substituição inválida.');

  const oldItem = await findEquipmentBySerial(tx, oldSerial);
  if (!oldItem) throw new NotFoundError(`Equipamento antigo ${oldSerial} não encontrado.`);

  const newItem = await findEquipmentBySerial(tx, newSerial);
  if (!newItem) throw new NotFoundError(`Equipamento substituto ${newSerial} não encontrado no inventário.`);

  const transfer = calculateRmaComodatoTransfer(
    oldItem.comodatoMonthsTotal,
    oldItem.comodatoMonthsElapsed,
  );

  return executeRmaTransfer(
    tx,
    oldSerial,
    newSerial,
    transfer.remainingMonths,
    transfer.newMonthsElapsed,
  );
}

export async function validateHardwareForInstallation(
  tx: TenantTransaction,
  serialNumber: string,
  integratorOrgId: string,
): Promise<{ readonly valid: boolean; readonly reason?: string }> {
  if (!tx.equipmentInventory) return { valid: true };

  const equipment = await findEquipmentBySerial(tx, serialNumber);
  if (!equipment) {
    return {
      valid: false,
      reason: `O Número de Série "${serialNumber}" não existe no cadastro central de hardware do Suporte Khroma.`,
    };
  }

  if (equipment.assignedOrgId !== integratorOrgId) {
    return {
      valid: false,
      reason: `O equipamento S/N "${serialNumber}" não está consignado à sua organização de integrador.`,
    };
  }

  if (equipment.status === 'RMA_DEFEITO' || equipment.status === 'BAIXADO') {
    return {
      valid: false,
      reason: `O equipamento S/N "${serialNumber}" encontra-se baixado ou substituído por RMA.`,
    };
  }

  return { valid: true };
}

