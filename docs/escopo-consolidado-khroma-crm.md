# Escopo consolidado de implementação - CRM KHROMA

**Versão:** 1.1 (consolidada)
**Data:** 19/11/2026
**Substitui:** escopo base, Aditivo 1 e Aditivo 2 (todas as revisões). Em caso de conflito entre documentos, prevalece este.
**Revisão 1.1:** respostas do SUPORTE aos oito pontos da auditoria Goldfish (canal definido no cadastro, retrato de licenças no fechamento, taxa paga pelo consumidor, base da distribuição, fim da regra de 100%, prazos configuráveis, critério da Sprint A, mapa de bloqueios por sprint).
**Fontes:** código do repositório `bkpKHROMA` (estado atual), PDF "Atualizações e Especificações Funcionais do CRM" (versão de trabalho), decisões registradas com o SUPORTE em 19/11/2026.
**Status:** planejamento. Nenhum código foi alterado. Os achados de falhas foram obtidos por leitura estática e devem ser reproduzidos em runtime antes do fechamento de cada item.

---

## 1. Visão geral

O CRM KHROMA organiza a operação comercial e financeira de licenciamento de serviços (segurança e automação) entre quatro níveis de parceiros e o consumidor final:

- O **SUPORTE (KHROMA)** cadastra produtos, empresas (SPE), preços de licença, participações, DDDs, políticas de vencimento e inadimplência, e recebe os valores das licenças.
- O **GESTOR** administra integradores e distribuidores de uma carteira regional, e recebe parcela da apuração dos produtos da sua carteira.
- O **INTEGRADOR** vende ao consumidor final, paga as licenças ao SUPORTE e habilita equipamentos.
- O **CONSUMIDOR FINAL (conta)** contrata unidades, pessoas físicas e equipamentos, e paga o integrador.

O CRM não faz split de pagamento. Todo recebimento entra em uma conta e é distribuído por apuração.

---

## 2. Decisões fechadas

### 2.1 Estrutura e papéis

| ID | Decisão |
|---|---|
| D-01 | Hierarquia: SUPORTE → GESTOR → INTEGRADOR → CONSUMIDOR (conta) → Unidade, Pessoa Física e Equipamento. |
| D-02 | DISTRIBUIDOR e COORDENADOR são ligados ao GESTOR. FUNCIONÁRIO é ligado ao INTEGRADOR. Não existe relação direta DISTRIBUIDOR→INTEGRADOR. |
| D-03 | Só o SUPORTE cria Gestor. Integrador é criado pelo SUPORTE ou pelo Gestor. |
| D-04 | Gestor ausente: a carteira entra em custódia do SUPORTE até transferência, sem recadastro. |
| D-05 | Integrador tem um Gestor titular. |
| D-06 | Relação comercial é B2B. A única relação B2C é Integrador → consumidor final. |

### 2.2 Canal de recebimento e Asaas

| ID | Decisão |
|---|---|
| D-07 | Asaas é o gateway oficial de pagamento. |
| D-08 | Canal de recebimento do consumidor final é definido **no cadastro do integrador** — pelo SUPORTE ou pelo Gestor, no momento em que o integrador é criado — e é **fixo** por integrador. Alteração posterior só como decisão auditada (Q-13). |
| D-09 | Canal **Próprio**: o integrador cobra o consumidor por meio próprio. Não há taxa. |
| D-10 | Canal **Asaas (delegado)**: o integrador delega ao CRM a emissão do boleto, que é pago pelo consumidor no Asaas. O recebimento cai na conta Asaas do integrador. O valor pago pelo consumidor é **acrescido de R$ 2,00** (taxa operacional) por boleto pago, repassados integralmente ao SUPORTE no relatório de fechamento mensal. |
| D-11 | A taxa de R$ 2,00 é fixa, não é percentual, não varia por valor nem por meio de pagamento. |
| D-12 | Não há split de pagamento. Não há API de split por item. |

### 2.3 Licenças, fechamento e liberação

| ID | Decisão |
|---|---|
| D-13 | Licenças são pagas ao SUPORTE **sempre pelo Asaas**, por integrador. |
| D-14 | **Não existe saldo pré-pago.** |
| D-15 | O mecanismo de cobrança das licenças é o **relatório de fechamento**, gerado por integrador e por período. |
| D-16 | No fechamento, o sistema identifica as licenças **ativas** — retrato do momento do fechamento — e cada licença que será usada no período seguinte gera **uma linha** no relatório, com o preço cadastrado da licença (1:1). |
| D-17 | Cada boleto pago via canal Asaas **desde o fechamento anterior** gera **uma linha própria** de taxa de R$ 2,00 no relatório, repassada integralmente ao SUPORTE. |
| D-18 | O relatório cobra o uso do **período seguinte**, de forma **antecipada**. |
| D-19 | O integrador é informado do valor a pagar até uma **data limite**. |
| D-20 | A quitação do relatório via Asaas **libera os equipamentos do período seguinte** automaticamente. |
| D-21 | Sem quitação até a data limite, os equipamentos do período seguinte não são liberados e o caso entra na regra de inadimplência. |

### 2.4 Distribuição

| ID | Decisão |
|---|---|
| D-22 | Valores recebidos pelo SUPORTE são **distribuídos por apuração** conforme o cadastro de cada produto e serviço. |
| D-23 | A distribuição alcança todos os atores cadastrados para o produto/serviço (SUPORTE, SPE, Gestor e demais). |
| D-24 | A taxa de R$ 2,00 vai integralmente ao SUPORTE e fica fora da base de distribuição. |

### 2.5 Configuração e pendências

