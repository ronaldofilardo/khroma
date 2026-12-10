import type { EquipmentBatchStatus } from '@/modules/equipment/domain/equipment-status';

type BatchScanCheckInput = {
  readonly status: EquipmentBatchStatus;
  readonly expectedQuantity: number;
  readonly registeredCount: number;
};

export function sanitizeScannedSerial(rawContent: string): string {
  const trimmed = rawContent.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const candidate = parsed.serial ?? parsed.sn ?? parsed.serialNumber;
      if (typeof candidate === 'string' && candidate.trim()) {
        return candidate.trim().toUpperCase();
      }
    } catch {
      // Retorna conteúdo direto se falhar parse de JSON
    }
  }
  return trimmed.toUpperCase();
}

export function validateScannedSerial(rawSerial: string): {
  readonly valid: boolean;
  readonly serial: string;
  readonly error?: string;
} {
  const serial = sanitizeScannedSerial(rawSerial);
  if (!serial || serial.length < 3) {
    return { valid: false, serial: '', error: 'Número de série muito curto ou vazio.' };
  }
  if (serial.length > 100) {
    return { valid: false, serial: '', error: 'Número de série excede 100 caracteres.' };
  }
  return { valid: true, serial };
}

export function validateBatchScanAvailability(check: BatchScanCheckInput): {
  readonly canScan: boolean;
  readonly error?: string;
} {
  if (check.status === 'CONCLUIDO') {
    return { canScan: false, error: 'Este lote já foi concluído e fechado.' };
  }
  if (check.status === 'CANCELADO') {
    return { canScan: false, error: 'Este lote está cancelado.' };
  }
  if (check.registeredCount >= check.expectedQuantity) {
    return { canScan: false, error: `Lote já atingiu a meta de ${check.expectedQuantity} unidades.` };
  }
  return { canScan: true };
}
