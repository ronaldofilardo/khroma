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
4. Após o primeiro deploy em ambiente novo, execute o bootstrap idempotente da operadora com as variáveis `SEED_SUPPORT_EMAIL` e `SEED_SUPPORT_PASSWORD` definidas no ambiente (e, se aplicável ao ambiente, `pnpm db:seed:processor` com `SEED_PROCESSOR_*` para o processador XEQMATE):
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
| `RATE_LIMIT_KEY_SECRET` | HMAC das chaves persistidas; deve ser idêntico em todas as instâncias. | Rotacionar muda todos os buckets e reinicia as janelas ativas; coordene em janela controlada. Configure no ambiente local e na Vercel. |

---

## 4. Diagnóstico Rápido de Incidentes

### Webhook Asaas não está dando baixa
1. Verifique se `ASAAS_WEBHOOK_SECRET` e `ASAAS_API_KEY` (e `ASAAS_API_URL`, se sandbox) estão corretos.
2. Consulte logs de execução da rota `/api/webhooks/asaas` (e eventos de falha).
3. Confira se o pagamento chegou para a conta da operadora ou conta Asaas própria do integrador (`INTEGRADOR_ASAAS`).

### `rate_limit_buckets` bloqueando usuários (`429`)
- O limitador distribuído usa PostgreSQL (`src/server/rate-limit-pg.ts` via `consume_rate_limit_bucket`) para login, leads, reporte de erro, webhooks, entitlement e lookups; os buckets são atômicos entre instâncias.
- `key` armazena HMAC-SHA256 de IP/UUID usando `RATE_LIMIT_KEY_SECRET`; não guarda os identificadores em claro, mas permanece dado pseudonimizado. A tabela não tem RLS.
- Em bloqueio indevido após pico/NAT compartilhado, os identificadores não podem ser distinguidos por prefixo porque as chaves são HMAC; não tente reconstruí-las nos logs. Remova apenas registros expirados ou identificados com segurança.
- Na migração de chaves antigas em claro, depois de aguardar a maior janela ativa (60 s atualmente), elimine os buckets expirados para limpar os valores legados: `DELETE FROM public.rate_limit_buckets WHERE window_ends_at <= now();`.

### Rate limit indisponível (`503`)
- Os fluxos críticos falham fechados se o PostgreSQL ou `consume_rate_limit_bucket` não retornar resultado; não há fallback em memória em produção.
- Verifique conectividade e logs `rate_limit_store_unavailable` / `rate_limit_store_invalid_result`. Após recuperar o banco, repita a requisição; não altere os buckets ativos para contornar a proteção.

### Eventos parados em `outbox_events`
- Erros reportados por usuários (`USER_ERROR_REPORT → SUPPORT_QUEUE`) e eventos assíncronos passam pelo módulo `outbox` (`src/modules/outbox/server/outbox-service.ts`).
- Cheque linhas com status pendente/erro e `correlationId` para rastrear a origem sem expor dados sensíveis.

### Falha de permissão / tabela vazia no `/painel`
- Sintoma clássico de contexto RLS ausente ou escopo incorreto.
- Confirme que o serviço roda dentro de `executeTenantTransaction` (`src/server/tenant-transaction.ts`) e que o usuário possui a permissão atômica esperada em `src/server/role-permissions.ts`.