| ID | Decisão |
|---|---|
| D-25 | Somente o SUPORTE configura: produtos, empresas/SPE, vínculo produto x empresa, participações, preço de licença, DDDs, política de inadimplência, e textos legais. A data de pagamento/vencimento é de **livre escolha do integrador** (datas pré-fixadas 5, 15, 20 foram superadas). |
| D-26 | Cada pendência da seção 11 do PDF vira parâmetro cadastrável pelo SUPORTE, com status `PENDENTE_VALIDACAO` até confirmação. |
| D-27 | Leads são roteados por DDD. |
| D-28 | Sistemas externos (CRM Omni, Martes, MKT, Lux) recebem os cadastros mestres publicados pelo SUPORTE. Direção assumida: saída (ver Q-09). |
| D-33 | **Ciclo de Cobrança e Pró-Rata de Licença:** A 1ª licença do consumidor final é cobrada no valor integral (cheio) no ato da contratação/ativação. A 2ª cobrança é ajustada proporcionalmente (pró-rata) pelo número exato de dias decorridos entre o 1º pagamento e a data de vencimento escolhida pelo integrador. Da 3ª cobrança em diante, o valor é integral (cheio) recorrente, vencendo sempre na data escolhida pelo integrador. |
| D-34 | **Fechamento:** O mecanismo detalhado de fechamento será redefinido mais à frente. |

### 2.6 Jurídico, aceites e menores

| ID | Decisão |
|---|---|
| D-29 | Termos, aceites, contratos e cenários com menores têm **estrutura** no CRM. |
| D-30 | A validação jurídica fica para sprint próprio. Enquanto não validada, a versão fica `PENDENTE_VALIDACAO_JURÍDICA`. |

### 2.7 Acesso e segurança

| ID | Decisão |
|---|---|
| D-31 | Senha inicial é **gerada pelo sistema**, mostrada uma vez a quem cadastrou, e o usuário é obrigado a trocá-la no primeiro acesso. Não há convite por e-mail nesta etapa. |
| D-32 | O provedor de e-mail fica em aberto e é adiado para a Sprint F (notificações de inadimplência). |

---

## 3. Modelo financeiro

### 3.1 Eixos

**Eixo 1 — Recebimento do consumidor (por integrador, fixo)**

| Canal | Quem cobra | Taxa R$ 2,00 | Onde cai o recebimento |
|---|---|---|---|
| Próprio | Integrador, por meio próprio | Não incide | Integrador |
| Asaas (delegado) | CRM emite boleto na conta Asaas do integrador | Incide por boleto pago: R$ 2,00 acrescidos ao valor do boleto, pagos pelo consumidor | Conta Asaas do integrador |

**Eixo 2 — Pagamento das licenças ao SUPORTE (sempre Asaas)**

1. No fechamento, o sistema identifica, por integrador, as licenças **ativas** — retrato do momento do fechamento — que serão usadas no período seguinte.
2. Gera o **relatório de fechamento** com:
   - uma linha por licença ativa, pelo preço cadastrado (1:1);
   - uma linha de taxa de R$ 2,00 por boleto pago via Asaas **desde o fechamento anterior**.
3. Emite a cobrança Asaas do total na conta do SUPORTE, com data limite.
4. Quitado: libera os equipamentos do período seguinte.
5. Não quitado até a data limite: aplica a regra de inadimplência.

**Eixo 3 — Distribuição por apuração**

1. A base da distribuição é o valor das **licenças quitadas no relatório de fechamento** — o único dinheiro que chega ao SUPORTE. O que o integrador cobra do consumidor não entra na base.
2. O cadastro de participação define, para cada produto, os atores e suas parcelas (SUPORTE, SPE, Gestor). O integrador **não é ator de distribuição**: o preço que ele cobra do consumidor é receita dele e não é apurado pelo CRM.
3. A taxa de R$ 2,00 é excluída da base e fica integralmente com o SUPORTE.
4. O resultado é um lote de distribuição com linhas por ator, produto e período, com status `PREVISTO`, `PAGO` e `CONCILIADO`.

### 3.2 Regras de taxa

- Incide somente em canal Asaas, por boleto **pago**.
- É paga pelo consumidor: o valor do boleto é o valor do serviço acrescido de R$ 2,00.
- O integrador repassa o valor da taxa integralmente ao SUPORTE no relatório de fechamento mensal.
- Não incide em canal Próprio.
- Não incide em B2B.
- Cancelamento antes do pagamento não gera taxa. Se a taxa já constar em relatório, o cancelamento gera linha de estorno no relatório seguinte (Q-06).
- Reemissão de boleto gera nova taxa somente quando o novo boleto for pago.

### 3.3 Regras de licença

- Preço por licença vem de `LicensePrice` (produto, valor, vigência). Sem preço vigente, o licenciamento não é permitido.
- A quantidade contratada de licenças é um limite de uso, e não um valor financeiro. Não há saldo monetário.
- O preço da licença paga ao SUPORTE é sempre o da tabela. O integrador define livremente o preço que cobra do consumidor; essa diferença é receita dele e não é calculada nem apurada pelo CRM.

---

## 4. Estado atual e base a reaproveitar

| Componente | Local | Ação |
|---|---|---|
| Autenticação, sessão opaca, lockout, rate limit, CORS | `src/server/`, `src/modules/auth/` | Manter |
| Sessão revalida status `ACTIVE` a cada requisição | `session-store.ts` | Manter |
| RLS forçada, `executeTenantTransaction`, contexto de sessão | `prisma/migrations/` (F1, F2), `tenant-transaction.ts` | Estender |
| Permissões atômicas e `assertAuthorized` | `permissions.ts`, `authorize.ts` | Estender |
| Criação de Gestor, Coordenador, Integrador, Funcionário | `hierarchy-service.ts` | Manter e corrigir |
| Transferência de carteira | `transferPortfolio` | Corrigir |
| AuditLog append-only | `audit_logs` | Estender com `before` |
| ConsentRecord append-only | `consent_records` | Ativar uso |
| Criptografia e hash de documento | `src/lib/encrypt.ts` | Reutilizar para CNPJ e dados de pessoa física |
| Máscara e redação de logs | `src/lib/mask.ts`, `logger.ts` | Reutilizar |
| Envelope de resposta e erros | `respond.ts`, `errors.ts` | Manter |
| Painel e design system | `src/app/painel/`, `src/design-system/` | Ampliar |
| Permissões de lead declaradas | `permissions.ts` | Implementar módulo |

