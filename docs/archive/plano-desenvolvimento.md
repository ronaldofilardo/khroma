# KHROMA CRM — Plano de Desenvolvimento

**Versão:** 1.0
**Data:** 2026-11-16
**Método:** Elephant-Goldfish (EGM) + STE-DEV — Fluxo A, Trilha S
**Base:** `KHROMA_CRM_v1.1` + Aditivo A (Zero Imagem) + Aditivo B (Financeiro) + 11 pontos de escopo aprovados
**Documentos irmãos:** [`ste-dev.md`](./ste-dev.md) (decisões e escopo de regras) · [`glossario.md`](./glossario.md) (terminologia canônica)

---

## 1. Objetivo

Entregar o CRM KHROMA — licenciamento e gestão comercial B2B com cobrança do consumidor final — em sete fases verticais, cada uma atravessando os seis pilares da Trilha S (Front ↔ APIs ↔ Back ↔ RBAC ↔ Banco ↔ RLS) mais os dois transversais (Conformidade e Segurança de Aplicação).

O plano não descreve telas finais nem identidade visual: a marca KHROMA entra depois, sobre tokens provisórios, sem redesign.

---

## 2. Como o trabalho é conduzido

### 2.1 Cadência EGM

| Etapa | Quem | Saída |
|---|---|---|
| **Elefante — mapear** | Mapeia contexto, regras, entidades, riscos e perguntas abertas. **Não escreve código antes da aprovação.** | Mapa da fase + perguntas de decisão |
| **Decisão** | Usuário aprova, corrige ou rejeita cada ponto aberto | Escopo travado da fase |
| **Goldfish — auditar** | Audita o entregável em 4 eixos com veredito **PASS** ou **REVISE** | Relatório de auditoria com achados |
| **Correção** | Corrige os achados REVISE | Nova versão para auditoria |
| **Gate** | Só avança com PASS nos 4 eixos e DoD verde | Fase encerrada |

Os quatro eixos de auditoria do Goldfish, aplicados a toda fase:

1. **Fidelidade ao escopo** — o entregue é o aprovado, nada a mais, nada a menos.
2. **Integridade estrutural** — os seis pilares e os dois transversais existem de fato, não apenas no papel.
3. **Consistência de regras** — R-01..R-48 e CF/SB respeitados ou com desvio declarado.
4. **Rastreabilidade** — toda decisão tem origem; todo desvio tem `// ste-exception` e registro em `ste-dev.md`.

### 2.2 Regra de trabalho

- Nenhuma fase começa sem o mapa aprovado (Elefante não edita antes da aprovação).
- Nenhuma fase encerra sem `verificar --trilha sistema` verde.
- Desvio de regra MUST é escrito no código e no registro — nunca silencioso.
- Toda entidade nova entra com RLS, política de acesso, auditoria e classificação de dado no mesmo commit.

---

## 3. Mapa de contexto consolidado

### 3.1 Atores e hierarquia

```
SUPORTE (operadora KHROMA)
  └── cadastra Gestor/Master (exclusivo)
        └── cadastra Coordenador e Integrador
              ├── Coordenador → delega a Funcionário
              └── Integrador → cadastra Funcionário, Organização consumidora,
                               Equipamento, Habilitação, Licença, Direito de Uso
                     └── vende ao Consumidor final (única relação B2C do sistema)
```

Toda relação comercial é **B2B**. B2C existe apenas entre Integrador e consumidor final.

### 3.2 Decisões travadas (não reabrir sem nova decisão)

