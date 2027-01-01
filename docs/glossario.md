# KHROMA CRM — Glossário Canônico

**Versão:** 2.4 · **Data:** 2026-12-31

Vocabulário controlado do projeto. Regra R-01: **um conceito = um nome**. Toda entidade, operação e rótulo de interface entra aqui antes de ser codificado. Sinônimo não registrado é proibido no código, na UI e nos relatórios.

---

## 1. Diretriz de Idioma & Padrão Canônico

- **Identificadores no código:** inglês (`EquipmentInventory`, `EquipmentBatch`, `EquipmentRequest`, `ContractItem`, `UserSeat`, `Charge`, `operationalFee`).
- **Rótulos na interface:** português pt-BR.
- **Mensagens de erro e logs:** pt-BR na mensagem, inglês no `code`.
- **Identificação Canônica de Produto/Hardware:** `{código} — {nome}` em toda a cadeia (ex: `TOT01 — Totem com camera`, `T002 — Totem interno com IA`, `MON01 — Monitoramento`).

---

## 2. Entidades de Domínio

### 2.1 Identidade e hierarquia

| Conceito | Identificador | Rótulo na UI | Definição |
|---|---|---|---|
| Organização | `organization` | Organização | Pessoa jurídica cadastrada no CRM. É a unidade de tenant. Naturezas: `OPERADORA` (SUPORTE), `PARCEIRA` (Gestor e Integrador), `CONSUMIDORA` (cliente final). |
| Natureza da organização | `organizationKind` | Natureza | `OPERADORA`, `PARCEIRA`, `CONSUMIDORA`. |
| Usuário de acesso | `user` | Usuário | Credencial de acesso vinculada a uma organização e a um papel. |
| SUPORTE | `SUPORTE` | Suporte Global Khroma | Papel da operadora. Homologa produtos, cadastra empresas fornecedoras, dá entrada em lotes, gerencia estoque central e parametriza o sistema (menu **Setup**). |
| Estoquista | `ESTOQUISTA` | Estoquista | Papel operacional da operadora focado em entrada de lotes via scanner (`/painel/distribuicao/scanner`) e movimentação física de hardware, sem acesso financeiro ou a notificações. |
| Processador | `PROCESSADOR` | Processador | Parceiro externo responsável pelo processamento de imagens e entrega nos seus equipamentos/aplicativos (ex.: XEQMATE). Acessa exclusivamente o status operacional de adimplência, o painel de itens sem PII (`productCode`, `productName`, `serialNumber`, `activationStatus`, `needsSignalRelease`) e o simulador de toggle de sinal (`/painel/processador`), sem acesso a valores financeiros, margens ou PII. |
| Gestor / Master | `GESTOR` | Gestor | Papel que administra uma carteira comercial de Integradores. |
| Gestor Distribuidor | `isDistributor: true` | Distribuidor Autorizado | Gestor regional credenciado com armazém físico de hardware, que recebe remessas da Khroma e abastece integradores da sua carteira. |
| Coordenador | `COORDENADOR` | Coordenador | Papel de equipe do Gestor ou do Integrador, com permissões delegadas. |
| Integrador | `INTEGRADOR` | Integrador | Papel técnico e comercial credenciado. Mantém estoque consignado de hardware e ativa licenças no consumidor final. |
| Funcionário | `FUNCIONARIO` | Funcionário | Papel operacional de campo, vinculado a um Integrador. |
| Consumidor / Cliente | `consumerAccount` | **Cliente** | Organização consumidora atendida pelo Integrador. Substitui o rótulo "Consumidor Final" na interface (identificadores internos e rotas permanecem `consumerAccount`/`consumidores`). |
| Delegação de permissão | `permission_delegation` | Delegação | Concessão temporária de permissão atômica de um papel para outro usuário, com prazo. |
| Carteira | `portfolio` | Carteira | Conjunto de Integradores e organizações consumidoras sob responsabilidade de um Gestor. |
| Custódia de carteira | `custody` | Custódia | Estado em que o SUPORTE responde por uma carteira cujo Gestor saiu da operação. Não recadastra nada. |