---

## 5. Falhas e correções obrigatórias (Sprint A)

### 5.1 Falhas

| ID | Sev. | Falha | Correção |
|---|---|---|---|
| F1 | Alta | `listHierarchy` (SUPORTE) lista integradores sem Gestor como Gestores (query de `managers` não filtra papel). Afeta lista, KPI, selects e Visão Geral. | Filtrar `managers` por papel GESTOR. Teste de integração. |
| F2 | Alta | Transferência aceita origem = destino. Destino não validado como Gestor ativo. | Validar: origem ≠ destino; origem e destino são GESTOR `ACTIVE`. |
| F3 | Alta | Cadastro aceita senha de 6 caracteres; login exige 8. | Schema único de senha, mínimo 8, em cadastro e login. |
| F4 | Alta | Senha `khroma123` pré-preenchida em quatro formulários. | Remover. Senha gerada (D-31). Troca no primeiro acesso. |
| F5 | Alta | `/painel/repasse` é tela estática com "Salvar" sem ação. | Remover a tela (substituída pela configuração de participações). |
| F6 | Alta | Sem feedback de erro ou sucesso nos forms e no login; erros caem na página padrão do Next. | `useActionState` nos forms; `error.tsx` e `not-found.tsx`; mensagem "Credenciais inválidas." no login. |
| F7 | Média | `/painel/auditoria` sem tratamento de acesso negado; GESTOR que digita a URL recebe erro. | Guarda de página por permissão, com tela de acesso negado. |
| F8 | Média | Páginas do painel sem guarda de papel; formulários aparecem sem permissão. | `checkPermission` em cada página e formulário. |
| F9 | Média | Custódia promete atribuir integradores órfãos, mas não há ação para isso. | Ação auditada `ASSIGN_INTEGRATOR_TO_MANAGER`, só SUPORTE, com `before` e `after`. |
| F10 | Média | `revalidatePath('/painel')` não atualiza subpáginas. | Revalidar `'layout'` ou usar tags. Validar em runtime. |
| F11 | Baixa | Login e logout duplicados (rota HTTP e server action). | Um caso de uso por operação. |

### 5.2 Correções de código

| ID | Achado | Correção |
|---|---|---|
| C-01 | Forms de Gestor e Integrador não têm campo de documento; a action lê `document`. | Campo CNPJ com máscara. |
| C-02 | `document` é string livre. | Validação de CNPJ com dígitos verificadores. Duplicidade com `ConflictError`. |
| C-03 | `AuditLog` só grava `after`. | Gravar `before` e `after` em toda escrita auditada. |
| C-04 | Gestor `DEPARTED` não entra em custódia. | Transição para custódia do SUPORTE, em transação única com lock. |
| C-05 | Repasse com percentual global 10%/15%. | Remover. |
| C-06 | Textos "Split fixo 100% SUPORTE" e "Asaas (R$ 2,00)". | Reescrever conforme D-11 e D-12. |
| C-07 | `resolvePaymentConfiguration` com `DIRETO`/`VIA_INTEGRADOR` e `usesAsaas`. | Substituir por `ReceiptChannel` (`OWN` / `ASAAS`), fixo por integrador. |
| C-08 | `/termos` e `/privacidade` estáticos. | Migrar para `LegalDocumentVersion`. |
| C-09 | Documentação diz F2 concluída e F1 em andamento. | Alinhar após validação. |
| C-10 | Zip inclui `.env` e `.env.local`. | Remover do pacote. Rotacionar segredos se forem reais. |

### 5.3 Inconsistências back x front

| ID | Inconsistência | Ação |
|---|---|---|
| I1 | Action lê `document` e a UI não envia. | Campo CNPJ (C-01). |
| I2 | Textos de split e taxa contradizem D-11 e D-12. | C-06. |
| I3 | Rótulos "Via Asaas" / "Próprio" por `paymentFlow`. | Rótulos por `ReceiptChannel`. |
| I4 | Sidebar escolhe menus por string de papel. | Menus derivados de permissões. |
| I5 | Login exige 8; cadastro aceita 6. | Schema único (F3). |
| I6 | Action de integrador recalcula `usesAsaas` e ignora o valor do cliente. | Remover o campo do form. |
| I7 | Permissões sem tela (`lead:*`, `consent:read`, `session:revoke`, `*:update`, `*:archive`). | Cada permissão entra com sua tela ou action. |

### 5.4 Ausências a cobrir

- Edição e arquivamento de organização e usuário, com `before` e `after`.
- Alteração de status de usuário (`SUSPENDED`), hoje inalcançável pela UI.
- Reatribuição de integrador a outro Gestor (F9).
- Troca de senha obrigatória (D-31).
- Revogação de sessões pela UI.
- MFA para SUPORTE (SB-01).
- Testes de integração de `hierarchy-service`.
- Estados de carregamento, sucesso e erro.

### 5.5 Melhorias da Sprint A (ordem)

1. Filtrar `managers` por papel (F1).
2. Validar transferência (F2).
3. Schema único de senha e senha gerada (F3, F4).
4. Remover repasse estático (F5).
5. Feedback de erro e sucesso (F6).
6. Guardas de página por permissão (F7, F8).
7. Atribuição de órfão auditada (F9).
8. Revalidação de páginas (F10).
9. Campo CNPJ e validação (C-01, C-02).
10. Sidebar por permissões (I4).
11. Textos de taxa e canal (C-06, I3).
12. Login e logout com um caso de uso (F11).
13. Testes de integração de `hierarchy-service`.
14. Estados de carregamento e feedback nas ações.

