# PRD — KHROMA CRM
**Documento de Requisitos do Produto**  
Versão: 1.4 | Data: 2026-12-31 | Status: Em evolução (contagens e commit base em [README.md](./README.md))

> **Entregas consolidadas após 2026-12-06** (detalhes em [`archive/changelog-entregas.md`](./archive/changelog-entregas.md)): Renomeio "Combo" → "Kit" (§8.12), Margem do Integrador e trava comercial (§8.13–8.15), Rastreio Unificado de Estoque por Série (§8.16), Serviços Básicos múltiplos e separação `KMC-0101` (§8.17), Identidade Visual KHROMA 60/30/10 (§8.18), Otimização de Performance de Carregamento (§8.19), Central de Notificações In-App (§8.20), F38 Geolocalização, F39 Asaas próprio do integrador, Saúde Financeira do Gestor, F40 Demanda & Compras, F41 Serviços só em câmeras, Hardening/SEO/Performance de Estoque (§8.21), Otimização de Carregamento de Listas + Paginação Server-Side em `/painel/integradores` + Botão gerar boleto Asaas em `/painel/consumidores` (§8.22) e Hardening RLS/LGPD/Arquitetura + cobertura global ≥ 80% (§8.23), além de CI gate, rate limit persistente em PostgreSQL, reporte de erro in-app, Web Vitals, build Turbopack com fontes locais, otimização de carregamento no painel e **Visão Consolidada** em `/painel/distribuicao` e `/painel/equipamentos` (§8.24).

---

## 1. Visão Geral

### 1.1 O que é o KHROMA CRM
Sistema de licenciamento e gestão comercial B2B para operação de serviços de segurança e automação (totens, monitoramento, controle de acesso). A plataforma organiza a cadeia hierárquica de quatro níveis de parceiros até o consumidor final, automatizando cobrança, repasse, habilitação de equipamentos e conformidade.

### 1.2 Problema que resolve
- **Fragmentação:** Hoje a operação roda em planilhas, WhatsApp e sistemas desconectados (Omni, Martes, MKT, Lux).
- **Risco financeiro:** Taxa operacional de R$ 2,00 por boleto pago via Asaas era calculada manualmente, com erros e vazamento de receita.
- **Inadimplência invisível:** Sem motor automatizado de bloqueio/liberação baseado em política configurável.
- **Auditoria inexistente:** Alterações críticas (cadastro de parceiros, regras financeiras, transferência de carteira) sem rastreabilidade `before`/`after`.
- **LGPD:** Dados sensíveis (CNPJ, CPF, documentos) sem criptografia, hash determinístico, consentimento versionado ou retenção definida.

### 1.3 Proposta de valor
| Pilar | Entrega |
|-------|---------|
| **Licenciamento 1:1** | Preço de licença por produto/vigência; sem preço vigente não licencia |
| **Cobrança automatizada** | Asaas nativo: emissão, webhook idempotente, taxa R$ 2,00 fixa por boleto pago, fechamento mensal antecipado |
| **Distribuição por apuração** | Base = licenças quitadas no fechamento; taxa fora da base; integrador não participa |
| **Hierarquia com custódia** | Gestor `DEPARTED` → carteira em custódia do SUPORTE sem recadastro; transferência auditada |
| **Conformidade nativa** | RLS forçada, auditoria append-only, criptografia AES-256-GCM, consentimento versionado, dados de menor restritos |

---

## 2. O Que o App Faz (Escopo Funcional)

### 2.1 Módulos Implementados (F1–F2)
| Módulo | Funcionalidades |
|--------|-----------------|
| **Autenticação & Sessão** | Argon2id, lockout 5×/15 min, sessão opaca (cookie HttpOnly/Secure/SameSite=Strict, TTL 30 min), logout revoga no servidor, MFA (schema pronto, UI na F2) |
| **Autorização (RBAC)** | Permissões atômicas (`config:product:manage`, `contract:create`, `billing:read`, `lead:*`, `minor:read`, etc.), `assertAuthorized`, nunca `role === 'x'` |
| **Hierarquia & Custódia** | CRUD Gestor (exclusivo SUPORTE), Coordenador, Integrador, Funcionário; ciclo `ACTIVE` → `SUSPENDED` → `DEPARTED` → `IN_CUSTODY`; transferência de carteira preservando IDs e histórico |
| **Auditoria & Conformidade** | `AuditLog` append-only com `before`/`after`, `ConsentRecord` versionado, `LegalDocumentVersion` com status `PENDENTE_VALIDACAO_JURIDICA`/`VIGENTE`, `Acceptance` vinculado à versão exata |
| **Criptografia & Dados Sensíveis** | AES-256-GCM para CNPJ/CPF/documentos, hash determinístico (SHA-256 + pepper) para busca, máscara em logs/UI |
| **Rate Limit & Segurança** | Janela deslizante (login/sensitive 10/min, global 100/min), CORS allowlist, headers CSP, HSTS, X-Frame-Options |

