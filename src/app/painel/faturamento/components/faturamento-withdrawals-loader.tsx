import type { Session } from '@/server/session';
import { listComodatoWithdrawals } from '@/modules/billing/server/comodato-withdrawal-read-service';
import { ComodatoWithdrawalsSection } from '@/app/painel/equipamentos/components/comodato-withdrawals-section';

export async function FaturamentoWithdrawalsLoader({ session }: { readonly session: Session }) {
  const payload = await listComodatoWithdrawals(session);
  return (
    <ComodatoWithdrawalsSection
      payload={payload}
      canStart={session.scope === 'SUPORTE'}
      canReinstall={session.scope === 'SUPORTE'}
      canApplyPenalty={session.scope === 'SUPORTE'}
    />
  );
}