**Critério de conclusão da Sprint A:** itens 1 a 13 com critério cumprido. Suíte de `hierarchy-service` verde. O item 14 (estados de carregamento e feedback) é desejável, mas não bloqueia o fechamento da sprint — fica como melhoria contínua.

---

## 6. Módulos, entidades e regras

Convenções para todas as tabelas novas: UUID; `organization_id` ou dono explícito; RLS forçada; soft delete (`deletedAt`) com `archive`; `Decimal(12,2)` para dinheiro; datas em UTC; escrita auditada com `before` e `after`; política de acesso e classificação de dado no mesmo commit.

### 6.1 Cadastros do SUPORTE (configuração)

| Entidade | Campos principais | Regra |
|---|---|---|
| `Product` | código, nome, descrição, ativo | Catálogo. Leitura liberada aos parceiros. |
| `ResponsibleCompany` (empresa/SPE) | razão social, CNPJ (criptografado, com hash), ativo | Cadastro do SUPORTE. |
| `ProductCompanyLink` | produto, empresa, vigência | Uma empresa responsável por produto por faixa de vigência (constraint por `daterange`). |
| `ProductParticipation` | produto, ator (SUPORTE, SPE, Gestor), papel, parcela, vigência, status `RASCUNHO`/`APROVADA` | Só regra aprovada é usada. Não há exigência de soma igual a 100%. O integrador não participa da distribuição. Substitui `ProductFinancialRule`. |
| `LicensePrice` | produto, valor, vigência | Preço de licença 1:1. Sem preço vigente, não licencia. |
| `DueDayOption` | ~~dia (5, 15 ou 20)~~ | Superado: data de vencimento é livremente escolhida pelo integrador (D-25). |
| `DelinquencyPolicy` | versão, `block_after_days` (padrão 5, configurável), `reference_days` (separado), passos de notificação, vigência | Só SUPORTE. Todos os prazos e datas são definidos em tela própria do SUPORTE. Valores pendentes de validação. |
| `InitialChargePolicy` | ciclo 3 etapas (1º integral, 2º pró-rata dias, 3º+ cheio) | Regra definida em D-33: 1º valor integral, 2º ajuste proporcional em dias até a data de vencimento escolhida pelo integrador, 3º em diante valor cheio regular. |
| `DddRoute` | DDD, região, `responsible_type` (GESTOR, DISTRIBUIDOR, INTEGRADOR), `responsible_org_id`, vigência | Um responsável ativo por DDD por vigência. Só SUPORTE altera. |
| `ConfigParameter` (+ `ConfigParameterVersion`) | chave, valor JSON, status `PENDENTE_VALIDACAO`/`VALIDADO`, `validated_by`, `validated_at`, vigência | Registro das pendências do PDF (D-26). |

### 6.2 Parcerias e canais

| Entidade | Campos principais | Regra |
|---|---|---|
| `Organization` (existente) | tipo `PARCEIRA` para Gestor e Integrador, `managerId` | Integrador tem um Gestor titular (D-05). |
| `DistributorLink` | gestor, distribuidor, vigência, status | Distribuidor vinculado ao Gestor (D-02). Substitui a flag `isDistributor`. |
| `ReceiptChannel` | integrador, canal (`OWN` / `ASAAS`), definido no cadastro, autor | Fixo por integrador (D-08), definido quando o Gestor ou o SUPORTE cadastra o integrador. Alteração só auditada, com novo registro e vigência (Q-13). |
| `IntegratorAsaasAccount` | integrador, identificador da conta Asaas, status de conexão | Conta do integrador usada no canal Asaas (Q-02). Credenciais criptografadas. |
| `IntegratorCommercialCondition` | integrador, produto (opcional), tipo (VOLUME, LICENÇAS, PACOTE, NEGOCIAÇÃO), valor, vigência, autor | Histórico append. Não calcula margem do integrador. |

### 6.3 Leads

| Entidade | Campos principais | Regra |
|---|---|---|
| `Lead` | origem, nome, e-mail, telefone (E.164), DDD derivado, status, `assigned_org_id`, `assigned_at` | Estados: `NEW`, `UNROUTED`, `ASSIGNED`, `CONVERTED`, `DISCARDED`, `DUPLICATE`. |
| `LeadEvent` | lead, evento, ator, data | Append-only. |

- Ingestão em `POST /api/leads/ingest`, autenticada por segredo, com schema estrito, rate limit e resposta 202. Todo lead é gravado.
- DDD sem responsável: `UNROUTED`, visível ao SUPORTE. Nunca atribuído a parceiro não autorizado.
- Duplicidade por telefone, e-mail e janela de tempo, marcando `DUPLICATE`.
- SUPORTE vê todos. Parceiros veem só os atribuídos.

### 6.4 Contratos, itens e habilitação

| Entidade | Campos principais | Regra |
|---|---|---|
| `Contract` | consumidor, integrador, gestor (denormalizado), `due_day`, status, `version` | Lock otimista em `version`. |
| `ContractItem` | contrato, produto, empresa (snapshot do vínculo), valor, status comercial, status financeiro, status de habilitação, quantidade de licenças | Três status separados. Composição preservada por item. |
| `ServiceActivation` | item, `requested_at`, `payment_confirmed_at`, `enabled_at`, `cycle_entry_date` | Habilita só com pagamento confirmado ou relatório quitado (ver §6.6). |
| `BillingCycle` | consumidor, referência AAAA-MM, âncora de vencimento | Serviço contratado no meio do mês entra no ciclo seguinte (Q-03). |
| `Unit`, `PersonPhysical`, `Equipment` | conforme F3 do plano | Vinculados ao item do contrato. |
| `License`, `LicenseItem`, `UserSeat` | conforme F4 do plano | Quantidade contratada (limite de uso). Não é valor financeiro. |