| # | Decisão |
|---|---|
| D1 | Identidade visual virá depois; tokens provisórios agora |
| D2 | Lead chega de landing page externa, recebido pelo SUPORTE, distribuído a Gestor/Master ou Integrador |
| D3 | Todas as relações B2B; B2C só Integrador → consumidor final |
| D4 | Onboarding de Gestor/Master e Integrador feito pelo SUPORTE |
| D5 | Só SUPORTE cria Master/Gestor; Integrador criado por SUPORTE **ou** Gestor |
| D6 | Máquina de inadimplência configurável **somente** pelo SUPORTE |
| D7 | SUPORTE enxerga a carteira inteira de um Gestor; se o Gestor sai, SUPORTE assume custódia temporária até a transferência da carteira — sem recadastro |
| D8 | Regra de cartão documentada na seção "Taxa em cartão" |
| D9 | Taxa operacional: **R$ 2,00 fixos** por pagamento do consumidor final liquidado no Asaas; **R$ 0,00** quando o Integrador cobra por meios próprios; **R$ 0,00** em B2B. Não é percentual — R$ 299,00 ou R$ 1.234,00 geram os mesmos R$ 2,00 |
| D10 | Modalidade Asaas é **flag única da carteira**, definida no cadastro do Integrador: se "usa Asaas", **todas** as cobranças daquele Integrador passam pelo gateway. Não existe sobrescrita por cobrança |
| D11 | Reemissão gera nova taxa. Cancelamento antes do pagamento gera **estorno compensatório** em ledger append-only — nunca `DELETE`, nunca mutação de `operationalFee` |

### 3.3 Consequências arquiteturais de D9–D11

- `OperationalFeeEntry` é um livro-razão append-only: entradas positivas (cobrança) e negativas (estorno). O valor da taxa é **derivado**, nunca recalculado no registro original.
- `Integrator.usesAsaas` (booleano, imutável após o cadastro salvo ação administrativa auditada) determina o caminho de toda cobrança daquele Integrador.
- O repasse é calculado sobre o valor líquido, **sem** a taxa operacional na base.

---

## 4. Arquitetura alvo

### 4.1 Módulos

| Módulo | Responsabilidade | Fase |
|---|---|---|
| `hierarchy` | Atores, organizações, delegação, custódia, transferência | F1, F2 |
| `leads` | Caixa de entrada, triagem, atribuição, conversão | F2b |
| `assets` | Unidade, pessoa física, equipamento, compatibilidade, sinal operacional | F3 |
| `catalog` | Serviço, plano, perfil, medidor, política de inadimplência | F3, F5 |
| `licensing` | Licença, item, escopo, saldo, Direito de Uso | F4 |
| `access` | Cálculo do acesso efetivo (7 condições) | F4 |
| `billing` | Cobrança, itens, taxa operacional, Asaas, webhook | F5 |
| `settlement` | Regras de repasse, apuração, relatório | F5 |
| `service-desk` | Atendimento, substituição de Integrador | F6 |
| `audit` | Trilha de auditoria, relatórios de conformidade | F1, F6 |
| `signals` | Ingestão de estado lógico (schema preparado) | F3 (schema) |

### 4.2 Visualização em dois eixos (RLS)

Toda tabela de negócio nasce com: `organization_id` (eixo tenant), `manager_id` e/ou `integrator_id` (eixo carteira). Quatro caminhos de acesso são intencionais e estão declarados como desvio R-24:

1. **Tenant** — o ator vê a própria organização.
2. **Carteira do Gestor** — o Gestor vê o que está sob sua carteira.
3. **Carteira do Integrador** — o Integrador vê o que provisionou.
4. **Global SUPORTE** — visão integral, incluindo custódia.

Contexto de sessão injetado no início de cada transação: organização, ator e escopo (`SUPORTE` | `GESTOR` | `INTEGRADOR` | `CONSUMIDOR`, mais `AUTH` restrito ao login).

---

## 5. Fases

Cada fase tem: objetivo, entregáveis, regras ativadas, critério de aceite e risco principal.

### F1 — Fundação 🔄 *(em andamento)*

**Objetivo:** projeto executável, seguro por padrão e auditável, sem nenhuma feature de negócio.