### 2.2 Leads

| Conceito | Identificador | Rótulo na UI | Definição |
|---|---|---|---|
| Lead | `lead` | Lead | Contato comercial recebido, ainda não qualificado. |
| Origem do lead | `leadSource` | Origem | `LANDING_EXTERNAL` (API futura), `INDICACAO`, `MANUAL`. |
| Situação do lead | `leadStatus` | Situação | `NEW` (Novo), `UNROUTED` (Sem Rota), `ASSIGNED` (Atribuído), `CONVERTED` (Convertido), `DISCARDED` (Descartado), `DUPLICATE` (Duplicado). |
| Triagem | `triage` | Triagem | Ato do SUPORTE de qualificar e atribuir um lead. |
| Conversão | `convert` | Converter | Vínculo do lead a uma organização consumidora e à primeira cobrança. |

### 2.3 Ativos e Catálogo

| Conceito | Identificador | Rótulo na UI | Definição |
|---|---|---|---|
| Produto de Catálogo | `product` | Produto / Modelo | Item cadastrado no catálogo oficial. Pode ser Hardware (`isHardware: true`) ou Serviço de Software. |
| Especificação Técnica | `Product.description` | Especificação Técnica | Detalhes técnicos e de engenharia do modelo cadastrados pelo Suporte no Catálogo. |
| Local do Ativo | `ContractItem.description` | Identificação / Local do Ativo | Identificação física da instalação no cliente (ex: "Portaria Principal", "Guarita 1"). |
| Hardware Homologado | `isHardware: true` | Equipamento Khroma | Totem oficial fabricado ou certificado pela Khroma com rastreabilidade de S/N e comodato. |
| Equipamento de Terceiros | `Product (active: false)` | Equipamento Não-Khroma | Hardware preexistente no cliente cadastrado pelo integrador para homologação do Suporte. |
| Serviço Acoplado | `parentItemId` | Serviço Acoplado | Serviço de software Khroma vinculado como filho de um equipamento físico (Khroma ou Não-Khroma). |
| Serviço Básico Obrigatório | `ProductServiceLink (kind: OBRIGATORIO)` / `baseServices` | Serviços básicos obrigatórios / Incluídos automaticamente | Serviço faturável vinculado ao hardware no catálogo e criado automaticamente como filho (`parentItemId`) em todo fluxo de equipamento, kit ou RMA. |
| Licença CRM da Conta | `CRM_ACCOUNT_SERVICE_CODE` (`KMC-0101`) | Licença de Uso CRM / App Khroma | Licença única compartilhada por conta de cliente, gerenciada automaticamente pelo servidor e distinta de `KMS-0101` (Personalização de APP). |
| Visão Consolidada | `consolidated` | Visão Consolidada | Aba padrão de resumo operacional em `/painel/distribuicao` (Suporte e Gestor Distribuidor) e `/painel/equipamentos` (Integrador), agregando KPIs e tabelas de equipamentos/serviços sem expor dados de outros tenants. |
| Reporte de Erro | `USER_ERROR_REPORT` | Reportar erro | Fluxo in-app (`ReportErrorButton` → `submitErrorReportAction`) que registra ocorrências em `outbox_events` sem anexos visuais (Zero Imagem), com sanitização de rota e redação recursiva de campos sensíveis. |
| Unidade | `site` | Unidade | Endereço físico da organização consumidora onde há equipamentos. |
| Local de Instalação | `InstallationLocation` | Local de Instalação | Âncora geográfica (GPS + raio + prazo opcional) do imóvel/área do Cliente. Única camada visível ao Gestor. |
| Subdivisão | `LocationSubdivision` | Subdivisão | Agrupamento lógico opcional dentro do Local (`TORRE`, `BLOCO`, `ANDAR`, `SUBSOLO`, `SETOR`, `OUTRO`). Sem GPS; oculto ao Gestor. |
| Ponto de Instalação | `InstallationPoint` | Ponto de Instalação | Ambiente físico lógico vinculado ao Local/Subdivisão onde o equipamento fica instalado. Oculto ao Gestor. |
| Check-in de Localização | `LocationCheckin` | Check-in de Localização | Evento sob demanda (clique) de registro ou validação do equipamento no Local/Ponto. Não armazena coordenadas do trajeto do dispositivo. |
| Prova Forte | `QR_CODE` / `SERIAL_MANUAL` | Prova Forte | Verificação presencial individual do equipamento por leitura local de QR Code (preferencial) ou digitação de S/N (prova mais fraca). |
| Prova em Lote | `BATCH_LIST` | Prova em Lote | Confirmação por lista de equipamentos já cadastrados no Cliente; bloqueada em ponto interno com GPS fraco. |
| Aguardando localização | `AGUARDANDO_LOCALIZACAO` | Aguardando localização | Estado de item com pagamento confirmado pelo SUPORTE, porém ainda sem check-in válido nem exceção justificada. Bloqueia sinal Xeqmate e fechamento. |
| Sinal operacional | `OperationalSignal` | Sinal | Evento de estado do dispositivo. Sem imagem, sem vídeo. |

