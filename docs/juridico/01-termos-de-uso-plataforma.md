# Termos de Uso Modulares — Plataforma KHROMA CRM

> **MINUTA DE TRABALHO — `PENDENTE_VALIDACAO_JURIDICA`.** Versão 1.2 · Atualizada em 24/12/2026 para revisão por advogado inscrito na OAB. Não constitui parecer jurídico. Preencher campos `[●]` e validar itens `⚖` antes de promover para `VIGENTE`.

**Estrutura modular:** Cada usuário com login (exceto `ESTOQUISTA`) aceita individualmente os **Termos Gerais da Plataforma** (`TERMOS_DE_USO`), a **Política de Privacidade** (`POLITICA_PRIVACIDADE`) e o **Anexo do seu perfil** (além do contrato empresarial aplicável ao representante da PJ).

---

## Parte I — Termos Gerais da Plataforma (`TERMOS_DE_USO`)

### 1. Aceitação
1.1. Ao criar conta, acessar ou utilizar a plataforma **KHROMA CRM**, operada comercialmente por **[● razão social da KHROMA]**, CNPJ nº **[●]**, com sede em **[● endereço completo]** ("KHROMA"), sobre software licenciado pela desenvolvedora **BE SMART LTDA** (nome fantasia **Omni Sistemas**), CNPJ nº **55.405.487/0001-84**, você declara que leu e concorda com estes Termos Gerais, com o Anexo do seu perfil e com a Política de Privacidade.
1.2. A Plataforma é destinada exclusivamente a maiores de 18 (dezoito) anos atuando por conta de uma organização parceira ou da KHROMA.

### 2. Definições e Perfis
- **Plataforma:** O sistema web KHROMA CRM, suas APIs e painéis.
- **Organização:** Pessoa jurídica em nome da qual o usuário atua.
- **Perfis técnicos:** `SUPORTE`, `GESTOR`, `COORDENADOR`, `INTEGRADOR`, `FUNCIONARIO` e `ESTOQUISTA`. **Nota expressa:** o perfil **`ESTOQUISTA` é excluído do fluxo de aceite eletrônico** (`AcceptanceGate`) por não acessar dados pessoais de consumidores finais, sendo regido pelo vínculo com seu empregador.
- **Direito de Uso:** Licença individual, 1:1, por pessoa física, vinculada a um contrato ativo do Integrador.
- **Dados do Consumidor:** Dados pessoais de clientes finais dos Integradores e de pessoas com Direito de Uso.
- **Dados dos Usuários Parceiros:** Dados de cadastro, autenticação, sessão e auditoria dos usuários da Plataforma.

### 3. Cadastro e Credenciais
3.1. Informe dados verdadeiros e atualizados. Sua credencial é pessoal e intransferível; você responde pelos atos praticados com ela e deve comunicar imediatamente perda ou uso indevido.
3.2. Quando exigido pelo perfil ou política de segurança, é obrigatório o uso de MFA.

### 4. Uso Permitido e Vedações
4.1. É vedado:
a) acessar dados de outra Organização ou carteira fora do escopo autorizado;
b) burlar controles de segurança, isolamento RLS ou permissões do servidor;
c) compartilhar credenciais ou extrair dados em massa;
d) realizar engenharia reversa ou testes de invasão sem autorização escrita;
e) utilizar Dados do Consumidor para marketing, venda cruzada, captação direta ou finalidade diversa da autorizada pelo Integrador controlador;
f) **inserir imagem, vídeo, áudio, biometria ou dados de saúde em campos livres, descrições ou anexos da Plataforma** (conteúdo expressamente vedado no CRM).

### 5. Proteção de Dados e Sigilo
5.1. O tratamento de dados pessoais observa a LGPD, a Política de Privacidade e o Anexo DPA.
5.2. Leituras de contas detalhadas contendo CPF/CNPJ ou geolocalização são registradas em trilha de auditoria (`AuditLog`), sem gravar CPF em claro no log.
5.3. O dever de sigilo permanece vigente durante e após o encerramento do uso da Plataforma.

### 6. Propriedade Intelectual
6.1. O código-fonte, arquitetura, APIs e software do CRM, bem como a marca **Omni Sistemas**, pertencem exclusivamente à **BE SMART LTDA** (CNPJ 55.405.487/0001-84), licenciados à KHROMA nos termos do Contrato (f). A marca comercial **KHROMA** pertence à operadora comercial **[● razão social da KHROMA]**.
6.2. É concedida licença limitada, não exclusiva, intransferível e revogável durante o vínculo autorizado.