### 2.2 Módulos de Negócio (F2b–F6) e Entrega (F7)
| Fase | Status | Módulo | Entregas Principais |
|------|:------:|--------|---------------------|
| **F2b** | ✅ | **Leads** | Ingestão autenticada por segredo (`POST /api/leads/ingest`), DDD routing, estados `NEW`→`UNROUTED`→`ASSIGNED`→`CONVERTED`/`DISCARDED`/`DUPLICATE`, caixa de entrada SUPORTE |
| **F3** | ✅ | **Ativos & Catálogo** | Organização consumidora, Unidade, Equipamento (S/N, rastreio unificado, comodato 24m), F38 Geolocalização, F40 Demanda & Compras, F41 Categorias de hardware, `OperationalSignal` (sem imagem) |
| **F4** | ✅ | **Licenciamento & Acesso** | Licença, Item, Escopo, Saldo (`contratado − ativo`), Contrato (lock otimista), `UserSeat` → **Direito de Uso** (UI), Cálculo do **Acesso Efetivo** (7 condições), `KMC-0101`/`KMS-0101` |
| **F5** | ✅ | **Comercial & Cobrança** | `ReceiptChannel` (`OWN`/`ASAAS`), F39 Asaas próprio do integrador, `Charge`/`ChargeItem`, webhook idempotente, `OperationalFeeEntry` append-only (R$ 2,00 / estorno), `ClosingReport`, Saúde Financeira do Gestor (`list_gestor_charge_health`), Extrato B2B & Repasse (`/painel/extrato` + `DistributionInvoice`) e aba `financeiro-b2b` no detalhe do integrador, inadimplência (inclui `comodato-overdue-sync.ts`) |
| **F6** | ✅ | **Operação** | Central de notificações in-app (inclui 4 avisos proativos do Gestor: 1ª licença, comodato, equipamento, SLA de localização), reporte de erro Zero Imagem, Visão Consolidada, visão somente leitura em `/painel/distribuicao` para Gestor não-distribuidor, papel `PROCESSADOR` (`/painel/processador` + fluxo de sinal XEQMATE), transferência de carteira, auditoria e exportações CSV com proteção anti-fórmula |
| **F7** | ⏳ | **Entrega** | Revisão jurídica (`docs/juridico/`), MFA admin (`SB-01`), backup/restore testado (`SB-18`), WAF e runbooks ANPD/DDoS pré-produção |

---

## 3. O Que NÃO Faz (Fora de Escopo)

| Item | Justificativa |
|------|---------------|
| ❌ **Split de pagamento bancário** | Todo recebimento entra em uma conta; distribuição por apuração posterior (D-12) |
| ❌ **API de split por item** | Não há split no gateway; taxa R$ 2,00 repassada no fechamento |
| ❌ **Captura/armazenamento de imagens/vídeo** | **Zero Imagem** (Aditivo A.2) — apenas estado lógico (`ONLINE`, `OFFLINE`, `ERROR`, `ACCESS_GRANTED`) |
| ❌ **Login do consumidor final** | Consumidor não tem credencial; única relação B2C é Integrador → consumidor (cobrança) |
| ❌ **Saldo financeiro pré-pago** | Removido; licenciamento é limite de uso, não valor monetário |
| ❌ **Venda de hardware** | Opera **comodato e custódia física**, não revenda |
| ❌ **Identidade visual definitiva** | Tokens provisórios (Tailwind 4); marca entra depois sem redesign |
| ❌ **Validação jurídica de termos/contratos** | Sprint própria; versões ficam `PENDENTE_VALIDACAO_JURIDICA` até aprovação |
| ❌ **Integração bancária para repasse** | Marcação manual do SUPORTE: `PREVISTO` → `PAGO` → `CONCILIADO` (Q-12) |
| ❌ **Multi-idioma** | Apenas pt-BR; código em inglês, UI/mensagens em pt-BR |

---

## 4. Quem Usa (Personas & Matriz de Acesso)

### 4.1 Papéis e Hierarquia
```
SUPORTE (Operadora KHROMA)
  ├── Estoquista → entrada física de lotes via scanner e estoque central
  ├── Processador (ex.: XEQMATE) → status de sinal por conta/item sem PII (/painel/processador)
  └── cadastra Gestor/Master (exclusivo)
        └── cadastra Coordenador e Integrador
              ├── Coordenador → delega a Funcionário
              └── Integrador → cadastra Funcionário, Organização consumidora,
                               Equipamento, Habilitação, Licença, Direito de Uso
                      └── vende ao Consumidor final (única relação B2C)
```

### 4.2 Matriz de Cadastro (quem cadastra quem)
| Entidade criada | SUPORTE | Estoquista | Processador | Gestor | Coordenador | Integrador | Funcionário |
|----------------|:-------:|:----------:|:-----------:|:------:|:-----------:|:----------:|:-----------:|
| Gestor (Master) | ✅ exclusivo | — | — | — | — | — | — |
| Coordenador | ✅ | — | — | ✅ | — | — | — |
| Integrador | ✅ | — | — | ✅ | — | — | — |
| Funcionário | ✅ | — | — | — | — | ✅ | — |
| Estoquista | ✅ | — | — | — | — | — | — |
| Processador | ✅ | — | — | — | — | — | — |
| Organização consumidora | ✅ | — | — | — | — | ✅ | ✅ (se delegado) |
| Perfil/Permissão/Catálogo | ✅ exclusivo | — | — | — | — | — | — |
| Regra de repasse | ✅ exclusivo | — | — | — | — | — | — |
| Parâmetros de inadimplência | ✅ exclusivo | — | — | — | — | — | — |
| Distribuição de lead | ✅ exclusivo | — | — | — | — | — | — |

