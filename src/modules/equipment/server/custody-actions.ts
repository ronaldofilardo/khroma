'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import type { CustodyActionState } from '@/app/painel/distribuicao/types';
import {
  dispatchHardwareFromGestor,
  confirmHardwareReceipt,
  returnHardwareToGestor,
} from './equipment-custody-service';
import { detectReceiptLinks } from '@/modules/contracts/server/receipt-link-read';
import { formatEquipmentActionError } from './equipment-action-error';


function parseSerials(raw: FormDataEntryValue | null): string[] {
  return typeof raw === 'string' ? raw.split(',').map((serial) => serial.trim()).filter(Boolean) : [];
}

export async function dispatchToIntegratorAction(
  _prevState: CustodyActionState,
  formData: FormData,
): Promise<CustodyActionState> {
  try {
    const session = await authenticateRequest();
    const integratorOrgId = formData.get('integratorOrgId') as string;
    const serialNumbers = parseSerials(formData.get('serialNumbers'));
    const requestId = (formData.get('requestId') as string)?.trim() || undefined;
    const transportInvoiceNumber = (formData.get('transportInvoiceNumber') as string)?.trim() || null;
    if (!integratorOrgId) return { ok: false, message: 'Selecione um integrador da sua equipe regional.' };
    if (serialNumbers.length === 0) return { ok: false, message: 'Nenhum equipamento selecionado.' };
    const dispatchResult = await dispatchHardwareFromGestor(session, {
      serialNumbers,
      integratorOrgId,
      requestId,
      transportInvoiceNumber,
    });
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/consumidores');
    return { ok: true, message: `${dispatchResult.count} equipamento(s) despachado(s) em trânsito.` };
  } catch (error) {
    return { ok: false, message: formatEquipmentActionError(error, 'Erro ao despachar.') };
  }
}

export async function confirmReceiptAction(
  _prevState: CustodyActionState,
  formData: FormData,
): Promise<CustodyActionState> {
  try {
    const session = await authenticateRequest();
    const stage = (formData.get('stage') as 'GESTOR' | 'INTEGRADOR') || 'GESTOR';
    const serialNumbers = parseSerials(formData.get('serialNumbers'));
    if (serialNumbers.length === 0) return { ok: false, message: 'Nenhum equipamento informado.' };
    const receiptResult = await confirmHardwareReceipt(session, serialNumbers, stage);
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/consumidores');
    let links: Awaited<ReturnType<typeof detectReceiptLinks>> = [];
    let linkWarning = '';
    if (stage === 'INTEGRADOR') {
      try {
        links = await detectReceiptLinks(session, serialNumbers);
      } catch {
        linkWarning = ' Vincule os seriais manualmente na conta do cliente.';
      }
    }
    const reopenedRequests = stage === 'GESTOR' ? (receiptResult.reopenedRequests ?? []) : [];
    return {
      ok: true,
      message: `Recebimento de ${receiptResult.count} equipamento(s) confirmado.${linkWarning}`,
      ...(links.length > 0 ? { links } : {}),
      ...(reopenedRequests.length > 0 ? { reopenedRequests } : {}),
    };
  } catch (error) {
    return { ok: false, message: formatEquipmentActionError(error, 'Erro no recebimento.') };
  }
}

export async function returnEquipmentAction(
  _prevState: CustodyActionState,
  formData: FormData,
): Promise<CustodyActionState> {
  try {
    const session = await authenticateRequest();
    const serialNumber = (formData.get('serialNumber') as string)?.trim();
    if (!serialNumber) return { ok: false, message: 'Número de série não informado.' };
    await returnHardwareToGestor(session, serialNumber);
    revalidatePath('/painel/distribuicao');
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/consumidores');
    return { ok: true, message: `Equipamento ${serialNumber} recolhido para o estoque.` };
  } catch (error) {
    return { ok: false, message: formatEquipmentActionError(error, 'Erro na devolução.') };
  }
}
