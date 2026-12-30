'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { RATE_LIMITS } from '@/server/rate-limit';
import { consumePersistent } from '@/server/rate-limit-pg';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import {
  markAllMyAvisosRead,
  markMyNotificationRead,
  toggleMyNotificationPreference,
} from '@/modules/notifications/server/notification-read-service';
import { syncDeadlineNotifications } from '@/modules/notifications/server/notification-deadline-sync-service';

export async function markNotificationReadAction(recipientId: string): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await markMyNotificationRead(session, { recipientId });
    revalidatePath('/painel/notificacoes');
    return successFormState('Aviso marcado como lido.');
  } catch (error) {
    return failureFormState(error);
  }
}

export async function markAllAvisosReadAction(): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const updated = await markAllMyAvisosRead(session);
    revalidatePath('/painel/notificacoes');
    return successFormState(`${updated} aviso(s) marcado(s) como lido(s).`);
  } catch (error) {
    return failureFormState(error);
  }
}

export async function toggleNotificationMuteAction(
  type: string,
  muted: boolean,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    await toggleMyNotificationPreference(session, { type, muted });
    revalidatePath('/painel/notificacoes');
    return successFormState(muted ? 'Aviso silenciado.' : 'Aviso reativado.');
  } catch (error) {
    return failureFormState(error);
  }
}

export async function refreshNotificationsAction(): Promise<FormState> {
  try {
    const session = await authenticateRequest();
    const rate = await consumePersistent({
      key: `notif-refresh:${session.userId}`,
      limit: RATE_LIMITS.sensitive.limit,
      windowMs: RATE_LIMITS.sensitive.windowMs,
    });
    if (!rate.allowed) {
      return {
        ok: false,
        message: `Aguarde ${rate.retryAfterSeconds}s antes de atualizar novamente.`,
      };
    }
    const { syncedCount } = await syncDeadlineNotifications(session);
    revalidatePath('/painel/notificacoes');
    return successFormState(
      syncedCount > 0
        ? `Central atualizada (${syncedCount} alerta(s) verificado(s)).`
        : 'Central de notificações atualizada.',
    );
  } catch (error) {
    return failureFormState(error);
  }
}
