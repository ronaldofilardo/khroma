# Módulo `billing` — Contrato Rápido (Peanut)

Responsável pelo ciclo financeiro completo do KHROMA CRM: cobranças do consumidor, comodato de hardware, fechamento mensal, disputas, webhooks Asaas (plataforma e conta própria do integrador — F39), margem do integrador, trava comercial, taxa operacional fixa de **R$ 2,00** e Saúde Financeira do Gestor.

## 1. Fronteiras & Subdomínios

- **`domain/`** — Regras puras (sem I/O, sem `@prisma/client`): cálculos de ciclo, split, desconto/margem, elegibilidade (`eligible-license-items.ts`), status Asaas/comodato, regras de disputa e agregados de saúde (`gestor-health-rules.ts`).
- **`server/`** — Serviços transacionais e repositórios:
  - *Cobrança & Ativação:* `consumer-charge-generation-service.ts`, `consumer-charge-emission-service.ts`, `consumer-charge-lifecycle-service.ts`, `consumer-charge-batch-service.ts`, `consumer-charge-mark-paid-service.ts`, `activation-charge-tx-service.ts`, `activation-comodato-sync.ts`, `standalone-hardware-comodato-service.ts`, `comodato-charge-service.ts`, `comodato-hardware-activation-service.ts`.
  - *Asaas Plataforma & F39:* `asaas-webhook-service.ts`, `asaas-event-claim.ts`, `asaas-amount-guard.ts`, `integrator-asaas-webhook-service.ts`, `integrator-asaas-charge-service.ts`.
  - *Fechamento & Disputas:* `closing-report-generation-service.ts`, `closing-report-emission-service.ts`, `closing-settlement-service.ts`, `closing-dispute-*.ts`.
  - *Acesso & Inadimplência:* `access-state.ts`, `access-block-service.ts`, `location-activation-guard.ts`.
  - *Sigilo & Saúde do Gestor:* `gestor-health-read-service.ts`, `gestor-health-paged-read.ts`, `gestor-financial-360-read.ts`.
  - *Termos Comerciais & Margem:* `integrator-account-terms-service.ts`, `integrator-margin-upsert-service.ts`.

## 2. Invariantes Críticas

- **Dinheiro:** sempre `Decimal(12,2)` / centavos inteiros na comparação de webhooks (`asaas-amount-guard.ts`); nunca `float`.
- **Taxa operacional:** R$ 2,00 fixos por boleto pago no fluxo `DIRETO`/Asaas; `OperationalFeeEntry` é append-only (estorno compensatório, nunca `DELETE`).
- **Idempotência & concorrência:** `asaas-event-claim.ts` garante processamento único por `eventId`; webhooks usam row lock (`charge-lock.ts`) e guards de transição de status.
- **Sigilo comercial (R-25 / F39):** `GESTOR`/`COORDENADOR` nunca recebem `Charge.totalAmount` cobrado pelo integrador nem dados de `INTEGRADOR_ASAAS`. `integrator_account_margin_defaults` tem `FORCE RLS` exclusivo para `INTEGRADOR`.
- **Licença CRM (`KMC-0101`):** obrigatória para todas as contas ativas, inclusive apenas com hardware em comodato.

## 3. Efeitos Colaterais & Referências

- **Banco:** `charges`, `charge_items`, `comodato_charges`, `operational_fee_entries`, `closing_reports`, `closing_report_lines`, `asaas_events`, `access_blocks`, `integrator_asaas_accounts`, `integrator_asaas_customers`, `integrator_account_margin_defaults`.
- **Referências:** [`docs/ste-dev.md`](../../../docs/ste-dev.md) §3.2 e §10 · [`docs/ESQUEMA_BANCO.md`](../../../docs/ESQUEMA_BANCO.md) · [`docs/CHECKLIST_SEGURANCA.md`](../../../docs/CHECKLIST_SEGURANCA.md).