### 4.3 Permissões por Papel (Resumo — 7 papéis ativos em `src/server/role-permissions.ts`)
| Permissão | SUPORTE | Estoquista | Processador | Gestor | Coordenador | Integrador | Funcionário |
|-----------|:-------:|:----------:|:-----------:|:------:|:-----------:|:----------:|:-----------:|
| `config:*` (produto, empresa, participação, preço, DDD, política, parâmetro) | ✅ | — | — | — | — | — | — |
| `config:read` (catálogo) | ✅ | — | — | ✅ | ✅ | ✅ | ✅ |
| `equipment:stock-entry`, `equipment:catalog-min` | ✅ | ✅ | — | — | — | — | — |
| `equipment:signal:simulate`, `equipment:purchase-order:manage` | ✅ | — | — | — | — | — | — |
| `processor:signal:read`, `processor:signal:toggle` | — | — | ✅ | — | — | — | — |
| `processor:user:manage` | ✅ | — | — | — | — | — | — |
| `channel:manage` (ReceiptChannel) | ✅ | — | — | — | — | — | — |
| `conta:read/manage` (organizações consumidoras) | ✅ (`read`) | — | — | ✅ (`read`) | — | ✅ (`read/manage`) | ✅ (`read`) |
| `billing:read/manage/asaas:manage` | ✅ (`read/asaas`) | — | — | ✅ (`read/asaas`) | — | ✅ (`read/manage/asaas`) | — |
| `closing:generate/emit/dispute` | ✅ (`gen/emit/resolve`) | — | — | ✅ (`resolve`) | — | ✅ (`dispute`) | — |
| `distribution:read/manage`, `distribution:invoice:submit` | ✅ (`read/manage`) | — | — | ✅ (`read`, `invoice:submit`) | — | — | — |
| `compliance:read/manage/accept` | ✅ (`all`) | — | — | ✅ (`read/accept`) | ✅ (`read/accept`) | ✅ (`read/accept`) | ✅ (`read/accept`) |
| `lead:*` | ✅ (`all`) | — | — | ✅ (`read/delegate/convert`) | ✅ (`read`) | ✅ (`read/delegate/convert`) | — |
| `location:*` | ✅ (`read/create/manage`) | — | — | ✅ (`read`) | — | ✅ (`all`) | ✅ (`read/checkin/create`) |
| `notification:read/manage` | ✅ | — | — | ✅ | ✅ | ✅ | ✅ |
| `organization:read/create/update`, `user:create` | ✅ | `read` | — | ✅ | `read` | ✅ | `read` |

> **Decisão sobre Feature Flags por tenant:** fora de escopo nesta versão. A modularização é garantida por fatias verticais (`src/modules/*`) e regras do `dependency-cruiser`; a habilitação comercial por cliente ocorre pelo catálogo de produtos/serviços e licenças, sem motor de feature flags em runtime.

---

## 5. Como Medir Sucesso (KPIs & Métricas)

### 5.1 Métricas de Produto (Leading)
| Métrica | Meta 3 meses | Meta 12 meses | Frequência |
|---------|--------------|---------------|------------|
| **Integradores ativos** | 50 | 500 | Semanal |
| **Organizações consumidoras cadastradas** | 200 | 5.000 | Semanal |
| **Licenças ativas (Direitos de Uso concedidos)** | 1.000 | 50.000 | Semanal |
| **Taxa de conversão Lead → Integrador** | > 15% | > 25% | Mensal |
| **Tempo médio cadastro → primeira cobrança** | < 2 dias | < 1 dia | Contínuo |

### 5.2 Métricas Financeiras (Lagging)
| Métrica | Meta 6 meses | Meta 12 meses |
|---------|--------------|---------------|
| **MRR (licenças quitadas ao SUPORTE)** | R$ 100.000 | R$ 1.000.000 |
| **Taxa operacional arrecadada (R$ 2,00/boleto)** | R$ 10.000/mês | R$ 100.000/mês |
| **Inadimplência integrador (fechamento vencido > data limite)** | < 5% | < 2% |
| **Inadimplência consumidor (boleto > block_after_days)** | < 8% | < 4% |
| **Tempo médio quitação fechamento** | < 3 dias | < 1 dia |

### 5.3 Métricas de Qualidade & Operação
| Métrica | Target |
|---------|--------|
| **Uptime** | > 99,5% |
| **Latência p95 (API)** | < 500 ms |
| **Taxa de erro (5xx)** | < 0,1% |
| **Cobertura de testes (domínio puro)** | > 90% |
| **`verificar --trilha sistema`** | Verde em 100% dos deploys |
| **NPS (parceiros)** | > 50 |
| **Tempo de rollback (ensaio)** | < 5 min |

---

## 6. Requisitos Não-Funcionais

