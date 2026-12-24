# Política de Privacidade Pública e Política de Cookies — KHROMA CRM

> **MINUTA DE TRABALHO — `PENDENTE_VALIDACAO_JURIDICA`.** Versão 1.2 · Atualizada em 24/12/2026 para revisão por advogado inscrito na OAB. Não constitui parecer jurídico. Preencher campos `[●]` e validar itens `⚖` antes da promoção para `VIGENTE`.

Esta Política explica como **[● razão social da KHROMA]**, CNPJ nº **[●]**, com sede em **[● endereço completo]** ("KHROMA"), trata dados pessoais na plataforma **KHROMA CRM** (licenciada pela **BE SMART LTDA / Omni Sistemas**, CNPJ nº **55.405.487/0001-84**) e no site institucional, em conformidade com a LGPD (Lei nº 13.709/2018) e o Marco Civil da Internet (Lei nº 12.965/2014).

---

## 1. Nossos Dois Papéis na LGPD
1.1. **KHROMA como Controladora:** dados de usuários parceiros (`GESTOR`, `COORDENADOR`, `INTEGRADOR`, `FUNCIONARIO`), representantes de PJ parceira, visitantes, leads e registros de aceite/segurança. Nesses fluxos, a **BE SMART LTDA (Omni Sistemas)** atua como operadora técnica do software.
1.2. **KHROMA como Operadora:** dados pessoais dos clientes finais dos Integradores e de pessoas com Direito de Uso, cujo **único controlador é o Integrador**. A KHROMA só trata sob instrução documentada do Integrador (DPA), contando com a **BE SMART LTDA (Omni Sistemas)** como suboperadora técnica de software/infraestrutura. Pedidos de clientes finais recebidos pela KHROMA são encaminhados ao Integrador em até **3 (três) dias úteis**.

---

## 2. Dados que Tratamos como Controladora

| Categoria | Dados | Finalidade | Base legal |
|---|---|---|---|
| Usuário parceiro | Nome, e-mail, perfil, senha (`argon2id`), MFA, sessões e auditoria | Autenticação, autorização RBAC/RLS e segurança | Execução de contrato (art. 7º, V); legítimo interesse em segurança (art. 7º, IX) |
| Representante de PJ parceira | Nome, CPF (cifrado), cargo, contato, dados da PJ e bancários/fiscais | Contratos, faturamento, apuração e fiscal | Execução de contrato (art. 7º, V); obrigação legal (art. 7º, II) |
| Visitante / cookies | IP, navegador, páginas acessadas e cookies | Funcionamento técnico (essenciais); melhoria/marketing apenas com consentimento | Legítimo interesse (art. 7º, IX) / consentimento (art. 7º, I) |
| Lead | Nome, contato, empresa e interesse | Atendimento comercial | Legítimo interesse ou consentimento `⚖` |
| Aceites eletrônicos | `versionId`, `contentSha256`, `proofHmac`, `snapshotSha256`, IP, `user agent`, UTC | Prova de aceite, auditoria e defesa de direitos | Obrigação legal (art. 7º, II); exercício regular de direitos (art. 7º, VI) |

---

## 3. Dados dos Clientes Finais (KHROMA como Operadora)
3.1. Em nome do Integrador controlador, a Plataforma processa nome/razão social, CPF/CNPJ, contato, endereço/CEP, responsável (PJ), geolocalização do local de instalação (`ContractItem.latitude/longitude`), contrato, Direitos de Uso e cobranças.
3.2. **Acesso autorizado:**
- **Integrador** e **Funcionários** sob sua responsabilidade (apenas contas próprias);
- **Gestor** da carteira, como **suboperador vinculado por autorização expressa do Controlador (Integrador)**, para suporte, acompanhamento da carteira e conferência da apuração (`COORDENADOR` não possui `conta:read` no RBAC atual);
- **`SUPORTE` da KHROMA**, para suporte técnico e operacional.
3.3. Leituras de conta detalhada contendo CPF/CNPJ ou geolocalização são registradas em `AuditLog`, sem gravar CPF em claro no log.
3.4. **Exclusão de mídia e dados sensíveis:** O CRM **não processa imagem, vídeo, áudio, biometria nem dados de saúde**, sendo vedada sua inserção em campos livres ou anexos.