### 6.5 Cobrança ao consumidor (boleto)

| Entidade | Campos principais | Regra |
|---|---|---|
| `Charge` | contrato, referência de ciclo, vencimento, valor total, canal, status, `asaas_charge_id`, integrador, gestor | Status: `EMITIDA`, `AGUARDANDO`, `PAGA`, `VENCIDA`, `CANCELADA`, `ESTORNADA`. Canal `ASAAS` emite boleto na conta do integrador. No canal `ASAAS`, o valor total inclui R$ 2,00 de taxa operacional por boleto. |
| `ChargeItem` | cobrança, tipo (`SERVICO` / `FEE`), item do contrato, produto, empresa, valor | Preserva composição por item. A linha `FEE` é a taxa operacional de R$ 2,00, paga pelo consumidor. Sem mistura de receitas. |
| `AsaasEvent` | `event_id` (único), tipo, hash do payload, recebido, processado | Idempotência por `event_id`. Webhook verificado conforme Asaas. |

### 6.6 Fechamento de licenças

| Entidade | Campos principais | Regra |
|---|---|---|
| `ClosingPeriod` | integrador, período, data de geração, data limite, status | Ciclo de fechamento (Q-05). |
| `ClosingReport` | período, integrador, valor total, status `GERADO`, `AGUARDANDO_PAGAMENTO`, `QUITADO`, `VENCIDO`, `CANCELADO` | Um por integrador e período. Imutável após geração. Correções geram relatório complementar ou estorno (Q-08). |
| `ClosingReportLine` | relatório, tipo (`LICENSE` / `FEE`), referência (licença ou cobrança), produto, consumidor, quantidade, preço unitário, valor | Licença: 1:1 pelo `LicensePrice`, para as licenças ativas no fechamento. Taxa: uma linha por boleto pago via Asaas desde o fechamento anterior, repassada ao SUPORTE. |
| `OperationalFeeEntry` | cobrança, linha de relatório, valor, motivo | Ledger append-only da taxa. Nunca `DELETE`. |
| Cobrança do relatório | `asaas_charge_id`, vencimento | Emitida na conta Asaas do SUPORTE. Quitação por webhook libera o período. |

### 6.7 Distribuição por apuração

| Entidade | Campos principais | Regra |
|---|---|---|
| `DistributionRun` | período, produto, base (valor de licenças quitado no relatório), status | Gerado por período e produto. Só com participações aprovadas. Base é a quitação do relatório de fechamento. |
| `DistributionLine` | lote, ator, papel, parcela, valor, status `PREVISTO`/`PAGO`/`CONCILIADO` | Linhas por ator (SUPORTE, SPE, Gestor). Taxa fora da base. Integrador não participa. |
| Reconciliação | pagamento ↔ cobrança ↔ linha de relatório ↔ lote | Tela de conciliação. |

### 6.8 Inadimplência e bloqueio

| Entidade | Campos principais | Regra |
|---|---|---|
| `DelinquencyCase` | origem (`CHARGE` ou `CLOSING_REPORT`), referência, `started_at`, dias de atraso (calculado), status `ABERTO`/`BLOQUEADO`/`REGULARIZADO`, `blocked_at`, `regularized_at` | Dois domínios: cobrança ao consumidor e relatório de fechamento. |
| `AccessBlock` | item ou equipamento, motivo, `started_at`, `ended_at` | Consultado pelo cálculo de acesso efetivo. |
| Job diário | - | Idempotente por referência e dia. Ator `SISTEMA`. |

- Consumidor: sem pagamento até o `block_after_days` da política vigente, bloqueio auditado. Pagamento antes desse prazo não gera bloqueio (valor padrão 5, a confirmar em tela do SUPORTE, Q-07).
- Integrador: relatório não quitado até a data limite, equipamentos do período seguinte não liberados e caso aberto.
- Pagamento confirmado: regularização auditada e acesso restabelecido.

### 6.9 Termos, aceites e menores (estrutura)

| Entidade | Campos principais | Regra |
|---|---|---|
| `LegalDocument` | tipo (USO, PRIVACIDADE, RESPONSABILIDADE, CONTRATO_GESTOR, CONTRATO_DISTRIBUIDOR, CONTRATO_INTEGRADOR, CONTRATO_CLIENTE, AUTORIZAÇÃO_RESPONSÁVEL), título | - |
| `LegalDocumentVersion` | documento, versão, conteúdo, status (`RASCUNHO`, `PENDENTE_VALIDACAO_JURÍDICA`, `VIGENTE`, `SUBSTITUÍDA`), publicado por, publicado em | Imutável após publicação. Alteração gera nova versão. |
| `Acceptance` | sujeito, versão, data, IP, user agent, canal, assinante (responsável, se menor) | Append-only. Liga-se a `ConsentRecord` quando a base for consentimento. |
| `GuardianLink` | menor, responsável, relação, vigência, verificado em, método, status | Vincula menor a responsável identificado. |
| `MinorAuthorization` | menor, vínculo do responsável, versão do documento, tipo, concedida ou revogada, datas | Append-only. |
| `PersonPhysical` (ampliada) | data de nascimento (criptografada, restrita), faixa etária calculada | Faixas em `ConfigParameter`, pendentes de validação. |

- Versão pendente de validação exibe aviso de rascunho. Se o aceite é permitido nesse estado, é parâmetro (Q-10).
- Dados de menor são restritos: visíveis ao SUPORTE e ao integrador com `minor:read`. Mascarados no DTO.
- Serviço para menor exige `GuardianLink` ativo. A regra é parâmetro (Q-10).

### 6.10 Parceria de custódia