### 6.1 Performance
- Cold start Next.js < 2s (Vercel/Node 22)
- Query Prisma com RLS: p95 < 200 ms para listagens paginadas (20 itens)
- Cálculo do Acesso Efetivo (7 condições) < 50 ms por item
- Suporte a 1.000 usuários simultâneos (RLS + pooler transação)
- Caches globais não-PII (`src/server/catalog-cache.ts` e `src/server/global-config-cache.ts`, TTL 120s com tags), throttle de renovação de sessão (`SESSION_REFRESH_THRESHOLD_MS`) e índices de auditoria/outbox (`20261231000000_audit_indexes_and_outbox_jsonb`)

### 6.2 Segurança & Conformidade (LGPD)
| Controle | Implementação |
|----------|---------------|
| **Criptografia em repouso** | AES-256-GCM (`src/lib/encrypt.ts`) para CNPJ, CPF, documentos, MFA secret |
| **Busca determinística** | Hash SHA-256 + pepper (`documentHash`, `cpf_hash`) — único no banco |
| **Máscara em logs/UI** | `maskDocument()`, `maskEmail()`, `maskCpf()` (`src/lib/mask.ts`, `logger.ts`) |
| **Consentimento versionado** | `ConsentRecord` append-only com `purpose`, `documentVersion`, `granted` |
| **Auditoria imutável** | `AuditLog` com `before`/`after`, `REVOKE UPDATE,DELETE`; `correlationId` |
| **Retenção** | 5 anos (fiscal/cobrança), 12 meses (IP/login), 24 meses (sinais) — por campo no `glossario.md` |
| **Direitos do titular** | Acesso/exclusão via fluxo autenticado RBAC + rate limit (Fase 6) |
| **MFA admin** | Campo pronto no schema; enrollment/verificação na F2 (SB-01) |

### 6.3 Arquitetura & Isolamento
- **Multi-tenant:** `organization_id` em toda tabela de negócio + RLS `AS RESTRICTIVE` + `FORCE ROW LEVEL SECURITY`
- **Caminhos de acesso RLS** (desvio documentado `// ste-exception R-24`):
  1. Tenant (`organization_id = current_organization_id`)
  2. Carteira Gestor (`manager_id = current_actor_id` + scope `GESTOR`)
  3. Carteira Integrador (`integrator_id = current_actor_id` + scope `INTEGRADOR`)
  4. Global SUPORTE (`scope = 'SUPORTE'` + custódia)
  5. Catálogo SUPORTE (escrita só SUPORTE; `products` SELECT parceiros)
  6. SYSTEM (webhook Asaas, jobs preguiçosos — `scope = 'SYSTEM'`, `actorId` nulo)
  7. Extrato Gestor distribuição (`actor_org_id` em `distribution_lines`)
  8. Escopos dedicados (`PROCESSADOR`, `ESTOQUISTA`, `COORDENADOR`) + hardening B2B do Gestor (`ste-dev.md` §3.2)
- **Contexto de transação:** `set_config('app.current_organization_id', ...)`, `set_config('app.current_actor_id', ...)`, `set_config('app.current_scope', ...)` — **escopo de transação**, nunca sessão (evita vazamento em pooler)
- **Soft delete:** `deletedAt` + verbo `archive`; `DELETE` físico só anonimização aprovada

### 6.4 Observabilidade & Qualidade
- Logger estruturado JSON com `correlationId`, redação automática de campos sensíveis
- `AuditLog` em toda escrita crítica (ator, ação, entidade, before, after, timestamp UTC)
- `scripts/verificar.sh` — 7 blocos: lint, typecheck, testes, dead code, dependency cruise, migração, build
- CI: `pnpm verificar --trilha sistema` obrigatório em todo PR
- Sentry (erros), PostHog (produto), UptimeRobot (disponibilidade) — a configurar

---

## 7. Jornadas Críticas do Usuário

### 7.1 Cadastro de Integrador pelo Gestor (F2)
1. Gestor loga → `/painel/integradores/novo`
2. Preenche: razão social, **CNPJ (obrigatório, máscara + validação dígitos)**, telefone, e-mail
3. Define **Canal de Recebimento** fixo: `OWN` (integrador cobra) ou `ASAAS` (CRM emite boleto na conta Asaas do integrador)
4. Sistema gera **senha inicial** (exibe uma vez), força troca no primeiro acesso
5. Cria `Organization` (`kind: PARCEIRA`, `role: INTEGRADOR`), `User`, `ReceiptChannel`
6. `AuditLog` com `before: null`, `after: {organization, user, channel}`

### 7.2 Ingestão e Roteamento de Lead (F2b)
1. Landing page externa → `POST /api/leads/ingest` (autenticado por segredo, rate limit, schema Zod estrito)
2. Normaliza telefone (E.164), extrai DDD
3. Busca `DddRoute` ativo → `responsibleType` + `responsibleOrgId`
4. Se DDD sem responsável: `status = UNROUTED`, visível só ao SUPORTE
5. Se duplicado (telefone/e-mail + janela tempo): `DUPLICATE`
6. SUPORTE triagem → `ASSIGNED` → destinatário vê só seus leads (RLS carteira)

