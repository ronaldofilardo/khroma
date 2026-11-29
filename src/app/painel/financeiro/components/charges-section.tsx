'use client';

import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { AccountOptionDto, ChargeDto } from '@/app/painel/financeiro/dto';
import { ChargeCard } from './charge-card';
import { BatchChargeGenerateForm } from './charge-batch-form';
import { ChargeGenerateForm } from './charge-individual-form';

export function ChargesSection({
  charges,
  accounts,
  canManage,
}: {
  readonly charges: readonly ChargeDto[];
  readonly accounts: readonly AccountOptionDto[];
  readonly canManage: boolean;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-1">
        Cobranças dos Consumidores Finais
      </Heading>
      <Text tone="secondary" className="mb-4">
        1ª licença: você informa o pagamento e o SUPORTE confirma a liberação. Demais ciclos: 2ª
        com pró-rata de ponte até o seu vencimento e 3ª+ integral recorrente. Em canal Asaas o
        boleto sai com R$ 2,00 de taxa para o SUPORTE; em canal próprio a taxa é zero.
      </Text>

      <div className="mb-6 flex flex-col gap-3">
        {charges.length === 0 ? (
          <Text tone="muted">Nenhuma cobrança gerada ainda.</Text>
        ) : (
          charges.map((charge) => <ChargeCard key={charge.id} charge={charge} canManage={canManage} />)
        )}
      </div>

      {canManage && (
        <div className="flex flex-col gap-6">
          <BatchChargeGenerateForm />
          <ChargeGenerateForm accounts={accounts} />
        </div>
      )}
    </div>
  );
}