- `DEPARTED` do Gestor coloca a carteira em custódia do SUPORTE (D-04), em transação única com lock.
- Transferência para novo Gestor preserva IDs, contratos, licenças e histórico. É evento auditado com `before` e `after`.

### 6.11 Atendimento e operação (Fase 6 do plano)

- `Ticket`: histórico, vínculo com organização, equipamento e licença.
- Substituição de integrador sem perda de histórico.
- Relatórios: carteira, licenças, inadimplência, taxa, fechamento e distribuição. Cada relatório respeita o escopo do ator.
- Exportação sem execução de fórmula em planilha.

### 6.12 Integrações

| Entidade / fluxo | Regra |
|---|---|
| `OutboxEvent` | Tipos: `PRODUCT_UPSERTED`, `COMPANY_UPSERTED`, `PRODUCT_COMPANY_LINKED`, `PARTICIPATION_APPROVED`, `DDD_ROUTE_CHANGED`, `PARTNER_CREATED`, `POLICY_CHANGED`. Alvo: OMNI, MARTES, MKT, LUX. Gravado na mesma transação da mudança. |
| Dispatcher | Assinatura HMAC, retry exponencial, dead-letter, painel de status para o SUPORTE. |
| Entrada | Leads (§6.3) e webhook Asaas (§6.5, §6.6). |

- Payload com ids e cadastros públicos. Documento, data de nascimento e dado restrito não saem do CRM.
- Contrato de cada sistema externo: Q-09.

---

## 7. Permissões e RLS

### 7.1 Permissões novas

| Permissão | Quem |
|---|---|
| `config:product:manage`, `config:company:manage`, `config:link:manage`, `config:participation:manage`, `config:license-price:manage`, `config:ddd:manage`, `config:policy:manage`, `config:parameter:manage` | SUPORTE |
| `config:read` (catálogo) | Parceiros autenticados |
| `channel:manage` | SUPORTE |
| `contract:create`, `contract:read`, `contract:amend` | Integrador (próprios), Gestor (carteira), SUPORTE |
| `billing:read`, `billing:reissue`, `billing:cancel` | Integrador (próprios), Gestor (carteira), SUPORTE |
| `closing:read` | Integrador (próprio), Gestor (carteira), SUPORTE |
| `closing:generate` | Job e SUPORTE |
| `distribution:read` | Gestor (sua parcela), SUPORTE |
| `distribution:manage` | SUPORTE |
| `delinquency:read`, `delinquency:override` | Parceiros (leitura), SUPORTE (override) |
| `legal:document:manage`, `legal:acceptance:read` | SUPORTE |
| `minor:read`, `minor:guardian:manage` | SUPORTE; integrador com restrição |
| `integration:outbox:read` | SUPORTE |
| `lead:*` | Conforme §6.3 |
| `organization:update`, `organization:archive`, `user:update`, `user:archive` | Conforme matriz da Sprint A |

Permissões de saldo não existem neste modelo.

### 7.2 Políticas RLS

- Configuração: escrita só SUPORTE. Catálogo de produtos legível aos parceiros. Participações, preços de licença e valores da KHROMA só SUPORTE.
- `DddRoute`: SUPORTE, Gestor responsável e Integrador responsável.
- `Lead`: SUPORTE vê tudo; parceiros veem o atribuído.
- `Contract`, `Charge`, `ClosingReport`: caminhos de acesso tenant e carteira (STE-DEV §3.2). Integrador vê os próprios relatórios.
- `DistributionLine`: cada ator vê as próprias linhas; SUPORTE vê todas.
- Append-only (`AuditLog`, `ConsentRecord`, `Acceptance`, `MinorAuthorization`, `AsaasEvent`, `OperationalFeeEntry`, `LeadEvent`): `REVOKE UPDATE, DELETE`.

---

## 8. Ordem de implementação

| Sprint | Escopo | Critério de aceite |
|---|---|---|
| **A** | Falhas F1 a F11, correções C-01 a C-10, inconsistências I1 a I7, ausências de §5.4, melhorias de §5.5. | Testes de contrato para CNPJ; `before` no audit; custódia em transação única; senha única e gerada; feedback de erro; guardas de página; suíte `hierarchy-service` verde. |
| **B** | Cadastros do SUPORTE (§6.1), incluindo `ProductParticipation`, `LicensePrice`, `DueDayOption`, `DelinquencyPolicy`, `InitialChargePolicy`, `ConfigParameter`. Telas em `/painel/configuracoes`. | Alteração sem código. Histórico com vigência. Regra não aprovada não é usada. |
| **C** | Parcerias (`DistributorLink`, `ReceiptChannel`, `IntegratorAsaasAccount`), condições comerciais, leads com DDD e ingestão. | Lead com DDD cadastrado, alterado e sem responsável. Canal fixo por integrador. |
| **D** | Contratos, itens, habilitação, licenças 1:1 (`LicenseItem`, `UserSeat`), ciclo mensal, vencimento 5/15/20. | Serviço contratado no dia 25 entra no ciclo seguinte. Habilitação só após pagamento ou relatório quitado. Licença sem preço vigente é recusada. |
| **E** | Canal Asaas: `Charge`, `ChargeItem`, webhook idempotente, `OperationalFeeEntry`, geração de `ClosingReport` com linhas 1:1 e taxa, reconciliação. | Webhook duplicado não duplica taxa. Canal Próprio não gera taxa. Cancelamento antes do pagamento não gera taxa. Relatório reproduz o total das linhas. |
| **F** | Fechamento: cobrança do relatório, quitação via webhook, liberação de equipamentos, data limite, inadimplência (consumidor e relatório), regularização. | Quitação libera o período seguinte. Sem quitação na data limite, bloqueio auditado. Pagamento antes do prazo da política vigente sem bloqueio. |
| **G** | Compliance: `LegalDocumentVersion`, `Acceptance`, `GuardianLink`, `MinorAuthorization`, relatórios de conformidade, direitos do titular (CF-07). Provedor de e-mail escolhido aqui, se necessário. | Aceite vinculado à versão exata. Menor sem responsável não recebe serviço. Consulta restrita. |
| **H** | Integrações: `OutboxEvent`, dispatcher, contratos com Omni, Martes, MKT e Lux. Pode começar após B. | Entrega idempotente. Retry. Nenhum dado restrito no payload. |
| **I** | Distribuição por apuração (`DistributionRun`, `DistributionLine`), relatórios (§6.11), exportação, auditoria paginada e filtrada (P2-13). | Distribuição fecha com total recebido menos taxa. Relatórios respeitam escopo. Exportação sem fórmula. |