### 7.3 Contratação e Primeira Cobrança (F3–F5)
1. Integrador cadastra Organização consumidora + Unidade + Pessoa Física (CPF criptografado)
2. Adiciona Equipamento (S/N, produto hardware) → `EquipmentInventory` status `INSTALADO`
3. Acopla Serviço (filho via `parentItemId`) → `ContractItem` status `LIGADO`
4. Define `dueDay` (livre escolha do integrador, 1–31)
5. **1ª cobrança:** valor integral (cheio) no ato (D-33)
6. Emite `Charge` no Asaas (canal `ASAAS`: inclui R$ 2,00 taxa; canal `OWN`: sem taxa)
7. Webhook Asaas `PAYMENT_RECEIVED` → idempotência por `event_id` → `Charge.status = PAGA` → `ContractItem.activationStatus = ATIVO`
8. `OperationalFeeEntry` (+R$ 2,00) append-only se canal ASAAS

### 7.4 Fechamento Mensal e Liberação (F5–F6)
1. Job diário (SISTEMA) gera `ClosingReport` por integrador/período:
   - Linhas `LICENSE`: 1:1 por `ContractItem` ativo (`LIGADO` + `ATIVO`) × `LicensePrice` vigente
   - Linhas `FEE`: 1 por `Charge` paga via ASAAS desde fechamento anterior
2. Emite cobrança Asaas do total na conta do SUPORTE, com **data limite** (parâmetro configurável)
3. Integrador paga → webhook → `ClosingReport.status = QUITADO` → libera equipamentos do período seguinte
4. Se não quitado na data limite: `AccessBlock` (scope `INTEGRADOR`) + `DelinquencyCase` aberto
5. Distribuição: `DistributionRun` por produto/período, base = licenças quitadas no fechamento, taxa fora da base, linhas por ator (SUPORTE, SPE, Gestor) conforme `ProductParticipation` APROVADA

### 7.5 Inadimplência do Consumidor e Comodato (F6)
1. Job/avaliação (`ensureAccessState`) verifica `Charge` vencida > `DelinquencyPolicy.blockAfterDays` (padrão 5, configurável SUPORTE; exclui cobranças `INTEGRADOR_ASAAS` do bloqueio automático) e executa `syncOverdueComodatoInstallments` (`comodato-overdue-sync.ts`)
2. Se dentro do prazo: sem bloqueio, apenas notificação
3. Se ultrapassado ou comodato vencido: `AccessBlock` (`CONTA` ou `INTEGRATOR_DEFAULT`) + `DelinquencyCase` status `BLOQUEADO` → `AuditLog` e sinal `ACCESS_BLOCKED` ao XEQMATE (`evaluateEntitlementSignal` aplica corte fail-closed em `DESATIVADO`)
4. Pagamento confirmado (webhook) → `DelinquencyCase` = `REGULARIZADO`, `AccessBlock.endedAt` = now → acesso restabelecido imediato (inclusive após retorno `RMA_DEFEITO`)

### 7.6 Custódia e Transferência de Carteira (F2)
1. SUPORTE marca Gestor `DEPARTED` → transação única com lock:
   - `Organization` (gestor) `inCustody = true`
   - Todos `Organization` (integradores da carteira) `managerId` mantido, mas visibilidade via scope `SUPORTE`
   - `AuditLog` com `before` (gestor ativo) / `after` (custódia)
2. Novo Gestor cadastrado → `ASSIGN_INTEGRATOR_TO_MANAGER` (ação auditada, só SUPORTE)
3. Transferência preserva **todos IDs, contratos, licenças, histórico financeiro, atendimentos**

---

## 8. Modelo de Dados Principal (Prisma Schema)

> Ver `prisma/schema.prisma` (1.140 linhas) para definição completa. Entidades-chave:

### 8.1 Identidade & Hierarquia
- `Organization` (kind: `OPERADORA`/`PARCEIRA`/`CONSUMIDORA`, `managerId`, `isDistributor`, `paymentFlow`, `usesAsaas`)
- `User` (role: `SUPORTE`/`GESTOR`/`COORDENADOR`/`INTEGRADOR`/`FUNCIONARIO`/`ESTOQUISTA`, status, MFA, onboarding)
- `Session`, `LoginAttempt` (lockout)

### 8.2 Conformidade
- `ConsentRecord` (subjectEmail, purpose, documentVersion, granted)
- `AuditLog` (actorId, action, entityType, entityId, before, after, correlationId)
- `LegalDocument` / `LegalDocumentVersion` / `Acceptance` / `GuardianLink` / `MinorAuthorization`

### 8.3 Catálogo & Configuração (SUPORTE)
- `Product` (code, name, isHardware, hasComodato, comodatoMonths)
- `ResponsibleCompany` (SPE/fornecedor)
- `ProductCompanyLink` (vigência, repassAmount)
- `ProductParticipation` (actor: `SUPORTE`/`SPE`/`GESTOR`, role, sharePercent, status `RASCUNHO`/`APROVADA`)
- `LicensePrice` (produto, valor, vigência) — **sem preço vigente não licencia**
- `DelinquencyPolicy` (version, blockAfterDays, toleranceDays, vigência)
- `DddRoute` (ddd, responsibleType, responsibleOrgId)