### 2.4 Cadeia de Custódia Física de Hardware & Lotes

| Conceito | Identificador | Rótulo na UI | Definição |
|---|---|---|---|
| Lote de Entrada | `equipment_batch` | Lote de Fabricação / Entrada | Remessa física de fabricação fornecida por um Fornecedor, identificada por código/NF. |
| Inventário de Hardware | `equipment_inventory` | Custódia de Equipamento | Registro físico unitário rastreado por Número de Série (`serial_number`). |
| Central Khroma | `status: EM_ESTOQUE` | Em Estoque Central | Hardware sob guarda física da operadora Khroma. |
| Carga em Trânsito Gestor | `status: EM_TRANSITO_GESTOR` | Em Trânsito (p/ Distribuidor) | Despachado pelo Suporte aguardando conferência física e aceite presencial do Distribuidor. |
| Estoque do Distribuidor | `status: ESTOQUE_GESTOR` | Estoque de Distribuição | Hardware sob custódia física do Gestor Distribuidor pronto para envio regional. |
| Carga em Trânsito Integrador | `status: EM_TRANSITO_INTEGRADOR` | Em Trânsito (p/ Integrador) | Despachado pelo Distribuidor aguardando conferência física e aceite do Integrador. |
| Estoque Consignado | `status: CONSIGNADO_INTEGRADOR` | Estoque em Mãos (Consignado) | Hardware sob posse do Integrador pronto para instalação imediata no cliente. |
| Equipamento Instalado | `status: INSTALADO` | Instalado em Cliente | Totem em operação física vinculado a uma conta de consumidor final. |
| Defeito / Troca | `status: RMA_DEFEITO` | Manutenção (RMA) | Equipamento com defeito físico em processo de diagnóstico ou substituição. |
| Baixa Física | `status: BAIXADO` | Baixado / Descartado | Equipamento inutilizado ou sinistrado, encerrando o rastreio ativo. |
| Ciclo de Comodato | `comodato_months` | Comodato (Meses) | Ciclo padrão de 24 meses de cessão de uso do hardware. Transcorre somente quando o totem está `INSTALADO`. |
| Logística Reversa | `return_hardware` | Devolução / Recolhimento | Retorno físico do equipamento de campo para o estoque do gestor/suporte com encerramento do comodato. |

### 2.5 Solicitações de Remessa

