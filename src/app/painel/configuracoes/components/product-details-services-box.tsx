'use client';

import { formatMoney } from '@/lib/format';
import type { ProductDto } from '@/app/painel/configuracoes/dto';

export function ProductDetailsServicesBox({ product }: { readonly product: ProductDto }) {
  if (!product.isHardware) {
    return (
      <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-2.5">
        <span className="font-semibold text-[var(--color-text-primary)] text-[11px] block mb-1.5 border-b border-[var(--color-border-subtle)] pb-1">
          Modelo & Natureza do Serviço:
        </span>
        <div className="flex flex-col gap-1.5 text-[11px]">
          <span className="inline-flex items-center gap-1.5 text-[var(--status-info-text)] font-semibold">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-brand)]" />
            Serviço de Plataforma Khroma
          </span>
          <p className="text-[var(--color-text-secondary)] italic">
            {product.description || 'Sem descrição técnica informada.'}
          </p>
        </div>
      </div>
    );
  }

  const baseServices = product.serviceLinks?.filter((link) => link.kind === 'OBRIGATORIO') ?? [];
  const optionalServices = product.serviceLinks?.filter((link) => link.kind === 'OPCIONAL') ?? [];

  return (
    <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-2.5">
      <span className="font-semibold text-[var(--color-text-primary)] text-[11px] block mb-1.5 border-b border-[var(--color-border-subtle)] pb-1">
        Serviços & Matriz de Compatibilidade:
      </span>
      <div className="flex flex-col gap-2 text-[11px]">
        {/* Serviços básicos obrigatórios */}
        <div className="rounded bg-[var(--status-active-surface)] border border-[var(--status-active-border)] p-2">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="font-bold text-[var(--status-active-text)] uppercase tracking-wider text-[10px]">
              Serviços básicos obrigatórios
            </span>
            <span className="text-[10px] bg-[var(--status-active-surface)] text-[var(--status-active-text)] px-1.5 py-0.2 rounded font-semibold">
              Embutida
            </span>
          </div>
          {baseServices.length > 0 ? (
            <div className="flex flex-col gap-1">
              {baseServices.map((service) => (
                <div key={service.serviceId} className="flex items-center justify-between gap-2 text-[var(--status-active-text)] font-medium">
                  <span>{service.serviceCode} — {service.serviceName}</span>
                  {service.currentPrice !== null && service.currentPrice !== undefined && (
                    <span className="shrink-0 font-mono text-[var(--status-active-text)] text-[10px]">
                      Ref: {formatMoney(service.currentPrice)}/mês
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <span className="text-[var(--status-pending-text)] text-[10px] italic">
              Nenhuma licença básica obrigatória vinculada.
            </span>
          )}
        </div>

        {/* Add-ons Opcionais Permitidos */}
        <div>
          <span className="font-semibold text-[var(--color-text-primary)] text-[10px] block mb-1">
            Add-ons Permitidos no Cardápio ({optionalServices.length}):
          </span>
          {optionalServices.length === 0 ? (
            <span className="text-[var(--color-text-muted)] text-[10px] italic">Nenhum add-on opcional configurado.</span>
          ) : (
            <div className="flex flex-col gap-1 max-h-32 overflow-y-auto pr-1">
              {optionalServices.map((service) => (
                <div
                  key={service.serviceId}
                  className="flex items-center justify-between bg-[var(--color-surface-subtle)] border border-[var(--color-border-subtle)] rounded px-2 py-1 text-[var(--color-text-primary)]"
                >
                  <span className="font-medium text-[11px]">
                    {service.serviceCode} — {service.serviceName}
                  </span>
                  {service.currentPrice !== null && service.currentPrice !== undefined && (
                    <span className="font-mono text-[var(--color-text-secondary)] text-[10px]">
                      +{formatMoney(service.currentPrice)}/mês
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