### 8.4 Comercial & Financeiro
- `ConsumerAccount` (integrador, dueDay, kind: `CONDOMINIO`/`EMPRESA`/`INDUSTRIA`/`RESIDENCIA`)
- `ContractItem` (consumerAccount, product, equipmentKit, parentItemId, status `LIGADO`/`DESLIGADO`, activationStatus, serialNumber, geolocalização)
- `EquipmentKit` (agrupa itens: hardware + serviços acoplados)
- `Charge` / `ChargeItem` (type: `SERVICO`/`FEE`, canal `ASAAS`/`OWN`, status, asaasChargeId)
- `AsaasEvent` (eventId único, idempotência)
- `OperationalFeeEntry` (kind: `APURADA`/`ESTORNO`, append-only, nunca DELETE)
- `ClosingReport` / `ClosingReportLine` (type: `LICENSE`/`FEE`, imutável após geração)
- `DistributionRun` / `DistributionLine` (ator, sharePercent, baseAmount, amount, status `PREVISTO`/`PAGO`/`CONCILIADO`)
- `AccessBlock` (scope: `CONTA`/`INTEGRADOR`, lazy evaluation, idempotente)

### 8.5 Hardware & Logística
- `EquipmentInventory` (serialNumber único, status: `EM_ESTOQUE` → `EM_TRANSITO_GESTOR` → `ESTOQUE_GESTOR` → `EM_TRANSITO_INTEGRADOR` → `CONSIGNADO_INTEGRADOR` → `INSTALADO` → `RMA_DEFEITO` → `BAIXADO`, comodato 24m)
- `EquipmentBatch` (fornecedor, código/NF, expectedQuantity)
- `EquipmentRequest` (requesterOrg, destination: `GESTOR_DISTRIBUIDOR`/`SUPORTE_CENTRAL`, kit câmeras)

### 8.6 Leads & Integrações
- `Lead` (origin, name, email, phone E.164, ddd, status, assignedOrgId)
- `LeadEvent` (append-only: `INGESTED`, `ROUTED`, `REASSIGNED`, `DISCARDED`)
- `OutboxEvent` (eventType, targetSystem: `OMNI`/`MARTES`/`MKT`/`LUX`, payload JSON, HMAC, retry exponencial, dead-letter)

---

## 9. Regras de Negócio Consolidadas (Não Negociáveis)

| Regra | Descrição | Referência |
|-------|-----------|------------|
| **Taxa fixa R$ 2,00** | Por boleto pago via ASAAS (consumidor final). Zero em canal `OWN` e B2B. Fora da base de distribuição. | D-9, D-11, D-24 |
| **Licença 1:1** | Preço de `LicensePrice` vigente. Sem preço → licenciamento recusado. Quantidade = limite de uso, não saldo monetário. | D-13, D-16 |
| **Fechamento antecipado** | Relatório cobra uso do **período seguinte**. Retrato de licenças ativas no momento do fechamento. | D-16, D-18 |
| **Liberação por quitação** | Fechamento quitado → equipamentos do período seguinte liberados automaticamente. | D-20 |
| **Canal fixo por integrador** | `ReceiptChannel` (`OWN`/`ASAAS`) definido no cadastro, imutável exceto decisão auditada (Q-13). | D-08 |
| **Distribuição só SUPORTE/SPE/Gestor** | Integrador **não** é ator de distribuição; preço que cobra do consumidor é receita dele. | D-22, D-23 |
| **Participação aprovada = usada** | Só `ProductParticipation` status `APROVADA` entra na distribuição. Soma não precisa fechar 100%. | §6.1, §6.7 |
| **Inadimplência parametrizável** | `blockAfterDays`, `toleranceDays`, passos de notificação — só SUPORTE configura. | D-25, D-26 |
| **Cobrança inicial 3 ciclos** | 1º = integral; 2º = pró-rata (dias entre 1º pagamento e dueDay escolhido); 3º+ = integral recorrente. | D-33 |
| **Criptografia obrigatória** | CNPJ, CPF, documentos, MFA secret → AES-256-GCM + hash determinístico para busca. | `glossario.md` §5 |
| **Auditoria before/after** | Toda escrita crítica: ator, ação, entidade, before, after, correlationId, timestamp UTC. | R-44, SB-19 |
| **Zero Imagem** | `OperationalSignal.payload` rejeita `url`, `frame`, `imageData`, `videoData`. | Aditivo A.2 |

---

## 10. Stack Tecnológico

| Camada | Tecnologia | Versão/Observação |
|--------|------------|-------------------|
| **Runtime** | Node.js | >= 22.0.0 (LTS) |
| **Package Manager** | pnpm | 9.15.0 (workspace) |
| **Framework** | Next.js | 15.5.0 (App Router, React 19) |
| **Language** | TypeScript | 5.9.0 (strict mode) |
| **ORM** | Prisma | 6.16.0 (PostgreSQL 16+) |
| **Database** | PostgreSQL | 16+ (managed: Neon/Supabase/RDS) |
| **Auth** | Argon2id | `@node-rs/argon2` (memoryCost 19456) |
| **Validation** | Zod | 4.1.0 (schemas estritos em todas as entradas) |
| **Styling** | Tailwind CSS | 4.1.0 (tokens provisórios em `design-system/tokens`) |
| **Testing** | Vitest | `^4.1.12` (domínio puro + integração) |
| **Lint/Typecheck** | ESLint 9 + TypeScript ESLint | `pnpm lint`, `pnpm typecheck` |
| **Dead Code** | Knip | 5.63.0 (`pnpm deadcode`) |
| **Dependency Cruise** | dependency-cruiser | 16.10.0 (`pnpm deps:check`) |
| **Deploy** | Vercel (frontend) + Railway/Render/AWS (backend) | A definir |
| **Observabilidade** | Sentry + PostHog + UptimeRobot | A configurar |

