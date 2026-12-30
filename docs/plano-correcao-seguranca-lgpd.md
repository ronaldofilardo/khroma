# Plano de correcao de seguranca e LGPD

## Ordem recomendada

### 1. Corrigir os testes existentes

1. Tornar o teste de rastreamento de estoque deterministico em relacao ao relogio.
2. Substituir a label HTML crua por `Label` no painel do processador.
3. Executar `pnpm typecheck`, `pnpm lint`, `pnpm test` e `pnpm build`.
4. Criterio: todos os testes e a build de producao verdes.

### 2. Completar a sessao

1. Adicionar `lastActivityAt` e `absoluteExpiresAt` ao registro de sessao.
2. Revogar apos 30 minutos de inatividade.
3. Revogar quando atingir 8 horas mesmo com atividade continua.
4. Renovar apenas a expirada por inatividade e nunca aumentar a expiracao absoluta.
5. Cobrir renovacao, expiracao por inatividade, expiracao absoluta e revogacao em testes.

### 3. Implementar redefinicao de senha

1. Gerar token aleatorio; guardar apenas o hash.
2. Expirar o token; permitir uso unico.
3. Aplicar rate limit persistente.
4. Responder de forma neutra quando o e-mail nao existir.
5. Revogar todas as sessoes apos trocar a senha.
6. Invalidar tentativas anteriores e testar token valido, expirado e reutilizado.

### 4. Complementar bloqueio progressivo

1. Manter bloqueio temporario de cinco tentativas.
2. Aplicar atraso progressivo por conta e IP.
3. Usar bucket persistente no PostgreSQL.
4. Evitar bloqueio permanente e impacto excessivo em IP compartilhado.
5. Testar sucesso, falha, expiracao e reset.

### 5. Corrigir cache privado

1. Identificar painel, dados pessoais, cobrancas, permissoes e exportacoes.
2. Aplicar `Cache-Control: no-store, max-age=0, must-revalidate`.
3. Nao usar cache compartilhado para dados pessoais, cobrancas ou permissoes.
4. Testar os cabecalhos HTTP das respostas privadas.

### 6. Validar ambiente na inicializacao

1. Centralizar a validacao de todas as variaveis produtivas.
2. Exigir `DATABASE_URL`, `DIRECT_URL`, chaves criptograficas, segredos de webhook e HMAC.
3. Validar tamanho, formato e URLs.
4. Nunca registrar valores secretos.
5. Falhar o inicio antes de receber requisicoes.

### 7. Configurar protecao de borda

1. Ativar WAF na plataforma.
2. Configurar bloqueio OWASP, bots maliciosos e abuso de APIs.
3. Definir canal de alerta e runbook.
4. Registrar as regras efetivamente implantadas.

### 8. Completar inventario LGPD

1. Catalogar campo, finalidade, base legal, acesso, armazenamento, retencao e exclusao.
2. Cobrir CPF, documentos, geolocalizacao, logs, aceite, leads, menores e pagamentos.
3. Remover marcadores `⚖` pendentes da politica.
4. Manter a documentacao alinhada ao schema real.

### 9. Implementar direitos do titular

1. Criar fluxo autenticado para acesso, correcao e exclusao.
2. Confirmar identidade antes da consulta ou alteracao.
3. Permitir exportacao, retificacao, anonimizacao e revogacao quando cabivel.
4. Registrar excecoes legais sem duplicar dados desnecessariamente.
5. Responder dentro do prazo LGPD.

### 10. Melhorar o fluxo de menores

1. Definir verificacao formal do responsavel.
2. Guardar a evidencia minima.
3. Validar idade antes do cadastro.
4. Verificar o estado do responsavel e o processo de exclusao.

### 11. Auditar segredos

1. Varredura em codigo, historico Git, logs e artefatos.
2. Revogar e trocar cada segredo real exposto.
3. Atualizar variaveis de ambiente.
4. Automatizar a varredura no CI.

### 12. Completar backup e restauracao

1. Confirmar PITR e backup automatico no Neon.
2. Restaurar em branch isolada.
3. Validar integridade, RLS, migrations e dados criticos.
4. Medir RPO e RTO.
5. Registrar o ensaio e repetir periodicamente.

### 13. Formalizar rollback

1. Ensaiar reversao da aplicacao e de migration.
2. Usar migrations expand-and-contract.
3. Documentar decisao, responsavel e tempo limite.
4. Manter a versao anterior em ambiente pronto.

### 14. Configurar alertas

Criar alertas para latencia, 5xx, login, webhook, outbox, banco, pool, backup, segredo, RLS e acesso negado.
Cada alerta deve indicar severidade, responsavel, canal, runbook e resolucao.

### 15. Fortalecer CI e protecao de branch

1. Exigir branch protegido e revisao humana.
2. Bloquear merge com lint, testes, build, seguranca ou audit falhando.
3. Exigir lockfile congelado e auditoria de dependencias.

### 16. Executar auditoria de vulnerabilidades

1. Executar `pnpm audit:security`.
2. Corrigir critica e alta imediatamente.
3. Registrar vulnerabilidades nao exploraveis com justificativa.

### 17. Registrar aprovacao formal

Registrar responsavel tecnico, responsavel LGPD/juridico e responsavel operacional.
Anexar testes verdes, build, audit, restore, WAF, alertas, rollback e varredura de segredos.
Nenhum deploy deve ignorar falha critica sem risco formalmente aprovado.