**Entregáveis**
- Scaffold Next.js 15 / React 19 / TypeScript strict / Tailwind 4 / Prisma 6 / pnpm.
- Tokens provisórios, componentes base, páginas legais (privacidade, termos) com aviso de rascunho.
- Envelope de resposta `{ success, data }` / `{ success, error: { code, message } }`.
- Logger estruturado com correlação e redação de campos sensíveis.
- Prisma singleton, migração inicial com RLS forçada, papéis e políticas.
- Autenticação completa: argon2id, lockout 5×/15 min, sessão opaca com hash no banco, cookie `HttpOnly`/`Secure`/`SameSite=Strict`, TTL 30 min, logout revogando no servidor.
- RBAC por permissão atômica; `assertAuthorized`; transação com contexto.
- Rate limit, CORS com allowlist, cabeçalhos de segurança e CSP.
- `scripts/verificar.sh` com os sete blocos + checagem de código morto.
- Seed idempotente: organização OPERADORA + SUPORTE inicial (MFA pendente).
- Primeiros testes de domínio puro (lockout, mascaramento, criptografia, token).

**Regras ativadas:** R-07, R-09, R-11..R-14, R-24, R-26, R-33, R-35, R-39, R-41..R-44, SB-01..SB-06, SB-13, SB-14, SB-22, SB-24.

**Critério de aceite:** `verificar --trilha sistema` verde em projeto sem feature; login encerrando em sessão válida; nenhum endpoint acessível sem autorização.

**Risco:** o ambiente de execução ainda não tem shell disponível — instalação, geração do client e `verificar` estão pendentes de execução.

---

### F2 — Identidade e hierarquia

**Objetivo:** ciclo de vida completo dos atores, com custódia e transferência sem recadastro.

**Entregáveis**
- CRUD de Gestor/Master (exclusivo SUPORTE), Coordenador, Integrador, Funcionário — respeitando a matriz da §9 de `ste-dev.md`.
- Ciclo de vida do Gestor: `ACTIVE` → `SUSPENDED` → `DEPARTED` → carteira em `IN_CUSTODY` do SUPORTE.
- Transferência de carteira: evento auditado com `before`/`after`, sem recriar organização, Integrador, contrato, licença ou histórico.
- Delegação temporária de permissões, com expiração e revogação.
- Convite/ativação de conta, troca de senha, MFA para SUPORTE.
- Tela de auditoria de atores (quem criou quem, quando).

**Regras ativadas:** R-09, R-13, R-24, R-33, R-44, SB-01, SB-04.

**Critério de aceite:** marcar um Gestor como `DEPARTED` mantém 100% das entidades acessíveis sob custódia; transferir para novo Gestor mantém os mesmos IDs; todo o percurso aparece no `AuditLog`.

**Risco:** transição de custódia concorrente com operação em andamento — exige transação única e lock na carteira.

---

### F2b — Leads

**Objetivo:** receber o lead da landing page externa e encaminhá-lo ao dono correto.

**Entregáveis**
- `Lead` com origem, dados de contato, classificação e estado (`NEW` → `TRIAGED` → `ASSIGNED` → `CONVERTED`/`DISCARDED`).
- Caixa de entrada exclusiva do SUPORTE.
- Distribuição para Gestor/Master ou Integrador conforme a carteira.
- Conversão de lead em organização/Integrador reaproveitando o fluxo de F2.
- Endpoint de ingestão preparado para a landing page (autenticado por segredo, não por sessão).

**Critério de aceite:** lead criado pela ingestão aparece apenas para o SUPORTE até a atribuição; após atribuída, o destinatário vê somente os próprios leads.

**Risco:** ingestão externa é superfície nova — exige rate limit, validação estrita e proteção contra duplicidade.

---

### F3 — Ativos e serviços

**Objetivo:** modelar o que é gerenciado — organizações consumidoras, unidades, pessoas, equipamentos e catálogo.

**Entregáveis**
- Organização consumidora, Unidade, Pessoa Física (dados restritos criptografados, busca por hash determinístico, exibição mascarada).
- Equipamento e matriz de compatibilidade com serviço.
- Catálogo de Serviço, Plano, Perfil e Medidor.
- Habilitação de serviço em equipamento.
- `OperationalSignal` com schema preparado e validação que rejeita qualquer campo de imagem (Zero Imagem).

**Critério de aceite:** Integrador cadastra organização e ela aparece na carteira do Gestor correspondente; tentativa de enviar payload com `url`/`frame`/`imageData` é rejeitada com erro de contrato.