---

## 11. Roadmap & Entregas por Fase

| Fase | Status | Período Estimado | Critério de Aceite Principal |
|------|--------|------------------|------------------------------|
| **F1 Fundação** | ✅ Concluída | 2026-11 | `verificar --trilha sistema` verde; auth completo; RLS forçada; auditoria; seed idempotente |
| **F2 Hierarquia** | ✅ Concluída (MFA `SB-01` pendente em F7) | 2026-12 | CRUD Gestor/Integrador/Funcionário; custódia `DEPARTED`→`IN_CUSTODY`; transferência auditada |
| **F2b Leads** | ✅ Concluída | 2026-12 | Ingestão autenticada; DDD routing; caixa SUPORTE; conversão reaproveita F2 |
| **F3 Ativos & Catálogo** | ✅ Concluída | 2026-12 | Org consumidora, Unidade, Equipamento/Rastreio por série, F38 Geolocalização, F40/F41, `OperationalSignal` |
| **F4 Licenciamento** | ✅ Concluída | 2026-12 | Licença, Item, Escopo, Saldo, Contrato, Direito de Uso, Acesso Efetivo (7 condições), `KMC-0101`/`KMS-0101` |
| **F5 Comercial** | ✅ Concluída | 2026-12 | Asaas (plataforma + F39), webhook idempotente, taxa R$ 2,00, `ClosingReport`, Saúde Financeira, inadimplência |
| **F6 Operação** | ✅ Concluída | 2026-12 | Notificações in-app, reporte de erro Zero Imagem, Visão Consolidada, transferência de carteira, auditoria e CSV |
| **F7 Entrega** | ⏳ Em aberto | Pré-produção | Revisão jurídica (`docs/juridico/`), MFA admin (`SB-01`), backup/restore (`SB-18`), WAF e runbooks ANPD/DDoS |

### Dependências Críticas
```
F1 → F2 → F2b
       │
       ├──→ F3 → F4 → F5 → F6 → F7
       │
       └──────────────→ (custódia alimenta F6)
```
- **Bloqueios por questões abertas:** Ver `docs/archive/escopo-consolidado-khroma-crm.md` §12 (referência histórica) e `docs/ste-dev.md` §8 (pendências atuais).

---

## 12. Riscos & Mitigações

| Risco | Impacto | Probabilidade | Mitigação |
|-------|---------|---------------|-----------|
| **Vazamento entre tenants/carteiras** | Crítico | Média | RLS forçada + 7 políticas por caminho + teste de acesso cruzado em **cada** entidade nova |
| **Taxa operacional calculada errada** | Alto (financeiro/contratual) | Média | `OperationalFeeEntry` append-only + testes de contrato com valores extremos + conciliação obrigatória |
| **Webhook Asaas duplicado** | Alto | Média | Idempotência por `event_id` único + transação única + `AsaasEvent` log |
| **Custódia de carteira inconsistente** | Alto | Baixa | Transição em transação única com `FOR UPDATE` lock + `AuditLog` before/after |
| **Dados pessoais sem base legal/retenção** | Alto (LGPD) | Baixa | Classificação por campo no `glossario.md` desde o primeiro model; retenção fiscal 5 anos |
| **Pooler transação quebra `SET` de sessão** | Médio | Média | Apenas `set_config(..., true)` (escopo transação); nunca `SET SESSION` |
| **Integração sistemas externos sem contrato** | Médio | Média | Outbox desacoplado (`OutboxEvent`); contrato por alvo (Q-09) antes da F7 |
| **Estrutura de menores antes da validação jurídica** | Alto | Média | Serviço para menor bloqueado sem `GuardianLink` ativo; regras em `ConfigParameter` (Q-10) |
| **Rate limiter em memória (Map) em serverless** | Baixo | Média | Mitigado nas rotas críticas com persistência atômica compartilhada em PostgreSQL (`rate_limit_buckets`), fail-closed se indisponível; WAF/mitigação volumétrica continuam como controles operacionais externos |
| **Identidade visual tardia gerar retrabalho** | Baixo | Alta | Tokens semânticos desde F1; troca de valores, não de componentes (D1) |

---

## 13. Critérios de Aceite (Definition of Done)

Uma feature/entrega está **Done** quando:

- [ ] **Código:** PR aprovado por 1+ dev; sem `console.log`/`debugger`; tipos estritos (`any` proibido)
- [ ] **Testes:** Unitários domínio puro > 90% cobertura; Integração `hierarchy-service`/`catalog-service`/`billing-service` verdes
- [ ] **Auditoria:** Toda escrita com `recordAudit(actorId, action, entityType, entityId, before, after, correlationId)`
- [ ] **RLS:** Nova tabela nasce com `ENABLE ROW LEVEL SECURITY`, `FORCE ROW LEVEL SECURITY`, policies nos caminhos RLS (`ste-dev.md` §3.2)
- [ ] **LGPD:** Campo sensível → criptografia + hash + máscara + finalidade/retenção no `glossario.md`
- [ ] **Acessibilidade:** Rótulo associado, foco visível, contraste AA, navegação teclado, `axe-core` no CI
- [ ] **Performance:** Lighthouse > 90; query Prisma paginada p95 < 200ms; Acesso Efetivo < 50ms
- [ ] **Documentação:** `README` do módulo atualizado; `ste-dev.md` §3.2 se nova política RLS; `glossario.md` se novo conceito
- [ ] **Verificação:** `pnpm verificar --trilha sistema` verde (lint, typecheck, testes, deadcode, depcruise, migrate, build)
- [ ] **Rollback:** Testado em ensaio (F7); migração aditiva apenas; `prisma migrate resolve --rolled-back` documentado

