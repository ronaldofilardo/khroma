'use client';

import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import type { ParticipationDto, PriceDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { InlineParticipationRow } from './participation-row';
import { ProductRepassesSummary } from './product-repasses-summary';

export function ProductRepassesSubTable({
  product,
  currentPrice,
  participations,
  onAddRule,
}: {
  readonly product: ProductDto;
  readonly currentPrice?: PriceDto;
  readonly participations: readonly ParticipationDto[];
  readonly onAddRule: (productId: string) => void;
}) {
  const priceAmount = currentPrice ? currentPrice.amount : 0;
  const activeRules = participations.filter((rule) => rule.usable);
  const totalRepasses = activeRules.reduce(
    (accumulator, rule) => accumulator + (rule.shareAmount > 0 ? rule.shareAmount : 0),
    0,
  );

  return (
    <tr className="bg-[var(--surface-subtle)] text-xs">
      <td colSpan={6} className="p-4 border-y border-[var(--border-subtle)]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <ProductRepassesSummary priceAmount={priceAmount} totalRepasses={totalRepasses} />
          <Button size="sm" variant="outline" onClick={() => onAddRule(product.id)}>
            + Novo Repasse Fixo para {product.code}
          </Button>
        </div>

        {participations.length === 0 ? (
          <Text tone="muted" className="text-xs">
            Nenhum repasse fixo cadastrado para este produto. O valor total da licença permanece integralmente com o Suporte.
          </Text>
        ) : (
          <div className="overflow-x-auto rounded border border-[var(--border-subtle)] bg-[var(--surface-card)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--surface-subtle)] border-b text-[var(--color-text-secondary)]">
                <tr>
                  <th className="py-2 px-3 font-semibold">Ator Participante</th>
                  <th className="py-2 px-3 font-semibold">Papel</th>
                  <th className="py-2 px-3 font-semibold">Repasse Fixo (R$) - Edição Direta</th>
                  <th className="py-2 px-3 font-semibold">Vigência</th>
                  <th className="py-2 px-3 font-semibold">Situação</th>
                  <th className="py-2 px-3 font-semibold text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-strong)] px-3">
                {participations.map((rule) => (
                  <InlineParticipationRow key={rule.id} participation={rule} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </td>
    </tr>
  );
}