| Conceito | Identificador | Rótulo na UI | Definição |
|---|---|---|---|
| Pedido de Remessa | `equipment_request` | Solicitação de Remessa | Requisição formal de hardware enviada quando o estoque local estiver baixo. |
| Código do Pedido | `requestCode` | ID do Pedido | Identificador legível único da solicitação no formato `PED-YYYY-NNNNN`, propagado em toda a cadeia e vinculado ao equipamento físico. |
| Roteamento da Remessa | `destination` | Destinatário | `GESTOR_DISTRIBUIDOR` (se houver gestor distribuidor) ou `SUPORTE_CENTRAL` (fábrica). |
| Situação do Pedido | `status` | Status do Pedido | `PENDENTE` (Aguardando Atendimento), `ATENDIDO` (Liberado), `RECUSADO` (Não liberado), `CANCELADO` (Cancelado), `ENCAMINHADO_SUPORTE` (Encaminhado ao Suporte). |
| Notas de Despacho | `response_notes` | Notas de Retorno / Despacho | Justificativa de recusa ou lista de números de série despachados para atender o pedido. |
| Kit de Equipamentos | `EquipmentKit`, `isKit` | **Kit** | Agrupamento ou pareamento de equipamentos e serviços para um Cliente. Substitui os termos antigos "Combo" e "Personalização" na interface e no código (tabela `equipment_combos` e colunas `is_combo`/`equipment_combo_id` permanecem no banco). |
| Categoria de Hardware | `HardwareCategory` | Categoria do Equipamento | Classificação do hardware (`CAMERA`, `CONECTIVIDADE`, `TOTEM`, `PAINEL`, `OUTRO`). Apenas `CAMERA` aceita serviços complementares (F41). |
| Pedido ao Fornecedor | `PurchaseOrder` | Pedido de Compra | Ordem consolidada de reposição enviada ao Fornecedor pelo `SUPORTE` (`RASCUNHO`, `ENVIADO`, `RECEBIMENTO_PARCIAL`, `RECEBIDO`, `CANCELADO`) (F40). |
| Linha de Pedido de Compra | `PurchaseOrderLine` | Item do Pedido | Quantidade pedida e recebida (`receivedQuantity`) de um produto em um `PurchaseOrder`. |
| Alocação de Demanda | `DemandAllocation` | Alocação / Reserva | Vínculo unitário (1 linha por unidade) entre um pedido pendente, linha de PO ou serial recebido (`PREVISTA`, `RESERVADA`, `DESPACHADA`, `CANCELADA`). |
| Retirada de Comodato | `ComodatoWithdrawal` | Retirada de Comodato | Janela de 30 dias após retirada de hardware em comodato para devolução, reinstalação ou aplicação de multa de 20% (`AGUARDANDO_DESTINO`, `DEVOLVIDO`, `REINSTALADO`, `MULTA_APLICADA`). |
| Fornecedor | `FORNECEDOR` (`ResponsibleCompany`) | **Fornecedor** | Empresa responsável/fabricante do hardware. Substitui o termo antigo "SPE" na UI, código e Prisma Client (`@map("SPE")` mantido no enum do PostgreSQL). |

### 2.6 Licenciamento

| Conceito | Identificador | Rótulo na UI | Definição |
|---|---|---|---|
| Contrato | `contract` | Contrato | Vínculo comercial entre organizações. Possui `version` para concorrência otimista. |
| Licença | `license` | Licença | Autorização de uso de serviços por uma organização, com vigência. |
| Item de licença | `LicenseItem` | Item | Serviço licenciado dentro da licença, com quantidade contratada. |
| Direito de Uso | `UserSeat` | **Direito de Uso** | Licença individual atribuída a uma pessoa física. **Substitui integralmente a palavra "assento" em toda superfície visível.** |
| Saldo | `balance` | Saldo | Quantidade disponível. **Derivado** como `contratado − ativo`. Nunca digitado, nunca persistido. |
| Escopo | `scope` | Escopo | Unidade e equipamentos cobertos por um item de licença. |
| Acesso Efetivo | `effectiveAccess` | Acesso efetivo | Resultado das 7 condições. **Calculado em tempo de leitura, nunca persistido.** |
| Pagador | `Charge.payerType` | Pagador | `CONSUMIDOR_FINAL` ou `INTEGRADOR`. Derivado do fluxo de pagamento da carteira e congelado na emissão. |

### 2.7 Comercial e financeiro