---

## 4. Com Quem Compartilhamos
- **BE SMART LTDA (Omni Sistemas — CNPJ 55.405.487/0001-84, Curitiba/PR):** desenvolvedora e licenciante do software, atuando como **operadora/suboperadora técnica** (Contrato (f)).
- **Infraestrutura (subcontratados):** Vercel (`gru1` / `sa-east-1`), Neon PostgreSQL (`sa-east-1`) e `[● provedor de e-mail]`.
- **Asaas:** **controlador independente** dos dados de pagamento no canal `ASAAS` KHROMA; **operador de pagamento do Integrador** no canal `INTEGRADOR_ASAAS` (envio de `nome`, `CPF/CNPJ`, `e-mail` e `telefone` sob instrução do Integrador, sem prejuízo de obrigações regulatórias/PLD).
- **Serviços externos sem PII de negócio:** `BrasilAPI` (recebe apenas os 8 dígitos do CEP para geocodificação, cache `cep_coordinates`) e `OpenStreetMap` (tiles de mapa em `/painel/simulador`, com eventual exposição técnica do IP do navegador ao carregar tiles).
- **Integradores e Gestores:** dentro do escopo autorizado e isolado por RLS.
- **Autoridades públicas:** por obrigação legal ou ordem judicial. Não vendemos dados pessoais.

---

## 5. Transferência Internacional
Eventual processamento fora do Brasil por provedores de nuvem adota mecanismos do art. 33 da LGPD, incluindo as cláusulas-padrão da ANPD (Res. CD/ANPD nº 19/2024). Regiões confirmadas em produção: **Vercel `gru1` (`sa-east-1`)** e **Neon PostgreSQL (`sa-east-1`)**. `⚖` Confirmar região do provedor de e-mail transacional antes de `VIGENTE`.

---

## 6. Retenção Segregada (Logs Técnicos vs. Registros Contratuais)

| Categoria | Prazo adotado | Fundamento |
|---|---|---|
| **Logs técnicos e registros de acesso** (`AuditLog`, sessões, `login_attempts`) | **12 meses** | Mínimo legal de 6 meses (Marco Civil da Internet, art. 15) + segurança |
| **Registros cadastrais, contratuais e provas de aceite** (`Acceptance`) | Vigência + **5 anos** após o término | Prazo prescricional civil/consumo (CC art. 206 / CDC art. 27) |
| **Documentos fiscais e financeiros** | **5 anos** após o último lançamento | Legislação tributária/fiscal (CTN) |
| **Leads do site** | Até **24 meses** sem interação `⚖` | Minimização e necessidade |
| **Dados de clientes finais (operadora)** | Vigência do contrato do Integrador; devolução ou eliminação em até **30 dias** (backups em até **90 dias**) | Instrução do controlador e obrigações legais (avisos lidos in-app: retenção visual de **30 dias**) |

---

## 7. Direitos do Titular
Você pode solicitar confirmação, acesso, correção, anonimização, portabilidade, informação sobre compartilhamento, eliminação (quando cabível), revogação de consentimento e revisão de decisões automatizadas (LGPD, art. 18), com **resposta completa em até 15 dias** (art. 19, II), pelo canal **[● e-mail do DPO]**, além do direito de peticionar à ANPD.

---

## 8. Segurança e Quadro Único de Incidentes
Aplicamos HTTPS/TLS, hash `argon2id`, lockout, MFA, RBAC, RLS least-privilege com `FORCE ROW LEVEL SECURITY` (incluindo compliance, `ddd_routes`, notificações e `INTEGRADOR_ASAAS`), `AuditLog` append-only e criptografia AES-256-GCM em nível de campo para organizações, vínculos de menores, credenciais `apiKeyEncrypted` (`INTEGRADOR_ASAAS`) e **integralidade dos cadastros de `ConsumerAccount`** (colunas plaintext `document` e `responsible_cpf` removidas definitivamente em `74889ab`).