### 7. Disponibilidade, Suspensão e Encerramento
7.1. A KHROMA emprega esforços razoáveis para manter a Plataforma disponível, sem garantia de funcionamento ininterrupto, ressalvados SLAs contratuais.
7.2. O acesso pode ser suspenso preventivamente ou encerrado em caso de violação destes Termos, risco de segurança, encerramento do vínculo ou ordem legal.

### 8. Responsabilidades, Prova Eletrônica e Foro
8.1. Cada usuário e sua Organização respondem pelo uso das credenciais e por prejuízos decorrentes de violação destes Termos. Nada nestes Termos exclui responsabilidades indisponíveis por lei.
8.2. O aceite eletrônico é registrado com versão, `contentSha256`, `proofHmac`, `snapshotSha256` (quando aplicável), IP, `user agent`, sessão e data/hora UTC (Lei nº 14.063/2020 `⚖`).
8.3. Aplica-se a lei brasileira. Controvérsias empresariais/profissionais buscarão previamente **mediação**; frustrada, fica eleito o foro da comarca de **Curitiba/PR**, ressalvado o foro do domicílio do consumidor no CDC.

---

## Anexo A — Gestor (`TERMOS_ANEXO_GESTOR`)
1. Acompanha apenas a carteira de Integradores atribuída pela KHROMA.
2. Atua como **suboperador vinculado por autorização expressa do Controlador (Integrador)** (Contratos (b), (c) e (d)), acessando CPF/CNPJ e geolocalização exclusivamente para suporte, acompanhamento da carteira e conferência da apuração.
3. É vedado usar Dados do Consumidor para marketing, venda cruzada ou captação direta (não aliciamento).
4. Cadastra, instrui e revoga no mesmo dia do desligamento o acesso de seus Coordenadores, respondendo por seus atos.
5. Mantém sigilo sobre apurações (`PREVISTO → PAGO → CONCILIADO`) e condições comerciais dos Integradores. No canal `INTEGRADOR_ASAAS`, o Gestor visualiza apenas saúde financeira agregada, sem acesso a `Charge.totalAmount` nem aos valores cobrados pelo Integrador ao cliente final. Na saída/substituição, o acesso encerra imediatamente.
6. O representante da PJ Gestora aceita também o **Contrato (b)** (`CONTRATO_GESTOR`).

---

## Anexo B — Coordenador (`TERMOS_ANEXO_COORDENADOR`)
1. Atua em nome e sob responsabilidade do Gestor, nos limites das permissões do servidor.
2. No RBAC atual, **não possui permissão `conta:read`** sobre dados cadastrais/financeiros completos de consumidores finais; eventual ampliação dependerá de revisão prévia do Contrato (d), do DPA e destes Termos.
3. Credencial estritamente individual; no desligamento, acesso revogado no mesmo dia.
4. Dados de login/auditoria têm a KHROMA como controladora; o vínculo trabalhista pertence ao Gestor.

---

## Anexo C — Integrador (`TERMOS_ANEXO_INTEGRADOR`)
1. Opera contas de consumidores finais, Direitos de Uso, equipamentos em comodato (`⚖`), cobranças (`OWN`, `ASAAS` KHROMA ou `INTEGRADOR_ASAAS` próprio) e solicitações da sua Organização.
2. É o **único controlador** dos Dados do Consumidor: define base legal, entrega o Aviso de Privacidade, atende titulares (15 dias), avalia/comunica incidentes no prazo regulatório aplicável pela ANPD e mantém autorização verificada do responsável legal para menores (`GuardianLink`).
3. Autoriza expressamente o acesso do `SUPORTE` da KHROMA e do `GESTOR` da sua carteira (como suboperador vinculado) nos termos do Contrato (c), Aditivo (d) e DPA.
4. **Proibido inserir imagem, vídeo, áudio, biometria ou dados de saúde em campos livres ou anexos do CRM.**
5. Responde pelos atos de seus `FUNCIONARIO`s e pelas obrigações trabalhistas aplicáveis (incluindo aviso de geolocalização e jornada).
6. O representante da PJ Integradora aceita o **Contrato (c)** e, se `managerId !== null`, o **Aditivo (d)**.

---