**Dependências:** B bloqueia C, D e E. D bloqueia E e F. E bloqueia F. I depende de E. H depende de B e dos contratos externos.

**Bloqueios por sprint (questões que devem estar respondidas antes de iniciar):**

| Sprint | Questões a fechar antes |
|---|---|
| A | Q-14 |
| B | Q-17 |
| C | Q-02, Q-13 |
| D | Q-03 |
| E | Q-02, Q-03, Q-08 |
| F | Q-05, Q-06, Q-07, Q-16 |
| G | Q-10 |
| H | Q-09 |
| I | Q-08, Q-12 |

---

## 9. Cenários de teste

### 9.1 Do PDF (seção 12.2)

| Cenário | Verificação |
|---|---|
| Cadastro de Gestor e Integrador com CNPJ válido, inválido e duplicado | Validação e erro amigável. |
| Cliente com três produtos em SPEs diferentes | Itens separados, sem mistura de receitas. |
| Pagamento via Asaas e pagamento processado pelo gateway | Conciliação entre cobrança, relatório, taxa e distribuição. |
| Lead com DDD cadastrado, alterado e sem responsável | Roteamento correto. `UNROUTED` no último caso. |
| Contrato com vencimento nos dias 5, 15 e 20 | Cobrança na data fixa. |
| Serviço novo no mês com pagamento confirmado e não confirmado | Habilitação só com confirmação. |
| Cobrança vencida com pagamento antes do prazo de bloqueio da política vigente e sem pagamento após o prazo | Sem bloqueio no primeiro caso. Bloqueio auditado no segundo. |
| Regularização após bloqueio | Acesso restabelecido e auditado. |
| Cadastro de menor com responsável, aceite de versão e consulta restrita | Sem responsável, sem serviço. Dado restrito mascarado. |
| Alteração de condição comercial, permissão ou regra financeira | Trilha com `before` e `after`. |

### 9.2 Do modelo financeiro

| Cenário | Verificação |
|---|---|
| Integrador em canal Próprio com boleto pago | Nenhuma linha de taxa no relatório. |
| Integrador em canal Asaas com dois boletos pagos e um cancelado | Duas linhas de taxa. Nenhuma para o cancelado. |
| Relatório com três licenças de preços diferentes | Três linhas 1:1 pelo preço vigente de cada licença. |
| Licença sem preço vigente | Licenciamento recusado. |
| Relatório quitado | Equipamentos do período seguinte liberados. |
| Relatório não quitado na data limite | Equipamentos não liberados. Caso de inadimplência aberto. |
| Distribuição de produto com SUPORTE, SPE e Gestor | Linhas geradas só para atores com parcela. Taxa fora da base. |
| Participação sem nenhuma parcela definida | Aprovação recusada. |
| Webhook Asaas duplicado | Processado uma vez. |
| Correção de relatório após quitação | Estorno ou complementar, conforme Q-08. Nunca alteração do relatório quitado. |

### 9.3 De segurança

| Cenário | Verificação |
|---|---|
| Acesso cruzado entre tenants e carteiras | RLS nega acesso fora do escopo. |
| Integrador tenta ver relatório de outro integrador | Negado. |
| GESTOR acessa URL de auditoria | Tela de acesso negado. |
| Senha de 6 caracteres | Recusada. |
| Usuário novo sem trocar senha | Acesso restrito até troca. |
| Entrega duplicada no outbox | Idempotente no destinatário. |

---

## 10. Regras de negócio consolidadas

- **Taxa:** R$ 2,00 fixos, pagos pelo consumidor em cada boleto pago via canal Asaas (valor acrescido ao boleto). Repassados integralmente ao SUPORTE no relatório de fechamento. Zero em canal Próprio e em B2B. Fora da base de distribuição.
- **Licença:** uma linha por licença ativa no fechamento, pelo preço vigente. Quantidade é limite de uso, não saldo monetário.
- **Período:** o relatório cobra o uso do período seguinte, de forma antecipada.
- **Liberação:** quitação libera equipamentos do período seguinte.
- **Vencimento do consumidor:** data fixa do contrato entre as opções cadastradas. Sem pró-rata automático.
- **Distribuição:** por produto, conforme participações aprovadas. Sem split no pagamento.
- **Dinheiro:** `Decimal(12,2)`. Sem `float`.
- **Datas:** UTC no banco. Exibição em `America/Sao_Paulo`.
- **Preço:** tabela KHROMA separada do preço de revenda. Sem cálculo de margem do integrador.
- **Auditoria:** toda escrita com ator, ação, entidade, `before` e `after`.

---

## 11. Riscos

| Risco | Impacto | Mitigação |
|---|---|---|
| Vazamento entre tenants ou carteiras | Crítico | RLS forçada e testes de acesso cruzado em cada entidade nova. |
| Relatório ou distribuição com regra não aprovada | Alto | Só participações e preços aprovados são usados. |
| Canal Asaas sem conta do integrador definida | Alto | Q-02 antes da Sprint E. |
| Webhook Asaas duplicado | Alto | Idempotência por `event_id`. |
| Relatório ou distribuição com total divergente | Alto | Reconciliação e teste de soma. |
| Senha gerada exibida e perdida | Médio | Mostrar uma vez, forçar troca, registrar em auditoria a geração (sem a senha). |
| Integração com sistemas externos sem contrato | Médio | Outbox desacoplado e contrato por alvo. |
| Estrutura de menores antes da validação jurídica | Alto | Serviço para menor bloqueado sem responsável. Regras em parâmetro. |
| Troca de senha afeta usuários com senha padrão já cadastrados | Médio | Migração que força troca no próximo login. |

