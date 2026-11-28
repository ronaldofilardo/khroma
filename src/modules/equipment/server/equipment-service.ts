import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import {
  findEquipmentBySerial,
  createEquipmentRecord,
  executeRmaTransfer,
  listAllEquipment,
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

export async function processRmaReplacement(
  tx: TenantTransaction,
  session: Session,
  oldSerial: string,
  newSerial: string,
) {
  assertAuthorized(session, 'config:product:manage');
  const validation = validateRmaSerials(oldSerial, newSerial);
  if (!validation.valid) throw new Error(validation.error);

  const oldItem = await findEquipmentBySerial(tx, oldSerial);
  if (!oldItem) throw new Error(`Equipamento antigo ${oldSerial} não encontrado.`);

  const newItem = await findEquipmentBySerial(tx, newSerial);
  if (!newItem) throw new Error(`Equipamento substituto ${newSerial} não encontrado no inventário.`);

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

export async function listSupportInventory(
  tx: TenantTransaction,
  session: Session,
) {
  assertAuthorized(session, 'config:read');
  return listAllEquipment(tx);
}