## Anexo D — Funcionário (`TERMOS_ANEXO_FUNCIONARIO`)
1. Técnico ou atendente vinculado ao Integrador, com credencial individual.
2. Acessa somente as contas e ordens delegadas pelo Integrador (responsável direto pelo seu alcance).
3. A geolocalização de instalação (`ContractItem.latitude/longitude`, `installedAt`, `installedBy`) comprova o atendimento técnico. **Aviso trabalhista:** a responsabilidade civil do Integrador perante a Plataforma **não substitui** as obrigações trabalhistas do empregador quanto a política interna, aviso prévio de monitoramento e controle de jornada. `⚖` Validar junto à consultoria trabalhista do Integrador.
4. Proibido copiar, fotografar ou exportar dados pessoais além do necessário à tarefa. No desligamento, acesso revogado no mesmo dia.
5. Dados de login/auditoria têm a KHROMA como controladora; o vínculo de trabalho pertence ao Integrador.

---

## Anexo E — SUPORTE — Política Interna (`POLITICA_INTERNA_SUPORTE`)
> **Documento interno da equipe KHROMA (não público).** Aceite obrigatório para operações de negócio (mantendo `compliance:manage`, `session:read-own`, `session:revoke` e MFA liberados).

1. Acesso exclusivo por necessidade técnica, atendimento a chamado, suporte operacional, apuração ou auditoria.
2. Consultas a CPF/CNPJ e geolocalização são auditadas (`AuditLog`); vedada consulta por curiosidade ou uso próprio.
3. Vedado exportar, copiar para dispositivos pessoais ou compartilhar dados em mensageiros não autorizados.
4. MFA obrigatório, dispositivo seguro e sessão individual.
5. **Incidentes:** qualquer suspeita deve ser reportada de imediato ao DPO da KHROMA, viabilizando notificação ao Integrador controlador em **24h–48h** da ciência e cumprimento do **prazo regulatório aplicável pela ANPD** (Res. CD/ANPD nº 15/2024, regra geral 3 dias úteis).
6. Sigilo permanente durante e após o vínculo, sob penas disciplinares, civis e penais.

---

## Anexo F — Cliente Final e Pessoa com Direito de Uso (sem login)
Regidos pelo **Contrato (e)** correspondente (Minuta Consumidor ou Empresarial), pelo **Aviso de Privacidade integrado**, pelo **Termo curto da pessoa com Direito de Uso** (`TERMO_DIREITO_USO`) e, para menores, pela **Autorização do Responsável Legal** (`AUTORIZACAO_RESPONSAVEL`).

---

## Anexo G — Visitante do Site Público
Site com caráter informativo (não vinculante); conteúdo e marcas protegidos; links externos de responsabilidade de terceiros; cookies e formulários regidos pela **Política de Privacidade Pública**.

---

## Nota — Perfil `ESTOQUISTA` (Excluído do Fluxo de Aceite)
O perfil `ESTOQUISTA` não participa do `AcceptanceGate` por não acessar dados pessoais de consumidores finais (visualiza apenas rótulos operacionais, ex.: `Reservado — Pedido REQ-XXXX`). Suas regras de conduta, sigilo e inventário constam diretamente do vínculo mantido com seu empregador (KHROMA ou Distribuidor).

## Nota — Central de Notificações In-App
A Plataforma disponibiliza notificações exclusivamente *in-app* (sem envio por e-mail/push e com sincronização sob demanda via botão **Atualizar**), excluindo `ESTOQUISTA` e consumidor final. `FUNCIONARIO` não recebe notificações financeiras; `GESTOR`/`COORDENADOR` nunca recebem valores de `INTEGRADOR_ASAAS`. Avisos lidos têm retenção visual de **30 dias**; pendências abertas não podem ser silenciadas.


---

## Adendo — Geolocalização Sob Demanda (Perfil `FUNCIONARIO` e `INTEGRADOR`)
- **Coleta exclusiva ao clique:** a leitura da posição do dispositivo ocorre somente quando o `INTEGRADOR` ou o `FUNCIONARIO` clica em *Registrar localização* ou *Validar localização* (janela máxima de 15 segundos), sem rastreamento contínuo nem coleta em segundo plano.
- **Vedação trabalhista:** é expressamente proibido utilizar os registros de check-in ou de localização para controle de jornada, ponto, deslocamento ou fiscalização trabalhista do `FUNCIONARIO`.
- **Leitura de QR Code local:** eventual uso da câmera do aparelho ocorre apenas no navegador do dispositivo para leitura do QR/código do equipamento, sem envio nem armazenamento de imagens na Plataforma.
- **Minimização nas validações:** em validações posteriores dentro da tolerância do local, são registrados apenas data, autor, distância, precisão, método de prova e resultado — sem armazenar histórico de coordenadas do trajeto do colaborador.
