# Plano de execução — achados da auditoria geral

Este documento organiza as correções e verificações recomendadas na auditoria geral. A criação do plano não executa nenhuma dessas tarefas.

## Sequência e critérios

### Fase 1 — Recuperar o gate de CI

**Prioridade:** P1
**Dependência:** nenhuma
**Status:** Concluída em 2026-12-31 (`docs/README.md` atualizado para 69 models, 50 enums e 101 migrations; `pnpm docs:drift` verde).

1. Atualizar em `docs/README.md` as contagens de models e migrations para corresponder ao schema e às migrations atuais.
2. Executar `pnpm docs:drift`.
3. Confirmar que o workflow de CI passa pela etapa de documentação.

**Aceite:** `pnpm docs:drift` termina com PASS; números documentados conferem com `prisma/schema.prisma` e `prisma/migrations/`.

### Fase 2 — Alinhar escopos RBAC/RLS e comprovar isolamento

**Prioridade:** P1
**Dependência:** ambiente de teste PostgreSQL dedicado e seguro
**Status:** Concluída para escopos e hardening de Gestor/Processador (`20261230090000_role_scoped_rls`, `20261230100000_role_scoped_rls_write_guards`, `20261230225500`–`20261230231000`, `20261231100000_f41_gestor_rls_hardening`, `20261231110000_f42_gestor_charge_health_split_and_timestamps`), validada por `pnpm db:test:rls` (`scripts/test-rls-role-scopes.mjs`) e `scripts/test-rls-gestor-hardening.mjs`.

1. Mapear papel, escopo de sessão, permissões RBAC e políticas RLS por tabela.
2. Resolver a equivalência atual de `ESTOQUISTA → SUPORTE` e dos papéis delegados. O banco deve distinguir os papéis quando uma política conceder acesso global ou de carteira.
3. Revisar a política `users_auth_read` e demais políticas que liberam leitura por escopo sem filtro de linha.
4. Decidir se o isolamento base será `AS RESTRICTIVE`, como declaram `docs/ste-dev.md` e `docs/PRD.md`; implementar ou corrigir formalmente a documentação e exceções.
5. Criar testes de integração contra PostgreSQL para as células da matriz: leitura e escrita permitidas, negadas, entre tenants e entre papéis.
6. Confirmar que a role de runtime do banco não é superuser nem tem `BYPASSRLS`.

**Aceite:** testes exercitam políticas reais, não apenas mocks; nenhum papel limitado herda acesso mais amplo sem justificativa explícita; ausência de contexto nega acesso; role de runtime verificada.

### Fase 3 — Corrigir o contrato de logout

**Prioridade:** P1
**Dependência:** nenhuma
**Status:** Concluída em `3541f26` (`src/app/api/auth/logout/route.ts` e `route.test.ts` validam revogação no banco antes de reportar sucesso e usam logging estruturado seguro).

1. Alterar `/api/auth/logout` para não retornar sucesso quando a revogação no banco falhar.
2. Definir o comportamento do cookie local quando a revogação falhar sem mascarar que a sessão pode continuar válida no servidor.
3. Remover o log bruto da exceção e registrar evento/código seguro com correlation ID.
4. Testar token revogado, sessão inexistente, falha de banco e resposta HTTP.

**Aceite:** sucesso só é reportado depois da confirmação da revogação; falha não é success-shaped; sessão revogada não autentica em chamadas subsequentes.

### Fase 4 — Tornar MFA e declarações de segurança consistentes

**Prioridade:** P1
**Dependência:** decisão de produto e mecanismo de MFA
**Status:** Adiada por solicitação do usuário; MFA não foi implementado e esta fase continua pendente.

1. Escolher método de MFA para contas SUPORTE e definir recuperação segura.
2. Implementar enrollment, verificação, desafios de login, rotação e recuperação.
3. Exigir MFA para os papéis administrativos definidos e registrar auditoria sem segredos.
4. Atualizar política de privacidade para descrever apenas controles efetivamente ativos.
5. Adicionar testes para enrollment, desafio, códigos inválidos, recuperação e configuração obrigatória.

**Aceite:** MFA aplicado ponta a ponta às contas incluídas no escopo; nenhuma declaração pública afirma controle não implantado.

### Fase 5 — Tornar rate limit compatível com serverless

**Prioridade:** P2
**Dependência:** decisão de disponibilidade versus fail-closed
**Status:** Concluída para os fluxos críticos: PostgreSQL atômico compartilhado, HMAC-SHA256 das chaves com `RATE_LIMIT_KEY_SECRET`, fail-closed (`503`), cobertura de login, leads, reporte de erro, webhooks, entitlement, lookups e atualização de notificações. Teste de integração confirma concorrência entre dois clientes PostgreSQL.

