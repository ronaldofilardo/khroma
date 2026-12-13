'use server';

import { executeSystemTransaction } from '@/server/tenant-transaction';
import { authenticateRequest } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { translateErrorMessage } from '@/lib/error-translator';
import type { SimulatorFormState } from '@/app/painel/simulador/types';
import { simulateSignal, type SimulatorScenario } from './signal-simulator-service';


export async function simulateSignalAction(
  _prevState: SimulatorFormState,
  formData: FormData,
): Promise<SimulatorFormState> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:signal:simulate');
    const serialNumber = (formData.get('serialNumber') as string)?.trim() || 'TOT-2026-0042';
    const scenario = ((formData.get('scenario') as string) || 'NORMAL') as SimulatorScenario;

    const result = await executeSystemTransaction(async (tx) => {
      return simulateSignal(tx, serialNumber, scenario);
    });

    return {
      ok: true,
      message: 'Sinal gerado e avaliado com sucesso.',
      result,
    };
  } catch (error) {
    return {
      ok: false,
      message: translateErrorMessage(error),
    };
  }
}