| Conceito | Identificador | Rótulo na UI | Definição |
|---|---|---|---|
| Cobrança | `charge` | Cobrança | Documento emitido no Asaas para pagamento de licença ou serviço. |
| Item de cobrança | `ChargeItem` | Item da cobrança | Linha discriminando serviço e valor dentro de uma cobrança. |
| Situação da cobrança | `chargeStatus` | Situação | `EMITIDA`, `PAGA`, `VENCIDA`, `CANCELADA`, `ESTORNADA`. |
| Evento de cobrança | `ChargeStatusEvent` | Evento | Registro append-only de cada transição de situação. Nada é sobrescrito. |
| Taxa operacional | `operationalFee` | Taxa operacional | R$ 2,00 fixos por pagamento do consumidor final liquidado pelo Asaas. Imutável após a emissão. |
| Lançamento de taxa | `OperationalFeeEntry` | Lançamento de taxa | Registro append-only de acréscimo (`+R$ 2,00`) ou estorno (`−R$ 2,00`). |
| Fluxo de pagamento | `paymentFlow` | Fluxo de pagamento | `DIRETO` (Asaas cobra o consumidor final) ou `VIA_INTEGRADOR` (o Integrador cobra por meios próprios). Decidido uma única vez, no cadastro do Integrador, e vale para toda a carteira dele. |
| Conta Asaas do Integrador | `IntegratorAsaasAccount` | Asaas Próprio | Configuração da conta Asaas própria do Integrador (canal `INTEGRADOR_ASAAS`, F39). |
| Cliente Asaas do Integrador | `IntegratorAsaasCustomer` | Cliente no Asaas Próprio | Mapeamento entre `ConsumerAccount` e `asaasCustomerId` na conta Asaas própria do Integrador. |
| Repasse | `settlement` | Repasse | Valor devido a Gestor ou Integrador, calculado sobre a cobrança paga. |
| Nota Fiscal de Distribuição | `DistributionInvoice` | NF de Repasse / Fornecedor | Documento fiscal enviado por Gestor (em `/painel/extrato`) ou registrado para Fornecedor (em `/painel/apuracao`), agrupado por período e com unicidade parcial por organização emissora (`distribution_invoices`). |
| Extrato B2B & Repasse | `gestorIntegratorB2b` | Extrato / Financeiro B2B | Visão financeira B2B do Gestor sobre fechamentos, comodatos, retiradas 30d e repasses da carteira, com omissão física de valores B2C cobrados pelo integrador ao consumidor final. |
| Regra de repasse | `settlementRule` | Regra de repasse | Percentual ou valor fixo configurado pelo SUPORTE. |
| Inadimplência | `delinquency` | Inadimplência | Condição de cobrança vencida que aciona suspensão. |
| Máquina de inadimplência | `delinquencyPolicy` | Política de inadimplência | Prazos e efeitos configuráveis exclusivamente pelo SUPORTE. |

### 2.8 Central de Notificações

| Conceito | Identificador | Rótulo na UI | Definição |
|---|---|---|---|
| Notificação | `Notification` | Notificação | Evento in-app agrupável (`groupCount`), vinculado a uma organização destinatária, com deep-link interno (`/painel/*`) e resolução compartilhada (`resolvedAt`). |
| Destinatário | `NotificationRecipient` | Destinatário | Registro individual por usuário com estado de leitura (`readAt`). Isolado por `user_id` via RLS. |
| Preferência de aviso | `NotificationPreference` | Preferências | Configuração individual de silenciamento por tipo de `AVISO`. Nunca se aplica a `PENDENCIA`. |
| Pendência | `PENDENCIA` | Pendência | Notificação que exige ação no sistema. Só sai do contador quando resolvida, mesmo já lida. |
| Aviso | `AVISO` | Aviso | Notificação informativa. Sai do contador ao ser lida; avisos lidos permanecem visíveis por 30 dias. Inclui avisos proativos ao Gestor (`GESTOR_FIRST_LICENSE_ACTIVITY`, `GESTOR_COMODATO_PAYMENT_REPORTED`, `GESTOR_PORTFOLIO_EQUIPMENT_ALERT`, `GESTOR_LOCATION_SLA_ALERT`). |
| Setup | `configuracoes` | Setup | Menu de parametrização da operadora (`SUPORTE` em `/painel/configuracoes`), reunindo Produtos & Serviços, Empresas Fornecedoras, Inadimplência, Prazos do fechamento, Geolocalização e Usuários (`SUPORTE` e `PROCESSADOR`). |