**Comunicação de incidentes:** Em incidente relevante, operadores e suboperadores comunicam ao controlador em **24h–48h** da ciência. O controlador avalia e realiza a comunicação à ANPD e aos titulares no **prazo regulatório aplicável pela ANPD** (Res. CD/ANPD nº 15/2024, regra geral de 3 dias úteis).

---

## 9. Política de Cookies
- **Essenciais:** sessão e segurança (sempre ativos).
- **Preferências, Estatística e Marketing:** somente mediante consentimento prévio, com opção "Recusar" em igual destaque e revogação no rodapé. `⚖` Preencher inventário exato de cookies em produção.

---

## 10. Crianças e Adolescentes
A Plataforma não é dirigida a menores. O cadastro de menor com Direito de Uso (`GuardianLink`) exige autorização específica e verificada de ao menos um dos pais ou responsável legal, no melhor interesse do menor (LGPD, art. 14). `⚖` Confirmar método de verificação conforme legislação vigente.

---

## 11. Resumo por Perfil e Contato do DPO
- **`GESTOR` e `COORDENADOR`:** KHROMA (conta/segurança); empresa do Gestor (vínculo de trabalho). `GESTOR` é suboperador vinculado por autorização expressa do Integrador; `COORDENADOR` sem `conta:read` no RBAC atual.
- **`INTEGRADOR` e `FUNCIONARIO`:** KHROMA (conta/segurança); empresa do Integrador (vínculo de trabalho e geolocalização).
- **`SUPORTE`:** KHROMA (Política Interna).
- **Cliente final / Direito de Uso:** Integrador controlador; KHROMA operadora; **BE SMART LTDA / Omni Sistemas** suboperadora técnica; Gestor suboperador vinculado; Asaas controlador independente de pagamento.
- **`ESTOQUISTA`:** Empregador (fora do `AcceptanceGate`, sem acesso a dados de consumidores).

**Encarregado de Dados (DPO):** [● nome completo] · **E-mail:** [● dpo@...] · **Endereço:** [● endereço da KHROMA]


---

## 12. Geolocalização de Equipamentos (Coleta Sob Demanda e Minimização)
- **Finalidade:** comprovar a instalação física do equipamento, apoiar suporte técnico, validação em visitas, retirada e recuperação de ativos em comodato.
- **Modelo em duas camadas:** a Plataforma armazena uma âncora geográfica por **Local de Instalação** (coordenadas, precisão e raio configurável) e, na camada lógica (acessível apenas ao `INTEGRADOR`, `FUNCIONARIO` autorizado e `SUPORTE`), subdivisões e pontos internos.
- **Minimização LGPD:** a leitura do GPS ocorre exclusivamente ao clique do usuário (sem rastreamento contínuo). Nos eventos de check-in (`LocationCheckin`), não são armazenadas coordenadas (`latitude`/`longitude`) do dispositivo do colaborador — apenas data, autor, distância, precisão, método de prova e resultado.
- **Visibilidade por perfil:** o `GESTOR` da carteira visualiza **somente** a camada `Local` (sem acesso a subdivisões, pontos internos ou check-ins, preservando a segurança física do imóvel).
- **Serviço externo de mapas (Google Maps):** ao clicar no link de visualização do mapa exibido no selo de localização (`AssetGpsBadge`), o navegador do usuário abre o Google Maps com as coordenadas do Local, o que envia aquele ponto geográfico ao Google sob os termos e a política de privacidade daquele fornecedor.
- **Retenção:** as coordenadas do Local permanecem enquanto houver equipamento instalado no endereço e são limpas na retirada, troca de S/N, RMA ou arquivamento do ativo.
