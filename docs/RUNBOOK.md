# Runbook Operacional — KHROMA CRM

Guia prático para **deploy, migrations remotas, rollback, rotação de segredos e diagnóstico de incidentes**.

> **Fonte única de verdade** para versão do schema e commit base: [`docs/README.md`](./README.md).  
> **Ambiente local / Dia 1:** [`docs/ONBOARDING.md`](./ONBOARDING.md).

---

## 1. Deploy e Migrations em Produção

1. Garanta o CI verde (`.github/workflows/ci.yml`: `db:generate`, `deps:check`, `docs:drift`, `audit:security` e `scripts/verificar.sh`).
2. Confirme que a variável `DIRECT_URL` (conexão direta ao PostgreSQL, **sem** PgBouncer) está configurada no ambiente de destino.
3. **Ordem segura (expand-and-contract):**
   - Primeiro aplique migrations compatíveis com a versão atual do app (`ADD COLUMN NULL`, novas tabelas, novas funções).
   - Rode no banco remoto (usa `.env`, **nunca** use `pnpm db:deploy` que força `khroma_db` local):
     ```bash
     pnpm db:deploy:remote
     ```
   - Só depois publique o código que passa a usar as novas colunas/tabelas.
   - Remoção de colunas antigas fica para um deploy posterior.
4. Após o primeiro deploy em ambiente novo, execute o bootstrap idempotente da operadora com as variáveis `SEED_SUPPORT_EMAIL` e `SEED_SUPPORT_PASSWORD` definidas no ambiente:
   ```bash
   pnpm db:seed
   ```
5. Valide login (`/entrar`), leitura no `/painel` e ausência de erros em logs do servidor.

---

## 2. Rollback (Aplicação e Banco)

### Aplicação
- Reverta para o deploy/release anterior na plataforma de hospedagem (ou `git revert <commit>` + novo deploy).
- Como migrations seguem *expand-and-contract*, o código anterior deve continuar compatível com as tabelas expandidas.

### Banco de dados
- **Não** edite ou apague migrations já aplicadas em produção.
- Para reverter uma mudança de schema ou policy RLS, crie uma **nova migration corretiva** (`pnpm db:migrate` localmente → teste → `pnpm db:deploy:remote`).
- Em incidente grave com perda/corrupção de dados, restaure o backup/point-in-time recovery (PITR) do provedor PostgreSQL (Neon) em branch isolada antes de promover.

---

## 3. Rotação de Segredos

Nomes e formatos ficam em [`.env.example`](../.env.example). Nunca versione valores reais (R-43).

| Variável | Impacto ao rotacionar | Procedimento seguro |
|---|---|---|
| `ASAAS_WEBHOOK_SECRET` | Webhooks com segredo antigo serão rejeitados (`401`). | Atualize no painel do Asaas e no ambiente em janela curta; valide reenvio de evento. |
| `ASAAS_API_KEY` | Falha na emissão/consulta de cobranças enquanto divergir. | Gere nova chave no Asaas, atualize a env, redeploy e revogue a antiga. |
| `LEAD_INGESTION_SECRET` | `POST /api/leads/ingest` é *fail-closed*. | Alinhe novo valor com a origem emissora antes de remover o antigo. |
| `XEQMATE_HMAC_SECRET` / `XEQMATE_API_TOKEN` | Integração XEQMATE é *fail-closed* fora de `test`. | Coordene janela de troca com o parceiro e atualize ambas as pontas. |
| `ACCEPTANCE_PROOF_SECRET` | Provas futuras assinadas com nova chave (mín. 16 chars). | Registre a data da rotação no controle de auditoria; mantenha histórico de validação se aplicável. |
| `FIELD_ENCRYPTION_KEY` / `FIELD_HASH_PEPPER` | **Crítico:** troca direta impede ler/buscar dados já criptografados ou hasheados. | Só rotacione com plano de re-cifragem/re-hash em lote e backup prévio verificado. |

---

## 4. Diagnóstico Rápido de Incidentes

### Webhook Asaas não está dando baixa
1. Verifique se `ASAAS_WEBHOOK_SECRET` e `ASAAS_API_KEY` (e `ASAAS_API_URL`, se sandbox) estão corretos.
2. Consulte logs de execução da rota `/api/webhooks/asaas` (e eventos de falha).
3. Confira se o pagamento chegou para a conta da operadora ou conta Asaas própria do integrador (`INTEGRADOR_ASAAS`).

### `rate_limit_buckets` bloqueando usuários (`429`)
- O limitador é híbrido: memória FIFO (`src/server/rate-limit.ts`) + PostgreSQL persistente (`src/server/rate-limit-pg.ts` via `consume_rate_limit_bucket`).
- A tabela `rate_limit_buckets` não guarda PII nem tem RLS.
- Em bloqueio indevido após pico/NAT compartilhado, inspecione as chaves recentes (ex.: `login:*`, `error-report:*`) e remova apenas os registros expirados ou do identificador afetado.

### Eventos parados em `outbox_events`
- Erros reportados por usuários (`USER_ERROR_REPORT → SUPPORT_QUEUE`) e eventos assíncronos passam pelo módulo `outbox` (`src/modules/outbox/server/outbox-service.ts`).
- Cheque linhas com status pendente/erro e `correlationId` para rastrear a origem sem expor dados sensíveis.

### Falha de permissão / tabela vazia no `/painel`
- Sintoma clássico de contexto RLS ausente ou escopo incorreto.
- Confirme que o serviço roda dentro de `executeTenantTransaction` (`src/server/tenant-transaction.ts`) e que o usuário possui a permissão atômica esperada em `src/server/role-permissions.ts`.