### 2.9 Operação e governança

| Conceito | Identificador | Rótulo na UI | Definição |
|---|---|---|---|
| Atendimento | `ticket` | Atendimento | Registro de solicitação ou ocorrência. |
| Substituição de Integrador | `integrator_replacement` | Substituição | Troca do Integrador responsável por uma carteira ou organização. |
| Trilha de auditoria | `auditLog` | Auditoria | Registro append-only de ação crítica, com `before` e `after`. |
| Consentimento | `consentRecord` | Consentimento | Aceite versionado e imutável por finalidade. |
| Tentativa de login | `loginAttempt` | — | Registro interno de tentativa de autenticação. Não aparece na UI. |
| Sessão | `session` | — | Credencial de sessão no servidor, revogável. Não aparece na UI. |

---

## 3. Verbos Canônicos

| Verbo | Aplicação | Efeito |
|---|---|---|
| `dispatch` | Hardware | Move equipamentos de `ESTOQUE_*` para `EM_TRANSITO_*` atribuindo a organização de destino. |
| `confirm_receipt` | Lote / Remessa | Confirma a conferência presencial de S/Ns e dá entrada formal na custódia do destinatário. |
| `request_equipment` | Solicitação | Registra pedido de reposição de hardware direcionado ao distribuidor regional ou ao suporte central. |
| `fulfill_request` | Pedido de Remessa | Atende uma solicitação de remessa vinculando o despacho físico de seriais disponíveis ao pedido. |
| `return_hardware` | Logística Reversa | Recolhe o equipamento instalado ou consignado de volta ao estoque, encerrando o comodato. |
| `link_asset` | Consumidor Final | Vincula um totem ou serviço à ficha de uma organização consumidora. |
| `couple_service` | Contrato | Acopla uma licença de serviço Khroma como filha (`parentItemId`) de um equipamento físico. |
| `archive` | Toda entidade com `deletedAt` | Exclusão lógica. Único verbo de remoção. `delete` é proibido na UI. |
| `emit` | Cobrança | Cria a cobrança no Asaas e grava `ChargeStatusEvent` `EMITIDA`. |
| `settle` | Cobrança | Marca a cobrança como paga após verificação bidirecional. Reativa o item. |
| `cancel` | Cobrança, licença | Encerra a vigência sem apagar registro. |
| `reissue` | Cobrança | Emite nova cobrança com novo identificador. Nunca reutiliza o anterior. |
| `grant` | Direito de Uso | Atribui o direito a uma pessoa, com bloqueio pessimista no saldo do item. |
| `revoke` | Direito de Uso, sessão | Remove o direito da pessoa ou invalida a sessão no servidor. |
| `triage` | Lead | Qualifica o lead e o move de `RECEBIDO` para `EM_TRIAGEM`. |
| `convert` | Lead | Vincula o lead à organização consumidora e à primeira cobrança. |
| `transfer` | Carteira, Direito de Uso | Move titularidade preservando histórico. |
| `delegate` | Permissão | Concede permissão atômica com prazo. |

---

## 4. Termos Proibidos (substituições)