1. Definir comportamento quando PostgreSQL está indisponível para login e endpoints críticos.
2. Remover fallback local silencioso para operações em que o limite distribuído é requisito, ou documentar e monitorar exceção aprovada.
3. Migrar os limites de webhooks, entitlement e lookups para mecanismo compartilhado ou proteção equivalente de borda.
4. Revisar chaves, janela, limite por IP/conta e resposta ao usuário.
5. Testar duas instâncias simuladas e falha do mecanismo central.

**Aceite:** limites permanecem efetivos entre instâncias; falha do armazenamento produz comportamento intencional e observável.

### Fase 6 — Fechar cache privado e redação de logs

**Prioridade:** P2
**Dependência:** inventário das rotas que retornam dados privados
**Status:** Concluída para rotas críticas (`3541f26` aplicou `Cache-Control: no-store` e redação em `/api/auth/*`, `/api/lookup/*`, `/api/v1/entitlements/verify` e `/api/webhooks/asaas*`; `c58aa2f` isolou caches globais não-PII em `catalog-cache.ts` e `global-config-cache.ts`).

1. Listar rotas autenticadas que retornam dados pessoais, financeiros ou de autorização.
2. Aplicar `Cache-Control: no-store` em respostas privadas de sucesso e erro, incluindo `/api/lookup/*`.
3. Substituir `console.error` com `error.message` por logging estruturado com valores seguros.
4. Adicionar testes HTTP de headers e testes de redação de log para erros contendo dados sensíveis.

**Aceite:** respostas privadas relevantes trazem `no-store`; logs não reproduzem payloads, tokens, documentos ou mensagens externas não sanitizadas.

### Fase 7 — Otimizar renovação de sessão sem enfraquecer expiração

**Prioridade:** P2
**Dependência:** métricas de frequência de autenticação e escrita
**Status:** Concluída em `c58aa2f` (`SESSION_REFRESH_THRESHOLD_MS = 5 min` em `session-token.ts`/`session-store.ts` e `touchSession?: boolean` / `getCachedPassiveSession` em `authenticate.ts`, preservando inatividade de 30 min e teto absoluto de 8h).

1. Medir leituras, updates e contenção por sessão sob múltiplas requisições paralelas.
2. Se necessário, renovar `expiresAt` apenas quando abaixo de um limiar definido.
3. Preservar expiração por inatividade de 30 minutos e duração absoluta máxima de 8 horas.
4. Cobrir limites exatos, requisições simultâneas, logout concorrente e sessão antiga.

**Aceite:** requisitos de expiração permanecem cobertos por testes de borda; atualização da sessão não ocorre em toda autenticação sem necessidade demonstrada.

### Fase 8 — Corrigir dependências e revisar código reportado como não utilizado

**Prioridade:** P3
**Dependência:** fases críticas sem bloqueios
**Status:** Concluída para `minimatch` (`^11.0.25` em `package.json`, `3541f26`) e limpeza Knip/`deps:check` (`299c0bc`).

1. Atualizar a resolução de `minimatch` para versão corrigida e atualizar o lockfile.
2. Executar novamente `pnpm audit:security` e revisar a árvore de dependências.
3. Revisar os exports reportados por Knip; confirmar se são APIs intencionais antes de remover ou restringir.
4. Executar `pnpm deadcode` e registrar apenas exceções comprovadamente intencionais.

**Aceite:** auditoria sem vulnerabilidade conhecida não aceita; Knip sem falsos positivos não documentados.

### Fase 9 — Validar prontidão operacional externa

**Prioridade:** P1 antes de produção
**Dependência:** acesso autorizado a Vercel, Neon e GitHub
**Status:** Pendente de evidências e autorização operacional nos provedores; não foram feitos restore, rollback nem alterações de configuração externa.

1. Verificar proteção de branch, revisores obrigatórios e gates efetivamente exigidos.
2. Confirmar WAF e limites de borda implantados.
3. Confirmar backup/PITR e executar restauração em branch isolada.
4. Ensaiar rollback de aplicação e banco; registrar RPO, RTO e duração.
5. Criar e testar alertas para erros, latência, banco, outbox, webhooks, backup e tentativas anormais.
6. Registrar aprovação técnica, operacional e LGPD com data e evidências.

**Aceite:** evidências registradas nos provedores e runbooks; restore e rollback demonstrados; alertas testados; aprovação formal antes do deploy.

## Gate geral de conclusão

Antes de encerrar a execução, rodar:

1. `pnpm db:validate`
2. `pnpm typecheck`
3. `pnpm lint`
4. `pnpm test`
5. `pnpm build`
6. `pnpm deps:check`
7. `pnpm docs:drift`
8. `pnpm audit:security`

O deploy permanece bloqueado enquanto qualquer falha P1 estiver aberta ou sem exceção aprovada e documentada.