---

## 14. Stakeholders & Governança

| Papel | Responsabilidade | Aprovação Necessária |
|-------|------------------|---------------------|
| **Product Owner (SUPORTE)** | Visão, priorização, aceitação de escopo, decisões Q-xx | Roadmap, MVP scope, questões abertas |
| **Tech Lead** | Arquitetura, stack, padrões, `ste-dev.md`, `verificar` | Arquitetura, decisões técnicas, DoD |
| **Desenvolvedor Solo** | Implementação vertical por fase (Elefante → Goldfish → Gate) | Código, testes, documentação |
| **Jurídico/LGPD** | Validação termos, contratos, aceites, menores, retenção | `LegalDocumentVersion` status `VIGENTE`, CF-08/12 |
| **Financeiro/Infra** | Conta Asaas, split R$ 2,00, subconta recebedora, contratos operadores | Q-02, CF-11, pendência infra §8.6 |
| **Segurança** | Runbook ANPD, backup/restore, pentest, MFA | SB-01, SB-18, CF-09, F7 |
| **Parceiro Piloto (Gestor/Integrador)** | Validação real UAT, feedback usabilidade | UAT antes de cada fase de negócio |

---

## 15. Apêndices

### A. Glossário Resumido (Termos Canônicos)
| Proibido | Usar | Motivo |
|----------|------|--------|
| compra/venda de totem | **Remessa / Comodato de Hardware** | Cessão em comodato, não venda |
| serial deletado/apagar | **BAIXADO / Devolução Reversa** | S/N imutável e auditável |
| descrição (local) | **Identificação / Local do Ativo** | Evita confusão com `Product.description` |
| armazém/depósito | **Estoque de Distribuição / Custódia** | Vocabulário padronizado |
| assento/seat (UI) | **Direito de Uso** | Aditivo H: terminologia comercial |
| cliente | **Organização consumidora** | Distingue parceiro de consumidor |
| usuário (consumidor) | **Consumidor final** | Consumidor não tem login |
| exclusão/deletar | **Arquivar** | R-33: soft delete apenas |
| imagem/foto/vídeo | — | Fora de escopo (Zero Imagem) |
| gestor de conta/master | **Gestor** | Um único rótulo |
| revenda/venda | **Licenciamento** | CRM licencia, não revende |

### B. Documentos de Referência
- `docs/ste-dev.md` — System of Record: decisões técnicas, arquitetura, RLS, conformidade, pendências
- `docs/glossario.md` — Vocabulário controlado, classificação de dados, verbos canônicos
- `docs/README.md` — Índice geral de documentação (vivos, jurídico e `archive/`)
- `docs/archive/escopo-consolidado-khroma-crm.md` — Escopo funcional histórico (2026-11-19)
- `docs/archive/plano-desenvolvimento.md` — Plano inicial EGM + Trilha S, fases F1–F7 (histórico)
- `prisma/schema.prisma` — Modelo de dados canônico (contagens vigentes em [README.md](./README.md))
- `scripts/verificar.sh` — Pipeline de qualidade (7 blocos)

### C. Métricas de Qualidade (Baseline Vigente)
- **Testes:** **561 arquivos `*.test.*`** em `src/` (cobertura global ≥ 80% no CI)
- **CI Gate:** `.github/workflows/ci.yml` ativo (`db:generate`, `deps:check`, `audit:security`, `scripts/verificar.sh --trilha sistema`)
- **Arquitetura:** `pnpm deps:check` com 0 violações e 0 dependências circulares

---

## 16. Controle de Versões

| Versão | Data | Autor | Alteração |
|--------|------|-------|-----------|
| 1.0 | 2026-12-06 | [Autor] | Criação inicial baseada no código (F1✅, F2🔄) e documentação consolidada v1.1 |
| 1.2 | 2026-12-24 | Equipe / EGM | Sincronização pós-F38–F41, hardening RLS/LGPD e otimização de listas |
| 1.3 | 2026-12-26 | Equipe / EGM | Sincronização `6c58b74` (CI gate, rate limit PG, Visão Consolidada), fonte única em `README.md` e alinhamento F2–F7 |
| 1.4 | 2026-12-31 | Equipe / EGM | Sincronização `3c4cd3f` (7 papéis com `PROCESSADOR`, sinal XEQMATE, caches globais não-PII, throttle de sessão, hardening B2B do Gestor, `DistributionInvoice` e avisos proativos) |

---

**Próxima revisão:** Ao concluir pendências de F7 (revisão jurídica, MFA e runbooks pré-produção).