| Proibido | Usar | Motivo |
|---|---|---|
| compra de totem, venda de equipamento | Remessa / Comodato de Hardware | A Khroma opera cessão em comodato e custódia física, não venda de hardware. |
| serial deletado, apagar série | `BAIXADO` / Devolução Reversa | Números de série são imutáveis e auditáveis; nunca são excluídos do banco. |
| descrição (quando se refere ao local) | Identificação / Local do Ativo | Evita confusão com a especificação técnica do catálogo (`Product.description`). |
| armazém, depósito | Estoque de Distribuição / Custódia | Vocabulário padronizado do fluxo de parceiros. |
| assento, assentos, seat (na UI) | Direito de Uso | Aditivo H: terminologia comercial. `UserSeat` só no model. |
| licença (quando significa o item individual) | Direito de Uso | Ambiguidade com a licença contratual. |
| consumidor final (na UI) | Cliente | Padronização de nomenclatura na interface; na camada de dados permanece `consumerAccount`. |
| combo, Personalização (na UI e no código de equipamentos) | **Kit** | Padronização de nomenclatura na interface e no código (`EquipmentKit`, `isKit`); tabela `equipment_combos` e colunas legadas permanecem no banco (`@@map`/`@map`). Exceção: serviço de catálogo `KMS-0101 — Personalização de APP`. |
| usuário (para o cliente) | Cliente | "Usuário" significa credencial de login no CRM. |
| exclusão / deletar | Arquivar | R-33: toda remoção é lógica. |
| imagem, foto, vídeo, stream | — | Fora de escopo por definição (Aditivo A.2). |
| gestor de conta, gerente, master | Gestor | Um único rótulo. |
| revenda, venda | Licenciamento | O CRM licencia, não revende. |
| `handle*`, `process*`, `manage*`, `helper`, `utils` | Verbo exato da ação | R-02. |

---

## 5. Classificação, Finalidade e Retenção de Dados

Toda coluna que guarda dado entra aqui antes do código (CF-05, CF-06). Campo sem finalidade não é coletado.