---

## 12. Questões em aberto

| ID | Questão | Bloqueia |
|---|---|---|
| Q-01 | ~~Período de apuração da taxa~~ **Respondido:** boletos pagos via Asaas desde o fechamento anterior. Incorporado em D-17. | - |
| Q-02 | Conta Asaas do integrador: conta própria do integrador conectada ao CRM por API, ou subconta criada pelo CRM? | Sprint C e E |
| Q-03 | Licença contratada depois do fechamento e antes do fim do período: entra no relatório seguinte ou gera relatório complementar? | Sprint D e F |
| Q-04 | ~~Retrato ou previsão~~ **Respondido:** retrato — licenças ativas no momento do fechamento. Incorporado em D-16. | - |
| Q-05 | Ciclo do fechamento: mensal, quinzenal ou outro? | Sprint F |
| Q-06 | Data limite: prazo fixo em dias após a geração, ou parâmetro do SUPORTE? Cancelamento com taxa já no relatório: estorno no relatório seguinte? | Sprint F |
| Q-07 | Inadimplência de consumidor: 5 ou 7 dias? São parâmetros separados. | Sprint F |
| Q-08 | Correção depois da quitação: estorno, relatório complementar ou nova apuração? | Sprint E e I |
| Q-09 | Integração com Omni, Martes, MKT e Lux: saída, entrada ou ambas? Eventos e formato? | Sprint H |
| Q-10 | Faixas etárias. Serviço para menor bloqueado ou liberado sem validação jurídica? | Sprint G |
| Q-11 | ~~Participação do Integrador na distribuição~~ **Respondido:** o integrador não participa da distribuição. Preço cobrado do consumidor é receita dele, fora da apuração. Incorporado em §3.1 Eixo 3 e §6.7. | - |
| Q-12 | ~~Forma de pagamento da distribuição aos atores~~ **Respondido:** marcação manual do SUPORTE — gera o lote `PREVISTO`, marca `PAGO` na transferência e concilia depois (`CONCILIADO`), com auditoria before/after. Sem integração bancária. Incorporado em §6.7 e Sprint I. | - |
| Q-13 | Canal pode mudar depois de definido? Se sim, como ficam os relatórios em aberto? | Sprint C e E |
| Q-14 | ~~CNPJ obrigatório para Gestor e Integrador, ou opcional?~~ **Respondido:** obrigatório. Incorporado para a Sprint A. | - |
| Q-15 | "Consumidor [conta]" é a organização consumidora? | §6.4 |
| Q-16 | Provedor de e-mail, para notificações de inadimplência. | Sprint F |
| Q-17 | ~~Valores das políticas de cobrança inicial e pró-rata~~ **Respondido:** 1º pagamento integral; 2º pagamento pró-rata pelos dias entre o 1º pagamento e a data de vencimento escolhida pelo integrador; 3º em diante valor cheio regular. Incorporado em D-33. | - |

Questões já respondidas e incorporadas: uso de licença 1:1; taxa só em canal Asaas e paga pelo consumidor (acrescida ao boleto); período seguinte antecipado; retrato de licenças ativas no fechamento; taxa apurada desde o fechamento anterior; quitação libera equipamentos; distribuição só a SUPORTE, SPE e Gestor (integrador fora); canal definido no cadastro do integrador; prazos de inadimplência configuráveis em tela do SUPORTE; Distribuidor ligado ao Gestor; senha gerada; sem split; sem saldo pré-pago; CNPJ obrigatório (Q-14); vencimento de livre escolha do integrador (sem 5, 15, 20); política de cobrança em 3 ciclos com pró-rata no 2º mês (Q-17); redefinição de fechamento postergada; pagamento da distribuição por marcação manual do SUPORTE, `PAGO` → `CONCILIADO` (Q-12); base da distribuição fechando em 100% na apuração, com o SUPORTE também cadastrado.

---

## 13. Itens removidos e superados

Para evitar leitura de versões anteriores:

| Item | Situação |
|---|---|
| Datas de vencimento pré-definidas (5, 15, 20) | Superadas. Vencimento de livre escolha pelo integrador (D-25). |
| Saldo pré-pago do integrador (`IntegratorBalance`, `BalanceEntry`, débito de licença e de taxa) | Removido. |
| Modos `DIRETO` e `VIA_INTEGRADOR` (`paymentFlow`) | Substituídos por `ReceiptChannel`. |
| Flag `usesAsaas` por integrador | Substituída por `ReceiptChannel`. |
| Split de pagamento e API de split por item | Removidos (D-12). |
| Cenário de split bancário (PDF 3.7) | Fora do escopo. |
| Repasse com 10% e 15% globais | Removido (F5, C-05). |
| "Split fixo 100% SUPORTE" | Removido (C-06). |
| `ProductFinancialRule` | Substituída por `ProductParticipation`. |
| Convite por e-mail para senha inicial | Substituído por senha gerada (D-31). |
| Distribuidor com relação direta ao Integrador | Removida (D-02). |

---

## 14. Fora do escopo desta entrega

- Validação jurídica de termos, contratos, aceites e cenários com menores (sprint próprio).
- Split bancário e API de split por item.
- Captura, transmissão ou armazenamento de imagens e vídeos (Zero Imagem).
- Identidade visual definitiva (tokens provisórios).
- Saldo pré-pago financeiro.