**Risco:** dado pessoal sensível entra no sistema aqui — classificação, criptografia e retenção precisam estar corretas antes do primeiro registro real.

---

### F4 — Licenciamento e acesso efetivo

**Objetivo:** transformar catálogo em licença vendável e decidir, a cada consulta, se o uso está liberado.

**Entregáveis**
- Licença, Item de licença, Escopo, Saldo, Contrato e Direito de Uso (rótulo visível obrigatório).
- Cálculo do **acesso efetivo** a partir das sete condições (contrato vigente, licença ativa, item pago, escopo compatível, equipamento habilitado, saldo disponível, sem bloqueio por inadimplência).
- Atribuição de Direito de Uso com controle de concorrência (lock pessimista na quantidade, otimista no contrato).
- Explicação do resultado do cálculo para suporte ("por que este acesso está negado").

**Critério de aceite:** nenhum caminho concede acesso sem passar pelo cálculo; a negação sempre informa qual condição falhou; concorrência na última unidade não gera saldo negativo.

**Risco:** é o núcleo lógico do produto — erro aqui vira liberação indevida ou bloqueio indevido de cliente pagante.

---

### F5 — Comercial, cobrança e inadimplência

**Objetivo:** cobrar, conciliar e regularizar automaticamente.

**Entregáveis**
- Flag `usesAsaas` no cadastro do Integrador (D10), com trilha de auditoria em alteração.
- Geração de cobrança, reemissão e cancelamento.
- `OperationalFeeEntry` append-only: R$ 2,00 na liquidação do consumidor final via Asaas; R$ 0,00 nos demais casos; estorno compensatório no cancelamento (D11).
- Integração Asaas: criação de cobrança, webhook com verificação de assinatura, idempotência por identificador de evento, reativação automática no pagamento.
- Máquina de inadimplência parametrizável **somente** pelo SUPORTE: marcos, bloqueios, notificações.
- Regras de repasse, apuração por período e relatório.
- Tela de conciliação: cobrança ↔ pagamento ↔ taxa ↔ repasse.

**Critério de aceite:** webhook duplicado não duplica taxa nem reativa duas vezes; cancelamento antes do pagamento produz estorno de mesmo valor; R$ 1.234,00 e R$ 299,00 geram taxa de R$ 2,00; cobrança de Integrador sem Asaas não gera taxa.

**Risco:** dinheiro. Cada regra precisa de teste de contrato e de reconciliação conferível.

---

### F6 — Operação

**Objetivo:** sustentar o dia a dia de atendimento e governança.

**Entregáveis**
- Ticket de atendimento com histórico e vínculo a organização/equipamento/licença.
- Substituição de Integrador com preservação de histórico.
- Transferência de carteira revisitada em escala, com relatório de impacto.
- Relatórios: carteira, licenças ativas, inadimplência, taxa operacional, repasse.
- Painel de auditoria e exportação com proteção contra injeção de fórmula.

**Critério de aceite:** todo relatório respeita o escopo do ator que o solicitou; exportação não executa fórmula em planilha; substituição de Integrador não perde vínculo histórico.

**Risco:** relatórios são o caminho mais fácil para vazar dado entre tenants — cada consulta precisa nascer sob RLS, não com filtro em memória.

---

### F7 — Entrega

**Objetivo:** operar em produção com reversibilidade.

**Entregáveis**
- DoD completo (§4.1 comum + §4.2 Trilha S).
- Backup e **restore testado** antes do primeiro deploy.
- Descrição de rollback em menos de 5 minutos (R-26).
- `script_audit` registrado com o resultado final.
- Runbook de incidente de dados (comunicação à ANPD).
- Documentos de operadores (Asaas, e-mail, hospedagem) anexados.
- Pipeline de CI rodando `verificar` em toda alteração.

**Critério de aceite:** restore executado com sucesso em ambiente de ensaio; rollback cronometrado; `verificar` verde no CI.

---

## 6. Dependências entre fases

```
F1 ──► F2 ──► F2b
        │
        ├──► F3 ──► F4 ──► F5 ──► F6 ──► F7
        │
        └──────────► (custódia e transferência alimentam F6)
```

