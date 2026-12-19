'use server';

import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { authenticateRequest } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { translateErrorMessage } from '@/lib/error-translator';
import type { SimulatorFormState } from '@/app/painel/simulador/types';
import { simulateSignal, type SimulatorScenario } from './signal-simulator-service';

const simulatorInputSchema = z.object({
  serialNumber: z.string().trim().min(1).max(100).default('TOT-2026-0042'),
  scenario: z.enum([
    'REAL',
    'NORMAL',
    'CAMERA_TERCEIRO',
    'COMODATO_VENCIDO',
    'INADIMPLENCIA_INTEGRADOR',
    'INADIMPLENCIA_CONSUMIDOR',
    'TROCA_RMA',
    'DESLIGADO_MANUAL',
    'HARDWARE_INEXISTENTE',
  ]).default('NORMAL'),
  productCode: z.string().trim().max(40).optional(),
  serviceCode: z.string().trim().max(40).optional(),
  hardwareOrigin: z.enum(['KHROMA', 'THIRD_PARTY']).default('KHROMA'),
});

export async function simulateSignalAction(
  _prevState: SimulatorFormState,
  formData: FormData,
): Promise<SimulatorFormState> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:signal:simulate');

    const parsed = simulatorInputSchema.safeParse({
      serialNumber: (formData.get('serialNumber') as string) || 'TOT-2026-0042',
      scenario: (formData.get('scenario') as string) || 'NORMAL',
      productCode: (formData.get('productCode') as string) || undefined,
      serviceCode: (formData.get('serviceCode') as string) || undefined,
      hardwareOrigin: (formData.get('hardwareOrigin') as string) || 'KHROMA',
    });
    if (!parsed.success) {
      return { ok: false, message: 'Parâmetros inválidos para simulação do sinal.' };
    }

    const result = await executeTenantTransaction(session, 'equipment:signal:simulate', async (tx) => {
      return simulateSignal(tx, parsed.data.serialNumber, parsed.data.scenario as SimulatorScenario, {
        productCode: parsed.data.productCode,
        serviceCode: parsed.data.serviceCode,
        hardwareOrigin: parsed.data.hardwareOrigin,
      });
    });

    return { ok: true, message: 'Sinal XEQMATE avaliado com sucesso.', result };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
