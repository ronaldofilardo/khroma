# Spec v3 — Revisão do Perfil Gestor: Saúde Financeira e Fluxo Asaas do Integrador

**Status:** Draft Finalizado (Fase 2.5 — pós-3º Goldfish-Review, B1 e B2 incorporados — aguardando aprovação do Dev Solo para Fase 3)  
**Data:** 2026-12-20  
**Metodologia:** Elephant-Goldfish Model (EGM) + STE-DEV `3.4.1` (versão confirmada em `C:\Users\ronal\.gemini\config\skills\ste-dev\evals\evals.json`; `eslint.config.mjs` já configurado no repositório)  
**Escopo deste documento:** Especificação técnica e de UI completa antes de qualquer edição em `src/` ou `prisma/`.  
**Referências base:** [ste-dev.md](file:///c:/apps/khroma/docs/ste-dev.md), [plano-asaas-integrador.md](file:///c:/apps/khroma/docs/plano-asaas-integrador.md), [schema.prisma](file:///c:/apps/khroma/prisma/schema.prisma), [eslint.config.mjs](file:///c:/apps/khroma/eslint.config.mjs)

---

## 1. Visão Geral, Decisões Fechadas e Invariantes Inegociáveis

### 1.1 Papel do Gestor ("gerente comercial")
O **Gestor** acompanha a operação e a saúde financeira dos **Integradores** da sua carteira regional e dos **clientes finais** desses integradores, utilizando **exclusivamente quantidades, status, faixas de atraso, prazos e origens de pagamento — nunca valores monetários (`totalAmount`) cobrados do cliente final**.

### 1.2 Invariantes Inegociáveis

1. **Privacidade em duas camadas (zero vazamento de `totalAmount`):**
   - A policy RLS `charges_gestor_portfolio` ([20261220110100_f39_integrator_asaas_gestor_rls/migration.sql](file:///c:/apps/khroma/prisma/migrations/20261220110100_f39_integrator_asaas_gestor_rls/migration.sql)) **permanece intacta**: continua bloqueando `SELECT` direto na tabela `charges` para `channel = 'INTEGRADOR_ASAAS'`.
   - A leitura de metadados não monetários das parcelas pelo `GESTOR` passa exclusivamente pela função PL/pgSQL **`public.list_gestor_charge_health(p_organization_ids UUID[] DEFAULT NULL)`**, que **omite fisicamente** `total_amount`, `asaas_invoice_url`, `asaas_charge_id`, `manual_payment_method` e `confirmed_by`, valida `app.current_scope` **e** `users.role` (bloqueando `COORDENADOR` e `ESTOQUISTA`), e isola estritamente a carteira do gestor.
   - `latestChargeAmount` e `formatMoney` são removidos de [gestor-integrator-overview-read.ts](file:///c:/apps/khroma/src/modules/hierarchy/server/gestor-integrator-overview-read.ts) e [integrator-consumers-overview.tsx](file:///c:/apps/khroma/src/app/painel/gestores/components/integrator-consumers-overview.tsx). *(A tabela exclusiva de `SUPORTE` em `support-consumer-table-row.tsx` e `support-overview-mapper.ts` permanece inalterada.)*
2. **Frescor dos dados e proibição de sincronização pelo Gestor:**
   - Toda tela de saúde financeira exibe `"Atualizado em <data/hora>"` e destaca visualmente integradores conectados cuja última revisão (`IntegratorAsaasAccount.lastSyncAt`) é nula ou ocorreu há mais de **7 dias**.
   - O `GESTOR` **não** pode disparar revisão/sincronização manual de cobranças Asaas, pois essa operação utiliza a `apiKey` do próprio integrador.
3. **Isolamento de carteira e subpapéis (anti-IDOR, R-39):**
   - `scopeFromRole` ([session.ts](file:///c:/apps/khroma/src/server/session.ts#L30-L34)) mapeia `COORDENADOR` → `'GESTOR'` e `ESTOQUISTA` → `'SUPORTE'`. Portanto, tanto a função SQL quanto as páginas/serviços exigem explicitamente **`session.role === 'GESTOR' || session.role === 'SUPORTE'`** (e `billing:read` onde aplicável), barrando subpapéis.
   - Toda consulta de detalhe do integrador, saúde financeira e ficha do cliente valida `organization.managerId === session.organizationId` (para `GESTOR`) e `consumerAccount.organizationId === integratorId`.
4. **Sem valores monetários em nenhuma nova tela ou DTO do Gestor:**
   - KPIs, tabelas, evoluções mensais, badges e ficha do cliente operam apenas com contagens, percentuais por quantidade de parcelas, prazos, status, `x/y` e origem (`Asaas` / `Baixa manual`).

### 1.3 Decisões Fechadas pelo Dev Solo

| Decisão | Definição aprovada |
|---|---|
| **Faixas de atraso** | `1–30 dias`, `31–60 dias` e `> 60 dias`. |
| **Fechamento atrasado** | Quando passa da data de corte (`cutoffDate`, com fallback para `dueDate` se `cutoffDate` for nula) ou `status === 'VENCIDO'`. |
| **Habilitação do uso do Asaas** | Continua sendo feita pelo `GESTOR` (ou `SUPORTE`) no cadastro/edição do integrador (`Organization.paymentFlow = 'DIRETO'` / `usesAsaas = true`). A tela de conexão do integrador é o passo seguinte e só fica acessível/ativa quando `usesAsaas === true`. |
| **Migração de `paymentFlow = DIRETO`** | Assumida mudança de significado ("usa Asaas próprio do integrador, taxa de R$ 2,00 no fechamento mensal") **sem migração de dados legados**. |
| **Desmarcar "usa Asaas" (`DIRETO` → `VIA_INTEGRADOR`)** | **Bloqueado** com `ConflictError` enquanto houver cobranças `INTEGRADOR_ASAAS` abertas (`status IN ('EMITIDA', 'VENCIDA')`, `isSandbox = false`, `deletedAt IS NULL`) para aquele integrador. Quando não houver abertas, permite desmarcar, impedindo novos links e mantendo histórico intacto. |
| **Leads sem delegação (alerta do Gestor)** | **Ambos:** `leads` com `assignedOrgId = session.organizationId` e `status = 'NEW'`, **mais** `leads` com `status = 'UNROUTED'` dos DDDs ativos sob responsabilidade do gestor (`ddd_routes.responsibleOrgId = session.organizationId`). |
| **Pix teste de R$ 5,00 (`createIntegratorAsaasTestCharge`)** | **Também bloqueado** quando `usesAsaas === false` (`ForbiddenError`). |
| **Fuso horário de competência e atraso** | **`America/Sao_Paulo`** (UTC-3) para `currentPeriod` (`AAAA-MM`) e virada de dia no cálculo de `daysOverdue`. |
| **Estratégia SQL portável (`BYPASSRLS` desconhecido)** | Função PL/pgSQL `public.list_gestor_charge_health` que pré-calcula `v_allowed_org_ids` sob escopo atual e lê `charges` via `charges_system_all` com restauração garantida de `app.current_scope` — funciona em Neon, Docker local e Supabase sem exigir `BYPASSRLS` no owner. |

### 1.4 Nota sobre o Schema (`Organization.usesAsaas`)
Em [schema.prisma](file:///c:/apps/khroma/prisma/schema.prisma#L40-L41), `usesAsaas` possui `@default(true)` mesmo quando `paymentFlow` é `null` ou `'VIA_INTEGRADOR'`. A regra canônica de todo este spec (alinhada a [hierarchy-payment-rules.ts](file:///c:/apps/khroma/src/modules/hierarchy/domain/hierarchy-payment-rules.ts)) é **sempre**:
```ts
const asaasEnabled = org.paymentFlow === 'DIRETO' && org.usesAsaas;
```
Nunca confie apenas em `org.usesAsaas` isoladamente.

---

## 2. Banco de Dados e RLS (Migration Aditiva)

### 2.1 Por que função PL/pgSQL em vez de view simples
- `charges` possui `ENABLE` + `FORCE ROW LEVEL SECURITY` ([migration.sql](file:///c:/apps/khroma/prisma/migrations/20261120222448_f4_financial_engine/migration.sql#L198-L199)). Em PostgreSQL, uma view sem `security_invoker` ainda sofre a policy `charges_gestor_portfolio` se o owner não possuir `BYPASSRLS`, devolvendo **0 linhas** para `INTEGRADOR_ASAAS`.
- Além disso, `organizations` **não** possui policy `SYSTEM` (possui apenas `tenant_isolation`, `support_global`, `manager_portfolio` e `integrator_read_manager`).
- A função abaixo resolve ambos os pontos sem relaxar `charges_gestor_portfolio` e sem depender de `BYPASSRLS`:
  1. Valida `app.current_scope` (`'GESTOR'` ou `'SUPORTE'`) **e** `users.role::text = v_scope` via `app.current_actor_id` (barra `COORDENADOR` e `ESTOQUISTA`).
  2. Resolve `v_allowed_org_ids` na tabela `organizations` **enquanto ainda está** no escopo `'GESTOR'`/`'SUPORTE'`.
  3. Troca `app.current_scope` para `'SYSTEM'` (escopo local de transação, passando por `charges_system_all`), lê **exclusivamente** as 14 colunas não monetárias de `charges` filtrando `c."organization_id" = ANY(v_allowed_org_ids)` (sem subquery em `organizations` durante o escopo `SYSTEM`), e **restaura** `app.current_scope` no fim e no bloco `EXCEPTION WHEN OTHERS`.

### 2.2 Nova migration: `prisma/migrations/<timestamp>_f40_gestor_charge_health_fn/migration.sql`

- **Tipo:** aditiva e reversível (`DROP FUNCTION IF EXISTS public.list_gestor_charge_health(UUID[])`).
- **Sem alterações em `prisma/schema.prisma`** e sem migração de dados para `paymentFlow = DIRETO`.

```sql
CREATE OR REPLACE FUNCTION public.list_gestor_charge_health(
  p_organization_ids UUID[] DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  organization_id UUID,
  consumer_account_id UUID,
  channel charge_channel,
  status charge_status,
  period CHAR(7),
  due_date TIMESTAMPTZ(3),
  paid_at TIMESTAMPTZ(3),
  installment_number INTEGER,
  total_installments INTEGER,
  installment_label VARCHAR(200),
  settlement_source charge_settlement_source,
  last_synced_at TIMESTAMPTZ(3),
  created_at TIMESTAMPTZ(3)
)
LANGUAGE plpgsql
VOLATILE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_prev_scope TEXT := COALESCE(current_setting('app.current_scope', true), '');
  v_org_id UUID := NULLIF(current_setting('app.current_organization_id', true), '')::uuid;
  v_actor_id UUID := NULLIF(current_setting('app.current_actor_id', true), '')::uuid;
  v_allowed_org_ids UUID[];
BEGIN
  IF v_prev_scope NOT IN ('GESTOR', 'SUPORTE')
     OR v_actor_id IS NULL
     OR (v_prev_scope = 'GESTOR' AND v_org_id IS NULL) THEN
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM "users" u
    WHERE u."id" = v_actor_id
      AND u."deleted_at" IS NULL
      AND u."status" = 'ACTIVE'
      AND u."role"::text = v_prev_scope
      AND (v_prev_scope = 'SUPORTE' OR u."organization_id" = v_org_id)
  ) THEN
    RETURN;
  END IF;

  SELECT ARRAY_AGG(o."id")
  INTO v_allowed_org_ids
  FROM "organizations" o
  WHERE o."deleted_at" IS NULL
    AND (p_organization_ids IS NULL OR o."id" = ANY(p_organization_ids))
    AND (v_prev_scope = 'SUPORTE' OR o."manager_id" = v_org_id);

  IF v_allowed_org_ids IS NULL OR array_length(v_allowed_org_ids, 1) IS NULL THEN
    RETURN;
  END IF;

  PERFORM set_config('app.current_scope', 'SYSTEM', true);
  BEGIN
    RETURN QUERY
    SELECT
      c."id",
      c."organization_id",
      c."consumer_account_id",
      c."channel",
      c."status",
      c."period",
      c."due_date",
      c."paid_at",
      c."installment_number",
      c."total_installments",
      c."installment_label",
      c."settlement_source",
      c."last_synced_at",
      c."created_at"
    FROM "charges" c
    WHERE c."deleted_at" IS NULL
      AND c."is_sandbox" = false
      AND c."split" = 'UNICO'
      AND c."organization_id" = ANY(v_allowed_org_ids);
  EXCEPTION WHEN OTHERS THEN
    PERFORM set_config('app.current_scope', v_prev_scope, true);
    RAISE;
  END;

  PERFORM set_config('app.current_scope', v_prev_scope, true);
END;
$$;

-- Revogação defensiva caso o ambiente use roles PostgREST (Supabase).
-- Em Neon/Docker sem essas roles, o bloco é no-op e a role da aplicação mantém EXECUTE.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.list_gestor_charge_health(UUID[]) FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.list_gestor_charge_health(UUID[]) FROM authenticated';
  END IF;
END;
$$;
```

- **Por que `VOLATILE` (não `STABLE`):** `set_config(...)` altera configuração de transação; `VOLATILE` garante compatibilidade sem erro de runtime no PostgreSQL.
- **Colunas fisicamente ausentes:** `total_amount`, `asaas_invoice_url`, `asaas_charge_id`, `manual_payment_method` e `confirmed_by` não existem no tipo de retorno da função.
- **Uso duplo:**
  1. Leitura de saúde financeira, clientes e ficha de parcelas (incluindo `INTEGRADOR_ASAAS`) dentro de `executeTenantTransaction`.
  2. Checagem de cobranças abertas em `updateIntegrator` ([integrator-update-service.ts](file:///c:/apps/khroma/src/modules/hierarchy/server/integrator-update-service.ts)) mesmo quando executado por `GESTOR`.

---

## 3. Regras de Domínio Puras (`src/modules/billing/domain/`)

Divididas em **3 arquivos** para respeitar com folga o limite R-03 de **60 linhas** por `domain/*.ts`. Zero I/O, zero Prisma, zero framework (R-05).

### 3.1 `gestor-asaas-status-rules.ts` (≤ 60 linhas)
Classificação dos 4 estados de conexão Asaas (`GestorAsaasConnectionState`) e frescor da revisão:

| Estado | Condição (`asaasEnabled = paymentFlow === 'DIRETO' && usesAsaas`) | Atenção? | Rótulo UI |
|---|---|:---:|---|
| `NAO_USA` | `asaasEnabled === false` | Não | `Não usa Asaas` |
| `HABILITADO_NAO_CONECTADO` | `asaasEnabled === true` e (`asaasAccount === null` ou `status === 'DISCONNECTED'`) | **Sim** | `Pendente conexão` |
| `CONECTADO` | `asaasEnabled === true` e `status === 'CONNECTED'` | Não *(salvo sync antigo)* | `Conectado` |
| `ERRO_CONEXAO` | `asaasEnabled === true` e `status IN ('INVALID_KEY', 'ACCOUNT_PENDING', 'WEBHOOK_ERROR')` | **Sim** | `Erro na conexão` |

- **Revisão antiga (`isSyncStale`):** `true` quando `connectionState === 'CONECTADO'` e (`lastSyncAt === null` ou dias corridos em `America/Sao_Paulo` desde `lastSyncAt` > **7**).

### 3.2 `gestor-overdue-rules.ts` (≤ 60 linhas)
Fuso horário **`America/Sao_Paulo`**, faixas de atraso (`OverdueBucket`) e origem (`PaymentOriginLabel`):
- Helper puro `getSaoPauloDateParts(date)` usando `Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })` (retorna `YYYY-MM-DD` e `period = YYYY-MM`).
- Considera-se **atrasada** a parcela com `status === 'VENCIDA'` ou (`status === 'EMITIDA'` e `dateKey(dueDate) < dateKey(now)`).
- `daysOverdue = Math.max(0, diffCalendarDays(dateKey(now), dateKey(dueDate)))`. *(Para `PAGA`, `CANCELADA` ou `ESTORNADA`, `daysOverdue = 0`.)*

| Faixa (`OverdueBucket`) | Condição |
|---|---|
| `EM_DIA` | `status === 'PAGA'` ou `daysOverdue <= 0` |
| `ATRASO_1_30` | `1 <= daysOverdue <= 30` |
| `ATRASO_31_60` | `31 <= daysOverdue <= 60` |
| `ATRASO_60_MAIS` | `daysOverdue > 60` |

- **Origem do pagamento (`PaymentOriginLabel`):**
  - `ASAAS_WEBHOOK` ou `ASAAS_SYNC` → `'Asaas'`
  - `MANUAL` → `'Baixa manual'`
  - `null` → `'—'`

### 3.3 `gestor-health-rules.ts` (≤ 60 linhas)
Saúde de fechamento, semáforo do integrador e adimplência em quantidade:
- **Fechamento (`ClosingHealthStatus`)** baseado no `ClosingReport` não `CANCELADO`/`SUBSTITUIDO` mais recente (`orderBy: [{ period: 'desc' }, { version: 'desc' }]`):
  - `ATRASADO`: `status === 'VENCIDO'` ou (`status IN ('GERADO', 'AGUARDANDO_RESOLUCAO', 'AGUARDANDO_PAGAMENTO')` e `(cutoffDate ?? dueDate) !== null` e `dateKey(cutoffDate ?? dueDate) < dateKey(now)`)
  - `PENDENTE`: `status IN ('GERADO', 'AGUARDANDO_RESOLUCAO', 'AGUARDANDO_PAGAMENTO')` e (dentro do prazo **ou** com `cutoffDate` e `dueDate` ambos `null`, sem passar `null` para `dateKey`)
  - `EM_DIA`: `status === 'QUITADO'` ou sem fechamento pendente/atrasado
- **Semáforo (`HealthSemaphore`):**
  - `VERMELHO`: fechamento `ATRASADO` **ou** `ERRO_CONEXAO` **ou** (`overdue31to60Count + overdue60PlusCount > 0`)
  - `AMARELO`: `HABILITADO_NAO_CONECTADO` **ou** `overdue1to30Count > 0` **ou** fechamento `PENDENTE` **ou** `openDisputesCount > 0` **ou** `isSyncStale === true`
  - `VERDE`: caso contrário
- **Adimplência do mês corrente (em quantidade):** parcelas com `period === currentPeriod` (`America/Sao_Paulo`) e `status !== 'CANCELADA'`. `ratePercent = totalCount === 0 ? null : Math.round((paidCount / totalCount) * 100)`. Rótulo UI: `"28 de 30 pagas"` (ou `"Sem parcelas no mês"` / `—`).
- **Evolução dos últimos 6 meses:** por mês (`AAAA-MM` até `currentPeriod`), `paidCount`, `totalCount`, `ratePercent` e status do fechamento correspondente (filtrando `status NOT IN ('CANCELADO', 'SUBSTITUIDO')` e desempatando por `version DESC` quando houver mais de um relatório no mesmo período).

---

## 4. Gate de `usesAsaas` no Fluxo do Integrador e do Gestor

1. **`resolveIntegratorAsaasTarget` + `assertAsaasEnabledForTarget`** ([integrator-asaas-scope.ts](file:///c:/apps/khroma/src/modules/billing/server/integrator-asaas-scope.ts), 51 linhas):
   - Incluir `paymentFlow` e `usesAsaas` no `select` de `organization`.
   - Retornar `{ integratorId, integratorName, usesAsaas: org.paymentFlow === 'DIRETO' && org.usesAsaas }` **sem lançar erro** quando `usesAsaas === false` (preserva `getIntegratorAsaasAccountSummary` e `disconnectIntegratorAsaasAccount`).
   - Exportar `assertAsaasEnabledForTarget(target)` que lança `ForbiddenError('O uso do Asaas não está habilitado para este integrador. Solicite a habilitação ao seu Gestor.')` quando `!target.usesAsaas`.
2. **Tipos e persistência** ([integrator-asaas-account-types.ts] novo + [integrator-asaas-account-persist.ts](file:///c:/apps/khroma/src/modules/billing/server/integrator-asaas-account-persist.ts), hoje 98 linhas / ~93 sig.):
   - Extrair `IntegratorAsaasAccountSummary` e `EMPTY_ASAAS_SUMMARY` para `integrator-asaas-account-types.ts` (≤ 60) e adicionar `usesAsaas: boolean` (`false` em `EMPTY_ASAAS_SUMMARY`).
   - Atualizar assinatura de `toAsaasAccountSummary(record, usesAsaas: boolean)` e retornar `usesAsaas: true` em `saveAsaasConnectSuccess(input)` (pois `connectIntegratorAsaasAccount` já exige `target.usesAsaas === true`).
   - **Early return em `getIntegratorAsaasAccountSummary` (B2):** em [integrator-asaas-account-service.ts](file:///c:/apps/khroma/src/modules/billing/server/integrator-asaas-account-service.ts#L38-L39), retornar `{ ...EMPTY_ASAAS_SUMMARY, usesAsaas: target.usesAsaas }` quando `!record || record.deletedAt !== null`, e `toAsaasAccountSummary(record, target.usesAsaas)` caso contrário *(impede bloquear o primeiro onboarding de integradores recém-habilitados)*.
   - Manter o re-export `export type { IntegratorAsaasAccountSummary }` em [integrator-asaas-account-service.ts](file:///c:/apps/khroma/src/modules/billing/server/integrator-asaas-account-service.ts) (preservando os imports existentes de UI).
3. **Bloqueio de conexão, teste Pix e geração/regeneração de links (B1):**
   - Extrair `validateKeyAndWebhook` + `isAccountPending` de [integrator-asaas-account-service.ts](file:///c:/apps/khroma/src/modules/billing/server/integrator-asaas-account-service.ts) (hoje 106 linhas / ~99 sig.) para `integrator-asaas-connect-validate.ts` (≤ 100).
   - Em `connectIntegratorAsaasAccount`: chamar `assertAsaasEnabledForTarget(target)`.
   - Em `createIntegratorAsaasTestCharge` ([integrator-asaas-test-charge-service.ts](file:///c:/apps/khroma/src/modules/billing/server/integrator-asaas-test-charge-service.ts), 86 linhas): chamar `assertAsaasEnabledForTarget(target)`.
   - Em `prepareIntegratorAsaasCharge` ([integrator-asaas-charge-persist.ts](file:///c:/apps/khroma/src/modules/billing/server/integrator-asaas-charge-persist.ts)): incluir `paymentFlow` e `usesAsaas` no `select` de `organization` e lançar `ForbiddenError('O uso do Asaas não está habilitado para este integrador.')` quando `!(org.paymentFlow === 'DIRETO' && org.usesAsaas)`. Impede emissão/regeneração de novos links mesmo se uma chave conectada anteriormente permanecer no banco após a desmarcação.
   - Em `regenerateIntegratorAsaasChargeLink` ([integrator-asaas-charge-service.ts](file:///c:/apps/khroma/src/modules/billing/server/integrator-asaas-charge-service.ts#L60-L91), hoje 91 linhas / ~87 sig.): na transação inicial, buscar `organization` (`select: { paymentFlow: true, usesAsaas: true }`) e lançar `ForbiddenError` quando `!(org?.paymentFlow === 'DIRETO' && org.usesAsaas)` **antes** de qualquer chamada a `deletePayment`/`getPayment` ou `tx.charge.update` *(impede apagar cobrança real no Asaas e cancelar parcela local antes do gate)*.
   - *Nota sobre sync manual:* `syncSingleIntegratorAsaasCharge` e `syncIntegratorAsaasCharges` permanecem permitidos para consulta de histórico caso haja cobranças anteriores; a UI apenas oculta `AsaasSyncBar` quando `!usesAsaas`.
4. **UI do Integrador (`/painel/financeiro`) e Onboarding Assistido:**
   - Em `/painel/financeiro` ([page.tsx](file:///c:/apps/khroma/src/app/painel/financeiro/page.tsx) e [financeiro-tabs.tsx](file:///c:/apps/khroma/src/app/painel/financeiro/components/financeiro-tabs.tsx)): quando `!asaasAccount?.usesAsaas`, ocultar **`AsaasHealthBanner`**, **`AsaasAccountCard`**, **`AsaasSyncBar`** e **`AsaasGenerateLinkForm`**, exibindo aviso curto de cobrança própria e mantendo o histórico somente leitura.
   - Em [integrator-asaas-onboarding-panel.tsx](file:///c:/apps/khroma/src/app/painel/faturamento/components/integrator-asaas-onboarding-panel.tsx) (e `/painel/faturamento/integradores/[integratorId]/asaas/page.tsx`): quando `!account.usesAsaas`, exibir aviso de que o Asaas não está habilitado no cadastro do integrador em vez do formulário de chave.
5. **Edição do Integrador e trava de papel (B2):**
   - Em [integrator-update-service.ts](file:///c:/apps/khroma/src/modules/hierarchy/server/integrator-update-service.ts): exigir explicitamente `if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') throw new ForbiddenError('Apenas Gestor ou Suporte pode alterar dados do integrador.');` *(impede que `INTEGRADOR`, que possui `organization:update`, chame o serviço diretamente e burle `assertNoOpenIntegratorAsaasCharges` via 0 linhas retornadas por `list_gestor_charge_health`)*.
   - Ao detectar `org.paymentFlow === 'DIRETO' && org.usesAsaas && input.paymentFlow === 'VIA_INTEGRADOR'`, chamar `assertNoOpenIntegratorAsaasCharges(tx, session, org.id)` em `integrator-asaas-disable-guard.ts`, que valida defensivamente `session.role === 'GESTOR' || session.role === 'SUPORTE'` e consulta `public.list_gestor_charge_health(ARRAY[org.id]::uuid[])` filtrando `channel = 'INTEGRADOR_ASAAS'` e `status IN ('EMITIDA', 'VENCIDA')`. Se `count > 0`, lançar `ConflictError('Não é possível desativar o Asaas enquanto houver cobranças pendentes ou vencidas para este integrador.')`.
   - Atualizar textos de `PaymentFlowField` em [integrator-fields.tsx](file:///c:/apps/khroma/src/app/painel/components/integrator-fields.tsx) para refletir o novo significado de `DIRETO` ("Asaas próprio do integrador, taxa de R$ 2,00 no fechamento mensal").

---

## 5. Arquitetura de UI, Rotas e Menu do Gestor

Todos os componentes usam design tokens (R-12), acessibilidade semântica (R-13), zero `alert/confirm/prompt` (R-29) e zero dado fabricado (R-52).

### 5.1 Escopo de Acesso nas Rotas (B1)
- `/painel/saude-financeira`, `/painel/gestores/integrador/[integratorId]` e `/painel/gestores/integrador/[integratorId]/clientes/[consumerId]`: exigir **`session.role === 'GESTOR' || session.role === 'SUPORTE'`** (outros papéis, incluindo `COORDENADOR`, `ESTOQUISTA`, `INTEGRADOR` e `FUNCIONARIO`, são redirecionados para `/painel`).
- `getIntegratorConsumersOverview` exige `session.role === 'GESTOR' || session.role === 'SUPORTE'` (e `billing:read` para ler a função SQL de parcelas).

### 5.2 Menu Lateral ([sidebar-nav-sections.tsx](file:///c:/apps/khroma/src/app/painel/components/sidebar-nav-sections.tsx))
Em `'Minha carteira'`:
- `Resumo da Carteira` (`/painel`)
- `Saúde Financeira` (`/painel/saude-financeira`) ← **novo**
- `Leads da Região` (`/painel/meus-leads`)
- `Extrato de Repasse` (`/painel/extrato`)

### 5.3 Resumo da Carteira (`/painel` — `GestorOverview`)
- Indicador `"Atualizado em <data/hora>"` no cabeçalho.
- **Prop `team` removida de `GestorOverview`** (gestão da equipe continua em `/painel/equipe` via `QuickActionsGrid` e menu lateral; evita prop morta).
- **Faixa "Precisa de atenção agora"** (itens clicáveis com contadores; exibe apenas itens `> 0`, ou `"Carteira em dia — nenhum alerta crítico no momento"` quando todos forem `0`):
  - Fechamento atrasado → `/painel/saude-financeira?filtro=fechamento_atrasado`
  - Asaas não conectado ou com erro → `/painel/saude-financeira?filtro=asaas_atencao`
  - Clientes com parcela atrasada > 30 dias → `/painel/saude-financeira?aba=clientes&filtro=atraso_30_mais`
  - Contestações aguardando decisão → `/painel/contestacoes`
  - Leads sem delegação (`assignedOrgId = session.organizationId` e `status = 'NEW'`, **ou** `status = 'UNROUTED'` em DDD ativo de `ddd_routes` do gestor) → `/painel/meus-leads` *(alinhado a `listLeads` em [lead-read-service.ts](file:///c:/apps/khroma/src/modules/leads/server/lead-read-service.ts), atualizado na Fatia 3 para também exibir esses `UNROUTED`)*
- **KPIs (5 cards, zero valores monetários):**
  1. Integradores ativos
  2. Adimplência da carteira (`%` + `"X de Y pagas"` no mês)
  3. Parcelas em atraso (total + faixas `1–30d`, `31–60d`, `>60d`)
  4. Clientes ativos e licenças ligadas
  5. Contestações abertas (`ClosingReportDispute.status = 'ABERTA'`)
- **Atalhos rápidos (`QuickActionsGrid`):** mantidos como hoje.
- **Tabela de saúde dos integradores (`GestorHealthTable`, reutilizada em `/painel/saude-financeira`):**
  - Colunas: Integrador (link para detalhe), Clientes, Conexão Asaas (4 estados), Adimplência do mês (`X de Y pagas`), Parcelas em atraso, Fechamento SUPORTE (`Em dia` / `Pendente` / `Atrasado`), Contestações abertas.
  - Ordenação clicável + toggle `"Só quem precisa de atenção"` (`VERMELHO`/`AMARELO`) + destaque discreto para `isSyncStale` (`"Revisão pendente > 7 dias"`).

### 5.4 Tela Saúde Financeira (`/painel/saude-financeira`)
- Quando acessada por `SUPORTE`, exibe **toda a rede** (e o alerta de leads inclui `status IN ('NEW', 'UNROUTED')` globais).
- Query params: `aba` (`integradores` | `clientes`), `filtro` (`fechamento_atrasado` | `asaas_atencao` | `atraso_30_mais` | `atencao`), `faixa` (`1_30` | `31_60` | `60_mais`), `integrador` (UUID).
- Aba **Integradores:** reutiliza `GestorHealthTable`.
- Aba **Clientes:** lista consolidada de clientes em atenção (link para ficha), integrador, parcela atual (`x/y`), status, dias de atraso/faixa e origem (`Asaas` / `Baixa manual`).
- Banner `"Atualizado em <data/hora>"`, destaque de revisão antiga (`> 7 dias` ou nula), **sem botão de sincronizar**.

### 5.5 Detalhe do Integrador (`/painel/gestores/integrador/[integratorId]`) em 4 Abas
- Em caso de erro/acesso negado no `catch` da página, redirecionar `GESTOR` para `/painel/saude-financeira` (mantendo `/painel/gestores` para `SUPORTE`).
1. **Saúde:** evolução dos últimos 6 meses (adimplência em quantidade/`%` e fechamentos — zero valores), card de conexão Asaas (4 estados + link para `/painel/faturamento/integradores/[integratorId]/asaas` quando `asaasEnabled === true`), `"Última revisão feita pelo integrador"` (sem botão de sync).
2. **Clientes:** tabela (`IntegratorConsumersOverview` + `IntegratorConsumerOverviewRow`) com cliente (link para ficha), parcela atual (`x/y`), status, dias/faixa, origem (`Asaas` / `Baixa manual`), licenças e GPS — **zero valores**. Filtro `"Em atraso"`.
3. **Equipamentos:** `InventoryContainer` existente.
4. **Alterações:** `IntegratorChangesList` existente.

### 5.6 Ficha do Cliente — Gestor (`/painel/gestores/integrador/[integratorId]/clientes/[consumerId]`)
- Validação anti-IDOR: `integratorId` pertence à carteira do gestor e `consumerId` pertence a `integratorId`.
- Resumo cadastral (nome, documento mascarado, DDD, licenças ligadas/desligadas, GPS) + histórico de parcelas via `list_gestor_charge_health`: identificação (`installmentLabel`), parcela (`x/y`), competência (`period`), vencimento (`dueDate`), status, dias de atraso, data de pagamento (`paidAt`), origem (`Asaas` / `Baixa manual`) — **zero valores monetários**.
- Link de retorno para `/painel/gestores/integrador/[integratorId]?aba=clientes`.

---

## 6. Mapa de Arquivos, Papéis e Limites R-03 (STE-DEV 3.4.1)

**Política de lint:** zero diretivas `eslint-disable`, `@ts-ignore`, `@ts-expect-error` ou `ste-exception`. Nenhum arquivo excede o limite do seu tipo.

### 6.1 Banco e Domínio

| Arquivo | Ação | Papel único | Limite R-03 |
|---|:-:|---|:-:|
| `prisma/migrations/<timestamp>_f40_gestor_charge_health_fn/migration.sql` | Criar | Função `public.list_gestor_charge_health` (sem valores, checa `users.role`, compatível com `FORCE RLS`) | SQL |
| `src/modules/billing/domain/gestor-asaas-status-rules.ts` | Criar | 4 estados de conexão Asaas e detecção de sync antigo (> 7 dias) | 60 linhas |
| `src/modules/billing/domain/gestor-asaas-status-rules.test.ts` | Criar | Testes unitários lineares dos 4 estados e frescor | 120 linhas (cicl. ≤ 5) |
| `src/modules/billing/domain/gestor-overdue-rules.ts` | Criar | Data/competência `America/Sao_Paulo`, `daysOverdue`, `OverdueBucket` e `PaymentOriginLabel` | 60 linhas |
| `src/modules/billing/domain/gestor-overdue-rules.test.ts` | Criar | Testes unitários lineares de fuso BRT, faixas de atraso e origem | 120 linhas (cicl. ≤ 5) |
| `src/modules/billing/domain/gestor-health-rules.ts` | Criar | `ClosingHealthStatus`, `HealthSemaphore`, adimplência mensal e evolução 6 meses | 60 linhas |
| `src/modules/billing/domain/gestor-health-rules.test.ts` | Criar | Testes unitários lineares de fechamento, semáforo e adimplência | 120 linhas (cicl. ≤ 5) |

### 6.2 Servidor (Gate `usesAsaas` e Leitura de Saúde)

| Arquivo | Ação | Papel único | Limite R-03 |
|---|:-:|---|:-:|
| `src/modules/billing/server/integrator-asaas-scope.ts` | Alterar | Retornar `usesAsaas` (sem lançar) e exportar `assertAsaasEnabledForTarget` | 100 linhas |
| `src/modules/billing/server/integrator-asaas-account-types.ts` | Criar | Tipos `IntegratorAsaasAccountSummary` (com `usesAsaas`) e `EMPTY_ASAAS_SUMMARY` | 60 linhas |
| `src/modules/billing/server/integrator-asaas-account-persist.ts` | Alterar | Reutilizar tipos extraídos, `toAsaasAccountSummary(record, usesAsaas)` e retornar `usesAsaas: true` em `saveAsaasConnectSuccess` | 100 linhas |
| `src/modules/billing/server/integrator-asaas-connect-validate.ts` | Criar | Validação `getMyAccount`, `isAccountPending` e setup do webhook (extraído de `account-service`) | 100 linhas |
| `src/modules/billing/server/integrator-asaas-account-service.ts` | Alterar | Manter re-export de `IntegratorAsaasAccountSummary`, propagar `target.usesAsaas` no early return (`record === null`) e em `toAsaasAccountSummary`, chamar `assertAsaasEnabledForTarget` na conexão e delegar validação | 100 linhas |
| `src/modules/billing/server/integrator-asaas-account-service.test.ts` | Alterar | Atualizar mock de `organization.findFirst` com `paymentFlow: 'DIRETO', usesAsaas: true` | 120 linhas (cicl. ≤ 5) |
| `src/modules/billing/server/integrator-asaas-charge-persist.ts` | Alterar | Validar `paymentFlow === 'DIRETO' && usesAsaas` em `prepareIntegratorAsaasCharge` (bloqueia novos links) | 100 linhas |
| `src/modules/billing/server/integrator-asaas-charge-service.ts` | Alterar | Validar `paymentFlow === 'DIRETO' && usesAsaas` na transação inicial de `regenerateIntegratorAsaasChargeLink` antes de `deletePayment`/cancelamento | 100 linhas |
| `src/modules/billing/server/integrator-asaas-test-charge-service.ts` | Alterar | Chamar `assertAsaasEnabledForTarget` antes de criar Pix teste de R$ 5,00 | 100 linhas |
| `src/modules/billing/server/integrator-asaas-gate.test.ts` | Criar | Testes de `getIntegratorAsaasAccountSummary` (`record === null`, `usesAsaas: true/false`), bloqueio de conexão, Pix teste, geração e regeneração (0 chamadas a `deletePayment`/`charge.update`) | 120 linhas (cicl. ≤ 5) |
| `src/modules/hierarchy/server/integrator-asaas-disable-guard.ts` | Criar | Validar papel `GESTOR`/`SUPORTE`, consultar `list_gestor_charge_health` e bloquear `DIRETO` → `VIA_INTEGRADOR` com abertas | 100 linhas |
| `src/modules/hierarchy/server/integrator-asaas-disable-guard.test.ts` | Criar | Testes de bloqueio com abertas, papel inválido e permissão sem abertas | 120 linhas (cicl. ≤ 5) |
| `src/modules/hierarchy/server/integrator-update-service.ts` | Alterar | Exigir `GESTOR`/`SUPORTE` e invocar `assertNoOpenIntegratorAsaasCharges` na desmarcação | 100 linhas |
| `src/modules/leads/server/lead-read-service.ts` | Alterar | Para `GESTOR`, incluir `UNROUTED` dos DDDs ativos em `ddd_routes` (tratando `activeDdds.length === 0`) | 100 linhas |
| `src/modules/billing/server/gestor-health-repository.ts` | Criar | Queries Prisma/`$queryRaw` (`list_gestor_charge_health`, `ClosingReport` com desempate `period/version`, `ClosingReportDispute`, `IntegratorAsaasAccount`, `DddRoute` + `Lead` escopado, `ConsumerAccount`) | 150 linhas |
| `src/modules/billing/server/gestor-health-read-service.ts` | Criar | Orquestração da carteira, 5 KPIs, alertas, evolução 6 meses e filtros (zero `totalAmount`) | 100 linhas |
| `src/modules/billing/server/gestor-health-read-service.test.ts` | Criar | Testes de agregação, privacidade (sem `totalAmount`), escopo de leads (`activeDdds.length === 0` e `responsibleOrgId`) e filtros | 120 linhas (cicl. ≤ 5) |
| `src/modules/billing/server/gestor-consumer-sheet-read.ts` | Criar | Leitura da ficha do cliente via `list_gestor_charge_health` + anti-IDOR | 100 linhas |
| `src/modules/billing/server/gestor-consumer-sheet-read.test.ts` | Criar | Testes de privacidade (sem valores) e anti-IDOR | 120 linhas (cicl. ≤ 5) |
| `src/modules/hierarchy/server/gestor-integrator-overview-mapper.ts` | Criar | Mapeamento de parcela `x/y`, status, dias/faixa e origem sem `latestChargeAmount` | 100 linhas |
| `src/modules/hierarchy/server/gestor-integrator-overview-read.ts` | Alterar | Exigir `GESTOR`/`SUPORTE` (`billing:read`), consultar `list_gestor_charge_health` e delegar ao mapper | 100 linhas |

### 6.3 UIs, Rotas e Componentes

| Arquivo | Ação | Papel único | Limite R-03 |
|---|:-:|---|:-:|
| `src/app/painel/components/integrator-fields.tsx` | Alterar | Atualizar rótulos de `PaymentFlowField` para Asaas próprio do integrador | 100 linhas |
| `src/app/painel/financeiro/page.tsx` | Alterar | Ocultar `AsaasHealthBanner` quando `!asaasAccount?.usesAsaas` | 100 linhas |
| `src/app/painel/financeiro/components/financeiro-tabs.tsx` | Alterar | Ocultar `AsaasAccountCard`, `AsaasSyncBar` e `AsaasGenerateLinkForm` quando `!asaasAccount?.usesAsaas` | 100 linhas |
| `src/app/painel/faturamento/components/integrator-asaas-onboarding-panel.tsx` | Alterar | Quando `!account.usesAsaas`, exibir aviso de desabilitado em vez do formulário de chave | 100 linhas |
| `src/app/painel/components/integrators-table.tsx` | Remover | Removido na Fatia 4 (R-48, uso exclusivo de `gestor-overview.tsx` confirmado) | — |
| `src/app/painel/components/sidebar-nav-sections.tsx` | Alterar | Adicionar item `Saúde Financeira` em `Minha carteira` | 100 linhas |
| `src/app/painel/components/overview/painel-overview-loader.ts` | Alterar | Carregar payload de saúde financeira na home do `GESTOR` | 100 linhas |
| `src/app/painel/page.tsx` | Alterar | Passar dados de saúde para `GestorOverview` (sem `team`) | 100 linhas |
| `src/app/painel/components/gestor-overview.tsx` | Alterar | Compor faixa de atenção, 5 KPIs, atalhos e `GestorHealthTable` | 100 linhas |
| `src/app/painel/components/gestor-attention-banner.tsx` | Criar | Faixa clicável "Precisa de atenção agora" | 100 linhas |
| `src/app/painel/components/gestor-kpi-grid.tsx` | Alterar | 5 KPIs sem valores monetários | 100 linhas |
| `src/app/painel/components/gestor-health-semaphore-badge.tsx` | Criar | Badges de semáforo e dos 4 estados Asaas | 100 linhas |
| `src/app/painel/components/gestor-health-table.tsx` | Criar | Tabela ordenável e filtrável de integradores com semáforo (**reutilizada** em `/painel` e `/painel/saude-financeira`) | 100 linhas |
| `src/app/painel/components/gestor-health-table-row.tsx` | Criar | Linha da tabela de saúde com destaque `isSyncStale` | 100 linhas |
| `src/app/painel/saude-financeira/page.tsx` | Criar | Rota SSR consolidada (restrita a `GESTOR`/`SUPORTE`, filtros via query string) | 100 linhas |
| `src/app/painel/saude-financeira/components/saude-financeira-tabs.tsx` | Criar | Abas Integradores (`GestorHealthTable`) / Clientes, frescor e filtros | 100 linhas |
| `src/app/painel/saude-financeira/components/saude-clientes-table.tsx` | Criar | Tabela de clientes em atenção (sem valores) | 100 linhas |
| `src/app/painel/gestores/integrador/[integratorId]/page.tsx` | Alterar | Restringir a `GESTOR`/`SUPORTE`, carregar saúde + overview + inventário + alterações | 100 linhas |
| `src/app/painel/gestores/components/integrator-detail-tabs.tsx` | Criar | 4 abas: Saúde, Clientes, Equipamentos, Alterações | 100 linhas |
| `src/app/painel/gestores/components/integrator-health-tab.tsx` | Criar | Evolução 6 meses (sem valores), conexão Asaas, link onboarding e última revisão | 100 linhas |
| `src/app/painel/gestores/components/integrator-consumers-overview.tsx` | Alterar | Container com filtro `"Em atraso"` (sem `formatMoney`/`latestChargeAmount`) | 100 linhas |
| `src/app/painel/gestores/components/integrator-consumer-overview-row.tsx` | Criar | Linha da tabela de clientes com link para ficha, `x/y`, atraso, origem e GPS | 100 linhas |
| `src/app/painel/gestores/integrador/[integratorId]/clientes/[consumerId]/page.tsx` | Criar | Ficha do cliente (restrita a `GESTOR`/`SUPORTE`, anti-IDOR, sem valores) | 100 linhas |
| `src/app/painel/gestores/integrador/[integratorId]/clientes/[consumerId]/components/consumer-installments-table.tsx` | Criar | Tabela do histórico de parcelas (sem valores) | 100 linhas |

---

## 7. Plano de Fatias Verticais, Testes e Critérios de Aceite

### Fatia 1 — Função SQL + Regras de Domínio Puras
- Criar migration `f40_gestor_charge_health_fn`.
- Criar `gestor-asaas-status-rules.ts`, `gestor-overdue-rules.ts`, `gestor-health-rules.ts` + testes unitários lineares.
- **Critério:** 100% dos testes verdes cobrindo 4 estados Asaas, sync antigo (> 7 dias), fuso `America/Sao_Paulo`, faixas `1–30`/`31–60`/`>60`, fechamento, semáforo e adimplência em quantidade.

### Fatia 2 — Gate `usesAsaas` e Bloqueio de Desmarcação
- Atualizar `integrator-asaas-scope.ts`, extrair `integrator-asaas-account-types.ts` e `integrator-asaas-connect-validate.ts`, atualizar `integrator-asaas-account-persist.ts`, `integrator-asaas-account-service.ts`, `integrator-asaas-account-service.test.ts`, `integrator-asaas-charge-persist.ts`, `integrator-asaas-charge-service.ts`, `integrator-asaas-test-charge-service.ts`, criar `integrator-asaas-disable-guard.ts`, atualizar `integrator-update-service.ts`, `integrator-fields.tsx`, `/painel/financeiro` (`page.tsx` e `financeiro-tabs.tsx`) e `integrator-asaas-onboarding-panel.tsx`.
- **Critério:** `usesAsaas === false` bloqueia conexão, Pix teste, geração e regeneração (antes de `deletePayment`/cancelamento) (`403`) e oculta banners/formulários Asaas; `record === null` com `usesAsaas === true` libera o primeiro onboarding; `INTEGRADOR` é bloqueado em `updateIntegrator` (`403`); desmarcar `DIRETO` com cobranças abertas retorna `409`; sem abertas, permite desmarcar preservando histórico.

### Fatia 3 — Serviços de Leitura de Saúde e Remoção de Valores
- Atualizar `lead-read-service.ts` (incluir `UNROUTED` dos DDDs ativos do gestor), criar `gestor-health-repository.ts`, `gestor-health-read-service.ts`, `gestor-consumer-sheet-read.ts`, `gestor-integrator-overview-mapper.ts` e refatorar `gestor-integrator-overview-read.ts`.
- **Critério:** zero `totalAmount`/`latestChargeAmount` em qualquer DTO do Gestor; `COORDENADOR`/`ESTOQUISTA` bloqueados; leads filtrados por `assignedOrgId` (`NEW`) + `ddd_routes` (`UNROUTED`) com paridade entre alerta e `/painel/meus-leads`; `INTEGRADOR_ASAAS` aparece na saúde e na ficha do cliente sem vazar valor.

### Fatia 4 — UIs do Gestor
- Atualizar menu, `/painel` (`GestorOverview` + `GestorHealthTable` reutilizável), remover `integrators-table.tsx` (R-48), criar rota `/painel/saude-financeira`, detalhe em 4 abas (redirecionando `GESTOR` para `/painel/saude-financeira` em erro) e ficha do cliente.
- **Critério:** zero valores monetários do cliente final renderizados nas telas do Gestor; `"Atualizado em..."` e destaque de revisão antiga em todas as telas de saúde; sem botão de sync; filtros clicáveis funcionando.

### Validação Obrigatória por Fatia (EGM Fase 3)
- `rtk lint` (ESLint `3.4.1`, zero erros, zero diretivas de bypass)
- `rtk tsc` (zero erros de tipo)
- `rtk test` (suíte verde)
- Conferência de linhas R-03 e `git diff` limpo de `eslint-disable`, `@ts-ignore`, `@ts-expect-error` e `ste-exception`.

### Fora de Escopo (YAGNI)
- Alteração de `src/modules/billing/domain/closing-csv-rules.ts` ou `/painel/extrato`.
- Alteração da visão exclusiva de `SUPORTE` (`support-consumer-table-row.tsx` / `support-overview-mapper.ts`).
- Cron/jobs automáticos de sincronização Asaas ou migração de dados legados de `paymentFlow = DIRETO`.
