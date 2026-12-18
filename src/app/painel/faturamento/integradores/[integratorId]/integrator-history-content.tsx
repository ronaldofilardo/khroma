import type { getIntegratorHistory } from '@/modules/billing/server/integrator-history-read-service';
import { IntegratorHistoryAuditList } from './integrator-history-audit-list';
import { IntegratorHistoryClosingsList } from './integrator-history-closings-list';
import { HistoryBlocksAndEquipment, HistoryChargesList } from './integrator-history-other-lists';

type HistoryData = Awaited<ReturnType<typeof getIntegratorHistory>>;

export function IntegratorHistoryContent({ data }: { readonly data: HistoryData }) {
  if (data.tab === 'auditoria') return <IntegratorHistoryAuditList rows={data.auditRows} />;
  if (data.tab === 'ativacoes' || data.tab === 'cobrancas') {
    return <HistoryChargesList charges={data.chargeRows} comodatos={data.comodatoRows} />;
  }
  if (data.tab === 'fechamentos') return <IntegratorHistoryClosingsList rows={data.closingRows} />;
  return <HistoryBlocksAndEquipment mode={data.tab} blocks={data.blockRows} equipments={data.equipmentRows} />;
}
