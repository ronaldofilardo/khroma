'use client';

import { resolveActiveRequestCodes } from '@/modules/equipment/domain/request-link-rules';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import type { EquipmentItemDto } from '../types';

type BatchCardProps = {
  readonly batchCode: string;
  readonly batchEquipments: EquipmentItemDto[];
  readonly isPending: boolean;
  readonly formAction: (payload: FormData) => void;
  readonly onSelectBatch: (batchCode: string, records: EquipmentItemDto[]) => void;
};

export function InTransitBatchCard({
  batchCode, batchEquipments, isPending, formAction, onSelectBatch,
}: BatchCardProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-300">Lote / Remessa:</span>
          <span className="font-mono font-bold text-xs bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 px-2 py-0.5 rounded">{batchCode}</span>
          <span className="text-xs text-slate-400 ml-1">({batchEquipments.length} peças a conferir)</span>
        </div>
        <button
          type="button"
          onClick={() => onSelectBatch(batchCode, batchEquipments)}
          className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors shadow-sm self-start sm:self-auto"
        >
          📦 Conferir e Aceitar Lote Todo ({batchEquipments.length})
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {batchEquipments.map((equipment) => {
          const { activeRequestCode, originRequestCode } = resolveActiveRequestCodes(equipment.status, equipment.fulfillments);
          const transportInvoice = equipment.movements?.[0]?.dispatchDocument?.documentNumber;
          return (
            <div key={equipment.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 rounded-lg border border-slate-800/60 bg-slate-950/40 hover:bg-slate-800/30 transition-colors gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono font-bold text-xs text-white bg-slate-800/80 border border-slate-700/60 px-2 py-0.5 rounded">{equipment.serialNumber}</span>
                <span className="text-xs text-slate-300 font-medium">— {equipment.product.name}</span>
                {activeRequestCode && <RequestCodeBadge code={activeRequestCode} originCode={originRequestCode} />}
                {transportInvoice && (
                  <span className="rounded bg-sky-500/15 border border-sky-500/30 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                    NF Remessa: {transportInvoice}
                  </span>
                )}
                <span className="rounded bg-slate-800 border border-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                  {originRequestCode
                    ? 'Boleto de comodato emitido ao Integrador'
                    : 'Boleto será emitido ao despachar ao Integrador'}
                </span>
              </div>
              <form action={formAction}>
                <input type="hidden" name="serialNumbers" value={equipment.serialNumber} />
                <input type="hidden" name="stage" value="GESTOR" />
                <button type="submit" disabled={isPending} className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 hover:border-emerald-500/60 transition-colors">
                  Aceitar Unidade
                </button>
              </form>
            </div>
          );
        })}
      </div>
    </div>
  );
}