- F2b depende de F2 apenas para a conversão do lead.
- F4 depende de F3 (catálogo e equipamentos) e F2 (quem licencia quem).
- F5 depende de F4 (o que se cobra) e de F2 (quem paga).
- Nenhuma fase de negócio avança sem F1 verde.

---

## 7. Definição de pronto

### 7.1 Comum a toda entrega

- Seis pilares presentes e conectados; nenhuma camada "para depois".
- Entrada validada com schema estrito; saída em DTO explícito, sem campo bruto do banco.
- Erros em envelope com código estável; nenhum detalhe interno exposto.
- Toda escrita auditada com ator, ação, entidade, antes e depois.
- Sem código morto, sem dependência circular, sem import de banco na UI.
- Texto de interface em pt-BR, terminologia do glossário, "Direito de Uso" onde aplicável.
- Acessibilidade: rótulo associado, foco visível, contraste, navegação por teclado.

### 7.2 Específico da Trilha S

- RLS ativa e forçada em toda tabela de negócio, com política por caminho de acesso.
- Contexto de transação injetado no servidor, nunca aceito do cliente.
- Autorização por permissão atômica, nunca por comparação de papel.
- Lockout, rate limit, CORS e cabeçalhos de segurança verificados.
- Dado classificado como restrito criptografado em repouso, com busca por hash.
- Nenhuma superfície de imagem (Zero Imagem preservado).

---

## 8. Riscos e mitigação

| Risco | Impacto | Mitigação |
|---|---|---|
| Vazamento entre tenants | Crítico | RLS forçada + política por caminho + teste de acesso cruzado em toda entidade |
| Taxa operacional calculada errada | Alto (financeiro e contratual) | Ledger append-only + testes de contrato com valores extremos + conciliação |
| Webhook duplicado do Asaas | Alto | Idempotência por identificador de evento + transação única |
| Custódia de carteira inconsistente | Alto | Transição em transação única com lock + auditoria antes/depois |
| Dado pessoal sem base legal ou retenção | Alto (LGPD) | Classificação por campo no glossário desde o primeiro model |
| Pooler em modo transação quebra `SET` de sessão | Médio | Apenas escopo de transação no contexto |
| Dependência de decisão sobre assinatura no Asaas | Médio | Decidir antes de F5; F4 não depende disso |
| Identidade visual tardia gerar retrabalho | Baixo | Tokens semânticos desde F1; troca de valores, não de componentes |

---

## 9. Pendências que bloqueiam fases

| Pendência | Bloqueia | Responsável |
|---|---|---|
| Shell/ambiente para instalar e rodar `verificar` | F1 encerrar | Ambiente |
| Modelo de cobrança no Asaas (recorrência vs. manual) | F5 | Produto |
| Dados do controlador (razão social, CNPJ, encarregado) | CF-08/CF-12 antes de produção | Jurídico |
| Contratos de operadores (Asaas, e-mail, hospedagem) | CF-11 antes de produção | Jurídico/Compras |
| Runbook de incidente ANPD | F7 | Segurança |
| Subconta recebedora para split de R$ 2,00 | F5 em produção | Infraestrutura/Financeiro |

---

## 10. Gates de aprovação

| Gate | Pergunta | Quem decide |
|---|---|---|
| G0 — Mapa da fase | O escopo está correto e completo? | Usuário |
| G1 — Implementação | Os seis pilares existem de fato? | Goldfish |
| G2 — Regras | R-01..R-48 e checklist CF/SB estão atendidos ou declarados? | Goldfish |
| G3 — Encerramento | DoD verde e `verificar` verde? | Goldfish + Usuário |

Nenhuma fase avança com REVISE pendente. Nenhuma fase encerra sem os dois verdes.

---

## 11. Próxima ação imediata

Fechar F1: seed idempotente, testes de domínio puro, alinhamento de `ste-dev.md` §3.2 ao contexto implementado, workflow de CI — e então executar `verificar --trilha sistema` até ficar verde.

---

**Última atualização:** 2026-11-16
**Revisão:** ao encerrar F1