| Campo | Entidade | Classificação | Finalidade | Retenção | Controles |
|---|---|---|---|---|---|
| `name` | organization | internal | Identificar a organização no contrato e na cobrança | Enquanto houver vínculo comercial | RBAC + RLS |
| `document` | organization | confidential | Emitir cobrança e nota fiscal | 5 anos após o último lançamento fiscal | RBAC + RLS + `maskDocument()` na listagem |
| `document_encrypted` / `document_hash` | consumer_account | restricted | Identificar cliente final e emitir cobrança (colunas plaintext dropadas em `20261224180000`) | 5 anos após o último lançamento fiscal | AES-256-GCM + SHA-256 com pepper + `maskConsumerDocument()` |
| `responsible_cpf_encrypted` / `responsible_cpf_hash` | consumer_account | restricted | Identificar responsável legal PJ (coluna plaintext dropada em `20261224180000`) | 5 anos após encerramento do vínculo | AES-256-GCM + SHA-256 com pepper + mascarado em `AuditLog` |
| `email` | user | internal | Autenticar e comunicar | Enquanto a conta existir + 6 meses | RBAC + `maskEmail()` em log |
| `full_name` | user | internal | Identificar a pessoa na conta | Enquanto a conta existir | RBAC |
| `password_hash` | user | restricted | Autenticar | Enquanto a conta existir | argon2id + nunca serializado em DTO |
| `mfa_secret_encrypted` | user | restricted | Segundo fator de autenticação | Enquanto o MFA estiver ativo | AES-256-GCM + nunca serializado |
| `token_hash` | session | restricted | Validar a sessão no servidor | Até `expires_at` + 30 dias | SHA-256; o token bruto só existe no cookie |
| `ip_address` | login_attempt, session, consent_record | confidential | Detectar acesso anômalo e provar o local do aceite | 12 meses | RBAC + acesso por papel SUPORTE |
| `user_agent` | session | internal | Detectar sessão suspeita | 90 dias | RBAC |
| `email` | login_attempt | confidential | Bloquear força bruta | 90 dias | Acesso só por rotina de segurança |
| `purpose` + `document_version` | consent_record | confidential | Provar o aceite informado | Enquanto durar o tratamento + 5 anos | Append-only + imutável |
| `before` / `after` | audit_log | confidential | Reconstruir a ação para auditoria e defesa | 5 anos | Append-only + acesso só por SUPORTE |
| `actor_id` | audit_log | internal | Identificar o autor da ação | 5 anos | Append-only |
| `operational_fee` | charge | confidential | Faturar a taxa operacional | 5 anos (prazo fiscal) | RBAC + RLS + imutável |
| `amount` | charge | confidential | Faturar e calcular repasse | 5 anos | RBAC + RLS |
| `cpf` (pessoa física) | person | restricted | Emitir cobrança do Direito de Uso | 5 anos após o último lançamento fiscal | AES-256-GCM + `cpf_hash` (SHA-256 + pepper) + `maskCpf()` |
| `asaas_charge_id` | charge | confidential | Conciliar a cobrança com o gateway | 5 anos | RBAC + RLS |
| `serial_number` | equipment_inventory, contract_item | internal | Rastrear o hardware físico e gerir comodato | Enquanto o hardware existir no ativo | Auditado + Unicidade |
| `batch_code` | equipment_batch | internal | Rastrear o lote de fornecedor e procedência fiscal | 5 anos após encerramento do lote | Auditado |
| `request_code` | equipment_request | internal | Identificar e rastrear solicitações de remessa na cadeia logística | 5 anos após encerramento do pedido | RBAC + RLS + Unicidade |
| `payload` | operational_signal | internal | Registrar o estado do dispositivo | 24 meses | Sem campo de imagem (validação de borda) |
| `margin_percent` | integrator_margin_config | confidential | Formação de preço do Integrador (dado sensível comercial) | 5 anos (fiscal) | RBAC `margin:*` + RLS caminho 3 (exclusivo do Integrador dono; sem acesso SUPORTE/GESTOR/CONSUMIDOR); máscara `***%` em log |
| `final_client_amount` | integrator_margin_config | confidential | Valor cobrado do consumidor final | 5 anos (fiscal) | RBAC `margin:*` + RLS caminho 3; máscara `R$ ***,**` em log |
| `second_installment_amount` + `second_installment_details` | integrator_margin_config | confidential | Correção pro-rata da 2ª parcela | 5 anos (fiscal) | RBAC `margin:*` + RLS caminho 3 |
| `margin_percent` + `include_products_in_margin` + `locked_at` | integrator_account_margin_defaults | confidential | Regra comercial travada na 1ª inserção de ativos da conta (separada de `consumer_accounts` para preservar sigilo frente a `SUPORTE`/`GESTOR`; `due_day_locked_at` em `consumer_accounts` registra apenas o timestamp da trava de vencimento) | 5 anos (fiscal) | RBAC `margin:*` + `FORCE RLS` exclusivo para `INTEGRADOR` (zero acesso para `SUPORTE`, `GESTOR`, `COORDENADOR`, `ESTOQUISTA` e `FUNCIONARIO`) |
| `notes` | integrator_margin_config | internal (pode conter PII) | Observações livres do Integrador | 5 anos | RBAC + RLS; sem criptografia (não é documento) nem hash (não é campo de busca) |
| `latitude` / `longitude` / `accuracy_meters` | installation_locations | confidential | Ancorar o local físico do equipamento para suporte, validação e retirada | Enquanto o equipamento estiver instalado; limpo na retirada/arquivamento | RBAC `location:*` + `FORCE RLS` (Gestor lê apenas camada Local) + link externo Google Maps documentado na Política |
| `accuracy_meters` / `distance_meters` / `reason` | location_checkins | confidential | Comprovar presença e auditoria do check-in sem formar histórico de trajeto do funcionário | 5 anos (auditoria) | Sem `latitude`/`longitude` (minimização LGPD) + `FORCE RLS` (zero acesso Gestor) |
| `api_key_encrypted` / `webhook_token_encrypted` | integrator_asaas_accounts | restricted | Autenticar integração técnica e validar webhooks da conta Asaas própria do Integrador (F39) | Enquanto a conta estiver conectada | AES-256-GCM + `FORCE RLS` (`users.role`) + nunca serializado em DTO (somente `api_key_last4`) |
| `asaas_customer_id` | integrator_asaas_customers | confidential | Mapear o cliente consumidor na conta Asaas própria do Integrador (F39) | 5 anos após o último lançamento fiscal | `FORCE RLS` (`INTEGRADOR`/`SUPORTE`/`SYSTEM`) |

---

**Próxima revisão:** ao concluir a automação do gateway Asaas ou novos fluxos de faturamento.
